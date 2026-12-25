'use strict';
// Querschläger: Start, Ende, Pause, Abrechnung und Eingabe.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Ablauf =================
function show(id, on) { $(id).hidden = !on; }
function startRun(run) {
  initAudio();
  if (run) restoreRun(run); else newRun();
  hudCache = {}; setSector(G.sec);
  tutShow();
  G.syn = synList(); hideMsg(); state = 'play'; // ab hier laufen Meldungen über die Warteschlange
  if (!run) for (let i = 0; i < perk('start'); i++) { const k = pickMods(1)[0]; if (k) addMod(k); }
  if (!run && save.rank >= 12) { const k = pickMods(1)[0]; if (k) { addMod(k); toast(msg('startmodul') + MODS[k].n, MODS[k].d, RAR[MODS[k].r].c, [MODS[k].n]); } }
  diagStart(); $('rec').hidden = !diagOn(); if (diagOn()) $('rec').textContent = 'DIAG ' + TGD.run;
  show('hangar', false); show('over', false); show('pause', false); show('cards', false); $('chips').innerHTML = ''; show('hud', true); show('spBtn', true); $('combo').hidden = true;
  $('bossbar').hidden = true;
  spBtn.classList.toggle('left', save.opt.side === 'left');
  $('spIco').innerHTML = ICO[G.spId];
  spBtn.setAttribute('aria-label', msg('spezialwaffe') + SPECIALS.find(s => s.id === G.spId).name);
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
  save.run = null;
  persist();
  return rec;
}
function die() {
  if (G.dead) return;
  G.dead = true; G.deadT = 0; G.firing = false;
  explode(ship.x, ship.y, 40, colorOf().a); sfx('big'); buzz('death'); G.shake = 25;
  snapRun('over');
}
function showOver() {
  state = 'over'; hideMsg();
  const rec = bankRun();
  $('oWave').textContent = G.wave; $('oKills').textContent = fmtN(G.kills); $('oBank').textContent = fmtN(G.rs.bank | 0);
  $('oRec').hidden = !rec; $('oBuild').innerHTML = buildHtml();
  show('hud', false); show('spBtn', false); $('combo').hidden = true; $('bossbar').hidden = true; $('toast').hidden = true; $('chips').innerHTML = ''; $('tut').hidden = true;
  show('over', true);
  $('over').scrollTop = 0;
  countUp($('oCr'), 0, Math.floor(G.credits), 1000);
  const mt = []; if (G.haz > 1) mt.push(msg('gefahr') + fmtD(G.haz, 2)); if (perk('credit')) mt.push(msg('handel') + pct(perk('credit') * 10));
  $('oMult').textContent = mt.join(' · '); $('oMult').hidden = !mt.length;
  const a = rankInfo(G.xpOld), b = rankInfo(save.xp);
  $('oRank').textContent = rankTitle(a.r) + msg('rang') + a.r; $('oXpT').textContent = '+' + fmtN(G.xpGain) + msg('ep');
  const xi = $('oXp'); xi.style.transition = 'none'; xi.style.width = (a.cur / a.need * 100) + '%'; void xi.offsetWidth; xi.style.transition = '';
  $('oUp').hidden = true;
  setTimeout(() => {
    if (state !== 'over') return;
    if (b.r > a.r) {
      xi.style.width = '100%';
      setTimeout(() => {
        xi.style.transition = 'none'; xi.style.width = '0%'; void xi.offsetWidth; xi.style.transition = ''; xi.style.width = (b.cur / b.need * 100) + '%';
        $('oRank').textContent = rankTitle(b.r) + msg('rang') + b.r;
        $('oUp').textContent = msg('rang_erreicht', { n: b.r }) + ' ' + G.rankUps.map(rankRewardText).join(' · ');
        $('oUp').hidden = false;
        const r = $('oRank').getBoundingClientRect(); confetti(r.x + r.width / 2, r.y, 70); sfx('buy'); buzz('record');
      }, 700);
    } else xi.style.width = (b.cur / b.need * 100) + '%';
  }, 900);
  $('oMis').innerHTML = G.misRun.map(m => `<span class="chip" style="--c:#ffd23f">${msg('mission_erfuellt_2')}: ${misText(m)}</span>`).join('') + (G.misRun.length ? '<span class="none">' + msg('belohnung_im_hangar_abholen') + '</span>' : '');
  slotReset(); overT = performance.now();
}
function pauseGame() {
  if (state !== 'play' || !G || G.dead) return;
  state = 'pause'; G.firing = false; pid = null;
  $('pWave').textContent = G.wave; $('pCr').textContent = fmtN(G.credits); $('pBuild').innerHTML = buildHtml();
  show('pause', true);
}
function toHangar() {
  hideMsg();
  state = 'menu'; tab = save.mis.some(m => m.done) ? 'missionen' : tab;
  show('hud', false); show('spBtn', false); $('combo').hidden = true; show('pause', false); show('over', false); $('bossbar').hidden = true; $('tut').hidden = true;
  G = null;
  setSector(secOf(save.best)); renderHangar(); show('hangar', true);
  checkDaily(); swReload();
}
// Offener Zwischenstand beim Start: fortsetzen oder abrechnen. Ein zerstörtes Schiff zeigt gleich das Ergebnis.
function checkRun() {
  const r = save.run; if (!r) return false;
  if (r.over) { restoreRun(r); G.dead = true; show('hangar', false); showOver(); return true; }
  $('cWave').textContent = r.wave; $('cCr').textContent = fmtN(r.credits);
  show('cont', true);
  return true;
}
$('contGo').addEventListener('click', () => { if (!save.run) return; show('cont', false); startRun(save.run); kreideFortsetzen(); });
$('contEnd').addEventListener('click', () => {
  if (!save.run) return;
  initAudio(); show('cont', false);
  if (save.kreide.lauf && save.kreide.lauf.art === 'lohn') save.run.credits += krPreis(save.run.wave, save.kreide.lauf.sterne); // offene Belohnung geht nicht verloren
  save.kreide.lauf = null; restoreRun(save.run); G.wave = save.run.wave; bankRun();
  const pay = '+' + fmtN(G.credits) + ' Credits', xp = '+' + fmtN(G.xpGain) + msg('ep');
  toHangar(); toast(pay, msg('flug_abgerechnet') + ' · ' + xp, '#ffd23f', [pay]);
});
$('start').addEventListener('click', () => startRun());
// Kurz nach dem Ende liegt der Daumen oft noch auf dem Feld: Die Knöpfe reagieren erst nach 0,5 s.
let overT = 0;
const leaveOver = fn => () => { if (state !== 'over' || performance.now() - overT < 500) return; slotSkip(); fn(); };
$('again').addEventListener('click', leaveOver(() => startRun()));
$('toHangar').addEventListener('click', leaveOver(toHangar));
$('pauseBtn').addEventListener('click', pauseGame);
$('resume').addEventListener('click', () => { initAudio(); state = 'play'; show('pause', false); });
$('quit').addEventListener('click', () => { bankRun(); toHangar(); });
spBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); activateSpecial(); });
spBtn.addEventListener('click', e => { if (e.detail === 0) activateSpecial(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); krPause(); if (AC) AC.suspend().catch(() => {}); } else if (AC) AC.resume().catch(() => {}); });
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
// Der Browser deutet einen schnellen Wisch sonst als eigene Geste und verschluckt den nächsten Tipp, zum Beispiel auf Pause
cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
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
