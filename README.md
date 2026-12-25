# Querschläger – Space Shooter

Stand: 23.12.2026 · Status: spielbar, in Entwicklung · Englischer Titel: Ricochet

Querschläger ist ein Endlos-Weltraum-Shooter für das Handy. Du spielst mit einer Hand. Das Schiff steht fest unten und feuert in die Gegenrichtung deines Daumens. Geschosse prallen an den Wänden ab. So triffst du Gegner hinter Trümmern und Schilden über Winkel.

Das Spiel ist eine installierbare Web-App (PWA). Es hat keine Werbung, keine Käufe und kein Tracking. Es lädt nichts von fremden Servern.

## Spielen

1. Öffne https://querschlaeger.byoernn.workers.dev.
2. Wähle im Browser-Menü „Zum Startbildschirm hinzufügen“.
3. Starte das Spiel vom Startbildschirm. Danach läuft es auch offline.

## Tests

`node tests/alle.js` startet alle Browser-Tests. Details in [tests/README.md](tests/README.md).

## Lokal starten

1. Öffne ein Terminal im Repo-Ordner.
2. Führe `python3 -m http.server` aus.
3. Öffne `http://localhost:8000`.

Das Spiel braucht keinen Build-Schritt und keine Abhängigkeiten.

## Dokumentation

- [docs/README.md](docs/README.md): Übersicht und offene Punkte
- [docs/architektur.md](docs/architektur.md): Aufbau nach arc42, mit Glossar
- [docs/spiel.md](docs/spiel.md): Regeln, Bildschirme, Bedienung, Inhalte

## Lizenzen

© 2026 byoernn. Der Code und die eigenen Inhalte stehen unter der [GNU General Public License 3.0](LICENSE). Ausgenommen ist die Schrift:

Schrift Chakra Petch (Cadson Demak), SIL Open Font License 1.1, siehe `fonts/OFL.txt`.
