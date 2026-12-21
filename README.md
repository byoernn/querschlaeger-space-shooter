# Querschläger – Space Shooter

Endlos-Weltraum-Shooter für das Handy als installierbare Web-App (PWA), mit einer Hand spielbar.

- Das Schiff steht fest unten und feuert in die Richtung des Fingers.
- Geschosse prallen an den Wänden ab: Gegner hinter Trümmern und Schilden über Winkel treffen. Abpraller-Treffer bringen Bonus-Credits.
- Gegner: Jäger (schnell), Drohne (mittel), Panzer (langsam), Wächter (Frontschild), Lauerer (hinter Trümmern), Blasenschilde, Boss jede 5. Welle.
- Hangar: Hülle, Schild, Regeneration, Schaden, Feuerrate, Mehrfachschuss, Abpraller, Durchschlag, Spezial-Aufladung, Rumpfform, Lackierung.
- Spezialwaffen (eine ausrüstbar): Nova-Schlag, Hyperlaser, Super-Schild, Satelliten, Raketenschwarm.

## Spielen / installieren

Über GitHub Pages öffnen und im Browser-Menü „Zum Startbildschirm hinzufügen“ wählen. Danach läuft das Spiel auch offline.

Lokal: `python3 -m http.server` im Ordner starten und `http://localhost:8000` öffnen.

Keine Build-Schritte, keine Abhängigkeiten: `index.html`, `game.js`, `lang-en.js`, `manifest.json`, `manifest-en.json`, `sw.js`, `icons/`, `fonts/`.

Ohne Werbung, ohne Käufe, ohne Tracking. Das Spiel lädt nichts von fremden Servern.

## Sprachen

Deutsch und Englisch (englischer Titel: **Ricochet**). Die Sprache folgt dem Gerät (Deutsch → Deutsch, sonst Englisch) und lässt sich unter Optionen umschalten. Englische Texte stehen in `lang-en.js`, das englische Manifest in `manifest-en.json`.

## Fortschrittsdatei (optional)

Nach jedem Speichern schreibt das Spiel zusätzlich `localStorage['truegames.progress']` (Format v1): EP, Rang mit Titel, alle Erfolge mit Zeitpunkt des ersten Erreichens und die beste Welle, Titel jeweils auf Deutsch und Englisch. Ein Launcher wie TrueGames kann das anzeigen. Im Browser bleibt der Eintrag ungenutzt; das Spiel hängt von nichts davon ab.

## Katalog-Material

`store/de/` und `store/en/`: je fünf Hochformat-Screenshots (1082×1922) und Cover (1920×1080, 1024×500).

## Lizenzen

Schrift Chakra Petch (Cadson Demak), SIL Open Font License 1.1, siehe `fonts/OFL.txt`.
