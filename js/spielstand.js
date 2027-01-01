'use strict';
// Querschläger: Spielstand laden und speichern, Diagnose nach TrueGames-Standard.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Spielstand =================
const SAVE_KEY = 'querschlaeger.v1';
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const defSave = () => ({ credits: 0, best: 0, runs: 0, up: {}, sp: { nova: 1 }, equip: 'nova', gun: 'blaster', guns: ['blaster'], gun2: '', def: '', defs: [], parts: [], partsOn: [], pilot: 'rekrut', pilots: ['rekrut'], haz: {}, stars: 0, starsTot: 0, prest: 0, perk: {}, shape: 'pfeil', color: 'eis',
  owned: { shape: ['pfeil'], color: ['eis'] }, stats: {}, mis: [], misDone: 0, xp: 0, rank: 1, ach: {}, achAt: {}, daily: { last: '', streak: 0 }, run: null, kreide: { gesehen: 0, raum: 0, fertig: 0, w: {}, z: {}, lauf: null }, seen: {}, intel: {}, intelSeen: {}, opt: { sound: true, side: 'right', auto: false, aim: 'sling', vib: true, stummel: true, mus: 0.6, sfx: 0.8, shake: !RM } });
let save = defSave();
// Zwei Fenster teilen sich einen Speicher (Muster aus Letzter Befehl). gesehen: Text, den dieses Fenster zuletzt gelesen oder geschrieben hat.
// Hat ein anderes Fenster gespeichert, gilt dessen Stand: Dieses schreibt nicht mehr, lädt neu und sagt es. Gelöscht heißt: hier weiterspielen.
let gesehen = null, abgeloest = false;
const saveText = () => { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } };
const fremd = () => { const t = saveText(); return t !== null && t !== gesehen; };
function uebernehmen() {
  if (abgeloest || document.hidden) return;
  abgeloest = true;
  try { sessionStorage.setItem('querschlaeger.fenster', '1'); } catch (e) {}
  location.reload();
  setTimeout(() => location.reload(), 1500); // falls js/zurueck.js gerade den Verlauf aufräumt, bricht das erste Neuladen ab
}
const folgen = () => { if (!abgeloest && fremd()) uebernehmen(); };
document.addEventListener('visibilitychange', folgen); addEventListener('focus', folgen);
function loadSave(fallback) {
  let d = null;
  gesehen = saveText();
  try { d = JSON.parse(gesehen); } catch (e) {}
  if (!d && fallback) d = fallback;
  if (isObj(d)) save = cleanSave(d);
}
// Prüft jedes Feld. Falsche Typen und unbekannte IDs fallen auf den Standard zurück, der Rest bleibt erhalten.
// Gilt beim Start und beim Laden einer Spielstand-Datei. So startet das Spiel auch mit beschädigten Daten.
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const numOr = (v, def, min, max) => typeof v === 'number' && isFinite(v) ? clamp(v, min, max) : def;
const intOr = (v, def, min, max) => Math.floor(numOr(v, def, min, max));
function cleanSave(d) {
  const def = defSave(), s = Object.assign({}, def, d);
  const known = (arr, id) => arr.some(x => x.id === id);
  const ids = (v, arr, base) => [...new Set(base.concat(Array.isArray(v) ? v.filter(id => known(arr, id)) : []))];
  const map = (v, fn) => { const o = {}; if (isObj(v)) for (const k in v) { const x = fn(k, v[k]); if (x !== undefined) o[k] = x; } return o; };
  const lvl = (arr, max) => (k, v) => known(arr, k) ? intOr(v, 0, 0, max) : undefined;
  const count = (k, v) => numOr(v, undefined, 0, 1e12);
  const flag = (k, v) => typeof v === 'number' || typeof v === 'boolean' ? v : undefined;
  s.credits = numOr(d.credits, 0, 0, 1e12); s.xp = numOr(d.xp, 0, 0, 1e9);
  for (const k of ['best', 'runs', 'stars', 'starsTot', 'prest', 'misDone', 'maxSec']) s[k] = intOr(d[k], 0, 0, 1e6);
  s.rank = intOr(d.rank, 1, 1, 1e5); s.tut = d.tut ? 1 : 0;
  s.up = map(d.up, lvl(UPS, 999)); s.perk = map(d.perk, lvl(PERKS, 99)); s.sp = Object.assign({ nova: 1 }, map(d.sp, lvl(SPECIALS, SP_MAX)));
  s.haz = map(d.haz, (k, v) => known(HAZ, k) ? !!v : undefined);
  s.stats = map(d.stats, count); s.intel = map(d.intel, count); s.intelSeen = map(d.intelSeen, count);
  s.seen = map(d.seen, flag); s.ach = map(d.ach, (k, v) => !!v); s.achAt = map(d.achAt, (k, v) => typeof v === 'string' && !isNaN(Date.parse(v)) ? v : undefined);
  s.guns = ids(d.guns, GUNS, ['blaster']); s.defs = ids(d.defs, DEF, []); s.parts = ids(d.parts, PARTS, []); s.partsOn = ids(d.partsOn, PARTS, []); s.pilots = ids(d.pilots, PILOTS, ['rekrut']);
  const own = isObj(d.owned) ? d.owned : {};
  s.owned = { shape: ids(own.shape, SHAPES, ['pfeil']), color: ids(own.color, COLORS, ['eis']) };
  for (const [k, arr] of [['equip', SPECIALS], ['gun', GUNS], ['gun2', GUNS], ['def', DEF], ['pilot', PILOTS], ['shape', SHAPES], ['color', COLORS]]) if (!known(arr, s[k])) s[k] = def[k];
  s.mis = (Array.isArray(d.mis) ? d.mis : []).filter(m => isObj(m) && misDef(m.id) && numOr(m.n, 0, 0, 1e9) > 0).slice(0, 3).map(m => ({ id: m.id, n: m.n, prog: numOr(m.prog, 0, 0, m.n), done: !!m.done }));
  const day = isObj(d.daily) ? d.daily : {};
  s.daily = { last: typeof day.last === 'string' ? day.last : '', streak: intOr(day.streak, 0, 0, 1e6) };
  const opt = isObj(d.opt) ? d.opt : {};
  s.opt = Object.assign({}, def.opt);
  for (const k in def.opt) if (typeof opt[k] === typeof def.opt[k]) s.opt[k] = typeof opt[k] === 'number' ? numOr(opt[k], def.opt[k], 0, 1) : opt[k];
  if (opt.lang === 'de' || opt.lang === 'en') s.opt.lang = opt.lang;
  s.run = cleanRun(d.run);
  s.kreide = cleanKreide(d.kreide, s.run);
  return s;
}
// ================= Zwischenstand =================
// save.run hält den laufenden Flug fest: nach jeder Welle, beim Start jeder Welle ab Welle 2 und bei der Zerstörung.
// open: Welle läuft noch, sie beginnt beim Fortsetzen neu. cards: Modulwahl steht noch aus. over: Schiff ist zerstört.
function snapRun(kind) {
  const g = G; if (!g || g.tut || g.banked) return;
  save.run = { wave: g.wave, open: kind !== 'end', cards: kind === 'end' && g.cardsPending > 0, over: kind === 'over',
    credits: g.credits, kills: g.kills, comboMax: g.comboMax, hull: Math.max(0, g.hull), shield: g.shield, gen: g.gen, dr: g.dr, sp: g.sp, rerolls: g.rerolls, crateSec: g.crateSec, capSec: g.capSec, capN: g.capN, kr: g.kr ? 1 : 0,
    mods: Object.assign({}, g.mods), rs: Object.assign({}, g.rs), parts: g.partsOn.slice() };
  persist();
}
// Kreidedimension: raum = nächster Raum der Geschichte, w = beste Wertung je Bild, lauf = Mission mitten im Flug
function cleanKreide(k, run) {
  k = isObj(k) ? k : {}; const R = KR.RAEUME, w = {}, z = {}, l = isObj(k.lauf) && run && !run.over ? k.lauf : null;
  for (const d of R) { const n = isObj(k.w) ? intOr(k.w[d.id], 0, 0, 3) : 0; if (n) w[d.id] = n; const q = isObj(k.z) ? numOr(k.z[d.id], 0, 0, 999) : 0; if (q) z[d.id] = q; }
  const liste = l && Array.isArray(l.liste) ? l.liste.filter(i => Number.isInteger(i) && i >= 0 && i < R.length) : [];
  return { gesehen: k.gesehen ? 1 : 0, raum: intOr(k.raum, 0, 0, KR.STORY), fertig: k.fertig ? 1 : 0, w, z,
    lauf: l && (l.art === 'story' || l.art === 'lohn' || l.art === 'frage' || (l.art === 'besuch' && liste.length)) ? { art: l.art, liste, fehl: intOr(l.fehl, 0, 0, 99), sterne: intOr(l.sterne, 0, 0, 15), neu: l.neu ? 1 : 0, vor: intOr(l.vor, 0, 0, 9), daneben: intOr(l.daneben, 0, 0, 999), an: intOr(l.an, 0, 0, 9), treffer: intOr(l.treffer, 0, 0, 5) } : null };
}
function cleanRun(r) {
  if (!isObj(r) || intOr(r.wave, 0, 0, 1e6) < 1) return null;
  const o = { wave: intOr(r.wave, 1, 1, 1e6), open: !!r.open, cards: !!r.cards, over: !!r.over, crateSec: intOr(r.crateSec, -1, -1, 1e6), capSec: intOr(r.capSec, -1, -1, 1e6), capN: intOr(r.capN, 0, 0, 99), kr: r.kr ? 1 : 0, dr: numOr(r.dr, 0, 0, 1), sp: numOr(r.sp, 0, 0, 100), rerolls: intOr(r.rerolls, 0, 0, 9), mods: {}, rs: {}, parts: [] };
  for (const k of ['credits', 'kills', 'comboMax', 'hull', 'shield', 'gen']) o[k] = numOr(r[k], 0, 0, 1e12);
  if (isObj(r.mods)) for (const k in r.mods) if (Object.hasOwn(MODS, k)) { const n = intOr(r.mods[k], 0, 0, MODS[k].max); if (n) o.mods[k] = n; }
  if (isObj(r.rs)) for (const k in r.rs) o.rs[k] = intOr(r.rs[k], 0, 0, 1e9);
  if (Array.isArray(r.parts)) o.parts = r.parts.filter(id => partOf(id));
  return o;
}
// Baut G aus dem Zwischenstand auf. Die Ausrüstung stammt aus dem Spielstand, sie ändert sich im Flug nicht.
function restoreRun(r) {
  newRun(r.parts);
  const g = G;
  g.wave = r.open && !r.over ? r.wave - 1 : r.wave;
  g.sec = secOf(g.wave); g.mods = Object.assign({}, r.mods);
  g.shMax = g.st.shield * (1 + 0.25 * (g.mods.shield | 0));
  g.hull = r.over ? 0 : clamp(r.hull, 1, g.st.hull); g.shield = Math.min(r.shield, g.shMax); g.gen = Math.min(r.gen, g.genMax); g.dr = Math.min(r.dr, g.dr);
  for (const k of ['credits', 'kills', 'comboMax', 'sp', 'rerolls', 'crateSec', 'capSec', 'capN']) g[k] = r[k];
  g.rs = Object.assign({}, r.rs); g.tut = 0; g.kr = r.kr ? 1 : 0;
  if (r.cards) { g.cardsPending = 0.6; g.between = 1.6; }
  for (const m of save.mis) if (!m.done && misLive(m) >= m.n) g.misNote[m.id] = 1;
}
// ================= Diagnose =================
// TrueGames-Diagnose (createDiag aus truegames-core, OTLP-LogRecords, docs/diagnose.md im Kern-Repo).
// Standardmäßig aus; nur die Person schaltet sie ein. Fehler, Warnungen und Ladezeiten erfasst das
// Modul selbst; das Spiel ergänzt seine Balancing-Daten (Wellen, Credits nach Quelle, Schaden, Auswahl, Käufe).
// Solange sie läuft, sendet das Spiel sie alle 10 s an den Diagnosedienst von TrueGames, aber nur auf der eigenen
// Cloudflare-Origin (Route /api/v1/diag in cloudflare/index-route.js). Sonst: Datei oder TrueGames-App.
const GAME_ID = 'querschlaeger', GAME_VERSION = '0.28.5', DIAG_VER = 'p15';
const DIAG_SEND = /\.workers\.dev$/.test(location.hostname);
const TGD = window.TGDiag ? window.TGDiag.createDiag({ service: GAME_ID, version: GAME_VERSION, endpoint: DIAG_SEND ? '/api/v1/diag' : null }) : null;
try { localStorage.removeItem('querschlaeger.diag'); } catch (e) {} // altes lokales Protokoll (bis p12)
const diagOn = () => !!(TGD && TGD.active);
const r1 = v => Math.round(v * 10) / 10;
// Ein Eintrag je Ereignis; body ist knappes JSON nur mit Zahlen und IDs (keine Namen, kein Freitext)
function dlog(ev, data, level) { if (diagOn()) TGD.log(level || 'INFO', ev, typeof data === 'string' ? data : JSON.stringify(data)); }
function diagInc(k, v) { if (v) dlog('game.income', { k, v }); }
function diagStart() {
  if (!diagOn() || !G) { if (G) G.dg = null; return; }
  const g = G;
  g.dg = { t0: performance.now(), run: {
    v: DIAG_VER, t: new Date().toISOString(), dev: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
    // Nur Werte des Flugs, nichts aus dem Spielstand (Credits, Rekord, Rang, Ausbaustufen)
    cfg: { gun: save.gun, gun2: g.gun2 ? g.gun2.id : '', sp: save.equip + (save.sp[save.equip] | 0),
      pil: save.pilot, def: save.def, parts: save.partsOn.slice(0, partSlots()), haz: HAZ.filter(h => hazOn(h.id)).map(h => h.id), start: Object.assign({}, g.mods), res: g.wave, // res: Welle, nach der ein Zwischenstand fortgesetzt wurde, sonst 0
     
      st: { hull: Math.round(g.st.hull), sh: Math.round(g.shMax), dmg: r1(g.st.dmg), rate: r1(g.st.rate), multi: g.st.multi, bounce: g.st.bounce, pierce: g.st.pierce } },
    waves: [], cards: [], caps: [], ev: [], boss: [], hits: {}, src: {} } };
  diagWaveReset();
}
function diagWaveReset() { const d = G.dg; Object.assign(d, { wt: performance.now(), k0: G.kills, c0: G.credits, hl: 0, sl: 0, fs: 0, fn: 0, fmin: 999, enMax: 0, bMax: 0 }); }
function diagWaveEnd() {
  const g = G, d = g.dg; if (!d || !g.wave) return;
  const w = [g.wave, r1((performance.now() - d.wt) / 1000), g.kills - d.k0, Math.round(g.credits - d.c0), Math.round(d.hl), Math.round(d.sl), d.fn ? Math.round(d.fs / d.fn) : 0, d.fmin === 999 ? 0 : d.fmin, d.enMax, d.bMax, g.fast ? 1 : 0];
  d.run.waves.push(w);
  // [Welle, Sekunden, Abschüsse, Credits, Hüllenschaden, Schildschaden, FPS-Schnitt, FPS-Minimum, max. Gegner, max. Geschosse, Schnellflug]
  dlog('game.wave', w);
  if (w[6]) TGD.metric('perf.fps', w[6], '1/s');
}
function diagFrame(dt, raw) {
  const d = G && G.dg; if (!d || G.dead) return;
  const fps = Math.round(1 / Math.max(raw, 0.001)); d.fs += Math.min(fps, 240); d.fn++; if (fps < d.fmin) d.fmin = fps;
  if (G.en.length > d.enMax) d.enMax = G.en.length; if (G.bullets.length > d.bMax) d.bMax = G.bullets.length;
}
function diagHit(amount, sh, src) { const d = G.dg; if (!d) return; d.hl += amount; d.sl += sh; d.run.hits[src] = r1((d.run.hits[src] || 0) + amount + sh); if (amount > 0) d.last = src; }
// Credits nach Quelle, für das Balancing
function cr(k, v) { G.credits += v; const d = G.dg; if (d) d.run.src[k] = Math.round((d.run.src[k] || 0) + v); }
function diagNote(k, v) { const d = G && G.dg; if (d) d.run[k].push([G.wave, v]); }
function diagEnd() {
  const g = G, d = g && g.dg; if (!d || d.done) return;
  d.done = true; diagWaveEnd();
  d.run.end = { wave: g.wave, dur: Math.round((performance.now() - d.t0) / 1000), kills: g.kills, cr: Math.floor(g.credits), mult: r1(g.crMult || 1), cause: g.dead ? (d.last || '?') : 'abgebrochen',
    mods: Object.assign({}, g.mods), syn: synList(), combo: g.comboMax, trick: g.rs.trick | 0, bank: g.rs.bank | 0, caps: g.rs.caps | 0, xp: g.xpGain | 0, rec: g.wave > g.best0 };
  const r = d.run;
  dlog('game.run', { v: r.v, t: r.t, dev: r.dev, end: r.end, src: r.src, hits: r.hits });
  dlog('game.cfg', r.cfg);
  for (const k of ['cards', 'caps', 'ev', 'boss']) if (r[k].length) dlog('game.' + k, r[k]);
}
function persist() {
  if (abgeloest) return;
  if (fremd()) { uebernehmen(); return; }
  if (typeof writeTrueGamesProgress === 'function') writeTrueGamesProgress();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  gesehen = saveText();
}
const upCost = (u, l) => Math.round(u.base * Math.pow(u.g, l) * (1 - 0.05 * perk('rabatt')));
const spCost = (s, l) => l === 0 ? s.unlock : Math.round(s.base * Math.pow(s.g, l - 1));
