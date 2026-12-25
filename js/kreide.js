'use strict';
// Querschläger: Kreidedimension, Ablauf: Einstieg im Flug, Geschichte, Eingabe, Belohnung, Kreidetafel im Hangar.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).
// Solange die Mission läuft, ist state 'kreide'. Der Flug in G steht still und bleibt unverändert.

// K: laufende Mission. art: story, besuch (im Flug, 2 Bilder) oder uebung (Hangar, 1 Bild). ph: loch, text, spiel, fertig, weg, tuer, heim, karte
let K = null;
const KR_AB = 11, KR_WIEDER = 17; // erste Pause ab Welle 11, spätere Besuche ab Welle 17
const krName = i => (CAT.KREIDE || LANG.de.KREIDE)[KR.RAEUME[i].id].n;
const krSumme = () => KR.RAEUME.reduce((a, d) => a + (save.kreide.w[d.id] | 0), 0);
const krOffen = i => i < KR.STORY ? save.kreide.fertig || i < save.kreide.raum : save.kreide.fertig && krSumme() >= KR.RAEUME[i].ab;
const krRm = () => RM || !save.opt.shake;

// ---- Einstieg im Flug
/** Nach einer Welle: Ist ein Schwarzes Loch fällig? */
function kreideFaellig() {
  const g = G, k = save.kreide; if (!g || g.dead || g.tut || g.kr || g.cardsPending > 0) return false;
  return k.gesehen ? g.wave >= KR_WIEDER : g.wave >= KR_AB;
}
/** Wird in der Kampfpause aufgerufen. Beim ersten Mal zieht das Loch das Schiff hinein, später fragt es. */
function kreideOeffnen() {
  const g = G; g.kr = 1; g.krT = 0; g.firing = false; pid = null; save.kreide.lauf = save.kreide.gesehen ? { art: 'frage', liste: [], fehl: 0 } : null; snapRun('end');
  krFrage();
}
function krFrage() {
  if (!save.kreide.gesehen) { save.kreide.gesehen = 1; kreideStart('story', 'flug'); return; }
  K = { art: 'frage', von: 'flug', ph: 'loch', t: 0, wahl: true }; krRein();
  const st = !save.kreide.fertig;
  krKarte(msg('kr_loch_t'), msg(st ? 'kr_loch_s' : 'kr_loch_d'), [[msg('kr_hinein'), () => kreideStart(st ? 'story' : 'besuch', 'flug')], [msg('kr_vorbei'), krZurueck]]);
}
function krRein() {
  hideMsg(); state = 'kreide'; hudCache = {};
  for (const id of ['hud', 'spBtn', 'combo', 'bossbar', 'hangar', 'cont', 'krSay', 'krCard']) show(id, false);
  $('chips').innerHTML = ''; $('tut').hidden = true; show('krHud', false);
}
/** Startet eine Mission. liste: Raumnummern, nur für die Übung nötig. l: Zwischenstand aus save.kreide.lauf. */
function kreideStart(art, von, liste, l = {}) {
  initAudio(); const k = save.kreide;
  if (!liste) {
    if (art === 'story') liste = [0, 1, 2, 3, 4];
    else { const alle = KR.RAEUME.map((_, i) => i).filter(i => i !== 4 && krOffen(i)), neu = alle.filter(i => i >= KR.STORY); liste = []; while (liste.length < 2) { const p = (neu.length > 1 ? neu : alle).filter(i => !liste.includes(i)); liste.push(p[Math.random() * p.length | 0]); } }
  }
  const pos = art === 'story' ? Math.min(k.raum, 4) : 0;
  K = { art, von, liste, pos, fehl: l.fehl | 0, daneben: l.daneben | 0, sterne: l.sterne | 0, vor: l.vor | 0, rest: l.daneben || l.fehl ? { an: l.an | 0, treffer: l.treffer | 0 } : null, zeit: 0, ph: '', t: 0, texte: [], hin: null, R: null, wackel: 0, stufe: 0 };
  krLos(false); krRein(); krSichern(); if (document.fonts) document.fonts.load('700 40px "QS Kreide"').catch(() => {});
  if (von === 'flug') { K.ph = 'loch'; sfx('loch'); buzz('boss'); krLeiste(); } else krRaum(true);
}
/** Zwischenstand nur für Missionen im Flug. Der laufende Raum beginnt beim Fortsetzen neu. */
function krSichern(fertig) {
  const l = K.liste.slice(K.pos + (fertig ? 1 : 0));
  save.kreide.lauf = K.von === 'flug' ? { art: K.sieg || !l.length ? 'lohn' : K.art, liste: l, fehl: K.fehl, sterne: K.sterne, neu: K.neu ? 1 : 0, vor: K.art === 'story' ? 0 : K.vor + K.pos + (fertig ? 1 : 0), daneben: K.daneben, an: K.rest ? K.rest.an : 0, treffer: K.rest ? K.rest.treffer : 0 } : null; persist();
}
/** Nach dem Neuladen im Flug: Mission dort fortsetzen, wo sie war. Gibt true zurück, wenn eine lief. */
function kreideFortsetzen() {
  const l = save.kreide.lauf; if (!l || !G) return false;
  G.kr = 1; if (l.art === 'frage') { krFrage(); return true; }
  if (l.art === 'lohn') { K = { art: 'besuch', von: 'flug', ph: 'heim', t: 0, sterne: l.sterne, neu: l.neu }; krRein(); krLohn(); return true; }
  kreideStart(l.art, 'flug', l.art === 'story' ? null : l.liste, l); return true;
}

// ---- Räume
const krIdx = () => K.liste[K.pos];
/** rest: was vom letzten Versuch stehen bleibt */
function krRaum(erzaehlen, rest) {
  const i = krIdx(), hilfe = K.fehl >= 2; K.zeit = rest ? -1e9 : 0; // Bestzeit nur für Versuche ohne Rest vom letzten Mal
  K.R = KR.neuerRaum(i, { an: rest ? rest.an : 0, treffer: rest ? rest.treffer : 0, daneben: K.daneben, hilfe }); K.R.top = Math.min(-20, KB.mass().top - 10); K.hin = null; K.sperre = 0.35; K.aus = false;
  K.stufe = K.art === 'story' ? i : 0; K.ph = 'spiel'; K.t = 0; krLeiste();
  if (K.art === 'story' && erzaehlen) {
    const z = i === 0 ? ['kr_s1_1', 'kr_s1_2', 'kr_s1_3'] : [`kr_s${i + 1}_1`, `kr_s${i + 1}_2`];
    if (K.weiter) z.unshift('kr_willkommen'); K.weiter = false;
    krText(z, () => { K.ph = 'spiel'; K.t = 0; });
  } else if (K.art === 'besuch' && erzaehlen && K.pos + K.vor === 0) krText(['kr_besuch'], () => { K.ph = 'spiel'; K.t = 0; });
  else { K.ph = 'spiel'; K.t = 0; }
}
function krText(keys, danach, knopf) {
  K.ph = 'text'; K.t = 0; K.texte = keys.slice(); K.danach = danach; K.knopf = knopf; krZeile();
}
function krZeile() {
  const s = msg(K.texte[0]); $('krSayT').textContent = s; $('krSayW').textContent = K.knopf && K.texte.length === 1 ? msg(K.knopf) : msg('kr_tippen'); K.zeileT = 0; sfx('plapper');
  const { k, oy } = KB.mass(); show('krSay', true); $('krSay').style.top = Math.round(Math.max(ST + 70, oy + 130 * k)) + 'px';
}
$('krSay').addEventListener('click', () => {
  if (!K || K.ph !== 'text' || state !== 'kreide' || K.zeileT < 0.25) return;
  K.texte.shift(); if (K.texte.length) { krZeile(); return; }
  show('krSay', false); const f = K.danach; K.danach = null; if (f) f();
});
function krLeiste() {
  show('krHud', true); const l = K.liste;
  $('krTitel').textContent = K.art === 'uebung' ? krName(l[0]) : K.ph === 'loch' ? '' : msg('kr_raum', { n: K.vor + K.pos + 1, m: K.vor + l.length });
  $('krSkip').hidden = K.art !== 'story'; $('krSkip').textContent = msg('kr_ueberspringen'); K.skipT = 0; $('krPauseBtn').hidden = K.ph === 'loch';
}
$('krSkip').addEventListener('click', () => {
  if (!K || state !== 'kreide' || K.art !== 'story') return;
  if (!K.sieg && !K.skipT) { K.skipT = 3; $('krSkip').textContent = msg('kr_wirklich'); return; }
  krEnde();
});
/** Ist die Belohnung schon verdient? */
const krSicher = () => K.sieg || K.von === 'flug' && !!save.kreide.lauf && save.kreide.lauf.art === 'lohn';
/** Mission verlassen. Eine verdiente Belohnung bleibt. */
function krEnde() { const v = K.von; if (K.sieg) { krHeim(); return; } if (krSicher()) { krLohn(); return; } if (v === 'flug') krZurueck(); else krHangar(); }
function krZurueck() {
  save.kreide.lauf = null; krLos(false); K = null; KB.frei(); for (const id of ['krHud', 'krSay', 'krCard']) show(id, false);
  hudCache = {}; show('hud', true); show('spBtn', true); state = 'play'; G.between = Math.max(1.6, G.cardsPending + 1); snapRun('end'); hud();
}
function krHangar() {
  save.kreide.lauf = null; krLos(false); K = null; KB.frei(); for (const id of ['krHud', 'krSay', 'krCard']) show(id, false);
  state = 'menu'; tab = 'tafel'; persist(); renderHangar(); show('hangar', true); swReload();
}
/** Karte mit Überschrift, Text und Knöpfen. knoepfe: [[Text, Aktion], ...], der erste ist der wichtigste. */
function krKarte(titel, txt, knoepfe, html) {
  $('krCardT').textContent = titel; $('krCardD').textContent = txt; $('krCardX').innerHTML = html || '';
  const box = $('krCardB'); box.innerHTML = '';
  knoepfe.forEach(([t, f], i) => { const b = document.createElement('button'); b.className = i ? 'ghost' : 'main'; b.textContent = t; b.addEventListener('click', () => { if (performance.now() - K.karteT < 350) return; show('krCard', false); sfx('buy'); f(); }); box.appendChild(b); });
  K.karteT = performance.now(); show('krCard', true);
}
function krPause() {
  if (state !== 'kreide' || !K || !$('krCard').hidden || K.pause || K.ph === 'loch' || K.ph === 'heim' || K.ph === 'karte') return;
  K.pause = true; krLos(false); const say = !$('krSay').hidden; show('krSay', false);
  krKarte(msg('kr_pause'), msg(K.von === 'flug' && krSicher() ? 'kr_pause_l' : K.von === 'flug' ? 'kr_pause_d' : 'kr_pause_h'), [[msg('kr_weiter'), () => { K.pause = false; K.sperre = 0.35; show('krSay', say); initAudio(); }], [msg(K.von === 'flug' ? 'kr_verlassen' : 'kr_zur_tafel'), () => { K.pause = false; krEnde(); }]]);
}
$('krPauseBtn').addEventListener('click', krPause);
/** Kurzer Hinweis auf der Tafel, folgt dem Ort des Ereignisses. */
function krHinweis(t, x, y, col) { K.hin = { t, x, y: Math.max(y - 38, KB.mass().top + 90), z: 0, col: col || KB.W0 }; }
const KR_MELD = {
  schuss: () => { sfx('kritz'); }, prall: () => sfx('tock'), daneben: () => { sfx('wisch1'); K.wackel = 0.12; K.daneben = K.R.daneben; krSichern(); },
  glimmt: (x, y) => { if (!K.glimm) krHinweis(msg('kr_glimmt'), x, y, KB.BL); K.glimm = 1; }, erlischt: (x, y) => { sfx('wisch1'); krHinweis(msg('kr_erlischt'), x, y, KB.PK); },
  hohl: (x, y) => { sfx('quietsch'); krHinweis(msg('kr_wand'), x, y, KB.YE); }, hohl2: (x, y) => { sfx('quietsch'); krHinweis(msg('kr_wand2'), x, y, KB.YE); },
  rueck: (x, y) => { sfx('radier'); buzz('tick'); krHinweis(msg('kr_rueck'), x, y + 90, KB.YE); },
  kritzel: () => sfx('quietsch'), radiert: () => { sfx('radier'); buzz('tick'); }, tropfen: () => sfx('tock'),
  wisch: () => sfx('wisch1'), saugt: (x, y) => { sfx('wisch1'); krHinweis(msg('kr_saugt'), 200, K.R.boss.y + 128, KB.YE); }, seite: (x, y) => { sfx('quietsch'); krHinweis(msg('kr_seite'), 200, K.R.boss.y + 128, KB.PK); },
  stueck: () => { sfx('radier'); buzz('pick'); K.wackel = 0.25; }, nass: (x, y) => { sfx('platsch'); buzz('hull'); krHinweis(msg('kr_nass'), x, y - 30, KB.BL); },
  tuer: () => { sfx('big'); buzz('boss'); K.wackel = 0.5; krHinweis(msg('kr_tuer'), 200, 330, KB.YE); },
  stern: () => { sfx('stern', K.R.s.filter(s => s.an).length - 1); buzz('tick'); },
  weg: () => { sfx('wisch'); buzz('hull'); K.fehl++; K.ph = 'weg'; K.t = 0; K.zielt = null; K.daneben = K.R.daneben; const B = K.R.boss; K.rest = { an: B && B.hp > 0 ? 0 : Math.floor(K.R.best / 2), treffer: B ? Math.floor((B.max - B.hp) / 2) : 0 }; krSichern(); },
  fertig: () => { K.ph = 'fertig'; K.t = 0; K.zielt = null; sfx('bild'); buzz('record'); krWerten(); }
};
function krWerten() {
  const i = krIdx(), k = save.kreide, id = KR.RAEUME[i].id; K.note = K.gemalt ? 0 : K.R.hilfe ? 1 : KR.wertung(K.R);
  if (K.note > (k.w[id] | 0)) k.w[id] = K.note;
  K.best = K.note === 3 && K.zeit > 0; K.ziel = false; if (K.best) { K.zeit = Math.round(K.zeit * 10) / 10; K.ziel = K.zeit <= KR.zielzeit(KR.RAEUME[i]); const q = K.zeit; K.rekord = !!k.z[id] && q < k.z[id]; if (!k.z[id] || q < k.z[id]) k.z[id] = q; }
  if (K.art === 'story' && i >= k.raum) k.raum = i + 1;
  // Nach dem Finale zählt der Abschluss sofort. Überspringen oder Schließen im Schlusstext kostet nichts.
  if (K.art === 'story' && i === KR.STORY - 1) { K.sieg = true; K.neu = !k.fertig; k.fertig = 1; k.raum = KR.STORY; save.stats.kreide = 1; if (!save.owned.shape.includes('kreide')) save.owned.shape.push('kreide'); }
  K.sterne += K.note; K.fehl = 0; K.daneben = 0; K.rest = null;
  save.stats.kreideSterne = Math.max(save.stats.kreideSterne | 0, krSumme()); krSichern(true);
}
function krWeiter() {
  K.gemalt = false; K.pos++;
  if (K.pos < K.liste.length) { krRaum(true); return; }
  K.pos = K.liste.length - 1;
  if (K.art === 'story') krText(['kr_e1', 'kr_e2'], () => { K.ph = 'tuer'; K.t = 0; sfx('charged'); show('krHud', false); }, 'kr_ja');
  else if (K.art === 'besuch') { K.ph = 'heim'; K.t = 0; show('krHud', false); krLohn(); }
  else krErgebnis();
}
function krErgebnis() {
  const i = krIdx(), n = K.R.daneben, nx = KR.RAEUME.findIndex((_, j) => j > i && krOffen(j)); K.ph = 'karte';
  krKarte(krName(i), n === 1 ? msg('kr_fehlschuss') : msg('kr_fehlschuesse', { n }), [
    ...(nx > 0 ? [[msg('kr_naechstes'), () => kreideStart('uebung', 'hangar', [nx])]] : []), [msg('kr_nochmal'), () => kreideStart('uebung', 'hangar', [i])], [msg('kr_zur_tafel'), krHangar]],
  `<div class="krSt">${'★'.repeat(K.note)}<i>${'★'.repeat(3 - K.note)}</i></div><p>${msg(K.R.hilfe ? 'kr_sterne_hilfe' : 'kr_sterne_info')}</p>${K.best ? `<p>${msg(K.rekord ? 'kr_rekord' : 'kr_zeit', { t: fmtD(K.zeit, 1), b: fmtD(save.kreide.z[KR.RAEUME[i].id], 1) })}</p>` : ''}<p${K.ziel ? ' class="krNeu"' : ''}>${msg(K.ziel ? 'kr_ziel_ja' : 'kr_ziel', { t: KR.zielzeit(KR.RAEUME[i]) })}</p>`);
}
/** Credits: wie ein Schatzfrachter, dazu 10 je Wertungsstern. */
const krPreis = (welle, sterne) => 20 + 6 * welle + 10 * (sterne | 0);
/** Belohnung im Flug: Credits, dazu ein Modul oder 40 % Hülle. */
function krLohn() {
  const g = G, n = krPreis(g.wave, K.sterne), neu = K.neu; save.kreide.lauf = { art: 'lohn', liste: [], fehl: 0, sterne: K.sterne, neu: neu ? 1 : 0 }; persist(); K.ph = 'heim'; show('krHud', false);
  const nimm = f => () => { cr('kreide', n); for (let i = 0; i < 5; i++) setTimeout(coin, i * 70); f(); krZurueck(); toast('+' + n + ' Credits', msg('kr_name'), '#ffe07a', ['+' + n + ' Credits']); };
  const hull = nimm(() => { g.hull = Math.min(g.st.hull, g.hull + g.st.hull * 0.4); }), modul = nimm(() => { g.cardsPending = 0.6; });
  krKarte(msg(neu ? 'kr_heim' : 'kr_lohn_t'), neu ? msg('kr_heim_d') : msg('kr_lohn_d', { n }), pickMods(1).length ? [[msg('kr_lohn_mod'), modul], [msg('kr_lohn_hull'), hull]] : [[msg('kr_lohn_hull'), hull]],
    neu ? `<p class="krNeu">${msg('kr_heim_neu')}</p><p>${msg('kr_lohn_d', { n })}</p>` : '');
}
function krHeim() {
  K.ph = 'heim'; K.t = 0; show('krHud', false); show('krSay', false); confetti(innerWidth / 2, innerHeight * 0.35, 90); sfx('trick'); buzz('record');
  K.spaeter = 1; // Karte erst nach dem Konfetti
}
function krHeimKarte() {
  if (K.von === 'flug') { krLohn(); return; }
  krKarte(msg('kr_heim'), msg('kr_heim_h'), [[msg('kr_zur_tafel'), krHangar]], K.neu ? `<p class="krNeu">${msg('kr_heim_neu')}</p>` : '');
}

// ---- Schleife und Zeichnung
function krFrame(dt) {
  if (!K) return; const c = ctx, k = K; if (k.pause) dt = 0;
  k.t += dt; k.zeileT = (k.zeileT || 0) + dt; k.wackel = Math.max(0, k.wackel - dt || 0); k.sperre = Math.max(0, (k.sperre || 0) - dt);
  if (k.skipT > 0) { k.skipT -= dt; if (k.skipT <= 0) { k.skipT = 0; $('krSkip').textContent = msg('kr_ueberspringen'); } }
  if (k.spaeter > 0 && (k.spaeter -= dt) <= 0) { krHeimKarte(); return; }
  if (k.ph === 'loch' || k.ph === 'heim') { krNeon(c, dt); return; }
  const R = k.R; if (!R) return; if (k.zielt === null && krPid !== null && krPos && krDarf()) krZiel(krPos); // Finger lag schon auf
  if (k.ph === 'spiel' && k.t > 0.55 && !R.ende) k.zeit += dt;
  if (k.ph === 'spiel' || k.ph === 'fertig' || k.ph === 'weg') {
    if (k.ph !== 'spiel' || k.t > 0.55) KR.schritt(R, dt, (n, x, y) => { if (KR_MELD[n]) KR_MELD[n](x, y); }); else R.t += dt;
  } else R.t += dt;
  if (K !== k) return;
  const sh = k.wackel && !krRm() ? k.wackel * 14 : 0, len = Math.min(5, k.stufe + (k.ph === 'fertig' && k.t > 1 || k.ph === 'tuer' ? 1 : 0) + (R.i === 4 && k.art === 'story' && R.ende ? 5 : 0));
  KB.setz(c);
  KB.raum(c, R, { ziel: k.ph === 'spiel' && k.zielt, auf: k.ph === 'text' && !R.ende ? 0 : k.ph === 'spiel' && !k.auf ? Math.min(1, k.t / 0.55) : 1, stummel: k.ph === 'text' || k.ph === 'tuer' ? null : len, ohneSchiff: k.ph === 'tuer' });
  cv.style.transform = sh ? `translate(${rnd(-sh, sh)}px,${rnd(-sh, sh)}px)` : '';
  if (k.ph === 'text') { const red = k.zeileT < Math.min(2.2, msg(k.texte[0] || '').length * 0.035); KB.male(c, 'stummel' + len + (red && (k.t * 9 | 0) % 2 ? 'm' : ''), 200, 470 - (red && !RM ? Math.abs(Math.sin(k.t * 9)) * 6 : 0), k.t, Math.sin(k.t * 2) * 0.06, 4.2); }
  if (k.ph === 'spiel' && !k.zielt && R.schuesse === 0 && k.art === 'story' && R.i === 0 && !R.ende) {
    const q = RM ? 0.6 : (k.t % 2) / 2, sl = save.opt.aim === 'sling', y = sl ? 640 + Math.min(1, q * 1.6) * 62 : 470 - Math.min(1, q * 1.6) * 60, x = sl ? 200 + Math.min(1, q * 1.6) * 38 : 160;
    if (sl) { c.strokeStyle = 'rgba(238,240,232,.6)'; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(200, 622); c.lineTo(x, y); c.stroke(); c.setLineDash([]); }
    KB.male(c, 'finger', x, y, k.t, 0, q > 0.7 ? 1.25 : 1, q > 0.7 ? 1 - (q - 0.7) * 3 : 1); KB.text(c, msg(sl ? 'kr_ziehen_sling' : 'kr_ziehen_direkt'), 200, 535, 21, KB.YE);
  }
  if (k.ph === 'spiel' && k.zielt === 0) KB.text(c, msg(!k.falsch ? 'kr_abbruch' : save.opt.aim === 'sling' ? 'kr_unten' : 'kr_oben'), 200, 535, 18, k.falsch ? KB.YE : KB.W0, 6);
  if (k.ph === 'spiel' && !k.hin && R.d.sch && KR.dran(R) < 0) KB.text(c, msg('kr_verdeckt'), 200, 520, 16, KB.PK);
  if (k.hin) { const h = k.hin; h.z += dt; if (h.z > 1.7) k.hin = null; else { c.globalAlpha = Math.min(1, (1.7 - h.z) * 2.5); KB.text(c, h.t, h.x, h.y - Math.min(12, h.z * 40), 20, h.col, 6); c.globalAlpha = 1; } }
  if (k.ph === 'weg') {
    KB.text(c, msg('kr_weg'), 200, 478, 46, KB.PK); if (k.rest.an || k.rest.treffer) KB.text(c, msg('kr_nochmal_halb'), 200, 517, 18);
    if (k.fehl === 2) KB.text(c, msg('kr_hilfe'), 200, 545, 16, KB.YE);
    if (k.t > (k.fehl === 2 ? 2.6 : 1.7)) krNachFehl();
  }
  if (k.ph === 'fertig') {
    if (k.t > 0.5) { const y = Math.min(496, 60 + Math.max(...R.s.map(s => s.y))); KB.text(c, krName(R.i), 200, y, 38, KB.YE); if (!k.gemalt) for (let j = 0; j < 3; j++) { const a = clamp((k.t - 0.8 - j * 0.22) * 5, 0, 1); KB.male(c, j < k.note ? 'an' : 'voll', 156 + j * 44, y + 37, k.t, 0, j < k.note ? 0.75 * a : 0.7, j < k.note ? a : 0.3); } if (k.best) KB.text(c, fmtD(k.zeit, 1) + ' s' + (k.ziel ? ' ✦' : ''), 316, y + 37, 18, k.ziel ? KB.YE : KB.W0); }
    if (k.t > 2.9) krWeiter();
  }
  if (k.ph === 'tuer') {
    // Das Schiff fliegt durch die Tür, Licht füllt das Bild
    const q = clamp(k.t / 1.5, 0, 1), e = q * q * (3 - 2 * q), g = c.createRadialGradient(203, 280, 0, 203, 280, 40 + 700 * Math.max(0, k.t - 0.9) ** 2 + 60 * e);
    g.addColorStop(0, 'rgba(255,250,225,' + e + ')'); g.addColorStop(1, 'rgba(255,224,122,0)');
    KB.male(c, 'schiff', 200 + 3 * e, 600 - 300 * e, k.t, 0, 1.05 - 0.6 * e); KB.male(c, 'stummel5', 268 - 60 * e, 628 - 315 * e, k.t, k.t * 2, 1.15 - 0.6 * e);
    c.fillStyle = g; c.fillRect(-400, -400, 1200, 1600);
    if (k.t > 2.1) { k.ph = 'heim'; k.t = 0; krHeim(); }
  }
}
function krNachFehl() {
  if (K.fehl >= 3 && K.art !== 'uebung') {
    K.ph = 'karte'; const rest = K.rest;
    krKarte(msg('kr_fehl_t'), msg('kr_fehl_d'), [[msg('kr_stummel_malt'), () => { krRaum(false); K.gemalt = true; for (const s of K.R.s) { s.an = true; s.p = 1; s.x = s.mx; } if (K.R.boss) K.R.boss.hp = 0; K.R.ende = 0.01; KR_MELD.fertig(); }], [msg('kr_nochmal'), () => krRaum(false, rest)]]); return;
  }
  krRaum(false, K.rest);
}
/** Neonwelt am Anfang und Ende: Hintergrund des Flugs, Loch, Schiff. */
function krNeon(c, dt) {
  renderBg(dt); cv.style.transform = ''; const t = K.t; c.setTransform(DPR * S, 0, 0, DPR * S, DPR * OX, 0);
  if (K.ph === 'heim' || K.wahl) {
    drawShip(c, ship.x, ship.y, 1, save.shape, save.color, -PI / 2, t, shipTier()); if (K.wahl) KB.loch(c, 200, H * 0.3, Math.min(1, t * 1.6) * 0.8, t); else begleiter(c, t); return;
  }
  // 0 bis 1 s öffnet sich das Loch, bis 2,4 s zieht es das Schiff an, dann wächst die Tafel aus der Mitte
  const y = H * 0.32, q = clamp((t - 0.9) / 1.5, 0, 1), e = q * q, w = e * 5, rad = 1 - e, sx = 200 + Math.sin(w) * 120 * e * rad, sy = ship.y + (y - ship.y) * e;
  KB.loch(c, 200, y, Math.min(1, t * 1.1) * (1 + e * 0.25), t); c.save(); c.translate(sx, sy); c.rotate(w * 1.3); drawShip(c, 0, 0, Math.max(0.02, rad), save.shape, save.color, -PI / 2, t, shipTier()); c.restore();
  if (t > 2.2) {
    const g = clamp((t - 2.2) / 0.7, 0, 1), px = DPR * (OX + 200 * S), py = DPR * y * S;
    c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.beginPath(); c.arc(px, py, g * Math.hypot(cv.width, cv.height), 0, TAU); c.clip(); KB.tafel(c, krIdx()); c.restore();
    if (g >= 1) { K.weiter = K.art === 'story' && K.pos > 0; krRaum(true, K.rest); }
  }
}
/** Stummel fliegt mit, auf der Seite ohne Spezialknopf. */
function begleiter(c, t, x, y, k) {
  if (!save.kreide.fertig || !save.opt.stummel) return; const l = save.opt.side === 'left' ? 1 : -1;
  KB.male(c, 'stummel4', x ?? ship.x + l * 54, (y ?? ship.y + 16) + (RM ? 0 : Math.sin(t * 2.4) * 4), t, Math.sin(t * 1.7) * 0.15, k || 0.95);
}

// ---- Eingabe: wie im Flug, aber ein Schuss je Loslassen. Zurück zum Schiff bricht ab.
let krPid = null, krSpur = [], krTipp = null, krPos = null;
function krLos(schuss) { krPid = null; krSpur = []; if (!K) return; if (schuss && K.R) K.R.feuer = true; K.zielt = null; }
function krZiel(e) {
  const { k, ox, oy } = KB.mass(); let dx = (e.clientX - ox) / k - KR.SHIP.x, dy = (e.clientY - oy) / k - KR.SHIP.y;
  if (dx * dx + dy * dy < 30 * 30) { K.zielt = 0; krSpur = []; return; }
  if (save.opt.aim === 'sling') { dx = -dx; dy = -dy; }
  if (dy > 12) { K.zielt = 0; K.falsch = true; krSpur = []; return; } // Finger auf der falschen Seite: kein Schuss, dafür ein Hinweis
  K.falsch = false;
  let a = Math.atan2(dy, dx); if (a > -0.1 || a < -PI + 0.1) a = dx >= 0 ? -0.1 : -PI + 0.1;
  K.zielt = 1; K.R.aim = a; const n = performance.now(); krSpur.push([n, a]); while (krSpur.length > 2 && n - krSpur[0][0] > 200) krSpur.shift();
}
const krDarf = () => state === 'kreide' && K && K.ph === 'spiel' && K.R && !K.pause;
cv.addEventListener('pointerdown', e => {
  if (state === 'kreide' && K && K.ph === 'text') { $('krSay').click(); return; }
  // Auch während der kurzen Sperre und beim Abwischen: Der Finger zählt, sobald der Raum läuft
  if (state !== 'kreide' || !K || !K.R || K.pause || !(K.ph === 'spiel' || K.ph === 'weg' || K.ph === 'fertig') || (krPid !== null && e.pointerId !== krPid)) return;
  krTipp = { t: performance.now(), x: e.clientX, y: e.clientY }; K.falsch = false; krPid = e.pointerId; try { cv.setPointerCapture(krPid); } catch (_) {} krPos = { clientX: e.clientX, clientY: e.clientY }; if (krDarf()) krZiel(e);
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== krPid) return; krPos = { clientX: e.clientX, clientY: e.clientY }; if (krDarf()) krZiel(e); });
cv.addEventListener('pointerup', e => {
  if (e.pointerId !== krPid) return; if (!krDarf() || !K.zielt || K.sperre > 0 || (performance.now() - krTipp.t < 80 && Math.hypot(e.clientX - krTipp.x, e.clientY - krTipp.y) < 8)) { krLos(false); return; } // sehr kurzes Antippen ist kein Schuss
  // Beim Abheben rollt der Finger oft ein Stück: Es gilt der ruhige Winkel kurz davor, wenn er fast gleich ist.
  const n = performance.now(), alt = krSpur.filter(s => n - s[0] > 60).pop(); if (alt && Math.abs(alt[1] - K.R.aim) < 0.06) K.R.aim = alt[1];
  krLos(true);
});
cv.addEventListener('pointercancel', e => { if (e.pointerId === krPid) krLos(false); });
addEventListener('keydown', e => {
  if (state !== 'kreide' || !K) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { krPause(); return; }
  if (!krDarf() || e.target.closest && e.target.closest('button')) return;
  const s = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0;
  if (s) { K.zielt = 1; K.R.aim = clamp(K.R.aim + s * (e.shiftKey ? 0.005 : 0.02), -PI + 0.1, -0.1); e.preventDefault(); }
  if (e.code === 'Space' && !e.repeat) { K.R.feuer = true; e.preventDefault(); }
});

// ---- Kreidetafel im Hangar
function tafelTab() {
  const k = save.kreide, su = krSumme();
  let h = `<p class="tip" style="margin-top:6px">${msg('kr_tab_d')}</p><div class="row"><div class="ri"><div class="rh"><b>${msg('kr_story')}</b><span class="lv">${Math.min(5, k.raum)} / 5</span></div><p>${k.fertig ? msg('kr_story_fertig') : msg('kr_story_offen', { n: Math.min(5, k.raum + 1) })}</p></div><div class="btns"><button class="buy${k.fertig ? ' alt' : ''}" data-kr="story">${msg('kr_spielen')}</button></div></div>`;
  h += `<h2>${msg('kr_tab')} <small class="hsub">★ ${su} / ${KR.RAEUME.length * 3} · ✦ ${KR.RAEUME.filter(d => k.z[d.id] && k.z[d.id] <= KR.zielzeit(d)).length} / ${KR.RAEUME.length}</small></h2><div class="grid">` + KR.RAEUME.map((d, i) => {
    const o = krOffen(i), w = k.w[d.id] | 0;
    return `<button class="tile krT" data-kr="${i}" ${o ? '' : 'disabled'}><canvas width="180" height="180" data-bild="${i}"></canvas>${o ? krName(i) : '?'}<small class="${o && !w ? 'own' : ''}">${!o ? (i >= KR.STORY && k.fertig ? msg('kr_ab', { n: d.ab }) : '–') : w ? '★'.repeat(w) + '<i>' + '★'.repeat(3 - w) + '</i>' + (k.z[d.id] ? ' ' + fmtD(k.z[d.id], 1) + ' s' + (k.z[d.id] <= KR.zielzeit(d) ? ' ✦' : '') : '') : msg('kr_offen')}</small></button>`;
  }).join('') + '</div>';
  return h;
}
$('list').addEventListener('click', e => {
  const b = e.target.closest('[data-kr]'); if (!b || b.disabled || state !== 'menu') return;
  if (b.dataset.kr === 'story') { if (save.kreide.fertig) save.kreide.raum = 0; kreideStart('story', 'hangar'); } else kreideStart('uebung', 'hangar', [+b.dataset.kr]);
});
