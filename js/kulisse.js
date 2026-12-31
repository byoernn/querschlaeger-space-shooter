'use strict';
// Querschläger: Sektorkulissen im Neon-Stil. Je Sektor zwei Ebenen aus vorgezeichneten Objekten, die unterschiedlich schnell vorbeiziehen.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Kulissen =================
const KQ = 1.5;            // Auflösung der Bilder in Pixeln je CSS-Pixel
const KV = [7, 24];        // Tempo der Ebenen in CSS-Pixeln je Sekunde: fern, nah
let kulCache = {}, kulY = [0, 0];
function kulReset() { kulCache = {}; }
// Linie mit Leuchten: breit und schwach, dann schmal und hell
function glow(c, col, a, w) {
  c.strokeStyle = col; c.lineJoin = c.lineCap = 'round';
  for (const [k, l] of [[0.16, 7], [0.3, 3.5], [1, 1.3]]) { c.globalAlpha = a * k; c.lineWidth = l * (w || 1); c.stroke(); }
  c.globalAlpha = 1;
}
function kulBody(c, fill, col, a, w) { c.globalAlpha = 0.85; c.fillStyle = fill; c.fill(); glow(c, col, a, w); }
const KUL = {
  // Asteroidengürtel: kantige Brocken mit Facetten
  dust: (c, w, h, near, put) => {
    for (let i = 0; i < (near ? 5 : 13); i++) {
      const r = near ? rnd(26, 58) : rnd(8, 24), n = 8, p = Array.from({ length: n }, (_, j) => { const a = j / n * TAU, q = r * rnd(0.72, 1.08); return [Math.cos(a) * q, Math.sin(a) * q]; });
      const m = [rnd(-0.2, 0.2) * r, rnd(-0.2, 0.2) * r];
      put(near ? (i % 2 ? rnd(0, 0.16) : rnd(0.84, 1)) * w : rnd(0, w), (i + rnd(0.2, 0.8)) / (near ? 5 : 13) * h, r, () => {
        poly(c, p); kulBody(c, '#0c0a1c', '#8a7dff', near ? 0.5 : 0.4);
        for (let j=0;j<n;j++) {
          poly(c,[m,p[j],p[(j+1)%n]]);
          c.fillStyle = ['#19192f','#13152b','#211d39','#302649','#443a69','#55497b','#302952','#252140'][j];
          c.fill();
        }
        c.beginPath(); for (const j of [0, 2, 5]) { c.moveTo(m[0], m[1]); c.lineTo(p[j][0], p[j][1]); } glow(c, '#8a7dff', 0.2, 0.7);
      });
    }
  },
  // Violetter Nebel: Wolkenbänke aus gestaffelten Bögen
  storm: (c, w, h, near, put) => {
    const n = near ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const r = near ? 74 : 46, k = 5, side = i % 2, off = Array.from({ length: k }, () => rnd(0.55, 1));
      put(side ? w * 1.02 : -w * 0.02, (i + 0.5) / n * h, r * 3, () => {
        const path = d => { c.beginPath(); for (let j = 0; j < k; j++) { const y = (j - (k - 1) / 2) * r * 0.85, q = r * off[j] * (1 - Math.abs(j - 2) * 0.16) - d; c.moveTo(0, y); c.arc(0, y, q, 0, TAU); } };
        // Nur die Außenkante leuchtet: erst alle Bögen, dann das Innere ausschneiden und füllen
        path(0); glow(c, near ? '#ff5fd8' : '#a35bff', near ? 0.6 : 0.45);
        c.globalCompositeOperation = 'destination-out'; path(0.7); c.fillStyle = '#000'; c.fill();
        c.globalCompositeOperation = 'source-over'; c.fillStyle = near ? 'rgba(84,18,96,.75)' : 'rgba(46,14,86,.75)'; c.fill();
      });
    }
  },
  // Eisring: großer Planet mit Ring, davor Eisnadeln
  snow: (c, w, h, near, put) => {
    if (!near) {
      const R = Math.min(w, h) * 0.3;
      put(w * 0.74, h * 0.34, R * 2.3, () => {
        c.rotate(-0.42);
        const ring = (a, b) => { for (const [k, al] of [[1.55, 0.6], [1.72, 0.35], [2, 0.5]]) { c.beginPath(); c.ellipse(0, 0, R * k, R * k * 0.26, 0, a, b); glow(c, '#7ad8ff', al); } };
        ring(PI, TAU); c.beginPath(); c.arc(0, 0, R, 0, TAU);
        const g = c.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#0f4a62'); g.addColorStop(1, '#03111a'); kulBody(c, g, '#bff0ff', 0.55);
        for (const y of [-0.45, -0.1, 0.4]) { const q = Math.sqrt(1 - y * y) * R; c.beginPath(); c.moveTo(-q, y * R); c.quadraticCurveTo(0, y * R + R * 0.18, q, y * R); glow(c, '#7ad8ff', 0.22, 0.8); }
        ring(0, PI);
      });
      return;
    }
    for (let i = 0; i < 6; i++) {
      const l = rnd(40, 90), b = l * 0.2, a = rnd(-0.5, 0.5);
      put((i % 2 ? rnd(0, 0.12) : rnd(0.88, 1)) * w, (i + 0.5) / 6 * h, l, () => { c.rotate(a); poly(c, [[0, -l], [b, -l * 0.2], [0, l * 0.7], [-b, -l * 0.2]]); kulBody(c, 'rgba(10,60,84,.6)', '#bff0ff', 0.5); c.beginPath(); c.moveTo(0, -l); c.lineTo(0, l * 0.7); glow(c, '#7ad8ff', 0.3, 0.7); });
    }
  },
  // Sonnenkorona: Sonnenrand mit Protuberanzen, davor Glutbögen
  embers: (c, w, h, near, put) => {
    if (!near) {
      const R = w * 0.62;
      put(w * 0.1, h * 0.42, R * 1.5, () => {
        c.beginPath(); c.arc(0, 0, R, 0, TAU); const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, '#5a1a06'); g.addColorStop(1, '#2a0903'); kulBody(c, g, '#ffb347', 0.7, 1.3);
        for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3, q = R * rnd(0.06, 0.17); c.beginPath(); c.arc(Math.cos(a) * R, Math.sin(a) * R, q, a - PI / 2, a + PI / 2); glow(c, i % 2 ? '#ff6a1a' : '#ffb347', 0.5); }
        for (const k of [0.55, 0.75]) { c.beginPath(); c.arc(0, 0, R * k, -0.9, 0.9); glow(c, '#ff6a1a', 0.25, 0.8); }
      });
      return;
    }
    for (let i = 0; i < 4; i++) { const r = rnd(38, 70), s = i % 2; put(s ? w : 0, (i + 0.5) / 4 * h, r * 1.4, () => { for (const k of [1, 0.72, 0.45]) { c.beginPath(); c.arc(0, 0, r * k, s ? PI / 2 : -PI / 2, s ? PI * 1.5 : PI / 2); glow(c, k === 1 ? '#ffb347' : '#ff6a1a', 0.4 * k + 0.1); } }); }
  },
  // Wrackfeld: zerbrochene Rümpfe und Gitterträger
  wrecks: (c, w, h, near, put) => {
    for (let i = 0; i < (near ? 4 : 5); i++) {
      const s = near ? rnd(46, 66) : rnd(24, 40), a = rnd(-0.7, 0.7), truss = i % 2;
      put(near ? (i % 2 ? 0.02 : 0.98) * w : rnd(0.1, 0.9) * w, (i + 0.5) / (near ? 4 : 5) * h, s * 2, () => {
        c.rotate(a);
        if (truss) { c.beginPath(); for (const y of [-0.22, 0.22]) { c.moveTo(-s * 1.4, y * s); c.lineTo(s * 1.4, y * s); } for (let j = -3; j < 3; j++) { c.moveTo(j * s * 0.46, -0.22 * s); c.lineTo((j + 1) * s * 0.46, 0.22 * s); c.lineTo((j + 1) * s * 0.46, -0.22 * s); } glow(c, '#9dff4f', near ? 0.4 : 0.3); return; }
        poly(c, [[-s * 1.5, -s * 0.2], [-s * 0.6, -s * 0.5], [s * 0.5, -s * 0.45], [s * 0.8, -s * 0.1], [s * 0.45, s * 0.05], [s * 0.75, s * 0.4], [-s * 0.7, s * 0.45], [-s * 1.3, s * 0.2]]); kulBody(c, '#08120d', '#9dff4f', near ? 0.45 : 0.35);
        c.beginPath(); for (let j = 0; j < 4; j++) { c.moveTo(-s * 0.9 + j * s * 0.32, -s * 0.12); c.lineTo(-s * 0.74 + j * s * 0.32, -s * 0.12); } glow(c, '#d8ffe8', 0.5);
      });
    }
  },
  // Ereignishorizont: gekrümmtes Raumgitter, davor Splitter
  hole: (c, w, h, near, put) => {
    if (!near) {
      const cx = w / 2, cy = h * 0.1;
      const bend = (x, y) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) + 1, k = Math.min(0.75, 9000 / (d * d + 9000)); return [x - dx * k, y - dy * k]; };
      c.beginPath();
      for (let x = -w * 0.2; x <= w * 1.2; x += w / 9) for (let y = 0; y <= h + 12; y += 12) { const [a, b] = bend(x, y); y ? c.lineTo(a, b) : c.moveTo(a, b); }
      for (let y = 0; y <= h; y += w / 9) for (let x = -w * 0.2; x <= w * 1.2; x += 12) { const [a, b] = bend(x, y); x > -w * 0.2 ? c.lineTo(a, b) : c.moveTo(a, b); }
      glow(c, '#8a5bff', 0.3, 0.8);
      return;
    }
    for (let i = 0; i < 7; i++) { const l = rnd(16, 38), a = rnd(0, TAU); put((i % 2 ? rnd(0, 0.15) : rnd(0.85, 1)) * w, (i + 0.5) / 7 * h, l, () => { c.rotate(a); poly(c, [[0, -l], [l * 0.45, l * 0.3], [-l * 0.3, l * 0.6]]); kulBody(c, '#0a0618', '#b48cff', 0.5); }); }
  },
};
function kulOf(i) {
  i %= SECTORS.length;
  if (kulCache[i]) return kulCache[i];
  for (const k in kulCache) if (+k !== bgFrom % SECTORS.length && +k !== bgTo % SECTORS.length) delete kulCache[k];
  // Jedes Objekt bekommt ein eigenes kleines Bild. Ganze Ebenen wären meist leer und kosten beim Zeichnen zu viel.
  return kulCache[i] = [false, true].map(near => {
    const objs = [];
    const mk = (w, h) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.ceil(w * KQ)); o.height = Math.max(1, Math.ceil(h * KQ)); const c = o.getContext('2d'); c.scale(KQ, KQ); return [o, c]; };
    const amb = SECTORS[i].amb;
    if (!near && amb === 'hole') { const [o, c] = mk(VW, VH); KUL.hole(c, VW, VH, false); return [{ o, x: 0, y: 0, w: VW, h: VH, still: true }]; }
    // Zeichenfunktionen malen in das Bild des jeweiligen Objekts
    let cur = null; const px = new Proxy({}, { get: (_, k) => typeof cur[k] === 'function' ? cur[k].bind(cur) : cur[k], set: (_, k, v) => { cur[k] = v; return true; } });
    const put = (x, y, r, fn) => {
      r += 8; const x0 = Math.max(0, x - r), x1 = Math.min(VW, x + r); if (x1 <= x0) return;
      const [o, c] = mk(x1 - x0, r * 2); c.translate(x - x0, r); cur = c; fn(); objs.push({ o, x: x0, y: y - r, w: x1 - x0, h: r * 2 });
    };
    KUL[amb](px, VW, VH, near, put);
    return objs;
  });
}
function drawKulisse(dt, sp) {
  const c = ctx, L = Math.max(1, VH);
  c.save(); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const one = (i, k) => kulOf(i).forEach((objs, e) => {
    c.globalAlpha = k * (e ? 0.6 : 0.75);
    for (const b of objs) {
      if (b.still) { c.drawImage(b.o, 0, 0, b.w, b.h); continue; }
      // Umlauf: das Objekt erscheint in jeder Bildhöhe einmal
      for (let y = (((b.y + kulY[e]) % L) + L) % L - L * Math.ceil(b.h / L); y < VH; y += L) if (y + b.h > 0) c.drawImage(b.o, b.x, y, b.w, b.h);
    }
  });
  for (const e of [0, 1]) kulY[e] = (kulY[e] + KV[e] * dt * (1 + (sp - 1) * 0.5)) % Math.max(1, VH);
  if (bgK < 1) one(bgFrom, 1 - bgK);
  one(bgTo, bgK); c.restore();
}
