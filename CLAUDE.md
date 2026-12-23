# Hinweise für Claude

- Antworte auf Deutsch.
- Doku nach arc42 auf Deutsch, Schreibregeln in `docs/schreibregeln.md` (gemeinsame Regeln in `byoernn/truegames-core`). Neue Fachbegriffe zuerst ins Glossar (`docs/architektur.md`, Kapitel 12).
- Architektur: `docs/architektur.md`. Spiel: `docs/spiel.md`. Offene Punkte: `docs/README.md`.
- Wenn du Regeln, Inhalte oder Zahlen im Spiel änderst, passe `docs/spiel.md` an.
- Vor jedem Commit: `node tests/alle.js` muss grün sein (`tests/README.md`).
- Wenn du Dateien änderst, erhöhe `CACHE` in `sw.js`. Neue Dateien gehören in `FILES`.
- Spieltexte brauchen Deutsch und Englisch: `T('…', '…')` im Code, Tabellentexte in `lang-en.js`.
- Das Spiel darf keine Werbung, keine Käufe, keine Demo-Version und kein Tracking enthalten. Es darf nie von TrueGames abhängen.
- Committen und pushen nur auf ausdrückliche Anweisung des Inhabers.
