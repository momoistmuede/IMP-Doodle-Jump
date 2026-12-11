# IMP-Doodle-Jump

Doodle Jump im Browser: Spring-Boot-Backend (Gradle 9, Spring Boot 4, Liquibase, Vite, Highscores in PostgreSQL) und React-Frontend mit MUI.

## Spielablauf

**imp@jump – der einzig wahre jumphost.** Arcade-Look: Hintergründe in Pixel-Art, alles andere scharf
gezeichnet. Konzept und Etappen: [docs/konzept-arcade.md](docs/konzept-arcade.md).

1. Startbildschirm mit allen 10 Plätzen der Bestenliste, jeweils mit der Figur des Spielers (leere
   Plätze laden zum Mitmachen ein) → **Leertaste**, **Enter** oder **Play**
2. **Name** eingeben (vorausgefüllt mit dem zuletzt benutzten), dann die **Spielfigur gestalten**: Farbe
   von Körper, T-Shirt und Tentakeln, dazu Hut und Brille (↑ ↓ Zeile, ← → Auswahl, R Zufall, Enter Los).
   Der Skin wird pro Name gespeichert und beim nächsten Mal vorausgewählt. Wer eine bestimmte Map spielen
   will, gibt unter dem Namen über **Seed eingeben** einen Seed ein (Buchstaben und Ziffern); ohne Eingabe
   bekommt jede Runde einen zufälligen.
3. Jede Runde beginnt mit einem **Abstieg am Fallschirm** vom Rentenhimmel bis zum Start (10 s, mit
   **Leertaste**/**Enter** überspringbar). Unterwegs sieht man schon die Map der Runde mit ihren Plattformen
   und Imps.
4. Spielen: **← →** oder **A D** bewegen, **Leertaste**, **↑** oder **W** springen (gedrückt halten = nach
   jeder Landung sofort weiterspringen), **F** schießen, **↓** oder **S** mit dem Post-it-Block (nur im
   Produktmanagement) ein Post-it unter die Füße kleben, **M** Ton an/aus. Lautstärke von Musik und Effekten
   über das Lautsprecher-Symbol oben links, auf dem Startbildschirm wie im Spiel; im Spiel pausiert die
   Runde, solange das Menü offen ist (**Esc** schließt es)
5. Man hat **3 Herzen**. Ein Imp seitlich oder von unten kostet ein Herz (danach 2 s unverwundbar). Wer
   unten aus dem Bild fällt, verliert ein Herz und schwebt am **Fallschirm** auf eine Rettungsplattform
   30 m tiefer; die Punkte bleiben. Unterwegs liegen **Herzen** zum Einsammeln (bei vollen Herzen +100)
   und ab 300 m selten ein **Raketenrucksack**: 3 s steil nach oben (etwa 270 m), lenkbar und unverwundbar;
   alles, woran man dabei vorbeifliegt, wird zur Figur gezogen und eingesammelt. Herzen und
   Raketenrucksack kommen zufällig; Sterne, Tickets, Meilensteine, Commits, Patchkabel, Roadmap-Items und die Power-ups
   der Zonen liegen je Seed an festen Plätzen, in fester Zahl.
   Nur in der Hotline gibt es das **Rückruf-Telefon**, fest dreimal pro Runde, eins in jedem Drittel
   (roter Hörer, oben links neben dem Lautsprecher, solange man es hat; es bleibt auch über die Hotline
   hinaus). Man trägt höchstens zwei, jedes weitere gibt nur Punkte. Bei einem Sturz kostet das ein Telefon
   statt eines Herzens: Ein Hörer kommt an seinem Spiralkabel herunter und die Schnur zieht die Figur
   zurück auf eine Plattform am unteren Bildrand.
6. Mit dem letzten Herz ist **Game Over**. Der Score wird automatisch unter dem Namen gespeichert (es zählt
   nur das beste Ergebnis pro Name). **Leertaste** = nochmal mit derselben Figur, außerdem **Spieler
   wechseln** oder zurück zur **Bestenliste**. Darunter steht der Seed der Runde; **Gleicher Seed** spielt
   diese Map noch einmal (mit eingegebenem Seed macht das schon **Nochmal**). Für jede Zone, an deren
   Fundstücken man vorbeigekommen ist, steht dort eine kompakte Zeile mit dem Symbol aus der Anzeige im
   Spiel: die Sterne der Hotline (`12 / 15 ★`), die behobenen Tickets, die Meilensteine, die Commits, die
   Patchkabel, die Deals, die Roadmap-Items und die Zahlen des Chefsessels. Die Grafiken dazu (Balken,
   Git-Graph, Patchpanel, Funnel, Kanban-Board, Bericht) zeigen die Pausen und der Rückblick des Finales.
   Die Überschrift ist immer `GAME OVER`, auch nach **Beenden** im Finale.

**Hotline:** Der Hintergrund ist ein Himmel mit Telefonleitungen und Sprechblasen aus der Warteschleife.
Über Plattformen schweben **15 Sterne**, einer in jedem Fünfzehntel der Zone von 50 m bis 850 m (wo genau,
bestimmt der Seed): Jeder eingesammelte Stern ist ein zufriedener Kunde und bringt +50, jeder verpasste
(unten aus dem Bild) ein unzufriedener. Oben rechts zählt `★ 3/15` mit. Bei 1000 m pausiert das Spiel und
zeigt die **Kundenzufriedenheit**, z. B. `4,3/5`: der Durchschnitt aus 5 Sternen je eingesammeltem und 1
Stern je verpasstem (was dann noch übrig ist, zählt als verpasst), darunter `12 / 15 STERNE`. Ab 50 m gehören
**„Bitte warten“-Wolken** zum Weg nach oben: Sie tragen 3 s, wackeln kurz und frieren dann für 2 s ein (grau,
mit Ladekreis). Wer dann auf ihnen landet oder steht, fällt durch; wer darunter wartet, kommt hinauf.

**Professional Service:** Der Hintergrund sind Metallplatten zwischen gelb-schwarzen Warnstreifen, mit
Kritzeleien und Sprechblasen aus dem Ticketsystem. Über Plattformen schweben **30 Tickets**, wie die Sterne
an festen Plätzen je Seed zwischen 50 m und 850 m der Zone: 25 normale und 5 **Prio-Tickets**. Jedes
eingesammelte Ticket ist eine behobene Störung und bringt +50, oben rechts zählt das Ticket-Symbol mit
(`5/30`, Prio-Tickets eingeschlossen). Ein Prio-Ticket (rot blinkend mit Warndreieck) bringt +150;
verpasst (unten aus dem Bild) eskaliert es, kostet −100, mit Alarmton, und der Score blinkt rot, wackelt
und lässt `ESKALIERT -100` fallen. Bei 2000 m zeigt die Pause die **Ticket-Bilanz**: `24 / 30` und
`STÖRUNGEN BEHOBEN!`, darunter einen Balken in
Ampelfarben, grün behoben, gelb offen (verpasste Tickets), rot eskaliert (verpasste Prio-Tickets).
Nur hier liegt fest zweimal der **Remote-Laptop**, einmal in jeder Hälfte der Zone: 15 s **Fernwartung**.
Die Figur hält den Laptop vor sich und schießt VPN-Tunnel zu den Tickets im Bild, eins nach dem anderen,
Prio-Tickets zuerst, aber erst, wenn sie unter dem Score-Overlay oben hervorgekommen sind; erreicht ein Tunnel sein Ticket, ist es dort gelöst und zählt als behoben. Die Restzeit
läuft als türkiser Balken unter den Herzen ab. Ebenfalls nur hier liegen
**Förderbänder** in der Kette, etwas länger als normale Plattformen: Wer darauf steht, wird nach links oder
rechts mitgezogen (die Pfeile zeigen wohin und laufen im selben Tempo), bis er am Ende herunterfällt oder
abspringt; dagegen anlaufen geht.

**Projektmanagement:** Der Hintergrund ist ein Gantt-Diagramm auf Millimeterpapier. Der Projektplan hat
**10 Meilensteine** (rote Fahne mit Raute, daneben ihre Nummer `M1` … `M10`), einer in jedem Zehntel der
ersten 850 m der Zone: eingesammelt +100, verpasst (unten aus dem Bild) bleibt er offen. Oben rechts zählt
`🚩 3/10` mit. Bei 3000 m zeigt die Pause `7 / 10 MEILENSTEINE ERREICHT` und einen Fortschrittsbalken
wie ein Gantt-Balken, der sich füllt, eine Raute je Meilenstein, mit `PROJEKTFORTSCHRITT 70 %`; mit allen
zehn kommt, sobald der Balken voll ist, darunter `PROJEKT ABGESCHLOSSEN!` als Stempel, mit Fanfare. Nur hier liegt fest zweimal die **Ressource** (zwei Köpfe),
einmal in jeder Hälfte der Zone: Für 30 s spielt ein **Teamkollege** mit. Er bewegt sich wie ein Spieler,
springt von Plattform zu Plattform (und läuft für ein tieferes Ziel über die Kante), schießt von unten auf
die Imps im Bild (oder springt auf sie drauf) und springt selbst zu den Plattformen mit Fundstücken, um sie
einzusammeln; Abschüsse und Fundstücke zählen für einen selbst. Hat er nichts zu tun, stellt er sich neben
die Figur. Er kommt nie so hoch, dass ihn das Score-Overlay oben verdeckt (samt Namensschild), und hat
unendlich viele Fallschirme: Fällt er unten aus dem Bild, springt er einfach von unten wieder hoch.
Plattformen löst er aus wie ein Spieler: Braune brechen unter ihm (er fällt durch), bröckelnde bröckeln,
eine Verschwinde-Plattform ist weg, wenn er abspringt, Federn und Stacheln werfen ihn hoch (Stacheln tun
ihm nicht weh), und auf einem Kalender sitzt er sein eigenes Meeting ab, mit derselben Sprechblase
(oben unter dem Overlay steht sie neben ihm). Ein **Raketenrucksack**, den er oder man selbst einsammelt,
gibt beiden einen: Er fliegt mit hoch, unterhalb des Overlays.
Der Kollege ist **Platz 1 der Bestenliste**, ist man selbst Platz 1, **Platz 2**: dessen Figur und Skin,
mit dessen Namen auf einem Namensschild über dem Kopf. Gibt es den nicht, hilft ein Kollege mit zufälligem
Namen und zufälligem Skin. Eine zweite Ressource füllt die Zeit wieder auf; die Restzeit läuft als
violetter Balken unter den Herzen ab (in den letzten 3 s blinkt er, und der Kollege mit ihm). Ebenfalls nur hier liegen **Kalender** in der Kette: Wer darauf landet, hat ein **Meeting** und
sitzt 3 s fest, ohne springen oder laufen zu können; eine Sprechblase „OH GOTT, SCHON WIEDER EIN MEETING!“
zeigt mit einem Balken, wie lange es noch dauert. Danach geht es normal weiter (wer Springen gedrückt hält,
springt sofort ab). Ein Treffer durch einen Imp beendet das Meeting.

**Development:** Der Hintergrund ist ein Git-Graph auf dunklem Grund, mit farbigen Branches, Commit-Kreisen,
Release-Tags und Commit-Messages. Über Plattformen schweben **30 Commits**, an festen Plätzen je Seed
zwischen 50 m und 850 m der Zone: 25 Commits (Ringe in Blau, Rot, Lila oder Grün) und 5 **Release-Tags**
(gelbe Schilder `v4.3.0` … `v4.3.4` mit drehenden Lichtstrahlen, damit man sie nicht mit den Tags im
Hintergrund verwechselt). Ein Commit bringt +50 und zeigt seinen Hash, ein Release-Tag +150;
oben rechts zählt der Ring mit (`5/30`). Ein verpasster Commit (unten aus dem Bild) ist nicht gepusht und
kostet nichts, ein verpasstes Release-Tag braucht einen **Hotfix**: −100, der Score wird rot, wackelt und
lässt `HOTFIX -100` fallen. Bei 4000 m zeigt die Pause `23 / 30 COMMITS GEMERGT` und den **Git-Graph** der
Zone: gemergte Commits in ihrer Farbe auf Branches, die zurück in `main` laufen, nicht gepushte grau auf
Branches, die abbrechen; mit allen fünf Release-Tags danach `RELEASE AUSGELIEFERT!` als Stempel, mit Fanfare.
Nur hier liegt fest zweimal **Claude Code** (das Maskottchen von Claude Code), einmal in jeder Hälfte der
Zone. Erst fragt es unten im Bild „Darf Claude springen?“; man spielt normal weiter, bis man mit einem
neuen Druck auf **Springen** bestätigt („Ja, nicht mehr fragen“: das zweite Claude Code der Runde fragt
nicht mehr). Dann spielt 15 s lang der Agent. Er springt von Plattform zu Plattform nach oben, holt die Fundstücke im Bild
(Release-Tags zuerst) und schießt Imps über sich ab; alles zählt für einen selbst. Solange er spielt, tut
nichts weh, und fällt die Figur unten aus dem Bild, springt sie ohne Herzverlust von unten zurück. Über
dem Kopf steht seine Statuszeile (`Committing...`, `Refactoring...`, …), die Restzeit läuft als oranger
Balken mit dem Maskottchen unter den Herzen ab. Ein neuer Druck auf eine Taste der Steuerung oder **Esc** gibt die Steuerung
sofort zurück. Danach ist die Figur 1 s unverwundbar. Ebenfalls nur hier liegen zwei eigene Plattformen in
der Kette: Die **Branch-Kurve** fährt auf ihrer Linie von einem Commit-Knoten zum anderen und zurück (der
Zielknoten leuchtet kurz vorher auf) und nimmt mit, wer auf ihr steht. Die **Merge-Plattform** sind zwei
Hälften, fast so lang wie eine normale Plattform, die auseinander- und wieder zusammenlaufen; wer beim Zusammenstoßen darauf steht, bekommt
`MERGED +25`.

**Operations:** Der Hintergrund ist ein Serverrack mit den Patchpanels `PP-01` bis `PP-06`, bunten
Patchkabeln in Bögen, Kabelsträngen an den Rackschienen und LEDs über den Ports. Über Plattformen schweben
**30 Patchkabel**, an festen Plätzen je Seed zwischen 50 m und 850 m der Zone: 25 Kabel (RJ45-Stecker mit
einem Stück herunterhängendem Kabel, in den Kabelfarben des Hintergrunds) und 5 **Glasfaser-Uplinks**
(LC-Duplex-Stecker an oranger Faser, aus den Spitzen leuchtet Licht; darunter eine Signalanzeige, deren
vier Balken zum unteren Bildrand hin ausgehen). Ein Kabel bringt +50 und zeigt den Port, in den es gehört
(`PP-03:12`), ein Uplink +150 (`LINK UP`); oben rechts zählt der Stecker mit (`5/30`). Ein verpasstes
Kabel lässt seinen Port offen und kostet nichts, ein verpasster Uplink bleibt down: −100, der Score wird
rot, wackelt und lässt `UPLINK DOWN -100` fallen. Bei 5000 m zeigt die Pause `27 / 30 PORTS GEPATCHT` und
das Patchpanel **PP-07**: links 25 Kupfer-Ports, rechts der Block `UPLINK` mit 5 Glasfaser-Ports. Sie
füllen sich in der Reihenfolge, in der die Stücke lagen: gepatchte Kupfer-Ports mit dem Stecker in seiner
Farbe und grüner LED, gepatchte Uplinks orange leuchtend, offene leer mit roter LED; darunter
`23 GEPATCHT · 2 OFFEN · 4/5 UPLINKS`. Mit allen fünf Uplinks kommt danach `SLA ERFÜLLT!` als Stempel, mit
Fanfare.
Ein Punkte-Power-up gibt es hier nicht mehr.
Zweimal liegt der **Werkzeugkoffer** (blau), einmal in jeder Hälfte der Zone: 20 s lang
wird jede braune, brechende Plattform, auf der man landet, repariert (+25) und trägt danach dauerhaft.
Braune Plattformen gibt es hier gut doppelt so viele wie in den anderen Zonen.
Solange er läuft, sind die reparierbaren Plattformen gelb umrandet, die Figur trägt den Koffer, und unter
den Herzen läuft seine Restzeit ab (in den letzten 3 s blinkend). Ebenfalls zweimal liegt die **USV** (eine
Tower-USV mit Display und Power-Taste): Sie überbrückt den nächsten Treffer durch einen Imp, eine Exception
oder Stacheln, es kostet kein Herz (`STROMAUSFALL ÜBERBRÜCKT`); dabei flackert das Bild wie bei einem
Stromausfall. Man hält höchstens zwei (oben links unter den Rückruf-Telefonen), jede
weitere gibt +100; sie bleiben über Operations hinaus. Nur hier liegen zwei eigene Plattformen in der Kette:
Die **RAID-Plattform** sind drei Festplatten; jede Landung lässt die Platte am anderen Rand ausfallen, die
letzte trägt noch, fällt aber, sobald man von ihr abspringt (mit Werkzeugkoffer fällt keine aus, und eine
beschädigte wird wieder ganz, `REBUILD +25`). Das **Kabel-Trampolin** ist ein gespanntes Patchkabel
zwischen zwei Steckern: Es gibt unter den Füßen nach, und wer von ihm abspringt, springt gut anderthalbmal
so hoch. Ab Operations gibt es außerdem **Stachelplattformen** unter den Ködern: Wer darauf landet,
verliert ein Herz und springt ab. Sie liegen nie im Weg nach oben, und schwerer wird das Spiel dadurch
nicht (es bleibt beim Stand vom Start der Hotline).

**Vertrieb:** Der Hintergrund ist ein Sales-Dashboard: Umsatzkurve mit `+23 %`, Balken der Abschlüsse pro
Quartal, ein Donut der Branchen und ein Sales-Funnel. Über Plattformen schweben **30 Deals**, an festen
Plätzen je Seed zwischen 50 m und 850 m der Zone: 25 Deals (Handschlag über einem Vertrag) und 5
**Großaufträge** (in Gold mit rotem Siegel, pulsierend). Ein Deal bringt +50 und zeigt die Branche des
Kunden (`PHARMA`), ein Großauftrag +150 (`GROSSAUFTRAG`); oben rechts zählt der Handschlag mit (`5/30`).
Ein verpasster Deal kostet nichts, ein verpasster Großauftrag geht an die Konkurrenz: −100, der Score wird
rot, wackelt und lässt `DEAL VERLOREN -100` fallen. Dazu läuft ab und zu ein **Konkurrent** im dunklen
Anzug über die Plattformen: Ist er eine Sekunde im Bild, springt er zum nächsten Deal in Reichweite und
schnappt ihn weg (`MEINER!`, ebenfalls −100). Er kostet kein Herz; ein Schuss oder ein Sprung auf den Kopf
erledigt ihn (+100). Was schon zur Figur fliegt, ist vor ihm sicher. Bei 6000 m zeigt die Pause
`27 / 30 ABGESCHLOSSENE DEALS` und den **Sales-Funnel** des Hintergrunds: `LEADS`, `TERMINE`, `ANGEBOTE`
leuchten nacheinander auf, und in der Stufe `DEALS` füllt sich für jeden Deal ein Feld (abgeschlossen ein
Handschlag, Großaufträge in Gold, verloren ein rotes Kreuz, verpasst leer); darunter
`25 ABGESCHLOSSEN · 3 VERLOREN · 2 VERPASST`. Mit allen fünf Großaufträgen kommt danach `QUOTE ERFÜLLT!`
als Stempel, mit Fanfare. Zweimal liegt die **Umsatzkurve**: ein Turbo-Sprung von 2,5 s, immer schneller,
etwa 225 m hoch, lenkbar und unverwundbar; sie sammelt im Vorbeiflug alles ein und zeichnet hinter sich eine
grüne Kurve mit Datenpunkten. Ebenfalls zweimal liegt die **Visitenkarte**: 15 s lang fliegen Deals im
Umkreis zur Figur (gestrichelter Kreis, drei kreisende Kärtchen, Restzeit blau unter den Herzen). Nur hier
liegen zwei eigene Plattformen in der Kette: Der **Preisverfall** (weiße Kachel mit roter Kurve) sinkt,
solange man darauf steht, bis zu 15 m und zeigt darunter `-14 %`; verlassen steigt er zurück. Die
**Quartalssäule** ist ein blauer Balken, der Q1 → Q2 → Q3 → Q4 je 3 m wächst und dann auf Q1 zurückfällt;
wer darauf steht, fährt mit.
**Produktmanagement:** Der Hintergrund ist eine Roadmap-Wand auf Karopapier: Post-it-Cluster
„Kundenwünsche“, „Compliance“, „Account-Ideen“ und „Quick Wins“, dazu Sprechblasen wie „Roadmap Q2“ und
„Priorität?“. Über Plattformen schweben **30 Roadmap-Items**, an festen Plätzen je Seed zwischen 50 m und
850 m der Zone: 25 bunte Post-its (je ein Feature der Wand in seiner Farbe) und 5 rote **Kundenzusagen**
mit goldenem Pin. Ein Item bringt +50 und zeigt sein Feature (`DARK MODE`), eine Kundenzusage +150
(`KUNDENZUSAGE`); oben rechts zählt das Post-it mit (`5/30`). Ein verpasstes Item bleibt im Backlog und
kostet nichts, eine verpasste Kundenzusage ist gebrochen: −100, der Score wird rot, wackelt und lässt
`ZUSAGE GEBROCHEN -100` fallen. Bei 7000 m zeigt die Pause `24 / 30 UMGESETZTE ROADMAP-ITEMS` und ein
**Kanban-Board**: Die umgesetzten Post-its wandern nacheinander von `BACKLOG` über `IN ARBEIT` nach `DONE`,
der Rest bleibt blass im Backlog (gebrochene Zusagen rot durchgestrichen); darunter
`24 UMGESETZT · 6 IM BACKLOG · 4/5 ZUSAGEN`. Mit allen fünf Zusagen kommt danach `ZUSAGEN GEHALTEN!` als
Stempel, mit Fanfare. Zweimal liegt das **Kundenlob** (Sprechblase mit Sternen): 10 s lang prallt jeder
Treffer ab (Imp, Exception, Stacheln), ohne Herz und ohne eine gehaltene USV anzurühren; die Figur umgibt
ein rosa Schimmer, die Restzeit läuft rosa unter den Herzen. Ebenfalls zweimal liegt der
**Post-it-Block**: 15 s lang klebt **↓**/**S** in der Luft ein Post-it unter die Füße, höchstens eins pro
Sekunde; jedes hält 3 s, flattert und fällt dann ab. Nur hier liegen drei eigene Plattformen in der Kette:
**„Schnell weiter“** (gelb mit Warnstreifen und Warndreieck) kostet nach einer halben Sekunde im Stand alle
0,5 s 10 Punkte und blinkt rot; wer gleich weiterspringt, zahlt nichts. **„Nur noch ein kleines
Feature“** (rosa, `+1`) wird mit jedem Absprung 12 px schmaler, mit Sprechblase, und ist nach fünf
Landungen weg. **„Kommt in Q3“** (hellblaue Karte mit Kalenderblatt) weicht einmal 6 m nach oben aus, wenn
man von unten kommt, aus `Q3` wird `Q4`; erreichbar bleibt sie trotzdem.

**Chefsessel:** Der Hintergrund ist das Chefbüro: Nussbaum-Vertäfelung, ein roter Chefsessel mit dem Chef
darin („Und? Wo sind meine Zahlen?“), sein Schreibtisch mit Namensschild und im Rahmen „Mitarbeiter des
Monats“ der Chef selbst. Über Plattformen schweben **30 Zahlen**, an festen Plätzen je Seed zwischen 50 m
und 850 m der Zone: 25 Berichte mit Balkendiagramm und 5 Ordner **„Budget 2027“** (golden leuchtend). Ein
Bericht bringt +50 und zeigt seine Kennzahl (`EBIT 8,4 %`), ein Budget-Ordner +150 (`BUDGET 2027`); oben
rechts zählt das Diagramm mit (`5/30`). Ein verpasster Bericht kostet nichts, ein verpasster Budget-Ordner
wird gestrichen: −100, der Score lässt `BUDGET GESTRICHEN -100` fallen. Zweimal liegt der **Goldene
Fallschirm**: Der nächste Sturz kostet kein Herz, man schwebt am goldenen Schirm hinab und bekommt eine
Abfindung von +500 (`ABFINDUNG +500` fällt golden aus dem Score). Er ist vor dem Rückruf-Telefon und dem
Herz dran; man trägt höchstens einen (oben links unter der USV, auch über den Chefsessel hinaus), jeder
weitere gibt +100. Nur hier liegen zwei eigene Plattformen in der Kette: Die **Schreibtischschublade**
fährt aus ihrem Schreibtisch heraus und wieder hinein (2 s offen, 1 s ganz drin); wer darauf steht, fährt
mit. Klappert sie, ist es Zeit zu springen, denn ganz eingefahren trägt sie nicht. Der **Bürodrehstuhl**
federt wie eine Feder, dreht die Figur einmal um sich selbst und wirft sie nach links oder rechts; Lenken
arbeitet dagegen. Die Bilanz des Chefsessels kommt nicht in einer Pause, sondern zuletzt im Rückblick des
Finales: `24 / 30 ZAHLEN GELIEFERT` und ein Blatt `BERICHT 2026`, dessen Balkendiagramm sich füllt
(fehlende Zahlen rot gestrichelt), darunter die Reihe `BUDGET 2027` mit den Ordnern; mit allen fünf
Budgets kommt `ZAHLEN STIMMEN!` als Stempel, mit Fanfare.

**Finale bei 8000 m:** Wer zum ersten Mal 8000 m erreicht, bekommt statt der Pause das Finale, ein festes
Bild des Chefbüros: Der Chef steht auf und schwebt in goldenem Schein nach oben davon, in den Rentenhimmel
(dort trifft man ihn wieder). Die eigene Figur springt auf den Chefsessel, und nach einem Fotoblitz hängt im
Rahmen „Mitarbeiter des Monats“ die Mini-Figur aus der Bestenliste. Danach kommt der **Rückblick**: die
Bilanzen aller Zonen, an deren Fundstücken man vorbeigekommen ist, in derselben Darstellung wie in den
Pausen, zuletzt die Zahlen des Chefsessels (oben `RÜCKBLICK 3/8`). Jede läuft ab und geht nach 2 s weiter;
**Leertaste**/**Enter** blättert sofort weiter, **Esc** überspringt den ganzen Rückblick. Zuletzt fragt
ein Dialog **„In den Rentenhimmel aufsteigen?“** (**← →** oder **A D** wählen, **Enter** bestätigt, oder
mit der Maus): `RENTENHIMMEL (ENDLOSSPIEL)` öffnet das Terminal (`<name>@jump:~> jump rentenhimmel`), dann
geht es bei 8000 m weiter; `BEENDEN` beendet die Runde regulär mit `GAME OVER`, der Score wird gespeichert.
Wer vorher stirbt, hat ganz normal Game Over; wer nach dem Finale wieder unter 8000 m fällt, bekommt es
nicht noch einmal.

**Rentenhimmel:** Ab 8000 m geht es **endlos** weiter. Beim Zonenwechsel antwortet das Terminal in Gelb
„Achtung: Ab hier geht es endlos weiter – keiner weiß, wie lange du noch lebst.“ und bleibt dafür 2,5 s
länger offen. Der Hintergrund ist ein hellblauer Himmel mit Wolkeninseln: Hängematte („Mittagsschlaf“),
Golfgrün („Golf um 10?“), Angelteich („Beißt was?“) und Sonnenschirm („Kaffee & Kuchen 15 Uhr“). Der
Höhenmeter reicht hier von 8000 m bis **∞**: Er füllt sich immer langsamer und wird nie voll, die Marke
zeigt die echte Höhe. Es gibt nichts zu sammeln, keinen Bericht und keine Abzüge. Stattdessen kommen alle
250 bis 400 m (je Seed fest) die Power-ups des Ruhestands im Wechsel: Die **Hängematte** trägt 6 s lang
gemütlich 150 m hoch, lenkbar und sorglos („MITTAGSSCHLAF“, Restzeit gelb); der **Golfschläger** schlägt
die Figur auf einen Schlag etwa 147 m hoch („FORE!“); der **Cocktail** macht 10 s lang sorglos, Imps und
Stacheln tun nichts, ein Sturz kostet trotzdem ein Herz („PROST!“, Restzeit rosa); mit den
**Engelsflügeln** fliegt man 7 s frei, **↑** hoch, **↓** runter, ohne Taste langsam aufwärts, aber nie
unten aus dem Bild („HALLELUJA!“, Restzeit weiß); der **Angelhaken** senkt sich von oben und zieht die Figur
60 m hoch („BEISST WAS?“). Als sechstes und danach jedes elfte kommt die **Rentenanpassung**: +5 % auf alle
Punkte ab da, auch auf die Höhe, und sie stapelt sich (oben rechts `RENTE +15 %`). Häufig liegt
**Kaffee & Kuchen** (+25). Imps gibt es hier keine mehr: Der einzige Gegner ist der **Ehemalige Chef**. Er schwebt auf einer Wolke heran, klingelt zweimal und hält
die Figur mit „Nur eine kurze Frage …“ 3 s fest (Sprechblase mit Balken); das kostet kein Herz, er fragt
nur einmal. Ein Schuss oder ein Sprung auf den Kopf erledigt ihn (+100), auch mitten in der Frage; mit dem
Cocktail hält er niemanden auf. Nur hier liegen zwei eigene Plattformen in der Kette: Das **Golfgrün** mit
Fahne 18 hat am kurzen Ende ein Loch; wer hindurchfällt oder hineinläuft, bekommt `HOLE IN ONE +500`,
einmal pro Loch. Das **Kreuzfahrtschiff** ist lang und fährt langsam hin und her; wer an Bord springt,
hört sein Horn.

**Seed:** Gleicher Seed, gleiche Map: dieselben Plattformen und Imps an denselben Stellen, auch nach einem
Sturz. Nur die Fundstücke können abweichen, weil Herzen häufiger kommen, wenn welche fehlen. Runden mit
eingegebenem Seed zählen ganz normal für die Bestenliste.

**Debug-Modus (Cheat):** Im Spiel dreimal hintereinander **Ü** drücken (höchstens 1 s Abstand). Dann
fliegt die Figur frei: **↑**/**W** oder **Leertaste** hoch, **↓**/**S** runter, **← →** oder **A D** zur
Seite. Nach unten geht es bis zurück zum Start; Plattformen, Imps und Fundstücke liegen dort so, wie man sie
verlassen hat. Sie fliegt durch Imps und Exceptions, verliert keine Herzen und kann nicht unten aus dem Bild fallen.
Mit den Tasten **1** bis **9** (auch auf dem Ziffernblock) springt sie direkt an den Start der Zone 1 bis 9,
nach oben wie nach unten (`CHEAT ON` erinnert daran). Die Welt dazwischen ist dieselbe wie beim Klettern.
Übersprungene Zonen werden ohne Pause abgeschlossen: Ihre Sterne, Tickets, Meilensteine, Commits,
Patchkabel, Deals, Roadmap-Items und Zahlen gelten als verpasst, Prio-Tickets eskalieren still,
Release-Tags brauchen still ihren Hotfix, Glasfaser-Uplinks bleiben still down, Großaufträge gehen still
verloren, Kundenzusagen werden still gebrochen, Budget-Ordner werden still gestrichen. Mit **9** entfällt
das Finale. Hintergrund, Musik und Banner sind die der Zone, und der Score
zählt ab ihrer Höhe. Geht es danach über die nächste Zonengrenze, kommt der Zonenwechsel wie gewohnt.
Noch einmal dreimal **Ü** schaltet ihn wieder aus. Eine Runde, in der der Cheat an war, wird **nicht
gespeichert**.

Anzeige im Spiel: der Score groß in einem Reiter auf der oberen Rahmenkante, darunter `HI` (Platz 1) und `NEXT` (der nächste Platz der Top 10,
den man noch überholen kann). Oben rechts, unter den Herzen, stehen klein die Sterne der Hotline (in Professional Service die Tickets, in Projektmanagement die Meilensteine, in Development die Commits, in Operations die Patchkabel, im Vertrieb die Deals, im Produktmanagement die Roadmap-Items, im Chefsessel die Zahlen, im Rentenhimmel die Rentenanpassung) und der Seed der Runde. Am linken Rand zeigt der Höhenmeter den Fortschritt in der aktuellen Zone
(10 px = 1 m; im Rentenhimmel von 8000 m bis ∞).

Alle 1000 m beginnt eine neue **Zone**: Hotline, Professional Service, Projektmanagement, Development,
Operations, Vertrieb, Produktmanagement, Chefsessel und – endlos – Rentenhimmel. An
jeder Zonengrenze pausiert das Spiel kurz: Ein **Terminal** öffnet sich und tippt mit Tastaturklicken
`<name>@jump:~> jump professional-service` (bzw. die nächste Zone), danach geht es am Start der neuen Zone
weiter, auf einer Plattform genau an der Grenze. Den Hintergrund der neuen Zone sieht man erst danach: Er
blendet über, während sich das Terminal schließt, und bleibt, auch wenn man wieder unter die Grenze fällt.
In den letzten und ersten 50 m jeder Zone gibt es keine Fundstücke und keine Imps: Am Start einer Zone
wartet nichts direkt neben einem, und Sterne oder Tickets lassen sich noch vor dem Zonenwechsel einsammeln. **Leertaste**/**Enter** überspringt die Pause. Jede
Zone hat eigene Musik und einen eigenen Hintergrund und eigene
Sonderplattformen und Imps. **Schwerer wird es vorerst nicht:** Abstände, bewegte Plattformen, Federn und
die Zahl der Imps bleiben überall wie am Start der Hotline, Stacheln gibt es keine (Schalter
`DIFFICULTY_RISES` in `frontend/src/game/zones.ts`; eingeschaltet werden die Zonen schwerer: größere
Abstände, mehr bewegte Plattformen, mehr Imps). **Punkte-Fundstücke** (+200, vorerst ein farbiger Kreis
mit der Zonennummer) gibt es derzeit in keiner Zone; in der Hotline steht an ihrer Stelle das
Rückruf-Telefon, in Professional Service sind es Tickets und der Remote-Laptop, in Projektmanagement
Meilensteine und die Ressource, in Development Commits, Release-Tags und Claude Code, in Operations
Patchkabel, Werkzeugkoffer und USV, im Vertrieb Deals, Umsatzkurve und Visitenkarte, im Produktmanagement
Roadmap-Items, Kundenlob und Post-it-Block, im Chefsessel Zahlen, Budget-Ordner und der Goldene
Fallschirm, im Rentenhimmel Kaffee & Kuchen und die Power-ups im Wechsel.

Plattformen: grün = normal, blau = bewegt sich, braun = bricht weg (trägt nicht), Feder = Super-Sprung;
in der Hotline weiße Wolke = „Bitte warten“ (friert immer wieder für 2 s ein, gehört aber zum Weg nach oben).
Ab Professional Service: rosa gestrichelt = verschwindet nach einem Sprung; nur in Professional Service:
Förderband = zieht nach links oder rechts; ab Projektmanagement: Stein =
zerbröselt 1 s nach der Landung, gelb = fährt auf und ab; nur in Projektmanagement: Kalender = 3 s Meeting; ab Development: kurze, schnellere Plattformen;
nur in Development: Branch-Kurve = fährt auf ihrer Linie von Commit zu Commit, Merge-Plattform = zwei Hälften
laufen auseinander und wieder zusammen;
nur im Vertrieb: Preisverfall = sinkt, solange man darauf steht, Quartalssäule = wächst von Q1 bis Q4 und
fällt zurück;
nur im Produktmanagement: gelb mit Warndreieck = „Schnell weiter“ (kostet Punkte, solange man darauf
steht), rosa mit `+1` = Scope Creep (wird mit jedem Absprung schmaler), hellblau mit Kalender = „Kommt in
Q3“ (weicht einmal nach oben aus);
nur im Chefsessel: Schreibtischschublade = fährt heraus und wieder hinein, ganz drin trägt sie nicht,
Bürodrehstuhl = federt, dreht die Figur und wirft sie zur Seite;
nur im Rentenhimmel: Golfgrün = mit Loch (Hole in One), Kreuzfahrtschiff = lang, fährt langsam hin und her;
ab Operations: **Stacheln** – wer darauf landet, verliert ein Herz (vorerst aus, siehe oben).
Ab 150 m tauchen **Imps** auf, alle im T-Shirt mit IMP-Logo: abschießen oder von oben draufspringen.
Telefon-Imps wackeln auf der Stelle (50 Punkte), Flieger-Imps fliegen quer durchs Bild (75), Deadline-Imps
verfolgen einen und brauchen zwei Schüsse (100), Bug-Imps werfen Exceptions nach unten (150). Ab Operations
tragen die Imps die Farben ihrer Abteilung. Punkte = Höhe in Metern + Imp-Bonus + Fundstücke.

## Schnellstart: klonen und ausführen

Getestet unter macOS (Apple Silicon). Die Gradle-Tasks für Datenbank und App sind Shell-Skripte und
laufen daher unter macOS/Linux, nicht unter Windows.

### Voraussetzungen

Für den Container-Weg ([Als Container](#als-container-app-und-datenbank)) reichen Git und Podman mit Compose.
Die Tabelle gilt für die Entwicklung:

| Was | Wofür | Prüfen mit |
|---|---|---|
| Git | Klonen | `git --version` |
| JDK 17 oder neuer | Startet Gradle. Java 21 für Build und App lädt Gradle bei Bedarf selbst herunter | `java -version` |
| Podman | Lokale PostgreSQL-Datenbank im Container | `podman --version` |
| Freie Ports 9000 und 5434 | App bzw. PostgreSQL | `lsof -i :9000 -i :5434` (keine Ausgabe = frei) |

Node.js/npm und Gradle selbst müssen **nicht** installiert sein: Der Gradle-Wrapper (`./gradlew`) lädt
Gradle, und Gradle lädt Node.js für den Frontend-Build. `curl` und `lsof` (für `app-start`) sind unter
macOS vorinstalliert.

Podman unter macOS einmalig einrichten (falls `podman machine ls` keine Maschine zeigt):

```sh
podman machine init     # legt die Linux-VM für Container an (einmalig, dauert etwas)
podman machine start
```

### 1. Klonen

```sh
git clone https://github.com/momoistmuede/IMP-Doodle-Jump.git
cd IMP-Doodle-Jump
```

Alle weiteren Befehle laufen im Projektverzeichnis.

> **Nur spielen oder ausliefern, auch unter Windows?** Dann weiter mit
> [Als Container](#als-container-app-und-datenbank): `make start` (oder `podman compose up -d --build`) baut und
> startet App und Datenbank im Container, ohne JDK und ohne die Gradle-Tasks. Die Schritte 2 bis 5 hier sind der
> Schnellstart für die Entwicklung.

### 2. Datenbank starten (einmalig)

```sh
./gradlew pods-create
```

Startet die Podman-Maschine (falls nötig) und einen PostgreSQL-Container `imp-doodle-postgres` auf
`localhost:5434` mit der leeren Datenbank `imp_doodle_jump` (Benutzer/Passwort `postgres`/`postgres`).
Die Daten liegen in `podman/volumes/postgres` und bleiben über Neustarts erhalten. Die Tabelle legt die
App beim ersten Start selbst an (Liquibase).

Nach einem Rechner-Neustart reicht `./gradlew pods-start`.

### 3. App bauen und starten

```sh
./gradlew app-start
```

Baut Backend und Frontend, startet die App im Hintergrund und wartet, bis sie erreichbar ist. Ausgabe am
Ende:

```
App is up: http://localhost:9000
```

Der erste Lauf dauert einige Minuten (Download von Gradle, Java 21, Node.js und aller Abhängigkeiten),
danach etwa 30 Sekunden.

### 4. Spielen

http://localhost:9000 im Browser öffnen → **Play**. Das Log der App steht in `build/app/app.log`.

### 5. Beenden

```sh
./gradlew app-stop      # App stoppen
./gradlew pods-stop     # Datenbank stoppen (optional, Daten bleiben erhalten)
```

### Nach Code-Änderungen

```sh
git pull
./gradlew app-restart   # stoppt, baut neu und startet
```

### Wenn etwas nicht klappt

| Meldung | Ursache und Lösung |
|---|---|
| `Postgres is not running. Run ./gradlew pods-create …` | Datenbank-Container läuft nicht: `./gradlew pods-start` (oder beim ersten Mal `pods-create`) |
| `App exited during startup … Connection refused` | Wie oben: Datenbank läuft nicht |
| `Port 9000 is already in use` | Ein anderer Prozess belegt Port 9000; die Ausgabe zeigt welcher. Beenden oder in `application.yaml` `server.port` ändern |
| `App is already running` | Die App läuft schon; neu starten mit `./gradlew app-restart` |
| `podman machine` startet nicht / `no machine` | Podman-Maschine fehlt: `podman machine init`, dann `podman machine start` |
| Port 5434 belegt | Ein anderer Container nutzt ihn; `hostPort` in `podman/local-dev/pod-postgres.yaml` und die URL in `application.yaml` (`DOODLE_DB_URL`) anpassen |
| Sonstiger Fehler beim Start | `build/app/app.log` ansehen |

Für die Backend-Tests (`./gradlew build`) muss Testcontainers Podman finden. Unter macOS dafür einmalig
`sudo podman-mac-helper install` ausführen und die Podman-Maschine neu starten (`podman machine stop`,
`podman machine start`). Zum reinen Spielen ist das nicht nötig.

## Als Container (App und Datenbank)

App und PostgreSQL laufen beide im Container, gebaut wird ebenfalls im Container (`Dockerfile`, mehrstufig).
Nötig ist nur Podman mit Compose oder Docker, kein JDK und kein Node.js. Anders als die Gradle-Tasks oben
funktioniert das auch unter **Windows**. Unter macOS und Windows braucht Podman eine laufende Maschine
(`podman machine init`, `podman machine start`). `podman compose` nutzt `docker-compose` oder `podman-compose`,
je nachdem, was installiert ist (macOS: `brew install docker-compose`, Windows: über Podman Desktop).

```sh
podman compose up -d --build    # bauen und starten (der erste Build dauert einige Minuten)
podman compose logs -f app      # Log der App
podman compose down             # stoppen, die Highscores bleiben im Volume db-data
podman compose down -v          # stoppen und alle Highscores löschen
```

Dieselben Befehle als Kurzform im `Makefile` (`make` zeigt alle, mit Docker: `make start CONTAINER=docker`):

| Befehl | Wirkung |
|---|---|
| `make start` | Bauen und starten, wartet bis die App bereit ist. Auch nach Code-Änderungen |
| `make stop` | Stoppen, die Highscores bleiben erhalten |
| `make status` / `make logs` | Zustand der Container / Log der App |
| `make db-create` | Nur die Datenbank starten (beim ersten Mal leer, die Tabellen legt die App an) |
| `make db-drop` | Alles stoppen und die Datenbank samt Highscores löschen |
| `make db-recreate` | `db-drop` + `start`: frische, leere Datenbank |

Unter Windows ist `make` nicht vorinstalliert: `winget install ezwinports.make`, oder die `podman compose`-Befehle
oben direkt verwenden.

Spielen: **https**://localhost:9443. Das Zertifikat ist selbst signiert, der Browser warnt beim ersten Aufruf.
Die Datenbank ist eine eigene, getrennt von der aus `pods-create`, und von außen nicht erreichbar. Beides kann
neben `app-start` und dem Postgres-Pod laufen.

Einstellungen als Umgebungsvariable oder in einer Datei `.env` neben `compose.yaml`:

| Variable | Standard | Zweck |
|---|---|---|
| `DOODLE_PORT` | `9443` | Port auf dem Host |
| `DOODLE_DB_PASSWORD` | `postgres` | Passwort der Datenbank. Wirkt nur beim allerersten Start, wenn das Volume angelegt wird |

Ein echtes Zertifikat oder HTTP hinter einem Reverse Proxy: siehe die auskommentierten Zeilen beim Dienst
`app` in `compose.yaml`.

### Auf einen Server ausliefern

Image bauen und als Datei kopieren. `--platform linux/amd64` erzeugt vom Mac (Apple Silicon) aus ein Image
für x86-Server:

```sh
podman build --platform linux/amd64 -t imp-doodle-jump .
podman save imp-doodle-jump | gzip > imp-doodle-jump.tar.gz
scp imp-doodle-jump.tar.gz compose.yaml server:imp-doodle-jump/
```

Auf dem Server (Podman mit Compose oder Docker, `docker` statt `podman`):

```sh
cd imp-doodle-jump
gunzip -c imp-doodle-jump.tar.gz | podman load
podman compose up -d --no-build
```

Statt der Datei geht auch eine Registry: `podman tag` und `podman push`, dann in `compose.yaml` bei `image:` die
Adresse in der Registry eintragen.

## Highscores

Tabelle `highscore` (`name` als Primärschlüssel, `score`, `achieved_at`). Pro Name wird nur der beste
Wert gespeichert; ein schlechteres Ergebnis ändert nichts (`INSERT … ON CONFLICT … WHERE score <`).
Namen werden getrimmt, sind max. 20 Zeichen lang und unterscheiden Groß-/Kleinschreibung.

| Methode | Pfad | Zweck |
|---|---|---|
| `GET` | `/api/v1/highscores` | Top 10, beste zuerst |
| `POST` | `/api/v1/highscores` | `{"name": "...", "score": 123}` → bester Wert, `newBest`, `rank` |

Swagger UI: http://localhost:9000/openapi/swagger-ui.html

## Gradle-Tasks für die lokale Entwicklung

| Task | Zweck |
|---|---|
| `app-start` | Baut das Jar und startet die App im Hintergrund (Profil `local`), wartet bis sie erreichbar ist. Log: `build/app/app.log` |
| `app-stop` | Stoppt die App |
| `app-restart` | Stoppen, neu bauen, starten |
| `db-create` | Legt die leere Datenbank an; die Tabelle erzeugt Liquibase beim nächsten App-Start |
| `db-drop` | Löscht die Datenbank samt aller Highscores (trennt offene Verbindungen) |
| `db-recreate` | `db-drop` + `db-create`, danach `app-restart` |
| `pods-start` / `pods-stop` / `pods-clear` | Postgres-Pod starten / stoppen / samt Daten entfernen |

Highscores zurücksetzen: `./gradlew db-recreate app-restart`. Mit `-PskipFrontend` geht der Start schneller,
dann fehlt aber das Spiel im Jar (nur API).

Alternativ im Vordergrund: `./gradlew bootRun --args='--spring.profiles.active=local'`.

Ohne Pod: `./gradlew bootTestRun` startet gegen eine Testcontainers-Postgres (Daten weg nach Neustart).

Frontend mit Hot Reload (Backend muss laufen, `/api` wird auf Port 9000 weitergeleitet):

```sh
cd frontend && npm install && npm run dev
```

## Bauen und testen

```sh
./gradlew build                 # Backend + Frontend (Node wird von Gradle geladen) + alle Tests
./gradlew build -PskipFrontend  # nur Backend
cd frontend && npm test         # nur Spiellogik-Tests (vitest)
```

Die Backend-Tests brauchen eine laufende Podman-Machine (Testcontainers).

## Struktur

| Pfad | Inhalt |
|---|---|
| `src/main/java/de/imp/doodlejump/rest/v1` | REST-Controller und DTOs |
| `src/main/java/de/imp/doodlejump/domain`, `repo` | Highscore-Logik, JDBC-Zugriff |
| `src/main/java/de/imp/doodlejump/frontend` | Auslieferung des Frontends inkl. Content-Security-Policy |
| `src/main/resources/db/changelog` | Liquibase-Changelog |
| `frontend/src/game/engine.ts` | Spiellogik (Physik, Plattformen, Monster), ohne DOM |
| `frontend/src/game/render.ts` | Zeichnen auf dem Canvas |
| `frontend/src/ui` | Screens: Highscores, Spiel, Game Over |
| `Dockerfile`, `compose.yaml` | Container-Image (Build im Container) und Start zusammen mit der Datenbank |
