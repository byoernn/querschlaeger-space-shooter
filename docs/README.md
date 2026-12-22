# Dokumentation

Stand: 22.12.2026 · Status: Entwurf

| Datei | Inhalt |
| --- | --- |
| [architektur.md](architektur.md) | Technischer Aufbau nach arc42, mit Glossar |
| [spiel.md](spiel.md) | Regeln, Bildschirme, Bedienung, Gegnerverhalten, Inhalte |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die gemeinsamen Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [ ] Nächste Phase: neue Flugbahnen (Drall, Wellenschuss, Schwung, stärkerer Suchkopf, Geschütz Bumerang) und Balancing. Freigegeben am 22.12.2026.
- [ ] Balancing: weniger Kapseln, kleinerer Bonus für einfache Abpraller, Trickschüsse nur bei direkten Treffern, teurere Ausrüstung, mehr Druck ab Welle 8.
- [ ] Frage an den Inhaber: Braucht der Kauf von Ausrüstung eine Bestätigung?
- [ ] Vorschlag: Playwright-Tests ins Repo verschieben (`tests/`).
- [ ] Vorschlag: Kommentare in `game.js` auf Deutsch übersetzen (Schreibregeln, Abschnitt 5).
- [ ] Vorschlag: Spieltexte in Sprachkataloge `de.json` und `en.json` auslagern (Schreibregeln, Abschnitt 5).
- [ ] Eigene Subdomain für das Spiel (macht der Inhaber).
- [ ] TrueGames-Ereignis `window.TrueGames?.event({ type: 'achievement', id })` beim Erreichen eines Erfolgs, sobald die Schnittstelle feststeht (v1.1).
