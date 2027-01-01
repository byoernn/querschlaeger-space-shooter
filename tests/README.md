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
| `15-kapseln.js` | Höchstens 1 Modul-Kapsel je Sektor, auch nach dem Fortsetzen |
| `16-lesbarkeit.js` | Höchstens eine Meldung zur Zeit, Belohnung erst in der Kampfpause, Ziellinie gegen echte Geschossbahn an Metall, Fels, Schild und Spiegel |
| `17-kulissen.js` | Kulisse je Sektor, Ausbaustufen des Schiffs, Rückfall der Schärfe, Felsfarbe im Eisring, Splitter und Zeitlupe beim Boss |
| `18-regeln.js` | Ohne Browser: Bonus-Budget, Preise, Feldprüfung, Version, Dateiliste, Fingerabdrücke, CSP, Sprachschlüssel, Worker. Läuft auch allein mit `node tests/18-regeln.js` |
| `19-betrieb.js` | Start bei hängendem Netz und offline, Update nur mit passenden Dateien und nur im Hangar, CSP, Ladehinweis, Diagnose-Band oben, keine Spielstandwerte |
| `20-figuren.js` | Alle 10 Gegner und 7 Bosse: Größe im Verhältnis zur Trefferfläche, richtiger Boss je Welle, Zeichenzeit. `MESSEN=1` zeigt die Werte |
| `21-tipp-nach-wisch.js` | Pause direkt nach einem schnellen Wisch (echte Touch-Ereignisse), Zielen per Wisch |
| `22-abwehr.js` | Querschläger fangen kleine Schüsse ab, direkte nicht. Grafikstufen auf langsamen Geräten. Anzeige beim Boss ohne Überschneidung |

| `23-kreide-regeln.js` | Ohne Browser: Regeln der Kreidedimension, kein unlösbarer Raum, gleiche Bahn bei jeder Bildrate, Bots für alle 15 Räume |
| `24-kreide.js` | Erster Besuch mit echtem Touch: Texte, Zielen, Fehlversuch, Pause, Neuladen, Boss, Belohnung, Überspringen, Abrechnen |
| `25-kreide-tafel.js` | Wiederkehr im Flug, Kreidetafel, Begleiter, kleine Bildschirme, Zeichenzeit. `MESSEN=1` zeigt die Werte |
| `26-zurueck.js` | Zurück-Taste im Flug, in der Kreidedimension, beim Ergebnis und im Hangar |
| `27-fenster.js` | Zwei Fenster: Der neuere Stand bleibt, im Hangar, im Flug und beim Löschen. „Fortschritt löschen“ erst nach 1 Sekunde |

## Simulation

Kreidedimension: `node tools/kreide-bots.js 250` misst alle Räume, `node tools/kreide-bots.js 250 4` nur Raum 4. Werte und Ziele stehen in `docs/kreidedimension.md`.

`node tests/simulation.js --reihen 15` lässt 3 Bots den echten Spielcode beschleunigt spielen und zeigt Wellen, Credits und Module je Flug. `--set capMods=99,bossMod=1,hpK2=0.0032` stellt die Werte vor dem 24.12.2026 ein.

Ein Bot ermüdet nicht und feuert ohne Pause. Absolute Wellen sind darum zu hoch. Aussagekräftig ist der Vergleich zweier Einstellungen.

Ergebnis vom 24.12.2026, Welle im Median und Anteil der Flüge ab Welle 30. Vorher: 24 Reihen, Abbruch bei Welle 41. Nachher: 15 Reihen, Abbruch bei Welle 36.

| Bot | Flug | Vorher | Nur Deckel (24 Reihen) | Deckel und Hülle (aktuell) |
| --- | --- | --- | --- | --- |
| Anfänger | 1 | 7 · 0 % | 6 · 0 % | 7 · 0 % |
| Anfänger | 2 | 20 · 29 % | 14 · 8 % | 13 · 0 % |
| Anfänger | 3 | 36 · 100 % | 40 · 71 % | 28 · 47 % |
| Geübt | 1 | 12 · 4 % | 10 · 0 % | 10 · 0 % |
| Geübt | 2 | 36 · 96 % | 33 · 50 % | 23 · 33 % |
| Geübt | 3 | 41 · 100 % | 41 · 100 % | 36 · 100 % |

Bonus-Budget vom 25.12.2026, Credits je Flug im Median (Flug 1 bis 3: 8 Reihen, Abbruch bei Welle 36. Flug 3 lang: 3 Reihen, Abbruch bei Welle 81). `--set bonK=1` schaltet das Budget aus.

| Bot | Flug | Ohne Budget | Mit Budget |
| --- | --- | --- | --- |
| Anfänger | 1 | 486 | 486 |
| Anfänger | 2 | 3.942 | 3.839 |
| Anfänger | 3 | 10.821 | 12.716 (Streuung) |
| Geübt | 1 | 1.087 | 1.087 |
| Geübt | 2 | 8.473 | 8.081 |
| Geübt | 3 | 61.983 | 37.426 |
| Geübt | 3 lang | 413.560 | 239.310 |

Die erreichten Wellen ändern sich dadurch kaum.

Hüllenzuschlag ab Welle 26 (`hpL`) vom 25.12.2026, geübter Bot, 4 Reihen, Abbruch bei Welle 81. Flug 1 und 2 enden vor Welle 26, ihre Werte sind in allen Läufen gleich.

| Zuschlag je Welle | Flug 3, Endwellen | Credits im Median |
| --- | --- | --- |
| 0 % (3 Reihen) | 56 81 81 | 239.310 |
| 3 % | 54 55 70 70 | 184.060 |
| 5 % (aktuell) | 40 50 52 52 | 89.112 |
| 8 % | 34 40 40 46 | 50.669 |

## Neuer Test

Datei `NN-name.js` anlegen. Sie exportiert eine Funktion `async ({ browser, url, out, server }) => { … }` und prüft mit `assert`. `helfer.js` hat `seite()` für eine Seite mit Spielstand und Fehlersammlung.

Abfangen vom 25.12.2026, geübter Bot, Welle im Median, 12 Reihen, Abbruch bei Welle 81. `--set abw=0` schaltet das Abfangen aus.

| Flug | Ohne Abfangen, hpL 1,05 | Abfangen, hpL 1,05 | Abfangen, hpL 1,06 (aktuell) |
| --- | --- | --- | --- |
| 1 | 10 | 10 | 10 |
| 2 | 20 | 22 | 22 |
| 3 | 52 | 61 | 55 |
