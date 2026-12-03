import * as Phaser from 'phaser';
import { registerFighter } from '../gfx/puppet.js';
import { preloadPainted, registerPainted } from '../gfx/painted.js';
import { preloadPaintedBg } from '../gfx/backgrounds.js';
import { HEROES, ENEMIES, BOSSES } from '../data/characters.js';

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h); return c;
}
function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() { preloadPainted(this); preloadPaintedBg(this); }
  create() {
    registerPainted(this);
    const T = this.textures;
    const add = (k, c) => { if (!T.exists(k)) T.addCanvas(k, c); };

    // fighters
    for (const id in HEROES) registerFighter(this, 'hero_' + id, HEROES[id].look);
    for (const id in ENEMIES) ENEMIES[id].looks.forEach((l, i) => registerFighter(this, `en_${id}_${i}`, l));
    for (const id in BOSSES) registerFighter(this, 'boss_' + id, BOSSES[id].look);

    add('shadow', canvas(32, 10, (c) => { c.fillStyle = 'rgba(0,0,0,1)'; c.beginPath(); c.ellipse(16, 5, 15, 4.5, 0, 0, Math.PI * 2); c.fill(); }));
    add('px', canvas(2, 2, (c) => px(c, 0, 0, 2, 2, '#fff')));
    add('spark', canvas(16, 16, (c) => {
      c.fillStyle = '#fff';
      [[7, 0, 2, 16], [0, 7, 16, 2], [5, 5, 6, 6]].forEach((r) => c.fillRect(...r));
      c.fillStyle = '#fff6a0'; c.fillRect(6, 6, 4, 4);
    }));
    add('star', canvas(12, 12, (c) => {
      c.fillStyle = '#fff'; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 2.5 : 6; c.lineTo(6 + Math.cos(a) * r, 6 + Math.sin(a) * r); }
      c.fill();
    }));
    add('dust', canvas(8, 8, (c) => { c.fillStyle = 'rgba(230,220,200,1)'; c.beginPath(); c.arc(4, 4, 3.5, 0, Math.PI * 2); c.fill(); }));
    add('ring', canvas(64, 24, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(32, 12, 30, 10, 0, 0, Math.PI * 2); c.stroke(); }));
    add('coin', canvas(8, 8, (c) => {
      px(c, 2, 0, 4, 8, '#b8860b'); px(c, 1, 1, 6, 6, '#b8860b'); px(c, 2, 1, 4, 6, '#ffd84a'); px(c, 3, 2, 1, 3, '#fff6c0');
    }));
    add('beam', canvas(8, 64, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.9)');
      c.fillStyle = g; c.fillRect(0, 0, 8, 64);
    }));
    // item icons (light grey so tint colours them by rarity)
    const L = '#f4f4f4', M = '#bdbdbd', D = '#7a7a7a';
    add('icon_weapon', canvas(16, 16, (c) => { px(c, 3, 4, 10, 8, M); px(c, 3, 4, 10, 2, L); px(c, 4, 6, 2, 1, D); px(c, 7, 6, 2, 1, D); px(c, 10, 6, 2, 1, D); px(c, 2, 9, 3, 4, M); px(c, 5, 12, 7, 2, D); }));
    add('icon_head', canvas(16, 16, (c) => { px(c, 3, 3, 10, 8, M); px(c, 4, 2, 8, 2, L); px(c, 5, 7, 6, 4, D); px(c, 7, 7, 2, 6, M); px(c, 2, 8, 2, 4, L); px(c, 12, 8, 2, 4, L); }));
    add('icon_body', canvas(16, 16, (c) => { px(c, 2, 2, 12, 4, M); px(c, 4, 2, 8, 12, M); px(c, 5, 3, 6, 2, L); px(c, 6, 6, 4, 6, L); px(c, 4, 9, 8, 1, D); }));
    add('icon_feet', canvas(16, 16, (c) => { px(c, 4, 2, 4, 9, M); px(c, 4, 10, 9, 3, M); px(c, 5, 3, 2, 7, L); px(c, 4, 13, 10, 1, D); px(c, 9, 10, 3, 1, L); }));
    add('icon_relic', canvas(16, 16, (c) => { c.strokeStyle = D; c.lineWidth = 1; c.beginPath(); c.moveTo(4, 1); c.lineTo(8, 6); c.lineTo(12, 1); c.stroke(); c.fillStyle = M; c.beginPath(); c.arc(8, 10, 5, 0, Math.PI * 2); c.fill(); px(c, 6, 8, 3, 3, L); }));
    // props
    add('amphora', canvas(20, 28, (c) => {
      c.fillStyle = '#b0562a'; c.beginPath(); c.ellipse(10, 16, 8, 10, 0, 0, Math.PI * 2); c.fill();
      px(c, 7, 2, 6, 6, '#b0562a'); px(c, 5, 1, 10, 2, '#8a3e1a'); px(c, 3, 5, 3, 7, '#8a3e1a'); px(c, 14, 5, 3, 7, '#8a3e1a');
      px(c, 3, 13, 14, 2, '#1a1010'); px(c, 5, 18, 10, 1, '#1a1010'); px(c, 6, 9, 2, 8, '#e08a5a'); px(c, 8, 25, 4, 2, '#8a3e1a');
    }));
    add('crate', canvas(24, 22, (c) => {
      px(c, 0, 0, 24, 22, '#2a1a10'); px(c, 1, 1, 22, 20, '#8a5a32'); px(c, 1, 1, 22, 3, '#a8743e');
      c.strokeStyle = '#5a3a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, 2); c.lineTo(22, 20); c.moveTo(22, 2); c.lineTo(2, 20); c.stroke();
    }));
    add('bread', canvas(14, 9, (c) => { c.fillStyle = '#c88a3a'; c.beginPath(); c.ellipse(7, 5, 6.5, 4, 0, 0, Math.PI * 2); c.fill(); px(c, 4, 3, 1, 3, '#8a5a1a'); px(c, 7, 2, 1, 3, '#8a5a1a'); px(c, 10, 3, 1, 3, '#8a5a1a'); }));
    add('grapes', canvas(12, 14, (c) => { px(c, 5, 0, 2, 3, '#3a7a2a'); for (const [x, y] of [[3, 4], [7, 4], [5, 7], [1, 7], [9, 7], [3, 10], [7, 10], [5, 12]]) { c.fillStyle = '#7a2a9a'; c.beginPath(); c.arc(x + 1, y, 2.2, 0, Math.PI * 2); c.fill(); } }));
    add('staff', canvas(40, 6, (c) => { px(c, 0, 2, 40, 3, '#6a4220'); px(c, 0, 2, 40, 1, '#9a6a3a'); px(c, 34, 1, 6, 5, '#c9a24a'); }));
    // projectiles
    add('p_scroll', canvas(14, 10, (c) => { px(c, 1, 1, 12, 8, '#e8dcb8'); px(c, 0, 0, 2, 10, '#a89a6a'); px(c, 12, 0, 2, 10, '#a89a6a'); c.fillStyle = '#3a2a1a'; c.font = 'bold 8px monospace'; c.fillText('?', 5, 8); }));
    add('p_triangle', canvas(16, 16, (c) => { c.fillStyle = '#ffe14f'; c.beginPath(); c.moveTo(8, 1); c.lineTo(15, 14); c.lineTo(1, 14); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(7, 6, 2, 5); }));
    add('p_potion', canvas(12, 14, (c) => { px(c, 4, 0, 4, 4, '#c8c8c8'); c.fillStyle = '#7cff6a'; c.beginPath(); c.arc(6, 9, 5, 0, Math.PI * 2); c.fill(); px(c, 4, 7, 2, 2, '#fff'); }));
    add('p_apple', canvas(12, 12, (c) => { c.fillStyle = '#e8302a'; c.beginPath(); c.arc(6, 7, 5, 0, Math.PI * 2); c.fill(); px(c, 6, 0, 1, 3, '#4a2a1a'); px(c, 7, 1, 3, 2, '#3a9a2a'); px(c, 3, 5, 2, 2, '#ff9a8a'); }));
    add('p_orb', canvas(16, 16, (c) => { const g = c.createRadialGradient(8, 8, 1, 8, 8, 8); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#b05aff'); g.addColorStop(1, 'rgba(60,0,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 16, 16); }));
    add('p_fire', canvas(16, 16, (c) => { const g = c.createRadialGradient(9, 8, 1, 8, 8, 8); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.4, '#ffa020'); g.addColorStop(1, 'rgba(255,40,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 16, 16); }));
    add('p_abyss', canvas(20, 24, (c) => { c.fillStyle = '#ff2a3a'; c.beginPath(); c.moveTo(10, 0); c.lineTo(18, 24); c.lineTo(2, 24); c.fill(); c.fillStyle = '#1a0004'; c.beginPath(); c.moveTo(10, 6); c.lineTo(14, 24); c.lineTo(6, 24); c.fill(); }));
    add('firepool', canvas(40, 14, (c) => { const g = c.createRadialGradient(20, 7, 2, 20, 7, 20); g.addColorStop(0, 'rgba(160,255,120,0.9)'); g.addColorStop(1, 'rgba(40,160,40,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(20, 7, 20, 7, 0, 0, Math.PI * 2); c.fill(); }));
    add('crown', canvas(10, 7, (c) => { px(c, 0, 3, 10, 4, '#ffd84a'); px(c, 0, 0, 2, 3, '#ffd84a'); px(c, 4, 0, 2, 3, '#ffd84a'); px(c, 8, 0, 2, 3, '#ffd84a'); px(c, 4, 4, 2, 2, '#e8302a'); }));
    add('arrow', canvas(24, 16, (c) => { c.fillStyle = '#ffe14f'; c.beginPath(); c.moveTo(0, 5); c.lineTo(14, 5); c.lineTo(14, 0); c.lineTo(24, 8); c.lineTo(14, 16); c.lineTo(14, 11); c.lineTo(0, 11); c.fill(); }));

    this.scene.start('Title');
  }
}
