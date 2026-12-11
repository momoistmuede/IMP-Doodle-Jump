# Doodle Jump wird zu imp@jump

Stand: 29.10.2026 · Entwurf

Dieses Dokument beschreibt, wie sich das Spiel künftig anfühlen soll. Es richtet sich an alle, die
mitreden wollen, ohne zu programmieren. Die technischen Details für die Entwicklung stehen in
[konzept-arcade.md](konzept-arcade.md).

## Worum es geht

Heute ist Doodle Jump ein einfaches Spiel: Man springt von Plattform zu Plattform nach oben, und ein
einziger Fehler beendet die Runde. Es gibt keinen Ton und die Welt sieht von unten bis oben gleich aus.

Künftig soll es sich anfühlen wie ein Spielautomat aus der Spielhalle:

- Die **Punkte** stehen groß und gut sichtbar im Mittelpunkt.
- Man hat **3 Leben** statt nur einem.
- Je höher man kommt, desto **weiter steigt man durch die Abteilungen auf**, von der Hotline bis zum
  Chefsessel. Mit jeder Abteilung wird es schwerer. Darüber wartet der endlose Rentenhimmel.
- **Jede Aktion macht ein Geräusch**, dazu läuft Musik.
- Die **Bestenliste** lädt mit freien Plätzen zum Mitmachen ein.

## Name und Aussehen

Das Spiel bekommt einen neuen Namen: **imp@jump**. Darunter steht klein der Untertitel
**„der einzig wahre jumphost“**. Beides ist bewusst kleingeschrieben und erscheint auf dem Startbildschirm,
auf dem „GAME OVER“-Bildschirm und im Browser-Tab.

**Hintergründe im Pixel-Look, alles andere scharf:** Nur die Hintergründe bestehen aus deutlich
sichtbaren, eckigen Pixeln wie auf einem alten Spielautomaten. Spielfigur, Plattformen, Monster, Anzeigen,
Schrift, Menüs und Bestenliste werden dagegen gestochen scharf dargestellt, auch auf großen und
hochauflösenden Bildschirmen. Alles nutzt dieselben wenigen, kräftigen Farben, damit es zusammenpasst.

**Ton im 8-Bit-Stil:** Geräusche und Musik klingen wie auf einer Spielkonsole aus den 80er-Jahren, etwa
wie beim NES oder Game Boy: piepsig, knackig und mit eingängigen Melodien.


```
┌──────────────────────────────────────────┐
│  ▲ 2000 m       001234         ♥ ♥ ♡     │
│  ┃               HI 012345               │
│  ┃             NEXT #3 004210            │
│  ┃                                       │
│  ┣━ 1483 m                               │
│  ┃                                       │
│  ▼ 1000 m                                │
│                                          │
│                  ZONE 2                  │
│           PROFESSIONAL SERVICE           │
└──────────────────────────────────────────┘
```

- **Oben in der Mitte, groß: der Punktestand**, sechsstellig wie am Automaten (`001234`). Bei Bonuspunkten
  steigt kurz eine kleine Zahl wie `+50` auf.
- **Darunter `HI`:** der aktuelle Rekord, also Platz 1 der Bestenliste. Wer ihn knackt, sieht dort seine
  eigene Zahl blinken.
- **Darunter `NEXT`:** der nächste Platz der Bestenliste, den man überholen kann, z. B. „Platz 3 mit
  4.210 Punkten“. Hat man ihn überholt, ertönt ein kurzes Signal und das nächste Ziel erscheint. So sieht
  man schon beim Spielen, ob man es in die Bestenliste schafft.
- **Oben rechts: 3 Herzen** für die Leben.
- **Am linken Rand: der Höhenmesser.** Eine schmale Leiste zeigt, wie weit man im aktuellen Abschnitt ist
  und wie viele Meter es noch bis zum nächsten sind. Daneben steht die Höhe in Metern.
- Beim Erreichen eines neuen Abschnitts erscheint kurz dessen Name in der Bildmitte.

## Die Bestenliste

Alle 10 Plätze sind **immer zu sehen**, auch wenn noch niemand sie erspielt hat. Freie Plätze stehen
als Lücke in der Liste, der erste freie Platz blinkt mit „DEIN NAME?“. Das soll Kolleginnen und Kollegen
anspornen, sich einzutragen.

```
               imp@jump
       der einzig wahre jumphost

          ★  HIGH SCORES  ★

   1ST   ☻ ANNA          012345
   2ND   ☻ JONAS         008210
   3RD   ☻ LEA           004210
   4TH   ☻ TOM           001980
   5TH   ? DEIN NAME?    000000
   6TH   ? ---------     000000
   7TH   ? ---------     000000
   8TH   ? ---------     000000
   9TH   ? ---------     000000
  10TH   ? ---------     000000

        ▶ PRESS SPACE TO START ◀
```

- Die Plätze 1 bis 3 leuchten in Gold, Silber und Bronze.
- Vor jedem Namen steht eine **kleine Figur** (☻) in den Farben und mit Hut und Brille, die sich der
  Spieler ausgesucht hat. So erkennt man sofort, wer wo steht. Freie Plätze zeigen eine graue Figur mit
  Fragezeichen.
- Wer gerade einen neuen Eintrag gemacht hat, sieht ihn blinken.
- Nach dem Spiel erscheint groß „GAME OVER“. Reicht es für die Top 10, steht dort z. B.
  „NEUER HIGHSCORE – PLATZ 3!“.
- Wie heute zählt pro Name nur das beste Ergebnis. Eine Runde, die schlechter läuft, schadet also nicht.

## Vor dem Spiel: Name und Spielfigur

Nach dem Druck auf „Play“ meldet man sich zuerst an:

1. **Name eingeben.** Das Feld ist schon mit dem Namen ausgefüllt, der zuletzt an diesem Rechner gespielt
   hat.
2. **Spielfigur gestalten.** Man wählt die Farbe für den **Körper**, das **T-Shirt** und die **Tentakel**,
   jeweils aus 12 Farben, die zum Spiel passen. Dazu kommen ein **Hut** (Headset, Basecap, Zylinder,
   Partyhut, Bauhelm oder Krone) und eine **Brille** (Nerdbrille, Sonnenbrille, Monokel oder VR-Brille),
   beides auch gern ohne. Eine große Vorschau zeigt die Figur hüpfend. Mit „Zufall“ lässt man sich
   überraschen, mit „Standard“ bekommt man die bekannte grüne Figur zurück.

   Hut und Brille sind nur Schmuck: Sie machen die Figur nicht größer und damit auch nicht leichter zu
   treffen.
3. **Los!** Die Runde beginnt.

Die gestaltete Figur wird **unter dem Namen gespeichert**. Wer beim nächsten Mal denselben Namen eingibt,
bekommt seine Figur automatisch wieder vorausgewählt und kann sie dort weiter ändern oder einfach übernehmen.

Weil der Name schon am Anfang feststeht, muss man ihn nach dem Spiel nicht mehr eintippen: Das Ergebnis
wird automatisch gespeichert. Danach kann man mit **Nochmal** sofort wieder starten (gleicher Name, gleiche
Figur), den **Spieler wechseln** oder zurück zur Bestenliste.

## So beginnt jede Runde

Nach „Los!“ geht es nicht sofort los. Zuerst kommt eine kurze Animation von etwa 10 Sekunden:

- Die Spielfigur hängt an einem **Fallschirm ganz oben in der obersten Zone**, dem Rentenhimmel.
- Sie schwebt **durch alle Zonen hinunter**: Chefsessel, Produktmanagement, Vertrieb, Operations, Development,
  Projektmanagement, Professional Service und Hotline. Bei jeder Zone erscheint kurz ihr Name. So sieht man schon zu Beginn, was einen weiter oben erwartet.
- Unten bei **0 Metern** landet sie auf der Startplattform, der Fallschirm verschwindet und es erscheint
  „GO!“. **Erst jetzt beginnt das eigentliche Spiel** und man kann die Figur steuern.

Während der Animation kann man nichts falsch machen: Man steuert nicht, verliert kein Leben und bekommt
auch keine Punkte für den Abstieg.

Wer nicht warten will, drückt die **Leertaste** (oder Enter): Die Animation springt sofort zur Landung, und
das Spiel beginnt. Ein kleiner Hinweis unten im Bild zeigt das an. So muss man nach einem schnellen
Neustart nicht jedes Mal zuschauen.

## Leben, Schaden und Fallschirm

Man startet mit **3 Herzen**.

| Was passiert | Folge |
|---|---|
| Man stößt seitlich oder von unten gegen ein Monster | 1 Herz weg. Die Spielfigur blinkt kurz und ist für 2 Sekunden unverwundbar |
| Man springt von oben auf ein Monster | Das Monster ist besiegt, es gibt Bonuspunkte |
| Man landet auf einer Plattform mit Stacheln (ab Zone 5) | 1 Herz weg. Man springt trotzdem normal ab und ist kurz unverwundbar |
| Man fällt unten aus dem Bild | 1 Herz weg. Ein **Fallschirm** öffnet sich, man schwebt ein Stück nach unten und landet sicher auf einer Plattform. Dann klettert man weiter |
| Man verliert das letzte Herz | Die Runde ist vorbei |
| Man findet unterwegs ein Herz | 1 Herz zurück (mehr als 3 gehen nicht) |

Beim Fallschirm verliert man etwa 90 Meter, die man neu klettern muss. Die bereits erreichten Punkte bleiben
aber erhalten. Ein Absturz kostet also Zeit und ein Leben, aber keine Punkte.

Bei nur noch einem Herz pulsiert es und ein kurzes Warnsignal ertönt.

Ein „Weiterspielen?“ nach dem Tod gibt es bewusst nicht. Die Bestenliste soll zeigen, wer am besten spielt,
nicht wer am längsten durchhält.

## Die Welt wird höher und schwerer

Der Weg nach oben ist in 9 Abschnitte („Zonen“) eingeteilt, die ersten 8 je 1000 Meter hoch. Sie sind nach
Abteilungen benannt: Man fängt an der Hotline an und arbeitet sich bis in den Chefsessel hoch. Darüber
liegt als neunte, endlose Zone der Rentenhimmel. Jede Zone hat
ein eigenes Aussehen, eigene Musik und eigene Gegner. Mit jeder Zone wird es spürbar schwerer: Die
Plattformen liegen weiter auseinander, bewegen sich häufiger und schneller, und es gibt mehr Monster. Ab
Operations kommen Plattformen mit Stacheln dazu, die ein Herz kosten.

| Zone | Ab Höhe | So sieht es aus | Neu hinzu kommt | Musik |
|---|---|---|---|---|
| 1 · Hotline | 0 m | Großraumbüro mit Headsets und Post-its | Die bekannten Plattformen und als erstes, seltenes Monster ein Imp, der einen klingelnden Telefonhörer schwingt | Fröhliche Warteschleifen-Melodie |
| 2 · Professional Service | 1000 m | Unterwegs zum Kunden: Autobahn, Bahnhof, Kundenbüro | Plattformen, die nach einem Sprung verschwinden, und Imps, die auf Papierfliegern mit Änderungswünschen quer durchs Bild fliegen | Flottes Reisetempo |
| 3 · Projektmanagement | 2000 m | Whiteboards, Zeitpläne, Kanban-Wand | Plattformen, die kurz nach der Landung zerbröseln, Plattformen, die auf und ab fahren, und Imps mit tickenden Deadline-Uhren, die einem folgen | Treibend, etwas düster |
| 4 · Development | 3000 m | Dunkler Bildschirm voller Programmcode | Kürzere, schnellere Plattformen und Bug-Imps mit Käferflügeln, die von oben mit Fehlermeldungen werfen | Elektronisch |
| 5 · Operations | 4000 m | Rechenzentrum mit Serverschränken und blinkenden Lämpchen | **Plattformen mit Stacheln**: Wer darauf landet, verliert ein Herz. Dazu alle bisherigen Imps in neuem Look, z. B. mit Alarm-Pager statt Telefon | Pulsierend |
| 6 · Vertrieb | 5000 m | Vertriebs-Dashboard: steigende Umsatzkurve, Balken pro Quartal, Umsatz nach Branche, Sales-Funnel | **Deals** zum Einsammeln und ein **Konkurrent**, der sie einem vor der Nase wegschnappt. Plattformen, die beim **Preisverfall** absacken, solange man draufsteht, und **Quartalssäulen**, die einen von Q1 bis Q4 hochtragen. Imps im Vertriebs-Look, z. B. mit Quartalsziel statt Deadline-Uhr | Schwungvoll |
| 7 · Produktmanagement | 6000 m | Roadmap-Wand auf Karopapier: Post-its mit Kundenwünschen, Compliance, Account-Ideen und Quick Wins | **Roadmap-Items** zum Einsammeln. Plattformen, die Punkte kosten, solange man auf ihnen steht (**„Schnell weiter“**), die mit jedem Sprung schmaler werden (**„Nur noch ein kleines Feature“**) und die einmal nach oben ausweichen (**„Kommt in Q3“**). Imps im Produkt-Look, z. B. mit Feature-Requests statt Papierfliegern | Hektisch |
| 8 · Chefsessel | 7000 m | Chefbüro bei Nacht: der Chef im roten Ledersessel fragt „Und? Wo sind meine Zahlen?“, auf dem Schreibtisch der Stapel „Budget 2027“ | **Zahlen** für den Chef, eine **Schreibtischschublade**, die immer wieder einfährt, und ein **Bürodrehstuhl**, der einen herumwirbelt und zur Seite wirft. Bei 8000 Metern das **Finale**: Man übernimmt den Chefsessel | Triumphal |
| 9 · Rentenhimmel | 8000 m | Wolkeninseln mit Hängematte, Golfgrün, Angelteich und Kaffeetafel | Ein **Golfgrün**, durch dessen Loch man für ein „Hole in one“ fallen kann, ein langsames **Kreuzfahrtschiff** und der **Ehemalige Chef**, der einen mit „Nur eine kurze Frage …“ ein paar Sekunden festhält. Imps gibt es hier keine mehr, der Chef ist der einzige Gegner | Ruhige Harfenklänge |

**Die Gegner sind Imps:** kleine Fabelwesen, eine Art Kobold mit Hörnchen, spitzen Ohren und Schwanz. In
jeder Zone sehen sie anders aus und haben andere Dinge dabei, passend zur Abteilung. Alle tragen aber
dasselbe weiße T-Shirt mit dem IMP-Logo auf der Brust. Die eigene Spielfigur trägt ein T-Shirt ohne Logo
und hat Tentakel statt Hörnern, so kann man sie nicht verwechseln.

Die Zonen gehen weich ineinander über: Der Hintergrund wechselt allmählich und die Musik blendet über.

Die Bilder in der Spalte „So sieht es aus“ sind das Ziel. Am Anfang hat jede Zone nur eine eigene,
flächige Hintergrundfarbe (z. B. Hellblau für Professional Service, fast Schwarz für Development). Die
richtigen Bilder im Pixel-Look kommen später dazu, ohne dass sich am Spiel etwas ändert.

Der Chefsessel endet bei 8000 Metern mit dem **Finale**: Die Figur springt auf den Chefsessel, der Chef
schwebt davon, und im Rahmen „Mitarbeiter des Monats“ hängt jetzt man selbst. Danach kommen alle Bilanzen
der Runde noch einmal, und man entscheidet, ob man in den Rentenhimmel aufsteigt und endlos weiterspielt
oder die Runde beendet.
Der Rentenhimmel hat kein Ende. Beim Betreten warnt das Terminal: „Achtung: Ab hier geht es endlos
weiter – keiner weiß, wie lange du noch lebst.“ Die Höhenleiste zeigt dort oben statt der nächsten Zone
ein Unendlich-Zeichen und füllt sich immer langsamer. Hier gibt es nichts mehr zu sammeln und keine
Bilanz, es zählen nur noch Punkte: Wer am längsten durchhält, gewinnt.

Wichtig: Das Spiel bleibt immer schaffbar. Es gibt in jeder Höhe einen Weg nach oben, der mit normalen
Sprüngen erreichbar ist.

## Fundstücke unterwegs (Power-ups)

Auf dem Weg nach oben liegen ab und zu Gegenstände, die man im Vorbeispringen einsammelt. Sie liegen immer
so, dass man sie erreichen kann.

**Herz**

- Es gibt ein verlorenes Leben zurück.
- Hat man noch alle 3 Herzen, gibt es stattdessen 100 Bonuspunkte. Ein Herz lohnt sich also immer.
- Wer schon Herzen verloren hat, findet etwas häufiger eines. So bekommt man eine zweite Chance, ohne dass
  es geschenkt wirkt.

**Punkte**

- Bringt sofort 200 Bonuspunkte. Es ist das häufigste Fundstück.
- In jeder Zone sieht es anders aus, passend zur Abteilung: ein gelöstes Ticket an der Hotline, ein
  unterschriebenes Abnahmeprotokoll bei Professional Service, ein Meilenstein-Fähnchen im
  Projektmanagement, ein grüner Build im Development und eine „99,9 % Uptime“-Lampe bei Operations. Im
  Vertrieb gibt es stattdessen Deals, im Produktmanagement Roadmap-Items, im Chefsessel Zahlen und im
  Rentenhimmel Kaffee & Kuchen (siehe unten).
- Bis diese Bilder gezeichnet sind, ist es ein einfacher bunter Kreis mit der Zonennummer, in jeder Zone in
  einer anderen Farbe.

**Raketenrucksack**

- Selten, dafür spektakulär: Man fliegt 3 Sekunden lang steil nach oben, etwa 270 Meter.
- Im Flug kann man nach links und rechts lenken und ist unverwundbar. Monster, Geschosse und Stacheln
  können einem nichts anhaben. Herzen und Punkte unterwegs werden mitgenommen.
- Kurz bevor der Treibstoff ausgeht, stottert die Flamme. Danach fällt der Rucksack ab und man springt
  normal weiter.

**Im Vertrieb**

- **Deals** (ein Handschlag) bringen Punkte; 30 liegen in der Zone, 5 davon sind goldene
  **Großaufträge**, die mehr bringen. Verpasst man einen Großauftrag, gibt es Abzug, ebenso für jeden
  Deal, den der Konkurrent wegschnappt. Am Ende der Zone fallen die Deals durch den Sales-Funnel aus
  dem Hintergrund.
- Die **Umsatzkurve** ist ein Turbo-Sprung: Die Figur reitet eine immer steiler werdende Kurve nach oben
  und sammelt dabei alles ein.
- Die **Visitenkarte** zieht 15 Sekunden lang Deals in der Nähe zur Figur, wie ein Magnet.

**Im Produktmanagement**

- **Roadmap-Items** (bunte Post-its) bringen Punkte; 30 liegen in der Zone, 5 davon sind rote
  **Kundenzusagen**, die mehr bringen. Verpasst man eine Kundenzusage, gibt es Abzug. Am Ende der Zone
  wandern die Post-its über ein Kanban-Board von „Backlog“ nach „Done“.
- Das **Kundenlob** ist ein Schutzschild: 10 Sekunden lang kostet kein Treffer ein Herz.
- Mit dem **Post-it-Block** klebt man sich 15 Sekunden lang mit ↓ oder S selbst eine kleine Plattform unter
  die Füße, höchstens eine pro Sekunde; nach 3 Sekunden fällt sie ab.

**Im Chefsessel**

- **Zahlen** (ein Bericht mit Balkendiagramm) bringen Punkte; 30 liegen in der Zone, 5 davon sind die
  Ordner **Budget 2027**, die mehr bringen. Verpasst man einen Budget-Ordner, wird das Budget gestrichen
  und es gibt Abzug. Die Bilanz der Zahlen kommt im Finale, als letzte.
- Der **Goldene Fallschirm** fängt den nächsten Sturz ab, ohne Herz, und bringt eine Abfindung von 500
  Punkten.

**Im Rentenhimmel**

- Alle 250 bis 400 Meter liegt eins der Ruhestands-Fundstücke, immer im Wechsel: eine **Hängematte**, in
  der man gemütlich nach oben schwebt, ein **Golfschläger**, dessen Abschlag einen hoch hinaufschießt, ein
  **Cocktail**, mit dem einen 10 Sekunden lang nichts stresst, **Engelsflügel** für ein paar Sekunden
  freien Flug und ein **Angelhaken**, der einen 60 Meter hochzieht.
- Seltener kommt eine **Rentenanpassung**: Alle Punkte ab jetzt zählen 5 Prozent mehr, mit jeder weiteren
  noch einmal 5 Prozent. Oben rechts steht, wie viel es schon sind, z. B. „RENTE +15 %“.
- Überall liegen **Kaffee & Kuchen** herum, jedes Stück bringt ein paar Punkte.

Später können weitere Fundstücke dazukommen, die eine Zeit lang wirken, z. B. ein Propellerhut oder ein
Doppelschuss.

## Geräusche und Musik

Ton macht einen großen Teil des Spielspaßes aus. Alle Geräusche und die Musik klingen nach 8-Bit-Retro,
wie bei alten Spielautomaten und Konsolen.

| Wann | Wie es klingt |
|---|---|
| Springen | kurzes, helles „Bloop“ (leise, weil es ständig vorkommt) |
| Sprungfeder | „Boing“ |
| Schießen | „Pew“ |
| Monster besiegt | „Puff“ beim Abschießen, „Squash“ beim Draufspringen |
| Selbst getroffen | „Autsch“, dazu blitzt der Bildschirm rot |
| Herunterfallen | fallendes Pfeifen |
| Fallschirm geht auf / Landung | „Fwump“ / weiches „Tapp“ |
| Plattform bricht oder verschwindet | „Krack“ / „Plopp“ |
| Herz eingesammelt | kleine aufsteigende Melodie (bei vollen Leben ein Münz-„Kling“) |
| Punkte eingesammelt | heller Doppel-„Kling“ |
| Raketenrucksack | „Wusch“ beim Zünden, Düsenrauschen im Flug, „Puff-puff“ kurz vor Schluss |
| Auf Stacheln gelandet | „Pieks“ und „Autsch“ |
| Platz in der Bestenliste überholt | „Ding-Ding“ |
| Monster in der Nähe | kurzes Knurren, bevor es zu sehen ist |
| Neue Zone erreicht | Fanfare |
| Hole in one im Rentenhimmel | Ball rollt, „Plopp“ und kurzer Applaus |
| Ehemaliger Chef | altes Telefon klingelt, dann ein gemurmeltes „Ähm“ |
| Game Over | absteigende Melodie |
| Neuer Highscore | Jubel-Melodie |
| Spielstart | „Insert Coin“ |
| Abstieg am Fallschirm zu Beginn | leises Windrauschen, bei der Landung „Tapp“ und ein kurzes Startsignal |

Dazu läuft in jeder Zone ein eigenes Musikstück, je höher, desto schneller. Mit der Taste **M** lässt sich
der Ton jederzeit aus- und einschalten.

## In welcher Reihenfolge es kommt

Das Ganze wird in sechs Schritten gebaut. Nach jedem Schritt ist das Spiel voll spielbar.

1. **Neuer Look:** neuer Name imp@jump, scharfe neue Grafik, großer Punktestand, Rekord- und Zielanzeige,
   Höhenmesser, Bestenliste mit 10 festen Plätzen, „GAME OVER“-Bildschirm.
2. **Leben:** 3 Herzen, Fallschirm, Herzen zum Einsammeln.
3. **Ton:** alle Geräusche, Stummschalten mit M.
4. **Zonen:** wechselnde Hintergründe, Musik pro Zone, steigende Schwierigkeit, Abstieg am Fallschirm
   zu Beginn jeder Runde, Punkte-Fundstücke (zunächst als Platzhalter).
5. **Neue Gegner und Plattformen** je Zone, Stacheln, Raketenrucksack.
6. **Name und Spielfigur:** Anmeldung vor dem Spiel, eigene Farben, Hut und Brille für die Figur,
   gespeichert pro Name, Figuren in der Bestenliste.
   Dieser Schritt kann auch gleich nach Schritt 1 kommen.

Die Leben kommen bewusst vor den schwereren Zonen, damit das Spiel nicht unfair wird.

## Bewusst noch nicht dabei

- **Spielen auf Handy oder Tablet:** Die Anzeige lässt unten Platz für spätere Bildschirm-Tasten.
- **Weitere Fundstücke** wie Propellerhut oder Schutzschild.
- **Zonen im Kreis:** Statt einer endlosen letzten Zone könnten die Zonen später schneller von vorn
  beginnen.

Alle Zahlen in diesem Dokument (Höhen, Häufigkeiten, Abstände) sind Startwerte. Sie werden beim
Ausprobieren angepasst, bis sich das Spiel gut anfühlt.
