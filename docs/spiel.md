# Querschläger – Spielbeschreibung

Stand: 23.12.2026 · Status: Entwurf · Schreibregeln: [schreibregeln.md](schreibregeln.md) · Begriffe: [Glossar](architektur.md#12-glossar)

Dieses Dokument beschreibt Regeln, Bildschirme, Bedienung, Gegnerverhalten und Inhalte. Alle Zahlen stammen aus dem Code in `js/` mit Stand vom 23.12.2026.

## 1. Regeln

### Ziel

Die Person fliegt Welle um Welle, bis die Hülle des Schiffs leer ist. Jeder Flug startet bei Welle 1. Credits aus dem Flug kauft sie im Hangar in Upgrades um. So kommt sie im nächsten Flug weiter.

### Schiff und Schaden

- Das Schiff steht fest unten in der Mitte und bewegt sich nicht.
- Treffer gehen zuerst auf den Schild, dann auf den Schildgenerator, dann auf die Hülle.
- Eine Panzerung verringert den Schaden an der Hülle.
- Wenn das Schiff 2,5 s lang keinen Treffer bekommt, lädt der Schild nach.
- Wenn die Hülle unter 25 % fällt, vibriert das Handy wie ein Herzschlag.

Das Schiff wächst sichtbar mit dem Ausbau. Es zählt die Summe aller Upgrade-Stufen: ab 6 Seitenkanonen, ab 25 Außenflügel, ab 60 Heckfinnen und Lichtkante. Die eigenen Geschosse werden je Ausbaustufe etwas breiter. Trefferfläche und Schaden ändern sich dadurch nicht.

### Geschosse

- Geschosse prallen an den Seitenwänden und an Metalltrümmern ab.
- Upgrade „Abpraller“ legt die Zahl der Abpraller fest, Upgrade „Durchschlag“ die Zahl durchdrungener Gegner.
- Jeder Abpraller erhöht den Schaden des Geschosses um 25 %, höchstens 4-mal.
- Ein Abschuss mit abgeprallten Geschossen ist ein Querschläger. Er bringt Bonus-Credits: 30 % des Gegnerwerts bei 1 Abpraller, sonst 50 % je Abpraller, höchstens 4 Abpraller.
- Ein Geschoss fängt nach dem ersten Abpraller kleine feindliche Schüsse ab und fliegt weiter. Direkte Schüsse fangen sie nicht ab. Plasmakugeln zerstört jedes Geschoss.
- Trickschüsse: Doppelbande (2 Abpraller), Billardmeister (3 und mehr), Doppeltreffer, Dreifachtreffer und Kettenreaktion (mehrere Abschüsse mit einem Geschoss).
- Ein indirekter Treffer bringt keinen Querschläger-Bonus und zählt nicht als Trickschuss.

### Kette

- Schnelle Abschüsse hintereinander bilden eine Kette.
- Wenn 2,6 s lang kein Abschuss kommt oder die Hülle Schaden nimmt, reißt die Kette.
- Jeder Abschuss in der Kette erhöht die Credits um 2 %, höchstens um 50 % ab 25 Abschüssen.

Bonus-Credits aus Bande, Mehrfachtreffern und Kette haben je Welle ein Budget von 20 + 5 × Welle. Darüber zählen sie nur noch zu einem Viertel. Der Grundwert jedes Abschusses zählt immer voll. Die Anzeige nennt immer den gezahlten Betrag.

### Wellen und Sektoren

- 10 Wellen bilden einen Sektor. Nach 6 Sektoren beginnt der Kreis von vorn, mit römischer Ziffer.
- Nach jeder Welle gibt es 5 Credits je Wellennummer.
- Nach Welle 2 und jeder 5. Welle wählt die Person ein Modul aus 3 Karten.
- Welle 5 bringt den Mini-Boss „Kanonenboot“. Jede weitere 5. Welle bringt einen Boss.
- Jede 10. Welle bringt einen Sektorboss mit 3 Phasen. Sein goldener Schwachpunkt sitzt hinten. Treffer dort zählen 2,5-fach.
- Jeder Sektor hat eine eigene Kulisse in 2 Ebenen: Asteroiden, Wolkenbänke, Ringplanet, Sonne, Wracks oder Raumgitter. Die Kulisse ist dunkler als alles, was trifft, und hat keine Wirkung.
- Ein besiegter Boss zerfällt in 12 Splitter. Dazu läuft das Spiel 0,9 s in Zeitlupe.
- Wenn die Person einen Sektor zum ersten Mal erreicht, bekommt sie 60 Credits je Sektornummer.

### Zwischenstand

Das Spiel speichert den Flug nach jeder Welle und beim Start jeder Welle ab Welle 2.

- Wenn das Spiel im Flug geschlossen wird, fragt es beim nächsten Start: „Weiterfliegen“ oder „Abrechnen“.
- **Weiterfliegen:** Der Flug beginnt am Anfang der unterbrochenen Welle. Credits, Module, Hülle, Schild und Spezialwaffe haben den Stand vom Beginn dieser Welle.
- **Abrechnen:** Die Person bekommt Credits, EP, Rekord und Missionen bis zum Zwischenstand, wie bei „Flug beenden“.
- Credits aus einer unterbrochenen Welle zählen nicht.
- Wenn das Schiff schon zerstört war, zeigt das Spiel beim Start das Ergebnis.
- Welle 1 und die Einführung haben keinen Zwischenstand.

### Schnellflug

Wenn die Welle mindestens 2 unter dem Rekord liegt, kommen die Gegner schneller. Upgrade „Triebwerk“ legt das Tempo fest.

### Ereignisse

Ab Welle 4 startet mit 35 % Chance ein Ereignis in der Welle.

| Ereignis | Ab Welle | Ablauf |
| --- | --- | --- |
| Schatzfrachter | 4 | Fliegt quer übers Feld und flieht. Abschuss bringt viele Credits und eine Kapsel. |
| Meteorschauer | 4 | Brocken fallen 6 s lang. Steinbrocken bringen Credits, Metallbrocken lenken Geschosse um. |
| Versorgungskiste | 6 | Treibt langsam nach unten. Abschuss öffnet eine Modulwahl. Höchstens 1 je Sektor. |

### Kapseln

Abschüsse lassen mit 5 % Chance eine Kapsel fallen. Das Modul Bergungsdrohne erhöht die Chance um 3 % je Stufe. Bosse lassen immer 2 fallen, davon 1 mit Sofort-Effekt. Je Sektor fällt höchstens 1 Modul-Kapsel, danach kommt an ihrer Stelle ein Boost. Die Person sammelt eine Kapsel ein, indem sie sie trifft.

| Art | Anteil | Wirkung |
| --- | --- | --- |
| Boost | 60 % | 10 s lang: Dreifachschuss, Turbo-Feuer, Gummiwände, Sprenggeschosse, Zeitlupe oder Panzerbrecher |
| Sofort-Effekt | 25 % | Reparatur, Credit-Kiste oder Energiezelle |
| Modul | 15 %, höchstens 1 je Sektor | Zufälliges Modul für den Flug |

### Kreidedimension

Eine Story-Mission im Kreidestil mit 5 Räumen. In einer Kampfpause ab Welle 11 verschluckt ein Schwarzes Loch das Schiff. Der Flug wartet unverändert. Stummel, ein Kreidestück, führt durch die Räume.

- Jeder Raum ist ein Sternbild mit nummerierten Sternen. Der nächste freie Stern zählt.
- Ein Schuss je Loslassen. Upgrades, Module und Spezialwaffe wirken nicht.
- Voller Stern: jeder Treffer zählt. Hohler Stern: nur nach einem Abpraller. Doppelt umrandet: erst nach 2 Abprallern. Mit Pfeilen: Der Stern wandert.
- Ab Raum 2 sinkt der Schwamm. Ein Fehlschuss senkt ihn stark, ein Treffer hebt ihn. Er wischt Sterne weg, die er erreicht. An der roten Linie ist der Raum verloren.
- Verdeckt der Schwamm alle offenen Sterne, drückt ihn jeder Querschläger zurück.
- Glimmender Stern: Ein Ring läuft ab. Ist der nächste Stern dann nicht gezeichnet, erlischt er. Er kommt in 4 der späten Bilder (Katze, Blitz, Kanne, Schnecke) vor.
- Kritzel fangen Schüsse ab. Ein Querschläger radiert sie für 6 s weg.
- Raum 5: Der Schwamm ist der Boss mit 6 Treffern. Er kommt stetig näher. Nur Querschläger schaden ihm. Nach 2 Treffern reißt eine Seite auf, dann zählt nur diese. Die Seite wechselt mit jedem Treffer. Die letzten 2 Treffer sind schneller. Seine Tropfen machen die Kanone kurz nass und bringen ihn näher. Danach zeichnet die Person die Tür. Tropfen wischen dabei Sterne weg, verlieren kann man hier nicht.
- Nach einem verlorenen Raum bleibt die Hälfte stehen, die Fehlschüsse zählen weiter. Ab dem 3. Versuch hilft Stummel: Der Schwamm ist halb so schnell, die Ziellinie voll. Nach 3 Fehlversuchen kann Stummel den Raum fertig zeichnen.
- „Überspringen“ beendet die Mission nach einer Rückfrage ohne Belohnung. Eine schon verdiente Belohnung bleibt. Die Story lässt sich im Hangar nachholen.

| Wertung | Bedingung |
| --- | --- |
| 3 Sterne | höchstens 1 Fehlschuss |
| 2 Sterne | höchstens 4 Fehlschüsse |
| 1 Stern | mehr Fehlschüsse oder mit Hilfe |

Bei 3 Sternen zählt auch die Zeit, wenn das Bild in einem Zug gelingt. Die Kreidetafel zeigt die Bestzeit. Wer die Zielzeit schafft, bekommt das Abzeichen ✦. Die Zielzeit beträgt 3 s je Stern, in Raum 5 zusätzlich 3 s je Boss-Treffer.

Ab Welle 17 erscheint einmal je Flug ein Schwarzes Loch als Wahl: hineinfliegen oder weiterfliegen. Innen warten 2 Sternbilder. Ist die Story noch offen, geht stattdessen die Story weiter. Das Loch wartet auf die Meldungen der Kampfpause, höchstens etwa 8 s.

Belohnung im Flug: 20 + 6 × Welle Credits, 10 Credits je Wertungsstern, dazu ein Modul oder 40 % Hülle. Der erste Abschluss bringt Stummel als Begleiter und den Rumpf „Kreide“. Beides ist nur Aussehen.

## 2. Bildschirme

| Bildschirm | Inhalt |
| --- | --- |
| Hangar | Schiff, Credits, Rekord, Startknopf, Sektorkarte, Tabs |
| Flug | Spielfeld, Balken für Hülle, Schild und Generator, Welle, Credits, Kette, Spezialknopf, Pause |
| Pause | Welle, Credits, aktueller Build, Weiter, Flug beenden |
| Flug unterbrochen | Welle und Credits des Zwischenstands, Weiterfliegen, Abrechnen |
| Modulwahl | 3 Karten mit Seltenheit, Stufe und Wirkung, Neu würfeln |
| Ergebnis | Welle, Abschüsse, Querschläger, Credits, EP, Rang, Missionen, Belohnungs-Dreh |
| Tägliche Belohnung | 7 Tage, 50 bis 500 Credits. Erscheint erst nach dem 1. Flug, beim Start oder bei der Rückkehr in den Hangar |

Unten im Hangar steht der Altershinweis „Empfohlen ab 6 Jahren“ mit den Inhalten, die ihn begründen.

### Ergebnis und Belohnungs-Dreh

- „Nochmal fliegen“ und „Zum Hangar“ stehen sofort bereit. Sie reagieren erst 0,5 s nach dem Erscheinen, damit ein Daumen auf dem Spielfeld nichts auslöst.
- Der Belohnungs-Dreh ist freiwillig. Die Basis beträgt 10 Credits plus 3 Credits je Welle. 2 gleiche Symbole verdoppeln sie, 3 gleiche verfünffachen sie.
- Wenn die Person nicht dreht, bekommt sie die Basis beim Verlassen des Ergebnisses.

### Tabs im Hangar

Die Tabs erscheinen schrittweise. So sieht eine neue Person am Anfang wenig.

| Tab | Inhalt | Sichtbar ab |
| --- | --- | --- |
| Missionen | Rang, 3 Missionen, Erfolge | Start |
| Schiff | Hülle, Schild, Regeneration, Triebwerk | Start |
| Waffen | Schaden, Feuerrate, Mehrfachschuss, Abpraller, Durchschlag; Geschütze ab Rekord Welle 5 | Start |
| Spezial | Spezialwaffen und Aufladung | 1. Flug |
| Aussehen | Rumpfform, Lackierung und Begleiter ein oder aus | 2. Flug |
| Aufklärung | Aufklärungsdatei | 2. Flug |
| Kreidetafel | Story nachholen, 15 Sternbilder üben, Wertungssterne. 5 Bilder gehören zur Story, 10 weitere kommen mit 0 bis 24 Wertungssternen dazu. Üben bringt keine Credits | Erster Besuch der Kreidedimension |
| Ausrüstung | Pilot, Defensivplatz, Schiffsteile, zweites Geschütz | Rekord Welle 10 oder Sternensprung |
| Kommando | Erschwernisse, Sternensprung, Sternenboni | Rekord Welle 30 oder Sternensprung |
| Optionen | Sprache, Ton, Steuerung, Vibration, Diagnose, Statistik, Spielstand-Datei, Löschen | Start |

Ein Punkt am Tab zeigt Neues: abholbare Belohnungen, neue Geschütze, neue Aufklärung, neue Piloten.

## 3. Bedienung

### Steinschleuder (Standard)

1. Halte den Daumen unter das Schiff.
2. Ziehe: Das Schiff feuert in die Gegenrichtung.
3. Lies die Ziellinie: Sie zeigt die Flugbahn mit allen Abprallern bis zur Reichweite. Metalltrümmer, Schilde und Spiegel lenken sie um, an Fels endet sie mit einem Ring.
4. Lass los: Das Schiff hört auf zu feuern.

### Weitere Bedienung

- **Direkt:** Wenn die Option „Zielmodus“ auf „Direkt“ steht, feuert das Schiff zum Finger.
- **Spezialwaffe:** Tippe kurz auf das Schiff oder auf den runden Knopf. Die Option „Spezial-Knopf“ legt seine Seite fest.
- **Dauerfeuer:** Wenn die Option an ist, feuert das Schiff nach dem Loslassen weiter.
- **Tastatur:** Leertaste löst die Spezialwaffe aus. Escape oder P pausiert.
- **Vibration:** Android vibriert bei Treffern, Rekord, Boss und wenig Hülle. Die Option schaltet das ab.

### Meldungen im Flug

- Höchstens eine große Meldung steht im Bild, oben unter der Anzeige.
- Neue Welle, Boss-Phase und Ereignis erscheinen sofort.
- Belohnungen warten auf die Kampfpause zwischen zwei Wellen: Modul aus einer Kapsel, Synergie, Bauplan, neuer Pilot, erfüllte Mission. Sie verlängern die Pause um 2 s je Meldung, höchstens um 4 s, im Schnellflug höchstens um 2 s. Vor einem Schwarzen Loch dauert die Pause länger.
- Trickschuss, Kette, Boost und Sofort-Effekt stehen klein am Ort des Treffers.
- Je mehr eigene Geschosse fliegen, desto blasser sind sie. Gegner und feindliche Schüsse liegen darüber.

### Einführung

Beim ersten Flug führt die Einführung durch 6 Schritte: Feuern, Zielen, Wächter über die Wand, Kapsel, Spezialwaffe, Start. Die Person kann sie überspringen und in den Optionen wiederholen. Die Karte mit dem Text steht oben unter der Anzeige, im Querformat links neben dem Spielfeld.

## 4. Gegnerverhalten

### Gegner

| Gegner | Ab Welle | Verhalten | Schwachstelle |
| --- | --- | --- | --- |
| Drohne | 1 | Langsam, schießt ab Welle 2 gezielt | Wenig Panzerung |
| Jäger | 3 | Schnell, rammt; ab Welle 4 im Zickzack; Staffeln ab Welle 7 | Wenig Hülle |
| Wächter | 6 | Frontschild zeigt immer zum Schiff | Seiten und Rückseite |
| Panzer | 8 | Dicke Hülle, feuert Plasmakugeln | Kugeln lassen sich abschießen |
| Lauerer | 9 | Versteckt sich hinter Metalltrümmern | Von oben offen |
| Spiegel | 13 | Wirft direkte Treffer zurück | Nur abgeprallte Geschosse treffen |
| Heiler | 23 | Bleibt oben und heilt andere Gegner | Wenig Hülle, schießt nicht |
| Träger | 33 | Mutterschiff, setzt Drohnen aus; Panzerplatten stoppen Durchschlag | Explosionen |
| Minenleger | 43 | Legt Minen, die Geschosse abfangen | Minen platzen bei einem Treffer |
| Kristall | 53 | Zerfällt in 2 kleinere Kristalle, zweimal | Bruchstücke haben wenig Hülle |

- Ab Welle 11 tragen manche Gegner einen Blasenschild, der sich auflädt.
- Ab Welle 15 erscheinen Elite-Gegner: schnell, gepanzert, Gummihülle, explosiv oder mit Schild.
- Die Hülle der Gegner wächst je Welle um den Faktor `1 + 0,09·k + 0,006·k²` mit k = Welle − 1. Von Welle 26 bis 60 kommt je Welle ein Zuschlag von 6 % dazu, der sich aufbaut. Beispiele: Welle 10 ×2,3, Welle 20 ×4,9, Welle 30 ×12, Welle 50 ×85.
- Gegner schießen mit jeder Welle 2 % häufiger. Ab Welle 8 kommen je Welle weitere 1,5 % dazu.

### Bosse

Jeder Boss hat eine eigene Gestalt: Kanonenboot (Welle 5, Kriegsschiff), Felsbrecher (Gestein mit Greifzangen und Bohrer), Nebelhai (Hai), Frostkoloss (Schneeflocke mit Gesicht), Sonnenfürst (gekrönte Sonne), Schrottkönig (Flickwerk mit Sägeblatt und Magnet), Leerenauge (Auge mit Schwarzem Loch). Die Gestalt ändert weder Trefferfläche noch Regeln. Die Trefferfläche ist ein Kreis, Spitzen und Arme ragen darüber hinaus.

| Sektor | Boss | Angriff |
| --- | --- | --- |
| 1 Asteroidengürtel | Felsbrecher | Wirft Metallbrocken als Deckung und schwere Felsen |
| 2 Violetter Nebel | Nebelhai | Sturmangriff zur Seite mit Schussvorhang |
| 3 Eisring | Frostkoloss | Eiswand, die Geschosse zurückwirft, und Schussring |
| 4 Sonnenkorona | Sonnenfürst | 3 Flammenfächer |
| 5 Wrackfeld | Schrottkönig | Drohnenstaffel und Schrott als Deckung |
| 6 Ereignishorizont | Leerenauge | Teleport und Spirale |

## 5. Inhalte

### Geschütze

| Geschütz | Ab Rekord | Preis | Stärke | Schwäche |
| --- | --- | --- | --- | --- |
| Blaster | – | – | Ausgewogen | – |
| Lanze | 10 | 600 | +3 Durchschlag, sehr schnell | Prallt nicht ab |
| Streukanone | 15 | 900 | 4 Kugeln je Schuss | Kurze Reichweite |
| Splitterwerfer | 20 | 1.300 | 3 Splitter, 2 Generationen | Langsame Geschosse |
| Mörser | 25 | 1.800 | Explosion trifft Gruppen | Langsame Feuerrate |
| Bumerang | 30 | 2.200 | Trifft auf Hin- und Rückweg, +1 Durchschlag | Nur 1 Abpraller |
| Minenleger | 35 | 1.500 | Minen fangen Feindgeschosse ab | Nur im zweiten Geschützplatz |

Das zweite Geschütz wird ab Rekord Welle 35 frei. Es feuert mit halber Rate und 70 % Schaden.

### Spezialwaffen

Nova-Schlag, Hyperlaser, Super-Schild, Satelliten, Raketenschwarm. Jede hat 5 Stufen. Genau eine ist ausgerüstet.

### Module

16 Module in 3 Seltenheiten: Standard, Selten, Episch. Sie gelten für einen Flug und stapeln sich bis zu einer Höchststufe. Beispiele: Verstärker, Splitter, Querschläger-Kern, Kettenblitz, Frostmunition, Sprengkopf, Suchkopf.

### Flugbahnen

Diese Module ändern die Flugbahn. Die Ziellinie zeigt die Bahn mit an. Die Flugbahn-Module erscheinen erst ab Welle 11 in der Auswahl.

| Modul | Wirkung | Höchststufe |
| --- | --- | --- |
| Drall | Geschosse fliegen einen Bogen zur Mitte, 0,5 rad/s, Stufe 2: 0,8 rad/s. An der Wand kehrt sich der Bogen um. | 2 |
| Wellenschuss | Geschosse schlängeln sich, 12 px Ausschlag, Stufe 2: 18 px. | 2 |
| Schwung | Jeder Abprall an der Wand: +15 % Schaden je Stufe und +6 % Tempo, höchstens 4-mal. | 3 |
| Suchkopf | Nach dem ersten Abprall lenkt das Geschoss zum nächsten Gegner im Umkreis von 230 px, Stufe 2: 320 px und doppelte Lenkkraft. | 2 |

Der Bumerang kehrt nach 0,7 s um und fliegt zum Schiff zurück. Auf dem Rückweg trifft er Gegner noch einmal.

### Synergien

Wenn zwei Eigenschaften zusammenkommen, meldet das Spiel eine Synergie: Streubomben, Flipperkaskade, Blitzspeer, Frostbomben, Jagdgeschosse, Funkenregen, Pingpong-Granaten, Eissturm, Schrapnell, Effet (Drall + Querschläger-Kern), Funkenteppich (Wellenschuss + Splitter), Flipperkönig (Schwung + mindestens 3 Abpraller), Sense (Bumerang + Durchschlag).

### Ausrüstung

| Bereich | Inhalt | Freischaltung |
| --- | --- | --- |
| Pilot | Rekrut, Querschläger-Ass, Falke, Sprengmeisterin, Bollwerk, Tüftler | Beim ersten Sichten des Gegners, gegen den der Pilot hilft |
| Defensivplatz | Schildgenerator, Stahl-, Reaktiv-, Ablativ-, Spiegelpanzer | Kauf, 1.200 bis 2.400 Credits |
| Schiffsteile | 10 Teile aus Bauplänen | 1. Platz ab Rang 4, 2. Platz ab Rang 8 |

### Rang und Belohnungen

- 8 Rangtitel: Kadett, Pilot, Leutnant, Staffelführer, Kommandant, Kapitän, Admiral, Legende.
- Jeder Rang bringt 75 Credits je Rangnummer.
- Rang 3: Lackierung Aurora. Rang 5: +1 Neu würfeln. Rang 7: Rumpf Phantom. Rang 10: Lackierung Königlich. Rang 12: Start mit Zufallsmodul.
- 17 Erfolge mit einmaliger Belohnung.

### Kommando

- 6 Erschwernisse erhöhen Credits und EP, zusammen bis ×2,35.
- Ab Rekord Welle 40 kann die Person einen Sternensprung machen. Sie bekommt 1 Sternenstaub je 3 Wellen über 30.
- Der Sternensprung setzt Credits, Upgrades und Rekord zurück. Alles andere bleibt.
- 5 Sternenboni: Handelsabkommen, Akademie, Werftvertrag, Sprungtriebwerk, Vorratslager.

### Sprachen

Deutsch und Englisch. Der englische Titel ist „Ricochet“.
