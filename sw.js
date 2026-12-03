// Manoo service worker. It never touches trading traffic (WebSockets, /api, Deriv).
// Pages are fetched from the network first, so a new dashboard.html shows up at once.
const V = 'manoo-v1';
const STATIC = ['/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then((c) => c.addAll(STATIC)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then((res) => {
        // keep a copy of plain page loads only (never the login return, which has ?code=)
        if (res.ok && !u.search) { const cp = res.clone(); caches.open(V).then((c) => c.put(u.pathname, cp)); }
        return res;
      }).catch(() => caches.match(u.pathname).then((m) => m || caches.match('/dashboard.html')))
    );
    return;
  }
  if (STATIC.includes(u.pathname)) e.respondWith(caches.match(r).then((m) => m || fetch(r)));
});
