'use strict';
// Querschläger: Zeichnen von Feld, Schiff, Gegnern und Geschossen; Anzeige im Flug.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Zeichnen =================
const colorOf = () => COLORS.find(c => c.id === save.color) || COLORS[0];
const shapeOf = id => SHAPES.find(s => s.id === id) || SHAPES[0];
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
function fs(c, fill, stroke, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 2; c.strokeStyle = stroke; c.stroke(); }
function ngon(c, n, r, rot) { const p = []; for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(c, p); }

// Ausbaustufe des Schiffs, 0 bis 3: Summe aller Upgrade-Stufen ab 6, 25 und 60
function shipTier() { let n = 0; for (const k in save.up) n += save.up[k] | 0; return n >= 60 ? 3 : n >= 25 ? 2 : n >= 6 ? 1 : 0; }
// Anbauten unter dem Rumpf: 1 Seitenkanonen, 2 Außenflügel, 3 Heckfinnen und Lichtkante
function drawTier(c, tier, co, wx, ey) {
  c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1);
    if (tier >= 2) { poly(c, [[wx * 0.5, 0], [wx + 9, -7], [wx + 12, 6], [wx * 0.6, 13]]); fs(c, '#0d1430', co.a, 1.6); c.fillStyle = co.a; c.fillRect(wx + 8.5, -13, 2.4, 9); }
    if (tier >= 3) { poly(c, [[3, ey - 6], [13, ey + 9], [6, ey + 5]]); fs(c, co.b, '#ffffff', 1.2); }
    c.fillStyle = '#0d1430'; c.strokeStyle = co.a; c.lineWidth = 1.5; c.beginPath(); c.rect(wx * 0.62 - 2.6, -14, 5.2, 20); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.fillRect(wx * 0.62 - 1.2, -17, 2.4, 4);
    c.restore();
  }
}
// Gegner bleiben im Atlas. Die Spielerschiffe folgen direkt ihren Rumpfkonturen.
const fleet = typeof Image === 'undefined' ? null : new Image();
if (fleet) fleet.src = 'fleet.webp';

function drawShip(c, x, y, sc, shId, coId, aim, t, tier) {
  const sh = shapeOf(shId), co = COLORS.find(k => k.id === coId) || COLORS[0];
  const span = Math.max(...sh.pts.map(p => p[0])), tip = sh.pts[0][1];
  c.save(); c.translate(x, y); c.scale(sc, sc);
  c.globalCompositeOperation = 'lighter';
  for (const ex of sh.eng) {
    const fl = 13 + Math.sin(t * 40 + ex) * 2;
    const gr = c.createLinearGradient(0, sh.ey - 4, 0, sh.ey + fl);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.38, co.a); gr.addColorStop(1, co.a+'00');
    c.fillStyle = gr;
    poly(c, [[ex-4,sh.ey-5],[ex+4,sh.ey-5],[ex,sh.ey+fl]]); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  if (tier) drawTier(c, tier, co, span, sh.ey);
  if (sh.kreide) { KB.rumpf(c, sh.pts, co.a); c.restore(); return; }
  c.lineJoin = 'round';
  poly(c,sh.pts); fs(c,'#122443','#08142a',2);
  c.save(); c.clip();
  // Zwei gefaltete Tragflächen, eine Lichtkante je Seite.
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    const panel = c.createLinearGradient(3,-9,span,11);
    panel.addColorStop(0,side<0?'#94b6dc':'#6483b0');
    panel.addColorStop(.65,side<0?'#34568b':'#233b6a');
    panel.addColorStop(1,'#0c1530');
    poly(c,[[0,tip],[span,tip],[span,sh.ey],[0,0]]);
    c.fillStyle=panel; c.fill();
    const end = sh.pts.find(p=>p[0]===span)[1];
    poly(c,[[4,-7],[span,end-2],[span,end+1],[5,-3]]);
    c.fillStyle=co.a; c.fill();
    poly(c,[[0,tip],[5,-7],[5,7],[0,sh.ey-2]]);
    c.fillStyle=side<0?'#deedff':'#8ba8c9'; c.fill();
    c.restore();
  }
  c.restore();
  poly(c,sh.pts); c.strokeStyle=co.a; c.lineWidth=.85; c.stroke();
  poly(c,[[0,tip+6],[3,-8],[0,-5],[-3,-8]]);
  c.fillStyle='#0a2243'; c.fill();
  // Niedrige drehbare Lafette. Die helle Mündung markiert die Schussrichtung.
  c.rotate(aim + PI / 2);
  poly(c,[[-2,-3],[-1.6,-19],[1.6,-19],[2,-3]]);
  fs(c,'#91b3da','#08152c',1);
  c.fillStyle='#eefcff'; c.fillRect(-1.3,-18,1,14);
  c.fillStyle=co.a; c.fillRect(-1.9,-20,3.8,3);
  poly(c,[[-4,2],[-2.8,-5],[2.8,-5],[4,2],[0,5]]);
  fs(c,'#264067','#08152c',1);
  poly(c,[[-3,2],[-2,-4],[0,-4],[0,4]]);
  c.fillStyle='#678ab5'; c.fill();
  c.fillStyle=co.a; c.fillRect(-1.6,-2,3.2,1.4);
  c.restore();
}

function drawEnemy(e) {
  const c = ctx, r = e.r;
  c.save(); c.translate(e.x, e.y);
  const toShip = Math.atan2(ship.y - e.y, ship.x - e.x);
  const variant = {drohne:0,jaeger:1,panzer:2}[e.type];
  if (variant !== undefined && fleet?.naturalWidth) {
    c.save();
    if (e.type === 'jaeger' && e.zig) c.rotate(Math.cos(e.t * 3.5 + e.ph) * .35);
    const unit = fleet.naturalHeight;
    c.drawImage(fleet,variant*unit,0,unit,unit, -1.13*r, -1.13*r, 2.26*r, 2.26*r);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = e.col;
    c.beginPath(); c.arc(0, r*.08, r*(.13+.035*Math.sin((e.t||0)*8)),0,TAU); c.fill();
    c.restore();
  } else if (FIG.kennt(e.type)) {
    c.save();
    if (e.type === 'jaeger' && e.zig) c.rotate(Math.cos(e.t * 3.5 + e.ph) * 0.35);
    // Der Wächter dreht sich mit seinem Schild, der Kristall startet je Bruchstück anders
    const dreh = e.type === 'waechter' && G ? facing(e) - PI / 2 : e.type === 'kristall' ? e.ph : 0;
    c.rotate(dreh); FIG.gegner(c, e.type, r, e.t || 0, toShip - dreh, e.col); c.restore();
  } else switch (e.type) {
    case 'frachter': {
      c.scale(e.dir, 1);
      c.globalCompositeOperation = 'lighter';
      const gl = c.createRadialGradient(0, 0, 4, 0, 0, r * 2.2); gl.addColorStop(0, 'rgba(255,210,63,.35)'); gl.addColorStop(1, 'rgba(255,210,63,0)');
      c.fillStyle = gl; c.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
      c.globalCompositeOperation = 'source-over';
      poly(c, [[r * 1.3, 0], [r * 0.6, -r * 0.6], [-r, -r * 0.55], [-r * 1.2, 0], [-r, r * 0.55], [r * 0.6, r * 0.6]]); fs(c, '#3a2a05', e.col, 2.5);
      c.fillStyle = '#ffe9a6';
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * r * 0.5, 0, 3.4, 0, TAU); c.fill(); }
      c.strokeStyle = '#ffd23f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r * 1.1, 0); c.stroke();
      break;
    }
    case 'kiste': {
      c.rotate(Math.sin(e.t * 1.5) * 0.15);
      c.strokeStyle = 'rgba(125,255,155,.5)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-r, -r); c.lineTo(0, -r * 2.3); c.lineTo(r, -r); c.stroke();
      c.beginPath(); c.arc(0, -r * 2.3, r * 1.1, PI, 0); c.fillStyle = 'rgba(125,255,155,.18)'; c.fill(); c.stroke();
      c.beginPath(); c.roundRect(-r, -r, r * 2, r * 2, 4); fs(c, '#0d2a16', e.col, 2.5);
      c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, r); c.moveTo(r, -r); c.lineTo(-r, r); c.strokeStyle = 'rgba(125,255,155,.45)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = e.col; c.beginPath(); c.moveTo(0, -7); c.lineTo(6, 0); c.lineTo(0, 7); c.lineTo(-6, 0); c.closePath(); c.fill();
      break;
    }
    case 'boss': {
      c.save(); FIG.boss(c, e.fig, r, e.t); c.restore();
      if (e.inv > 0) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,' + (0.4 + 0.4 * Math.sin(e.t * 30)) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r * 1.2, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over'; }
      break;
    }
  }
  if (e.flash > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  const tele = e.boss ? (e.y >= 125 && e.atk < 0.7 ? 1 - e.atk / 0.7 : 0) : (e.shoot && !e.leaving && e.fire < 0.55 && e.y > 20 && e.y < ship.y - 170 ? 1 - e.fire / 0.55 : 0);
  if (tele > 0 && G && !G.dead) {
    c.globalCompositeOperation = 'lighter';
    const tr = (e.boss ? 18 : e.orbs ? 10 : 6) * tele, ty = e.boss ? 0 : r * 0.6;
    c.fillStyle = (e.orbs || e.boss ? 'rgba(255,90,220,' : 'rgba(255,70,90,') + (0.35 + 0.5 * tele) + ')';
    c.beginPath(); c.arc(0, ty, tr + 2, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, ty, tr * 0.4, 0, TAU); c.fill();
  }
  c.restore();
  c.globalCompositeOperation = 'lighter';
  if (e.arc) {
    const fa = facing(e);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(127,246,255,.22)'; c.lineWidth = 12; c.beginPath(); c.arc(e.x, e.y, r + 9, fa - e.arc, fa + e.arc); c.stroke();
    c.strokeStyle = '#a8faff'; c.lineWidth = 3.5; c.beginPath(); c.arc(e.x, e.y, r + 9, fa - e.arc, fa + e.arc); c.stroke();
    c.lineCap = 'butt';
  }
  if (e.boss && e.y >= 100) {
    const ba = facing(e) + PI, wx = e.x + Math.cos(ba) * (r + 4), wy = e.y + Math.sin(ba) * (r + 4), pu = 4 + Math.sin((e.t || 0) * 6) * 1.5;
    // Dunkler Hof, damit der Schwachpunkt auch vor hellen Bossen auffällt
    c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(5,8,19,.75)'; c.beginPath(); c.arc(wx, wy, pu + 7, 0, TAU); c.fill();
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,210,63,.35)'; c.beginPath(); c.arc(wx, wy, pu + 6, 0, TAU); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(wx, wy, pu, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
  }
  if (e.elite) {
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.setLineDash([6, 5]); c.lineDashOffset = -(e.t || 0) * 20;
    c.beginPath(); c.arc(e.x, e.y, r + 6, 0, TAU); c.stroke(); c.setLineDash([]);
    c.font = '700 10px "Chakra Petch", system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd23f';
    c.fillText(ELITE[e.elite], e.x, e.y + r + 17);
  }
  if (e.gummi) { c.strokeStyle = 'rgba(255,120,200,.6)'; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y, r + 2 + Math.sin((e.t || 0) * 6) * 1.5, 0, TAU); c.stroke(); }
  if (e.plates) { // Panzerplatten: vier Stahlbögen um die Figur
    const q = r + (e.type === 'traeger' ? r * 0.3 + 2.5 : 7); c.lineCap = 'round';
    for (const [col, w] of [['rgba(10,14,30,.8)', 6], ['#aeb8d0', 3]]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; c.beginPath(); c.arc(e.x, e.y, q, a - 0.28, a + 0.28); c.stroke(); } }
    c.lineCap = 'butt';
  }
  if (e.slowT > 0) {
    c.strokeStyle = 'rgba(170,230,255,.7)'; c.lineWidth = 2; c.setLineDash([3, 4]);
    c.beginPath(); c.arc(e.x, e.y, r + 4, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  if (e.bub > 0) {
    const k = e.bub / e.bubM;
    c.fillStyle = 'rgba(80,170,255,' + (0.08 + k * 0.08) + ')'; c.beginPath(); c.arc(e.x, e.y, r + 6, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(143,216,255,' + (0.3 + k * 0.5) + ')'; c.lineWidth = 1.5; c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  if (!e.boss && (e.hp < e.mhp || e.ev)) {
    const w = r * 2, y = e.y - r - (e.arc ? 16 : 9);
    c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(e.x - r, y, w, 3);
    c.fillStyle = e.col; c.fillRect(e.x - r, y, w * Math.max(0, e.hp / e.mhp), 3);
  }
}
const CAPCOL = { boost: '#3ef0ff', inst: '#7dff9b', mod: '#c45bff' };
function drawCap(cp) {
  const c = ctx, col = CAPCOL[cp.cls], fade = cp.y > ship.y - 40 ? Math.max(0, (ship.y + 40 - cp.y) / 80) : 1;
  c.save(); c.translate(cp.x, cp.y); c.globalAlpha = fade;
  c.globalCompositeOperation = 'lighter';
  const gl = c.createRadialGradient(0, 0, 2, 0, 0, 26 + Math.sin(cp.t * 6) * 3);
  gl.addColorStop(0, col + '88'); gl.addColorStop(1, col + '00');
  c.fillStyle = gl; c.fillRect(-30, -30, 60, 60);
  c.globalCompositeOperation = 'source-over';
  c.rotate(Math.sin(cp.t * 2.5) * 0.35);
  c.beginPath(); c.roundRect(-9, -13, 18, 26, 9); c.fillStyle = '#0a1026'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = col; c.stroke();
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2.4; c.lineCap = 'round';
  if (cp.cls === 'boost') { c.beginPath(); c.moveTo(2, -8); c.lineTo(-4, 1); c.lineTo(3, 1); c.lineTo(-2, 8); c.stroke(); }
  else if (cp.cls === 'inst') { c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 6); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); }
  else { c.beginPath(); c.moveTo(0, -7); c.lineTo(6, 0); c.lineTo(0, 7); c.lineTo(-6, 0); c.closePath(); c.fill(); }
  c.restore();
}
function drawDebris(d) {
  const c = ctx;
  c.save(); c.translate(d.x, d.y); c.rotate(d.rot);
  poly(c, d.pts);
  if (d.ice) {
    c.globalCompositeOperation = 'lighter';
    fs(c, 'rgba(120,200,255,.28)', '#dff8ff', 1.5);
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-d.r * 0.4, -d.r * 0.3); c.lineTo(d.r * 0.2, d.r * 0.4); c.moveTo(0, -d.r * 0.6); c.lineTo(d.r * 0.3, -d.r * 0.1); c.stroke();
    c.globalCompositeOperation = 'source-over';
  } else if (d.metal) {
    const gr = c.createLinearGradient(-d.r, -d.r, d.r, d.r);
    gr.addColorStop(0, '#9aa6c4'); gr.addColorStop(0.5, '#4b5675'); gr.addColorStop(1, '#2a3150');
    fs(c, gr, '#c9d3ee', 1.5);
    c.strokeStyle = 'rgba(255,210,63,.55)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-d.r * 0.5, -d.r * 0.2); c.lineTo(d.r * 0.5, d.r * 0.2); c.stroke();
    c.fillStyle = '#e6ecff'; for (const [px, py] of d.pts.slice(0, 3)) { c.beginPath(); c.arc(px * 0.6, py * 0.6, 1.3, 0, TAU); c.fill(); }
  } else {
    fs(c, d.flash > 0 ? d.cols[1] : d.cols[0], d.cols[1], 1.5);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(d.r * 0.25, -d.r * 0.2, d.r * 0.25, 0, TAU); c.fill();
    if (d.met) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(255,210,63,.9)'; c.lineWidth = 2; c.beginPath();
      c.moveTo(-d.r * 0.6, -d.r * 0.1); c.lineTo(-d.r * 0.1, d.r * 0.15); c.lineTo(d.r * 0.2, -d.r * 0.45); c.moveTo(-d.r * 0.1, d.r * 0.15); c.lineTo(d.r * 0.35, d.r * 0.5); c.stroke();
      c.fillStyle = 'rgba(255,210,63,.18)'; c.beginPath(); c.arc(0, 0, d.r * 1.25, 0, TAU); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  }
  c.restore();
}

function renderBg(dt) {
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const sp = state === 'play' ? (G && G.fast && G.between <= 0 ? 1 + G.st.engine : 1) : 0.35;
  bgK = Math.min(1, bgK + dt / 2.5);
  const A = SECTORS[bgFrom], B = SECTORS[bgTo];
  c.fillStyle = A.bg; c.fillRect(0, 0, cv.width, cv.height);
  c.globalAlpha = bgK; c.fillStyle = B.bg; c.fillRect(0, 0, cv.width, cv.height);
  if (bgK < 1) { c.globalAlpha = 0.9 * (1 - bgK); c.drawImage(nebOf(bgFrom), 0, 0, cv.width, cv.height); }
  c.globalAlpha = 0.9 * bgK; c.drawImage(nebOf(bgTo), 0, 0, cv.width, cv.height);
  c.globalAlpha = 1;
  drawKulisse(dt, sp);
  ambient(dt, sp, bgK);
  c.fillStyle = B.star;
  for (const s of stars) {
    s.y += (15 + s.z * 140) * dt * sp; if (s.y > VH) { s.y -= VH; s.x = Math.random() * VW; }
    c.globalAlpha = 0.25 + s.z * 0.75;
    c.fillRect(s.x * DPR, s.y * DPR, s.s * DPR, s.s * DPR * (1 + s.z * 1.5 * sp));
  }
  c.globalAlpha = 1;
}
function render(dt) {
  renderBg(dt);
  if (!G || state === 'menu') return;
  const c = ctx, g = G, co = colorOf();
  const shk = save.opt.shake ? g.shake : 0, sx = shk ? rnd(-shk, shk) * 0.5 : 0, sy = shk ? rnd(-shk, shk) * 0.5 : 0;
  c.setTransform(DPR * S, 0, 0, DPR * S, DPR * (OX + sx * S), DPR * sy * S);

  // Wände
  c.globalCompositeOperation = 'lighter';
  for (const x of [0, W]) {
    const gr = c.createLinearGradient(x, 0, x + (x ? -14 : 14), 0);
    gr.addColorStop(0, co.a + '55'); gr.addColorStop(1, co.a + '00');
    c.fillStyle = gr; c.fillRect(x ? x - 14 : 0, 0, 14, H);
    c.fillStyle = co.a + '99'; c.fillRect(x ? x - 1.5 : 0, 0, 1.5, H);
    // Segmentierte Neonbande mit Weißkern und violetter Gegenfarbe.
    for (let y=0;y<H;y+=100) {
      c.fillStyle = '#ab50ff88'; c.fillRect(x ? x-4 : 0,y+18,4,62);
      c.fillStyle = co.a; c.fillRect(x ? x-3 : 1,y+27,2,46);
      c.fillStyle = '#edffff'; c.fillRect(x ? x-2 : 1,y+32,1,36);
    }
    // Visierpunkte wie an der Bande eines Billardtischs
    c.fillStyle = co.a + 'cc'; for (let y = 50; y < H; y += 100) { const q = x ? x - 7 : 7; c.beginPath(); c.moveTo(q, y - 6); c.lineTo(q + 3.5, y); c.lineTo(q, y + 6); c.lineTo(q - 3.5, y); c.fill(); }
  }
  for (const w of g.wallFlash) {
    const a = w.t / 0.3, gr = c.createRadialGradient(w.x, w.y, 0, w.x, w.y, 34);
    gr.addColorStop(0, 'rgba(255,255,255,' + 0.6 * a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(w.x - 34, w.y - 34, 68, 68);
  }
  c.globalCompositeOperation = 'source-over';

  // Ziellinie
  const sling = save.opt.aim === 'sling';
  if (!g.dead && sling && !g.firing) {
    // Hinweis auf die Daumenzone unter dem Schiff
    const zy = ship.y + 70, pul = 0.5 + 0.5 * Math.sin(g.t * 3);
    c.strokeStyle = 'rgba(255,255,255,' + (g.wave <= 2 ? 0.1 + 0.12 * pul : 0.07) + ')'; c.lineWidth = 2;
    c.beginPath(); c.arc(ship.x, ship.y, 70, 0.15 * PI, 0.85 * PI); c.stroke();
    if (g.wave <= 2) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.3 * pul) + ')'; c.font = '600 13px "Chakra Petch", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(msg('daumen_hier'), ship.x, Math.min(zy + 22, H - 12)); }
  }
  if (!g.dead && g.firing) {
    const pts = aimPath(g.aim, g.ef.bounce, Math.min(1000, g.ef.range), g.ef.cv ? g.ef.cv * (g.aim < -PI / 2 ? 1 : -1) / g.ef.spd : 0);
    c.setLineDash([5, 8]); c.lineDashOffset = -g.t * 60;
    c.strokeStyle = co.a + '88'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
    c.setLineDash([]);
    c.fillStyle = co.a;
    for (const i of pts.marks) { c.beginPath(); c.arc(pts[i][0], pts[i][1], 4, 0, TAU); c.fill(); }
    if (pts.stop) { const [ex, ey] = pts[pts.length - 1]; c.strokeStyle = co.a; c.lineWidth = 2; c.beginPath(); c.arc(ex, ey, 8, 0, TAU); c.stroke(); }
    if (sling && g.touch) {
      const tx = g.touch.x, ty = g.touch.y;
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(ship.x, ship.y + 4); c.stroke();
      c.strokeStyle = co.a + 'aa'; c.lineWidth = 2.5; c.beginPath(); c.arc(tx, ty, 20, 0, TAU); c.stroke();
      c.fillStyle = co.a + '33'; c.fill();
    }
  }

  for (const d of g.deb) drawDebris(d);
  // Eigene Geschosse liegen unter den Gegnern und werden blasser, je mehr es sind
  const calm = clamp(1.1 - g.bullets.length / 110, 0.45, 1);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = calm;
  // Geschosse des Schiffs
  c.lineCap = 'round';
  for (const b of g.bullets) {
    const col = b.bn ? '#ffd23f' : b.frag ? '#d9a6ff' : co.a, k = b.kind;
    if (b.frag) {
      c.fillStyle = col; c.beginPath(); c.arc(b.x, b.y, 2.6, 0, TAU); c.fill(); continue;
    }
    if (b.mine) {
      const bl = Math.sin(g.t * 8 + b.x) > 0;
      c.fillStyle = 'rgba(255,95,216,.18)'; c.beginPath(); c.arc(b.x, b.y, 11, 0, TAU); c.fill();
      c.strokeStyle = '#ff5fd8'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, 6, 0, TAU); c.stroke();
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + g.t; c.beginPath(); c.moveTo(b.x + Math.cos(a) * 6, b.y + Math.sin(a) * 6); c.lineTo(b.x + Math.cos(a) * 9, b.y + Math.sin(a) * 9); c.stroke(); }
      c.fillStyle = bl ? '#ffffff' : '#ff5fd8'; c.beginPath(); c.arc(b.x, b.y, 2.4, 0, TAU); c.fill(); continue;
    }
    if (k === 'bumerang' && !b.frag) { const a0 = g.t * 18 + b.x * 0.05; c.strokeStyle = b.bn ? '#ffd23f' : '#7dffcf'; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, 6, a0, a0 + PI * 1.4); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, 2, 0, TAU); c.fill(); continue; }
    if (k === 'streu') { c.fillStyle = col + '77'; c.beginPath(); c.arc(b.x, b.y, 4.5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 2, 0, TAU); c.fill(); continue; }
    if (k === 'splitter' || k === 'moerser') {
      const r = k === 'moerser' ? 6 : 5, cc = k === 'moerser' ? '#ffb347' : '#c45bff';
      c.fillStyle = (b.bn ? '#ffd23f' : cc) + '55'; c.beginPath(); c.arc(b.x, b.y, r + 4, 0, TAU); c.fill();
      c.fillStyle = b.bn ? '#ffd23f' : cc; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x - 1.5, b.y - 1.5, r * 0.35, 0, TAU); c.fill(); continue;
    }
    const tl = k === 'lanze' ? 0.045 : 0.025, tx = b.x - b.vx * tl, ty = b.y - b.vy * tl;
    c.strokeStyle = col + '26'; c.lineWidth = 12; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    c.strokeStyle = col + 'a0'; c.lineWidth = (k === 'lanze' ? 5 : 6) + g.tier; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2 + g.tier * 0.4; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
  }
  c.globalAlpha = 1; c.lineCap = 'butt'; c.globalCompositeOperation = 'source-over';
  for (const cp of g.caps) drawCap(cp);
  for (const e of g.en) drawEnemy(e);

  // Geschosse der Gegner: über allem, mit dunkler Kontur
  for (const b of g.eb) {
    if (b.orb) {
      const pr = b.r + Math.sin(b.t * 10) * 1.5;
      c.fillStyle = '#2a0420'; c.beginPath(); c.arc(b.x, b.y, pr + 4, 0, TAU); c.fill();
      c.strokeStyle = '#ff5fd0'; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, pr, 0, TAU); c.stroke();
      c.fillStyle = '#fff0fb'; c.beginPath(); c.arc(b.x, b.y, pr * 0.45, 0, TAU); c.fill();
      continue;
    }
    c.fillStyle = '#1c0208'; c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.fill();
    c.fillStyle = '#ff3f62'; c.beginPath(); c.arc(b.x, b.y, b.r + 1.2, 0, TAU); c.fill();
    c.fillStyle = '#fff0f2'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.5, 0, TAU); c.fill();
  }
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  // Kettenblitz
  if (g.zaps.length) {
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    for (const z of g.zaps) {
      c.strokeStyle = 'rgba(160,220,255,' + (z.t / 0.2) + ')'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(z.x1, z.y1);
      for (let i = 1; i < 6; i++) { const f = i / 6; c.lineTo(z.x1 + (z.x2 - z.x1) * f + rnd(-7, 7), z.y1 + (z.y2 - z.y1) * f + rnd(-7, 7)); }
      c.lineTo(z.x2, z.y2); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }
  // Raketen
  for (const m of g.missiles) {
    if (m.delay > 0) continue;
    const a = Math.atan2(m.vy, m.vx);
    c.strokeStyle = '#ffe0b0'; c.lineWidth = 3; c.beginPath(); c.moveTo(m.x - Math.cos(a) * 8, m.y - Math.sin(a) * 8); c.lineTo(m.x, m.y); c.stroke();
  }
  // Laser
  if (g.spActive > 0 && g.spId === 'laser' && !g.dead) {
    const pts = rayPath(g.aim, 4, 0), wob = 1 + Math.sin(g.t * 50) * 0.2;
    for (const [lw, col] of [[22 * wob, co.a + '33'], [9 * wob, co.a + 'aa'], [3, '#ffffff']]) {
      c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
    }
  }
  c.lineCap = 'butt';
  // Nova
  if (g.nova) {
    const r = g.nova.r, k = Math.max(0, 1 - r / (Math.hypot(W, H) * 1.1));
    c.strokeStyle = 'rgba(62,240,255,' + 0.35 * k + ')'; c.lineWidth = 30; c.beginPath(); c.arc(ship.x, ship.y, r, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,' + 0.9 * k + ')'; c.lineWidth = 3; c.beginPath(); c.arc(ship.x, ship.y, r, 0, TAU); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';

  // Schiff
  if (!g.dead) {
    begleiter(c, g.t);
    drawShip(c, ship.x, ship.y, 1, save.shape, save.color, g.aim, g.t, g.tier);
    // Schildschimmer
    if (g.shield > 0) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(62,180,255,' + (0.12 + 0.25 * g.shield / g.shMax) * (g.shieldDelay > 2.2 ? 2.5 : 1) + ')';
      c.lineWidth = 2; c.beginPath(); c.arc(ship.x, ship.y, 30, 0, TAU); c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
    if (g.spActive > 0 && g.spId === 'aegis') {
      c.globalCompositeOperation = 'lighter';
      const pr = 40 + Math.sin(g.t * 8) * 2;
      c.fillStyle = 'rgba(255,210,63,.08)'; c.beginPath(); c.arc(ship.x, ship.y, pr, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,210,63,.8)'; c.lineWidth = 2.5; c.stroke();
      ngon(c, 6, pr - 6, g.t); c.strokeStyle = 'rgba(255,210,63,.35)'; c.lineWidth = 1.5; c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
    for (const s of g.sats) {
      c.save(); c.translate(s.x, s.y);
      poly(c, [[0, -8], [6, 5], [0, 2], [-6, 5]]); fs(c, co.b, co.a, 1.5);
      c.restore();
    }
  }

  // Partikel
  c.globalCompositeOperation = 'lighter';
  const pa = clamp(1.2 - g.parts.length / 400, 0.4, 1);
  for (const p of g.wreck) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); poly(c, p.pts); c.globalAlpha = Math.min(1, p.life) * 0.9; c.fillStyle = '#0d1430'; c.fill(); glow(c, p.col, Math.min(1, p.life), 1.2); c.restore(); }
  for (const p of g.parts) { c.globalAlpha = pa * Math.max(0, p.life / p.max); c.fillStyle = p.col; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  c.globalAlpha = 1;
  for (const r of g.rings) {
    const k = r.t / 0.45; c.strokeStyle = r.col; c.globalAlpha = 1 - k; c.lineWidth = 3 * (1 - k) + 0.5;
    c.beginPath(); c.arc(r.x, r.y, r.r + (r.max - r.r) * k, 0, TAU); c.stroke();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  // Schwebende Texte
  c.font = '700 14px "Chakra Petch", system-ui, sans-serif'; c.textAlign = 'center';
  c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(5,8,19,.8)';
  for (const f of g.fx) {
    const hw = (f.w = f.w || c.measureText(f.txt).width) / 2 + 6, x = clamp(f.x, hw, W - hw), y = f.y;
    c.globalAlpha = Math.min(1, f.t * 2); c.strokeText(f.txt, x, y); c.fillStyle = f.col; c.fillText(f.txt, x, y);
  }
  c.globalAlpha = 1;
  // Abdeckung außerhalb der Wände auf breiten Bildschirmen
  c.setTransform(1, 0, 0, 1, 0, 0);
  { const hh = (ST + 84) * DPR, gr = c.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, 'rgba(5,8,19,.85)'); gr.addColorStop(1, 'rgba(5,8,19,0)'); c.fillStyle = gr; c.fillRect(0, 0, cv.width, hh); }
  if (OX > 1) { c.fillStyle = 'rgba(5,8,19,.72)'; c.fillRect(0, 0, OX * DPR, cv.height); c.fillRect(cv.width - OX * DPR, 0, OX * DPR, cv.height); }
  if (g.hitFlash > 0) {
    const gr = c.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.height * 0.75);
    gr.addColorStop(0, 'rgba(255,40,80,0)'); gr.addColorStop(1, 'rgba(255,40,80,' + g.hitFlash + ')');
    c.fillStyle = gr; c.fillRect(0, 0, cv.width, cv.height);
  }
}

// ================= Anzeige im Flug =================
const hullI = $('hullB').firstElementChild, shI = $('shB').firstElementChild, spBtn = $('spBtn');
let hudCache = {};
function setIf(key, val, fn) { if (hudCache[key] !== val) { hudCache[key] = val; fn(val); } }
function hud() {
  const g = G;
  for (const m of save.mis) {
    if (m.done || g.misNote[m.id]) continue;
    if (misLive(m) >= m.n) { g.misNote[m.id] = 1; { const mt = msg('mission_erfuellt'); toast(mt, misText(m), '#ffd23f', [mt]); } buzz('record'); sfx('charged'); }
  }
  setIf('hull', Math.max(0, g.hull / g.st.hull * 100).toFixed(1), v => hullI.style.width = v + '%');
  setIf('sh', Math.max(0, g.shield / g.shMax * 100).toFixed(1), v => shI.style.width = v + '%');
  setIf('gen', g.genMax ? Math.max(0, g.gen / g.genMax * 100).toFixed(1) : -1, v => { $('genB').hidden = v < 0; if (v >= 0) $('genB').firstElementChild.style.width = v + '%'; });
  setIf('wave', g.tut ? -1 : g.wave, v => { if (v < 0) { $('hWave').textContent = msg('einfuehrung'); $('hRec').textContent = ''; return; } $('hWave').textContent = msg('welle') + Math.max(1, v); $('hRec').textContent = g.best0 ? (v > g.best0 ? msg('neuer_rekord_2') : msg('rekord') + g.best0) : ''; });
  const left = g.queue.reduce((a, it) => a + (it.type === 'squad' ? 5 : 1), 0) + g.en.length;
  setIf('prog', g.between > 0 ? 100 : Math.round(clamp(1 - left / g.waveTotal, 0, 1) * 100), v => $('wvI').style.width = v + '%');
  setIf('cr', Math.floor(g.credits), v => $('hCr').textContent = fmtN(v));
  const act = g.spActive > 0, p = act ? g.spActive / g.spDur * 100 : g.sp;
  setIf('sp', p.toFixed(0), v => spBtn.style.setProperty('--p', v));
  setIf('combo', g.combo >= 3 ? g.combo + (bonusK() < 1 ? '|' : '') : 0, v => { const el = $('combo'); el.hidden = !v; if (v) { el.innerHTML = msg('kette_2') + ' <b>' + g.combo + '</b><span>×' + fmtD(1 + (comboMult(g.combo) - 1) * bonusK(), 2) + '</span>'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } });
  const bk = Object.keys(g.boost).map(k => k + Math.ceil(g.boost[k])).join();
  setIf('boosts', bk, () => { $('chips').innerHTML = Object.keys(g.boost).map(k => `<span class="bchip"><i style="width:${g.boost[k] / BOOST_T * 100}%"></i>${BOOSTS[k].n} ${Math.ceil(g.boost[k])}s</span>`).join(''); });
  setIf('msg', g.msgT > 0, v => { $('chips').style.opacity = v ? 0 : 1; }); // Platz für die große Meldung
  setIf('spst', act ? 'a' : g.sp >= 100 ? 'r' : 'n', v => { spBtn.classList.toggle('active', v === 'a'); spBtn.classList.toggle('ready', v === 'r'); });
}
