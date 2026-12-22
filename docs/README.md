# Dokumentation

Stand: 22.12.2026 · Status: Entwurf

| Datei | Inhalt |
| --- | --- |
| [architektur.md](architektur.md) | Technischer Aufbau nach arc42, mit Glossar |
| [spiel.md](spiel.md) | Regeln, Bildschirme, Bedienung, Gegnerverhalten, Inhalte |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die gemeinsamen Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [x] Neue Flugbahnen (Drall, Wellenschuss, Schwung, stärkerer Suchkopf, Geschütz Bumerang) und Balancing, umgesetzt am 22.12.2026.
- [x] Diagnose nach TrueGames-Standard (Kern 0.6.0), umgesetzt am 22.12.2026.
- [ ] Balancing mit neuen Diagnoseprotokollen prüfen.
- [ ] Entscheidung des Inhabers: Seit dem 22.12.2026 hat das Spiel einen eigenen Worker (`querschlaeger.byoernn.workers.dev`). Damit wäre automatischer Versand möglich: Route `/api/v1/diag`, Service Binding `DIAG`, `querschlaeger` in `SERVICES` von truegames-diag. Braucht Deploys in beiden Repos.
- [ ] Vorschlag: Playwright-Tests ins Repo verschieben (`tests/`).
- [ ] Vorschlag: Kommentare in `game.js` auf Deutsch übersetzen (Schreibregeln, Abschnitt 5).
- [ ] Vorschlag: Spieltexte in Sprachkataloge `de.json` und `en.json` auslagern (Schreibregeln, Abschnitt 5).
- [ ] Eigene Subdomain für das Spiel (macht der Inhaber).
- [ ] TrueGames-Ereignis `window.TrueGames?.event({ type: 'achievement', id })` beim Erreichen eines Erfolgs, sobald die Schnittstelle feststeht (v1.1).
