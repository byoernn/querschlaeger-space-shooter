// Zwei Fenster teilen sich einen Spielstand: Das ältere übernimmt den neueren Stand, statt ihn zu überschreiben.
// „Fortschritt löschen“ braucht zwei Tipps mit mindestens 1 Sekunde Abstand.
const assert = require('assert/strict');
const { seite, heute, warte } = require('./helfer');

const SAVE = { tut: 1, credits: 5000, best: 3, runs: 2, xp: 0, daily: { last: heute(), streak: 1 } };
const stand = p => p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')));
const geladen = p => p.waitForFunction(() => window.__dbg && !document.getElementById('toast').hidden && document.getElementById('toastD').textContent, null, { timeout: 8000 });
// Kauf im anderen Fenster. Der Browser reicht den Speicher erst nach wenigen Millisekunden an andere Fenster weiter.
const kauf = async p => { await p.evaluate(() => { save.credits -= 1000; save.up.hull = (save.up.hull | 0) + 1; persist(); }); await warte(200); };

module.exports = async ({ browser, url, out }) => {
  const { p: a, ctx, errs } = await seite(browser, url, { save: SAVE });
  const b = await ctx.newPage(); b.on('pageerror', e => errs.push(e.message));
  const oeffne = async () => { await b.goto(url + '/?debug'); await b.waitForTimeout(400); };

  // Nur öffnen ändert nichts: Das erste Fenster läuft ohne Neuladen weiter
  await oeffne(); await a.evaluate(() => { window.__alt = 1; });
  await a.evaluate(() => dispatchEvent(new Event('focus'))); await warte(300);
  assert.equal(await a.evaluate(() => window.__alt), 1, 'Öffnen allein darf nicht neu laden');

  // Hangar: b kauft, a schreibt danach. Der Kauf bleibt, a zeigt ihn mit Hinweis
  await kauf(b); await a.evaluate(() => { save.credits += 7; persist(); });
  await geladen(a); let s = await stand(a);
  assert.equal(s.credits, 4000, 'Das alte Fenster hat den neueren Stand überschrieben'); assert.equal(s.up.hull, 1);
  assert.equal(await a.evaluate(() => save.credits), 4000);
  assert.match(await a.textContent('#toastT'), /anderes Fenster/); await a.screenshot({ path: out + '/27-hangar.png' });

  // Zurückkehren reicht: a übernimmt den Stand ohne eigenes Schreiben
  await oeffne(); await kauf(b); await a.evaluate(() => dispatchEvent(new Event('focus'))); await geladen(a);
  assert.equal(await a.evaluate(() => save.credits), 3000);

  // Flug: a fliegt Welle 5, b rechnet denselben Flug ab. a rechnet ihn nicht noch einmal ab
  await a.waitForTimeout(300); await a.tap('#start');
  await a.evaluate(() => { __dbg.setWave(5); }); await a.waitForFunction(() => __dbg.G().wave === 5 && __dbg.G().queue.length);
  await oeffne(); await b.tap('#contEnd'); await b.waitForTimeout(300); const nach = await stand(b); assert.equal(nach.run, null); assert.equal(nach.runs, 3);
  await a.evaluate(() => { __dbg.G().credits += 900; bankRun(); }); await geladen(a);
  assert.deepEqual(await stand(a), nach, 'Der Flug wurde doppelt abgerechnet');
  assert.equal(await a.evaluate(() => document.getElementById('cont').hidden), true);

  // Flug: b fliegt weiter als a. a bietet nach dem Zurückkehren den Flug von b an
  await a.waitForTimeout(300); await a.tap('#start');
  await a.evaluate(() => { __dbg.setWave(5); }); await a.waitForFunction(() => __dbg.G().wave === 5 && __dbg.G().queue.length);
  await oeffne(); await b.tap('#contGo'); await b.evaluate(() => { __dbg.setWave(9); }); await b.waitForFunction(() => __dbg.G().wave === 9 && __dbg.G().queue.length); await warte(200);
  await a.evaluate(() => dispatchEvent(new Event('focus'))); await geladen(a);
  assert.equal(await a.textContent('#cWave'), '9'); await a.screenshot({ path: out + '/27-flug.png' });
  await b.close();

  // Löschen: Doppeltipp löscht nicht, der zweite Tipp nach 1 Sekunde schon
  await a.tap('#contEnd'); await a.waitForTimeout(300); s = await stand(a);
  const reset = '[data-opt=reset]';
  await a.click('#tabs [data-t=optionen]'); await a.waitForTimeout(200);
  await a.evaluate(q => { document.querySelector(q).click(); document.querySelector(q).click(); }, reset); await warte(600);
  await a.click(reset); assert.equal((await stand(a)).best, s.best, 'Doppeltipp hat gelöscht');
  await warte(600); assert.equal(await a.textContent(reset), 'Wirklich?'); await a.click(reset);
  assert.equal((await stand(a)).best, 0); assert.equal((await stand(a)).credits, 0);
  assert.deepEqual(errs, []); await ctx.close();
};
