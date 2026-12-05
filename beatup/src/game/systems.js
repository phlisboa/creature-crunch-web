import * as Phaser from 'phaser';
import { sfx } from '../core/audio.js';
import { GRAVITY } from './entities.js';
import { RARITIES } from '../data/items.js';
import { WALK_TOP, WALK_BOTTOM } from '../data/stages.js';

// ---------------- Style meter: rewards VARIETY, and multiplies loot ----------------
export const RANKS = [
  { r: 'D', at: 0, mult: 1.0, color: '#9a9a9a', word: 'Dócil' },
  { r: 'C', at: 60, mult: 1.15, color: '#5ea8ff', word: 'Curioso' },
  { r: 'B', at: 150, mult: 1.35, color: '#7cff6a', word: 'Brilhante' },
  { r: 'A', at: 280, mult: 1.6, color: '#ffd84a', word: 'Admirável' },
  { r: 'S', at: 440, mult: 2.0, color: '#ff8a1f', word: 'Socrático' },
  { r: 'SS', at: 640, mult: 2.5, color: '#ff4fd8', word: 'Sublime' },
  { r: 'SSS', at: 880, mult: 3.2, color: '#ff3a3a', word: 'SUPER-HOMEM' },
];
export class StyleMeter {
  constructor() { this.points = 0; this.recent = []; this.best = 0; }
  add(moveId, base, bonus = 1) {
    let v = 1;
    if (!this.recent.includes(moveId)) v = 1.7;
    else if (this.recent[this.recent.length - 1] === moveId && this.recent[this.recent.length - 2] === moveId) v = 0.35;
    this.recent.push(moveId); if (this.recent.length > 4) this.recent.shift();
    const before = this.rankIndex();
    this.points = Math.min(1000, this.points + base * v * bonus);
    this.best = Math.max(this.best, this.rankIndex());
    return this.rankIndex() > before;
  }
  hurt() { this.points *= 0.45; this.recent = []; }
  update(dt) {
    const i = this.rankIndex();
    this.points = Math.max(0, this.points - dt * (6 + i * 7));
  }
  rankIndex() { let i = 0; RANKS.forEach((r, k) => { if (this.points >= r.at) i = k; }); return i; }
  get rank() { return RANKS[this.rankIndex()]; }
  progress() {
    const i = this.rankIndex();
    const a = RANKS[i].at, b = RANKS[i + 1] ? RANKS[i + 1].at : 1000;
    return Math.min(1, (this.points - a) / (b - a));
  }
}

// ---------------- FX helpers ----------------
export class FX {
  constructor(scene) { this.s = scene; this.parts = []; }
  spark(x, y, big = false, color = 0xffffff) {
    const s = this.s.add.image(x, y, 'spark').setScale(big ? 4 : 2.6).setDepth(9000).setTint(color);
    s.setAngle(Math.random() * 90);
    this.s.tweens.add({ targets: s, scale: big ? 6 : 3.6, alpha: 0, duration: big ? 200 : 140, onComplete: () => s.destroy() });
    const n = big ? 8 : 4;
    for (let i = 0; i < n; i++) this.particle(x, y, 'px', color === 0xffffff ? 0xfff2a0 : color, (Math.random() - 0.5) * 500, -Math.random() * 380, 300, 2.5);
  }
  particle(x, y, key, tint, vx, vy, life, scale = 2, grav = 900) {
    const img = this.s.add.image(x, y, key).setScale(scale).setTint(tint).setDepth(8999);
    this.parts.push({ img, vx, vy, life, max: life, grav });
  }
  dust(x, y, n = 4) {
    for (let i = 0; i < n; i++) {
      const img = this.s.add.image(x + (Math.random() - 0.5) * 30, y, 'dust').setScale(1.5 + Math.random()).setAlpha(0.7).setDepth(y - 1);
      this.s.tweens.add({ targets: img, y: y - 10 - Math.random() * 16, x: img.x + (Math.random() - 0.5) * 40, alpha: 0, scale: 3, duration: 420, onComplete: () => img.destroy() });
    }
  }
  burst(x, y, color, n = 14, speed = 380) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      this.particle(x, y, Math.random() < 0.5 ? 'star' : 'px', color, Math.cos(a) * v, Math.sin(a) * v - 120, 600 + Math.random() * 300, 1.6, 500);
    }
  }
  number(x, y, text, color = '#ffffff', size = 16) {
    const t = this.s.add.text(x, y, text, { fontFamily: '"Press Start 2P", monospace', fontSize: size + 'px', color, stroke: '#140c1c', strokeThickness: 5 })
      .setOrigin(0.5).setDepth(9500);
    this.s.tweens.add({ targets: t, y: y - 46, duration: 650, ease: 'Cubic.easeOut' });
    this.s.tweens.add({ targets: t, alpha: 0, delay: 420, duration: 260, onComplete: () => t.destroy() });
  }
  bolt(x1, y1, x2, y2, color = 0x9ad8ff) {
    const g = this.s.add.graphics().setDepth(9100);
    g.lineStyle(4, color, 1);
    g.beginPath(); g.moveTo(x1, y1);
    const n = 7;
    for (let i = 1; i < n; i++) g.lineTo(x1 + (x2 - x1) * (i / n) + (Math.random() - 0.5) * 30, y1 + (y2 - y1) * (i / n) + (Math.random() - 0.5) * 30);
    g.lineTo(x2, y2); g.strokePath();
    g.lineStyle(2, 0xffffff, 1); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokePath();
    this.s.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
  }
  /** Impact burst at the hit point: expanding ring + streaks flying along the blow direction. */
  impact(x, y, dir = 1, big = false, color = 0xffffff) {
    const s = this.s;
    const r0 = big ? 0.5 : 0.3, r1 = big ? 2.2 : 1.3;
    const ring = s.add.image(x, y, 'ring').setScale(r0, r0 * 2.6).setDepth(9001).setTint(color === 0xffffff ? 0xfff6c8 : color).setBlendMode(Phaser.BlendModes.ADD);
    s.tweens.add({ targets: ring, scaleX: r1, scaleY: r1 * 2.6, alpha: 0, duration: big ? 220 : 150, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    const n = big ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * (big ? 1.6 : 1.1);
      const len = (big ? 34 : 22) * (0.6 + Math.random() * 0.6);
      const st = s.add.image(x, y, 'px').setScale(len / 2, big ? 1.6 : 1.2).setRotation(a).setDepth(9002).setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD);
      const d = (big ? 70 : 46) * (0.7 + Math.random() * 0.6);
      s.tweens.add({ targets: st, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, scaleX: 0.2, alpha: 0, duration: big ? 200 : 140, ease: 'Quad.easeOut', onComplete: () => st.destroy() });
    }
  }
  /** Flat dust ring on the floor (landings, knockdowns). */
  landRing(x, y, k = 1) {
    const r = this.s.add.image(x, y, 'ring').setScale(0.4 * k, 0.12 * k).setDepth(y - 2).setTint(0xd8c8a8).setAlpha(0.7);
    this.s.tweens.add({ targets: r, scaleX: 2.2 * k, scaleY: 0.5 * k, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => r.destroy() });
  }
  /** Horizontal speed line behind a fast-moving fighter. */
  speedLine(x, y, dir) {
    const l = this.s.add.image(x, y, 'px').setScale(14 + Math.random() * 12, 0.9).setDepth(y + 200).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD);
    this.s.tweens.add({ targets: l, x: x - dir * 60, scaleX: 2, alpha: 0, duration: 180, onComplete: () => l.destroy() });
  }
  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt * 1000; p.vy += p.grav * dt;
      p.img.x += p.vx * dt; p.img.y += p.vy * dt;
      p.img.setAlpha(Math.max(0, p.life / p.max));
      if (p.life <= 0) { p.img.destroy(); this.parts.splice(i, 1); }
    }
  }
}

// ---------------- Projectiles ----------------
const PKEY = { scroll: 'p_scroll', triangle: 'p_triangle', potion: 'p_potion', apple: 'p_apple', orb: 'p_orb', fire: 'p_fire', spike: 'p_abyss', star: 'star' };
export class Projectile {
  constructor(scene, c) {
    Object.assign(this, { vx: 0, vy: 0, vz: 0, z: 0, gravity: false, life: 2000, hitSet: new Set(), knockdown: false }, c);
    this.scene = scene;
    this.team = c.owner ? c.owner.team : 'enemy';
    this.age = 0;
    if (this.type === 'wave') {
      this.sprite = scene.add.image(this.x, this.y, 'ring').setScale(0.2).setTint(this.team === 'player' ? 0x9a7aff : 0xff6a4a);
    } else if (this.type === 'pool') {
      this.sprite = scene.add.image(this.x, this.y, 'firepool').setScale(4, 3).setAlpha(0.9);
    } else {
      this.sprite = scene.add.image(this.x, this.y - this.z, PKEY[this.type] || 'p_orb').setScale(this.type === 'spike' ? 3 : 2.5);
      if (this.type === 'star') this.sprite.setTint(0xffe14f);
    }
    this.shadow = scene.add.image(this.x, this.y, 'shadow').setAlpha(this.warn ? 0.7 : 0.3).setScale(this.warn ? 1.4 : 1, 1.4);
    if (this.warn) this.shadow.setTint(0xff3030);
    this.dead = false;
  }
  update(dt) {
    const S = this.scene;
    this.age += dt * 1000;
    if (this.type === 'orbit') {
      const o = this.owner; this.ang += dt * 5;
      this.x = o.x + Math.cos(this.ang) * 80; this.y = o.y + Math.sin(this.ang) * 26; this.z = 50;
      this.sprite.setAngle(this.age);
      if (this.age % 300 < 20) this.hitSet.clear();
    } else if (this.type === 'wave') {
      this.radius = (this.age / this.life) * this.maxR;
      this.sprite.setScale(this.radius / 30, this.radius / 30);
      this.sprite.setAlpha(1 - this.age / this.life);
    } else {
      if (this.homing) {
        const t = this.team === 'enemy' ? S.player : null;
        if (t) { const dx = t.x - this.x, dy = t.y - this.y, d = Math.hypot(dx, dy) || 1; this.vx += (dx / d) * 240 * dt; this.vy += (dy / d) * 160 * dt; const sp = Math.hypot(this.vx, this.vy); if (sp > 190) { this.vx *= 190 / sp; this.vy *= 190 / sp; } }
      }
      this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
      if (this.gravity) this.vz -= GRAVITY * dt;
      if (this.type === 'scroll' || this.type === 'triangle' || this.type === 'apple') this.sprite.angle += dt * 600;
      if (this.type === 'fire') this.sprite.setScale(2.5 + Math.sin(this.age / 40) * 0.4);
      if (this.type === 'spike') this.sprite.setScale(3, 3 * Math.min(1, this.age / 80));
      if (this.gravity && this.z <= 0) return this.land();
    }
    if (this.sprite) {
      this.sprite.x = this.x; this.sprite.y = this.y - this.z - (this.type === 'spike' ? 22 : 0);
      this.sprite.setDepth(this.y + 2);
    }
    this.shadow.x = this.x; this.shadow.y = this.y; this.shadow.setDepth(this.y - 400);
    if (this.type === 'wave' || this.type === 'pool') this.shadow.setVisible(false);
    // collisions
    if (!(this.warn && this.z > 80)) this.collide();
    if (this.age >= this.life) this.destroy();
  }
  targets() { return this.team === 'player' ? this.scene.hittables() : (this.scene.player ? [this.scene.player] : []); }
  collide() {
    for (const t of this.targets()) {
      if (this.hitSet.has(t) || !t.isAttackable()) continue;
      let hit = false;
      if (this.type === 'wave') {
        const d = Math.hypot(t.x - this.x, (t.y - this.y) * 2.6);
        hit = Math.abs(d - this.radius) < 34 && t.z < 20;
      } else if (this.type === 'pool') {
        hit = Math.abs(t.x - this.x) < 70 && Math.abs(t.y - this.y) < 24 && t.z < 10;
      } else if (this.type === 'spike') {
        hit = Math.abs(t.x - this.x) < 30 && Math.abs(t.y - this.y) < 18 && t.z < 30 && this.age > 60;
      } else {
        hit = Math.abs(t.x - this.x) < 30 && Math.abs(t.y - this.y) < 20 && Math.abs((t.z + 50) - this.z) < 60;
      }
      if (!hit) continue;
      this.hitSet.add(t);
      const dir = this.type === 'wave' ? Math.sign(t.x - this.x) || 1 : Math.sign(this.vx || (t.x - this.x)) || 1;
      const info = { dmg: this.dmg, kb: this.kb != null ? this.kb : (this.type === 'wave' || this.type === 'spike' ? 240 : 120), launch: this.type === 'wave' || this.type === 'spike' ? 300 : (this.launch || 200), knockdown: this.knockdown || this.type === 'wave' || this.type === 'spike' || this.type === 'apple', stun: 380, dir };
      if (this.team === 'player') this.scene.projectileHitsEnemy(this, t, info);
      else { this.scene.enemyHits(this.owner, t, info); if (this.type === 'pool') this.hitSet.clear(); }
      if (this.pierce === false || ['scroll', 'triangle', 'orb', 'potion', 'apple'].includes(this.type) || (this.type === 'fire' && !this.pierce)) {
        if (this.type === 'potion') return this.land();
        this.scene.fx.spark(this.x, this.y - this.z, false, this.type === 'orb' ? 0xb05aff : 0xffffff);
        return this.destroy();
      }
    }
    if (this.type === 'pool' && this.age % 500 < 18) this.hitSet.clear();
  }
  land() {
    const S = this.scene;
    if (this.type === 'potion') {
      sfx.breakObj(); S.fx.burst(this.x, this.y - 10, 0x7cff6a, 12, 240);
      S.spawnProjectile({ type: 'pool', owner: this.owner, x: this.x, y: this.y, dmg: this.dmg * 0.45, life: 2600, kb: 40, launch: 0 });
    } else if (this.type === 'apple') {
      sfx.land(); S.fx.burst(this.x, this.y - 8, 0xe8302a, 8, 200); S.shake(60, 0.003);
      for (const t of this.targets()) if (t.isAttackable() && Math.abs(t.x - this.x) < 34 && Math.abs(t.y - this.y) < 22 && !this.hitSet.has(t)) S.enemyHits(this.owner, t, { dmg: this.dmg, kb: 160, launch: 260, knockdown: true, dir: Math.sign(t.x - this.x) || 1 });
    }
    this.destroy();
  }
  destroy() { this.dead = true; if (this.sprite) this.sprite.destroy(); this.shadow.destroy(); }
}

// ---------------- Pickups: gold, items, food, weapons, breakables ----------------
export class Pickup {
  constructor(scene, kind, x, y, data = {}) {
    this.scene = scene; this.kind = kind; this.x = x; this.y = y; this.z = 0; this.data = data; this.age = 0; this.taken = false;
    this.vx = data.vx || 0; this.vy = data.vy || 0; this.vz = data.vz || 0;
    const key = { gold: 'coin', item: 'icon_' + (data.item && data.item.slot), food: data.food || 'bread', weapon: 'staff' }[kind];
    this.sprite = scene.add.image(x, y, key).setScale(kind === 'item' ? 2.5 : 2.5);
    this.shadow = scene.add.image(x, y, 'shadow').setAlpha(0.3).setScale(kind === 'weapon' ? 2 : 0.8, 1.2);
    if (kind === 'item') {
      const R = RARITIES[data.item.rarity];
      this.sprite.setTint(R.hex);
      this.beam = scene.add.image(x, y, 'beam').setScale(2, 2.6).setOrigin(0.5, 1).setTint(R.hex).setAlpha(0.65).setBlendMode(1);
      this.label = scene.add.text(x, y, data.item.name, { fontFamily: '"Press Start 2P", monospace', fontSize: '9px', color: R.color, stroke: '#0a0610', strokeThickness: 4 }).setOrigin(0.5, 1);
    }
  }
  update(dt) {
    this.age += dt * 1000;
    if (this.z > 0 || this.vz > 0) {
      this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.vz -= GRAVITY * dt;
      if (this.z <= 0) { this.z = 0; if (Math.abs(this.vz) > 200) { this.vz = -this.vz * 0.35; this.z = 0.1; } else { this.vz = 0; this.vx = 0; this.vy = 0; } }
    }
    this.y = Math.max(WALK_TOP, Math.min(WALK_BOTTOM, this.y));
    const p = this.scene.player;
    const magnet = this.scene.magnet && this.kind !== 'weapon';
    if ((this.kind === 'gold' || magnet) && p && this.age > 450 && !p.dead) {
      const dx = p.x - this.x, dy = (p.y - 30) - (this.y - this.z), d = Math.hypot(dx, dy);
      if (d < 260) { const sp = 600 * (1 - d / 300) + 200; this.x += (dx / d) * sp * dt; this.y += (dy / d) * sp * dt; }
      if (d < 30 || (magnet && d < 60)) this.scene.takePickup(this, p);
    }
    const bob = this.kind === 'item' ? Math.sin(this.age / 250) * 3 : 0;
    this.sprite.x = this.x; this.sprite.y = this.y - this.z - 8 - bob; this.sprite.setDepth(this.y);
    if (this.kind === 'gold') this.sprite.setScale(2.5 * Math.abs(Math.cos(this.age / 120)) + 0.3, 2.5);
    this.shadow.x = this.x; this.shadow.y = this.y; this.shadow.setDepth(this.y - 400);
    if (this.beam) { this.beam.x = this.x; this.beam.y = this.y; this.beam.setDepth(this.y - 1); this.beam.setAlpha(0.45 + Math.sin(this.age / 200) * 0.2); this.label.x = this.x; this.label.y = this.y - 34 - bob; this.label.setDepth(9400); }
    if (this.kind === 'weapon') this.sprite.setAngle(0);
  }
  destroy() {
    this.taken = true;
    this.sprite.destroy(); this.shadow.destroy();
    if (this.beam) this.beam.destroy();
    if (this.label) this.label.destroy();
  }
}

export class Breakable {
  constructor(scene, x, y, key) {
    this.scene = scene; this.x = x; this.y = y; this.z = 0; this.hp = 1; this.dead = false; this.width = 30; this.state = 'idle'; this.isProp = true;
    this.sprite = scene.add.image(x, y, key).setScale(2.5).setOrigin(0.5, 1).setDepth(y);
    this.shadow = scene.add.image(x, y, 'shadow').setAlpha(0.35).setScale(1.4, 1.6).setDepth(y - 400);
  }
  isAttackable() { return !this.dead; }
}
