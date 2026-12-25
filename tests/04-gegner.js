// Späte Gegnertypen und Elite-Gegner im Kampf, Aufklärungsdatei mit Hinweis-Punkt.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, runs: 9, best: 60, credits: 700, guns: ['blaster', 'moerser'], gun: 'blaster', up: { dmg: 25, rate: 12, bounce: 2 }, daily: { last: heute(), streak: 1 } } });
  await p.click('#start'); await p.waitForTimeout(300);
  const H = await p.evaluate(() => innerHeight);
  await p.evaluate(() => {
    __dbg.setWave(53); const G = __dbg.G(); G.st.hull = G.hull = 1e9; G.queue = []; G.between = 999;
    let x = 50; for (const t of ['spiegel', 'heiler', 'traeger', 'minen', 'kristall']) { __dbg.spawnE(t, x, 120); x += 75; }
    __dbg.spawnE('drohne', 120, 60, 'gummi'); __dbg.spawnE('jaeger', 280, 40, 'schnell');
  });
  await p.waitForTimeout(3000);
  const ziele = () => p.evaluate(() => {
    const G = __dbg.G();
    // sichere Ziele: Welle 53 hat viel Leben, ohne sie hängt ein Abschuss vom Zufall ab
    for (let i = 0; i < 4; i++) { __dbg.spawnE('drohne', 80 + i * 80, 260); const e = G.en[G.en.length - 1]; e.hp = e.mhp = 1; e.bub = 0; }
  });
  await ziele();
  await p.mouse.move(180, H - 50); await p.mouse.down();
  for (let i = 0; i < 40 || (i < 120 && !(await p.evaluate(() => __dbg.G().kills))); i++) { if (i && i % 20 === 0) await ziele(); /* die ersten können vorbeifliegen */ await p.mouse.move(120 + (i % 8) * 25, H - 50); await p.waitForTimeout(200); }
  await p.mouse.up();
  await p.screenshot({ path: out + '/04-kampf.png' });
  assert.ok(await p.evaluate(() => __dbg.G().kills) > 0, 'Keine Abschüsse');
  await p.evaluate(() => document.getElementById('pauseBtn').click()); await p.waitForTimeout(100); await p.click('#quit'); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('querschlaeger.v1')); s.intel = Object.assign({ drohne: 40, jaeger: 12, waechter: 5, spiegel: 2, elite: 1 }, s.intel); localStorage.setItem('querschlaeger.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(300);
  await p.click('#tabs [data-t=datei]'); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => document.querySelectorAll('#list .tip').length) > 0, 'Aufklärungsdatei ohne Hinweise');
  assert.deepEqual(errs, []);
  await ctx.close();
};
