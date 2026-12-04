// Host check: minimal service worker. Caches the page's own files so a reload works offline.
const CACHE = 'hostcheck-v1';
const FILES = ['./', './index.html', './probe.js', './probe-data.json', './probe-font.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });
