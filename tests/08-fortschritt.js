// Fortschrittsdatei truegames.progress (v1): Format, zweisprachige Titel, stabile Freischaltzeit.
const assert = require('assert/strict');
const { seite } = require('./helfer');

module.exports = async ({ browser, url }) => {
  for (const loc of ['de-DE', 'en-US']) {
    const { p, ctx, errs } = await seite(browser, url, { locale: loc, save: { best: 12, runs: 3, xp: 700, stats: { kills: 520 }, daily: { last: 'x', streak: 0 } } });
    await p.waitForTimeout(300);
    const a = await p.evaluate(() => JSON.parse(localStorage.getItem('truegames.progress')));
    assert.equal(a.v, 1);
    assert.ok(a.level >= 1 && a.levelTitle.de && a.levelTitle.en);
    assert.equal(a.stats.bestWave.value, 12);
    const bad = a.achievements.filter(x => !/^[a-z0-9_]{1,40}$/.test(x.id) || !x.title.de || !x.title.en || x.title.de.length > 60 || x.title.en.length > 60);
    assert.deepEqual(bad, [], 'Ungültige Erfolge');
    assert.ok(JSON.stringify(a).length <= 65536);
    const t1 = a.achievements.find(x => x.id === 'w10').unlockedAt;
    assert.ok(t1, 'w10 nicht freigeschaltet');
    await p.waitForTimeout(1100);
    await p.evaluate(() => { const b = document.querySelector('[data-ach=w10]'); b && b.click(); }); await p.waitForTimeout(300);
    const a2 = await p.evaluate(() => JSON.parse(localStorage.getItem('truegames.progress')));
    assert.equal(a2.achievements.find(x => x.id === 'w10').unlockedAt, t1, 'Freischaltzeit ändert sich beim Abholen');
    assert.deepEqual(errs, [], loc);
    await ctx.close();
  }
};
