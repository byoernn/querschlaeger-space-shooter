'use strict';
// Querschläger: Hilfsfunktionen, Sprache und alle Datentabellen (Geschütze, Gegner, Module, Sektoren …).
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Hilfsfunktionen =================
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, PI = Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
// Sprache: entschieden in index.html (gespeicherte Wahl, sonst Gerätesprache).
// Alle Spieltexte stehen in lang/de.json und lang/en.json; index.html lädt beide vor den Spieldateien.
const EN = document.documentElement.lang === 'en';
const LANG = window.QS_LANG, CAT = LANG[EN ? 'en' : 'de'];
// Text aus dem Katalog; {name} wird durch vars.name ersetzt. Fehlt ein englischer Text, gilt der deutsche.
const msg = (key, vars) => {
  let s = CAT.text[key] ?? LANG.de.text[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, n) => n in vars ? vars[n] : m);
  return s;
};
const fmtN = n => Math.floor(n).toLocaleString(EN ? 'en-US' : 'de-DE');
const fmtD = (v, d) => EN ? v.toFixed(d) : v.toFixed(d).replace('.', ',');
const pct = v => v + (EN ? '%' : ' %');
const ON = msg('an'), OFF = msg('aus');

// ================= Daten =================
const roman = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || n;
const UPS = [
  { id: 'hull', tab: 'schiff', max: 99, base: 40, g: 1.3, val: l => 100 + 20 * l, fmt: v => v + ' HP' },
  { id: 'shield', tab: 'schiff', max: 99, base: 50, g: 1.3, val: l => 40 + 15 * l, fmt: v => v + ' SP' },
  { id: 'regen', tab: 'schiff', max: 10, base: 60, g: 1.5, val: l => 5 + 2.5 * l, fmt: v => fmtD(v, 1) + ' SP/s' },
  { id: 'engine', tab: 'schiff', max: 10, base: 70, g: 1.5, val: l => 1.4 + 0.2 * l, fmt: v => '×' + fmtD(v, 1) + msg('tempo') },
  { id: 'dmg', tab: 'waffen', max: 99, base: 40, g: 1.28, val: l => 10 * (1 + 0.2 * l), fmt: v => fmtD(v, 1) },
  { id: 'rate', tab: 'waffen', max: 20, base: 60, g: 1.38, val: l => 5 * (1 + 0.1 * l), fmt: v => fmtD(v, 1) + '/s' },
  { id: 'multi', tab: 'waffen', max: 4, base: 400, g: 3.2, val: l => 1 + l, fmt: v => v + '×' },
  { id: 'bounce', tab: 'waffen', max: 5, base: 120, g: 2.1, val: l => 1 + l, fmt: v => v + '×' },
  { id: 'pierce', tab: 'waffen', max: 3, base: 300, g: 2.6, val: l => l, fmt: v => v + '' },
  { id: 'charge', tab: 'spezial', max: 10, base: 80, g: 1.5, val: l => 1 + 0.2 * l, fmt: v => '×' + fmtD(v, 1) },
];
const ICO = {
  nova: '<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/>',
  laser: '<path d="M4 21 L10 3 L16 21 L20 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>',
  aegis: '<path d="M12 2 L20 5 V11 C20 16.5 16.5 20 12 22 C7.5 20 4 16.5 4 11 V5 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.5 12 l2.5 2.5 l4.5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  sats: '<circle cx="12" cy="12" r="3.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9.5" ry="5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="21" cy="12" r="2" fill="currentColor"/><circle cx="3" cy="12" r="2" fill="currentColor"/>',
  swarm: '<path d="M6 20 L6 9 M3 12 L6 8 L9 12 M12 22 L12 6 M9 9 L12 4 L15 9 M18 20 L18 9 M15 12 L18 8 L21 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
const SPECIALS = [
  { id: 'nova', unlock: 0, base: 150, g: 1.9, desc: l => fmtN(novaDmg(l)) + msg('schaden') },
  { id: 'laser', unlock: 400, base: 220, g: 1.9, desc: l => fmtD(laserDur(l), 1) + ' s · ' + fmtN(laserDps(l)) + msg('schaden_s') },
  { id: 'aegis', unlock: 350, base: 180, g: 1.9, desc: l => fmtD(aegisDur(l), 1) + msg('s_schutz') },
  { id: 'sats', unlock: 500, base: 240, g: 1.9, desc: l => satCount(l) + msg('satelliten') + satDur(l) + ' s' },
  { id: 'swarm', unlock: 450, base: 200, g: 1.9, desc: l => swarmN(l) + msg('raketen') + fmtN(swarmDmg(l)) + msg('schaden') },
];
const novaDmg = l => 160 * (1 + 0.45 * (l - 1));
const laserDur = l => 2 + 0.5 * l, laserDps = l => 140 * (1 + 0.35 * (l - 1));
const aegisDur = l => 3.5 + l;
const satCount = l => 2 + Math.floor((l - 1) / 2), satDur = l => 7 + 2 * l;
const swarmN = l => 8 + 3 * (l - 1), swarmDmg = l => 45 * (1 + 0.3 * (l - 1));
const SP_MAX = 5;
// Geschütze: Grundgeschoss und seine Eigenschaften; Upgrades und Module kommen obendrauf
const GUNS = [
  { id: 'blaster', req: 0, cost: 0, dmg: 1, rate: 1, spd: 640, n: 1, spread: 0.085, life: 3.5, con: '' },
  { id: 'lanze', req: 10, cost: 600, dmg: 1.5, rate: 0.6, spd: 950, n: 1, spread: 0.06, life: 2, p: 3, noBounce: true },
  { id: 'streu', req: 15, cost: 900, dmg: 0.55, rate: 0.8, spd: 600, n: 4, spread: 0.2, life: 0.6 },
  { id: 'splitter', req: 20, cost: 1300, dmg: 1.6, rate: 0.55, spd: 480, n: 1, spread: 0.12, life: 3.5, sp: 3, sg: 2 },
  { id: 'moerser', req: 25, cost: 1800, dmg: 2.2, rate: 0.4, spd: 380, n: 1, spread: 0.14, life: 4, ex: 48 },
  { id: 'bumerang', req: 30, cost: 2200, dmg: 1.3, rate: 0.65, spd: 560, n: 1, spread: 0.1, life: 3, p: 1, maxB: 1, boom: 0.7 },
];
GUNS.push({ id: 'minenleger', support: true, req: 35, cost: 1500, dmg: 1.6, rate: 0.9, spd: 330, n: 1, spread: 0, life: 9, ex: 44 });
const gunOf = id => GUNS.find(g => g.id === id) || GUNS[0];
// Defensivplatz: immer nur ein Gegenstand
const DEF = [
  { id: 'gen', cost: 1200, con: '' },
  { id: 'stahl', cost: 1200, dr: 0.3 },
  { id: 'reaktiv', cost: 1900, dr: 0.2, con: '' },
  { id: 'ablativ', cost: 1700, dr: 0.55 },
  { id: 'spiegelp', cost: 2400, dr: 0.15 },
];
const defOf = id => DEF.find(d => d.id === id);
// Schiffsteile: Baupläne von Bossen, jedes gibt eine dauerhafte Modulstufe und vielleicht einen Nachteil
const PARTS = [
  { id: 'zielcomp', mod: 'crit', con: '' },
  { id: 'splitkam', mod: 'split', k: { dmg: 0.9 } },
  { id: 'ricokern', mod: 'ricochet', k: { rate: 0.9 } },
  { id: 'kryo', mod: 'frost', con: '' },
  { id: 'tesla', mod: 'blitz', k: { shield: 0.85 } },
  { id: 'sprengmag', mod: 'explo', k: { rate: 0.9 } },
  { id: 'bergung', mod: 'magnet', con: '' },
  { id: 'nanofab', mod: 'leech', k: { hull: 0.9 } },
  { id: 'suchsys', mod: 'homing', k: { dmg: 0.85 } },
  { id: 'resospule', mod: 'resonanz', con: '' },
];
const partOf = id => PARTS.find(x => x.id === id);
const g2Open = () => (save.best | 0) >= 35 || save.prest > 0;
const partSlots = () => (save.rank >= 8 ? 2 : save.rank >= 4 ? 1 : 0);
// Piloten: freigeschaltet beim ersten Sichten des Gegners, gegen den sie helfen
const PILOTS = [
  { id: 'rekrut', by: null, con: '' },
  { id: 'ass', by: 'spiegel', k: { dmg: 0.9 }, bounce: 1, bankK: 1.5 },
  { id: 'falke', by: 'heiler', k: { hull: 0.85 }, mods: { homing: 1 }, spdK: 1.2 },
  { id: 'spreng', by: 'traeger', k: { rate: 0.85 }, mods: { explo: 1 }, exK: 1.4 },
  { id: 'bollwerk', by: 'minen', k: { dmg: 0.9, shield: 1.35, regen: 1.4 } },
  { id: 'tueftler', by: 'kristall', k: { charge: 0.8 }, mods: { split: 1 }, spAdd: 1 },
];
// Freiwillige Erschwernisse: schwerere Flüge für mehr Credits und EP
const HAZ = [
  { id: 'tempo', k: 0.2 },
  { id: 'panzer', k: 0.25 },
  { id: 'elite', k: 0.25 },
  { id: 'regen', k: 0.2 },
  { id: 'kapsel', k: 0.15 },
  { id: 'glas', k: 0.3 },
];
const hazOn = k => !!(save.haz && save.haz[k]);
const hazMult = () => 1 + HAZ.reduce((a, h) => a + (hazOn(h.id) ? h.k : 0), 0);
// Sternenvorteile, gekauft mit Sternenstaub aus dem Sternensprung
const PERKS = [
  { id: 'credit', max: 10, cost: l => 1 + Math.floor(l / 2) },
  { id: 'xp', max: 5, cost: l => 1 + l },
  { id: 'rabatt', max: 6, cost: l => 2 + l },
  { id: 'motor', max: 5, cost: l => 1 + l },
  { id: 'start', max: 2, cost: l => 4 + 3 * l },
];
const perk = k => (save.perk && save.perk[k]) | 0;
const starGain = () => Math.max(0, Math.floor(((save.best | 0) - 30) / 3));
const pilotOf = id => PILOTS.find(x => x.id === id) || PILOTS[0];

const SHAPES = [
  { id: 'pfeil', cost: 0, eng: [0], ey: 16, pts: [[0,-26],[7,-10],[17,12],[7,9],[4,16],[-4,16],[-7,9],[-17,12],[-7,-10]] },
  { id: 'falke', cost: 300, eng: [-5,5], ey: 18, pts: [[0,-24],[6,-10],[10,-2],[26,8],[26,14],[10,12],[7,18],[-7,18],[-10,12],[-26,14],[-26,8],[-10,-2],[-6,-10]] },
  { id: 'rochen', cost: 600, eng: [0], ey: 19, pts: [[0,-22],[9,-10],[30,8],[24,13],[10,12],[5,19],[-5,19],[-10,12],[-24,13],[-30,8],[-9,-10]] },
  { id: 'kreuzer', cost: 1000, eng: [-4,4], ey: 21, pts: [[0,-30],[7,-20],[8,-6],[20,0],[22,16],[10,16],[8,21],[-8,21],[-10,16],[-22,16],[-20,0],[-8,-6],[-7,-20]] },
  { id: 'phantom', cost: 0, rank: 7, eng: [0], ey: 18, pts: [[0,-30],[10,-6],[28,-14],[18,10],[6,8],[0,18],[-6,8],[-18,10],[-28,-14],[-10,-6]] },
  { id: 'stachel', cost: 1600, eng: [0], ey: 20, pts: [[0,-32],[4,-14],[14,-6],[12,6],[22,20],[6,12],[0,20],[-6,12],[-22,20],[-12,6],[-14,-6],[-4,-14]] },
  { id: 'kreide', cost: 0, kreide: true, eng: [-6,0,6], ey: 13, pts: [[0,-28],[23,20],[0,10],[-23,20]] }, // aus der Kreidedimension
];
const COLORS = [
  { id: 'eis', a: '#3ef0ff', b: '#1a6bff', cost: 0 },
  { id: 'nova', a: '#ff5fb0', b: '#7a1cff', cost: 150 },
  { id: 'sonne', a: '#ffd23f', b: '#ff6a1a', cost: 250 },
  { id: 'gift', a: '#a8ff4f', b: '#0f9e6a', cost: 250 },
  { id: 'chrom', a: '#ffffff', b: '#5d6a8c', cost: 400 },
  { id: 'glut', a: '#ff7a4a', b: '#a1102a', cost: 400 },
  { id: 'aurora', a: '#7dffcf', b: '#6a4dff', cost: 0, rank: 3 },
  { id: 'koenig', a: '#ffe27a', b: '#b03cff', cost: 0, rank: 10 },
];

const ET = {
  jaeger:   { r: 11, hp: 12,  spd: 140, val: 3,  col: '#ff5d73' },
  drohne:   { r: 15, hp: 26,  spd: 62,  val: 4,  col: '#ffb347', shoot: 3.2 },
  panzer:   { r: 24, hp: 120, spd: 30,  val: 12, col: '#b48cff', shoot: 4 },
  waechter: { r: 17, hp: 45,  spd: 48,  val: 9,  col: '#4fd1ff', arc: 0.75 },
  lauerer:  { r: 14, hp: 34,  spd: 18,  val: 10, col: '#7dff9b', shoot: 2.4 },
  spiegel:  { r: 16, hp: 40,  spd: 44,  val: 10, col: '#e0e6ff', refl: true },
  heiler:   { r: 14, hp: 38,  spd: 60,  val: 12, col: '#7dffb0', hover: true },
  traeger:  { r: 28, hp: 230, spd: 30,  val: 24, col: '#ff8a5c', hover: true, plates: true },
  minen:    { r: 16, hp: 60,  spd: 60,  val: 14, col: '#ff5fd8', hover: true },
  kristall: { r: 18, hp: 70,  spd: 50,  val: 8,  col: '#9ff3ff' },
};
// Aufklärungsdatei: Schritt für Schritt durch Begegnungen und Abschüsse
const INTEL = {
  drohne: { s: 1 },
  jaeger: { s: 1 },
  waechter: { s: 1 },
  panzer: { s: 1 },
  lauerer: { s: 1 },
  spiegel: { s: 2 },
  heiler: { s: 3 },
  traeger: { s: 4 },
  minen: { s: 5 },
  kristall: { s: 6 },
  elite: { s: 2 },
};
const ELITE = { schnell: '', panzer: '', gummi: '', explosiv: '', schild: '' };
const intelLv = k => { const v = save.intel[k]; return v === undefined ? 0 : v >= 10 ? 3 : v >= 3 ? 2 : 1; };

// Sektoren: je 10 Wellen, dann beginnt der Kreis von vorn
const SECTORS = [
  { bg: '#050813', star: '#ffffff', amb: 'dust', rock: ['#5a4232', '#8c6a4e'], metal: 0.45, debF: 1, boss: '#ff3d7f',
    neb: [['#4a1a8a', 0.2, 0.25, 0.6], ['#0d4a8a', 0.85, 0.55, 0.55], ['#8a1a4a', 0.3, 0.85, 0.45], ['#123d6b', 0.7, 0.05, 0.4]] },
  { bg: '#0b0518', star: '#ffd6f6', amb: 'storm', rock: ['#4a2a5a', '#9a6ab0'], metal: 0.4, debF: 1, boss: '#ff5fd8',
    neb: [['#a01a9a', 0.25, 0.3, 0.7], ['#5a1aa8', 0.8, 0.6, 0.6], ['#e0408a', 0.5, 0.95, 0.5], ['#2a1a8a', 0.75, 0.1, 0.45]] },
  { bg: '#03111a', star: '#dff8ff', amb: 'snow', rock: null, metal: 0.35, debF: 1.4, boss: '#7ad8ff',
    neb: [['#1a8aa8', 0.2, 0.2, 0.6], ['#0d5a8a', 0.8, 0.5, 0.6], ['#7ad8ff', 0.4, 0.95, 0.4], ['#1a4a6b', 0.8, 0.05, 0.4]] },
  { bg: '#120503', star: '#ffe2c0', amb: 'embers', rock: ['#3a1a10', '#d0602a'], metal: 0.35, debF: 0.8, boss: '#ffb347',
    neb: [['#c8401a', 0.3, 1, 0.8], ['#ff8a1a', 0.75, 0.85, 0.5], ['#8a1a1a', 0.2, 0.3, 0.5], ['#ffb347', 0.6, 1.05, 0.6]] },
  { bg: '#06090a', star: '#d8ffe8', amb: 'wrecks', rock: ['#3a3f44', '#7a8590'], metal: 0.8, debF: 1.6, boss: '#9dff4f',
    neb: [['#2a5a3a', 0.2, 0.3, 0.6], ['#3a3a5a', 0.8, 0.6, 0.6], ['#1a4a2a', 0.5, 0.9, 0.5]] },
  { bg: '#010103', star: '#e8e0ff', amb: 'hole', rock: ['#2a2040', '#6a5a9a'], metal: 0.5, debF: 1, boss: '#b48cff',
    neb: [['#3a0a6a', 0.5, 0.12, 0.7], ['#0a0a3a', 0.5, 0.6, 0.8], ['#6a1a5a', 0.15, 0.9, 0.4]] },
];
const secOf = w => Math.floor((Math.max(1, w) - 1) / 10);
const secDef = i => SECTORS[i % SECTORS.length];
const secName = i => secDef(i).n + (i >= SECTORS.length ? ' ' + roman(Math.floor(i / SECTORS.length) + 1) : '');

// Boni während des Flugs
const RAR = [null, { c: '#5fb4ff' }, { c: '#c45bff' }, { c: '#ffd23f' }];
const BOOSTS = {
  triple: {},
  turbo: {},
  bounce: {},
  boom: {},
  slow: {},
  pierce: {},
};
const INSTANTS = {
  repair: {},
  cash: {},
  cell: {},
};
const MODS = {
  dmg: { max: 5, r: 1 },
  rate: { max: 5, r: 1 },
  leech: { max: 5, r: 1 },
  shield: { max: 3, r: 1 },
  magnet: { max: 3, r: 1 },
  resonanz: { max: 3, r: 2 },
  split: { max: 3, r: 2 },
  ricochet: { max: 3, r: 2 },
  blitz: { max: 3, r: 2 },
  frost: { max: 2, r: 1 },
  explo: { max: 3, r: 2 },
  crit: { max: 4, r: 2 },
  homing: { max: 2, r: 3 },
  // Flugbahnen: ab Sektor 2 (minW)
  drall: { max: 2, r: 2, minW: 11 },
  welle: { max: 2, r: 1, minW: 11 },
  schwung: { max: 3, r: 2, minW: 11 },
};
const BOOST_T = 10;
// Stellwerte für das Balancing. tests/simulation.js kann sie mit --set überschreiben.
const BAL = {
  abw: 1,       // Kleine Schüsse abfangen: 0 nie, 1 nur Querschläger, 2 auch direkte Schüsse
  bonA: 20, bonB: 5, bonK: 0.25, // Budget für Bonus-Credits je Welle: bonA + bonB × Welle; darüber zählt der Anteil bonK
  capMods: 1,   // Modul-Kapseln je Sektor
  bossMod: 0,   // 1: Boss lässt zusätzlich eine Modul-Kapsel fallen
  hpK: 0.09, hpK2: 0.006, // Hülle der Gegner je Welle: 1 + hpK·k + hpK2·k²
  hpL: 1.06,    // Zuschlag von Welle 26 bis 60: Hülle je Welle zusätzlich × hpL
};
// Benannte Synergien: erscheinen, wenn zwei Eigenschaften zusammenkommen
const SYN = [
  ['explo', 'split', ''], ['rico', 'split', ''], ['pierce', 'blitz', ''],
  ['frost', 'explo', ''], ['rico', 'homing', ''], ['split', 'blitz', ''],
  ['rico', 'explo', ''], ['frost', 'blitz', ''], ['pierce', 'split', ''],
  ['drall', 'rico', ''], ['welle', 'split', ''], ['schwung', 'bank', ''], ['boom', 'pierceUp', ''],
];
function traits() {
  const g = G, m = g.mods, gn = g.gun, t = {};
  if (gn.ex || m.explo || g.boost.boom > 0) t.explo = 1;
  if (gn.sp || m.split) t.split = 1;
  if (m.ricochet) t.rico = 1;
  if (m.blitz) t.blitz = 1;
  if (m.frost) t.frost = 1;
  if (m.homing) t.homing = 1;
  if (gn.p || g.st.pierce > 0 || g.boost.pierce > 0) t.pierce = 1;
  if (g.st.pierce > 0 || g.boost.pierce > 0) t.pierceUp = 1;
  if (m.drall) t.drall = 1;
  if (m.welle) t.welle = 1;
  if (m.schwung) t.schwung = 1;
  if (!gn.noBounce && g.st.bounce + (g.pil.bounce | 0) + (g.boost.bounce > 0 ? 3 : 0) >= 3) t.bank = 1;
  if (gn.boom || (g.gun2 && g.gun2.boom)) t.boom = 1;
  return t;
}
const synList = () => { const t = traits(); return SYN.filter(([a, b]) => t[a] && t[b]).map(x => x[2]); };
const EVENTS = {
  frachter: {},
  meteor: {},
  kiste: {},
};
const comboMult = n => 1 + 0.02 * Math.min(n, 25);
