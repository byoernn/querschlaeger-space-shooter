# Dokumentation

Stand: 23.12.2026 · Status: Entwurf

| Datei | Inhalt |
| --- | --- |
| [architektur.md](architektur.md) | Technischer Aufbau nach arc42, mit Glossar |
| [spiel.md](spiel.md) | Regeln, Bildschirme, Bedienung, Gegnerverhalten, Inhalte |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die gemeinsamen Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [x] Neue Flugbahnen (Drall, Wellenschuss, Schwung, stärkerer Suchkopf, Geschütz Bumerang) und Balancing, umgesetzt am 22.12.2026.
- [x] Diagnose nach TrueGames-Standard (Kern 0.6.0), umgesetzt am 22.12.2026.
- [ ] Balancing mit neuen Diagnoseprotokollen prüfen.
- [x] Diagnose-Versand über den eigenen Worker an `truegames-diag`, deployt am 22.12.2026 (Kern 0.7.3).
- [x] Worker `querschlaeger` über Workers Builds mit dem Repo verbunden (22.12.2026). Jeder Push auf `main` deployt.
- [x] Playwright-Tests im Repo (`tests/`, Aufruf `node tests/alle.js`), seit 23.12.2026.
- [x] Kommentare in `game.js`, `lang-en.js`, `sw.js` und `index.html` auf Deutsch (23.12.2026).
- [ ] Vorschlag: Spieltexte in Sprachkataloge `de.json` und `en.json` auslagern (Schreibregeln, Abschnitt 5).
- [x] Eigene Adresse `querschlaeger.byoernn.workers.dev`; GitHub Pages abgeschaltet am 23.12.2026.
- [ ] TrueGames-Ereignis `window.TrueGames?.event({ type: 'achievement', id })` beim Erreichen eines Erfolgs, sobald die Schnittstelle feststeht (v1.1).
