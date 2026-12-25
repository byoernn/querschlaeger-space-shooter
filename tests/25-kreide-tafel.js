// Kreidedimension, später: Wahl im Flug, Belohnung, Kreidetafel im Hangar, Zeichenzeit, Feldprüfung, kleine Bildschirme, Zielmodus „Direkt“.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');
const SAVE = { tut: 1, best: 20, runs: 6, credits: 100, daily: { last: heute(), streak: 1 } }, V = { viewport: { width: 390, height: 844 } };
const kreide = k => ({ ...SAVE, kreide: { gesehen: 1, raum: 0, fertig: 0, w: {}, lauf: null, ...k } });

module.exports = async ({ browser, url, out }) => {
  // Spätere Begegnung: fragt, zwei Bilder, Belohnung Hülle
  const q = await seite(browser, url, { save: { ...kreide({ raum: 5, fertig: 1, w: { drachen: 3 } }), shape: 'kreide', owned: { shape: ['pfeil', 'kreide'], color: ['eis'] } }, ...V }), z = f => q.p.waitForFunction(new Function('return (' + f + ')'), null, { timeout: 12000 });
  await q.p.tap('#start'); await q.p.evaluate(() => { __dbg.setWave(17); }); await z('G.wave === 17'); await q.p.evaluate(() => { G.queue = []; G.en = []; G.hull = 30; G.credits = 0; }); await z("state === 'kreide' && !document.getElementById('krCard').hidden");
  await q.p.reload(); await q.p.waitForTimeout(400); await q.p.tap('#contGo'); await z("state === 'kreide' && !document.getElementById('krCard').hidden"); // Frage übersteht das Neuladen
  await q.p.waitForTimeout(500); await q.p.screenshot({ path: out + '/24-frage.png' }); await q.p.locator('#krCardB .main').tap(); await z("K.ph === 'text'"); await q.p.waitForTimeout(300); await q.p.tap('#krSay');
  for (const n of [0, 1]) { await q.p.waitForFunction(n => K.pos === n && K.ph === 'spiel', n, { timeout: 9000 }); await q.p.evaluate(() => { K.R.s.forEach(s => { s.an = true; }); K.R.ende = 0.01; KR_MELD.fertig(); }); }
  await z("K && K.ph === 'heim' && !document.getElementById('krCard').hidden");
  await q.p.reload(); await q.p.waitForTimeout(400); await q.p.tap('#contGo'); await z("state === 'kreide' && !document.getElementById('krCard').hidden"); // Belohnung geht beim Neuladen nicht verloren
  await q.p.waitForTimeout(450); await q.p.locator('#krCardB .ghost').tap(); await z("state === 'play'"); const g = await q.p.evaluate(() => [G.hull, G.credits, G.st.hull, save.run.credits, save.kreide.lauf]);
  assert.equal(g[0], 30 + g[2] * 0.4); assert.ok(g[1] >= 182 && g[3] === g[1], 'Credits: ' + g); assert.equal(g[4], null); await q.p.waitForTimeout(600); await q.p.screenshot({ path: out + '/24-begleiter.png' });
  // Kreidetafel: Übung starten, Tab und Sperren; Zeichenzeit je Raum
  await q.p.evaluate(() => { bankRun(); toHangar(); }); await q.p.locator('[data-t=tafel]').tap(); assert.equal(await q.p.locator('.krT').count(), 15); assert.ok(await q.p.locator('.krT:disabled').count() >= 5);
  await q.p.locator('[data-kr="1"]').tap(); await z("K && K.ph === 'spiel'"); await q.p.evaluate(() => { K.R.s.forEach(s => { s.an = true; }); K.R.daneben = 3; K.R.ende = 0.01; KR_MELD.fertig(); }); await z("K.ph === 'karte'"); assert.equal(await q.p.evaluate(() => save.kreide.w.fisch), 2); await q.p.waitForTimeout(300); await q.p.screenshot({ path: out + '/24-ergebnis.png' });
  const zeit = await q.p.evaluate(() => { const r = []; K.pause = true; for (let i = 0; i < 15; i++) { const R = KR.neuerRaum(i); for (let j = 0; j < 40; j++) { R.feuer = j % 25 === 0; KR.schritt(R, 1 / 60, () => {}); } KB.raum(ctx, R, { ziel: true, stummel: 1 }); ctx.getImageData(0, 0, 1, 1); const t = performance.now(); for (let j = 0; j < 12; j++) { R.t += 0.02; KB.raum(ctx, R, { ziel: true, stummel: 1 }); ctx.getImageData(0, 0, 1, 1); } r.push((performance.now() - t) / 12); } K.pause = false; return r; });
  if (process.env.MESSEN) console.log('ms je Bild', zeit.map(x => x.toFixed(1)).join(' ')); assert.ok(Math.max(...zeit) < 40, 'Zeichenzeit: ' + zeit);
  // Bestzeit nur bei 3 Sternen
  assert.equal(await q.p.evaluate(() => save.kreide.z.fisch), undefined); await q.p.evaluate(() => kreideStart('uebung', 'hangar', [1])); await z("K.ph === 'spiel' && K.zeit > 0.2"); await q.p.evaluate(() => { K.R.s.forEach(s => { s.an = true; }); K.R.ende = 0.01; KR_MELD.fertig(); }); await z("K.ph === 'karte'");
  assert.ok(await q.p.evaluate(() => save.kreide.w.fisch === 3 && save.kreide.z.fisch > 0 && K.ziel && document.getElementById('krCardX').textContent.includes('✦'))); await q.p.waitForTimeout(300); await q.p.screenshot({ path: out + '/25-bestzeit.png' });
  await q.p.waitForTimeout(400); await q.p.locator('#krCardB .ghost').last().tap(); await z("state === 'menu'"); assert.deepEqual(q.errs, []); await q.ctx.close();

  // Feldprüfung: Unsinn im Spielstand; Englisch; kleines und quer gehaltenes Handy mit Zielmodus „Direkt“
  for (const [w, h] of [[320, 568], [844, 390]]) {
    const r = await seite(browser, url, { save: { ...kreide({ raum: 'x', w: { fisch: 99, nix: 2 }, z: { fisch: 12.5, boot: 'x', nix: 1 }, lauf: { art: 'quatsch' } }), opt: { aim: 'direct' } }, viewport: { width: w, height: h }, locale: 'en-US' });
    assert.deepEqual(await r.p.evaluate(() => save.kreide), { gesehen: 1, raum: 0, fertig: 0, w: { fisch: 3 }, z: { fisch: 12.5 }, lauf: null });
    await r.p.evaluate(() => kreideStart('uebung', 'hangar', [2])); await r.p.waitForFunction(() => K.ph === 'spiel' && K.t > 0.7); const m = await r.p.evaluate(() => { const m = KB.mass(); return { ox: m.ox, k: m.k, oy: m.oy, st: Math.min(...K.R.s.map(s => s.y)) * m.k + m.oy, hud: document.getElementById('krPauseBtn').getBoundingClientRect().bottom, b: VH }; });
    assert.ok(m.st > m.hud, 'Anzeige verdeckt einen Stern: ' + JSON.stringify(m)); assert.ok(m.oy + 600 * m.k < m.b - 60, 'kein Platz für den Daumen');
    await r.p.mouse.move(m.ox + 90 * m.k, m.oy + 370 * m.k); await r.p.mouse.down(); await r.p.waitForTimeout(120); const a = await r.p.evaluate(() => K.R.aim); assert.ok(Math.abs(a - Math.atan2(-230, -110)) < 0.02, 'Direkt zielt falsch'); await r.p.screenshot({ path: `${out}/24-${w}.png` }); await r.p.mouse.up();
    assert.deepEqual(r.errs, []); await r.ctx.close();
  }
};
