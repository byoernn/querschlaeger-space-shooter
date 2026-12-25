'use strict';
// Querschläger: Kreidedimension, nur Regeln und Räume ohne Zeichnung. Läuft auch in Node (tests/23-kreide-regeln.js).
// Beschreibung: docs/kreidedimension.md. Alles steckt in KR, damit keine Namen mit den übrigen Dateien kollidieren.
const KR = (() => {
  // Feld 400 breit, das Schiff steht fest bei (200, 600). Einheiten wie im Flug.
  const SHIP = { x: 200, y: 600 }, V = 640, TAKT = 0.35, MAXB = 4, ENDE = 400, BOSS_ENDE = 440;
  // s: Sterne [x, y, nötige Abpraller, Wanderweite, Wandertempo, Glimmzeit] in Reihenfolge. Glimmzeit: so viele Sekunden bleibt der Stern, wenn der nächste fehlt. zu: Index, zu dem sich das Bild schließt. auge: Lage des Auges.
  // l: Striche [x1, y1, x2, y2] als Banden. k: Kritzel [x, y, Kreisradius, Tempo]. sch: Schwamm sinkt je Sekunde. fehl: Schwamm sinkt je Fehlschuss.
  // kurz: Die Ziellinie endet kurz nach dem letzten nötigen Abpraller. ab: nötige Wertungssterne für die Zielübung.
  const RAEUME = [
    { id: 'drachen', s: [[120, 455, 0], [195, 395, 0], [105, 255, 0], [220, 130, 0], [300, 280, 0]], zu: 1, auge: [205, 235] },
    { id: 'fisch', sch: 2, fehl: 40, s: [[75, 385, 0], [60, 225, 1], [150, 285, 0], [245, 200, 1], [340, 290, 1], [235, 385, 0]], zu: 0, auge: [282, 265] },
    { id: 'boot', sch: 2, fehl: 18, l: [[60, 420, 130, 480], [262, 175, 345, 235]], s: [[90, 370, 1], [185, 130, 1], [215, 320, 0], [335, 315, 2], [290, 430, 0], [150, 440, 0]], zu: 0, auge: [240, 385] },
    { id: 'fuchs', sch: 2, fehl: 23, kurz: true, k: [[120, 400, 34, 1.1], [290, 405, 36, -1.2], [200, 330, 60, 0.8]], s: [[190, 440, 0], [80, 330, 1], [95, 170, 1], [170, 245, 0], [275, 160, 1], [315, 315, 1]], zu: 0, auge: [150, 315] },
    { id: 'tuer', boss: 6, fehl: 65, kurz: true, s: [[140, 400, 0], [140, 215, 0], [203, 150, 0], [265, 215, 0], [265, 400, 0]], zu: 0 },
    { id: 'wal', sch: 2, fehl: 31, kurz: true, s: [[55, 330, 1], [120, 220, 1], [235, 215, 0], [300, 295, 1], [355, 190, 1], [345, 370, 0], [170, 405, 0]], zu: 0, auge: [110, 300], ab: 0 },
    { id: 'haus', sch: 2, fehl: 24, kurz: true, l: [[60, 300, 60, 420], [250, 120, 340, 160]], s: [[120, 430, 0], [125, 280, 1], [70, 270, 1], [195, 150, 1], [330, 280, 1], [275, 285, 0], [280, 430, 0]], zu: 0, auge: [200, 340], ab: 0 },
    { id: 'pilz', sch: 2, fehl: 29, kurz: true, k: [[280, 420, 30, 1.4]], s: [[168, 445, 0], [172, 315, 0], [60, 290, 1], [130, 165, 1], [255, 155, 1, 45, 0.9], [340, 290, 1], [235, 315, 0], [238, 445, 0]], zu: 0, auge: [205, 235], ab: 0 },
    { id: 'schluessel', sch: 2, fehl: 24, kurz: true, l: [[60, 200, 120, 140]], s: [[330, 400, 0], [215, 285, 1], [230, 180, 1], [140, 130, 1], [65, 240, 1], [150, 330, 0], [290, 440, 0]], zu: 0, auge: [145, 225], ab: 10 },
    { id: 'vogel', sch: 2, fehl: 28, kurz: true, k: [[200, 390, 70, 1], [120, 260, 40, -1.3]], s: [[50, 220, 1], [165, 285, 0, 50, 1], [225, 160, 1], [260, 270, 1], [350, 250, 1], [270, 350, 0], [160, 400, 0]], zu: 0, auge: [275, 295], ab: 12 },
    { id: 'katze', sch: 2, fehl: 23, kurz: true, k: [[105, 420, 30, 1.5], [310, 400, 30, -1.5]], s: [[215, 440, 0], [95, 350, 1], [80, 175, 1, 0, 0, 7], [165, 235, 1], [245, 225, 0, 0, 0, 7], [330, 150, 1], [320, 340, 1]], zu: 0, auge: [165, 310], ab: 14 },
    { id: 'blitz', sch: 2, fehl: 15, kurz: true, l: [[250, 440, 330, 400], [70, 260, 130, 220]], s: [[150, 450, 0], [205, 320, 1, 0, 0, 8], [100, 330, 1], [215, 120, 1], [320, 130, 2], [235, 250, 0], [335, 240, 1]], zu: 0, ab: 18, auge: [215, 200] },
    { id: 'kanne', sch: 2, fehl: 20, kurz: true, l: [[130, 480, 180, 510]], k: [[300, 420, 32, 1.3]], s: [[110, 410, 0], [130, 240, 1, 0, 0, 7], [50, 170, 1], [200, 150, 1, 0, 0, 7], [275, 230, 1], [355, 270, 1], [260, 400, 0]], zu: 0, auge: [195, 285], ab: 20 },
    { id: 'schnecke', sch: 2, fehl: 17, kurz: true, l: [[60, 380, 130, 450], [300, 130, 350, 200]], k: [[200, 440, 50, 1.2]], s: [[350, 420, 0], [80, 330, 1, 0, 0, 7], [110, 190, 1], [220, 130, 0, 0, 0, 7], [300, 240, 1], [260, 340, 0], [345, 290, 1]], zu: 0, auge: [325, 345], ab: 22 },
    { id: 'rakete', sch: 2, fehl: 12, kurz: true, l: [[70, 200, 120, 260], [280, 480, 340, 440]], k: [[130, 420, 30, 1.6], [270, 330, 34, -1.5]], s: [[95, 440, 1], [150, 300, 0], [160, 200, 1], [215, 110, 1, 40, 0.8], [265, 210, 1], [260, 310, 1], [325, 420, 1], [205, 390, 0]], zu: 0, auge: [208, 235], ab: 24 },
  ];
  const STORY = 5; // die ersten 5 Räume erzählen die Geschichte
  const LOHN = 45, B_LOHN = 16, B_SINK = 9, RUECK = 12; // Schwamm und Boss: je Treffer höher. RUECK: je Querschläger, wenn kein Stern mehr frei ist

  /** Spiegelt einen Schritt an Wänden und Strichen. Gibt true zurück, wenn das Geschoss abgeprallt ist. */
  function prall(b, l, dt) {
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    for (const [x1, y1, x2, y2] of l || []) {
      const ex = x2 - x1, ey = y2 - y1, d = (nx - b.x) * ey - (ny - b.y) * ex; if (!d) continue;
      const t = ((x1 - b.x) * ey - (y1 - b.y) * ex) / d, u = ((x1 - b.x) * (ny - b.y) - (y1 - b.y) * (nx - b.x)) / d;
      if (t > 1e-6 && t <= 1 && u >= 0 && u <= 1) {
        const L = Math.hypot(ex, ey), ux = -ey / L, uy = ex / L, k = 2 * (b.vx * ux + b.vy * uy);
        b.x += (nx - b.x) * t; b.y += (ny - b.y) * t; b.vx -= k * ux; b.vy -= k * uy; b.x += b.vx * 1e-4; b.y += b.vy * 1e-4; b.b++; return true;
      }
    }
    // Wandpunkt genau berechnen: So ist die Bahn bei jeder Bildrate gleich der Ziellinie
    const wand = b.vx < 0 ? 16 : 384;
    if (b.vx < 0 ? nx < wand : nx > wand) { const t = Math.max(0, (wand - b.x) / (nx - b.x)); b.y += (ny - b.y) * t; b.x = wand; b.vx = -b.vx; b.b++; return true; }
    b.x = nx; b.y = ny;
    return false;
  }
  const schuss = a => ({ x: SHIP.x + Math.cos(a) * 34, y: SHIP.y + Math.sin(a) * 34, vx: Math.cos(a) * V, vy: Math.sin(a) * V, b: 0 });
  /** Neuer Raum. an: so viele Sterne sind schon gezeichnet. treffer: so viele Boss-Treffer zählen schon. daneben: Fehlschüsse aus früheren Versuchen.
   *  hilfe: Schwamm in allem halb so schnell, volle Ziellinie. */
  function neuerRaum(i, { an = 0, treffer = 0, daneben = 0, hilfe = false } = {}) {
    const d = RAEUME[i];
    return { i, d, t: 0, aim: -Math.PI / 2, feuer: false, cd: 0, nass: 0, b: [], staub: [], tropf: [], ende: 0, weg: 0, hilfe, top: -20, schuesse: 0, daneben, rutsch: 0, best: an, td: 3,
      s: d.s.map(([x, y, n, w = 0, v = 0, gl = 0], j) => ({ x, y, n, mx: x, w, v, gl, rest: gl, an: j < an, p: 0 })), k: (d.k || []).map(([x, y, r, v], j) => ({ mx: x, my: y, x, y, r, v, a: j * 2, aus: 0 })),
      sy: d.sch ? 0 : -99, boss: d.boss ? { x: 200, y: 165, a: 0, hp: d.boss - treffer, max: d.boss, td: 2.5, p: 0, offen: treffer > 1 ? -1 : 0, zu: 0 } : null };
  }
  function staub(R, x, y, n, f) { for (let i = 0; i < n && R.staub.length < 140; i++) { const a = Math.random() * 6.28, v = 20 + Math.random() * 90; R.staub.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.5 + Math.random() * 0.4, f }); } }
  const tempo = B => B.hp <= 2 ? 1.4 : 0.7; // Pendeln: die letzten 2 Treffer sind schneller
  const groesse = B => 0.55 + 0.45 * B.hp / B.max;
  const RAD = s => s.n > 1 ? 676 : 330; // Trefferradius im Quadrat: Doppelbande verzeiht mehr
  const verdeckt = (R, s) => !!R.d.sch && s.y < R.sy + 6;
  /** Nummer des Sterns, der jetzt zählt: der erste offene, den der Schwamm nicht verdeckt. −1: keiner frei. */
  const dran = R => R.s.findIndex(s => !s.an && !verdeckt(R, s));
  /** Glimmt der gezeichnete Stern noch? Erst der nächste Stern macht ihn fest. */
  const glimmt = (R, j) => R.s[j].an && R.s[j].gl > 0 && j < R.s.length - 1 && !R.s[j + 1].an;
  const imKampf = R => !!R.boss && R.boss.hp > 0;
  /** Rechnet in Teilschritten von höchstens 1/120 s, damit Treffer nicht von der Bildrate abhängen. Ereignisse gehen an melde(name, x, y). */
  function schritt(R, dt, melde) { const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)); for (let i = 0; i < n; i++) teil(R, dt / n, melde); }
  function teil(R, dt, melde) {
    R.t += dt; const { d } = R, B = R.boss;
    if (R.ende) R.ende += dt; else if (R.weg) R.weg += dt;
    const lebt = !R.ende && !R.weg;
    R.nass = Math.max(0, R.nass - dt); R.cd -= dt;
    if (lebt && R.feuer && !R.nass && R.cd <= 0) { R.cd = TAKT; R.schuesse++; R.b.push(schuss(R.aim)); melde('schuss', SHIP.x, SHIP.y); }
    R.feuer = false; // ein Schuss je Loslassen
    for (const k of R.k) {
      k.a += k.v * dt; k.x = k.mx + Math.cos(k.a) * k.r; k.y = k.my + Math.sin(k.a) * k.r * 0.6;
      if (k.aus > 0) k.aus = Math.max(0, k.aus - dt);
    }
    if (imKampf(R) && lebt) {
      B.a += dt * tempo(B); B.x = 200 + Math.sin(B.a) * 95; B.y += (B.hp <= 2 ? B_SINK * 1.4 : B_SINK) * (R.hilfe ? 0.5 : 1) * dt; B.p = Math.max(0, B.p - dt * 4); B.zu = Math.max(0, B.zu - dt * 3); B.td -= dt;
      if (B.td <= 0) { B.td = B.hp <= 2 ? 2.6 : 3.4; const z = Math.max(1.4, (SHIP.y - B.y) / 130); R.tropf.push({ x: B.x, y: B.y + 40, vx: (SHIP.x - B.x) / z, vy: 130 }); }
      if (B.y > BOSS_ENDE) { R.weg = 0.01; melde('weg', 200, 400); }
    }
    if (d.sch && lebt) { R.sy += d.sch * (R.hilfe ? 0.5 : 1) * dt; if (R.sy > ENDE) { R.weg = 0.01; melde('weg', 200, 400); } }
    for (const s of R.s) { s.p = Math.max(0, s.p - dt * 3); s.x = s.an ? s.mx : s.mx + Math.sin(R.t * s.v) * s.w; if (s.an && lebt && verdeckt(R, s)) { s.an = false; staub(R, s.x, s.y, 14, '#eef0e8'); melde('wisch', s.x, s.y); } }
    if (lebt) R.s.forEach((s, j) => { if (glimmt(R, j) && (s.rest -= dt / (R.hilfe ? 2 : 1)) <= 0) { s.an = false; staub(R, s.x, s.y, 14, '#ffe07a'); melde('erlischt', s.x, s.y); } });
    for (const b of R.b) {
      if (prall(b, d.l, dt)) { staub(R, b.x, b.y, 5, '#ffe07a'); if (b.b > MAXB) b.tot = true; melde('prall', b.x, b.y); }
      if (b.y < R.top || b.y > 760) b.tot = true;
      if (b.tot || !lebt) continue;
      if (d.sch && b.y < R.sy) {
        b.tot = true; if (b.b && dran(R) < 0) { b.gut = true; R.rutsch = 0; R.sy = Math.max(0, R.sy - RUECK); melde('rueck', b.x, b.y); }
        staub(R, b.x, b.y, 4, '#f3cf6a'); continue; }
      for (const o of R.tropf) if (!o.tot && b.b && (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < 400) { o.tot = b.gut = true; staub(R, o.x, o.y, 8, '#74c4f2'); melde('tropfen', o.x, o.y); }
      for (const k of R.k) if (k.aus <= 0 && (b.x - k.x) ** 2 + (b.y - k.y) ** 2 < 400) {
        b.tot = true; b.gut = !!b.b; k.aus = b.b ? 6 : 1.4; k.ganz = !!b.b; staub(R, k.x, k.y, b.b ? 26 : 10, '#ff9db0'); melde(b.b ? 'radiert' : 'kritzel', k.x, k.y); break;
      }
      if (b.tot) continue;
      if (imKampf(R)) {
        const g = groesse(B); // je kleiner der Rest, desto schwerer zu treffen
        if (Math.abs(b.x - B.x) < 78 * g && Math.abs(b.y - B.y) < 42 * g) {
          b.tot = true;
          if (!b.b) melde('saugt', b.x, b.y);
          else if (B.offen && Math.sign(b.vx) === B.offen) { B.zu = 1; melde('seite', b.x, b.y); } // offen −1: linke Seite, das Geschoss muss nach rechts fliegen
          else {
            b.gut = true; B.hp--; B.p = 1; R.rutsch = 0; B.y = Math.max(165, B.y - B_LOHN); B.offen = B.hp > 4 || !B.hp ? 0 : B.offen === -1 ? 1 : -1;
            staub(R, b.x, b.y, 18, '#f3cf6a'); melde('stueck', b.x, b.y);
            if (B.hp <= 0) { staub(R, B.x, B.y, 90, '#f3cf6a'); R.tropf = []; R.b.forEach(x => { x.gut = true; }); melde('tuer', B.x, B.y); }
          }
        }
        continue;
      }
      const s = R.s[dran(R)];
      if (s && (b.x - s.x) ** 2 + (b.y - s.y) ** 2 < RAD(s)) {
        if (b.b >= s.n) {
          s.an = true; s.rest = s.gl; s.p = 1; s.x = s.mx; b.tot = b.gut = true; R.rutsch = 0; R.sy = d.sch ? Math.max(0, R.sy - LOHN) : R.sy; staub(R, s.x, s.y, 20, '#ffe07a'); R.best = Math.max(R.best, R.s.filter(x => x.an).length); melde('stern', s.x, s.y); { const q = R.s[R.s.indexOf(s) - 1]; if (q) q.rest = q.gl; } if (glimmt(R, R.s.indexOf(s))) melde('glimmt', s.x, s.y);
          if (R.s.every(x => x.an)) { R.ende = 0.01; melde('fertig', s.x, s.y); }
        } else if (!s.p) { s.p = 0.6; melde(s.n > 1 && b.b ? 'hohl2' : 'hohl', s.x, s.y); }
      }
    }
    // Türszene: Tropfen wischen den zuletzt gezeichneten Stern weg, wenn kein Querschläger sie abfängt. Verlieren kann man hier nicht.
    if (B && B.hp <= 0 && lebt && !R.hilfe && (R.td -= dt) <= 0) { R.td = 7; let z = -1; R.s.forEach((s, i) => { if (s.an) z = i; }); if (z >= 0) R.tropf.push({ x: R.s[z].x, y: 20, vx: 0, vy: 75, z }); }
    for (const o of R.tropf) { if (o.z >= 0 && o.y > R.s[o.z].y - 14) { const s = R.s[o.z]; o.tot = true; if (s.an && lebt) { s.an = false; staub(R, s.x, s.y, 14, '#74c4f2'); melde('wisch', s.x, s.y); } }
      o.x += o.vx * dt; o.y += o.vy * dt; if (o.y > 740) o.tot = true; if (!o.tot && (o.x - SHIP.x) ** 2 + (o.y - SHIP.y) ** 2 < 700) { o.tot = true; if (lebt) { R.nass = 1.1; if (imKampf(R)) R.rutsch += 20; staub(R, o.x, o.y, 16, '#74c4f2'); melde('nass', o.x, o.y); } } }
    for (const q of R.staub) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy = q.vy * 0.94 + 40 * dt; q.t -= dt; }
    if (lebt && !R.ende) for (const b of R.b) if (b.tot && !b.gut) { R.daneben++; if (d.sch || imKampf(R)) { R.rutsch += d.fehl * (R.hilfe ? 0.5 : 1); } melde('daneben', b.x, b.y); }
    if (R.rutsch > 0) { const q = Math.min(R.rutsch, 160 * dt); R.rutsch -= q; if (imKampf(R)) B.y += q; else if (d.sch) R.sy += q; }
    R.b = R.b.filter(b => !b.tot); R.tropf = R.tropf.filter(o => !o.tot); R.staub = R.staub.filter(q => q.t > 0);
  }
  /** Zielzeit in Sekunden für das Abzeichen: 3 s je Stern und Boss-Treffer. */
  const zielzeit = d => 3 * (d.s.length + (d.boss || 0));
  /** Wertung 1 bis 3 nach Fehlschüssen. */
  const wertung = R => R.daneben <= 1 ? 3 : R.daneben <= 4 ? 2 : 1;
  return { RAEUME, STORY, SHIP, V, MAXB, TAKT, ENDE, BOSS_ENDE, prall, schuss, neuerRaum, schritt, wertung, zielzeit, RAD, tempo, glimmt, dran, verdeckt, imKampf, groesse, staub };
})();
if (typeof module !== 'undefined') module.exports = KR;
