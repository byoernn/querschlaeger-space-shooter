// Kulissen je Sektor, Ausbaustufen des Schiffs, scharfe Zeichenfläche mit Rückfall. Legt Bilder aller Sektoren ab.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

const STUFEN = [{}, { dmg: 6 }, { dmg: 15, rate: 10 }, { dmg: 40, rate: 20 }];

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, best: 60, runs: 9, up: STUFEN[2], maxSec: 6, daily: { last: heute(), streak: 1 } }, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  assert.equal(await p.evaluate(() => cv.width), 390 * 3, 'Zeichenfläche nicht in voller Schärfe');
  for (const [i, up] of STUFEN.entries()) assert.equal(await p.evaluate(u => { save.up = u; return shipTier(); }, up), i);
  await p.tap('#start'); await p.waitForTimeout(200);
  // Rückfall: 2 s mit 30 Bildern je Sekunde, danach wächst die Fläche nicht wieder
  const w = await p.evaluate(() => { dprMax = 3; resize(); shN = shT = 0; const a = []; for (let i = 0; i < 130; i++) sharpCheck(1 / 60); a.push(cv.width); shN = shT = 0; for (let i = 0; i < 70; i++) sharpCheck(1 / 30); a.push(cv.width); return a; });
  assert.deepEqual(w, [1170, 780]);
  for (let s = 0; s < 6; s++) {
    await p.evaluate(s => { G.tier = Math.min(3, s); __dbg.setWave(s * 10 + 3); }, s);
    await p.waitForFunction(s => G.wave === s * 10 + 3 && bgK >= 1, s, { timeout: 15000 });
    await p.evaluate(() => { G.hull = G.st.hull = 1e9; hideMsg(); });
    await p.waitForTimeout(700); await p.screenshot({ path: `${out}/17-sektor-${s + 1}.png` });
    assert.ok(await p.evaluate(s => kulOf(s).every(l => l.length && l.every(({ o }) => { const d = o.getContext('2d').getImageData(0, 0, o.width, o.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) if (d[i]) n++; return n > 50; })), s), 'Leere Kulisse in Sektor ' + (s + 1));
  }
  // Meteorschauer im Eisring: Felsen haben dort eine eigene Farbe (vorher brach das Zeichnen ab)
  assert.ok(await p.evaluate(() => { const s = G.sec; G.sec = 2; const d = mkDebris(200, 200, 15, false, 20, false); G.sec = s; G.deb.push(d); return d.cols.length === 2; }));
  // Boss zerfällt, Zeitlupe endet von selbst
  const b = await p.evaluate(() => { G.en = []; G.deb = []; G.sec = 3; spawnBoss(); const e = G.boss; e.y = 260; e.hp = 0; kill(e, {}); return { n: G.wreck.length, slow: G.slow }; });
  assert.equal(b.n, 12); assert.ok(b.slow > 0.5);
  await p.waitForTimeout(500); await p.screenshot({ path: `${out}/17-boss.png` });
  await p.waitForFunction(() => G.slow === 0, null, { timeout: 5000 });
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/17-quer.png` });
  assert.ok(await p.evaluate(() => Object.keys(kulCache).length <= 3), 'Kulissen werden nicht freigegeben');
  assert.deepEqual(errs, []); await ctx.close();
};
