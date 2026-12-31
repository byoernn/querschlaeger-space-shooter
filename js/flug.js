'use strict';
// Querschläger: Zeichenfläche, Zustand eines Flugs, Gegner, Kampf, Ereignisse, Einführung, Kapseln, Module, Spezialwaffen.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Zeichenfläche =================
const cv = $('cv'); let ctx = cv.getContext('2d');
let W = 400, H = 700, S = 1, DPR = 1, OX = 0, VW = 0, VH = 0, SB = 0, ST = 0;
let stars = [], neb = null;
const ship = { x: 200, y: 600 };
let dprMax = 3; // sinkt auf 2, wenn das Gerät im Flug nicht mitkommt (sharpCheck)
function resize() {
  VW = innerWidth; VH = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, dprMax);
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  const fw = Math.min(VW, VH * 0.62);
  OX = (VW - fw) / 2; S = fw / 400; W = 400; H = VH / S;
  SB = parseFloat(getComputedStyle($('probe')).paddingBottom) || 0; ST = parseFloat(getComputedStyle($('probe')).paddingTop) || 0;
  ship.x = W / 2; ship.y = H - Math.max(150, H * 0.24) - SB / S;
  const sb = document.getElementById('spBtn'); if (sb) sb.style.top = Math.round(ship.y * S - 36) + 'px';
  makeStars(); makeNebula(); amb = []; if (typeof fxSize === 'function') fxSize();
}
function makeStars() {
  stars = [];
  const n = Math.round(VW * VH / 3200);
  for (let i = 0; i < n; i++) { const z = Math.random(); stars.push({ x: Math.random() * VW, y: Math.random() * VH, z, s: z < 0.7 ? 1 : z < 0.94 ? 1.7 : 2.6 }); }
}
let nebCache = {}, bgFrom = 0, bgTo = 0, bgK = 1, amb = [], flash = 0, flashT = 3, bolt = null;
function makeNebula() { nebCache = {}; kulReset(); }
function nebOf(i) {
  i %= SECTORS.length;
  if (nebCache[i]) return nebCache[i];
  const neb = nebCache[i] = document.createElement('canvas');
  neb.width = Math.max(1, Math.round(VW / 2)); neb.height = Math.max(1, Math.round(VH / 2));
  const c = neb.getContext('2d');
  for (const [col, x, y, r] of SECTORS[i].neb) {
    const R = r * Math.max(neb.width, neb.height);
    const g = c.createRadialGradient(x * neb.width, y * neb.height, 0, x * neb.width, y * neb.height, R);
    g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00');
    c.fillStyle = g; c.fillRect(0, 0, neb.width, neb.height);
  }
  // Staubband und Gegenlicht im vorhandenen Sektorpuffer.
  const w = neb.width, h = neb.height, tone = SECTORS[i].star;
  let seed = 113 + i;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 340; j++) {
    const u = rand(), x = u * w, y = h * (.52 - u * .34 + .07 * Math.sin(u*8+i) + (rand()+rand()-1)*.18);
    const r = (rand()**3 * .19 + .01) * Math.min(w,h);
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0, j%4 ? SECTORS[i].neb[0][0] : tone);
    g.addColorStop(1,'transparent');
    c.globalAlpha = .038;
    c.fillStyle = g; c.fillRect(x-r,y-r,2*r,2*r);
    c.fillStyle = tone; c.globalAlpha = rand()*.5; c.fillRect(x,y,.65,.65);
  }
  c.restore();
  if (SECTORS[i].amb !== 'hole') {
    // Planet am Bildrand, die Flugbahn bleibt dunkel.
    const r = Math.min(w,h)*.34, x = i%2 ? w*.05 : w*.95, y = h*.26;
    c.save(); c.translate(x,y);
    if (i%2) c.scale(-1,1);
    const rim = c.createRadialGradient(r*.22,r*.22,0,r*.22,r*.22,r*1.35);
    rim.addColorStop(0,'#090d21'); rim.addColorStop(.79,'#101937');
    rim.addColorStop(.9,SECTORS[i].neb[0][0]); rim.addColorStop(1,tone);
    c.shadowBlur = 12; c.shadowColor = tone; c.globalAlpha = .72;
    c.fillStyle = rim; c.beginPath(); c.arc(0,0,r,0,TAU); c.fill();
    c.shadowBlur = 0; c.clip(); c.rotate(-.32);
    for (let j=0;j<52;j++) {
      c.fillStyle = j%3 ? tone : '#04051b'; c.globalAlpha = rand()*.09;
      c.beginPath(); c.ellipse((rand()-.5)*r,(rand()*2-1)*r,rand()*r,rand()*r*.045,0,0,TAU); c.fill();
    }
    c.restore();
  }
  return neb;
}
function setSector(i) {
  i %= SECTORS.length;
  if (i === bgTo) return;
  bgFrom = bgTo; bgTo = i; bgK = 0; amb = [];
}
function ambient(dt, sp, k) {
  const c = ctx, a = secDef(bgTo).amb, d = DPR;
  if (a === 'hole') {
    const cx = cv.width / 2, cy = cv.height * 0.1, R = Math.min(cv.width, cv.height) * 0.42, t = performance.now() / 1000;
    c.save(); c.globalAlpha = k; c.translate(cx, cy); c.scale(1, 0.32);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      c.rotate(t * 0.15 + i);
      const g = c.createRadialGradient(0, 0, R * 0.3, 0, 0, R);
      g.addColorStop(0, 'rgba(180,140,255,0)'); g.addColorStop(0.5, 'rgba(200,120,255,.22)'); g.addColorStop(0.62, 'rgba(255,200,240,.3)'); g.addColorStop(1, 'rgba(80,20,140,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, R * 0.3, 0, TAU); c.fill();
    c.restore(); return;
  }
  if (a === 'storm') {
    flashT -= dt;
    if (flashT <= 0) { flashT = rnd(3, 8); flash = 1; const x = rnd(0.1, 0.9) * cv.width; bolt = [[x, 0]]; let y = 0, bx = x; while (y < cv.height * 0.6) { y += rnd(20, 50) * d; bx += rnd(-30, 30) * d; bolt.push([bx, y]); } }
    if (flash > 0) {
      c.fillStyle = 'rgba(220,170,255,' + 0.18 * flash * k + ')'; c.fillRect(0, 0, cv.width, cv.height);
      c.strokeStyle = 'rgba(255,230,255,' + flash * k + ')'; c.lineWidth = 2 * d; c.beginPath(); bolt.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
      flash -= dt * 3.5;
    }
    return;
  }
  const want = { dust: 24, snow: 70, embers: 55, wrecks: 4 }[a] || 0;
  while (amb.length < want) {
    const w = a === 'wrecks';
    amb.push({ x: Math.random() * VW, y: Math.random() * VH, s: w ? rnd(40, 90) : rnd(1, a === 'dust' ? 3 : 2.5), v: w ? rnd(6, 14) : rnd(10, 40), ph: rnd(0, TAU), rot: rnd(0, TAU), pts: w ? Array.from({ length: 7 }, (_, i) => [Math.cos(i / 7 * TAU) * rnd(0.5, 1), Math.sin(i / 7 * TAU) * rnd(0.3, 0.7)]) : null });
  }
  c.globalAlpha = k;
  const t = performance.now() / 1000;
  for (const p of amb) {
    if (a === 'embers') { p.y -= (p.v + 20) * dt * sp; p.x += Math.sin(t * 2 + p.ph) * 15 * dt; if (p.y < -5) { p.y = VH + 5; p.x = Math.random() * VW; } }
    else { p.y += p.v * dt * sp * (a === 'snow' ? 2.2 : 1); p.x += (a === 'snow' ? 18 : 0) * dt; if (p.y > VH + p.s) { p.y = -p.s; p.x = Math.random() * VW; } if (p.x > VW) p.x -= VW; }
    if (a === 'wrecks') {
      c.save(); c.translate(p.x * d, p.y * d); c.rotate(p.rot + t * 0.03); c.scale(p.s * d, p.s * d);
      c.beginPath(); p.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
      c.fillStyle = 'rgba(16,24,22,.55)'; c.fill(); c.lineWidth = 0.015; c.strokeStyle = 'rgba(150,190,170,.1)'; c.stroke();
      c.restore();
    } else {
      c.fillStyle = a === 'embers' ? (Math.sin(t * 9 + p.ph) > 0 ? '#ffb347' : '#ff6a1a') : a === 'snow' ? 'rgba(230,248,255,.8)' : 'rgba(200,210,255,.18)';
      c.beginPath(); c.arc(p.x * d, p.y * d, p.s * d, 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1;
}

// ================= Spielzustand =================
let state = 'menu', G = null;
function stats() {
  const o = {};
  for (const u of UPS) o[u.id] = u.val(save.up[u.id] | 0);
  o.engine += 0.3 * perk('motor');
  return o;
}
function newRun(partsOn = save.partsOn) {
  const st = stats();
  G = { st, hull: st.hull, shield: st.shield, shieldDelay: 0, wave: 0, queue: [], spawnT: 0, between: 1.4,
    kills: 0, credits: 0, sp: 0, spId: save.equip, spLv: Math.max(1, save.sp[save.equip] | 0), spActive: 0, spDur: 1, spReadyNotified: false,
    aim: -PI / 2, firing: false, aimed: false, fireT: 0,
    bullets: [], eb: [], en: [], deb: [], parts: [], wreck: [], slow: 0, bon: 0, fx: [], rings: [], missiles: [], sats: [], nova: null,
    t: 0, shake: 0, hitFlash: 0, debrisT: 6, best0: save.best, sec: 0, mods: {}, boost: {}, caps: [], tut: save.tut ? 0 : 1, tutT: 0, rerolls: 1 + (save.rank >= 5 ? 1 : 0), rs: {}, misNote: {}, shMax: st.shield, cardsPending: 0, ef: null, fast: false, waveTotal: 1, touch: null, boss: null, gun: gunOf(save.gun), zaps: [], syn: [], combo: 0, comboT: 0, comboMax: 0, call: null, evQ: null, meteorT: 0, crateSec: -1, capSec: -1, capN: 0, dead: false, deadT: 0, wallFlash: [], msgT: 0, msgQ: [] };
  G.partsOn = partsOn.slice(); G.tier = shipTier();
  const g = G, pil = pilotOf(save.pilot), d = defOf(save.def);
  g.pil = pil; g.def = d || null; g.gun2 = save.gun2 && g2Open() && save.guns.includes(save.gun2) && save.gun2 !== save.gun ? gunOf(save.gun2) : null;
  const ks = [pil.k || {}];
  for (const id of partsOn.slice(0, partSlots())) { const pt = partOf(id); if (pt) { ks.push(pt.k || {}); g.mods[pt.mod] = Math.min(MODS[pt.mod].max, (g.mods[pt.mod] | 0) + 1); } }
  for (const k in pil.mods || {}) g.mods[k] = Math.min(MODS[k].max, (g.mods[k] | 0) + pil.mods[k]);
  if (d && d.id === 'stahl') ks.push({ charge: 0.85 });
  for (const k of ks) for (const f in k) st[f] *= k[f];
  g.hull = st.hull; g.shield = g.shMax = st.shield;
  if (g.mods.shield) g.shMax = g.shield = st.shield * (1 + 0.25 * g.mods.shield);
  g.genMax = g.gen = d && d.id === 'gen' ? Math.round(st.shield * 0.6) : 0;
  if (hazOn('regen')) st.regen *= 0.3;
  if (hazOn('glas')) { st.hull *= 0.6; g.hull = st.hull; }
  g.dr = d && d.dr || 0; g.fireT2 = 0; g.haz = hazMult();
}

// ================= Gegner erzeugen =================
function hpMult() { const k = G.wave - 1; return (1 + BAL.hpK * k + BAL.hpK2 * k * k) * Math.pow(BAL.hpL, clamp(G.wave - 25, 0, 35)) * (hazOn('panzer') ? 1.3 : 1); }
function mkEnemy(type, x, y, plain) {
  const d = ET[type], n = G.wave, hm = hpMult();
  const shoot = (type === 'drohne' && n < 2) ? 0 : (d.shoot || 0);
  const e = { type, x, y, r: d.r, hp: d.hp * hm, mhp: d.hp * hm, spd: d.spd * (0.8 + Math.min(0.6, 0.02 * n)) * (hazOn('tempo') ? 1.2 : 1), val: Math.round(d.val * (1 + 0.04 * (n - 1))),
    col: d.col, t: rnd(0, 9), ph: rnd(0, TAU), arc: d.arc || 0, shoot, fire: shoot ? rnd(1.2, shoot + 0.8) : 0,
    amp: 0.15 + 0.85 * clamp((n - 1) / 10, 0, 1), age: 0, orbs: type === 'panzer' || (type === 'drohne' && n >= 13 && Math.random() < 0.3),
    bub: 0, bubM: 0, bubT: 0, flash: 0, zig: type === 'jaeger' && n >= 4 };
  if (n >= 11 && type !== 'lauerer' && !d.hover && Math.random() < Math.min(0.3, 0.03 * (n - 10))) { e.bubM = e.bub = e.mhp * 0.6; }
  if (d.refl) e.refl = true;
  if (d.plates) e.plates = true;
  if (d.hover) { e.hy = ST / S + rnd(115, 200); e.hv = Math.random() < 0.5 ? 1 : -1; e.act = rnd(1, 2.5); }
  const eh = hazOn('elite');
  if (!plain && n >= (eh ? 6 : 15) && Math.random() < Math.min(eh ? 0.4 : 0.2, (eh ? 0.024 : 0.012) * (n - (eh ? 5 : 14)))) {
    const ks = Object.keys(ELITE).filter(k => !(k === 'schild' && e.arc)), k = ks[Math.random() * ks.length | 0];
    e.elite = k; e.hp = e.mhp = e.mhp * 2; e.val *= 3; e.r = Math.round(e.r * 1.15);
    if (k === 'schnell') e.spd *= 1.6;
    if (k === 'panzer') { e.plates = true; e.hp = e.mhp = e.mhp * 1.3; }
    if (k === 'gummi') e.gummi = true;
    if (k === 'schild') e.arc = 0.6;
  }
  if (!plain) { sight(type, e); if (e.elite) sight('elite', e); }
  return e;
}
function sight(k, e) {
  if (k in save.intel) return;
  save.intel[k] = 0;
  const it = INTEL[k]; if (!it || it.s === 1) return;
  later(() => { banner(msg('neu') + it.n, it.d + msg('aufklaerungsdatei_ergaenzt'), 3); buzz('pick'); }, 3);
  const pl = PILOTS.find(x => x.by === k);
  if (pl && !save.pilots.includes(pl.id)) {
    save.pilots.push(pl.id); persist();
    toast(msg('neuer_pilot') + pl.name, pl.pro + msg('im_hangar_unter_ausruestung'), '#7dffb0', PILOTS.map(x => x.name)); sfx('trick'); buzz('record');
  }
}
function mkDebris(x, y, r, metal, vy, ice) {
  const pts = [], k = ice ? 10 : metal ? 7 : 9;
  for (let i = 0; i < k; i++) { const a = i / k * TAU; const rr = r * (ice ? (i % 2 ? 0.55 : rnd(0.95, 1.2)) : metal ? rnd(0.8, 1.1) : rnd(0.75, 1.1)); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return { x, y, r, metal: metal || !!ice, ice: !!ice, vy, hp: metal || ice ? Infinity : 40 * hpMult(), rot: rnd(0, TAU), vr: rnd(-0.6, 0.6) * (metal ? 0.3 : 1), pts, flash: 0, cols: secDef(G.sec).rock || ['#2a5468', '#8fd4ee'] };
}
function startWave() {
  G.bon = 0;
  if (G.dg) { diagWaveEnd(); diagWaveReset(); }
  G.wave++;
  const n = G.wave, q = [];
  if (n % 5 === 0) {
    q.push({ d: 0.6, type: 'boss' });
    for (let i = 0; i < Math.min(8, n / 5 * 2); i++) q.push({ d: 1.6, type: Math.random() < 0.5 ? 'drohne' : 'waechter' });
  } else {
    const pool = [['drohne', 3]];
    if (n >= 3) pool.push(['jaeger', n >= 4 ? 3 : 2]);
    if (n >= 6) pool.push(['waechter', 2]);
    if (n >= 8) pool.push(['panzer', 1.5]);
    if (n >= 9) pool.push(['lauerer', 1]);
    if (n >= 12) pool.push(['waechter', 1], ['panzer', 0.6]);
    if (n >= 13) pool.push(['spiegel', 1.2]);
    if (n >= 23) pool.push(['heiler', 0.6]);
    if (n >= 33) pool.push(['traeger', 0.35]);
    if (n >= 43) pool.push(['minen', 0.5]);
    if (n >= 53) pool.push(['kristall', 1.5]);
    const tot = pool.reduce((a, p) => a + p[1], 0);
    const pick = () => { let r = Math.random() * tot; for (const [t, w] of pool) if ((r -= w) <= 0) return t; return pool[0][0]; };
    const cnt = Math.min(6 + Math.floor(n * 1.6), 45), gap = Math.max(0.35, 1.3 - n * 0.03);
    for (let i = 0; i < cnt; i++) q.push({ d: gap * rnd(0.5, 1.5), type: pick() });
    if (n >= 7) for (let k = 0; k < Math.floor((n - 4) / 3); k++) q.splice(Math.random() * q.length | 0, 0, { d: 1.2, type: 'squad' });
    if (n >= 4 && Math.random() < 0.35) {
      const opts = [['frachter', 3], ['meteor', 2]];
      if (n >= 6 && G.crateSec !== secOf(n)) opts.push(['kiste', 1.6]);
      let r = Math.random() * opts.reduce((a, o) => a + o[1], 0), type = opts[0][0];
      for (const [t, w] of opts) if ((r -= w) <= 0) { type = t; break; }
      G.evQ = { type, t: rnd(3, 7) };
    }
  }
  const ns = secOf(n), newSec = ns !== G.sec;
  if (newSec) { G.sec = ns; setSector(ns); }
  G.fast = n < G.best0 - 1;
  if (G.fast) for (const it of q) it.d /= G.st.engine;
  G.queue = q; G.spawnT = G.fast ? 0.4 : 1;
  G.waveTotal = q.reduce((a, it) => a + (it.type === 'squad' ? 5 : 1), 0);
  const fastTxt = G.fast ? msg('schnellflug') + fmtD(G.st.engine, 1) + msg('rekord_welle') + G.best0 : '';
  const NEW = EN ? { 2: msg('neu_abwehr'), 3: 'New: Fighters – fast and agile.', 4: 'Fighters now fly in zigzags.', 6: 'New: Wardens – their front shield faces you. Hit them off the walls!', 8: 'New: Tanks – they fire plasma orbs. Shoot them down!', 9: 'New: Lurkers – hiding behind wreckage.', 11: 'New: bubble shields that recharge.' }
    : { 2: msg('neu_abwehr'), 3: 'Neu: Jäger – schnell und wendig.', 4: 'Jäger fliegen jetzt im Zickzack.', 6: 'Neu: Wächter – ihr Frontschild zeigt zu dir. Triff sie über die Wände!', 8: 'Neu: Panzer – feuern Plasmakugeln. Schieß sie ab!', 9: 'Neu: Lauerer – versteckt hinter Trümmern.', 11: 'Neu: Blasenschilde, die sich aufladen.' };
  if (newSec) {
    const first = ns > (save.maxSec | 0);
    let sub = secDef(ns).d;
    if (first) { save.maxSec = ns; const bonus = 60 * (ns + 1); cr('sektor', bonus); sub = msg('neuer_sektor_entdeckt') + bonus + ' Credits'; buzz('record'); persist(); }
    banner(msg('sektor') + (ns + 1) + ' · ' + secName(ns), fastTxt && !first ? fastTxt : sub, first ? 3.8 : G.fast ? 1.8 : 3);
  }
  else if (n === G.best0 + 1 && G.best0 > 0) { const ng = GUNS.find(x => x.req === n - 1 && x.req > 0); banner(msg('neuer_rekord'), ng ? msg('neues_geschuetz_im_hangar') + ng.name + '!' : msg('welle_so_weit_nie', { n }), 3); buzz('record'); }
  else if (n === 1 && save.runs > 0) banner(msg('welle_1'), msg('viel_glueck_pilot'), 1.8);
  else if (n === 1) banner(msg('welle_1'), save.opt.aim === 'sling' ? msg('daumen_unter_das_schiff_halten_es_feuert') : msg('finger_aufs_feld_halten_das_schiff_feuer'), 5);
  else if (n % 5 === 0) banner(msg('welle') + n + (n === 5 ? ' · Mini-Boss' : n % 10 === 0 ? msg('sektorboss') : ' · Boss'), fastTxt || (n % 10 === 0 ? msg('drei_phasen_der_goldene_schwachpunkt_sit') : msg('sein_frontschild_dreht_sich_triff_ihn_ue')), n % 10 === 0 ? 3.4 : 2.6);
  else banner(msg('welle') + n, fastTxt || (!G.fast && NEW[n]) || '', G.fast ? 1.6 : NEW[n] ? 3.5 : 2.6);
  sfx('wave');
  if (n > 1) snapRun('start');
}
function spawn(type) {
  const n = G.wave;
  if (type === 'squad') {
    const cx = rnd(80, W - 80);
    for (let i = 0; i < 5; i++) { const e = mkEnemy('jaeger', cx + (i - 2) * 26, -20 - Math.abs(i - 2) * 24); e.zig = false; G.en.push(e); }
    return;
  }
  if (type === 'boss') { spawnBoss(); return; }
  const cap = { heiler: 2, traeger: 1, minen: 2 }[type];
  if (cap && G.en.filter(e => e.type === type).length >= cap) type = 'drohne';
  if (type === 'lauerer') {
    const alive = G.en.filter(e => e.type === 'lauerer').length;
    if (alive >= 2 + Math.floor(n / 6)) type = 'drohne';
    else {
      const x = rnd(70, W - 70), e = mkEnemy('lauerer', x, -40);
      G.en.push(e);
      for (let i = -1; i <= 1; i++) G.deb.push(mkDebris(x + i * 27, -40 + 30 - (i ? 3 : 0), 15, true, e.spd));
      return;
    }
  }
  const r = ET[type].r;
  G.en.push(mkEnemy(type, rnd(r + 12, W - r - 12), -r - 10));
}
function spawnBoss() {
  const no = G.wave / 5, hm = hpMult() * (no === 1 ? 0.55 : 1);
  const e = { type: 'boss', boss: true, no, x: W / 2, y: -80, r: no === 1 ? 38 : 46, hp: 700 * hm, mhp: 700 * hm, spd: 50, val: 60 * no, col: secDef(G.sec).boss,
    t: 0, ph: 0, arc: 0.85, shoot: 0, fire: 0, atk: 2.5, phase: 0, bub: 0, bubM: 0, bubT: 0, flash: 0, fig: no === 1 ? 'boot' : G.sec % SECTORS.length };
  if (G.wave % 10 === 0) { e.sector = G.sec % SECTORS.length; e.pn = 1; e.inv = 0; e.hp = e.mhp = e.mhp * 1.25; }
  G.en.push(e); G.boss = e; e.born = performance.now();
  $('bossName').textContent = no === 1 ? msg('kanonenboot') : secDef(G.sec).bn + (e.sector !== undefined ? ' · Phase 1/3' : ''); $('bossbar').hidden = false;
}
function facing(e) {
  const a = Math.atan2(ship.y - e.y, ship.x - e.x);
  return e.boss ? a + Math.sin(e.t * 0.9) * 1.25 : a;
}

// ================= Effekte =================
function particles(x, y, n, col, spd, life, size) {
  if (G.parts.length > 700) n = Math.min(n, 3);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(0.2, 1) * spd;
    G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.5, 1) * life, max: life, col, s: rnd(0.6, 1) * size });
  }
}
function explode(x, y, r, col) {
  particles(x, y, Math.min(46, 10 + r * 1.3), col, 60 + r * 7, 0.8, 3.2);
  particles(x, y, Math.min(20, 4 + r * 0.5), '#ffffff', 40 + r * 5, 0.5, 2.2);
  G.rings.push({ x, y, r: 4, max: r * 3, t: 0, col });
}
// Kleiner Text am Ort des Geschehens. Er weicht Anzeige, großer Meldung und anderen Texten nach unten aus.
function floatText(x, y, txt, col) {
  const fx = G.fx; if (fx.length >= 8) fx.shift();
  y = Math.max(y, (ST + (G.msgT > 0 ? 180 : 96)) / S + 40);
  for (let i = 0; i < 6 && fx.some(f => Math.abs(f.y - y) < 15 && Math.abs(f.x - x) < 110); i++) y += 16;
  fx.push({ x, y, txt, col, t: 1.3 });
}
// ================= Meldungen =================
// Im Flug steht höchstens eine Meldung im Bild. banner() verdrängt die laufende (neue Welle, Boss, Ereignis).
// later() wartet, bis der Platz frei ist; Belohnungen (pause) warten auf die Kampfpause zwischen zwei Wellen.
function hideMsg() { clearInterval(rollTimer); clearTimeout(toastTimer); $('toast').hidden = true; banEl.classList.remove('show'); }
const inFlight = () => !!G && !G.dead && (state === 'play' || state === 'cards');
const REWARD_T = 2;
function later(show, dur, pause) {
  const q = G.msgQ; q.push({ show, dur, pause: !!pause, end: G.t + 7 });
  if (q.length > 4) q.shift();
}
function msgUpdate(dt) {
  const g = G; if (g.msgT > 0) { g.msgT -= dt; return; }
  if (!g.msgQ.length || g.tut || g.cardsPending > 0) return;
  g.msgQ = g.msgQ.filter(m => m.pause || m.end > g.t);
  const i = g.msgQ.findIndex(m => !m.pause || (g.between > 0.8 && g.wave > 0));
  if (i < 0) return;
  const m = g.msgQ.splice(i, 1)[0]; hideMsg(); m.show(); g.msgT = m.dur;
}
const banEl = $('banner');
function banner(t, s, dur) {
  if (inFlight()) { hideMsg(); G.msgT = dur || 2.6; }
  $('banT').textContent = t; $('banS').textContent = s || '';
  banEl.classList.remove('show'); void banEl.offsetWidth;
  banEl.style.setProperty('--d', (dur || 2.6) + 's'); banEl.classList.add('show');
}

// ================= Kampf =================
function reflect(b, cx, cy, R) {
  let nx = b.x - cx, ny = b.y - cy; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
  const dot = b.vx * nx + b.vy * ny;
  if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
  b.x = cx + nx * R; b.y = cy + ny * R;
}
function eff(gn, second) {
  const st = G.st, m = G.mods, bo = G.boost, pl = G.pil || {};
  gn = gn || G.gun;
  const sp0 = Math.max(gn.sp | 0, m.split ? 1 + m.split : 0);
  return { kind: gn.id, dmg: st.dmg * gn.dmg * (1 + 0.15 * (m.dmg | 0)) * (second ? 0.7 : 1), rate: st.rate * gn.rate * (1 + 0.12 * (m.rate | 0)) * (bo.turbo > 0 ? 1.8 : 1) * (second ? 0.5 : 1),
    multi: second ? gn.n : st.multi + gn.n - 1 + (bo.triple > 0 ? 2 : 0), spread: gn.spread, spd: gn.spd * (pl.spdK || 1), life: gn.life, range: gn.spd * (pl.spdK || 1) * (gn.boom || gn.life),
    bounce: Math.min(gn.maxB === undefined ? 99 : gn.maxB, (gn.noBounce ? 0 : st.bounce + (pl.bounce | 0)) + (bo.bounce > 0 ? 3 : 0)), pierce: st.pierce + (gn.p | 0) + (bo.pierce > 0 ? 2 : 0),
    cv: m.drall ? 0.5 + 0.3 * (m.drall - 1) : 0, wa: m.welle ? 12 + 6 * (m.welle - 1) : 0, sw: m.schwung | 0, boom: gn.boom || 0,
    eb: m.ricochet | 0, sp: sp0 ? sp0 + (pl.spAdd | 0) : 0, sg: gn.sg || 1,
    ex: Math.max(gn.ex | 0, bo.boom > 0 ? 34 : 0, m.explo ? 18 + 8 * m.explo : 0) * (pl.exK || 1), exF: gn.ex ? 0.7 : 0.5 };
}
function mkBullet(x, y, a, o, ef) {
  ef = ef || G.ef;
  return Object.assign({ x, y, vx: Math.cos(a) * ef.spd, vy: Math.sin(a) * ef.spd, dmg: ef.dmg, b: ef.bounce, p: ef.pierce, eb: ef.eb, sp: ef.sp, sg: ef.sg, ex: ef.ex, exF: ef.exF,
    bn: 0, gen: 0, life: ef.life, last: null, kind: ef.kind, cv: (ef.cv || 0) * (a < -PI / 2 ? 1 : -1), wa: ef.wa || 0, wt: 0, sw: ef.sw || 0, bt: ef.boom || 0 }, o);
}
function fire() {
  const st = G.ef, m = st.multi, sp = st.spread;
  const ox = Math.cos(G.aim) * 24, oy = Math.sin(G.aim) * 24;
  for (let i = 0; i < m; i++) {
    const a = G.aim + (i - (m - 1) / 2) * sp + (G.gun.id === 'streu' ? rnd(-0.04, 0.04) : 0);
    G.bullets.push(mkBullet(ship.x + ox, ship.y + 2 + oy, a));
  }
  sfx('shoot');
}
function fire2() {
  const g = G, ef = g.ef2, gn = g.gun2;
  if (gn.support) {
    if (g.bullets.filter(b => b.mine).length >= 6) return;
    const a = g.aim + rnd(-0.5, 0.5);
    g.bullets.push(mkBullet(ship.x, ship.y - 10, a, { vx: Math.cos(a) * ef.spd, vy: Math.sin(a) * ef.spd, b: 0, p: 0, eb: 0, sp: 0, mine: true, stopT: rnd(0.3, 0.5), cv: 0, wa: 0, bt: 0 }, ef));
    sfx('boing'); return;
  }
  const m = ef.multi;
  for (let i = 0; i < m; i++) {
    const s = g.side2 = -(g.side2 || 1), a = g.aim + (i - (m - 1) / 2) * ef.spread;
    g.bullets.push(mkBullet(ship.x + s * 16, ship.y + 6, a, null, ef));
  }
}
let eshotSrc = '';
function eshot(x, y, a, spd, dmg, orb) {
  G.eb.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg, r: orb ? 9 : 4.5, orb: !!orb, t: 0, src: eshotSrc });
}
function hurtEnemy(e, dmg, src, ignoreBubble) {
  if (e.dead) return;
  if (e.inv > 0) return;
  if (e.bub > 0 && !ignoreBubble) {
    const a = Math.min(e.bub, dmg); e.bub -= a; dmg -= a; e.bubT = 3;
    if (e.bub <= 0) { particles(e.x, e.y, 14, '#8fd8ff', 160, 0.5, 2.4); sfx('block'); }
  }
  if (dmg <= 0) return;
  e.hp -= dmg; e.flash = 0.07;
  if (e.hp <= 0) kill(e, src);
}
function coins(n, gap) { for (let i = 0; i < n; i++) setTimeout(coin, i * (gap || 70)); }
// Boss zerfällt in 12 Splitter, dazu 0,9 s Zeitlupe
function wreckBoss(e) {
  G.slow = 0.9;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, b = a + TAU / 12, m = (a + b) / 2, r = e.r * (i % 2 ? 1.05 : 0.8), v = rnd(60, 170), q = e.r * 0.55, cx = Math.cos(m) * q, cy = Math.sin(m) * q;
    G.wreck.push({ x: e.x + cx, y: e.y + cy, vx: Math.cos(m) * v, vy: Math.sin(m) * v + 20, rot: 0, vr: rnd(-3, 3), life: 2.2, col: e.col, pts: [[-cx * 0.7, -cy * 0.7], [Math.cos(a) * r - cx, Math.sin(a) * r - cy], [Math.cos(b) * r - cx, Math.sin(b) * r - cy]] });
  }
}
// Bonus-Credits (Bande, Mehrfachtreffer, Kette): je Welle voll bis zum Budget, danach nur noch zum Anteil bonK
const bonusK = () => G.bon < BAL.bonA + BAL.bonB * G.wave ? 1 : BAL.bonK;
function kill(e, src) {
  if (e.dead) return;
  e.dead = true;
  const g = G;
  if (e.ev) { eventKill(e); return; }
  // Combo: Abschüsse kurz nacheinander erhöhen einen Credit-Multiplikator
  g.combo++; g.comboT = 2.6; if (g.combo > g.comboMax) g.comboMax = g.combo;
  if (g.combo >= 10 && g.combo % 10 === 0) { floatText(e.x, e.y + e.r + 12, msg('kette') + g.combo, '#ffe9a6'); sfx('trick'); buzz('pick'); }
  let bonus = 0, trick = null, bankB = 0; const bk = bonusK(), ev = e.val * bk;
  // Explosionen und Kettenblitz (indirekt) geben keinen Querschläger- oder Trickbonus; ein Abprall bringt weniger als ein echter Bandenschuss
  if (src && src.bn > 0 && !indirect) {
    bonus = Math.ceil(ev * (src.bn === 1 ? 0.3 : 0.5 * Math.min(src.bn, 4)) * (g.pil.bankK || 1)); bankB = bonus;
    if (src.bn >= 3) trick = msg('billardmeister'); else if (src.bn === 2) trick = msg('doppelbande');
    else { floatText(e.x, e.y - e.r - 8, g.combo >= 10 ? '+' + bonus : msg('querschlaeger') + bonus, '#ffd23f'); buzz('tick'); coin(); }
  }
  if (src && !indirect) {
    src.kc = (src.kc | 0) + 1;
    if (src.kc >= 2) { bonus += Math.ceil(ev * Math.min(src.kc - 1, 2)); trick = src.kc === 2 ? msg('doppeltreffer') : src.kc === 3 ? msg('dreifachtreffer') : msg('kettenreaktion') + src.kc; }
  }
  if (trick) {
    if (!src.tricked) { src.tricked = 1; track('trick'); }
    // Trickruf klein am Treffer; bei Serien nur der Betrag
    const named = g.t - (g.trickT || -9) > 0.6; if (named) g.trickT = g.t;
    floatText(e.x, e.y - e.r - 8, (named ? trick + ' ' : '') + '+' + bonus, '#ffd23f');
    sfx('trick'); buzz('pick'); coins(3);
  }
  { const tot = Math.round((e.val + bonus) * (1 + (comboMult(g.combo) - 1) * bk)), bb = bankB || 0; g.bon += tot - e.val;
    cr(e.boss ? 'boss' : 'kill', e.val); if (bb) cr('bank', bb); if (bonus - bb) cr('multi', bonus - bb); if (tot - e.val - bonus) cr('combo', tot - e.val - bonus); }
  g.kills++;
  if (e.type in INTEL) save.intel[e.type] = (save.intel[e.type] | 0) + 1;
  if (e.elite) { save.intel.elite = (save.intel.elite | 0) + 1; track('elite'); if (Math.random() < 0.4) dropCap(e.x, e.y); }
  if (e.elite === 'explosiv') for (let i = 0; i < 8; i++) eshot(e.x, e.y, i / 8 * TAU, 120, 8 + g.wave * 0.6);
  if (e.type === 'kristall' && (e.gen | 0) < 2) for (const s of [-1, 1]) {
    const k = mkEnemy('kristall', e.x + s * e.r * 0.6, e.y, true);
    k.gen = (e.gen | 0) + 1; k.r = Math.round(e.r * 0.72); k.hp = k.mhp = e.mhp * 0.4; k.val = Math.max(1, Math.round(e.val / 2)); k.spd = e.spd * 1.25; k.ph = s; k.kx = s * 60;
    g.en.push(k);
  }
  track('kills'); if (bonus) track('bank'); if (e.boss) track('bosses'); if (e.type === 'waechter') track('waechter');
  addCharge(e.boss ? 100 : e.val * 2.4);
  if (bonus && G.mods.resonanz) addCharge(e.val * 2.4 * G.mods.resonanz);
  if (G.mods.leech) G.hull = Math.min(G.st.hull, G.hull + 1.5 * G.mods.leech);
  if (e.boss) { dropCap(e.x - 20, e.y, BAL.bossMod ? 'mod' : 'inst'); dropCap(e.x + 20, e.y); blueprint(e); }
  else if (Math.random() < (0.05 + 0.03 * (G.mods.magnet | 0)) * (hazOn('kapsel') ? 0.5 : 1)) dropCap(e.x, e.y);
  explode(e.x, e.y, e.r, e.col);
  if (e.boss) {
    for (let i = 0; i < 6; i++) setTimeout(() => G && explode(e.x + rnd(-50, 50), e.y + rnd(-40, 40), 30, i % 2 ? '#ffd23f' : '#ff3d7f'), i * 120);
    G.boss = null; $('bossbar').hidden = true; diagNote('boss', Math.round((performance.now() - (e.born || 0)) / 100) / 10);
    floatText(e.x, e.y, '+' + e.val, '#ffd23f');
    sfx('big'); G.shake = 22; buzz('boss'); wreckBoss(e);
  } else { sfx('boom'); G.shake = Math.max(G.shake, e.r * 0.22); }
}
function bossSig(e) {
  const g = G, sp = 120 + g.wave * 2, dm = 9 + g.wave * 0.6, a0 = Math.atan2(ship.y - e.y, ship.x - e.x);
  switch (e.sector) {
    case 0: // Felsbrecher: wirft Metallbrocken als Deckung und eine Salve schwerer Felsen
      for (let i = -1; i <= 1; i++) g.deb.push(mkDebris(e.x + i * 70, e.y + 40, rnd(16, 22), true, 70));
      for (let i = -3; i <= 3; i++) eshot(e.x, e.y + 30, a0 + i * 0.22, sp * 0.6, dm * 1.6, true);
      break;
    case 1: // Nebelhai: schießt seitwärts und lässt einen Vorhang aus Schüssen fallen
      e.dash = 1.4; e.dv = ship.x > e.x ? 1 : -1; e.dropT = 0;
      break;
    case 2: // Frostkoloss: Eiswand, die Schüsse zurückwirft, dazu ein langsamer Ring
      for (let i = 0; i < 4; i++) g.deb.push(mkDebris(60 + i * 93, e.y + 90, 17, false, 26, true));
      for (let i = 0; i < 18; i++) eshot(e.x, e.y, i / 18 * TAU, sp * 0.55, dm);
      break;
    case 3: // Sonnenfürst: drei schwenkende Flammenfächer
      for (let k = 0; k < 3; k++) setTimeout(() => { if (G === g && !e.dead) for (let i = -4; i <= 4; i++) eshot(e.x, e.y + 30, a0 + i * 0.14 + (k - 1) * 0.07, sp * 1.1, dm); }, k * 260);
      break;
    case 4: // Schrottkönig: Drohnenstaffel und Schrott als Deckung
      for (let i = -2; i <= 2; i++) if (i) { const m = mkEnemy('drohne', e.x + i * 34, e.y + 30, true); m.shoot = 0; g.en.push(m); }
      g.deb.push(mkDebris(rnd(60, W - 60), e.y + 60, 20, true, 50));
      break;
    default: { // Leerenauge: springt umher und feuert eine Spirale
      particles(e.x, e.y, 30, e.col, 200, 0.6, 3); e.x = e.bx = rnd(80, W - 80); particles(e.x, e.y, 30, e.col, 200, 0.6, 3);
      for (let i = 0; i < 24; i++) setTimeout(() => { if (G === g && !e.dead) eshot(e.x, e.y, i * 0.55 + e.t, sp * 0.8, dm); }, i * 40);
    }
  }
  floatText(e.x, e.y + e.r + 20, (EN ? ['Rock Rain!', 'Storm Charge!', 'Ice Wall!', 'Solar Storm!', 'Scrap Swarm!', 'Void Jump!'] : ['Felsregen!', 'Sturmangriff!', 'Eiswall!', 'Sonnensturm!', 'Schrottschwarm!', 'Leerensprung!'])[e.sector], '#ff9a9a');
  sfx('special');
}
function blueprint(e) {
  const g = G, key = 'bp' + g.wave, first = g.wave % 10 === 0 && !save.seen[key];
  if (!first && Math.random() > 0.25) return;
  const pool = PARTS.filter(x => !save.parts.includes(x.id));
  if (!pool.length) return;
  const pt = pool[Math.random() * pool.length | 0];
  save.seen[key] = 1; save.parts.push(pt.id); if (save.partsOn.length < partSlots()) save.partsOn.push(pt.id); persist();
  toast(msg('bauplan') + pt.name, MODS[pt.mod].n + msg('als_festes_schiffsteil'), '#3ef0ff', PARTS.map(x => x.name)); sfx('trick'); buzz('record');
}
function addCharge(v) {
  if (G.spActive > 0) return;
  G.sp = Math.min(100, G.sp + v * G.st.charge);
  if (G.sp >= 100 && !G.spReadyNotified) { G.spReadyNotified = true; sfx('charged'); }
}
function damage(amount, src) {
  if (G.dead || (G.spActive > 0 && G.spId === 'aegis')) return;
  G.shieldDelay = 2.5;
  const a0 = amount;
  if (G.shield > 0) { const a = Math.min(G.shield, amount); G.shield -= a; amount -= a; }
  if (G.dg) G.dg.pending = [a0 - amount, src || 'schuss'];
  if (amount > 0 && G.gen > 0) { const a = Math.min(G.gen, amount); G.gen -= a; amount -= a; }
  if (amount > 0 && G.dr > 0) {
    amount = Math.max(1, amount * (1 - G.dr));
    if (G.def.id === 'ablativ') G.dr = Math.max(0, G.dr - 0.05);
    if (G.def.id === 'reaktiv') for (let i = 0; i < 8; i++) { const a = -PI / 2 + (i - 3.5) * 0.35; G.bullets.push(mkBullet(ship.x, ship.y - 10, a, { dmg: G.ef.dmg * 1.2, b: 1, p: 0, sp: 0, life: 1.6, frag: true, cv: 0, wa: 0, bt: 0 })); }
  }
  if (G.dg) diagHit(Math.max(0, Math.min(amount, G.hull)), G.dg.pending[0], G.dg.pending[1]);
  if (amount > 0) { G.hull -= amount; G.hitFlash = 0.35; buzz('hull'); sfx('hurt'); if (G.combo >= 5) floatText(ship.x, ship.y - 40, msg('kette_gerissen'), '#ff9a9a'); G.combo = 0; }
  else sfx('block');
  G.shake = Math.max(G.shake, 6);
  if (G.hull <= 0) die();
}
function breakRock(d) {
  d.dead = true; particles(d.x, d.y, 18, '#b98d64', 140, 0.7, 3);
  if (d.met) { const v = 2 + Math.floor(G.wave / 4); cr('event', v); floatText(d.x, d.y, '+' + v, '#ffd23f'); particles(d.x, d.y, 6, '#ffd23f', 100, 0.5, 2.5); coin(); }
  else cr('fels', 1);
}
// ================= Ereignisse =================
function startEvent(type) {
  diagNote('ev', type);
  const g = G, ev = EVENTS[type], first = !save.seen[type];
  if (first) { save.seen[type] = 1; persist(); }
  banner(ev.n, first ? ev.first : ev.d, first ? 3.6 : 2.4); sfx('charged'); buzz('pick');
  const hm = hpMult(), base = { t: 0, ph: rnd(0, TAU), arc: 0, shoot: 0, fire: 0, bub: 0, bubM: 0, bubT: 0, flash: 0, val: 0, ev: true };
  if (type === 'frachter') {
    const dir = Math.random() < 0.5 ? 1 : -1;
    g.en.push(Object.assign(base, { type, x: dir > 0 ? -40 : W + 40, y: ST / S + rnd(125, 175), r: 20, hp: 75 * hm, mhp: 75 * hm, spd: 50, dir, col: '#ffd23f', loot: 20 + 6 * g.wave }));
  } else if (type === 'meteor') { g.meteorT = 6; g.metT = 0; }
  else { g.crateSec = g.sec; g.en.push(Object.assign(base, { type, x: rnd(90, W - 90), y: -30, r: 18, hp: 110 * hm, mhp: 110 * hm, spd: 30, col: '#7dff9b' })); }
}
function eventKill(e) {
  const g = G;
  explode(e.x, e.y, e.r, e.col); sfx('boom'); G.shake = Math.max(G.shake, 8);
  particles(e.x, e.y, 30, '#ffd23f', 200, 0.9, 3);
  if (e.type === 'frachter') {
    cr('event', e.loot); track('frachter');
    floatText(e.x, e.y - 20, msg('schatz_geborgen') + ' +' + e.loot, '#ffd23f');
    coins(8, 60); buzz('record'); dropCap(e.x, e.y);
  } else {
    floatText(e.x, e.y - 20, msg('versorgung'), '#7dff9b'); buzz('record'); sfx('pickup');
    if (pickMods(1).length) g.cardsPending = 0.5; else { cr('event', 40); floatText(e.x, e.y, '+40', '#ffd23f'); coins(4); }
  }
}

// ================= Einführung =================
const TUT = [
  null,
  () => save.opt.aim === 'sling' ? msg('halte_den_daumen_unter_dein_schiff_es_fe') : msg('halte_den_finger_aufs_spielfeld_dein_sch'),
  () => msg('ziehe_zur_seite_die_linie_zeigt_die_flug'),
  () => msg('der_schild_des_waechters_zeigt_zu_dir_tr'),
  () => msg('bonus_kapsel_schiess_sie_an_um_sie_einzu'),
  () => msg('spezialwaffe_geladen_tippe_kurz_auf_dein'),
  () => msg('bereit_los_geht_s_welle_1'),
];
function tutShow() {
  const g = G; $('tut').hidden = !g.tut;
  if (!g.tut) return;
  $('tutT').textContent = TUT[g.tut]();
  $('tutDots').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i < g.tut ? 'ok' : i === g.tut ? 'now' : ''}"></i>`).join('');
}
// Die Kapsel startet unter der Einführungskarte, im Querformat steht die Karte daneben.
function tutCapY() {
  const r = $('tut').getBoundingClientRect(), x = OX + W / 2 * S;
  return r.left < x && r.right > x ? clamp(r.bottom / S + 16, 110, ship.y - 160) : 110;
}
function tutNext() {
  const g = G; g.tut++; g.tutT = 0; sfx('charged'); buzz('tick');
  if (g.tut === 3) { const e = mkEnemy('waechter', W / 2, Math.max(120, ship.y - 270)); e.spd = 0; e.shoot = 0; e.amp = 0; e.hp = e.mhp = 30; e.bub = e.bubM = 0; e.train = true; g.en.push(e); g.tutE = e; }
  if (g.tut === 4) { g.caps.push({ x: W / 2, y: tutCapY(), cls: 'boost', r: 12, vy: 24, t: 0, ph: 0 }); g.tutCaps = g.rs.caps | 0; }
  if (g.tut === 5) { g.sp = 100; }
  tutShow();
}
function tutEnd() {
  const g = G; g.tut = 0; save.tut = 1; persist();
  if (g.tutE && !g.tutE.dead) g.tutE.dead = true;
  g.between = 1.2; tutShow();
}
function tutUpdate(dt) {
  const g = G; g.tutT += dt;
  switch (g.tut) {
    case 1: if (g.firing) { g.tutF = (g.tutF || 0) + dt; if (g.tutF > 0.5) tutNext(); } break;
    case 2: if (g.firing && Math.abs(angDiff(g.aim, -PI / 2)) > 0.55) { g.tutA = (g.tutA || 0) + dt; if (g.tutA > 0.5) tutNext(); } break;
    case 3: if (g.tutE.dead) tutNext(); break;
    case 4: if ((g.rs.caps | 0) > g.tutCaps) tutNext(); else if (!g.caps.length) g.caps.push({ x: W / 2, y: tutCapY(), cls: 'boost', r: 12, vy: 24, t: 0, ph: 0 }); break;
    case 5: if (g.spActive > 0) tutNext(); else g.sp = 100; break;
    case 6: if (g.tutT > 2) tutEnd(); break;
  }
}
$('tutSkip').addEventListener('click', e => { e.stopPropagation(); if (G && G.tut) tutEnd(); });

// ================= Kapseln und Module =================
function dropCap(x, y, cls) {
  if (!cls) { const r = Math.random(); cls = r < 0.6 ? 'boost' : r < 0.85 ? 'inst' : 'mod';
    // Modul-Kapseln sind je Sektor begrenzt, sonst schaukelt sich der Flug auf: mehr Abschüsse, mehr Kapseln, mehr Module
    if (cls === 'mod') {
      if (G.capSec !== G.sec) { G.capSec = G.sec; G.capN = 0; }
      if (G.capN >= BAL.capMods) cls = 'boost'; else G.capN++;
    }
  }
  G.caps.push({ x, y, cls, r: 12, vy: 46 - 9 * (G.mods.magnet | 0), t: 0, ph: rnd(0, TAU) });
}
function pickMods(n, excl) {
  const pool = Object.keys(MODS).filter(k => (G.mods[k] | 0) < MODS[k].max && G.wave >= (MODS[k].minW || 0) && !(excl || []).includes(k));
  const out = [];
  while (out.length < n && pool.length) {
    const w = pool.map(k => [6, 3, 1][MODS[k].r - 1]), tot = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot, i = 0; while ((r -= w[i]) > 0) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
function addMod(k) {
  G.mods[k] = (G.mods[k] | 0) + 1; checkSyn();
  if (k === 'shield') { G.shMax = G.st.shield * (1 + 0.25 * G.mods.shield); G.shield = G.shMax; }
}
function collect(c) {
  c.dead = true;
  const g = G;
  let name, desc, col, names;
  if (c.cls === 'boost') {
    const keys = Object.keys(BOOSTS), k = keys[Math.random() * keys.length | 0];
    g.boost[k] = Math.max(g.boost[k] || 0, BOOST_T); if (k === 'boom' || k === 'pierce') checkSyn();
    name = BOOSTS[k].n; desc = BOOSTS[k].d + ' · ' + BOOST_T + ' s'; col = '#3ef0ff'; names = keys.map(x => BOOSTS[x].n);
  } else if (c.cls === 'inst') {
    const keys = Object.keys(INSTANTS), k = keys[Math.random() * keys.length | 0];
    if (k === 'repair') g.hull = Math.min(g.st.hull, g.hull + g.st.hull * 0.3);
    else if (k === 'cash') { const v = 8 + g.wave * 3; cr('kapsel', v); floatText(c.x, c.y - 14, '+' + v, '#ffd23f'); for (let i = 0; i < 5; i++) setTimeout(coin, i * 70); }
    else if (g.spActive <= 0) g.sp = Math.min(100, g.sp + 50);
    name = INSTANTS[k].n; desc = INSTANTS[k].d; col = '#7dff9b'; names = Object.values(INSTANTS).map(x => x.n);
  } else {
    const k = pickMods(1)[0];
    if (!k) { cr('kapsel', 20); name = INSTANTS.cash.n; desc = msg('alle_module_voll_20_credits'); col = '#ffd23f'; names = [name]; }
    else { addMod(k); name = MODS[k].n + ' ' + roman(g.mods[k]); desc = MODS[k].d; col = RAR[MODS[k].r].c; names = Object.values(MODS).map(x => x.n); }
  }
  particles(c.x, c.y, 18, col, 180, 0.6, 3); g.rings.push({ x: c.x, y: c.y, r: 6, max: 44, t: 0, col });
  sfx('pickup'); buzz('pick'); track('caps');
  floatText(c.x, c.y - 14, name, col); diagNote('caps', name);
  if (c.cls === 'mod') toast(name, desc, col, names); // Boosts zeigt die Anzeige links oben
}
let toastTimer = null, rollTimer = null;
function toast(name, desc, col, names, shown) {
  if (!shown && inFlight()) { later(() => toast(name, desc, col, names, true), REWARD_T, true); return; }
  const el = $('toast'), t = $('toastT'), d = $('toastD');
  clearInterval(rollTimer); clearTimeout(toastTimer);
  el.style.setProperty('--c', col); el.hidden = false; el.classList.remove('land'); d.textContent = '';
  let i = 0;
  rollTimer = setInterval(() => {
    t.textContent = names[Math.random() * names.length | 0];
    if (++i > 7) { clearInterval(rollTimer); t.textContent = name; d.textContent = desc; void el.offsetWidth; el.classList.add('land'); }
  }, 55);
  toastTimer = setTimeout(() => { el.hidden = true; }, shown ? REWARD_T * 1000 : 2600);
}
let cardOpts = [];
function showCards() {
  state = 'cards'; G.firing = false; pid = null;
  cardOpts = pickMods(3);
  if (!cardOpts.length) { state = 'play'; return; }
  renderCards();
  show('cards', true);
  sfx('charged');
}
function renderCards() {
  $('cardRow').innerHTML = cardOpts.map((k, i) => {
    const m = MODS[k], l = G.mods[k] | 0, rr = RAR[m.r];
    return `<button class="mcard" data-k="${k}" style="--c:${rr.c};--i:${i}"><span class="rar">${rr.n}</span><b>${m.n}</b><span class="lvl">${l ? msg('stufe') + l + ' → ' + (l + 1) : msg('neu_2')} · max ${m.max}</span><p>${m.d}</p></button>`;
  }).join('');
  $('reroll').hidden = G.rerolls <= 0;
  $('reroll').textContent = msg('neu_wuerfeln') + G.rerolls + ')';
}
$('cardRow').addEventListener('click', e => {
  const b = e.target.closest('.mcard'); if (!b || state !== 'cards') return;
  addMod(b.dataset.k); sfx('buy'); buzz('pick'); diagNote('cards', cardOpts.join('/') + '>' + b.dataset.k);
  show('cards', false); state = 'play';
  const m = MODS[b.dataset.k];
  floatText(ship.x, ship.y - 50, m.n + ' ' + roman(G.mods[b.dataset.k]), RAR[m.r].c);
});
$('reroll').addEventListener('click', () => { if (G.rerolls <= 0) return; G.rerolls--; cardOpts = pickMods(3); renderCards(); sfx('boing'); });
function buildHtml() {
  const k = Object.keys(G.mods);
  const head = (G.pil.id !== 'rekrut' ? `<span class="chip" style="--c:#7dffb0">${G.pil.name}</span>` : '') + `<span class="chip" style="--c:#3ef0ff">${G.gun.name}${G.gun2 ? ' + ' + G.gun2.name : ''}</span>` + (G.def ? `<span class="chip" style="--c:#e0e6ff">${G.def.name}</span>` : '') + synList().map(n => `<span class="chip" style="--c:#c45bff">${msg('synergie')}: ${n}</span>`).join('');
  if (!k.length) return head + '<span class="none">' + msg('noch_keine_module') + '</span>';
  return head + k.map(x => `<span class="chip" style="--c:${RAR[MODS[x].r].c}">${MODS[x].n} ${roman(G.mods[x])}</span>`).join('');
}

// ================= Spezialwaffen =================
function activateSpecial() {
  if (state !== 'play' || !G || G.dead || G.sp < 100 || G.spActive > 0) return;
  const l = G.spLv; G.sp = 0; G.spReadyNotified = false;
  sfx('special'); buzz('special'); track('specials'); diagNote('ev', 'spezial');
  switch (G.spId) {
    case 'nova': G.nova = { r: 20, hit: new Set(), dmg: novaDmg(l) }; G.spActive = G.spDur = 1.2; G.shake = 14; break;
    case 'laser': G.spActive = G.spDur = laserDur(l); G.laserDps = laserDps(l); break;
    case 'aegis': G.spActive = G.spDur = aegisDur(l); G.shield = G.shMax; break;
    case 'sats': {
      const n = satCount(l); G.spActive = G.spDur = satDur(l); G.sats = [];
      for (let i = 0; i < n; i++) G.sats.push({ a: i / n * TAU, cd: i * 0.07, x: ship.x, y: ship.y });
      break;
    }
    case 'swarm': {
      const n = swarmN(l), dm = swarmDmg(l); G.spActive = G.spDur = 2;
      for (let i = 0; i < n; i++) { const a = -PI / 2 + rnd(-1.3, 1.3); G.missiles.push({ x: ship.x, y: ship.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, delay: i * 0.06, life: 4, dmg: dm, tgt: null }); }
      break;
    }
  }
}
// Ziellinie mit Hindernissen: gleiche Regeln wie die Geschosse in update(). Metall, Schilde und Spiegel lenken um, Fels stoppt.
// Normale Gegner halten die Linie nicht auf, damit der Winkel dahinter lesbar bleibt.
function aimPath(a, maxB, maxLen, k) {
  let x = ship.x + Math.cos(a) * 24, y = ship.y + 2 + Math.sin(a) * 24, ang = a, bn = 0, wb = maxB, len = 0;
  const pts = [[x, y]], marks = pts.marks = [], step = 4;
  const deb = G.deb.filter(d => !d.dead), en = G.en.filter(e => !e.dead && (e.arc || e.refl));
  const mirror = (cx, cy, R) => {
    const n = Math.atan2(y - cy, x - cx);
    if (Math.cos(ang - n) < 0) ang = 2 * n + PI - ang;
    x = cx + Math.cos(n) * R; y = cy + Math.sin(n) * R; bn++; pts.push([x, y]); marks.push(pts.length - 1);
  };
  walk: while (len < maxLen && marks.length < 9) {
    ang += k * step; x += Math.cos(ang) * step; y += Math.sin(ang) * step; len += step;
    const c = Math.cos(ang);
    if ((x < 3 && c < 0) || (x > W - 3 && c > 0)) {
      x = clamp(x, 3, W - 3); if (wb-- <= 0) break;
      ang = PI - ang; k = -k; bn++; pts.push([x, y]); marks.push(pts.length - 1);
    }
    if (y < -30 || y > H + 30) break;
    for (const d of deb) {
      if ((x - d.x) ** 2 + (y - d.y) ** 2 >= (d.r + 3) ** 2) continue;
      if (!d.metal) { pts.push([x, y]); marks.push(pts.length - 1); pts.stop = true; break walk; }
      mirror(d.x, d.y, d.r + 3.5); break;
    }
    for (const e of en) {
      const d2 = (x - e.x) ** 2 + (y - e.y) ** 2;
      if (e.arc && d2 < (e.r + 9) ** 2 && Math.abs(angDiff(Math.atan2(y - e.y, x - e.x), facing(e))) < e.arc) { mirror(e.x, e.y, e.r + 10); break; }
      if (e.refl && bn === 0 && d2 < (e.r + 3) ** 2) { mirror(e.x, e.y, e.r + 4); break; }
    }
    if (k && len % 20 < step) pts.push([x, y]);
  }
  pts.push([x, y]);
  return pts;
}
function rayPath(a, maxB, maxLen, k) {
  let x = ship.x + Math.cos(a) * 24, y = ship.y + 2 + Math.sin(a) * 24, dx = Math.cos(a), dy = Math.sin(a), len = 0;
  const pts = [[x, y]];
  if (k) {
    // gebogene Bahn (Drall): schrittweise berechnet, k = Drehung je Längeneinheit
    let ang = a, bn = 0; const step = 5, lim = maxLen || 1600; pts.marks = [];
    while (len < lim) {
      ang += k * step; x += Math.cos(ang) * step; y += Math.sin(ang) * step; len += step;
      const c = Math.cos(ang);
      if ((x < 3 && c < 0) || (x > W - 3 && c > 0)) {
        x = clamp(x, 3, W - 3); pts.push([x, y]);
        if (bn >= maxB) break;
        ang = PI - ang; k = -k; bn++; pts.marks.push(pts.length - 1); continue;
      }
      if (y < -30) break;
      if (len % 20 < step) pts.push([x, y]);
    }
    pts.push([x, y]);
    return pts;
  }
  for (let i = 0; i <= maxB; i++) {
    const tw = dx > 0 ? (W - x) / dx : dx < 0 ? -x / dx : Infinity;
    const tt = dy < 0 ? (-30 - y) / dy : Infinity;
    let t = Math.min(tw, tt), end = tt <= tw || i === maxB;
    if (maxLen && len + t > maxLen) { t = maxLen - len; end = true; }
    x += dx * t; y += dy * t; len += t; pts.push([x, y]);
    if (end) break;
    dx = -dx;
  }
  return pts;
}
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
  const t = clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1);
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
}
function nearestEnemy(x, y) {
  let best = null, bd = Infinity;
  for (const e of G.en) { if (e.dead || e.y < -10) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
