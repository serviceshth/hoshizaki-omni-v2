const CACHE_NAME = 'hth-omni-v2-live-radar-ai-ocr-v2.12';
const ASSETS = [
  './',
  './index.html',
  './css/theme.css',
  './js/config.js',
  './js/official-assets.js',
  './js/sample-data.js',
  './js/api.js',
  './js/service-workflow.js',
  './js/dispatch-board.js',
  './js/job-report.js',
  './js/dept-hub.js',
  './manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request))
  );
});
