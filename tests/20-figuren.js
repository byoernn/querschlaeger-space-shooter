// Figuren: jede Art und jeder Boss zeichnet sich, bleibt in der Größe ihrer Trefferfläche und schnell genug. Legt Bilder ab.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, best: 60, runs: 9, daily: { last: heute(), streak: 1 } }, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  // Ausdehnung: sichtbare Pixel (Deckkraft über 60 %) im Verhältnis zum Trefferradius
  const m = await p.evaluate(() => {
    const o = document.createElement('canvas'); o.width = o.height = 400; const c = o.getContext('2d', { willReadFrequently: true }), res = {};
    const mess = (n, r, fn) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 400, 400); c.translate(200, 200); c.save(); fn(); c.restore(); const d = c.getImageData(0, 0, 400, 400).data; let max = 0, n2 = 0; for (let i = 0; i < 160000; i++) if (d[i * 4 + 3] > 150) { n2++; max = Math.max(max, Math.hypot(i % 400 - 200, (i / 400 | 0) - 200)); } res[n] = [+(max / r).toFixed(2), +(n2 / (Math.PI * r * r)).toFixed(2)]; };
    for (const k in ET) if (FIG.kennt(k)) mess(k, ET[k].r * 3, () => FIG.gegner(c, k, ET[k].r * 3, 1, 1.2, ET[k].col));
    for (const f of ['boot', 0, 1, 2, 3, 4, 5]) mess('boss ' + f, 90, () => FIG.boss(c, f, 90, 1));
    return res;
  });
  if (process.env.MESSEN) console.log(JSON.stringify(m));
  assert.equal(Object.keys(m).length, 17, Object.keys(m).join());
  for (const k in m) { assert.ok(m[k][0] >= 0.9 && m[k][0] <= 1.75, `${k}: Ausdehnung ${m[k][0]} × Radius`); assert.ok(m[k][1] > 0.35, `${k}: zu wenig Fläche ${m[k][1]}`); }
  // Alle Bosse im Spiel
  await p.tap('#start'); await p.waitForTimeout(200);
  for (const [i, w] of [5, 10, 20, 30, 40, 50, 60].entries()) {
    await p.evaluate(w => { const g = G; g.wave = w; g.st.hull = g.hull = 1e9; g.queue = []; g.en = []; g.deb = []; g.eb = []; g.caps = []; g.between = 999; g.sec = (Math.ceil(w / 10) - 1) % 6; spawnBoss(); g.boss.y = 230; g.boss.atk = 99; hideMsg(); }, w);
    assert.equal(await p.evaluate(() => String(G.boss.fig)), i ? String(i - 1) : 'boot');
    await p.waitForTimeout(250); await p.screenshot({ path: `${out}/20-boss-${i}.png`, clip: { x: 60, y: 90, width: 270, height: 270 } });
  }
  // Volle Welle mit allen Arten
  const ms = await p.evaluate(() => {
    G.en = []; G.boss = null; const k = Object.keys(ET).filter(FIG.kennt); for (let i = 0; i < 40; i++) { const e = mkEnemy(k[i % k.length], 40 + i % 7 * 53, 100 + (i / 7 | 0) * 75); e.elite = null; G.en.push(e); }
    const t = performance.now(); for (let i = 0; i < 20; i++) { for (const e of G.en) drawEnemy(e); ctx.getImageData(0, 0, 1, 1); } return (performance.now() - t) / 20;
  });
  await p.evaluate(() => { state = 'pause'; }); await p.waitForTimeout(100); await p.screenshot({ path: out + '/20-welle.png' });
  if (process.env.MESSEN) console.log('40 Gegner: ' + ms.toFixed(1) + ' ms');
  assert.ok(ms < 40, '40 Gegner brauchen ' + ms.toFixed(1) + ' ms je Bild');
  assert.deepEqual(errs, []); await ctx.close();
};
