// Querschläger fangen kleine Schüsse ab, direkte Schüsse nicht. Auf langsamen Geräten senkt das Spiel die Grafik in Stufen.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: { tut: 1, best: 5, runs: 3, daily: { last: heute(), streak: 1 } }, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.tap('#start'); await p.waitForTimeout(300);
  const probe = (bn, orb) => p.evaluate(([bn, orb]) => {
    state = 'pause'; G.en = []; G.deb = []; G.caps = []; G.queue = []; G.between = 999; G.eb = []; G.bullets = []; G.rs = {};
    eshot(200, 300, Math.PI / 2, 0, 5, orb); G.bullets.push(mkBullet(200, 330, -Math.PI / 2, { bn }));
    for (let i = 0; i < 6; i++) update(1 / 60);
    return { schuss: G.eb.length, geschoss: G.bullets.length, zahl: G.rs.abwehr | 0 };
  }, [bn, orb]);
  assert.deepEqual(await probe(0, false), { schuss: 1, geschoss: 1, zahl: 0 }, 'direkter Schuss fängt ab');
  assert.deepEqual(await probe(1, false), { schuss: 0, geschoss: 1, zahl: 1 }, 'Querschläger fängt nicht ab oder verschwindet');
  assert.equal((await probe(0, true)).schuss, 0, 'Plasmakugel hält stand');
  // Sparstufen: 40 Bilder je Sekunde sind zu wenig, 60 genügen
  const stufen = await p.evaluate(() => { const r = [], lauf = f => { shN = shT = 0; for (let i = 0; i < f * 2.2; i++) sharpCheck(1 / f); r.push([sparStufe, DPR, FIG.sparsam]); }; sparStufe = 0; FIG.sparsam = false; shN = shT = 0; dprMax = 3; resize(); lauf(60); lauf(40); lauf(60); lauf(40); lauf(40); lauf(40); return r; });
  assert.equal(JSON.stringify(stufen), JSON.stringify([[0, 3, false], [1, 2, false], [1, 2, false], [2, 2, true], [3, 1.5, true], [3, 1.5, true]]));
  await p.evaluate(() => { for (const e of [0, 1, 2]) G.en.push(mkEnemy(['jaeger', 'panzer', 'minen'][e], 100 + e * 90, 260)); }); await p.waitForTimeout(150); await p.screenshot({ path: out + '/22-sparsam.png' });
  // Anzeige beim Boss: Name, Leiste, Credits, Kette und Pause überdecken sich nicht
  const quer = await p.evaluate(() => {
    G.wave = 60; G.sec = 5; G.en = []; spawnBoss(); G.credits = 8888; G.combo = 28; G.comboT = 2; hud();
    const el = ['#hCr', '#pauseBtn', '#combo', '#bossName', '#bossbar .bar'].map(q => [q, document.querySelector(q).getBoundingClientRect()]), r = [];
    el.forEach(([n, a], i) => el.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) r.push(n + ' × ' + m); })); return r;
  });
  assert.deepEqual(quer, []);
  assert.deepEqual(errs, []); await ctx.close();
};
