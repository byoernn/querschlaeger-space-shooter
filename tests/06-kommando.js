// Erschwernisse, Sektorbosse mit Phasen, Credits nach Abbruch, Sternensprung mit Vorteil.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, runs: 30, best: 46, rank: 9, xp: 9000, credits: 5000, up: { dmg: 20, rate: 10 }, defs: ['stahl'], def: 'stahl', guns: ['blaster', 'lanze'], gun2: 'lanze', daily: { last: heute(), streak: 1 } } });
  await p.click('#tabs [data-t=kommando]'); await p.waitForTimeout(200);
  await p.click('[data-haz=tempo]'); await p.click('[data-haz=glas]'); await p.waitForTimeout(100);
  assert.match(await p.textContent('#start'), /×/, 'Startknopf zeigt keinen Multiplikator');
  await p.click('#start'); await p.waitForTimeout(300);
  for (let sec = 0; sec < 6; sec++) {
    await p.evaluate(sec => { const G = __dbg.G(); G.en = []; G.eb = []; G.queue = []; G.between = 999; G.st.hull = G.hull = 1e9; G.wave = 10 + sec * 10; G.sec = sec; __dbg.boss(); const e = G.boss; e.y = 125; e.atk = 0.01; e.phase = 2; }, sec);
    await p.waitForTimeout(700);
  }
  await p.screenshot({ path: out + '/06-boss.png' });
  const ph = await p.evaluate(() => { const G = __dbg.G(), e = G.boss; e.hp = e.mhp * 0.6; return new Promise(r => setTimeout(() => { const a = e.pn; e.inv = 0; e.hp = e.mhp * 0.3; setTimeout(() => r({ a, b: e.pn }), 300); }, 300)); });
  assert.notEqual(ph.a, ph.b, 'Boss wechselt die Phase nicht');
  const cr0 = await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')).credits);
  await p.evaluate(() => { const G = __dbg.G(); G.credits = 100; G.dead = false; });
  await p.evaluate(() => document.getElementById('pauseBtn').click()); await p.waitForTimeout(100); await p.click('#quit'); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')).credits) > cr0, 'Credits nach Abbruch nicht gutgeschrieben');
  await p.click('#tabs [data-t=kommando]'); await p.waitForTimeout(200);
  // Doppeltipp springt nicht, erst ein zweiter Tipp nach 1 Sekunde
  const vorher = await p.evaluate(() => save.prest);
  await p.evaluate(() => { document.querySelector('[data-jump]').click(); document.querySelector('[data-jump]').click(); });
  assert.equal(await p.evaluate(() => save.prest), vorher, 'Doppeltipp hat den Sternensprung ausgelöst');
  await p.waitForTimeout(1100); await p.click('[data-jump]'); await p.waitForTimeout(300);
  await p.click('[data-perk=credit]'); await p.waitForTimeout(100);
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')));
  assert.equal(sv.prest, 1, 'Sternensprung nicht ausgeführt');
  assert.equal(sv.perk.credit, 1, 'Vorteil nicht gekauft');
  assert.equal(sv.best, 0, 'Rekord nach Sternensprung nicht zurückgesetzt');
  assert.deepEqual(errs, []);
  await ctx.close();
};
