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

Keine Build-Schritte, keine Abhängigkeiten: `index.html`, `game.js`, `manifest.json`, `sw.js`, `icons/`.
