// Legendas das falas (opcional, desligado por padrão). Textos em subs/pt.json, subs/en.json e subs/nl.json,
// com a mesma chave nas três versões: dá para ouvir em um idioma e ler em outro.
(() => {
  const KEY = 'crunch.subs', ORDER = ['off', 'pt', 'en', 'nl'];
  const NAME = {
    pt: { lbl: 'Legendas', off: 'Desligadas', pt: 'Português', en: 'Inglês', nl: 'Holandês' },
    en: { lbl: 'Subtitles', off: 'Off', pt: 'Portuguese', en: 'English', nl: 'Dutch' },
    nl: { lbl: 'Ondertitels', off: 'Uit', pt: 'Portugees', en: 'Engels', nl: 'Nederlands' },
  };
  let H = null, N = NAME.pt, mode = 'off', texts = {}, loaded = {};
  const active = new Map();   // canal de áudio -> { key, when, d, loops }
  try { const v = localStorage.getItem(KEY); if (ORDER.includes(v)) mode = v; } catch (e) { }

  const css = document.createElement('style');
  css.textContent = `
  #subsBar { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 7;
    max-width: min(92vw, 900px); padding: .25em .7em; border-radius: 8px; background: rgba(0,0,0,.72); color: #fff;
    font: 600 clamp(15px, 2.6vh, 26px)/1.3 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-align: center;
    text-shadow: 0 1px 2px #000; pointer-events: none; display: none; white-space: pre-line; }
  body.playing #subsBar.on { display: block; }`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'subsBar'; document.body.appendChild(bar);

  function load(l) {
    if (l === 'off' || loaded[l]) return;
    loaded[l] = fetch('subs/' + l + '.json').then(r => r.ok ? r.json() : {}).then(j => { texts[l] = j; }).catch(() => { texts[l] = {}; });
  }
  const label = () => N.lbl + ': ' + N[mode];
  function refreshButtons() { document.querySelectorAll('.subsBtn').forEach(b => b.textContent = label()); }
  function cycle() {
    mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
    try { localStorage.setItem(KEY, mode); } catch (e) { }
    load(mode); refreshButtons(); if (mode === 'off') bar.classList.remove('on');
  }
  function addButton(after, cls) {
    const ref = document.getElementById(after); if (!ref) return;
    const b = document.createElement('button'); b.className = cls + ' subsBtn'; b.textContent = label();
    b.onclick = cycle; ref.parentNode.insertBefore(b, ref.nextSibling);
  }

  // texto do trecho que está tocando agora (a fala mais recente vence)
  function current() {
    const tab = texts[mode]; if (!tab || !H.eng.ac) return '';
    const now = H.eng.ac.currentTime; let best = null, bestWhen = -1;
    for (const a of active.values()) {
      const segs = a.key && tab[a.key]; if (!segs) continue;
      let t = now - a.when; if (t < 0) continue;
      if (a.loops !== 1 && a.d > 0) t = t % a.d;
      for (const s of segs) if (t >= s[0] - 0.05 && t <= s[1] + 0.35 && a.when > bestWhen) { best = s[2]; bestWhen = a.when; }
    }
    return best || '';
  }
  let shown = '';
  function frame() {
    const txt = mode === 'off' || !H || !H.eng.running ? '' : current();
    if (txt !== shown) { shown = txt; bar.textContent = txt; bar.classList.toggle('on', !!txt); }
    requestAnimationFrame(frame);
  }

  window.crunchSubs = {
    init(host) {
      H = host; N = NAME[host.LANG] || NAME.pt;
      host.ui.onAudio = (id, key, when, d, loops) => active.set(id, { key, when, d, loops });
      host.ui.onAudioEnd = id => active.delete(id);
      addButton('btnVis', 'sec small'); addButton('mGfx', 'sec');
      load(mode); requestAnimationFrame(frame);
    },
    get mode() { return mode; },
  };
})();
