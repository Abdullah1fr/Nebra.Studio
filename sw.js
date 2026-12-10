const CACHE_NAME = 'nabra-audio-v8';
const LOCAL = ['./','./index.html','./css/style.css','./css/pro.css','./css/ux.css','./css/ux2.css','./css/ux3.css','./js/pro.js','./js/tools.js','./js/ai.js','./js/ux.js','./js/nav.js','./js/tools-ui.js','./js/editor.js','./js/config.js','./privacy.html','./cut.html','./text.html','./pitch.html','./silence.html','./image.html','./fade.html','./js/audio-engines.js','./js/app.js','./manifest.json','./assets/icon.svg'];
const CDN = ['https://unpkg.com/lucide@0.469.0','https://cdn.jsdelivr.net/npm/mp4box@0.5.2/dist/mp4box.all.min.js','https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(async (c) => {
    await c.addAll(LOCAL);
    await Promise.all(CDN.map((u) => fetch(new Request(u, { mode: 'no-cors' })).then((r) => c.put(u, r)).catch(() => {})));
  }));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// Network-first: updates show up immediately online, cache is the offline fallback
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || /huggingface\.co|hf\.co/.test(r.url)) return;
  e.respondWith(
    fetch(r).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('./index.html')))
  );
});
