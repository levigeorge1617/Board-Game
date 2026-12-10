// Offline support for the web version (the native apps bundle everything already).
// - Pages and data: network first, so updates arrive right away; cache as fallback.
// - Built assets, fonts, photos and icons: cache first (their names never change).
// Bump VERSION to force everyone onto a fresh cache.
const VERSION = 'ff-v4'; // v4: 110-photo pack, fresh photo list
const CORE = ['./', './index.html', './manifest.webmanifest', './photos/manifest.json', './icons/icon-192.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    // Grab the whole photo pack in the background so the game works fully offline.
    try {
      const m = await (await fetch('./photos/manifest.json')).json();
      await c.addAll(m.photos.map(p => './photos/' + p.file));
    } catch { /* photos will be cached as they're played */ }
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const fresh = req.mode === 'navigate' || /\.(json|webmanifest|html)$/.test(url.pathname) || url.pathname.endsWith('/');
  e.respondWith(fresh ? networkFirst(req) : cacheFirst(req));
});

async function networkFirst(req) {
  const c = await caches.open(VERSION);
  try {
    // Revalidate with the server (skip the 10-minute browser cache), so new photos show up right away.
    const res = await fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' }));
    if (res.ok) c.put(req, res.clone());
    return res;
  } catch {
    return (await c.match(req, { ignoreSearch: true })) || (await c.match('./index.html')) || Response.error();
  }
}

async function cacheFirst(req) {
  const c = await caches.open(VERSION);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}
