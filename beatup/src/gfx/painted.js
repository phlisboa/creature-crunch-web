// Painted sprites (SaGa Frontier 2-lite): 6 illustrated poses per character, animated with
// tween-like transforms (lean, squash, bob). To add a character:
//   1. drop a 6-pose sheet in art/raw (or build one with tools/compose_sheet.py)
//   2. python3 tools/slice_sheet.py art/raw/<id>_sheet.png src/assets/art/<id> --height 300
//   3. import it below and add it to PAINTED.  Characters without art fall back to the puppet.
import * as Phaser from 'phaser';
import dioPng from '../assets/art/diogenes.png';
import dioJson from '../assets/art/diogenes.json';
import hypPng from '../assets/art/hypatia.png';
import hypJson from '../assets/art/hypatia.json';
import tesPng from '../assets/art/tesla.png';
import tesJson from '../assets/art/tesla.json';

// display: on-screen height (px) of the idle pose
export const PAINTED = {
  diogenes: { png: dioPng, json: dioJson, display: 150 },
  hypatia: { png: hypPng, json: hypJson, display: 146 },
  tesla: { png: tesPng, json: tesJson, display: 150 },
};

// puppet frame name -> [pose, rotation deg, scaleX, scaleY, dy]
const P = (pose, rot = 0, sx = 1, sy = 1, dy = 0) => ({ pose, rot, sx, sy, dy });
export const POSE_MAP = {
  idle0: P('idle'), idle1: P('idle', 0, 1.01, 0.985),
  walk0: P('walk'), walk1: P('walk', 0, 1, 1, -4), walk2: P('idle'), walk3: P('idle', 0, 1, 1, -4),
  run0: P('walk', 7), run1: P('walk', 7, 1, 1, -6), run2: P('attack1', 6, 0.92), run3: P('walk', 7, 1, 1, -6),
  jab0: P('idle', -4, 0.98), jab1: P('attack1'), cross: P('attack1', 2, 1.05),
  upper: P('attack1', -16, 1, 1.04, -6), kick: P('attack2'), jkick: P('attack2', 12),
  jump: P('walk', -6, 0.97, 1.04), fall: P('hurt', -38), hurt0: P('hurt'), hurt1: P('hurt', -7, 1.02, 0.98),
  down: P('down'), getup: P('hurt', 14, 1, 0.82),
  grab: P('attack1', 0, 0.86), knee: P('attack2', -12, 0.88), throw: P('attack1', -22),
  spin: P('attack2', 0, 1, 1, -4), swing0: P('idle', -12), swing1: P('attack1', 8, 1.06),
  victory: P('idle', 0, 1, 1.05), slam: P('attack1', 22), cast: P('attack1', -8, 1, 1.03), block: P('hurt', 5, 0.95),
};

export function preloadPainted(scene) {
  for (const id in PAINTED) if (!scene.textures.exists('paint_' + id)) scene.load.image('paint_' + id, PAINTED[id].png);
}

export function registerPainted(scene) {
  for (const id in PAINTED) {
    if (!scene.textures.exists('paint_' + id)) continue;
    const tex = scene.textures.get('paint_' + id);
    const def = PAINTED[id];
    const frames = {};
    for (const f of def.json.frames) {
      if (!tex.has(f.name)) tex.add(f.name, 0, f.x, f.y, f.w, f.h);
      frames[f.name] = f;
    }
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    scene.registry.set('paint:' + id, { key: 'paint_' + id, frames, scale: def.display / def.json.idleHeight });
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
    if (spr.frame.name !== f.name) spr.setFrame(f.name);
    spr.setOrigin(f.ax, 1).setScale(k);
    return spr;
  };
  return spr.pose('idle');
}
