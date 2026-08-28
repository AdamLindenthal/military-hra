const BUILD_ID = 'dev';
const CACHE_PREFIX = 'feline-patrol-';
const CACHE_NAME = `${CACHE_PREFIX}${BUILD_ID}`;

/* BUILD:PRECACHE:START */
const PRECACHE_URLS = [
  './index.html',
  './styles.css',
  './game.js',
  './manifest.webmanifest',
  './assets/range.webp',
  './assets/units.webp',
  './assets/tank.webp',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];
/* BUILD:PRECACHE:END */

async function cacheResponse(request, response) {
  if (!response || !response.ok || response.type === 'opaque') return;
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response.clone());
}

async function networkFirstNavigation(event) {
  try {
    const response = await fetch(event.request);
    event.waitUntil(cacheResponse('./index.html', response));
    return response;
  } catch {
    const cached = await caches.match('./index.html');
    return cached || new Response('Kočičí hlídka je nyní nedostupná.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function cacheFirst(request, event) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  event.waitUntil(cacheResponse(request, response));
  return response;
}

async function deleteOldGameCaches() {
  const keys = await caches.keys();
  await Promise.all(keys
    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
    .map(key => caches.delete(key)));
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(deleteOldGameCaches().then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') event.respondWith(networkFirstNavigation(event));
  else event.respondWith(cacheFirst(event.request, event));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
