// Gemeinsame Bausteine der Browser-Tests: lokaler Server, Seiten mit Pixel-7-Emulation, Fehlersammlung.
const http = require('http'), fs = require('fs'), path = require('path');
const { devices } = require('playwright');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };

/** Statischer Server für das Repo auf einem freien Port. requests sammelt "METHODE /pfad". */
function startServer(root) {
  const requests = [];
  const srv = http.createServer((q, r) => {
    requests.push(q.method + ' ' + q.url);
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (f.endsWith(path.sep) || f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d);
    });
  });
  return new Promise(res => srv.listen(0, () => res({ url: 'http://localhost:' + srv.address().port, requests, close: () => srv.close() })));
}

const heute = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

/**
 * Neue Seite mit eigenem Kontext. save: Spielstand, der vor dem Laden gesetzt wird.
 * Gibt { p, ctx, errs } zurück; errs sammelt JavaScript-Fehler und console.error.
 */
async function seite(browser, url, { locale = 'de-DE', save, query = '?debug', daily = true, ...opts } = {}) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale, ...opts });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url + '/' + query);
  if (save) { await p.evaluate(s => localStorage.setItem('querschlaeger.v1', JSON.stringify(s)), save); await p.reload(); }
  await p.waitForTimeout(400);
  // Tägliche Belohnung wegklicken, falls sie erscheint
  if (daily) await p.evaluate(() => { if (!document.getElementById('daily').hidden) document.getElementById('dailyBtn').click(); });
  return { p, ctx, errs };
}

/**
 * Lädt mitten im Spiel neu. Wartet vorher, bis js/zurueck.js den Verlauf aufgeräumt hat:
 * Ein history.go() des Spiels bricht ein gleichzeitiges Neuladen ab (net::ERR_ABORTED).
 */
async function neuLaden(p) {
  await p.waitForFunction(() => {
    const ebene = state === 'play' && G && !G.dead || state === 'kreide' && document.getElementById('krCard').hidden || state === 'over';
    return history.state.nav.length === (ebene ? 2 : 1);
  }, null, { timeout: 5000 });
  await p.reload(); await p.waitForTimeout(400);
}

const warte = (ms) => new Promise(r => setTimeout(r, ms));

module.exports = { startServer, seite, heute, neuLaden, warte };
