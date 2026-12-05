import * as Phaser from 'phaser';
import { Boot } from './scenes/Boot.js';
import { Title, Select, MapScene, Results } from './scenes/Menus.js';
import { Game } from './scenes/Game.js';
import { Inventory } from './scenes/Inventory.js';
import { setupTouch } from './core/input.js';

function start() {
  setupTouch();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 960,
    height: 540,
    backgroundColor: '#0b0814',
    pixelArt: true,
    roundPixels: false, // sub-pixel motion for the painted (filtered) art; see Fighter.render
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Select, MapScene, Game, Inventory, Results],
  });
  window.__game = game;
}

// wait for the pixel font (with a timeout so offline still works)
const fontReady = document.fonts && document.fonts.load
  ? Promise.race([document.fonts.load('16px "Press Start 2P"'), new Promise((r) => setTimeout(r, 2500))])
  : Promise.resolve();
window.addEventListener('load', () => fontReady.catch(() => {}).finally(start));
