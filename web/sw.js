// Cache para jogar mais rápido nas próximas vezes (e funcionar com internet ruim).
// Troque VERSAO quando publicar dados novos.
const VERSAO = 'crunch-8';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/data(-en|-nl)?\//.test(u.pathname) || u.pathname.includes('/ui/')) {
    // dados do jogo: do cache primeiro
    e.respondWith(caches.open(VERSAO).then(c => c.match(e.request).then(r => r || fetch(e.request).then(resp => {
      if (resp.ok) c.put(e.request, resp.clone()).catch(() => {});
      return resp;
    }))));
  } else {
    // página e código: da rede primeiro, cache se estiver offline
    e.respondWith(fetch(e.request).then(resp => {
      if (resp.ok) { const cl = resp.clone(); caches.open(VERSAO).then(c => c.put(e.request, cl)).catch(() => {}); }
      return resp;
    }).catch(() => caches.match(e.request)));
  }
});
