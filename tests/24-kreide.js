// Kreidedimension, erster Besuch: Einstieg im Flug, Touch, Abbruch, Fehlversuche, Pause, Neuladen, Überspringen.
const assert = require('assert/strict');
const { seite, heute } = require('./helfer');
const SAVE = { tut: 1, best: 20, runs: 6, credits: 100, daily: { last: heute(), streak: 1 } }, V = { viewport: { width: 390, height: 844 } };

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: SAVE, ...V });
  p.setDefaultTimeout(8000); const fn = f => new Function('return (' + f + ')'), zu = f => p.waitForFunction(fn(f), null, { timeout: 12000 }), cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
  const welle = async n => { await p.evaluate(n => { __dbg.setWave(n); }, n); await zu(`G.wave === ${n}`); await p.evaluate(() => { G.queue = []; G.en = []; }); };
  const texte = async () => { while (await p.evaluate(() => K.ph === 'text')) { await p.waitForTimeout(300); await p.tap('#krSay'); } };
  const texteWarten = async () => { await zu("K.ph === 'text'"); await texte(); };
  /** Zieht vom Schiff aus in die Gegenrichtung des Winkels und lässt los. */
  const schiess = async (a, los = 'touchEnd') => {
    const [x, y] = await p.evaluate(() => { const m = KB.mass(); return [m.ox + 200 * m.k, m.oy + 600 * m.k]; }), dx = -Math.cos(a) * 105, dy = -Math.sin(a) * 105;
    await touch('touchStart', x + dx * 0.5, y + dy * 0.5); await touch('touchMove', x + dx * 0.8, y + dy * 0.8); await touch('touchMove', x + dx, y + dy); await p.waitForTimeout(90);
    if (los === 'zurueck') await touch('touchMove', x + 5, y + 5); await touch(los === 'zurueck' ? 'touchEnd' : los);
  };
  // Welle 10 löst nichts aus, Welle 11 schon; der Flug bleibt unverändert
  await p.tap('#start'); await p.evaluate(() => { G.wave = 10; G.cardsPending = 0; }); assert.equal(await p.evaluate(() => kreideFaellig()), false);
  await welle(11); await zu("state === 'kreide'"); const flug = () => p.evaluate(() => JSON.stringify([G.wave, G.credits, G.hull, G.shield, G.mods, G.kills])); const vorher = await flug();
  await zu("K.ph === 'text'"); assert.equal(await p.evaluate(() => save.kreide.lauf.art), 'story'); await p.waitForTimeout(300); await p.screenshot({ path: out + '/24-text.png' }); await texte();
  // Echte Wischgeste: genau ein Schuss beim Loslassen, Zurückziehen bricht ab
  await p.waitForTimeout(700); await schiess(-1.2, 'zurueck'); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => K.R.schuesse), 0, 'Abbruch schießt');
  { const y = await p.evaluate(() => KB.mass().oy + 300 * KB.mass().k); await touch('touchStart', 195, y); await p.waitForTimeout(120); await p.screenshot({ path: out + '/24-falsch.png' }); await touch('touchEnd'); await p.waitForTimeout(80); assert.equal(await p.evaluate(() => K.R.schuesse), 0, 'Tipp über dem Schiff schießt'); }
  await schiess(-1.2, 'touchCancel'); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => K.R.schuesse), 0, 'touchCancel schießt');
  for (let j = 0; j < 5; j++) { const a = await p.evaluate(j => { const s = K.R.s[j]; return Math.atan2(s.y - 600, s.x - 200); }, j); await schiess(a); await p.waitForFunction(j => K.R.s[j].an, j, { timeout: 3000 }); }
  assert.equal(await p.evaluate(() => K.R.schuesse), 5); await zu('K.R.ende > 1.2'); await p.screenshot({ path: out + '/24-drachen.png' });
  assert.deepEqual(await p.evaluate(() => [save.kreide.raum, save.kreide.w.drachen]), [1, 3]); await zu("K.ph === 'text'");
  // Neuladen: Mission geht in Raum 2 weiter
  await p.reload(); await p.waitForTimeout(400); await p.tap('#contGo'); await zu("state === 'kreide' && K.ph === 'text'"); assert.equal(await p.evaluate(() => K.pos), 1); assert.ok(await p.isVisible('#krPauseBtn'), 'Pause fehlt nach dem Loch'); await texte(); await p.waitForTimeout(700);
  // Pause bei verdecktem Fenster, nichts läuft weiter
  await p.tap('#krPauseBtn'); const t0 = await p.evaluate(() => K.R.sy); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => K.R.sy), t0, 'Pause hält den Schwamm nicht an'); await p.locator('#krCardB .main').tap();
  // Drei Fehlversuche: Hälfte bleibt, dann Hilfe, dann malt Stummel fertig, ohne Wertung
  await p.evaluate(() => { K.R.s.slice(0, 4).forEach(s => { s.an = true; }); K.R.best = 4; K.R.daneben = 7; K.R.sy = 401; }); await zu("K.ph === 'weg'"); await p.waitForTimeout(250); await p.screenshot({ path: out + '/24-weg.png' }); await zu("K.ph === 'spiel'");
  assert.equal(await p.evaluate(() => K.R.s.filter(s => s.an).length), 2); assert.deepEqual(await p.evaluate(() => [K.R.hilfe, K.R.daneben]), [false, 7]);
  await p.waitForTimeout(700); await p.evaluate(() => { K.R.sy = 401; }); await zu("K.fehl === 2 && K.ph === 'spiel'"); assert.equal(await p.evaluate(() => K.R.hilfe), true);
  await p.waitForTimeout(700); await p.evaluate(() => { K.R.sy = 401; }); await zu("K.ph === 'karte'"); await p.waitForTimeout(450); await p.locator('#krCardB .main').tap(); await zu("K.pos === 2 && K.ph === 'text'");
  assert.equal(await p.evaluate(() => save.kreide.w.fisch | 0), 0);
  // Überspringen: 2 Tipps, Flug unverändert, kommt im selben Flug nicht wieder
  await p.tap('#krSkip'); assert.equal(await p.evaluate(() => state), 'kreide'); await p.tap('#krSkip'); await zu("state === 'play'"); assert.equal(await flug(), vorher);
  assert.equal(await p.evaluate(() => { G.wave = 17; return kreideFaellig(); }), false); assert.equal(await p.evaluate(() => save.kreide.lauf), null);
  // Zwischenstand: Wertungssterne, Fehlschüsse und stehen gebliebene Hälfte überstehen auch zweimaliges Neuladen
  await p.evaluate(() => { save.kreide.raum = 2; kreideStart('story', 'flug', null, { sterne: 6, daneben: 5, an: 3, fehl: 1 }); });
  for (let i = 0; i < 2; i++) { await p.reload(); await p.waitForTimeout(400); await p.tap('#contGo'); await zu("K && K.R"); }
  assert.deepEqual(await p.evaluate(() => [K.sterne, K.R.daneben, K.R.s.filter(s => s.an).length, K.fehl]), [6, 5, 3, 1]); await texteWarten(); await zu("K.ph === 'spiel' && K.t > 0.6");
  // Finger liegt schon beim Neustart auf: Zielen geht ohne neues Aufsetzen
  { const m = await p.evaluate(() => KB.mass()), x = m.ox + 200 * m.k, y = m.oy + 700 * m.k; await p.evaluate(() => { K.R.sy = 401; }); await zu("K.ph === 'weg'"); await touch('touchStart', x, y); await zu("K.ph === 'spiel'"); await p.waitForTimeout(500); await touch('touchMove', x + 20, y); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => K.zielt), 1, 'toter Finger'); await touch('touchCancel'); }
  // Finale gewonnen, im Schlusstext überspringen: Abschluss und Belohnung bleiben. Neuladen auf der Karte, dann Abrechnen: Credits bleiben
  await p.evaluate(() => { save.kreide.raum = 4; kreideStart('story', 'flug'); K.t = 2.9; }); await texteWarten(); await zu("K.ph === 'spiel'"); await p.evaluate(() => { K.R.boss.hp = 0; K.R.s.forEach(s => { s.an = true; }); K.R.ende = 0.01; KR_MELD.fertig(); });
  assert.deepEqual(await p.evaluate(() => [save.kreide.fertig, save.kreide.raum, save.kreide.lauf.art, save.owned.shape.includes('kreide')]), [1, 5, 'lohn', true]);
  await zu("K.ph === 'text'"); await p.tap('#krSkip'); /* ein Tipp genügt, die Belohnung ist sicher */ await zu("!document.getElementById('krCard').hidden"); await p.waitForTimeout(500); await p.screenshot({ path: out + '/24-heim.png' });
  const c0 = await p.evaluate(() => [save.credits, save.run.credits, krPreis(save.run.wave, save.kreide.lauf.sterne)]); await p.reload(); await p.waitForTimeout(400); await p.tap('#contEnd'); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => save.credits), c0[0] + c0[1] + c0[2]); assert.equal(await p.evaluate(() => save.kreide.lauf), null);
  assert.deepEqual(errs, []); await ctx.close();
};
