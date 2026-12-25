# Kreidedimension

Stand: 25.12.2026 · Status: gebaut in Version 0.27.0 auf dem Branch `claude/qualitaet`, Handytest offen

Die Regeln für die Spielenden stehen in [spiel.md](spiel.md), der technische Aufbau in [architektur.md](architektur.md). Dieses Dokument hält Ziel, Bewertung und Messwerte fest.

## 1. Ziel

Die Kreidedimension ist eine Story-Mission von wenigen Minuten. Die Person zeichnet Sternbilder mit gezielten Schüssen und findet so nach Hause. Die Mission übt das Zielen über die Bande. Das hilft danach im Endlos-Modus.

## 2. Räume

| Raum | Neu |
| --- | --- |
| 1 Der Drachen | Zielen und Loslassen, ohne Schwamm |
| 2 Der Fisch | Hohle Sterne, Schwamm |
| 3 Das Boot | Schräge Striche als Banden, 1 Stern mit 2 Abprallern |
| 4 Der Fuchs | Kritzel, kurze Ziellinie |
| 5 Die Tür | Schwamm als Boss, danach die Tür mit Tropfen |
| 6 bis 15 | Weitere Sternbilder für Wiederkehr und Kreidetafel, 3 davon mit wanderndem, 4 mit glimmendem Stern |

## 3. Bewertung

Noten von 1 bis 5. 3 ist solide, 4 ist neben guten Handyspielen vorzeigbar. Unabhängige Prüfer haben am 25.12.2026 in mehreren Runden bewertet. Nach jeder Runde wurde nachgebessert.

| Achse | Probe | Runde 1 | Runde 2 | Runde 3 und 4 | Zuletzt geändert |
| --- | --- | --- | --- | --- | --- |
| Spielidee | 4 | 4 | 4 | – | – |
| Lernkurve | 4 | 3 | 4 | – | – |
| Spannung | 2 | 3 | 3 | 3 | Boss kommt stetig näher, aber langsamer als in Runde 4 |
| Abwechslung | 3 | 3 | 3 | 4 (knapp) | Glimmende Sterne in 4 Bildern |
| Wiederspielwert | 2 | 3 | 3 | 4 (knapp) | Zielzeit mit Abzeichen je Bild |
| Anbindung ans Hauptspiel | 3 | 4 | 4 | – | – |
| Geschichte | 4 | 4 | 4 | – | – |
| Touch | offen | 3 | 4 (knapp) | 4 | Finger zählt auch, wenn er beim Neustart schon aufliegt |
| Lesbarkeit | offen | 3 | 4 | – | – |

Spannung steht als einzige Achse auf 3. Der Prüfer nannte eine knappe 4, wenn der Boss mit 8 bis 10 statt 14 Einheiten je Sekunde sinkt. Das ist umgesetzt (9), aber nicht neu benotet. Alle Noten beruhen auf Code, Bots und Bildern, nicht auf einem echten Handy.

## 4. Messwerte

Bots spielen die echten Regeln. `node tools/kreide-bots.js 250` misst neu. Die Bots kennen die richtigen Winkel, Menschen brauchen länger.

| Bot | Ziel | Raum 2 bis 4 | Raum 5 | Raum 6 bis 15 |
| --- | --- | --- | --- | --- |
| Blind | höchstens 5 % | 0 bis 4 % | 3 % | 0 bis 8 % |
| Anfänger, ±7° Zielfehler | 40 bis 75 % | 53 bis 65 % | 69 % | 46 bis 61 % |
| Geübt, ±2° Zielfehler | mindestens 95 % | 99 bis 100 % | 100 % | 99 bis 100 % |
| Ruhig, ±2°, 2,6 s je Schuss | mindestens 90 % | 96 bis 100 % | 99 % | 99 bis 100 % |

- Einzelwerte schwanken bei 80 Läufen je Bild um mehrere Prozentpunkte.
- Jeder Stern hat mindestens 2,5° Trefferfenster.
- Zeichenzeit: 3 bis 7 ms je Bild im Testrechner, Ziel höchstens 8 ms. Die Probe brauchte 13 bis 22 ms.

## 5. Entscheidungen

| Entscheidung | Grund |
| --- | --- |
| Ein Schuss je Loslassen | Dauerfeuer schaffte jeden Raum ohne Zielen in 7 bis 21 s |
| Verdeckte Sterne werden übersprungen, Querschläger drücken den Schwamm zurück | Sonst war ein Raum lange vor dem Verlust unlösbar |
| Die Türszene ist nicht verlierbar | Nach dem Boss soll niemand scheitern |
| Der Abschluss zählt beim Sieg in Raum 5, nicht nach dem Schlusstext | Überspringen oder Schließen kostet nichts |
| Der Boss sinkt nur mit 9 Einheiten je Sekunde | Mit 14 verlor, wer genau, aber ruhig zielt. Zielen soll zählen, nicht Tempo |
| Bestzeit nur bei 3 Sternen und in einem Zug | Erst genau, dann schnell |
| Üben im Hangar bringt keine Credits | Kein Zwang zum Wiederholen |

## 6. Offen: Test auf dem Handy

- Ist das Zielen mit einem Daumen angenehm, vor allem der Stern mit 2 Abprallern im Boot?
- Ist Raum 5 spannend oder zu leicht?
- Dauert die ganze Story 3 bis 5 Minuten?
- Passen Ton, Vibration und Bildrate?
- Im Querformat ist die Tafel klein. Hochformat ist empfohlen.
