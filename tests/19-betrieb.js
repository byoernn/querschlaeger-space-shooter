// Start bei hängendem Netz und offline, Update ohne Handgriff (nie im Flug), CSP, Ladefehler, Diagnose-Band oben ohne Spielstandwerte
const assert = require('assert/strict'), http = require('http'), fs = require('fs'), path = require('path');
const { seite } = require('./helfer');
const root = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

module.exports = async ({ browser, url, out }) => {
  // Eigener Server: haengt = Anfragen bleiben offen, version = ersetzt den Cache-Namen, alt = liefert diese Datei in anderer Fassung
  const st = { haengt: false, version: '', alt: '', kopf: fs.readFileSync(root + '/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1] };
  const srv = http.createServer((q, r) => {
    if (st.haengt) return;
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); return r.end(); }
      if (st.version && f.endsWith('sw.js')) d = String(d).replace(/v\d+\.\d+\.\d+'/, st.version + "'");
      if (st.alt && f.endsWith(st.alt)) d = d + '\n// alte Fassung';
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-security-policy': st.kopf }); r.end(d);
    });
  });
  await new Promise(r => srv.listen(0, r));
  const u = 'http://localhost:' + srv.address().port;
  const { p, ctx, errs } = await seite(browser, u);
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  const bereit = () => p.waitForFunction(() => typeof state !== 'undefined' && state === 'menu' && save && typeof dayStr === 'function', null, { timeout: 5000 });
  // Hängendes Netz: Seite startet trotzdem in höchstens 5 s
  st.haengt = true; srv.closeAllConnections();
  await p.goto(u + '/', { waitUntil: 'commit' }); await bereit();
  st.haengt = false; srv.closeAllConnections();
  await ctx.setOffline(true); await p.reload({ waitUntil: 'commit' }); await bereit(); await ctx.setOffline(false);
  // Halb verteilter Deploy: neue sw.js, aber eine Datei in alter Fassung. Die bisherige Version bleibt.
  st.version = 'v98.0.0'; st.alt = 'start.js';
  assert.equal(await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => new Promise(ok => {
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state !== 'installing') ok(w.state); }); });
    r.update().catch(() => {});
  }))), 'redundant');
  assert.ok(!(await p.evaluate(() => caches.keys())).includes('querschlaeger-v98.0.0')); await p.reload(); await bereit(); st.alt = '';
  // Update im Flug: erst nach der Rückkehr in den Hangar neu laden
  await p.evaluate(() => { window.alt = 1; save.tut = 1; save.daily = { last: dayStr(new Date()), streak: 1 }; startRun(); });
  st.version = 'v99.0.0';
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  await p.waitForFunction(() => swNeu, null, { timeout: 10000 }); assert.equal(await p.evaluate(() => window.alt), 1, 'Im Flug neu geladen');
  await Promise.all([p.waitForEvent('load'), p.evaluate(() => { bankRun(); toHangar(); if (!$('daily').hidden) { $('daily').hidden = true; swReload(); } })]); await bereit();
  assert.equal(await p.evaluate(() => window.alt), undefined);
  assert.deepEqual(await p.evaluate(() => caches.keys()), ['querschlaeger-v99.0.0']);
  // CSP: eingeschleustes Skript läuft nicht
  assert.equal(await p.evaluate(() => new Promise(r => { const s = document.createElement('script'); s.textContent = 'window.boese = 1'; document.body.append(s); setTimeout(() => r(window.boese), 50); })), undefined);
  assert.deepEqual(errs.filter(e => !/Content Security Policy|ERR_INTERNET|Failed to load/.test(e)), []);
  await ctx.close(); srv.close(); srv.closeAllConnections();

  // Erster Besuch, Sprachdatei fehlt: Hinweis mit „Neu versuchen“
  const c2 = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, serviceWorkers: 'block' }), p2 = await c2.newPage();
  await p2.route('**/lang/de.json', r => r.abort()); await p2.goto(url); await p2.waitForSelector('#ladefehler:not([hidden])');
  await p2.screenshot({ path: out + '/19-ladefehler.png' }); await p2.unroute('**/lang/de.json'); await p2.tap('#ladeneu');
  await p2.waitForFunction(() => typeof state !== 'undefined' && state === 'menu'); assert.ok(await p2.evaluate(() => document.getElementById('ladefehler').hidden));
  await c2.close();

  // Diagnose: Band oben und frei, Adresse ohne diag=1, keine Spielstandwerte
  const d = await seite(browser, url, { save: { tut: 1, runs: 3, best: 17, credits: 4321, up: { dmg: 7 } }, viewport: { width: 360, height: 640 } });
  d.p.on('dialog', x => x.accept()); await d.p.goto(url + '/?debug&diag=1'); await d.p.waitForTimeout(500);
  await d.p.evaluate(() => { if (!$('daily').hidden) $('dailyBtn').click(); }); await d.p.waitForTimeout(400);
  assert.equal(await d.p.evaluate(() => location.search), '?debug');
  const b = await d.p.evaluate(() => { const r = $('diagBand').getBoundingClientRect(), h = [...document.querySelectorAll('#hangar button')].filter(x => x.offsetParent).map(x => x.getBoundingClientRect()).filter(q => q.top < r.bottom && q.bottom > r.top && q.left < r.right && q.right > r.left); return { top: r.top, l: r.left, r: r.right, n: h.length }; });
  assert.ok(b.top < 30 && b.l >= 0 && b.r <= 360, JSON.stringify(b)); assert.equal(b.n, 0, 'Band verdeckt Knöpfe');
  await d.p.screenshot({ path: out + '/19-band.png' });
  await d.p.tap('#start'); await d.p.waitForTimeout(300); await d.p.evaluate(() => { diagEnd(); });
  const cfg = await d.p.evaluate(() => JSON.parse(localStorage.getItem('truegames.diag.v1')).records.filter(r => /game\.(cfg|run)/.test(JSON.stringify(r.attributes))).map(r => JSON.parse(r.body.stringValue)));
  assert.equal(cfg.length, 2); for (const x of cfg) for (const k of ['cr', 'best', 'runs', 'rank', 'prest', 'up', 'perk']) assert.ok(!(k in x), 'Spielstandwert in der Diagnose: ' + k);
  assert.ok(!JSON.stringify(cfg).includes('Mozilla')); await d.ctx.close();
};
