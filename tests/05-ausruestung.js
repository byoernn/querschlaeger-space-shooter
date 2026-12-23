// Panzerung, Pilot freischalten, Bauplan vom Boss, zweites Geschütz Minenleger, Schildgenerator.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, runs: 20, best: 12, rank: 3, xp: 400, credits: 9000, guns: ['blaster', 'lanze', 'streu'], up: { dmg: 10, rate: 6 }, daily: { last: heute(), streak: 1 } } });
  await p.click('#tabs [data-t=ausruestung]'); await p.waitForTimeout(200);
  await p.click('[data-def=reaktiv]'); await p.waitForTimeout(100);
  await p.click('#start'); await p.waitForTimeout(300);
  await p.evaluate(() => { __dbg.setWave(10); const G = __dbg.G(); G.between = 999; G.queue = []; G.en = []; __dbg.spawnE('spiegel', 200, 150); });
  await p.waitForTimeout(500);
  await p.evaluate(() => { const G = __dbg.G(); G.wave = 10; const e = { type: 'boss', boss: true, x: 200, y: 150, r: 40, val: 50, col: '#f00' }; G.en.push(e); G.boss = e; __dbg.kill(e); });
  await p.waitForTimeout(5000);
  const d = await p.evaluate(() => { const G = __dbg.G(); G.shield = 0; const h = G.hull, n = G.bullets.length; __dbg.dmg(40); return { lost: h - G.hull, splinters: G.bullets.length - n, def: G.def && G.def.id }; });
  assert.equal(d.def, 'reaktiv');
  assert.ok(d.lost < 40, 'Panzerung mindert den Schaden nicht');
  assert.ok(d.splinters > 0, 'Reaktivpanzer verschießt keine Splitter');
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')));
  assert.ok((sv.pilots || []).length > 1, 'Kein Pilot freigeschaltet');
  assert.ok((sv.parts || []).length > 0, 'Kein Bauplan vom Boss');
  await p.evaluate(() => document.getElementById('pauseBtn').click()); await p.waitForTimeout(100); await p.click('#quit'); await p.waitForTimeout(300);

  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('querschlaeger.v1')); Object.assign(s, { best: 40, rank: 9, xp: 99999, defs: ['reaktiv', 'gen'], def: 'gen', parts: ['tesla', 'kryo', 'splitkam'], partsOn: ['tesla', 'kryo'], pilots: ['rekrut', 'ass', 'falke'], pilot: 'falke' }); localStorage.setItem('querschlaeger.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(300);
  await p.click('#tabs [data-t=ausruestung]'); await p.waitForTimeout(200);
  await p.click('[data-g2=minenleger]'); await p.waitForTimeout(100);
  await p.click('#start'); await p.waitForTimeout(300);
  await p.evaluate(() => { __dbg.setWave(14); const G = __dbg.G(); G.st.hull = G.hull = 1e9; });
  const H = await p.evaluate(() => innerHeight);
  await p.mouse.move(206, H - 40); await p.mouse.down();
  for (let i = 0; i < 20; i++) { await p.mouse.move(160 + (i % 5) * 20, H - 40); await p.waitForTimeout(200); }
  const r = await p.evaluate(() => { const G = __dbg.G(); return { mines: G.bullets.filter(b => b.mine).length, gen: G.genMax, pil: G.pil.id, gun2: G.gun2 && G.gun2.id }; });
  await p.mouse.up();
  await p.screenshot({ path: out + '/05-minenleger.png' });
  assert.equal(r.gun2, 'minenleger'); assert.equal(r.pil, 'falke');
  assert.ok(r.mines > 0, 'Minenleger legt keine Minen'); assert.ok(r.gen > 0, 'Schildgenerator fehlt');
  assert.deepEqual(errs, []);
  await ctx.close();
};
