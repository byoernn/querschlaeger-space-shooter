# Tests

Browser-Tests mit Playwright und Chromium, Pixel-7-Emulation. Ein kleiner lokaler Server liefert das Repo aus.

## Ausführen

```
node tests/alle.js            # alle Tests
node tests/alle.js 09 diag    # nur Tests, deren Dateiname einen der Teile enthält
```

- Voraussetzung: Node.js ab 20 und `playwright` mit Chromium. In Cloud-Sessions ist beides vorinstalliert. Lokal: `npm i -g playwright && npx playwright install chromium`.
- Der Runner endet mit Code 1, wenn ein Test scheitert.
- Bildschirmfotos und Diagnose-Dateien landen in `tests/out/`. Der Ordner ist nicht im Repo.
- Die Tests nutzen `?debug` und damit `window.__dbg` (siehe `docs/architektur.md`, Kapitel 8).

## Tests

| Datei | Prüft |
| --- | --- |
| `01-einfuehrung.js` | Einführung bis zum Spezialangriff, Einführung gespeichert |
| `02-ereignisse.js` | Tabs erscheinen schrittweise, Combo, Trickschuss, Meteoriten, Kiste mit Modulwahl |
| `03-geschuetze.js` | Geschütze kaufen, mit jedem Geschütz Abschüsse erzielen |
| `04-gegner.js` | Späte Gegnertypen und Elite-Gegner, Aufklärungsdatei |
| `05-ausruestung.js` | Reaktivpanzer, Pilot, Bauplan vom Boss, Minenleger, Schildgenerator |
| `06-kommando.js` | Erschwernisse, Sektorbosse mit Phasen, Credits nach Abbruch, Sternensprung |
| `07-sprachen.js` | Kataloge vollständig (jeder `msg`-Schlüssel, gleiche Schlüssel in beiden), Englisch ohne deutschen Text, Titel und Manifest, Umschalten auf Deutsch |
| `08-fortschritt.js` | Fortschrittsdatei `truegames.progress` v1 |
| `09-flugbahnen.js` | Drall, Wellenschuss, Schwung, Synergie Effet, Bumerang |
| `10-diagnose.js` | Diagnose: Band, OTLP-Einträge, Schwärzung, Datei, Übergabe an die App, Beenden, `?diag=1`, kein Versand lokal |
| `11-sicherung.js` | Spielstand-Datei: Sichern im Browser und in der App, ungültige Datei, Laden mit Rückfrage |
| `12-erste-minuten.js` | Einführungskarte verdeckt den Wächter nicht (3 Bildgrößen, Touch), Tagesbelohnung erst nach dem 1. Flug, „Nochmal“ ohne Dreh, Altershinweis |
| `13-zwischenstand.js` | Neuladen im Flug: fortsetzen, abrechnen, offene Modulwahl, zerstörtes Schiff |
| `14-feldpruefung.js` | Alter Spielstand bleibt erhalten, beschädigte Felder und Dateien verhindern den Start nicht |

## Neuer Test

Datei `NN-name.js` anlegen. Sie exportiert eine Funktion `async ({ browser, url, out, server }) => { … }` und prüft mit `assert`. `helfer.js` hat `seite()` für eine Seite mit Spielstand und Fehlersammlung.
