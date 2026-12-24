// Modul-Kapseln: höchstens 1 je Sektor, auch nach Neuladen und Fortsetzen; im nächsten Sektor wieder eine.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, best: 3, runs: 2, credits: 0, daily: { last: heute(), streak: 1 } } });
  // 300 Kapseln fallen lassen und Module zählen
  const module_ = () => p.evaluate(() => { const g = G; g.caps = []; for (let i = 0; i < 300; i++) dropCap(100, 100); const n = g.caps.filter(c => c.cls === 'mod').length; g.caps = []; return n; });
  const welle = async n => { await p.evaluate(n => __dbg.setWave(n), n); await p.waitForFunction(n => G.wave === n && G.queue.length, n); };
  await p.tap('#start'); await welle(4);
  assert.equal(await module_(), 1); assert.equal(await module_(), 0);
  await welle(5); await p.reload(); await p.waitForTimeout(400); await p.tap('#contGo'); await p.waitForFunction(() => G.wave === 5);
  assert.equal(await module_(), 0, 'Deckel nach dem Fortsetzen verloren');
  await welle(11); assert.equal(await module_(), 1);
  assert.deepEqual(errs, []); await ctx.close();
};
