
const CACHE = 'gba-v6';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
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
      fetch(e.request).then(res => {
        if (!res.ok || url.origin !== self.location.origin) return res;
        return caches.open(CACHE).then(c => c.put(e.request, res.clone()).then(() => res));
      }).catch(() => caches.open(CACHE).then(c => c.match(e.request).then(res => {
        if (res) return res;
        if (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) return c.match('./index.html');
        return Response.error();
      })))
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(c => c.match(e.request)).then(res => res || fetch(e.request))
  );
});
