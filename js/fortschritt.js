'use strict';
// Querschläger: Missionen, Ränge, Erfolge, Fortschrittsdatei, tägliche Belohnung, Belohnungs-Slot, Konfetti, Installieren.
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// ================= Missionen, Ränge, Erfolge =================
const MIS = [
  { id: 'kills', key: 'kills', base: 60 },
  { id: 'bank', key: 'bank', base: 15 },
  { id: 'boss', key: 'bosses', base: 1, w: 1.5 },
  { id: 'caps', key: 'caps', base: 5 },
  { id: 'orbs', key: 'orbs', base: 6 },
  { id: 'abwehr', key: 'abwehr', base: 15 },
  { id: 'spec', key: 'specials', base: 4 },
  { id: 'waech', key: 'waechter', base: 8 },
  { id: 'reach', key: 'wave', base: 7, run: true, w: 1.3 },
  { id: 'runcr', key: 'credits', base: 150, run: true },
  { id: 'mods', key: 'mods', base: 3, run: true, w: 1.2 },
  { id: 'trick', key: 'trick', base: 4, w: 1.2, req: 3 },
  { id: 'combo', key: 'combo', base: 15, run: true, req: 3 },
  { id: 'elite', key: 'elite', base: 3, w: 1.3, req: 17 },
  { id: 'frachter', key: 'frachter', base: 2, w: 1.3, req: 6 },
];
const ACH = [
  { id: 'w10', k: 'best', n: 10, cr: 100 },
  { id: 'w20', k: 'best', n: 20, cr: 250 },
  { id: 'w30', k: 'best', n: 30, cr: 500 },
  { id: 'w45', k: 'best', n: 45, cr: 900 },
  { id: 'w61', k: 'best', n: 61, cr: 2500 },
  { id: 'k500', k: 'kills', n: 500, cr: 150 },
  { id: 'k5000', k: 'kills', n: 5000, cr: 700 },
  { id: 'b100', k: 'bank', n: 100, cr: 200 },
  { id: 'b1000', k: 'bank', n: 1000, cr: 900 },
  { id: 'boss10', k: 'bosses', n: 10, cr: 400 },
  { id: 'cap50', k: 'caps', n: 50, cr: 200 },
  { id: 'orb100', k: 'orbs', n: 100, cr: 250 },
  { id: 'c50', k: 'comboMax', n: 50, cr: 400 },
  { id: 'tr100', k: 'trick', n: 100, cr: 300 },
  { id: 'fr20', k: 'frachter', n: 20, cr: 350 },
  { id: 'kr1', k: 'kreide', n: 1, cr: 200 },
  { id: 'kr30', k: 'kreideSterne', n: 30, cr: 500 },
];
const RANK_NAMES = ['', '', '', '', '', '', '', ''];
const rankTitle = r => RANK_NAMES[Math.min(RANK_NAMES.length - 1, Math.floor((r - 1) / 3))];
const xpNeed = r => 120 + 50 * (r - 1);
function rankInfo(xp) { let r = 1; while (xp >= xpNeed(r)) { xp -= xpNeed(r); r++; } return { r, cur: xp, need: xpNeed(r) }; }
const RANK_REW = { 3: { color: 'aurora' }, 5: { reroll: 1 }, 7: { shape: 'phantom' }, 10: { color: 'koenig' }, 12: { startMod: 1 } };
function rankRewardText(r) {
  const x = RANK_REW[r] || {}; let t = '+' + fmtN(75 * r) + ' Credits';
  if (x.color) t += msg('lackierung_2') + COLORS.find(c => c.id === x.color).name;
  if (x.shape) t += msg('rumpf') + SHAPES.find(c => c.id === x.shape).name;
  if (x.reroll) t += msg('1_neu_wuerfeln_pro_flug');
  if (x.startMod) t += msg('start_mit_zufallsmodul');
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
// Freiwillige Fortschrittsdatei für die TrueGames-App. Im normalen Browser ungenutzt; das Spiel hängt nie davon ab.
// unlockedAt = erster Zeitpunkt, an dem ein Erfolg erreicht wurde (nicht das Abholen der Credits).
function writeTrueGamesProgress() {
  try {
    const D = LANG.de, X = LANG.en, now = new Date().toISOString(), cut = t => String(t).slice(0, 60);
    save.achAt = save.achAt || {};
    const achievements = ACH.map(a => {
      if (achVal(a) >= a.n && !save.achAt[a.id]) save.achAt[a.id] = now;
      return { id: a.id, title: { de: cut(D.ACH[a.id].t), en: cut((X.ACH[a.id] || D.ACH[a.id]).t) }, unlockedAt: save.achAt[a.id] || null };
    });
    const ri = rankInfo(save.xp | 0), ti = Math.min(D.RANK_NAMES.length - 1, Math.floor((ri.r - 1) / 3));
    const out = JSON.stringify({ v: 1, updatedAt: now, xp: save.xp | 0, level: ri.r,
      levelTitle: { de: D.RANK_NAMES[ti], en: X.RANK_NAMES[ti] || D.RANK_NAMES[ti] }, achievements,
      stats: { bestWave: { label: { de: LANG.de.text.beste_welle, en: LANG.en.text.beste_welle }, value: save.best | 0 } } });
    if (out.length <= 65536) localStorage.setItem('truegames.progress', out);
  } catch (e) {}
}
function misTab() {
  const ri = rankInfo(save.xp);
  let h = `<div class="rankc"><div class="rk">${ri.r}</div><div class="ri"><b>${rankTitle(ri.r)} · ${msg('rang_2')} ${ri.r}${save.prest ? ' <span class="hz">' + '★'.repeat(Math.min(5, save.prest)) + (save.prest > 5 ? '+' : '') + '</span>' : ''}</b><div class="prog xp"><i style="width:${ri.cur / ri.need * 100}%"></i></div>
  <p>${fmtN(ri.cur)} / ${fmtN(ri.need)} ${msg('ep_naechster_rang')}: ${rankRewardText(ri.r + 1)}</p></div></div><h2>${msg('missionen')}</h2>`;
  h += save.mis.map((m, i) => {
    const p = Math.min(m.prog, m.n);
    return `<div class="row${m.done ? ' ready' : ''}"><div class="ri"><div class="rh"><b>${misText(m)}</b><span class="lv">${fmtN(p)} / ${fmtN(m.n)}</span></div><div class="prog"><i style="width:${p / m.n * 100}%"></i></div><p>${msg('belohnung')}: ${fmtN(misReward(m))} Credits · 50 ${msg('ep_2')}</p></div>
    ${m.done ? `<button class="buy claim" data-claim="${i}">${msg('abholen')}</button>` : ''}</div>`;
  }).join('');
  h += '<h2>' + msg('erfolge') + '</h2>' + ACH.map(a => {
    const v = Math.min(achVal(a), a.n), got = save.ach[a.id], ok = v >= a.n;
    return `<div class="row${ok && !got ? ' ready' : ''}${got ? ' doneA' : ''}"><div class="ri"><div class="rh"><b>${a.t}</b><span class="lv">${got ? msg('erledigt') : fmtN(v) + ' / ' + fmtN(a.n)}</span></div>${got ? '' : `<div class="prog"><i style="width:${v / a.n * 100}%"></i></div>`}<p>${fmtN(a.cr)} Credits</p></div>
    ${ok && !got ? `<button class="buy claim" data-ach="${a.id}">${msg('abholen')}</button>` : ''}</div>`;
  }).join('');
  return h;
}
function claim(b) {
  const old = save.credits; let pay = 0, label = '';
  if (b.dataset.ach) { const a = ACH.find(x => x.id === b.dataset.ach); if (save.ach[a.id] || achVal(a) < a.n) return; save.ach[a.id] = true; pay = a.cr; label = msg('erfolg') + a.t; }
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
  if (ups.length) setTimeout(() => { toast(msg('rang_erreicht', { n: save.rank }), ups.map(rankRewardText).join(' · '), '#ffd23f', RANK_NAMES); confetti(innerWidth / 2, innerHeight * 0.3, 90); buzz('record'); }, 500);
  else toast('+' + fmtN(pay) + ' Credits', label, '#ffd23f', ['+' + fmtN(pay) + ' Credits']);
}

// ================= Tägliche Belohnung =================
const DAILY = [50, 75, 100, 150, 200, 300, 500];
const dayStr = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
function checkDaily() {
  const today = dayStr(new Date()), y = new Date(); y.setDate(y.getDate() - 1);
  if (save.daily.last === today) return;
  const day = save.daily.last === dayStr(y) ? save.daily.streak % 7 + 1 : 1;
  $('dayRow').innerHTML = DAILY.map((v, i) => `<div class="day${i + 1 < day ? ' past' : ''}${i + 1 === day ? ' now' : ''}"><span>${msg('tag')} ${i + 1}</span><b>${v}</b></div>`).join('');
  $('dailyBtn').textContent = msg('abholen_2') + DAILY[day - 1] + ' Credits';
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
let slotOpen = false;
function slotReset() {
  const reels = $('reels').querySelectorAll('.strip');
  reels.forEach(st => { st.style.transition = 'none'; st.style.transform = 'translateY(0)'; st.innerHTML = SYM[SYMK[Math.random() * 4 | 0]]; });
  $('slotRes').textContent = msg('basis') + fmtN(slotBase()) + msg('credits_2_gleiche_2_3_gleiche_5');
  $('slotRes').className = '';
  $('spin').hidden = false; $('spin').disabled = false; slotOpen = true;
}
// Ohne Dreh gibt es die Basis. So ist der Dreh freiwillig und kostet nichts.
function slotSkip() {
  if (!slotOpen) return;
  slotOpen = false;
  const pay = slotBase(); save.credits += pay; diagInc('slot', pay); persist();
}
const slotBase = () => 10 + (G ? G.wave : 1) * 3;
$('spin').addEventListener('click', () => {
  if (!G || $('spin').disabled) return;
  initAudio(); $('spin').disabled = true;
  const r0 = SYMK[Math.random() * 4 | 0], r1 = Math.random() < 0.4 ? r0 : SYMK[Math.random() * 4 | 0];
  const r2 = Math.random() < 0.28 ? r0 : Math.random() < 0.2 ? r1 : SYMK[Math.random() * 4 | 0];
  const res = [r0, r1, r2], run = G;
  // Sofort gutschreiben: Die Person darf den Bildschirm verlassen, während die Walzen laufen
  const same = r0 === r1 && r1 === r2 ? 3 : (r0 === r1 || r1 === r2 || r0 === r2) ? 2 : 1;
  const mult = same === 3 ? 5 : same === 2 ? 2 : 1, pay = slotBase() * mult;
  slotOpen = false; save.credits += pay; diagInc('slot', pay); persist();
  const strips = $('reels').querySelectorAll('.strip');
  strips.forEach((st, i) => {
    const seq = Array.from({ length: 19 }, () => SYMK[Math.random() * 4 | 0]).concat(res[i]);
    st.innerHTML = seq.map(k => SYM[k]).join('');
    st.style.transition = 'none'; st.style.transform = 'translateY(0)'; void st.offsetWidth;
    st.style.transition = 'transform ' + (1 + i * 0.45) + 's cubic-bezier(.12,.75,.2,1)';
    st.style.transform = 'translateY(calc(-19 * var(--rh)))';
  });
  let ticks = 0; const ti = setInterval(() => { if (G !== run) { clearInterval(ti); return; } sfx('boing'); if (++ticks > 16) clearInterval(ti); }, 110);
  setTimeout(() => {
    clearInterval(ti);
    if (G !== run || state !== 'over') return;
    const el = $('slotRes');
    el.textContent = (same === 3 ? 'Jackpot! ' : same === 2 ? msg('paar') : '') + '+' + fmtN(pay) + ' Credits';
    el.className = same === 3 ? 'jack' : same === 2 ? 'win' : '';
    const r = $('reels').getBoundingClientRect();
    if (mult > 1) { confetti(r.x + r.width / 2, r.y, same === 3 ? 140 : 50); buzz(same === 3 ? 'boss' : 'record'); }
    coinBurst(r.x + r.width / 2, r.y + r.height / 2, $('oCr'), mult > 1 ? 18 : 8);
    countUp($('oCr'), Math.floor(G.credits), Math.floor(G.credits) + pay, 800);
    sfx('buy');
    $('spin').hidden = true;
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
// Neue Version: übernimmt sofort und lädt die Seite einmal neu, aber nur im Hangar, nie im Flug oder über einem Fenster
let swNeu = false;
// Kommt der Hangar gerade erst (vom Ergebnis), räumt js/zurueck.js noch den Verlauf auf. Das bräche ein Neuladen ab, darum erst danach.
function swReload() {
  if (!swNeu || state !== 'menu' || $('hangar').hidden || !$('daily').hidden || !$('cont').hidden) return;
  if (history.state && history.state.nav && history.state.nav.length > 1) { addEventListener('popstate', swReload, { once: true }); return; }
  swNeu = false; location.reload();
}
try {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    let known = !!navigator.serviceWorker.controller; // beim ersten Besuch gibt es keine alte Version
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!known) { known = true; return; } swNeu = true; swReload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; reg.update().catch(() => {}); swReload(); });
    }).catch(() => {});
  }
} catch (e) {}
