// Spielstand-Datei: sichern (Browser-Download und TrueGames-App), laden mit Rückfrage, ungültige Datei ablehnen.
const assert = require('assert/strict');
const fs = require('fs');
const { seite, heute } = require('./helfer');

const SAVE = { tut: 1, credits: 1234, best: 17, runs: 5, daily: { last: heute(), streak: 1 } };

module.exports = async ({ browser, url, out }) => {
  const { p, ctx, errs } = await seite(browser, url, { save: SAVE });
  const optionen = async () => { await p.click('#tabs [data-t=optionen]'); await p.waitForTimeout(200); };
  await optionen();
  // Sichern im Browser: Download mit Spielstand
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 3000 }), p.click('[data-opt=backup]')]);
  assert.match(dl.suggestedFilename(), /^querschlaeger-spielstand-\d{4}-\d\d-\d\d\.json$/);
  const fp = out + '/11-spielstand.json'; await dl.saveAs(fp);
  const j = JSON.parse(fs.readFileSync(fp, 'utf8'));
  assert.equal(j.game, 'querschlaeger'); assert.equal(j.v, 1); assert.equal(j.save.credits, 1234); assert.equal(j.save.best, 17);
  // Sichern in der TrueGames-App (Version 2): saveFile-Nachricht
  await optionen();
  const app = await p.evaluate(() => new Promise(r => { const msgs = []; window.TrueGames = { apiVersion: 2, postMessage: m => msgs.push(JSON.parse(m)) };
    document.querySelector('[data-opt=backup]').click(); setTimeout(() => { delete window.TrueGames; r(msgs); }, 100); }));
  assert.equal(app.length, 1); assert.equal(app[0].type, 'saveFile'); assert.equal(JSON.parse(app[0].data).save.credits, 1234);
  // Ungültige Datei: Spielstand bleibt
  await optionen();
  const bad = out + '/11-falsch.json'; fs.writeFileSync(bad, JSON.stringify({ game: 'anderes', v: 1, save: { credits: 1, best: 1 } }));
  const [fc1] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-opt=restore]')]);
  await fc1.setFiles(bad); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => document.querySelector('[data-opt=restore]').textContent), 'Keine Querschläger-Sicherung');
  // Laden: Rückfrage ablehnen ändert nichts, annehmen ersetzt den Spielstand
  j.save.credits = 9999; j.save.best = 33; fs.writeFileSync(fp, JSON.stringify(j));
  await optionen();
  p.once('dialog', d => d.dismiss());
  const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-opt=restore]')]);
  await fc2.setFiles(fp); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')).credits), 1234);
  let frage = '';
  p.once('dialog', d => { frage = d.message(); d.accept(); });
  const [fc3] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-opt=restore]')]);
  await Promise.all([p.waitForEvent('load'), fc3.setFiles(fp)]); await p.waitForTimeout(500);
  assert.match(frage, /Welle 33/);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('querschlaeger.v1')).credits), 9999);
  assert.equal(await p.evaluate(() => document.getElementById('hgBest').textContent), '33');
  assert.deepEqual(errs, []);
  await ctx.close();
};
