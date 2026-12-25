# Dokumentation

Stand: 25.12.2026 · Status: Entwurf

| Datei | Inhalt |
| --- | --- |
| [architektur.md](architektur.md) | Technischer Aufbau nach arc42, mit Glossar |
| [spiel.md](spiel.md) | Regeln, Bildschirme, Bedienung, Gegnerverhalten, Inhalte |
| [kreidedimension.md](kreidedimension.md) | Story-Mission: Entwurf, Bewertung, Messwerte und offene Prüfungen |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die gemeinsamen Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [x] Neue Flugbahnen (Drall, Wellenschuss, Schwung, stärkerer Suchkopf, Geschütz Bumerang) und Balancing, umgesetzt am 22.12.2026.
- [x] Diagnose nach TrueGames-Standard (Kern 0.6.0), umgesetzt am 22.12.2026. Kopie am 23.12.2026 auf Kern 0.8.1 gehoben: In der App speichert „Datei speichern“ über den Android-Dialog.
- [x] Module aus Kapseln gedeckelt, Gegnerhülle steiler, belegt mit `tests/simulation.js` (24.12.2026, Branch `claude/qualitaet`). Zahlen in `tests/README.md`.
- [x] Lesbarkeit im Flug: eine Meldung zur Zeit, Trickruf am Treffer, ruhigere späte Wellen, Ziellinie mit Hindernissen (24.12.2026, Branch `claude/qualitaet`).
- [x] Grafik im Neon-Stil: Kulisse je Sektor, Schiff wächst mit dem Ausbau, schärfere Zeichenfläche, Boss zerfällt (25.12.2026, Branch `claude/qualitaet`).
- [x] Bonus-Budget je Welle, Start aus dem Cache, Selbst-Update, CSP, `version.txt`, Changelog, Diagnose ohne Spielstandwerte (25.12.2026, Branch `claude/qualitaet`).
- [ ] Action für automatische Releases (`release.yml`, Hausstandard). Sie würde beim nächsten Merge Tag und Release anlegen, darum erst nach Freigabe des Inhabers.
- [x] Gegner und Bosse neu gezeichnet (25.12.2026, Version 0.25.0).
- [x] Verschluckter Tipp auf Pause direkt nach einem Wisch behoben (25.12.2026, Version 0.25.1). Bestätigung am echten Handy steht aus.
- [x] Kleine feindliche Schüsse lassen sich mit Querschlägern abfangen (25.12.2026, Version 0.26.0).
- [x] Bilder und Cover für den Katalog neu aufgenommen, Skript `tools/store-bilder.js` (25.12.2026).
- [x] Kreidedimension als Story-Mission mit Kreidetafel (25.12.2026, Version 0.27.0, Branch `claude/qualitaet`).
- [ ] Kreidedimension auf dem Handy testen: Zielgefühl, Schwierigkeit, Ton, Bildrate. Punkte in `kreidedimension.md`, Kapitel 6.
- [ ] Balancing mit neuen Diagnoseprotokollen prüfen, vor allem Flug 2 bis 5. Der geübte Bot endet in Flug 3 im Median bei Welle 55.
- [x] Diagnose-Versand über den eigenen Worker an `truegames-diag`, deployt am 22.12.2026 (Kern 0.7.3).
- [x] Worker `querschlaeger` über Workers Builds mit dem Repo verbunden (22.12.2026). Jeder Push auf `main` deployt.
- [x] Playwright-Tests im Repo (`tests/`, Aufruf `node tests/alle.js`), seit 23.12.2026.
- [x] Kommentare in `game.js`, `sw.js` und `index.html` auf Deutsch (23.12.2026).
- [x] Spieltexte in den Sprachkatalogen `lang/de.json` und `lang/en.json` (23.12.2026).
- [x] Spielstand-Datei: Sichern und Laden in den Optionen, auch in der TrueGames-App (23.12.2026).
- [x] `game.js` in 10 Dateien unter `js/` aufgeteilt (23.12.2026).
- [x] Eigene Adresse `querschlaeger.byoernn.workers.dev`; GitHub Pages abgeschaltet am 23.12.2026. Katalog-Eintrag (URL, allowedHosts) ist umgestellt, bestätigt von der Katalog-Sitzung.
- [x] Erste Minuten und Zwischenstand auf dem Branch `claude/qualitaet` (23.12.2026): Einführungskarte oben, freiwilliger Dreh, Altershinweis, Flug fortsetzen, Feldprüfung beim Laden.
- [ ] Eigenes Build-Token für Workers Builds. Der Build nutzt noch das Token von Bildpuzzelei. Anlegen nur im Cloudflare-Dashboard möglich (Inhaber).
- [ ] TrueGames-Ereignis `window.TrueGames?.event({ type: 'achievement', id })` beim Erreichen eines Erfolgs, sobald die Schnittstelle feststeht (v1.1).
