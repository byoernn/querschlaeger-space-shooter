'use strict';
// Querschläger: Hauptschleife, Katalogtexte einmischen und Start des Spiels. Wird als letzte Datei geladen.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Hauptschleife =================
let last = performance.now();
// Schärfe: Zeichenfläche bis zu 3 Pixel je CSS-Pixel. Ist das Gerät über 2 s zu langsam, sinkt die Grafik um eine Stufe.
let shN = 0, shT = 0;
let sparStufe = 0; // 0 volle Grafik, 1 Schärfe 2, 2 Figuren ohne Leuchtsaum, 3 Schärfe 1,5
function sharpCheck(raw) {
  if (sparStufe > 2 || raw > 0.25) return;
  shT += raw; shN++;
  if (shT < 2) return;
  const fps = shN / shT; shN = shT = 0;
  if (fps >= (DPR > 2 ? 52 : 45)) return;
  sparStufe = DPR > 2 ? 1 : Math.max(2, sparStufe + 1);
  if (sparStufe === 2) FIG.sparsam = true; else { dprMax = sparStufe === 1 ? 2 : 1.5; resize(); }
}
function frame(now) {
  const last0 = last, dt = Math.min(0.033, (now - last) / 1000); last = now;
  try {
    zurueckPruefen();
    if (state !== bandSt) { bandSt = state; diagBand(); }
    if (state === 'play' && G) { sharpCheck((now - last0) / 1000); const sl = G.slow > 0 ? 0.35 : 1; G.slow = Math.max(0, G.slow - dt); update(dt * sl); hud(); if (G.dg) diagFrame(dt, (now - last0) / 1000); }
    if (state === 'kreide') { sharpCheck((now - last0) / 1000); krFrame(dt); } else { if (cv.style.transform) cv.style.transform = ''; render(state === 'pause' || state === 'cards' ? 0 : dt); }
    if (state === 'menu' && !$('hangar').hidden) drawPreview(now / 1000);
    drawFx(dt);
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
// Katalogtexte in die Datentabellen einmischen (nach id, Schlüssel oder Index); html nur für Englisch
function applyCat(X) {
  if (!X) return;
  const byId = (arr, o) => { for (const it of arr) if (it && o[it.id]) Object.assign(it, o[it.id]); };
  const byKey = (obj, o) => { for (const k in o) if (obj[k] && typeof obj[k] === 'object') Object.assign(obj[k], o[k]); else if (k in obj) obj[k] = o[k]; };
  const byIdx = (arr, o) => o.forEach((v, i) => { if (v == null || arr[i] == null) return; if (typeof v === 'object') Object.assign(arr[i], v); else arr[i] = v; });
  [[UPS, 'UPS'], [SPECIALS, 'SPECIALS'], [GUNS, 'GUNS'], [DEF, 'DEF'], [PARTS, 'PARTS'], [PILOTS, 'PILOTS'], [HAZ, 'HAZ'], [PERKS, 'PERKS'], [SHAPES, 'SHAPES'], [COLORS, 'COLORS'], [MIS, 'MIS'], [ACH, 'ACH']].forEach(([a, k]) => X[k] && byId(a, X[k]));
  [[INTEL, 'INTEL'], [ELITE, 'ELITE'], [BOOSTS, 'BOOSTS'], [INSTANTS, 'INSTANTS'], [MODS, 'MODS'], [EVENTS, 'EVENTS']].forEach(([o, k]) => X[k] && byKey(o, X[k]));
  [[SECTORS, 'SECTORS'], [RAR, 'RAR'], [RANK_NAMES, 'RANK_NAMES']].forEach(([a, k]) => X[k] && byIdx(a, X[k]));
  if (X.SYN) X.SYN.forEach((n, i) => { if (SYN[i]) SYN[i][2] = n; });
  for (const sel in (EN && X.html) || {}) {
    const [q, attr] = sel.split('@'), el = document.querySelector(q);
    if (!el) continue;
    if (attr) el.setAttribute(attr, X.html[sel]); else el.innerHTML = X.html[sel];
  }
}
function boot(data) {
  applyCat(CAT);
  loadSave(data && data.save);
  ensureMissions();
  resize(); bgFrom = bgTo = secOf(save.best) % SECTORS.length;
  if (save.mis.some(m => m.done)) tab = 'missionen';
  renderHangar();
  if (!checkRun() && save.runs > 0) checkDaily(); // vor dem ersten Flug haben Credits noch keine Bedeutung
  try { if (sessionStorage.getItem('querschlaeger.fenster')) { sessionStorage.removeItem('querschlaeger.fenster'); toast(msg('anderes_fenster'), msg('anderes_fenster_d'), '#3ef0ff', [msg('anderes_fenster')]); } } catch (e) {}
  if (TGD) {
    // ?diag=1 fragt einmal, ob die Diagnose eingeschaltet werden soll
    if (/[?&]diag=1\b/.test(location.search) && !diagOn() && confirm(msg('diagnose_einschalten_das_spiel_speichert'))) { TGD.start(); dlog('game.start', { v: DIAG_VER, lang: EN ? 'en' : 'de' }); }
    if (/[?&]diag=1\b/.test(location.search)) history.replaceState(null, '', location.pathname + (location.search.replace(/([?&])diag=1\b&?/, '$1').replace(/[?&]$/, '')) + location.hash); // sonst fragt jedes Neuladen wieder
    diagBand();
  }
  requestAnimationFrame(t => { last = t; frame(t); });
}
addEventListener('resize', () => { resize(); });
if (location.search.includes('debug')) window.__dbg = { G: () => G, boss: () => spawnBoss(), dmg: n => damage(n), ray: a => rayPath(a, 2, 1500), seg: segDist, spawnE: (t, x, y, el) => { const e = mkEnemy(t, x, y); if (el) { e.elite = el; if (el === 'gummi') e.gummi = true; if (el === 'panzer') e.plates = true; } G.en.push(e); return e.type; }, ev: t => startEvent(t), addMod: k => addMod(k), kill: (e, s) => kill(e, s), setWave: n => { G.wave = n - 1; G.queue = []; G.en = []; G.between = 0.01; } };
window.claude?.hot?.snapshot?.(() => ({ save }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
