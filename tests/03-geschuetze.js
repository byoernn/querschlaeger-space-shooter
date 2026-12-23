// Geschütze kaufen und mit Modulen fliegen: Blaster, Lanze, Streuer, Splitter, Mörser, Bumerang.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, runs: 9, best: 17, credits: 5000, daily: { last: heute(), streak: 1 }, up: { dmg: 8, rate: 6, pierce: 1 } } });
  await p.click('#tabs [data-t=waffen]'); await p.waitForTimeout(200);
  await p.click('[data-gun=lanze]'); await p.click('[data-gun=streu]'); await p.waitForTimeout(100);
  const guns = await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')).guns);
  assert.ok(guns.includes('lanze') && guns.includes('streu'), 'Kauf der Geschütze fehlgeschlagen: ' + guns);
  for (const [gun, mods] of [['blaster', { ricochet: 2, blitz: 2 }], ['lanze', { blitz: 3, frost: 1 }], ['streu', { split: 2, explo: 1 }], ['splitter', { ricochet: 1 }], ['moerser', { split: 1, frost: 2 }], ['bumerang', { homing: 2 }]]) {
    await p.evaluate(g => { const s = JSON.parse(localStorage.getItem('querschlaeger.v1')); s.gun = g; if (!s.guns.includes(g)) s.guns.push(g); localStorage.setItem('querschlaeger.v1', JSON.stringify(s)); }, gun);
    await p.reload(); await p.waitForTimeout(300);
    await p.click('#start'); await p.waitForTimeout(300);
    await p.evaluate(m => {
      __dbg.setWave(12); const G = __dbg.G(); G.st.hull = G.hull = 1e9;
      for (const k in m) for (let i = 0; i < m[k]; i++) __dbg.addMod(k);
    }, mods);
    await p.waitForTimeout(300);
    // Feste Ziele vor dem Schiff, dann über mehrere Winkel feuern
    await p.evaluate(() => { const G = __dbg.G(); G.queue = []; G.en = []; G.between = 999; for (let i = 0; i < 5; i++) __dbg.spawnE('drohne', 80 + i * 60, 220); });
    for (let i = 0; i < 16; i++) { await p.evaluate(i => { const G = __dbg.G(); G.firing = true; G.aimed = true; G.aim = -Math.PI / 2 + ((i % 8) - 3.5) * 0.12; }, i); await p.waitForTimeout(200); }
    await p.evaluate(() => { __dbg.G().firing = false; });
    const r = await p.evaluate(() => { const G = __dbg.G(); return { kind: G.gun.id, kills: G.kills }; });
    assert.equal(r.kind, gun);
    assert.ok(r.kills > 0, gun + ': keine Abschüsse');
    if (gun === 'bumerang') await p.screenshot({ path: out + '/03-bumerang.png' });
    // Eine offene Modulwahl zuerst schließen, sonst greift die Pause nicht
    await p.evaluate(() => { if (!document.getElementById('cards').hidden) document.querySelector('#cards [data-k]').click(); }); await p.waitForTimeout(100);
    await p.evaluate(() => document.getElementById('pauseBtn').click()); await p.waitForTimeout(100);
    await p.click('#quit'); await p.waitForTimeout(200);
  }
  assert.deepEqual(errs, []);
  await ctx.close();
};
