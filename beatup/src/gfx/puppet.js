// Procedural pixel-art fighter generator.
// Each character is a "puppet" (joint angles per pose) drawn on a tiny canvas,
// then alpha-thresholded and auto-outlined so it reads as crisp pixel art.
// Equipment changes the look (paper-doll), so loot is visible on the hero.

export const FRAME_W = 64;
export const FRAME_H = 80;
export const FOOT_Y = 76;

const OUTLINE = [18, 12, 26];

export function hexToRgb(h) {
  if (typeof h === 'number') return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(h, k) {
  const [r, g, b] = hexToRgb(h);
  const f = (c) => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const rad = (d) => (d * Math.PI) / 180;
// angle 0 = straight down, 90 = forward (+x), 180 = up, -90 = backward
const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];

// ---------------- Poses ----------------
const BASE = { bx: 0, by: 0, lean: 6, hx: 0, hy: 0, fa: [30, 140], ba: [15, 150], fl: [16, -2], bl: [-14, -8] };
const P = (o) => ({ ...BASE, ...o });

export const POSES = {
  idle0: P({}),
  idle1: P({ by: 1, fa: [32, 145], ba: [17, 155] }),
  jab0: P({ lean: 10, fa: [60, 120] }),
  jab1: P({ lean: 14, bx: 2, fa: [88, 90], fl: [22, 0] }),
  cross: P({ lean: 18, bx: 3, ba: [88, 90], fa: [20, 150], fl: [24, 2], bl: [-18, -12] }),
  upper: P({ lean: -6, by: -3, fa: [140, 172], ba: [10, 160], fl: [10, -5], bl: [-10, -2] }),
  kick: P({ lean: -20, fl: [96, 94], bl: [-6, -2], fa: [70, 130], ba: [-60, -30] }),
  jump: P({ by: -2, lean: 4, fl: [70, -5], bl: [30, -30], fa: [120, 160], ba: [100, 150] }),
  jkick: P({ lean: -14, fl: [86, 88], bl: [20, -40], fa: [60, 120], ba: [-70, -40] }),
  hurt0: P({ lean: -22, hx: -2, fa: [-30, -10], ba: [-50, -20], fl: [12, 0], bl: [-12, -6] }),
  hurt1: P({ lean: 24, hy: 1, fa: [40, 20], ba: [20, 10], fl: [10, 4], bl: [-16, -6] }),
  fall: P({ lean: -64, by: -2, fl: [80, 60], bl: [60, 40], fa: [-150, -120], ba: [-130, -110] }),
  down: P({ lean: -90, by: 25, hx: 0, fl: [92, 90], bl: [86, 92], fa: [-96, -90], ba: [-100, -95] }),
  getup: P({ lean: -30, by: 14, fl: [80, 5], bl: [70, -10], fa: [-40, -10], ba: [-30, -10] }),
  grab: P({ lean: 12, fa: [80, 60], ba: [82, 70], fl: [20, 0] }),
  knee: P({ lean: 14, fa: [70, 40], ba: [75, 50], fl: [115, 5], bl: [-6, -4] }),
  throw: P({ lean: -22, fa: [170, 182], ba: [160, 172], fl: [24, 0], bl: [-20, -10] }),
  spin: P({ lean: 0, by: -4, fa: [90, 92], ba: [-90, -92], fl: [70, 60], bl: [-20, -40] }),
  swing0: P({ lean: -8, fa: [165, 200], ba: [20, 150] }),
  swing1: P({ lean: 18, bx: 3, fa: [75, 65], fl: [26, 0], bl: [-20, -10] }),
  victory: P({ lean: 0, fa: [170, 178], ba: [20, 40], fl: [10, 0], bl: [-10, 0] }),
  slam: P({ lean: 26, by: 5, fa: [95, 95], ba: [92, 92], fl: [30, -20], bl: [-30, 10] }),
  cast: P({ lean: 8, fa: [96, 100], ba: [90, 104], fl: [20, 0], bl: [-16, -8] }),
  block: P({ lean: 0, fa: [70, 175], ba: [60, 170] }),
};
for (let i = 0; i < 4; i++) {
  const t = (i / 4) * Math.PI * 2;
  const a = Math.sin(t) * 24;
  POSES['walk' + i] = P({
    by: Math.abs(Math.cos(t)) * -1,
    fl: [a, a < 0 ? a - 22 : a - 4], bl: [-a, -a < 0 ? -a - 22 : -a - 4],
    fa: [30 - a * 0.4, 140], ba: [15 + a * 0.4, 150],
  });
  const r = Math.sin(t) * 40;
  POSES['run' + i] = P({
    lean: 18, by: Math.abs(Math.cos(t)) * -2,
    fl: [r + 6, r < 0 ? r - 50 : r - 10], bl: [-r + 6, -r < 0 ? -r - 50 : -r - 10],
    fa: [-r * 0.8 + 20, 120], ba: [r * 0.8 + 20, 120],
  });
}
export const FRAME_NAMES = Object.keys(POSES);

// ---------------- Drawing ----------------
function line(ctx, ax, ay, bx, by, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
}
function circle(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

/**
 * look = {
 *   s: scale (1 normal, 1.25 brute), skin, hair, hairStyle, beard, beardColor,
 *   shirt, sleeves:'long'|'short'|'none', robe: bool, robeColor, pants, shoes, gloves, belt,
 *   headgear: {type:'band'|'wreath'|'cap'|'hood'|'crown'|'tophat'|'wizard'|'fez', color}, lantern, mustache
 * }
 */
function drawPuppet(ctx, pose, L, ox0, oy0) {
  const s = L.s || 1;
  const thigh = 14 * s, shin = 14 * s, ua = 11 * s, fa = 11 * s, torso = 17 * s, headR = 7 * s * (L.headScale || 1);
  const legW = 7.5 * s * (L.thick || 1), armW = 6.2 * s * (L.thick || 1);
  const footY = oy0;
  const hip = [ox0 + pose.bx * s, footY - thigh - shin + pose.by * s];
  const tu = [Math.sin(rad(pose.lean)), -Math.cos(rad(pose.lean))];
  const sh = [hip[0] + tu[0] * torso, hip[1] + tu[1] * torso];
  const out = { hand: null, handAngle: 0, back: null };

  const limb = (root, angs, l1, l2, w, color, lower, back) => {
    const d1 = dir(angs[0]), d2 = dir(angs[1]);
    const j = [root[0] + d1[0] * l1, root[1] + d1[1] * l1];
    const e = [j[0] + d2[0] * l2, j[1] + d2[1] * l2];
    const c1 = back ? shade(color, -0.3) : color;
    const c2 = back ? shade(lower, -0.3) : lower;
    line(ctx, root[0], root[1], j[0], j[1], w, c1);
    line(ctx, j[0], j[1], e[0], e[1], w * 0.9, c2);
    if (!back) line(ctx, root[0] - 0.5, root[1] - 0.8, j[0] - 0.5, j[1] - 0.8, Math.max(1, w * 0.3), shade(color, 0.25));
    return [j, e, angs[1]];
  };
  const legs = (angs, back) => {
    const [, e] = limb(hip, angs, thigh, shin, legW, L.pants, L.pantsLow || L.pants, back);
    const shoe = back ? shade(L.shoes, -0.3) : L.shoes;
    line(ctx, e[0] - 1, e[1], e[0] + 3.5 * s, e[1], 4 * s, shoe);
  };
  const arms = (angs, back) => {
    const upper = L.sleeves === 'none' ? L.skin : L.shirt;
    const lower = L.sleeves === 'long' ? L.shirt : L.skin;
    const root = [sh[0] + (back ? -1.5 : 1) * s, sh[1] + 1.5 * s];
    const [, e, a] = limb(root, angs, ua, fa, armW, upper, lower, back);
    circle(ctx, e[0], e[1], 2.8 * s * (L.fist || 1), back ? shade(L.gloves, -0.3) : L.gloves);
    return [e, a];
  };

  // back limbs
  legs(pose.bl, true);
  const [bh, ba] = arms(pose.ba, true);
  out.back = { x: bh[0], y: bh[1], a: ba };
  if (L.lantern) {
    line(ctx, bh[0], bh[1], bh[0], bh[1] + 4 * s, 1, '#3a2a1a');
    circle(ctx, bh[0], bh[1] + 6 * s, 3.2 * s, '#ffcf4a');
    rect(ctx, bh[0] - 1, bh[1] + 5 * s, 2, 2, '#fff6c0');
  }

  // torso (quad from hips to shoulders)
  const px = -tu[1], py = tu[0];
  const hw = 6.5 * s * (L.wide || 1), sw = 8.5 * s * (L.wide || 1);
  ctx.fillStyle = L.shirt;
  ctx.beginPath();
  ctx.moveTo(hip[0] + px * hw, hip[1] + py * hw);
  ctx.lineTo(sh[0] + px * sw, sh[1] + py * sw);
  ctx.lineTo(sh[0] - px * sw, sh[1] - py * sw);
  ctx.lineTo(hip[0] - px * hw, hip[1] - py * hw);
  ctx.closePath(); ctx.fill();
  // chest highlight + belt
  line(ctx, sh[0] + px * 2, sh[1] + py * 2 + 2, hip[0] + px * 2 + tu[0] * 4, hip[1] + py * 2 + tu[1] * 4, 1.5 * s, shade(L.shirt, 0.22));
  if (L.belt) line(ctx, hip[0] + px * hw, hip[1] + py * hw + tu[1] * -1, hip[0] - px * hw, hip[1] - py * hw + tu[1] * -1, 2.2 * s, L.belt);
  if (L.tie) line(ctx, sh[0] + tu[0] * -1, sh[1] + 1, sh[0] - tu[0] * 8, sh[1] + 8 * s, 1.6 * s, L.tie);
  // robe skirt (tunics, togas, robes)
  if (L.robe) {
    const len = (L.robeLen || 13) * s;
    const fd = dir(pose.fl[0]), bd = dir(pose.bl[0]);
    ctx.fillStyle = L.robeColor || L.shirt;
    ctx.beginPath();
    ctx.moveTo(hip[0] - hw - 1, hip[1] - 2);
    ctx.lineTo(hip[0] + hw + 1, hip[1] - 2);
    ctx.lineTo(hip[0] + fd[0] * len + 4 * s, hip[1] + fd[1] * len);
    ctx.lineTo(hip[0] + bd[0] * len - 4 * s, hip[1] + bd[1] * len);
    ctx.closePath(); ctx.fill();
    line(ctx, hip[0] + bd[0] * len - 3 * s, hip[1] + bd[1] * len, hip[0] + fd[0] * len + 3 * s, hip[1] + fd[1] * len, 1.2, shade(L.robeColor || L.shirt, -0.25));
  }
  if (L.sash) line(ctx, sh[0] - px * sw, sh[1] - py * sw, hip[0] + px * hw, hip[1] + py * hw, 2 * s, L.sash);

  // head
  const neckEnd = [sh[0] + tu[0] * 2 * s, sh[1] + tu[1] * 2 * s];
  const hc = [neckEnd[0] + tu[0] * headR + pose.hx * s + 0.5 * s, neckEnd[1] + tu[1] * headR + pose.hy * s];
  line(ctx, sh[0], sh[1], neckEnd[0], neckEnd[1], 3.5 * s, L.skin);
  drawHead(ctx, hc, headR, L, s, pose);

  // front limbs
  legs(pose.fl, false);
  const [fh, fa2] = arms(pose.fa, false);
  out.hand = { x: fh[0], y: fh[1], a: fa2 };
  return out;
}

function drawHead(ctx, c, r, L, s, pose) {
  const [x, y] = c;
  const lying = Math.abs(pose.lean) > 60;
  // hair behind
  if (L.hairStyle === 'long' || L.hairStyle === 'bun' || L.hairStyle === 'wig') {
    circle(ctx, x - r * 0.4, y + (L.hairStyle === 'wig' ? r * 0.4 : 0), r * (L.hairStyle === 'wig' ? 1.25 : 1.05), L.hair);
    if (L.hairStyle === 'long' || L.hairStyle === 'wig') rect(ctx, x - r * 1.4, y, r * 1.4, r * (L.hairStyle === 'wig' ? 2.2 : 1.8), L.hair);
  }
  circle(ctx, x, y, r, L.skin);
  // jaw/nose bump forward
  circle(ctx, x + r * 0.55, y + r * 0.25, r * 0.55, L.skin);
  // hair on top
  const hs = L.hairStyle;
  if (hs === 'short' || hs === 'long' || hs === 'bun' || hs === 'slick' || hs === 'wig') {
    ctx.fillStyle = L.hair;
    ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.15, r * 1.02, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    if (hs === 'slick') rect(ctx, x - r, y - r * 0.6, r * 0.8, r * 1.0, L.hair);
    else rect(ctx, x - r * 1.05, y - r * 0.4, r * 0.75, r * 1.0, L.hair);
    if (hs === 'bun') circle(ctx, x - r * 1.1, y - r * 0.6, r * 0.5, L.hair);
  } else if (hs === 'mohawk') {
    for (let i = -2; i <= 2; i++) rect(ctx, x + i * r * 0.35 - 1, y - r - 3 * s + Math.abs(i) * 1.5, 2.2 * s, 4 * s, L.hair);
  } else if (hs === 'sides') {
    rect(ctx, x - r * 1.05, y - r * 0.3, r * 0.7, r * 0.9, L.hair);
  } else if (hs === 'curly') {
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.9 + i * 0.18); circle(ctx, x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.42, L.hair); }
  }
  if (L.beard) {
    ctx.fillStyle = L.beardColor || L.hair;
    ctx.beginPath(); ctx.arc(x + r * 0.35, y + r * 0.45, r * 0.85 * (L.beard === 'long' ? 1.2 : 1), 0, Math.PI); ctx.fill();
    if (L.beard === 'long') rect(ctx, x - r * 0.2, y + r * 0.6, r * 1.1, r * 1.3, L.beardColor || L.hair);
  }
  if (L.mustache) {
    const big = L.mustache === 'huge';
    rect(ctx, x + r * 0.15, y + r * 0.25, r * (big ? 1.25 : 0.9), r * (big ? 0.55 : 0.35), L.beardColor || L.hair);
  }
  // eye + brow
  if (!lying) {
    rect(ctx, x + r * 0.45, y - r * 0.2, Math.max(1, s), Math.max(2, 2 * s), '#141018');
    rect(ctx, x + r * 0.25, y - r * 0.5, Math.max(2, 2.5 * s), Math.max(1, s), L.brow || '#2a1a14');
  } else {
    rect(ctx, x + r * 0.3, y - r * 0.1, 2 * s, 1, '#141018');
  }
  // headgear
  const hg = L.headgear;
  if (hg) {
    const col = hg.color;
    if (hg.type === 'band') line(ctx, x - r, y - r * 0.45, x + r * 0.8, y - r * 0.55, 2 * s, col);
    else if (hg.type === 'wreath') { for (let i = 0; i < 5; i++) circle(ctx, x - r * 0.9 + i * r * 0.4, y - r * 0.7 - (i === 2 ? 0.6 : 0), 1.4 * s, col); }
    else if (hg.type === 'cap') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 1.05, Math.PI, Math.PI * 2); ctx.fill(); rect(ctx, x, y - r * 0.35, r * 1.4, 2 * s, col); }
    else if (hg.type === 'hood') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - r * 0.2, y, r * 1.3, Math.PI * 0.6, Math.PI * 2.1); ctx.fill(); }
    else if (hg.type === 'crown') { rect(ctx, x - r * 0.8, y - r * 1.2, r * 1.6, 3 * s, col); for (let i = 0; i < 3; i++) rect(ctx, x - r * 0.8 + i * r * 0.65, y - r * 1.6, 1.5 * s, 3 * s, col); }
    else if (hg.type === 'tophat') { rect(ctx, x - r * 1.1, y - r * 0.9, r * 2.3, 2 * s, col); rect(ctx, x - r * 0.75, y - r * 2.1, r * 1.5, r * 1.3, col); }
    else if (hg.type === 'wizard') { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - r * 1.2, y - r * 0.5); ctx.lineTo(x + r * 1.1, y - r * 0.5); ctx.lineTo(x - r * 0.6, y - r * 2.6); ctx.closePath(); ctx.fill(); }
    else if (hg.type === 'fez') { rect(ctx, x - r * 0.7, y - r * 1.5, r * 1.4, r * 1.0, col); }
    else if (hg.type === 'beanie') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.3, r * 1.08, Math.PI, Math.PI * 2); ctx.fill(); rect(ctx, x - r * 1.1, y - r * 0.45, r * 2.1, 2 * s, shade(col, -0.2)); }
  }
}

// alpha threshold + 1px outline => crisp pixel art
function crisp(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] >= 110) { solid[i] = 1; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) {
      d[i * 4] = OUTLINE[0]; d[i * 4 + 1] = OUTLINE[1]; d[i * 4 + 2] = OUTLINE[2]; d[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Builds a sprite-strip canvas for a look. Returns { canvas, fw, fh, frames: {name:{i, hand, back}} } */
export function buildFighterSheet(look) {
  const s = look.s || 1;
  const fw = Math.ceil(FRAME_W * s), fh = Math.ceil(FRAME_H * s);
  const names = FRAME_NAMES;
  const canvas = document.createElement('canvas');
  canvas.width = fw * names.length; canvas.height = fh;
  const ctx = canvas.getContext('2d');
  const frames = {};
  names.forEach((n, i) => {
    const tmp = document.createElement('canvas'); tmp.width = fw; tmp.height = fh;
    const t = tmp.getContext('2d');
    const meta = drawPuppet(t, POSES[n], look, fw / 2 - 2 * s, fh - 4 * s);
    crisp(t, fw, fh);
    ctx.drawImage(tmp, i * fw, 0);
    frames[n] = { i, hand: meta.hand, back: meta.back };
  });
  return { canvas, fw, fh, frames, footY: fh - 4 * s };
}

export function registerFighter(scene, key, look) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const sheet = buildFighterSheet(look);
  const tex = scene.textures.addCanvas(key, sheet.canvas);
  FRAME_NAMES.forEach((n, i) => tex.add(n, 0, i * sheet.fw, 0, sheet.fw, sheet.fh));
  scene.registry.set('sheet:' + key, { fw: sheet.fw, fh: sheet.fh, frames: sheet.frames, footY: sheet.footY });
  return sheet;
}
