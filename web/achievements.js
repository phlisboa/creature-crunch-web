// Conquistas: selo dourado animado + som ao desbloquear, tela com a lista. Progresso salvo no aparelho.
(() => {
  const KEY = 'crunch.ach1';
  const ROOMS = ['Ante Room', 'Bathroom', 'Bedroom 1 Closet', 'Bedroom 2 Closet', 'Bedroom 2', 'Bedroom', 'Dining Room', 'Foyer', 'Furnace',
    'Game Room', 'Green House', 'Hall 1', 'Hall 2', 'Hall 3', 'Hall Closet', 'Kitchen', 'Lab Closet', 'Lab', 'Laundry', 'Library', 'Pool', 'Trophy Room'];
  const ITEMS = ['ItemTP', 'ItemGlass', 'ItemCatFood', 'ItemMouseTrap', 'ItemHairBall', 'ItemKeys', 'ItemCamcorder', 'ItemCrown', 'ItemHanger', 'ItemLitterBox',
    'ItemDice', 'ItemDeadMouse', 'ItemBellBall', 'ItemRemote', 'ItemFakeMouse', 'ItemPlant', 'ItemBook', 'ItemTowel', 'ItemBurner', 'ItemWaterDish'];
  // [id, ícone, secreta, nome PT, descrição PT, nome EN, descrição EN, meta para barra de progresso]
  const LIST = [
    ['start', '🏠', 0, 'Bem-vindo ao Casarão', 'Comece um novo jogo', 'Welcome to the Mansion', 'Start a new game'],
    ['intro', '🎬', 0, 'Cinéfilo', 'Assista à abertura inteira sem pular', 'Film Buff', 'Watch the whole intro without skipping'],
    ['item1', '🩲', 0, 'Primeira coisa', 'Pegue o primeiro item', 'First Find', 'Pick up your first item'],
    ['rooms', '🗺', 0, 'Turista', 'Visite todos os cômodos da casa', 'Tourist', 'Visit every room in the house', ROOMS.length],
    ['items', '🎒', 0, 'Colecionador', 'Pegue os 20 itens do jogo', 'Collector', 'Pick up all 20 items', ITEMS.length],
    ['hanger', '🪝', 0, 'Cabide salvador', 'Pegue o cabide no banheiro', 'Hanger Hero', 'Grab the hanger in the bathroom'],
    ['mouse', '🐭', 0, 'Que nojo!', 'Pegue o rato morto', 'Gross!', 'Pick up the dead mouse'],
    ['crown', '👑', 0, 'Rei do Casarão', 'Pegue a coroa', 'King of the Mansion', 'Get the crown'],
    ['beat', '🧠', 0, 'Derrotou o Crunch', 'Zere o modo história', 'Crunch Defeated', 'Beat the story mode'],
    ['credits', '🎞', 0, 'Até o fim', 'Veja os créditos completos', 'Till the End', 'Watch the full credits'],
    ['pun1', '💥', 1, 'Castigado', 'Leve o primeiro castigo', 'Punished', 'Get punished for the first time'],
    ['pun10', '🥊', 1, 'Saco de pancadas', 'Leve 10 castigos', 'Punching Bag', 'Get punished 10 times', 10],
    ['angel', '😇', 1, 'Anjinho', 'Zere sem levar nenhum castigo (do começo, sem carregar save)', 'Little Angel', 'Beat the game without being punished (from the start, no loading)'],
    ['tt', '⏱', 0, 'Contra o relógio', 'Termine um Time Trial', 'Against the Clock', 'Finish a Time Trial'],
    ['tt60', '⚡', 0, 'Apressado', 'Termine o Time Trial em menos de 1 hora', 'In a Hurry', 'Finish the Time Trial in under 1 hour'],
    ['tt30', '🚀', 0, 'Speedrunner', 'Termine o Time Trial em menos de 30 minutos', 'Speedrunner', 'Finish the Time Trial in under 30 minutes'],
    ['rank', '🏆', 0, 'Hall da Fama', 'Envie um tempo para o ranking', 'Hall of Fame', 'Submit a time to the leaderboard'],
    ['curious', '👆', 0, 'Curioso', 'Clique em 50 objetos diferentes', 'Curious', 'Click 50 different objects', 50],
    ['retro', '📺', 0, 'Nostálgico', 'Jogue com o visual Original (1996)', 'Nostalgic', 'Play with the Original (1996) look'],
    ['bilingual', '🌎', 0, 'Bilíngue', 'Jogue em português e em inglês', 'Bilingual', 'Play in Portuguese and in English', 2],
    ['polyglot', '🗣', 0, 'Poliglota', 'Jogue nos três idiomas: português, inglês e holandês', 'Polyglot', 'Play in all three languages: Portuguese, English and Dutch', 3],
    ['dj', '🎵', 0, 'DJ', 'Ouça todas as faixas da Jukebox', 'DJ', 'Listen to every Jukebox track'],
    ['museum', '🖼', 0, 'Museu', 'Veja tudo na Galeria', 'Museum', 'See everything in the Gallery'],
    ['brain1', '🫙', 0, 'Achei um!', 'Ache um cérebro do Brian na Caça ao Cérebro', 'Found One!', 'Find one of Brian\'s brains in Brain Hunt'],
    ['brainall', '🔦', 0, 'Caçador de Cérebros', 'Ache os 10 cérebros do Brian antes do tempo acabar', 'Brain Hunter', 'Find all 10 of Brian\'s brains before time runs out'],
    ['brainfast', '⏲', 0, 'Faro de detetive', 'Ache os 10 cérebros em menos de 2 minutos', 'Super Sleuth', 'Find all 10 brains in under 2 minutes'],
    ['plat', '💎', 0, 'Platina', 'Desbloqueie todas as outras conquistas', 'Platinum', 'Unlock every other achievement'],
  ];
  const lang = () => (window.CRUNCH_LANG === 'en' || window.CRUNCH_LANG === 'nl' ? window.CRUNCH_LANG : 'pt');

  // nomes e descrições em holandês (Monster Mix)
  const NL = {
    start: ['Welkom in het landhuis', 'Begin een nieuw spel'], intro: ['Filmfan', 'Bekijk het hele intro zonder over te slaan'],
    item1: ['Eerste vondst', 'Pak je eerste voorwerp'], rooms: ['Toerist', 'Bezoek alle kamers van het huis'],
    items: ['Verzamelaar', 'Pak alle 20 voorwerpen'], hanger: ['Redder in nood', 'Pak de kleerhanger in de badkamer'],
    mouse: ['Bah!', 'Pak de dode muis'], crown: ['Koning van het landhuis', 'Pak de kroon'],
    beat: ['Crunch verslagen', 'Speel het verhaal uit'], credits: ['Tot het einde', 'Bekijk de hele aftiteling'],
    pun1: ['Gestraft', 'Word voor het eerst gestraft'], pun10: ['Boksbal', 'Word 10 keer gestraft'],
    angel: ['Braaf engeltje', 'Speel het spel uit zonder straf (vanaf het begin, zonder save te laden)'],
    tt: ['Tegen de klok', 'Maak een Time Trial af'], tt60: ['Haastig', 'Maak de Time Trial af in minder dan 1 uur'],
    tt30: ['Speedrunner', 'Maak de Time Trial af in minder dan 30 minuten'], rank: ['Eregalerij', 'Stuur een tijd naar de ranglijst'],
    curious: ['Nieuwsgierig', 'Klik op 50 verschillende voorwerpen'], retro: ['Nostalgisch', 'Speel met het uiterlijk Origineel (1996)'],
    bilingual: ['Tweetalig', 'Speel in het Portugees en in het Engels'],
    polyglot: ['Polyglot', 'Speel in alle drie de talen: Portugees, Engels en Nederlands'],
    dj: ['DJ', 'Luister naar alle nummers van de Jukebox'], museum: ['Museum', 'Bekijk alles in de Galerij'],
    brain1: ['Eentje gevonden!', 'Vind een van de breinen van Brein in de Breinjacht'],
    brainall: ['Breinjager', 'Vind alle 10 breinen van Brein voordat de tijd om is'],
    brainfast: ['Speurneus', 'Vind alle 10 breinen in minder dan 2 minuten'], plat: ['Platina', 'Ontgrendel alle andere prestaties'],
  };
  const achTx = a => { const l = lang(); return l === 'en' ? [a[5], a[6]] : l === 'nl' ? (NL[a[0]] || [a[5], a[6]]) : [a[3], a[4]]; };
  const say = (pt, en, nl) => { const l = lang(); return l === 'en' ? en : l === 'nl' ? nl : pt; };
  let st;
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
  st.got = st.got || {}; st.sets = st.sets || {}; st.n = st.n || {};
  // idiomas já jogados contam para a Poliglota (quem já jogou PT/EN não começa do zero)
  st.sets.langs3 = [...new Set([...(st.sets.langs3 || []), ...(st.sets.langs || [])])];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };

  // ---------- visual
  const css = document.createElement('style');
  css.textContent = `
  #achPop { position: fixed; left: 50%; top: 0; transform: translate(-50%, -130%); z-index: 80; pointer-events: none;
    display: flex; align-items: center; gap: 12px; padding: 10px 18px 10px 12px; min-width: 260px; max-width: calc(100vw - 24px);
    background: linear-gradient(135deg, #3b2a08, #6b4a0c 45%, #3b2a08); border: 2px solid #f4c64a; border-radius: 14px;
    box-shadow: 0 6px 24px rgba(0,0,0,.6), 0 0 18px rgba(244,198,74,.45); overflow: hidden; color: #fff3cf; font-family: inherit; }
  #achPop.on { animation: achIn .55s cubic-bezier(.2,1.4,.4,1) forwards, achOut .5s ease-in 4s forwards; }
  @keyframes achIn { to { transform: translate(-50%, max(12px, env(safe-area-inset-top))); } }
  @keyframes achOut { from { transform: translate(-50%, max(12px, env(safe-area-inset-top))); } to { transform: translate(-50%, -130%); } }
  #achPop .ic { font-size: 30px; width: 46px; height: 46px; display: flex; align-items: center; justify-content: center; border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #ffe9a3, #e0a521 60%, #8a5d0a); box-shadow: inset 0 0 6px rgba(0,0,0,.4); flex: none; }
  #achPop.on .ic { animation: achSpin 1s ease-out .3s; }
  @keyframes achSpin { 0% { transform: rotateY(0) scale(1); } 50% { transform: rotateY(360deg) scale(1.25); } 100% { transform: rotateY(720deg) scale(1); } }
  #achPop .tx small { display: block; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #f4c64a; }
  #achPop .tx b { display: block; font-size: 17px; } #achPop .tx span { display: block; font-size: 12px; opacity: .85; }
  #achPop::after { content: ''; position: absolute; top: 0; left: -60%; width: 40%; height: 100%; transform: skewX(-20deg);
    background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent); }
  #achPop.on::after { animation: achShine 1.1s ease-in-out .5s; }
  @keyframes achShine { to { left: 130%; } }
  #achv { background: #000 url(ui/menu-bg.webp) center / cover no-repeat; }
  #achv .panel { max-width: 640px; width: calc(100vw - 24px); background: rgba(18, 12, 6, .94); text-align: left; }
  #achCount { margin-bottom: 10px; font-size: 14px; opacity: .85; }
  #achBar { height: 8px; border-radius: 4px; background: #3a2c17; margin-bottom: 12px; overflow: hidden; } #achBar i { display: block; height: 100%; background: linear-gradient(90deg, #e0a521, #ffe9a3); }
  .achList { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 8px; }
  .achRow { display: flex; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 10px; background: #1d150b; border: 1px solid #3a2c17; }
  .achRow .ic { font-size: 24px; width: 40px; height: 40px; flex: none; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #2c2112; filter: grayscale(1); opacity: .45; }
  .achRow.got { border-color: #b8891c; background: #2a1e09; } .achRow.got .ic { filter: none; opacity: 1; background: radial-gradient(circle at 35% 30%, #ffe9a3, #e0a521 60%, #8a5d0a); }
  .achRow b { display: block; font-size: 15px; } .achRow span { display: block; font-size: 12px; opacity: .75; line-height: 1.3; }
  .achRow em { font-style: normal; font-size: 11px; color: #f4c64a; }
  .achRow:not(.got) b { opacity: .7; }`;
  document.head.appendChild(css);
  const pop = document.createElement('div'); pop.id = 'achPop';
  pop.innerHTML = '<div class="ic"></div><div class="tx"><small></small><b></b><span></span></div>';
  document.body.appendChild(pop);
  const ov = document.createElement('div'); ov.id = 'achv'; ov.className = 'overlay';
  ov.innerHTML = '<div class="panel"><h1 id="achHead"></h1><div id="achCount"></div><div id="achBar"><i></i></div><div class="achList" id="achList"></div><button id="achClose" class="sec"></button></div>';
  document.body.appendChild(ov);

  // som: pequeno "plim" (sino em arpejo), feito na hora pelo navegador
  let actx = null;
  function chime() {
    try {
      if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
      if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + 0.05, out = actx.createGain(); out.gain.value = 0.22; out.connect(actx.destination);
      [[1046.5, 0], [1318.5, .09], [1568, .18], [2093, .3]].forEach(([f, d], i) => {
        for (const [mul, typ, amp] of [[1, 'triangle', 1], [2.01, 'sine', .35]]) {
          const o = actx.createOscillator(), g = actx.createGain();
          o.type = typ; o.frequency.value = f * mul; o.connect(g); g.connect(out);
          const s = t0 + d, len = i === 3 ? 1.4 : .5;
          g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(amp, s + .01); g.gain.exponentialRampToValueAtTime(.001, s + len);
          o.start(s); o.stop(s + len + .05);
        }
      });
    } catch (e) { }
  }
  const queue = []; let showing = false;
  function showNext() {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift(), t = achTx(a);
    pop.querySelector('.ic').textContent = a[1];
    pop.querySelector('small').textContent = say('Conquista desbloqueada', 'Achievement unlocked', 'Prestatie ontgrendeld');
    pop.querySelector('b').textContent = t[0];
    pop.querySelector('span').textContent = t[1];
    pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
    chime();
    setTimeout(() => { pop.classList.remove('on'); showing = false; setTimeout(showNext, 250); }, 4700);
  }

  // ---------- regras
  function unlock(id) {
    if (st.got[id]) return;
    const a = LIST.find(x => x[0] === id); if (!a) return;
    st.got[id] = Date.now(); save();
    queue.push(a); showNext();
    if (id !== 'plat' && LIST.every(x => x[0] === 'plat' || st.got[x[0]])) unlock('plat');
  }
  function addTo(set, v, goal, id) {
    const s = st.sets[set] = st.sets[set] || [];
    if (!s.includes(v)) { s.push(v); save(); }
    if (goal && s.length >= goal) unlock(id);
    return s.length;
  }
  // Bilíngue continua exigindo português e inglês, como antes; a Poliglota pede os três idiomas
  function langs() { const l = lang(); if (l !== 'nl') addTo('langs', l, 2, 'bilingual'); addTo('langs3', l, 3, 'polyglot'); }
  function bump(n, by) { st.n[n] = (st.n[n] || 0) + (by || 1); save(); return st.n[n]; }

  const api = {
    unlock,
    newGame(isTT) { unlock('start'); api.run = { fresh: true, punished: false, introSkip: false, inIntro: true }; langs(); },
    loadGame() { api.run = { fresh: false, punished: false, introSkip: true, inIntro: false }; langs(); },
    run: null,
    scene(n) {
      const r = api.run;
      if (ROOMS.includes(n)) {
        addTo('rooms', n, ROOMS.length, 'rooms');
        if (r && r.inIntro) { r.inIntro = false; if (!r.introSkip) unlock('intro'); }
      }
      if (n === 'Outro Sc.23') { unlock('beat'); if (r && r.fresh && !r.punished) unlock('angel'); }
      if (n === 'Final') unlock('credits');
    },
    skipped() { if (api.run && api.run.inIntro) api.run.introSkip = true; },
    punished() { if (api.run) api.run.punished = true; unlock('pun1'); if (bump('pun') >= 10) unlock('pun10'); },
    clicked(key) { addTo('clicks', key, 50, 'curious'); },
    items(vars) {
      let any = false;
      for (const it of ITEMS) {
        const v = vars.get(it.toLowerCase());
        if (v) { any = true; addTo('items', it, ITEMS.length, 'items'); if (it === 'ItemHanger') unlock('hanger'); if (it === 'ItemDeadMouse') unlock('mouse'); if (it === 'ItemCrown') unlock('crown'); }
      }
      if (any) unlock('item1');
    },
    ttDone(ms) { unlock('tt'); if (ms < 3600000) unlock('tt60'); if (ms < 1800000) unlock('tt30'); },
  };
  window.crunchAch = api;
  window.crunchAchieve = unlock;

  // ---------- tela
  function render() {
    const list = document.getElementById('achList'); list.innerHTML = '';
    const n = LIST.filter(a => st.got[a[0]]).length;
    document.getElementById('achHead').textContent = say('🏅 Conquistas', '🏅 Achievements', '🏅 Prestaties');
    document.getElementById('achCount').textContent = say('Desbloqueadas: ', 'Unlocked: ', 'Ontgrendeld: ') + n + ' / ' + LIST.length;
    document.getElementById('achBar').firstChild.style.width = (100 * n / LIST.length) + '%';
    document.getElementById('achClose').textContent = say('Voltar', 'Back', 'Terug');
    for (const a of LIST) {
      const got = !!st.got[a[0]], hide = a[2] && !got;
      const row = document.createElement('div'); row.className = 'achRow' + (got ? ' got' : '');
      const ic = document.createElement('div'); ic.className = 'ic'; ic.textContent = hide ? '❓' : a[1];
      const tx = document.createElement('div');
      const b = document.createElement('b'); b.textContent = hide ? '???' : achTx(a)[0];
      const s = document.createElement('span'); s.textContent = hide ? say('Conquista secreta', 'Secret achievement', 'Geheime prestatie') : achTx(a)[1];
      tx.append(b, s);
      const goal = a[7], cur = a[0] === 'rooms' ? (st.sets.rooms || []).length : a[0] === 'items' ? (st.sets.items || []).length :
        a[0] === 'curious' ? (st.sets.clicks || []).length : a[0] === 'bilingual' ? (st.sets.langs || []).length : a[0] === 'polyglot' ? (st.sets.langs3 || []).length : a[0] === 'pun10' ? (st.n.pun || 0) : 0;
      if (goal && !got && !hide) { const e = document.createElement('em'); e.textContent = Math.min(cur, goal) + ' / ' + goal; tx.appendChild(e); }
      if (got) { const e = document.createElement('em'); e.textContent = new Date(st.got[a[0]]).toLocaleDateString(say('pt-BR', 'en-US', 'nl-NL')); tx.appendChild(e); }
      row.append(ic, tx); list.appendChild(row);
    }
  }
  let onClose = null;
  document.getElementById('achClose').onclick = () => { ov.classList.remove('show'); if (onClose) onClose(); };
  window.openAchievements = close => { onClose = close; render(); ov.classList.add('show'); };
})();
