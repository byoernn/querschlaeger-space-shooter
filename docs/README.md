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
- [x] Diagnose-Versand über den eigenen Worker an `truegames-diag`, deployt am 22.12.2026 (Kern 0.7.3).
- [ ] Inhaber: Worker `querschlaeger` im Cloudflare-Dashboard mit dem Repo verbinden (Workers Builds, Deploy-Befehl `npx wrangler deploy`, wie Käsekästchen). Bis dahin deployt eine Session mit `tools/session-deploy.py`.
- [ ] Vorschlag: Playwright-Tests ins Repo verschieben (`tests/`).
- [ ] Vorschlag: Kommentare in `game.js` auf Deutsch übersetzen (Schreibregeln, Abschnitt 5).
- [ ] Vorschlag: Spieltexte in Sprachkataloge `de.json` und `en.json` auslagern (Schreibregeln, Abschnitt 5).
- [ ] Eigene Subdomain für das Spiel (macht der Inhaber).
- [ ] TrueGames-Ereignis `window.TrueGames?.event({ type: 'achievement', id })` beim Erreichen eines Erfolgs, sobald die Schnittstelle feststeht (v1.1).
