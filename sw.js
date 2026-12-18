/* Entregas e Combustível: funciona sem internet e se atualiza sozinho.
   - O app (index.html): tenta a internet primeiro; se estiver sem sinal ou lenta (3 s), usa a cópia guardada.
   - Ícones e manifesto: cópia guardada, atualizada em segundo plano.
   - Fontes do Google: guardadas na primeira vez para funcionar sem internet.
   Para publicar uma nova versão, troque os arquivos no GitHub e aumente o número de CACHE abaixo. */
const CACHE = 'entregas-v7';
const FONTS = 'entregas-fonts-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const INDEX = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.indexOf('entregas-') === 0 && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function openApp(req) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done) { done = true; resolve(r); } };
    const timer = setTimeout(() => { caches.match(INDEX).then((r) => { if (r) finish(r); }); }, 3000);
    fetch(INDEX, { cache: 'no-cache' }).then((res) => {
      clearTimeout(timer);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(INDEX, copy));
        finish(res);
      } else {
        caches.match(INDEX).then((r) => finish(r || res));
      }
    }).catch(() => {
      clearTimeout(timer);
      caches.match(INDEX).then((r) => finish(r || Response.error()));
    });
  });
}

function staleWhileRevalidate(req, cacheName) {
  return caches.open(cacheName).then((c) =>
    c.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
        return res;
      }).catch(() => hit || Response.error());
      return hit || net;
    })
  );
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    e.respondWith(openApp(req));
  } else if (url.origin === self.location.origin) {
    e.respondWith(staleWhileRevalidate(req, CACHE));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(staleWhileRevalidate(req, FONTS));
  }
});
