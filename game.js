'use strict';
{
// ================= Hilfsfunktionen =================
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, PI = Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
// Sprache: entschieden in index.html (gespeicherte Wahl, sonst Gerätesprache); englische Texte aus lang-en.js
const EN = document.documentElement.lang === 'en';
const T = (de, en) => EN ? en : de;
const fmtN = n => Math.floor(n).toLocaleString(EN ? 'en-US' : 'de-DE');
const fmtD = (v, d) => EN ? v.toFixed(d) : v.toFixed(d).replace('.', ',');
const pct = v => v + (EN ? '%' : ' %');
const ON = T('An', 'On'), OFF = T('Aus', 'Off');

// ================= Daten =================
const roman = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || n;
const UPS = [
  { id: 'hull', tab: 'schiff', name: 'Hülle', info: 'Strukturpunkte des Rumpfs.', max: 99, base: 40, g: 1.3, val: l => 100 + 20 * l, fmt: v => v + ' HP' },
  { id: 'shield', tab: 'schiff', name: 'Schild', info: 'Energieschild, fängt Treffer vor der Hülle ab.', max: 99, base: 50, g: 1.3, val: l => 40 + 15 * l, fmt: v => v + ' SP' },
  { id: 'regen', tab: 'schiff', name: 'Schild-Regeneration', info: 'Lädt den Schild nach kurzer Trefferpause auf.', max: 10, base: 60, g: 1.5, val: l => 5 + 2.5 * l, fmt: v => fmtD(v, 1) + ' SP/s' },
  { id: 'engine', tab: 'schiff', name: 'Triebwerk', info: 'Schnellflug durch alle Wellen unter deinem Rekord – du bist schneller zurück an der Front.', max: 10, base: 70, g: 1.5, val: l => 1.4 + 0.2 * l, fmt: v => '×' + fmtD(v, 1) + T(' Tempo', ' speed') },
  { id: 'dmg', tab: 'waffen', name: 'Schaden', info: 'Schaden pro Geschoss.', max: 99, base: 40, g: 1.28, val: l => 10 * (1 + 0.2 * l), fmt: v => fmtD(v, 1) },
  { id: 'rate', tab: 'waffen', name: 'Feuerrate', info: 'Schüsse pro Sekunde.', max: 20, base: 60, g: 1.38, val: l => 5 * (1 + 0.1 * l), fmt: v => fmtD(v, 1) + '/s' },
  { id: 'multi', tab: 'waffen', name: 'Mehrfachschuss', info: 'Geschosse pro Salve, im Fächer.', max: 4, base: 400, g: 3.2, val: l => 1 + l, fmt: v => v + '×' },
  { id: 'bounce', tab: 'waffen', name: 'Abpraller', info: 'Wie oft ein Geschoss von den Wänden abprallt.', max: 5, base: 120, g: 2.1, val: l => 1 + l, fmt: v => v + '×' },
  { id: 'pierce', tab: 'waffen', name: 'Durchschlag', info: 'Wie viele Gegner ein Geschoss durchdringt.', max: 3, base: 300, g: 2.6, val: l => l, fmt: v => v + '' },
  { id: 'charge', tab: 'spezial', name: 'Spezial-Aufladung', info: 'Wie schnell sich die Spezialwaffe auflädt.', max: 10, base: 80, g: 1.5, val: l => 1 + 0.2 * l, fmt: v => '×' + fmtD(v, 1) },
];
const ICO = {
  nova: '<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3"/>',
  laser: '<path d="M4 21 L10 3 L16 21 L20 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>',
  aegis: '<path d="M12 2 L20 5 V11 C20 16.5 16.5 20 12 22 C7.5 20 4 16.5 4 11 V5 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.5 12 l2.5 2.5 l4.5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  sats: '<circle cx="12" cy="12" r="3.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9.5" ry="5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="21" cy="12" r="2" fill="currentColor"/><circle cx="3" cy="12" r="2" fill="currentColor"/>',
  swarm: '<path d="M6 20 L6 9 M3 12 L6 8 L9 12 M12 22 L12 6 M9 9 L12 4 L15 9 M18 20 L18 9 M15 12 L18 8 L21 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
const SPECIALS = [
  { id: 'nova', name: 'Nova-Schlag', info: 'Druckwelle über den ganzen Schirm, löscht Feindgeschosse.', unlock: 0, base: 150, g: 1.9, desc: l => fmtN(novaDmg(l)) + T(' Schaden', ' damage') },
  { id: 'laser', name: 'Hyperlaser', info: 'Strahl in Zielrichtung, prallt an den Wänden ab, ignoriert Schilde.', unlock: 400, base: 220, g: 1.9, desc: l => fmtD(laserDur(l), 1) + ' s · ' + fmtN(laserDps(l)) + T(' Schaden/s', ' damage/s') },
  { id: 'aegis', name: 'Super-Schild', info: 'Unverwundbar, Schild voll; Feindgeschosse werden zurückgeworfen.', unlock: 350, base: 180, g: 1.9, desc: l => fmtD(aegisDur(l), 1) + T(' s Schutz', ' s protection') },
  { id: 'sats', name: 'Satelliten', info: 'Begleitschiffe kreisen um dich und feuern selbstständig.', unlock: 500, base: 240, g: 1.9, desc: l => satCount(l) + T(' Satelliten · ', ' satellites · ') + satDur(l) + ' s' },
  { id: 'swarm', name: 'Raketenschwarm', info: 'Zielsuchende Raketen jagen die nächsten Gegner.', unlock: 450, base: 200, g: 1.9, desc: l => swarmN(l) + T(' Raketen · ', ' missiles · ') + fmtN(swarmDmg(l)) + T(' Schaden', ' damage') },
];
const novaDmg = l => 160 * (1 + 0.45 * (l - 1));
const laserDur = l => 2 + 0.5 * l, laserDps = l => 140 * (1 + 0.35 * (l - 1));
const aegisDur = l => 3.5 + l;
const satCount = l => 2 + Math.floor((l - 1) / 2), satDur = l => 7 + 2 * l;
const swarmN = l => 8 + 3 * (l - 1), swarmDmg = l => 45 * (1 + 0.3 * (l - 1));
const SP_MAX = 5;
// Geschütze: Grundgeschoss und seine Eigenschaften; Upgrades und Module kommen obendrauf
const GUNS = [
  { id: 'blaster', name: 'Blaster', info: 'Das Standardgeschütz. Prallt an den Wänden ab.', req: 0, cost: 0, dmg: 1, rate: 1, spd: 640, n: 1, spread: 0.085, life: 3.5, pro: 'Ausgewogen', con: '' },
  { id: 'lanze', name: 'Lanze', info: 'Schneller Laserschuss, der durch Gegner hindurchgeht.', req: 10, cost: 600, dmg: 1.5, rate: 0.6, spd: 950, n: 1, spread: 0.06, life: 2, p: 3, noBounce: true, pro: '+3 Durchschlag, sehr schnell', con: 'Prallt nicht ab, langsamer' },
  { id: 'streu', name: 'Streukanone', info: 'Ein Fächer aus Schrotkugeln – verheerend aus der Nähe.', req: 15, cost: 900, dmg: 0.55, rate: 0.8, spd: 600, n: 4, spread: 0.2, life: 0.6, pro: '4 Kugeln pro Schuss', con: 'Kurze Reichweite' },
  { id: 'splitter', name: 'Splitterwerfer', info: 'Zerplatzt beim Treffer in Splitter, die selbst wieder zerplatzen.', req: 20, cost: 1300, dmg: 1.6, rate: 0.55, spd: 480, n: 1, spread: 0.12, life: 3.5, sp: 3, sg: 2, pro: '3 Splitter, zwei Generationen', con: 'Langsame Geschosse' },
  { id: 'moerser', name: 'Mörser', info: 'Granaten, die beim Treffer explodieren – prallen auch ab.', req: 25, cost: 1800, dmg: 2.2, rate: 0.4, spd: 380, n: 1, spread: 0.14, life: 4, ex: 48, pro: 'Explosion trifft ganze Gruppen', con: 'Sehr langsame Feuerrate' },
  { id: 'bumerang', name: 'Bumerang', info: 'Scheiben fliegen bis zur Reichweite und kehren zum Schiff zurück – auf dem Rückweg treffen sie noch einmal.', req: 30, cost: 2200, dmg: 1.3, rate: 0.65, spd: 560, n: 1, spread: 0.1, life: 3, p: 1, maxB: 1, boom: 0.7, pro: 'Trifft auf Hin- und Rückweg, +1 Durchschlag', con: 'Nur 1 Abpraller' },
];
GUNS.push({ id: 'minenleger', support: true, name: 'Minenleger', info: 'Setzt schwebende Minen vor dein Schiff: Sie fangen Feindgeschosse ab und explodieren bei Gegnern.', req: 35, cost: 1500, dmg: 1.6, rate: 0.9, spd: 330, n: 1, spread: 0, life: 9, ex: 44, pro: 'Aktiver Schutzschirm', con: 'Nur im zweiten Geschützplatz' });
const gunOf = id => GUNS.find(g => g.id === id) || GUNS[0];
// Defensivplatz: immer nur ein Gegenstand
const DEF = [
  { id: 'gen', name: 'Schildgenerator', info: 'Ein zweiter Schildbalken. Lädt nicht im Kampf, aber nach jeder Welle wieder voll.', cost: 1200, pro: '+60 % deines Schilds als Reserve', con: '' },
  { id: 'stahl', name: 'Stahlpanzer', info: 'Dicke Panzerplatten fangen einen Teil jedes Hüllentreffers ab.', cost: 1200, dr: 0.3, pro: '−30 % Hüllenschaden', con: 'Spezialwaffe lädt 15 % langsamer' },
  { id: 'reaktiv', name: 'Reaktivpanzer', info: 'Sprengt bei Hüllentreffern Splitter in alle Richtungen.', cost: 1900, dr: 0.2, pro: '−20 % Hüllenschaden, Splitter-Gegenschlag', con: '' },
  { id: 'ablativ', name: 'Ablativpanzer', info: 'Sehr stark zu Beginn, trägt sich aber mit jedem Treffer ab.', cost: 1700, dr: 0.55, pro: '−55 % Hüllenschaden', con: 'Verliert 5 Punkte pro Treffer' },
  { id: 'spiegelp', name: 'Spiegelpanzer', info: 'Spiegelnde Beschichtung: Manche Feindgeschosse fliegen zurück zum Absender.', cost: 2400, dr: 0.15, pro: '25 % Chance, Geschosse zurückzuwerfen', con: 'Nur −15 % Hüllenschaden' },
];
const defOf = id => DEF.find(d => d.id === id);
// Schiffsteile: Baupläne von Bossen, jedes gibt eine dauerhafte Modulstufe und vielleicht einen Nachteil
const PARTS = [
  { id: 'zielcomp', name: 'Zielcomputer', mod: 'crit', con: '' },
  { id: 'splitkam', name: 'Splitterkammer', mod: 'split', con: '−10 % Schaden', k: { dmg: 0.9 } },
  { id: 'ricokern', name: 'Abprall-Gyroskop', mod: 'ricochet', con: '−10 % Feuerrate', k: { rate: 0.9 } },
  { id: 'kryo', name: 'Kryotank', mod: 'frost', con: '' },
  { id: 'tesla', name: 'Teslaspule', mod: 'blitz', con: '−15 % Schild', k: { shield: 0.85 } },
  { id: 'sprengmag', name: 'Sprengmagazin', mod: 'explo', con: '−10 % Feuerrate', k: { rate: 0.9 } },
  { id: 'bergung', name: 'Bergungsbucht', mod: 'magnet', con: '' },
  { id: 'nanofab', name: 'Nanofabrik', mod: 'leech', con: '−10 % Hülle', k: { hull: 0.9 } },
  { id: 'suchsys', name: 'Zielsuchsystem', mod: 'homing', con: '−15 % Schaden', k: { dmg: 0.85 } },
  { id: 'resospule', name: 'Resonanzspule', mod: 'resonanz', con: '' },
];
const partOf = id => PARTS.find(x => x.id === id);
const g2Open = () => (save.best | 0) >= 35 || save.prest > 0;
const partSlots = () => (save.rank >= 8 ? 2 : save.rank >= 4 ? 1 : 0);
// Piloten: freigeschaltet beim ersten Sichten des Gegners, gegen den sie helfen
const PILOTS = [
  { id: 'rekrut', name: 'Rekrut', by: null, info: 'Solide Grundausbildung, keine Besonderheiten.', pro: 'Ausgewogen', con: '' },
  { id: 'ass', name: 'Querschläger-Ass', by: 'spiegel', info: 'Liebt Bandenschüsse – genau das, was gegen Spiegel hilft.', pro: '+1 Abpraller, +50 % Querschläger-Bonus', con: '−10 % Schaden', k: { dmg: 0.9 }, bounce: 1, bankK: 1.5 },
  { id: 'falke', name: 'Falke', by: 'heiler', info: 'Findet jedes Ziel, auch den Heiler im Hintergrund.', pro: 'Start mit Suchkopf, +20 % Geschosstempo', con: '−15 % Hülle', k: { hull: 0.85 }, mods: { homing: 1 }, spdK: 1.2 },
  { id: 'spreng', name: 'Sprengmeisterin', by: 'traeger', info: 'Panzerplatten? Nicht ihr Problem.', pro: 'Start mit Sprengkopf, +40 % Explosionsradius', con: '−15 % Feuerrate', k: { rate: 0.85 }, mods: { explo: 1 }, exK: 1.4 },
  { id: 'bollwerk', name: 'Bollwerk', by: 'minen', info: 'Hält Minenfelder einfach aus.', pro: '+35 % Schild, +40 % Regeneration', con: '−10 % Schaden', k: { dmg: 0.9, shield: 1.35, regen: 1.4 } },
  { id: 'tueftler', name: 'Tüftler', by: 'kristall', info: 'Bastelt aus jedem Splitter noch einen.', pro: '+1 Splitter, Start mit Splitter', con: 'Spezialwaffe lädt 20 % langsamer', k: { charge: 0.8 }, mods: { split: 1 }, spAdd: 1 },
];
// Freiwillige Erschwernisse: schwerere Flüge für mehr Credits und EP
const HAZ = [
  { id: 'tempo', name: 'Hochgeschwindigkeit', d: 'Gegner fliegen 20 % schneller.', k: 0.2 },
  { id: 'panzer', name: 'Verstärkte Rümpfe', d: 'Gegner haben 30 % mehr Hülle.', k: 0.25 },
  { id: 'elite', name: 'Elite-Staffeln', d: 'Doppelt so viele Elite-Gegner, schon ab Welle 6.', k: 0.25 },
  { id: 'regen', name: 'Schildstörung', d: 'Dein Schild lädt nur 30 % so schnell nach.', k: 0.2 },
  { id: 'kapsel', name: 'Knappe Vorräte', d: 'Halb so viele Bonus-Kapseln.', k: 0.15 },
  { id: 'glas', name: 'Glasrumpf', d: 'Deine Hülle hat 40 % weniger Punkte.', k: 0.3 },
];
const hazOn = k => !!(save.haz && save.haz[k]);
const hazMult = () => 1 + HAZ.reduce((a, h) => a + (hazOn(h.id) ? h.k : 0), 0);
// Sternenvorteile, gekauft mit Sternenstaub aus dem Sternensprung
const PERKS = [
  { id: 'credit', name: 'Handelsabkommen', d: '+10 % Credits je Stufe', max: 10, cost: l => 1 + Math.floor(l / 2) },
  { id: 'xp', name: 'Akademie', d: '+15 % Erfahrung je Stufe', max: 5, cost: l => 1 + l },
  { id: 'rabatt', name: 'Werftvertrag', d: '−5 % Upgrade-Kosten je Stufe', max: 6, cost: l => 2 + l },
  { id: 'motor', name: 'Sprungtriebwerk', d: '+0,3 Schnellflug-Tempo je Stufe', max: 5, cost: l => 1 + l },
  { id: 'start', name: 'Vorratslager', d: '+1 Zufallsmodul zu Beginn jedes Flugs', max: 2, cost: l => 4 + 3 * l },
];
const perk = k => (save.perk && save.perk[k]) | 0;
const starGain = () => Math.max(0, Math.floor(((save.best | 0) - 30) / 3));
const pilotOf = id => PILOTS.find(x => x.id === id) || PILOTS[0];

const SHAPES = [
  { id: 'pfeil', name: 'Pfeil', cost: 0, eng: [0], ey: 16, pts: [[0,-26],[7,-10],[17,12],[7,9],[4,16],[-4,16],[-7,9],[-17,12],[-7,-10]] },
  { id: 'falke', name: 'Falke', cost: 300, eng: [-5,5], ey: 18, pts: [[0,-24],[6,-10],[10,-2],[26,8],[26,14],[10,12],[7,18],[-7,18],[-10,12],[-26,14],[-26,8],[-10,-2],[-6,-10]] },
  { id: 'rochen', name: 'Rochen', cost: 600, eng: [0], ey: 19, pts: [[0,-22],[9,-10],[30,8],[24,13],[10,12],[5,19],[-5,19],[-10,12],[-24,13],[-30,8],[-9,-10]] },
  { id: 'kreuzer', name: 'Kreuzer', cost: 1000, eng: [-4,4], ey: 21, pts: [[0,-30],[7,-20],[8,-6],[20,0],[22,16],[10,16],[8,21],[-8,21],[-10,16],[-22,16],[-20,0],[-8,-6],[-7,-20]] },
  { id: 'phantom', name: 'Phantom', cost: 0, rank: 7, eng: [0], ey: 18, pts: [[0,-30],[10,-6],[28,-14],[18,10],[6,8],[0,18],[-6,8],[-18,10],[-28,-14],[-10,-6]] },
  { id: 'stachel', name: 'Stachel', cost: 1600, eng: [0], ey: 20, pts: [[0,-32],[4,-14],[14,-6],[12,6],[22,20],[6,12],[0,20],[-6,12],[-22,20],[-12,6],[-14,-6],[-4,-14]] },
];
const COLORS = [
  { id: 'eis', name: 'Eis', a: '#3ef0ff', b: '#1a6bff', cost: 0 },
  { id: 'nova', name: 'Nova', a: '#ff5fb0', b: '#7a1cff', cost: 150 },
  { id: 'sonne', name: 'Sonne', a: '#ffd23f', b: '#ff6a1a', cost: 250 },
  { id: 'gift', name: 'Gift', a: '#a8ff4f', b: '#0f9e6a', cost: 250 },
  { id: 'chrom', name: 'Chrom', a: '#ffffff', b: '#5d6a8c', cost: 400 },
  { id: 'glut', name: 'Glut', a: '#ff7a4a', b: '#a1102a', cost: 400 },
  { id: 'aurora', name: 'Aurora', a: '#7dffcf', b: '#6a4dff', cost: 0, rank: 3 },
  { id: 'koenig', name: 'Königlich', a: '#ffe27a', b: '#b03cff', cost: 0, rank: 10 },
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
  drohne: { n: 'Drohne', s: 1, d: 'Langsam. Ab Welle 2 feuert sie gezielte Schüsse.', w: 'Wenig Panzerung – jeder Treffer zählt.', t: 'Die Streukanone räumt Drohnenschwärme ab.' },
  jaeger: { n: 'Jäger', s: 1, d: 'Schnell und wendig, rammt dein Schiff.', w: 'Kaum Hülle – ein Treffer reicht oft.', t: 'Durchschlag trifft ganze Staffeln in einer Linie.' },
  waechter: { n: 'Wächter', s: 1, d: 'Sein Frontschild zeigt immer zu dir.', w: 'Von der Seite und von hinten ungeschützt.', t: 'Abpraller über die Wand – oder Explosionen, die den Schild umgehen.' },
  panzer: { n: 'Panzer', s: 1, d: 'Dicke Hülle, feuert langsame Plasmakugeln.', w: 'Die Kugeln lassen sich abschießen.', t: 'Mörser und Sprengkopf knacken die Hülle.' },
  lauerer: { n: 'Lauerer', s: 1, d: 'Versteckt sich hinter Metalltrümmern.', w: 'Von oben ist er offen.', t: 'Querschläger über die Wand treffen ihn hinter der Deckung.' },
  spiegel: { n: 'Spiegel', s: 2, d: 'Wirft jeden direkten Treffer zurück.', w: 'Nur Geschosse, die schon abgeprallt sind, dringen durch.', t: 'Explosionen und Kettenblitz wirken immer. Die Lanze ist hier schwach.' },
  heiler: { n: 'Heiler', s: 3, d: 'Bleibt im Hintergrund und repariert andere Gegner.', w: 'Wenig Hülle, schießt nicht.', t: 'Zuerst ausschalten! Suchkopf und Querschläger-Kern finden ihn.' },
  traeger: { n: 'Träger', s: 4, d: 'Schweres Mutterschiff, schleust laufend Drohnen aus.', w: 'Panzerplatten stoppen Durchschlag – Explosionen nicht.', t: 'Mörser oder Splitterwerfer. Die Drohnen erwischt der Kettenblitz.' },
  minen: { n: 'Minenleger', s: 5, d: 'Legt Minen, die deine Schüsse abfangen und auf dich zutreiben.', w: 'Minen platzen schon bei einem Treffer.', t: 'Streukanone räumt Minenfelder, Durchschlag schießt hindurch.' },
  kristall: { n: 'Kristall', s: 6, d: 'Zerfällt beim Abschuss in kleinere Kristalle.', w: 'Die Bruchstücke haben wenig Hülle.', t: 'Splitter und Kettenblitz erwischen die Bruchstücke.' },
  elite: { n: 'Elite-Gegner', s: 2, d: 'Stärker, mit einer Zusatzeigenschaft: schnell, gepanzert, Gummihülle, explosiv oder Schild.', w: 'Dreifache Credits und oft eine Kapsel.', t: 'Gummihülle wirft Schüsse zurück – ideal für Abpraller-Builds.' },
};
const ELITE = { schnell: 'Schnell', panzer: 'Gepanzert', gummi: 'Gummihülle', explosiv: 'Explosiv', schild: 'Schild' };
const intelLv = k => { const v = save.intel[k]; return v === undefined ? 0 : v >= 10 ? 3 : v >= 3 ? 2 : 1; };

// Sektoren: je 10 Wellen, dann beginnt der Kreis von vorn
const SECTORS = [
  { n: 'Asteroidengürtel', d: 'Felsbrocken als Deckung – für dich und den Feind.', bg: '#050813', star: '#ffffff', amb: 'dust', rock: ['#5a4232', '#8c6a4e'], metal: 0.45, debF: 1, boss: '#ff3d7f', bn: 'Felsbrecher',
    neb: [['#4a1a8a', 0.2, 0.25, 0.6], ['#0d4a8a', 0.85, 0.55, 0.55], ['#8a1a4a', 0.3, 0.85, 0.45], ['#123d6b', 0.7, 0.05, 0.4]] },
  { n: 'Violetter Nebel', d: 'Elektrische Stürme erhellen das Feld.', bg: '#0b0518', star: '#ffd6f6', amb: 'storm', rock: ['#4a2a5a', '#9a6ab0'], metal: 0.4, debF: 1, boss: '#ff5fd8', bn: 'Nebelhai',
    neb: [['#a01a9a', 0.25, 0.3, 0.7], ['#5a1aa8', 0.8, 0.6, 0.6], ['#e0408a', 0.5, 0.95, 0.5], ['#2a1a8a', 0.75, 0.1, 0.45]] },
  { n: 'Eisring', d: 'Eisbrocken werfen deine Schüsse zurück.', bg: '#03111a', star: '#dff8ff', amb: 'snow', rock: null, metal: 0.35, debF: 1.4, boss: '#7ad8ff', bn: 'Frostkoloss',
    neb: [['#1a8aa8', 0.2, 0.2, 0.6], ['#0d5a8a', 0.8, 0.5, 0.6], ['#7ad8ff', 0.4, 0.95, 0.4], ['#1a4a6b', 0.8, 0.05, 0.4]] },
  { n: 'Sonnenkorona', d: 'Glühende Hitze am Rand eines Sterns.', bg: '#120503', star: '#ffe2c0', amb: 'embers', rock: ['#3a1a10', '#d0602a'], metal: 0.35, debF: 0.8, boss: '#ffb347', bn: 'Sonnenfürst',
    neb: [['#c8401a', 0.3, 1, 0.8], ['#ff8a1a', 0.75, 0.85, 0.5], ['#8a1a1a', 0.2, 0.3, 0.5], ['#ffb347', 0.6, 1.05, 0.6]] },
  { n: 'Wrackfeld', d: 'Überall Metall – ideal für Querschläger.', bg: '#06090a', star: '#d8ffe8', amb: 'wrecks', rock: ['#3a3f44', '#7a8590'], metal: 0.8, debF: 1.6, boss: '#9dff4f', bn: 'Schrottkönig',
    neb: [['#2a5a3a', 0.2, 0.3, 0.6], ['#3a3a5a', 0.8, 0.6, 0.6], ['#1a4a2a', 0.5, 0.9, 0.5]] },
  { n: 'Ereignishorizont', d: 'Am Rand des Schwarzen Lochs.', bg: '#010103', star: '#e8e0ff', amb: 'hole', rock: ['#2a2040', '#6a5a9a'], metal: 0.5, debF: 1, boss: '#b48cff', bn: 'Leerenauge',
    neb: [['#3a0a6a', 0.5, 0.12, 0.7], ['#0a0a3a', 0.5, 0.6, 0.8], ['#6a1a5a', 0.15, 0.9, 0.4]] },
];
const secOf = w => Math.floor((Math.max(1, w) - 1) / 10);
const secDef = i => SECTORS[i % SECTORS.length];
const secName = i => secDef(i).n + (i >= SECTORS.length ? ' ' + roman(Math.floor(i / SECTORS.length) + 1) : '');

// Boni während des Flugs
const RAR = [null, { n: 'Standard', c: '#5fb4ff' }, { n: 'Selten', c: '#c45bff' }, { n: 'Episch', c: '#ffd23f' }];
const BOOSTS = {
  triple: { n: 'Dreifachschuss', d: '+2 Geschosse pro Salve' },
  turbo: { n: 'Turbo-Feuer', d: 'Feuerrate ×1,8' },
  bounce: { n: 'Gummiwände', d: '+3 Abpraller' },
  boom: { n: 'Sprenggeschosse', d: 'Treffer explodieren' },
  slow: { n: 'Zeitlupe', d: 'Gegner halb so schnell' },
  pierce: { n: 'Panzerbrecher', d: '+2 Durchschlag' },
};
const INSTANTS = {
  repair: { n: 'Reparatur', d: '+30 % Hülle' },
  cash: { n: 'Credit-Kiste', d: 'Bonus-Credits' },
  cell: { n: 'Energiezelle', d: '+50 % Spezial-Ladung' },
};
const MODS = {
  dmg: { n: 'Verstärker', d: '+15 % Schaden', max: 5, r: 1 },
  rate: { n: 'Schnelllader', d: '+12 % Feuerrate', max: 5, r: 1 },
  leech: { n: 'Nanoreparatur', d: 'Jeder Abschuss repariert 1,5 Hülle', max: 5, r: 1 },
  shield: { n: 'Schildkondensator', d: '+25 % maximaler Schild', max: 3, r: 1 },
  magnet: { n: 'Bergungsdrohne', d: 'Mehr Kapseln, die langsamer fallen', max: 3, r: 1 },
  resonanz: { n: 'Resonanz', d: 'Querschläger-Kills laden die Spezialwaffe zusätzlich', max: 3, r: 2 },
  split: { n: 'Splitter', d: 'Geschosse zerplatzen beim Treffer in Splitter (+1 je Stufe)', max: 3, r: 2 },
  ricochet: { n: 'Querschläger-Kern', d: 'Geschosse prallen von Gegnern zum nächsten Ziel ab', max: 3, r: 2 },
  blitz: { n: 'Kettenblitz', d: 'Treffer springen als Blitz auf nahe Gegner über', max: 3, r: 2 },
  frost: { n: 'Frostmunition', d: 'Getroffene Gegner werden verlangsamt', max: 2, r: 1 },
  explo: { n: 'Sprengkopf', d: 'Geschosse explodieren beim Treffer', max: 3, r: 2 },
  crit: { n: 'Präzision', d: '10 % Chance auf dreifachen Schaden', max: 4, r: 2 },
  homing: { n: 'Suchkopf', d: 'Geschosse lenken nach dem ersten Abprall ins Ziel, Stufe 2 stärker und weiter', max: 2, r: 3 },
  // Flugbahnen: ab Sektor 2 (minW)
  drall: { n: 'Drall', d: 'Geschosse fliegen einen Bogen zur Mitte – um Schilde herum', max: 2, r: 2, minW: 11 },
  welle: { n: 'Wellenschuss', d: 'Geschosse schlängeln sich und treffen in breiterer Bahn', max: 2, r: 1, minW: 11 },
  schwung: { n: 'Schwung', d: 'Jeder Abprall an der Wand: +15 % Schaden und schneller', max: 3, r: 2, minW: 11 },
};
const BOOST_T = 10;
// Benannte Synergien: erscheinen, wenn zwei Eigenschaften zusammenkommen
const SYN = [
  ['explo', 'split', 'Streubomben'], ['rico', 'split', 'Flipperkaskade'], ['pierce', 'blitz', 'Blitzspeer'],
  ['frost', 'explo', 'Frostbomben'], ['rico', 'homing', 'Jagdgeschosse'], ['split', 'blitz', 'Funkenregen'],
  ['rico', 'explo', 'Pingpong-Granaten'], ['frost', 'blitz', 'Eissturm'], ['pierce', 'split', 'Schrapnell'],
  ['drall', 'rico', 'Effet'], ['welle', 'split', 'Funkenteppich'], ['schwung', 'bank', 'Flipperkönig'], ['boom', 'pierceUp', 'Sense'],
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
  frachter: { n: 'Schatzfrachter', d: 'Schieß ihn ab, bevor er entkommt!', first: 'Ein Frachter voller Credits! Er flieht nach ein paar Sekunden – schieß ihn vorher ab.' },
  meteor: { n: 'Meteorschauer', d: 'Brocken bringen Credits, Metall lenkt Schüsse um.', first: 'Zerschieß die Brocken für Credits. Metallbrocken lenken deine Schüsse um – nutze sie!' },
  kiste: { n: 'Versorgungskiste', d: 'Aufschießen – darin wartet ein Modul deiner Wahl.', first: 'Schieß die Kiste auf, bevor sie vorbeitreibt – du darfst dir ein Modul aussuchen.' },
};
const comboMult = n => 1 + 0.02 * Math.min(n, 25);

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

// ================= Ton =================
let AC = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); musicStart(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.connect(AC.destination);
    sfxBus = AC.createGain(); sfxBus.connect(master);
    musBus = AC.createGain(); musBus.connect(master);
    applyVol(); musicStart();
  } catch (e) { AC = null; }
}
function applyVol() {
  if (!AC) return;
  const o = save.opt;
  master.gain.value = o.sound ? 0.4 : 0;
  sfxBus.gain.value = o.sfx;
  musBus.gain.value = o.mus * 0.55;
}
// Münzklang: zwei helle Töne, die höher werden, wenn Münzen schnell nacheinander kommen
let coinN = 0, coinLast = 0;
function coin() {
  if (!AC || !save.opt.sound || AC.state !== 'running') return;
  const now = performance.now(); if (now - coinLast < 45) return;
  coinN = now - coinLast < 380 ? Math.min(coinN + 1, 12) : 0; coinLast = now;
  const k = Math.pow(2, coinN / 12), t = AC.currentTime;
  note(sfxBus, 988 * k, t, 0.075, 'square', 0.055, 0);
  note(sfxBus, 1319 * k, t + 0.075, 0.32, 'square', 0.055, 0);
  note(sfxBus, 2638 * k, t + 0.075, 0.25, 'sine', 0.03, 0);
}
function note(bus, f, t, dur, type, vol, att, cut) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (cut) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); fl.connect(g); } else o.connect(g);
  g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
// ---- Musik zur Laufzeit: ein Thema je Sektor, ruhig im Hangar, Schlagzeug im Flug, mehr Antrieb bei Bossen
const SCALE = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harm: [0, 2, 3, 5, 7, 8, 11] };
const MUSIC = [
  { root: 45, sc: 'minor', bpm: 108, prog: [0, 5, 3, 4], arp: [0, 2, 4, 2, 7, 4, 2, 4], lead: 'square' },
  { root: 43, sc: 'dorian', bpm: 114, prog: [0, 3, 6, 4], arp: [0, 4, 2, 7, 4, 9, 7, 4], lead: 'sawtooth' },
  { root: 50, sc: 'lydian', bpm: 100, prog: [0, 1, 4, 3], arp: [0, 4, 7, 9, 7, 4, 2, 4], lead: 'triangle' },
  { root: 41, sc: 'phryg', bpm: 124, prog: [0, 1, 0, 6], arp: [0, 1, 4, 7, 4, 1, 0, 7], lead: 'sawtooth' },
  { root: 47, sc: 'harm', bpm: 118, prog: [0, 5, 6, 4], arp: [0, 2, 4, 6, 4, 2, 7, 4], lead: 'square' },
  { root: 40, sc: 'minor', bpm: 92, prog: [0, 6, 5, 4], arp: [0, 7, 2, 9, 7, 4, 11, 7], lead: 'sine' },
];
const midiF = m => 440 * Math.pow(2, (m - 69) / 12);
function deg(root, sc, d) { const L = sc.length, o = Math.floor(d / L); return root + 12 * o + sc[((d % L) + L) % L]; }
const MU = { t: 0, step: 0, timer: null };
function musicStart() {
  if (!AC || MU.timer) return;
  MU.t = AC.currentTime + 0.1; MU.step = 0;
  MU.timer = setInterval(musTick, 30);
}
function musTick() {
  if (!AC || AC.state !== 'running' || !save.opt.sound || save.opt.mus <= 0) { if (AC) MU.t = AC.currentTime + 0.05; return; }
  if (MU.t < AC.currentTime - 0.3) MU.t = AC.currentTime + 0.05;
  const playing = (state === 'play' || state === 'cards') && G && !G.dead;
  const si = playing || state === 'pause' ? (G ? G.sec : 0) : secOf(save.best);
  const m = MUSIC[si % MUSIC.length], lvl = state === 'play' && G && !G.dead ? (G.boss ? 2 : 1) : 0;
  const sd = 60 / m.bpm / 4 / (lvl && G.fast ? 1.15 : 1);
  while (MU.t < AC.currentTime + 0.15) { playStep(m, MU.step, lvl, MU.t, sd); MU.t += sd; MU.step++; }
}
function playStep(m, step, lvl, t, sd) {
  const sc = SCALE[m.sc], s = step % 16, ch = m.prog[Math.floor(step / 16) % m.prog.length];
  if (s === 0) for (const d of [0, 2, 4]) note(musBus, midiF(deg(m.root + 12, sc, ch + d)), t, sd * 16, 'triangle', 0.022, sd * 4, 1200);
  const bassHits = lvl ? [0, 3, 6, 8, 11, 14] : [0, 8];
  if (bassHits.includes(s)) note(musBus, midiF(deg(m.root, sc, ch)), t, sd * 2.2, 'square', lvl ? 0.07 : 0.045, 0.005, 500);
  const arpEvery = lvl === 2 ? 1 : 2;
  if (s % arpEvery === 0 && (lvl || s % 4 === 0)) note(musBus, midiF(deg(m.root + 24, sc, ch + m.arp[(s / arpEvery | 0) % 8])), t, sd * 1.6, m.lead, lvl ? 0.03 : 0.02, 0.004, lvl ? 2600 : 1400);
  if (!lvl) return;
  if (s % (lvl === 2 ? 4 : 8) === 0) drum(t, 'kick');
  if (s % 4 === 2) drum(t, 'hat');
  if (lvl === 2 && (s === 4 || s === 12)) drum(t, 'snare');
}
function drum(t, k) {
  if (k === 'kick') {
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.14);
    g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(musBus); o.start(t); o.stop(t + 0.2); return;
  }
  if (!noiseBuf) noise(0.001, 0.0001, 100);
  const sN = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  sN.buffer = noiseBuf; f.type = k === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = k === 'hat' ? 7000 : 1800;
  const v = k === 'hat' ? 0.05 : 0.14, d = k === 'hat' ? 0.05 : 0.16;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  sN.connect(f); f.connect(g); g.connect(musBus); sN.start(t, Math.random() * 0.5); sN.stop(t + d);
}
function tone(f1, f2, dur, type, vol) {
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq) {
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 1.2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(60, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur);
}
const lastS = {}, GAP = { trick: 120, shoot: 75, hit: 45, boing: 60, block: 60, boom: 45 };
function sfx(n) {
  if (!AC || !save.opt.sound || AC.state !== 'running') return;
  const now = performance.now(); if (lastS[n] && now - lastS[n] < (GAP[n] || 0)) return; lastS[n] = now;
  try {
    switch (n) {
      case 'shoot': tone(900, 420, 0.06, 'square', 0.035); break;
      case 'hit': tone(320, 120, 0.05, 'triangle', 0.1); break;
      case 'boing': tone(1100, 1900, 0.05, 'sine', 0.06); break;
      case 'block': tone(1700, 900, 0.07, 'sine', 0.08); break;
      case 'boom': noise(0.35, 0.3, 1400); break;
      case 'big': noise(1.3, 0.5, 1000); tone(130, 30, 1, 'sawtooth', 0.18); break;
      case 'hurt': tone(220, 60, 0.22, 'sawtooth', 0.18); break;
      case 'special': tone(180, 1500, 0.5, 'sawtooth', 0.12); noise(0.6, 0.25, 3000); break;
      case 'buy': tone(660, 1320, 0.12, 'triangle', 0.14); break;
      case 'wave': tone(440, 880, 0.25, 'triangle', 0.1); break;
      case 'charged': tone(990, 1980, 0.2, 'sine', 0.1); break;
      case 'trick': { const t = AC.currentTime; [784, 988, 1175, 1568].forEach((f, i) => note(sfxBus, f, t + i * 0.055, 0.14, 'square', 0.04)); break; }
      case 'pickup': tone(520, 1560, 0.15, 'triangle', 0.12); setTimeout(() => AC && tone(1040, 2080, 0.12, 'sine', 0.08), 70); break;
    }
  } catch (e) {}
}
const VIB = { tick: 12, hull: 45, special: [30, 30, 70], boss: [80, 50, 180], death: [200, 80, 350], record: [40, 60, 40, 60, 120], pick: [15, 40, 25], heart: [35, 110, 45] };
function buzz(k) { if (!save.opt.vib) return; try { navigator.vibrate && navigator.vibrate(VIB[k] || k); } catch (e) {} }

// ================= Zeichenfläche =================
const cv = $('cv'); let ctx = cv.getContext('2d');
let W = 400, H = 700, S = 1, DPR = 1, OX = 0, VW = 0, VH = 0, SB = 0, ST = 0;
let stars = [], neb = null;
const ship = { x: 200, y: 600 };
function resize() {
  VW = innerWidth; VH = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2);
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
function makeNebula() { nebCache = {}; }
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
function newRun() {
  const st = stats();
  G = { st, hull: st.hull, shield: st.shield, shieldDelay: 0, wave: 0, queue: [], spawnT: 0, between: 1.4,
    kills: 0, credits: 0, sp: 0, spId: save.equip, spLv: Math.max(1, save.sp[save.equip] | 0), spActive: 0, spDur: 1, spReadyNotified: false,
    aim: -PI / 2, firing: false, aimed: false, fireT: 0,
    bullets: [], eb: [], en: [], deb: [], parts: [], fx: [], rings: [], missiles: [], sats: [], nova: null,
    t: 0, shake: 0, hitFlash: 0, debrisT: 6, best0: save.best, sec: 0, mods: {}, boost: {}, caps: [], tut: save.tut ? 0 : 1, tutT: 0, rerolls: 1 + (save.rank >= 5 ? 1 : 0), rs: {}, misNote: {}, shMax: st.shield, cardsPending: 0, ef: null, fast: false, waveTotal: 1, touch: null, boss: null, gun: gunOf(save.gun), zaps: [], syn: [], combo: 0, comboT: 0, comboMax: 0, call: null, evQ: null, meteorT: 0, crateSec: -1, dead: false, deadT: 0, wallFlash: [] };
  const g = G, pil = pilotOf(save.pilot), d = defOf(save.def);
  g.pil = pil; g.def = d || null; g.gun2 = save.gun2 && g2Open() && save.guns.includes(save.gun2) && save.gun2 !== save.gun ? gunOf(save.gun2) : null;
  const ks = [pil.k || {}];
  for (const id of save.partsOn.slice(0, partSlots())) { const pt = partOf(id); if (pt) { ks.push(pt.k || {}); g.mods[pt.mod] = Math.min(MODS[pt.mod].max, (g.mods[pt.mod] | 0) + 1); } }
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
function hpMult() { const k = G.wave - 1; return (1 + 0.09 * k + 0.0032 * k * k) * (hazOn('panzer') ? 1.3 : 1); }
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
  setTimeout(() => { if (G && state === 'play') { banner(T('Neu: ', 'New: ') + it.n, it.d + T(' · Aufklärungsdatei ergänzt', ' · Intel file updated'), 3.6); buzz('pick'); } }, 300);
  const pl = PILOTS.find(x => x.by === k);
  if (pl && !save.pilots.includes(pl.id)) {
    save.pilots.push(pl.id); persist();
    setTimeout(() => { if (G && state === 'play') { toast(T('Neuer Pilot: ', 'New pilot: ') + pl.name, pl.pro + T(' – im Hangar unter Ausrüstung', ' – in the hangar under Loadout'), '#7dffb0', PILOTS.map(x => x.name)); sfx('trick'); buzz('record'); } }, 4200);
  }
}
function mkDebris(x, y, r, metal, vy, ice) {
  const pts = [], k = ice ? 10 : metal ? 7 : 9;
  for (let i = 0; i < k; i++) { const a = i / k * TAU; const rr = r * (ice ? (i % 2 ? 0.55 : rnd(0.95, 1.2)) : metal ? rnd(0.8, 1.1) : rnd(0.75, 1.1)); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return { x, y, r, metal: metal || !!ice, ice: !!ice, vy, hp: metal || ice ? Infinity : 40 * hpMult(), rot: rnd(0, TAU), vr: rnd(-0.6, 0.6) * (metal ? 0.3 : 1), pts, flash: 0, cols: secDef(G.sec).rock };
}
function startWave() {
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
  const fastTxt = G.fast ? T('Schnellflug ×', 'Fast flight ×') + fmtD(G.st.engine, 1) + T(' · Rekord: Welle ', ' · Best: wave ') + G.best0 : '';
  const NEW = EN ? { 3: 'New: Fighters – fast and agile.', 4: 'Fighters now fly in zigzags.', 6: 'New: Wardens – their front shield faces you. Hit them off the walls!', 8: 'New: Tanks – they fire plasma orbs. Shoot them down!', 9: 'New: Lurkers – hiding behind wreckage.', 11: 'New: bubble shields that recharge.' }
    : { 3: 'Neu: Jäger – schnell und wendig.', 4: 'Jäger fliegen jetzt im Zickzack.', 6: 'Neu: Wächter – ihr Frontschild zeigt zu dir. Triff sie über die Wände!', 8: 'Neu: Panzer – feuern Plasmakugeln. Schieß sie ab!', 9: 'Neu: Lauerer – versteckt hinter Trümmern.', 11: 'Neu: Blasenschilde, die sich aufladen.' };
  if (newSec) {
    const first = ns > (save.maxSec | 0);
    let sub = secDef(ns).d;
    if (first) { save.maxSec = ns; const bonus = 60 * (ns + 1); cr('sektor', bonus); sub = T('Neuer Sektor entdeckt! +', 'New sector discovered! +') + bonus + ' Credits'; buzz('record'); persist(); }
    banner(T('Sektor ', 'Sector ') + (ns + 1) + ' · ' + secName(ns), fastTxt && !first ? fastTxt : sub, first ? 3.8 : G.fast ? 1.8 : 3);
  }
  else if (n === G.best0 + 1 && G.best0 > 0) { const ng = GUNS.find(x => x.req === n - 1 && x.req > 0); banner(T('Neuer Rekord!', 'New best!'), ng ? T('Neues Geschütz im Hangar: ', 'New gun in the hangar: ') + ng.name + '!' : T('Welle ' + n + ' – so weit warst du noch nie.', 'Wave ' + n + ' – you have never been this far.'), 3); buzz('record'); }
  else if (n === 1 && save.runs > 0) banner(T('Welle 1', 'Wave 1'), T('Viel Glück, Pilot!', 'Good luck, pilot!'), 1.8);
  else if (n === 1) banner(T('Welle 1', 'Wave 1'), save.opt.aim === 'sling' ? T('Daumen unter das Schiff halten: Es feuert in die Gegenrichtung. Nutze die Wände für Querschläger!', 'Hold your thumb below the ship: it fires the opposite way. Use the walls for ricochets!') : T('Finger aufs Feld halten: Das Schiff feuert dorthin. Nutze die Wände für Querschläger!', 'Hold your finger on the field: the ship fires there. Use the walls for ricochets!'), 5);
  else if (n % 5 === 0) banner(T('Welle ', 'Wave ') + n + (n === 5 ? ' · Mini-Boss' : n % 10 === 0 ? T(' · Sektorboss', ' · Sector Boss') : ' · Boss'), fastTxt || (n % 10 === 0 ? T('Drei Phasen. Der goldene Schwachpunkt sitzt hinten – nur über die Wände erreichbar!', 'Three phases. The golden weak point is at the back – reachable only off the walls!') : T('Sein Frontschild dreht sich – triff ihn über die Wände.', 'Its front shield rotates – hit it off the walls.')), n % 10 === 0 ? 3.4 : 2.6);
  else banner(T('Welle ', 'Wave ') + n, fastTxt || (!G.fast && NEW[n]) || '', G.fast ? 1.6 : NEW[n] ? 3.5 : 2.6);
  sfx('wave');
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
    t: 0, ph: 0, arc: 0.85, shoot: 0, fire: 0, atk: 2.5, phase: 0, bub: 0, bubM: 0, bubT: 0, flash: 0 };
  if (G.wave % 10 === 0) { e.sector = G.sec % SECTORS.length; e.pn = 1; e.inv = 0; e.hp = e.mhp = e.mhp * 1.25; }
  G.en.push(e); G.boss = e; e.born = performance.now();
  $('bossName').textContent = no === 1 ? T('Kanonenboot', 'Gunboat') : secDef(G.sec).bn + (e.sector !== undefined ? ' · Phase 1/3' : ''); $('bossbar').hidden = false;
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
function floatText(x, y, txt, col) { G.fx.push({ x, y, txt, col, t: 1.3 }); }
const banEl = $('banner');
function banner(t, s, dur) {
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
function callout(txt, sub, col) { G.call = { txt, sub: sub || '', col, t: 1.4 }; }
function coins(n, gap) { for (let i = 0; i < n; i++) setTimeout(coin, i * (gap || 70)); }
function kill(e, src) {
  if (e.dead) return;
  e.dead = true;
  const g = G;
  if (e.ev) { eventKill(e); return; }
  // Combo: Abschüsse kurz nacheinander erhöhen einen Credit-Multiplikator
  g.combo++; g.comboT = 2.6; if (g.combo > g.comboMax) g.comboMax = g.combo;
  if (g.combo >= 10 && g.combo % 10 === 0) { callout(T('Kette ', 'Combo ') + g.combo, 'Credits ×' + fmtD(comboMult(g.combo), 2), '#ffd23f'); sfx('trick'); buzz('pick'); }
  let bonus = 0, trick = null, bankB = 0;
  // Explosionen und Kettenblitz (indirekt) geben keinen Querschläger- oder Trickbonus; ein Abprall bringt weniger als ein echter Bandenschuss
  if (src && src.bn > 0 && !indirect) {
    bonus = Math.ceil(e.val * (src.bn === 1 ? 0.3 : 0.5 * Math.min(src.bn, 4)) * (g.pil.bankK || 1)); bankB = bonus;
    if (src.bn >= 3) trick = T('Billardmeister', 'Billiard Master'); else if (src.bn === 2) trick = T('Doppelbande', 'Double Bank');
    else { floatText(e.x, e.y - e.r - 8, T('Querschläger +', 'Ricochet +') + bonus, '#ffd23f'); buzz('tick'); coin(); }
  }
  if (src && !indirect) {
    src.kc = (src.kc | 0) + 1;
    if (src.kc >= 2) { bonus += e.val * Math.min(src.kc - 1, 2); trick = src.kc === 2 ? T('Doppeltreffer', 'Double Hit') : src.kc === 3 ? T('Dreifachtreffer', 'Triple Hit') : T('Kettenreaktion ×', 'Chain Reaction ×') + src.kc; }
  }
  if (trick) {
    if (!src.tricked) { src.tricked = 1; track('trick'); }
    callout(trick, '+' + bonus + ' Credits', '#ffd23f'); floatText(e.x, e.y - e.r - 8, '+' + bonus, '#ffd23f');
    sfx('trick'); buzz('pick'); coins(3);
  }
  { const tot = Math.round((e.val + bonus) * comboMult(g.combo)), bb = bankB || 0;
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
  if (e.boss) { dropCap(e.x - 20, e.y, 'mod'); dropCap(e.x + 20, e.y); blueprint(e); }
  else if (Math.random() < (0.05 + 0.03 * (G.mods.magnet | 0)) * (hazOn('kapsel') ? 0.5 : 1)) dropCap(e.x, e.y);
  explode(e.x, e.y, e.r, e.col);
  if (e.boss) {
    for (let i = 0; i < 6; i++) setTimeout(() => G && explode(e.x + rnd(-50, 50), e.y + rnd(-40, 40), 30, i % 2 ? '#ffd23f' : '#ff3d7f'), i * 120);
    G.boss = null; $('bossbar').hidden = true; diagNote('boss', Math.round((performance.now() - (e.born || 0)) / 100) / 10);
    floatText(e.x, e.y, '+' + e.val, '#ffd23f');
    sfx('big'); G.shake = 22; buzz('boss');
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
  setTimeout(() => { if (G) { toast(T('Bauplan: ', 'Blueprint: ') + pt.name, MODS[pt.mod].n + T(' als festes Schiffsteil', ' as a permanent ship part'), '#3ef0ff', PARTS.map(x => x.name)); sfx('trick'); buzz('record'); } }, 1400);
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
  if (amount > 0) { G.hull -= amount; G.hitFlash = 0.35; buzz('hull'); sfx('hurt'); if (G.combo >= 5) floatText(ship.x, ship.y - 40, T('Kette gerissen', 'Combo broken'), '#ff9a9a'); G.combo = 0; }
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
    floatText(e.x, e.y - 20, '+' + e.loot, '#ffd23f'); callout(T('Schatz geborgen!', 'Treasure secured!'), '+' + e.loot + ' Credits', '#ffd23f');
    coins(8, 60); buzz('record'); dropCap(e.x, e.y);
  } else {
    callout(T('Versorgung!', 'Supplies!'), T('Wähle ein Modul', 'Choose a module'), '#7dff9b'); buzz('record'); sfx('pickup');
    if (pickMods(1).length) g.cardsPending = 0.5; else { cr('event', 40); floatText(e.x, e.y, '+40', '#ffd23f'); coins(4); }
  }
}

// ================= Einführung =================
const TUT = [
  null,
  () => save.opt.aim === 'sling' ? T('Halte den Daumen unter dein Schiff – es feuert in die Gegenrichtung.', 'Hold your thumb below your ship – it fires the opposite way.') : T('Halte den Finger aufs Spielfeld – dein Schiff feuert dorthin.', 'Hold your finger on the field – your ship fires there.'),
  () => T('Ziehe zur Seite. Die Linie zeigt die Flugbahn – mit Abprallern an der Wand.', 'Drag sideways. The line shows the flight path – including bounces off the wall.'),
  () => T('Der Schild des Wächters zeigt zu dir. Triff ihn über die Wand!', 'The Warden’s shield faces you. Hit it off the wall!'),
  () => T('Bonus-Kapsel! Schieß sie an, um sie einzusammeln.', 'Bonus capsule! Shoot it to collect it.'),
  () => T('Spezialwaffe geladen: Tippe kurz auf dein Schiff oder den runden Knopf.', 'Special weapon charged: tap your ship or the round button.'),
  () => T('Bereit? Los geht’s – Welle 1!', 'Ready? Here we go – wave 1!'),
];
function tutShow() {
  const g = G; $('tut').hidden = !g.tut;
  if (!g.tut) return;
  $('tutT').textContent = TUT[g.tut]();
  $('tutDots').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i < g.tut ? 'ok' : i === g.tut ? 'now' : ''}"></i>`).join('');
}
function tutNext() {
  const g = G; g.tut++; g.tutT = 0; sfx('charged'); buzz('tick');
  if (g.tut === 3) { const e = mkEnemy('waechter', W / 2, Math.max(120, ship.y - 270)); e.spd = 0; e.shoot = 0; e.amp = 0; e.hp = e.mhp = 30; e.bub = e.bubM = 0; e.train = true; g.en.push(e); g.tutE = e; }
  if (g.tut === 4) { g.caps.push({ x: W / 2, y: 110, cls: 'boost', r: 12, vy: 24, t: 0, ph: 0 }); g.tutCaps = g.rs.caps | 0; }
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
    case 4: if ((g.rs.caps | 0) > g.tutCaps) tutNext(); else if (!g.caps.length) g.caps.push({ x: W / 2, y: 110, cls: 'boost', r: 12, vy: 24, t: 0, ph: 0 }); break;
    case 5: if (g.spActive > 0) tutNext(); else g.sp = 100; break;
    case 6: if (g.tutT > 2) tutEnd(); break;
  }
}
$('tutSkip').addEventListener('click', e => { e.stopPropagation(); if (G && G.tut) tutEnd(); });

// ================= Kapseln und Module =================
function dropCap(x, y, cls) {
  if (!cls) { const r = Math.random(); cls = r < 0.6 ? 'boost' : r < 0.85 ? 'inst' : 'mod'; }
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
    if (!k) { cr('kapsel', 20); name = INSTANTS.cash.n; desc = T('Alle Module voll · +20 Credits', 'All modules maxed · +20 credits'); col = '#ffd23f'; names = [name]; }
    else { addMod(k); name = MODS[k].n + ' ' + roman(g.mods[k]); desc = MODS[k].d; col = RAR[MODS[k].r].c; names = Object.values(MODS).map(x => x.n); }
  }
  particles(c.x, c.y, 18, col, 180, 0.6, 3); g.rings.push({ x: c.x, y: c.y, r: 6, max: 44, t: 0, col });
  sfx('pickup'); buzz('pick'); track('caps');
  toast(name, desc, col, names); diagNote('caps', name);
}
let toastTimer = null, rollTimer = null;
function toast(name, desc, col, names) {
  const el = $('toast'), t = $('toastT'), d = $('toastD');
  clearInterval(rollTimer); clearTimeout(toastTimer);
  el.style.setProperty('--c', col); el.hidden = false; el.classList.remove('land'); d.textContent = '';
  let i = 0;
  rollTimer = setInterval(() => {
    t.textContent = names[Math.random() * names.length | 0];
    if (++i > 7) { clearInterval(rollTimer); t.textContent = name; d.textContent = desc; void el.offsetWidth; el.classList.add('land'); }
  }, 55);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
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
    return `<button class="mcard" data-k="${k}" style="--c:${rr.c};--i:${i}"><span class="rar">${rr.n}</span><b>${m.n}</b><span class="lvl">${l ? T('Stufe ', 'Level ') + l + ' → ' + (l + 1) : T('Neu', 'New')} · max ${m.max}</span><p>${m.d}</p></button>`;
  }).join('');
  $('reroll').hidden = G.rerolls <= 0;
  $('reroll').textContent = T('Neu würfeln (', 'Reroll (') + G.rerolls + ')';
}
$('cardRow').addEventListener('click', e => {
  const b = e.target.closest('.mcard'); if (!b || state !== 'cards') return;
  addMod(b.dataset.k); sfx('buy'); buzz('pick'); diagNote('cards', cardOpts.join('/') + '>' + b.dataset.k);
  show('cards', false); state = 'play';
  const m = MODS[b.dataset.k];
  toast(m.n + ' ' + roman(G.mods[b.dataset.k]), m.d, RAR[m.r].c, [m.n]);
});
$('reroll').addEventListener('click', () => { if (G.rerolls <= 0) return; G.rerolls--; cardOpts = pickMods(3); renderCards(); sfx('boing'); });
function buildHtml() {
  const k = Object.keys(G.mods);
  const head = (G.pil.id !== 'rekrut' ? `<span class="chip" style="--c:#7dffb0">${G.pil.name}</span>` : '') + `<span class="chip" style="--c:#3ef0ff">${G.gun.name}${G.gun2 ? ' + ' + G.gun2.name : ''}</span>` + (G.def ? `<span class="chip" style="--c:#e0e6ff">${G.def.name}</span>` : '') + synList().map(n => `<span class="chip" style="--c:#c45bff">${T('Synergie', 'Synergy')}: ${n}</span>`).join('');
  if (!k.length) return head + '<span class="none">' + T('Noch keine Module', 'No modules yet') + '</span>';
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

// ================= Aktualisieren =================
function update(dt) {
  const g = G, st = g.st;
  g.t += dt;
  for (const k in g.boost) if (g.boost[k] > 0) { g.boost[k] -= dt; if (g.boost[k] <= 0) delete g.boost[k]; }
  g.ef = eff(); g.ef2 = g.gun2 ? eff(g.gun2, true) : null;
  const edt = g.boost.slow > 0 ? dt * 0.5 : dt;
  if (g.cardsPending > 0 && !g.dead) { g.cardsPending -= dt; if (g.cardsPending <= 0) { showCards(); return; } }
  // Kapseln
  for (const c of g.caps) {
    c.t += dt; c.y += c.vy * dt; c.x += Math.sin(c.t * 2 + c.ph) * 18 * dt;
    if (c.y > ship.y + 40) c.dead = true;
  }
  g.caps = g.caps.filter(c => !c.dead);
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 40);
  if (g.comboT > 0) { g.comboT -= dt; if (g.comboT <= 0) g.combo = 0; }
  if (g.call) { g.call.t -= dt; if (g.call.t <= 0) g.call = null; }
  if (g.hitFlash > 0) g.hitFlash -= dt;

  if (g.dead) {
    g.deadT += dt;
    if (Math.random() < 0.3 && g.deadT < 1) explode(ship.x + rnd(-20, 20), ship.y + rnd(-20, 20), 16, Math.random() < 0.5 ? '#ffd23f' : '#ff5d73');
    if (g.deadT > 1.6 && state === 'play') showOver();
  } else {
    if (g.shieldDelay > 0) g.shieldDelay -= dt; else g.shield = Math.min(g.shMax, g.shield + st.regen * dt);
    if (g.spActive <= 0 && g.sp < 100) addCharge(dt * 1.0);
    if (g.hull < g.st.hull * 0.25) { g.hbT = (g.hbT || 0) - dt; if (g.hbT <= 0) { g.hbT = 1.3; buzz('heart'); } }
  }

  // Wellen
  if (g.tut) tutUpdate(dt);
  if (!g.dead && !g.tut) {
    if (g.evQ && g.between <= 0) { g.evQ.t -= dt; if (g.evQ.t <= 0) { startEvent(g.evQ.type); g.evQ = null; } }
    if (g.meteorT > 0) {
      g.meteorT -= dt; g.metT -= dt;
      if (g.metT <= 0) {
        g.metT = rnd(0.2, 0.34);
        const metal = Math.random() < 0.3, r = rnd(11, 19), d = mkDebris(rnd(r + 10, W - r - 10), -r - 10, r, metal, rnd(95, 145), false);
        d.vx = rnd(-40, 40); d.met = !metal; if (!metal) d.hp = 16 * hpMult(); g.deb.push(d);
      }
    }
    if (g.between > 0) { g.between -= dt; if (g.between <= 0) startWave(); }
    else if (g.queue.length) {
      g.spawnT -= dt;
      if (g.spawnT <= 0) { const s = g.queue.shift(); spawn(s.type); g.spawnT = g.queue.length ? g.queue[0].d : 0; }
    } else if (!g.en.length) {
      g.evQ = null;
      if (g.genMax && g.gen < g.genMax) { g.gen = g.genMax; floatText(ship.x, ship.y - 40, T('Generator voll', 'Generator full'), '#c45bff'); }
      const bonus = 5 * g.wave; cr('welle', bonus); for (let i = 0; i < 4; i++) setTimeout(coin, 300 + i * 80);
      banner(T('Welle ' + g.wave + ' geschafft', 'Wave ' + g.wave + ' cleared'), '+' + bonus + T(' Credits Bonus', ' bonus credits'), 2.2);
      g.between = g.fast ? 0.9 : 2.4;
      if (g.wave % 5 === 0 || g.wave === 2) { g.cardsPending = 1.1; g.between = Math.max(g.between, 1.6); }
    }
    g.debrisT -= dt;
    if (g.debrisT <= 0) {
      const sd = secDef(g.sec);
      g.debrisT = rnd(4, 9) / (1 + g.wave * 0.03) / sd.debF;
      if (g.wave >= 2) { const metal = Math.random() < sd.metal, r = rnd(13, 26); g.deb.push(mkDebris(rnd(r + 10, W - r - 10), -r - 10, r, metal, rnd(22, 40), !metal && !sd.rock)); }
    }
  }

  // Feuern
  if (!g.dead && (g.firing || (save.opt.auto && g.aimed))) {
    g.fireT -= dt;
    let guard = 0;
    while (g.fireT <= 0 && guard++ < 4) { g.fireT += 1 / g.ef.rate; fire(); }
    if (g.ef2) { g.fireT2 -= dt; let g2 = 0; while (g.fireT2 <= 0 && g2++ < 3) { g.fireT2 += 1 / g.ef2.rate; fire2(); } }
  } else { g.fireT = Math.max(0, g.fireT - dt); g.fireT2 = Math.max(0, g.fireT2 - dt); }

  // Zeitgeber der Spezialwaffen
  if (g.spActive > 0) {
    g.spActive -= dt;
    if (g.spId === 'laser' && !g.dead) {
      const pts = rayPath(g.aim, 4, 0);
      for (const e of g.en) {
        if (e.dead) continue;
        for (let i = 1; i < pts.length; i++) if (segDist(e.x, e.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < e.r + 10) { hurtEnemy(e, g.laserDps * dt, null, true); if (Math.random() < 0.4) particles(e.x, e.y, 1, '#ffffff', 120, 0.3, 2); break; }
      }
      for (const b of g.eb) for (let i = 1; i < pts.length; i++) if (segDist(b.x, b.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < 12) { b.dead = true; break; }
      for (const d of g.deb) if (!d.metal) for (let i = 1; i < pts.length; i++) if (segDist(d.x, d.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < d.r + 8) { breakRock(d); break; }
    }
    if (g.spActive <= 0) { g.sats = []; }
  }
  // Nova
  if (g.nova) {
    const nv = g.nova; nv.r += 720 * dt;
    for (const e of g.en) if (!e.dead && !nv.hit.has(e) && Math.hypot(e.x - ship.x, e.y - ship.y) < nv.r + e.r) { nv.hit.add(e); hurtEnemy(e, nv.dmg, null, true); particles(e.x, e.y, 8, '#3ef0ff', 150, 0.5, 2.5); }
    for (const b of g.eb) if (Math.hypot(b.x - ship.x, b.y - ship.y) < nv.r) b.dead = true;
    for (const d of g.deb) if (!d.metal && Math.hypot(d.x - ship.x, d.y - ship.y) < nv.r) breakRock(d);
    if (nv.r > Math.hypot(W, H) * 1.1) g.nova = null;
  }
  // Satelliten
  for (const s of g.sats) {
    s.a += dt * 2.2; s.x = ship.x + Math.cos(s.a) * 48; s.y = ship.y - 4 + Math.sin(s.a) * 30;
    s.cd -= dt;
    if (s.cd <= 0) {
      const e = nearestEnemy(s.x, s.y);
      if (e) { const a = Math.atan2(e.y - s.y, e.x - s.x); g.bullets.push(mkBullet(s.x, s.y, a, { vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, dmg: g.ef.dmg * 0.9 / g.gun.dmg, b: 1, p: 0, eb: 0, sp: 0, ex: 0, life: 2.5, sat: true, kind: 'blaster', cv: 0, wa: 0, bt: 0 })); s.cd = 0.22; }
      else s.cd = 0.1;
    }
  }
  // Raketen
  for (const m of g.missiles) {
    if (m.delay > 0) { m.delay -= dt; m.x = ship.x; m.y = ship.y; continue; }
    m.life -= dt; if (m.life <= 0) { m.dead = true; continue; }
    if (!m.tgt || m.tgt.dead) m.tgt = nearestEnemy(m.x, m.y);
    const sp = 420;
    if (m.tgt) {
      const want = Math.atan2(m.tgt.y - m.y, m.tgt.x - m.x), cur = Math.atan2(m.vy, m.vx);
      const na = cur + clamp(angDiff(want, cur), -7 * dt, 7 * dt);
      m.vx = Math.cos(na) * sp; m.vy = Math.sin(na) * sp;
    }
    m.x += m.vx * dt; m.y += m.vy * dt;
    if (Math.random() < 0.7) g.parts.push({ x: m.x, y: m.y, vx: rnd(-20, 20), vy: rnd(-20, 20), life: 0.35, max: 0.35, col: '#ffb347', s: 2.2 });
    if (m.tgt && Math.hypot(m.tgt.x - m.x, m.tgt.y - m.y) < m.tgt.r + 6) { hurtEnemy(m.tgt, m.dmg, null, false); m.dead = true; explode(m.x, m.y, 8, '#ffb347'); sfx('hit'); }
    if (m.y < -60 || m.y > H + 60 || m.x < -60 || m.x > W + 60) m.dead = true;
  }

  // Geschosse des Schiffs
  for (const b of g.bullets) {
    if (b.mine) { b.stopT -= dt; if (b.stopT <= 0) { b.vx *= Math.pow(0.02, dt); b.vy *= Math.pow(0.02, dt); } }
    if (b.cv) { const q = b.cv * dt, cq = Math.cos(q), sq = Math.sin(q), vx = b.vx; b.vx = vx * cq - b.vy * sq; b.vy = vx * sq + b.vy * cq; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.wa) { b.wt += dt; const sp = Math.hypot(b.vx, b.vy) || 1, off = b.wa * 13 * Math.cos(b.wt * 13) * dt; b.x -= b.vy / sp * off; b.y += b.vx / sp * off; }
    if (b.bt > 0) { b.bt -= dt; if (b.bt <= 0) { b.ret = true; b.last = null; } }
    if (b.ret) {
      // Bumerang: zurück zum Schiff lenken und unterwegs noch einmal treffen
      const cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy), na = cur + clamp(angDiff(Math.atan2(ship.y - b.y, ship.x - b.x), cur), -9 * dt, 9 * dt);
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; b.life = Math.max(b.life, 0.3);
      if ((b.x - ship.x) ** 2 + (b.y - ship.y) ** 2 < 22 * 22) { b.dead = true; continue; }
    }
    if (b.x < 3 && b.vx < 0) { if (b.b > 0) { b.vx = -b.vx; b.x = 3; onWall(b); wallHit(0, b.y, b); } else if (b.x < -10) b.dead = true; }
    if (b.x > W - 3 && b.vx > 0) { if (b.b > 0) { b.vx = -b.vx; b.x = W - 3; onWall(b); wallHit(W, b.y, b); } else if (b.x > W + 10) b.dead = true; }
    if (b.y < -40 || b.y > H + 30 || b.life <= 0) b.dead = true;
    if (b.dead) continue;
    if (g.mods.homing && b.bn > 0 && !b.sat) {
      let best = null; const hr = 230 + 90 * (g.mods.homing - 1); let bd = hr * hr;
      for (const e of g.en) { if (e.dead) continue; const d = (e.x - b.x) ** 2 + (e.y - b.y) ** 2; if (d < bd) { bd = d; best = e; } }
      if (best) { const cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); const na = cur + clamp(angDiff(Math.atan2(best.y - b.y, best.x - b.x), cur), -3 * g.mods.homing * dt, 3 * g.mods.homing * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    }
    for (const c of g.caps) {
      if (!c.dead && (b.x - c.x) ** 2 + (b.y - c.y) ** 2 < (c.r + 4) ** 2) collect(c);
    }
    for (const o of g.eb) {
      if (!o.orb || o.dead) continue;
      if ((b.x - o.x) ** 2 + (b.y - o.y) ** 2 < (o.r + 3) ** 2) {
        o.dead = true; particles(o.x, o.y, 12, '#ff8adf', 150, 0.45, 2.6); G.rings.push({ x: o.x, y: o.y, r: 3, max: 26, t: 0, col: '#ff8adf' });
        addCharge(1.5); cr('kugel', 1); sfx('hit'); track('orbs');
        if (b.p > 0) b.p--; else b.dead = true;
        break;
      }
    }
    if (b.dead) continue;
    for (const d of g.deb) {
      if (d.dead) continue;
      const dx = b.x - d.x, dy = b.y - d.y;
      if (dx * dx + dy * dy < (d.r + 3) ** 2) {
        if (d.metal) { reflect(b, d.x, d.y, d.r + 3.5); b.bn++; b.last = null; particles(b.x, b.y, 4, '#cfd8ff', 120, 0.25, 2); sfx('block'); }
        else { d.hp -= b.dmg; d.flash = 0.06; b.dead = true; particles(b.x, b.y, 4, '#c9a27a', 90, 0.35, 2); if (d.hp <= 0) breakRock(d); }
        break;
      }
    }
    if (b.dead) continue;
    for (const e of g.en) {
      if (e.dead || e === b.last) continue;
      const dx = b.x - e.x, dy = b.y - e.y, d2 = dx * dx + dy * dy, sr = e.r + 9;
      if (e.arc && d2 < sr * sr && Math.abs(angDiff(Math.atan2(dy, dx), facing(e))) < e.arc) {
        reflect(b, e.x, e.y, sr + 1); b.bn++; b.last = null;
        particles(b.x, b.y, 5, '#7ff6ff', 140, 0.3, 2); sfx('block');
        break;
      }
      if (d2 < (e.r + 3) ** 2 && e.refl && b.bn === 0 && !b.frag) {
        reflect(b, e.x, e.y, e.r + 4); b.bn++; b.last = e;
        particles(b.x, b.y, 6, '#ffffff', 150, 0.3, 2); sfx('block');
        break;
      }
      if (d2 < (e.r + 3) ** 2) {
        let dm = b.dmg * (1 + 0.25 * Math.min(b.bn, 4));
        if (e.boss && Math.abs(angDiff(Math.atan2(dy, dx), facing(e) + PI)) < 0.75) {
          dm *= 2.5; particles(b.x, b.y, 8, '#ffd23f', 160, 0.35, 2.5);
          if (!e.wpT || g.t - e.wpT > 0.6) { e.wpT = g.t; floatText(b.x, b.y - 10, T('Schwachpunkt!', 'Weak point!'), '#ffd23f'); track('weak'); }
        }
        if (g.mods.crit && Math.random() < 0.1 * g.mods.crit) { dm *= 3; floatText(e.x, e.y - e.r, T('Krit!', 'Crit!'), '#ff8adf'); }
        particles(b.x, b.y, 3, b.bn ? '#ffd23f' : '#ffffff', 110, 0.25, 2);
        if (g.mods.frost) e.slowT = 1 + 0.6 * g.mods.frost;
        if (b.ex) blast(b.x, b.y, b.ex * (b.gen ? 0.7 : 1), dm * b.exF, e, b);
        if (g.mods.blitz && Math.random() < 0.12 + 0.1 * g.mods.blitz) zap(e, dm * 0.5, b);
        hurtEnemy(e, dm, b, false); sfx('hit');
        if (b.sp > 0 && b.gen < b.sg) splitB(b, e);
        if (e.gummi && !e.dead) { reflect(b, e.x, e.y, e.r + 4); b.bn++; b.last = e; break; }
        if (e.plates && !e.dead) b.p = 0;
        if (b.p > 0) { b.p--; b.last = e; }
        else if (!(b.eb > 0 && ricochet(b, e))) b.dead = true;
        break;
      }
    }
  }

  // Gegner
  for (const e of g.en) {
    if (e.dead) continue;
    if (e.slowT > 0) e.slowT -= dt;
    const ed = e.slowT > 0 ? edt * 0.55 : edt;
    e.t += ed; if (e.flash > 0) e.flash -= ed;
    if (e.bubM) { if (e.bubT > 0) e.bubT -= ed; else e.bub = Math.min(e.bubM, e.bub + e.bubM * 0.2 * ed); }
    switch (e.type) {
      case 'jaeger': e.y += e.spd * ed; if (e.zig) e.x += Math.sin(e.t * 3.5 + e.ph) * 110 * e.amp * ed; break;
      case 'drohne': e.y += e.spd * ed; e.x += Math.sin(e.t * 1.2 + e.ph) * 45 * e.amp * ed; break;
      case 'waechter': e.y += e.spd * ed; e.x += Math.sin(e.t * 0.8 + e.ph) * 35 * e.amp * ed; break;
      case 'boss': eshotSrc = 'boss' + (e.sector !== undefined ? 'S' + e.sector : ''); bossUpdate(e, ed); eshotSrc = ''; break;
      case 'spiegel': e.y += e.spd * ed; e.x += Math.sin(e.t * 0.9 + e.ph) * 40 * e.amp * ed; break;
      case 'kristall': e.y += e.spd * ed; if (e.kx) { e.x += e.kx * ed; e.kx *= 0.97; } e.x += Math.sin(e.t * 1.1 + e.ph) * 25 * ed; break;
      case 'heiler': case 'traeger': case 'minen':
        if (e.y < e.hy) e.y += e.spd * ed;
        else {
          e.x += e.hv * (e.type === 'minen' ? 55 : 28) * ed;
          if (e.x < e.r + 8 || e.x > W - e.r - 8) e.hv = -e.hv;
          e.act -= ed;
          if (e.act <= 0 && !g.dead) {
            if (e.type === 'heiler') {
              e.act = 2.6; let n = 0;
              for (const o of g.en) if (o !== e && !o.dead && !o.ev && o.hp < o.mhp && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 150 * 150) { o.hp = Math.min(o.mhp, o.hp + o.mhp * 0.25); particles(o.x, o.y, 6, '#7dffb0', 80, 0.5, 2.4); n++; }
              g.rings.push({ x: e.x, y: e.y, r: 10, max: 150, t: 0, col: '#7dffb0' });
            } else if (e.type === 'traeger') {
              e.act = 4.5;
              if (g.en.length < 30) for (const s of [-1, 1]) { const m = mkEnemy('drohne', e.x + s * 22, e.y + 18, true); m.shoot = 0; g.en.push(m); }
              particles(e.x, e.y + 18, 10, '#ff8a5c', 100, 0.4, 2.4);
            } else {
              e.act = 2.2; eshot(e.x, e.y + e.r, PI / 2, 34 + g.wave * 0.4, 18 + g.wave * 1.2, true);
            }
          }
        }
        break;
      case 'frachter':
        e.x += e.dir * e.spd * ed; e.y += Math.sin(e.t * 1.7 + e.ph) * 14 * ed;
        if (e.t > 0.5 && (e.dir > 0 ? e.x > W + 50 : e.x < -50)) { e.dead = true; floatText(W / 2, e.y + 20, T('Entkommen!', 'Escaped!'), '#ff9a9a'); }
        if (Math.random() < 0.5) g.parts.push({ x: e.x - e.dir * 22, y: e.y, vx: -e.dir * 60, vy: rnd(-10, 10), life: 0.4, max: 0.4, col: '#ffb347', s: 2.5 });
        continue;
      case 'lauerer':
        e.age += ed;
        if (e.age > 20) { e.leaving = true; e.y -= 130 * ed; if (e.y < -50) { e.dead = true; continue; } }
        else e.y += e.spd * ed;
        break;
      default: e.y += e.spd * ed;
    }
    e.x = clamp(e.x, e.r + 2, W - e.r - 2);
    if (e.shoot && !g.dead && !e.leaving && e.y > 20 && e.y < ship.y - 170) {
      e.fire -= ed;
      if (e.fire <= 0) {
        e.fire = e.shoot * rnd(0.8, 1.3) / (1 + 0.02 * g.wave + (g.wave >= 8 ? 0.015 * (g.wave - 7) : 0));
        const a = Math.atan2(ship.y - e.y, ship.x - e.x);
        if (e.orbs) eshot(e.x, e.y + e.r * 0.6, a, 85 + g.wave * 1.5, 16 + g.wave * 1.4, true);
        else eshot(e.x, e.y + e.r * 0.6, a, 140 + g.wave * 2.5, 7 + g.wave * 0.6);
      }
    }
    if (!e.boss && e.y > ship.y - 14) {
      e.dead = true;
      if (e.ev) { floatText(e.x, e.y - 20, T('Verpasst', 'Missed'), '#ff9a9a'); continue; }
      explode(e.x, e.y, e.r, e.col); damage(14 + g.wave * 1.2, 'ramm:' + e.type + (e.elite ? '*' : ''));
    }
  }
  if (g.boss) $('bossI').style.width = Math.max(0, g.boss.hp / g.boss.mhp * 100) + '%';

  // Geschosse der Gegner
  const aegis = g.spActive > 0 && g.spId === 'aegis';
  for (const b of g.eb) {
    if (b.dead) continue;
    b.x += b.vx * edt; b.y += b.vy * edt; b.t += edt;
    if (b.x < -20 || b.x > W + 20 || b.y < -40 || b.y > H + 20) { b.dead = true; continue; }
    for (const d of g.deb) if (!d.dead && (b.x - d.x) ** 2 + (b.y - d.y) ** 2 < (d.r + 4) ** 2) { b.dead = true; particles(b.x, b.y, 3, '#ff9a9a', 60, 0.25, 2); break; }
    if (!b.dead) for (const m of g.bullets) if (m.mine && !m.dead && (b.x - m.x) ** 2 + (b.y - m.y) ** 2 < (b.r + 9) ** 2) { b.dead = true; m.dead = true; blast(m.x, m.y, m.ex * 0.7, m.dmg * 0.5, null, m); break; }
    if (b.dead) continue;
    const dd = Math.hypot(b.x - ship.x, b.y - ship.y);
    if (aegis && dd < 40) {
      b.dead = true;
      const t = nearestEnemy(b.x, b.y), a = t ? Math.atan2(t.y - b.y, t.x - b.x) : -PI / 2;
      g.bullets.push(mkBullet(b.x, b.y, a, { vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: g.ef.dmg * 2, b: 2, life: 3, cv: 0, wa: 0, bt: 0 }));
      particles(b.x, b.y, 6, '#ffd23f', 120, 0.3, 2.2); sfx('boing');
    } else if (!g.dead && dd < 17) {
      b.dead = true;
      if (g.def && g.def.id === 'spiegelp' && Math.random() < 0.25) {
        const t = nearestEnemy(b.x, b.y), a = t ? Math.atan2(t.y - b.y, t.x - b.x) : -PI / 2;
        g.bullets.push(mkBullet(b.x, b.y, a, { vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: g.ef.dmg * 1.5, b: 1, life: 3, cv: 0, wa: 0, bt: 0 }));
        particles(b.x, b.y, 8, '#e0e6ff', 140, 0.3, 2.2); sfx('block'); floatText(ship.x, ship.y - 34, T('Gespiegelt', 'Reflected'), '#e0e6ff');
      } else { particles(b.x, b.y, 8, '#ff9a9a', 120, 0.35, 2.2); damage(b.dmg, b.src || (b.orb ? 'kugel' : 'schuss')); }
    }
  }

  // Trümmer
  for (const d of g.deb) {
    if (d.dead) continue;
    d.y += d.vy * dt; d.rot += d.vr * dt; if (d.flash > 0) d.flash -= dt;
    if (d.vx) { d.x += d.vx * dt; if ((d.x < d.r && d.vx < 0) || (d.x > W - d.r && d.vx > 0)) d.vx = -d.vx; }
    if (d.y > H + 60) d.dead = true;
  }
  // Partikel und Effekte
  for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; p.life -= dt; }
  for (const r of g.rings) r.t += dt;
  for (const f of g.fx) { f.t -= dt; f.y -= 30 * dt; }
  for (const w of g.wallFlash) w.t -= dt;
  for (const z of g.zaps) z.t -= dt;

  // Aufräumen
  g.bullets = g.bullets.filter(b => !b.dead);
  g.eb = g.eb.filter(b => !b.dead);
  g.en = g.en.filter(e => !e.dead);
  g.deb = g.deb.filter(d => !d.dead);
  g.missiles = g.missiles.filter(m => !m.dead);
  g.parts = g.parts.filter(p => p.life > 0);
  g.rings = g.rings.filter(r => r.t < 0.45);
  g.fx = g.fx.filter(f => f.t > 0);
  g.wallFlash = g.wallFlash.filter(w => w.t > 0);
  g.zaps = g.zaps.filter(z => z.t > 0);
}
// ----- Eigenschaften der Geschosse -----
let indirect = 0;
function blast(x, y, R, dm, excl, src) {
  const g = G;
  indirect++;
  for (const o of g.en) if (o !== excl && !o.dead && (o.x - x) ** 2 + (o.y - y) ** 2 < (R + o.r) ** 2) hurtEnemy(o, dm, src, false);
  indirect--;
  for (const d of g.deb) if (!d.dead && !d.metal && (d.x - x) ** 2 + (d.y - y) ** 2 < (R + d.r) ** 2) breakRock(d);
  particles(x, y, Math.min(16, 6 + R / 5), '#ffb347', 90 + R * 2, 0.4, 2.6); g.rings.push({ x, y, r: 4, max: R, t: 0.1, col: '#ffb347' });
  if (R > 40) { sfx('boom'); g.shake = Math.max(g.shake, 3); }
}
function splitB(b, e) {
  const g = G, base = Math.atan2(b.y - e.y, b.x - e.x), n = b.sp;
  for (let i = 0; i < n && g.bullets.length < 320; i++) {
    const a = base + (i - (n - 1) / 2) * 0.75 + rnd(-0.15, 0.15);
    g.bullets.push(Object.assign({}, b, { x: e.x + Math.cos(a) * (e.r + 5), y: e.y + Math.sin(a) * (e.r + 5), vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
      dmg: b.dmg * 0.5, gen: b.gen + 1, life: 1.3, last: e, kc: 0, tricked: 0, frag: true, p: 0, cv: 0, bt: 0, ret: false }));
  }
  particles(e.x, e.y, 6, '#c45bff', 130, 0.3, 2);
}
function ricochet(b, e) {
  let best = null, bd = 270 * 270;
  for (const o of G.en) { if (o === e || o.dead || o.ev) continue; const d = (o.x - b.x) ** 2 + (o.y - b.y) ** 2; if (d < bd) { bd = d; best = o; } }
  if (!best) return false;
  const a = Math.atan2(best.y - b.y, best.x - b.x), sp = Math.hypot(b.vx, b.vy);
  b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.eb--; b.bn++; b.last = e;
  particles(b.x, b.y, 5, '#ffd23f', 120, 0.3, 2); sfx('boing');
  return true;
}
function zap(e, dm, src) {
  const g = G, near = g.en.filter(o => o !== e && !o.dead && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 160 * 160)
    .sort((a, b) => ((a.x - e.x) ** 2 + (a.y - e.y) ** 2) - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2)).slice(0, 2);
  let from = e;
  indirect++;
  for (const o of near) { g.zaps.push({ x1: from.x, y1: from.y, x2: o.x, y2: o.y, t: 0.2 }); hurtEnemy(o, dm, src, false); from = o; }
  indirect--;
}
function checkSyn() {
  const now = synList(), fresh = now.filter(n => !G.syn.includes(n));
  G.syn = now;
  if (fresh.length) setTimeout(() => { if (G) { callout(T('Synergie!', 'Synergy!'), fresh[0], '#c45bff'); sfx('trick'); buzz('record'); track('syn'); } }, 900);
}
function onWall(b) {
  b.b--; b.bn++; b.last = null;
  if (b.cv) b.cv = -b.cv;
  if (b.sw && (b.swn = (b.swn | 0) + 1) <= 4) { b.dmg *= 1 + 0.15 * b.sw; b.vx *= 1.06; b.vy *= 1.06; }
}
function wallHit(x, y, b) {
  sfx('boing');
  if (G.wallFlash.length < 30) G.wallFlash.push({ x, y, t: 0.3 });
  particles(x, y, 3, colorOf().a, 90, 0.3, 2);
}
function bossUpdate(e, dt) {
  if (e.y < 125) { e.y += 55 * dt; return; }
  const sb = e.sector !== undefined;
  if (e.inv > 0) e.inv -= dt;
  if (sb && e.pn < 3 && e.hp < e.mhp * (1 - e.pn / 3)) {
    e.pn++; e.inv = 1.3; G.shake = 16; buzz('boss'); sfx('big');
    banner('Phase ' + e.pn, e.pn === 3 ? T('Letzte Phase – er setzt alles ein!', 'Final phase – it is going all out!') : T('Der Boss wird wütend.', 'The boss is getting angry.'), 1.8);
    $('bossName').textContent = secDef(G.sec).bn + ' · Phase ' + e.pn + '/3';
    for (const s of [-1, 1]) G.en.push(mkEnemy(e.pn === 3 ? 'waechter' : 'jaeger', e.x + s * 60, e.y + 30, true));
    G.rings.push({ x: e.x, y: e.y, r: 10, max: 160, t: 0, col: e.col });
  }
  if (e.dash > 0) {
    e.dash -= dt; e.x += e.dv * 260 * dt;
    if (e.x < e.r + 10 || e.x > W - e.r - 10) { e.dv = -e.dv; e.x = clamp(e.x, e.r + 10, W - e.r - 10); }
    e.dropT = (e.dropT || 0) - dt; if (e.dropT <= 0) { e.dropT = 0.12; eshot(e.x, e.y + e.r, PI / 2, 170 + G.wave, 8 + G.wave * 0.5); }
    e.bx = e.x;
  } else if (e.bx !== undefined) {
    const tx = W / 2 + Math.sin(e.t * 0.45) * (W / 2 - 72); e.x += (tx - e.x) * Math.min(1, dt * 2); if (Math.abs(tx - e.x) < 2) e.bx = undefined;
  } else e.x = W / 2 + Math.sin(e.t * 0.45) * (W / 2 - 72);
  e.atk -= dt * (e.hp < e.mhp * 0.5 ? 1.4 : 1) * (sb ? 1 + 0.25 * (e.pn - 1) : 1);
  if (e.atk <= 0 && !G.dead && !(e.inv > 0)) {
    e.phase = (e.phase + 1) % (sb ? 4 : Math.min(3, e.no + 1)); e.atk = Math.max(1.2, 2.6 - G.wave * 0.012);
    if (sb && e.phase === 3) { bossSig(e); return; }
    const a0 = Math.atan2(ship.y - e.y, ship.x - e.x), sp = 130 + G.wave * 2, dm = 9 + G.wave * 0.6;
    if (e.phase === 0) { for (let i = -2; i <= 2; i++) eshot(e.x, e.y + 30, a0 + i * 0.16, sp * 1.2, dm); if (e.no > 1) for (let i = -1; i <= 1; i += 2) eshot(e.x + i * 30, e.y + 30, a0 + i * 0.3, sp * 0.55, dm * 2, true); }
    else if (e.phase === 1) { const n = 14; for (let i = 0; i < n; i++) eshot(e.x, e.y, i / n * TAU + e.t, sp * 0.8, dm); }
    else for (let i = -1; i <= 1; i += 2) { const m = mkEnemy('jaeger', e.x + i * 44, e.y + 20); G.en.push(m); }
  }
}

// ================= Zeichnen =================
const colorOf = () => COLORS.find(c => c.id === save.color) || COLORS[0];
const shapeOf = id => SHAPES.find(s => s.id === id) || SHAPES[0];
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
function fs(c, fill, stroke, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 2; c.strokeStyle = stroke; c.stroke(); }
function ngon(c, n, r, rot) { const p = []; for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(c, p); }

function drawShip(c, x, y, sc, shId, coId, aim, t) {
  const sh = shapeOf(shId), co = COLORS.find(k => k.id === coId) || COLORS[0];
  c.save(); c.translate(x, y); c.scale(sc, sc);
  c.globalCompositeOperation = 'lighter';
  for (const ex of sh.eng) {
    const fl = 12 + Math.sin(t * 40 + ex) * 3 + Math.random() * 4;
    const gr = c.createLinearGradient(0, sh.ey - 2, 0, sh.ey + fl);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, co.a); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.beginPath(); c.moveTo(ex - 4.5, sh.ey - 2); c.lineTo(ex + 4.5, sh.ey - 2); c.lineTo(ex, sh.ey + fl); c.closePath(); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  const gr = c.createLinearGradient(0, -30, 0, 22);
  gr.addColorStop(0, co.a); gr.addColorStop(1, co.b);
  poly(c, sh.pts); c.fillStyle = gr; c.fill();
  c.lineWidth = 1.4; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineJoin = 'round'; c.stroke();
  // Schattierung der Platten
  c.save(); poly(c, sh.pts); c.clip();
  c.fillStyle = 'rgba(5,8,19,.28)'; c.fillRect(0, -40, 40, 80);
  c.restore();
  // Cockpit
  c.fillStyle = '#0a1026'; c.beginPath(); c.ellipse(0, -14, 3, 5.5, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-0.9, -15.5, 1, 2.4, 0, 0, TAU); c.fill();
  // Geschützturm
  c.translate(0, 5); c.rotate(aim + PI / 2);
  c.fillStyle = '#e6eeff'; c.fillRect(-2.6, -24, 5.2, 20);
  c.fillStyle = co.a; c.fillRect(-2.6, -25, 5.2, 3);
  c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fillStyle = '#0d1430'; c.fill(); c.lineWidth = 2; c.strokeStyle = co.a; c.stroke();
  c.restore();
}

function drawEnemy(e) {
  const c = ctx, r = e.r;
  c.save(); c.translate(e.x, e.y);
  const toShip = Math.atan2(ship.y - e.y, ship.x - e.x);
  switch (e.type) {
    case 'jaeger': {
      c.rotate(e.zig ? Math.cos(e.t * 3.5 + e.ph) * 0.35 : 0);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,93,115,.55)';
      c.beginPath(); c.moveTo(-4, -r * 0.6); c.lineTo(4, -r * 0.6); c.lineTo(0, -r * 0.6 - 10 - Math.random() * 5); c.fill();
      c.globalCompositeOperation = 'source-over';
      poly(c, [[0, r], [-r, -r * 0.6], [-r * 0.35, -r * 0.25], [0, -r * 0.7], [r * 0.35, -r * 0.25], [r, -r * 0.6]]); fs(c, '#3a0d1a', e.col, 2);
      c.fillStyle = '#ffd1d8'; c.beginPath(); c.arc(0, r * 0.15, 2.4, 0, TAU); c.fill();
      break;
    }
    case 'drohne': {
      ngon(c, 6, r, e.t * 0.6); fs(c, '#2b1a05', e.col, 2);
      ngon(c, 6, r * 0.6, -e.t * 0.6); c.strokeStyle = 'rgba(255,179,71,.4)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = e.col; c.beginPath(); c.arc(0, 0, r * 0.36, 0, TAU); c.fill();
      c.fillStyle = '#1a0d00'; c.beginPath(); c.arc(Math.cos(toShip) * 2.5, Math.sin(toShip) * 2.5, r * 0.16, 0, TAU); c.fill();
      break;
    }
    case 'panzer': {
      ngon(c, 8, r, PI / 8); fs(c, '#1d1533', e.col, 2.5);
      ngon(c, 8, r * 0.62, PI / 8); c.strokeStyle = 'rgba(180,140,255,.45)'; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; c.fillStyle = 'rgba(180,140,255,.6)'; c.fillRect(Math.cos(a) * r * 0.8 - 1.5, Math.sin(a) * r * 0.8 - 1.5, 3, 3); }
      c.rotate(toShip - PI / 2); c.fillStyle = '#d9ccff'; c.fillRect(-3, 4, 6, r * 0.9);
      c.beginPath(); c.arc(0, 0, r * 0.35, 0, TAU); c.fillStyle = '#3a2a66'; c.fill(); c.strokeStyle = e.col; c.stroke();
      break;
    }
    case 'waechter': {
      poly(c, [[0, r], [r * 0.85, 0], [0, -r], [-r * 0.85, 0]]); fs(c, '#06263a', e.col, 2);
      c.fillStyle = e.col; c.beginPath(); c.arc(0, 0, r * 0.3 + Math.sin(e.t * 5) * 1, 0, TAU); c.fill();
      break;
    }
    case 'lauerer': {
      c.strokeStyle = e.col; c.lineWidth = 2;
      for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 3; i++) {
        const a = (i - 1) * 0.6 + Math.sin(e.t * 6 + i) * 0.15;
        c.beginPath(); c.moveTo(s * r * 0.6, 0); c.lineTo(s * (r + 7) * Math.cos(a), (r + 4) * Math.sin(a)); c.stroke();
      }
      c.beginPath(); c.arc(0, 0, r, 0, TAU); fs(c, '#0d2a16', e.col, 2);
      c.rotate(toShip - PI / 2); c.fillStyle = '#c9ffd6'; c.fillRect(-2.5, 2, 5, r);
      c.beginPath(); c.arc(0, 0, r * 0.4, 0, TAU); c.fillStyle = e.col; c.fill();
      break;
    }
    case 'spiegel': {
      c.rotate(e.t * 0.5);
      const gr = c.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#8a93b8'); gr.addColorStop(0.55, '#e8ecff'); gr.addColorStop(1, '#4a5275');
      ngon(c, 6, r, 0); fs(c, gr, '#ffffff', 2);
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(e.t * 4)) + ')'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-r * 0.5, -r * 0.5); c.lineTo(r * 0.2, r * 0.3); c.stroke(); c.globalCompositeOperation = 'source-over';
      break;
    }
    case 'heiler': {
      const pr = r + 4 + Math.sin(e.t * 3) * 2;
      c.strokeStyle = 'rgba(125,255,176,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, pr, 0, TAU); c.stroke();
      c.beginPath(); c.arc(0, 0, r, 0, TAU); fs(c, '#0a2a18', e.col, 2);
      c.fillStyle = e.col; c.fillRect(-r * 0.15, -r * 0.55, r * 0.3, r * 1.1); c.fillRect(-r * 0.55, -r * 0.15, r * 1.1, r * 0.3);
      break;
    }
    case 'traeger': {
      c.beginPath(); c.roundRect(-r, -r * 0.7, r * 2, r * 1.4, 8); fs(c, '#2a1208', e.col, 2.5);
      c.fillStyle = '#5a5f6e'; for (const s of [-1, 1]) { c.fillRect(s * r * 0.95 - (s > 0 ? 6 : 0), -r * 0.5, 6, r); }
      c.fillStyle = '#ffb08f'; c.fillRect(-r * 0.4, r * 0.35, r * 0.8, 5);
      c.fillStyle = 'rgba(255,138,92,.5)'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * r * 0.45, -r * 0.15, 3.5, 0, TAU); c.fill(); }
      break;
    }
    case 'minen': {
      c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0, 0, TAU); fs(c, '#2a0826', e.col, 2);
      c.beginPath(); c.ellipse(0, -r * 0.3, r * 0.5, r * 0.35, 0, PI, 0); fs(c, '#4a1046', e.col, 1.5);
      for (let i = 0; i < 4; i++) { c.fillStyle = (Math.floor(e.t * 4) % 4 === i) ? '#fff' : e.col; c.beginPath(); c.arc((i - 1.5) * r * 0.45, r * 0.15, 2, 0, TAU); c.fill(); }
      break;
    }
    case 'kristall': {
      c.rotate(e.t * 0.8 + e.ph);
      const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, rr = i % 2 ? r * 0.6 : r; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      poly(c, p); c.globalCompositeOperation = 'lighter'; fs(c, 'rgba(120,230,255,.3)', e.col, 2); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); for (const [x, y] of p) { c.moveTo(0, 0); c.lineTo(x, y); } c.stroke();
      break;
    }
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
      const p = [];
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = i % 2 ? r * 0.82 : r; p.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.8]); }
      poly(c, p); fs(c, '#2a0716', e.col, 3);
      c.save(); c.rotate(e.t * 0.6);
      for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.fillStyle = 'rgba(255,61,127,.35)'; c.fillRect(r * 0.42, -5, r * 0.3, 10); }
      c.restore();
      for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#ffd1e0'; c.fillRect(s * r * 0.62 - 4, r * 0.3, 8, 22); }
      if (e.sector !== undefined) {
        const n = 6 + e.sector; c.fillStyle = e.col;
        for (let i = 0; i < n; i++) { const a = -PI / 2 + (i - (n - 1) / 2) * 0.22; c.beginPath(); c.moveTo(Math.cos(a - 0.07) * r * 0.95, Math.sin(a - 0.07) * r * 0.78); c.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.1); c.lineTo(Math.cos(a + 0.07) * r * 0.95, Math.sin(a + 0.07) * r * 0.78); c.fill(); }
      }
      if (e.inv > 0) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,' + (0.4 + 0.4 * Math.sin(e.t * 30)) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r * 1.2, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over'; }
      const pr = r * 0.32 + Math.sin(e.t * 4) * 2;
      const gr = c.createRadialGradient(0, 0, 2, 0, 0, pr);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#ff3d7f');
      c.fillStyle = gr; c.beginPath(); c.arc(0, 0, pr, 0, TAU); c.fill();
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
  if (e.plates) { c.fillStyle = '#9aa3b8'; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; c.fillRect(e.x + Math.cos(a) * (r + 1) - 3, e.y + Math.sin(a) * (r + 1) - 3, 6, 6); } }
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
    if (g.wave <= 2) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.3 * pul) + ')'; c.font = '600 13px "Chakra Petch", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(T('Daumen hier', 'Thumb here'), ship.x, Math.min(zy + 22, H - 12)); }
  }
  if (!g.dead && g.firing) {
    const pts = rayPath(g.aim, g.ef.bounce, Math.min(1000, g.ef.range), g.ef.cv ? g.ef.cv * (g.aim < -PI / 2 ? 1 : -1) / g.ef.spd : 0);
    c.setLineDash([5, 8]); c.lineDashOffset = -g.t * 60;
    c.strokeStyle = co.a + '88'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
    c.setLineDash([]);
    c.fillStyle = co.a;
    for (const i of pts.marks || pts.map((_, j) => j).slice(1, -1)) { c.beginPath(); c.arc(pts[i][0], pts[i][1], 4, 0, TAU); c.fill(); }
    if (sling && g.touch) {
      const tx = g.touch.x, ty = g.touch.y;
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(ship.x, ship.y + 4); c.stroke();
      c.strokeStyle = co.a + 'aa'; c.lineWidth = 2.5; c.beginPath(); c.arc(tx, ty, 20, 0, TAU); c.stroke();
      c.fillStyle = co.a + '33'; c.fill();
    }
  }

  for (const d of g.deb) drawDebris(d);
  for (const cp of g.caps) drawCap(cp);
  for (const e of g.en) drawEnemy(e);

  c.globalCompositeOperation = 'lighter';
  // Geschosse der Gegner
  for (const b of g.eb) {
    if (b.orb) {
      const pr = b.r + Math.sin(b.t * 10) * 1.5;
      c.fillStyle = 'rgba(255,60,200,.25)'; c.beginPath(); c.arc(b.x, b.y, pr + 6, 0, TAU); c.fill();
      c.strokeStyle = '#ff8adf'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, pr, 0, TAU); c.stroke();
      c.fillStyle = '#fff0fb'; c.beginPath(); c.arc(b.x, b.y, pr * 0.45, 0, TAU); c.fill();
      continue;
    }
    c.fillStyle = 'rgba(255,80,110,.35)'; c.beginPath(); c.arc(b.x, b.y, b.r + 3, 0, TAU); c.fill();
    c.fillStyle = '#ffd0da'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.6, 0, TAU); c.fill();
  }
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
    c.strokeStyle = col + '66'; c.lineWidth = k === 'lanze' ? 5 : 6; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
  }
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
    drawShip(c, ship.x, ship.y, 1, save.shape, save.color, g.aim, g.t);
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
  for (const p of g.parts) { c.globalAlpha = Math.max(0, p.life / p.max); c.fillStyle = p.col; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  c.globalAlpha = 1;
  for (const r of g.rings) {
    const k = r.t / 0.45; c.strokeStyle = r.col; c.globalAlpha = 1 - k; c.lineWidth = 3 * (1 - k) + 0.5;
    c.beginPath(); c.arc(r.x, r.y, r.r + (r.max - r.r) * k, 0, TAU); c.stroke();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  // Schwebende Texte
  c.font = '700 14px "Chakra Petch", system-ui, sans-serif'; c.textAlign = 'center';
  for (const f of g.fx) { c.globalAlpha = Math.min(1, f.t * 2); c.fillStyle = f.col; c.fillText(f.txt, clamp(f.x, 70, W - 70), Math.max(f.y, 110)); }
  c.globalAlpha = 1;
  if (g.call) {
    const k = g.call, sc = k.t > 1.25 ? 1 + (k.t - 1.25) / 0.15 * 0.6 : 1, y = ST / S + 228;
    c.save(); c.translate(W / 2, y); c.scale(sc, sc); c.globalAlpha = Math.min(1, k.t * 2.5);
    c.font = '800 28px "Chakra Petch", system-ui, sans-serif'; c.lineWidth = 5; c.strokeStyle = 'rgba(5,8,19,.85)';
    c.strokeText(k.txt, 0, 0); c.fillStyle = k.col; c.fillText(k.txt, 0, 0);
    if (k.sub) { c.font = '700 15px "Chakra Petch", system-ui, sans-serif'; c.lineWidth = 4; c.strokeText(k.sub, 0, 22); c.fillStyle = '#ffffff'; c.fillText(k.sub, 0, 22); }
    c.restore();
  }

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
    if (misLive(m) >= m.n) { g.misNote[m.id] = 1; { const mt = T('Mission erfüllt!', 'Mission complete!'); toast(mt, misText(m), '#ffd23f', [mt]); } buzz('record'); sfx('charged'); }
  }
  setIf('hull', Math.max(0, g.hull / g.st.hull * 100).toFixed(1), v => hullI.style.width = v + '%');
  setIf('sh', Math.max(0, g.shield / g.shMax * 100).toFixed(1), v => shI.style.width = v + '%');
  setIf('gen', g.genMax ? Math.max(0, g.gen / g.genMax * 100).toFixed(1) : -1, v => { $('genB').hidden = v < 0; if (v >= 0) $('genB').firstElementChild.style.width = v + '%'; });
  setIf('wave', g.tut ? -1 : g.wave, v => { if (v < 0) { $('hWave').textContent = T('Einführung', 'Tutorial'); $('hRec').textContent = ''; return; } $('hWave').textContent = T('Welle ', 'Wave ') + Math.max(1, v); $('hRec').textContent = g.best0 ? (v > g.best0 ? T('Neuer Rekord', 'New best') : T('Rekord ', 'Best ') + g.best0) : ''; });
  const left = g.queue.reduce((a, it) => a + (it.type === 'squad' ? 5 : 1), 0) + g.en.length;
  setIf('prog', g.between > 0 ? 100 : Math.round(clamp(1 - left / g.waveTotal, 0, 1) * 100), v => $('wvI').style.width = v + '%');
  setIf('cr', Math.floor(g.credits), v => $('hCr').textContent = fmtN(v));
  const act = g.spActive > 0, p = act ? g.spActive / g.spDur * 100 : g.sp;
  setIf('sp', p.toFixed(0), v => spBtn.style.setProperty('--p', v));
  setIf('combo', g.combo >= 3 ? g.combo : 0, v => { const el = $('combo'); el.hidden = !v; if (v) { el.innerHTML = T('Kette', 'Combo') + ' <b>' + v + '</b><span>×' + fmtD(comboMult(v), 2) + '</span>'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } });
  const bk = Object.keys(g.boost).map(k => k + Math.ceil(g.boost[k])).join();
  setIf('boosts', bk, () => { $('chips').innerHTML = Object.keys(g.boost).map(k => `<span class="bchip"><i style="width:${g.boost[k] / BOOST_T * 100}%"></i>${BOOSTS[k].n} ${Math.ceil(g.boost[k])}s</span>`).join(''); });
  setIf('spst', act ? 'a' : g.sp >= 100 ? 'r' : 'n', v => { spBtn.classList.toggle('active', v === 'a'); spBtn.classList.toggle('ready', v === 'r'); });
}

// ================= Ablauf =================
function show(id, on) { $(id).hidden = !on; }
function startRun() {
  initAudio();
  newRun(); hudCache = {}; setSector(0);
  tutShow();
  G.syn = synList();
  for (let i = 0; i < perk('start'); i++) { const k = pickMods(1)[0]; if (k) addMod(k); }
  if (save.rank >= 12) { const k = pickMods(1)[0]; if (k) { addMod(k); setTimeout(() => G && toast(T('Startmodul: ', 'Starting module: ') + MODS[k].n, MODS[k].d, RAR[MODS[k].r].c, [MODS[k].n]), 600); } }
  diagStart(); $('rec').hidden = !diagOn(); if (diagOn()) $('rec').textContent = 'DIAG ' + TGD.run;
  state = 'play';
  show('hangar', false); show('over', false); show('pause', false); show('cards', false); $('toast').hidden = true; $('chips').innerHTML = ''; show('hud', true); show('spBtn', true); $('combo').hidden = true;
  $('bossbar').hidden = true;
  spBtn.classList.toggle('left', save.opt.side === 'left');
  $('spIco').innerHTML = ICO[G.spId];
  spBtn.setAttribute('aria-label', T('Spezialwaffe: ', 'Special weapon: ') + SPECIALS.find(s => s.id === G.spId).name);
}
function bankRun() {
  if (!G || G.banked) return 0;
  G.banked = true;
  G.crMult = G.haz * (1 + 0.1 * perk('credit'));
  G.credits = Math.floor(G.credits * G.crMult);
  const cr = Math.floor(G.credits);
  save.credits += cr; save.runs++;
  const rec = G.wave > save.best;
  if (rec) save.best = G.wave;
  G.misRun = [];
  for (const m of save.mis) {
    if (m.done) continue;
    const d = misDef(m.id);
    m.prog = d.run ? Math.max(m.prog, runVal(d.key)) : m.prog + runVal(d.key);
    if (m.prog >= m.n) { m.prog = m.n; m.done = true; G.misRun.push(m); }
  }
  for (const k in G.rs) save.stats[k] = (save.stats[k] | 0) + G.rs[k];
  save.stats.comboMax = Math.max(save.stats.comboMax | 0, G.comboMax);
  G.xpOld = save.xp;
  G.xpGain = Math.round((G.wave * 10 + G.kills + (G.rs.bank | 0) * 2) * G.haz * (1 + 0.15 * perk('xp')));
  save.xp += G.xpGain;
  G.rankUps = applyRankUps();
  diagEnd();
  persist();
  return rec;
}
function die() {
  if (G.dead) return;
  G.dead = true; G.deadT = 0; G.firing = false;
  explode(ship.x, ship.y, 40, colorOf().a); sfx('big'); buzz('death'); G.shake = 25;
}
function showOver() {
  state = 'over';
  const rec = bankRun();
  $('oWave').textContent = G.wave; $('oKills').textContent = fmtN(G.kills); $('oBank').textContent = fmtN(G.rs.bank | 0);
  $('oRec').hidden = !rec; $('oBuild').innerHTML = buildHtml();
  show('hud', false); show('spBtn', false); $('combo').hidden = true; $('bossbar').hidden = true; $('toast').hidden = true; $('chips').innerHTML = ''; $('tut').hidden = true;
  show('over', true);
  $('over').scrollTop = 0;
  countUp($('oCr'), 0, Math.floor(G.credits), 1000);
  const mt = []; if (G.haz > 1) mt.push(T('Gefahr ×', 'Hazard ×') + fmtD(G.haz, 2)); if (perk('credit')) mt.push(T('Handel +', 'Trade +') + pct(perk('credit') * 10));
  $('oMult').textContent = mt.join(' · '); $('oMult').hidden = !mt.length;
  const a = rankInfo(G.xpOld), b = rankInfo(save.xp);
  $('oRank').textContent = rankTitle(a.r) + T(' · Rang ', ' · Rank ') + a.r; $('oXpT').textContent = '+' + fmtN(G.xpGain) + T(' EP', ' XP');
  const xi = $('oXp'); xi.style.transition = 'none'; xi.style.width = (a.cur / a.need * 100) + '%'; void xi.offsetWidth; xi.style.transition = '';
  $('oUp').hidden = true;
  setTimeout(() => {
    if (state !== 'over') return;
    if (b.r > a.r) {
      xi.style.width = '100%';
      setTimeout(() => {
        xi.style.transition = 'none'; xi.style.width = '0%'; void xi.offsetWidth; xi.style.transition = ''; xi.style.width = (b.cur / b.need * 100) + '%';
        $('oRank').textContent = rankTitle(b.r) + T(' · Rang ', ' · Rank ') + b.r;
        $('oUp').textContent = T('Rang ' + b.r + ' erreicht! ', 'Rank ' + b.r + ' reached! ') + G.rankUps.map(rankRewardText).join(' · ');
        $('oUp').hidden = false;
        const r = $('oRank').getBoundingClientRect(); confetti(r.x + r.width / 2, r.y, 70); sfx('buy'); buzz('record');
      }, 700);
    } else xi.style.width = (b.cur / b.need * 100) + '%';
  }, 900);
  $('oMis').innerHTML = G.misRun.map(m => `<span class="chip" style="--c:#ffd23f">${T('Mission erfüllt', 'Mission complete')}: ${misText(m)}</span>`).join('') + (G.misRun.length ? '<span class="none">' + T('Belohnung im Hangar abholen', 'Claim the reward in the hangar') + '</span>' : '');
  slotReset();
}
function pauseGame() {
  if (state !== 'play' || !G || G.dead) return;
  state = 'pause'; G.firing = false; pid = null;
  $('pWave').textContent = G.wave; $('pCr').textContent = fmtN(G.credits); $('pBuild').innerHTML = buildHtml();
  show('pause', true);
}
function toHangar() {
  state = 'menu'; tab = save.mis.some(m => m.done) ? 'missionen' : tab;
  show('hud', false); show('spBtn', false); $('combo').hidden = true; show('pause', false); show('over', false); $('bossbar').hidden = true; $('tut').hidden = true;
  G = null;
  setSector(secOf(save.best)); renderHangar(); show('hangar', true);
}
$('start').addEventListener('click', startRun);
$('again').addEventListener('click', startRun);
$('toHangar').addEventListener('click', toHangar);
$('pauseBtn').addEventListener('click', pauseGame);
$('resume').addEventListener('click', () => { initAudio(); state = 'play'; show('pause', false); });
$('quit').addEventListener('click', () => { bankRun(); toHangar(); });
spBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); activateSpecial(); });
spBtn.addEventListener('click', e => { if (e.detail === 0) activateSpecial(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); if (AC) AC.suspend().catch(() => {}); } else if (AC) AC.resume().catch(() => {}); });
addEventListener('keydown', e => {
  if (e.code === 'Space' && state === 'play') { e.preventDefault(); activateSpecial(); }
  if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'play') pauseGame();
});

// ================= Eingabe =================
let pid = null;
function setAim(e) {
  if (!G) return;
  const lx = (e.clientX - OX) / S, ly = e.clientY / S, m = 0.1;
  G.touch = { x: lx, y: ly };
  let dx = lx - ship.x, dy = ly - ship.y;
  if (save.opt.aim === 'sling') { dx = -dx; dy = -dy; if (dx * dx + dy * dy < 16 * 16) return; }
  let a = Math.atan2(dy, dx);
  if (a > -m || a < -PI + m) a = dx >= 0 ? -m : -PI + m;
  G.aim = a;
}
cv.addEventListener('pointerdown', e => {
  if (state !== 'play' || !G || G.dead) return;
  if (pid !== null && e.pointerId !== pid) return;
  pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (_) {}
  tapStart = { t: performance.now(), x: e.clientX, y: e.clientY };
  setAim(e); G.firing = true; G.aimed = true;
});
cv.addEventListener('pointermove', e => { if (e.pointerId === pid && state === 'play') setAim(e); });
let tapStart = null;
const release = e => {
  if (e.pointerId !== pid) return;
  pid = null; if (G) G.firing = false;
  // kurzes Tippen auf das eigene Schiff löst die Spezialwaffe aus
  if (tapStart && G && performance.now() - tapStart.t < 280 && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 12) {
    const lx = (e.clientX - OX) / S, ly = e.clientY / S;
    if (Math.hypot(lx - ship.x, ly - ship.y) < 38) activateSpecial();
  }
  tapStart = null;
};
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', e => e.preventDefault());

// ================= Hangar =================
let tab = 'missionen';
const gem = '<span class="gem"></span>';
function upRow(u) {
  const l = save.up[u.id] | 0, max = l >= u.max, c = upCost(u, l);
  return `<div class="row"><div class="ri"><div class="rh"><b>${u.name}</b><span class="lv">${T('Stufe', 'Level')} ${l}${u.max < 99 ? ' / ' + u.max : ''}</span></div>
  <p>${u.info}</p><div class="prog"><i style="width:${u.max < 99 ? l / u.max * 100 : l % 10 * 10}%"></i></div>
  <p class="val">${u.fmt(u.val(l))}${max ? '' : ' → <em>' + u.fmt(u.val(l + 1)) + '</em>'}</p></div>
  <button class="buy" data-up="${u.id}" ${max || save.credits < c ? 'disabled' : ''}>${max ? 'Max' : gem + fmtN(c)}</button></div>`;
}
function gunRow(gn) {
  const own = save.guns.includes(gn.id), eq = save.gun === gn.id, open = (save.best | 0) >= gn.req;
  let btn;
  if (eq) btn = '<span class="eq">' + T('Ausgerüstet', 'Equipped') + '</span>';
  else if (own) btn = `<button class="buy alt" data-gun="${gn.id}">${T('Ausrüsten', 'Equip')}</button>`;
  else if (open) btn = `<button class="buy" data-gun="${gn.id}" ${save.credits < gn.cost ? 'disabled' : ''}>${gem + fmtN(gn.cost)}</button>`;
  else btn = `<button class="buy" disabled>${T('ab Welle', 'from wave')} ${gn.req}</button>`;
  return `<div class="row${!own && !open ? ' lockrow' : ''}"><div class="ri"><div class="rh"><b>${gn.name}</b></div><p>${gn.info}</p>
  <p class="val"><em>${gn.pro}</em>${gn.con ? ' · <span class="con">' + gn.con + '</span>' : ''}</p></div><div class="btns">${btn}</div></div>`;
}
function gunList() {
  const main = GUNS.filter(gn => !gn.support), shown = main.filter(gn => save.guns.includes(gn.id) || (save.best | 0) >= gn.req);
  const next = main.find(gn => !shown.includes(gn));
  return '<h2>' + T('Geschütz', 'Gun') + '</h2>' + shown.concat(next ? [next] : []).map(gunRow).join('') + '<h2>' + T('Verbesserungen', 'Upgrades') + '</h2>';
}
function intelTab() {
  const keys = Object.keys(INTEL), known = keys.filter(k => k in save.intel), next = keys.find(k => !(k in save.intel) && INTEL[k].s > 1);
  let h = '<p class="tip" style="margin-top:6px">' + T('Jede Begegnung füllt die Datei: Abschüsse decken Schwachstellen und Taktiken auf.', 'Every encounter adds to the file: kills reveal weaknesses and tactics.') + '</p>';
  for (const k of known) {
    const it = INTEL[k], v = save.intel[k] | 0, lv = intelLv(k), fresh = lv > (save.intelSeen[k] | 0);
    const W1 = T('Schwachstelle', 'Weakness'), T1 = T('Taktik', 'Tactic'), K1 = T(' Abschüsse', ' kills');
    const nxt = lv === 1 ? W1 + ': ' + v + '/3' + K1 : lv === 2 ? T1 + ': ' + v + '/10' + K1 : '';
    h += `<div class="row intel"><canvas data-en="${k}" width="120" height="120"></canvas><div class="ri"><div class="rh"><b>${it.n}${fresh ? ' <span class="eq">' + T('Neu', 'New') + '</span>' : ''}</b><span class="lv">${fmtN(v)}${K1}</span></div>
    <p>${it.d}</p>${lv >= 2 ? '<p class="val"><em>' + W1 + ':</em> ' + it.w + '</p>' : ''}${lv >= 3 ? '<p class="val"><em>' + T1 + ':</em> ' + it.t + '</p>' : ''}
    ${nxt ? '<div class="prog"><i style="width:' + (lv === 1 ? v / 3 : v / 10) * 100 + '%"></i></div><p class="val">' + nxt + '</p>' : ''}</div></div>`;
  }
  if (next) h += `<div class="row lockrow"><div class="ri"><div class="rh"><b>${T('Unbekannt', 'Unknown')}</b></div><p>${T('Gesichtet in Sektor', 'Sighted in sector')} ${INTEL[next].s}: ${SECTORS[INTEL[next].s - 1].n}.</p></div></div>`;
  return h;
}
function cmdTab() {
  const hm = hazMult();
  let h = `<h2>${T('Erschwernisse', 'Hazards')} <small class="hsub">${T('Credits und EP', 'Credits and XP')} ×${fmtD(hm, 2)}</small></h2><p class="tip">${T('Freiwillig schwerer fliegen – für mehr Belohnung. Gilt für alle folgenden Flüge.', 'Fly harder by choice – for bigger rewards. Applies to all following runs.')}</p>`;
  h += HAZ.map(x => `<div class="opt"><div><b>${x.name} <span class="hz">+${pct(Math.round(x.k * 100))}</span></b><p>${x.d}</p></div><button class="tog" data-haz="${x.id}" aria-pressed="${hazOn(x.id)}">${hazOn(x.id) ? ON : OFF}</button></div>`).join('');
  const sg = starGain();
  h += `<h2>${T('Sternensprung', 'Star Jump')} <small class="hsub">${save.prest ? save.prest + T('× gesprungen', '× jumped') : ''}</small></h2>`;
  h += `<p class="tip">${T('Ab Rekord Welle 40: Setze Credits, Upgrades und Rekord zurück und erhalte Sternenstaub für dauerhafte Boni. Geschütze, Spezialwaffen, Ausrüstung, Piloten, Baupläne, Aussehen und Rang bleiben.', 'From a best of wave 40: reset credits, upgrades and your best to earn stardust for permanent bonuses. Guns, specials, loadout, pilots, blueprints, style and rank are kept.')}</p>`;
  h += `<div class="row"><div class="ri"><div class="rh"><b>${T('Sternenstaub', 'Stardust')}</b><span class="lv">${save.stars} ${T('verfügbar', 'available')}</span></div><p>${save.best >= 40 ? T('Ein Sprung bringt jetzt <b>' + sg + '</b> Sternenstaub.', 'A jump now yields <b>' + sg + '</b> stardust.') : T('Noch ' + (40 - save.best) + ' Wellen bis zum ersten Sprung.', (40 - save.best) + ' more waves until your first jump.')}</p></div>
  <div class="btns"><button class="buy" data-jump="1" ${save.best >= 40 ? '' : 'disabled'}>${T('Springen', 'Jump')}</button></div></div>`;
  if (save.starsTot > 0 || save.stars > 0) h += PERKS.map(pk => {
    const l = perk(pk.id), mx = l >= pk.max, c = pk.cost(l);
    return `<div class="row"><div class="ri"><div class="rh"><b>${pk.name}</b><span class="lv">${T('Stufe', 'Level')} ${l} / ${pk.max}</span></div><p>${pk.d}</p><div class="prog"><i style="width:${l / pk.max * 100}%"></i></div></div>
    <div class="btns"><button class="buy star" data-perk="${pk.id}" ${mx || save.stars < c ? 'disabled' : ''}>${mx ? 'Max' : '★ ' + c}</button></div></div>`;
  }).join('');
  return h;
}
let jumpArm = false;
const eqNew = () => save.pilots.length > (save.seen.eqPilots | 1) || save.parts.length > (save.seen.eqParts | 0);
function eqRow(name, info, pro, con, btn, extra) {
  return `<div class="row"><div class="ri"><div class="rh"><b>${name}</b></div><p>${info}</p><p class="val"><em>${pro}</em>${con ? ' · <span class="con">' + con + '</span>' : ''}</p>${extra || ''}</div><div class="btns">${btn}</div></div>`;
}
function eqTab() {
  let h = '<p class="tip" style="margin-top:6px">' + T('Kombiniere Pilot, Panzerung, Schiffsteile und Geschütze zu deinem eigenen Stil. Jedes Teil hat Vor- und Nachteile.', 'Combine pilot, armor, ship parts and guns into your own style. Every part has pros and cons.') + '</p>';
  const IN = ' <span class="eq">' + T('Eingebaut', 'Installed') + '</span>', B_IN = T('Einbauen', 'Install'), B_OUT = T('Ablegen', 'Remove');
  if (save.pilots.length > 1) {
    h += '<h2>' + T('Pilot', 'Pilot') + '</h2>' + PILOTS.filter(x => save.pilots.includes(x.id)).map(x => eqRow(x.name, x.info, x.pro, x.con,
      save.pilot === x.id ? '<span class="eq">' + T('Im Cockpit', 'In the cockpit') + '</span>' : `<button class="buy alt" data-pil="${x.id}">${T('Wählen', 'Select')}</button>`)).join('');
    const nx = PILOTS.find(x => !save.pilots.includes(x.id));
    if (nx) h += `<div class="row lockrow"><div class="ri"><div class="rh"><b>${T('Unbekannter Pilot', 'Unknown pilot')}</b></div><p>${T('Meldet sich, sobald du einem neuen Gegnertyp begegnest.', 'Reports for duty as soon as you meet a new enemy type.')}</p></div></div>`;
  }
  h += '<h2>' + T('Defensivplatz', 'Defense slot') + '</h2>' + DEF.map(d => {
    const own = save.defs.includes(d.id), eq = save.def === d.id;
    const btn = eq ? `<button class="buy alt" data-def="">${B_OUT}</button>` : own ? `<button class="buy alt" data-def="${d.id}">${B_IN}</button>` : `<button class="buy" data-def="${d.id}" ${save.credits < d.cost ? 'disabled' : ''}>${gem + fmtN(d.cost)}</button>`;
    return eqRow(d.name + (eq ? IN : ''), d.info, d.pro, d.con, btn);
  }).join('');
  const ps = partSlots();
  h += `<h2>${T('Schiffsteile', 'Ship parts')} <small class="hsub">${save.partsOn.slice(0, ps).length}/${ps} ${T('Plätze', 'slots')}</small></h2>`;
  if (!ps) h += '<p class="tip">' + T('Der erste Teileplatz wird mit Rang 4 frei, der zweite mit Rang 8.', 'The first part slot opens at rank 4, the second at rank 8.') + '</p>';
  h += save.parts.map(id => {
    const pt = partOf(id), on = save.partsOn.slice(0, ps).includes(id);
    const btn = on ? `<button class="buy alt" data-part="${id}">${T('Ausbauen', 'Uninstall')}</button>` : `<button class="buy alt" data-part="${id}" ${ps ? '' : 'disabled'}>${B_IN}</button>`;
    return eqRow(pt.name + (on ? IN : ''), T('Festes Modul in jedem Flug.', 'A permanent module on every run.'), MODS[pt.mod].n + ': ' + MODS[pt.mod].d, pt.con, btn);
  }).join('');
  h += `<p class="tip">${save.parts.length}/${PARTS.length} ${T('Baupläne gefunden. Bosse lassen sie fallen – Sektorbosse beim ersten Sieg garantiert.', 'blueprints found. Bosses drop them – sector bosses always do on your first win.')}</p>`;
  if (save.best >= 30 || g2Open()) {
    h += '<h2>' + T('Zweites Geschütz', 'Second gun') + '</h2>';
    if (!g2Open()) h += '<p class="tip">' + T('Der zweite Geschützplatz wird ab Rekord Welle 35 frei.', 'The second gun slot opens at a best of wave 35.') + '</p>';
    else {
      h += '<p class="tip">' + T('Feuert mit halber Rate und 70 % Schaden mit – in dieselbe Richtung.', 'Fires along at half rate and 70% damage – in the same direction.') + '</p>';
      h += GUNS.filter(gn => gn.id !== save.gun && (save.guns.includes(gn.id) || gn.support)).map(gn => {
        const own = save.guns.includes(gn.id), eq = save.gun2 === gn.id;
        const btn = eq ? `<button class="buy alt" data-g2="">${B_OUT}</button>` : own ? `<button class="buy alt" data-g2="${gn.id}">${B_IN}</button>` : `<button class="buy" data-g2="${gn.id}" ${save.credits < gn.cost ? 'disabled' : ''}>${gem + fmtN(gn.cost)}</button>`;
        return eqRow(gn.name + (eq ? IN : ''), gn.info, gn.pro, gn.con, btn);
      }).join('');
    }
  }
  return h;
}
const gunNew = () => GUNS.some(gn => !gn.support && !save.guns.includes(gn.id) && (save.best | 0) >= gn.req && !save.seen['gun_' + gn.id]);
function spRow(s) {
  const l = save.sp[s.id] | 0, eq = save.equip === s.id, c = spCost(s, l), max = l >= SP_MAX;
  const cur = s.desc(Math.max(1, l));
  let btns = '';
  if (!l) btns = `<button class="buy" data-sp="${s.id}" ${save.credits < c ? 'disabled' : ''}>${gem + fmtN(c)}</button>`;
  else {
    if (!eq) btns += `<button class="buy alt" data-eq="${s.id}">${T('Ausrüsten', 'Equip')}</button>`;
    btns += `<button class="buy" data-sp="${s.id}" ${max || save.credits < c ? 'disabled' : ''}>${max ? 'Max' : gem + fmtN(c)}</button>`;
  }
  return `<div class="row"><svg class="spi" viewBox="0 0 24 24">${ICO[s.id]}</svg><div class="ri"><div class="rh"><b>${s.name}</b>${eq ? '<span class="eq">' + T('Ausgerüstet', 'Equipped') + '</span>' : `<span class="lv">${l ? T('Stufe ', 'Level ') + l + ' / ' + SP_MAX : T('Gesperrt', 'Locked')}</span>`}</div>
  <p>${s.info}</p>${l ? `<div class="prog"><i style="width:${l / SP_MAX * 100}%"></i></div>` : ''}
  <p class="val">${l ? cur : T('Freischalten: ', 'Unlock: ') + cur}${l && !max ? ' → <em>' + s.desc(l + 1) + '</em>' : ''}</p></div><div class="btns">${btns}</div></div>`;
}
function renderHangar() {
  $('hgCred').textContent = fmtN(save.credits);
  $('start').textContent = T('Start · Endlos-Modus', 'Start · Endless Mode') + (hazMult() > 1 ? T(' · Gefahr ×', ' · Hazard ×') + fmtD(hazMult(), 2) : '');
  $('hgBest').textContent = save.best;
  $('hgSpec').textContent = SPECIALS.find(s => s.id === save.equip).name + ' · ' + gunOf(save.gun).name;
  const bs = secOf(save.best);
  $('smap').innerHTML = SECTORS.map((sd, i) => {
    const from = i * 10 + 1, to = from + 9, got = save.best >= from, cur = save.best > 0 && i === bs % SECTORS.length && bs < SECTORS.length;
    const pr = got ? Math.min(1, (save.best - from + 1) / 10) : 0, [c1, c2] = [sd.neb[0][0], sd.neb[1][0]];
    return `<div class="sec${got ? '' : ' lock'}${cur ? ' cur' : ''}"><div class="orb" style="background:radial-gradient(circle at 35% 35%,${c1},${c2} 60%,${sd.bg})"></div>
    <b>${got || i === 0 ? sd.n : T('Unbekannt', 'Unknown')}</b><span>${T('Welle', 'Waves')} ${from}–${to}</span><div class="sbar"><i style="width:${pr * 100}%"></i></div>${cur ? '<em>' + T('Dein Rekord', 'Your best') + '</em>' : ''}</div>`;
  }).join('');
  const TAB_REQ = { spezial: 1, aussehen: 2, datei: 2 };
  const tabOk = t => (save.runs | 0) >= (TAB_REQ[t] || 0) && (t !== 'ausruestung' || (save.best | 0) >= 10 || save.prest > 0) && (t !== 'kommando' || (save.best | 0) >= 30 || save.prest > 0);
  if (!tabOk(tab)) tab = 'missionen';
  if ((tab === 'ausruestung' || tab === 'kommando') && !save.seen['tab_' + tab]) { save.seen['tab_' + tab] = 1; persist(); }
  if (TAB_REQ[tab] && !save.seen['tab_' + tab]) { save.seen['tab_' + tab] = 1; persist(); }
  for (const b of $('tabs').children) {
    const t = b.dataset.t, req = TAB_REQ[t] || 0;
    b.hidden = !tabOk(t);
    b.setAttribute('aria-selected', t === tab);
    if (req || t === 'ausruestung' || t === 'kommando') b.classList.toggle('dot', !save.seen['tab_' + t] || (t === 'ausruestung' && eqNew() && tab !== t));
  }
  const L = $('list');
  const claimable = save.mis.some(m => m.done) || ACH.some(a => !save.ach[a.id] && achVal(a) >= a.n);
  $('tabs').querySelector('[data-t=missionen]').classList.toggle('dot', claimable);
  const intelNew = Object.keys(INTEL).some(k => intelLv(k) > (save.intelSeen[k] | 0));
  $('tabs').querySelector('[data-t=waffen]').classList.toggle('dot', gunNew() && tab !== 'waffen');
  $('tabs').querySelector('[data-t=datei]').classList.toggle('dot', intelNew && tab !== 'datei');
  if (tab === 'missionen') L.innerHTML = misTab();
  else if (tab === 'datei') {
    L.innerHTML = intelTab();
    L.querySelectorAll('canvas[data-en]').forEach(cn => {
      const k = cn.dataset.en, d = ET[k] || ET.drohne, old = ctx, c2 = cn.getContext('2d');
      c2.setTransform(2, 0, 0, 2, 0, 0); ctx = c2;
      try { drawEnemy({ type: k === 'elite' ? 'drohne' : k, x: 30, y: 30, r: Math.min(20, d.r), hp: 1, mhp: 1, col: d.col, t: 1, ph: 0, arc: k === 'waechter' ? 0.75 : 0, elite: k === 'elite' ? 'schnell' : null, plates: !!d.plates, zig: false, amp: 0 }); } catch (e) {}
      ctx = old;
    });
    for (const k in INTEL) save.intelSeen[k] = intelLv(k);
    persist();
  }
  else if (tab === 'kommando') L.innerHTML = cmdTab();
  else if (tab === 'ausruestung') { L.innerHTML = eqTab(); save.seen.eqPilots = save.pilots.length; save.seen.eqParts = save.parts.length; persist(); }
  else if (tab === 'schiff') L.innerHTML = UPS.filter(u => u.tab === tab).map(upRow).join('');
  else if (tab === 'waffen') {
    L.innerHTML = (save.best >= 5 ? gunList() : '') + UPS.filter(u => u.tab === tab).map(upRow).join('');
    let ch = false; for (const gn of GUNS) if (!gn.support && (save.best | 0) >= gn.req && !save.seen['gun_' + gn.id]) { save.seen['gun_' + gn.id] = 1; ch = true; }
    if (ch) persist();
  }
  else if (tab === 'spezial') L.innerHTML = '<p class="tip" style="margin-top:6px">' + T('Eine Spezialwaffe ist ausgerüstet. Sie lädt sich durch Abschüsse auf – dann den runden Knopf antippen.', 'One special weapon is equipped. It charges with kills – then tap the round button.') + '</p>' + UPS.filter(u => u.tab === 'spezial').map(upRow).join('') + SPECIALS.map(spRow).join('');
  else if (tab === 'aussehen') {
    const ACT = T('Aktiv', 'Active'), OWN = T('Besitz', 'Owned'), FROMR = T('ab Rang ', 'Rank ');
    L.innerHTML = '<h2>' + T('Rumpfform', 'Hull shape') + '</h2><div class="grid">' + SHAPES.map(s => {
      const own = save.owned.shape.includes(s.id);
      return `<button class="tile" data-shape="${s.id}" aria-pressed="${save.shape === s.id}"><canvas width="180" height="150"></canvas>${s.name}<small class="${own ? 'own' : ''}">${own ? (save.shape === s.id ? ACT : OWN) : s.rank ? FROMR + s.rank : gem + fmtN(s.cost)}</small></button>`;
    }).join('') + '</div><h2>' + T('Lackierung', 'Paint') + '</h2><div class="grid">' + COLORS.map(k => {
      const own = save.owned.color.includes(k.id);
      return `<button class="tile" data-color="${k.id}" aria-pressed="${save.color === k.id}"><div class="sw" style="background:linear-gradient(135deg,${k.a},${k.b})"></div>${k.name}<small class="${own ? 'own' : ''}">${own ? (save.color === k.id ? ACT : OWN) : k.rank ? FROMR + k.rank : gem + fmtN(k.cost)}</small></button>`;
    }).join('') + '</div>';
    L.querySelectorAll('[data-shape] canvas').forEach(cn => {
      const c = cn.getContext('2d'), id = cn.parentElement.dataset.shape;
      drawShip(c, 90, 80, 2.1, id, save.color, -PI / 2, 0.3);
    });
  } else {
    const o = save.opt;
    const tg = (k, on, lbl) => `<button class="tog" data-opt="${k}" aria-pressed="${on}">${lbl === undefined ? (on ? ON : OFF) : lbl}</button>`;
    const row = (b, p, ctl) => `<div class="opt"><div><b>${b}</b><p>${p}</p></div>${ctl || ''}</div>`;
    L.innerHTML =
    row('Sprache · Language', T('Deutsch. Tippen für Englisch.', 'English. Tap for German.'), tg('lang', true, EN ? 'English' : 'Deutsch')) +
    row(T('Ton', 'Sound'), T('Musik und Effekte insgesamt.', 'Music and effects overall.'), tg('sound', o.sound)) +
    row(T('Musik', 'Music'), T('Eigenes Thema je Sektor.', 'Its own theme for every sector.'), `<input type="range" id="volMus" data-vol="mus" min="0" max="100" value="${Math.round(o.mus * 100)}" aria-label="${T('Musik-Lautstärke', 'Music volume')}">`) +
    row(T('Effekte', 'Effects'), T('Schüsse, Treffer, Münzen.', 'Shots, hits, coins.'), `<input type="range" id="volSfx" data-vol="sfx" min="0" max="100" value="${Math.round(o.sfx * 100)}" aria-label="${T('Effekt-Lautstärke', 'Effects volume')}">`) +
    row(T('Bildschirmwackeln', 'Screen shake'), T('Bei Explosionen und Treffern.', 'On explosions and hits.'), tg('shake', o.shake)) +
    row(T('Einführung', 'Tutorial'), T('Beim nächsten Flug noch einmal zeigen.', 'Show it again on the next run.'), tg('tut', false, save.tut ? T('Wiederholen', 'Replay') : T('Geplant', 'Planned'))) +
    row(T('Spezial-Knopf', 'Special button'), T('Auf die Seite deines Daumens.', 'On the side of your thumb.'), tg('side', true, o.side === 'left' ? T('Links', 'Left') : T('Rechts', 'Right'))) +
    row(T('Zielmodus', 'Aiming'), o.aim === 'sling' ? T('Steinschleuder: Daumen unter das Schiff, es feuert in die Gegenrichtung.', 'Slingshot: thumb below the ship, it fires the opposite way.') : T('Direkt: Finger aufs Feld, das Schiff feuert dorthin.', 'Direct: finger on the field, the ship fires there.'), tg('aim', true, o.aim === 'sling' ? T('Schleuder', 'Sling') : T('Direkt', 'Direct'))) +
    row('Vibration', T('Haptisches Feedback bei Treffern, Rekord und wenig Hülle (Android).', 'Haptic feedback on hits, new bests and low hull (Android).'), tg('vib', o.vib)) +
    (TGD ? row(T('Diagnose', 'Diagnostics'), DIAG_PRIV(), tg('diag', diagOn())) +
    (diagOn() ? row(T('Protokoll', 'Log'), T('Lauf ', 'Run ') + TGD.run + ' · ' + TGD.count + T(' Einträge', ' entries') + (DIAG_SEND ? (TGD.remote === 'on' ? T(' · wird gesendet', ' · being sent') : T(' · Versand aus', ' · sending off')) : ''),
      `<div class="btns"><button class="tog" data-diag="file">${T('Datei speichern', 'Save file')}</button><button class="tog" data-diag="share">${T('Teilen', 'Share')}</button><button class="tog" data-diag="copy">${T('Kopieren', 'Copy')}</button><button class="tog danger" data-diag="stop">${T('Beenden', 'Stop')}</button></div>`) : '') : '') +
    row(T('Dauerfeuer', 'Auto fire'), T('Feuert nach dem Loslassen weiter in die letzte Richtung.', 'Keeps firing in the last direction after you let go.'), tg('auto', o.auto)) +
    row(T('Statistik', 'Statistics'), save.runs + T(' Flüge · Rekord Welle ', ' runs · best wave ') + save.best) +
    row(T('Fortschritt löschen', 'Delete progress'), T('Setzt Credits, Upgrades und Aussehen zurück.', 'Resets credits, upgrades and style.'), `<button class="tog danger" data-opt="reset">${T('Löschen', 'Delete')}</button>`);
  }
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; renderHangar(); });
let resetArm = false;
const DIAG_PRIV = () => DIAG_SEND
  ? T('Freiwillig, standardmäßig aus. Wenn du sie einschaltest, speichert das Spiel technische Einträge in diesem Browser, zum Beispiel Fehlermeldungen, Ladezeiten und Werte deiner Flüge (Wellen, Credits, Schaden, Bildrate). Solange sie läuft, sendet es diese Einträge an den Diagnosedienst von TrueGames bei Cloudflare. Gespeichert sind nur eine zufällige Lauf-ID, die Version, der Browsertyp und die Einträge. Keine IP-Adresse, keine Namen, keine Eingaben. Cloudflare löscht die Einträge nach höchstens 7 Tagen. Nach 24 Stunden schaltet sich die Diagnose aus. „Beenden“ schaltet sie aus und löscht die Einträge in diesem Browser.',
    'Optional, off by default. When you switch it on, the game stores technical entries in this browser, for example error messages, load times and values from your runs (waves, credits, damage, frame rate). While it runs, the game sends these entries to the TrueGames diagnostics service at Cloudflare. Only a random run ID, the version, the browser type and the entries are stored. No IP address, no names, no input. Cloudflare deletes the entries after 7 days at most. Diagnostics switch off after 24 hours. “Stop” switches them off and deletes the entries in this browser.')
  : T('Freiwillig, standardmäßig aus. Wenn du sie einschaltest, speichert das Spiel technische Einträge in diesem Browser, zum Beispiel Fehlermeldungen, Ladezeiten und Werte deiner Flüge (Wellen, Credits, Schaden, Bildrate). Gespeichert sind nur eine zufällige Lauf-ID, die Version, der Browsertyp und diese Einträge. Keine IP-Adresse, keine Namen, keine Eingaben. Auf dieser Adresse sendet das Spiel nichts von selbst: Du kannst die Einträge als Datei speichern oder teilen. In der TrueGames-App gehen sie an das Protokoll der App, das du dort selbst absendest. Nach 24 Stunden schaltet sich die Diagnose aus. „Beenden“ schaltet sie aus und löscht die Einträge in diesem Browser.',
    'Optional, off by default. When you switch it on, the game stores technical entries in this browser, for example error messages, load times and values from your runs (waves, credits, damage, frame rate). Only a random run ID, the version, the browser type and these entries are stored. No IP address, no names, no input. On this address the game sends nothing by itself: you can save or share the entries as a file. In the TrueGames app they go to the app’s log, which you send from there yourself. Diagnostics switch off after 24 hours. “Stop” switches them off and deletes the entries in this browser.');
function diagJson() { return JSON.stringify(TGD.exportRequest(), null, 1); }
function diagAction(k, b) {
  if (!diagOn()) { renderHangar(); return; }
  if (k === 'stop') { TGD.stop(); renderHangar(); return; }
  const done = m => { b.textContent = m; setTimeout(() => renderHangar(), 1800); };
  const name = 'truegames-diag-' + GAME_ID + '-' + TGD.run + '.json';
  if (k === 'file') { const r = TGD.exportFile(); done(r === 'app' ? T('An App übergeben', 'Sent to app') : r ? T('Gespeichert', 'Saved') : T('Nicht möglich', 'Not possible')); return; }
  const txt = diagJson();
  if (k === 'share') {
    try {
      const f = new File([txt], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: T('Querschläger-Diagnose', 'Ricochet diagnostics') }).then(() => done(T('Geteilt', 'Shared')), () => {}); return; }
    } catch (e) {}
    const r = TGD.exportFile(); done(r === 'app' ? T('An App übergeben', 'Sent to app') : T('Gespeichert', 'Saved')); return;
  }
  const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); done(ok ? T('Kopiert', 'Copied') : T('Nicht möglich', 'Not possible')); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => done(T('Kopiert', 'Copied')), fallback); else fallback();
}
// Band, solange die Diagnose läuft (Hangar und Menüs; im Flug das kleine Zeichen DIAG)
let bandSt = '';
function diagBand() {
  const el = $('diagBand'); if (!el) return;
  el.hidden = !diagOn() || state === 'play';
  document.body.classList.toggle('diagon', !el.hidden);
  if (diagOn()) $('diagRun').textContent = TGD.run;
}
if (TGD) {
  TGD.on(() => { diagBand(); if (typeof tab !== 'undefined' && tab === 'optionen' && state !== 'play') renderHangar(); });
  $('diagBand').addEventListener('click', e => { const b = e.target.closest('button'); if (b) diagAction(b.dataset.diag, b); });
}
$('list').addEventListener('input', e => {
  const v = e.target.dataset && e.target.dataset.vol; if (!v) return;
  save.opt[v] = e.target.value / 100; initAudio(); applyVol(); persist();
  if (v === 'sfx') coin();
});
$('list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  initAudio();
  const d = b.dataset, crB = save.credits, starB = save.stars;
  if (d.diag) { diagAction(d.diag, b); return; }
  if (d.claim !== undefined || d.ach) { claim(b); return; }
  if (d.up) {
    const u = UPS.find(x => x.id === d.up), l = save.up[u.id] | 0, c = upCost(u, l);
    if (l < u.max && save.credits >= c) { save.credits -= c; save.up[u.id] = l + 1; sfx('buy'); }
  } else if (d.sp) {
    const s = SPECIALS.find(x => x.id === d.sp), l = save.sp[s.id] | 0, c = spCost(s, l);
    if (l < SP_MAX && save.credits >= c) { save.credits -= c; save.sp[s.id] = l + 1; if (!l) save.equip = s.id; sfx('buy'); }
  } else if (d.eq) { save.equip = d.eq; sfx('buy'); }
  else if (d.haz) { save.haz[d.haz] = !save.haz[d.haz]; sfx('buy'); }
  else if (d.perk) {
    const pk = PERKS.find(x => x.id === d.perk), l = perk(pk.id), c = pk.cost(l);
    if (l < pk.max && save.stars >= c) { save.stars -= c; save.perk[pk.id] = l + 1; sfx('buy'); buzz('record'); }
  } else if (d.jump) {
    if (save.best < 40) return;
    if (!jumpArm) { jumpArm = true; b.textContent = T('Wirklich?', 'Sure?'); setTimeout(() => { jumpArm = false; if (tab === 'kommando') renderHangar(); }, 3000); return; }
    jumpArm = false;
    const sg = starGain();
    save.stars += sg; save.starsTot += sg; save.prest++;
    save.credits = 0; save.up = {}; save.best = 0; save.maxSec = 0;
    const r = b.getBoundingClientRect(); confetti(r.x + r.width / 2, r.y, 160); sfx('special'); buzz('record');
    toast(T('Sternensprung!', 'Star Jump!'), '+' + sg + T(' Sternenstaub', ' stardust'), '#ffd23f', [T('Sternensprung!', 'Star Jump!')]);
  }
  else if (d.pil !== undefined) { if (save.pilots.includes(d.pil)) { save.pilot = d.pil; sfx('buy'); } }
  else if (d.def !== undefined) {
    const it = defOf(d.def);
    if (!it) save.def = '';
    else if (save.defs.includes(it.id)) save.def = it.id;
    else if (save.credits >= it.cost) { save.credits -= it.cost; save.defs.push(it.id); save.def = it.id; buzz('record'); }
    sfx('buy');
  } else if (d.part) {
    const ps = partSlots(), on = save.partsOn.slice(0, ps);
    if (on.includes(d.part)) save.partsOn = on.filter(x => x !== d.part);
    else if (ps) { on.push(d.part); save.partsOn = on.slice(-ps); }
    sfx('buy');
  } else if (d.g2 !== undefined) {
    const gn = d.g2 ? gunOf(d.g2) : null;
    if (!gn) save.gun2 = '';
    else if (save.guns.includes(gn.id)) save.gun2 = gn.id;
    else if (g2Open() && save.credits >= gn.cost) { save.credits -= gn.cost; save.guns.push(gn.id); save.gun2 = gn.id; buzz('record'); }
    sfx('buy');
  }
  else if (d.gun) {
    const gn = gunOf(d.gun);
    if (save.guns.includes(gn.id)) { save.gun = gn.id; if (save.gun2 === gn.id) save.gun2 = ''; sfx('buy'); }
    else if (save.best >= gn.req && save.credits >= gn.cost) { save.credits -= gn.cost; save.guns.push(gn.id); save.gun = gn.id; sfx('buy'); buzz('record'); const r = b.getBoundingClientRect(); confetti(r.x + r.width / 2, r.y, 40); }
  }
  else if (d.shape) {
    const s = SHAPES.find(x => x.id === d.shape);
    if (save.owned.shape.includes(s.id)) save.shape = s.id;
    else if (!s.rank && save.credits >= s.cost) { save.credits -= s.cost; save.owned.shape.push(s.id); save.shape = s.id; sfx('buy'); }
  } else if (d.color) {
    const k = COLORS.find(x => x.id === d.color);
    if (save.owned.color.includes(k.id)) save.color = k.id;
    else if (!k.rank && save.credits >= k.cost) { save.credits -= k.cost; save.owned.color.push(k.id); save.color = k.id; sfx('buy'); }
  } else if (d.opt) {
    if (d.opt === 'sound') { save.opt.sound = !save.opt.sound; applyVol(); }
    else if (d.opt === 'shake') save.opt.shake = !save.opt.shake;
    else if (d.opt === 'tut') save.tut = 0;
    else if (d.opt === 'side') save.opt.side = save.opt.side === 'left' ? 'right' : 'left';
    else if (d.opt === 'auto') save.opt.auto = !save.opt.auto;
    else if (d.opt === 'aim') save.opt.aim = save.opt.aim === 'sling' ? 'direct' : 'sling';
    else if (d.opt === 'diag') { if (diagOn()) TGD.stop(); else { TGD.start(); dlog('game.start', { v: DIAG_VER, lang: EN ? 'en' : 'de' }); } diagBand(); }
    else if (d.opt === 'vib') { save.opt.vib = !save.opt.vib; if (save.opt.vib) buzz('special'); }
    else if (d.opt === 'lang') { save.opt.lang = EN ? 'de' : 'en'; persist(); location.reload(); return; }
    else if (d.opt === 'reset') {
      if (!resetArm) { resetArm = true; b.textContent = T('Wirklich?', 'Sure?'); setTimeout(() => { resetArm = false; if (tab === 'optionen') renderHangar(); }, 3000); return; }
      resetArm = false; save = defSave(); ensureMissions();
    }
  }
  if (diagOn() && (save.credits !== crB || save.stars !== starB)) { const k = Object.keys(d)[0]; dlog('game.buy', [k + ':' + d[k], crB - save.credits, save.best, save.stars !== starB ? starB - save.stars : 0]); }
  persist(); renderHangar();
});

// Vorschau im Hangar
const prev = $('prev'), pctx = prev.getContext('2d');
function drawPreview(t) {
  const r = prev.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  if (!r.width) return;
  const w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (prev.width !== w || prev.height !== h) { prev.width = w; prev.height = h; }
  pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.55, sc = Math.min(w, h) / 90;
  const co = colorOf();
  const gr = pctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.5);
  gr.addColorStop(0, co.a + '40'); gr.addColorStop(1, co.a + '00');
  pctx.fillStyle = gr; pctx.fillRect(0, 0, w, h);
  pctx.strokeStyle = co.a + '30'; pctx.lineWidth = d;
  for (let i = 1; i <= 3; i++) { pctx.beginPath(); pctx.ellipse(cx, cy + 28 * sc, i * 14 * sc, i * 3.5 * sc, 0, 0, TAU); pctx.stroke(); }
  drawShip(pctx, cx, cy + Math.sin(t * 1.5) * 2 * sc, sc, save.shape, save.color, -PI / 2 + Math.sin(t * 0.9) * 0.9, t);
}

// ================= Missionen, Ränge, Erfolge =================
const MIS = [
  { id: 'kills', t: 'Zerstöre {n} Gegner', key: 'kills', base: 60 },
  { id: 'bank', t: 'Erziele {n} Querschläger-Kills', key: 'bank', base: 15 },
  { id: 'boss', t: 'Besiege {n} Bosse', key: 'bosses', base: 1, w: 1.5 },
  { id: 'caps', t: 'Sammle {n} Bonus-Kapseln', key: 'caps', base: 5 },
  { id: 'orbs', t: 'Schieße {n} Plasmakugeln ab', key: 'orbs', base: 6 },
  { id: 'spec', t: 'Setze die Spezialwaffe {n}-mal ein', key: 'specials', base: 4 },
  { id: 'waech', t: 'Zerstöre {n} Wächter', key: 'waechter', base: 8 },
  { id: 'reach', t: 'Erreiche Welle {n}', key: 'wave', base: 7, run: true, w: 1.3 },
  { id: 'runcr', t: 'Sammle {n} Credits in einem Flug', key: 'credits', base: 150, run: true },
  { id: 'mods', t: 'Sammle {n} Module in einem Flug', key: 'mods', base: 3, run: true, w: 1.2 },
  { id: 'trick', t: 'Lande {n} Trickschüsse', key: 'trick', base: 4, w: 1.2, req: 3 },
  { id: 'combo', t: 'Erreiche eine Kette von {n} Abschüssen', key: 'combo', base: 15, run: true, req: 3 },
  { id: 'elite', t: 'Zerstöre {n} Elite-Gegner', key: 'elite', base: 3, w: 1.3, req: 17 },
  { id: 'frachter', t: 'Plündere {n} Schatzfrachter', key: 'frachter', base: 2, w: 1.3, req: 6 },
];
const ACH = [
  { id: 'w10', t: 'Erreiche Welle 10', k: 'best', n: 10, cr: 100 },
  { id: 'w20', t: 'Erreiche Welle 20', k: 'best', n: 20, cr: 250 },
  { id: 'w30', t: 'Erreiche Welle 30', k: 'best', n: 30, cr: 500 },
  { id: 'w45', t: 'Erreiche Welle 45', k: 'best', n: 45, cr: 900 },
  { id: 'w61', t: 'Überlebe den Ereignishorizont', k: 'best', n: 61, cr: 2500 },
  { id: 'k500', t: 'Zerstöre 500 Gegner', k: 'kills', n: 500, cr: 150 },
  { id: 'k5000', t: 'Zerstöre 5.000 Gegner', k: 'kills', n: 5000, cr: 700 },
  { id: 'b100', t: '100 Querschläger-Kills', k: 'bank', n: 100, cr: 200 },
  { id: 'b1000', t: '1.000 Querschläger-Kills', k: 'bank', n: 1000, cr: 900 },
  { id: 'boss10', t: 'Besiege 10 Bosse', k: 'bosses', n: 10, cr: 400 },
  { id: 'cap50', t: 'Sammle 50 Bonus-Kapseln', k: 'caps', n: 50, cr: 200 },
  { id: 'orb100', t: 'Schieße 100 Plasmakugeln ab', k: 'orbs', n: 100, cr: 250 },
  { id: 'c50', t: 'Kette von 50 Abschüssen', k: 'comboMax', n: 50, cr: 400 },
  { id: 'tr100', t: '100 Trickschüsse', k: 'trick', n: 100, cr: 300 },
  { id: 'fr20', t: 'Plündere 20 Schatzfrachter', k: 'frachter', n: 20, cr: 350 },
];
const RANK_NAMES = ['Kadett', 'Pilot', 'Leutnant', 'Staffelführer', 'Kommandant', 'Kapitän', 'Admiral', 'Legende'];
const rankTitle = r => RANK_NAMES[Math.min(RANK_NAMES.length - 1, Math.floor((r - 1) / 3))];
const xpNeed = r => 120 + 50 * (r - 1);
function rankInfo(xp) { let r = 1; while (xp >= xpNeed(r)) { xp -= xpNeed(r); r++; } return { r, cur: xp, need: xpNeed(r) }; }
const RANK_REW = { 3: { color: 'aurora' }, 5: { reroll: 1 }, 7: { shape: 'phantom' }, 10: { color: 'koenig' }, 12: { startMod: 1 } };
function rankRewardText(r) {
  const x = RANK_REW[r] || {}; let t = '+' + fmtN(75 * r) + ' Credits';
  if (x.color) t += T(', Lackierung ', ', paint ') + COLORS.find(c => c.id === x.color).name;
  if (x.shape) t += T(', Rumpf ', ', hull ') + SHAPES.find(c => c.id === x.shape).name;
  if (x.reroll) t += T(', +1 Neu würfeln pro Flug', ', +1 reroll per run');
  if (x.startMod) t += T(', Start mit Zufallsmodul', ', start with a random module');
  return t;
}
function applyRankUps() {
  const ri = rankInfo(save.xp), ups = [];
  while (save.rank < ri.r) {
    const r = ++save.rank, x = RANK_REW[r] || {};
    save.credits += 75 * r; diagInc('rang', 75 * r);
    if (x.color && !save.owned.color.includes(x.color)) save.owned.color.push(x.color);
    if (x.shape && !save.owned.shape.includes(x.shape)) save.owned.shape.push(x.shape);
    ups.push(r);
  }
  return ups;
}
const tier = () => Math.floor((save.misDone | 0) / 3);
const misDef = id => MIS.find(m => m.id === id);
const misText = m => misDef(m.id).t.replace('{n}', fmtN(m.n));
const misReward = m => Math.round(40 * (1 + tier() * 0.6) * (misDef(m.id).w || 1) / 5) * 5;
function newMission(excl) {
  const pool = MIS.filter(m => !excl.includes(m.id) && (save.best | 0) >= (m.req || 0)), m = pool[Math.random() * pool.length | 0];
  const n = m.id === 'reach' ? Math.max(m.base + 3 * tier(), Math.min((save.best | 0) + 1, 8 + 4 * tier())) : Math.round(m.base * (1 + 0.5 * tier()));
  return { id: m.id, n, prog: 0, done: false };
}
function ensureMissions() {
  save.mis = (save.mis || []).filter(m => misDef(m.id));
  while (save.mis.length < 3) save.mis.push(newMission(save.mis.map(m => m.id)));
}
function track(k, n) { G.rs[k] = (G.rs[k] | 0) + (n || 1); }
function runVal(key) {
  if (!G) return 0;
  if (key === 'wave') return G.wave;
  if (key === 'credits') return Math.floor(G.credits);
  if (key === 'combo') return G.comboMax;
  if (key === 'mods') return Object.values(G.mods).reduce((a, b) => a + b, 0);
  return G.rs[key] | 0;
}
function misLive(m) { const d = misDef(m.id); return d.run ? Math.max(m.prog, runVal(d.key)) : m.prog + runVal(d.key); }
const achVal = a => a.k === 'best' ? save.best : (save.stats[a.k] | 0);
// Deutsche Originale, gesichert bevor die englische Überlagerung sie ersetzt (für die zweisprachige Fortschrittsdatei)
const DE_ACH = Object.fromEntries(ACH.map(a => [a.id, a.t])), DE_RANKS = RANK_NAMES.slice();
// Freiwillige Fortschrittsdatei für die TrueGames-App. Im normalen Browser ungenutzt; das Spiel hängt nie davon ab.
// unlockedAt = erster Zeitpunkt, an dem ein Erfolg erreicht wurde (nicht das Abholen der Credits).
function writeTrueGamesProgress() {
  try {
    const X = window.QS_EN || {}, now = new Date().toISOString(), cut = t => String(t).slice(0, 60);
    save.achAt = save.achAt || {};
    const achievements = ACH.map(a => {
      if (achVal(a) >= a.n && !save.achAt[a.id]) save.achAt[a.id] = now;
      return { id: a.id, title: { de: cut(DE_ACH[a.id]), en: cut((X.ACH && X.ACH[a.id] && X.ACH[a.id].t) || DE_ACH[a.id]) }, unlockedAt: save.achAt[a.id] || null };
    });
    const ri = rankInfo(save.xp | 0), ti = Math.min(DE_RANKS.length - 1, Math.floor((ri.r - 1) / 3));
    const out = JSON.stringify({ v: 1, updatedAt: now, xp: save.xp | 0, level: ri.r,
      levelTitle: { de: DE_RANKS[ti], en: (X.RANK_NAMES || DE_RANKS)[ti] }, achievements,
      stats: { bestWave: { label: { de: 'Beste Welle', en: 'Best wave' }, value: save.best | 0 } } });
    if (out.length <= 65536) localStorage.setItem('truegames.progress', out);
  } catch (e) {}
}
function misTab() {
  const ri = rankInfo(save.xp);
  let h = `<div class="rankc"><div class="rk">${ri.r}</div><div class="ri"><b>${rankTitle(ri.r)} · ${T('Rang', 'Rank')} ${ri.r}${save.prest ? ' <span class="hz">' + '★'.repeat(Math.min(5, save.prest)) + (save.prest > 5 ? '+' : '') + '</span>' : ''}</b><div class="prog xp"><i style="width:${ri.cur / ri.need * 100}%"></i></div>
  <p>${fmtN(ri.cur)} / ${fmtN(ri.need)} ${T('EP · Nächster Rang', 'XP · Next rank')}: ${rankRewardText(ri.r + 1)}</p></div></div><h2>${T('Missionen', 'Missions')}</h2>`;
  h += save.mis.map((m, i) => {
    const p = Math.min(m.prog, m.n);
    return `<div class="row${m.done ? ' ready' : ''}"><div class="ri"><div class="rh"><b>${misText(m)}</b><span class="lv">${fmtN(p)} / ${fmtN(m.n)}</span></div><div class="prog"><i style="width:${p / m.n * 100}%"></i></div><p>${T('Belohnung', 'Reward')}: ${fmtN(misReward(m))} Credits · 50 ${T('EP', 'XP')}</p></div>
    ${m.done ? `<button class="buy claim" data-claim="${i}">${T('Abholen', 'Claim')}</button>` : ''}</div>`;
  }).join('');
  h += '<h2>' + T('Erfolge', 'Achievements') + '</h2>' + ACH.map(a => {
    const v = Math.min(achVal(a), a.n), got = save.ach[a.id], ok = v >= a.n;
    return `<div class="row${ok && !got ? ' ready' : ''}${got ? ' doneA' : ''}"><div class="ri"><div class="rh"><b>${a.t}</b><span class="lv">${got ? T('Erledigt', 'Done') : fmtN(v) + ' / ' + fmtN(a.n)}</span></div>${got ? '' : `<div class="prog"><i style="width:${v / a.n * 100}%"></i></div>`}<p>${fmtN(a.cr)} Credits</p></div>
    ${ok && !got ? `<button class="buy claim" data-ach="${a.id}">${T('Abholen', 'Claim')}</button>` : ''}</div>`;
  }).join('');
  return h;
}
function claim(b) {
  const old = save.credits; let pay = 0, label = '';
  if (b.dataset.ach) { const a = ACH.find(x => x.id === b.dataset.ach); if (save.ach[a.id] || achVal(a) < a.n) return; save.ach[a.id] = true; pay = a.cr; label = T('Erfolg: ', 'Achievement: ') + a.t; }
  else {
    const i = +b.dataset.claim, m = save.mis[i]; if (!m || !m.done) return;
    pay = misReward(m); label = 'Mission: ' + misText(m);
    save.misDone = (save.misDone | 0) + 1; save.xp += 50;
    save.mis.splice(i, 1, newMission(save.mis.map(x => x.id)));
  }
  save.credits += pay; diagInc(b.dataset.ach ? 'erfolg' : 'mission', pay);
  const ups = applyRankUps();
  persist();
  const r = b.getBoundingClientRect();
  coinBurst(r.x + r.width / 2, r.y + r.height / 2, $('hgCred'), 14);
  confetti(r.x + r.width / 2, r.y, 40); sfx('buy'); buzz('pick');
  renderHangar();
  countUp($('hgCred'), old, save.credits, 900);
  if (ups.length) setTimeout(() => { toast(T('Rang ' + save.rank + ' erreicht!', 'Rank ' + save.rank + ' reached!'), ups.map(rankRewardText).join(' · '), '#ffd23f', RANK_NAMES); confetti(innerWidth / 2, innerHeight * 0.3, 90); buzz('record'); }, 500);
  else toast('+' + fmtN(pay) + ' Credits', label, '#ffd23f', ['+' + fmtN(pay) + ' Credits']);
}

// ================= Tägliche Belohnung =================
const DAILY = [50, 75, 100, 150, 200, 300, 500];
const dayStr = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
function checkDaily() {
  const today = dayStr(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
  if (save.daily.last === today) return;
  const day = save.daily.last === dayStr(y) ? save.daily.streak % 7 + 1 : 1;
  $('dayRow').innerHTML = DAILY.map((v, i) => `<div class="day${i + 1 < day ? ' past' : ''}${i + 1 === day ? ' now' : ''}"><span>${T('Tag', 'Day')} ${i + 1}</span><b>${v}</b></div>`).join('');
  $('dailyBtn').textContent = T('Abholen: ', 'Claim: ') + DAILY[day - 1] + ' Credits';
  $('dailyBtn').onclick = () => {
    const old = save.credits;
    save.credits += DAILY[day - 1]; diagInc('taeglich', DAILY[day - 1]); save.daily = { last: today, streak: day }; persist();
    const r = $('dailyBtn').getBoundingClientRect();
    show('daily', false);
    coinBurst(r.x + r.width / 2, r.y, $('hgCred'), 16); confetti(r.x + r.width / 2, r.y, 60); initAudio(); sfx('buy'); buzz('record');
    renderHangar(); countUp($('hgCred'), old, save.credits, 900);
  };
  show('daily', true);
}

// ================= Belohnungs-Slot =================
const SYM = {
  gem: '<svg viewBox="0 0 40 40"><path d="M20 3 L35 20 L20 37 L5 20 Z" fill="#ffd23f" stroke="#fff3b0" stroke-width="2"/><path d="M20 3 L26 20 L20 37 L14 20 Z" fill="#ffe27a"/></svg>',
  star: '<svg viewBox="0 0 40 40"><path d="M20 3 L25 15 L38 16 L28 25 L31 38 L20 31 L9 38 L12 25 L2 16 L15 15 Z" fill="#3ef0ff" stroke="#d8fcff" stroke-width="2" stroke-linejoin="round"/></svg>',
  bolt: '<svg viewBox="0 0 40 40"><path d="M24 2 L8 23 L19 23 L15 38 L32 16 L21 16 Z" fill="#ff5fb0" stroke="#ffd0e8" stroke-width="2" stroke-linejoin="round"/></svg>',
  cell: '<svg viewBox="0 0 40 40"><rect x="9" y="6" width="22" height="30" rx="6" fill="#0a1026" stroke="#a8ff4f" stroke-width="3"/><rect x="14" y="14" width="12" height="17" rx="2" fill="#a8ff4f"/><rect x="16" y="2" width="8" height="5" rx="2" fill="#a8ff4f"/></svg>',
};
const SYMK = Object.keys(SYM);
function slotReset() {
  const reels = $('reels').querySelectorAll('.strip');
  reels.forEach(st => { st.style.transition = 'none'; st.style.transform = 'translateY(0)'; st.innerHTML = SYM[SYMK[Math.random() * 4 | 0]]; });
  $('slotRes').textContent = T('Basis: ', 'Base: ') + fmtN(slotBase()) + T(' Credits · 2 gleiche ×2 · 3 gleiche ×5', ' credits · 2 of a kind ×2 · 3 of a kind ×5');
  $('slotRes').className = '';
  $('spin').hidden = false; $('spin').disabled = false; $('oAct').hidden = true;
}
const slotBase = () => 10 + (G ? G.wave : 1) * 3;
$('spin').addEventListener('click', () => {
  if (!G || $('spin').disabled) return;
  initAudio(); $('spin').disabled = true;
  const r0 = SYMK[Math.random() * 4 | 0], r1 = Math.random() < 0.4 ? r0 : SYMK[Math.random() * 4 | 0];
  const r2 = Math.random() < 0.28 ? r0 : Math.random() < 0.2 ? r1 : SYMK[Math.random() * 4 | 0];
  const res = [r0, r1, r2];
  const strips = $('reels').querySelectorAll('.strip');
  strips.forEach((st, i) => {
    const seq = Array.from({ length: 19 }, () => SYMK[Math.random() * 4 | 0]).concat(res[i]);
    st.innerHTML = seq.map(k => SYM[k]).join('');
    st.style.transition = 'none'; st.style.transform = 'translateY(0)'; void st.offsetWidth;
    st.style.transition = 'transform ' + (1 + i * 0.45) + 's cubic-bezier(.12,.75,.2,1)';
    st.style.transform = 'translateY(calc(-19 * var(--rh)))';
  });
  let ticks = 0; const ti = setInterval(() => { sfx('boing'); if (++ticks > 16) clearInterval(ti); }, 110);
  setTimeout(() => {
    clearInterval(ti);
    const same = res[0] === res[1] && res[1] === res[2] ? 3 : (res[0] === res[1] || res[1] === res[2] || res[0] === res[2]) ? 2 : 1;
    const mult = same === 3 ? 5 : same === 2 ? 2 : 1, pay = slotBase() * mult;
    save.credits += pay; diagInc('slot', pay); persist();
    const el = $('slotRes');
    el.textContent = (same === 3 ? 'Jackpot! ' : same === 2 ? T('Paar! ', 'Pair! ') : '') + '+' + fmtN(pay) + ' Credits';
    el.className = same === 3 ? 'jack' : same === 2 ? 'win' : '';
    const r = $('reels').getBoundingClientRect();
    if (mult > 1) { confetti(r.x + r.width / 2, r.y, same === 3 ? 140 : 50); buzz(same === 3 ? 'boss' : 'record'); }
    coinBurst(r.x + r.width / 2, r.y + r.height / 2, $('oCr'), mult > 1 ? 18 : 8);
    countUp($('oCr'), Math.floor(G.credits), Math.floor(G.credits) + pay, 800);
    sfx('buy');
    $('spin').hidden = true; $('oAct').hidden = false;
  }, 2050);
});

// ================= Effektebene (Konfetti, Münzen) =================
const fxc = $('fx'), fctx = fxc.getContext('2d');
let fxP = [], fxCoins = [], fxDirty = false;
function fxSize() { fxc.width = Math.round(VW * DPR); fxc.height = Math.round(VH * DPR); }
function confetti(x, y, n) {
  const cols = ['#ffd23f', '#3ef0ff', '#ff5fb0', '#a8ff4f', '#c45bff', '#ffffff'];
  for (let i = 0; i < n && fxP.length < 400; i++) fxP.push({ x, y, vx: rnd(-1, 1) * rnd(80, 380), vy: -rnd(180, 620), rot: rnd(0, TAU), vr: rnd(-12, 12), w: rnd(5, 9), h: rnd(8, 14), col: cols[i % cols.length], life: rnd(1.4, 2.4) });
}
function coinBurst(x, y, toEl, n) {
  const b = toEl.getBoundingClientRect();
  for (let i = 0; i < n; i++) fxCoins.push({ x0: x, y0: y, x1: b.x + b.width / 2, y1: b.y + b.height / 2, t: -i * 0.04, dur: 0.75, cx: rnd(-90, 90), cy: rnd(-170, -60), el: toEl });
}
function countUp(el, from, to, ms) {
  const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = fmtN(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function drawFx(dt) {
  if (!fxP.length && !fxCoins.length) { if (fxDirty) { fctx.setTransform(1, 0, 0, 1, 0, 0); fctx.clearRect(0, 0, fxc.width, fxc.height); fxDirty = false; } return; }
  fxDirty = true;
  const c = fctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fxc.width, fxc.height); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const p of fxP) {
    p.vy += 900 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.rot * 1.3)), p.w, p.h * Math.abs(Math.cos(p.rot * 1.3)) + 1); c.restore();
  }
  fxP = fxP.filter(p => p.life > 0 && p.y < VH + 40);
  c.globalAlpha = 1;
  for (const k of fxCoins) {
    k.t += dt; if (k.t < 0) continue;
    const u = Math.min(1, k.t / k.dur), e = u * u * (3 - 2 * u), v = 1 - e;
    const x = v * v * k.x0 + 2 * v * e * (k.x0 + k.cx) + e * e * k.x1, y = v * v * k.y0 + 2 * v * e * (k.y0 + k.cy) + e * e * k.y1;
    c.save(); c.translate(x, y); c.rotate(PI / 4); c.fillStyle = '#ffd23f'; c.strokeStyle = '#fff3b0'; c.lineWidth = 1.5; c.fillRect(-5, -5, 10, 10); c.strokeRect(-5, -5, 10, 10); c.restore();
    if (u >= 1 && !k.done) { k.done = true; coin(); const p = k.el.closest('.cred') || k.el; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
  }
  fxCoins = fxCoins.filter(k => !k.done);
}

// ================= Installieren (PWA) =================
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('installBtn').hidden = false; });
$('installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  try { deferredPrompt.prompt(); await deferredPrompt.userChoice; } catch (e) {}
  deferredPrompt = null; $('installBtn').hidden = true;
});
try { if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}

// ================= Hauptschleife =================
let last = performance.now();
function frame(now) {
  const last0 = last, dt = Math.min(0.033, (now - last) / 1000); last = now;
  try {
    if (state !== bandSt) { bandSt = state; diagBand(); }
    if (state === 'play' && G) { update(dt); hud(); if (G.dg) diagFrame(dt, (now - last0) / 1000); }
    render(state === 'pause' || state === 'cards' ? 0 : dt);
    if (state === 'menu' && !$('hangar').hidden) drawPreview(now / 1000);
    drawFx(dt);
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
// Englische Überlagerung: lang-en.js in die Datentabellen einmischen (nach id, Schlüssel oder Index)
function applyEN(X) {
  if (!X) return;
  const byId = (arr, o) => { for (const it of arr) if (it && o[it.id]) Object.assign(it, o[it.id]); };
  const byKey = (obj, o) => { for (const k in o) if (obj[k] && typeof obj[k] === 'object') Object.assign(obj[k], o[k]); else if (k in obj) obj[k] = o[k]; };
  const byIdx = (arr, o) => o.forEach((v, i) => { if (v == null || arr[i] == null) return; if (typeof v === 'object') Object.assign(arr[i], v); else arr[i] = v; });
  [[UPS, 'UPS'], [SPECIALS, 'SPECIALS'], [GUNS, 'GUNS'], [DEF, 'DEF'], [PARTS, 'PARTS'], [PILOTS, 'PILOTS'], [HAZ, 'HAZ'], [PERKS, 'PERKS'], [SHAPES, 'SHAPES'], [COLORS, 'COLORS'], [MIS, 'MIS'], [ACH, 'ACH']].forEach(([a, k]) => X[k] && byId(a, X[k]));
  [[INTEL, 'INTEL'], [ELITE, 'ELITE'], [BOOSTS, 'BOOSTS'], [INSTANTS, 'INSTANTS'], [MODS, 'MODS'], [EVENTS, 'EVENTS']].forEach(([o, k]) => X[k] && byKey(o, X[k]));
  [[SECTORS, 'SECTORS'], [RAR, 'RAR'], [RANK_NAMES, 'RANK_NAMES']].forEach(([a, k]) => X[k] && byIdx(a, X[k]));
  if (X.SYN) X.SYN.forEach((n, i) => { if (SYN[i]) SYN[i][2] = n; });
  for (const sel in X.html || {}) {
    const [q, attr] = sel.split('@'), el = document.querySelector(q);
    if (!el) continue;
    if (attr) el.setAttribute(attr, X.html[sel]); else el.innerHTML = X.html[sel];
  }
}
function boot(data) {
  if (EN) applyEN(window.QS_EN);
  loadSave(data && data.save);
  ensureMissions();
  resize(); bgFrom = bgTo = secOf(save.best) % SECTORS.length;
  if (save.mis.some(m => m.done)) tab = 'missionen';
  renderHangar();
  checkDaily();
  if (TGD) {
    // ?diag=1 fragt einmal, ob die Diagnose eingeschaltet werden soll
    if (/[?&]diag=1\b/.test(location.search) && !diagOn() && confirm(T('Diagnose einschalten? Das Spiel speichert dann technische Einträge in diesem Browser. Details unter Optionen.', 'Switch on diagnostics? The game then stores technical entries in this browser. Details under Options.'))) { TGD.start(); dlog('game.start', { v: DIAG_VER, lang: EN ? 'en' : 'de' }); }
    diagBand();
  }
  requestAnimationFrame(t => { last = t; frame(t); });
}
addEventListener('resize', () => { resize(); });
if (location.search.includes('debug')) window.__dbg = { G: () => G, boss: () => spawnBoss(), dmg: n => damage(n), ray: a => rayPath(a, 2, 1500), seg: segDist, spawnE: (t, x, y, el) => { const e = mkEnemy(t, x, y); if (el) { e.elite = el; if (el === 'gummi') e.gummi = true; if (el === 'panzer') e.plates = true; } G.en.push(e); return e.type; }, ev: t => startEvent(t), addMod: k => addMod(k), kill: (e, s) => kill(e, s), setWave: n => { G.wave = n - 1; G.queue = []; G.en = []; G.between = 0.01; } };
window.claude?.hot?.snapshot?.(() => ({ save }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
