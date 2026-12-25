// Regeln, Dateien und Worker ohne Browser. Läuft auch allein, ohne Playwright: node tests/18-regeln.js
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), lies = f => fs.readFileSync(path.join(root, f), 'utf8');

/** Lädt die Spieldateien bis flug.js mit einem Platzhalter für alles, was sonst der Browser liefert. */
function spiel() {
  const leer = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : leer, set: () => true, apply: () => leer, construct: () => leer });
  const ablage = {};
  const c = vm.createContext({ console, Math, JSON, performance, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame() {},
    document: leer, navigator: { language: 'de' }, location: { hostname: 'localhost', search: '', protocol: 'http:' }, getComputedStyle: () => ({}), innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
    localStorage: { getItem: k => ablage[k] ?? null, setItem: (k, v) => { ablage[k] = v; }, removeItem: k => { delete ablage[k]; } }, addEventListener() {}, matchMedia: () => ({ matches: false }), Image: leer, Path2D: leer });
  c.window = c; c.QS_LANG = { de: JSON.parse(lies('lang/de.json')), en: JSON.parse(lies('lang/en.json')) };
  vm.runInContext(['grundlagen', 'kreide-regeln', 'spielstand', 'ton', 'flug'].map(f => lies(`js/${f}.js`)).join('\n;'), c);
  return code => vm.runInContext(code, c);
}

module.exports = async () => {
  const js = spiel(), zahl = c => js(c);
  // Credits: volle Boni bis zum Budget der Welle, danach ein Anteil
  js("var indirect = 0; floatText = particles = explode = sfx = buzz = coin = coins = dropCap = track = () => {}; save = defSave(); G = { wave: 10, bon: 0, credits: 0, combo: 0, comboMax: 0, pil: {}, st: { charge: 1 }, sp: 0, mods: {}, en: [], queue: [], caps: [], kills: 0, shake: 0, boost: {}, partsOn: [], t: 0 };");
  const eins = () => zahl("(() => { const c = G.credits; G.combo = 24; kill({ type: 'x', val: 10, x: 0, y: 0, r: 10 }, { bn: 2 }); return G.credits - c; })()");
  assert.equal(eins(), 30); // (10 + 10 Bande) × 1,5 Kette
  js('G.bon = 1e6'); const spaet = eins(); assert.ok(spaet > 10 && spaet < 20, 'Bonus über dem Budget: ' + spaet);
  js('G.bon = 0; for (let i = 0; i < 100; i++) { G.combo = 24; kill({ type: "x", val: 10, x: 0, y: 0, r: 10 }, { bn: 2 }); }');
  assert.ok(zahl('G.bon') < zahl('BAL.bonA + BAL.bonB * 10') + 100 * 7, 'Budget greift nicht');
  js('startWave()'); assert.equal(zahl('G.bon'), 0, 'Budget gilt nicht je Welle');
  // Gegnerhülle und Preise steigen immer
  let vor = 0; for (let w = 1; w < 80; w++) { const h = zahl(`(G.wave = ${w}, hpMult())`); assert.ok(h > vor); vor = h; }
  assert.ok(zahl('UPS.every(u => { for (let l = 1; l < 20; l++) if (upCost(u, l) <= upCost(u, l - 1)) return false; return true; })'));
  assert.equal(zahl('comboMult(25)'), 1.5); assert.equal(zahl('comboMult(900)'), 1.5);
  // Feldprüfung: Unsinn wird zum Standard, gültige Werte bleiben
  const s = js("cleanSave({ credits: 'x', best: 12, up: { dmg: 3, quatsch: 9 }, gun: 'gibtsnicht' })");
  assert.equal(s.credits, 0); assert.equal(s.best, 12); assert.equal(s.up.dmg, 3); assert.equal(s.gun, 'blaster');

  // Version überall gleich, Dateiliste vollständig
  const v = lies('version.txt').trim(), sw = lies('sw.js'), html = lies('index.html');
  require('child_process').execFileSync('node', ['tools/check-version.mjs'], { cwd: root });
  require('child_process').execFileSync('node', ['tools/sw-hashes.mjs', '--check'], { cwd: root }); // veraltet: node tools/sw-hashes.mjs
  assert.ok(lies('js/spielstand.js').includes(`GAME_VERSION = '${v}'`), 'GAME_VERSION weicht von version.txt ab');
  const files = eval(sw.match(/FILES = (\[[^\]]*\])/)[1]);
  for (const f of files) assert.ok(f === './' || fs.existsSync(path.join(root, f)), 'Fehlt: ' + f);
  for (const f of fs.readdirSync(path.join(root, 'js'))) assert.ok(files.includes('js/' + f), 'Nicht in FILES: js/' + f);
  // CSP: Kopfzeile und Meta-Angabe gleich, kein Skript im HTML
  const kopf = lies('_headers').match(/Content-Security-Policy: (.*); frame-ancestors 'none'/)[1];
  assert.equal(html.match(/Content-Security-Policy" content="([^"]*)"/)[1], kopf);
  assert.ok(!/<script(?![^>]*src=)|\son[a-z]+=/i.test(html), 'Skript direkt im HTML');
  // Sprachkataloge: gleiche Schlüssel
  const de = JSON.parse(lies('lang/de.json')).text, en = JSON.parse(lies('lang/en.json')).text;
  assert.deepEqual(Object.keys(de).sort(), Object.keys(en).sort());
  // Worker: Startseite, Diagnose-Route, sonst 404
  const w = (await import('data:text/javascript;base64,' + Buffer.from(lies('cloudflare/index-route.js')).toString('base64'))).default;
  const env = { ASSETS: { fetch: r => new Response(new URL(r.url).pathname) }, DIAG: { ingest: (p, o) => ({ status: 202, body: { service: o.service } }) } };
  const ruf = (p, o) => w.fetch(new Request('https://x.test' + p, o), env);
  assert.equal(await (await ruf('/')).text(), '/index.html'); assert.equal((await ruf('/nix')).status, 404);
  assert.equal((await ruf('/api/v1/diag')).status, 405);
  const j = { method: 'POST', headers: { 'content-type': 'application/json' } };
  assert.equal((await ruf('/api/v1/diag', { ...j, body: '{' })).status, 400);
  assert.equal((await (await ruf('/api/v1/diag', { ...j, body: '{}' })).json()).service, 'querschlaeger');
};
if (require.main === module) module.exports().then(() => console.log('✓ Regeln'), e => { console.error(e); process.exit(1); });
