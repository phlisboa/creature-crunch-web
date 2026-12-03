import * as Phaser from 'phaser';
import agoraFar from '../assets/bg/agora_far.jpg';
import agoraFloor from '../assets/bg/agora_floor.jpg';

// Painted backgrounds per stage style: a far layer (sky + buildings, parallax 0.5) and a floor
// strip that scrolls with the fighters. Both are mirror-tiled so they loop without seams.
export const PAINTED_BG = {
  agora: { far: agoraFar, floor: agoraFloor, floorY: 336 },
};
export function preloadPaintedBg(scene) {
  for (const k in PAINTED_BG) {
    if (!scene.textures.exists('bgp_' + k + '_far')) scene.load.image('bgp_' + k + '_far', PAINTED_BG[k].far);
    if (!scene.textures.exists('bgp_' + k + '_floor')) scene.load.image('bgp_' + k + '_floor', PAINTED_BG[k].floor);
  }
}
/** Adds painted layers if the stage style has art. Returns true on success. */
export function addPaintedBackground(scene, stage, worldW = stage.length) {
  const d = PAINTED_BG[stage.theme.style];
  if (!d || !scene.textures.exists('bgp_' + stage.theme.style + '_far')) return false;
  const k = 'bgp_' + stage.theme.style;
  [k + '_far', k + '_floor'].forEach((t) => scene.textures.get(t).setFilter(Phaser.Textures.FilterMode.LINEAR));
  const farW = (worldW - 960) * 0.5 + 960;
  const far = scene.add.tileSprite(0, 0, farW, d.floorY + 8, k + '_far').setOrigin(0).setScrollFactor(0.5).setDepth(-3000);
  const floor = scene.add.tileSprite(0, d.floorY, worldW, 540 - d.floorY, k + '_floor').setOrigin(0).setScrollFactor(1).setDepth(-2800);
  // soft blend where the floor meets the buildings
  const g = scene.add.graphics().setScrollFactor(0).setDepth(-2790);
  for (let i = 0; i < 10; i++) { g.fillStyle(0x140a24, 0.22 * (1 - i / 10)); g.fillRect(0, d.floorY + i, 960, 1); }
  return { far, floor };
}

// Procedural parallax backgrounds, painted at 1x and displayed at 2x (pixel art).
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const H = 270;

function grad(ctx, w, cols) {
  const g = ctx.createLinearGradient(0, 0, 0, 175);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, H);
}
function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

function column(ctx, x, y, h, c, c2) {
  rect(ctx, x - 1, y, 12, 4, c2); rect(ctx, x, y + 4, 10, h - 8, c);
  for (let i = 2; i < 10; i += 3) rect(ctx, x + i, y + 4, 1, h - 8, c2);
  rect(ctx, x - 1, y + h - 4, 12, 4, c2);
}

export function buildBackground(scene, key, stage) {
  const T = stage.theme;
  const worldW = stage.length;
  const r = rng(stage.id * 977);
  const make = (w) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = H; return c; };

  // ---- FAR layer (parallax 0.25) ----
  const farW = ((worldW - 960) * 0.25 + 960) / 2 + 4;
  const far = make(farW); let ctx = far.getContext('2d');
  grad(ctx, farW, T.sky);
  // stars / snow / embers
  for (let i = 0; i < farW / 4; i++) rect(ctx, r() * farW, r() * 110, 1, 1, T.style === 'abyss' ? '#ff6a5a' : 'rgba(255,255,255,0.7)');
  // moon / sun
  const mx = farW * 0.35;
  ctx.fillStyle = T.style === 'orchard' ? '#ffe2a0' : T.style === 'abyss' ? '#ff2a3a' : '#f4ecd0';
  ctx.beginPath(); ctx.arc(mx, 50, T.style === 'orchard' ? 26 : 16, 0, Math.PI * 2); ctx.fill();
  if (T.style === 'abyss' || T.style === 'orchard' || T.style === 'winter') {
    // mountains
    ctx.fillStyle = T.far;
    ctx.beginPath(); ctx.moveTo(0, 160);
    for (let x = 0; x <= farW; x += 20) ctx.lineTo(x, 90 + Math.sin(x * 0.013) * 25 + r() * 18);
    ctx.lineTo(farW, 175); ctx.lineTo(0, 175); ctx.fill();
    if (T.style === 'winter') for (let x = 0; x < farW; x += 20) rect(ctx, x, 92 + Math.sin(x * 0.013) * 25, 10, 3, '#dfe8ff');
  } else {
    let x = 0;
    while (x < farW) {
      const w = 14 + r() * 30, h = 40 + r() * 80;
      rect(ctx, x, 165 - h, w, h, T.far);
      if (T.style === 'agora' && r() < 0.3) { // temple silhouettes
        ctx.fillStyle = T.far; ctx.beginPath(); ctx.moveTo(x - 4, 165 - h); ctx.lineTo(x + w / 2, 150 - h); ctx.lineTo(x + w + 4, 165 - h); ctx.fill();
      }
      for (let wy = 170 - h; wy < 160; wy += 6) for (let wx = x + 2; wx < x + w - 2; wx += 5) if (r() < 0.25) rect(ctx, wx, wy, 2, 2, r() < 0.5 ? T.neon[1] : T.neon[2]);
      x += w + 2;
    }
  }

  // ---- MID layer (parallax 0.55) ----
  const midW = ((worldW - 960) * 0.55 + 960) / 2 + 4;
  const mid = make(midW); ctx = mid.getContext('2d');
  let x = 0;
  while (x < midW) {
    const w = 40 + r() * 60, h = 70 + r() * 60;
    if (T.style === 'orchard') {
      // apple trees
      rect(ctx, x + w / 2 - 3, 175 - h * 0.6, 6, h * 0.6, '#4a2a1a');
      ctx.fillStyle = '#2a5a2a'; ctx.beginPath(); ctx.arc(x + w / 2, 175 - h * 0.65, w * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a7a32'; ctx.beginPath(); ctx.arc(x + w / 2 - 6, 170 - h * 0.7, w * 0.3, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) rect(ctx, x + w / 2 + (r() - 0.5) * w * 0.7, 175 - h * 0.65 + (r() - 0.5) * w * 0.6, 3, 3, '#e83a2a');
    } else if (T.style === 'abyss') {
      // broken pillars & floating rocks
      rect(ctx, x + 10, 175 - h, 14, h, T.mid);
      ctx.fillStyle = T.mid; ctx.beginPath(); ctx.moveTo(x + 6, 175 - h); ctx.lineTo(x + 28, 175 - h - 8); ctx.lineTo(x + 24, 175 - h + 6); ctx.fill();
      rect(ctx, x + 40 + r() * 20, 40 + r() * 50, 14 + r() * 10, 6, T.mid);
    } else {
      rect(ctx, x, 175 - h, w, h, T.mid);
      for (let wy = 180 - h; wy < 165; wy += 9) for (let wx = x + 4; wx < x + w - 6; wx += 8) {
        const lit = r() < 0.4;
        rect(ctx, wx, wy, 4, 5, lit ? (T.style === 'winter' ? '#ffd88a' : T.neon[Math.floor(r() * 3)]) : 'rgba(0,0,0,0.35)');
      }
      if (T.style === 'winter') rect(ctx, x, 175 - h - 2, w, 3, '#e8f0ff');
    }
    x += w + 6 + r() * 20;
  }

  // ---- NEAR layer (walls + floor, parallax 1.0) ----
  const nearW = worldW / 2 + 4;
  const near = make(nearW); ctx = near.getContext('2d');
  const wallTop = 70, floorTop = 168;
  // wall
  for (let wx = 0; wx < nearW; wx += 220) {
    const seg = Math.floor(wx / 220);
    const hasWall = T.style !== 'orchard' && T.style !== 'abyss' ? (seg % 3 !== 2) : (seg % 4 === 0);
    if (!hasWall) continue;
    rect(ctx, wx, wallTop, 180, floorTop - wallTop, T.wall);
    // bricks
    for (let by = wallTop + 4; by < floorTop; by += 6) for (let bx = wx + ((by / 6) % 2) * 6; bx < wx + 178; bx += 12) rect(ctx, bx, by, 11, 1, 'rgba(0,0,0,0.18)');
    rect(ctx, wx, wallTop, 180, 5, T.trim);
    if (T.style === 'agora') {
      column(ctx, wx + 12, wallTop + 5, floorTop - wallTop - 5, '#d8d0c0', '#b0a898');
      column(ctx, wx + 158, wallTop + 5, floorTop - wallTop - 5, '#d8d0c0', '#b0a898');
      // neon sign
      const c = T.neon[seg % 3];
      ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(wx + 50, wallTop + 22, 80, 24);
      ctx.fillStyle = c; ctx.font = '10px monospace'; ctx.fillText(['ΣΟΦΙΑ', 'ΛΟΓΟΣ', 'ΑΓΟΡΑ', 'ΚΑΦΕ'][seg % 4], wx + 62, wallTop + 38);
      rect(ctx, wx + 70, floorTop - 40, 40, 40, 'rgba(0,0,0,0.5)'); // doorway
    } else if (T.style === 'lab') {
      // shelves with glowing flasks
      for (let sy = wallTop + 24; sy < floorTop - 20; sy += 28) {
        rect(ctx, wx + 20, sy, 140, 3, '#5a4030');
        for (let fx = wx + 24; fx < wx + 156; fx += 14) if (r() < 0.7) {
          const c = T.neon[Math.floor(r() * 3)];
          rect(ctx, fx, sy - 9, 7, 9, c); rect(ctx, fx + 2, sy - 13, 3, 4, '#c8c8c8');
          rect(ctx, fx + 1, sy - 8, 2, 3, 'rgba(255,255,255,0.6)');
        }
      }
      // furnace
      rect(ctx, wx + 70, floorTop - 34, 40, 34, '#2a201a'); rect(ctx, wx + 78, floorTop - 22, 24, 14, '#ff7a2a'); rect(ctx, wx + 82, floorTop - 18, 16, 6, '#ffd06a');
    } else if (T.style === 'winter') {
      // palace facade: arched windows, gold trim
      for (let ax = wx + 14; ax < wx + 170; ax += 34) {
        rect(ctx, ax, wallTop + 20, 18, 34, '#ffd88a'); ctx.fillStyle = '#ffd88a'; ctx.beginPath(); ctx.arc(ax + 9, wallTop + 20, 9, Math.PI, 0); ctx.fill();
        rect(ctx, ax + 8, wallTop + 12, 2, 42, T.wall); rect(ctx, ax, wallTop + 36, 18, 2, T.wall);
        rect(ctx, ax - 2, wallTop + 56, 22, 3, T.trim);
      }
      rect(ctx, wx, floorTop - 6, 180, 6, '#e8f0ff');
    } else {
      rect(ctx, wx + 20, wallTop + 30, 140, 40, 'rgba(0,0,0,0.25)');
    }
  }
  // floor
  rect(ctx, 0, floorTop, nearW, H - floorTop, T.floor);
  for (let fy = floorTop; fy < H; fy += 12) {
    rect(ctx, 0, fy, nearW, 1, T.line);
    const off = ((fy - floorTop) / 12) % 2 ? 0 : 16;
    for (let fx = off; fx < nearW; fx += 32) rect(ctx, fx, fy, 1, 12, T.line);
  }
  for (let i = 0; i < nearW / 6; i++) rect(ctx, r() * nearW, floorTop + r() * (H - floorTop), 2, 1, T.floor2);
  rect(ctx, 0, floorTop, nearW, 3, 'rgba(0,0,0,0.35)');
  if (T.style === 'winter') for (let i = 0; i < nearW / 3; i++) rect(ctx, r() * nearW, floorTop + r() * (H - floorTop), 2, 2, '#ffffff');
  if (T.style === 'abyss') for (let i = 0; i < nearW / 40; i++) { // cracks glowing
    let cx = r() * nearW, cy = floorTop + 10 + r() * 80;
    for (let k = 0; k < 6; k++) { const nx = cx + 4 + r() * 6, ny = cy + (r() - 0.5) * 6; ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(nx, ny); ctx.stroke(); cx = nx; cy = ny; }
  }

  const add = (k, c) => { if (scene.textures.exists(k)) scene.textures.remove(k); scene.textures.addCanvas(k, c); };
  add(key + '_far', far); add(key + '_mid', mid); add(key + '_near', near);
  return { farW, midW, nearW };
}
