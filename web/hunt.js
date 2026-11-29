// Caça ao Cérebro do Brian: modo extra liberado depois de zerar o jogo.
// O jogador anda livre pela casa (portas e botão Saídas) e tem 5 minutos para achar 10 potes com o cérebro do Brian,
// sorteados entre os esconderijos abaixo. Os monstros e os scripts de clique do jogo ficam desligados neste modo.
(() => {
  const GOAL = 10, LIMIT = 5 * 60 * 1000, FAST = 2 * 60 * 1000, START = 'Hall 2';
  const JW = 26, JH = 41;   // tamanho do pote na tela (coordenadas 640x480); o ponto do esconderijo é a base do pote
  // esconderijos: [sala, x, y]
  const SPOTS = [
    ['Ante Room', 300, 400], ['Ante Room', 575, 218],
    ['Bathroom', 25, 278], ['Bathroom', 560, 168], ['Bathroom', 520, 412],
    ['Bedroom', 30, 262], ['Bedroom', 345, 335], ['Bedroom', 180, 408],
    ['Bedroom 1 Closet', 410, 115], ['Bedroom 1 Closet', 290, 258],
    ['Bedroom 2', 172, 302], ['Bedroom 2', 105, 188], ['Bedroom 2', 480, 392],
    ['Bedroom 2 Closet', 200, 92], ['Bedroom 2 Closet', 110, 405], ['Bedroom 2 Closet', 25, 212],
    ['Dining Room', 112, 262], ['Dining Room', 530, 60], ['Dining Room', 210, 410],
    ['Foyer', 85, 168], ['Foyer', 370, 158], ['Foyer', 612, 410],
    ['Furnace', 185, 378], ['Furnace', 462, 258], ['Furnace', 440, 385],
    ['Game Room', 185, 212], ['Game Room', 447, 72], ['Game Room', 530, 410],
    ['Green House', 245, 322], ['Green House', 600, 292], ['Green House', 35, 405],
    ['Hall 1', 232, 248], ['Hall 1', 125, 72], ['Hall 1', 40, 330],
    ['Hall 2', 35, 338], ['Hall 2', 560, 158], ['Hall 2', 420, 412],
    ['Hall 3', 235, 316], ['Hall 3', 95, 195], ['Hall 3', 610, 360],
    ['Hall Closet', 60, 295], ['Hall Closet', 250, 92], ['Hall Closet', 150, 410],
    ['Kitchen', 408, 112], ['Kitchen', 95, 298], ['Kitchen', 560, 412],
    ['Lab', 440, 218], ['Lab', 90, 395], ['Lab', 120, 245],
    ['Lab Closet', 60, 168], ['Lab Closet', 100, 46], ['Lab Closet', 470, 410],
    ['Laundry', 215, 117], ['Laundry', 140, 332], ['Laundry', 290, 215],
    ['Library', 355, 333], ['Library', 480, 58], ['Library', 560, 308],
    ['Pool', 100, 192], ['Pool', 295, 360], ['Pool', 35, 345],
    ['Trophy Room', 310, 288], ['Trophy Room', 345, 110], ['Trophy Room', 250, 358],
  ];
  // mapa da casa (as mesmas ligações das portas do jogo)
  const EDGES = [['Ante Room', 'Hall 2'], ['Ante Room', 'Foyer'], ['Bathroom', 'Bedroom 2'], ['Bathroom', 'Pool'], ['Bathroom', 'Trophy Room'],
    ['Bedroom 1 Closet', 'Hall 3'], ['Bedroom 2 Closet', 'Library'], ['Bedroom 2 Closet', 'Bedroom 2'], ['Bedroom 2', 'Hall 3'], ['Bedroom', 'Hall 2'],
    ['Bedroom', 'Pool'], ['Dining Room', 'Hall 2'], ['Dining Room', 'Kitchen'], ['Dining Room', 'Green House'], ['Furnace', 'Game Room'],
    ['Furnace', 'Trophy Room'], ['Game Room', 'Kitchen'], ['Pool', 'Green House'], ['Hall 1', 'Lab Closet'], ['Hall 1', 'Laundry'], ['Hall 1', 'Hall 2'],
    ['Hall 2', 'Hall Closet'], ['Hall 2', 'Hall 3'], ['Hall 3', 'Trophy Room'], ['Lab Closet', 'Lab']];
  const NEXT = {};
  EDGES.forEach(([a, b]) => { (NEXT[a] = NEXT[a] || []).push(b); (NEXT[b] = NEXT[b] || []).push(a); });
  // portas clicáveis de cada sala (sprite do jogo -> sala de destino)
  const DOORS = {
    'Ante Room': { 'Off Screen': 'Hall 2', doorway: 'Foyer' },
    'Bedroom 2 Closet': { Passage: 'Library', doorway: 'Bedroom 2' },
    'Bedroom 2': { DoorCloset: 'Bedroom 2 Closet', 'Door - Hall': 'Hall 3', DoorBathroom: 'Bathroom' },
    'Bedroom': { 'Hall Door': 'Hall 2', 'Pool Door': 'Pool' },
    'Dining Room': { DoorHall: 'Hall 2', KitchenDoor: 'Kitchen' },
    'Game Room': { mouseHole: 'Kitchen' },
    'Hall 1': { '1st Door': 'Lab Closet', '2nd Door': 'Laundry', stairway: 'Hall 2' },
    'Hall 2': { Door2: 'Hall Closet', stairs: 'Hall 1', Door3: 'Ante Room', doorway: 'Bedroom', upstairs: 'Hall 3', DoorDining: 'Dining Room' },
    'Hall 3': { stairs: 'Hall 2', Door2: 'Trophy Room', Door1: 'Bedroom 1 Closet', Door3: 'Bedroom 2' },
    'Pool': { doorway: 'Bedroom' },
    'Trophy Room': { 'Tiger Head': 'Furnace', doorway: 'Hall 3' },
  };
  const NAMES_PT = { 'Ante Room': 'Antessala', 'Bathroom': 'Banheiro', 'Bedroom 1 Closet': 'Closet do Quarto 1', 'Bedroom 2 Closet': 'Closet do Quarto 2',
    'Bedroom 2': 'Quarto 2', 'Bedroom': 'Quarto', 'Dining Room': 'Sala de Jantar', 'Foyer': 'Saguão', 'Furnace': 'Sala da Caldeira', 'Game Room': 'Sala de Jogos',
    'Green House': 'Estufa', 'Hall 1': 'Corredor 1', 'Hall 2': 'Corredor 2', 'Hall 3': 'Corredor 3', 'Hall Closet': 'Armário do Corredor', 'Kitchen': 'Cozinha',
    'Lab Closet': 'Armário do Laboratório', 'Lab': 'Laboratório', 'Laundry': 'Lavanderia', 'Library': 'Biblioteca', 'Pool': 'Piscina', 'Trophy Room': 'Sala de Troféus' };
  const NAMES_NL = { 'Ante Room': 'Voorkamer', 'Bathroom': 'Badkamer', 'Bedroom 1 Closet': 'Kast van slaapkamer 1', 'Bedroom 2 Closet': 'Kast van slaapkamer 2',
    'Bedroom 2': 'Slaapkamer 2', 'Bedroom': 'Slaapkamer', 'Dining Room': 'Eetkamer', 'Foyer': 'Hal', 'Furnace': 'Stookruimte', 'Game Room': 'Speelkamer',
    'Green House': 'Kas', 'Hall 1': 'Gang 1', 'Hall 2': 'Gang 2', 'Hall 3': 'Gang 3', 'Hall Closet': 'Gangkast', 'Kitchen': 'Keuken',
    'Lab Closet': 'Laboratoriumkast', 'Lab': 'Laboratorium', 'Laundry': 'Wasruimte', 'Library': 'Bibliotheek', 'Pool': 'Zwembad', 'Trophy Room': 'Trofeeënkamer' };
  const NAMES_EN = { 'Bedroom 1 Closet': 'Bedroom 1 Closet', 'Bedroom 2 Closet': 'Bedroom 2 Closet', 'Furnace': 'Furnace Room', 'Green House': 'Greenhouse', 'Laundry': 'Laundry Room' };
  // o Brian de verdade some (ele perdeu os cérebros!) e o Wesley também: as animações de entrada dele trazem o Brian junto
  // e, sem os scripts de clique, ele ficaria parado no meio do caminho. A casa fica livre para procurar.
  const HIDE = new Set(['brian', 'brian - home', 'home position brian', 'ul - brian', 'bull eats - brian dialogue',
    'wesley', 'wesley - home', 'home position wesley', 'wesley arm', 'walk cycles', 'wes+brian', 'walk home', 'walk to foreground', 'walk back home', 'wesgetsbooks',
    // animações de entrada/saída do Wesley (vaso, ralo, chuveiro, alçapão, portas animadas)
    'poop intro', 'door entrance', 'door exit', 'toilet entrance', 'toilet exit', 'jump in toilet', 'chute entrance', 'shower head entrance',
    'tree exit', 'intro', 'trap door exit', 'entrance', 'exit']);
  // handlers do jogo que ficam desligados neste modo (cliques, castigos, timers, teclado)
  const BLOCK = new Set(['clicked', 'rightclicked', 'preclicked', 'prerightclicked', 'timerexpiredinform', 'idleinform', 'inputinform', 'keyinputinform', 'punish']);

  const TX = {
    pt: { btn: '🫙 Caça ao Cérebro', locked: '🔒 Caça ao Cérebro', lockedMsg: 'Zere o jogo para liberar a Caça ao Cérebro do Brian!',
      ask: 'Caça ao Cérebro do Brian\n\nO Brian perdeu os cérebros dele pela casa! Ache os ' + GOAL + ' potes escondidos em 5 minutos.\n\nToque nas portas ou use o botão 🚪 Saídas para andar entre os cômodos. A cada partida os potes mudam de lugar.\n\nComeçar?',
      exits: '🚪 Saídas', exitsHead: 'Ir para…', cancel: 'Cancelar', found: n => 'Cérebro encontrado! ' + n + '/' + GOAL,
      quit: 'Sair da Caça ao Cérebro? Esta partida será perdida.', winHead: 'Você achou todos!', winSub: 'Seu tempo na Caça ao Cérebro',
      loseHead: 'Tempo esgotado!', loseSub: n => 'Você achou ' + n + ' de ' + GOAL + ' cérebros. Tente de novo!',
      name: 'Seu nome (2 a 16 caracteres)', send: 'Enviar ao ranking', sending: 'Enviando…', sent: 'Tempo enviado!',
      badName: 'Use de 2 a 16 letras, números, espaço, ponto ou traço', err: 'Não foi possível enviar agora. Confira a internet e tente de novo.',
      again: 'Jogar de novo', rank: 'Ver ranking', menu: 'Menu principal', rankHead: '🫙 Ranking da Caça ao Cérebro (todos os idiomas)',
      loading: 'Carregando…', empty: 'Ainda não há tempos. Seja o primeiro!', rankErr: 'Não foi possível carregar o ranking agora.', back: 'Voltar', noSave: 'Na Caça ao Cérebro não dá para salvar' },
    en: { btn: '🫙 Brain Hunt', locked: '🔒 Brain Hunt', lockedMsg: 'Beat the game to unlock Brian\'s Brain Hunt!',
      ask: 'Brian\'s Brain Hunt\n\nBrian lost his brains all over the house! Find the ' + GOAL + ' hidden jars in 5 minutes.\n\nTap the doors or use the 🚪 Exits button to move between rooms. The jars move to new spots every game.\n\nStart?',
      exits: '🚪 Exits', exitsHead: 'Go to…', cancel: 'Cancel', found: n => 'Brain found! ' + n + '/' + GOAL,
      quit: 'Quit Brain Hunt? This run will be lost.', winHead: 'You found them all!', winSub: 'Your Brain Hunt time',
      loseHead: 'Time\'s up!', loseSub: n => 'You found ' + n + ' of ' + GOAL + ' brains. Try again!',
      name: 'Your name (2 to 16 characters)', send: 'Submit to leaderboard', sending: 'Sending…', sent: 'Time submitted!',
      badName: 'Use 2 to 16 letters, numbers, spaces, dots or dashes', err: 'Could not submit right now. Check your connection and try again.',
      again: 'Play again', rank: 'View leaderboard', menu: 'Main menu', rankHead: '🫙 Brain Hunt Leaderboard (all languages)',
      loading: 'Loading…', empty: 'No times yet. Be the first!', rankErr: 'Could not load the leaderboard right now.', back: 'Back', noSave: 'Saving is disabled in Brain Hunt' },
    nl: { btn: '🫙 Breinjacht', locked: '🔒 Breinjacht', lockedMsg: 'Speel het spel uit om de Breinjacht van Brein te ontgrendelen!',
      ask: 'De Breinjacht van Brein\n\nBrein is zijn breinen overal in het huis kwijtgeraakt! Vind de ' + GOAL + ' verstopte potten in 5 minuten.\n\nTik op de deuren of gebruik de knop 🚪 Uitgangen om van kamer naar kamer te gaan. Elk spel staan de potten op een andere plek.\n\nBeginnen?',
      exits: '🚪 Uitgangen', exitsHead: 'Ga naar…', cancel: 'Annuleren', found: n => 'Brein gevonden! ' + n + '/' + GOAL,
      quit: 'Stoppen met de Breinjacht? Dit spel gaat verloren.', winHead: 'Je hebt ze allemaal!', winSub: 'Jouw tijd in de Breinjacht',
      loseHead: 'De tijd is om!', loseSub: n => 'Je hebt ' + n + ' van de ' + GOAL + ' breinen gevonden. Probeer het opnieuw!',
      name: 'Jouw naam (2 tot 16 tekens)', send: 'Naar de ranglijst sturen', sending: 'Versturen…', sent: 'Tijd verstuurd!',
      badName: 'Gebruik 2 tot 16 letters, cijfers, spaties, punten of streepjes', err: 'Versturen lukt nu niet. Controleer je internet en probeer het opnieuw.',
      again: 'Opnieuw spelen', rank: 'Ranglijst bekijken', menu: 'Hoofdmenu', rankHead: '🫙 Ranglijst Breinjacht (alle talen)',
      loading: 'Laden…', empty: 'Nog geen tijden. Wees de eerste!', rankErr: 'De ranglijst kon nu niet geladen worden.', back: 'Terug', noSave: 'In de Breinjacht kun je niet opslaan' },
  };

  let H = null, L = TX.pt, LANG = 'pt';
  const $ = id => document.getElementById(id);
  const S = { on: false, over: false, spots: [], got: 0, ms: 0, last: 0, shown: '', sent: false, id: null, pops: [], nav: false };
  const roomName = n => LANG === 'en' ? (NAMES_EN[n] || n) : LANG === 'nl' ? (NAMES_NL[n] || n) : (NAMES_PT[n] || n);

  // ---------- visual
  const css = document.createElement('style');
  css.textContent = `
  #huntHud { position: fixed; top: max(10px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); z-index: 6; display: none;
    gap: 14px; align-items: center; padding: 6px 14px; border-radius: 12px; background: rgba(0,0,0,.6); color: #fff3cf; pointer-events: none;
    font: 700 20px/1.1 ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
  #huntHud img { height: 26px; vertical-align: middle; margin-right: 4px; }
  #huntHud .low { color: #ff6b5b; animation: huntBlink 1s steps(2) infinite; } @keyframes huntBlink { 50% { opacity: .35; } }
  #huntHud.bump .n { animation: huntBump .5s ease-out; } @keyframes huntBump { 40% { transform: scale(1.5); color: #f4c64a; } }
  #huntHud .n { display: inline-block; }
  #huntHud.side { gap: 10px; font-size: 16px; padding: 6px 10px; white-space: nowrap; } #huntHud.side img { height: 22px; }
  #huntExits, #huntExitsL { position: fixed; left: 50%; transform: translateX(-50%); bottom: max(6px, env(safe-area-inset-bottom)); z-index: 6; display: none;
    gap: 6px; flex-wrap: wrap; justify-content: center; max-width: calc(100vw - 20px); pointer-events: none; }
  #huntExits button, #huntExitsL button { pointer-events: auto; padding: 6px 11px; font-size: 13px; border-radius: 9px; border: 1px solid rgba(244,198,74,.55);
    background: rgba(0,0,0,.68); color: #fff3cf; font-weight: 600; cursor: pointer; white-space: nowrap; font-family: inherit; }
  #huntExits button:active, #huntExitsL button:active { background: rgba(244,198,74,.85); color: #241703; }
  #huntExits.side, #huntExitsL.side { transform: none; bottom: auto; top: 60px; flex-direction: column; flex-wrap: nowrap; align-items: stretch; max-width: none; }
  .side button { font-size: 14px !important; padding: 9px 12px !important; text-align: left; white-space: normal !important; }
  .side.tight { gap: 4px !important; } .side.tight button { font-size: 11px !important; padding: 5px 7px !important; }
  #huntExits.row button { font-size: 12px; padding: 5px 9px; }
  #huntExits .here { color: #f4c64a; font-weight: 700; font-size: 13px; padding: 2px 4px; text-shadow: 0 1px 2px #000; align-self: center; }
  #huntExits.row .here { background: rgba(0,0,0,.6); border-radius: 8px; padding: 5px 8px; font-size: 12px; }
  #huntGo .panel button { text-align: left; }
  #huntEnd .ttTime { margin-bottom: 8px; } #huntEnd .jars { font-size: 22px; letter-spacing: 2px; margin: 0 0 12px; }
  #huntEnd input { width: 100%; box-sizing: border-box; padding: 11px; font-size: 16px; border-radius: 10px; border: 1px solid #5a4422; background: #1d150b; color: inherit; }
  #huntRank, #huntEnd { background: #000 url(ui/menu-bg.webp) center / cover no-repeat; }`;
  document.head.appendChild(css);
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div id="huntHud"><span><img src="ui/brain.png" alt=""><span class="n" id="huntN">0/${GOAL}</span></span><span id="huntT">5:00</span></div>
    <div id="huntExits"></div><div id="huntExitsL"></div>
    <div id="huntGo" class="overlay"><div class="panel"><h1 id="huntGoHead" style="font-size:22px"></h1><div id="huntGoList"></div><button id="huntGoX" class="sec"></button></div></div>
    <div id="huntEnd" class="overlay"><div class="panel"><h1 id="huntEndHead"></h1><h2 id="huntEndSub"></h2><div class="ttTime" id="huntEndTime"></div><div class="jars" id="huntJars"></div>
      <div id="huntForm"><input type="text" id="huntName" maxlength="16" autocomplete="nickname" spellcheck="false"><button id="huntSend"></button></div>
      <button id="huntAgain" class="sec"></button><button id="huntRankBtn" class="sec"></button><button id="huntMenu" class="sec"></button></div></div>
    <div id="huntRank" class="overlay"><div class="panel"><h1 id="huntRankHead" style="font-size:22px"></h1>
      <div class="tabs"><button id="huntRankPt" class="small">🇧🇷 Português</button><button id="huntRankEn" class="small sec">🇺🇸 English</button><button id="huntRankNl" class="small sec">🇳🇱 Nederlands</button></div>
      <ol class="rankList" id="huntRankList"></ol><button id="huntRankX" class="sec"></button></div></div>`;
  while (wrap.firstChild) document.body.appendChild(wrap.firstChild);

  const jar = new Image(); jar.src = 'ui/brain.png';

  // ---------- som (sintetizado, como o das conquistas)
  let ac = null;
  function chime(final) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const notes = final ? [523, 659, 784, 1047, 1319] : [784, 1175];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * (final ? .11 : .08);
        o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02);
        g.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .5);
      });
    } catch (e) { }
  }
  function buzz() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.linearRampToValueAtTime(110, t + .6);
      g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .75);
    } catch (e) { }
  }

  // ---------- sorteio
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function pickSpots() {
    // no máximo 1 pote por sala (fica espalhado pela casa toda) e nunca no cômodo onde a partida começa
    const byRoom = {};
    SPOTS.forEach(s => { if (s[0] !== START) (byRoom[s[0]] = byRoom[s[0]] || []).push(s); });
    const rooms = shuffle(Object.keys(byRoom)).slice(0, GOAL);
    return rooms.map(r => { const s = byRoom[r][Math.floor(Math.random() * byRoom[r].length)]; return { room: s[0], x: s[1], y: s[2], got: false }; });
  }

  // ---------- ganchos no motor (instalados uma vez; só agem com S.on)
  function hook(eng) {
    const rh = eng.runHandler;
    eng.runHandler = function* (obj, name, args) {
      if (S.on && (BLOCK.has(String(name).toLowerCase()) || (obj && obj.kind === 'sprite' && HIDE.has(obj.name.toLowerCase())))) return;
      return yield* rh.call(this, obj, name, args);
    };
    // falas do Wesley e do Brian (áudios MV...) ficam mudas: eles não aparecem neste modo
    for (const k of ['PlayAudio', 'PlayAudioInform', 'PlayAudioNext', 'PlayAudioNextInform']) {
      const f = eng.cmds[k]; if (!f) continue;
      eng.cmds[k] = function (P, c) { if (S.on && P && P.Audio && /^mv/i.test(P.Audio.n || '')) return 0; return f.call(this, P, c); };
    }
    for (const k of ['GoToScenario', 'CutToScenario']) {
      const f = eng.cmds[k];
      eng.cmds[k] = function (P, c) { if (S.on) return; return f.call(this, P, c); };
    }
    const vis = eng.visibleChannels;
    // também some a animação de 'entrar pela porta' (o vídeo da porta traz o Wesley e o Brian juntos)
    eng.visibleChannels = function () { const l = vis.call(this); return S.on ? l.filter(ch => !HIDE.has(ch.cur.sp.name.toLowerCase()) && !/^(enter|entrance|walk in)$/i.test(ch.cur.v.n)) : l; };
    const draw = eng.draw;
    eng.draw = function () { draw.call(this); if (S.on && this.cur) drawJars(this); };
    const click = eng.click, tap = eng.tap, inv = eng.inventory, hover = eng.hover, key = eng.key, uc = eng.updateCursor;
    eng.click = function (x, y, right) { return S.on ? huntClick(x, y, right) : click.call(this, x, y, right); };
    eng.tap = function (x, y) { return S.on ? huntClick(x, y, false) : tap.call(this, x, y); };
    eng.inventory = function () { return S.on ? false : inv.call(this); };
    eng.hover = function (x, y) {
      if (!S.on) return hover.call(this, x, y);
      const door = doorAt(Math.round(x), Math.round(y));
      this.cv.style.cursor = door ? 'pointer' : 'default';
    };
    eng.key = function (code) { if (!S.on) return key.call(this, code); if (code === 27) H.openMenu(); };
    eng.updateCursor = function () { if (!S.on) return uc.call(this); this.cv.style.cursor = 'default'; };
  }

  function drawJars(eng) {
    const g = eng.g, room = eng.cur.name, now = performance.now();
    for (const s of S.spots) if (!s.got && s.room === room && jar.complete) g.drawImage(jar, s.x - JW / 2, s.y - JH, JW, JH);
    // brilho e pote subindo quando acha
    S.pops = S.pops.filter(p => now - p.t < 900);
    for (const p of S.pops) {
      if (p.room !== room) continue;
      const k = (now - p.t) / 900;
      g.save(); g.globalAlpha = 1 - k;
      g.fillStyle = 'rgba(255,230,120,.8)';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + k * 2, r = 8 + k * 30;
        g.beginPath(); g.arc(p.x + Math.cos(a) * r, p.y - JH / 2 + Math.sin(a) * r, 3 * (1 - k) + 1, 0, 7); g.fill();
      }
      const sc = 1 + k * .8;
      if (jar.complete) g.drawImage(jar, p.x - JW * sc / 2, p.y - JH * sc - k * 40, JW * sc, JH * sc);
      g.restore();
    }
    if (S.pops.length) requestAnimationFrame(() => { });   // o motor redesenha a cada quadro
  }

  function doorAt(x, y) {
    const eng = H.eng, d = DOORS[eng.cur && eng.cur.name]; if (!d) return null;
    // testa só as portas (o Wesley escondido ou outro objeto na frente não pode roubar o toque)
    for (const sp of eng.cur.sprites) {
      const to = d[sp.name]; if (!to) continue;
      let hit = false;
      for (const ch of eng.vch.values()) {
        if (ch.scen !== eng.cur || ch.state !== 'playing' || !ch.cur || ch.cur.sp !== sp) continue;
        const hot = ch.cur.v.hot && ch.cur.v.hot.find(h => ch.t >= h[0] && ch.t <= h[1]);
        hit = hot ? x >= hot[2] && x <= hot[4] && y >= hot[3] && y <= hot[5] : eng.channelHit(ch, x, y);
        if (hit) break;
      }
      if (!hit) { const r = sp.data.rect; hit = r[0] !== 2147483647 && x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }
      if (hit) return to;
    }
    return null;
  }
  function huntClick(x, y, right) {
    const eng = H.eng;
    if (S.over || !eng.running || !eng.cur || eng.transitioning || eng.pending) return false;
    x = Math.round(x); y = Math.round(y);
    if (right) return false;
    const room = eng.cur.name, pad = 12;
    const s = S.spots.find(s => !s.got && s.room === room && x >= s.x - JW / 2 - pad && x <= s.x + JW / 2 + pad && y >= s.y - JH - pad && y <= s.y + pad);
    if (s) { collect(s); return true; }
    const door = doorAt(x, y);
    if (door) { go(door); return true; }
    return false;
  }
  // trocar de cômodo = reiniciar o motor direto na sala nova: o script de saída da sala (que apaga a música
  // e às vezes espera animações) fica desligado neste modo, então começar limpo evita músicas somadas e salas travadas
  function go(room) {
    const eng = H.eng;
    if (!S.on || S.over || !eng.cur || eng.transitioning || eng.pending) return;
    S.room = room;
    eng.stop();
    eng.start({ v: 1, cur: room, adv: {}, scens: {} });
    exitsBar();
  }
  // saídas: na faixa preta à direita do jogo quando sobra espaço (celular deitado); em telas mais estreitas
  // dividem-se entre as duas faixas laterais; sem faixa nenhuma, ficam numa linha embaixo
  function layoutExits() {
    const R = $('huntExits'), Lc = $('huntExitsL'), hud = $('huntHud');
    if (R.style.display === 'none') { Lc.style.display = 'none'; return; }
    const btns = [...R.querySelectorAll('button'), ...Lc.querySelectorAll('button')];
    const r = $('game').getBoundingClientRect(), gutR = innerWidth - r.right, gutL = r.left;
    const mode = gutR >= 120 ? 'side' : Math.min(gutL, gutR) >= 58 ? 'split' : 'row';
    for (const el of [R, Lc]) { el.className = ''; el.removeAttribute('style'); }
    R.style.display = 'flex';
    hud.classList.toggle('side', mode === 'side'); hud.style.left = mode === 'side' ? (r.right + gutR / 2) + 'px' : '';
    if (mode === 'row') { btns.forEach(b => R.appendChild(b)); R.classList.add('row'); Lc.style.display = 'none'; return; }
    const cols = mode === 'side' ? [[R, btns, gutR]] : [[Lc, btns.slice(0, Math.ceil(btns.length / 2)), gutL], [R, btns.slice(Math.ceil(btns.length / 2)), gutR]];
    for (const [el, list, gut] of cols) {
      list.forEach(b => el.appendChild(b));
      el.classList.add('side'); if (mode === 'split') el.classList.add('tight');
      el.style.display = 'flex';
      const w = Math.min(gut - 12, 220); el.style.width = w + 'px';
      const pos = Math.max(6, (gut - w) / 2) + 'px';
      if (el === R) { el.style.right = pos; el.style.left = 'auto'; } else el.style.left = pos;
      // centralizado na altura, abaixo do placar (direita) ou do botão de menu (esquerda)
      const minTop = el === R && mode === 'side' ? hud.getBoundingClientRect().bottom + 10 : 64;
      if (minTop + el.offsetHeight > innerHeight - 6) el.classList.add('tight');
      el.style.top = Math.max(minTop, Math.min((innerHeight - el.offsetHeight) / 2, innerHeight - el.offsetHeight - 6)) + 'px';
    }
  }
  addEventListener('resize', () => setTimeout(layoutExits, 50));
  function exitsBar() {
    const bar = $('huntExits'); bar.innerHTML = ''; $('huntExitsL').innerHTML = '';
    const here = document.createElement('div'); here.className = 'here'; here.textContent = '📍 ' + roomName(S.room); bar.appendChild(here);
    (NEXT[S.room] || []).slice().sort((a, b) => roomName(a).localeCompare(roomName(b))).forEach(n => {
      const b = document.createElement('button'); b.textContent = '➜ ' + roomName(n); b.dataset.room = n;
      b.onclick = e => { e.stopPropagation(); go(n); };
      bar.appendChild(b);
    });
    layoutExits();
  }
  function collect(s) {
    s.got = true; S.got++;
    S.pops.push({ room: s.room, x: s.x, y: s.y, t: performance.now() });
    $('huntN').textContent = S.got + '/' + GOAL;
    const hud = $('huntHud'); hud.classList.remove('bump'); void hud.offsetWidth; hud.classList.add('bump');
    if (navigator.vibrate) navigator.vibrate(30);
    window.crunchAchieve && window.crunchAchieve('brain1');
    if (S.got >= GOAL) { chime(true); finish(true); } else { chime(false); H.toast(L.found(S.got)); }
  }

  // ---------- relógio (para no carregamento, no menu e com o app em segundo plano)
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(now - S.last, 250); S.last = now;
    if (!S.on || S.over) return;
    const eng = H.eng;
    if (eng.running && eng.cur && !eng.transitioning && !document.hidden && !$('menu').classList.contains('show') && !$('huntGo').classList.contains('show')) S.ms += dt;
    if (S.ms >= LIMIT) { S.ms = LIMIT; finish(false); }
    const left = LIMIT - S.ms, t = clock(left);
    if (t !== S.shown) { S.shown = t; const el = $('huntT'); el.textContent = t; el.classList.toggle('low', left < 30000); }
  }
  const clock = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // ---------- partida
  function show(on) {
    $('huntHud').style.display = on ? 'flex' : 'none'; $('huntExits').style.display = on ? 'flex' : 'none'; if (on) layoutExits(); else $('huntExitsL').style.display = 'none';
    $('mSave').style.display = on ? 'none' : ''; $('mEsc').style.display = on ? 'none' : '';
    $('invBtn').style.display = on ? 'none' : $('invBtn').style.display;
  }
  let achSaved = null;
  function muteAch(on) {
    // as conquistas do modo história (cômodos, cliques...) não contam aqui: só as da Caça
    const a = window.crunchAch; if (!a) return;
    if (on && !achSaved) { achSaved = {}; for (const k of ['scene', 'clicked', 'items', 'punished', 'skipped']) { achSaved[k] = a[k]; a[k] = () => { }; } }
    if (!on && achSaved) { Object.assign(a, achSaved); achSaved = null; }
  }
  async function start() {
    H.ttReset();
    Object.assign(S, { on: true, over: false, spots: pickSpots(), got: 0, ms: 0, shown: '', sent: false, id: null, pops: [] });
    $('huntN').textContent = '0/' + GOAL; $('huntT').textContent = clock(LIMIT); $('huntT').classList.remove('low');
    ['huntEnd', 'huntRank', 'title'].forEach(id => $(id).classList.remove('show'));
    muteAch(true);
    H.stopMusic();
    await H.ready;
    document.body.classList.add('playing');
    $('menuBtn').style.display = 'block';
    show(true);
    S.room = START; exitsBar();
    H.eng.start({ v: 1, cur: START, adv: {}, scens: {} });
    if (H.ui.debug) { window.huntState = S; window.__huntEdges = NEXT; window.__SPOTS = SPOTS; window.__huntGo = go; window.__doorAt = doorAt; }
  }
  function stop() {
    if (!S.on && !achSaved) return;
    S.on = false; S.over = false; show(false); muteAch(false);
    $('huntGo').classList.remove('show');
  }
  function finish(won) {
    if (S.over) return;
    S.over = true;
    if (won) { window.crunchAchieve && window.crunchAchieve('brainall'); if (S.ms < FAST) window.crunchAchieve && window.crunchAchieve('brainfast'); }
    else buzz();
    setTimeout(() => {
      const ms = S.ms, got = S.got;
      H.eng.stop(); show(false); S.on = false; muteAch(false);
      document.body.classList.remove('playing'); $('menuBtn').style.display = 'none'; $('menu').classList.remove('show');
      S.result = { won, ms, got };
      showEnd();
    }, won ? 1300 : 900);
  }
  function showEnd() {
    const r = S.result;
    $('huntEndHead').textContent = r.won ? L.winHead : L.loseHead;
    $('huntEndSub').textContent = r.won ? L.winSub : L.loseSub(r.got);
    $('huntEndTime').textContent = r.won ? H.fmtTime(r.ms) : '';
    $('huntEndTime').style.display = r.won ? '' : 'none';
    $('huntJars').textContent = '🫙'.repeat(r.got) + '·'.repeat(GOAL - r.got);
    $('huntForm').style.display = r.won && !S.sent ? '' : 'none';
    try { $('huntName').value = localStorage.getItem('crunch.ttName') || ''; } catch (e) { }
    $('huntSend').disabled = false; $('huntSend').textContent = L.send;
    $('huntEnd').classList.add('show');
  }

  // ---------- ranking (Supabase): tabela própria, gravação só pela função enviar_cerebro
  async function send() {
    const nome = $('huntName').value.trim().replace(/\s+/g, ' ');
    if (!H.NAME_RE.test(nome)) { H.toast(L.badName); return; }
    $('huntSend').disabled = true; $('huntSend').textContent = L.sending;
    try {
      const r = await fetch(H.RANK_URL + 'rpc/enviar_cerebro', { method: 'POST',
        headers: { apikey: H.RANK_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_nome: nome, p_tempo_ms: Math.round(S.result.ms), p_lingua: LANG }) });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error((j && j.hint) || L.err);
      S.sent = true; S.id = j; window.crunchAchieve && window.crunchAchieve('rank');
      try { localStorage.setItem('crunch.ttName', nome); } catch (e) { }
      H.toast(L.sent); $('huntEnd').classList.remove('show'); openRank(LANG, true);
    } catch (err) {
      $('huntSend').disabled = false; $('huntSend').textContent = L.send;
      H.toast(err && err.message && err.message !== 'Failed to fetch' ? err.message : L.err);
    }
  }
  let rankFromEnd = false, rankReq = 0;
  async function loadRank(lang) {
    const my = ++rankReq;
    $('huntRankPt').classList.toggle('sec', lang !== 'pt'); $('huntRankEn').classList.toggle('sec', lang !== 'en'); $('huntRankNl').classList.toggle('sec', lang !== 'nl');
    const list = $('huntRankList'); list.innerHTML = '<li class="rankMsg">' + L.loading + '</li>';
    try {
      const r = await fetch(H.RANK_URL + 'ranking_cerebro?select=id,nome,tempo_ms,lingua&order=tempo_ms.asc,id.asc&limit=50', { headers: { apikey: H.RANK_KEY } });
      if (!r.ok) throw 0;
      const rows = await r.json(); if (my !== rankReq) return;
      list.innerHTML = '';
      if (!rows.length) { list.innerHTML = '<li class="rankMsg">' + L.empty + '</li>'; return; }
      rows.forEach((x, i) => {
        const li = document.createElement('li'); if (x.id === S.id) li.className = 'me';
        [['pos', (i + 1) + '.'], ['nm', x.nome], ['tm', H.fmtTime(x.tempo_ms)]].forEach(([c, t]) => { const sp = document.createElement('span'); sp.className = c; sp.textContent = t; li.appendChild(sp); });
        if (window.crunchFlag) li.insertBefore(crunchFlag(x.lingua), li.children[1]);
        list.appendChild(li);
      });
      const me = list.querySelector('.me'); if (me) me.scrollIntoView({ block: 'nearest' });
    } catch (e) { if (my === rankReq) list.innerHTML = '<li class="rankMsg">' + L.rankErr + '</li>'; }
  }
  function openRank(lang, fromEnd) { rankFromEnd = !!fromEnd; $('title').classList.remove('show'); $('huntRank').classList.add('show'); loadRank(lang); }

  // ---------- saídas
  function openExits() {
    const eng = H.eng; if (!S.on || S.over || !eng.cur || eng.transitioning || eng.pending) return;
    const list = $('huntGoList'); list.innerHTML = '';
    (NEXT[eng.cur.name] || []).slice().sort((a, b) => roomName(a).localeCompare(roomName(b))).forEach(n => {
      const b = document.createElement('button'); b.textContent = '➜ ' + roomName(n);
      b.onclick = () => { $('huntGo').classList.remove('show'); go(n); };
      list.appendChild(b);
    });
    $('huntGo').classList.add('show');
  }

  window.crunchHunt = {
    init(host) {
      H = host; LANG = host.LANG === 'en' || host.LANG === 'nl' ? host.LANG : 'pt'; L = TX[LANG];
      hook(host.eng);
      const save = host.ui.save;
      host.ui.save = s => { if (S.on) { host.toast(L.noSave); return; } return save.call(host.ui, s); };
      const btn = $('btnHunt');
      const label = () => { const ok = host.unlocked(); btn.textContent = ok ? L.btn : L.locked; btn.classList.toggle('locked', !ok); };
      label(); setInterval(label, 1500);
      btn.onclick = async () => {
        if (!host.unlocked()) { await host.ui.message(L.lockedMsg, false); return; }
        if (!(await host.ui.message(L.ask, true))) return;
        start();
      };
      $('huntGoHead').textContent = L.exitsHead; $('huntGoX').textContent = L.cancel; $('huntGoX').onclick = () => $('huntGo').classList.remove('show');
      $('huntName').placeholder = L.name; $('huntSend').onclick = send;
      $('huntName').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(); });
      $('huntAgain').textContent = L.again; $('huntAgain').onclick = () => { $('huntEnd').classList.remove('show'); start(); };
      $('huntRankBtn').textContent = L.rank; $('huntRankBtn').onclick = () => { $('huntEnd').classList.remove('show'); openRank(LANG, true); };
      $('huntMenu').textContent = L.menu; $('huntMenu').onclick = () => { $('huntEnd').classList.remove('show'); host.showTitle(); };
      $('huntRankHead').textContent = L.rankHead; $('huntRankX').textContent = L.back;
      $('huntRankPt').onclick = () => loadRank('pt'); $('huntRankEn').onclick = () => loadRank('en'); $('huntRankNl').onclick = () => loadRank('nl');
      $('huntRankX').onclick = () => { $('huntRank').classList.remove('show'); if (rankFromEnd) showEnd(); else $('title').classList.add('show'); };
      // atalho no ranking do Time Trial
      const rb = document.createElement('button'); rb.className = 'sec small'; rb.id = 'rankToHunt'; rb.textContent = L.rankHead;
      $('rankClose').parentNode.insertBefore(rb, $('rankClose'));
      rb.onclick = () => { $('rank').classList.remove('show'); openRank(LANG, false); };
      requestAnimationFrame(t => { S.last = t; frame(t); });
    },
    stop,
    quitMsg: () => (S.on && !S.over ? L.quit : null),
    openRank: lang => openRank(lang || LANG, false),
    get state() { return S; },
  };
})();
