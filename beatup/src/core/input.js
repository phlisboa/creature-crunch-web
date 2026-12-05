// Unified input: keyboard + gamepad + touch. Polled once per frame by the active scene.
const KEYMAP = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  attack: ['KeyJ', 'KeyZ'],
  jump: ['KeyK', 'KeyX', 'Space'],
  special: ['KeyL', 'KeyC'],
  inventory: ['KeyI', 'Tab', 'KeyB'],
  pause: ['Escape', 'KeyP'],
  confirm: ['Enter', 'KeyJ', 'KeyZ', 'Space'],
  back: ['Escape', 'Backspace', 'KeyK', 'KeyX'],
  salvage: ['KeyR', 'Delete'],
  equipBest: ['KeyE'],
  mute: ['KeyM'],
  hero: ['KeyH'],
  debug: ['Backquote', 'F3'],
  sellJunk: ['KeyV'],
};

const keys = new Set();
const taps = new Set(); // keys pressed since last poll (catches very quick taps)
let flushNext = false;
const touch = { left: false, right: false, up: false, down: false, attack: false, jump: false, special: false, inventory: false, pause: false };
let state = {};
let prev = {};

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  keys.add(e.code); taps.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

function padState() {
  const out = {};
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    const b = (i) => p.buttons[i] && p.buttons[i].pressed;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    out.left = out.left || ax < -0.4 || b(14);
    out.right = out.right || ax > 0.4 || b(15);
    out.up = out.up || ay < -0.4 || b(12);
    out.down = out.down || ay > 0.4 || b(13);
    out.attack = out.attack || b(2) || b(1);
    out.jump = out.jump || b(0);
    out.special = out.special || b(3) || b(5);
    out.inventory = out.inventory || b(8) || b(4);
    out.pause = out.pause || b(9);
    out.confirm = out.confirm || b(0) || b(9);
    out.back = out.back || b(1);
    out.salvage = out.salvage || b(3);
    out.equipBest = out.equipBest || b(5);
  }
  return out;
}

export const Input = {
  poll() {
    prev = state;
    const pad = padState();
    const s = {};
    for (const a in KEYMAP) {
      s[a] = KEYMAP[a].some((k) => keys.has(k) || taps.has(k)) || !!pad[a] || !!touch[a];
    }
    taps.clear();
    if (flushNext) { flushNext = false; prev = {}; for (const a in KEYMAP) prev[a] = true; }
    if (touch.attack) s.confirm = true;
    if (touch.jump) s.back = true;
    state = s;
  },
  /** Advance one simulation tick without reading devices: held stays held, nothing is newly pressed. */
  hold() { prev = state; },
  down(a) { return !!state[a]; },
  pressed(a) { return !!state[a] && !prev[a]; },
  released(a) { return !state[a] && !!prev[a]; },
  // swallow current presses (e.g. when switching scenes)
  flush() { flushNext = true; },
  touch,
};

// ---------- Touch overlay ----------
export function setupTouch() {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  document.body.classList.add('touch');
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  let stickId = null;
  const setStick = (dx, dy) => {
    const r = stick.clientWidth / 2;
    const len = Math.hypot(dx, dy);
    const k = len > r ? r / len : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const t = r * 0.3;
    touch.left = dx < -t; touch.right = dx > t; touch.up = dy < -t; touch.down = dy > t;
  };
  const center = () => { const b = stick.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  stick.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0]; stickId = t.identifier;
    const [cx, cy] = center(); setStick(t.clientX - cx, t.clientY - cy);
  }, { passive: false });
  stick.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === stickId) { const [cx, cy] = center(); setStick(t.clientX - cx, t.clientY - cy); }
  }, { passive: false });
  const endStick = (e) => {
    for (const t of e.changedTouches) if (t.identifier === stickId) { stickId = null; setStick(0, 0); }
  };
  stick.addEventListener('touchend', endStick);
  stick.addEventListener('touchcancel', endStick);
  const bind = (id, action) => {
    const el = document.getElementById(id);
    const on = (e) => { e.preventDefault(); touch[action] = true; el.classList.add('on'); };
    const off = (e) => { e.preventDefault(); touch[action] = false; el.classList.remove('on'); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('touchcancel', off, { passive: false });
  };
  bind('bA', 'attack'); bind('bB', 'jump'); bind('bS', 'special'); bind('bI', 'inventory'); bind('bM', 'pause');
}
