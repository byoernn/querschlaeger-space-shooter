// Querschläger: lädt beide Sprachkataloge (die Fortschrittsdatei braucht beide), dann die Spieldateien der Reihe nach.
// Klappt das nicht oder dauert es über 12 s, erscheint #ladefehler mit „Neu versuchen“.
(function () {
  var fail = document.getElementById('ladefehler'), t = setTimeout(show, 12000);
  function show() { fail.hidden = false; }
  document.getElementById('ladeneu').addEventListener('click', function () { location.reload(); });
  Promise.all(['de', 'en'].map(function (l) { return fetch('lang/' + l + '.json').then(function (r) { if (!r.ok) throw new Error('lang ' + r.status); return r.json(); }); })).then(function (c) {
    window.QS_LANG = { de: c[0], en: c[1] };
    var files = ['grundlagen', 'kreide-regeln', 'spielstand', 'ton', 'flug', 'aktualisieren', 'kulisse', 'figuren', 'zeichnen', 'ablauf', 'hangar', 'fortschritt', 'kreide-bild', 'kreide', 'zurueck', 'start'], n = files.length;
    files.forEach(function (f) {
      var s = document.createElement('script'); s.src = 'js/' + f + '.js'; s.async = false; s.onerror = show;
      s.onload = function () { if (!--n) { clearTimeout(t); fail.hidden = true; } };
      document.body.appendChild(s);
    });
  }).catch(show);
})();
