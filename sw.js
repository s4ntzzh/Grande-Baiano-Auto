
const CACHE = 'gba-v7';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('gba-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const pagina = e.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (pagina) {
    e.respondWith(
      fetch(new Request(e.request, {cache: 'no-cache'})).then(res => {
        if (!res.ok || url.origin !== self.location.origin) return res;
        return caches.open(CACHE).then(c => c.put(e.request, res.clone()))
          .then(() => res)
          .catch(erro => {console.error('Falha ao atualizar cache da página:',erro);return res});
      }).catch(erro => {
        console.warn('Sem conexão; usando a página em cache:',erro);
        return caches.open(CACHE).then(c => c.match(e.request).then(res => {
          if (res) return res;
          if (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) return c.match('./index.html');
          return Response.error();
        }));
      })
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(c => c.match(e.request).then(res => {
      if (res) return res;
      return fetch(e.request).then(resposta => {
        if (resposta.ok || resposta.type === 'opaque') {
          return c.put(e.request, resposta.clone()).then(() => resposta)
            .catch(erro => {console.error('Falha ao armazenar recurso em cache:',erro);return resposta});
        }
        return resposta;
      });
    }))
  );
});
