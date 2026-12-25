// Zuerst das Netz, der Cache nur offline: Updates kommen beim nächsten Start an.
const CACHE = 'querschlaeger-v32';
const FILES = ['./', 'index.html', 'js/grundlagen.js', 'js/spielstand.js', 'js/ton.js', 'js/flug.js', 'js/aktualisieren.js', 'js/kulisse.js', 'js/zeichnen.js', 'js/ablauf.js', 'js/hangar.js', 'js/fortschritt.js', 'js/start.js', 'tg-diag.js', 'lang/de.json', 'lang/en.json', 'manifest.json', 'manifest-en.json', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/chakra-petch-latin-500-normal.woff2', 'fonts/chakra-petch-latin-700-normal.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html'))));
});
