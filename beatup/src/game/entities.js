import { sfx } from '../core/audio.js';
import { Input } from '../core/input.js';
import { WALK_TOP, WALK_BOTTOM } from '../data/stages.js';
import { animatePainted, ghost } from '../gfx/painted.js';
import { Skin } from '../gfx/skin.js';

export const GRAVITY = 1500;
const SCALE = 2;
const Phaser_WEBGL = 2; // Phaser.WEBGL
const rnd = (a, b) => a + Math.random() * (b - a);
const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
// Input buffer: a press stays valid this many 60 Hz ticks (~117 ms), so inputs made slightly early
// (during a hit-stop, recovery or landing) still come out on the first possible frame.
const BUFFER_TICKS = 7;

// ------------------------------------------------------------------
// Move tables. Times in ms. act = active hit window. range = [near, far] px in front.
// ------------------------------------------------------------------
export const PLAYER_MOVES = {
  jab: { id: 'jab', seq: [['jab0', 45], ['jab1', 105]], act: [40, 125], range: [8, 66], dmg: 0.8, kb: 40, stun: 380, cancel: 70, next: 'cross', style: 8 },
  cross: { id: 'cross', seq: [['idle0', 30], ['cross', 110]], act: [30, 135], range: [8, 72], dmg: 0.95, kb: 50, stun: 400, cancel: 80, next: 'upper', style: 9 },
  upper: { id: 'upper', seq: [['jab0', 50], ['upper', 170]], act: [50, 170], range: [4, 64], dmg: 1.15, kb: 50, stun: 450, cancel: 120, next: 'kick', style: 11 },
  kick: { id: 'kick', seq: [['idle0', 60], ['kick', 250]], act: [60, 230], range: [8, 88], dmg: 1.7, kb: 320, launch: 340, knockdown: true, style: 16, finisher: true, heavy: true },
  jkick: { id: 'jkick', seq: [['jkick', 9999]], act: [0, 9999], range: [-6, 76], dmg: 1.3, kb: 240, launch: 260, knockdown: true, style: 12, air: true },
  dash: { id: 'dash', seq: [['cross', 340]], act: [0, 300], range: [0, 76], dmg: 1.45, kb: 300, launch: 280, knockdown: true, style: 14, slide: 430, heavy: true },
  knee: { id: 'knee', seq: [['knee', 170], ['grab', 90]], act: [30, 170], range: [-10, 70], dmg: 0.75, kb: 0, stun: 600, style: 10, grabMove: true },
  swing1: { id: 'swing', seq: [['swing0', 120], ['swing1', 170]], act: [120, 270], range: [10, 104], dmg: 1.6, kb: 120, stun: 450, cancel: 200, next: 'swing2', style: 12, weapon: true },
  swing2: { id: 'swing2', seq: [['swing0', 100], ['swing1', 200]], act: [100, 280], range: [10, 108], dmg: 2.0, kb: 320, launch: 300, knockdown: true, style: 15, weapon: true, heavy: true },
};

const ENEMY_MOVES = {
  punch: { id: 'punch', seq: [['jab0', 270], ['jab1', 150], ['idle0', 220]], act: [270, 400], range: [6, 0], dmg: 1, kb: 60, stun: 360 },
  punch2: { id: 'punch2', seq: [['idle0', 120], ['cross', 150], ['idle0', 260]], act: [120, 250], range: [6, 0], dmg: 1, kb: 70, stun: 380 },
  kick: { id: 'kick', seq: [['idle0', 320], ['kick', 260], ['idle0', 260]], act: [320, 540], range: [6, 20], dmg: 1.3, kb: 260, launch: 260, knockdown: true },
  heavy: { id: 'heavy', seq: [['jab0', 450], ['cross', 230], ['idle0', 320]], act: [450, 650], range: [6, 10], dmg: 1.1, kb: 280, launch: 240, knockdown: true },
  throwP: { id: 'throwP', seq: [['throw', 380], ['cross', 200], ['idle0', 260]], spawnAt: 380 },
  cast: { id: 'cast', seq: [['throw', 380], ['cast', 420], ['idle0', 200]], spawnAt: 400 },
  slamM: { id: 'slam', seq: [['throw', 520], ['slam', 450], ['idle0', 250]], spawnAt: 540 },
  upperB: { id: 'upperB', seq: [['jab0', 140], ['upper', 220], ['idle0', 200]], act: [140, 330], range: [4, 10], dmg: 1.2, kb: 280, launch: 360, knockdown: true },
};

// ------------------------------------------------------------------
export class Fighter {
  constructor(scene, key, x, y, team) {
    this.scene = scene; this.team = team;
    this.x = x; this.y = y; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0;
    this.facing = 1; this.state = 'idle'; this.t = 0;
    this.hp = 100; this.maxHp = 100; this.dead = false; this.removed = false;
    this.inv = 0; this.flash = 0; this.armorHits = 0; this.armorTimer = 0; this.poise = 0;
    this.width = 26; this.burn = 0; this.burnTick = 0;
    this.shadow = scene.add.image(x, y, 'shadow').setAlpha(0.4).setScale(2.2, 2);
    this.sprite = scene.add.sprite(x, y, key, 'idle0').setScale(SCALE);
    this.setTex(key);
    this.frameName = 'idle0';
  }
  setTex(key) {
    this.key = key;
    this.sheet = this.scene.registry.get('sheet:' + key);
    if (this.paint) return; // painted art stays; the puppet sheet still provides hand/height metadata
    this.sprite.setTexture(key, this.frameName || 'idle0');
    this.sprite.setOrigin(0.5, this.sheet.footY / this.sheet.fh);
  }
  /** Switch to painted art (registry 'paint:'+id). Returns false when the character has no art yet. */
  setPainted(id) {
    const p = this.scene.registry.get('paint:' + id);
    if (!p) return false;
    this.paint = p; this.paintPose = null;
    this.sprite.setTexture(p.key, 'idle');
    // deformable mesh skin (WebGL only)
    if (!this.skin && this.scene.sys.renderer.type === Phaser_WEBGL && this.scene.add.mesh2d) this.skin = new Skin(this);
    return true;
  }
  frame(n) { if (this.frameName !== n) { this.frameName = n; if (!this.paint) this.sprite.setFrame(n); } }
  handPos(back = false) {
    const f = this.sheet.frames[this.frameName];
    const h = back ? f.back : f.hand;
    if (!h) return { x: this.x, y: this.y - 60, a: 90 };
    const lx = (h.x - this.sheet.fw / 2) * SCALE * this.facing;
    const ly = (h.y - this.sheet.footY) * SCALE;
    return { x: this.x + lx, y: this.y - this.z + ly, a: h.a };
  }
  get height() { return (this.sheet.footY - 8) * SCALE; }
  isAttackable() { return !this.dead && this.inv <= 0 && !['down', 'getup', 'dead', 'escape', 'ko'].includes(this.state); }
  setState(s) { this.state = s; this.t = 0; }

  physics(dt, clamp = true) {
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.z > 0 || this.vz > 0) { this.z += this.vz * dt; this.vz -= GRAVITY * (this.gScale || 1) * dt; }
    if (this.z < 0) this.z = 0;
    if (clamp) {
      this.y = Math.max(WALK_TOP, Math.min(WALK_BOTTOM, this.y));
      const b = this.scene.bounds;
      if (b) this.x = Math.max(b.minX + 20, Math.min(b.maxX - 20, this.x));
    }
  }

  // generic reactions; returns true if state consumed the frame
  updateReactions(dt) {
    const ms = dt * 1000;
    if (this.state === 'hurt') {
      this.vx *= 0.86; this.physics(dt);
      if (this.t > this.stun) this.setState('idle');
      return true;
    }
    if (this.state === 'fall') {
      this.frame(this.vz > 0 ? 'fall' : 'fall');
      this.physics(dt, !this.thrown);
      if (this.thrown) this.scene.thrownCollide(this);
      if (this.z <= 0 && this.vz <= 0 && this.t > 60) {
        this.z = 0; this.vz = 0; this.vx = 0; this.thrown = false;
        if (!this.bounced && !this.dead) { this.bounced = true; this.vz = 160; this.z = 0.1; this.vx = this.facing * -40; sfx.land(); this.scene.fx.dust(this.x, this.y, 5); return true; }
        this.bounced = false; this.scene.fx.dust(this.x, this.y, 8); sfx.land();
        if (this.scene.shake) this.scene.shake(80, 0.004);
        if (this.scene.fx.landRing) this.scene.fx.landRing(this.x, this.y, 1.2);
        this.setState('down');
      }
      return true;
    }
    if (this.state === 'down') {
      this.frame('down'); this.vx = 0;
      if (this.t > (this.dead ? 900 : 650)) {
        if (this.dead) { this.setState(this.team === 'player' ? 'ko' : 'dead'); }
        else this.setState('getup');
      }
      return true;
    }
    if (this.state === 'getup') {
      this.frame('getup');
      if (this.t > 330) { this.setState('idle'); this.inv = 450; }
      return true;
    }
    if (this.state === 'dead') {
      this.frame('down');
      this.sprite.setVisible(Math.floor(this.t / 70) % 2 === 0);
      if (this.t > 800) this.remove();
      return true;
    }
    if (this.state === 'grabbed') {
      this.frame('hurt1');
      if (this.t > 1700) { this.setState('idle'); if (this.grabber) this.grabber.releaseGrab(); }
      return true;
    }
    void ms;
    return false;
  }

  // info: { dmg, crit, kb, launch, knockdown, stun, dir, heavy, source }
  receiveHit(info) {
    this.hp -= info.dmg;
    this.flash = 90;
    const breakArmor = info.knockdown || this.hp <= 0 || this.z > 0 || this.state === 'fall' || this.state === 'grabbed';
    if (this.poise > 0 && !breakArmor && this.armorHits < this.poise && !['hurt'].includes(this.state)) {
      this.armorHits++; this.armorTimer = 1300; // super armor: takes damage, no flinch
      return;
    }
    this.armorHits = 0;
    if (this.state === 'grabbed' && this.grabber && (info.knockdown || this.hp <= 0)) this.grabber.releaseGrab();
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.startFall(info.dir * Math.max(info.kb, 200), Math.max(info.launch || 0, 300)); return; }
    if (info.knockdown || this.z > 0 || this.state === 'fall') {
      this.startFall(info.dir * info.kb, info.launch || 200);
    } else if (this.state !== 'grabbed') {
      this.setState('hurt'); this.stun = info.stun || 350; this.vx = info.dir * info.kb; this.vy = 0;
      this.frame(Math.random() < 0.5 ? 'hurt0' : 'hurt1');
      this.facing = -info.dir;
    }
  }
  startFall(vx, vz) {
    this.setState('fall'); this.vx = vx; this.vz = vz; this.vy = 0; this.z = Math.max(this.z, 1);
    this.facing = vx === 0 ? this.facing : -Math.sign(vx);
  }

  /** a = interpolation factor between the previous and the current simulation tick (0..1). */
  render(a = 1) {
    const s = this.sprite;
    const L = (p, c) => (p === undefined ? c : p + (c - p) * a);
    this.rx = L(this.px, this.x); this.ry = L(this.py, this.y); this.rz = L(this.pz, this.z);
    // hit-stop: the struck fighter trembles while the world is frozen (the attacker holds its pose)
    let jx = 0;
    if (this.scene.hitstopTicks > 0 && this.flash > 0) jx = (this.scene.tickN % 2 ? 1 : -1) * (this.team === 'player' ? 2.5 : 3.5);
    // sub-pixel positions: painted art is filtered, so no rounding (rounding made slow motion stutter)
    s.x = this.rx + jx; s.y = this.ry - this.rz;
    s.flipX = this.facing < 0;
    if (this.paint) animatePainted(this);
    s.setDepth(this.y + (this.depthBias || 0));
    this.shadow.x = this.rx; this.shadow.y = this.ry + 1; this.shadow.setDepth(this.y - 400);
    const k = Math.max(0.4, 1 - this.rz / 300);
    this.shadow.setScale(2.2 * k * (this.sheet.fw / 64), 2 * k);
    if (this.flash > 0) s.setTint(0xffffff).setTintMode(1);
    else if (this.inv > 0 && this.team === 'player') { s.setTintMode(0); s.setTint(0xffffff); s.setAlpha(Math.floor(this.inv / 60) % 2 ? 0.45 : 1); }
    else { s.setTintMode(0); const tc = this.tintColor || this.baseTint; if (tc) s.setTint(tc); else s.clearTint(); s.setAlpha(1); }
    if (this.skin) this.skin.sync();
  }
  tickTimers(dt) {
    const ms = dt * 1000;
    this.t += ms;
    if (this.inv > 0) this.inv -= ms;
    if (this.flash > 0) this.flash -= ms;
    if (this.armorTimer > 0) { this.armorTimer -= ms; if (this.armorTimer <= 0) this.armorHits = 0; }
    if (this.burn > 0 && !this.dead) {
      this.burn -= ms; this.burnTick -= ms;
      if (this.burnTick <= 0) { this.burnTick = 400; this.scene.burnDamage(this); }
    }
  }
  remove() {
    this.removed = true;
    this.sprite.destroy(); this.shadow.destroy();
    if (this.skin) { this.skin.destroy(); this.skin = null; }
    if (this.label) this.label.destroy();
    if (this.crown) this.crown.destroy();
    if (this.weaponSprite) this.weaponSprite.destroy();
  }
}

// ------------------------------------------------------------------
export class Player extends Fighter {
  constructor(scene, key, x, y, hero, stats) {
    super(scene, key, x, y, 'player');
    this.hero = hero;
    this.applyStats(stats, true);
    this.fury = 0; this.move = null; this.lastTap = { left: 0, right: 0 }; this.running = false;
    this.comboTimer = 0; this.weapon = null; this.grabbed = null; this.kneeCount = 0;
    this.comboHits = 0; this.comboClock = 0; this.cogitoUsed = false;
    this.buf = { attack: -999, jump: -999, special: -999 }; this.runT = 0; this.turnAt = -999; this.skidT = 0;
  }
  /** Called every tick by the scene (also during hit-stop) to record new presses. */
  bufferInput() {
    for (const a in this.buf) if (Input.pressed(a)) this.buf[a] = this.scene.simTicks;
  }
  peek(a, w = BUFFER_TICKS) { return this.scene.simTicks - this.buf[a] <= w; }
  want(a, w = BUFFER_TICKS) { if (this.peek(a, w)) { this.buf[a] = -999; return true; } return false; }
  applyStats(stats, full = false) {
    this.stats = stats;
    const ratio = this.maxHp ? this.hp / this.maxHp : 1;
    this.maxHp = stats.maxHp;
    this.hp = full ? this.maxHp : Math.max(1, Math.round(this.maxHp * ratio));
  }
  has(idea) { return this.stats.ideas.has(idea); }
  aspd() { return 1 + (this.stats.aspd || 0) / 100; }

  update(dt) {
    this.tickTimers(dt);
    const ms = dt * 1000;
    if (this.state === 'ko') { this.frame('down'); this.updateWeaponSprite(); return; }
    if (this.comboClock > 0) { this.comboClock -= ms; if (this.comboClock <= 0) this.comboHits = 0; }
    if (this.updateReactions(dt)) { this.updateWeaponSprite(); return; }
    if (this.dead) return;
    const now = this.scene.simNow;

    // tap detection for running
    for (const d of ['left', 'right']) {
      if (Input.pressed(d)) {
        if (now - this.lastTap[d] < 260 && !this.running) {
          this.running = true; this.runT = 0;
          // kick-off burst
          this.scene.fx.dust(this.x - (d === 'left' ? -1 : 1) * 14, this.y, 5);
          if (this.paint) ghost(this, { alpha: 0.45, life: 220, tint: this.paint.trail });
        }
        this.lastTap[d] = now;
      }
    }
    if (!Input.down('left') && !Input.down('right')) {
      if (this.running && this.state === 'walk') this.scene.fx.dust(this.x + this.facing * 12, this.y, 4); // skid
      this.running = false;
    }
    this.runT = this.running ? this.runT + ms : 0;

    switch (this.state) {
      case 'idle': case 'walk': this.updateGround(dt); break;
      case 'jumpsquat': this.frame('idle0'); if (this.t >= 55) this.launchJump(); break;
      case 'jump': this.updateJump(dt); break;
      case 'land': this.updateLand(dt); break;
      case 'attack': this.updateAttack(dt); break;
      case 'grab': this.updateGrab(dt); break;
      case 'special': this.updateSpecial(dt); break;
      case 'pickup': this.frame('getup'); if (this.t > 160) this.setState('idle'); break;
      case 'victory': this.frame('victory'); break;
      default: this.setState('idle');
    }
    this.updateWeaponSprite();
  }

  inputDir() {
    let dx = 0, dy = 0;
    if (Input.down('left')) dx -= 1;
    if (Input.down('right')) dx += 1;
    if (Input.down('up')) dy -= 1;
    if (Input.down('down')) dy += 1;
    return [dx, dy];
  }

  updateGround(dt) {
    const [dx, dy] = this.inputDir();
    const sp = this.stats.speedMul;
    const vxMax = (this.running ? 300 : 165) * sp, vyMax = 110 * sp;
    // acceleration / deceleration instead of instant velocity: ~4 ticks to walk speed, ~7 to run
    // speed, a short slide when stopping from a run and a hard brake when reversing.
    const reversing = dx !== 0 && this.vx !== 0 && Math.sign(dx) !== Math.sign(this.vx) && Math.abs(this.vx) > 20;
    const ax = dx === 0 ? (Math.abs(this.vx) > 190 ? 1500 : 2700) : reversing ? 4400 : this.running ? 2500 : 2300;
    this.vx = approach(this.vx, dx * vxMax, ax * dt);
    this.vy = approach(this.vy, dy * vyMax, (dy ? 1900 : 2600) * dt);
    if (dx !== 0 && dx !== this.facing) {
      this.facing = dx; this.turnAt = this.scene.simNow;
      if (Math.abs(this.vx) > 110) this.scene.fx.dust(this.x - dx * 8, this.y, 3);
    }
    this.physics(dt);
    const spd = Math.abs(this.vx);
    this.skidding = (dx === 0 && spd > 150) || (reversing && spd > 170);
    if (this.skidding) {
      this.skidT -= dt * 1000;
      if (this.skidT <= 0) { this.skidT = 45; this.scene.fx.dust(this.x + Math.sign(this.vx) * 10, this.y, 1); }
    }
    if (dx || dy || spd > 30 || Math.abs(this.vy) > 30) {
      this.state = 'walk';
      const cyc = this.running ? 'run' : 'walk';
      const per = this.running ? 80 : 130;
      this.frame(cyc + (Math.floor(this.t / per) % 4));
      // grab check
      if (!this.weapon && dx !== 0) {
        const e = this.scene.enemies.find((en) => !en.dead && en.state === 'hurt' && !en.isBoss && en.poise < 3 &&
          Math.abs(en.y - this.y) < 12 && (en.x - this.x) * this.facing > 0 && Math.abs(en.x - this.x) < 44);
        if (e) return this.startGrab(e);
      }
    } else {
      this.state = 'idle';
      this.frame(Math.floor(this.t / 450) % 2 ? 'idle1' : 'idle0');
    }

    if (this.want('jump')) {
      // short anticipation crouch, then launch (see launchJump)
      this.jumpDir = [dx, dy]; this.jumpRun = this.running;
      this.setState('jumpsquat'); this.vx *= 0.3; this.vy *= 0.3;
      return;
    }
    if (this.peek('special') && this.want('special')) return this.startSpecial();
    if (this.want('attack')) {
      // pick up weapon?
      const w = this.scene.pickups.find((p) => p.kind === 'weapon' && !p.taken && Math.abs(p.x - this.x) < 34 && Math.abs(p.y - this.y) < 18);
      if (w && !this.weapon) { this.scene.takePickup(w, this); this.weapon = { uses: 10 }; this.setState('pickup'); sfx.pickup(); return; }
      if (this.running) return this.startMove('dash');
      if (this.weapon) return this.startMove('swing1');
      const chainReset = this.scene.simNow - (this.lastAttackEnd || 0) > 420;
      return this.startMove(chainReset ? 'jab' : (this.nextChain || 'jab'));
    }
  }

  launchJump() {
    const [dx, dy] = this.jumpDir || [0, 0];
    const sp = this.stats.speedMul;
    this.setState('jump'); this.vz = 560; this.z = 1; this.jumpAttacked = false; this.jumpCut = false; this.gScale = 1;
    this.vx = dx * (this.jumpRun ? 260 : 170) * sp; this.vy = dy * 60;
    this.flipJump = this.jumpRun && dx !== 0;
    this.scene.fx.dust(this.x, this.y, 3);
    sfx.jump();
  }
  updateLand(dt) {
    this.frame('idle0');
    this.vx *= 0.75; this.vy *= 0.75; this.physics(dt);
    const [dx, dy] = this.inputDir();
    const busy = this.peek('attack') || this.peek('jump') || this.peek('special');
    if (this.t >= 110 || (this.t >= 45 && (busy || dx || dy))) { this.setState('idle'); this.updateGround(dt); }
  }

  updateJump(dt) {
    const [dx] = this.inputDir();
    if (dx) this.facing = this.jumpAttacked ? this.facing : dx;
    // light air control, variable height (release early = lower hop), hang time at the apex and a
    // slightly faster fall: the arc reads snappier without changing the jump's reach much
    if (dx) this.vx = approach(this.vx, dx * (this.jumpRun ? 260 : 170) * this.stats.speedMul, 650 * dt);
    if (!Input.down('jump') && !this.jumpCut && this.vz > 200 && !this.move) { this.vz *= 0.8; this.jumpCut = true; }
    this.gScale = Math.abs(this.vz) < 110 ? 0.6 : this.vz < 0 ? 1.18 : 1;
    this.physics(dt);
    if (!this.move) this.frame('jump');
    if (!this.jumpAttacked && this.want('attack')) {
      this.jumpAttacked = true;
      this.move = PLAYER_MOVES.jkick; this.mt = 0; this.hitSet = new Set();
      sfx.whoosh();
    }
    if (this.move) { this.frame('jkick'); this.mt += dt * 1000; this.checkHits(this.move); }
    if (this.z <= 0 && this.vz <= 0 && this.t > 50) {
      this.z = 0; this.vz = 0; this.gScale = 1; sfx.land();
      this.scene.fx.dust(this.x - 16, this.y, 3); this.scene.fx.dust(this.x + 16, this.y, 3);
      this.scene.fx.landRing(this.x, this.y, 0.8);
      if (this.move && this.has('maca')) this.scene.gravityWave(this);
      this.move = null; this.flipJump = false; this.setState('land'); this.vx *= 0.5; this.vy = 0;
      this.inv = Math.max(this.inv, 0);
    }
  }

  startMove(name) {
    const m = PLAYER_MOVES[name];
    this.move = m; this.mt = 0; this.hitSet = new Set(); this.queued = false;
    this.setState('attack'); this.stepped = false;
    this.vx *= 0.3; this.vy *= 0.3; // keep a little momentum: the body carries into the blow
    if (m.slide) this.vx = this.facing * m.slide;
    this.moveDur = m.seq.reduce((a, s) => a + s[1], 0);
    sfx.whoosh();
  }
  updateAttack(dt) {
    const m = this.move;
    const ms = dt * 1000 * this.aspd();
    this.mt += ms;
    // frame by time
    let acc = 0, f = m.seq[m.seq.length - 1][0];
    for (const [n, d] of m.seq) { acc += d; if (this.mt < acc) { f = n; break; } }
    this.frame(f);
    if (m.slide) { this.vx *= 0.9; this.physics(dt); }
    else {
      // step-in on the active frame, then friction
      if (!this.stepped && this.mt >= m.act[0]) { this.stepped = true; this.vx += this.facing * (m.heavy ? 120 : 60); }
      this.vx = approach(this.vx, 0, 1300 * dt); this.vy = approach(this.vy, 0, 1600 * dt);
      this.physics(dt);
    }
    if (this.mt > 30 && this.want('attack')) this.queued = true;
    // allow turning during chain
    const [dx] = this.inputDir();
    this.checkHits(m);
    // cancels (only after the blow connected): special any time from the hit, jump from the
    // move's cancel point. Inputs made earlier wait in the buffer.
    if (this.hitSet.size > 0 && this.mt >= m.act[0]) {
      if (this.fury >= 35 && this.want('special')) { this.move = null; return this.startSpecial(); }
      if (this.mt >= (m.cancel || m.act[1]) && this.want('jump')) {
        const [jx, jy] = this.inputDir();
        if (jx) this.facing = jx;
        this.move = null; this.jumpDir = [jx, jy]; this.jumpRun = false; this.setState('jumpsquat');
        this.scene.fx.dust(this.x, this.y, 2);
        return;
      }
    }
    if (m.next && this.queued && this.mt >= m.cancel && this.hitSet.size > 0) {
      if (dx) this.facing = dx;
      if (m.weapon && !this.weapon) return this.startMove('jab');
      return this.startMove(m.next);
    }
    if (this.mt >= this.moveDur) {
      this.lastAttackEnd = this.scene.simNow;
      this.nextChain = m.next && this.hitSet.size > 0 ? m.next : 'jab';
      if (m.finisher || m.id === 'swing2') this.nextChain = 'jab';
      if (this.queued && m.next) { if (dx) this.facing = dx; return this.startMove(this.weapon || !m.weapon ? (this.hitSet.size ? m.next : 'jab') : 'jab'); }
      this.move = null; this.setState('idle');
    }
  }

  checkHits(m) {
    if (this.mt < m.act[0] || this.mt > m.act[1]) return;
    for (const e of this.scene.hittables()) {
      if (this.hitSet.has(e) || !e.isAttackable()) continue;
      const dx = (e.x - this.x) * this.facing;
      if (dx < m.range[0] || dx > m.range[1] + (e.width || 20) * 0.5) continue;
      if (Math.abs(e.y - this.y) > 24) continue;
      if (Math.abs(e.z - this.z) > (m.air ? 70 : 50)) continue;
      this.hitSet.add(e);
      this.scene.playerHits(this, e, m);
    }
  }

  // ---- grab ----
  startGrab(e) {
    this.grabbed = e; e.grabber = this; e.setState('grabbed');
    e.facing = -this.facing; e.x = this.x + this.facing * 34; e.y = this.y; e.z = 0; e.vx = 0;
    this.setState('grab'); this.kneeCount = 0; this.move = null;
  }
  releaseGrab() {
    if (this.grabbed) { this.grabbed.grabber = null; if (this.grabbed.state === 'grabbed') this.grabbed.setState('idle'); }
    this.grabbed = null; if (this.state === 'grab') this.setState('idle');
  }
  updateGrab(dt) {
    const e = this.grabbed;
    if (!e || e.removed || e.state !== 'grabbed') { this.grabbed = null; this.setState('idle'); return; }
    e.x = this.x + this.facing * 34; e.y = this.y;
    if (!this.move) this.frame('grab');
    if (this.move) {
      this.mt += dt * 1000;
      let acc = 0, f = 'grab';
      for (const [n, d] of this.move.seq) { acc += d; if (this.mt < acc) { f = n; break; } }
      this.frame(f);
      if (this.mt >= this.move.act[0] && !this.hitSet.has(e)) { this.hitSet.add(e); this.scene.playerHits(this, e, this.move); }
      if (this.mt >= 260) { this.move = null; if (this.kneeCount >= 3 && this.grabbed) this.throwGrabbed(1); }
      return;
    }
    const [dx] = this.inputDir();
    if (this.want('attack')) {
      if (dx === -this.facing) return this.throwGrabbed(-1);
      this.kneeCount++; this.move = PLAYER_MOVES.knee; this.mt = 0; this.hitSet = new Set(); e.t = 0;
      sfx.whoosh();
    } else if (this.want('jump')) this.throwGrabbed(-1);
    else if (this.t > 1500) this.releaseGrab();
  }
  throwGrabbed(dir) {
    const e = this.grabbed; if (!e) return;
    this.grabbed = null; e.grabber = null;
    if (dir < 0) { this.facing = -this.facing; e.x = this.x + this.facing * 20; }
    this.frame('throw'); this.setState('attack');
    this.move = { id: 'throw', seq: [['throw', 300]], act: [9999, 9999], range: [0, 0] }; this.mt = 0; this.moveDur = 300; this.hitSet = new Set();
    e.thrown = true; e.thrownBy = this; e.hitByThrow = new Set();
    this.scene.playerHits(this, e, { id: 'throw', dmg: 1.6, kb: 420, launch: 380, knockdown: true, style: 18, heavy: true, throwMove: true });
    sfx.whoosh();
  }

  // ---- special ----
  startSpecial() {
    if (this.fury < 35) { sfx.deny(); this.scene.toast('Fúria insuficiente!', '#ff6a6a'); return; }
    this.fury -= 35; this.setState('special'); this.inv = 99999; this.specialTick = 0; this.hitSet = new Set();
    this.vx = 0; this.vy = 0;
    sfx.special();
    this.scene.startSpecial(this);
  }
  updateSpecial(dt) {
    const id = this.hero.id;
    const dur = id === 'diogenes' ? (this.has('barril') ? 1400 : 750) : 650;
    if (id === 'diogenes') {
      this.frame('spin');
      if (Math.floor(this.t / 70) % 2) this.facing = -this.facing;
      const [dx, dy] = this.inputDir();
      this.vx = dx * 200; this.vy = dy * 120; this.physics(dt);
      this.specialTick -= dt * 1000;
      if (this.specialTick <= 0) {
        this.specialTick = 140;
        const last = this.t + 140 >= dur;
        for (const e of this.scene.hittables()) {
          if (!e.isAttackable()) continue;
          const ddx = e.x - this.x;
          if (this.has('barril') && Math.abs(ddx) < 220 && Math.abs(e.y - this.y) < 60) { e.x -= Math.sign(ddx) * 14; e.y += Math.sign(this.y - e.y) * 4; }
          if (Math.abs(ddx) < 96 && Math.abs(e.y - this.y) < 32) {
            this.scene.playerHits(this, e, { id: 'special', dmg: 0.7, kb: last ? 320 : 30, launch: last ? 320 : 0, knockdown: last, stun: 300, style: 6, dirOverride: Math.sign(ddx) || 1 });
          }
        }
      }
    } else {
      this.frame(this.t < 200 ? 'throw' : 'cast');
    }
    if (this.t >= dur) { this.setState('idle'); this.inv = 300; }
  }

  updateWeaponSprite() {
    if (!this.weapon) { if (this.weaponSprite) { this.weaponSprite.destroy(); this.weaponSprite = null; } return; }
    if (!this.weaponSprite) this.weaponSprite = this.scene.add.image(0, 0, 'staff').setScale(2).setOrigin(0.15, 0.5);
    const h = this.handPos();
    this.weaponSprite.setPosition(h.x, h.y).setAngle(this.facing > 0 ? 90 - h.a : 90 + h.a);
    this.weaponSprite.setFlipY(false);
    this.weaponSprite.setDepth(this.y + 1);
    this.weaponSprite.setVisible(this.sprite.visible && !['down', 'fall', 'getup'].includes(this.state));
  }

  receivePlayerHit(info) {
    if (this.state === 'grab') this.releaseGrab();
    if (this.weapon && (info.knockdown || Math.random() < 0.3)) { this.scene.dropWeapon(this); this.weapon = null; }
    this.move = null;
    this.receiveHit(info);
  }
}

// ------------------------------------------------------------------
export class Enemy extends Fighter {
  constructor(scene, key, x, y, def, opts = {}) {
    super(scene, key, x, y, 'enemy');
    this.def = def; this.typeId = opts.typeId;
    const f = opts.hpMul || 1;
    this.maxHp = this.hp = Math.round(def.hp * f);
    this.atk = def.atk * (opts.atkMul || 1);
    this.speed = def.speed * (opts.speedMul || 1);
    this.reach = def.reach * (def.s || 1);
    this.poise = opts.poise != null ? opts.poise : def.poise;
    this.ai = def.ai || 'brawler';
    this.isBoss = !!opts.boss;
    this.name = opts.name || def.name;
    this.elite = opts.elite || null;
    this.rival = opts.rival || null;
    this.cool = rnd(600, 1400);
    this.yOff = rnd(-50, 50); this.xOff = rnd(0, 60);
    this.width = 26 * (def.s || 1);
    this.token = false;
    this.moveQueue = [];
    this.facing = -1;
    this.entering = opts.entering || 0;
    this.revived = false;
    this.phase = 1;
    this.full = true;
  }
  get atkPower() { return this.atk; }

  update(dt) {
    this.tickTimers(dt);
    if (this.updateReactions(dt)) { if (this.state !== 'hurt') this.dropToken(); return; }
    if (this.dead) return;
    const p = this.scene.player;
    switch (this.state) {
      case 'attack': this.updateAttack(dt); return;
      case 'dash': this.updateDash(dt); return;
      case 'escape': this.updateEscape(dt); return;
      case 'taunt': this.frame('victory'); if (this.t > 900) this.setState('idle'); return;
      default: break;
    }
    // entering from offscreen: walk in ignoring bounds
    if (this.entering > 0) {
      this.entering -= dt * 1000;
      const dir = Math.sign(p.x - this.x) || 1; this.facing = dir;
      this.vx = dir * this.speed * 1.2; this.vy = 0;
      this.physics(dt, false);
      this.frame('walk' + (Math.floor(this.t / 140) % 4));
      return;
    }
    if (!p || p.dead || p.state === 'dead' || this.scene.playerGone) { this.frame('idle0'); return; }
    this.cool -= dt * 1000;
    if (this.isBoss) return this.thinkBoss(dt, p);
    this.think(dt, p);
  }

  dropToken() { if (this.token) { this.token = false; this.scene.releaseToken(this); } }

  walkTo(tx, ty, dt, sp = this.speed) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 6) { this.vx = 0; this.vy = 0; this.frame('idle' + (Math.floor(this.t / 500) % 2)); return true; }
    this.vx = approach(this.vx, (dx / d) * sp, 1500 * dt); this.vy = approach(this.vy, (dy / d) * sp * 0.75, 1200 * dt);
    this.physics(dt);
    this.frame('walk' + (Math.floor(this.t / (sp > 100 ? 100 : 140)) % 4));
    return false;
  }

  think(dt, p) {
    const dx = p.x - this.x, dy = p.y - this.y;
    this.facing = Math.sign(dx) || this.facing;
    const side = this.x < p.x ? -1 : 1;
    if (this.ai === 'thrower') {
      const tx = p.x + side * (240 + this.xOff), ty = p.y;
      this.walkTo(tx, ty, dt);
      this.facing = Math.sign(dx) || 1;
      if (Math.abs(dy) < 18 && Math.abs(dx) > 120 && this.cool <= 0) {
        this.cool = rnd(1800, 3000);
        this.startMove('throwP', () => this.scene.spawnProjectile({ type: 'scroll', owner: this, x: this.x + this.facing * 30, y: this.y, z: 60, vx: this.facing * 330, dmg: this.atk, life: 2500 }));
      }
      if (Math.abs(dx) < 70 && Math.abs(dy) < 14 && this.cool <= 0) { this.cool = 1200; this.startMove('punch'); }
      return;
    }
    if (!this.token && Math.abs(dx) < 340) this.token = this.scene.requestToken(this);
    if (this.token) {
      const tx = p.x + side * (this.reach + 8), ty = p.y;
      // niilista dash
      if (this.ai === 'dasher' && Math.abs(dx) > 130 && Math.abs(dx) < 260 && Math.abs(dy) < 14 && this.cool <= 0) {
        this.cool = rnd(1500, 2500); return this.startDash(380, 420, { dmg: 1.1, kb: 120, stun: 420 });
      }
      if (this.ai === 'brute' && Math.abs(dx) > 160 && Math.abs(dx) < 330 && Math.abs(dy) < 16 && this.cool <= 0 && Math.random() < 0.02) {
        this.cool = rnd(2200, 3200); return this.startDash(360, 560, { dmg: 1.2, kb: 300, launch: 280, knockdown: true }, 420);
      }
      const arrived = this.walkTo(tx, ty, dt);
      this.facing = Math.sign(dx) || 1;
      if ((arrived || Math.abs(dx) < this.reach + 22) && Math.abs(dy) < 12 && this.cool <= 0 && p.isAttackable()) {
        this.cool = this.ai === 'brute' ? rnd(1200, 1900) : rnd(700, 1400);
        if (this.ai === 'brute') this.startMove('heavy');
        else {
          const r = Math.random();
          if (r < 0.22) this.startMove('kick');
          else { this.startMove('punch'); if (r < 0.6) this.moveQueue.push('punch2'); }
        }
      }
    } else {
      const tx = p.x + side * (170 + this.xOff), ty = Math.max(WALK_TOP, Math.min(WALK_BOTTOM, p.y + this.yOff));
      this.walkTo(tx, ty, dt, this.speed * 0.7);
      this.facing = Math.sign(dx) || 1;
      if (Math.random() < 0.004) { this.yOff = rnd(-60, 60); this.xOff = rnd(0, 80); }
    }
  }

  startMove(name, spawn) {
    this.move = ENEMY_MOVES[name]; this.mt = 0; this.hitSet = new Set(); this.spawnFn = spawn; this.spawned = false;
    this.moveDur = this.move.seq.reduce((a, s) => a + s[1], 0);
    this.vx = 0; this.vy = 0; this.setState('attack');
  }
  updateAttack(dt) {
    const m = this.move;
    const speed = this.phase === 2 ? 1.25 : 1;
    this.mt += dt * 1000 * speed;
    let acc = 0, f = m.seq[m.seq.length - 1][0];
    for (const [n, d] of m.seq) { acc += d; if (this.mt < acc) { f = n; break; } }
    this.frame(f);
    if (m.act && this.mt >= m.act[0] && this.mt <= m.act[1]) {
      const p = this.scene.player;
      if (p && !this.hitSet.has(p) && p.isAttackable()) {
        const dx = (p.x - this.x) * this.facing;
        if (dx > m.range[0] && dx < this.reach + 20 + m.range[1] && Math.abs(p.y - this.y) < 22 && p.z < 50) {
          this.hitSet.add(p);
          if (m.act[0] === this.mt) sfx.whoosh();
          this.scene.enemyHits(this, p, { dmg: this.atk * m.dmg, kb: m.kb, launch: m.launch, knockdown: m.knockdown, stun: m.stun });
        }
      }
    }
    if (m.spawnAt && !this.spawned && this.mt >= m.spawnAt) { this.spawned = true; if (this.spawnFn) this.spawnFn(); }
    if (this.mt >= this.moveDur) {
      const next = this.moveQueue.shift();
      if (next) this.startMove(next); else this.setState('idle');
    }
  }
  startDash(speed, dur, hit, windup = 280) {
    this.setState('dash'); this.dashSpeed = speed; this.dashDur = dur; this.dashHit = hit; this.windup = windup; this.hitSet = new Set();
    this.vx = 0; this.vy = 0;
  }
  updateDash(dt) {
    if (this.t < this.windup) { this.frame('jab0'); this.flash = (Math.floor(this.t / 60) % 2) ? 40 : 0; return; }
    this.vx = this.facing * this.dashSpeed; this.vy = 0;
    this.physics(dt);
    this.frame(this.ai === 'dasher' ? 'jab1' : 'run' + (Math.floor(this.t / 70) % 4));
    if (Math.floor(this.t / 80) % 2) this.scene.fx.dust(this.x - this.facing * 10, this.y, 1);
    const p = this.scene.player;
    if (p && !this.hitSet.has(p) && p.isAttackable() && Math.abs(p.x - this.x) < 46 && Math.abs(p.y - this.y) < 20 && p.z < 40) {
      this.hitSet.add(p);
      this.scene.enemyHits(this, p, { dmg: this.atk * this.dashHit.dmg, kb: this.dashHit.kb, launch: this.dashHit.launch, knockdown: this.dashHit.knockdown, stun: this.dashHit.stun });
      if (this.dashHit.vamp) { this.hp = Math.min(this.maxHp, this.hp + this.atk * 2); this.scene.fx.number(this.x, this.y - 140, '+' + Math.round(this.atk * 2), '#7cff6a'); }
    }
    if (this.t > this.windup + this.dashDur) { this.setState('idle'); this.vx = 0; }
  }
  startEscape() {
    this.setState('escape'); this.inv = 99999; this.dropToken();
    const b = this.scene.bounds;
    this.escapeDir = this.x - b.minX < b.maxX - this.x ? -1 : 1;
  }
  updateEscape(dt) {
    if (this.t < 900) { this.frame('victory'); return; }
    this.facing = this.escapeDir; this.vx = this.escapeDir * 340; this.vy = 0;
    this.physics(dt, false);
    this.frame('run' + (Math.floor(this.t / 70) % 4));
    const cx = this.scene.camX;
    if (this.x < cx - 120 || this.x > cx + 1080) this.remove();
  }

  // ---------------- BOSS AI ----------------
  thinkBoss(dt, p) {
    const dx = p.x - this.x, dy = p.y - this.y;
    this.facing = Math.sign(dx) || this.facing;
    if (this.phase === 1 && this.hp < this.maxHp * 0.5) { this.phase = 2; this.speed *= 1.15; this.scene.bossPhase(this); }
    const near = Math.abs(dx) < this.reach + 26 && Math.abs(dy) < 16;
    if (this.cool > 0) {
      // circle the player
      const side = this.x < p.x ? -1 : 1;
      this.walkTo(p.x + side * (near ? this.reach : 150), p.y + (near ? 0 : Math.sin(this.t / 600) * 40), dt);
      this.facing = Math.sign(dx) || 1;
      return;
    }
    const moves = this.def.moves;
    let mv = near ? 'combo' : moves[Math.floor(Math.random() * moves.length)];
    if (mv === 'combo' && !near) {
      if (this.walkTo(p.x - Math.sign(dx) * this.reach, p.y, dt)) mv = 'combo'; else return;
    }
    if (mv === 'heal' && this.healed >= 2) mv = 'dash';
    this.cool = (this.phase === 2 ? rnd(700, 1300) : rnd(1100, 1900));
    const S = this.scene;
    switch (mv) {
      case 'combo': this.startMove('punch'); this.moveQueue.push('punch2', Math.random() < 0.5 ? 'upperB' : 'kick'); break;
      case 'dash': this.startDash(440, 520, { dmg: 1.3, kb: 300, launch: 280, knockdown: true }, 380); break;
      case 'grab': this.startDash(420, 520, { dmg: 1.6, kb: 280, launch: 300, knockdown: true, vamp: true }, 450); break;
      case 'spread': this.startMove('cast', () => {
        const n = this.phase === 2 ? 5 : 3;
        for (let i = 0; i < n; i++) S.spawnProjectile({ type: this.def.proj === 'abyss' ? 'orb' : 'triangle', owner: this, x: this.x + this.facing * 40, y: this.y, z: 60, vx: this.facing * 300, vy: (i - (n - 1) / 2) * 55, dmg: this.atk * 0.9, life: 3000 });
      }); break;
      case 'potion': this.startMove('throwP', () => {
        const n = this.phase === 2 ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const tx = p.x + (i - (n - 1) / 2) * 90, ty = p.y + (Math.random() - 0.5) * 40, T = 0.85;
          S.spawnProjectile({ type: 'potion', owner: this, x: this.x, y: this.y, z: 90, vx: (tx - this.x) / T, vy: (ty - this.y) / T, vz: 0.5 * GRAVITY * T - 90 / T, gravity: true, dmg: this.atk * 0.8, life: 4000 });
        }
      }); break;
      case 'heal': this.startMove('cast', () => { this.healed = (this.healed || 0) + 1; const h = Math.round(this.maxHp * 0.12); this.hp = Math.min(this.maxHp, this.hp + h); S.fx.number(this.x, this.y - 150, '+' + h, '#7cff6a', 20); sfx.heal(); S.fx.burst(this.x, this.y - 60, 0x7cff6a, 16); }); break;
      case 'apples': this.startMove('cast', () => {
        const n = this.phase === 2 ? 8 : 5;
        for (let i = 0; i < n; i++) {
          const tx = i === 0 ? p.x : p.x + rnd(-260, 260), ty = i === 0 ? p.y : rnd(WALK_TOP, WALK_BOTTOM);
          S.time.delayedCall(i * 120, () => S.spawnProjectile({ type: 'apple', owner: this, x: tx, y: ty, z: 520, vz: -100, gravity: true, dmg: this.atk * 0.9, life: 4000, warn: true }));
        }
      }); break;
      case 'slam': this.startMove('slamM', () => { S.spawnProjectile({ type: 'wave', owner: this, x: this.x, y: this.y, z: 0, dmg: this.atk * 1.1, life: 600, radius: 0, maxR: 190 }); S.shake(250, 0.012); sfx.boom(); }); break;
      case 'orb': this.startMove('cast', () => {
        const n = this.phase === 2 ? 3 : 2;
        for (let i = 0; i < n; i++) S.spawnProjectile({ type: 'orb', owner: this, x: this.x + this.facing * 30, y: this.y + (i - 0.5) * 40, z: 70, vx: this.facing * 160, dmg: this.atk * 0.8, life: 4200, homing: true });
      }); break;
      case 'abyss': this.startMove('slamM', () => {
        const dir = this.facing; const rows = this.phase === 2 ? [-40, 0, 40] : [0];
        rows.forEach((oy) => { for (let i = 1; i <= 9; i++) S.time.delayedCall(i * 70, () => S.spawnProjectile({ type: 'spike', owner: this, x: this.x + dir * i * 55, y: this.y + oy, z: 0, dmg: this.atk * 0.9, life: 420 })); });
        S.shake(200, 0.008); sfx.boom();
      }); break;
      case 'summon': this.startMove('cast', () => { S.summonMinions(this, this.phase === 2 ? 3 : 2); }); break;
      default: this.cool = 200;
    }
  }
}
