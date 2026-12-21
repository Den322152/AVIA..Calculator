const CACHE_NAME = 'avia-calc-v6.2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  './css/app.css',
  './js/core.js',
  './js/fuel.js',
  './js/wind.js',
  './js/dow.js',
  './js/temp.js',
  './js/hot.js',
  './js/brake.js',
  './js/snow.js',
  './sections/fuel.html',
  './sections/dow.html',
  './sections/wind.html',
  './sections/temp.html',
  './sections/hot.html',
  './sections/brake.html'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.action === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).catch(() => {
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return new Response('Offline resource unavailable', {
          status: 503,
          statusText: 'Offline'
        });
      });
    })
  );
});
