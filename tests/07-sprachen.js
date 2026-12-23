// Sprache: Kataloge vollständig, Englisch für Nicht-Deutsch, kein deutscher Text in allen Tabs und im Ergebnis, Umschalten.
const assert = require('assert/strict');
const { seite } = require('./helfer');
const fs = require('fs'), path = require('path');

// Jeder Schlüssel aus msg('…') steht in beiden Katalogen; beide Kataloge haben dieselben Schlüssel.
function katalogePruefen() {
  const root = path.join(__dirname, '..'), lies = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  const de = lies('lang/de.json'), en = lies('lang/en.json'), code = fs.readdirSync(path.join(root, 'js')).map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n');
  for (const k of new Set([...code.matchAll(/\bmsg\('(\w+)'/g)].map(m => m[1]))) {
    assert.ok(k in de.text, 'de.json fehlt text.' + k);
    assert.ok(k in en.text, 'en.json fehlt text.' + k);
  }
  const schluessel = (o, p = '') => o && typeof o === 'object' ? Object.keys(o).flatMap(k => schluessel(o[k], p + '.' + k)) : [p];
  const { html, ...enOhneHtml } = en;
  assert.deepEqual(schluessel(enOhneHtml).sort(), schluessel(de).sort(), 'de.json und en.json haben verschiedene Schlüssel');
}

const SAVE = { credits: 5000, best: 45, runs: 20, rank: 9, xp: 4000, prest: 1, stars: 3, starsTot: 3, perk: { credit: 1 }, guns: ['blaster', 'lanze'], gun2: 'lanze', pilots: ['rekrut', 'ass', 'falke'], parts: ['zielcomp', 'kryo'], partsOn: ['zielcomp'], defs: ['gen'], def: 'gen',
  sp: { nova: 2, laser: 1 }, intel: { drohne: 20, jaeger: 5, waechter: 2, spiegel: 1, elite: 3 }, daily: { last: 'x', streak: 0 }, seen: { tab_spezial: 1 } };
const GERMAN = /[äöüÄÖÜß]|\b(Welle|Rekord|Stufe|Abholen|Ausrüsten|Schaden|Gegner|Flüge|Einbauen|Sektor|Unbekannt|Belohnung|Kette|und|der|die|das|mit|für|nicht)\b/;

module.exports = async ({ browser, url, out }) => {
  katalogePruefen();
  const bad = [];
  for (const loc of ['en-US', 'de-DE']) {
    const { p, ctx, errs } = await seite(browser, url, { locale: loc, save: SAVE });
    const head = await p.evaluate(() => ({ lang: document.documentElement.lang, title: document.title, man: document.querySelector('link[rel=manifest]').href.split('/').pop() }));
    if (loc === 'en-US') assert.deepEqual(head, { lang: 'en', title: 'Ricochet', man: 'manifest-en.json' });
    else assert.equal(head.lang, 'de');
    for (const t of ['missionen', 'schiff', 'waffen', 'spezial', 'aussehen', 'ausruestung', 'datei', 'kommando', 'optionen']) {
      const txt = await p.evaluate(t => { const b = document.querySelector('[data-t=' + t + ']'); if (b.hidden) return null; b.click(); return document.getElementById('hangar').innerText; }, t);
      assert.notEqual(txt, null, 'Tab ausgeblendet: ' + t);
      if (loc === 'en-US') for (const line of txt.split('\n')) if (GERMAN.test(line) && !line.includes('Sprache · Language') && !line.includes('Deutsch')) bad.push(t + ': ' + line.slice(0, 120));
    }
    await p.evaluate(() => document.getElementById('start').click()); await p.waitForTimeout(1500);
    await p.evaluate(() => __dbg.setWave(10)); await p.waitForTimeout(2500);
    await p.evaluate(() => __dbg.dmg(1e9)); await p.waitForTimeout(2500);
    const ov = await p.evaluate(() => document.getElementById('over').innerText);
    if (loc === 'en-US') {
      for (const line of ov.split('\n')) if (GERMAN.test(line)) bad.push('over: ' + line);
      await p.screenshot({ path: out + '/07-over-en.png' });
      await p.evaluate(() => document.getElementById('spin').click()); await p.waitForTimeout(2600);
      await p.evaluate(() => document.getElementById('toHangar').click()); await p.waitForTimeout(300);
      await p.evaluate(() => { document.querySelector('[data-t=optionen]').click(); document.querySelector('[data-opt=lang]').click(); }); await p.waitForTimeout(1200);
      assert.equal(await p.evaluate(() => document.documentElement.lang), 'de', 'Umschalten auf Deutsch fehlgeschlagen');
    }
    assert.deepEqual(errs, [], loc);
    await ctx.close();
  }
  assert.deepEqual(bad, [], 'Deutscher Text in der englischen Version');
};
