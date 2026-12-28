// Zurück-Taste: pausiert den Flug, führt vom Ergebnis in den Hangar; im Hangar und in der Pause ist der Verlauf leer.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');
const SAVE = { tut: 1, best: 20, runs: 6, credits: 100, daily: { last: heute(), streak: 1 }, kreide: { gesehen: 1, raum: 5, fertig: 1, w: {}, lauf: null } };

module.exports = async ({ browser, url }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: SAVE });
  const cdp = await ctx.newCDPSession(p), stelle = async () => (await cdp.send('Page.getNavigationHistory')).currentIndex, start = await stelle();
  const ist = async (zustand, tiefe, name) => {
    await p.waitForFunction(z => typeof state !== 'undefined' && state === z, zustand, { timeout: 5000 }); await p.waitForTimeout(250);
    assert.deepEqual([await p.evaluate(() => state), await stelle() - start], [zustand, tiefe], name);
  };
  await ist('menu', 0, 'Hangar');
  await p.tap('#start'); await ist('play', 1, 'Flug');
  await p.goBack(); await ist('pause', 0, 'Zurück pausiert');
  await p.tap('#resume'); await ist('play', 1, 'Weiter');
  await p.tap('#pauseBtn'); await ist('pause', 0, 'Pause-Knopf');
  await p.tap('#quit'); await ist('menu', 0, 'Flug beendet');
  await p.tap('#start'); await ist('play', 1, 'zweiter Flug');
  await p.evaluate(() => die()); await ist('over', 1, 'Ergebnis');
  await p.waitForTimeout(500); await p.goBack(); await ist('menu', 0, 'Zurück in den Hangar');
  await p.evaluate(() => kreideStart('uebung', 'hangar', [0])); await p.waitForFunction(() => K && K.ph === 'spiel', null, { timeout: 9000 }); await ist('kreide', 1, 'Kreide');
  await p.goBack(); await p.waitForFunction(() => !document.getElementById('krCard').hidden); await ist('kreide', 0, 'Kreide pausiert');
  // Neue Version bereit: Vom Ergebnis in den Hangar lädt die Seite neu. Das Aufräumen im Verlauf darf das nicht abbrechen.
  // Der Abbruch hängt vom Zufall ab und kommt nur nach echter Berührung, darum mehrfach und mit tap.
  await p.reload(); await ist('menu', 0, 'Hangar nach Neuladen');
  for (let i = 0; i < 6; i++) {
    await p.evaluate(() => { startRun(); }); await ist('play', 1, 'Flug vor Update');
    await p.evaluate(() => { showOver(); }); await ist('over', 1, 'Ergebnis vor Update');
    await p.waitForTimeout(400); await p.evaluate(() => { window.alt = 1; swNeu = true; }); await p.tap('#toHangar');
    await p.waitForFunction(() => !window.alt && typeof state !== 'undefined' && state === 'menu', null, { timeout: 4000 }).catch(() => assert.fail('Neuladen verschluckt, Versuch ' + (i + 1)));
    await ist('menu', 0, 'Hangar nach Update');
  }
  assert.deepEqual(errs, []); await ctx.close();
};
