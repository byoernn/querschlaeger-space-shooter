'use strict';
// Querschläger: Kreidedimension, nur Zeichnung. Hintergrund, Figuren und fertige Striche werden einmal vorgezeichnet.
// Jede Figur gibt es in 2 Fassungen im Wechsel. So zittert der Kreidestrich, ohne dass er je Bild neu entsteht.
const KB = (() => {
  const TAFEL = '#22332f', W0 = '#eef0e8', BL = '#74c4f2', PK = '#ff9db0', YE = '#ffe07a', SW = '#f3cf6a', T2 = Math.PI * 2, FEST = '#7d5f1d';
  const SCHRIFT = '"QS Kreide","Chakra Petch",sans-serif';
  let sd = 7, op = 1, korn = 1, m = { k: 1, ox: 0, oy: 0, key: '' }, spr = {}, hg = null, hgKey = '', netz = null, netzKey = '';
  const zuf = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * zuf();
  const flaeche = (w, h) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w)); o.height = Math.max(1, Math.round(h)); return o; };
  /** Kreidestrich: vier leicht versetzte Linien und lose Körner. */
  const ch = (c, p, col, w = 2.4, zu) => {
    c.lineCap = c.lineJoin = 'round'; const q = zu ? [...p, p[0]] : p;
    for (let n = 0; n < 4; n++) { c.beginPath(); q.forEach(([x, y], i) => { x += rr(-0.7, 0.7); y += rr(-0.7, 0.7); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.globalAlpha = op * (n ? 0.38 : 0.75); c.lineWidth = n ? w * rr(0.5, 1.1) : w * 0.7; c.strokeStyle = col; c.stroke(); }
    c.fillStyle = col;
    for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < L * 0.6; k++) { const t = zuf(); c.globalAlpha = op * rr(0.1, 0.45); c.fillRect(a[0] + (b[0] - a[0]) * t + rr(-w, w), a[1] + (b[1] - a[1]) * t + rr(-w, w), korn, korn); } }
    c.globalAlpha = 1;
  };
  const bog = (x, y, r, a = 0, b = T2, k = 1) => { const n = Math.max(12, r | 0); return Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (n - 1); return [x + Math.cos(t) * r, y + Math.sin(t) * r * k]; }); };
  const weg = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  /** Schraffur in einer Fläche. */
  const hatch = (c, p, col, g = 5, a = -0.8, grund = TAFEL, r = 130) => { c.save(); weg(c, p); if (grund) { c.fillStyle = grund; c.fill(); } c.clip(); c.globalAlpha = 0.22 * op; c.fillStyle = col; c.fill(); c.rotate(a); for (let y = -r; y < r; y += g) ch(c, [[-r, y], [r, y + rr(-2, 2)]], col, 1.3); c.restore(); c.globalAlpha = 1; };
  const fig = (c, p, col, g) => { hatch(c, p, col, g); ch(c, p, col, 3, 1); };
  const zacken = r => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * T2 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
  const punkt = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, T2); c.fill(); };
  // Figuren: [halbe Breite, halbe Höhe, Zeichnung]
  const stummel = (h, mund) => c => {
    const o = 14 - h; // Unterkante fest, oben wird Stummel kürzer
    fig(c, [[-7, o], [7, o], [8, 13], [-8, 13]], W0, 3.4);
    const y = Math.max(o + 5, -4); for (const x of [-3, 4]) { punkt(c, x, y, 2.6, TAFEL); punkt(c, x, y, 1.7, '#fff'); punkt(c, x, y + 0.3, 0.9, '#22506e'); }
    if (mund) ch(c, bog(0.5, y + 6, 2.4), PK, 2); else ch(c, bog(0.5, y + 4, 3.6, 0.3, 2.8), PK, 1.8);
    ch(c, [[-8, 4], [-15, mund ? -6 : -1]], W0, 2); ch(c, [[8, 4], [15, mund ? -7 : -2]], W0, 2); ch(c, [[-4, 14], [-5, 21]], W0, 2); ch(c, [[4, 14], [5, 21]], W0, 2);
  };
  const schwamm = riss => c => {
    const p = [[-76, -34], [-40, -40], [0, -36], [44, -41], [77, -33], [80, 6], [76, 36], [30, 41], [-10, 37], [-50, 42], [-78, 34], [-81, 0]];
    hatch(c, p, SW, 2.6, 0.3); hatch(c, p, SW, 4, -0.9, null); ch(c, p, SW, 4, 1);
    for (const [x, y, r] of [[-58, -20, 6], [-60, 18, 8], [58, -22, 7], [62, 16, 5], [-30, 28, 5], [34, 27, 7], [2, -27, 5]]) { punkt(c, x, y, r, TAFEL); ch(c, bog(x, y, r), '#c79f3e', 1.6); }
    for (const s of [-1, 1]) { punkt(c, s * 22, -4, 11, W0); punkt(c, s * 20, 0, 5, TAFEL); ch(c, [[s * 36, -20], [s * 10, -13]], FEST, 5); }
    ch(c, bog(0, 27, 13, 3.6, 5.8), FEST, 4);
    if (riss) { const z = [[82, -34], [62, -22], [74, -10], [56, 2], [72, 14], [58, 26], [80, 36]].map(([x, y]) => [x * riss, y]); c.fillStyle = TAFEL; weg(c, [...z, [96 * riss, 40], [96 * riss, -40]]); c.fill(); ch(c, z, PK, 4); for (const y of [-22, 0, 22]) ch(c, [[88 * riss, y], [98 * riss, y * 1.2]], PK, 3); }
  };
  const FIG_K = {
    schiff: [42, 48, c => { fig(c, [[0, -34], [28, 24], [0, 12], [-28, 24]], BL, 4.5); ch(c, bog(0, 2, 7), W0, 2.6); for (const x of [-8, 0, 8]) ch(c, [[x, 23], [x * 1.3, 37 - Math.abs(x) * 0.6]], YE, 2); }],
    rohr: [38, 8, c => ch(c, [[0, 0], [30, 0]], W0, 5)],
    voll: [22, 22, c => fig(c, zacken(15), W0, 4)], hohl: [27, 27, c => { ch(c, zacken(16), YE, 2.4, 1); ch(c, bog(0, 0, 21), YE, 1.4); }],
    hohl2: [34, 34, c => { ch(c, zacken(16), YE, 2.4, 1); ch(c, bog(0, 0, 21), YE, 1.4); ch(c, bog(0, 0, 28), YE, 1.4); }],
    an: [32, 32, c => { hatch(c, zacken(16), YE, 2.4); ch(c, zacken(16), YE, 3.4, 1); for (let i = 0; i < 5; i++) { const a = i / 5 * T2 - 0.94; ch(c, [[Math.cos(a) * 19, Math.sin(a) * 19], [Math.cos(a) * 26, Math.sin(a) * 26]], YE, 1.8); } }],
    kritzel: [26, 26, c => { const p = []; for (let i = 0; i < 60; i++) { const a = i / 60 * T2 * 5, q = 8 + 9 * Math.abs(Math.sin(i * 0.37)); p.push([Math.cos(a) * q, Math.sin(a) * q]); } ch(c, p, PK, 2); for (const x of [-5, 6]) { punkt(c, x, -3, 5.5, TAFEL); punkt(c, x, -3, 4, W0); punkt(c, x, -2, 1.8, TAFEL); } ch(c, [[-11, -11], [-2, -8]], W0, 2); ch(c, [[12, -11], [3, -8]], W0, 2); }],
    schwamm: [102, 58, schwamm(0)], schwammL: [102, 58, schwamm(-1)], schwammR: [102, 58, schwamm(1)],
    tropfen: [14, 20, c => fig(c, [[0, -13], [7, 2], [4, 8], [-4, 8], [-7, 2]], BL, 3)],
    auge: [18, 18, c => { punkt(c, 0, 0, 12, TAFEL); punkt(c, 0, 0, 10, W0); ch(c, bog(0, 0, 11), YE, 2.4); punkt(c, 2, 2, 4.6, TAFEL); punkt(c, 0.6, 0.4, 1.5, '#fff'); }],
    knauf: [12, 12, c => { punkt(c, 0, 0, 6, TAFEL); ch(c, bog(0, 0, 6), W0, 3); }],
    pfeil: [30, 60, c => { ch(c, [[0, -44], [0, 40]], W0, 3); ch(c, [[-12, 26], [0, 42], [12, 26]], W0, 3); }],
    finger: [22, 22, c => { ch(c, bog(0, 0, 16), W0, 3); ch(c, bog(0, 0, 9), W0, 2); }],
  };
  for (let h = 0; h < 6; h++) for (const v of [0, 1]) FIG_K['stummel' + h + (v ? 'm' : '')] = [24, 26, stummel(30 - h * 3.2, v)];

  /** Maßstab: Feld 400 × 700, unten Platz für den Daumen, oben Platz für die Anzeige. */
  function mass() {
    const key = [VW, VH, DPR, ST, SB].join(); if (key === m.key) return m;
    const k = Math.min(VW / 400, (VH - SB) / 745); m = { k, ox: (VW - 400 * k) / 2, oy: Math.min(VH - SB - 745 * k, ST + 64), key };
    m.top = -m.oy / k; m.unten = (VH - m.oy) / k; spr = {}; hg = netz = null; return m;
  }
  /** Gibt die großen Leinwände nach der Mission frei. */
  const frei = () => { hg = netz = null; hgKey = netzKey = ''; for (const k in spr) if (!k.startsWith('stummel4')) delete spr[k]; };
  const setz = c => { const { k, ox, oy } = mass(); c.setTransform(DPR * k, 0, 0, DPR * k, DPR * ox, DPR * oy); };
  function bild(n, v, gross) {
    const key = n + '|' + v + (gross ? '|g' : ''); if (spr[key]) return spr[key];
    const [w, h, f] = FIG_K[n], q = Math.min(3, Math.max(1.5, m.k * DPR)) * (gross ? 3 : 1), o = flaeche(w * 2 * q, h * 2 * q), c = o.getContext('2d');
    c.setTransform(q, 0, 0, q, w * q, h * q); sd = 11 + v * 997; op = 1; korn = gross ? 0.4 : 1; f(c); korn = 1; return spr[key] = o;
  }
  const male = (c, n, x, y, t = 0, dreh = 0, k = 1, a = 1) => { const [w, h] = FIG_K[n], b = bild(n, RM ? 0 : (t * 4 | 0) % 2, k > 2); c.save(); c.translate(x, y); if (dreh) c.rotate(dreh); c.scale(k, k); c.globalAlpha = a; c.drawImage(b, -w, -h, 2 * w, 2 * h); c.restore(); };
  /** Text auf der Tafel: mindestens 14 Pixel groß, nie breiter als das Feld und nie über den Rand. rand: dunkle Kontur */
  const text = (c, s, x, y, g = 18, col = W0, rand = 0) => {
    const f = g > 26 ? SCHRIFT : '"Chakra Petch",sans-serif'; g = Math.max(g, 14 / m.k); c.font = `700 ${g}px ${f}`; let b = c.measureText(s).width; if (b > 364) { g *= 364 / b; b = 364; c.font = `700 ${g}px ${f}`; }
    x = Math.min(382 - b / 2, Math.max(18 + b / 2, x)); c.textAlign = 'center'; c.textBaseline = 'middle'; if (rand) { c.lineJoin = 'round'; c.lineWidth = rand; c.strokeStyle = TAFEL; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); c.textBaseline = 'alphabetic'; };

  /** Tafel über den ganzen Bildschirm, mit Rand, Wischspuren und den Strichen des Raums. */
  function tafel(c, i) {
    mass(); const key = m.key + '|' + i;
    if (!hg || hgKey !== key) {
      hgKey = key; hg = hg || flaeche(cv.width, cv.height); const h = hg.getContext('2d'), d = KR.RAEUME[i] || {}; sd = 31 + i * 77; op = 1;
      h.setTransform(1, 0, 0, 1, 0, 0); h.fillStyle = m.ox > 14 ? '#17120d' : TAFEL; h.fillRect(0, 0, hg.width, hg.height); setz(h);
      const o = m.top, u = m.unten, H0 = u - o;
      if (m.ox > 14) { h.fillStyle = '#a8743c'; h.fillRect(-14, o, 428, H0); h.fillStyle = '#c08a4c'; h.fillRect(-14, o, 4, H0); h.fillRect(404, o, 4, H0); }
      h.save(); h.beginPath(); h.rect(0, o, 400, H0); h.clip(); h.fillStyle = TAFEL; h.fillRect(0, o, 400, H0);
      for (let n = 0; n < 70; n++) { h.save(); h.translate(zuf() * 400, o + zuf() * H0); h.rotate(rr(-0.6, 0.2)); h.scale(4, 1); const r = rr(14, 44), g = h.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(225,240,232,.05)'); g.addColorStop(1, 'rgba(225,240,232,0)'); h.fillStyle = g; h.fillRect(-r, -r, 2 * r, 2 * r); h.restore(); }
      // Verblasste Skizzen von früher, je Raum andere
      op = 0.13;
      const alt = [() => { ch(h, bog(310, 520, 44), W0, 2); ch(h, bog(310, 520, 76, 0, T2, 0.3), BL, 2); }, () => { for (let k = 0; k < 3; k++) ch(h, Array.from({ length: 24 }, (_, j) => [30 + j * 15, 500 + k * 16 + Math.sin(j * 0.9 + k) * 6]), BL, 1.8); },
        () => { ch(h, bog(330, 90, 30), YE, 2); for (let k = 0; k < 8; k++) ch(h, [[330 + Math.cos(k * 0.785) * 38, 90 + Math.sin(k * 0.785) * 38], [330 + Math.cos(k * 0.785) * 52, 90 + Math.sin(k * 0.785) * 52]], YE, 2); }, () => { for (const x of [50, 90, 320, 356]) { ch(h, [[x - 20, 545], [x, 480], [x + 20, 545]], W0, 2, 1); ch(h, [[x, 545], [x, 562]], W0, 2); } },
        () => text(h, 'a² + b² = c²', 200, 500, 30, 'rgba(238,240,232,.16)')];
      alt[i % 5]();
      for (let n = 0; n < 26; n++) { const x = rr(26, 374), y = o + zuf() * H0, s = rr(2, 5); op = 0.35; ch(h, [[x - s, y], [x + s, y]], W0, 1); ch(h, [[x, y - s], [x, y + s]], W0, 1); }
      op = 1; for (const x of [8, 14, 386, 392]) ch(h, [[x, o], [x, 200], [x, u]], W0, x === 8 || x === 392 ? 3.2 : 1.6);
      for (let y = o; y < u; y += 24) { ch(h, [[0, y + 8], [8, y]], W0, 1.2); ch(h, [[392, y + 8], [400, y]], W0, 1.2); }
      for (const [a, b, e, f] of d.l || []) { ch(h, [[a, b], [e, f]], W0, 7); ch(h, [[a, b], [e, f]], W0, 4); }
      h.restore(); op = 1;
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(hg, 0, 0); setz(c);
  }
  /** Fertige Linien des Sternbilds: nur neu gezeichnet, wenn sich etwas ändert. Der jüngste Strich wächst sichtbar. */
  function linien(c, R) {
    const n = R.s.length, an = R.s.map(s => s.an ? 1 : 0).join(''), voll = R.ende > 0.45, key = m.key + R.i + an + voll, P = R.s.map(s => [s.mx, s.y]);
    if (netzKey !== key || !netz) {
      netzKey = key; netz = netz || flaeche(cv.width, cv.height); const h = netz.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, netz.width, netz.height); setz(h); sd = 5; op = 1;
      if (voll) { h.translate(0, 0); hatch(h, P.slice(R.d.zu), YE, 9, -0.7, 'rgba(34,51,47,.55)', 620); }
      for (let i = 1; i < n; i++) if (R.s[i].an && R.s[i - 1].an && R.s[i].p <= 0) ch(h, [P[i - 1], P[i]], YE, 3.4);
      if (voll) ch(h, [P[n - 1], P[R.d.zu]], YE, 3.4);
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(netz, 0, 0); c.restore();
    const wachs = (a, b, q) => { c.strokeStyle = YE; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q); c.stroke(); };
    for (let i = 1; i < n; i++) if (R.s[i].an && R.s[i - 1].an && R.s[i].p > 0) { wachs(P[i - 1], P[i], Math.min(1, (1 - R.s[i].p) * 1.6)); netzKey = ''; }
    if (R.ende && !voll) wachs(P[n - 1], P[R.d.zu], R.ende / 0.45);
  }
  /** Rote Linie: Berührt der Schwamm sie, ist der Raum verloren. */
  function grenze(c, y, t) { c.strokeStyle = PK; c.globalAlpha = 0.5 + Math.sin(t * 9) * 0.3; c.lineWidth = 3; c.setLineDash([10, 9]); c.beginPath(); c.moveTo(18, y); c.lineTo(382, y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  /** Ziellinie. Ab Raum 4 endet sie kurz nach dem letzten nötigen Abpraller. */
  function ziellinie(c, R) {
    const kurz = R.d.kurz && !R.hilfe, jetzt = R.s[KR.dran(R)], ende = jetzt && jetzt.n > 1 ? 2 : 1, b = KR.schuss(R.aim); let rest = 1e9; const pts = [];
    c.strokeStyle = 'rgba(238,240,232,.62)'; c.lineWidth = 2.2; c.setLineDash([5, 8]); c.beginPath(); c.moveTo(b.x, b.y);
    for (let i = 0; i < 160 && rest > 0; i++) {
      const v = b.b; if (KR.prall(b, R.d.l, 0.012)) pts.push([b.x, b.y]); c.lineTo(b.x, b.y); rest -= KR.V * 0.012;
      if (b.b > v) { if (kurz && b.b === ende) rest = 60; if (b.b >= 2 && !kurz) rest = Math.min(rest, 160); }
      if (b.y < Math.max(R.top, R.d.sch ? R.sy : -999) || b.y > 700) break;
    }
    c.stroke(); c.setLineDash([]); c.strokeStyle = YE; for (const [x, y] of pts) { c.beginPath(); c.arc(x, y, 4, 0, T2); c.stroke(); }
  }
  /** Zeichnet einen Raum. o.ziel: Ziellinie, o.auf: Einblendung der Sterne 0 bis 1, o.stummel: Länge 0 bis 5, o.tuer: 0 bis 1 */
  function raum(c, R, o = {}) {
    const { t } = R, auf = o.auf ?? 1, n = R.s.length; tafel(c, R.i);
    const frei = !KR.imKampf(R), dran = KR.dran(R);
    if (frei) {
      linien(c, R); if (R.ende > 0.45 && R.d.auge) male(c, 'auge', R.d.auge[0], R.d.auge[1], t, Math.sin(t * 5) * 0.3, Math.min(1.25, (R.ende - 0.45) * 5));
      if (R.d.boss && R.ende > 0.45) male(c, 'knauf', 248, 310, t);
      R.s.forEach((s, i) => {
        const a = Math.min(1, Math.max(0, auf * n * 1.3 - i)); if (!a) return; const jetzt = i === dran && auf >= 1;
        male(c, s.an ? 'an' : s.n > 1 ? 'hohl2' : s.n ? 'hohl' : 'voll', s.x, s.y, t, 0, a * (s.an ? 1 : jetzt ? 1.14 + (RM ? 0 : Math.sin(t * 6) * 0.1) : 0.92) + s.p * 0.3, s.an || jetzt ? 1 : 0.62);
        if (!s.an && s.w) for (const q of [-1, 1]) { const x = s.x + q * (s.n ? 27 : 21); c.strokeStyle = jetzt ? YE : 'rgba(255,224,122,.6)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, s.y - 5); c.lineTo(x + q * 6, s.y); c.lineTo(x, s.y + 5); c.stroke(); }
        if (KR.glimmt(R, R.s.indexOf(s)) && !R.ende) { const q = s.rest / s.gl; c.strokeStyle = q < 0.4 ? PK : BL; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(s.x, s.y, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); c.stroke(); }
        if (!s.an) { const l = s.x > 324 ? -1 : 1; text(c, i + 1, s.x + l * (s.n > 1 ? 31 : 26), s.y - 20, jetzt ? 24 : 18, s.p && jetzt ? PK : jetzt ? W0 : 'rgba(238,240,232,.75)'); }
      });
    }
    if (R.ende < 0.45) for (const k of R.k) if (k.aus <= 0) male(c, 'kritzel', k.x, k.y, t, 0, 1.1); else if (!k.ganz) male(c, 'kritzel', k.x, k.y, t, 0, 0.8, 0.35); else if (k.aus < 1.2) male(c, 'kritzel', k.x, k.y, t, 0, 1.1 * (1.2 - k.aus), 0.5);
    if (KR.imKampf(R)) {
      const B = R.boss, y = B.y; if (y > 230) { c.fillStyle = 'rgba(16,26,24,.55)'; c.fillRect(16, m.top, 368, y - m.top - 20); }
      male(c, B.offen < 0 ? 'schwammL' : B.offen > 0 ? 'schwammR' : 'schwamm', B.x, y, t, Math.sin(t * 2) * 0.05, KR.groesse(B) + B.p * 0.06);
      if (y > 280) grenze(c, KR.BOSS_ENDE + 42 * KR.groesse(B), t);
      const bx = 200 - B.max * 11, by = Math.max(56, m.top + 70); for (let i = 0; i < B.max; i++) { c.fillStyle = i < B.hp ? SW : 'rgba(243,207,106,.2)'; c.fillRect(bx + i * 22, by, 18, 8); }
    }
    for (const q of R.tropf) male(c, 'tropfen', q.x, q.y, t, 0, 1.15);
    if (R.d.sch) {
      c.fillStyle = 'rgba(16,26,24,.72)'; c.fillRect(16, m.top, 368, R.sy - m.top - 30); const nah = R.sy > KR.ENDE * 0.6;
      for (let x = 68; x < 400; x += 132) male(c, 'schwamm', x, R.sy - 36 + (nah ? Math.sin(t * 14 + x) * 1.5 : 0), t + x, Math.sin(t + x) * 0.02, 0.86);
      if (nah) grenze(c, KR.ENDE + 2, t);
    }
    if (o.ziel && !R.ende && !R.weg && !R.nass) ziellinie(c, R);
    c.lineCap = 'round'; for (const b of R.b) { const q = 9 / KR.V; for (const [w, a] of [[7, 0.3], [3.8, 1]]) { c.globalAlpha = a; c.lineWidth = w; c.strokeStyle = b.b ? YE : W0; c.beginPath(); c.moveTo(b.x - b.vx * q, b.y - b.vy * q); c.lineTo(b.x + b.vx * q, b.y + b.vy * q); c.stroke(); } } c.globalAlpha = 1;
    if (!o.ohneSchiff) { const ruck = Math.max(0, R.cd - KR.TAKT + 0.12) * 40; male(c, 'rohr', KR.SHIP.x - Math.cos(R.aim) * ruck, KR.SHIP.y - Math.sin(R.aim) * ruck, t, R.aim, 1, R.nass ? 0.3 : 1); male(c, 'schiff', KR.SHIP.x, KR.SHIP.y, t, 0, 1.05, R.nass ? 0.45 : 1); }
    if (o.stummel != null) male(c, 'stummel' + o.stummel, 268, 628 + (RM ? 0 : Math.sin(t * 3) * 3), t, Math.sin(t * 2) * 0.12, 1.15);
    for (const q of R.staub) { c.globalAlpha = Math.min(1, q.t * 2); c.fillStyle = q.f; c.fillRect(q.x, q.y, 2.6, 2.6); } c.globalAlpha = 1;
  }
  /** Schwarzes Loch im Flug. g: Größe 0 bis 1 */
  function loch(c, x, y, g, t) {
    c.save(); c.translate(x, y); c.scale(g, g); c.lineCap = 'round';
    for (let i = 26; i > 0; i--) { const r = 60 + i * 6, a = i * 0.9 - t * (3.4 - i * 0.09); c.strokeStyle = i % 3 ? `rgba(255,95,216,${0.5 - i * 0.017})` : `rgba(120,225,255,${0.62 - i * 0.02})`; c.lineWidth = i % 3 ? 3 : 2; c.beginPath(); c.ellipse(0, 0, r, r * 0.42, -0.35, a, a + 4.4); c.stroke(); }
    const h = c.createRadialGradient(0, 0, 40, 0, 0, 92); h.addColorStop(0, '#000'); h.addColorStop(0.72, '#000'); h.addColorStop(0.8, '#fff2d8'); h.addColorStop(1, 'rgba(255,120,220,0)'); c.fillStyle = h; c.beginPath(); c.arc(0, 0, 92, 0, T2); c.fill(); c.restore();
  }
  /** Kleines Vorschaubild eines Sternbilds für die Kreidetafel im Hangar. */
  function vorschau(cn, i, fertig, offen) {
    const c = cn.getContext('2d'), d = KR.RAEUME[i], w = cn.width, h = cn.height, k = w / 400; mass(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = TAFEL; c.fillRect(0, 0, w, h);
    if (!offen) { c.font = `700 ${h * 0.5}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(238,240,232,.35)'; c.fillText('?', w / 2, h / 2); return; }
    c.setTransform(k, 0, 0, k, 0, h / 2 - 290 * k); sd = 9 + i; op = 1; const P = d.s.map(s => [s[0], s[1]]), col = fertig ? YE : 'rgba(238,240,232,.55)';
    if (fertig) hatch(c, P.slice(d.zu), YE, 14, -0.7, null, 620); for (let j = 1; j < P.length; j++) ch(c, [P[j - 1], P[j]], col, 6); ch(c, [P[P.length - 1], P[d.zu]], col, 6);
    for (const p of P) punkt(c, p[0], p[1], 13, fertig ? YE : W0); if (fertig && d.auge) { punkt(c, d.auge[0], d.auge[1], 20, W0); punkt(c, d.auge[0] + 4, d.auge[1] + 3, 9, TAFEL); }
  }
  /** Rumpfform „Kreide“ für drawShip: schraffiert in der gewählten Lackierung. */
  function rumpf(c, pts, a) {
    c.save(); poly(c, pts); c.fillStyle = TAFEL; c.fill(); c.clip(); c.strokeStyle = a; c.lineWidth = 1; c.globalAlpha = 0.75; c.beginPath(); for (let q = -60; q < 60; q += 3.6) { c.moveTo(q - 30, 30); c.lineTo(q + 30, -34 + Math.sin(q) * 2); } c.stroke(); c.restore();
    c.lineJoin = 'round'; for (const [w, o, v] of [[2.2, 0.95, 0], [1.3, 0.5, 0.8], [1.1, 0.45, -0.7]]) { c.save(); c.translate(v, -v * 0.6); poly(c, pts); c.globalAlpha = o; c.lineWidth = w; c.strokeStyle = a; c.stroke(); c.restore(); }
  }
  return { frei, mass, setz, tafel, raum, loch, male, text, vorschau, rumpf, bild, YE, PK, W0, BL };
})();
