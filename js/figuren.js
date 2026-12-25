'use strict';
// Querschläger: Figuren der Gegner und Bosse im Neon-Stil. Nur Aussehen, keine Regeln.
// Jede Funktion malt um (0,0) mit Blick nach unten: c = Zeichenfläche, r = Radius, t = Zeit, a = Winkel zum Schiff, col = Farbe.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich. Hier ist nur FIG sichtbar.

// ================= Figuren =================
const FIG = (() => {
  const TT = Math.PI * 2, PP = Math.PI;
  const P = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  const O = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TT); };
  const mir = p => p.concat(p.slice().reverse().map(([x, y]) => [-x, y]));
  // Leuchtende Kante: breit und schwach, dann schmal und hell. Bosse bekommen einen dritten, weichen Saum.
  let gross = false;
  const glo = (c, col, w = 1.6, a = 1) => {
    const g0 = c.globalAlpha; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round';
    if (gross) { c.globalAlpha = a * 0.13; c.lineWidth = w * 5; c.stroke(); }
    if (gross || (w >= 1.3 && !fig.sparsam)) { c.globalAlpha = a * 0.3; c.lineWidth = w * 2.8; c.stroke(); }
    c.globalAlpha = a; c.lineWidth = w; c.stroke(); c.globalAlpha = g0;
  };
  // Rumpf: dunkler Verlauf, rechte Hälfte im Schatten, leuchtende Kante
  function hull(c, path, r, hi, lo, col, w) {
    // Ein Verlauf von links nach rechts ersetzt das teure Ausschneiden der Schattenhälfte
    path(); const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, hi); g.addColorStop(0.55, lo); g.addColorStop(1, '#05060f');
    c.fillStyle = g; c.fill(); glo(c, col, w);
  }
  const core = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r * 2.2); g.addColorStop(0, '#fff'); g.addColorStop(.35, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; O(c, x, y, r * 2.2); c.fill(); c.restore(); };
  const jet = (c, x, y, w, l, col) => { const g = c.createLinearGradient(0, y, 0, y - l); g.addColorStop(0, '#fff'); g.addColorStop(.3, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; P(c, [[x - w, y], [x + w, y], [x, y - l]]); c.fill(); c.restore(); };
  const GEGNER = {
    jaeger(c, r, t, a, col) {
      for (const s of [-1, 1]) jet(c, s * r * .42, -r * .55, r * .2, r * (.9 + .2 * Math.sin(t * 30 + s)), col);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); hull(c, () => P(c, [[r * .12, r * 1.25], [r * .2, -r * .3], [r * .55, -r * .7], [r * 1.15, -r * .95], [r * .95, -r * .1], [r * .5, r * .25]]), r, '#7a1730', '#2a0712', col, 1.4); c.restore(); }
      hull(c, () => P(c, mir([[0, r * .75], [r * .24, 0], [r * .16, -r * .6]])), r, '#ffb3c0', '#a02040', col, 1);
      core(c, 0, r * .1, r * .16, '#ff5d73');
    },
    drohne(c, r, t, a, col) {
      c.save(); c.rotate(t * .8); for (let i = 0; i < 3; i++) { c.rotate(TT / 3); hull(c, () => P(c, [[-r * .3, -r * .6], [-r * .42, -r * 1.12], [r * .1, -r * 1.3], [r * .42, -r * .7]]), r, '#6b430d', '#2b1a05', col, 1.2); } c.restore();
      hull(c, () => O(c, 0, 0, r * .78), r, '#5a3809', '#1d1002', col, 1.5);
      const x = Math.cos(a) * r * .2, y = Math.sin(a) * r * .2;
      O(c, x, y, r * .46); c.fillStyle = col; c.fill(); O(c, x * 1.4, y * 1.4, r * .25); c.fillStyle = '#1a0d00'; c.fill(); O(c, x * 1.4 - r * .1, y * 1.4 - r * .1, r * .08); c.fillStyle = '#fff'; c.fill();
    },
    panzer(c, r, t, a, col) {
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); hull(c, () => { c.beginPath(); c.roundRect(r * .62, -r * .95, r * .42, r * 1.9, 4); }, r, '#3c2d66', '#151026', col, 1.3);
        c.strokeStyle = 'rgba(200,175,255,.45)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 6; i++) { const y = -r * .9 + ((i * r * .32 + t * 9) % (r * 1.85)); c.moveTo(r * .68, y); c.lineTo(r * .98, y); } c.stroke(); c.restore(); }
      hull(c, () => P(c, mir([[0, r * .95], [r * .5, r * .7], [r * .68, 0], [r * .5, -r * .8], [0, -r * .9]])), r, '#4c3a85', '#1a1330', col, 1.8);
      c.fillStyle = 'rgba(200,175,255,.7)'; for (const s of [-1, 1]) for (const y of [-.5, .45]) c.fillRect(s * r * .4 - 1.5, y * r - 1.5, 3, 3);
      c.save(); c.rotate(a - PP / 2); hull(c, () => { c.beginPath(); c.roundRect(-r * .13, r * .2, r * .26, r * .95, 2); }, r, '#f0e8ff', '#7e68bd', col, 1); c.fillStyle = '#fff'; c.fillRect(-r * .2, r * 1.05, r * .4, r * .13);
      hull(c, () => P(c, Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TT) * r * .42, Math.sin(i / 6 * TT) * r * .42])), r, '#6d55b0', '#2c2150', col, 1.3); core(c, 0, 0, r * .12, col); c.restore();
    },
    waechter(c, r, t, a, col) {
      hull(c, () => P(c, mir([[0, r * .55], [r * .5, r * .75], [r * 1.05, r * .35], [r * .8, -r * .35], [r * .35, -r * .5], [r * .3, -r * 1.05], [0, -r * .8]])), r, '#0f5a80', '#04202f', col, 1.6);
      c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * r * .25, r * .3); c.lineTo(s * r * .72, r * .38); } glo(c, '#c8f4ff', 1.3);
      core(c, 0, -r * .3, r * (.2 + .03 * Math.sin(t * 5)), col);
    },
    lauerer(c, r, t, a, col) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = (i - 1) * .62 + Math.sin(t * 5 + i * 2 + s) * .1, kx = s * Math.cos(b) * r * 1.2, ky = Math.sin(b) * r * 1.2 - r * .35; c.beginPath(); c.moveTo(s * r * .5, 0); c.lineTo(kx, ky); c.lineTo(kx + s * r * .35, ky + r * .75); glo(c, col, 1.4); O(c, kx, ky, 1.8); c.fillStyle = '#d8ffe0'; c.fill(); }
      hull(c, () => { c.beginPath(); c.ellipse(0, -r * .35, r * .62, r * .75, 0, 0, TT); }, r, '#1f6b38', '#08200f', col, 1.4);
      hull(c, () => P(c, mir([[0, r * .75], [r * .5, r * .3], [r * .5, -r * .2], [0, -r * .4]])), r, '#2a8a49', '#0b2c15', col, 1.4);
      c.save(); c.translate(0, r * .15); c.rotate(a - PP / 2); c.fillStyle = '#d8ffe0'; c.fillRect(-1.6, 0, 3.2, r * 1.25); core(c, 0, r * 1.25, 1.8 + Math.sin(t * 8), '#ff5d73'); c.restore();
      c.fillStyle = '#fff'; for (const s of [-1, 1]) { O(c, s * r * .2, r * .05, 1.7); c.fill(); }
    },
    spiegel(c, r, t, a, col) {
      c.save(); c.rotate(t * .4); const p = Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * TT) * r * 1.08, Math.sin(i / 8 * TT) * r * 1.08]), q = p.map(([x, y]) => [x * .48, y * .48]);
      for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, l = .5 + .5 * Math.cos(i / 8 * TT + t * .4 + 2.3); P(c, [p[i], p[j], q[j], q[i]]); c.fillStyle = `rgb(${40 + 205 * l | 0},${50 + 200 * l | 0},${95 + 160 * l | 0})`; c.fill(); }
      P(c, q); const g = c.createLinearGradient(-r / 2, -r / 2, r / 2, r / 2); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#7f8cc0'); g.addColorStop(1, '#dfe6ff'); c.fillStyle = g; c.fill(); P(c, q); glo(c, '#fff', .8); P(c, p); glo(c, '#f2f5ff', 1.4); c.restore();
      const k = (t * .5) % 1; c.save(); O(c, 0, 0, r); c.clip(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,255,255,.4)'; c.rotate(-.7); c.fillRect((k * 5 - 2.5) * r, -r * 2, r * .35, r * 4); c.restore();
    },
    heiler(c, r, t, a, col) {
      O(c, 0, 0, r * 1.25); glo(c, col, .8, .5);
      c.save(); c.rotate(t * 1.2); for (let i = 0; i < 3; i++) { c.rotate(TT / 3); hull(c, () => { c.beginPath(); c.roundRect(-r * .26, -r * 1.5, r * .52, r * .5, 3); }, r, '#2a9b5a', '#0a2a18', col, 1); } c.restore();
      hull(c, () => P(c, [[-.32, -.85], [.32, -.85], [.32, -.32], [.85, -.32], [.85, .32], [.32, .32], [.32, .85], [-.32, .85], [-.32, .32], [-.85, .32], [-.85, -.32], [-.32, -.32]].map(([x, y]) => [x * r, y * r])), r, '#e6fff0', '#36b06c', col, 1.5); core(c, 0, 0, r * .22, col);
    },
    traeger(c, r, t, a, col) {
      for (const s of [-1, 1]) jet(c, s * r * .55, -r * .6, r * .16, r * .6, col);
      hull(c, () => P(c, mir([[0, r * .5], [r * .4, r * .62], [r * .55, r * .3], [r * 1.25, r * .5], [r * 1.35, -r * .15], [r * .85, -r * .6], [r * .3, -r * .62], [r * .22, -r * .95], [0, -r * .95]])), r, '#8a3d20', '#2a1006', col, 1.8);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); P(c, [[r * .6, r * .1], [r * 1.15, r * .22], [r * 1.18, -r * .1], [r * .65, -r * .3]]); c.fillStyle = '#160803'; c.fill(); glo(c, '#ffb08f', .8); for (let i = 0; i < 3; i++) { const on = (t * 3 | 0) % 3 === i; O(c, r * (.72 + i * .17), -r * .02, 2); c.fillStyle = on ? '#fff' : col; c.fill(); } c.restore(); }
      P(c, mir([[0, r * .4], [r * .26, r * .42], [r * .2, -r * .1]])); c.fillStyle = '#ffd9c7'; c.fill(); core(c, 0, r * .42, r * .13, col); c.fillStyle = '#ffd0ba'; c.fillRect(-r * .1, -r * .75, r * .2, r * .3);
    },
    minen(c, r, t, a, col) {
      for (let i = -1; i <= 1; i++) { const x = i * r * .62, y = r * (.95 - Math.abs(i) * .16) + Math.sin(t * 3 + i) * 1.5; c.beginPath(); for (let k = 0; k < 6; k++) { const b = k / 6 * TT + t * .6; c.moveTo(x, y); c.lineTo(x + Math.cos(b) * r * .36, y + Math.sin(b) * r * .36); } glo(c, col, .9); O(c, x, y, r * .23); c.fillStyle = (t * 4 + i | 0) % 3 ? '#5a1052' : '#fff'; c.fill(); }
      hull(c, () => { c.beginPath(); c.moveTo(0, r * .45); c.quadraticCurveTo(r * .7, r * .5, r * 1.35, r * .1); c.quadraticCurveTo(r * .9, -r * .5, r * .3, -r * .55); c.lineTo(0, -r * .95); c.lineTo(-r * .3, -r * .55); c.quadraticCurveTo(-r * .9, -r * .5, -r * 1.35, r * .1); c.quadraticCurveTo(-r * .7, r * .5, 0, r * .45); }, r, '#8a1f7c', '#250722', col, 1.6);
      // Auge mit Lidern: Es verfolgt das Schiff und zielt, bevor eine Mine fällt
      const x = Math.cos(a) * r * .22, y = Math.sin(a) * r * .1 - r * .06;
      c.beginPath(); c.moveTo(-r * .85, r * .02); c.quadraticCurveTo(0, -r * .72, r * .85, r * .02); c.quadraticCurveTo(0, r * .52, -r * .85, r * .02); c.fillStyle = '#ffd9f6'; c.fill(); glo(c, '#ffb0ee', .8);
      O(c, x, y, r * .27); c.fillStyle = '#c02ab0'; c.fill(); O(c, x, y, r * .13); c.fillStyle = '#1a0418'; c.fill(); O(c, x - r * .09, y - r * .09, r * .06); c.fillStyle = '#fff'; c.fill();
    },
    kristall(c, r, t, a, col) {
      c.save(); c.rotate(t * .5); for (const [b, l, w] of [[0, 1.3, .36], [1.1, .95, .3], [2.2, 1.15, .34], [3.4, .9, .28], [4.3, 1.2, .34], [5.3, .8, .26]]) { c.save(); c.rotate(b); P(c, [[0, 0], [w * r, -l * r * .55], [0, -l * r], [-w * r, -l * r * .55]]); c.fillStyle = 'rgba(60,170,210,.55)'; c.fill(); P(c, [[0, 0], [0, -l * r], [-w * r, -l * r * .55]]); c.fillStyle = 'rgba(220,250,255,.5)'; c.fill(); P(c, [[0, 0], [w * r, -l * r * .55], [0, -l * r], [-w * r, -l * r * .55]]); glo(c, col, 1); c.restore(); } c.restore(); core(c, 0, 0, r * .2, col);
    },
  };
  const BOSSE = {
    // Kanonenboot
    boot(c, r, t) { const col = '#ff3d7f';
      for (const x of [-.3, .3]) jet(c, x * r, -r * .8, r * .13, r * .5, col);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); hull(c, () => P(c, [[r * .5, -r * .3], [r * 1.1, -r * .5], [r * 1.25, r * .3], [r * .5, r * .35]]), r, '#7a1238', '#250512', col, 2); hull(c, () => { c.beginPath(); c.roundRect(r * .86, -r * .1, r * .24, r * 1.05, 3); }, r, '#ffd1e0', '#8a2c50', col, 1.2); c.restore(); }
      hull(c, () => P(c, mir([[0, r * 1.05], [r * .38, r * .6], [r * .6, -r * .1], [r * .45, -r * .8], [0, -r * .9]])), r, '#a01a4c', '#2a0716', col, 2.2); core(c, 0, r * .1, r * .2, '#ff3d7f'); },
    // Felsbrecher
    0(c, r, t) { const col = '#ff3d7f', k = .12 * Math.sin(t * 2);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(r * .75, r * .1); c.rotate(-k); hull(c, () => P(c, [[0, -r * .3], [r * .55, -r * .25], [r * .8, r * .35], [r * .55, r * 1.05], [r * .1, r * 1.2], [r * .3, r * .75], [r * .12, r * .55], [r * .32, r * .3], [0, r * .2]]), r, '#a8826a', '#33231c', col, 1.8); c.restore(); }
      hull(c, () => P(c, [[-.85, -.2], [-.6, -.8], [-.1, -.98], [.5, -.85], [.9, -.3], [.75, .35], [.3, .7], [-.35, .68], [-.8, .3]].map(([x, y]) => [x * r, y * r])), r, '#8c6a4e', '#2c1d15', col, 2.2);
      c.beginPath(); for (const p of [[[-.6, -.5], [-.3, -.2], [-.45, .2]], [[.2, -.8], [.35, -.4], [.7, -.2]], [[-.1, .6], [.1, .35], [.45, .4]]]) p.forEach(([x, y], i) => i ? c.lineTo(x * r, y * r) : c.moveTo(x * r, y * r)); glo(c, '#ff9a4a', 1.6);
      c.save(); c.translate(0, r * .72); for (let i = 0; i < 4; i++) { const w = r * (.36 - i * .08), y = i * r * .14, o = Math.sin(t * 9 + i) * r * .05; P(c, [[-w + o, y], [w + o, y], [w * .75, y + r * .15], [-w * .75, y + r * .15]]); c.fillStyle = i % 2 ? '#8b93ad' : '#dfe6ff'; c.fill(); } c.restore(); core(c, 0, -r * .1, r * .22, '#ff3d7f'); },
    // Nebelhai
    1(c, r, t) { const col = '#ff5fd8', w = Math.sin(t * 3) * r * .12;
      hull(c, () => { c.beginPath(); c.moveTo(-r * .12, -r * .7); c.quadraticCurveTo(-r * .1 + w, -r * 1.1, -r * .5 + w * 2, -r * 1.45); c.lineTo(w * 2, -r * 1.25); c.lineTo(r * .5 + w * 2, -r * 1.45); c.quadraticCurveTo(r * .1 + w, -r * 1.1, r * .12, -r * .7); c.closePath(); }, r, '#7a2a9a', '#1f0830', col, 1.6);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); hull(c, () => { c.beginPath(); c.moveTo(r * .4, r * .15); c.quadraticCurveTo(r * 1.1, 0, r * 1.45, -r * .6); c.quadraticCurveTo(r * .85, -r * .5, r * .42, -r * .35); c.closePath(); }, r, '#8a35b0', '#240a38', col, 1.7); c.restore(); }
      hull(c, () => { c.beginPath(); c.moveTo(0, r * 1.25); c.bezierCurveTo(r * .55, r * .75, r * .72, 0, r * .15, -r * .85); c.lineTo(-r * .15, -r * .85); c.bezierCurveTo(-r * .72, 0, -r * .55, r * .75, 0, r * 1.25); }, r, '#b04ad0', '#2a0c40', col, 2.2);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); P(c, [[r * .14, r * .62], [r * .38, r * .42], [r * .3, r * .66]]); c.fillStyle = '#fff'; c.fill(); glo(c, '#ff9af0', 1); c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(r * .22, r * (.12 - i * .13)); c.lineTo(r * .44, r * (.04 - i * .13)); } glo(c, '#ffc8f6', 1); c.restore(); }
      c.beginPath(); for (let i = 0; i < 5; i++) c[i ? 'lineTo' : 'moveTo']((i % 2 ? 1 : -1) * r * .07, r * (.3 - i * .24)); glo(c, '#fff', 1.1, .5 + .5 * Math.sin(t * 13)); c.beginPath(); for (let i = 0; i < 7; i++) c[i ? 'lineTo' : 'moveTo']((i - 3) * r * .085, r * (i % 2 ? .98 : .86)); glo(c, '#fff', .9); },
    // Frostkoloss
    2(c, r, t) { const col = '#7ad8ff';
      c.save(); c.rotate(t * .15); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TT); hull(c, () => P(c, [[-r * .2, -r * .5], [-r * .26, -r * 1.05], [0, -r * 1.5], [r * .26, -r * 1.05], [r * .2, -r * .5]]), r, '#d8f6ff', '#1a5a78', col, 1.6); c.beginPath(); c.moveTo(0, -r * .5); c.lineTo(0, -r * 1.4); for (const s of [-1, 1]) { c.moveTo(0, -r * .9); c.lineTo(s * r * .19, -r * 1.05); } glo(c, '#fff', .8, .8); c.restore(); }
      for (let i = 0; i < 6; i++) { c.save(); c.rotate((i + .5) / 6 * TT); P(c, [[-r * .12, -r * .6], [0, -r * 1.02], [r * .12, -r * .6]]); c.fillStyle = 'rgba(122,216,255,.45)'; c.fill(); glo(c, col, .9); c.restore(); } c.restore();
      hull(c, () => P(c, Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TT) * r * .75, Math.sin(i / 6 * TT) * r * .75])), r, '#5cc4ea', '#0a2f45', '#dff8ff', 2.2);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); P(c, [[r * .12, r * .1], [r * .48, -r * .1], [r * .4, r * .2]]); c.fillStyle = '#fff'; c.fill(); glo(c, '#7ad8ff', 1.2); c.restore(); } c.beginPath(); c.moveTo(-r * .3, r * .42); c.lineTo(-r * .1, r * .34); c.lineTo(r * .1, r * .42); c.lineTo(r * .3, r * .34); glo(c, '#dff8ff', 1.2); },
    // Sonnenfürst
    3(c, r, t) { const col = '#ffb347';
      core(c, 0, 0, r * .75, '#ff6a1a'); for (const [n, d, l, f, w] of [[12, .12, 1.5, '#b3360a', 1.2], [12, -.2, 1.22, '#ff8a1a', 1.2]]) { c.save(); c.rotate(t * d); for (let i = 0; i < n; i++) { c.rotate(TT / n); const q = l + .1 * Math.sin(t * 4 + i * 2); c.beginPath(); c.moveTo(-r * .2, -r * .75); c.quadraticCurveTo(-r * .05, -r * 1.05, r * .1, -r * q); c.quadraticCurveTo(r * .22, -r * 1, r * .2, -r * .75); c.fillStyle = f; c.fill(); glo(c, col, w * .7); } c.restore(); }
      hull(c, () => O(c, 0, 0, r * .85), r, '#ffd98a', '#a8320a', '#ffe9b0', 2.2); P(c, mir([[0, -r * .3], [r * .22, -r * .62], [r * .32, -r * .36], [r * .6, -r * .62], [r * .55, -r * .12], [0, -r * .08]])); c.fillStyle = '#ffe27a'; c.fill(); glo(c, '#fff3c4', 1.1);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); P(c, [[r * .12, r * .16], [r * .5, r * .02], [r * .4, r * .24]]); c.fillStyle = '#2a0a02'; c.fill(); O(c, r * .3, r * .14, r * .045); c.fillStyle = '#fff'; c.fill(); c.restore(); } c.beginPath(); c.arc(0, r * .3, r * .28, .3, PP - .3); glo(c, '#5a1404', 1.8); },
    // Schrottkönig
    4(c, r, t) { const col = '#9dff4f';
      c.save(); c.translate(-r * 1.05, r * .25); c.rotate(t * 3); hull(c, () => P(c, Array.from({ length: 20 }, (_, i) => { const q = i % 2 ? .4 : .56; return [Math.cos(i / 20 * TT) * r * q, Math.sin(i / 20 * TT) * r * q]; })), r, '#e6ecf5', '#5a6472', '#e8ffd0', 1.3); O(c, 0, 0, r * .14); c.fillStyle = '#1a2410'; c.fill(); c.restore();
      c.beginPath(); c.moveTo(r * .6, -r * .1); c.lineTo(r * 1.15, -r * .35); c.lineTo(r * 1.2, r * .3); glo(c, '#c0c8d4', 3); c.save(); c.translate(r * 1.2, r * .45); c.beginPath(); c.arc(0, r * .1, r * .3, PP, TT); c.strokeStyle = '#ff4d4d'; c.lineWidth = r * .18; c.stroke(); c.fillStyle = '#fff'; c.fillRect(-r * .39, r * .1, r * .18, r * .18); c.fillRect(r * .21, r * .1, r * .18, r * .18); c.restore();
      hull(c, () => P(c, [[-.8, -.45], [-.2, -.6], [.1, -.5], [.7, -.62], [.85, 0], [.62, .5], [.25, .55], [.1, .8], [-.4, .75], [-.55, .45], [-.9, .3]].map(([x, y]) => [x * r, y * r])), r, '#6a7a70', '#161e19', col, 2.2);
      P(c, [[-.75, -.4], [-.2, -.55], [-.15, 0], [-.7, .1]].map(([x, y]) => [x * r, y * r])); c.fillStyle = '#b5622a'; c.fill(); P(c, [[.15, .05], [.75, 0], [.55, .42], [.2, .45]].map(([x, y]) => [x * r, y * r])); c.fillStyle = '#48627a'; c.fill(); c.fillStyle = '#e8ffd0'; for (const [x, y] of [[-.65, -.32], [-.28, -.42], [-.25, -.08], [.25, .12], [.62, .08], [.5, .34]]) { O(c, x * r, y * r, 1.7); c.fill(); }
      hull(c, () => P(c, [[-.6, -.55], [-.75, -1.2], [-.38, -.88], [-.1, -1.35], [.18, -.88], [.6, -1.15], [.5, -.55]].map(([x, y]) => [x * r, y * r])), r, '#ffe27a', '#8a6a10', '#ffe9a6', 1.6); O(c, -r * .12, r * .3, r * .2); c.fillStyle = '#0c1408'; c.fill(); glo(c, col, 1.4); core(c, -r * .12, r * .3, r * .09, '#ff4d4d'); O(c, r * .3, r * .22, r * .1); c.fillStyle = col; c.fill(); },
    // Leerenauge
    5(c, r, t) { const col = '#b48cff';
      for (let i = 0; i < 10; i++) { const b = i / 10 * TT + .15, w = Math.sin(t * 2 + i) * .25; c.beginPath(); c.moveTo(Math.cos(b) * r * .8, Math.sin(b) * r * .6); c.quadraticCurveTo(Math.cos(b + w) * r * 1.2, Math.sin(b + w) * r * 1.0, Math.cos(b + w * 1.8) * r * 1.6, Math.sin(b + w * 1.8) * r * 1.3); glo(c, i % 2 ? '#7a4be0' : col, 2); }
      const lid = () => { c.beginPath(); c.moveTo(-r * 1.2, 0); c.quadraticCurveTo(0, -r * 1.25, r * 1.2, 0); c.quadraticCurveTo(0, r * 1.25, -r * 1.2, 0); }; lid(); c.fillStyle = '#0a0418'; c.fill(); c.save(); lid(); c.clip();
      const g = c.createRadialGradient(0, 0, r * .2, 0, 0, r * .72); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ff7ae0'); g.addColorStop(.7, '#6a2ae0'); g.addColorStop(1, '#1a0840'); O(c, 0, 0, r * .72); c.fillStyle = g; c.fill(); c.save(); c.rotate(t * .5); c.beginPath(); for (let i = 0; i < 18; i++) { const b = i / 18 * TT; c.moveTo(Math.cos(b) * r * .3, Math.sin(b) * r * .3); c.lineTo(Math.cos(b + .25) * r * .7, Math.sin(b + .25) * r * .7); } glo(c, '#ffd8ff', .7, .6); c.restore(); O(c, 0, 0, r * .3); c.fillStyle = '#000'; c.fill(); glo(c, '#fff', 1.3); c.restore(); lid(); glo(c, col, 2.4);
      c.save(); c.scale(1, .28); O(c, 0, 0, r * 1.45); c.restore(); glo(c, '#e8d8ff', 1, .55); },
  };
  // Verkleinerung für Figuren, die sonst weit über ihre Trefferfläche ragen
  const MASS = { traeger: 0.85, minen: 0.88, kristall: 0.88, heiler: 0.85, boss: 0.92 };
  const fig = {
    sparsam: false, // true: Gegner ohne Leuchtsaum, gesetzt von sharpCheck() auf langsamen Geräten
    kennt: type => type in GEGNER,
    gegner(c, type, r, t, a, col) { gross = false; const k = MASS[type] || 1; c.scale(k, k); GEGNER[type](c, r, t, a, col); },
    boss(c, f, r, t) { gross = true; c.scale(MASS.boss, MASS.boss); BOSSE[f](c, r, t); },
  };
  return fig;
})();
