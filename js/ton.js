'use strict';
// Querschläger: Effekte, Münzklang und Musik je Sektor (WebAudio).
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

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
