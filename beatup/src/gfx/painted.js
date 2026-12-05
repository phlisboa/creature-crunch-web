// Painted sprites (SaGa Frontier 2-lite).
//
// Two layers of art per character:
//   1. BASE: 6 illustrated poses (idle, walk, attack1, attack2, hurt, down) from art/raw/<id>_sheet.png.
//   2. CLIPS (optional): many frames per action, sliced from art/raw/anim/<id>/<action>.png by
//      tools/slice_anim.py into src/assets/art/<id>_anim.{png,json}. Picked up automatically.
// On top of whichever frame is shown, a procedural layer adds squash & stretch, lean, bob, flips,
// after-image trails, smears and footstep dust. Without clips, the procedural layer also fakes the
// in-between poses from the 6 base poses, so every character animates even before it has clip art.
import * as Phaser from 'phaser';
import dioPng from '../assets/art/diogenes.png';
import dioJson from '../assets/art/diogenes.json';
import hypPng from '../assets/art/hypatia.png';
import hypJson from '../assets/art/hypatia.json';
import tesPng from '../assets/art/tesla.png';
import tesJson from '../assets/art/tesla.json';

// Optional clip atlases: src/assets/art/<id>_anim.png + .json (absent until the art arrives).
const ANIM_PNG = import.meta.glob('../assets/art/*_anim.png', { eager: true, query: '?url', import: 'default' });
const ANIM_JSON = import.meta.glob('../assets/art/*_anim.json', { eager: true, import: 'default' });
const animFor = (id) => {
  const png = ANIM_PNG[`../assets/art/${id}_anim.png`], json = ANIM_JSON[`../assets/art/${id}_anim.json`];
  return png && json ? { png, json } : null;
};

// display: on-screen height (px) of the idle pose. trail: after-image colour.
export const PAINTED = {
  diogenes: { png: dioPng, json: dioJson, display: 150, trail: 0xffc45a },
  hypatia: { png: hypPng, json: hypJson, display: 146, trail: 0x6f9cff },
  tesla: { png: tesPng, json: tesJson, display: 150, trail: 0x7fdcff },
};

// How each clip plays. loop: fps-driven cycle. Others are driven by the action's progress (0..1).
export const CLIPS = {
  idle: { fps: 7, loop: true }, walk: { fps: 11, loop: true }, run: { fps: 16, loop: true },
  jump_squat: {}, jump_rise: { fps: 10 }, jump_apex: {}, jump_fall: { fps: 10 }, land: {},
  jab: {}, cross: {}, upper: {}, kick: {}, jkick: { fps: 14 }, dash: {}, swing: {},
  hurt: {}, knock_rise: {}, knock_fall: {}, bounce: {}, down: {}, getup: {},
  grab: {}, knee: {}, throw: {}, special: { fps: 14, loop: true }, victory: { fps: 6, loop: true },
};

// Fallback when a character has no clip for an action: base pose name + static transform.
// puppet frame name -> [pose, rotation deg, scaleX, scaleY, dy]
const P = (pose, rot = 0, sx = 1, sy = 1, dy = 0) => ({ pose, rot, sx, sy, dy });
export const POSE_MAP = {
  idle0: P('idle'), idle1: P('idle'),
  walk0: P('walk'), walk1: P('walk'), walk2: P('idle'), walk3: P('idle'),
  run0: P('walk'), run1: P('walk'), run2: P('idle'), run3: P('idle'),
  jab0: P('idle', -4, 0.98), jab1: P('attack1'), cross: P('attack1', 2, 1.05),
  upper: P('attack1', -16, 1, 1.04, -6), kick: P('attack2'), jkick: P('attack2', 12),
  jump: P('walk', -6, 0.97, 1.04), fall: P('hurt', -38), hurt0: P('hurt'), hurt1: P('hurt', -7, 1.02, 0.98),
  down: P('down'), getup: P('hurt', 14, 1, 0.82),
  grab: P('attack1', 0, 0.86), knee: P('attack2', -12, 0.88), throw: P('attack1', -22),
  spin: P('attack2', 0, 1, 1, -4), swing0: P('idle', -12), swing1: P('attack1', 8, 1.06),
  victory: P('idle', 0, 1, 1.05), slam: P('attack1', 22), cast: P('attack1', -8, 1, 1.03), block: P('hurt', 5, 0.95),
};

export function preloadPainted(scene) {
  for (const id in PAINTED) {
    if (!scene.textures.exists('paint_' + id)) scene.load.image('paint_' + id, PAINTED[id].png);
    const a = animFor(id);
    if (a && !scene.textures.exists('anim_' + id)) scene.load.image('anim_' + id, a.png);
  }
}

export function registerPainted(scene) {
  for (const id in PAINTED) {
    if (!scene.textures.exists('paint_' + id)) continue;
    const tex = scene.textures.get('paint_' + id);
    const def = PAINTED[id];
    const frames = {};
    for (const f of def.json.frames) {
      if (!tex.has(f.name)) tex.add(f.name, 0, f.x, f.y, f.w, f.h);
      frames[f.name] = { ...f, key: 'paint_' + id, k: 1 };
    }
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    // clip atlas: frames named "<clip>_<i>"; json.idleHeight lets clips share the base scale
    const clips = {};
    const a = animFor(id);
    if (a && scene.textures.exists('anim_' + id)) {
      const at = scene.textures.get('anim_' + id);
      at.setFilter(Phaser.Textures.FilterMode.LINEAR);
      const k = def.json.idleHeight / a.json.idleHeight;
      for (const f of a.json.frames) {
        if (!at.has(f.name)) at.add(f.name, 0, f.x, f.y, f.w, f.h);
        frames[f.name] = { ...f, key: 'anim_' + id, k };
      }
      for (const c in a.json.clips) clips[c] = a.json.clips[c];
    }
    scene.registry.set('paint:' + id, { id, key: 'paint_' + id, frames, clips, trail: def.trail, scale: def.display / def.json.idleHeight });
  }
}

export const hasPainted = (scene, id) => !!scene.registry.get('paint:' + id);

/** Menu/portrait sprite for a painted character: feet at (x, y), idle pose `height` px tall.
 *  Returns null when the character has no painted art. Call .pose(name) to change pose. */
export function paintedSprite(scene, x, y, id, height) {
  const p = scene.registry.get('paint:' + id);
  if (!p) return null;
  const spr = scene.add.image(x, y, p.key, 'idle');
  const k = height / p.frames.idle.h;
  spr.pose = (name) => {
    const f = p.frames[name] || p.frames.idle;
    if (spr.texture.key !== f.key) spr.setTexture(f.key, f.name);
    else if (spr.frame.name !== f.name) spr.setFrame(f.name);
    spr.setOrigin(f.ax, 1).setScale(k * f.k);
    return spr;
  };
  // idle clip loop in menus when available
  if (p.clips.idle) {
    const fr = p.clips.idle;
    scene.time.addEvent({ delay: 1000 / CLIPS.idle.fps, loop: true, callback: () => { if (spr.active && spr.idleLoop !== false) spr.pose(fr[Math.floor(scene.time.now / (1000 / CLIPS.idle.fps)) % fr.length]); } });
  }
  return spr.pose('idle');
}

// ------------------------------------------------------------------------------------------
// Animation brain
// ------------------------------------------------------------------------------------------
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
// actions whose transforms must not be smoothed (impacts need their first frame at full strength)
const SNAP_ACTS = new Set(['jab', 'cross', 'upper', 'kick', 'swing', 'throw', 'knee', 'jkick', 'hurt', 'knock_rise', 'knock_fall', 'down', 'land', 'jump_squat', 'special']);

/** Which action is the fighter performing, and how far into it? */
function actionOf(F) {
  const st = F.state, fn = F.frameName || 'idle0';
  if (st === 'jumpsquat') return { name: 'jump_squat', t: F.t };
  if (st === 'land') return { name: 'land', t: F.t };
  if (st === 'jump') {
    if (F.move) return { name: 'jkick', t: F.mt || 0 };
    return { name: F.vz > 170 ? 'jump_rise' : F.vz < -170 ? 'jump_fall' : 'jump_apex', t: F.t };
  }
  if (st === 'hurt' || st === 'grabbed') return { name: 'hurt', t: F.t };
  if (st === 'fall') return { name: F.vz > 0 ? 'knock_rise' : 'knock_fall', t: F.t };
  if (st === 'down' || st === 'dead' || st === 'ko') return { name: 'down', t: F.t };
  if (st === 'getup' || st === 'pickup') return { name: 'getup', t: F.t, prog: clamp01(F.t / (st === 'pickup' ? 160 : 330)) };
  if (st === 'victory' || st === 'taunt') return { name: 'victory', t: F.t };
  if (st === 'special') return { name: 'special', t: F.t, prog: clamp01(F.t / 700) };
  if (st === 'grab') return F.move ? { name: 'knee', t: F.mt, prog: clamp01(F.mt / 260) } : { name: 'grab', t: F.t };
  if (F.team === 'player' && st === 'attack' && F.move) {
    const m = F.move, id = m.id === 'swing2' ? 'swing' : m.id;
    const lead = m.seq.length > 1 ? m.seq[0][1] / F.moveDur : 0;
    return { name: id, t: F.mt, prog: clamp01(F.mt / F.moveDur), lead, impactT: F.mt - (m.seq.length > 1 ? m.seq[0][1] : 0) };
  }
  if (st === 'dash') return { name: 'run', t: F.t };
  if (st === 'walk' && F.skidding) return { name: 'skid', t: F.t };
  if (fn.startsWith('run')) return { name: 'run', t: F.t };
  if (fn.startsWith('walk')) return { name: 'walk', t: F.t };
  if (fn.startsWith('idle')) return { name: 'idle', t: F.t };
  // enemy attacks etc: map the puppet frame onto a clip name
  const alias = { jab0: 'jab', jab1: 'jab', cross: 'cross', upper: 'upper', kick: 'kick', jkick: 'jkick', throw: 'throw', cast: 'special', slam: 'special', spin: 'special' };
  const lead = fn === 'jab0' || fn === 'throw' || fn === 'swing0';
  return { name: alias[fn] || fn, t: F.t, prog: lead ? 0.05 : 0.8, lead: lead ? 0.5 : 0, impactT: lead ? -1 : F.t };
}

function clipFrame(p, act) {
  const fr = p.clips[act.name];
  if (!fr || !fr.length) return null;
  const c = CLIPS[act.name] || {};
  const n = fr.length;
  let i;
  if (c.loop) i = Math.floor((act.name === 'idle' ? performance.now() : act.t) * (c.fps / 1000)) % n;
  else if (act.prog !== undefined) {
    // first frame = anticipation (its share = the move's wind-up), the rest spread over the impact
    if (act.lead && n > 1) i = act.prog < act.lead ? 0 : 1 + Math.floor(clamp01((act.prog - act.lead) / (1 - act.lead)) * (n - 1));
    else i = Math.floor(act.prog * n);
  } else if (c.fps) i = Math.floor(act.t * c.fps / 1000);
  else i = Math.floor(clamp01(act.t / 140) * n);
  return fr[Math.max(0, Math.min(n - 1, i))];
}

/** Spawn a fading copy of the sprite (after-image / smear). */
export function ghost(F, { alpha = 0.35, life = 160, tint, sx = 1, sy = 1, dx = 0, fill = true, normal = false } = {}) {
  const s = F.sprite;
  if (!s.visible || !s.frame) return;
  const g = F.scene.add.image(s.x + dx, s.y, s.texture.key, s.frame.name)
    .setOrigin(s.originX, s.originY).setScale(s.scaleX * sx, s.scaleY * sy).setRotation(s.rotation)
    .setFlipX(s.flipX).setAlpha(alpha).setDepth(s.depth - 0.5);
  if (tint !== undefined) { g.setTint(tint); if (fill) g.setTintMode(1); }
  g.setBlendMode(normal ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD);
  F.scene.tweens.add({ targets: g, alpha: 0, scaleX: g.scaleX * (sx > 1 ? 1.08 : 1), duration: life, onComplete: () => g.destroy() });
}

/**
 * Per-frame render for painted fighters. Chooses the frame (clip frame, else base pose) and layers
 * procedural motion on top. Called from Fighter.render() after x/y/flip are set.
 */
export function animatePainted(F) {
  const s = F.sprite, p = F.paint, now = F.scene.time.now;
  const act = actionOf(F);
  const clipName = clipFrame(p, act);
  const real = !!clipName; // drawn frame exists: keep procedural motion subtle
  const m = POSE_MAP[F.frameName] || POSE_MAP.idle0;
  let pose = clipName || m.pose;
  let rot = real ? 0 : m.rot, sx = real ? 1 : m.sx, sy = real ? 1 : m.sy, dy = real ? 0 : m.dy, dx = 0;
  let pivot = 0; // 0 = feet, >0 = rotate around a point this fraction up the body
  const fx = F.scene.fx, A = F.anim || (F.anim = { step: 0, ghostAt: 0, impact: null, land: 0 });
  const trail = F.team === 'player' ? p.trail : (F.baseTint || 0x9a7aff);
  const speed = Math.hypot(F.vx || 0, F.vy || 0);
  // mesh deformation (frame px, see skin.js). With a skin, leans bend the spine instead of tilting the feet.
  const skin = !!F.skin;
  const D = { bend: 0, lunge: 0, breathe: 0, bulge: 0, flutter: 0, wind: 0, hair: 1, kick: (A.def && A.def.kick) || 0 };

  switch (act.name) {
    case 'idle': {
      const b = Math.sin(now / 260);
      if (skin) { D.breathe = 0.5 + b * 0.5; D.bend = Math.sin(now / 780) * 3; D.wind = Math.sin(now / 900) * 1.5; sy *= 1 + b * 0.006; }
      else { sy *= 1 + b * 0.014; sx *= 1 - b * 0.006; if (!real) rot += Math.sin(now / 780) * 0.8; }
      break;
    }
    case 'walk': {
      const per = 520, ph = (act.t % per) / per * Math.PI * 2;
      const step = Math.abs(Math.sin(ph));
      dy -= step * (real ? 2 : 5);
      sy *= 1 + (step - 0.5) * 0.03; sx *= 1 - (step - 0.5) * 0.02;
      if (!real) { rot += Math.sin(ph) * (skin ? 0.8 : 2.2); pose = Math.sin(ph) > 0 ? 'walk' : 'idle'; }
      if (skin) { D.bend = 6 + Math.sin(ph * 2) * 4; D.breathe = 0.4; D.bulge = (0.5 - step) * 0.03; }
      break;
    }
    case 'run': {
      const per = 300, ph = (act.t % per) / per * Math.PI * 2;
      const air = Math.abs(Math.sin(ph)); // 0 = foot contact, 1 = flight
      dy -= air * (real ? 4 : 10);
      rot += (skin ? (real ? 2 : 4) : (real ? 4 : 11)) + Math.sin(ph * 2) * 1.5;
      if (skin) { D.bend = (real ? 14 : 34) + Math.sin(ph * 2) * 6; D.flutter = 2.5; D.bulge = (1 - air) * 0.05 - air * 0.02; }
      const contact = 1 - air;
      sx *= 1 + contact * 0.07 - air * 0.04; sy *= 1 - contact * 0.08 + air * 0.06;
      if (!real) pose = Math.sin(ph) > 0 ? 'walk' : 'idle';
      const stepN = Math.floor(act.t / (per / 2));
      if (stepN !== A.step) { A.step = stepN; fx.dust(F.x - F.facing * 10, F.y, 2); }
      if (now - A.ghostAt > 55 && speed > 150) { A.ghostAt = now; A.wantGhost = { alpha: 0.28, life: 180, tint: trail }; }
      // kick-off: the first ~140 ms of a run lean hard into it and stretch forward
      const rs = F.runT !== undefined ? Math.max(0, 1 - F.runT / 140) : 0;
      if (rs) { rot += rs * (skin ? 5 : 9); sx *= 1 + rs * 0.08; sy *= 1 - rs * 0.05; if (skin) D.bend += rs * 16; }
      if (speed > 240 && now - (A.lineAt || 0) > 45) { A.lineAt = now; fx.speedLine && fx.speedLine(F.x - F.facing * 30, F.y - 20 - Math.random() * 100, F.facing); }
      break;
    }
    case 'skid': {
      // braking: lean back against the slide, feet planted, dust from gameplay code
      const v = Math.min(1, Math.abs(F.vx) / 300);
      rot -= (skin ? 4 : 9) * v; sx *= 1 + 0.06 * v; sy *= 1 - 0.06 * v; dy += 1;
      if (skin) { D.bend = -14 * v; D.flutter = 2; D.bulge = 0.05 * v; }
      if (!real) pose = 'walk';
      break;
    }
    case 'jump_squat': {
      const e = easeOut(clamp01(act.t / 55));
      sy *= 1 - 0.18 * e; sx *= 1 + 0.12 * e;
      if (skin) { D.bend = 18 * e; D.bulge = 0.08 * e; }
      if (!real) pose = 'idle';
      break;
    }
    case 'jump_rise': case 'jump_apex': case 'jump_fall': {
      const vz = F.vz || 0;
      if (F.flipJump && !F.move) {
        // running jump: forward somersault around the body centre
        const prog = clamp01(1 - (vz + 560) / 1120);
        rot = easeOut(prog) * 360; pivot = 0.5;
        const tuck = Math.sin(prog * Math.PI);
        sx *= 1 - tuck * 0.12; sy *= 1 - tuck * 0.18;
        if (!real) pose = tuck > 0.35 ? 'attack2' : 'walk';
        if (now - A.ghostAt > 40) { A.ghostAt = now; A.wantGhost = { alpha: 0.3, life: 200, tint: trail }; }
      } else {
        const st = Math.max(-1, Math.min(1, vz / 560));
        sy *= 1 + Math.abs(st) * 0.1; sx *= 1 - Math.abs(st) * 0.06;
        if (skin) { D.bend = lerp(16, -14, (st + 1) / 2); D.flutter = 1.5; }
        if (!real) {
          rot = lerp(skin ? 4 : 9, skin ? -3 : -8, (st + 1) / 2); // lean back rising, forward falling
          pose = 'walk';
          if (act.name === 'jump_apex') { sx *= 0.96; sy *= 0.94; rot = -2; }
        }
        if (act.name === 'jump_rise' && act.t < 120 && now - A.ghostAt > 45) { A.ghostAt = now; A.wantGhost = { alpha: 0.25, life: 150, tint: trail }; }
      }
      break;
    }
    case 'land': {
      const e = 1 - easeOut(clamp01(act.t / 120));
      sy *= 1 - (skin ? 0.14 : 0.22) * e; sx *= 1 + (skin ? 0.08 : 0.15) * e;
      if (skin) { D.bend = 22 * e; D.bulge = 0.12 * e; if (act.t < 20) D.kick = 0; }
      if (!real) pose = 'idle';
      break;
    }
    case 'jkick': {
      if (!real) rot = 10 + Math.min(1, act.t / 90) * 6;
      sx *= 1 + Math.max(0, 1 - act.t / 90) * 0.12;
      if (act.t < 140 && now - A.ghostAt > 35) { A.ghostAt = now; A.wantGhost = { alpha: 0.35, life: 140, tint: trail }; }
      break;
    }
    case 'dash': {
      rot += skin ? (real ? 2 : 5) : (real ? 4 : 10); sx *= 1.08; sy *= 0.95;
      if (skin) { D.bend = 30; D.lunge = 10; D.flutter = 3; }
      if (now - A.ghostAt > 35) { A.ghostAt = now; A.wantGhost = { alpha: 0.35, life: 200, tint: trail }; }
      if (now - (A.lineAt || 0) > 35) { A.lineAt = now; fx.speedLine && fx.speedLine(F.x - F.facing * 30, F.y - 20 - Math.random() * 100, F.facing); }
      if (Math.floor(act.t / 70) !== A.step) { A.step = Math.floor(act.t / 70); fx.dust(F.x - F.facing * 12, F.y, 1); }
      break;
    }
    case 'jab': case 'cross': case 'upper': case 'kick': case 'swing': case 'throw': case 'knee': {
      const it = act.impactT ?? act.t;
      if (it < 0) {
        // wind-up: coil back
        const w = clamp01(act.t / 60);
        if (skin) { D.lunge = -14 * w; D.bend = -6 * w; } else { rot -= 5 * w; dx -= 3 * w; }
        sx *= 1 - 0.04 * w; sy *= 1 + 0.02 * w;
        A.impact = null;
      } else {
        const k = Math.max(0, 1 - it / 90); // impact punch, decays in 90 ms
        if (skin) { D.lunge = 26 * k + 6; D.bend = 8 * k; sx *= 1 + 0.04 * k; dx += 2 * k; }
        else { sx *= 1 + 0.1 * k; dx += 6 * k; }
        sy *= 1 - 0.04 * k;
        if (act.name === 'upper') { sy *= 1 + 0.08 * k; dy -= 8 * k; }
        if (act.name === 'kick' && !real) rot -= 6 * k;
        if (A.impact !== F.move) { A.impact = F.move; D.kick = -260; A.wantGhost = { alpha: 0.4, life: 110, tint: 0xffffff, sx: 1.22, dx: -F.facing * 10 }; }
      }
      break;
    }
    case 'hurt': {
      const k = Math.max(0, 1 - act.t / 160);
      dx += Math.sin(act.t / 16) * 4 * k;
      if (skin) { D.bend = -26 * k; D.lunge = -10 * k; if (act.t < 20) D.kick = 320; }
      else if (!real) rot -= 6 * k;
      sx *= 1 - 0.05 * k; sy *= 1 + 0.03 * k;
      break;
    }
    case 'knock_rise': case 'knock_fall': {
      if (!real) {
        const vz = F.vz || 0;
        rot = lerp(-75, -25, clamp01((vz + 300) / 600)); pivot = 0.45;
        pose = 'hurt';
      }
      break;
    }
    case 'down': {
      const k = Math.max(0, 1 - act.t / 140);
      sy *= 1 - 0.18 * k; sx *= 1 + 0.08 * k;
      D.hair = 0.4;
      break;
    }
    case 'getup': {
      const pr = act.prog ?? 0;
      if (!real) {
        if (pr < 0.35) { pose = 'down'; sy *= 1 + pr * 0.6; }
        else { const e = easeOut((pr - 0.35) / 0.65); pose = 'hurt'; rot = lerp(22, 0, e); sy *= lerp(0.7, 1, e); }
      }
      break;
    }
    case 'special': {
      if (now - A.ghostAt > 45) { A.ghostAt = now; A.wantGhost = { alpha: 0.35, life: 220, tint: trail }; }
      sy *= 1 + Math.sin(now / 60) * 0.03;
      if (skin) { D.flutter = 4; D.wind = Math.sin(now / 80) * 6; }
      break;
    }
    case 'victory': {
      const h = Math.abs(Math.sin(now / 220));
      dy -= h * 8; sy *= 1 + h * 0.04;
      if (skin) { D.breathe = 1; D.bend = -6 * h; }
      break;
    }
    default: break;
  }

  // turn-around: squeeze the silhouette for ~100 ms when the fighter flips, so turning reads as a motion
  if (A.lastFacing !== undefined && A.lastFacing !== F.facing) A.turnAt = now;
  A.lastFacing = F.facing;
  if (A.turnAt && now - A.turnAt < 110) { const e = easeOut((now - A.turnAt) / 110); sx *= lerp(0.62, 1, e); sy *= lerp(1.04, 1, e); }

  // pose interpolation: locomotion transforms ease toward their target (tau ~35 ms) instead of
  // snapping when the action changes; strikes, hits and flips stay crisp.
  const dtR = Math.min(0.05, (F.scene.game.loop.delta || 16) / 1000);
  const crisp = pivot || SNAP_ACTS.has(act.name);
  const S = A.sm || (A.sm = { rot, dx, dy });
  S.rot = ((S.rot % 360) + 540) % 360 - 180;
  if (crisp) { S.rot = rot; S.dx = dx; S.dy = dy; }
  else {
    const k = 1 - Math.exp(-dtR * 28);
    S.rot += (rot - S.rot) * k; S.dx += (dx - S.dx) * k; S.dy += (dy - S.dy) * k;
    rot = S.rot; dx = S.dx; dy = S.dy;
  }

  A.def = D;
  // landing dust ring + run start/stop are triggered from gameplay code; here we only draw.
  const f = p.frames[pose] || p.frames[m.pose] || p.frames.idle;
  // cross-fade: when the drawn frame changes, the old frame lingers for a few frames and fades out,
  // so 6 painted poses read as a continuous motion instead of hard cuts
  if (A.lastPose && A.lastPose !== f.name && !SNAP_ACTS.has(act.name)) ghost(F, { alpha: real ? 0.35 : 0.45, life: real ? 70 : 95, normal: true });
  A.lastPose = f.name;
  if (s.texture.key !== f.key) s.setTexture(f.key, f.name);
  else if (s.frame.name !== f.name) s.setFrame(f.name);
  const flip = F.facing < 0;
  s.flipX = flip;
  const k = p.scale * f.k * (F.paintScale || 1);
  s.setScale(k * sx, k * sy);
  s.rotation = (rot * F.facing) * Math.PI / 180;
  if (pivot) {
    // rotate around a point up the body instead of the feet
    const h = f.h * k * sy;
    s.setOrigin(flip ? 1 - f.ax : f.ax, 1 - pivot);
    s.y -= h * pivot;
  } else s.setOrigin(flip ? 1 - f.ax : f.ax, 1);
  s.x += dx * F.facing;
  s.y += dy;
  if (A.wantGhost) { const g = A.wantGhost; A.wantGhost = null; ghost(F, g); }
}
