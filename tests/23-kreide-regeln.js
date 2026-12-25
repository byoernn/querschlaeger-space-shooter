// Kreidedimension ohne Browser: jeder Raum ist lösbar, blindes Schießen genügt nicht, Regeln je Sternart, Boss, Feldprüfung der Räume.
// Läuft auch allein: node tests/23-kreide-regeln.js
const assert = require('assert/strict');
const KR = require('../js/kreide-regeln.js'), { winkel, breit, lauf } = require('../tools/kreide-bots.js');

module.exports = async () => {
  assert.equal(KR.RAEUME.length, 15); assert.equal(new Set(KR.RAEUME.map(d => d.id)).size, 15);
  KR.RAEUME.forEach((d, i) => {
    const w = winkel(d); w.forEach((l, j) => assert.ok(breit(l) >= 1.5, `${d.id}: Stern ${j + 1} hat nur ${breit(l)}° Trefferfenster`));
    for (const [x, y] of d.s) assert.ok(x >= 40 && x <= 360 && y >= 105 && y <= 460, `${d.id}: Stern außerhalb`);
    if (!i) { assert.equal(lauf(i, 'anf', 20, w).ok, 100, 'Raum 1 ist nicht verlierbar'); return; }
    const blind = lauf(i, 'blind', 120, w).ok, gut = lauf(i, 'gut', 60, w).ok, anf = lauf(i, 'anf', 80, w).ok, ruhig = lauf(i, 'ruhig', 40, w).ok;
    assert.ok(ruhig >= 80, `${d.id}: genau, aber ruhig gezielt ${ruhig} %`); // Zielen zählt, nicht Tempo
    assert.ok(blind <= 10, `${d.id}: blind ${blind} %`); assert.ok(gut >= 88, `${d.id}: geübt ${gut} %`); assert.ok(anf >= (i < 5 ? 35 : 18), `${d.id}: Anfänger ${anf} %`);
  });
  // Ein Schuss je Loslassen, hohle Sterne nur über die Wand
  const ruhig = (R, s, sammeln = []) => { for (let t = 0; t < s; t += 1 / 60) KR.schritt(R, 1 / 60, n => sammeln.push(n)); return sammeln; };
  let R = KR.neuerRaum(1); R.s[0].an = true; R.feuer = true; R.aim = Math.atan2(225 - 600, 60 - 200); let e = ruhig(R, 1.4);
  assert.equal(R.schuesse, 1, 'mehr als ein Schuss'); assert.ok(e.includes('hohl') && !e.includes('stern'), 'hohler Stern zählt direkt: ' + e);
  const vor = R.sy; R = KR.neuerRaum(1); R.s[0].an = true; const l = winkel(R.d)[1]; R.aim = l[l.length >> 1] * Math.PI / 180; R.feuer = true; e = ruhig(R, 1.4);
  assert.ok(e.includes('stern'), 'hohler Stern zählt nicht über die Wand'); assert.ok(vor > R.sy + 15, 'Fehlschuss senkt den Schwamm nicht');
  // Boss: saugt direkte Schüsse auf, die offene Seite entscheidet, verlierbar
  const boss = (vx, bn, offen) => { const r = KR.neuerRaum(4); r.boss.offen = offen; r.boss.td = 99; r.b.push({ x: r.boss.x, y: r.boss.y + 60, vx, vy: -600, b: bn }); ruhig(r, 0.2); return r.boss.hp; };
  assert.equal(boss(0, 0, 0), 6); assert.equal(boss(80, 1, 0), 5); assert.equal(boss(80, 1, -1), 5); assert.equal(boss(-80, 1, -1), 6);
  R = KR.neuerRaum(4); for (let k = 0; k < 9 && !R.weg; k++) { R.aim = -Math.PI / 2 - 0.02; R.feuer = true; ruhig(R, 1.2); } assert.ok(R.weg, 'Finale ist nicht verlierbar');
  // Keine Sackgasse: Verdeckt der Schwamm den nächsten Stern, zählt der nächste freie. Ist keiner frei, drückt ein Querschläger den Schwamm zurück
  R = KR.neuerRaum(2); R.s[0].an = true; R.sy = 160; assert.equal(KR.dran(R), 2); R.s.forEach((s, j) => { s.an = j !== 1; }); assert.equal(KR.dran(R), -1);
  R.b.push({ x: 200, y: 180, vx: 100, vy: -600, b: 1 }); e = ruhig(R, 0.1); assert.ok(e.includes('rueck') && !e.includes('daneben') && R.sy < 155, 'kein Ausweg: ' + e + R.sy);
  // Bahn unabhängig von der Bildrate
  const bahn = fps => { const r = KR.neuerRaum(1); r.aim = -0.8; r.feuer = true; for (let t = 0; t < fps * 0.7; t++) KR.schritt(r, 1 / fps, () => {}); return [r.b[0].x, r.b[0].y, r.b[0].b]; };
  const [b30, b120] = [bahn(30), bahn(120)]; assert.ok(b30[2] === b120[2] && Math.hypot(b30[0] - b120[0], b30[1] - b120[1]) < 6, 'Bahn hängt an der Bildrate: ' + b30 + ' / ' + b120);
  // Türszene: Tropfen wischt den letzten Stern, ist aber nicht verlierbar; Boss-Treffer bleiben zur Hälfte
  R = KR.neuerRaum(4); R.boss.hp = 0; R.s[0].an = R.s[1].an = true; e = ruhig(R, 12); assert.ok(e.includes('wisch') && !R.weg); assert.equal(KR.neuerRaum(4, { treffer: 2 }).boss.hp, 4);
  // Glimmender Stern: erlischt ohne den nächsten, bleibt mit ihm
  const gi = KR.RAEUME.findIndex(d => d.s.some(s => s[5])), gj = KR.RAEUME[gi].s.findIndex(s => s[5]);
  R = KR.neuerRaum(gi, { an: gj + 1 }); R.d = { ...R.d, sch: 0 }; e = ruhig(R, 9); assert.ok(e.includes('erlischt') && !R.s[gj].an);
  R = KR.neuerRaum(gi, { an: gj + 2 }); R.d = { ...R.d, sch: 0 }; e = ruhig(R, 9); assert.ok(R.s[gj].an, 'fester Stern erlischt');
  // Neustart behält Sterne, Hilfe bremst den Schwamm, Wertung
  assert.equal(KR.neuerRaum(2, { an: 3 }).s.filter(s => s.an).length, 3);
  const A = KR.neuerRaum(1), B = KR.neuerRaum(1, { hilfe: true }); ruhig(A, 5); ruhig(B, 5); assert.ok(B.sy < A.sy * 0.6);
  const f = h => { const r = KR.neuerRaum(1, { hilfe: h }); r.feuer = true; ruhig(r, 2); return r.sy; }; assert.ok(f(true) < f(false) * 0.6, 'Hilfe halbiert den Fehlschuss nicht');
  assert.deepEqual([0, 1, 2, 4, 5].map(n => KR.wertung({ daneben: n })), [3, 3, 2, 2, 1]);
};
if (require.main === module) module.exports().then(() => console.log('✓ Kreide-Regeln'), e => { console.error(e); process.exit(1); });
