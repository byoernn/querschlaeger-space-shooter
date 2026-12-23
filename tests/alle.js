#!/usr/bin/env node
// Startet alle Browser-Tests nacheinander. Aufruf aus dem Repo: node tests/alle.js [Namensteil ...]
// Bildschirmfotos landen in tests/out/ (nicht im Repo).
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { startServer } = require('./helfer');

(async () => {
  const root = path.join(__dirname, '..'), out = path.join(__dirname, 'out');
  fs.mkdirSync(out, { recursive: true });
  const filter = process.argv.slice(2);
  const files = fs.readdirSync(__dirname).filter(f => /^\d\d-.*\.js$/.test(f)).sort()
    .filter(f => !filter.length || filter.some(x => f.includes(x)));
  const server = await startServer(root);
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let failed = 0;
  for (const f of files) {
    const t0 = Date.now();
    try {
      await require(path.join(__dirname, f))({ browser, url: server.url, out, server });
      console.log(`✓ ${f} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) {
      failed++;
      console.log(`✗ ${f}\n  ${String(e && e.stack || e).split('\n').slice(0, 6).join('\n  ')}`);
    }
  }
  await browser.close(); server.close();
  console.log(`\n${files.length - failed} von ${files.length} Tests bestanden.`);
  process.exit(failed ? 1 : 0);
})();
