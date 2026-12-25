// Ein Tipp auf Pause direkt nach einem schnellen Wisch auf dem Spielfeld muss ankommen. Zielen und Schießen gehen weiter.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, best: 5, runs: 3, daily: { last: heute(), streak: 1 } }, viewport: { width: 390, height: 844 } });
  await p.tap('#start'); await p.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const knopf = await p.evaluate(() => { const q = $('pauseBtn').getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
  let ok = 0, ziel = 0;
  for (let i = 0; i < 8; i++) {
    await p.evaluate(() => { G.hull = G.st.hull = 1e9; hideMsg(); G.aim = 0; });
    await touch('touchStart', 200, 700); for (let j = 1; j < 5; j++) await touch('touchMove', 200 - j * 25, 700 + j * 12);
    if (await p.evaluate(() => G.aim !== 0 && G.firing)) ziel++;
    await touch('touchEnd'); await touch('touchStart', ...knopf); await touch('touchEnd');
    await p.waitForTimeout(250);
    if (await p.evaluate(() => state === 'pause')) { ok++; await p.evaluate(() => $('resume').click()); }
    await p.waitForTimeout(500);
  }
  assert.equal(ziel, 8, `Wisch zielt nur ${ziel} von 8 Mal`);
  assert.equal(ok, 8, `Pause nach Wisch nur ${ok} von 8 Mal`);
  assert.deepEqual(errs, []); await ctx.close();
};
