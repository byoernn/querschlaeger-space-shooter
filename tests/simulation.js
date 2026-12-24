#!/usr/bin/env node
// Balancing-Simulation: Bots spielen den echten Spielcode beschleunigt, ohne Bild und Ton. Kein Test, läuft nicht in alle.js.
// Aufruf: node tests/simulation.js [--bots schwach,anfaenger,geuebt] [--reihen 12] [--fluege 3] [--bis 41] [--set capMods=1,bossMod=0]
// Eine Reihe ist ein neuer Spielstand mit mehreren Flügen. Nach jedem Flug kauft der Bot die günstigsten Upgrades.
const path = require('path');
const { chromium } = require('playwright');
const { startServer, seite, heute } = require('./helfer');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
// err: größter Zielfehler in rad, re: Reaktionszeit in s, bank: zielt gegen Wächter und Spiegel über die Wand
const BOTS = { schwach: { err: 0.7, re: 1.5 }, anfaenger: { err: 0.4, re: 0.9 }, geuebt: { err: 0.12, re: 0.4, bank: true } };
const N = +arg('reihen', 12), F = +arg('fluege', 3), BIS = +arg('bis', 41);
const SET = Object.fromEntries((arg('set', '') || '').split(',').filter(Boolean).map(x => { const [k, v] = x.split('='); return [k, +v]; }));

/* Läuft im Browser: eine Reihe von Flügen. */
function reihe({ bot, seed, F, BIS, SET }) {
  let s = seed; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Object.assign(BAL, SET);
  window.requestAnimationFrame = () => 0;
  let now = 0, q = [], id = 1;
  window.setTimeout = (fn, ms) => { q.push({ id, t: now + (ms || 0) / 1000, fn }); return id++; };
  window.clearTimeout = window.clearInterval = i => { q = q.filter(x => x.id !== i); };
  window.setInterval = () => 0;
  for (const f of ['initAudio', 'persist', 'particles', 'explode', 'floatText', 'sfx', 'buzz', 'coin', 'coins', 'toast', 'banner', 'callout']) window[f] = () => {};
  save = defSave(); save.tut = 1; ensureMissions();
  const out = [];
  for (let f = 0; f < F; f++) {
    startRun(); G.firing = G.aimed = true;
    let think = 0, t = 0; const mods = {}; let src = {};
    const cr0 = cr; window.cr = (k, v) => { src[k] = (src[k] || 0) + v; G.credits += v; };
    while (!G.dead && G.wave < BIS && t < 3600) {
      const dt = 1 / 60; now += dt; t += dt;
      if (q.length) { const due = q.filter(x => x.t <= now); if (due.length) { q = q.filter(x => x.t > now); due.forEach(x => x.fn()); } }
      if (state === 'cards') { addMod(cardOpts[Math.random() * cardOpts.length | 0]); state = 'play'; G.firing = true; }
      if ((think -= dt) <= 0) {
        think = bot.re * rnd(0.6, 1.2);
        let e = null; for (const x of G.en) if (!x.dead && x.y > 0 && (!e || x.y > e.y)) e = x;
        const c = G.caps[0]; if (c && c.y > 20 && (!e || e.y < ship.y * 0.5) && Math.random() < 0.4) e = c;
        if (e) {
          let x = e.x; if (bot.bank && (e.arc || e.refl)) x = e.x < W / 2 ? -e.x : 2 * W - e.x;
          G.aim = clamp(Math.atan2(e.y - ship.y, x - ship.x) + rnd(-bot.err, bot.err), -PI + 0.1, -0.1);
        }
        if (G.sp >= 100 && G.en.length > 3) activateSpecial();
      }
      update(dt);
      if (G.wave && !(G.wave in mods)) mods[G.wave] = Object.values(G.mods).reduce((a, b) => a + b, 0);
    }
    window.cr = cr0;
    const w = G.wave; bankRun();
    out.push({ w, t: Math.round(t), cr: G.credits, m10: mods[10], m20: mods[20], m30: mods[30], src });
    G = null; state = 'menu'; q = [];
    for (;;) { // günstigstes Upgrade kaufen, solange das Geld reicht
      const u = UPS.filter(u => (save.up[u.id] | 0) < u.max).map(u => [upCost(u, save.up[u.id] | 0), u]).sort((a, b) => a[0] - b[0])[0];
      if (!u || u[0] > save.credits) break;
      save.credits -= u[0]; save.up[u[1].id] = (save.up[u[1].id] | 0) + 1;
    }
  }
  return out;
}

(async () => {
  const server = await startServer(path.join(__dirname, '..')), browser = await chromium.launch();
  const jobs = []; for (const b of arg('bots', 'schwach,anfaenger,geuebt').split(',')) for (let i = 0; i < N; i++) jobs.push([b, i]);
  const res = {};
  await Promise.all([0, 1, 2].map(async () => {
    for (let j; (j = jobs.shift());) {
      const { p, ctx } = await seite(browser, server.url, { save: { tut: 1, daily: { last: heute(), streak: 1 } } });
      const r = await p.evaluate(reihe, { bot: BOTS[j[0]], seed: 1000 + j[1], F, BIS, SET });
      (res[j[0]] = res[j[0]] || []).push(r); await ctx.close();
    }
  }));
  const med = a => { a = a.filter(x => x !== undefined).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : '–'; };
  console.log(`Werte: ${JSON.stringify(SET)} · ${N} Reihen je Bot · Abbruch bei Welle ${BIS}`);
  console.log('| Bot | Flug | Welle Median | Wellen | ab Welle 30 | Minuten | Credits | Module W10/W20/W30 |\n| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const b in res) for (let f = 0; f < F; f++) {
    const x = res[b].map(r => r[f]), w = x.map(r => r.w).sort((a, c) => a - c);
    console.log(`| ${b} | ${f + 1} | ${med(w)} | ${w.join(' ')} | ${w.filter(v => v >= 30).length}/${N} | ${(med(x.map(r => r.t)) / 60).toFixed(1)} | ${med(x.map(r => r.cr))} | ${med(x.map(r => r.m10))}/${med(x.map(r => r.m20))}/${med(x.map(r => r.m30))} |`);
  }
  if (process.argv.includes('--quellen')) for (const b in res) { const t = {}; for (const r of res[b]) for (const f of r) for (const k in f.src) t[k] = (t[k] || 0) + f.src[k]; const g = Object.values(t).reduce((a, c) => a + c, 0); console.log(b, Object.entries(t).map(([k, v]) => k + ' ' + Math.round(v / g * 100) + ' %').join(', ')); }
  await browser.close(); server.close();
})();
