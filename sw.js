// Eigene Dateien zuerst aus dem Cache: Das Spiel startet auch bei hängendem Netz sofort.
// Neue Versionen lädt der Browser im Hintergrund. js/fortschritt.js lädt die Seite danach im Hangar neu.
const PREFIX = 'querschlaeger-';
const CACHE = PREFIX + 'v0.28.5'; // gleich wie version.txt
const FILES = ['./', 'index.html', 'fleet.webp', 'js/sprache.js', 'js/laden.js', 'js/grundlagen.js', 'js/spielstand.js', 'js/ton.js', 'js/flug.js', 'js/aktualisieren.js', 'js/kulisse.js', 'js/figuren.js', 'js/zeichnen.js', 'js/ablauf.js', 'js/hangar.js', 'js/fortschritt.js', 'js/kreide-regeln.js', 'js/kreide-bild.js', 'js/kreide.js', 'js/zurueck.js', 'js/start.js', 'tg-diag.js', 'tg-navigation.js', 'lang/de.json', 'lang/en.json', 'manifest.json', 'manifest-en.json', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/chakra-petch-latin-500-normal.woff2', 'fonts/chakra-petch-latin-700-normal.woff2', 'fonts/qs-kreide-700.woff2'];
// Fingerabdrücke der Dateien, erzeugt mit node tools/sw-hashes.mjs
const HASHES = {
  "./": 'b39a41ee9f2260e5',
  "index.html": 'b39a41ee9f2260e5',
  "fleet.webp": '0615eea816ef433a',
  "js/sprache.js": '307f85fa220faba6',
  "js/laden.js": '53f5fd442abbe56f',
  "js/grundlagen.js": 'ce0ab990961de8b9',
  "js/spielstand.js": 'c256ae65cdd4d7d1',
  "js/ton.js": '3c4ac1fd9d8d7ae1',
  "js/flug.js": 'a560b72679b7cb08',
  "js/aktualisieren.js": 'c018b1ef0559f1de',
  "js/kulisse.js": '431421f91300533f',
  "js/figuren.js": '1ccfac5869997972',
  "js/zeichnen.js": 'b4f8c64c76efe57f',
  "js/ablauf.js": '92ebd4ea61b46dde',
  "js/hangar.js": 'edc0972b0a7e754e',
  "js/fortschritt.js": '891714a8393b81e9',
  "js/kreide-regeln.js": '6bbf9f19a0f78531',
  "js/kreide-bild.js": '1b136de843d7bda3',
  "js/kreide.js": '2e6f66cb8585990e',
  "js/zurueck.js": 'f06fec595b07cb01',
  "js/start.js": '93cef3ef255e0375',
  "tg-diag.js": '1e51b6b6a06728d9',
  "tg-navigation.js": 'a78b05b549392512',
  "lang/de.json": '962494aa0efe0cd3',
  "lang/en.json": '451898ad30cc3a8f',
  "manifest.json": 'aacb42b812a82fb8',
  "manifest-en.json": '4a0986ca1a703593',
  "icons/icon.svg": '438f84eb1dad0beb',
  "icons/icon-192.png": '82ac90ba8db39ac2',
  "icons/icon-512.png": '46228d8d1fac8c43',
  "fonts/chakra-petch-latin-500-normal.woff2": '36ad966cb653de70',
  "fonts/chakra-petch-latin-700-normal.woff2": 'ce5095dc1cb200aa',
  "fonts/qs-kreide-700.woff2": '7d997b07d563f42f'
};

// Kurz nach einem Deploy liefert Cloudflare einzelne Dateien noch in der alten Fassung. Darum zählt nur eine Datei mit
// passendem Fingerabdruck. Passt sie nach drei Versuchen nicht, scheitert die Installation, und die bisherige Version bleibt.
// Der Browser versucht es beim nächsten Prüfen auf Updates neu.
async function load(file, tries = 3) {
  // cache: 'reload' umgeht den Browser-Cache
  const res = await fetch(new Request(file, { cache: 'reload' }));
  if (res.ok) {
    const sum = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer());
    const hex = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (HASHES[file] && hex.startsWith(HASHES[file])) return res;
  }
  if (tries <= 1) throw new Error('Falsche Fassung: ' + file);
  await new Promise((r) => setTimeout(r, 1500));
  return load(file, tries - 1);
}

// Erst alle Dateien prüfen, dann speichern
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all(FILES.map(async (f) => [f, await load(f)]))
    .then((list) => caches.open(CACHE).then((c) => Promise.all(list.map(([f, res]) => c.put(f, res)))))
    .then(() => self.skipWaiting()));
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
