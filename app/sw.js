const CACHE_NAME = 'avia-calculator-v7.5-online-v4.6.3-stale-session-recovery';
const APP_ASSETS = [
  './', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png',
  './css/main.css', './css/snow-overlay.css', './css/map.css',
  './js/shared.js', './js/fuel.js', './js/wind.js', './js/dow-doi.js',
  './js/temp.js', './js/hot.js', './js/brake.js', './js/snow-overlay.js',
  './js/map-config.js', './js/map.js', './js/online.js', './js/auth-gate.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data?.action === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // Do not cache map tiles, geocoding or Supabase traffic.
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response.ok && (url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.html'))) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => {
      if (event.request.mode === 'navigate') return caches.match('./index.html');
      return new Response('Offline resource unavailable', { status: 503, statusText: 'Offline' });
    }))
  );
});
