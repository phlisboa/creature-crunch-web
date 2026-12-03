// Audio: synthesized SFX (WebAudio) + AI-generated music tracks (vidIQ, owned by the project),
// with the procedural sequencer kept as a fallback for themes that have no track.
import mainTrack from '../assets/music/theme_main.mp3';
const TRACKS = { main: mainTrack };
let ctx = null, master = null, sfxBus = null, musicBus = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.22; musicBus.connect(master);
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.6;
  return muted;
}

let noiseBuf = null;
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s;
}
function env(g, t, a, d, peak = 1) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(type, f0, f1, dur, vol = 0.3, when = 0, bus = sfxBus) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.005, dur, vol);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function burst(dur, freq, q = 1, vol = 0.4, type = 'lowpass', when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const n = noise(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  env(g, t, 0.002, dur, vol);
  n.connect(f); f.connect(g); g.connect(sfxBus); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.05);
}

export const sfx = {
  hit(power = 1) {
    burst(0.08 + power * 0.04, 900 + Math.random() * 400, 1, 0.5);
    tone('square', 180 - power * 30, 50, 0.09 + power * 0.03, 0.25);
  },
  crit() { this.hit(1.6); tone('sawtooth', 900, 200, 0.12, 0.12); },
  whoosh() { burst(0.09, 2200, 2, 0.12, 'bandpass'); },
  jump() { tone('square', 220, 520, 0.12, 0.1); },
  land() { burst(0.06, 300, 1, 0.25); },
  hurt() { tone('sawtooth', 300, 90, 0.18, 0.18); burst(0.1, 600, 1, 0.3); },
  coin() { tone('square', 988, 988, 0.05, 0.1); tone('square', 1319, 1319, 0.12, 0.1, 0.05); },
  loot(r = 0) {
    const base = [523, 587, 659, 784, 880][r] || 523;
    for (let i = 0; i <= r + 1; i++) tone('triangle', base * Math.pow(1.26, i), base * Math.pow(1.26, i), 0.18, 0.15, i * 0.07);
    if (r >= 3) tone('sine', base * 4, base * 4, 0.6, 0.08, 0.3);
  },
  pickup() { tone('triangle', 660, 1320, 0.1, 0.15); },
  levelup() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, 0.14, 0.12, i * 0.08)); },
  special() { tone('sawtooth', 120, 600, 0.35, 0.18); burst(0.35, 1500, 3, 0.2, 'bandpass'); },
  zap() { for (let i = 0; i < 4; i++) tone('sawtooth', 1200 + Math.random() * 800, 200, 0.05, 0.1, i * 0.03); },
  boom() { burst(0.5, 200, 0.7, 0.6); tone('sine', 120, 30, 0.5, 0.4); },
  breakObj() { burst(0.2, 1800, 0.8, 0.35, 'highpass'); tone('square', 200, 80, 0.1, 0.12); },
  select() { tone('square', 660, 660, 0.05, 0.1); },
  confirm() { tone('square', 660, 660, 0.06, 0.1); tone('square', 990, 990, 0.1, 0.1, 0.06); },
  deny() { tone('square', 200, 150, 0.15, 0.12); },
  heal() { [440, 554, 659, 880].forEach((f, i) => tone('sine', f, f, 0.15, 0.15, i * 0.05)); },
  laugh() { [0, 0.12, 0.24].forEach((w) => tone('sawtooth', 260, 180, 0.1, 0.12, w)); },
  rank() { tone('square', 784, 1568, 0.15, 0.1); },
  bossIntro() { tone('sawtooth', 80, 80, 1.2, 0.2); tone('sawtooth', 82, 82, 1.2, 0.2); burst(1.0, 120, 1, 0.3); },
};

// ---------------- Procedural chiptune music ----------------
const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phryg: [0, 1, 3, 5, 7, 8, 10],
  harm: [0, 2, 3, 5, 7, 8, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
};
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

let seqTimer = null;
let current = null;

const buffers = {};
let trackNode = null;
async function loadTrack(id) {
  if (!buffers[id]) {
    const ab = await (await fetch(TRACKS[id])).arrayBuffer();
    buffers[id] = await ctx.decodeAudioData(ab);
  }
  return buffers[id];
}
// theme.track: id in TRACKS; theme.filter: lowpass Hz (muffled menu version); theme.rate: playback rate
function playTrack(theme) {
  current = { id: theme.id };
  const mine = current;
  loadTrack(theme.track).then((buf) => {
    if (current !== mine) return;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    src.playbackRate.value = theme.rate || 1;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = theme.filter || 20000;
    const g = ctx.createGain(); const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(theme.vol || 2.4, t + 0.8);
    src.connect(f); f.connect(g); g.connect(musicBus);
    src.start(t, theme.offset || 0);
    trackNode = { src, g, f };
  }).catch(() => {});
}
/** Smoothly sweeps the current track's filter (e.g. open it up when the boss appears). */
export function setMusicFilter(hz, secs = 0.6) {
  if (!trackNode || !ctx) return;
  trackNode.f.frequency.cancelScheduledValues(ctx.currentTime);
  trackNode.f.frequency.setTargetAtTime(hz, ctx.currentTime, secs / 3);
}

export function playMusic(theme) {
  if (!ctx) return;
  if (current && current.id === theme.id) return;
  stopMusic();
  if (theme.track && TRACKS[theme.track]) return playTrack(theme);
  const r = rng(theme.seed);
  const scale = SCALES[theme.scale] || SCALES.minor;
  const root = theme.root;
  const prog = theme.prog; // degrees per bar
  const deg = (d, oct = 0) => root + oct * 12 + scale[((d % 7) + 7) % 7] + Math.floor(d / 7) * 12;
  // build a 2-bar lead motif (16th grid), repeated with variations
  const motif = [];
  for (let i = 0; i < 32; i++) motif.push(r() < 0.55 ? Math.floor(r() * 8) : null);
  const step = 60 / theme.bpm / 4;
  let i = 0;
  let next = ctx.currentTime + 0.1;
  current = { id: theme.id };
  seqTimer = setInterval(() => {
    while (next < ctx.currentTime + 0.2) {
      const bar = Math.floor(i / 16) % prog.length;
      const s = i % 16;
      const chord = prog[bar];
      const t = next - ctx.currentTime;
      // drums
      if (s % 4 === 0) tone('sine', 150, 40, 0.12, 0.5, t, musicBus);
      if (s % 8 === 4) noiseHit(t, 0.12, 2500, 0.25);
      if (s % 2 === 1) noiseHit(t, 0.03, 8000, 0.08);
      // bass (octave pulses)
      if (s % 2 === 0) tone('square', mtof(deg(chord, -2) + (s % 4 === 2 ? 12 : 0)), mtof(deg(chord, -2) + (s % 4 === 2 ? 12 : 0)), step * 1.6, 0.18, t, musicBus);
      // arpeggio pad
      if (s % 2 === 1) { const a = [0, 2, 4][(s >> 1) % 3]; tone('triangle', mtof(deg(chord + a, 0)), mtof(deg(chord + a, 0)), step * 1.2, 0.08, t, musicBus); }
      // lead
      const m = motif[(i % 32)];
      if (m !== null && Math.floor(i / 64) % 2 === 1) tone('square', mtof(deg(chord + m, 1)), mtof(deg(chord + m, 1)), step * 1.8, 0.07, t, musicBus);
      next += step; i++;
    }
  }, 50);
}
function noiseHit(when, dur, freq, vol) {
  const t = ctx.currentTime + when;
  const n = noise(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
  f.type = 'highpass'; f.frequency.value = freq;
  env(g, t, 0.001, dur, vol);
  n.connect(f); f.connect(g); g.connect(musicBus); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.05);
}
export function stopMusic() {
  if (trackNode && ctx) {
    const { src, g } = trackNode; const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.35);
    src.stop(t + 0.4);
  }
  trackNode = null;
  if (seqTimer) clearInterval(seqTimer);
  seqTimer = null; current = null;
}
