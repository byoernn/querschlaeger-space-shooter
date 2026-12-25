// Feldprüfung: alter Spielstand bleibt vollständig, beschädigte Felder verhindern weder Start noch Flug noch Import.
const assert = require('assert/strict');
const fs = require('fs');
const { seite, heute } = require('./helfer');

const ALT = { credits: 1234.5, best: 46, runs: 30, up: { dmg: 20, rate: 10 }, sp: { nova: 2, laser: 1 }, equip: 'laser', gun: 'lanze', guns: ['blaster', 'lanze'], gun2: 'blaster', def: 'stahl', defs: ['stahl'], parts: [], partsOn: [], pilot: 'rekrut', pilots: ['rekrut'],
  haz: { panzer: true }, stars: 3, starsTot: 9, prest: 1, perk: { credit: 2 }, shape: 'pfeil', color: 'eis', owned: { shape: ['pfeil'], color: ['eis', 'aurora'] }, stats: { kills: 420, bank: 30 },
  mis: [{ id: 'kills', n: 60, prog: 12, done: false }, { id: 'bank', n: 15, prog: 15, done: true }, { id: 'caps', n: 5, prog: 0, done: false }], misDone: 4, xp: 9000, rank: 9, ach: { w10: true }, achAt: { w10: '2026-12-20T10:00:00.000Z', w20: '2026-12-20T10:00:00.000Z', w30: '2026-12-20T10:00:00.000Z', w45: '2026-12-20T10:00:00.000Z' },
  daily: { last: heute(), streak: 3 }, seen: { tab_spezial: 1, eqPilots: 1, bp10: 1 }, intel: { drohne: 20 }, intelSeen: { drohne: 1 }, tut: 1, maxSec: 4, opt: { sound: false, side: 'left', auto: true, aim: 'direct', vib: false, mus: 0.2, sfx: 0.3, shake: false, lang: 'de' } };
const KAPUTT = [
  { ...ALT, equip: 'gibtsnicht', gun: 7, gun2: 'x', def: {}, pilot: null, shape: 'x', color: [], daily: null, mis: [null, { id: 'x' }, 5], opt: null, owned: null, stats: null },
  { ...ALT, up: { dmg: 'viel', x: 3 }, sp: [], perk: 5, guns: null, defs: 'a', parts: { a: 1 }, partsOn: null, pilots: null, seen: null, intel: null, intelSeen: 3, ach: null, achAt: { w10: 5 }, haz: 1, xp: null, rank: 'x', stars: null, opt: { mus: 'laut', aim: 3 } },
  { ...ALT, run: { wave: 'x' } }, { ...ALT, run: { wave: 9, mods: { gibtsnicht: 3, shield: 999 }, rs: null, hull: null, parts: [1], open: true } },
];

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: ALT });
  const lies = () => p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')));
  const setze = async s => { await p.evaluate(x => localStorage.setItem('querschlaeger.v1', JSON.stringify(x)), s); await p.reload(); await p.waitForTimeout(300); };
  // Alter Stand ohne run: nach dem Speichern sind alle Felder unverändert
  await p.tap('#tabs [data-t=optionen]'); await p.tap('[data-opt=shake]'); await p.waitForTimeout(100);
  const s = await lies(); s.opt.shake = false; delete s.run;
  assert.equal(s.opt.stummel, true, 'neue Option fehlt'); delete s.opt.stummel; // seit 0.27.0, alte Spielstände kennen sie nicht
  for (const k in ALT) if (k !== 'seen') assert.deepEqual(s[k], ALT[k], 'Feld verändert: ' + k);
  for (const k in ALT.seen) assert.equal(s.seen[k], ALT.seen[k], 'seen verändert: ' + k);
  // Beschädigte Stände: Spiel startet, alle Tabs öffnen sich, ein Flug beginnt
  for (const [i, k] of KAPUTT.entries()) {
    await setze(k);
    if (await p.evaluate(() => !document.getElementById('cont').hidden)) { await p.tap('#contGo'); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => __dbg.G().wave), 8); await p.tap('#pauseBtn'); await p.tap('#quit'); }
    await p.evaluate(() => { if (!document.getElementById('daily').hidden) document.getElementById('dailyBtn').click(); });
    assert.equal(await p.textContent('#hgBest'), '46', 'Stand ' + i);
    await p.evaluate(() => [...document.querySelectorAll('#tabs button')].filter(b => !b.hidden).forEach(b => b.click()));
    await p.tap('#start'); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => __dbg.G().hull > 0), 'Flug startet nicht, Stand ' + i);
    assert.deepEqual(errs, [], 'Stand ' + i);
  }
  // Import: beschädigte Felder werden repariert, unbrauchbare Zahlen abgelehnt
  const datei = out + '/14-datei.json', lade = async sv => {
    fs.writeFileSync(datei, JSON.stringify({ game: 'querschlaeger', v: 1, save: sv }));
    await p.evaluate(() => document.querySelector('#tabs [data-t=optionen]').click());
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.tap('[data-opt=restore]')]); return fc;
  };
  await setze(ALT);
  await (await lade({ ...ALT, best: -5 })).setFiles(datei); await p.waitForTimeout(300);
  assert.equal((await lies()).best, 46); assert.equal(await p.textContent('[data-opt=restore]'), 'Keine Querschläger-Sicherung');
  p.once('dialog', d => d.accept());
  const fc = await lade({ ...KAPUTT[0], best: 50 });
  await Promise.all([p.waitForEvent('load'), fc.setFiles(datei)]); await p.waitForTimeout(400);
  const n = await lies(); assert.equal(n.best, 50); assert.equal(n.equip, 'nova'); assert.equal(n.gun, 'blaster'); assert.equal(n.up.dmg, 20);
  assert.deepEqual(errs, []); await ctx.close();
};
