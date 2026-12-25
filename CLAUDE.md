# Hinweise für Claude

- Antworte auf Deutsch.
- Doku nach arc42 auf Deutsch, Schreibregeln in `docs/schreibregeln.md` (gemeinsame Regeln in `byoernn/truegames-core`). Neue Fachbegriffe zuerst ins Glossar (`docs/architektur.md`, Kapitel 12).
- Architektur: `docs/architektur.md`. Spiel: `docs/spiel.md`. Offene Punkte: `docs/README.md`.
- Wenn du Regeln, Inhalte oder Zahlen im Spiel änderst, passe `docs/spiel.md` an.
- Vor jedem Commit: `node tests/alle.js` muss grün sein (`tests/README.md`).
- Wenn du Dateien änderst, erhöhe die Version in `version.txt`, `CACHE` in `sw.js` und `GAME_VERSION` in `js/spielstand.js` und ergänze `CHANGELOG.md`. Neue Dateien gehören in `FILES`.
- Spieltexte stehen nie im Code, sondern in `lang/de.json` und `lang/en.json` (beide Sprachen). Im Code: `msg('schluessel')`, Tabellentexte unter dem Namen der Tabelle.
- Das Spiel darf keine Werbung, keine Käufe, keine Demo-Version und kein Tracking enthalten. Es darf nie von TrueGames abhängen.
- Committen und pushen nur auf ausdrückliche Anweisung des Inhabers.
