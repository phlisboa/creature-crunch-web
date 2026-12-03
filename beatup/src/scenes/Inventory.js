import * as Phaser from 'phaser';
import { Input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { Save } from '../core/save.js';
import { HEROES } from '../data/characters.js';
import { SLOTS, SLOT_NAMES, RARITIES, IDEAS, statLine, computeStats, applyGearToLook } from '../data/items.js';
import { registerFighter } from '../gfx/puppet.js';
import { paintedSprite } from '../gfx/painted.js';
import { salvageValue } from './Game.js';
import { txt } from './Menus.js';

const COLS = 6, ROWS = 5, CELL = 54, GX = 372, GY = 96;
const EQ_POS = { weapon: [70, 120], head: [70, 184], body: [70, 248], feet: [70, 312], relic: [70, 376] };

export class Inventory extends Phaser.Scene {
  constructor() { super('Inventory'); }
  init(data) { this.from = data.from || 'Map'; }
  create() {
    this.save = Save.get();
    this.hero = HEROES[this.save.hero];
    this.add.rectangle(480, 270, 960, 540, 0x0a0610, 0.92);
    txt(this, 480, 22, 'BOLSA & EQUIPAMENTO', 18, '#ffe14f').setOrigin(0.5);
    this.add.rectangle(180, 290, 330, 470, 0x1a1030).setStrokeStyle(3, 0x4a3a6a);
    this.add.rectangle(GX + COLS * CELL / 2 - 4, GY + ROWS * CELL / 2 - 4, COLS * CELL + 16, ROWS * CELL + 16, 0x1a1030).setStrokeStyle(3, 0x4a3a6a);
    this.add.rectangle(835, 290, 220, 470, 0x1a1030).setStrokeStyle(3, 0x4a3a6a);
    this.g = this.add.graphics();
    this.heroPaint = paintedSprite(this, 190, 340, this.hero.id, 230);
    this.heroSpr = this.add.sprite(220, 330, 'hero_' + this.hero.id, 'idle0').setScale(3.4).setOrigin(0.5, 1).setVisible(!this.heroPaint);
    this.statsText = txt(this, 30, 404, '', 7, '#d8d0e8', { lineSpacing: 5, strokeThickness: 2 });
    this.goldText = txt(this, 372, 384, '', 10, '#ffd84a');
    this.tip = txt(this, 734, 70, '', 8, '#ffffff', { wordWrap: { width: 196 }, lineSpacing: 5, strokeThickness: 2 });
    this.slotIcons = {}; this.cellIcons = [];
    for (const s of SLOTS) {
      const [x, y] = EQ_POS[s];
      txt(this, x + 32, y - 8, SLOT_NAMES[s], 7, '#a89ab8', { strokeThickness: 2 });
      const zone = this.add.rectangle(x, y, 50, 50, 0x000000, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.clickCell('eq', SLOTS.indexOf(s)));
      this.slotIcons[s] = this.add.image(x, y, 'icon_' + s).setScale(2.6);
    }
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = GX + (i % COLS) * CELL + CELL / 2 - 4, y = GY + Math.floor(i / COLS) * CELL + CELL / 2 - 4;
      const zone = this.add.rectangle(x, y, CELL - 4, CELL - 4, 0x000000, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.clickCell('bag', i));
      this.cellIcons.push(this.add.image(x, y, 'icon_weapon').setScale(2.6).setVisible(false));
    }
    const btns = [
      ['[ENTER] Equipar', () => this.act()], ['[R] Vender', () => this.salvage()], ['[E] Equipar melhores', () => this.equipBest()],
      ['[V] Vender Comuns/Mágicos', () => this.sellJunk()], ['[I] Fechar', () => this.close()],
    ];
    btns.forEach(([l, f], i) => txt(this, 372 + (i % 2) * 175, 420 + Math.floor(i / 2) * 26, l, 8, '#ffe14f', { strokeThickness: 2 }).setInteractive({ useHandCursor: true }).on('pointerdown', f));
    txt(this, 372, 500, 'Itens com ✦ trazem uma IDEIA: um poder que reescreve seu combo.', 7, '#c46bff', { strokeThickness: 2, wordWrap: { width: 340 } });
    this.area = 'bag'; this.idx = 0;
    this.refresh();
    Input.flush();
  }

  clickCell(area, i) {
    if (this.area === area && this.idx === i) this.act();
    else { this.area = area; this.idx = i; sfx.select(); this.refresh(); }
  }
  selected() {
    if (this.area === 'eq') return this.save.equipped[SLOTS[this.idx]];
    return this.save.bag[this.idx];
  }
  act() {
    const s = this.save;
    if (this.area === 'bag') {
      const it = s.bag[this.idx]; if (!it) return sfx.deny();
      const cur = s.equipped[it.slot];
      s.equipped[it.slot] = it;
      s.bag.splice(this.idx, 1);
      if (cur) s.bag.splice(this.idx, 0, cur);
      sfx.confirm();
    } else {
      const slot = SLOTS[this.idx]; const it = s.equipped[slot];
      if (!it) return sfx.deny();
      if (s.bag.length >= Save.BAG_SIZE) return sfx.deny();
      s.bag.push(it); s.equipped[slot] = null; sfx.select();
    }
    this.changed();
  }
  salvage() {
    const s = this.save;
    if (this.area !== 'bag' || !s.bag[this.idx]) return sfx.deny();
    const it = s.bag.splice(this.idx, 1)[0];
    s.gold += salvageValue(it); sfx.coin();
    this.idx = Math.min(this.idx, Math.max(0, s.bag.length - 1));
    this.changed();
  }
  sellJunk() {
    const s = this.save; let total = 0;
    s.bag = s.bag.filter((it) => { if (it.rarity <= 1 && !it.idea) { total += salvageValue(it); return false; } return true; });
    if (!total) return sfx.deny();
    s.gold += total; sfx.coin(); this.idx = 0;
    this.changed();
  }
  equipBest() {
    const s = this.save; let n = 0;
    for (const slot of SLOTS) {
      let best = s.equipped[slot], bi = -1;
      s.bag.forEach((it, i) => { if (it.slot === slot && (!best || it.power > best.power)) { best = it; bi = i; } });
      if (bi >= 0) { const cur = s.equipped[slot]; s.equipped[slot] = s.bag[bi]; s.bag.splice(bi, 1); if (cur) s.bag.push(cur); n++; }
    }
    if (n) { sfx.confirm(); this.changed(); } else sfx.deny();
  }
  changed() { Save.write(); this.refresh(); }

  refresh() {
    const s = this.save, g = this.g;
    g.clear();
    // equipment slots
    for (const slot of SLOTS) {
      const [x, y] = EQ_POS[slot]; const it = s.equipped[slot];
      const sel = this.area === 'eq' && SLOTS[this.idx] === slot;
      g.fillStyle(0x2a1e44, 1).fillRect(x - 25, y - 25, 50, 50);
      g.lineStyle(sel ? 4 : 2, sel ? 0xffe14f : (it ? RARITIES[it.rarity].hex : 0x4a3a6a), 1).strokeRect(x - 25, y - 25, 50, 50);
      const ic = this.slotIcons[slot];
      if (it) ic.setTint(RARITIES[it.rarity].hex).setAlpha(1); else ic.setTint(0x555566).setAlpha(0.4);
    }
    // bag
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = GX + (i % COLS) * CELL - 4, y = GY + Math.floor(i / COLS) * CELL - 4;
      const it = s.bag[i]; const sel = this.area === 'bag' && this.idx === i;
      g.fillStyle(it ? 0x2a1e44 : 0x160e26, 1).fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
      g.lineStyle(sel ? 4 : 2, sel ? 0xffe14f : (it ? RARITIES[it.rarity].hex : 0x2e2446), 1).strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
      const ic = this.cellIcons[i];
      if (it) {
        ic.setTexture('icon_' + it.slot).setTint(RARITIES[it.rarity].hex).setVisible(true);
        const cur = s.equipped[it.slot];
        if (!cur || it.power > cur.power) { g.fillStyle(0x7cff6a, 1).fillTriangle(x + CELL - 14, y + 16, x + CELL - 8, y + 6, x + CELL - 2, y + 16); }
        if (it.idea) { g.fillStyle(0xc46bff, 1).fillCircle(x + 10, y + 10, 4); }
      } else ic.setVisible(false);
    }
    // hero preview with gear
    registerFighter(this, 'inv_hero', applyGearToLook(this.hero.look, s));
    this.heroSpr.setTexture('inv_hero', 'idle0');
    const st = computeStats(this.hero, s);
    const ideas = [...st.ideas].map((k) => '✦ ' + IDEAS[k].name).join('\n') || '(nenhuma IDEIA)';
    this.statsText.setText(
      `${this.hero.name} · Nível ${s.level}\nVida ${st.maxHp}   Ataque ${st.atk}\nDefesa ${st.def}%   Crítico ${st.crit}%\nDano Crít +${st.critDmg}%  Vel.Atq +${st.aspd}%\nVel.Mov +${st.speed}%  Roubo ${st.leech}%\nDracmas +${st.gold}%  Achar Itens +${st.mf}%\n${ideas}`);
    this.goldText.setText(`◉ ${s.gold} dracmas   ·   ${s.bag.length}/${Save.BAG_SIZE}`);
    // tooltip
    const it = this.selected();
    if (!it) { this.tip.setText(this.area === 'eq' ? `${SLOT_NAMES[SLOTS[this.idx]]}\n\n(vazio)` : '(vazio)').setColor('#a89ab8'); return; }
    const R = RARITIES[it.rarity];
    const lines = [it.name, `${R.name} · ${SLOT_NAMES[it.slot]}`, `Nível do item ${it.ilvl}`, ''];
    for (const k in it.stats) lines.push(statLine(k, it.stats[k]));
    if (it.idea) { const I = IDEAS[it.idea]; lines.push('', `✦ IDEIA: ${I.name}`, `(${I.author})`, I.desc); }
    lines.push('', `PODER ${it.power}`);
    const cur = s.equipped[it.slot];
    if (this.area === 'bag') {
      if (!cur) lines.push('▲ slot vazio!');
      else { const d = it.power - cur.power; lines.push(d >= 0 ? `▲ +${d} vs equipado` : `▼ ${d} vs equipado`); }
      lines.push(`Vende por ${salvageValue(it)}◉`);
    }
    this.tip.setText(lines.join('\n')).setColor(R.color);
  }

  move(dx, dy) {
    if (this.area === 'eq') {
      if (dy) this.idx = (this.idx + dy + SLOTS.length) % SLOTS.length;
      if (dx > 0) { this.area = 'bag'; this.idx = Math.min(this.idx, ROWS - 1) * COLS; }
    } else {
      const c = this.idx % COLS, r = Math.floor(this.idx / COLS);
      if (dx < 0 && c === 0) { this.area = 'eq'; this.idx = Math.min(r, SLOTS.length - 1); }
      else this.idx = ((r + dy + ROWS) % ROWS) * COLS + Math.max(0, Math.min(COLS - 1, c + dx));
    }
    sfx.select(); this.refresh();
  }
  close() { sfx.select(); Save.write(); this.scene.stop(); this.scene.resume(this.from); }
  update() {
    Input.poll();
    if (Input.pressed('left')) this.move(-1, 0);
    if (Input.pressed('right')) this.move(1, 0);
    if (Input.pressed('up')) this.move(0, -1);
    if (Input.pressed('down')) this.move(0, 1);
    if (Input.pressed('salvage')) this.salvage();
    if (Input.pressed('equipBest')) this.equipBest();
    if (Input.pressed('sellJunk')) this.sellJunk();
    if (Input.pressed('inventory') || Input.pressed('pause') || Input.pressed('back')) return this.close();
    if (Input.pressed('confirm')) this.act();
  }
}
