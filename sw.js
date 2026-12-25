// Eigene Dateien zuerst aus dem Cache: Das Spiel startet auch bei hängendem Netz sofort.
// Neue Versionen lädt der Browser im Hintergrund. js/fortschritt.js lädt die Seite danach im Hangar neu.
const PREFIX = 'querschlaeger-';
const CACHE = PREFIX + 'v0.27.0'; // gleich wie version.txt
const FILES = ['./', 'index.html', 'js/sprache.js', 'js/laden.js', 'js/grundlagen.js', 'js/spielstand.js', 'js/ton.js', 'js/flug.js', 'js/aktualisieren.js', 'js/kulisse.js', 'js/figuren.js', 'js/zeichnen.js', 'js/ablauf.js', 'js/hangar.js', 'js/fortschritt.js', 'js/kreide-regeln.js', 'js/kreide-bild.js', 'js/kreide.js', 'js/start.js', 'tg-diag.js', 'lang/de.json', 'lang/en.json', 'manifest.json', 'manifest-en.json', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/chakra-petch-latin-500-normal.woff2', 'fonts/chakra-petch-latin-700-normal.woff2', 'fonts/qs-kreide-700.woff2'];
self.addEventListener('install', e => {
  // cache: 'reload' umgeht den Browser-Cache, damit keine alte Datei in den neuen Cache gelangt
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).catch(err => {
    if (e.request.mode === 'navigate') return c.match('index.html');
    throw err;
  }))));
});
