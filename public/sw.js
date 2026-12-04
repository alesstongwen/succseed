// Bumping this name makes every device drop its old cache on the next visit.
const CACHE = 'succseed-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
);

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache HTML navigation requests — always fetch fresh so auth state,
  // redirects, and the magic-link hash fragment are never served from cache.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/index.html')));
    return;
  }

  // Cache-first for static assets (JS, CSS, images, fonts)
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request);
      if (cached) return cached;
      const res = await fetch(e.request);
      // Only cache real assets. Vercel answers a missing path (e.g. a JS file from a
      // previous deploy) with index.html and a 200; caching that would serve HTML in
      // place of the script and leave the app blank until the cache is cleared.
      const type = res.headers.get('content-type') || '';
      if (res.ok && !type.includes('text/html')) cache.put(e.request, res.clone());
      return res;
    })
  );
});
