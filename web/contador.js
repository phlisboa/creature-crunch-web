// Contador anônimo de jogadores (Criatura Crunch).
// Guarda só: um número aleatório deste navegador, quanto tempo a página do jogo ficou em uso,
// o modo escolhido, o idioma e se é celular ou PC. Nada de nome, IP, cookies ou anúncios.
// Desligado se o navegador pedir "Do Not Track"/GPC ou se a pessoa clicar em "não me contar" em /estatisticas.
(function () {
  'use strict';
  function lingua() { try { var l = localStorage.getItem('crunch.lang'); return (l === 'en' || l === 'nl') ? l : 'pt'; } catch (e) { return 'pt'; } }
  // link curto "Privacidade" no rodapé do menu
  function link() {
    var c = document.getElementById('credit');
    if (!c || document.getElementById('creditPriv')) return;
    var l = lingua(), a = document.createElement('a');
    a.id = 'creditPriv'; a.href = '/estatisticas#privacidade'; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = l === 'pt' ? 'Privacidade' : l === 'nl' ? 'Privacy' : 'Privacy';
    a.title = l === 'pt' ? 'Contagem anônima de jogadores, sem dados pessoais' : l === 'nl' ? 'Anonieme spelertelling, geen persoonsgegevens' : 'Anonymous player count, no personal data';
    c.appendChild(document.createTextNode(' · ')); c.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', link); else link();

  try {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return;
    if (localStorage.getItem('crunch.semContagem') === '1') return;
  } catch (e) { }
  var URL = 'https://vxzdsbzntultmefgwtov.supabase.co/rest/v1/rpc/registrar_sessao';
  var KEY = 'sb_publishable_BP09_OLwN8-ef6JBREcLcg_zbvUkZiy'; // chave pública (a mesma do ranking)
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  var jogador;
  try {
    jogador = localStorage.getItem('crunch.jogadorId');
    if (!/^[0-9a-f-]{36}$/.test(jogador || '')) { jogador = uuid(); localStorage.setItem('crunch.jogadorId', jogador); }
  } catch (e) { jogador = uuid(); }
  var sessao = uuid(), seg = 0, modo = 'menu', enviado = -1, sujo = false;
  var agora = function () { return Date.now(); };
  var ultimo = agora(), ultimoToque = agora();
  var aparelho = (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'cel' : 'pc';

  // conta o tempo só com a aba visível e com alguém mexendo nos últimos 5 minutos
  function somar() {
    var n = agora(), d = Math.min(n - ultimo, 15000);
    if (!document.hidden && n - ultimoToque < 300000) seg += d / 1000;
    ultimo = n;
  }
  function enviar() {
    somar();
    var s = Math.round(seg);
    if (s < 10 || (s === enviado && !sujo)) return; // menos de 10 s não conta como visita
    enviado = s; sujo = false;
    try {
      fetch(URL, { method: 'POST', keepalive: true,
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_sessao: sessao, p_jogador: jogador, p_segundos: s, p_modo: modo, p_lingua: lingua(), p_aparelho: aparelho })
      }).catch(function () { });
    } catch (e) { }
  }
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) {
    addEventListener(ev, function () { somar(); ultimoToque = agora(); }, { capture: true, passive: true });
  });
  // qual modo a pessoa escolheu no menu (não mexe nos botões, só observa)
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#btnNew,#btnCont,#btnTT,#btnHunt');
    if (!b) return;
    modo = b.id === 'btnTT' ? 'tt' : b.id === 'btnHunt' ? 'caca' : 'historia';
    sujo = true; setTimeout(enviar, 1500);
  }, true);
  setInterval(somar, 5000);
  setInterval(enviar, 60000);
  setTimeout(enviar, 12000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) enviar(); else { ultimo = agora(); ultimoToque = agora(); } });
  addEventListener('pagehide', enviar);

})();
