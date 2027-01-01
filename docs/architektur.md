# Querschläger – Architektur

Stand: 23.12.2026 · Status: Entwurf · Gliederung: arc42 · Schreibregeln: [schreibregeln.md](schreibregeln.md)

Dieses Dokument beschreibt den technischen Aufbau von Querschläger. Regeln, Bildschirme und Inhalte beschreibt [spiel.md](spiel.md).

## 1. Einführung und Ziele

### Aufgabe

Querschläger ist ein Endlos-Weltraum-Shooter für das Handy. Die Person spielt mit einer Hand. Das Schiff steht fest unten und feuert in eine Richtung, die die Person mit dem Daumen wählt. Geschosse prallen an den Wänden ab. Der englische Titel ist „Ricochet“.

Das Spiel ist eine installierbare Web-App (PWA). Es läuft im Browser, als installierte App und in der WebView der TrueGames-App.

### Qualitätsziele

| Priorität | Ziel | Bedeutung |
| --- | --- | --- |
| 1 | Mit einer Hand spielbar | Jede Aktion im Flug geht mit einem Daumen. |
| 2 | Flüssig | Das Spiel läuft auf einem Mittelklasse-Handy mit 60 Bildern pro Sekunde. |
| 3 | Unabhängig und offline | Das Spiel lädt nichts von fremden Servern und läuft ohne Netz. |
| 4 | Fair und datensparsam | Keine Werbung, keine Käufe, kein Tracking, keine Demo-Version. |
| 5 | Leicht für Neue, tief für Erfahrene | Funktionen erscheinen schrittweise. Builds kombinieren viele Effekte. |

### Beteiligte

| Rolle | Erwartung |
| --- | --- |
| Inhaber | Gibt Funktionen frei, testet auf dem eigenen Android-Handy, betreibt den Cloudflare-Worker. |
| Spielende | Kurze Flüge, klarer Fortschritt, keine Überforderung beim Einstieg. |
| TrueGames-App | Zeigt das Spiel in der WebView und liest optional `truegames.progress`. |

## 2. Randbedingungen

- Das Spiel besteht aus statischen Dateien ohne Build-Schritt: HTML, CSS und JavaScript.
- Das Spiel nutzt keine Bibliotheken und keine Fremd-Hosts.
- Das Spiel speichert alles im `localStorage` des Geräts. Es gibt keinen Server.
- Das Spiel darf nie von TrueGames abhängen.
- Das Spiel darf keine Werbung, keine Käufe, keine Demo-Version und kein Tracking enthalten. Sonst bekommt es kein Prüfsiegel im TrueGames-Katalog.
- Die Doku folgt [schreibregeln.md](schreibregeln.md).
- Commits und Pushes gibt es nur mit Freigabe des Inhabers.

## 3. Kontextabgrenzung

```
Person ──Touch──▶ Querschläger (Browser, PWA oder WebView)
                       │
                       ├── localStorage: Spielstand, Diagnosepuffer, truegames.progress
                       ├── Service Worker: Offline-Cache
                       └── Vibration-API, Web Audio
TrueGames-App ──liest nur──▶ localStorage['truegames.progress']
Querschläger ──Diagnose, nur wenn an──▶ window.TrueGames (nur in der App)
Querschläger ──Diagnose, nur wenn an──▶ eigener Worker /api/v1/diag ──Service Binding──▶ truegames-diag
Cloudflare Worker querschlaeger ──liefert──▶ statische Dateien
```

| Nachbar | Schnittstelle | Richtung |
| --- | --- | --- |
| Browser oder WebView | Canvas 2D, Pointer Events, Web Audio, Vibration-API, Service Worker | Spiel nutzt |
| TrueGames-App | `localStorage['truegames.progress']`, Format v1 | App liest, Spiel schreibt |
| TrueGames-App | `window.TrueGames.postMessage()`: ab App-Version 2 die Diagnose-Datei über `saveFile` (Android-Dialog zum Speichern), in Version 1 die Diagnose-Einträge, nur bei eingeschalteter Diagnose im Spiel. Die App nimmt sie nur an, wenn auch in der App die Diagnose an ist. | Spiel sendet an die App |
| Cloudflare Worker `querschlaeger` | Eigene Origin `querschlaeger.byoernn.workers.dev`, Static Assets, Route `POST /api/v1/diag` | Worker liefert und leitet weiter |
| `truegames-diag` | Diagnosedienst von TrueGames, RPC `DiagService.ingest` | Worker sendet |
| claude.ai-Artefakt | Spiegel der Dateien zum Testen | Kopie, kein Betrieb |

Nicht Teil des Systems: Konten, Cloud-Speicher, Online-Partien, Bestenlisten.

## 4. Lösungsstrategie

- Ein Canvas zeichnet das Spielfeld. HTML-Elemente zeigen Anzeigen, Hangar und Menüs.
- Das logische Spielfeld ist 400 Einheiten breit. Ein Faktor skaliert es auf jede Bildschirmbreite.
- Eine Zustandsvariable `state` steuert die Bildschirme: `menu`, `play`, `pause`, `cards`, `over`.
- Datentabellen beschreiben alle Inhalte. Neue Gegner, Module oder Geschütze brauchen meist nur einen Tabelleneintrag.
- Web Audio erzeugt Effekte und Musik zur Laufzeit. Es gibt keine Audiodateien.
- Der Service Worker lädt zuerst aus dem Netz und fällt offline auf den Cache zurück.

## 5. Bausteinsicht

### Dateien

| Datei | Aufgabe |
| --- | --- |
| `index.html` | Bildschirme, Anzeigen, CSS, Spracherkennung im `<head>` |
| `js/*.js` | Spiellogik in Dateien nach Abschnitten. Klassische Skripte mit `'use strict'`, die sich einen Gültigkeitsbereich teilen. `index.html` lädt sie der Reihe nach. |
| `lang/de.json`, `lang/en.json` | Sprachkataloge: alle Spieltexte, Tabellentexte und (nur Englisch) HTML-Texte |
| `cloudflare/index-route.js`, `wrangler.toml` | Worker: liefert `index.html` für `/`, leitet `POST /api/v1/diag` an `truegames-diag` weiter |
| `tg-diag.js` | Kopie von `createDiag()`, `saveFile()` und `openFile()` aus truegames-core 0.14.0, ohne Build zu einem Skript zusammengefügt. Nicht von Hand ändern. |
| `tg-navigation.js`, `js/zurueck.js` | Kopie von `createNavigation()` aus truegames-core 0.14.0 und ihr Einsatz: Die Zurück-Taste pausiert den Flug (Kern, Kapitel 8.12) |
| `sw.js` | Service Worker mit Dateiliste, Fingerabdrücken und Cache-Name |
| `tools/sw-hashes.mjs` | schreibt und prüft die Fingerabdrücke in `sw.js`, vergleicht mit `--live` die Live-Adresse |
| `manifest.json`, `manifest-en.json` | PWA-Manifest auf Deutsch und Englisch |
| `fonts/` | Schrift Chakra Petch (500, 700) mit Lizenz `OFL.txt`; Kreideschrift `qs-kreide-700` (umbenannter Ausschnitt von Cabin Sketch) mit Lizenz `OFL-qs-kreide.txt` |
| `icons/` | App-Symbole |
| `store/de/`, `store/en/` | Screenshots und Cover für den Katalog, aufgenommen mit `node tools/store-bilder.js` |
| `tests/` | Browser-Tests mit Playwright, Runner `tests/alle.js` |

### Dateien und Abschnitte in `js/`

Reihenfolge beim Laden steht in `js/laden.js`: `grundlagen`, `kreide-regeln`, `spielstand`, `ton`, `flug`, `aktualisieren`, `kulisse`, `figuren`, `zeichnen`, `ablauf`, `hangar`, `fortschritt`, `kreide-bild`, `kreide`, `start`. Code, der beim Laden läuft, darf nur Namen aus früheren Dateien nutzen. Funktionen, die erst später aufgerufen werden, dürfen alles nutzen.

| Datei | Abschnitt (Kommentar `// ===== … =====`) | Aufgabe |
| --- | --- | --- |
| `js/sprache.js` | – | Sprache vor dem ersten Bild festlegen |
| `js/laden.js` | – | Sprachkataloge und Spieldateien laden, Hinweis bei Fehlern |
| `js/grundlagen.js` | Hilfsfunktionen | Sprache (`msg`, `fmtN`, `fmtD`) |
| `js/grundlagen.js` | Daten | Tabellen: `UPS`, `SPECIALS`, `GUNS`, `DEF`, `PARTS`, `PILOTS`, `HAZ`, `PERKS`, `SHAPES`, `COLORS`, `ET`, `INTEL`, `ELITE`, `SECTORS`, `BOOSTS`, `INSTANTS`, `MODS`, `SYN`, `EVENTS` |
| `js/spielstand.js` | Spielstand | Laden und speichern |
| `js/spielstand.js` | Diagnose | Diagnose nach TrueGames-Standard mit Balancing-Daten der Flüge |
| `js/ton.js` | Ton | Effekte, Münzklang, Musik je Sektor |
| `js/flug.js` | Zeichenfläche | Größe, Sterne, Nebel, Atmosphäre je Sektor |
| `js/flug.js` | Spielzustand | `newRun()` baut den Zustand eines Flugs |
| `js/flug.js` | Gegner erzeugen | Wellen, Gegner, Bosse, Trümmer |
| `js/flug.js` | Kampf | Geschosse, Treffer, Abschüsse, Schaden am Schiff |
| `js/flug.js` | Ereignisse | Schatzfrachter, Meteorschauer, Versorgungskiste |
| `js/flug.js` | Einführung | Einführung in 6 Schritten |
| `js/flug.js` | Kapseln und Module | Kapseln, Boosts, Modulwahl |
| `js/flug.js` | Spezialwaffen | Die 5 Spezialwaffen |
| `js/aktualisieren.js` | Aktualisieren | Spielschleife je Bild |
| `js/kulisse.js` | Kulissen | Kulisse je Sektor in 2 Ebenen, jedes Objekt als eigenes Bild vorgezeichnet |
| `js/figuren.js` | Figuren | Aussehen der 10 Gegner und 7 Bosse, nur über `FIG` erreichbar |
| `js/zeichnen.js` | Zeichnen | Zeichnen von Feld, Gegnern, Geschossen, Ziellinie |
| `js/zeichnen.js` | Anzeige im Flug | Anzeigen im Flug |
| `js/kreide-regeln.js` | – | Kreidedimension: Räume und Regeln ohne Browser, nur über `KR` erreichbar. Bots nutzen dieselbe Datei |
| `js/kreide-bild.js` | – | Kreidedimension: Zeichnung mit vorgezeichneten Teilen, nur über `KB` erreichbar |
| `js/kreide.js` | – | Kreidedimension: Ablauf (`K`), Eingabe, Texte, Belohnung, Kreidetafel, Begleiter |
| `js/ablauf.js` | Ablauf | Start, Ende, Pause, Abrechnung |
| `js/ablauf.js` | Eingabe | Pointer-Steuerung |
| `js/hangar.js` | Hangar | Tabs, Käufe, Optionen |
| `js/fortschritt.js` | Missionen, Ränge, Erfolge | Missionen, Rang, Erfolge, `truegames.progress` |
| `js/fortschritt.js` | Tägliche Belohnung, Belohnungs-Slot | Tägliche Belohnung, Belohnungs-Dreh |
| `js/fortschritt.js` | Effektebene | Konfetti und fliegende Münzen |
| `js/start.js` | Hauptschleife | `frame()` und `boot()` |

### Wichtige Funktionen

| Funktion | Aufgabe |
| --- | --- |
| `eff(gun, second)` | Berechnet die Geschoss-Eigenschaften aus Geschütz, Upgrades, Modulen, Boosts und Pilot. |
| `mkBullet()`, `fire()`, `fire2()` | Erzeugen Geschosse für das erste und zweite Geschütz. |
| `onWall(b)` | Wertet einen Abprall an der Wand aus: Zähler, Drall-Richtung, Schwung. |
| `rayPath(a, maxB, maxLen, k)` | Berechnet die Ziellinie, bei Drall als Kurve. |
| `kill(e, src)` | Wertet einen Abschuss aus: Credits, Kette, Trickschuss, Kapsel, Bauplan. |
| `damage(amount, src)` | Verteilt Schaden auf Schild, Generator, Panzerung und Hülle. |
| `persist()` | Schreibt Spielstand und `truegames.progress`. |
| `applyCat()` | Überträgt die Tabellentexte des Katalogs in die Datentabellen, auf Englisch auch die HTML-Texte. |

## 6. Laufzeitsicht

### Start

1. Das Skript im `<head>` liest die gespeicherte Sprache. Wenn keine gespeichert ist, prüft es die Gerätesprache.
2. Es setzt `<html lang>`, Titel und Manifest.
3. `boot()` überträgt bei Englisch die englischen Texte.
4. `boot()` lädt den Spielstand und füllt fehlende Missionen auf.
5. `boot()` zeigt den Hangar und, falls fällig, die tägliche Belohnung.

### Ein Flug

1. `startRun()` baut den Zustand und startet bei Welle 1.
2. Wenn der Rekord höher ist, fliegt das Schiff im Schnellflug bis kurz vor den Rekord.
3. Jede Welle füllt eine Warteschlange mit Gegnern. `update()` setzt sie nacheinander ins Feld.
4. Wenn alle Gegner weg sind, zahlt das Spiel den Wellenbonus.
5. Nach Welle 2 und jeder 5. Welle wählt die Person ein Modul.
6. Jede 5. Welle bringt einen Boss, jede 10. einen Sektorboss mit 3 Phasen.
7. Wenn die Hülle leer ist, zeigt `showOver()` das Ergebnis.
8. `bankRun()` bucht Credits, Statistik, Missionen und EP. Es löscht den Zwischenstand. Danach speichert `persist()`.

### Kreidedimension

`update()` ruft in einer Kampfpause `kreideOeffnen()` auf, sobald keine Belohnungsmeldung mehr wartet. Dann gilt `state = 'kreide'` und `krFrame()` übernimmt das Bild. Der Flug `G` steht still. `KR.schritt()` rechnet in Teilschritten von höchstens 1/120 s. `save.kreide.lauf` hält fest, wo die Person steht: Frage, Raum oder offene Belohnung. „Weiterfliegen“ führt dorthin zurück, der laufende Raum beginnt neu. „Abrechnen“ zahlt eine offene Belohnung aus.

### Flug fortsetzen

1. `snapRun()` schreibt den Zwischenstand nach `save.run`: am Ende jeder Welle, beim Start jeder Welle ab Welle 2 und in `die()`.
2. `boot()` ruft `checkRun()` auf. Wenn `save.run` gesetzt ist, erscheint „Flug unterbrochen“ oder das Ergebnis.
3. `restoreRun()` baut `G` aus `newRun()` und dem Zwischenstand auf. Gegner und Geschosse speichert das Spiel nicht.

### Speichern

1. `persist()` ruft `writeTrueGamesProgress()` auf.
2. `writeTrueGamesProgress()` merkt sich neu erreichte Erfolge mit Zeitpunkt in `save.achAt`.
3. Es schreibt `truegames.progress`, wenn die Datei höchstens 64 KB groß ist.
4. `persist()` schreibt den Spielstand nach `querschlaeger.v1`.

## 7. Verteilungssicht

- Hauptadresse: Cloudflare Worker `querschlaeger` unter https://querschlaeger.byoernn.workers.dev mit Static Assets aus dem Repo (`wrangler.toml`, `cloudflare/index-route.js`). Eine eigene Origin trennt den `localStorage` von anderen Spielen.
- Cloudflare Workers Builds deployt jeden Push auf `main` mit `npx wrangler deploy`, ohne Build-Befehl. `.assetsignore` hält Doku, Werkzeuge und Konfiguration fern. Der Build nutzt noch das Build-Token von Bildpuzzelei; ein eigenes Token ist offen (`docs/README.md`).
- Geheimnis `TG_SALT` steht nur im Worker (Settings → Variables and Secrets), nie im Repo.
- GitHub Pages ist seit dem 23.12.2026 abgeschaltet. Spielstände der alten Adresse `byoernn.github.io` gehen nicht auf die neue Adresse über (Entscheidung des Inhabers).
- Der Service Worker speichert alle Dateien aus `FILES` in `sw.js` und liefert sie zuerst aus dem Cache. So startet das Spiel auch bei hängendem Netz.
- Neue Versionen lädt der Browser im Hintergrund: beim Start und bei jeder Rückkehr in die App. Danach lädt sich die Seite einmal neu, aber nur im Hangar, nie im Flug.
- Der Service Worker übernimmt eine Version nur, wenn jede Datei zu ihrem Fingerabdruck passt (gekürzte SHA-256-Prüfsumme, `HASHES` in `sw.js`). Kurz nach einem Deploy liefert Cloudflare einzelne Dateien noch in der alten Fassung. Dann bleibt die bisherige Version, und der Browser versucht es später neu. Regel: `truegames-core/docs/versionen.md`.
- `_headers` setzt die Sicherheits-Header. Die CSP (Content Security Policy, Regel des Browsers für erlaubte Quellen) steht zusätzlich in `index.html`, damit sie auch lokal gilt. Beide Stellen sind gleich, `tests/18-regeln.js` prüft das.
- Lädt das Spiel beim ersten Besuch nicht, zeigt `js/laden.js` einen Hinweis mit „Neu versuchen“.

Achtung: Wenn du eine Datei änderst und die Version nicht erhöhst, bleiben alle Geräte auf dem alten Stand.

So veröffentlichst du eine neue Version:

1. Erhöhe die Version an 3 Stellen auf denselben Wert: `version.txt`, `CACHE` in `sw.js` und `GAME_VERSION` in `js/spielstand.js`.
2. Schreibe in `CHANGELOG.md` einen Abschnitt `## X.Y.Z – TT.MM.JJJJ`.
3. Wenn du eine neue Datei anlegst, trage sie in `FILES` ein.
4. Führe `node tools/sw-hashes.mjs` aus. Danach darfst du keine ausgelieferte Datei mehr ändern.
5. Führe `node tests/alle.js` aus. `18-regeln.js` prüft Version, Changelog, Dateiliste und Fingerabdrücke.
6. Committe und pushe nach Freigabe des Inhabers. Der Push deployt den Worker automatisch.
7. Vergleiche die Live-Adresse: `node tools/sw-hashes.mjs --live https://querschlaeger.byoernn.workers.dev/`.

## 8. Querschnittliche Konzepte

### Sprachen

- Das Spiel kennt Deutsch und Englisch.
- Wenn ein Spielstand eine Sprache enthält (`save.opt.lang`), gilt diese.
- Sonst gilt: Gerätesprache Deutsch ergibt Deutsch, jede andere Sprache ergibt Englisch.
- Alle Spieltexte stehen in den Sprachkatalogen `lang/de.json` und `lang/en.json`. Ausnahme: Der Ladehinweis steht zweisprachig in `index.html`, weil er ohne Kataloge erscheint. `js/laden.js` lädt beide und startet danach die Dateien in `js/`. Die Fortschrittsdatei braucht beide Sprachen.
- Ein Katalog hat den Teil `text` (Schlüssel → Text) und je Datentabelle einen Teil mit demselben Namen, zum Beispiel `UPS` oder `MODS`. `en.json` hat zusätzlich `html` (CSS-Selektor → Text).
- Code holt Texte mit `msg('schluessel')`. Platzhalter: `msg('welle_geschafft', { n: 12 })` ersetzt `{n}`. Fehlt ein englischer Text, gilt der deutsche.
- `applyCat()` mischt beim Start die Tabellentexte nach id, Schlüssel oder Index in die Datentabellen. Im Code stehen dort nur Zahlen und IDs.
- Die deutschen HTML-Texte stehen in `index.html` als Grundzustand.
- `fmtN()` und `fmtD()` formatieren Zahlen je Sprache.
- Ein Sprachwechsel in den Optionen lädt die Seite neu.

### Spielstand

| Schlüssel | Inhalt |
| --- | --- |
| `querschlaeger.v1` | Spielstand: Credits, Upgrades, Ausrüstung, Statistik, Optionen, Kreidedimension (`kreide`: Raum, Abschluss, Wertung und Bestzeit je Bild, laufender Besuch) |
| `truegames.diag.v1` | Diagnosepuffer des Kernmoduls, nur solange die Diagnose läuft, höchstens 400 KB |
| `truegames.progress` | Fortschrittsdatei für die TrueGames-App |

`loadSave()` ruft `cleanSave()` auf. Es ergänzt fehlende Felder aus `defSave()` und prüft jedes Feld. Ein falscher Typ oder eine unbekannte ID fällt auf den Standard zurück. So bleiben alte Spielstände nach Updates gültig.

Zwei Fenster teilen sich einen Spielstand. Vor jedem Schreiben und beim Zurückkehren prüft das Spiel, ob ein anderes Fenster gespeichert hat. Dann überschreibt es nichts, lädt neu und zeigt den neueren Stand mit einem Hinweis (`fremd()`, `uebernehmen()` in `js/spielstand.js`).

Die Spielstand-Datei sichert `querschlaeger.v1` als JSON-Datei `{ game: 'querschlaeger', v: 1, savedAt, save }`. Sichern und Laden nutzen `saveFile()` und `openFile()` aus der Kern-Kopie `tg-diag.js`. Im Browser ist das ein Download und die Dateiauswahl, in der TrueGames-App ab Version 2 der Android-Dialog. Laden prüft `game`, `v`, `credits` und `best`, danach mit `cleanSave()` jedes weitere Feld. Es fragt nach und lädt dann die Seite neu.

### Fortschrittsdatei `truegames.progress` (v1)

- Felder: `v`, `updatedAt`, `xp`, `level`, `levelTitle`, `achievements`, `stats.bestWave`.
- Alle Titel stehen auf Deutsch und Englisch, unabhängig von der gewählten Sprache.
- `unlockedAt` ist der Zeitpunkt des ersten Erreichens, nicht des Abholens.
- Gesperrte Erfolge haben `unlockedAt: null`.
- IDs passen auf `[a-z0-9_]{1,40}`. Titel haben höchstens 60 Zeichen.
- Wenn das Schreiben scheitert, fängt `try/catch` den Fehler ab. Der Spielstand speichert trotzdem.

### Diagnose

Die Diagnose folgt dem TrueGames-Standard (`docs/diagnose.md` in truegames-core). Das Format ist OTLP/JSON mit LogRecords.

- Standardmäßig aus. Die Person schaltet sie unter Optionen ein, oder mit `?diag=1` in der Adresse nach einer Rückfrage. Danach entfernt das Spiel `diag=1` aus der Adresse.
- Beim Einschalten entsteht eine Lauf-ID mit 10 Zeichen. Nach 24 Stunden schaltet sich die Diagnose selbst aus.
- Solange sie läuft, zeigt der Hangar oben das Band „Diagnose aktiv · Lauf-ID“ mit „Datei speichern“ und „Beenden“. Im Flug zeigt ein kleines Zeichen „DIAG“ mit Lauf-ID.
- Das Kernmodul erfasst Fehler, abgelehnte Promises, `console.error`, `console.warn` und Ladezeiten.
- Das Spiel ergänzt Einträge mit `event.name`:

| Eintrag | Inhalt im `body` (JSON) |
| --- | --- |
| `game.start` | Version des Protokolls, Sprache |
| `game.wave` | Je Welle: Welle, Sekunden, Abschüsse, Credits, Hüllen- und Schildschaden, Bildrate, Höchstzahl Gegner und Geschosse, Schnellflug. Dazu der Messwert `perf.fps`. |
| `game.run` | Je Flug: Gerätegröße, Ende, Credits nach Quelle, Schaden nach Quelle |
| `game.cfg` | Ausgangslage des Flugs: wirksame Werte des Schiffs, Geschütze, Pilot, Ausrüstung, Erschwernisse. `res` ist die Welle, nach der ein Zwischenstand fortgesetzt wurde, sonst 0. |
| `game.cards`, `game.caps`, `game.ev`, `game.boss` | Modulwahl, Kapseln, Ereignisse, Bosszeiten |
| `game.buy`, `game.income` | Käufe und Credits im Hangar |

- Die Einträge enthalten nur Zahlen und IDs, keine Namen und keine Eingaben. Werte aus dem Spielstand (Credits, Rekord, Rang, Ausbaustufen) stehen nicht darin.
- Versand: Auf der eigenen Origin (`*.workers.dev`) sendet das Kernmodul die Einträge alle 10 s und beim Verlassen an `/api/v1/diag`. Der Worker setzt `service.name = querschlaeger`, bildet einen Tageshash der IP-Adresse nur für die Ratenbegrenzung (Salz im Geheimnis `TG_SALT`) und leitet per Service Binding `DIAG` an `truegames-diag` weiter. Cloudflare löscht die Einträge nach höchstens 7 Tagen. Eine Cloud-Session findet sie über die Lauf-ID.
- Auf anderen Adressen (lokal, claude.ai-Artefakt) sendet das Spiel nichts (`endpoint: null`).
- „Datei speichern“ lädt die Datei `truegames-diag-querschlaeger-<Lauf-ID>.json` herunter. In der TrueGames-App gehen die Einträge stattdessen an `window.TrueGames`, weil die Android-WebView keine Blob-Downloads kann.
- Zusätzlich gibt es „Teilen“ und „Kopieren“ in den Optionen.
- Der alte lokale Protokollschlüssel `querschlaeger.diag` wird beim Start gelöscht.

### Datenschutz

- Ohne eingeschaltete Diagnose sendet das Spiel keine Daten an einen Server.
- Die Schrift liegt lokal. Es gibt keine Anfragen an Google Fonts.
- Den Datenschutztext der Diagnose zeigen die Optionen direkt beim Schalter. Er hängt davon ab, ob die Adresse sendet.

### Fehler

- `frame()` fängt Fehler je Bild ab. So stoppt ein Fehler nicht die Spielschleife.
- Wenn die Diagnose an ist, landen Fehler als Einträge `js.error` oder `console.error` im Puffer.

### Debug-Zugang

Wenn die Adresse `?debug` enthält, stellt das Spiel `window.__dbg` bereit. Tests nutzen es für Bosse, Schaden, Wellen und Gegner.

## 9. Architekturentscheidungen

| Datum | Entscheidung | Begründung | Verworfen |
| --- | --- | --- | --- |
| 20.12.2026 | Statische Dateien ohne Build | Einfach zu hosten, kein Werkzeug nötig | Framework mit Build |
| 20.12.2026 | Canvas 2D statt WebGL | Reicht für 60 Bilder pro Sekunde, einfacher | WebGL |
| 20.12.2026 | Klänge und Musik per Web Audio | Keine Audiodateien, kleine Größe | Audiodateien |
| 20.12.2026 | Steinschleuder-Steuerung als Standard | Daumen verdeckt das Ziel nicht | Direktes Zielen (bleibt als Option) |
| 20.12.2026 | Jeder Flug startet bei Welle 1, Schnellflug bis zum Rekord | Fortschritt fühlt sich schnell an, Upgrades zählen | Start beim Rekord |
| 21.12.2026 | Suchkopf lenkt erst nach dem ersten Abprall | Zielen über Winkel bleibt der Kern | Sofortige Zielsuche |
| 22.12.2026 | Flugbahn-Module zeigen ihre Bahn in der Ziellinie | Die Person muss weiter genau zielen können | Bahn ohne Vorschau |
| 22.12.2026 | Käufe im Hangar ohne Bestätigung | Wer mehrere Upgrades verteilt, ist sonst zu langsam | Bestätigung vor jedem Kauf |
| 22.12.2026 | Indirekte Treffer zählen nicht als Querschläger oder Trickschuss | Boni belohnen echtes Zielen, weniger Dauermeldungen | Alle Abschüsse gleich zählen |
| 21.12.2026 | Schrift lokal statt Google Fonts | Offline vollständig, keine IP-Übertragung | Google Fonts |
| 25.12.2026 | Der Neon-Stil bleibt. Andere Stile kommen nur für besondere Abschnitte in Frage | Entscheidung des Inhabers: erinnert an Weltraumspiele aus der Spielhalle | Billardsalon, Raumfahrtplakat oder Kreidetafel für das ganze Spiel |
| 25.12.2026 | Dateien zuerst aus dem Cache, Neuladen nach einem Update nur im Hangar | Start in jedem Netz sofort, kein Abbruch im Flug. Neu geladen wird erst, wenn `js/zurueck.js` den Verlauf aufgeräumt hat, sonst bricht der Browser das Neuladen ab | Zuerst das Netz (hing bei schlechter Verbindung) |
| 25.12.2026 | Kleine feindliche Schüsse fängt nur ein Querschläger ab, das Geschoss fliegt weiter | Lohnt das Spiel über die Bande und gibt ein Mittel gegen Schüsse. Mit direkten Schüssen kam der geübte Bot in Flug 2 bis Welle 30 statt 20 | Alle Geschosse fangen ab |
| 25.12.2026 | Zuschlag auf die Hülle von Welle 26 bis 60 steigt von 5 % auf 6 % je Welle | Gegengewicht zum Abfangen: Der geübte Bot kam in Flug 3 bis Welle 61, jetzt bis 55 (vorher 52), je 12 Reihen | 5 % belassen |
| 25.12.2026 | Vier Grafikstufen: volle Schärfe, Schärfe 2, Figuren ohne Leuchtsaum, Schärfe 1,5 | Schwache Geräte bleiben flüssig. Unter 45 Bildern je Sekunde sinkt die Stufe, nach dem Neuladen beginnt sie wieder oben | Einstellung in den Optionen |
| 25.12.2026 | Jeder Gegner und jeder Boss hat eine eigene Figur im Neon-Stil | Form zeigt die Aufgabe, vorher unterschieden sich Bosse nur in der Farbe. Vorschlag vom Inhaber angenommen | Ein Grundkörper für alle Bosse |
| 25.12.2026 | Hülle der Gegner wächst von Welle 26 bis 60 um zusätzlich 5 % je Welle | Der geübte Bot kam in Flug 3 über Welle 80, jetzt bis Welle 52. Flug 1 und 2 bleiben gleich | 3 % (Welle 70), 8 % (Welle 40) |
| 25.12.2026 | Bonus-Credits haben je Welle ein Budget, darüber zählt ein Viertel | Frühe Flüge bleiben gleich, späte überschwemmen den Hangar weniger. Belegt mit `tests/simulation.js` | Boni ganz streichen, Preise erhöhen |
| 25.12.2026 | Bis zu 3 Pixel je CSS-Pixel. Unter 52 Bildern je Sekunde fällt das Spiel auf 2 zurück | Schärfere Linien auf starken Geräten, flüssig auf schwachen | Feste Obergrenze 2 |
| 21.12.2026 | Englisch für alle Gerätesprachen außer Deutsch | Internationale Spielende verstehen Englisch eher | Deutsch als Rückfall (Vorschlag der Katalog-Sitzung) |
| 21.12.2026 | Englische Texte als Überlagerung in `lang-en.js` | Deutsche Tabellen bleiben lesbar, wenig Umbau | Schlüssel-Tabellen mit `t(key)` (abgelöst am 23.12.2026) |
| 21.12.2026 | Fortschrittsdatei zweisprachig | Die App wählt die Sprache selbst | Nur die aktive Sprache |
| 21.12.2026 | Diagnosemodus nur lokal, Weitergabe durch die Person | Kein Tracking | Automatisches Senden |
| 22.12.2026 | Diagnose nach TrueGames-Standard, Balancing-Daten als eigene Einträge, ein Schalter | Ein Format für alle Spiele, Übergabe an die App | Zwei getrennte Protokolle |
| 22.12.2026 | Kernmodul als Kopie `tg-diag.js` | Kein Build-Schritt im Spiel | Import über npm mit Bundler |
| 22.12.2026 | Diagnose ohne Versand an den Collector | Damals kein eigener Server | Route `/api/v1/diag` im Worker |
| 23.12.2026 | GitHub Pages abgeschaltet, ohne Übernahme der Spielstände | Eine Adresse, eigene Origin | Übernahme-Knopf auf der alten Seite |
| 23.12.2026 | Sprachkataloge `lang/de.json` und `lang/en.json`, beide vor dem Start geladen | Schreibregeln: keine Spieltexte im Code; eine neue Sprache braucht nur eine Datei | Texte im Code mit `T()`, Katalog nur bei Bedarf laden |
| 23.12.2026 | Spielstand-Datei zum Sichern und Laden | Der Speicher einer WebView kann verloren gehen; Gerätewechsel | Sicherung über ein Konto (braucht einen Server) |
| 24.12.2026 | Meldungen im Flug über eine Warteschlange (`later()`, `msgUpdate()`), Trickrufe nur am Treffer | Drei Texte standen übereinander und waren unlesbar | Feste Plätze je Meldungsart |
| 24.12.2026 | Höchstens 1 Modul-Kapsel je Sektor, Hülle der Gegner wächst mit 0,006·k² statt 0,0032·k² | Mehr Abschüsse brachten mehr Module, Flug 2 war kaum zu verlieren (Simulation) | Nur mehr Hülle; 0,009·k² (trifft Rekorde ab Welle 45 zu stark) |
| 23.12.2026 | Zwischenstand je Welle, Fortsetzen am Wellenanfang | Kein Verlust beim Schließen; kleiner Datensatz, keine doppelten Credits | Ganzes Spielfeld speichern; nur abrechnen |
| 23.12.2026 | `game.js` in 10 klassische Skripte unter `js/` aufgeteilt | Kleinere Dateien, kein Build, Code bleibt unverändert | ES-Module (geteilte Variablen wie `save` und `G` lassen sich über Importe nicht neu zuweisen) |
| 25.12.2026 | Kreidedimension als eigener Spielzustand mit getrennten Regeln | Der Flug bleibt unberührt, Bots prüfen jeden Raum ohne Browser | Räume im normalen Kampf-Code (viele Sonderfälle) |
| 22.12.2026 | Deploy über Cloudflare Workers Builds: jeder Push auf `main` führt `npx wrangler deploy` aus | Wie die anderen TrueGames-Spiele; `wrangler deploy` mit Static Assets scheitert in Cloud-Sessions am Proxy | Deploy aus der Session mit eingebetteten Dateien (Notlösung vom 22.12.2026, entfernt) |
| 22.12.2026 | Versand an `truegames-diag` über den eigenen Worker, Route ohne Kernimport nachgebaut (wie `handleDiag`) | Entscheidung des Inhabers; das Spiel hat keinen Bundler | `handleDiag` aus dem Kern mit Build |

## 10. Qualitätsanforderungen

| Szenario | Prüfung |
| --- | --- |
| Ein Flug mit 49 Geschossen läuft auf einem HMD Skyline mit mindestens 30 Bildern pro Sekunde. | Diagnoseprotokoll vom 21.12.2026: Schnitt 60, Minimum 30. |
| Die englische Version zeigt keinen deutschen Text. | Playwright-Test durchsucht alle Tabs und das Ergebnis nach deutschen Wörtern. |
| Einführung, Ereignisse, Geschütze, Gegner, Ausrüstung, Bosse und Diagnose laufen ohne JavaScript-Fehler. | `node tests/alle.js`, 25 Testdateien, meist Playwright mit Pixel-7-Emulation (`tests/README.md`). |
| Ohne Netz startet das Spiel nach dem ersten Besuch. | Service Worker cacht `FILES`. |
| Das Spiel stellt keine Anfrage an fremde Hosts. | Playwright-Test zählt externe Anfragen: 0. |

## 11. Risiken und technische Schulden

| Thema | Risiko oder Schuld | Gegenmaßnahme |
| --- | --- | --- |
| Gemeinsamer Gültigkeitsbereich | Die Dateien in `js/` teilen sich ihre Namen. Ein doppelter Name bricht das Laden ab. | Tests laden das ganze Spiel; neue Namen vorher suchen. |
| Balancing | Ein Protokoll vom 21.12.2026 zeigte zu viele Credits und Kapseln ab Welle 8. Die Simulation zeigt nach dem Deckel vom 24.12.2026 noch zu viele Credits ab Flug 3. | Neue Diagnoseprotokolle mit Credits nach Quelle auswerten. |
| Cache | Ein vergessener Cache-Name liefert alte Dateien. | Schritte in Kapitel 7. |
| Kernmodul-Kopie | `tg-diag.js` und die Route in `cloudflare/index-route.js` veralten, wenn sich der Kern ändert. | Bei neuer Kernversion die Kopie neu erzeugen und die Route mit `handleDiag` vergleichen. |

## 12. Glossar

| Begriff | Bedeutung |
| --- | --- |
| Abpraller | Ein Geschoss prallt an einer Wand ab. Upgrade „Abpraller“ legt fest, wie oft. |
| Aufklärungsdatei | Tab mit Wissen über Gegner. Abschüsse decken Schwachstelle und Taktik auf. |
| Bauplan | Beute von Bossen. Schaltet ein Schiffsteil frei. |
| Bonus-Budget | Betrag an Bonus-Credits je Welle, der voll zählt: 20 + 5 × Welle. |
| Boost | Zeitlich begrenzter Effekt aus einer Kapsel, 10 s lang. |
| Bandenschuss | Treffer mit einem Geschoss, das vorher abgeprallt ist. |
| Credits | Währung für Käufe im Hangar. |
| Ausbaustufe | Aussehen des Schiffs in 4 Stufen (0 bis 3), abhängig von der Summe aller Upgrade-Stufen. |
| Defensivplatz | Platz für einen Gegenstand der Verteidigung: Schildgenerator oder Panzerung. |
| Diagnose | Freiwilliges Erfassen technischer Einträge und der Werte von Flügen. Schalter unter Optionen. |
| Kreidedimension | Story-Mission im Kreidestil mit eigenen Regeln, siehe `spiel.md`. |
| Kulisse | Hintergrundbild eines Sektors aus einer fernen und einer nahen Ebene. Es hat keine Wirkung auf das Spiel. |
| Lauf-ID | Zufällige Kennung eines Diagnoselaufs aus 10 Zeichen. |
| EP | Erfahrungspunkte. Sie heben den Rang. |
| Elite-Gegner | Gegner mit Zusatzeigenschaft ab Welle 15, dreifache Credits. |
| Erfolg | Dauerhaftes Ziel mit einmaliger Belohnung. |
| Erschwernis | Freiwillige Regel, die Flüge schwerer macht und Belohnungen erhöht. |
| Flugbahn-Modul | Modul, das die Bahn der Geschosse ändert: Drall, Wellenschuss, Schwung. |
| Flug | Ein Durchgang von Welle 1 bis zur Zerstörung oder zum Abbruch. |
| Fortschrittsdatei | Eintrag `truegames.progress` für die TrueGames-App. |
| Geschütz | Hauptwaffe des Schiffs, zum Beispiel Blaster oder Mörser. |
| Hangar | Hauptbildschirm zwischen den Flügen. |
| Indirekter Treffer | Schaden durch Explosion oder Kettenblitz statt durch das Geschoss selbst. |
| Kapsel | Fallender Gegenstand. Wer sie trifft, bekommt Boost, Sofort-Effekt oder Modul. |
| Kette | Zahl schneller Abschüsse hintereinander. Sie erhöht die Credits. |
| Mission | Wechselndes Ziel mit Belohnung in Credits und EP. |
| Modul | Effekt für den aktuellen Flug, stapelbar in Stufen. |
| Pilot | Figur im Cockpit mit Vor- und Nachteilen. |
| Querschläger | Abschuss mit einem abgeprallten Geschoss. Bringt Bonus-Credits. Auch der Spieltitel. |
| Rang | Stufe der Person, steigt mit EP. |
| Schiffsteil | Festes Modul für jeden Flug, aus einem Bauplan. |
| Schnellflug | Beschleunigter Flug durch Wellen unter dem Rekord. |
| Sektor | Abschnitt aus 10 Wellen mit eigener Optik, Musik und Boss. |
| Sektorboss | Boss jeder 10. Welle mit 3 Phasen und goldenem Schwachpunkt. |
| Spezialwaffe | Starke Waffe, lädt sich durch Abschüsse auf. Genau eine ist ausgerüstet. |
| Spielstand-Datei | JSON-Datei mit dem ganzen Spielstand, in den Optionen gesichert und geladen. |
| Sprachkatalog | Datei mit allen Spieltexten einer Sprache: `lang/de.json` oder `lang/en.json`. |
| Sternensprung | Neustart ab Rekord Welle 40 für Sternenstaub. |
| Sternenstaub | Währung für dauerhafte Boni nach einem Sternensprung. |
| Synergie | Benannte Kombination zweier Geschoss-Eigenschaften. |
| Trickschuss | Doppelbande, Billardmeister oder Mehrfachtreffer eines Geschosses. |
| Upgrade | Dauerhafte Verbesserung im Hangar, zum Beispiel Hülle oder Schaden. |
| Welle | Gruppe von Gegnern. Nach jeder Welle gibt es einen Bonus. |
| WebView | Eingebetteter Browser in einer App, hier in der TrueGames-App. |
| Zwischenstand | Stand des laufenden Flugs in `save.run`. Damit setzt die Person einen unterbrochenen Flug fort oder rechnet ihn ab. |
