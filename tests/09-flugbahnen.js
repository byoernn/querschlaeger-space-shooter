// Flugbahn-Module (Drall, Wellenschuss, Schwung), Synergie Effet, Querschläger-Bonus, Bumerang.
const assert = require('assert/strict');
const { seite } = require('./helfer');

const SAVE = { tut: 1, runs: 5, best: 40, credits: 9000, guns: ['blaster', 'bumerang'], gun: 'blaster', daily: { last: 'x', streak: 0 }, seen: { bp10: 1 } };

async function start(p) {
  await p.evaluate(() => document.getElementById('start').click()); await p.waitForTimeout(400);
  await p.evaluate(() => { const g = __dbg.G(); g.hull = g.st.hull = 1e9; g.queue = []; g.en = []; g.between = 99; g.evQ = null; });
}

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: SAVE });
  await start(p);
  const dr = await p.evaluate(async () => {
    const g = __dbg.G(); g.wave = 12; __dbg.addMod('drall'); g.aim = -Math.PI / 2 - 0.5; g.firing = true; g.aimed = true;
    await new Promise(r => setTimeout(r, 120)); const b = g.bullets.find(x => !x.frag); const a0 = Math.atan2(b.vy, b.vx), cv = b.cv;
    await new Promise(r => setTimeout(r, 250)); return { cv, turned: Math.atan2(b.vy, b.vx) - a0 };
  });
  assert.ok(dr.cv > 0 && dr.turned > 0.05, 'Drall krümmt nicht: ' + JSON.stringify(dr));
  await p.screenshot({ path: out + '/09-drall.png' });
  const we = await p.evaluate(async () => {
    const g = __dbg.G(); g.firing = false; g.bullets = []; g.mods = {}; __dbg.addMod('welle'); g.aim = -Math.PI / 2; g.firing = true;
    for (let i = 0; i < 20 && !g.bullets.length; i++) await new Promise(r => setTimeout(r, 30)); g.firing = false; // erstes Geschoss abwarten
    const b = g.bullets[0], xs = []; for (let i = 0; i < 8; i++) { xs.push(b.x); await new Promise(r => setTimeout(r, 40)); }
    return Math.max(...xs) - Math.min(...xs);
  });
  assert.ok(we > 8, 'Wellenschuss schlängelt nicht: ' + we);
  const sw = await p.evaluate(async () => {
    const g = __dbg.G(); g.bullets = []; g.mods = {}; __dbg.addMod('schwung'); g.aim = -Math.PI + 0.25; g.firing = true;
    for (let i = 0; i < 20 && !g.bullets.length; i++) await new Promise(r => setTimeout(r, 30)); g.firing = false; // erstes Geschoss abwarten
    const b = g.bullets[0], d0 = b.dmg; for (let i = 0; i < 30 && !b.bn; i++) await new Promise(r => setTimeout(r, 30));
    return { d0, d1: b.dmg, bn: b.bn };
  });
  assert.ok(sw.bn >= 1 && sw.d1 > sw.d0, 'Schwung erhöht den Schaden nicht: ' + JSON.stringify(sw));
  const syn = await p.evaluate(() => { const g = __dbg.G(); g.mods = {}; __dbg.addMod('drall'); __dbg.addMod('ricochet'); return g.syn; });
  assert.ok(syn.includes('Effet'), 'Synergie Effet fehlt: ' + syn);
  await ctx.close();
  assert.deepEqual(errs, []);

  // Bumerang kehrt zum Schiff zurück
  const b2 = await seite(browser, url, { save: { ...SAVE, gun: 'bumerang' } });
  await start(b2.p);
  const bo = await b2.p.evaluate(async () => {
    const g = __dbg.G(); g.aim = -Math.PI / 2 - 0.3; g.firing = true;
    for (let i = 0; i < 20 && !g.bullets.length; i++) await new Promise(r => setTimeout(r, 30)); g.firing = false; // erstes Geschoss abwarten
    const b = g.bullets[0]; let ret = false; for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 40)); if (b.ret) ret = true; if (b.dead) break; }
    return { kind: b.kind, ret, dead: b.dead, maxB: g.ef.bounce };
  });
  assert.deepEqual(bo, { kind: 'bumerang', ret: true, dead: true, maxB: 1 });
  await b2.p.evaluate(() => { const g = __dbg.G(); g.aim = -Math.PI / 2 - 0.6; g.firing = true; }); await b2.p.waitForTimeout(700);
  await b2.p.screenshot({ path: out + '/09-bumerang.png' });
  assert.deepEqual(b2.errs, []);
  await b2.ctx.close();
};
