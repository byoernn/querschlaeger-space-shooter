#!/usr/bin/env node
// Prüft die Räume der Kreidedimension mit Bots auf der echten Spiellogik. Aufruf: node tools/kreide-bots.js [Läufe je Bot] [Raumnummer]
// Fenster: Winkelbereich in Grad, in dem ein Schuss den Stern trifft. Bots: blind, ±7°, ±4°, ±2° Zielfehler, ruhig = ±2° mit 2,6 s Pause. Sie kennen die Winkel.
const KR = require('../js/kreide-regeln.js'), { RAEUME, SHIP } = KR;

/** Winkel (Grad) je Stern, die ihn mit den nötigen Abprallern treffen. */
function winkel(d) {
  const w = d.s.map(() => []);
  for (let g = -174; g <= -6; g += 0.25) {
    const b = KR.schuss(g * Math.PI / 180), h = new Set();
    for (let k = 0; k < 400 && b.b <= KR.MAXB && b.y > 0 && b.y < 760; k++) { KR.prall(b, d.l, 1 / 60); d.s.forEach((s, j) => { if (b.b >= s[2] && (b.x - s[0]) ** 2 + (b.y - s[1]) ** 2 < KR.RAD({ n: s[2] })) h.add(j); }); }
    h.forEach(j => w[j].push(g));
  }
  return w;
}
/** Winkel, die einen wandernden Stern ab jetzt treffen. */
function wandernd(R, j) {
  const s = R.s[j], l = [];
  for (let g = -174; g <= -6; g += 1) { const b = KR.schuss(g * Math.PI / 180); for (let k = 0; k < 100 && b.b <= KR.MAXB && b.y > R.sy; k++) { KR.prall(b, R.d.l, 1 / 60); if (b.b >= s.n && (b.x - s.mx - Math.sin((R.t + k / 60) * s.v) * s.w) ** 2 + (b.y - s.y) ** 2 < 330) { l.push(g); break; } } }
  return l;
}
/** Breitester zusammenhängender Bereich in Grad. */
const breit = l => { let m = 0, n = 0, v = -999; for (const g of l) { n = g - v <= 0.26 ? n + 0.25 : 0.25; v = g; m = Math.max(m, n); } return m; };
const BOTS = { blind: [0, 0.5, true], anf: [7, 1.6], mittel: [4, 1.3], gut: [2, 1], ruhig: [2, 2.6] };
function lauf(i, bot, n, w = winkel(RAEUME[i])) {
  const [err, pause, blind] = BOTS[bot]; let ok = 0, zeit = 0;
  for (let r = 0; r < n; r++) {
    const R = KR.neuerRaum(i); let t = 0, th = pause;
    while (!R.ende && !R.weg && t < 120) {
      t += 1 / 60;
      if ((th -= 1 / 60) <= 0 && !R.nass) {
        th = pause; let g = -174 + Math.random() * 168;
        if (!blind) {
          if (KR.imKampf(R)) { const B = R.boss, l = B.offen ? B.offen < 0 : Math.random() < 0.5, x = 200 + Math.sin(B.a + (0.8 + (Math.random() * 2 - 1) * err * 0.08) * KR.tempo(B)) * 95 /* Vorhalten gelingt nur ungefähr */; g = Math.atan2(B.y - SHIP.y, (l ? 32 - x : 768 - x) - SHIP.x) * 180 / Math.PI; }
          else { const j = KR.dran(R), l = j < 0 ? [-140, -40, -150, -30] : R.s[j].w ? wandernd(R, j) : w[j]; if (!l.length) { th = 0.1; continue; } g = l[l.length * Math.random() | 0]; }
          g += (Math.random() * 2 - 1) * err;
        }
        R.aim = g * Math.PI / 180; R.feuer = true;
      }
      KR.schritt(R, 1 / 60, () => {});
    }
    if (R.ende) ok++; zeit += t;
  }
  return { ok: Math.round(ok / n * 100), zeit: Math.round(zeit / n) };
}
module.exports = { winkel, breit, lauf };
if (require.main === module) {
  const n = +process.argv[2] || 150, nur = +process.argv[3] || 0;
  RAEUME.forEach((d, i) => {
    if (nur && nur !== i + 1) return; const w = winkel(d);
    console.log(String(i + 1).padStart(2), d.id.padEnd(11), 'Fenster', w.map(l => breit(l).toFixed(1)).join(' ').padEnd(40), Object.keys(BOTS).map(b => { const e = lauf(i, b, n, w); return `${b} ${e.ok} % ${e.zeit} s`; }).join(' | '));
  });
}
