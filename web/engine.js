// Criatura Crunch - recriação do motor PIXCEL/Class6 (1996) para navegador.
'use strict';

const TICK_MS = 1000 / 24;
const NONE_RECT = 2147483647;
const DATA = (typeof window !== 'undefined' && window.CRUNCH_DATA) || 'data/';   // pasta do idioma escolhido (data/ = português, data-en/ = inglês)
const DV = '?v=6';   // versão dos dados: troque junto com o sw.js ao publicar dados novos (evita cache velho do navegador)

// carregador de imagens com fila e novas tentativas
const IMG_MAX = 6; let imgActive = 0; const imgQueue = [];
function loadImg(url) {
  return new Promise(res => {
    const run = (attempt) => {
      imgActive++;
      const i = new Image();
      const done = ok => {
        imgActive--; if (imgQueue.length) imgQueue.shift()();
        if (ok) res(i);
        else if (attempt < 4) setTimeout(() => go(attempt + 1), 400 * (attempt + 1));
        else res(null);
      };
      i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => done(true));
      i.onerror = () => done(false);
      i.src = attempt ? url + (url.includes('?') ? '&' : '?') + 'r=' + attempt : url;
    };
    const go = (attempt) => { if (imgActive < IMG_MAX) run(attempt); else imgQueue.push(() => run(attempt)); };
    go(0);
  });
}
const MP3_LEAD = 1105 / 22050;   // atraso do codificador LAME, se o navegador não cortar

// constantes do sistema (valores do executável original quando conhecidos)
const SYS = {
  HollowPointer: 0, Pointer: 1, North: 2, NorthEast: 3, East: 4, SouthEast: 5, South: 6,
  SouthWest: 7, West: 8, NorthWest: 9,
  DoClick: 0, DontClick: 1, DontCareClick: 2,
  MessageBoxYes: 6, MessageBoxNo: 7, MessageBoxOK: 1,
  EscKey: 27, SaveKey: 113,
  IconExclamation: 0x30, IconQuestion: 0x20, DefaultButton1: 0,
};
const CURSOR_CSS = ['default', 'pointer', 'n-resize', 'ne-resize', 'e-resize', 'se-resize', 's-resize',
  'sw-resize', 'w-resize', 'nw-resize'];

const lc = s => (s || '').toLowerCase();
const truthy = v => !!(v && (typeof v !== 'object' || v.T));
function num(v) { return typeof v === 'number' ? v : (v ? 1 : 0); }
function eq(a, b) {
  if (a && typeof a === 'object' && b && typeof b === 'object') {
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]);
    return a.T === b.T && lc(a.n) === lc(b.n) && lc(a.s) === lc(b.s) && lc(a.own) === lc(b.own);
  }
  if (a == null || b == null) return (a == null) === (b == null) || num(a) === num(b);
  if (typeof a === 'string' || typeof b === 'string') return lc(String(a)) === lc(String(b));
  return num(a) === num(b);
}

// ---------------------------------------------------------------- compilação de handlers
function compileHandler(h) {
  if (h.J) return h.J;
  const next = {}, endif = {}, rep = {}, st = [], rst = [];
  h.msgs.forEach((m, i) => {
    if (m.h.k !== 'Control') return;
    const n = m.h.n;
    if (/^If/.test(n)) st.push({ last: i, heads: [i] });
    else if (/^Else/.test(n)) { const b = st[st.length - 1]; if (!b) return; next[b.last] = i; b.last = i; b.heads.push(i); }
    else if (n === 'EndIf') { const b = st.pop(); if (!b) return; next[b.last] = i; b.heads.forEach(x => endif[x] = i); }
    else if (n === 'Repeat') rst.push(i);
    else if (n === 'Until') rep[i] = rst.pop();
  });
  return (h.J = { next, endif, rep });
}

// ---------------------------------------------------------------- objetos de tempo de execução
function makeVars(list) { const m = new Map(); for (const v of list) m.set(lc(v.n), v.v); return m; }
function handlerMap(list) { const m = new Map(); for (const h of list) m.set(lc(h.n), h); return m; }

class Obj {
  constructor(kind, name, data, scen) {
    this.kind = kind; this.name = name; this.data = data; this.scen = scen;
    this.vars = makeVars(data.vars || []); this.handlers = handlerMap(data.handlers || []);
    this.cursor = kind === 'sprite' ? SYS.Pointer : SYS.HollowPointer;
  }
}

function prepVideo(v) {
  if (v.map) return v;
  v.pauseSet = new Set(v.pause);
  v.map = v.layers.map(l => {
    const m = new Int16Array(Math.max(1, v.ticks)); let t = 0;
    l.forEach((f, i) => { for (let k = 0; k < f[3] && t < m.length; k++) m[t++] = i; });
    const last = Math.max(0, l.length - 1); while (t < m.length) m[t++] = last;
    return m;
  });
  return v;
}

// ---------------------------------------------------------------- motor
class Engine {
  constructor(canvas, ui) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.ui = ui; this.hdSprites = true;
    this.probe = document.createElement('canvas'); this.probe.width = this.probe.height = 1;
    this.pg = this.probe.getContext('2d', { willReadFrequently: true });
    this.running = false;
    this.reset();
  }

  reset() {
    this.scens = new Map();        // nome(lc) -> runtime carregado
    this.loading = new Map();      // nome(lc) -> promise
    this.cur = null;
    this.vch = new Map(); this.ach = new Map(); this.nextCh = 1;
    this.deferred = []; this.queue = []; this.front = [];
    this.timers = new Map(); this.nextTimer = 1;
    this.gen = null; this.resume = undefined; this.busy = false;
    this.pending = null; this.cursorVisible = false; this.idleArmed = false;
    this.transitioning = false;
    this.gameTime = 0; this.acc = 0; this.last = 0;
    this.savedScenVars = null;
    this.persist = new Map();
    this.generation = (this.generation || 0) + 1;
  }

  // ------------------------------------------------ carregamento
  async boot() {
    this.adv = await (await fetch(DATA + 'adventure.json' + DV)).json();
    this.scenIndex = new Map(this.adv.scenarios.map((n, i) => [lc(n), i]));
    this.advAudio = new Map(this.adv.audios.map(a => [lc(a.n), a]));
  }

  initAudio() {
    if (this.ac) { this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    try { this.ac = new AC({ sampleRate: 22050 }); } catch (e) { this.ac = new AC(); }
    this.master = this.ac.createGain(); this.master.connect(this.ac.destination);
    this.buffers = new Map();   // url -> {buf, lead} | promise
  }

  loadBuffer(url) {
    let b = this.buffers.get(url);
    if (b) return b.buf ? Promise.resolve(b) : b.p;
    const ent = {};
    ent.p = fetch(DATA + url + DV).then(r => r.arrayBuffer())
      .then(ab => new Promise((res, rej) => this.ac.decodeAudioData(ab, res, rej)))
      .then(buf => { ent.buf = buf; return ent; })
      .catch(e => { console.warn('audio', url, e); ent.buf = null; this.buffers.delete(url); return null; });
    this.buffers.set(url, ent);
    return ent.p;
  }
  unloadBuffer(url) {
    for (const ch of this.ach.values()) if (ch.cur && ch.cur.url === url && ch.state !== 'done') return;
    this.buffers.delete(url);
  }

  loadScenario(name) {
    const key = lc(name);
    if (this.scens.has(key)) return Promise.resolve(this.scens.get(key));
    if (this.loading.has(key)) return this.loading.get(key);
    const idx = this.scenIndex.get(key);
    if (idx === undefined) { console.warn('cenário desconhecido', name); return Promise.resolve(null); }
    const base = DATA + 's' + idx + '/', gen = this.generation;
    const p = (async () => {
      const d = await (await fetch(base + 'scene.json' + DV)).json();
      d.base = base;
      // imagens: no máximo 6 ao mesmo tempo e até 5 tentativas (rede lenta/túnel derrubava pedidos e o objeto sumia da sala)
      const img = src => loadImg(base + src + DV);
      const jobs = [];
      d.bgImg = null;
      // arte do remaster (2x, estilo G) quando this.hdSprites; senão a arte original de 1996 (1x)
      const at2 = n => n.replace(/\.webp$/, '@2x.webp');
      d.bgK = d.hd && d.bg && this.hdSprites ? 2 : 1;
      if (d.bg) jobs.push(img(d.bgK === 2 ? at2(d.bg) : d.bg).then(i => d.bgImg = i));
      for (const sp of d.sprites) {
        sp.imgs = []; sp.videos.forEach(prepVideo);
        sp.k = d.hd && this.hdSprites ? 2 : 1;
        sp.sheets.forEach((s, k) => jobs.push(img(sp.k === 2 ? at2(s) : s).then(i => { sp.imgs[k] = i; if (!i) sp.fail2 = true; })));
        sp.audios.forEach(a => { if (a.f) { a.url = 's' + idx + '/' + a.f; jobs.push(this.loadBuffer(a.url)); } });
      }
      d.audios.forEach(a => { if (a.f) { a.url = 's' + idx + '/' + a.f; jobs.push(this.loadBuffer(a.url)); } });
      await Promise.all(jobs);
      // se alguma folha HD não veio, a sprite inteira usa a arte 1x (melhor que sumir da tela)
      for (const sp of d.sprites) if (sp.fail2 && sp.k === 2) {
        sp.k = 1; sp.imgs = await Promise.all(sp.sheets.map(s => img(s)));
      }
      if (d.bg && !d.bgImg && d.bgK === 2) { d.bgK = 1; d.bgImg = await img(d.bg); }
      if (gen !== this.generation) return null;
      const rt = this.makeScenario(d);
      this.scens.set(key, rt); this.loading.delete(key);
      this.post(rt, 'PostLoad', {});
      this.kick();
      return rt;
    })();
    this.loading.set(key, p);
    return p;
  }

  // troca Remaster <-> Original (1996) na hora: recarrega a arte das salas já carregadas
  // (a atual primeiro) e só troca quando tudo chegou, sem piscar
  setHD(on) {
    this.hdSprites = on;
    const at2 = n => n.replace(/\.webp$/, '@2x.webp');
    const list = [...this.scens.values()];
    if (this.cur) { list.splice(list.indexOf(this.cur), 1); list.unshift(this.cur); }
    const tok = this.hdTok = (this.hdTok || 0) + 1;
    return (async () => {
      for (const rt of list) {
        const d = rt.data; if (!d.base || !d.hd) continue;
        const img = src => loadImg(d.base + src + DV);
        const k = on ? 2 : 1, jobs = [];
        let bg = null;
        if (d.bg) jobs.push(img(k === 2 ? at2(d.bg) : d.bg).then(i => bg = i));
        const sheets = d.sprites.map(sp => {
          const out = { sp, k, imgs: [] };
          sp.sheets.forEach((s, j) => jobs.push(img(k === 2 ? at2(s) : s).then(i => { out.imgs[j] = i; if (!i) out.fail = true; })));
          return out;
        });
        await Promise.all(jobs);
        if (tok !== this.hdTok) return;          // o jogador trocou de novo no meio
        if (bg) { d.bgImg = bg; d.bgK = k; }
        for (const o of sheets) if (!o.fail) { o.sp.imgs = o.imgs; o.sp.k = o.k; o.sp.thin = undefined; }
      }
    })();
  }

  makeScenario(d) {
    const rt = new Obj('scen', d.name, d, null);
    rt.sprites = d.sprites.map(sd => new Obj('sprite', sd.name, sd, rt));
    rt.byName = new Map(rt.sprites.map(s => [lc(s.name), s]));
    rt.audioByName = new Map(d.audios.map(a => [lc(a.n), a]));
    // as variáveis do cenário sobrevivem ao descarregamento (só a mídia é liberada);
    // as dos sprites voltam ao valor inicial a cada carga (os scripts contam com isso,
    // ex.: Mirror.Clicked e Wig.FirstPause no Bedroom 1 Closet)
    const key = lc(d.name);
    let pv = this.persist.get(key);
    if (!pv) {
      pv = { vars: rt.vars };
      const sv = this.savedScenVars && this.savedScenVars[key];
      if (sv) for (const [k, v] of Object.entries(sv.vars)) rt.vars.set(k, v);
      this.persist.set(key, pv);
    } else rt.vars = pv.vars;
    return rt;
  }

  unloadScenario(rt) {
    if (!rt) return;
    this.scens.delete(lc(rt.name));
    for (const [id, ch] of this.vch) if (ch.scen === rt) this.vch.delete(id);
    this.deferred = this.deferred.filter(d => d.scen !== rt);
    for (const [id, t] of this.timers) if (t.obj === rt || t.obj.scen === rt) this.timers.delete(id);
    const urls = new Set();
    rt.data.audios.forEach(a => a.url && urls.add(a.url));
    rt.data.sprites.forEach(s => s.audios.forEach(a => a.url && urls.add(a.url)));
    for (const ch of this.ach.values())
      if (!ch.static && ch.state !== 'done' && ch.cur && urls.has(ch.cur.url)) this.stopAudioChannel(ch, false);
    urls.forEach(u => this.buffers.delete(u));
  }

  // ------------------------------------------------ mensagens
  post(obj, name, args) { if (obj) this.queue.push({ obj, name, args }); }
  hasHandler(obj, name) { return !!(obj && obj.handlers.get(lc(name))); }

  kick() { if (!this.busy && this.running) this.pump(); }

  pump() {
    for (let guard = 0; guard < 100000; guard++) {
      if (this.busy || !this.running) return;
      if (this.gen) {
        const r = this.gen.next(this.resume); this.resume = undefined;
        if (!r.done) {
          this.busy = true;
          const gn = this.generation;   // ignora respostas de uma partida que já foi reiniciada
          Promise.resolve(r.value).then(v => { if (gn !== this.generation) return; this.resume = v; this.busy = false; this.pump(); });
          return;
        }
        this.gen = null;
        continue;
      }
      if (this.pending) {
        const t = this.pending; this.pending = null;
        this.busy = true;
        const gn = this.generation;
        this.beginTransition(t).then(() => { if (gn !== this.generation) return; this.busy = false; this.pump(); });
        return;
      }
      this.runDeferred();
      const m = this.front.length ? this.front.shift() : this.queue.shift();
      if (!m) return;
      if (m.fn) { m.fn(); continue; }
      if (m.obj.kind !== 'adv') {
        const s = m.obj.kind === 'scen' ? m.obj : m.obj.scen;
        if (!this.scens.has(lc(s.name))) continue;   // objeto descarregado
      }
      this.gen = this.runHandler(m.obj, m.name, m.args);
    }
    console.error('pump: laço infinito?');
  }

  // executa um handler até o fim sem permitir janelas (usado para PreClicked)
  callSync(obj, name, args) {
    const g = this.runHandler(obj, name, args);
    for (let i = 0; i < 10000; i++) { const r = g.next(); if (r.done) return r.value; }
    return undefined;
  }

  ctxFor(obj, frame) {
    return { me: obj, scen: obj.kind === 'sprite' ? obj.scen : obj.kind === 'scen' ? obj : this.cur, frame };
  }

  *runHandler(obj, name, args) {
    const h = obj && obj.handlers.get(lc(name));
    if (!h) return undefined;
    const J = compileHandler(h);
    const frame = { params: new Map(), locals: makeVars(h.locals), result: h.result.v };
    const pos = (args && args.__pos) || [];
    h.params.forEach((p, i) => {
      const k = lc(p.n);
      let v = p.v;
      if (args) {
        const hit = Object.keys(args).find(a => lc(a) === k);
        if (hit !== undefined) v = args[hit]; else if (i < pos.length) v = pos[i];
      }
      frame.params.set(k, v);
    });
    const ctx = this.ctxFor(obj, frame);
    const msgs = h.msgs;
    let pc = 0, steps = 0;
    const cond = (m) => {
      const n = m.h.n.replace(/^Else/, ''), P = m.p;
      const ev = k => P[k] ? this.evalParam(P[k], ctx) : undefined;
      switch (n) {
        case 'If': return truthy(ev('Test'));
        case 'IfNot': return !truthy(ev('Test'));
        case 'IfEqual': return eq(ev('Test1'), ev('Test2'));
        case 'IfNotEqual': return !eq(ev('Test1'), ev('Test2'));
        case 'IfGreaterThanOrEqual': return num(ev('Test1')) >= num(ev('Test2'));
        case 'IfGreaterThan': return num(ev('Test1')) > num(ev('Test2'));
        case 'IfLessThan': return num(ev('Test1')) < num(ev('Test2'));
        case 'IfLessThanOrEqual': return num(ev('Test1')) <= num(ev('Test2'));
        default: console.warn('condição desconhecida', m.h.n); return false;
      }
    };
    const takeFrom = (i) => {   // chegou a um ramo via salto: avalia ramos até achar um verdadeiro
      for (;;) {
        const m = msgs[i]; if (!m) return msgs.length;
        const n = m.h.n;
        if (n === 'Else' || n === 'EndIf') return i + 1;
        if (cond(m)) return i + 1;
        i = J.next[i]; if (i === undefined) return msgs.length;
      }
    };
    while (pc < msgs.length) {
      if (++steps > 200000) { console.error('handler sem fim', name); break; }
      const m = msgs[pc], hk = m.h.k, hn = m.h.n;
      if (hk === 'Control') {
        if (/^If/.test(hn)) { pc = cond(m) ? pc + 1 : takeFrom(J.next[pc]); continue; }
        if (/^Else/.test(hn)) { pc = (J.endif[pc] ?? pc) + 1; continue; }
        if (hn === 'EndIf' || hn === 'Repeat') { pc++; continue; }
        if (hn === 'Until') { pc = truthy(m.p.Test ? this.evalParam(m.p.Test, ctx) : 1) ? pc + 1 : J.rep[pc] + 1; continue; }
        if (hn === 'Return') { if (m.p.ReturnValue) frame.result = this.evalParam(m.p.ReturnValue, ctx); return frame.result; }
        console.warn('controle desconhecido', hn); pc++; continue;
      }
      let res;
      if (hk === 'System') {
        const P = {};
        for (const k in m.p) P[k] = this.evalParam(m.p[k], ctx);
        const f = this.cmds[hn];
        if (!f) console.warn('comando não implementado', hn);
        else {
          res = f.call(this, P, ctx);
          if (res && typeof res.then === 'function') res = yield res;
        }
      } else {
        let target = null;
        if (hk === 'Me') target = ctx.me;
        else if (hk === 'Scenario') target = ctx.scen;
        else if (hk === 'Adventure') target = this.advRt;
        else if (hk === 'Sprite') target = ctx.scen && ctx.scen.byName.get(lc(m.h.o));
        const a = {};
        for (const k in m.p) a[k] = this.evalParam(m.p[k], ctx);
        if (target) res = yield* this.runHandler(target, hn, a);
        else console.warn('alvo não encontrado', hk, m.h.o, hn);
      }
      if (m.r) this.setVar(m.r, ctx, res);
      pc++;
    }
    return frame.result;
  }

  // ------------------------------------------------ variáveis e referências
  canon(r, ctx) {
    if (!r) return null;
    if (r.T) return r;
    const me = ctx.me;
    if (r.t === 3) {
      let s = null;
      if (r.k === 'Me' && me.kind === 'sprite') s = me.name;
      else if (r.k === 'Sprite') s = r.o;
      return s ? { T: 'video', s, n: r.n } : null;
    }
    if (r.t === 4) {
      let owner = me;
      if (r.k === 'Adventure') owner = this.advRt;
      else if (r.k === 'Scenario') owner = ctx.scen;
      else if (r.k === 'Sprite') owner = ctx.scen && ctx.scen.byName.get(lc(r.o));
      if (!owner) return null;
      if (owner.kind === 'adv') return { T: 'audio', own: 'adv', n: r.n };
      if (owner.kind === 'scen') return { T: 'audio', own: 'scen', sc: owner.name, n: r.n };
      return { T: 'audio', own: 'sprite', sc: owner.scen.name, s: owner.name, n: r.n };
    }
    if (r.t === 5) return { T: 'scen', n: r.n };
    if (r.k === 'Sprite' && r.o && !r.n) return { T: 'sprite', s: r.o };
    if (r.k === 'Me' && !r.n && me.kind === 'sprite') return { T: 'sprite', s: me.name };
    return null;
  }

  varStore(r, ctx) {
    const k = lc(r.n);
    switch (r.k) {
      case 'Local': return ctx.frame.locals;
      case 'Parameter': return ctx.frame.params;
      case 'Adventure': return this.advRt.vars;
      case 'Scenario': return ctx.scen ? ctx.scen.vars : null;
      case 'Sprite': { const s = ctx.scen && ctx.scen.byName.get(lc(r.o)); return s ? s.vars : null; }
      case 'Me': {
        for (const o of [ctx.me, ctx.me.kind === 'sprite' ? ctx.scen : null, this.advRt])
          if (o && o.vars.has(k)) return o.vars;
        return ctx.me.vars;
      }
    }
    return null;
  }

  getVar(r, ctx) {
    if (r.k === 'System') { if (!(r.n in SYS)) console.warn('constante desconhecida', r.n); return SYS[r.n] ?? 0; }
    const st = this.varStore(r, ctx);
    if (!st) { console.warn('variável sem dono', r); return 0; }
    const k = lc(r.n);
    if (!st.has(k)) {
      if (r.k === 'Local' || r.k === 'Parameter') { const o = ctx.frame[r.k === 'Local' ? 'params' : 'locals']; if (o.has(k)) return o.get(k); }
      return 0;
    }
    return st.get(k);
  }

  setVar(r, ctx, v) {
    const st = this.varStore(r, ctx);
    if (st) st.set(lc(r.n), v);
  }

  evalParam(p, ctx) {
    if (p.c) {
      const t = p.c.t, v = p.c.v;
      if (t && t[0] === '@') return this.canon(v, ctx);
      return v;
    }
    const r = p.r;
    if (!r) return undefined;
    if (r.t === 2 && r.n) return this.getVar(r, ctx);
    return this.canon(r, ctx);
  }

  // ------------------------------------------------ vídeo
  findSpriteVideo(ref, scen) {
    if (!ref || ref.T !== 'video' || !scen) return null;
    const sp = scen.byName.get(lc(ref.s)); if (!sp) return null;
    const v = sp.data.videos.find(x => lc(x.n) === lc(ref.n));
    return v ? { sp, v } : null;
  }

  vDone(id) { const c = this.vch.get(id); return !c || c.state === 'done'; }
  aDone(id) { const c = this.ach.get(id); return !c || c.state === 'done'; }

  defer(P, ctx, fn) {
    const v = P.AfterVideoChannel ?? -1, a = P.AfterAudioChannel ?? -1;
    if ((v === -1 || this.vDone(v)) && (a === -1 || this.aDone(a))) fn();
    else this.deferred.push({ v, a, fn, scen: ctx.scen });
  }

  runDeferred() {
    for (let changed = true, n = 0; changed && n < 1000; n++) {
      changed = false;
      for (let i = 0; i < this.deferred.length; i++) {
        const d = this.deferred[i];
        if ((d.v === -1 || this.vDone(d.v)) && (d.a === -1 || this.aDone(d.a))) {
          this.deferred.splice(i, 1); d.fn(); changed = true; break;
        }
      }
    }
  }

  makeItem(P, ctx, inform) {
    const f = this.findSpriteVideo(P.Video, ctx.scen);
    if (!f) { console.warn('vídeo não encontrado', P.Video); return null; }
    let z = f.sp.data.z;
    const zs = P.ZOrderSprite && P.ZOrderSprite.T === 'sprite' && ctx.scen.byName.get(lc(P.ZOrderSprite.s));
    if (zs) z = zs.data.z + (P.InFront ? 0.5 : -0.5);
    return { v: f.v, sp: f.sp, ref: P.Video, loops: P.Loops | 0, startPaused: !!P.StartPaused, inform, caller: ctx.me, z };
  }

  playVideo(P, ctx, inform) {
    const it = this.makeItem(P, ctx, inform);
    if (!it) return -1;
    const ch = { id: this.nextCh++, scen: ctx.scen, state: 'pending', items: [it], cur: null, t: 0, paused: false, left: 0, endLoop: false };
    this.vch.set(ch.id, ch);
    this.defer(P, ctx, () => { if (ch.state === 'pending') this.startItem(ch); });
    return ch.id;
  }

  playVideoNext(P, ctx, inform) {
    const ch = this.vch.get(P.Channel);
    if (!ch) return this.playVideo(P, ctx, inform);
    const it = this.makeItem(P, ctx, inform);
    if (!it) return ch.id;
    ch.items.push(it);
    if (ch.state === 'done') this.startItem(ch);
    return ch.id;
  }

  startItem(ch) {
    const it = ch.items.shift();
    if (!it) { ch.state = 'done'; ch.cur = null; return; }
    ch.cur = it; ch.state = 'playing'; ch.t = 0; ch.left = it.loops; ch.endLoop = !!it.endLoop; ch.paused = false;
    if ((it.startPaused || it.v.pauseSet.has(0)) && !it.resumed) this.pauseCh(ch);
  }

  pauseCh(ch) {
    ch.paused = true;
    if (ch.cur.inform) this.post(ch.cur.caller, 'VideoPauseInform', { Video: ch.cur.ref, __pos: [ch.cur.ref] });
  }

  finishItem(ch) {
    const it = ch.cur;
    if (it.inform) this.post(it.caller, 'VideoDoneInform', { Video: it.ref, __pos: [it.ref] });
    if (ch.items.length) this.startItem(ch); else { ch.state = 'done'; ch.cur = null; }
  }

  advance(ch) {
    if (ch.state !== 'playing' || ch.paused) return;
    const v = ch.cur.v;
    ch.t++;
    if (ch.t >= v.ticks) {
      if (ch.left === 1 || ch.endLoop) { this.finishItem(ch); return; }
      if (ch.left > 1) ch.left--;
      ch.t = 0;
      if (v.pauseSet.has(0)) this.pauseCh(ch);
    } else if (v.pauseSet.has(ch.t)) this.pauseCh(ch);
  }

  chanOfVideo(ref, scen) {
    const f = this.findSpriteVideo(ref, scen); if (!f) return null;
    for (const ch of this.vch.values()) if (ch.scen === scen && ch.state === 'playing' && ch.cur.v === f.v) return ch;
    return null;
  }

  // canal que tem o vídeo tocando ou ainda na fila (FindChannel do PIXRUN, usado pelo StopVideo)
  chanWithVideo(ref, scen) {
    const f = this.findSpriteVideo(ref, scen); if (!f) return null;
    for (const ch of this.vch.values())
      if (ch.scen === scen && ch.state !== 'done' && ((ch.cur && ch.cur.v === f.v) || ch.items.some(i => i.v === f.v))) return ch;
    return null;
  }

  // encerra o loop; se o vídeo ainda está na fila, ele tocará uma vez só
  // (o original dá erro aqui e o jogo pode travar quando se clica rápido)
  endLoopOf(ch, v) {
    if (!ch) return;
    if (ch.state === 'playing' && (!v || ch.cur.v === v)) { ch.endLoop = true; return; }
    const it = v ? ch.items.find(i => i.v === v) : ch.items[0];
    if (it) it.endLoop = true;
  }

  stopCh(ch) { if (ch) { ch.state = 'done'; ch.items = []; ch.cur = null; } }

  // ------------------------------------------------ áudio
  audioEntry(ref) {
    if (!ref || ref.T !== 'audio') return null;
    if (ref.own === 'adv') return this.advAudio.get(lc(ref.n)) || null;
    const sc = this.scens.get(lc(ref.sc)); if (!sc) return null;
    if (ref.own === 'scen') return sc.audioByName.get(lc(ref.n)) || null;
    const sp = sc.byName.get(lc(ref.s)); if (!sp) return null;
    return sp.data.audios.find(a => lc(a.n) === lc(ref.n)) || null;
  }

  // identificação da fala para as legendas: igual nas três versões (cena|sprite|áudio)
  audioKey(ref) {
    try {
      if (ref.own === 'adv') return ('adv||' + ref.n).toLowerCase();
      const i = this.scenIndex.get(lc(ref.sc));
      if (ref.own === 'scen') return ('s' + i + '||' + ref.n).toLowerCase();
      const sc = this.scens.get(lc(ref.sc)), sp = sc && sc.byName.get(lc(ref.s));
      return ('s' + i + '|' + (sp ? sp.data.name : ref.s) + '|' + ref.n).toLowerCase();
    } catch (e) { return null; }
  }

  makeAItem(P, ctx, inform) {
    const e = this.audioEntry(P.Audio);
    if (!e || !e.f) { console.warn('áudio não encontrado', P.Audio); return null; }
    const url = e.url || e.f;
    return { url, d: e.d, ref: P.Audio, loops: P.Loops | 0, delay: P.MilliSecDelay | 0, inform, caller: ctx.me, autoUnload: !!P.AutoUnload, key: this.audioKey(P.Audio) };
  }

  playAudio(P, ctx, inform) {
    if (!this.ac) return -1;
    const it = this.makeAItem(P, ctx, inform);
    if (!it) return -1;
    // a mesma música em loop infinito já tocando: reaproveita o canal em vez de tocar dobrado
    // (a abertura deixa a música do laboratório tocando e o Lab manda tocá-la de novo)
    if (it.loops === 0 && !inform) for (const c of this.ach.values())
      if (c.state === 'playing' && c.cur && c.cur.url === it.url && c.cur.loops === 0 && c.vol > 0) return c.id;
    const ch = { id: this.nextCh++, state: 'pending', items: [it], cur: null, static: false, gain: null, src: null, vol: 1 };
    this.ach.set(ch.id, ch);
    this.defer(P, ctx, () => { if (ch.state === 'pending') this.startAItem(ch); });
    return ch.id;
  }

  playAudioNext(P, ctx, inform) {
    const ch = this.ach.get(P.Channel);
    if (!ch) return this.playAudio(P, ctx, inform);
    const it = this.makeAItem(P, ctx, inform);
    if (!it) return ch.id;
    ch.items.push(it);
    if (ch.state === 'done') this.startAItem(ch);
    return ch.id;
  }

  startAItem(ch) {
    const it = ch.items.shift();
    if (!it) { ch.state = 'done'; ch.cur = null; this.kick(); return; }
    ch.cur = it; ch.state = 'playing'; ch.token = {};
    const tok = ch.token;
    this.loadBuffer(it.url).then(ent => {
      if (ch.token !== tok || ch.state !== 'playing') return;
      if (!ent || !ent.buf) { this.endAItem(ch, tok); return; }
      const buf = ent.buf, d = it.d || buf.duration;
      const lead = (buf.duration - d > 0.03) ? Math.min(MP3_LEAD, buf.duration - d) : 0;
      const src = this.ac.createBufferSource(); src.buffer = buf;
      const g = this.ac.createGain(); g.gain.value = ch.vol;
      src.connect(g); g.connect(this.master);
      const when = this.ac.currentTime + it.delay / 1000;
      if (it.loops !== 1) { src.loop = true; src.loopStart = lead; src.loopEnd = lead + d; }
      src.start(when, lead);
      if (it.loops > 1) src.stop(when + d * it.loops);
      else if (it.loops === 1) src.stop(when + d);
      src.onended = () => this.endAItem(ch, tok);
      ch.src = src; ch.gain = g; ch.startAt = when; ch.dur = d;
      if (this.ui.onAudio) this.ui.onAudio(ch.id, it.key, when, d, it.loops);
    });
  }

  endAItem(ch, tok) {
    if (ch.token !== tok || ch.state !== 'playing') return;
    const it = ch.cur;
    ch.src = null;
    if (this.ui.onAudioEnd) this.ui.onAudioEnd(ch.id);
    if (it.inform) this.post(it.caller, 'AudioDoneInform', { Audio: it.ref, __pos: [it.ref] });
    if (it.autoUnload && it.url.startsWith('adv/')) setTimeout(() => this.unloadBuffer(it.url), 0);
    if (ch.items.length) this.startAItem(ch); else { ch.state = 'done'; ch.cur = null; }
    this.kick();
  }

  stopAudioChannel(ch, informs) {
    if (!ch || ch.state === 'done') return;
    ch.token = null; ch.items = [];
    if (ch.src) { try { ch.src.onended = null; ch.src.stop(); } catch (e) { } ch.src = null; }
    if (this.ui.onAudioEnd) this.ui.onAudioEnd(ch.id);
    const it = ch.cur;
    ch.state = 'done'; ch.cur = null;
    if (informs && it && it.inform) this.post(it.caller, 'AudioDoneInform', { Audio: it.ref, __pos: [it.ref] });
  }

  endAudioLoop(ch) {
    if (!ch || !ch.src || ch.state !== 'playing') return;
    const src = ch.src;
    if (src.loop) {
      const now = this.ac.currentTime, el = now - ch.startAt;
      const end = el < 0 ? ch.startAt + ch.dur : ch.startAt + Math.ceil(el / ch.dur) * ch.dur;
      try { src.stop(end); } catch (e) { }
    }
  }

  // ------------------------------------------------ transições
  beginTransition(t) {
    this.transitioning = true;
    const gn = this.generation;
    return this.loadScenario(t.name).then(rt => {
      if (gn !== this.generation) return;
      this.transitioning = false;
      if (!rt) return;
      const old = this.cur;
      this.cursorVisible = false; this.updateCursor();
      if (old && old !== rt && t.unload) this.front.push({ obj: old, name: 'PreDestroy', args: {} });
      this.front.push({ fn: () => this.switchTo(rt, old, t) });
    });
  }

  switchTo(rt, old, t) {
    if (old && old !== rt && t.unload) this.unloadScenario(old);
    if (!this.scens.has(lc(rt.name))) this.scens.set(lc(rt.name), rt);
    this.cur = rt;
    // mensagens pendentes de outros cenários não valem mais
    this.queue = this.queue.filter(m => m.obj.kind === 'adv' || m.obj === rt || m.obj.scen === rt);
    const pre = t.cut ? 'PreCut' : 'PreCreate', postN = t.cut ? 'PostCut' : 'PostCreate';
    if (!t.cut) for (const [id, ch] of this.vch) if (ch.scen === rt) this.vch.delete(id);
    const objs = [...rt.sprites, rt];   // PIXRUN: primeiro cada sprite, depois o cenário
    const list = objs.map(o => ({ obj: o, name: pre, args: {} }));
    objs.forEach(o => list.push({ obj: o, name: postN, args: {} }));
    this.front.unshift(...list);
    if (this.ui.onScene) this.ui.onScene(rt.name);
  }

  // ------------------------------------------------ laço principal
  start(saved) {
    this.reset();
    this.initAudio();
    this.advRt = new Obj('adv', this.adv.name, this.adv, null);
    if (saved) {
      for (const [k, v] of Object.entries(saved.adv)) this.advRt.vars.set(k, v);
      this.savedScenVars = saved.scens || null;
      this.nextCh = 1000000;   // canais salvos nas variáveis não podem colidir com os novos
    }
    this.running = true;
    this.post(this.advRt, 'PreCreate', {});
    this.pending = { name: saved ? saved.cur : this.adv.start.n, unload: true, cut: false };
    this.last = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame(t => this.frame(t));
    this.kick();
  }

  stop() {
    this.running = false;
    if (this.ach) for (const ch of this.ach.values()) this.stopAudioChannel(ch, false);
    this.reset();
  }

  frame(now) {
    this.raf = requestAnimationFrame(t => this.frame(t));
    let dt = now - this.last; this.last = now;
    if (this.running && !this.busy && !this.manual) {
      this.acc += Math.min(dt, 250);
      while (this.acc >= TICK_MS && !this.busy && this.running) { this.acc -= TICK_MS; this.tick(); }
    }
    this.draw();
    if (this.ui.afterDraw) this.ui.afterDraw();
  }

  tick() {
    this.gameTime += TICK_MS;
    if (this.cur) for (const ch of [...this.vch.values()]) if (ch.scen === this.cur) this.advance(ch);
    for (const [id, t] of this.timers) if (this.gameTime >= t.at) {
      this.timers.delete(id); this.post(t.obj, 'TimerExpiredInform', { TimerId: id, __pos: [id] });
    }
    // descarta canais terminados antigos
    if (this.vch.size > 400) for (const [id, ch] of this.vch) if (ch.state === 'done' && id < this.nextCh - 200) this.vch.delete(id);
    if (this.ach.size > 400) for (const [id, ch] of this.ach) if (ch.state === 'done' && id < this.nextCh - 200) this.ach.delete(id);
    this.pump();
  }

  visibleChannels() {
    const l = [];
    if (!this.cur) return l;
    for (const ch of this.vch.values()) if (ch.scen === this.cur && ch.state === 'playing') l.push(ch);
    l.sort((a, b) => (a.cur.z - b.cur.z) || (a.id - b.id));
    return l;
  }

  draw() {
    const g = this.g, K = this.cv.width / 640;   // o canvas tem 1280x960 para a arte HD aparecer
    g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = '#000'; g.fillRect(0, 0, 640, 480);
    if (!this.cur) return;
    const d = this.cur.data;
    if (d.bgImg) g.drawImage(d.bgImg, 0, 0, 640, 480);
    for (const ch of this.visibleChannels()) {
      const { v, sp } = ch.cur, sd = sp.data;
      for (let l = v.layers.length - 1; l >= 0; l--) {   // camada 0 fica na frente
        const f = v.layers[l][v.map[l][Math.min(ch.t, v.map[l].length - 1)]];
        if (!f || f[2] < 0) continue;
        const a = sd.atlas[f[2]], im = sd.imgs[a[0]];
        const k = sd.k || 1;
        if (im) g.drawImage(im, a[1] * k, a[2] * k, a[3] * k, a[4] * k, f[0], f[1], a[3], a[4]);
      }
    }
  }

  // ------------------------------------------------ entrada
  channelHit(ch, x, y) {
    const { v, sp } = ch.cur, sd = sp.data;
    for (let l = v.layers.length - 1; l >= 0; l--) {
      const f = v.layers[l][v.map[l][Math.min(ch.t, v.map[l].length - 1)]];
      if (!f || f[2] < 0) continue;
      const a = sd.atlas[f[2]];
      const px = x - f[0], py = y - f[1];
      if (px < 0 || py < 0 || px >= a[3] || py >= a[4]) continue;
      const im = sd.imgs[a[0]]; if (!im) continue;
      // itens finos (ex.: o cabide pendurado na cortina do Banheiro): vale a caixa inteira do quadro,
      // senão o clique/toque precisa acertar um fio de 1-2 pixels e cai no objeto de trás
      if (this.thinFrame(sp, sd, a, f[2], im)) return true;
      this.pg.clearRect(0, 0, 1, 1);
      const k = sd.k || 1;
      this.pg.drawImage(im, (a[1] + px) * k, (a[2] + py) * k, k, k, 0, 0, 1, 1);
      if (this.pg.getImageData(0, 0, 1, 1).data[3] > 8) return true;
    }
    return false;
  }

  thinFrame(sp, sd, a, idx, im) {
    if (sd.thin === undefined) {
      sd.thin = {};
      // só nos itens que se pegam na sala ("Home Position - ..."): mexer em outros mudaria cliques que já funcionam
      sd.clickable = /^Home Position - /.test(sp.name) && this.hasHandler(sp, 'Clicked');
    }
    if (!sd.clickable) return false;
    let v = sd.thin[idx];
    if (v === undefined) {
      v = false;
      const w = a[3], h = a[4];
      if (w >= 24 && h >= 24 && w <= 120 && h <= 120) {
        if (!this.tc) { this.tc = document.createElement('canvas'); this.tc.width = this.tc.height = 120; this.tx = this.tc.getContext('2d', { willReadFrequently: true }); }
        const k = sd.k || 1;
        this.tx.clearRect(0, 0, 120, 120);
        this.tx.drawImage(im, a[1] * k, a[2] * k, w * k, h * k, 0, 0, w, h);
        const px = this.tx.getImageData(0, 0, w, h).data;
        let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 8) n++;
        v = n / (w * h) < 0.25;
      }
      sd.thin[idx] = v;
    }
    return v;
  }

  hitSprite(x, y) {
    const sc = this.cur; if (!sc) return null;
    let best = null, bz = -1;
    // PIXRUN testa cada vídeo em execução: o sprite é atingido se qualquer um dos seus vídeos for
    const chans = new Map();
    for (const c of this.vch.values()) if (c.scen === sc && c.state === 'playing' && c.cur) {
      const l = chans.get(c.cur.sp); if (l) l.push(c); else chans.set(c.cur.sp, [c]);
    }
    for (const sp of sc.sprites) {
      const z = sp.data.z;
      if (z <= bz) continue;
      const r = sp.data.rect, list = chans.get(sp);
      let hit = false;
      if (!list) hit = r[0] !== NONE_RECT && x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
      else for (const ch of list) {
        // caixa de clique editada pelo autor neste quadro (PIXRUN: quando difere da imagem, vale só o retângulo)
        const hot = ch.cur.v.hot && ch.cur.v.hot.find(h => ch.t >= h[0] && ch.t <= h[1]);
        // com vídeo tocando o PIXRUN troca a caixa do sprite pela do vídeo: o retângulo fixo do sprite não vale
        // (no Banheiro ele é lixo de memória gravado no arquivo, e usá-lo deixava a tina e outros objetos sem clique)
        if (hot) hit = x >= hot[2] && x <= hot[4] && y >= hot[3] && y <= hot[5];
        else hit = this.channelHit(ch, x, y);
        if (hit) break;
      }
      if (hit) { best = sp; bz = z; }
    }
    return best;
  }

  // cursor efetivo, como no PIXRUN: oco = clique ignorado
  effectiveCursor(x, y, pre) {
    const sc = this.cur;
    const sp = this.hitSprite(x, y);
    let res = SYS.DontCareClick;
    let cur = sc.cursor;
    if (sc.cursor === SYS.HollowPointer) { if (sp) cur = sp.cursor; }
    else if (sp) { res = this.preClick(sp, pre, [x, y]); if (res === SYS.DoClick) cur = sp.cursor; }
    return { sp, cur, res };
  }

  preClick(obj, pre, pt) {
    if (!this.hasHandler(obj, pre)) return SYS.DontCareClick;
    const r = this.callSync(obj, pre, { __pos: [pt] });
    return typeof r === 'number' ? r : SYS.DontCareClick;
  }

  click(x, y, right) {
    if (!this.running || this.busy || !this.cur || !this.cursorVisible) return false;
    x = Math.round(x); y = Math.round(y);
    const pre = right ? 'PreRightClicked' : 'PreClicked', post = right ? 'RightClicked' : 'Clicked';
    const pt = [x, y];
    const ec = this.effectiveCursor(x, y, 'PreClicked');
    if (ec.cur === SYS.HollowPointer) return false;
    this.post(this.hasHandler(this.cur, 'InputInform') ? this.cur : this.advRt, 'InputInform', {});
    const sp = ec.sp, sc = this.cur, adv = this.advRt;
    let res = SYS.DontCareClick, who = 0;
    if (sp) { res = this.preClick(sp, pre, pt); if (res === SYS.DoClick) who = 1; }
    if (res === SYS.DontCareClick) { res = this.preClick(sc, pre, pt); if (res === SYS.DoClick) who = 2; }
    if (res === SYS.DontCareClick) { res = this.preClick(adv, pre, pt); if (res === SYS.DoClick) who = 3; }
    if (res === SYS.DontClick) { this.kick(); return false; }
    let target = null;
    if (sp && (who === 0 || who === 1) && this.hasHandler(sp, post)) target = sp;
    else if ((who === 0 || who === 2) && this.hasHandler(sc, post)) target = sc;
    else if ((who === 0 || who === 3) && this.hasHandler(adv, post)) target = adv;
    if (!target) { this.sendIdle(); this.kick(); return false; }
    this.post(target, post, { __pos: [pt] });
    this.cursorVisible = false; this.idleArmed = true; this.updateCursor();
    this.kick();
    return true;
  }

  sendIdle() { if (this.cur) this.post(this.hasHandler(this.cur, 'IdleInform') ? this.cur : this.advRt, 'IdleInform', {}); }

  // para toque: um toque num sprite que só reage ao clique direito vira clique direito
  tap(x, y) {
    if (this.click(x, y, false)) return;
    if (!this.running || !this.cur || !this.cursorVisible) return;
    const sp = this.hitSprite(Math.round(x), Math.round(y));
    if (sp && this.hasHandler(sp, 'RightClicked') && !this.hasHandler(sp, 'Clicked')) this.click(x, y, true);
  }

  // botão de inventário (toque): clique direito num ponto visível do sprite que abre o inventário
  inventory() {
    if (!this.running || this.busy || !this.cur || !this.cursorVisible) return false;
    for (const sp of this.cur.sprites) {
      if (!this.hasHandler(sp, 'RightClicked')) continue;
      for (const ch of this.vch.values()) {
      if (ch.scen !== this.cur || ch.state !== 'playing' || !ch.cur || ch.cur.sp !== sp) continue;
      const { v } = ch.cur, sd = sp.data;
      for (let l = 0; l < v.layers.length; l++) {
        const f = v.layers[l][v.map[l][Math.min(ch.t, v.map[l].length - 1)]];
        if (!f || f[2] < 0) continue;
        const a = sd.atlas[f[2]];
        for (let yy = a[4] >> 1, k = 0; k < 2; k++, yy = a[4] >> 2)
          for (let xx = 2; xx < a[3]; xx += 4) {
            const x = f[0] + xx, y = f[1] + yy;
            if (this.channelHit(ch, x, y) && this.hitSprite(x, y) === sp) return this.click(x, y, true);
          }
      }
      }
    }
    return false;
  }

  key(code) {
    if (!this.running || !this.cur) return;
    const t = this.hasHandler(this.cur, 'KeyInputInform') ? this.cur : this.advRt;
    this.post(t, 'KeyInputInform', { Key: code, __pos: [code] });
    this.kick();
  }

  hover(x, y) {
    if (!this.running || !this.cur || this.busy) return;
    if (!this.cursorVisible) { this.cv.style.cursor = 'none'; return; }
    const ec = this.effectiveCursor(Math.round(x), Math.round(y), 'PreClicked');
    this.cv.style.cursor = ec.cur === SYS.HollowPointer ? 'default' : (CURSOR_CSS[ec.cur] || 'pointer');
  }
  updateCursor() { if (!this.cursorVisible) this.cv.style.cursor = 'none'; else this.cv.style.cursor = 'default'; if (this.ui.onCursor) this.ui.onCursor(this.cursorVisible); }

  // ------------------------------------------------ salvar
  snapshot() {
    const obj = m => Object.fromEntries(m);
    const scens = {};
    for (const [k, pv] of this.persist) scens[k] = { vars: obj(pv.vars) };
    return { v: 1, when: Date.now(), cur: this.cur ? this.cur.name : this.adv.start.n, adv: obj(this.advRt.vars), scens };
  }
}

// ---------------------------------------------------------------- comandos do sistema
Engine.prototype.cmds = {
  Set(P) { return P.Value; },
  Add(P) { return num(P.Sum1) + num(P.Sum2); },
  Subtract(P) { return num(P.Diff1) - num(P.Diff2); },
  Multiply(P) { return num(P.Prod1) * num(P.Prod2); },
  Not(P) { return truthy(P.Flag) ? 0 : 1; },
  Random(P) { const a = P.BeginRange | 0, b = P.EndRange | 0; return a + Math.floor(Math.random() * (b - a + 1)); },
  Trace(P) { if (this.ui.debug) console.debug('[trace]', P.DebugString); },
  GetScenario() { return this.cur ? { T: 'scen', n: this.cur.name } : null; },

  PlayVideo(P, c) { return this.playVideo(P, c, false); },
  PlayVideoInform(P, c) { return this.playVideo(P, c, true); },
  PlayVideoNext(P, c) { return this.playVideoNext(P, c, false); },
  PlayVideoNextInform(P, c) { return this.playVideoNext(P, c, true); },
  RestartVideo(P, c) { this.defer(P, c, () => { const ch = this.chanOfVideo(P.Video, c.scen); if (ch) ch.paused = false; else { const f = this.findSpriteVideo(P.Video, c.scen); const q = f && this.chanWithVideo(P.Video, c.scen); const it = q && q.items.find(i => i.v === f.v); if (it) it.resumed = true; } }); },
  RestartVideoChannel(P, c) { this.defer(P, c, () => { const ch = this.vch.get(P.Channel); if (!ch) return; if (ch.state === 'playing') ch.paused = false; else if (ch.state === 'pending' && ch.items[0]) ch.items[0].resumed = true; }); },
  StopVideo(P, c) { this.defer(P, c, () => this.stopCh(this.chanWithVideo(P.Video, c.scen))); },
  StopVideoChannel(P, c) { this.defer(P, c, () => this.stopCh(this.vch.get(P.Channel))); },
  EndVideoLoop(P, c) { this.defer(P, c, () => { const ch = this.chanOfVideo(P.Video, c.scen); if (ch) ch.endLoop = true; else { const f = this.findSpriteVideo(P.Video, c.scen); if (f) this.endLoopOf(this.chanWithVideo(P.Video, c.scen), f.v); } }); },
  EndVideoChannelLoop(P, c) { this.defer(P, c, () => this.endLoopOf(this.vch.get(P.Channel), null)); },
  StopAllVideo(P, c) {
    for (const ch of this.vch.values()) if (ch.scen === c.scen && ch.state !== 'done') {
      const it = ch.cur; this.stopCh(ch);
      if (P.GenerateInforms && it && it.inform) this.post(it.caller, 'VideoDoneInform', { Video: it.ref, __pos: [it.ref] });
    }
  },
  LoadVideo() { }, LoadVideoInBackground() { }, LoadPartialVideo() { },

  PlayAudio(P, c) { return this.playAudio(P, c, false); },
  PlayAudioInform(P, c) { return this.playAudio(P, c, true); },
  PlayAudioNext(P, c) { return this.playAudioNext(P, c, false); },
  PlayAudioNextInform(P, c) { return this.playAudioNext(P, c, true); },
  StopAudio(P, c) { this.defer(P, c, () => { const e = this.audioEntry(P.Audio); for (const ch of this.ach.values()) if (e && ch.cur && ch.cur.url === e.url) this.stopAudioChannel(ch, false); }); },
  StopAudioChannel(P, c) { this.defer(P, c, () => this.stopAudioChannel(this.ach.get(P.Channel), false)); },
  StopAllAudio(P) { for (const ch of this.ach.values()) this.stopAudioChannel(ch, !!P.GenerateInforms); },
  EndAudioLoop(P, c) { this.defer(P, c, () => { const e = this.audioEntry(P.Audio); for (const ch of this.ach.values()) if (e && ch.cur && ch.cur.url === e.url) this.endAudioLoop(ch); }); },
  EndAudioChannelLoop(P, c) { this.defer(P, c, () => this.endAudioLoop(this.ach.get(P.Channel))); },
  SetChannelToStatic(P) { const ch = this.ach.get(P.Channel); if (ch) ch.static = true; },
  LoadAudio(P) { const e = this.audioEntry(P.Audio); if (e && this.ac) this.loadBuffer(e.url || e.f); },
  LoadAudioInBackground(P) { const e = this.audioEntry(P.Audio); if (e && this.ac) this.loadBuffer(e.url || e.f); },
  UnloadAudio(P) { const e = this.audioEntry(P.Audio); if (e && (e.url || e.f).startsWith('adv/')) this.unloadBuffer(e.f); },
  FadeOutAudio(P, c) {
    const ms = Math.max(1, P.MilliSeconds | 0), now = this.ac ? this.ac.currentTime : 0;
    const chans = [...this.ach.values()].filter(ch => ch.state !== 'done');
    for (const ch of chans) {
      ch.vol = 0;
      if (ch.gain) { ch.gain.gain.cancelScheduledValues(now); ch.gain.gain.setValueAtTime(ch.gain.gain.value, now); ch.gain.gain.linearRampToValueAtTime(0, now + ms / 1000); }
    }
    const me = c.me, gen = this.generation;
    setTimeout(() => {
      if (!this.running || gen !== this.generation) return;
      if (P.StopAfterFade) for (const ch of chans) this.stopAudioChannel(ch, false);
      this.post(me, 'FadeDoneInform', { FadeType: 0, __pos: [0] });
      this.kick();
    }, ms);
  },
  FadeInAudio(P) {
    const ms = Math.max(1, P.MilliSeconds | 0), now = this.ac ? this.ac.currentTime : 0;
    for (const ch of this.ach.values()) if (ch.state !== 'done') {
      ch.vol = 1;
      if (ch.gain) { ch.gain.gain.cancelScheduledValues(now); ch.gain.gain.setValueAtTime(ch.gain.gain.value, now); ch.gain.gain.linearRampToValueAtTime(1, now + ms / 1000); }
    }
  },
  RestoreVolume() { for (const ch of this.ach.values()) { ch.vol = 1; if (ch.gain) ch.gain.gain.value = 1; } },

  SetCursor(P, c) { this.defer(P, c, () => { const o = c.me.kind === 'adv' ? this.cur : c.me; if (o) o.cursor = P.CursorType | 0; }); },
  SetSpriteCursor(P, c) { this.defer(P, c, () => { const s = P.Value && P.Value.T === 'sprite' && c.scen && c.scen.byName.get(lc(P.Value.s)); if (s) s.cursor = P.CursorType | 0; }); },
  SetScenarioCursor(P, c) { this.defer(P, c, () => { if (c.scen) c.scen.cursor = P.CursorType | 0; }); },
  ShowCursor(P, c) {
    // "mostrar o cursor depois do vídeo X" pressupõe cursor oculto durante X; quando a cena veio de um
    // timer (sem clique), o cursor ficava visível e cliques no meio da animação duplicavam personagens
    const v = P.AfterVideoChannel ?? -1, a = P.AfterAudioChannel ?? -1;
    if (this.cursorVisible && !((v === -1 || this.vDone(v)) && (a === -1 || this.aDone(a)))) { this.cursorVisible = false; this.updateCursor(); }
    this.defer(P, c, () => {
      if (!this.cursorVisible) {
        this.cursorVisible = true; this.updateCursor();
        // como no PIXRUN: IdleInform só quando o cursor volta depois de um clique
        if (this.idleArmed) { this.idleArmed = false; this.sendIdle(); }
      }
    });
  },
  HideCursor(P, c) { this.defer(P, c, () => { this.cursorVisible = false; this.updateCursor(); }); },
  FlushProcessor() { this.deferred = []; },

  StartTimer(P, c) { const id = this.nextTimer++; this.timers.set(id, { at: this.gameTime + num(P.Seconds) * 1000, obj: c.me }); return id; },
  KillTimer(P) { this.timers.delete(P.TimerId); },

  GoToScenario(P) { if (P.NewScenario) this.pending = { name: P.NewScenario.n, unload: !!P.UnloadCurrent, cut: false }; },
  CutToScenario(P) { if (P.NewScenario) this.pending = { name: P.NewScenario.n, unload: !!P.UnloadCurrent, cut: true }; },
  LoadScenario(P) { if (P.NewScenario) this.loadScenario(P.NewScenario.n); },
  LoadScenarioInBackground(P) { if (P.NewScenario) this.loadScenario(P.NewScenario.n); },
  UnLoadScenario(P) { const rt = P.NewScenario || P.OldScenario; const s = rt && this.scens.get(lc(rt.n)); if (s && s !== this.cur) this.unloadScenario(s); },
  UnLoadAllScenarios() { for (const s of [...this.scens.values()]) if (s !== this.cur) this.unloadScenario(s); },

  SaveGame() { this.ui.save(this.snapshot()); },
  ExitGame() { this.running = false; setTimeout(() => this.ui.exit(), 0); },
  MessageBoxOK(P) { return this.ui.message(String(P.Message || ''), false).then(() => SYS.MessageBoxOK); },
  MessageBoxYesNo(P) { return this.ui.message(String(P.Message || ''), true).then(y => y ? SYS.MessageBoxYes : SYS.MessageBoxNo); },
};

window.CrunchEngine = Engine;
