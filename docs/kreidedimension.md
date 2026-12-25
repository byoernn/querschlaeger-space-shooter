# Kreidedimension – Umsetzungsplan

Stand: 25.12.2026 · Status: Entwurf, Umsetzung noch nicht freigegeben

Spielbare Probe: https://claude.ai/artifact/MgCRdUxs63k41Ww1zYTmJ7 (nur für den Inhaber sichtbar)

## 1. Ziel

Die Kreidedimension ist eine Story-Mission von 3 bis 4 Minuten. Ein Schwarzes Loch verschluckt das Schiff. Die Person zeichnet Sternbilder mit gezielten Schüssen und findet so nach Hause. Die Mission übt das Zielen über die Bande. Das hilft danach im Endlos-Modus.

## 2. Regeln

- 5 Räume. Jeder Raum hat ein Sternbild mit nummerierten Sternen. Nur der nächste Stern zählt.
- Ein Schuss je Loslassen. Es gibt kein Dauerfeuer.
- Ein voller Stern zählt bei jedem Treffer. Ein hohler Stern zählt nur nach einem Abpraller.
- Ab Raum 2 rutscht der Schwamm je Fehlschuss um 28 tiefer. Ein Treffer schiebt ihn um 45 hoch. Bei 400 ist der Raum verloren.
- Upgrades, Module und Spezialwaffe wirken nicht. Der Flug wartet unverändert.
- Nach 2 Fehlversuchen wird die Ziellinie länger. Nach 3 zeichnet Stummel den Raum fertig.
- Die Person kann die Mission sofort überspringen und im Hangar nachholen.

| Raum | Neu | Stand |
| --- | --- | --- |
| 1 Ankunft | Zielen und Loslassen, ohne Schwamm | in der Probe |
| 2 Über den Rand | Hohle Sterne, Schwamm | in der Probe |
| 3 Schräge Striche | Zusätzliche Banden, 1 Stern mit 2 Abprallern | Probe ohne 2 Abpraller |
| 4 Kritzel | Bewegte Störer, kehren nach 6 s zurück | Probe ohne Rückkehr |
| 5 Der Schwamm | Boss in 3 Phasen mit wechselnder offener Seite, dann die Tür | Probe zu harmlos |

**Auslöser:** Beim ersten Mal in der ersten Kampfpause ab Welle 11. Danach höchstens einmal je Flug als Wahl zwischen zwei Wellen: hineinfliegen oder weiter.

**Belohnung:** Modul oder 40 % Hülle, dazu 20 + 6 × Welle Credits. Beim ersten Mal kommen Stummel als Begleiter und die Schiffsform „Kreide“ dazu. Beides ist nur Aussehen.

## 3. Bewertung

Noten von 1 bis 5. 3 ist solide, 4 ist neben guten Handyspielen vorzeigbar. „Probe“ ist die unabhängige Bewertung vom 25.12.2026, vor der Regel „ein Schuss je Loslassen“. Grundlage waren Konzept und Regeln, nicht das Spielen.

| Achse | Probe | Ziel nach M2 | Ziel zur Veröffentlichung |
| --- | --- | --- | --- |
| Spielidee | 4 | 4 | 4 |
| Lernkurve | 4 | 4 | 4 |
| Spannung | 2 | 4 | 4 |
| Abwechslung | 3 | 4 | 4 |
| Wiederspielwert | 2 | 2 | 4 |
| Anbindung ans Hauptspiel | 3 | 3 | 4 |
| Geschichte | 4 | 4 | 4 |
| Rückmeldung, Touch, Grafik | offen | 3 | 4 |

Befunde und Abhilfe:

| Befund | Abhilfe | Meilenstein |
| --- | --- | --- |
| Blindes Schwenken mit Dauerfeuer schaffte die Räume meist in 7 bis 21 s | Ein Schuss je Loslassen, Fehlschuss kostet | erledigt in der Probe |
| Ziellinie verrät jeden hohlen Stern | Ab Raum 3 nur 60 Einheiten nach dem ersten Abpraller | M1 |
| Alle Sternbilder sind spiegelgleich | Ab Raum 2 höchstens 1 Spiegelpaar | M1 |
| Raum 5 ist nicht verlierbar | Boss in 3 Phasen, Tropfen löschen Türsterne | M2 |
| Raum 4 ist nach dem Wegradieren leer | Kritzel kehren nach 6 s zurück | M2 |
| Nur 5 Bilder für alle Besuche | 10 weitere Sternbilder, Wertung nach Schüssen | M4 |
| Bildzeit 13 bis 22 ms im Testrechner | Fertige Teile zwischenspeichern, Ziel höchstens 8 ms | M1 |

## 4. Meilensteine

Nach jedem Meilenstein folgt eine Bewertung mit Noten und Belegen. Liegt eine Achse unter ihrem Ziel, wird erst nachgebessert. Die Bewertung macht nicht der Autor der Änderung allein: Dazu kommt jedes Mal ein unabhängiger Prüfer.

| Meilenstein | Inhalt | Bewertung danach |
| --- | --- | --- |
| M1 Kern | Eigener Spielzustand, Räume 1 bis 3, Steuerung, Zeichnung, Hilfe nach Fehlversuchen. Start nur über `?debug` | Spielgefühl, Zielen, Touch. **Der Inhaber testet auf dem Handy** |
| M2 Finale | Räume 4 und 5, Tür | Spannung, Abwechslung |
| M3 Geschichte | Schwarzes Loch, Stummels Sätze zwischen den Räumen, Kreideklang, Belohnung, Überspringen, Zwischenstand | Geschichte, Rückmeldung, Grafik. **Der Inhaber testet den ganzen Ablauf** |
| M4 Wiederkehr | 10 weitere Sternbilder, Wahl im Flug, „Zielübung“ im Hangar mit 1 bis 3 Sternen je Raum | Wiederspielwert, Anbindung |
| M5 Abnahme | Code-Prüfung, alle Tests, Doku, Version, Katalogbild | Gesamtnote, dann Freigabe für `main` |

## 5. Technik

- `js/kreide-regeln.js`: Räume und Regeln ohne Zeichnung. Läuft auch in Node, damit Bots jeden Raum prüfen.
- `js/kreide-bild.js`: Zeichnung. Tafel, Figuren und fertige Striche werden vorgezeichnet.
- `js/kreide.js`: Ablauf, Eingabe, Texte, Belohnung. Neuer Wert `state = 'kreide'`. `G` bleibt unberührt.
- Spielstand: `save.kreide` mit Raum, Fehlversuchen, Abschluss und Wertung. `cleanSave()` prüft jedes Feld.
- Schließt die Person das Spiel, beginnt der laufende Raum beim Fortsetzen neu.
- Ein Tipp auf Pause geht wie im Flug. Texte stehen in `lang/de.json` und `lang/en.json`.
- Zu prüfen: Zielmodus „Direkt“, Querformat, kleine Handys, Flug mit Rekord über Welle 11, Spezialknopf ausgeblendet.

## 6. Abnahme

- Blindes Schießen schafft Raum 2 bis 5 in höchstens 5 % von 200 Läufen.
- Ein Bot mit ±7° Zielfehler schafft Raum 2 bis 5 je zu 40 bis 75 % im ersten Versuch, mit ±2° zu mindestens 95 %. Aktuell in Raum 2 bis 4: blind 0 bis 2 %, ±7° 32 bis 54 % (Raum 4 noch zu schwer), ±2° 98 bis 100 %. Die Bots kennen die Winkel, Menschen brauchen länger.
- Jeder Stern hat mindestens 1,5° Trefferfenster.
- Welle, Hülle, Module und Credits sind nach der Mission unverändert, bis auf die Belohnung.
- Überspringen braucht höchstens 2 Tipps.
- Auf dem Handy: ganze Mission in 3 bis 4 Minuten, flüssig, mit einem Daumen.
