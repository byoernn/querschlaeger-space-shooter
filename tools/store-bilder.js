#!/usr/bin/env node
// Nimmt die Bilder für den Katalog neu auf: 5 Screenshots und 2 Cover je Sprache, Ziel store/de und store/en.
// Aufruf: node tools/store-bilder.js [Zielordner]. Braucht Playwright wie die Tests.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { startServer, seite, heute } = require('../tests/helfer');
const root = path.join(__dirname, '..'), ziel = path.resolve(process.argv[2] || path.join(root, 'store'));

const SAVE = { tut: 1, best: 26, runs: 14, credits: 2840, maxSec: 2, daily: { last: heute(), streak: 3 }, up: { dmg: 8, rate: 6, bounce: 2, multi: 1, shield: 5, hull: 6 } };
const TEXT = {
  de: { name: 'Querschläger', a: 'Endlos-Shooter mit Abpraller-Schüssen.', b: 'Mit einer Hand spielbar.', c: 'Ohne Werbung · ohne Käufe', locale: 'de-DE' },
  en: { name: 'Ricochet', a: 'Endless shooter with bouncing shots.', b: 'Playable with one hand.', c: 'No ads · no purchases', locale: 'en-US' },
};

/* Läuft im Browser: stellt eine Szene und spielt sie kurz an, damit Geschosse und Effekte im Bild sind. */
function szene({ wave, gegner, boss, ziel, mods, dauer, ereignis, schuesse, trick }) {
  let s = 7; const zufall = Math.random; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const g = G; g.wave = wave; g.sec = Math.ceil(wave / 10) - 1; setSector(g.sec); bgK = 1; hideMsg(); window.later = window.banner = () => {};
  g.queue = []; g.between = 999; g.en = []; g.deb = []; g.eb = []; g.caps = []; g.fx = []; g.bullets = []; g.credits = 143; g.combo = 12; g.comboT = 2.6; g.sp = 62; g.st.hull = g.hull = 1e6; g.best0 = 26;
  for (const m of mods || []) addMod(m);
  for (const [t, x, y, hp] of gegner || []) { const e = mkEnemy(t, x, y); e.elite = null; e.bub = 0; e.plates = !!ET[t].plates; e.fire = e.act = 99; e.hp = e.mhp = 4000; e.hp *= hp || 1; e.y0 = y; g.en.push(e); }
  if (boss) { spawnBoss(); g.boss.y = 190; g.boss.x = 215; g.boss.hp = g.boss.mhp * 0.55; g.boss.atk = 99; g.boss.fire = 99; g.boss.arc = 0.85; }
  if (ereignis) { startEvent(ereignis); const e = g.en[g.en.length - 1]; e.x = 235; e.y = 190; }
  g.aim = ziel; g.firing = g.aimed = true;
  for (const [x, y] of schuesse || []) eshot(x, y, Math.PI / 2, 12, 1);
  const orte = g.en.map(e => [e, e.x, e.y]);
  for (let i = 0; i < dauer * 60; i++) { update(1 / 60); for (const [e, x, y] of orte) { e.x = x; e.y = y; } g.comboT = 2.6; }
  if (trick) { const e = orte[2][0]; explode(e.x, e.y, e.r, e.col); g.en = g.en.filter(x => x !== e); particles(e.x, e.y, 24, '#ffd23f', 170, 0.8, 3); g.fx = []; floatText(e.x - 10, e.y - 6, msg('doppelbande'), '#ffd23f'); floatText(e.x - 10, e.y + 16, '+6 Credits', '#fff'); for (let i = 0; i < 6; i++) for (const q of g.parts) { q.x += q.vx / 60; q.y += q.vy / 60; } }
  g.hull = g.st.hull; hud(); Math.random = zufall; state = 'pause';
}

const SZENEN = [
  ['screen-2-querschlaeger', { wave: 14, dauer: 1.5, trick: true, ziel: -2.02, mods: ['blitz'], gegner: [['panzer', 205, 150, 0.6], ['waechter', 110, 235, 0.7], ['drohne', 262, 262, 0.5], ['jaeger', 330, 190], ['spiegel', 320, 330, 0.9], ['drohne', 70, 380]], schuesse: [[285, 420], [150, 330]] }],
  ['screen-3-boss', { wave: 20, dauer: 1.6, ziel: -0.95, boss: true, schuesse: [[40, 330], [95, 400], [160, 370], [250, 420]] }],
  ['screen-5-ereignis', { wave: 24, dauer: 1.4, ziel: -2.1, ereignis: 'frachter', gegner: [['lauerer', 85, 215, 0.8], ['heiler', 330, 160], ['minen', 110, 330, 0.7], ['jaeger', 320, 300]] }],
];

(async () => {
  const server = await startServer(root), browser = await chromium.launch();
  for (const l of ['de', 'en']) {
    const T = TEXT[l], dir = path.join(ziel, l), datei = n => path.join(dir, n + '.png'); fs.mkdirSync(dir, { recursive: true });
    const { p, ctx, errs } = await seite(browser, server.url, { save: SAVE, locale: T.locale, viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
    await p.waitForTimeout(600); await p.screenshot({ path: datei('screen-1-hangar') });
    await p.tap('#start'); await p.waitForTimeout(300);
    for (const [n, s] of SZENEN) {
      await p.evaluate(szene, s); await p.waitForTimeout(150); await p.screenshot({ path: datei(n) });
      await p.evaluate(() => { state = 'play'; G.boss = null; document.getElementById('bossbar').hidden = true; });
    }
    await p.evaluate(() => { const r = Math.random; let i = 0; Math.random = () => [0.05, 0.42, 0.7, 0.3, 0.9, 0.55][i++ % 6]; G.en = []; G.eb = []; G.cardsPending = 0.01; for (let k = 0; k < 5; k++) update(1 / 60); Math.random = r; });
    await p.waitForTimeout(500); await p.screenshot({ path: datei('screen-4-module') });
    if (errs.length) throw new Error(errs.join('\n'));
    await ctx.close();
    // Cover: Name links, drei Handys rechts
    const bild = n => 'data:image/png;base64,' + fs.readFileSync(datei(n)).toString('base64');
    const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'fonts/chakra-petch-latin-700-normal.woff2')).toString('base64'), font5 = font.length && 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'fonts/chakra-petch-latin-500-normal.woff2')).toString('base64');
    for (const [b, h] of [[1920, 1080], [1024, 500]]) {
      const c = await browser.newPage({ viewport: { width: b, height: h } }), k = h === 500 ? 0.533 : 1, py = h === 500 ? -38 : 0;
      await c.setContent(`<style>@font-face{font-family:C;font-weight:700;src:url(${font})}@font-face{font-family:C;font-weight:500;src:url(${font5})}
        body{margin:0;overflow:hidden;background:#04060f}main{position:absolute;left:0;top:${py}px;width:1920px;height:1080px;transform:scale(${k});transform-origin:0 0;font-family:C;color:#fff}
        .bg{position:fixed;inset:0;background:radial-gradient(60% 70% at 28% 8%,#3b0d47aa,transparent),radial-gradient(60% 80% at 12% 95%,#0a3266cc,transparent),radial-gradient(50% 80% at 80% 60%,#2a1060aa,transparent)}
        svg{position:absolute;inset:0}h1{position:absolute;left:112px;top:318px;margin:0;font-size:${l === 'de' ? 142 : 176}px;line-height:1.1;letter-spacing:-2px;text-shadow:0 0 50px #27e0ffaa,0 0 14px #27e0ff66}
        p{position:absolute;left:116px;top:530px;margin:0;font-size:43px;line-height:57px;font-weight:500;color:#c7d3f5}b{position:absolute;left:116px;top:692px;padding:12px 28px;border:2px solid #ffd23f;border-radius:40px;color:#ffd23f;font-size:29px}
        img{position:absolute;width:392px;border-radius:44px;border:9px solid #1b2036;box-shadow:0 30px 70px #000c,0 0 0 2px #46507a}</style>
        <div class="bg"></div><main><svg viewBox="0 0 1920 1080" fill="none"><path d="M78 998L576 153L998 768L1180 440" stroke="#2fc4d6" stroke-width="7" stroke-dasharray="24 20" opacity=".55"/><circle cx="576" cy="153" r="17" fill="#ffd23f"/><circle cx="998" cy="768" r="17" fill="#ffd23f"/></svg>
        <img src="${bild('screen-3-boss')}" style="left:1010px;top:100px;transform:rotate(-8deg)"><img src="${bild('screen-5-ereignis')}" style="left:1470px;top:70px;transform:rotate(7deg)"><img src="${bild('screen-2-querschlaeger')}" style="left:1240px;top:${h === 500 ? 240 : 300}px;transform:rotate(-1deg)">
        <h1>${T.name}</h1><p>${T.a}<br>${T.b}</p><b>${T.c}</b></main>`);
      await c.evaluate(() => document.fonts.ready); await c.waitForTimeout(200);
      await c.screenshot({ path: datei(`cover-${b}x${h}`) }); await c.close();
    }
  }
  await browser.close(); server.close(); console.log('Bilder liegen in ' + ziel);
})().catch(e => { console.error(e); process.exit(1); });
