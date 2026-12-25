// Sprache: gespeicherte Wahl, sonst die Gerätesprache (Deutsch → de, alles andere → en)
(function () {
  var l; try { l = JSON.parse(localStorage.getItem('querschlaeger.v1')).opt.lang; } catch (e) {}
  if (l !== 'de' && l !== 'en') l = /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
  document.documentElement.lang = l;
  if (l === 'en') {
    document.title = 'Ricochet';
    document.querySelector('link[rel=manifest]').href = 'manifest-en.json';
    document.querySelector('meta[name=apple-mobile-web-app-title]').content = 'Ricochet';
  }
})();
