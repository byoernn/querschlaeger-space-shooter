// Fortschreitende Tabs, Frachter, Trickschuss und Combo, Meteoritenschauer, Kiste mit Modulwahl.
const assert = require('assert/strict');
const { seite } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url);
  const tabs = () => p.evaluate(() => [...document.querySelectorAll('#tabs button')].filter(b => !b.hidden).map(b => b.dataset.t));
  const fresh = await tabs();
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('querschlaeger.v1')) || {}; Object.assign(s, { tut: 1, runs: 3, best: 12, credits: 500 }); localStorage.setItem('querschlaeger.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(400);
  await p.evaluate(() => { if (!document.getElementById('daily').hidden) document.getElementById('dailyBtn').click(); });
  const vet = await tabs();
  assert.ok(vet.length > fresh.length, `Erfahrene sehen nicht mehr Tabs (${fresh} / ${vet})`);

  await p.click('#start'); await p.waitForTimeout(500);
  await p.evaluate(() => { __dbg.setWave(7); const G = __dbg.G(); G.st.hull = G.hull = 1e9; G.evQ = null; });
  await p.waitForTimeout(400);
  // Trickschuss und Combo
  await p.evaluate(() => { const G = __dbg.G(); for (let i = 0; i < 10; i++) { const e = { type: 'drohne', x: 200, y: 200, r: 15, val: 4, col: '#ffb347' }; G.en.push(e); __dbg.kill(e, i === 9 ? { bn: 3 } : null); } });
  await p.waitForTimeout(150);
  const c = await p.evaluate(() => ({ combo: __dbg.G().combo, trick: __dbg.G().rs.trick | 0 }));
  assert.ok(c.combo >= 10, 'Combo zählt nicht'); assert.ok(c.trick >= 1, 'Trickschuss fehlt');
  // Meteoritenschauer
  await p.evaluate(() => __dbg.ev('meteor')); await p.waitForTimeout(2500);
  assert.ok(await p.evaluate(() => __dbg.G().deb.filter(d => d.met).length) > 0, 'Keine Meteoriten');
  // Kiste → Modulwahl
  await p.evaluate(() => __dbg.ev('kiste')); await p.waitForTimeout(1500);
  await p.evaluate(() => { const G = __dbg.G(); const e = G.en.find(e => e.type === 'kiste'); e.hp = 0; __dbg.kill(e); }); await p.waitForTimeout(900);
  assert.ok(await p.isVisible('#cards'), 'Modulwahl nach Kiste fehlt');
  await p.screenshot({ path: out + '/02-modulwahl.png' });
  assert.deepEqual(errs, []);
  await ctx.close();
};
