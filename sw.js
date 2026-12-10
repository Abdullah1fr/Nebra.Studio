const CACHE_NAME = 'nabra-audio-v6';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/style.css',
  './css/pro.css',
  './js/pro.js',
  './js/tools.js',
  './js/ai.js',
  './js/config.js',
  './privacy.html',
  './cut.html',
  './text.html',
  './pitch.html',
  './silence.html',
  './image.html',
  './fade.html',
  './js/audio-engines.js',
  './js/app.js',
  './manifest.json',
  './assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (/huggingface\.co|hf\.co/.test(event.request.url)) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((response) => {
        if (event.request.method === 'GET' && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
    })
  );
});
