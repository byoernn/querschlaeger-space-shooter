'use strict';
// Querschläger: Zurück-Taste des Geräts (truegames-core, docs/architektur.md, Kapitel 8.12).
// Alle Dateien in js/ teilen sich einen Gültigkeitsbereich (klassische Skripte, Reihenfolge in index.html).

// Über dem Hangar liegt höchstens eine Ebene: der laufende Flug, die Kreidedimension oder das Ergebnis.
// „Zurück“ pausiert den Flug. In der Pause ist der Stapel leer: Das nächste „Zurück“ verlässt das Spiel, der Flug bleibt gespeichert.
const zurueckPruefen = window.TGNavigation ? (() => {
  const nav = TGNavigation.createNavigation({ home: '', links: null });
  const pruefer = [
    [() => state === 'play' && !!G && !G.dead, pauseGame],
    [() => state === 'kreide' && $('krCard').hidden, krPause],
    [() => state === 'over' && !$('over').hidden, () => $('toHangar').click()],
  ].map(([isOpen, onBack]) => nav.watch($('hangar'), { isOpen, onBack }));
  return () => { for (const f of pruefer) f(); };
})() : () => {};
