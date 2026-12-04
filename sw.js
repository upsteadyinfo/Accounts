// Offline support.
// - The app's own files: fetched fresh when online (so updates arrive at once), from the device when offline.
// - The Firebase library (fixed version): kept on the device after the first download.
const CACHE = 'accounts-book-v7';
const FILES = ['./', 'index.html', 'qr.js', 'dmsans.woff', 'pdf.js', 'sync.js', 'firebase-config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
const LIB = 'https://www.gstatic.com/firebasejs/';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (req.url.startsWith(LIB)) {
    e.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const cached = () => c.match(req, { ignoreSearch: true });
    try {
      // 'no-cache' asks the server for the latest copy, so changes on GitHub show at once
      const r = await Promise.race([fetch(url.href, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
      if (r && r.ok) c.put(url.origin + url.pathname, r.clone());
      return r;
    } catch (err) { return (await cached()) || Response.error(); }
  }));
});
