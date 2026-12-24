// Lesbarkeit im Flug: eine Meldung zur Zeit, Belohnungen erst in der Kampfpause, Ziellinie stimmt mit der Geschossbahn überein.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');

const SAVE = { tut: 1, best: 40, runs: 9, credits: 0, up: { dmg: 20, rate: 15, multi: 3, bounce: 4 }, seen: { bp10: 1 }, daily: { last: heute(), streak: 1 } };

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: SAVE, viewport: { width: 390, height: 844 } });
  await p.tap('#start'); await p.evaluate(() => __dbg.setWave(3)); await p.waitForFunction(() => G.wave === 3 && G.queue.length);
  // Ziellinie gegen echte Bahn: je ein Hindernis, ein Geschoss, größter Abstand zur Linie in Feldpixeln
  const bahn = await p.evaluate(() => {
    const st = state; state = 'menu'; // Schleife anhalten
    const g = G, faelle = {
      frei: () => {}, metall: () => { const d = mkDebris(200, 300, 24, true, 0); d.vr = 0; g.deb.push(d); }, fels: () => { const d = mkDebris(200, 300, 24, false, 0); d.vr = 0; g.deb.push(d); },
      schild: () => { const e = mkEnemy('waechter', 200, 300, true); e.spd = e.amp = 0; g.en.push(e); }, spiegel: () => { const e = mkEnemy('spiegel', 200, 300, true); e.spd = e.amp = 0; g.en.push(e); },
    }, res = {};
    g.queue = [{ d: 1e9, type: 'drohne' }]; g.spawnT = 1e9; g.debrisT = 1e9; g.evQ = null;
    for (const k in faelle) {
      g.en = []; g.deb = []; g.bullets = []; g.boost = {}; faelle[k]();
      for (const e of g.en) { e.shoot = 0; e.hp = 1e9; }
      const a = k === 'frei' ? -1 : Math.atan2(300 - ship.y - 2, 208 - ship.x), pts = aimPath(a, g.ef.bounce, 900, 0);
      const b = mkBullet(ship.x + Math.cos(a) * 24, ship.y + 2 + Math.sin(a) * 24, a, { p: 0, sp: 0, ex: 0, eb: 0 }); g.bullets.push(b);
      let max = 0, len = 0; const dt = 1 / 240;
      while (!b.dead && len < 850 && b.y > -20) {
        g.firing = false; update(dt); len += Math.hypot(b.vx, b.vy) * dt;
        let m = 1e9; for (let i = 1; i < pts.length; i++) m = Math.min(m, segDist(b.x, b.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); max = Math.max(max, m);
      }
      res[k] = { max: Math.round(max * 10) / 10, knicke: pts.marks.length, stop: !!pts.stop };
    }
    g.en = []; g.deb = []; g.bullets = []; state = st; return res;
  });
  for (const k in bahn) assert.ok(bahn[k].max < 14, `Ziellinie weicht ab (${k}): ${JSON.stringify(bahn[k])}`);
  assert.equal(bahn.fels.stop, true); for (const k of ['metall', 'schild', 'spiegel']) assert.ok(bahn[k].knicke >= 1, k + ' lenkt die Linie nicht um');
  // Belohnungen im Kampf: warten, dann nacheinander in der Pause
  await p.evaluate(() => { G.spawnT = 1e9; G.msgQ = []; for (const m of save.mis) G.misNote[m.id] = 1; toast('A', 'a', '#fff', ['A']); toast('B', 'b', '#fff', ['B']); banner('Ereignis', 'x', 1); });
  assert.equal(await p.evaluate(() => document.getElementById('toast').hidden), true, 'Belohnung mitten im Kampf');
  await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => document.getElementById('toast').hidden), true);
  await p.evaluate(() => { window.log = []; G.fast = false; G.queue = []; G.en = []; const w = G.wave; const iv = setInterval(() => { const b = +getComputedStyle(document.getElementById('banner')).opacity > 0.05, t = !document.getElementById('toast').hidden; log.push([b, t, document.getElementById('toastT').textContent]); if (!G || G.wave > w) clearInterval(iv); }, 50); });
  await p.waitForFunction(() => G.wave === 4, null, { timeout: 15000 });
  const log = await p.evaluate(() => window.log);
  assert.ok(!log.some(x => x[0] && x[1]), 'Banner und Belohnung zugleich im Bild');
  assert.ok(log.some(x => x[1] && x[2] === 'A') && log.some(x => x[1] && x[2] === 'B'), 'Belohnung in der Pause fehlt: ' + JSON.stringify([...new Set(log.map(String))]));
  // Volle späte Welle als Bild
  await p.evaluate(() => { __dbg.setWave(34); G.st.hull = G.hull = 1e9; for (const k of ['split', 'ricochet', 'blitz']) { addMod(k); addMod(k); } });
  await p.waitForFunction(() => G.wave === 34); await p.evaluate(() => { G.firing = G.aimed = true; G.aim = -1.1; G.touch = { x: 150, y: 780 }; for (const q of G.queue) q.d *= 0.3; for (const e of G.en) e.hp *= 50; });
  await p.waitForTimeout(6000); await p.screenshot({ path: out + '/16-spaet.png' });
  await p.evaluate(() => { G.en = []; G.deb = []; const d = mkDebris(230, 380, 24, true, 0), e = mkEnemy('waechter', 120, 250, true); e.spd = e.amp = 0; e.hp = 1e9; G.deb.push(d); G.en.push(e); G.bullets = []; G.st.multi = 1; G.mods = {}; G.aim = Math.atan2(380 - ship.y, 238 - ship.x); G.queue = [{ d: 1e9, type: 'drohne' }]; G.spawnT = 1e9; });
  await p.waitForTimeout(400); await p.screenshot({ path: out + '/16-ziellinie.png' });
  assert.deepEqual(errs, []); await ctx.close();
};
