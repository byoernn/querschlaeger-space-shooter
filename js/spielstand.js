'use strict';
// Querschläger: Spielstand laden und speichern, Diagnose nach TrueGames-Standard.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Spielstand =================
const SAVE_KEY = 'querschlaeger.v1';
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const defSave = () => ({ credits: 0, best: 0, runs: 0, up: {}, sp: { nova: 1 }, equip: 'nova', gun: 'blaster', guns: ['blaster'], gun2: '', def: '', defs: [], parts: [], partsOn: [], pilot: 'rekrut', pilots: ['rekrut'], haz: {}, stars: 0, starsTot: 0, prest: 0, perk: {}, shape: 'pfeil', color: 'eis',
  owned: { shape: ['pfeil'], color: ['eis'] }, stats: {}, mis: [], misDone: 0, xp: 0, rank: 1, ach: {}, achAt: {}, daily: { last: '', streak: 0 }, seen: {}, intel: {}, intelSeen: {}, opt: { sound: true, side: 'right', auto: false, aim: 'sling', vib: true, mus: 0.6, sfx: 0.8, shake: !RM } });
let save = defSave();
function loadSave(fallback) {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
  if (!d && fallback) d = fallback;
  if (d && typeof d === 'object') {
    const def = defSave();
    save = Object.assign(def, d, { opt: Object.assign(def.opt, d.opt || {}), owned: Object.assign(def.owned, d.owned || {}), seen: Object.assign({}, d.seen || {}), intel: Object.assign({}, d.intel || {}), haz: Object.assign({}, d.haz || {}), perk: Object.assign({}, d.perk || {}), intelSeen: Object.assign({}, d.intelSeen || {}), sp: Object.assign({ nova: 1 }, d.sp || {}) });
  }
}
// ================= Diagnose =================
// TrueGames-Diagnose (createDiag aus truegames-core, OTLP-LogRecords, docs/diagnose.md im Kern-Repo).
// Standardmäßig aus; nur die Person schaltet sie ein. Fehler, Warnungen und Ladezeiten erfasst das
// Modul selbst; das Spiel ergänzt seine Balancing-Daten (Wellen, Credits nach Quelle, Schaden, Auswahl, Käufe).
// Solange sie läuft, sendet das Spiel sie alle 10 s an den Diagnosedienst von TrueGames, aber nur auf der eigenen
// Cloudflare-Origin (Route /api/v1/diag in cloudflare/index-route.js). Sonst: Datei oder TrueGames-App.
const GAME_ID = 'querschlaeger', GAME_VERSION = '0.20.0', DIAG_VER = 'p14';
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
    v: DIAG_VER, t: new Date().toISOString(), dev: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent.replace(/\s+/g, ' ').slice(0, 160) },
    cfg: { cr: save.credits, best: save.best, runs: save.runs, rank: save.rank, prest: save.prest, up: Object.assign({}, save.up), gun: save.gun, gun2: g.gun2 ? g.gun2.id : '', sp: save.equip + (save.sp[save.equip] | 0),
      pil: save.pilot, def: save.def, parts: save.partsOn.slice(0, partSlots()), haz: HAZ.filter(h => hazOn(h.id)).map(h => h.id), perk: Object.assign({}, save.perk), start: Object.assign({}, g.mods),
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
function persist() { if (typeof writeTrueGamesProgress === 'function') writeTrueGamesProgress(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
const upCost = (u, l) => Math.round(u.base * Math.pow(u.g, l) * (1 - 0.05 * perk('rabatt')));
const spCost = (s, l) => l === 0 ? s.unlock : Math.round(s.base * Math.pow(s.g, l - 1));
