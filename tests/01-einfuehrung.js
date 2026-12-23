// Einführung für Erstspielende: Halten, Ziehen, Bandenschuss, Kapsel, Spezialangriff.
const assert = require('assert/strict');
const { seite } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url);
  await p.click('#start');
  const H = await p.evaluate(() => innerHeight);
  const tut = () => p.evaluate(() => __dbg.G().tut);
  await p.waitForTimeout(400);
  await p.mouse.move(206, H - 40); await p.mouse.down(); await p.waitForTimeout(900);
  await p.mouse.move(330, H - 70); await p.waitForTimeout(1200);
  // Bandenschuss: Winkel durchprobieren, bis das Ziel fällt
  for (let i = 0; i < 40 && await tut() === 3; i++) { await p.mouse.move(300 + (i % 8) * 12, H - 80); await p.waitForTimeout(300); }
  assert.ok(await tut() > 3, 'Schritt Bandenschuss nicht geschafft');
  for (let i = 0; i < 40 && await tut() === 4; i++) { await p.mouse.move(195 + (i % 5) * 5, H - 40); await p.waitForTimeout(300); }
  await p.mouse.up();
  await p.tap('#spBtn'); await p.waitForTimeout(2600);
  await p.screenshot({ path: out + '/01-einfuehrung.png' });
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')).tut);
  assert.equal(saved, 1, 'Einführung nicht als erledigt gespeichert');
  assert.deepEqual(errs, []);
  await ctx.close();
};
