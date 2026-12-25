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
    const blind = lauf(i, 'blind', 120, w).ok, gut = lauf(i, 'gut', 60, w).ok, anf = lauf(i, 'anf', 80, w).ok;
    assert.ok(blind <= 10, `${d.id}: blind ${blind} %`); assert.ok(gut >= 88, `${d.id}: geübt ${gut} %`); assert.ok(anf >= (i < 5 ? 28 : 12), `${d.id}: Anfänger ${anf} %`);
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
  // Neustart behält Sterne, Hilfe bremst den Schwamm, Wertung
  assert.equal(KR.neuerRaum(2, { an: 3 }).s.filter(s => s.an).length, 3);
  const A = KR.neuerRaum(1), B = KR.neuerRaum(1, { hilfe: true }); ruhig(A, 5); ruhig(B, 5); assert.ok(B.sy < A.sy * 0.6);
  assert.deepEqual([0, 1, 2, 4, 5].map(n => KR.wertung({ daneben: n })), [3, 3, 2, 2, 1]);
};
if (require.main === module) module.exports().then(() => console.log('✓ Kreide-Regeln'), e => { console.error(e); process.exit(1); });
