// Erste Minuten: Einführungskarte verdeckt den Wächter nicht, Tagesbelohnung erst nach dem 1. Flug, „Nochmal“ ohne Dreh, Altershinweis.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

const stand = p => p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')));
const versteckt = (p, id) => p.evaluate(i => document.getElementById(i).hidden, id);

module.exports = async ({ browser, url, out }) => {
  for (const [width, height] of [[390, 844], [360, 640], [844, 390]]) {
    const { p, ctx, errs } = await seite(browser, url, { viewport: { width, height }, daily: false });
    assert.equal(await versteckt(p, 'daily'), true, 'Tagesbelohnung vor dem ersten Flug');
    assert.match(await p.textContent('#age'), /ab 6 Jahren/);
    await p.tap('#start'); await p.waitForTimeout(300);
    // Feuern und Zielen mit echtem Touch (CDP) bis zum Schritt mit dem Wächter
    const c = await ctx.newCDPSession(p), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    await touch('touchStart', width / 2, height - 30); await p.waitForTimeout(800);
    await touch('touchMove', width / 2 + 150, height - 60);
    await p.waitForFunction(() => __dbg.G().tut === 3, null, { timeout: 5000 });
    await touch('touchEnd'); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/12-waechter-${width}x${height}.png` });
    const m = await p.evaluate(() => {
      const g = __dbg.G(), e = g.tutE, fw = Math.min(innerWidth, innerHeight * 0.62), S = fw / 400, r = document.getElementById('tut').getBoundingClientRect();
      return { x: (innerWidth - fw) / 2 + e.x * S, y: e.y * S, r: (e.r + 8) * S, k: { l: r.left, r: r.right, t: r.top, b: r.bottom } };
    });
    const frei = m.x - m.r > m.k.r || m.x + m.r < m.k.l || m.y - m.r > m.k.b || m.y + m.r < m.k.t;
    assert.ok(frei, `Karte verdeckt den Wächter bei ${width}x${height}: ${JSON.stringify(m)}`);
    if (width === 390) {
      // Nach dem ersten Flug erscheint die Tagesbelohnung im Hangar
      await p.tap('#tutSkip'); await p.tap('#pauseBtn'); await p.tap('#quit'); await p.waitForTimeout(200);
      assert.equal(await versteckt(p, 'daily'), false, 'Tagesbelohnung fehlt nach dem ersten Flug');
      await p.tap('#dailyBtn'); assert.equal((await stand(p)).daily.last, heute());
    }
    assert.deepEqual(errs, []); await ctx.close();
  }
  // „Nochmal“ ohne Dreh: sofort sichtbar, Basis wird gutgeschrieben
  const { p, ctx, errs } = await seite(browser, url, { viewport: { width: 360, height: 640 }, save: { tut: 1, credits: 100, best: 20, runs: 5, daily: { last: heute(), streak: 1 } } });
  const sterben = async () => { await p.evaluate(() => { __dbg.G().shield = 0; __dbg.dmg(1e6); }); await p.waitForFunction(() => !document.getElementById('over').hidden); await p.waitForTimeout(700); };
  await p.tap('#start'); await p.waitForTimeout(200); await sterben();
  await p.screenshot({ path: out + '/12-ergebnis.png' });
  const vor = (await stand(p)).credits;
  await p.tap('#again'); await p.waitForTimeout(200);
  assert.equal(await versteckt(p, 'over'), true); assert.equal(await p.evaluate(() => __dbg.G().dead), false);
  assert.equal((await stand(p)).credits, vor + 10, 'Basis ohne Dreh fehlt');
  // Während die Walzen laufen verlassen: Gewinn ist gutgeschrieben, kein Fehler, keine zweite Auszahlung
  await sterben(); const v2 = (await stand(p)).credits;
  await p.tap('#spin'); const v3 = (await stand(p)).credits; assert.ok(v3 >= v2 + 10);
  await p.tap('#toHangar'); await p.waitForTimeout(2400);
  assert.equal((await stand(p)).credits, v3); assert.equal(await versteckt(p, 'hangar'), false);
  assert.deepEqual(errs, []); await ctx.close();
};
