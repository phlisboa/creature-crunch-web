// Deformable "skin" for painted fighters (Phaser 4 Mesh2D).
//
// The painted Image sprite stays the source of truth (frame, origin, scale, rotation, flip, tint),
// but is drawn through a grid mesh so the body can BEND instead of only rotating rigidly:
//   - spine curve (lean bends at the hips, feet stay planted)
//   - follow-through: hair, beard and cloth lag behind motion on a spring
//   - breathing (chest swells), mid-body squash bulge, torso lunge on impact
// Deformation parameters are written each frame by animatePainted() into F.anim.def.
import * as Phaser from 'phaser';

const COLS = 4, ROWS = 10;

function buildIndices() {
  const idx = [];
  const W = COLS + 1;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = r * W + c, b = a + 1, d = a + W, e = d + 1;
      idx.push(a, d, b, 0, b, d, e, 0);
    }
  }
  return idx;
}

export class Skin {
  constructor(F) {
    this.F = F;
    const n = (COLS + 1) * (ROWS + 1);
    this.verts = new Array(n * 4).fill(0);
    const s = F.sprite;
    this.mesh = F.scene.add.mesh2d(s.x, s.y, s.texture.key, this.verts, buildIndices());
    this.mesh.setRenderAsTriangles(true);
    this.spring = { x: 0, v: 0, y: 0, vy: 0 }; // cloth/hair lag (px, in facing space)
    this.lastX = F.x; this.lastZ = F.z;
  }

  destroy() { this.mesh.destroy(); }

  /** Called after Fighter.render(): copy the sprite state into the mesh and hide the sprite. */
  sync() {
    const F = this.F, s = F.sprite, m = this.mesh;
    const dt = Math.min(0.05, (F.scene.game.loop.delta || 16) / 1000);
    const def = (F.anim && F.anim.def) || {};

    // --- secondary motion spring: driven by world velocity (drag) and vertical speed (float) ---
    const vx = (F.x - this.lastX) / Math.max(dt, 0.001);
    const vz = (F.z - this.lastZ) / Math.max(dt, 0.001);
    this.lastX = F.x; this.lastZ = F.z;
    const sp = this.spring;
    const targetX = Phaser.Math.Clamp(-vx * F.facing * 0.022, -9, 9) + (def.wind || 0);
    const targetY = Phaser.Math.Clamp(-vz * 0.012, -7, 7);
    // under-damped spring -> overshoot and settle (cloth feel)
    sp.v += ((targetX - sp.x) * 90 - sp.v * 9) * dt; sp.x += sp.v * dt;
    sp.vy += ((targetY - sp.y) * 80 - sp.vy * 8) * dt; sp.y += sp.vy * dt;
    if (def.kick) { sp.v += def.kick; def.kick = 0; }

    // --- source frame ---
    const fr = s.frame;
    if (m.texture.key !== s.texture.key) m.setTexture(s.texture.key);
    const u0 = fr.u0, u1 = fr.u1, v0 = fr.v0, v1 = fr.v1;
    const w = fr.cutWidth, h = fr.cutHeight;
    const sx = s.scaleX, sy = s.scaleY;
    const flip = s.flipX ? -1 : 1;
    const oxR = (flip > 0 ? s.originX : 1 - s.originX) * w, oy = s.originY * h; // pivot in unflipped frame px
    const cos = Math.cos(s.rotation), sin = Math.sin(s.rotation);
    const t = F.scene.time.now;

    const bend = def.bend || 0;        // px the head moves forward relative to the feet (spine curve)
    const lunge = def.lunge || 0;      // px the upper body throws forward (impact)
    const breathe = def.breathe || 0;  // 0..1 chest swell
    const bulge = def.bulge || 0;      // mid-body width change (squash)
    const flutter = def.flutter || 0;  // cloth ripple amplitude (px)
    const hairW = def.hair ?? 1;       // weight of the spring on the top band

    const V = this.verts;
    let k = 0;
    for (let r = 0; r <= ROWS; r++) {
      const fy = r / ROWS;            // 0 top .. 1 bottom of the frame
      const ny = 1 - fy;              // 0 feet .. 1 head
      for (let c = 0; c <= COLS; c++) {
        const fx = c / COLS;
        // facing space: x grows toward where the fighter looks, y down, origin at the pivot
        let px = fx * w - oxR;
        let py = fy * h - oy;
        // spine curve: quadratic so hips move a little and the head most
        px += bend * ny * ny + lunge * Math.max(0, ny - 0.35) / 0.65;
        // follow-through: cloth band (hem ~ 15-55% height) and hair band (top 20%)
        const cloth = Math.max(0, 1 - Math.abs(ny - 0.32) / 0.22);
        const hair = Math.max(0, (ny - 0.78) / 0.22) * hairW;
        px += sp.x * (cloth * 0.9 + hair * 1.1);
        py += sp.y * (cloth * 0.6 + hair * 0.8) * (ny > 0.05 ? 1 : 0);
        if (flutter) px += Math.sin(t / 70 + ny * 9) * flutter * cloth;
        // breathing: chest band widens and lifts slightly
        const chest = Math.max(0, 1 - Math.abs(ny - 0.68) / 0.18);
        const cx = (fx - 0.5) * w;
        px += cx * chest * breathe * 0.035;
        py -= chest * breathe * 1.2 + (ny > 0.6 ? breathe * 1.0 : 0);
        // squash bulge at mid height
        const mid = Math.max(0, 1 - Math.abs(ny - 0.45) / 0.45);
        px += cx * mid * bulge;
        // to screen: scale, mirror, rotate around the pivot
        let X = px * Math.abs(sx) * flip, Y = py * sy;
        const RX = X * cos - Y * sin, RY = X * sin + Y * cos;
        V[k++] = RX; V[k++] = RY;
        V[k++] = u0 + (u1 - u0) * fx;
        V[k++] = v0 + (v1 - v0) * fy;
      }
    }
    m.setPosition(s.x, s.y);
    m.setDepth(s.depth);
    m.setAlpha(s.visible ? s.alpha : 0);
    m.setVisible(s.visible);
    m.setBlendMode(s.blendMode);
    const tm = s.tintMode, tc = s.tintTopLeft;
    if (tc !== undefined && (tc !== 0xffffff || tm)) { m.setTint(tc); m.setTintMode(tm || 0); } else m.clearTint();
    s.alpha = 0; // the Image stays alive (ghosts copy it) but is not drawn
  }
}
