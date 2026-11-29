// Jukebox: trilha sonora oficial (1996). Lista em ui/music/tracks.json: [{"f": "arquivo.mp3", "t": "Título", "d": segundos}]
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #jbox { background: #000 url(ui/menu-bg.webp) center / cover no-repeat; }
  #jbox .panel { max-width: 560px; width: calc(100vw - 24px); background: rgba(18, 12, 6, .94); text-align: left; }
  #jbNow { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; background: #1d150b; border: 1px solid #3a2c17; margin-bottom: 10px; }
  #jbDisc { width: 54px; height: 54px; border-radius: 50%; flex: none; background: radial-gradient(circle, #e8b53a 0 14%, #111 15% 18%, #2a2a2a 19% 100%);
    box-shadow: inset 0 0 0 3px #3a3a3a, inset 0 0 0 9px #222, inset 0 0 0 10px #444; }
  #jbDisc.spin { animation: jbSpin 2.4s linear infinite; } @keyframes jbSpin { to { transform: rotate(360deg); } }
  #jbCover { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; flex: none; cursor: zoom-in; }
  #jbTitle { font-size: 16px; font-weight: 600; } #jbTime { font-size: 12px; opacity: .7; }
  #jbBar { height: 6px; border-radius: 3px; background: #3a2c17; margin-top: 6px; cursor: pointer; } #jbBar i { display: block; height: 100%; width: 0; background: var(--accent); border-radius: 3px; }
  #jbCtl { display: flex; gap: 8px; margin-bottom: 10px; } #jbCtl button { margin: 0; flex: 1; font-size: 20px; padding: 8px; }
  #jbList { list-style: none; margin: 0; padding: 0; max-height: 42vh; overflow-y: auto; border-radius: 10px; border: 1px solid #3a2c17; }
  #jbList li { display: flex; gap: 10px; padding: 9px 12px; cursor: pointer; border-bottom: 1px solid #2a1f10; font-size: 15px; }
  #jbList li:hover { background: #241a0c; } #jbList li.on { background: #3a2c17; color: var(--accent); font-weight: 600; }
  #jbList li .n { opacity: .55; width: 24px; text-align: right; flex: none; } #jbList li .t { flex: 1; } #jbList li .d { opacity: .55; font-size: 13px; }
  #jbList li.heard .t::after { content: ' ✓'; color: #8bd17c; font-size: 12px; }
  .jbMsg { padding: 12px; opacity: .75; }`;
  document.head.appendChild(css);
  const ov = document.createElement('div'); ov.id = 'jbox'; ov.className = 'overlay';
  ov.innerHTML = `<div class="panel"><h1 id="jbHead"></h1><h2 id="jbSub"></h2>
    <div id="jbNow"><img id="jbCover" src="ui/music/cover.jpg" alt="" onerror="this.style.display='none'"><div id="jbDisc"></div><div style="flex:1;min-width:0"><div id="jbTitle">—</div><div id="jbTime">0:00</div><div id="jbBar"><i></i></div></div></div>
    <div id="jbCtl"><button id="jbPrev" class="sec">⏮</button><button id="jbPlay">▶</button><button id="jbNext" class="sec">⏭</button><button id="jbShuf" class="sec">🔀</button></div>
    <ul id="jbList"></ul><button id="jbClose" class="sec"></button></div>`;
  document.body.appendChild(ov);
  const $ = id => document.getElementById(id);
  const au = new Audio(); au.preload = 'none';
  let tracks = null, cur = -1, shuffle = false, onClose = null;
  const HKEY = 'crunch.jbHeard';
  let heard; try { heard = JSON.parse(localStorage.getItem(HKEY)) || []; } catch (e) { heard = []; }
  const L = () => window.CRUNCH_LANG === 'en';
  const NL = () => window.CRUNCH_LANG === 'nl';
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function markHeard(i) {
    const f = tracks[i].f; if (heard.includes(f)) return;
    heard.push(f); try { localStorage.setItem(HKEY, JSON.stringify(heard)); } catch (e) { }
    const li = $('jbList').children[i]; if (li) li.classList.add('heard');
    if (tracks.every(t => heard.includes(t.f)) && window.crunchAchieve) window.crunchAchieve('dj');
  }
  function play(i) {
    if (!tracks || !tracks.length) return;
    cur = (i + tracks.length) % tracks.length;
    au.src = 'ui/music/' + encodeURIComponent(tracks[cur].f); au.play().catch(() => { });
    [...$('jbList').children].forEach((li, k) => li.classList.toggle('on', k === cur));
    $('jbTitle').textContent = tracks[cur].t;
    const li = $('jbList').children[cur]; if (li) li.scrollIntoView({ block: 'nearest' });
  }
  function next() { play(shuffle ? Math.floor(Math.random() * tracks.length) : cur + 1); }
  au.addEventListener('play', () => { $('jbDisc').classList.add('spin'); $('jbPlay').textContent = '⏸'; });
  au.addEventListener('pause', () => { $('jbDisc').classList.remove('spin'); $('jbPlay').textContent = '▶'; });
  au.addEventListener('timeupdate', () => {
    const d = au.duration || (tracks && tracks[cur] && tracks[cur].d) || 0;
    $('jbTime').textContent = fmt(au.currentTime) + ' / ' + fmt(d);
    $('jbBar').firstChild.style.width = d ? (100 * au.currentTime / d) + '%' : '0';
    // conta como ouvida depois de 30 s (ou perto do fim nas faixas curtas)
    if (cur >= 0 && (au.currentTime > 30 || (d && au.currentTime > d * 0.8))) markHeard(cur);
  });
  au.addEventListener('ended', next);
  $('jbBar').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); if (au.duration) au.currentTime = au.duration * (e.clientX - r.left) / r.width; };
  $('jbPlay').onclick = () => { if (cur < 0) play(0); else if (au.paused) au.play().catch(() => { }); else au.pause(); };
  $('jbPrev').onclick = () => play(au.currentTime > 3 ? cur : cur - 1);
  $('jbNext').onclick = next;
  $('jbShuf').onclick = () => { shuffle = !shuffle; $('jbShuf').classList.toggle('sec', !shuffle); };
  $('jbCover').onclick = () => { const b = document.getElementById('galBox'); if (!b) return; b.querySelector('img').src = 'ui/music/cover.jpg'; b.querySelector('div').textContent = 'Creature Crunch – Original Soundtrack (1996)'; b.classList.add('show'); };
  $('jbClose').onclick = () => { au.pause(); ov.classList.remove('show'); if (onClose) onClose(); };
  async function load() {
    if (tracks) return;
    try { tracks = await (await fetch('ui/music/tracks.json', { cache: 'no-cache' })).json(); } catch (e) { tracks = []; }
    const ul = $('jbList'); ul.innerHTML = '';
    if (!tracks.length) { ul.innerHTML = '<li class="jbMsg">' + (L() ? 'No tracks found.' : NL() ? 'Geen nummers gevonden.' : 'Nenhuma faixa encontrada.') + '</li>'; return; }
    tracks.forEach((t, i) => {
      const li = document.createElement('li'); if (heard.includes(t.f)) li.classList.add('heard');
      [['n', i + 1], ['t', t.t], ['d', t.d ? fmt(t.d) : '']].forEach(([c, v]) => { const s = document.createElement('span'); s.className = c; s.textContent = v; li.appendChild(s); });
      li.onclick = () => play(i); ul.appendChild(li);
    });
  }
  window.openJukebox = async close => {
    onClose = close;
    $('jbHead').textContent = '🎵 Jukebox';
    $('jbSub').textContent = L() ? 'Official soundtrack (1996), by Bill Ungerman' : NL() ? 'Officiële soundtrack (1996), van Bill Ungerman' : 'Trilha sonora oficial (1996), de Bill Ungerman';
    $('jbClose').textContent = L() ? 'Back' : NL() ? 'Terug' : 'Voltar';
    ov.classList.add('show');
    await load();
  };
})();
