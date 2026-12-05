import * as Phaser from 'phaser';
import { Input } from '../core/input.js';
import { sfx, playMusic, toggleMute } from '../core/audio.js';
import { Save, xpForLevel } from '../core/save.js';
import { STAGES, WALK_TOP, WALK_BOTTOM } from '../data/stages.js';
import { HEROES, ENEMIES, BOSSES, rivalName } from '../data/characters.js';
import { computeStats, applyGearToLook, generateItem, rollRarity, RARITIES, IDEAS } from '../data/items.js';
import { registerFighter } from '../gfx/puppet.js';
import { buildBackground, addPaintedBackground } from '../gfx/backgrounds.js';
import { Player, Enemy } from '../game/entities.js';
import { fixText } from './Menus.js';
import { StyleMeter, FX, Projectile, Pickup, Breakable, RANKS } from '../game/systems.js';

const FONT = '"Press Start 2P", monospace';
export const STEP_MS = 1000 / 60; // simulation tick
// smooth value noise from layered sines (cheap stand-in for Perlin); returns about -1..1
const wobble = (t, seed) => (Math.sin(t * 1.0 + seed) + Math.sin(t * 2.31 + seed * 1.7) * 0.5 + Math.sin(t * 4.13 + seed * 3.1) * 0.25) / 1.75;
const rnd = (a, b) => a + Math.random() * (b - a);
const ELITES = [
  { name: 'Veloz', speedMul: 1.55, tint: 0x9ad8ff },
  { name: 'Blindado', poise: 3, hpMul: 1.4, tint: 0xd0d0e0 },
  { name: 'Vampírico', vamp: true, tint: 0xff9090 },
  { name: 'Ardente', burn: true, tint: 0xffc070 },
];

const SHADOW_ART = {
  sofista: { art: ['diogenes', 'tesla'], tint: 0x9a5a4a, scale: 0.94 },
  niilista: { art: ['hypatia', 'tesla'], tint: 0x5a4a82, scale: 0.98 },
  dogmatico: { art: ['diogenes', 'hypatia'], tint: 0x8a2a3a, scale: 1.2 },
  cetico: { art: ['tesla', 'hypatia'], tint: 0x3a8a82, scale: 0.96 },
};

export class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) { this.stageIndex = data.stage || 0; }

  create() {
    // the scene instance is reused between stages: drop references to the previous run's objects
    this.player = null; this.boss = null; this.hudTarget = null; this.pauseUi = null;
    const save = this.save = Save.get();
    const stage = this.stage = STAGES[this.stageIndex];
    this.hero = HEROES[save.hero];
    this.stageLevel = stage.id;
    this.cameras.main.setBackgroundColor(stage.theme.sky[0]);
    this.cameras.main.scrollX = 0;

    // background layers
    const bgKey = 'bg' + stage.id;
    if (!addPaintedBackground(this, stage)) {
      buildBackground(this, bgKey, stage);
      this.add.image(0, 0, bgKey + '_far').setOrigin(0).setScale(2).setScrollFactor(0.25).setDepth(-3000);
      this.add.image(0, 0, bgKey + '_mid').setOrigin(0).setScale(2).setScrollFactor(0.55).setDepth(-2900);
      this.add.image(0, 0, bgKey + '_near').setOrigin(0).setScale(2).setScrollFactor(1).setDepth(-2800);
    }

    // state
    this.enemies = []; this.projectiles = []; this.pickups = []; this.props = [];
    this.tokens = new Set();
    this.fx = new FX(this);
    this.style = new StyleMeter();
    this.hitstopTicks = 0; this.timeScale = 1; this.slowMo = 0;
    // fixed-step simulation (60 Hz) + render interpolation; see update()
    this.acc = 0; this.alpha = 1; this.tickN = 0; this.simTicks = 0; this.simNow = 0;
    this.camX = 0; this.pcamX = 0; this.look = 0; this.trauma = 0;
    this.fpsText = null;
    this.lives = 3;
    this.waveIndex = 0; this.waveActive = false; this.lockX = null; this.camMin = 0;
    this.bossState = 'none'; this.boss = null;
    this.run = { kills: 0, gold: 0, xp: 0, items: [], bestRank: 0, stage: this.stageIndex, legendaries: 0 };
    this.playerGone = false; this.ended = false; this.paused = false;
    this.lastAttacker = null; this.magnet = false; this.koHandled = false; this.hudTarget = null;

    // player
    this.refreshPlayerTexture();
    this.player = new Player(this, 'player_tex', 200, 440, this.hero, computeStats(this.hero, save));
    this.player.setPainted(this.hero.id);
    this.bounds = { minX: 0, maxX: 960 };

    // props & weapons
    for (let x = 520; x < stage.length - 900; x += rnd(420, 700)) {
      this.props.push(new Breakable(this, x, rnd(WALK_TOP + 10, WALK_BOTTOM - 10), Math.random() < 0.6 ? 'amphora' : 'crate'));
    }
    [1250, 2900].forEach((x) => this.pickups.push(new Pickup(this, 'weapon', x, rnd(WALK_TOP + 20, WALK_BOTTOM - 20))));

    this.buildHud();
    playMusic(stage.music);
    this.banner(stage.name, stage.sub, '#ffffff', 2200);
    if (!save.seenIntro) {
      save.seenIntro = true; Save.write();
      this.time.delayedCall(2400, () => this.toast('J/Z soco · K/X pulo · L/C especial · I bolsa', '#ffe14f', 5000));
      this.time.delayedCall(5200, () => this.toast('Varie os golpes: ESTILO alto = loot melhor!', '#ff8a1f', 5000));
    }
    Input.flush();

    this.events.off('resume');
    this.events.on('resume', () => { Input.flush(); this.onGearChanged(); });
  }

  refreshPlayerTexture() {
    const look = applyGearToLook(this.hero.look, this.save);
    registerFighter(this, 'player_tex', look);
    if (this.player) this.player.setTex('player_tex');
  }
  onGearChanged() {
    this.refreshPlayerTexture();
    this.player.applyStats(computeStats(this.hero, this.save));
  }

  // ------------------------------------------------------------------ HUD
  buildHud() {
    const D = 10000;
    const fix = (o) => o.setScrollFactor(0).setDepth(D);
    this.hudG = fix(this.add.graphics());
    const t = (x, y, s, size = 10, color = '#ffffff') => fix(this.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#0a0610', strokeThickness: 4 }));
    this.hud = {
      name: t(20, 14, `${this.hero.name}`, 12, '#ffe14f'),
      lvl: t(20, 60, '', 9, '#ffffff'),
      gold: t(140, 60, '', 9, '#ffd84a'),
      lives: t(250, 60, '', 9, '#ff8a8a'),
      rank: t(940, 10, 'D', 40, '#9a9a9a').setOrigin(1, 0),
      rankWord: t(940, 58, '', 9, '#ffffff').setOrigin(1, 0),
      loot: t(940, 86, '', 9, '#ffd84a').setOrigin(1, 0),
      combo: t(940, 106, '', 12, '#ffffff').setOrigin(1, 0),
      target: t(20, 84, '', 9, '#ffffff'),
      bossName: t(480, 478, '', 14, '#ff6a6a').setOrigin(0.5, 0).setVisible(false),
      go: fix(this.add.image(890, 280, 'arrow').setScale(3).setVisible(false)),
      goText: t(860, 240, 'VAI!', 14, '#ffe14f').setVisible(false),
    };
    this.toasts = [];
  }
  drawHud() {
    const g = this.hudG; g.clear();
    const p = this.player, st = this.style;
    // player bars
    g.fillStyle(0x0a0610, 0.75).fillRect(12, 8, 330, 70);
    g.fillStyle(0x3a0a14, 1).fillRect(20, 32, 260, 12);
    const hpk = Math.max(0, p.hp / p.maxHp);
    g.fillStyle(hpk > 0.35 ? 0x4ad45a : 0xe83a3a, 1).fillRect(20, 32, 260 * hpk, 12);
    g.fillStyle(0xffffff, 0.25).fillRect(20, 32, 260 * hpk, 3);
    g.fillStyle(0x2a1a0a, 1).fillRect(20, 47, 200, 6);
    g.fillStyle(p.fury >= 35 ? 0xff8a1f : 0x8a5a2a, 1).fillRect(20, 47, 200 * (p.fury / 100), 6);
    for (let i = 1; i < 3; i++) g.fillStyle(0x0a0610, 1).fillRect(20 + 200 * (i * 35 / 100), 47, 2, 6);
    const need = xpForLevel(this.save.level);
    g.fillStyle(0x1a1a3a, 1).fillRect(20, 56, 320, 3);
    g.fillStyle(0x7a9aff, 1).fillRect(20, 56, 320 * Math.min(1, this.save.xp / need), 3);
    this.hud.lvl.setText(`Nv ${this.save.level}`).setY(64);
    this.hud.gold.setText(`◉ ${this.save.gold}`).setY(64);
    this.hud.lives.setText(`♥ x${this.lives}`).setY(64);
    this.hud.name.setText(`${this.hero.name}  ${Math.ceil(p.hp)}/${p.maxHp}`);
    // style
    const R = st.rank;
    if (this.hud.rank.text !== R.r) { this.hud.rank.setText(R.r); this.tweens.add({ targets: this.hud.rank, scale: { from: 1.6, to: 1 }, duration: 250 }); }
    this.hud.rank.setColor(R.color);
    this.hud.rankWord.setText(fixText(R.word.toUpperCase())).setColor(R.color);
    g.fillStyle(0x0a0610, 0.7).fillRect(800, 74, 140, 6);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(R.color).color, 1).fillRect(800, 74, 140 * st.progress(), 6);
    this.hud.loot.setText(`LOOT x${R.mult.toFixed(2)}`);
    this.hud.combo.setText(p.comboHits >= 3 ? `${p.comboHits} GOLPES` : '');
    // target
    const tg = this.hudTarget;
    if (tg && !tg.isBoss && this.time.now - this.hudTargetTime < 2200 && !tg.removed) {
      g.fillStyle(0x0a0610, 0.75).fillRect(12, 80, 260, 30);
      g.fillStyle(0x3a0a14, 1).fillRect(20, 98, 240, 7);
      g.fillStyle(tg.rival ? 0xff8a1f : tg.elite ? 0x5ea8ff : 0xe8c03a, 1).fillRect(20, 98, 240 * Math.max(0, tg.hp / tg.maxHp), 7);
      this.hud.target.setText(tg.name).setColor(tg.rival ? '#ff8a1f' : tg.elite ? '#5ea8ff' : '#ffffff').setVisible(true);
    } else this.hud.target.setVisible(false);
    // boss
    if (this.boss && this.bossState === 'fight' && !this.boss.removed) {
      const b = this.boss;
      g.fillStyle(0x0a0610, 0.8).fillRect(180, 470, 600, 58);
      g.fillStyle(0x3a0a14, 1).fillRect(190, 502, 580, 14);
      g.fillStyle(b.phase === 2 ? 0xff3a3a : 0xc03ae8, 1).fillRect(190, 502, 580 * Math.max(0, b.hp / b.maxHp), 14);
      g.fillStyle(0xffffff, 0.25).fillRect(190, 502, 580 * Math.max(0, b.hp / b.maxHp), 4);
      this.hud.bossName.setText(`${b.def.name} · ${b.def.title}`).setVisible(true);
    } else this.hud.bossName.setVisible(false);
    // go arrow
    const showGo = !this.waveActive && this.bossState === 'none' && this.enemies.length === 0 && this.time.now % 800 < 500 && this.camX < this.stage.length - 980;
    this.hud.go.setVisible(showGo && this.waveIndex > 0); this.hud.goText.setVisible(showGo && this.waveIndex > 0);
  }
  toast(msg, color = '#ffffff', dur = 2400) {
    const tx = this.add.text(480, 130 + this.toasts.length * 22, fixText(msg), { fontFamily: FONT, fontSize: '11px', color, stroke: '#0a0610', strokeThickness: 5, align: 'center' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(10001);
    this.toasts.push(tx);
    this.tweens.add({ targets: tx, alpha: 0, delay: dur, duration: 400, onComplete: () => { tx.destroy(); this.toasts = this.toasts.filter((x) => x !== tx); this.toasts.forEach((x, i) => x.setY(130 + i * 22)); } });
  }
  banner(title, sub = '', color = '#ffffff', dur = 1800) {
    const c = this.add.container(480, 220).setScrollFactor(0).setDepth(10002);
    const bg = this.add.rectangle(0, 0, 1000, sub ? 96 : 70, 0x0a0610, 0.7);
    const t1 = this.add.text(0, sub ? -16 : 0, fixText(title), { fontFamily: FONT, fontSize: '30px', color, stroke: '#0a0610', strokeThickness: 8 }).setOrigin(0.5);
    c.add([bg, t1]);
    if (sub) c.add(this.add.text(0, 26, fixText(sub), { fontFamily: FONT, fontSize: '11px', color: '#d8d0e8', stroke: '#0a0610', strokeThickness: 4 }).setOrigin(0.5));
    c.setScale(1, 0); this.tweens.add({ targets: c, scaleY: 1, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: dur, duration: 300, onComplete: () => c.destroy() });
  }
  speech(f, text, dur = 2200) {
    const t = this.add.text(f.x, f.y - f.height - 30, text, { fontFamily: FONT, fontSize: '9px', color: '#140c1c', backgroundColor: '#f3ead7', padding: { x: 6, y: 5 }, wordWrap: { width: 260 }, align: 'center' }).setOrigin(0.5, 1).setDepth(9600);
    const follow = this.time.addEvent({ delay: 16, loop: true, callback: () => { if (!f.removed) t.setPosition(f.x, f.y - f.z - f.height - 30); } });
    this.time.delayedCall(dur, () => { follow.remove(); t.destroy(); });
  }

  // ------------------------------------------------------------------ helpers used by entities
  hittables() { return [...this.enemies.filter((e) => !e.dead && !e.removed), ...this.props.filter((p) => !p.dead)]; }
  requestToken(e) {
    for (const t of this.tokens) if (t.removed || t.dead || !t.token) this.tokens.delete(t);
    if (this.tokens.size < 2) { this.tokens.add(e); return true; }
    return false;
  }
  releaseToken(e) { this.tokens.delete(e); }
  // trauma-based shake (Eiserloh, GDC 'Math for Game Programmers: Juicing Your Cameras'): offset = max * trauma^2 * noise
  shake(ms, k) { this.trauma = Math.min(1, this.trauma + k * 48 + ms / 2500); }
  hitstop(ms) { this.hitstopTicks = Math.max(this.hitstopTicks, Math.round(ms / STEP_MS)); }
  fighters() { return this.player ? [this.player, ...this.enemies] : this.enemies; }
  spawnProjectile(cfg) { const p = new Projectile(this, cfg); this.projectiles.push(p); return p; }

  // ------------------------------------------------------------------ combat resolution
  playerHits(p, e, move) {
    if (e.isProp) return this.breakProp(e);
    const st = p.stats;
    let dmg = st.atk * (move.dmg || 1) * rnd(0.9, 1.1);
    let tag = null;
    if (p.has('navalha') && e.hp >= e.maxHp && !e.isBoss) { dmg *= 3; tag = 'NAVALHA!'; }
    const crit = Math.random() * 100 < st.crit;
    if (crit) dmg *= 1 + st.critDmg / 100;
    dmg = Math.max(1, Math.round(dmg));
    const dir = move.dirOverride || p.facing;
    const juggle = e.state === 'fall' && !move.throwMove;
    const info = { dmg, crit, kb: move.kb || 40, launch: move.launch, knockdown: move.knockdown, stun: move.stun || 380, dir };
    if (juggle) { info.knockdown = true; info.launch = Math.max(move.launch || 0, 230); info.kb = Math.max(60, (move.kb || 0) * 0.5); }
    this.applyHitToEnemy(e, info, move.id, move.style || 8, juggle ? 1.6 : 1, move.heavy);
    if (tag) this.fx.number(e.x, e.y - e.height - 30, tag, '#c46bff', 12);

    // weapon durability
    if (move.weapon && p.weapon) { p.weapon.uses--; if (p.weapon.uses <= 0) { p.weapon = null; sfx.breakObj(); this.fx.burst(e.x, e.y - 60, 0x9a6a3a, 8); this.toast('O bastão quebrou!', '#c8a878'); } }
    // fury, combo
    p.fury = Math.min(100, p.fury + 5 * (1 + st.fury / 100));
    p.comboHits++; p.comboClock = 1700;
    if (p.has('harmonia') && p.comboHits % 10 === 0) { const h = Math.round(p.maxHp * 0.06); p.hp = Math.min(p.maxHp, p.hp + h); this.fx.number(p.x, p.y - 150, '+' + h, '#7cff6a'); sfx.heal(); }
    if (st.leech > 0) p.hp = Math.min(p.maxHp, p.hp + dmg * st.leech / 100);
    if (st.burn > 0 && Math.random() * 100 < st.burn) { e.burn = 2200; e.tintColor = 0xffb080; }
    // IDEIAS
    if (p.has('eterno') && (move.id === 'jab' || move.id === 'cross')) {
      this.time.delayedCall(230, () => {
        if (e.removed || e.dead || !e.isAttackable()) return;
        const d2 = Math.max(1, Math.round(dmg * 0.5));
        this.applyHitToEnemy(e, { dmg: d2, kb: 20, stun: 300, dir }, 'eterno', 4, 1, false, 0xc46bff);
      });
    }
    if (p.has('bobina') && crit) this.chainLightning(e, dmg * 0.6, 2);
    if (p.has('pedra') && Math.random() < 0.2) this.dropGold(e.x, e.y, 1, Math.max(1, Math.round(this.stage.ilvl / 2)));
    if (move.finisher && p.has('fogo')) {
      this.spawnProjectile({ type: 'fire', owner: p, x: p.x + p.facing * 50, y: p.y, z: 60, vx: p.facing * 560, dmg: Math.round(st.atk * 1.2), life: 1100, pierce: true, knockdown: true, kb: 260, launch: 260 });
      sfx.special();
    }
    if (move.finisher && p.has('caverna')) this.shadowClone(p, dmg);
  }

  applyHitToEnemy(e, info, moveId, styleBase, styleBonus = 1, heavy = false, sparkColor = 0xffffff) {
    const wasFull = e.full; e.full = false; void wasFull;
    e.receiveHit(info);
    // Rasputin's immortality
    if (e.dead && e.isBoss && e.def.revive && !e.revived) {
      e.revived = true; e.dead = false; e.hp = 1;
      this.time.delayedCall(1600, () => {
        if (e.removed) return;
        e.hp = Math.round(e.maxHp * 0.5); sfx.laugh(); this.speech(e, 'AINDA NÃO! Hahaha!', 1800);
        this.fx.burst(e.x, e.y - 60, 0xb05aff, 24); this.shake(300, 0.01);
      });
    }
    this.hudTarget = e; this.hudTargetTime = this.time.now;
    const sx = e.x - info.dir * 12, sy = e.y - e.z - e.height * 0.6;
    this.fx.spark(sx, sy, info.crit || heavy, sparkColor);
    this.fx.impact(sx, sy, info.dir, info.crit || heavy || info.knockdown, sparkColor);
    this.fx.number(e.x + rnd(-12, 12), sy - 20, info.crit ? `${info.dmg}!` : `${info.dmg}`, info.crit ? '#ffe14f' : '#ffffff', info.crit ? 20 : 14);
    if (info.crit) { sfx.crit(); this.hitstop(80); } else { sfx.hit(heavy ? 1.4 : 1); this.hitstop(heavy ? 85 : 45); }
    if (heavy || info.crit) this.shake(90, 0.005);
    if (this.style.add(moveId, styleBase, styleBonus)) this.onRankUp();
    if (e.dead) this.onEnemyKilled(e);
  }

  projectileHitsEnemy(proj, e, info) {
    if (e.isProp) return this.breakProp(e);
    info.dmg = Math.max(1, Math.round(info.dmg));
    this.applyHitToEnemy(e, info, 'proj_' + proj.type, 7, 1, info.knockdown, proj.type === 'fire' ? 0xffa020 : 0xc46bff);
  }

  enemyHits(src, p, info) {
    if (!p || p !== this.player || !p.isAttackable() || this.ended) return;
    let dmg = info.dmg * (1 - p.stats.def / 100) * rnd(0.9, 1.1);
    dmg = Math.max(1, Math.round(dmg));
    const dir = info.dir || Math.sign(p.x - (src ? src.x : p.x)) || 1;
    p.receivePlayerHit({ dmg, kb: info.kb || 60, launch: info.launch, knockdown: info.knockdown, stun: info.stun || 380, dir });
    this.fx.number(p.x, p.y - p.height - 10, `-${dmg}`, '#ff5a5a', 16);
    this.fx.spark(p.x - dir * 10, p.y - p.z - 70, false, 0xff8a8a);
    sfx.hurt(); this.hitstop(info.knockdown ? 90 : 55); this.shake(120, info.knockdown ? 0.01 : 0.005);
    this.style.hurt(); p.fury = Math.min(100, p.fury + 8); p.comboHits = 0;
    if (src && src.team === 'enemy' && !src.isBoss && !src.dead) this.lastAttacker = src;
    else if (src && src.isBoss) this.lastAttacker = null;
    if (src && src.elite && src.elite.vamp) { src.hp = Math.min(src.maxHp, src.hp + dmg); }
    if (src && src.elite && src.elite.burn) { p.burn = 1600; }
    if (src && p.stats.thorns > 0 && !src.dead && src.hp !== undefined && src.team === 'enemy') {
      src.hp -= p.stats.thorns; this.fx.number(src.x, src.y - src.height, `${p.stats.thorns}`, '#7cff6a', 11);
      if (src.hp <= 0) src.receiveHit({ dmg: 0, kb: 200, launch: 250, knockdown: true, dir: -dir });
      if (src.dead) this.onEnemyKilled(src);
    }
  }

  burnDamage(f) {
    const dmg = Math.max(1, Math.round(f.maxHp * 0.025 + 2));
    if (f === this.player) {
      if (f.inv > 0) return;
      f.hp -= dmg; this.fx.number(f.x, f.y - f.height, `-${dmg}`, '#ffa020', 11);
      if (f.hp <= 0) { f.hp = 0; f.receivePlayerHit({ dmg: 0, kb: 100, launch: 250, knockdown: true, dir: -f.facing }); }
      return;
    }
    f.hp -= dmg; this.fx.number(f.x, f.y - f.height, `${dmg}`, '#ffa020', 11);
    this.fx.particle(f.x + rnd(-10, 10), f.y - 60, 'px', 0xffa020, 0, -120, 400, 2, -100);
    if (f.burn <= 0) f.tintColor = f.elite ? f.elite.tint : null;
    if (f.hp <= 0 && !f.dead) { f.hp = 0.001; f.receiveHit({ dmg: 1, kb: 120, launch: 220, knockdown: true, dir: 1 }); if (f.dead) this.onEnemyKilled(f); }
  }

  thrownCollide(e) {
    for (const o of this.hittables()) {
      if (o === e || e.hitByThrow.has(o) || !o.isAttackable()) continue;
      if (Math.abs(o.x - e.x) < 44 && Math.abs(o.y - e.y) < 22) {
        e.hitByThrow.add(o);
        if (o.isProp) { this.breakProp(o); continue; }
        this.applyHitToEnemy(o, { dmg: Math.round(this.player.stats.atk * 1.1), kb: 280, launch: 300, knockdown: true, dir: Math.sign(e.vx) || 1, crit: false }, 'throwhit', 20, 1.5, true);
      }
    }
  }

  chainLightning(from, dmg, n) {
    const others = this.enemies.filter((o) => o !== from && !o.dead && o.isAttackable() && Math.abs(o.x - from.x) < 340)
      .sort((a, b) => Math.abs(a.x - from.x) - Math.abs(b.x - from.x)).slice(0, n);
    let src = from;
    others.forEach((o, i) => {
      this.time.delayedCall(60 * (i + 1), () => {
        if (o.removed) return;
        this.fx.bolt(src.x, src.y - 70, o.x, o.y - 70); sfx.zap();
        if (!o.dead && o.isAttackable()) this.applyHitToEnemy(o, { dmg: Math.max(1, Math.round(dmg)), kb: 30, stun: 500, dir: Math.sign(o.x - from.x) || 1 }, 'bobina', 6, 1, false, 0x9ad8ff);
        src = o;
      });
    });
  }

  shadowClone(p, dmg) {
    const img = this.add.sprite(p.x - p.facing * 20, p.y, p.key, 'kick').setScale(2).setOrigin(0.5, p.sheet.footY / p.sheet.fh)
      .setFlipX(p.facing < 0).setTint(0x3a1a6a).setAlpha(0.75).setDepth(p.y - 1);
    const dir = p.facing;
    this.tweens.add({ targets: img, x: img.x + dir * 120, duration: 260, onComplete: () => {
      for (const e of this.hittables()) {
        if (!e.isAttackable()) continue;
        const dx = (e.x - img.x) * dir;
        if (dx > -20 && dx < 110 && Math.abs(e.y - p.y) < 30) {
          if (e.isProp) this.breakProp(e);
          else this.applyHitToEnemy(e, { dmg: Math.round(dmg * 0.8), kb: 300, launch: 300, knockdown: true, dir }, 'caverna', 10, 1, true, 0x8a5aff);
        }
      }
      this.tweens.add({ targets: img, alpha: 0, duration: 250, onComplete: () => img.destroy() });
    } });
  }

  gravityWave(p) {
    this.spawnProjectile({ type: 'wave', owner: p, x: p.x, y: p.y, dmg: Math.round(p.stats.atk * 0.9), life: 420, radius: 0, maxR: 170 });
    sfx.boom(); this.shake(120, 0.006);
  }

  startSpecial(p) {
    const id = this.hero.id;
    this.fx.burst(p.x, p.y - 60, 0xffe14f, 18);
    if (id === 'diogenes') {
      const ring = this.add.image(p.x, p.y, 'ring').setScale(1).setTint(0xffcf4a).setDepth(p.y - 2);
      this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 400, onComplete: () => ring.destroy() });
    } else if (id === 'hypatia') {
      for (let i = 0; i < 4; i++) this.spawnProjectile({ type: 'orbit', owner: p, x: p.x, y: p.y, ang: (i * Math.PI) / 2, dmg: Math.round(p.stats.atk * 0.7), life: 3800, kb: 90, launch: 0, pierce: true })
        .sprite.setTexture('star').setScale(3).setTint(0x9ad8ff);
    } else if (id === 'tesla') {
      this.cameras.main.flash(150, 150, 210, 255);
      const cx = this.camX;
      this.hittables().filter((e) => e.x > cx && e.x < cx + 960).forEach((e, i) => {
        this.time.delayedCall(i * 50, () => {
          if (e.dead || e.removed) return;
          const h = p.handPos();
          this.fx.bolt(h.x, h.y, e.x, e.y - 60); sfx.zap();
          if (e.isProp) return this.breakProp(e);
          if (e.isAttackable()) this.applyHitToEnemy(e, { dmg: Math.round(p.stats.atk * 1.5), kb: 120, launch: 220, knockdown: true, dir: Math.sign(e.x - p.x) || 1 }, 'special', 6, 1, true, 0x9ad8ff);
        });
      });
    }
  }

  onRankUp() {
    const R = this.style.rank;
    sfx.rank();
    if (this.style.rankIndex() >= 3) {
      const t = this.add.text(940, 140, fixText(`${R.r}! ${R.word.toUpperCase()}`), { fontFamily: FONT, fontSize: '14px', color: R.color, stroke: '#0a0610', strokeThickness: 6 }).setOrigin(1, 0).setScrollFactor(0).setDepth(10003);
      this.tweens.add({ targets: t, x: 900, alpha: 0, delay: 600, duration: 500, onComplete: () => t.destroy() });
    }
    this.run.bestRank = Math.max(this.run.bestRank, this.style.rankIndex());
  }

  // ------------------------------------------------------------------ kills, loot, xp
  onEnemyKilled(e) {
    if (e.killed) return;
    e.killed = true; e.dropToken();
    const def = e.def;
    this.run.kills++; this.save.stats.kills++;
    let xp = def.xp * (1 + (this.stageLevel - 1) * 0.6);
    if (e.elite) xp *= 2.5;
    if (e.rival) xp *= 4;
    this.addXp(Math.round(xp));
    const gmin = def.gold[0], gmax = def.gold[1];
    let gold = Math.round(rnd(gmin, gmax) * (1 + (this.stageLevel - 1) * 0.7) * (e.elite ? 2 : 1));
    const R = this.style.rank;
    const mf = this.player.stats.mf;
    if (e.isBoss) return this.onBossKilled(e, gold);
    this.dropGold(e.x, e.y, Math.min(8, 2 + Math.floor(gold / 6)), Math.max(1, Math.round(gold / Math.min(8, 2 + Math.floor(gold / 6)))));
    if (e.rival) {
      const back = e.rival.gold * 2;
      this.dropGold(e.x, e.y, 12, Math.max(1, Math.round(back / 12)));
      this.dropItem(e.x, e.y, 2, R.mult * 1.5);
      if (Math.random() < 0.5) this.dropItem(e.x, e.y, 1, R.mult);
      this.save.rivals = this.save.rivals.filter((r) => r.id !== e.rival.id);
      Save.write();
      this.banner('VINGANÇA!', `${e.rival.name} devolveu ${back} dracmas em dobro!`, '#ff8a1f', 2200);
      sfx.levelup();
      return;
    }
    const base = { sofista: 0.13, niilista: 0.16, cetico: 0.16, dogmatico: 0.42 }[e.typeId] || 0.15;
    const chance = Math.min(0.95, base * R.mult * (1 + mf / 200));
    if (e.elite) this.dropItem(e.x, e.y, 1, R.mult * 1.2);
    if (Math.random() < chance) this.dropItem(e.x, e.y, 0, R.mult * (1 + mf / 100));
    if (Math.random() < 0.08) this.pickups.push(new Pickup(this, 'food', e.x, e.y, { food: 'bread', heal: 0.25, vz: 300, vx: rnd(-80, 80) }));
  }

  dropGold(x, y, n, value) {
    for (let i = 0; i < n; i++) this.pickups.push(new Pickup(this, 'gold', x, y, { value, vx: rnd(-160, 160), vy: rnd(-40, 40), vz: rnd(260, 480) }));
  }
  dropItem(x, y, minRarity = 0, mult = 1) {
    const rarity = rollRarity(mult, minRarity);
    const ilvl = Math.max(1, this.stage.ilvl + Math.floor(rnd(-1, 3)) + Math.floor(this.save.level / 4));
    const item = generateItem(ilvl, rarity);
    const pk = new Pickup(this, 'item', x, y, { item, vx: rnd(-120, 120), vy: rnd(-30, 30), vz: rnd(380, 520) });
    this.pickups.push(pk);
    sfx.loot(rarity);
    if (rarity >= 3) { this.cameras.main.flash(120, ...hexToRgbArr(RARITIES[rarity].color)); this.fx.burst(x, y - 60, RARITIES[rarity].hex, 24); }
    return item;
  }

  takePickup(pk, p) {
    if (pk.taken) return;
    const save = this.save;
    if (pk.kind === 'gold') {
      const v = Math.max(1, Math.round(pk.data.value * (1 + p.stats.gold / 100)));
      save.gold += v; this.run.gold += v; sfx.coin();
    } else if (pk.kind === 'item') {
      const it = pk.data.item;
      const R = RARITIES[it.rarity];
      if (save.bag.length >= Save.BAG_SIZE) {
        const v = salvageValue(it); save.gold += v; this.run.gold += v;
        this.toast(`Bolsa cheia! ${it.name} vendido: ${v}◉`, '#ffd84a');
      } else {
        save.bag.push(it);
        const cur = save.equipped[it.slot];
        const better = !cur || it.power > cur.power;
        this.toast(`${it.name}${it.idea ? ' ✦' + IDEAS[it.idea].name : ''}`, R.color, 2600);
        if (better) this.toast('▲ Melhor que o equipado! (I = bolsa)', '#7cff6a', 2200);
      }
      this.run.items.push(it);
      if (it.rarity === 4) { this.run.legendaries++; save.stats.legendaries++; }
      sfx.pickup();
      Save.write();
    } else if (pk.kind === 'food') {
      const h = Math.round(p.maxHp * pk.data.heal);
      p.hp = Math.min(p.maxHp, p.hp + h); sfx.heal(); this.fx.number(p.x, p.y - 150, `+${h}`, '#7cff6a', 16);
    }
    pk.destroy();
    this.pickups = this.pickups.filter((x) => x !== pk);
  }

  dropWeapon(p) {
    this.pickups.push(new Pickup(this, 'weapon', p.x, p.y, { vz: 300, vx: -p.facing * 120 }));
  }

  breakProp(o) {
    if (o.dead) return;
    o.dead = true; sfx.breakObj(); this.hitstop(40);
    this.fx.burst(o.x, o.y - 30, o.sprite.texture.key === 'amphora' ? 0xb0562a : 0x8a5a32, 14, 300);
    o.sprite.destroy(); o.shadow.destroy();
    this.props = this.props.filter((x) => x !== o);
    const r = Math.random();
    if (r < 0.42) this.pickups.push(new Pickup(this, 'food', o.x, o.y, Math.random() < 0.6 ? { food: 'bread', heal: 0.3, vz: 260 } : { food: 'grapes', heal: 0.5, vz: 260 }));
    else if (r < 0.8) this.dropGold(o.x, o.y, 4, Math.max(1, this.stage.ilvl));
    else if (r < 0.92) this.dropItem(o.x, o.y, 0, this.style.rank.mult);
    this.style.add('prop', 4);
  }

  addXp(n) {
    const s = this.save;
    s.xp += n; this.run.xp += n;
    let leveled = false;
    while (s.xp >= xpForLevel(s.level) && s.level < 60) { s.xp -= xpForLevel(s.level); s.level++; leveled = true; }
    if (leveled) {
      this.player.applyStats(computeStats(this.hero, s), true);
      sfx.levelup(); this.banner(`NÍVEL ${s.level}!`, 'Vida restaurada · atributos aumentados', '#7aff8a', 1500);
      this.fx.burst(this.player.x, this.player.y - 60, 0x7aff8a, 30, 420);
      Save.write();
    }
  }

  // ------------------------------------------------------------------ spawning
  spawnEnemy(typeId, side, opts = {}) {
    const def = ENEMIES[typeId];
    const cam = this.cameras.main;
    const look = Math.floor(Math.random() * def.looks.length);
    const x = side > 0 ? this.camX + 960 + 50 + rnd(0, 80) : this.camX - 50 - rnd(0, 80);
    const y = rnd(WALK_TOP + 10, WALK_BOTTOM - 10);
    const sl = this.stageLevel;
    let o = { typeId, hpMul: 1 + 0.55 * (sl - 1), atkMul: 1 + 0.35 * (sl - 1), entering: 900, ...opts };
    let key = `en_${typeId}_${opts.look != null ? opts.look : look}`;
    if (opts.rival) {
      o.hpMul *= 3 + opts.rival.lvl * 0.6; o.atkMul *= 1.25 + opts.rival.lvl * 0.1; o.name = `${opts.rival.name}`;
    } else if (!opts.noElite && Math.random() < 0.06 + 0.03 * sl && !(sl === 1 && this.waveIndex <= 1)) {
      const el = ELITES[Math.floor(Math.random() * ELITES.length)];
      o.elite = el; o.hpMul *= 2.2 * (el.hpMul || 1); o.speedMul = el.speedMul || 1; if (el.poise) o.poise = el.poise;
      o.name = `${def.name} ${el.name}`;
    }
    const e = new Enemy(this, key, x, y, def, o);
    // Until each enemy school has its own painting, they appear as tinted "cave shadows"
    // of the painted heroes (Plato's cave), which keeps the art style consistent.
    const sh = SHADOW_ART[typeId];
    if (sh && e.setPainted(sh.art.find((a) => a !== this.hero.id) || sh.art[0])) { e.baseTint = sh.tint; e.paintScale = sh.scale; }
    if (o.elite) e.tintColor = o.elite.tint;
    if (o.elite || o.rival) {
      e.label = this.add.text(x, y, o.name, { fontFamily: FONT, fontSize: '8px', color: o.rival ? '#ff8a1f' : '#5ea8ff', stroke: '#0a0610', strokeThickness: 4 }).setOrigin(0.5, 1);
      if (o.rival) e.crown = this.add.image(x, y, 'crown').setScale(2.5);
    }
    this.enemies.push(e);
    return e;
  }

  startWave(w) {
    this.waveActive = true;
    this.lockX = this.camX;
    let i = 0;
    const list = [];
    for (const [type, n] of w.spawn) for (let k = 0; k < n; k++) list.push(type);
    list.forEach((type) => {
      const side = i % 2 === 0 ? 1 : -1;
      const delay = i * 380;
      i++;
      this.time.delayedCall(delay, () => {
        if (this.ended) return;
        if (type === 'rival') {
          const avail = this.save.rivals.filter((r) => !this.enemies.some((e) => e.rival && e.rival.id === r.id));
          if (!avail.length) return;
          const r = avail[0];
          const e = this.spawnEnemy(r.type, side, { rival: r, look: r.look, noElite: true });
          this.time.delayedCall(900, () => { if (!e.removed) { this.speech(e, `Lembra de mim? ${r.title}!`, 2000); sfx.laugh(); } });
          this.toast(`☠ RIVAL: ${r.name}, ${r.title}`, '#ff8a1f', 2600);
        } else this.spawnEnemy(type, side);
      });
    });
    this.waveSpawnUntil = this.time.now + list.length * 380 + 100;
  }

  summonMinions(boss, n) {
    for (let i = 0; i < n; i++) this.spawnEnemy(Math.random() < 0.5 ? 'sofista' : 'niilista', i % 2 ? 1 : -1, { noElite: true });
    this.speech(boss, 'Discípulos, a mim!', 1400);
  }

  startBoss() {
    this.bossState = 'intro';
    const id = this.stage.boss, def = BOSSES[id];
    const cam = this.cameras.main;
    this.lockX = this.stage.length - 960;
    const sl = this.stageLevel;
    const boss = new Enemy(this, 'boss_' + id, this.camX + 1060, 440, { ...def, s: def.look.s }, { boss: true, typeId: id, entering: 1100, hpMul: 1, atkMul: 1, name: def.name });
    boss.reach = def.reach * def.look.s;
    this.enemies.push(boss);
    this.boss = boss;
    void sl;
    sfx.bossIntro();
    this.time.delayedCall(1200, () => {
      this.banner(def.name, def.title, '#ff6a6a', 2000);
      this.speech(boss, def.quote, 2800);
    });
    this.time.delayedCall(3200, () => { this.bossState = 'fight'; boss.cool = 600; });
  }

  bossPhase(b) {
    this.toast(`${b.def.name} entrou em FÚRIA!`, '#ff3a3a', 2200);
    this.shake(300, 0.01); b.tintColor = 0xffb0b0; sfx.bossIntro();
  }

  onBossKilled(b, gold) {
    this.bossState = 'dead';
    this.slowMo = 1400;
    this.cameras.main.flash(300, 255, 240, 200);
    sfx.boom();
    // kill remaining minions
    this.enemies.forEach((e) => { if (e !== b && !e.dead) { e.hp = 0; e.receiveHit({ dmg: 0, kb: 200, launch: 300, knockdown: true, dir: Math.sign(e.x - b.x) || 1 }); e.killed = true; } });
    this.time.delayedCall(900, () => {
      this.dropGold(b.x, b.y, 20, Math.max(1, Math.round(gold / 20)));
      const R = this.style.rank;
      this.dropItem(b.x, b.y, 2, R.mult * 1.5);
      this.dropItem(b.x, b.y, 2, R.mult * 1.5);
      this.dropItem(b.x, b.y, 1, R.mult);
      if (Math.random() < 0.35 + 0.1 * this.style.rankIndex()) this.dropItem(b.x, b.y, 3, R.mult);
      this.banner('FASE CONCLUÍDA!', 'Pegue o seu loot!', '#ffe14f', 2400);
      sfx.levelup();
    });
    this.save.cleared[this.stage.id] = true;
    this.save.unlocked = Math.max(this.save.unlocked, Math.min(STAGES.length, this.stage.id + 1));
    Save.write();
    this.time.delayedCall(3600, () => { this.magnet = true; this.toast('O loot vem até você!', '#ffe14f'); });
    this.time.delayedCall(6000, () => this.finish(true));
  }

  // ------------------------------------------------------------------ player death & rivals
  onPlayerDown() {
    const p = this.player, save = this.save;
    if (p.has('cogito') && !p.cogitoUsed) {
      p.cogitoUsed = true;
      this.time.delayedCall(700, () => {
        p.dead = false; p.hp = Math.round(p.maxHp * 0.6); p.setState('getup'); p.inv = 2200;
        this.banner('COGITO, ERGO SUM!', 'Penso, logo existo. De novo.', '#c46bff', 1500);
        sfx.heal(); this.fx.burst(p.x, p.y - 60, 0xc46bff, 30);
      });
      return;
    }
    // the killer becomes (or levels up) a RIVAL and steals gold
    const k = this.lastAttacker;
    if (k && !k.removed && !k.dead && !k.isBoss) {
      const stolen = Math.min(save.gold, Math.max(5, Math.floor(save.gold * 0.15)));
      save.gold -= stolen;
      let r = k.rival;
      if (r) {
        r = save.rivals.find((x) => x.id === r.id) || r;
        r.gold += stolen; r.lvl++;
      } else {
        const nm = rivalName();
        r = { id: Date.now().toString(36), name: nm.name, title: nm.title, type: k.typeId, look: parseInt(k.key.split('_').pop(), 10) || 0, gold: stolen, lvl: 1, stage: this.stage.id };
        save.rivals.push(r);
        if (save.rivals.length > 6) save.rivals.shift();
      }
      Save.write();
      sfx.laugh();
      this.speech(k, `Hahaha! Esses ${stolen} dracmas agora são meus! Me chame de ${r.name}!`, 2600);
      k.startEscape();
      this.time.delayedCall(800, () => this.toast(`☠ ${r.name} virou seu RIVAL. Derrote-o para recuperar o ouro em dobro!`, '#ff8a1f', 4200));
    }
    this.lives--;
    if (this.lives > 0) {
      this.time.delayedCall(2000, () => {
        p.dead = false; p.hp = p.maxHp; p.setState('getup'); p.inv = 2600; p.fury = 100;
        this.enemies.forEach((e) => { if (!e.dead && !e.isBoss && Math.abs(e.x - p.x) < 260 && e.isAttackable()) e.receiveHit({ dmg: 0, kb: 260 * (Math.sign(e.x - p.x) || 1), launch: 250, knockdown: true, dir: Math.sign(e.x - p.x) || 1 }); });
        this.fx.burst(p.x, p.y - 60, 0xffe14f, 26);
        this.toast('Fúria cheia! Use o ESPECIAL (L)', '#ff8a1f');
      });
    } else {
      this.playerGone = true;
      this.time.delayedCall(1200, () => this.banner('FIM DE JOGO', 'Mas o loot e a experiência são seus!', '#ff6a6a', 2600));
      this.time.delayedCall(4200, () => this.finish(false));
    }
  }

  finish(won) {
    if (this.ended) return;
    // never lose loot: anything left on the floor is collected automatically
    for (const pk of [...this.pickups]) if (!pk.taken && pk.kind !== 'weapon') this.takePickup(pk, this.player);
    this.ended = true;
    this.run.won = won;
    this.run.bestRank = Math.max(this.run.bestRank, this.style.best);
    Save.write();
    this.scene.start('Results', this.run);
  }

  // ------------------------------------------------------------------ main loop
  // Fixed 60 Hz simulation decoupled from the display rate ("Fix Your Timestep", Glenn Fiedler):
  // the same speed and feel on 60/120/144 Hz screens, frame-exact timings for hit-stop, input
  // buffers and cancels, and a deterministic tick that rollback netcode can later re-simulate.
  // Rendering interpolates between the last two ticks, so motion stays smooth at any refresh rate.
  update(time, delta) {
    if (this.paused) { Input.poll(); return this.updatePause(); }
    const scale = this.slowMo > 0 ? 0.3 : 1;
    if (this.slowMo > 0) this.slowMo -= delta;
    this.acc = Math.min(this.acc + Math.min(delta, 100) * scale, STEP_MS * 6);
    let first = true;
    while (this.acc >= STEP_MS) {
      this.acc -= STEP_MS;
      if (first) {
        first = false;
        Input.poll();
        if (Input.pressed('mute')) this.toast(toggleMute() ? 'Som desligado' : 'Som ligado');
        if (Input.pressed('debug')) this.toggleFps();
        if (!this.ended && Input.pressed('pause')) return this.openPause();
        if (!this.ended && Input.pressed('inventory')) { this.scene.launch('Inventory', { from: 'Game' }); this.scene.pause(); return; }
      } else Input.hold();
      this.simTick(STEP_MS / 1000, time);
      if (this.ended) return;
    }
    this.alpha = this.acc / STEP_MS;
    this.fx.update(Math.min(delta, 50) / 1000);
    this.renderCamera(Math.min(delta, 50) / 1000);
    this.renderAll();
    this.drawHud();
    if (this.fpsText) this.fpsText.setText(`${Math.round(this.game.loop.actualFps)} fps · sim 60 Hz · hitstop ${this.hitstopTicks}`);
  }

  toggleFps() {
    if (this.fpsText) { this.fpsText.destroy(); this.fpsText = null; return; }
    this.fpsText = this.add.text(480, 528, '', { fontFamily: FONT, fontSize: '9px', color: '#7cff6a', stroke: '#0a0610', strokeThickness: 4 }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(30000);
  }

  simTick(dt, time) {
    this.tickN++;
    const p = this.player;
    for (const f of this.fighters()) { f.px = f.x; f.py = f.y; f.pz = f.z; }
    this.pcamX = this.camX;
    p.bufferInput(); // presses during hit-stop are kept, not lost
    if (this.hitstopTicks > 0) { this.hitstopTicks--; return; }
    this.simTicks++; this.simNow += dt * 1000;

    // camera target (logical, in sim): look-ahead toward where the player is heading, never scrolls back
    const maxCam = this.lockX != null ? this.lockX : this.stage.length - 960;
    const lookWant = p.facing * (Math.abs(p.vx) > 200 ? 90 : Math.abs(p.vx) > 40 ? 60 : 25);
    this.look += (lookWant - this.look) * (1 - Math.exp(-2.2 * dt));
    const want = Phaser.Math.Clamp(p.x - 430 + this.look, this.camMin, maxCam);
    if (want > this.camX) this.camX += Math.min(want - this.camX, Math.max(60 * dt, (want - this.camX) * (1 - Math.exp(-7 * dt))));
    this.camMin = this.camX;
    this.bounds = { minX: this.camX, maxX: this.camX + 960 };

    // waves
    const S = this.stage;
    if (!this.waveActive && this.bossState === 'none') {
      const w = S.waves[this.waveIndex];
      if (w && p.x > w.x) { this.waveIndex++; this.startWave(w); }
      else if (!w && p.x > S.length - 760) this.startBoss();
    }
    if (this.waveActive && time > this.waveSpawnUntil && this.enemies.every((e) => e.dead || e.removed || e.state === 'escape')) {
      this.waveActive = false; this.lockX = null;
      if (this.waveIndex < S.waves.length || this.bossState === 'none') sfx.confirm();
    }

    // update entities
    if (this.bossState !== 'intro') p.update(dt);
    else p.frame('idle0');
    if (p.state === 'ko' && !this.koHandled) { this.koHandled = true; this.onPlayerDown(); }
    if (p.state !== 'ko') this.koHandled = false;

    for (const e of this.enemies) if (!e.removed) { if (this.bossState === 'intro' && e.isBoss && e.entering <= 0) { e.frame('idle0'); } else e.update(dt); }
    this.enemies = this.enemies.filter((e) => !e.removed);
    this.separate(dt);
    for (const pr of this.projectiles) pr.update(dt);
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);
    for (const pk of this.pickups) {
      pk.update(dt);
      if (!pk.taken && (pk.kind === 'item' || pk.kind === 'food') && pk.age > 500 && !p.dead && Math.abs(pk.x - p.x) < 34 && Math.abs(pk.y - p.y) < 22) this.takePickup(pk, p);
    }
    this.style.update(dt);
  }

  renderCamera(dt) {
    const cam = this.cameras.main;
    this.trauma = Math.max(0, this.trauma - 1.6 * dt);
    const tr = this.trauma * this.trauma, t = this.time.now / 1000 * 22;
    const x = this.pcamX + (this.camX - this.pcamX) * this.alpha;
    cam.scrollX = x + 18 * tr * wobble(t, 1.3);
    cam.scrollY = 11 * tr * wobble(t, 7.9);
  }

  separate(dt) {
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j];
      if (a.dead || b.dead || a.z > 0 || b.z > 0 || a.state === 'grabbed' || b.state === 'grabbed') continue;
      const dx = b.x - a.x, dy = (b.y - a.y) * 2;
      const d = Math.hypot(dx, dy);
      if (d < 40 && d > 0.01) { const push = (40 - d) * 4 * dt; a.x -= (dx / d) * push; b.x += (dx / d) * push; a.y -= (dy / d) * push * 0.5; b.y += (dy / d) * push * 0.5; }
    }
  }

  renderAll() {
    const a = this.alpha;
    this.player.render(a);
    for (const e of this.enemies) {
      if (e.removed) continue;
      e.render(a);
      if (e.label) { e.label.setPosition(e.rx, e.ry - e.rz - e.height - 14).setDepth(9300).setVisible(e.state !== 'dead'); }
      if (e.crown) { e.crown.setPosition(e.rx, e.ry - e.rz - e.height - 34).setDepth(9300); }
    }
  }

  // ------------------------------------------------------------------ pause
  openPause() {
    this.paused = true;
    const c = this.pauseUi = this.add.container(480, 270).setScrollFactor(0).setDepth(20000);
    c.add(this.add.rectangle(0, 0, 960, 540, 0x000000, 0.6));
    c.add(this.add.text(0, -120, 'PAUSA', { fontFamily: FONT, fontSize: '32px', color: '#ffe14f', stroke: '#0a0610', strokeThickness: 8 }).setOrigin(0.5));
    this.pauseOpts = ['Continuar', 'Bolsa / Equipamento', 'Voltar ao Mapa'];
    this.pauseSel = 0;
    this.pauseTexts = this.pauseOpts.map((o, i) => {
      const t = this.add.text(0, -30 + i * 44, o, { fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#0a0610', strokeThickness: 6 }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { this.pauseSel = i; this.pauseChoose(); });
      c.add(t); return t;
    });
    const ideas = [...this.player.stats.ideas].map((k) => '✦ ' + IDEAS[k].name).join('   ') || 'Nenhuma IDEIA equipada (procure itens Épicos/Lendários)';
    c.add(this.add.text(0, 130, ideas, { fontFamily: FONT, fontSize: '9px', color: '#c46bff', align: 'center', wordWrap: { width: 860 } }).setOrigin(0.5));
    c.add(this.add.text(0, 200, 'M: som liga/desliga', { fontFamily: FONT, fontSize: '9px', color: '#aaaaaa' }).setOrigin(0.5));
    Input.flush();
  }
  updatePause() {
    if (Input.pressed('up')) { this.pauseSel = (this.pauseSel + 2) % 3; sfx.select(); }
    if (Input.pressed('down')) { this.pauseSel = (this.pauseSel + 1) % 3; sfx.select(); }
    this.pauseTexts.forEach((t, i) => t.setColor(i === this.pauseSel ? '#ffe14f' : '#ffffff').setText((i === this.pauseSel ? '> ' : '') + this.pauseOpts[i]));
    if (Input.pressed('pause')) { this.pauseSel = 0; this.pauseChoose(); }
    else if (Input.pressed('confirm')) this.pauseChoose();
  }
  pauseChoose() {
    sfx.confirm();
    const s = this.pauseSel;
    this.pauseUi.destroy(); this.paused = false; Input.flush();
    if (s === 1) { this.scene.launch('Inventory', { from: 'Game' }); this.scene.pause(); }
    if (s === 2) { Save.write(); this.scene.start('Map'); }
  }
}

export function salvageValue(it) { return Math.max(1, Math.round(it.power * 0.4 * (1 + it.rarity * 0.6))); }
function hexToRgbArr(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
