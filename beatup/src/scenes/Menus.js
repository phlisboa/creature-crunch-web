import * as Phaser from 'phaser';
import { Input } from '../core/input.js';
import { sfx, initAudio, playMusic } from '../core/audio.js';
import { Save, xpForLevel } from '../core/save.js';
import { STAGES } from '../data/stages.js';
import { HEROES, BOSSES } from '../data/characters.js';
import { buildBackground, addPaintedBackground } from '../gfx/backgrounds.js';
import { paintedSprite } from '../gfx/painted.js';
import { RARITIES, IDEAS } from '../data/items.js';
import { RANKS } from '../game/systems.js';

export const FONT = '"Press Start 2P", monospace';
// Press Start 2P lacks accented CAPITALS: map them to plain letters
export const fixText = (s) => String(s).replace(/[ÁÀÂÃ]/g, 'A').replace(/[ÉÊ]/g, 'E').replace(/[Í]/g, 'I').replace(/[ÓÔÕ]/g, 'O').replace(/[Ú]/g, 'U').replace(/Ç/g, 'C');
export const txt = (scene, x, y, s, size = 12, color = '#ffffff', extra = {}) =>
  scene.add.text(x, y, fixText(s), { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#0a0610', strokeThickness: Math.max(3, size / 3), ...extra });

const MENU_MUSIC = { id: 'menu', track: 'main', filter: 900, vol: 2.0, seed: 7, bpm: 112, root: 45, scale: 'dorian', prog: [0, 5, 3, 4] };

// ------------------------------------------------------------------ TITLE
export class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    const painted = addPaintedBackground(this, STAGES[0], 960);
    if (painted) { this.far = painted.far; this.near = painted.floor; this.mid = null; }
    else {
      buildBackground(this, 'bgT', STAGES[0]);
      this.far = this.add.tileSprite(0, 0, 480, 270, 'bgT_far').setOrigin(0).setScale(2);
      this.mid = this.add.tileSprite(0, 0, 480, 270, 'bgT_mid').setOrigin(0).setScale(2);
      this.near = this.add.tileSprite(0, 0, 480, 270, 'bgT_near').setOrigin(0).setScale(2);
    }
    this.add.rectangle(480, 270, 960, 540, 0x0a0610, painted ? 0.35 : 0.45);
    // heroes lineup
    const ids = Object.keys(HEROES);
    this.heroes = ids.map((id, i) => paintedSprite(this, 250 + i * 190, 500, id, 210) || this.add.sprite(330 + i * 150, 470, 'hero_' + id, 'idle0').setScale(3).setOrigin(0.5, 1));
    this.boss = null;
    const logo = txt(this, 480, 110, 'PHILOSOFIST', 54, '#ffe14f', { strokeThickness: 12 }).setOrigin(0.5);
    txt(this, 480, 170, 'PANCADARIA FILOSÓFICA · COM LOOT', 14, '#ff4fd8').setOrigin(0.5);
    this.tweens.add({ targets: logo, y: 104, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.inOut' });
    this.press = txt(this, 480, 250, 'APERTE ENTER OU TOQUE', 14, '#ffffff').setOrigin(0.5);
    txt(this, 480, 520, 'Protótipo v0.1 · arte, código e som gerados com Claude', 8, '#a89ab8').setOrigin(0.5);
    this.input.on('pointerdown', () => this.go());
    this.t = 0;
    Input.flush();
  }
  go() {
    if (this.leaving) return; this.leaving = true;
    initAudio(); sfx.confirm();
    const save = Save.get();
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.start(save.level === 1 && save.xp === 0 && !save.chosen ? 'Select' : 'Map'));
  }
  update(time, delta) {
    Input.poll();
    this.t += delta;
    this.far.tilePositionX += delta * 0.01; if (this.mid) this.mid.tilePositionX += delta * 0.02; this.near.tilePositionX += delta * 0.03;
    this.press.setVisible(Math.floor(this.t / 500) % 2 === 0);
    this.heroes.forEach((h, i) => { if (h.pose) h.setScale(h.scaleX, h.scaleX * (1 + Math.sin((this.t + i * 300) / 260) * 0.012)); else h.setFrame(['idle0', 'idle1'][Math.floor((this.t + i * 200) / 450) % 2]); });
    if (Input.pressed('confirm') || Input.pressed('pause')) this.go();
  }
}

// ------------------------------------------------------------------ HERO SELECT
export class Select extends Phaser.Scene {
  constructor() { super('Select'); }
  create() {
    this.cameras.main.setBackgroundColor('#140a24');
    playMusic(MENU_MUSIC);
    txt(this, 480, 40, 'ESCOLHA SEU PENSADOR', 22, '#ffe14f').setOrigin(0.5);
    this.ids = Object.keys(HEROES);
    const save = Save.get();
    this.sel = Math.max(0, this.ids.indexOf(save.hero));
    this.cards = this.ids.map((id, i) => {
      const h = HEROES[id];
      const x = 170 + i * 310;
      const c = this.add.container(x, 290);
      const bg = this.add.rectangle(0, 0, 280, 420, 0x24163a).setStrokeStyle(4, 0x4a3a6a);
      const spr = paintedSprite(this, 0, -14, id, 196) || this.add.sprite(0, -14, 'hero_' + id, 'idle0').setScale(2.6).setOrigin(0.5, 1);
      const name = txt(this, 0, 0, h.name.toUpperCase(), 16, '#ffe14f').setOrigin(0.5);
      const title = txt(this, 0, 26, h.title, 8, '#ff4fd8').setOrigin(0.5);
      const era = txt(this, 0, 42, h.era, 8, '#a89ab8').setOrigin(0.5);
      const blurb = txt(this, 0, 64, h.blurb, 8, '#e8e0f0', { wordWrap: { width: 250 }, align: 'center', strokeThickness: 2 }).setOrigin(0.5, 0);
      const st = h.stats;
      const stats = txt(this, -120, 128, `VIDA ${st.hp}  ATQ ${st.atk}\nVEL ${st.speed.toFixed(2)}  CRIT ${st.crit}%`, 8, '#9ad8ff', { lineSpacing: 6, strokeThickness: 2 });
      const sp = txt(this, 0, 172, `ESPECIAL: ${h.special.name}`, 8, '#ff8a1f', { strokeThickness: 2 }).setOrigin(0.5);
      c.add([bg, spr, name, title, era, blurb, stats, sp]);
      bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (this.sel === i) this.choose(); else { this.sel = i; sfx.select(); } });
      return { c, bg, spr };
    });
    txt(this, 480, 516, '← → escolher · ENTER confirmar · os três dividem nível e bolsa', 8, '#a89ab8').setOrigin(0.5);
    this.t = 0;
    Input.flush();
  }
  choose() {
    const save = Save.get();
    save.hero = this.ids[this.sel]; save.chosen = true; Save.write();
    sfx.confirm(); this.scene.start('Map');
  }
  update(time, delta) {
    Input.poll(); this.t += delta;
    if (Input.pressed('left')) { this.sel = (this.sel + this.ids.length - 1) % this.ids.length; sfx.select(); }
    if (Input.pressed('right')) { this.sel = (this.sel + 1) % this.ids.length; sfx.select(); }
    this.cards.forEach((k, i) => {
      const on = i === this.sel;
      k.bg.setStrokeStyle(4, on ? 0xffe14f : 0x4a3a6a);
      k.c.setScale(on ? 1.04 : 0.96);
      if (k.spr.pose) k.spr.pose(on ? ['idle', 'attack1', 'idle', 'attack2', 'walk', 'idle'][Math.floor(this.t / 420) % 6] : 'idle');
      else k.spr.setFrame(on ? ['idle0', 'jab1', 'cross', 'kick', 'idle1', 'upper'][Math.floor(this.t / 300) % 6] : 'idle0');
    });
    if (Input.pressed('confirm')) this.choose();
  }
}

// ------------------------------------------------------------------ WORLD MAP
export class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }
  create() {
    const save = this.save = Save.get();
    this.cameras.main.setBackgroundColor('#0e0a1c');
    this.cameras.main.fadeIn(250);
    playMusic(MENU_MUSIC);
    // starfield
    const g = this.add.graphics();
    for (let i = 0; i < 160; i++) { g.fillStyle(0xffffff, Math.random() * 0.6 + 0.2); g.fillRect(Math.random() * 960, Math.random() * 540, 2, 2); }
    txt(this, 480, 30, 'MAPA DO PENSAMENTO', 20, '#ffe14f').setOrigin(0.5);
    const h = HEROES[save.hero];
    txt(this, 24, 64, `${h.name} · Nível ${save.level} · ◉ ${save.gold} dracmas`, 10, '#ffffff');
    txt(this, 24, 82, `XP ${save.xp}/${xpForLevel(save.level)} · Abates ${save.stats.kills} · Lendários ${save.stats.legendaries}`, 8, '#a89ab8');
    this.heroSpr = null;
    this.sel = Math.min(save.unlocked, STAGES.length) - 1;
    // stage nodes along a path
    const pts = [[150, 330], [320, 250], [490, 330], [660, 250], [830, 330]];
    g.lineStyle(4, 0x4a3a6a, 1); g.beginPath(); g.moveTo(...pts[0]); pts.forEach((p) => g.lineTo(...p)); g.strokePath();
    this.nodes = STAGES.map((s, i) => {
      const [x, y] = pts[i];
      const locked = s.id > save.unlocked;
      const c = this.add.container(x, y);
      const ring = this.add.circle(0, 0, 34, locked ? 0x2a2438 : Phaser.Display.Color.HexStringToColor(s.theme.trim).color).setStrokeStyle(4, 0x0a0610);
      const boss = this.add.sprite(0, 26, 'boss_' + s.boss, 'idle0').setScale(1.5).setOrigin(0.5, 1);
      if (locked) boss.setTint(0x000000);
      const num = txt(this, 0, 46, `${s.id}. ${s.name}`, 8, locked ? '#5a5070' : '#ffffff').setOrigin(0.5, 0);
      const star = txt(this, 26, -40, save.cleared[s.id] ? '★' : '', 14, '#ffe14f');
      c.add([ring, boss, num, star]);
      ring.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (locked) return sfx.deny(); if (this.sel === i) this.play(); else { this.sel = i; sfx.select(); } });
      return { c, ring, locked };
    });
    this.info = txt(this, 480, 420, '', 10, '#ffffff', { align: 'center' }).setOrigin(0.5, 0);
    // rivals
    const rv = save.rivals;
    txt(this, 24, 110, rv.length ? '☠ RIVAIS À SOLTA:' : '', 8, '#ff8a1f');
    rv.slice(-4).forEach((r, i) => txt(this, 24, 126 + i * 14, `${r.name} (${r.title}) · ${r.gold}◉ · nv ${r.lvl}`, 7, '#ffb070', { strokeThickness: 2 }));
    // buttons
    const btn = (x, label, fn) => { const b = txt(this, x, 500, label, 10, '#ffe14f').setOrigin(0.5).setInteractive({ useHandCursor: true }); b.on('pointerdown', fn); return b; };
    btn(200, '[I] BOLSA', () => this.openBag());
    btn(480, '[ENTER] LUTAR', () => this.play());
    btn(760, '[H] TROCAR HERÓI', () => this.scene.start('Select'));
    Input.flush();
    this.t = 0;
    this.makeHeroTex();
    this.events.off('resume');
    this.events.on('resume', () => { Input.flush(); this.makeHeroTex(); });
  }
  makeHeroTex() {
    if (this.heroSpr) this.heroSpr.destroy();
    this.heroSpr = paintedSprite(this, 870, 236, this.save.hero, 170) || this.add.sprite(860, 150, 'hero_' + this.save.hero, 'idle0').setScale(3);
  }
  openBag() { sfx.confirm(); this.scene.launch('Inventory', { from: 'Map' }); this.scene.pause(); }
  play() {
    const n = this.nodes[this.sel];
    if (n.locked) return sfx.deny();
    sfx.confirm();
    this.cameras.main.fadeOut(250);
    this.time.delayedCall(260, () => this.scene.start('Game', { stage: this.sel }));
  }
  update(time, delta) {
    Input.poll(); this.t += delta;
    if (Input.pressed('left')) { this.sel = Math.max(0, this.sel - 1); sfx.select(); }
    if (Input.pressed('right')) { this.sel = Math.min(this.save.unlocked - 1, this.sel + 1); sfx.select(); }
    this.nodes.forEach((n, i) => n.c.setScale(i === this.sel ? 1.15 + Math.sin(this.t / 200) * 0.04 : 1));
    const s = STAGES[this.sel], b = BOSSES[s.boss];
    this.info.setText(fixText(`${s.name.toUpperCase()} — ${s.sub}\nChefe: ${b.name}, ${b.title}\nNível dos itens ~${s.ilvl}${this.save.cleared[s.id] ? '  ·  ★ concluída (farm liberado)' : ''}`));
    if (!this.heroSpr.pose) this.heroSpr.setFrame(['idle0', 'idle1'][Math.floor(this.t / 450) % 2]);
    else this.heroSpr.setScale(this.heroSpr.scaleX, this.heroSpr.scaleX * (1 + Math.sin(this.t / 260) * 0.012));
    if (Input.pressed('confirm')) this.play();
    if (Input.pressed('inventory')) this.openBag();
    if (Input.pressed('hero')) this.scene.start('Select');
  }
}

// ------------------------------------------------------------------ RESULTS
export class Results extends Phaser.Scene {
  constructor() { super('Results'); }
  init(data) { this.run = data; }
  create() {
    const r = this.run;
    this.cameras.main.setBackgroundColor('#120a20');
    this.cameras.main.fadeIn(300);
    txt(this, 480, 50, r.won ? 'VITÓRIA FILOSÓFICA!' : 'DERROTA... POR ORA', 24, r.won ? '#ffe14f' : '#ff6a6a').setOrigin(0.5);
    txt(this, 480, 88, STAGES[r.stage].name, 12, '#ff4fd8').setOrigin(0.5);
    const R = RANKS[r.bestRank || 0];
    const lines = [
      ['Abates', r.kills], ['Dracmas', '+' + r.gold], ['Experiência', '+' + r.xp], ['Itens', r.items.length], ['Melhor Estilo', `${R.r} · ${R.word}`],
    ];
    lines.forEach(([k, v], i) => {
      const a = txt(this, 300, 140 + i * 34, k, 12, '#d8d0e8');
      const b = txt(this, 660, 140 + i * 34, String(v), 12, i === 4 ? R.color : '#ffffff').setOrigin(1, 0);
      a.setAlpha(0); b.setAlpha(0);
      this.tweens.add({ targets: [a, b], alpha: 1, delay: 200 + i * 180, duration: 200, onStart: () => sfx.select() });
    });
    const best = [...r.items].sort((a, b) => b.rarity - a.rarity || b.power - a.power).slice(0, 5);
    best.forEach((it, i) => {
      const y = 330 + i * 24;
      const ic = this.add.image(250, y + 6, 'icon_' + it.slot).setScale(1.5).setTint(RARITIES[it.rarity].hex).setAlpha(0);
      const t = txt(this, 272, y, `${it.name}${it.idea ? '  ✦ ' + IDEAS[it.idea].name : ''}`, 9, RARITIES[it.rarity].color).setAlpha(0);
      this.tweens.add({ targets: [ic, t], alpha: 1, delay: 1200 + i * 200, duration: 200, onStart: () => sfx.loot(it.rarity) });
    });
    const cont = txt(this, 480, 500, 'ENTER: voltar ao mapa', 12, '#ffe14f').setOrigin(0.5);
    this.tweens.add({ targets: cont, alpha: 0.3, yoyo: true, repeat: -1, duration: 500 });
    this.input.on('pointerdown', () => this.leave());
    this.time.delayedCall(600, () => { this.ready = true; Input.flush(); });
    Save.write();
  }
  leave() { if (!this.ready) return; sfx.confirm(); this.scene.start('Map'); }
  update() { Input.poll(); if (Input.pressed('confirm') || Input.pressed('pause')) this.leave(); }
}
