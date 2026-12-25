// Diagnose nach TrueGames-Standard: aus per Standard, Band, Einträge im OTLP-Format, Schwärzung,
// Datei, Übergabe an die TrueGames-App (Version 1 und 2), Beenden, ?diag=1. Lokal sendet das Spiel nichts.
const assert = require('assert/strict');
const fs = require('fs');
const { seite } = require('./helfer');

const SAVE = { tut: 1, runs: 5, best: 12, credits: 9000, daily: { last: 'x', streak: 0 }, seen: { bp10: 1 } };
const TESTFEHLER = 'Testfehler';

module.exports = async ({ browser, url, out, server }) => {
  for (const loc of ['de-DE', 'en-US']) {
    const { p, ctx, errs } = await seite(browser, url, { locale: loc, save: SAVE, acceptDownloads: true });
    const band = () => p.evaluate(() => document.getElementById('diagBand').hidden);
    assert.equal(await band(), true, 'Band ohne eingeschaltete Diagnose');
    assert.equal(await p.evaluate(() => localStorage.getItem('truegames.diag.v1')), null);
    await p.evaluate(() => document.querySelector('[data-t=optionen]').click());
    await p.evaluate(() => document.querySelector('[data-opt=diag]').click()); await p.waitForTimeout(200);
    assert.equal(await band(), false, 'Band fehlt');
    const run = await p.evaluate(() => document.getElementById('diagRun').textContent);
    assert.match(run, /^[23456789A-HJKMNP-Z]{10}$/);
    // Flug mit Warnung und Fehler
    await p.evaluate(() => document.getElementById('start').click()); await p.waitForTimeout(300);
    assert.equal(await band(), true, 'Band im Flug sichtbar');
    assert.equal(await p.evaluate(() => document.getElementById('rec').textContent), 'DIAG ' + run);
    await p.evaluate(() => __dbg.setWave(2)); await p.waitForTimeout(1500);
    await p.evaluate(m => { console.warn('Testwarnung https://x.y/a?token=abc'); setTimeout(() => { throw new Error(m); }, 0); }, TESTFEHLER); await p.waitForTimeout(100);
    await p.evaluate(() => { __dbg.G().hull = -1; __dbg.dmg(1e9); }); await p.waitForSelector('#over:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(300);
    const st = JSON.parse(await p.evaluate(() => localStorage.getItem('truegames.diag.v1')));
    const ev = st.records.map(r => r.attributes.find(a => a.key === 'event.name').value.stringValue);
    for (const e of ['diag.start', 'game.start', 'game.wave', 'game.run', 'game.cfg', 'console.warn', 'js.error', 'metric']) assert.ok(ev.includes(e), 'Eintrag fehlt: ' + e);
    const warn = st.records.find(r => r.severityText === 'WARN').body.stringValue;
    assert.equal(warn, 'Testwarnung https://x.y/a', 'Query nicht geschwärzt');
    for (const r of st.records) assert.ok(r.body.stringValue.length <= 2048);
    // Datei speichern
    await p.evaluate(() => { const o = document.getElementById('over'); if (!o.hidden) document.getElementById('toHangar').click(); }); await p.waitForTimeout(300);
    // Beim Verlassen des Ergebnisses kommt der Eintrag für die Basis des Belohnungs-Drehs dazu
    const anzahl = await p.evaluate(() => JSON.parse(localStorage.getItem('truegames.diag.v1')).records.length);
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 3000 }), p.evaluate(() => document.querySelector('#diagBand [data-diag=file]').click())]);
    assert.equal(dl.suggestedFilename(), `truegames-diag-querschlaeger-${run}.json`);
    const fp = out + '/10-diag-' + loc + '.json'; await dl.saveAs(fp);
    const j = JSON.parse(fs.readFileSync(fp));
    const res = Object.fromEntries(j.resourceLogs[0].resource.attributes.map(a => [a.key, Object.values(a.value)[0]]));
    assert.equal(res['service.name'], 'querschlaeger'); assert.equal(res['truegames.run'], run);
    assert.equal(res['browser.language'], loc.slice(0, 2));
    // Übergabe an die TrueGames-App
    const app = await p.evaluate(() => new Promise(r => { const msgs = []; window.TrueGames = { apiVersion: 1, postMessage: m => msgs.push(JSON.parse(m)) };
      setTimeout(() => { document.querySelector('#diagBand [data-diag=file]').click(); delete window.TrueGames; r({ n: msgs.length, type: msgs[0] && msgs[0].type, recs: msgs.reduce((s, m) => s + m.records.length, 0) }); }, 50); }));
    assert.equal(app.type, 'diag'); assert.equal(app.recs, anzahl); // App-Version 1
    // App-Version 2: Datei über saveFile an die App (Kern 0.8.0)
    const app2 = await p.evaluate(() => new Promise(r => { const msgs = []; window.TrueGames = { apiVersion: 2, postMessage: m => msgs.push(JSON.parse(m)) };
      setTimeout(() => { document.querySelector('#diagBand [data-diag=file]').click(); delete window.TrueGames; const m = msgs[0] || {}; r({ n: msgs.length, type: m.type, name: m.name, mime: m.mime, recs: m.data ? JSON.parse(m.data).resourceLogs[0].scopeLogs[0].logRecords.length : 0 }); }, 50); }));
    assert.equal(app2.n, 1); assert.equal(app2.type, 'saveFile'); assert.equal(app2.mime, 'application/json');
    assert.match(app2.name, /^truegames-diag-querschlaeger-[0-9A-Z]{10}\.json$/); assert.ok(app2.recs > 0);
    // Beenden löscht den Puffer
    await p.evaluate(() => document.querySelector('#diagBand [data-diag=stop]').click()); await p.waitForTimeout(200);
    assert.equal(await band(), true);
    assert.equal(await p.evaluate(() => localStorage.getItem('truegames.diag.v1')), null);
    assert.deepEqual(errs.filter(e => !e.includes(TESTFEHLER) && !e.includes('Testwarnung')), [], loc);
    await ctx.close();
  }
  // ?diag=1 fragt nach und schaltet ein
  const { p, ctx } = await seite(browser, url, { query: '?diag=1' });
  p.on('dialog', d => d.accept());
  await p.goto(url + '/?diag=1'); await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => document.getElementById('diagBand').hidden), false, '?diag=1 schaltet nicht ein');
  await ctx.close();
  assert.deepEqual(server.requests.filter(r => !r.startsWith('GET')), [], 'Lokal darf nichts gesendet werden');
};
