// Zwischenstand: Neuladen im Flug verliert nichts. Fortsetzen, Abrechnen, offene Modulwahl, zerstörtes Schiff.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

const SAVE = { tut: 1, credits: 50, best: 3, runs: 2, xp: 0, daily: { last: heute(), streak: 1 } };
const stand = p => p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')));
const neu = async p => { await p.reload(); await p.waitForTimeout(400); };
const offen = (p, id) => p.evaluate(i => !document.getElementById(i).hidden, id);
// Welle n starten; setWave setzt nur den Zähler
const welle = async (p, n) => { await p.evaluate(n => { __dbg.setWave(n); }, n); await p.waitForFunction(n => __dbg.G().wave === n && __dbg.G().queue.length, n); };

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: SAVE });
  // Welle 1: noch kein Zwischenstand
  await p.tap('#start'); await welle(p, 1); assert.ok(!(await stand(p)).run);
  // Welle 8 mit 900 Credits: neu laden und fortsetzen
  await p.evaluate(() => { const g = __dbg.G(); g.credits = 900; g.kills = 40; g.hull = 60; g.sp = 30; g.rs.bank = 7; __dbg.addMod('shield'); __dbg.addMod('shield'); });
  await welle(p, 8);
  const vor = await p.evaluate(() => __dbg.G().credits);
  await p.evaluate(() => { __dbg.G().credits += 5000; }); // mitten in der Welle: zählt nicht
  await neu(p);
  assert.equal(await offen(p, 'cont'), true, 'Frage nach dem unterbrochenen Flug fehlt');
  assert.equal(await p.textContent('#cWave'), '8');
  await p.screenshot({ path: out + '/13-unterbrochen.png' });
  await p.tap('#contGo'); await p.waitForFunction(() => __dbg.G().wave === 8);
  const g = await p.evaluate(() => { const g = __dbg.G(); return { cr: g.credits, k: g.kills, hull: g.hull, m: g.mods.shield, sh: g.shMax / g.st.shield, bank: g.rs.bank }; });
  assert.equal(g.cr, vor); assert.equal(g.k, 40); assert.equal(g.hull, 60); assert.equal(g.m, 2); assert.equal(g.sh, 1.5); assert.equal(g.bank, 7);
  // Wieder neu laden und abrechnen: genau einmal
  await neu(p); await p.tap('#contEnd'); await p.waitForTimeout(300);
  let s = await stand(p);
  assert.equal(s.credits - 50 - 75 * (s.rank > 1 ? 2 : 0), Math.floor(vor), 'Credits falsch abgerechnet');
  assert.equal(s.best, 8); assert.equal(s.runs, 3); assert.equal(s.xp, 8 * 10 + 40 + 7 * 2); assert.equal(s.run, null); assert.equal(s.stats.bank, 7);
  await neu(p); assert.equal(await offen(p, 'cont'), false); assert.equal((await stand(p)).credits, s.credits);
  // Welle 10 geschafft, Modulwahl offen: nach dem Neuladen kommt die Wahl wieder, dann Welle 11
  await p.tap('#start'); await welle(p, 10);
  await p.evaluate(() => { const g = __dbg.G(); g.queue = []; g.en = []; g.deb = []; });
  await p.waitForFunction(() => !document.getElementById('cards').hidden);
  assert.equal((await stand(p)).run.cards, true);
  await neu(p); await p.tap('#contGo'); await p.waitForFunction(() => !document.getElementById('cards').hidden);
  await p.waitForTimeout(500); await p.tap('.mcard'); await p.waitForFunction(() => __dbg.G().wave === 11);
  assert.equal(Object.keys((await stand(p)).run.mods).length, 1);
  // Zerstört und während der Explosion geschlossen: Ergebnis erscheint, kein zweiter Versuch
  await p.evaluate(() => { __dbg.G().shield = 0; __dbg.dmg(1e6); }); s = await stand(p); assert.equal(s.run.over, true);
  await neu(p); assert.equal(await offen(p, 'over'), true); assert.equal(await p.textContent('#oWave'), '11');
  const e = await stand(p); assert.equal(e.runs, s.runs + 1); assert.equal(e.best, 11); assert.equal(e.run, null);
  await p.waitForTimeout(600); await p.tap('#toHangar'); await p.waitForTimeout(200); assert.equal(await offen(p, 'hangar'), true);
  // Flug beenden löscht den Zwischenstand
  await p.tap('#start'); await welle(p, 4); assert.equal((await stand(p)).run.wave, 4);
  await p.tap('#pauseBtn'); await p.tap('#quit'); assert.equal((await stand(p)).run, null);
  assert.deepEqual(errs, []); await ctx.close();
};
