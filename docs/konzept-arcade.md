# Konzept: Arcade-Modus für imp@jump

Stand: 29.10.2026 · Status: Entwurf

Allgemein verständliche Fassung ohne Technik: [konzept-arcade-ueberblick.md](konzept-arcade-ueberblick.md)

## Ziel

Das Spiel soll sich wie ein Arcade-Automat anfühlen: Der Score steht groß im Mittelpunkt, der Spieler hat
3 Leben, die Welt verändert sich mit der Höhe und wird schwerer, und jede Aktion hat einen Sound. Die
Highscore-Liste zeigt immer die ersten 10 Plätze, auch wenn sie noch leer sind, damit andere einen Anreiz
haben, sie zu füllen. Das Spiel heißt künftig **imp@jump**, die Hintergründe sind Pixel-Art, alles
andere wird scharf gezeichnet, und der Ton ist 8-Bit-Retro.

Was es heute gibt (Ausgangslage):
| Bereich | Heute |
|---|---|
| Name | „Doodle Jump“ (Startbildschirm), „IMP Doodle Jump“ (Browser-Titel) |
| Grafik | Glatte Vektorformen auf dem Canvas (`roundRect`, Kreise), kariertes Papier |
| Score | Kleine MUI-`Paper`-Box oben links, React-State, wird bei jeder Änderung neu gerendert |
| Leben | Keine. Monster berühren oder herunterfallen = sofort Game Over |
| Schwierigkeit | `difficulty()` steigt linear bis 8000 px (800 m) und bleibt dann gleich |
| Welt | Ein Hintergrund (kariertes Papier), ein Monstertyp ab 150 m, Plattformen: normal, bewegt, brechend, Feder |
| Sound | Keiner |
| Highscores | Top 10 als MUI-Tabelle, bei leerer Liste nur der Text „Noch keine Highscores“ |
| Spielername | Wird erst nach Game Over abgefragt, im Browser gemerkt (`localStorage`) |
| Spielfigur | Feste Farben (hellgrüner Körper, dunkelgrüne Streifen, graue Beine) |

## Name und Stil

Diese Vorgaben gelten für alle folgenden Abschnitte.

### Name

- Das Spiel heißt **`imp@jump`**, immer kleingeschrieben.
- Untertitel, klein darunter: **„der einzig wahre jumphost“**, ebenfalls kleingeschrieben.
- Sichtbar auf dem Startbildschirm über der Bestenliste (2.1), auf dem Game-Over-Screen und als
  Browser-Titel (`<title>imp@jump</title>` in `frontend/index.html`).
- Auf dem Startbildschirm steht der Name groß in der Arcade-Schrift, der Untertitel in der kleinsten
  Schriftgröße (16 Weltpixel) und gedimmter Farbe.
- Technische Namen bleiben: Repository `IMP-Doodle-Jump`, Java-Paket `de.imp.doodlejump`, API-Pfade und der
  `localStorage`-Schlüssel `doodle-jump.name`. Würde der Schlüssel umbenannt, wären die gespeicherten
  Spielernamen weg.

### Grafik: Pixel-Art nur im Hintergrund

Pixel-Art gibt es nur in den Hintergründen. Sie sorgen für den Retro-Eindruck. Alles andere (Spielfigur,
Plattformen, Monster, Geschosse, Partikel, HUD, Schrift und Menüs) wird scharf in voller
Bildschirmauflösung gezeichnet, mit Kantenglättung und ohne sichtbare Pixel.

- **Zwei Ebenen in `render.ts`:**
  1. **Hintergrund:** wird in einen Offscreen-Canvas mit 200 × 300 px gezeichnet (1 Art-Pixel =
     2 Weltpixel bei 400 × 600 Weltpixeln) und mit `imageSmoothingEnabled = false` auf das sichtbare Canvas
     hochskaliert. Positionen der Parallax-Ebenen werden auf ganze Art-Pixel gerundet, sonst flimmern
     langsame Bewegungen.
  2. **Alles andere:** direkt auf das sichtbare Canvas, das `GameScreen.tsx` schon heute in
     Geräteauflösung anlegt (`devicePixelRatio`). Dabei ist `imageSmoothingEnabled = true` und es gibt
     kein Runden auf ein Raster.
- **Kein `image-rendering: pixelated`** am Canvas-Element, sonst würden auch Figuren und Schrift pixelig.
- **Skalierung:** Das Spielfeld füllt wie heute die verfügbare Fläche, ohne ganzzahligen Faktor und ohne
  Rand. Bei krummen Faktoren sind die Hintergrund-Pixel minimal unterschiedlich breit, das fällt im
  Hintergrund nicht auf.
- **Palette:** eine feste Palette mit 16–32 Farben für das ganze Spiel (z. B. die PICO-8-Palette), für
  Hintergründe und Sprites gleichermaßen. Jede Zone nutzt einen Ausschnitt daraus, damit die Zonen
  unterschiedlich wirken, aber zusammenpassen.
- **Sprites:** SVG-Dateien in `frontend/public/sprites/`, gezeichnet z. B. mit Inkscape oder Figma. Sie
  ersetzen die heutigen `roundRect`- und `arc`-Formen in `drawPlayer`, `drawPlatform` und `drawMonster`.
  Jedes Sprite wird pro Canvas-Größe einmal in einen Offscreen-Canvas in Zielauflösung gerastert und dann
  per `drawImage` gezeichnet. SVGs direkt in jedem Frame zu zeichnen wäre zu langsam. Ändert sich die
  Fenstergröße, wird neu gerastert. Gebraucht werden:
  - Spieler: stehen, springen, schießen, fallen, am Fallschirm, Todesanimation
  - alle Plattformtypen inkl. Stachelplattform (4.4), Feder
  - jeder Imp mit Animation (4.3), Geschosse; das IMP-Logo für die T-Shirts kommt als eigene Ebene dazu
  - Power-ups: Herz (auch fürs HUD), Punkte-Power-up mit einem Motiv je Zone (5.3), Raketenrucksack mit
    Flamme (5.4), Stern der Hotline (5.5, auch fürs HUD und als leerer Stern für die Bewertung)
  - Fallschirm
  - Partikel für zerplatzende Herzen und Explosionen
- **Hintergründe:** zunächst nur einfarbige Platzhalter je Zone (4.1). Später kommen echte Bilder in
  Pixel-Art als PNG im 200 × 300-Raster: Das Notizblock-Raster der Hotline wird in Pixeln gezeichnet, die
  Parallax-Ebenen (z. B. Serverracks, Code-Zeilen, Skyline) sind Kacheln, die sich wiederholen. Gezeichnet
  mit Piskel oder Aseprite, abgelegt in `frontend/public/backgrounds/`.
- **Ausnahme Hotline:** Sie hat als erste Zone ein fertiges Bild, `frontend/public/backgrounds/hotline.png`
  (512 × 1024 px): ein gezeichneter Himmel mit Telefonleitungen, Vögeln, Wolken und Sprechblasen aus der
  Warteschleife („Wartezeit: 3 Min.“, „Drücken Sie die 1“). Es ist keine Pixel-Art und wird deshalb nicht
  in den 200 × 300-Canvas gezeichnet, sondern scharf darüber, sonst wären die Sprechblasen unlesbar. Das
  Bild ist so breit wie das Spielfeld, wiederholt sich nach oben ohne Naht und scrollt mit halber
  Geschwindigkeit (Parallaxe). Vor der Zonengrenze blendet es mit der Grundfarbe aus. Das Feld `picture`
  in `ZONES` nennt die Datei; weitere Zonen bekommen ihr Bild auf demselben Weg.
- **Schrift:** Arcade-Schrift „Press Start 2P“ (1.1), scharf in Canvas-Auflösung gezeichnet. Größen in
  Vielfachen von 8 Weltpixeln, damit die Buchstaben gleichmäßig wirken.
- **Menüs** (Startbildschirm, Game Over, Namenseingabe) im selben Stil über das MUI-Theme: Arcade-Schrift,
  Farben aus der Palette, eckige Rahmen ohne Schatten und ohne abgerundete Ecken.

### Ton: 8-Bit-Retro

Alle Geräusche und die Musik klingen wie eine Spielkonsole der 80er (NES, Game Boy). Details in Abschnitt 6.

- **Effekte:** nur Rechteck-, Dreieck-, Sägezahnwellen und Rauschen, erzeugt mit jsfxr.
- **Musik:** Chiptune mit höchstens 4 Stimmen wie beim NES (2 × Rechteck, Dreieck, Rauschen), gebaut mit
  BeepBox. Fremde Titel nur, wenn sie diesen Klang haben.

## 1. Arcade-HUD

Das HUD wird direkt auf das Canvas gezeichnet (`render.ts`, neue Funktion `drawHud`) statt als MUI-Overlay.
So bleibt alles scharf im Spielfeld, skaliert mit dem Canvas, und React muss nicht bei jeder
Score-Änderung neu rendern. Einzige Ausnahme ist der Score selbst: Er sitzt in einem Reiter auf der oberen
Rahmenkante (siehe 1.1).

Das untere Sechstel des Spielfelds bleibt frei von HUD-Elementen, damit dort später Touch-Buttons Platz
haben (siehe Abschnitt 9).

```
              ┌──────────────┐
┌─────────────┤    001234    ├─────────────┐
│             └──────────────┘   ♥ ♥ ♡     │
│  ▲ 2000 m        HI 012345               │
│  ┃             NEXT #3 004210            │
│  ┃                                       │
│  ┣━ 1483 m ◄ aktuelle Höhe               │
│  ┃                                       │
│  ┣╌ 1512 m ◄ Höchster Punkt dieser Runde │
│  ┃                                       │
│  ▼ 1000 m                                │
│                                          │
│                  ZONE 2                  │  ◄ Banner beim Zonenwechsel (2 s)
│           PROFESSIONAL SERVICE           │
│                                          │
│                                          │  ◄ frei für spätere Touch-Buttons
└──────────────────────────────────────────┘
```

### 1.1 Score: im Reiter auf dem Rahmen, groß

- Position: in einem Reiter, der mittig auf der oberen Rahmenkante sitzt, halb über dem Spielfeld, halb
  darin. Der Reiter hat denselben Rahmen wie das Spielfeld (4 px, `slate`) und die Hintergrundfarbe der
  aktuellen Zone, samt Übergang an der Zonengrenze (`backgroundAt` in `zones.ts`). Da er über das Canvas
  hinausragt, ist er ein DOM-Element in `GameScreen.tsx`. Die Spielschleife schreibt Score und Farbe direkt
  hinein, React rendert also weiterhin nicht bei jedem Frame neu.
- Größe: 32 Weltpixel Schrifthöhe, 8 Weltpixel Innenabstand. Der Reiter skaliert mit dem Spielfeld;
  Spielfeld und Reiter passen zusammen ins Fenster. Die Zeilen `HI` und `NEXT` haben 16 Weltpixel und
  stehen direkt unter dem Reiter.
- Schrift: Arcade-Schrift **„Press Start 2P“** (SIL Open Font License), selbst gehostet über das npm-Paket
  `@fontsource/press-start-2p`. Die CSP erlaubt nur `font-src 'self'`, ein Google-Fonts-Link ginge also
  nicht. Vor dem Spielstart `document.fonts.load('32px "Press Start 2P"')` abwarten, sonst zeichnet das
  Canvas im ersten Frame die Fallback-Schrift.
- Format: 6 Stellen mit führenden Nullen (`001234`), weiße Schrift mit dunkler Kontur wie alle HUD-Texte,
  damit sie auf jedem Hintergrund lesbar ist.
- Darunter klein `HI 012345`: der aktuelle Platz-1-Score. Sobald der Spieler ihn überholt, blinkt `HI` und
  zeigt den eigenen Score.
- Noch eine Zeile darunter `NEXT #3 004210`: der nächste Platz der Top 10, den der Spieler noch nicht
  überholt hat. Leere Plätze zählen mit 0 Punkten, sind also sofort überholt. Mit jedem überholten Platz
  springt die Zeile zum nächsten (kurzer Blink und Sound). Ist Platz 1 überholt, steht dort `NEW #1`.
- Die Highscore-Liste für `HI` und `NEXT` lädt heute nur `HighscoreScreen` selbst. Sie wird in `App.tsx`
  hochgezogen und an `HighscoreScreen` und `GameScreen` weitergereicht.
- Feedback: Bei Punkten durch Monster oder Power-ups springt kurz `+50` aus dem Monster bzw. Item nach oben
  und der Score „pulst“ (kurz 110 % groß).

### 1.2 Leben: 3 Herzen oben rechts

- 3 Herz-Symbole oben rechts, gefüllt = vorhanden, Umriss = verloren.
- Verlust: das Herz zerplatzt (kurze Partikel-Animation) und der Bildschirm blitzt rot auf.
- Bei nur noch 1 Herz pulsiert das letzte Herz dauerhaft. Dazu kommt ein Warnpiep, aber nur dreimal direkt
  nach dem Verlust, damit er nicht nervt.

### 1.3 Höhenmeter an der Seite

- Schmale, halbtransparente Leiste am linken Rand (ca. 10 px breit, 70 % der Bildhöhe), damit sie den
  Spieler beim Umlaufen am Rand nicht verdeckt.
- **Umrechnung: 10 px = 1 m.** Damit entsprechen Höhenmeter genau den Höhenpunkten im Score (heute
  `PIXELS_PER_POINT = 10`).
- Die Leiste zeigt die **aktuelle Zone**: unten Zonenanfang, oben Zonenende mit Namen der nächsten Zone.
  Der Füllstand zeigt den Fortschritt in der Zone. Das macht das nächste Ziel greifbar („noch 117 m bis
  Development“).
- Neben dem Marker für die aktuelle Höhe steht immer die **absolute Höhe ab 0 m als Zahl** (`483 m`).
- Zweiter Marker nach einem Fallschirm-Absturz: der höchste Punkt dieser Runde (gestrichelt). Der Score sinkt
  beim Absturz nicht, man sieht aber, wie viel man wieder aufholen muss.
- Im **Rentenhimmel** (ab 8000 m, endlos) steht unten der Zonenstart `8000 m` und oben `∞`. Der Füllstand
  nähert sich dem oberen Ende, ohne es zu erreichen: Anteil `h / (h + 1000 m)` mit `h` als Höhe über
  8000 m, also halb voll bei 9000 m und zu drei Vierteln bei 11 000 m. Die Zahl am Marker zeigt weiter die
  absolute Höhe. Das `∞` ist gezeichnet, weil die Arcade-Schrift das Zeichen nicht hat.

## 2. Scoreboard und Spieler

### 2.1 Top 10 immer sichtbar

Alle 10 Plätze werden **immer** angezeigt. Leere Plätze sind Platzhalter und wirken wie eine
Einladung:

```
               imp@jump
       der einzig wahre jumphost      ◄ klein, gedimmt

          ★  HIGH SCORES  ★

   1ST   ☻ ANNA          012345     ◄ ☻ = Mini-Figur im Skin des Spielers
   2ND   ☻ JONAS         008210
   3RD   ☻ LEA           004210
   4TH   ☻ TOM           001980
   5TH   ? DEIN NAME?    000000     ◄ erster leerer Platz blinkt
   6TH   ? ---------     000000
   7TH   ? ---------     000000
   8TH   ? ---------     000000
   9TH   ? ---------     000000
  10TH   ? ---------     000000

        ▶ PRESS SPACE TO START ◀
```

- Leerer Platz: Name `---------`, Score `000000`, gedimmte Farbe. Beim ersten leeren Platz blinkt
  „DEIN NAME?“.
- Plätze 1–3 in Gold, Silber, Bronze (die Farben aus `TROPHY` bleiben), Rest weiß.
- **Mini-Figuren:** Vor jedem Namen steht die Spielfigur im gespeicherten Skin dieses Spielers (2.4),
  mit Hut und Brille, in einfacher Größe (Pose „stehen“). Leere Plätze und Spieler ohne gespeicherten Skin
  zeigen eine graue Silhouette mit `?`. Die Figuren des Top-3 hüpfen leicht.
- Der eigene, gerade gespeicherte Eintrag blinkt (statt heute nur `selected`).
- „Noch keine Highscores“ entfällt, die leeren Plätze übernehmen diese Rolle.
- Start zusätzlich mit Leertaste/Enter, der **Play**-Button bleibt für die Maus. Danach folgen
  Namenseingabe (2.3) und Skin-Editor (2.4).

### 2.2 Umsetzung

- `HighscoreScreen.tsx` füllt die Liste immer auf 10 Einträge auf
  (`Array.from({ length: 10 }, (_, i) => list[i] ?? null)`). Das Backend liefert schon heute die Top 10
  (`HighscoreService.TOP_LIMIT`).
- Für die Mini-Figuren liefert `GET /api/v1/highscores` pro Eintrag zusätzlich `skin` (Aufbau wie in 2.5,
  `null` ohne gespeicherten Skin). `HighscoreRepository.findTop` holt ihn per `LEFT JOIN player_skin` in
  derselben Abfrage. Das Feld kommt nur dazu, bestehende Felder bleiben, die Änderung ist also abwärtskompatibel.
- Das Frontend färbt jede Figur einmal mit `recolorSprites` (2.4) um und zeigt sie als `<img>` mit der
  umgefärbten SVG als `data:`-URL, zwischengespeichert pro Skin. So bleibt die Mini-Figur in jeder Größe
  scharf. Die CSP erlaubt `img-src 'self' data:` schon heute.
- 10 Zeilen plus Überschrift und Button müssen auf den Bildschirm passen: Zeilenhöhe und Schriftgröße so
  wählen, dass die Liste ab 700 px Fensterhöhe ohne Scrollen sichtbar ist.
- Arcade-Optik über das MUI-Theme (dunkler Hintergrund, Arcade-Schrift für Überschrift und Tabelle), kein
  eigenes CSS außerhalb von Theme/`sx`.
- Game-Over-Screen im selben Stil: großes blinkendes `GAME OVER`, darunter Score und, falls er für die
  Top 10 reicht, „NEUER HIGHSCORE – PLATZ 3!“ (berechnet aus der Liste in `App.tsx`, siehe 1.1).
- **Kein „Continue?“** nach dem Tod. Wer stirbt, beginnt neu. Sonst ließen sich Highscores mit Ausdauer
  statt Können erspielen und verlören an Wert.

### 2.3 Name am Anfang

Heute fragt erst der Game-Over-Screen nach dem Namen. Künftig meldet sich der Spieler vor der Runde an:

1. Startbildschirm → **Play** (oder Leertaste/Enter)
2. **Name eingeben** → Enter oder **Weiter**
3. **Skin anpassen** (2.4) → **Los**
4. Intro (3.4), dann die Runde
5. Game Over → **Nochmal** führt mit demselben Namen und Skin direkt ins Intro

Namenseingabe (neuer Bildschirm `NameScreen.tsx`):

- Eingabefeld in Arcade-Schrift mit `DEIN NAME?`, vorausgefüllt mit dem zuletzt in diesem Browser benutzten
  Namen (`loadLastName`, der Schlüssel bleibt `doodle-jump.name`).
- Regeln wie heute: 1–20 Zeichen, Leerzeichen am Rand werden entfernt, mehrere Leerzeichen innen zu einem
  zusammengefasst.
- Der Name gilt, bis der Spieler auf **Spieler wechseln** drückt.
- Hinter **Seed eingeben** (neben „Zur Bestenliste“, bewusst unauffällig) lässt sich ein Seed eingeben:
  Buchstaben A–Z und Ziffern, höchstens 10 Zeichen, Kleinbuchstaben werden groß. Er gilt wie der Name bis
  **Spieler wechseln**. Ohne Eingabe bekommt jede Runde einen zufälligen Seed aus 6 Zeichen ohne
  Verwechsler (kein 0/O, 1/I/L).

Seed (`seed.ts`): Gleicher Seed, gleiche Map. Jeder Schritt der Plattformkette zieht seine Zufallszahlen
aus Seed und Schrittnummer, getrennt nach Plattform, Köder, Imp und Fundstück. Was vom Verlauf der Runde
abhängt (der Rückweg nach einem Sturz, Herzen häufiger bei fehlenden Herzen), verschiebt so nichts an den
anderen Schritten: Plattformen und Imps bleiben gleich, nur Fundstücke können abweichen. Der Seed steht im
Spiel klein unter den Herzen und auf dem Game-Over-Screen.

Game Over ohne Namensabfrage:

- Der Score wird am Ende der Runde **automatisch** unter dem Namen gespeichert (`POST /api/v1/highscores`
  wie heute). Das Backend behält wie bisher nur das beste Ergebnis pro Name, eine schlechte Runde schadet
  also nicht. „Nicht speichern“ entfällt.
- Der Game-Over-Screen zeigt Score, Platz und Seed und bietet **Nochmal** (Leertaste), **Spieler wechseln**
  (zurück zur Namenseingabe) und **Bestenliste** (zurück zum Startbildschirm). **Nochmal** behält einen
  eingegebenen Seed, sonst gibt es einen neuen zufälligen; dann bietet **Gleicher Seed** die Map der Runde
  noch einmal.
- **Auswertung der Zonen:** Zwischen Score und Seed steht für jede Zone, an deren Sammelstücken man
  vorbeigekommen ist, nur eine kompakte Zeile `x / y` mit dem Symbol aus dem HUD: `12 / 15` Stern,
  `24 / 30` Ticket, `7 / 10` Meilenstein, dann Commits, Patchkabel, Deals, Roadmap-Items und Zahlen
  (Stand bis dahin, auch wenn die Runde in der Zone endet). Keine Balken und keine Grafiken mehr
  (Ampelbalken, Projektfortschritt, Git-Graph, Patchpanel): Die bleiben in der Pause (4.6) und im Rückblick
  des Finales (4.21). Der Rentenhimmel hat kein Sammelstück und keine Zeile. Der Titel ist immer
  `GAME OVER`, auch nach „Beenden“ im Finale.
- Schlägt das Speichern fehl, etwa weil das Backend nicht erreichbar ist, zeigt der Screen einen Hinweis und
  **Erneut versuchen**.
- `App.tsx`: Der `Screen`-Typ bekommt `'name'` und `'skin'`, außerdem hält `App` den aktuellen Spieler
  `{ name, skin }`.

### 2.4 Skin-Editor

```
┌──────────────────────────────────────────┐
│         WILLKOMMEN ZURÜCK, MOMO!         │
│                                          │
│                [ FIGUR ]                 │  ◄ Vorschau 4-fach, hüpft
│                                          │
│  ▶ KÖRPER    ■ ■ ■ ▣ ■ ■ ■ ■ ■ ■ ■ ■     │
│    T-SHIRT   ■ ■ ■ ■ ■ ▣ ■ ■ ■ ■ ■ ■     │
│    TENTAKEL  ■ ▣ ■ ■ ■ ■ ■ ■ ■ ■ ■ ■     │  ◄ ▣ = gewählt
│    HUT       ◄ HEADSET ►                 │
│    BRILLE    ◄ KEINE ►                   │
│                                          │
│     ZUFALL     STANDARD     ▶ LOS ◀      │
└──────────────────────────────────────────┘
```

- Einstellbar sind drei Farben: **Körper**, **T-Shirt** und **Tentakel**. Je Teil gibt es 12 Farben aus der
  Spielpalette („Name und Stil“), aber keine freie Farbwahl. So passt jede Figur zu den Farben des Spiels.
- Zu jeder wählbaren Farbe gehört in der Palette ein fester dunklerer Partner für Schatten. Der Spieler wählt
  nur den Grundton.
- Vorschau: Die Figur ist 4-fach vergrößert und hüpft auf der Stelle. Alle paar Sekunden wechselt sie die
  Pose (springen, schießen, Fallschirm), damit man den Skin in jeder Lage sieht.
- **Vorauswahl:** der in der Datenbank gespeicherte Skin dieses Namens (2.5). Gibt es keinen, ist der
  Standard-Skin vorausgewählt und die Überschrift lautet `HALLO, MOMO!` statt `WILLKOMMEN ZURÜCK, MOMO!`.
- **Standard-Skin** = die heutige Figur: Körper hellgrün, T-Shirt dunkelgrün (heute die Streifen am Bauch),
  Tentakel dunkelgrau (heute die Beine), kein Hut, keine Brille.
- Dazu kommen zwei **Zubehörteile**, je mit „keiner/keine“ als erster Wahl:

  | Teil | Auswahl |
  |---|---|
  | Hut | keiner, Headset, Basecap, Zylinder, Partyhut, Bauhelm, Krone |
  | Brille | keine, Nerdbrille, Sonnenbrille, Monokel, VR-Brille |

  Zubehör hat feste Farben aus der Palette und wird nicht umgefärbt.
- **Zubehör ist nur Optik:** Hut und Brille vergrößern die Trefferbox nicht. Wer mit Zylinder spielt, hat
  also keinen Nachteil gegenüber einer Figur ohne Hut.
- **Zufall** würfelt alle Teile. Hut und Brille sind dabei jeweils in der Hälfte der Fälle „keiner/keine“,
  damit die Figur nicht immer überladen aussieht. **Standard** setzt auf den Standard-Skin zurück.
- Steuerung: ↑ ↓ wählt die Zeile, ← → die Farbe bzw. das Zubehör, Enter oder Leertaste = **Los**,
  R = Zufall. Mit der Maus geht alles ebenso.
- Mit **Los** wird der Skin gespeichert (2.5) und das Intro startet. Das Spiel wartet nicht auf die Antwort.
  Schlägt das Speichern fehl, spielt man trotzdem mit dem gewählten Skin, nur ist er beim nächsten Mal nicht
  vorausgewählt.

Darstellung im Spiel:

- Die Spieler-SVGs werden mit sechs Platzhalterfarben gezeichnet: je Teil ein Grundton und ein Schatten,
  z. B. Magenta und Dunkelmagenta für den Körper.
- `recolorSprites(svgs, skin)` in der neuen Datei `frontend/src/game/skin.ts` ersetzt diese Farben einmal
  pro Runde im SVG-Text (`fill`/`stroke`) und rastert das Ergebnis wie alle Sprites in Zielauflösung
  („Name und Stil“). `render.ts` zeichnet daraus, ein Umfärben pro Frame gibt es nicht.
- Umgefärbt wird im SVG und nicht im fertigen Bild: Durch die Kantenglättung haben die Randpixel
  Mischfarben, die ein Austausch einzelner Pixelfarben nicht erwischen würde.
- Hut und Brille sind eigene kleine Sprites. Für jede Pose des Spieler-Spritesheets (stehen, springen,
  schießen, fallen, Fallschirm, Tod) legt `skin.ts` einen Ankerpunkt am Kopf fest. `drawPlayer` zeichnet
  erst die Figur, dann die Brille und zuletzt den Hut an diesem Punkt, mit Blickrichtung und Drehung der
  Figur. Beim Schießen zeigt die Schnauze nach oben aus dem Kopf, dort ist kein Platz für den Hut: Er sitzt
  dann um 40° geneigt auf der rechten Kopfrundung (Ankerpunkt mit Winkel), statt waagerecht daneben zu
  schweben.
- Die Engine bleibt unverändert, der Skin betrifft nur die Darstellung.
- Steht in der Datenbank eine Farbe, die es in der Palette nicht mehr gibt, oder ein unbekanntes Zubehör,
  nimmt das Frontend für diesen Teil den Standard (Standardfarbe bzw. kein Zubehör).

### 2.5 Skin speichern (Backend)

Der Skin hängt am Spielernamen, genau wie der Highscore. Er wird aber schon vor der ersten Runde
gespeichert, also auch für Spieler ohne Highscore. Deshalb bekommt er eine eigene Tabelle statt neuer
Spalten in `highscore`.

Liquibase: neue Datei `changes/002-player-skin.xml` mit der Tabelle `player_skin`. Die bestehenden
Changesets bleiben unverändert.

| Spalte | Typ | Inhalt |
|---|---|---|
| `name` | `varchar(20)` | Primärschlüssel, normalisiert wie in `highscore` |
| `body_color` | `char(7)` | `#rrggbb` |
| `shirt_color` | `char(7)` | `#rrggbb` |
| `tentacle_color` | `char(7)` | `#rrggbb` |
| `hat` | `varchar(20)` | Kennung des Huts, z. B. `headset`, oder `none` |
| `glasses` | `varchar(20)` | Kennung der Brille, z. B. `sunglasses`, oder `none` |
| `updated_at` | `timestamp with time zone` | Zeitpunkt der letzten Änderung |

API:

| Methode | Pfad | Antwort |
|---|---|---|
| `GET` | `/api/v1/players/{name}/skin` | `200` mit `{ "body": "#cfe25b", "shirt": "#9fb53a", "tentacles": "#3b3a2f", "hat": "headset", "glasses": "none" }`, `404` wenn der Name keinen Skin hat |
| `PUT` | `/api/v1/players/{name}/skin` | Legt den Skin an oder überschreibt ihn, `200` mit dem gespeicherten Skin |

- Der Name steht URL-codiert im Pfad (`encodeURIComponent`), Leerzeichen sind erlaubt.
- Validierung: Name wie in `SubmitScoreRequest` (nicht leer, höchstens 20 Zeichen), Farben per
  `@Pattern("^#[0-9a-f]{6}$")`, Hut und Brille per `@Pattern("^[a-z0-9-]{1,20}$")`. Palette und Liste der
  Zubehörteile kennt nur das Frontend. So braucht ein neuer Hut keine Backend-Änderung.
- `HighscoreService.normalizeName` wird zu einer gemeinsamen Hilfsklasse `PlayerName`. So ist „Max␣␣“ in
  beiden Tabellen derselbe Spieler.
- Schichten wie beim Highscore: `PlayerSkin` (Record), `PlayerSkinService`, `PlayerSkinRepository` mit
  `JdbcClient` und `INSERT … ON CONFLICT (name) DO UPDATE` (wie `saveIfBetter`), `PlayerController` mit DTOs.
- Kein Login: Wer einen Namen eintippt, kann dessen Skin ändern, so wie man heute schon unter jedem Namen
  Scores einreichen kann. Für ein internes Spiel ist das bewusst akzeptiert.
- Tests: anlegen und überschreiben, `404` bei unbekanntem Namen, Normalisierung (`"Max  "` findet `"Max"`)
  und `400` bei ungültigen Farben oder Zubehör-Kennungen. Für die Bestenliste: Einträge mit und ohne Skin
  (`skin: null`). Dazu ein Integrationstest analog zu `HighscoreApiIntegrationTest`.

## 3. Leben, Schaden und Fallschirm

### 3.1 Regeln

| Ereignis | Leben > 1 | Letztes Leben |
|---|---|---|
| Seitlich oder von unten gegen ein Monster | −1 Herz, kurzer Rückstoß, 2 s unverwundbar (Spieler blinkt), Monster bleibt | −1 Herz → 0: Todesanimation, Game Over |
| Von oben auf ein Monster springen | Monster stirbt, +Bonus (unverändert) | wie links |
| Von einem Monster-Geschoss getroffen (ab Zone 4, Development) | −1 Herz, wie Monsterkontakt | wie Monsterkontakt |
| Auf einer Stachelplattform landen (ab Zone 5, Operations, siehe 4.4) | −1 Herz, normaler Absprung nach oben, 2 s unverwundbar | −1 Herz → 0: Todesanimation, Game Over |
| Unten aus dem Bild fallen | −1 Herz, **Fallschirm öffnet sich**, Landung weiter unten | −1 Herz → 0: Fallschirm öffnet nicht, Game Over |
| Unten aus dem Bild fallen mit **Rückruf-Telefon** (5.6) | kein Herz weg: Die Telefonschnur zieht den Spieler zurück ins Bild | wie links, rettet also auch das letzte Herz |
| Unten aus dem Bild fallen mit **Goldenem Fallschirm** (5.29) | kein Herz weg: Der Fallschirm öffnet sich in Gold, +500 Abfindung; er wird vor dem Rückruf-Telefon verbraucht | wie links, rettet also auch das letzte Herz |
| Herz einsammeln | +1 Herz (max. 3) | +1 Herz |

Während des Raketenrucksack-Flugs (5.4) ist der Spieler unverwundbar, ebenso im Agent-Modus von Claude Code
(5.15); fällt er dort unten aus dem Bild, springt er ohne Herzverlust vom unteren Rand zurück.

Der Spieler startet mit 3 Herzen. Bei 0 Herzen stirbt er. Die Punkte bleiben in jedem Fall erhalten,
denn der Score hängt an der maximal erreichten Höhe.

### 3.2 Ablauf Fallschirm

1. Der Spieler fällt unter den unteren Bildrand → Herz weg, Sound „Fallschirm auf“.
2. Die Kamera folgt ihm erstmals **nach unten** (heute bewegt sie sich nur nach oben).
3. Der Spieler gleitet langsam (ca. 120 px/s) und ist dabei mit ← → steuerbar, aber kann nicht springen
   und nicht schießen.
4. Nach `PARACHUTE_DROP = 30 m` unter dem unteren Bildrand liegt eine **Rettungsplattform**
   (breit, garantiert erreichbar). Die Landung dauert etwa 2,5 s.
5. Landung → Fallschirm weg, Sound „Landung“, 1 s Unverwundbarkeit, weiter geht's.

Insgesamt verliert der Spieler also eine Bildschirmhöhe (60 m) plus 30 m, muss diese Strecke neu klettern
und hat ein Herz weniger. Das ist eine spürbare, aber faire Strafe.

### 3.3 Auswirkungen auf die Engine

- `GameState` bekommt `lives`, `invulnerable` (Restsekunden), `parachute: boolean` und `bonus` (Punkte aus
  Power-ups, siehe unten).
- `player.hit` (heute: Steuerung aus, Spieler fällt) bleibt nur für den Tod mit dem letzten Herz.
- Die Plattformen unterhalb des Bildes werden heute gelöscht (`removeBelowScreen`). Beim Fallschirm wird
  der Bereich zwischen Rettungsplattform und altem Bildrand neu erzeugt. Dafür wird die Generierung
  aus `generatePlatforms` so herausgelöst, dass sie einen Höhenbereich füllen kann
  (`fillRange(state, fromY, toY)`). Dieser Bereich bekommt keine Monster und keine Stachelplattformen, damit der
  Spieler nicht direkt nach der Landung wieder getroffen wird. Ein Raketenrucksack entsteht dort auch nicht.
- `state.over` wird erst bei 0 Herzen gesetzt.
- Die Kamera-Invariante „bewegt sich nur nach oben“ gilt künftig außer während des Fallschirm-Flugs und
  des Intros (3.4).

### 3.4 Intro: Fallschirm-Abstieg zum Rundenstart

Jede Runde beginnt mit einer kurzen Animation. Der Spieler startet ganz oben in der obersten Zone und
schwebt am Fallschirm durch alle Zonen hinunter bis auf 0 m. Erst nach der Landung beginnt das eigentliche
Spiel. So sieht man gleich zu Beginn, was einen weiter oben erwartet.

Ablauf:

1. Klick auf **Los** im Skin-Editor (2.4) oder **Nochmal** nach Game Over → Sound „Insert Coin“. Der
   Spieler hängt mit offenem Fallschirm bei
   `INTRO_START = 8100 m` im Rentenhimmel (Zone 9).
2. Die Kamera folgt ihm nach unten durch alle Zonen. Die Hintergründe blenden wie beim Aufstieg weich
   ineinander über (4.1). An jeder Zonengrenze erscheint das Banner der Zone für etwa 1 s statt 2 s und ohne
   Fanfare. So bleibt bei 9 Zonen jeder Name lesbar.
3. Der Abstieg dauert `INTRO_DURATION = 10 s`, ist also viel schneller als der Fallschirm aus 3.2 (mit
   120 px/s wären es fast 10 Minuten). Die Kamera beschleunigt am Anfang und bremst am Ende
   (Ease-in-out). So sind oben der Rentenhimmel und unten die Landung gut zu sehen. Die Spielfigur pendelt
   leicht am Schirm.
4. Unterwegs sieht man die Map der Runde: Plattformen, Imps und Fundstücke, wie sie der Seed (2.3)
   erzeugt. Sie stehen still, das Intro ist zu schnell für Bewegung. Weil gleicher Seed gleiche Map heißt,
   liegen Plattformen und Imps später beim Klettern genau dort; Fundstücke können abweichen, wenn Herzen
   fehlen.
5. Landung auf der Startplattform bei 0 m → Fallschirm weg, Sound „Landung“, kurz `GO!` in der Bildmitte.
   Ab jetzt reagiert die Spielfigur auf Eingaben.

Regeln während des Intros:

- Keine Steuerung, kein Springen, kein Schießen. Der Spieler ist unverwundbar.
- Der Score bleibt `000000`. `maxHeight` wird erst nach der Landung fortgeschrieben, sonst brächte der
  Abstieg 7100 geschenkte Punkte.
- Score und Herzen stehen schon im HUD, der Höhenmeter zählt sichtbar von 7100 m auf 0 m herunter.
- **Überspringen:** Leertaste oder Enter überspringt das Intro und springt zur letzten Sekunde, also direkt
  zur Landung mit `GO!`. Wer oft neu startet, muss so nicht jedes Mal 10 s warten. Unten im Bild steht
  während des Intros klein und blinkend `SPACE ▶ SKIP`.
  - Es zählt nur ein **neuer** Tastendruck (`event.repeat === false`). Wer die Runde mit der Leertaste
    startet und sie gedrückt hält, überspringt das Intro sonst ungewollt durch die automatische
    Tastenwiederholung.
  - Nach dem Intro zählt die Leertaste erst als Sprung, wenn sie einmal losgelassen wurde. Sonst springt
    der Spieler direkt nach der Landung ungewollt los.

Auswirkungen auf die Engine:

- `GameState` bekommt `phase: 'intro' | 'playing'` und `introTime` (Sekunden seit Rundenstart).
- `update` arbeitet in `'intro'` nur die Zeitleiste ab: `cameraY` ergibt sich aus `introCameraY(introTime)`
  (Ease-in-out von 7100 m bis zur Startposition `cameraY = 0`), der Spieler hängt mittig im Bild. Keine
  Physik, keine Eingaben, keine Score-Berechnung.
- `createGame` erzeugt für das Intro die Map einmal bis 7100 m (etwa 1000 Plattformen, rund 1 ms).
  Während des Intros laufen `generatePlatforms` und `removeBelowScreen` **nicht**, Plattformen und Imps
  bewegen sich nicht.
- Nach `INTRO_DURATION` wechselt `phase` auf `'playing'`. Die Welt beginnt neu mit der Startplattform und
  entsteht wie ohne Intro erst beim Klettern: dieselben Plattformen und Imps, aber die Fundstücke richten
  sich dann nach den Herzen. Ab dann ist der Zustand derselbe wie direkt nach `createGame` ohne Intro, der
  Spieler steht auf der Startplattform.
- `Input` bekommt `skip: boolean`, einmalig wie `fire` (der Aufrufer setzt es nach `update` zurück).
  `GameScreen` setzt es bei Leertaste/Enter ohne `event.repeat`. Im Intro setzt `skip` die Zeit auf
  `max(introTime, INTRO_DURATION - 1)`, die Kamera springt also auf die Höhe der letzten Sekunde.
- Die Sprungsperre steckt in der Engine, damit sie testbar ist: `GameState.jumpLocked` wird beim Wechsel
  auf `'playing'` gesetzt, solange `input.jump` gedrückt ist, und erst gelöscht, wenn `input.jump` einmal
  `false` war.
- Ereignisse für den Sound (6.3): `introStart`, `introZone` (Banner) und `introLand`.
- Die Zonenhintergründe (4.1) hängen nur an der Kamerahöhe und funktionieren deshalb auch beim Abstieg.
- Tests: Nach `INTRO_DURATION` gilt `phase === 'playing'`, `cameraY === 0`, `score === 0` und
  `maxHeight === 0`. Eingaben außer `skip` ändern während des Intros nichts. Es entstehen keine Plattformen
  oberhalb des Startbereichs. `skip` führt nach höchstens 1 s zu `'playing'`. Eine Leertaste, die über die
  Landung hinaus gedrückt bleibt, löst keinen Sprung aus.

## 4. Zonen: Höhe macht das Spiel schwerer

Alle 1000 Höhenmeter beginnt eine neue Zone. Die Zonen sind nach den Abteilungen benannt: Man steigt von der
Hotline ganz unten bis in den Chefsessel auf und von dort in den endlosen Rentenhimmel. Jede Zone hat einen eigenen Hintergrund, eigene Musik und eigene
Imps als Monster (4.3). Die Zonen 1–4 bringen außerdem neue Plattformtypen und neues Monster-Verhalten, ab
Zone 5 kommen Stachelplattformen dazu. Innerhalb einer Zone steigt die Schwierigkeit weiter an, beim
Zonenwechsel gibt es einen deutlichen Sprung.

### 4.1 Zonenübersicht

| # | Name | Höhe | Hintergrund (Ziel, später) | Neue Plattformen | Monster (Aussehen · Verhalten) | Musik |
|---|---|---|---|---|---|---|
| 1 | Hotline | 0–1000 m | Himmel mit Telefonleitungen und Sprechblasen aus der Warteschleife (fertig, siehe „Grafik“) | normal, bewegt, brechend, Feder, **„Bitte warten“-Wolke** (4.5) | **Telefon-Imp** (schwingt einen klingelnden Hörer) · wackelt auf der Stelle (wie der heutige Blob), ab 150 m, selten | Pub-Rock in d-Moll, 16 Takte: Strophe (d – C – B – A, gesungene Phrase, Antwort als Gitarrenlauf) – gezupfte Licks – Strophe höher – Bridge (B – C – d – A); gedämpfte Achtel, wandernder Bass. 148 BPM, als einzige Zone schneller als die folgenden (2–4), weil das treibende Tempo zum Stil gehört |
| 2 | Professional Service | 1000–2000 m | Metallplatten zwischen gelb-schwarzen Warnstreifen, Kritzeleien (Zahnrad, Bug, Drucker) und Sprechblasen aus dem Ticketsystem: „Störung #1023“, „In Bearbeitung …“, „Ersatzteil bestellt“ (fertig, `professional-service.png`) | **verschwindend** (trägt nur einmal), **Förderband** (zieht zur Seite, 4.7) | Telefon-Imp, **Flieger-Imp** (reitet einen Papierflieger mit Änderungswunsch) · fliegt quer durchs Bild | Reisetempo, 130 BPM |
| 3 | Projektmanagement | 2000–3000 m | Gantt-Diagramm auf Millimeterpapier: Vorgänge von Konzept bis Go-Live als Balken mit Pfeilen, Rauten für Meilensteine, eine rot gestrichelte „Heute“-Linie (fertig, `projektmanagement.png`) | **zerbröselnd** (bricht 1 s nach Landung), **vertikal bewegt**, **Kalender** (Meeting, 3 s festsitzen, 4.8) | Flieger-Imp, **Deadline-Imp** (hält eine tickende Uhr hoch) · folgt dem Spieler langsam, 2 Treffer | Treibend, Moll, 140 BPM |
| 4 | Development | 3000–4000 m | Git-Graph auf dunklem Grund: farbige Branches (blau, rot, lila, grün) mit Commit-Kreisen, die sich in S-Kurven abspalten und wieder zusammenlaufen, gelbe Release-Tags (`v4.2.1`) und Commit-Messages (`fix: Barcode-Scanner Timeout`, `hotfix: Freitag 16:59`) (fertig, `development.png`) | **kurze** Plattformen (48 px), schneller bewegt, **Branch-Kurve** (fährt eine S-Kurve, 4.9), **Merge-Plattform** (zwei Hälften laufen zusammen, 4.10) | Deadline-Imp, **Bug-Imp** (Käferflügel und Fühler) · wirft Exceptions nach unten | Synth, 145 BPM |
| 5 | Operations | 4000–5000 m | Serverrack auf dunklem Grund: Patchpanels `PP-01` bis `PP-06`, bunte Patchkabel (cyan, rot, grün, gelb, lila, weiß, orange) in Bögen, Kabelstränge an den Rackschienen links und rechts, grüne und orange LEDs über den Ports (fertig, `operations.png`) | Mix aller Typen, **Stachelplattform** (−1 Herz bei Landung, 4.4), **RAID-Plattform** (jede Landung kostet eine Festplatte, 4.11), **Kabel-Trampolin** (wirft höher, 4.12) | Alle vier Verhaltensweisen, z. B. **Pager-Sprite** statt Telefon-Sprite | Pulsierend, 150 BPM |
| 6 | Vertrieb | 5000–6000 m | Vertriebs-Dashboard auf hellem Grund: Kachel „Umsatz 2026 (T€)“ mit steigender Kurve, gestrichelter Ziellinie und `+23 %`, „Abschlüsse pro Quartal“ als Balken Q1 bis Q4 (21, 30, 37, 54), „Umsatz nach Branche“ als Donut (Klinik-Labore, Pharma, Lebensmittel, Umwelt), „Sales-Funnel“ Leads → Termine → Angebote → Deals (fertig, `vertrieb.png`) | Mix aller Typen inkl. Stacheln, **Preisverfall** (sinkt, solange man draufsteht, 4.13), **Quartalssäule** (wächst von Q1 bis Q4, 4.14) | Alle vier Verhaltensweisen, z. B. **Quartalsziel-Sprite** statt Deadline-Sprite; dazu der **Konkurrent**, der Deals wegschnappt (4.15) | Upbeat, 155 BPM |
| 7 | Produktmanagement | 6000–7000 m | Roadmap-Wand auf Karopapier: Post-it-Cluster „Kundenwünsche“ (Etiketten größer, HPLC-Import, Mobile Scan), „Compliance“ (21 CFR Part 11, ISO 17025, Audit-Trail), „Account-Ideen“ (Anwendertreffen, Kundenportal, Schulung) und „Quick Wins“ (PDF-Befund, Favoriten, Dark Mode), dazu Sprechblasen „Roadmap Q2“, „Upgrade auf 5.3?“, „Priorität?“ (fertig, `produktmanagement.png`) | Mix aller Typen inkl. Stacheln, **„Schnell weiter“** (kostet Punkte, solange man steht, 4.16), **Scope Creep** (wird mit jedem Absprung schmaler, 4.17), **„Kommt in Q3“** (weicht einmal nach oben aus, 4.18) | Alle vier Verhaltensweisen, z. B. **Feature-Request-Sprite** statt Flieger-Sprite | Hektisch, 160 BPM |
| 8 | Chefsessel | 7000–8000 m | Chefbüro bei Nacht: der Chef im roten Ledersessel vor dem Fenster mit Skyline und Mond, Sprechblase „Und? Wo sind meine Zahlen?“, die Urkunde `ISO 17025`, der Schreibtisch mit Becher „No. 1“, Namensschild `CHEF` und dem Stapel `BUDGET 2027`, unten links der Rahmen „Mitarbeiter des Monats“, in dem der Chef selbst hängt (fertig, `chefsessel.png`) | Mix aller Typen inkl. Stacheln, **Schreibtischschublade** (fährt aus und ein, eingefahren trägt sie nicht, 4.19), **Bürodrehstuhl** (federt, dreht und wirft zur Seite, 4.20); am Ende das **Finale** (4.21) | Alle vier Verhaltensweisen, dichter; gleiche Imp-Farben wie in den vorherigen Zonen | Triumphal, 165 BPM |
| 9 | Rentenhimmel | ab 8000 m (endlos) | Wolkeninseln im hellblauen Himmel: Hängematte zwischen Palmen („Mittagsschlaf ✓“), Golfgrün mit Fahne 18 („Golf um 10?“), Angler am Teich („Beißt was?“), Kaffeetafel unter dem Sonnenschirm („Kaffee & Kuchen 15 Uhr“) (fertig, `rentenhimmel.png`) | Mix aller Typen inkl. Stacheln, **Golfgrün mit Loch** (durchfallen bringt `HOLE IN ONE +500`, 4.22), **Kreuzfahrtschiff** (lang und langsam, 4.23) | Keine Imps mehr: einziger Gegner ist der **Ehemalige Chef**, der einen mit „Nur eine kurze Frage …“ festhält (4.24) | Ruhige, helle Harfen-Arpeggien |

Die Zonen 5–8 bringen die Stachelplattformen (4.4), Operations dazu seine RAID-Plattform und sein
Kabel-Trampolin (4.11, 4.12), der Vertrieb Preisverfall, Quartalssäule und den Konkurrenten (4.13–4.15),
das Produktmanagement „Schnell weiter“, Scope Creep und „Kommt in Q3“ (4.16–4.18), der Chefsessel
Schreibtischschublade und Bürodrehstuhl (4.19, 4.20) und an seinem Ende das Finale (4.21), der
Rentenhimmel Golfgrün, Kreuzfahrtschiff und den Ehemaligen Chef (4.22–4.24). Schwerer würden sie über die
Werte in 4.2.

**Hintergründe zunächst als Platzhalter:** Die Motive in der Tabelle sind das Ziel für später. Bis die Bilder
fertig sind, ist jeder Zonenhintergrund eine einzige, flächige Farbe:

| # | Zone | Platzhalterfarbe | Gedanke dahinter |
|---|---|---|---|
| 1 | Hotline | `#bfe6f6` Himmelblau | Grundton des Hotline-Bilds, das darüber liegt |
| 2 | Professional Service | `#454951` Schiefergrau | Grundton der Metallplatten im Bild, das darüber liegt |
| 3 | Projektmanagement | `#f4f6f8` Papierweiß | Grundton des Gantt-Bilds, das darüber liegt |
| 4 | Development | `#1e1e2e` Fast-Schwarz | Dunkler Editor |
| 5 | Operations | `#111317` Rack-Schwarz | Grundton des Rack-Bilds, das darüber liegt |
| 6 | Vertrieb | `#f1f5f9` Dashboard-Grau | Grundton des Dashboard-Bilds, das darüber liegt |
| 7 | Produktmanagement | `#eef2f5` Karopapier | Grundton des Roadmap-Bilds, das darüber liegt |
| 8 | Chefsessel | `#46332a` Nussbaum | Grundton der Wandvertäfelung im Bild, das darüber liegt |
| 9 | Rentenhimmel | `#bee3fb` Himmelblau | Grundton des Rentenhimmel-Bilds, das darüber liegt |

- Die Farben stehen als Feld `background` im jeweiligen Eintrag von `ZONES`. `render.ts` füllt das Canvas
  damit (`fillRect`) statt `drawPaper` aufzurufen. Der Übergang zwischen den Zonen (siehe unten) ist dann
  einfach eine Farbinterpolation.
- Werte sind Startwerte und werden beim Festlegen der Palette („Name und Stil“) auf die nächste
  Palettenfarbe gesetzt. Beim Testen prüfen, dass Plattformen, Monster und Spieler auf jeder Farbe gut zu
  sehen sind (z. B. braune Plattformen auf dem dunklen Holz des Chefsessels).
- Später ersetzt pro Zone ein Bild die Farbe. Die Farbe bleibt als Grundton darunter und für den
  Übergang erhalten, sodass Zonen ohne fertiges Bild weiter funktionieren.

Zonenwechsel:

- An der Zonengrenze pausiert das Spiel kurz für die **Terminal-Animation** (4.6); nach der Hotline zeigt
  sie zuerst die Kundenzufriedenheit (5.5), nach Professional Service die Ticket-Bilanz (5.7), nach
  Projektmanagement die Meilensteine (5.11), nach Development die Commits (5.13), nach Operations die
  Patchkabel (5.16), nach dem Vertrieb die Deals (5.19), nach dem Produktmanagement die Roadmap-Items
  (5.23). Danach geht es am Start der neuen Zone weiter. Am Ende des Chefsessels (8000 m) kommt statt der
  Pause das Finale (4.21).
- **Der Hintergrund der neuen Zone erscheint erst nach dem Terminal:** Bis sich das Fenster schließt, bleibt
  der alte stehen, auch wenn die Grenze schon im Bild ist. Während es sich schließt (0,35 s, der Spieler
  steht dann schon am Start der neuen Zone), blenden Farbe und Bild über. Beim Spielen zeigt der
  Hintergrund immer die erreichte Zone (`state.zone`) und bleibt auch, wenn man nach einem Sturz wieder
  unter die Grenze fällt (`background.ts`). Nur im Intro ziehen die Zonen mit der Höhe vorbei und blenden
  dabei über 20 m über.
- **Ränder ohne Fundstücke und Imps:** In den untersten und obersten 50 m jeder Zone (`ZONE_EDGE`, also
  950–1050 m, 1950–2050 m, …, und die ersten 50 m der Runde) entsteht kein Power-up und kein Imp, auch
  nicht teilweise (ein Flieger samt seinem Auf und Ab). So wartet am Start einer Zone nichts direkt neben
  dem Spieler, und was zu einer Zone gehört (Sterne der Hotline, Tickets) liegt mit Abstand vor der Grenze
  und lässt sich noch in der Zone einsammeln, bevor der Zonenwechsel die Bilanz zieht. Plattformen und
  Köder entstehen dort wie überall, die Kette bleibt lückenlos.
- Erst dann: Banner in der Bildmitte für 2 s, dazu eine kurze Fanfare. Das Banner ist zweizeilig: `ZONE 2`, darunter
  `PROFESSIONAL SERVICE`. Einzeilig wäre der längste Name in der kleinsten Schriftgröße breiter als das
  Spielfeld (29 Zeichen × 16 = 464 Weltpixel bei 400 Weltpixel Breite).
- Musik blendet in der Pause aus und mit dem Banner in 2 s auf den neuen Track ein.

### 4.2 Schwierigkeit pro Zone (Startwerte zum Feintuning)

**Vorerst ausgeschaltet:** Solange `DIFFICULTY_RISES` in `zones.ts` aus ist, wird das Spiel mit der Höhe
nicht schwerer. Alle Zonen behalten die Werte vom Start der Hotline (Spalte 1: Abstände 40–90 px, 10 %
bewegte Plattformen mit 90 px/s, 6 % Federn, 4 % Imps). Was eine Zone ausmacht, bleibt ihr:
ihre Sonderplattformen mit ihrem Anteil (Zeile „Anteil Spezialplattformen“) und ihre Imp-Typen. Dazu gehören
ab Operations auch die **Stachelplattformen**, aber nur mit dem Anteil vom Start von Operations (30 % der
Köder) und in den Zonen 6–8 nicht mehr: Sie ersetzen dort einen Teil der brechenden Köder, die ohnehin da
sind, und liegen nach den Fairness-Regeln aus 4.4 nie im Weg. So gibt es Stacheln, ohne dass das Spiel
schwerer wird. Die Tests für das Ansteigen laufen nur bei eingeschaltetem Schalter; ein Test prüft den
eingefrorenen Stand (mit den Stacheln ab Operations). Eingeschaltet gilt die Tabelle:

Heute rechnet `difficulty()` eine Zahl von 0 bis 1 aus der Höhe. Künftig liefert eine Tabelle
`ZONES` pro Zone die Parameter, innerhalb der Zone wird zwischen Anfangs- und Endwert interpoliert.

| Parameter | 1 Hotline | 2 Prof. Service | 3 Projektmgmt. | 4 Development | 5 Operations | 6 Vertrieb | 7 Produktmgmt. | 8 Chefsessel | 9 Rentenhimmel (ab 8000 m) | Obergrenze (ab 9000 m) |
|---|---|---|---|---|---|---|---|---|---|---|
| Plattformabstand (px) | 40–90 | 55–110 | 70–125 | 80–135 | 90–145 | 95–155 | 100–160 | 105–165 | 108–168 | 110–170 |
| Anteil bewegte Plattformen | 10 % | 15 % | 20 % | 30 % | 35 % | 40 % | 45 % | 50 % | 55 % | 60 % |
| Tempo bewegte Plattformen (px/s) | 90 | 110 | 130 | 150 | 170 | 180 | 190 | 200 | 215 | 230 |
| Feder-Chance | 6 % | 5 % | 5 % | 4 % | 4 % | 3 % | 3 % | 3 % | 3 % | 3 % |
| Anteil Spezialplattformen | – | 20 % | 20 % | 25 % | 25 % | 30 % | 30 % | 30 % | 32,5 % | 35 % |
| Monster-Chance pro Plattform | 4 % | 6 % | 8 % | 11 % | 13 % | 15 % | 17 % | 19 % | – (keine Imps) | – (keine Imps) |
| Anteil Stachelplattformen an den Ködern | – | – | – | – | 30 % | 40 % | 50 % | 55 % | 57,5 % | 60 % |

Der Bonus hängt am Verhalten, nicht an der Zone: Wackler 50, Flieger 75, Verfolger 100, Schütze 150.

**Der Rentenhimmel ist endlos:** Von 8000 m bis 9000 m steigen die Werte linear auf die Obergrenze, danach
bleiben sie konstant. Das Spiel wird dort nicht mehr schwerer, sondern nur noch länger. So bleibt es
schaffbar, und die Highscores entscheiden sich über Ausdauer und Fehlerfreiheit.

**Offen: Tempo.** Der bisher einzige Highscore liegt bei 327 Punkten, also bei höchstens 327 m. Mit 1000 m
pro Zone kämen viele Runden nicht über die Hotline hinaus, und Zone 8 wäre kaum erreichbar. Beim Testen
klären, ob das so gewollt ist (die Zonen als Langzeitziel, das Intro zeigt sie ja trotzdem) oder ob die
Meter schneller zählen sollen, z. B. 5 px = 1 m statt 10 px.

Feste Regel, damit das Spiel immer schaffbar bleibt: Die „Kette“ aus erreichbaren Plattformen hält immer
`MAX_GAP` (170 px) ein, auch an der Obergrenze. Brechende Plattformen und Stachelplattformen bleiben
reine Köder. Verschwindende,
zerbröselnde und RAID-Plattformen (4.11) dürfen Teil der Kette sein, aber nie allein: Neben jeder steht auf derselben
Höhe eine normale Plattform als zweiter Weg. Sonst wäre die Kette nach dem Benutzen unterbrochen, und wer
darunter zurückfällt, käme trotz übriger Herzen nie wieder nach oben. Preisverfall und Quartalssäule
(4.13, 4.14) tragen immer und dürfen allein stehen; die Kette rechnet von ihrer Ruhehöhe aus, also von der
tiefsten Stellung der Quartalssäule (Q1) und von der Höhe, auf die der Preisverfall immer wieder steigt. Golfgrün
und Kreuzfahrtschiff (4.22, 4.23) tragen immer und dürfen ebenfalls allein stehen: Neben dem Loch bleibt
auf dem Grün ein Stück, das breiter ist als eine normale Plattform, und das Schiff ist gut doppelt so breit. Die bestehenden
Erreichbarkeits-Tests in `engine.test.ts` werden pro Zone und an der Obergrenze ausgeführt, einer davon
ohne die verschwindenden, zerbröselnden und RAID-Plattformen.

Die Plattformen des Produktmanagements halten die Regel ebenso: „Schnell weiter“ (4.16) trägt immer und
darf allein stehen, sie kostet nur Punkte. Scope Creep (4.17) wird verbraucht und steht deshalb wie die
verschwindende nie allein. „Kommt in Q3“ (4.18) weicht höchstens 60 px nach oben aus; die Kette rechnet von
ihrer Höhe davor, und bis zur ausgewichenen Höhe reicht ein Sprung (eingefroren höchstens 90 + 60 px, auch
an der Obergrenze 170 + 60 = 230 px, ein Sprung schafft 235 px). Post-its (5.26) gehören nie zur Kette.

### 4.3 Monster: Imps

Alle Monster sind **Imps**: kleine Fabelwesen, eine Art Kobold mit Hörnchen, spitzen Ohren und dünnem
Schwanz. Es gibt verschiedene Imps, je nach Zone und Verhalten (Tabelle in 4.1). Eines haben alle gemeinsam:
**Jeder Imp trägt dasselbe T-Shirt mit dem IMP-Logo auf der Brust.**

Aussehen:

- **Was sich unterscheidet:** Körperfarbe, Gesicht und Requisite. Die Requisite zeigt die Zone (Hörer,
  Papierflieger, Uhr, Pager …), die Form zeigt das Verhalten. Flieger haben z. B. Flügel oder sitzen auf
  etwas, Schützen werfen mit etwas.
- **Was gleich bleibt:** das T-Shirt. Es ist bei allen Imps weiß (`#ffffff`, beim Festlegen der Palette die
  hellste Palettenfarbe), damit das Logo auf jedem Imp und jedem Hintergrund gut zu erkennen ist. Requisiten
  verdecken die Brust nicht, und Imps schauen immer nach vorn.
- **Abgrenzung zur Spielfigur:** Auch die Spielfigur trägt ein T-Shirt (2.4), aber ohne Logo, und sie hat
  Tentakel statt Hörnern und Schwanz. So verwechselt man sie auch bei weißem Spieler-T-Shirt nicht mit
  einem Imp.

Umsetzung des Logos:

- Quelle ist die vorhandene Datei `frontend/public/imp-logo.png` (600 × 270), die `Logo.tsx` schon
  verwendet. Es gibt sie nur einmal. Ändert sich das Logo, tragen alle Imps automatisch das neue.
- Das Logo ist nicht in die Imp-Sprites eingezeichnet, sondern eine eigene Ebene. Für jede Pose eines
  Imp-Sprites legt die Sprite-Tabelle einen Ankerpunkt und eine Breite für die Brust fest (etwa 16
  Weltpixel). `drawMonster` zeichnet erst den Imp, dann das Logo an diesem Punkt. Das ist dasselbe Prinzip
  wie bei Hut und Brille der Spielfigur (2.4).
- Das Logo wird wie die Sprites einmal pro Canvas-Größe in Zielauflösung vorberechnet, mit
  `imageSmoothingQuality = 'high'`, damit es beim starken Verkleinern sauber bleibt.
- Ist das Logo in dieser Größe nicht mehr lesbar, bekommt es eine vereinfachte Fassung nur für das Shirt
  (`public/sprites/imp-logo-shirt.svg`, z. B. nur der Schriftzug). Das wird beim ersten Sprite geprüft.
- **Platzhalter**, bis die Imp-Sprites fertig sind: die heutige Blob-Form in einer Farbe je Verhalten, mit
  einem weißen Rechteck als T-Shirt und dem echten Logo darauf. Das Logo ist so von Anfang an zu sehen.

Modell:

`Monster` bekommt die Felder `kind` für das Verhalten (`'wobbler' | 'flyer' | 'chaser' | 'shooter'`),
`skin` für das Aussehen und `hp`. Das Verhalten bestimmt Bewegungsfunktion, Größe und Bonus. Das Aussehen
hängt von der Zone ab, in der das Monster erzeugt wird (Eintrag in `ZONES`). Damit brauchen die Zonen 5–8
nur neue Sprites und keinen neuen Code. Schüsse ziehen 1 HP ab, ein Sprung von oben tötet immer, das ist
die Arcade-Belohnung für Mut. Imps mit mehr als 1 HP zeigen ihre Treffer als Punkte über dem Kopf (rot =
hält noch einen Schuss aus, grau = schon getroffen). Überleben sie einen Schuss, flackern sie 0,3 s weiß
und wackeln (`Monster.flash`); danach raucht es aus ihrem Kopf, bis sie fallen. So sieht man, dass noch
ein Schuss nötig ist. Die Geschosse des Schützen (im Development der Bug-Imp mit seinen Exceptions)
werden als eigene Liste `enemyBullets` geführt.

### 4.4 Stachelplattformen

Ab Zone 5 (Operations) gibt es Plattformen mit Stacheln auf der Oberseite. Wer darauf landet, verliert ein
Herz. Sie machen die schweren Zonen gefährlicher, ohne neue Monster zu brauchen. Auch bei eingefrorener
Schwierigkeit (4.2) gibt es sie, mit 30 % der Köder wie am Start von Operations (bezogen auf die übliche
Köderchance von 25 %): gemessen im Schnitt etwa 3 Stachelplattformen pro Durchgang durch Operations (0 bis
8, über 400 Seeds). Operations hat mehr Köder (5.9), aber nur mehr braune: Die Stacheln bleiben pro
Kettenschritt gleich häufig (3,1 mit der üblichen Köderchance, 3,3 mit der von Operations).

- **Typ:** `PlatformKind` bekommt `'spiked'`. Stachelplattformen bewegen sich nicht und haben keine Feder.
- **Landung von oben:** −1 Herz wie bei Monsterkontakt (3.1), Sound „Pieks“; eine USV (5.18) fängt das ab. Der Spieler springt normal ab
  (`JUMP_VELOCITY`), bleibt also nicht auf den Stacheln hängen, und ist 2 s unverwundbar. Landet er in
  dieser Zeit erneut auf Stacheln, ist das ein normaler Sprung ohne Schaden.
- **Von unten und von der Seite** sind sie harmlos. Man springt hindurch wie bei jeder Plattform.
- **Erzeugung:** Sie ersetzen einen Teil der heutigen Köder-Plattformen zwischen zwei Kettenplattformen
  (heute nur brechend, `generatePlatforms`). Der Anteil steht in `ZONES` (4.2), der Rest bleibt brechend.
- **Fairness:** Eine Stachelplattform überlappt horizontal nie mit ihren beiden Nachbarn aus der
  Kette, dazwischen bleiben seitlich mindestens `PLAYER_WIDTH` frei. Sonst landet ein Spieler, der auf der
  Kettenplattform darunter auf und ab hüpft, zwangsläufig auf den Stacheln. Ist einer der beiden Nachbarn
  eine bewegte Plattform, entsteht an dieser Stelle keine Stachelplattform, sondern eine brechende.
- **Ausnahmen:** keine Stachelplattformen im Fallschirm-Bereich (3.3) und während des Raketenrucksacks
  keine Kollision (5.4).
- **Platzhalter**, bis das Sprite fertig ist: dunkelgraue Plattform (`#4a4a4a`) mit einer Reihe roter
  Dreiecke (`#e63946`, 6 px hoch) auf der Oberseite. Die Stacheln zählen nicht zur Trefferbox, geprüft
  wird wie bei jeder Plattform die Oberkante.
- **Tests:** Landung auf Stacheln kostet ein Herz und löst einen Sprung aus, unverwundbar kostet sie nichts,
  von unten passiert nichts. Für die Zonen 5–8 (auch beim eingefrorenen Stand): keine Stachelplattform in
  der Kette und keine horizontale Überlappung mit ihren Kettennachbarn; vor Operations keine.

### 4.5 „Bitte warten“-Wolke (Hotline)

Eine Plattform nur für die Hotline: eine Wolke, die wie eine Telefon-Warteschleife immer wieder einfriert.

- **Typ:** `PlatformKind` bekommt `'cloud'`.
- **Takt:** Sie trägt `CLOUD_CARRY = 3 s` lang wie eine normale Plattform und friert dann für
  `CLOUD_FROZEN = 2 s` ein. In dieser Zeit trägt sie nichts: Wer auf ihr landet, fällt durch, wer auf ihr
  steht, fällt herunter. Danach trägt sie wieder. Jede Wolke hat ihren eigenen Versatz im Takt (aus dem
  Seed), damit nicht alle gleichzeitig einfrieren.
- **Erzeugung:** Sie ist eine Sonderplattform der Kette (`specials: ['cloud']` der Hotline, Anteil 15 %
  der Kettenschritte), also Teil des garantierten Wegs nach oben, und steht dort allein, ohne
  Ausweichplattform. Das ist fair, weil sie nach höchstens 2 s wieder trägt: Wer unter einer gefrorenen
  Wolke wartet, kommt hinauf. Damit das immer geht, liegt unter einer Wolke nie eine zweite (die nächste
  Stufe darunter trägt also immer), und in den ersten 50 m gibt es noch keine. `supports` zählt sie mit.
  Fällt man durch, landet man auf der Kette darunter oder schwebt im schlimmsten Fall am Fallschirm zurück.
  Die Köder der Hotline brechen nur noch.
- **Darstellung:** weiße Wolke mit dunkler Kontur, damit sie sich von den Wolken im Hintergrund abhebt
  (`platform-cloud.svg`). In den letzten 0,6 s vor dem Einfrieren wackelt und flackert sie. Gefroren ist sie
  grau, gestrichelt und halb durchsichtig (`platform-cloud-frozen.svg`), darüber steht `BITTE WARTEN`, und
  ein Ladekreis füllt sich, bis sie wieder trägt.
- **Tests:** Sie trägt, friert nach 3 s ein (der Spieler fällt durch, auch bei einer Landung) und trägt 2 s
  später wieder. Wer darunter wartet, kommt danach hinauf. Sie kommt nur in der Hotline vor, ab 50 m, ist
  Teil der kletterbaren Kette und liegt nie direkt über einer anderen Wolke.

### 4.6 Zonenwechsel: Pause mit Terminal

Erreicht der Spieler zum ersten Mal eine neue Zone, hält das Spiel kurz an (`phase: 'zoneChange'`,
`zoneChange.ts`). Die Welt steht still, auch ihre Uhr; Eingaben zählen nicht, nur Überspringen. Bei 8000 m,
am Ende des Chefsessels, kommt statt dieser Pause das Finale (4.21).

1. **Abdunkeln** (0,3 s): Das Bild wird zu 60 % dunkel, die Musik blendet aus.
2. **Nur nach der Hotline: Kundenzufriedenheit** (3 s): `HOTLINE GESCHAFFT!`, darunter groß die Bewertung
   (`4,3/5`), `KUNDENZUFRIEDENHEIT`, fünf Sterne und `12 / 15 STERNE`, Sound „Bewertung“ (siehe 5.5). **Nur
   nach Professional Service: Ticket-Bilanz** (3,5 s): `PROFESSIONAL SERVICE` / `GESCHAFFT!`, `24 / 30`
   (behobene von allen Tickets) zählt groß hoch, darunter `STÖRUNGEN BEHOBEN!` und der Ampelbalken (siehe 5.7), Sound
   „Bericht“. **Nur nach Projektmanagement: Meilensteine** (3,5 s): `PROJEKTMANAGEMENT` / `GESCHAFFT!`,
   `7 / 10` zählt hoch, darunter `MEILENSTEINE ERREICHT` und der Projektfortschritt als Balken, der sich
   füllt (siehe 5.11, Sound „Bericht“); mit allen zehn danach `PROJEKT ABGESCHLOSSEN!` in Gold (Sound
   „Projekt abgeschlossen“). **Nur nach Development: Commits** (3,5 s): `DEVELOPMENT` / `GESCHAFFT!`,
   `23 / 30` zählt hoch, darunter `COMMITS GEMERGT` und ein Git-Graph, der sich zeichnet (siehe 5.13,
   Sound „Bericht“); mit allen fünf Release-Tags danach `RELEASE AUSGELIEFERT!` in Gold (Sound „Release“).
   **Nur nach Operations: Patchkabel** (3,5 s): `OPERATIONS` / `GESCHAFFT!`, `27 / 30` zählt hoch, darunter
   `PORTS GEPATCHT` und das Patchpanel `PP-07` mit Kupfer-Ports und Uplink-Block, dessen Ports sich füllen
   (siehe 5.16, Sound „Bericht“); mit allen fünf Uplinks danach `SLA ERFÜLLT!` in Gold (Sound „SLA“).
   **Nur nach dem Vertrieb: Deals** (3,5 s): `VERTRIEB` / `GESCHAFFT!`, `27 / 30` zählt hoch, darunter
   `ABGESCHLOSSENE DEALS` und der Sales-Funnel aus dem Hintergrund, durch den die Deals bis in die Stufe
   `DEALS` fallen (siehe 5.19, Sound „Bericht“); mit allen fünf Großaufträgen danach `QUOTE ERFÜLLT!` in
   Gold (Sound „Quote“).
   **Nur nach dem Produktmanagement: Roadmap** (3,5 s): `PRODUKTMANAGEMENT` / `GESCHAFFT!`, `24 / 30`
   zählt hoch, darunter `UMGESETZTE ROADMAP-ITEMS` und ein Kanban-Board, auf dem die Post-its von
   `BACKLOG` über `IN ARBEIT` nach `DONE` wandern (siehe 5.23, Sound „Bericht“); mit allen fünf
   Kundenzusagen danach `ZUSAGEN GEHALTEN!` in Gold (Sound „Zusagen gehalten“).
   Ohne ein Sammelstück, an dem man vorbeigekommen ist, entfällt die Stufe. Jede gezeigte Bilanz kommt
   außerdem in `state.reports`, für den Rückblick des Finales (4.21).
3. **Terminal öffnet sich** (0,35 s): ein dunkles Fenster mit Titelleiste (drei Punkte, Titel
   `<name>@jump:~`) wächst aus der Bildmitte.
4. **Tippen:** nach dem Prompt `<name>@jump:~>` erscheint Zeichen für Zeichen `jump <zone>`, z. B.
   `jump professional-service` (Zonenname klein, Wörter mit Bindestrich). Der Name ist der Spielername,
   Leerzeichen darin werden zu Bindestrichen. Jede Taste macht ein Tastaturklicken (Ereignis
   `terminalKey`), die Abstände schwanken leicht wie beim echten Tippen. Prompt grün und blau, Befehl weiß,
   Blockcursor, zu lange Zeilen brechen um.
5. **Enter** (eigener, schwererer Klick), der Cursor springt in die nächste Zeile. **Nur vor dem
   Rentenhimmel** gibt das Terminal danach in Gelb aus: `Achtung: Ab hier geht es endlos weiter – keiner
   weiß, wie lange du noch lebst.`, an Wortgrenzen umgebrochen; das Fenster bleibt dafür 2,5 s länger
   offen. Ein Cheat-Sprung (Taste 9) zeigt kein Terminal und damit auch den Hinweis nicht.
6. **Fenster schließt sich** (0,35 s), das Bild wird wieder hell, und erst jetzt blendet der Hintergrund auf
   die neue Zone über (4.1). In diesem Moment steht der Spieler am
   **Start der Zone**: auf einer normalen Plattform genau auf der Zonengrenze (1000 m, 2000 m, …), 60 px
   über dem unteren Bildrand wie beim Rundenstart, 1 s unverwundbar. Die Plattform sucht sich einen freien
   Platz (nichts direkt daneben, keine Stacheln darüber). Die Kette läuft ohne Lücke über die Grenze, ihre
   nächste Stufe ist also erreichbar. Mit Raketenrucksack fliegt er von dort weiter, ebenso im Cheat-Modus.
7. Danach Zonenbanner, Fanfare und Musik der neuen Zone (Ereignis `zoneEnter`).

Ohne Bilanz dauert die Pause etwa 3–4 s, nach der Hotline, Professional Service, Projektmanagement, Development, Operations, dem Vertrieb und dem Produktmanagement etwa 6–7 s. **Leertaste** oder **Enter**
überspringen sie (erst nach 0,5 s, damit ein Sprung an der Grenze nicht aus Versehen überspringt) und gehen
direkt zum Schließen des Fensters; übersprungene Tasten klicken nicht.

**Tests:** Pause bei jeder neuen Zone, die Welt steht still; ein Klick pro Zeichen und ein Enter; danach
steht der Spieler bei genau `zone · 1000 m` auf einer freien Plattform, von der die Kette erreichbar ist;
Überspringen erst nach der Wartezeit.

### 4.7 Förderband (Professional Service)

Eine Plattform nur für Professional Service: ein Förderband im Look der Warnstreifen aus dem Hintergrund.

- **Typ:** `PlatformKind` bekommt `'conveyor'`, `Platform` das Feld `belt` (px/s, + nach rechts, − nach
  links, sonst 0). Die Richtung kommt pro Band aus dem Seed.
- **Wirkung:** Das Band selbst bleibt stehen, es zieht den Spieler, der darauf **steht**, mit
  `CONVEYOR_SPEED = 120 px/s` zur Seite (wie eine bewegte Plattform ihn mitnimmt). Mit `CONVEYOR_WIDTH =
  90 px` ist es länger als eine normale Plattform (68 px), damit Zeit zum Reagieren bleibt. Am Ende fällt er
  herunter, wenn er nicht vorher abspringt. Dagegen anlaufen geht (320 px/s). Wer mit gedrückter
  Sprungtaste gleich weiterspringt, merkt davon nichts.
- **Erzeugung:** eine Sonderplattform der Kette (`specials: ['vanishing', 'conveyor']`, der Anteil der
  Sonderplattformen in Zone 2 steigt dafür von 15 % auf 20 %), also Teil des Wegs nach oben, und darf
  allein stehen, weil es immer trägt. Etwa 4–16 pro Zone (im Schnitt 10), ebenso viele verschwindende.
- **Darstellung:** schwarzes Band zwischen zwei grauen Rollen, darunter gelb-schwarze Warnstreifen
  (`platform-conveyor.svg`, 90 × 14). Weiße Pfeile mit Schaft (11 px lang, alle 22 px) zeigen die Richtung
  und laufen genau so schnell, wie das Band den Spieler mitnimmt, ob jemand darauf steht oder nicht. Dicht
  gesetzte kleine Pfeile (alle 9 px) wirkten bei gleichem Tempo hektisch und schneller als die Figur.
- **Tests:** Es trägt den stehenden Spieler in seine Richtung, bis er am Ende herunterfällt; dagegen laufen
  geht. Nur in Professional Service, 90 px lang, beide Richtungen kommen vor, die Kette bleibt kletterbar.

### 4.8 Kalender: Meeting (Projektmanagement)

Eine Plattform nur für Projektmanagement: ein Kalenderblatt. Wer darauf landet, hat ein **Meeting**.

- **Typ:** `PlatformKind` bekommt `'calendar'`. Wie das Förderband (4.7) ist es eine Sonderplattform der
  Kette (`specials: ['vanishing', 'crumbling', 'vertical', 'calendar', 'calendar']`), also Teil des Wegs nach
  oben; es trägt immer. Doppelt in der Liste, damit es doppelt so oft kommt wie die anderen: etwa 1–18 pro
  Zone, im Schnitt 8 (95 % der Seeds mindestens 4).
- **Wirkung:** Bei jeder Landung `MEETING_DURATION = 3 s` festsitzen (`state.meeting`): Die Figur steht
  still, Laufen und Springen gehen nicht, auch nicht mit gedrückter Sprungtaste. Danach geht es normal
  weiter; wer die Sprungtaste hält, springt sofort ab. Jede neue Landung ist ein neues Meeting. Was die
  Figur vom Kalender holt (Treffer eines Imps, Rückruf, Zonenwechsel), beendet es sofort; Schießen geht.
- **Darstellung:** weißes Kalenderblatt mit rotem Kopf, grauem Raster, einem violetten Termin und zwei
  Ringen der Bindung (`platform-calendar.svg`, 68 × 18). Während des Meetings steht über der Figur eine
  **Sprechblase** „OH GOTT, SCHON WIEDER EIN MEETING!“, im Bild gehalten, mit Zipfel zur Figur; ein
  violetter Balken darin zeigt die Restzeit. Steht der Teamkollege (5.12) daneben, rückt sie über sein
  Namensschild.
- **Ereignisse und Sound:** `{ type: 'meeting' }` bei der Landung: Kalender-Erinnerung „Ding-Dong“ und ein
  Seufzer. `{ type: 'meetingEnd' }` am Ende: kurzes „Pling“.
- **Tests:** 3 s kein Sprung und kein Schritt, dann `meetingEnd` und der Sprung; jede Landung ein neues
  Meeting; ein Treffer beendet es; nur in Projektmanagement, die Kette bleibt kletterbar.

### 4.9 Branch-Kurve (Development)

Eine Plattform nur für Development: Sie fährt wie ein Branch im Hintergrundbild in einer S-Kurve von einer
Spur zur anderen und wieder zurück.

- **Typ:** `PlatformKind` bekommt `'branch'`, `Platform` das Feld `branch = { fromX, toX, rise, color }`:
  die beiden Spuren (linke Kante der Plattform), um wie viel px die zweite Spur höher liegt, und die
  Branch-Farbe. `phase` ist wie bei der Wolke die Stelle im Takt (s); die Lage ist eine Funktion der Zeit
  (`branchPoint`, `platformAt`).
- **Takt:** Sie wartet `BRANCH_HOLD = 1,2 s` an einem **Commit-Knoten**, fährt in `BRANCH_TRAVEL = 1,4 s`
  auf ihrer Kurve zum anderen Knoten, wartet dort und fährt zurück; ein Takt dauert 5,2 s. Die Spuren liegen
  `BRANCH_SHIFT = 100–160 px` auseinander, der zweite Knoten `BRANCH_RISE = 36 px` höher. Abstand, Richtung
  (nach links oder rechts) und Versatz im Takt kommen aus dem Seed, damit nicht alle gleichzeitig fahren.
- **Die Kurve:** Unterwegs steigt sie gleichmäßig, seitlich fährt sie sanft an und bremst sanft
  (`smoothstep`). So entsteht dieselbe S-Kurve wie im Bild: senkrecht aus dem Knoten heraus, in der Mitte
  schräg, senkrecht in den anderen hinein. Am schnellsten ist sie in der Mitte, bei 160 px Weg mit etwa
  170 px/s (die kurzen bewegten Plattformen fahren beim eingefrorenen Stand 117 px/s, 4.2). Beide Spuren
  liegen ganz im Bild, sie fährt nicht um den Rand herum.
- **Mitnehmen:** Wer auf ihr steht, fährt mit, seitlich wie auf einer bewegten Plattform (`dx`) und in der
  Höhe wie auf der vertikalen. Wer mit gedrückter Sprungtaste gleich weiterspringt, merkt davon kaum etwas.
- **Erzeugung:** eine Sonderplattform der Kette nur für Development, wie Förderband und Kalender in ihren
  Zonen. Development bekommt dafür statt `ALL_SPECIALS` die Liste `['vanishing', 'crumbling', 'vertical',
  'short', 'branch', 'branch', 'merge', 'merge']`: Branch-Kurve und Merge-Plattform (4.10) stehen doppelt
  darin und kommen damit bei 25 % Sonderplattformen je in gut 6 % der Kettenschritte, etwas seltener als
  der Kalender (8 %). Gemessen: Branch-Kurven in 5,9 %, Merge-Plattformen in 6,1 % der Kettenschritte
  (über 5600 Schritte); pro Zone im Schnitt 9,5 Branch-Kurven (2 bis 21) und 10,1 Merge-Plattformen (3 bis
  19, über 100 Seeds). Sie trägt immer und darf deshalb allein stehen. Der Abstand von der Stufe darunter wird um
  `BRANCH_RISE` kleiner, damit auch der obere Knoten erreichbar ist (wie bei der vertikalen Plattform um
  ihre Amplitude); die nächste Stufe misst von ihrem unteren Knoten (`lowestPoint`). Wie jede bewegte
  Plattform trägt sie keine Feder und kein Power-up.
- **Darstellung:** Hinter der Plattform liegt ihre Bahn als Linie in ihrer Branch-Farbe (rot, lila oder
  grün aus dem Seed; Blau bleibt `main` vorbehalten, wie im Bild), an beiden Enden ein Commit-Kreis als
  Knoten. Die Linie ist 4 px breit, voll deckend und dunkel umrandet, damit man sie nicht für eine Linie des
  Hintergrunds hält; im Spiel geprüft, sie hebt sich davon ab. Die Plattform ist eine Pille in der
  Branch-Farbe mit dunkler Kante und einem weißen Commit-Kreis in der Mitte (`platform-branch-red.svg`,
  `-violet`, `-green`, 68 × 14); dunkel wie der Editor ginge sie auf dem dunklen Bild unter. 0,3 s bevor sie
  losfährt, leuchtet der Zielknoten weiß auf.
- **Sound:** keiner. Die Linie zeigt, wohin sie fährt.
- **Teamkollege und Claude Code (5.12, 5.15):** Ihre Sprungplanung rechnet mit der Stelle, an der die
  Plattform bei der Landung ist. Dafür liefert die Engine für jeden bewegten Typ die Lage zu einer späteren
  Zeit (`platformAt(platform, t)`): bewegt, vertikal, Branch-Kurve, Merge-Plattform.
- **Tests:** wartet am Knoten, fährt in 1,4 s zum anderen und wieder zurück, die Bahn bleibt im Bild; nimmt
  den stehenden Spieler seitlich und in der Höhe mit; nur in Development; beide Knoten sind von der Stufe
  darunter erreichbar, die Kette bleibt kletterbar; `platformAt` sagt die Lage richtig voraus.

### 4.10 Merge-Plattform (Development)

Die zweite Plattform nur für Development: zwei Hälften in zwei Branch-Farben, die auseinanderlaufen und wieder
zusammenfinden, ein Merge.

- **Typ:** `PlatformKind` bekommt `'merge'`. Eine Merge-Plattform sind zwei Plattformen, die linke und die
  rechte Hälfte, je `MERGE_HALF = 60 px` breit, mit dem Feld `merge = { centre, side, partner, color,
  paid }`: die gemeinsame Mitte, die Seite (−1 links, +1 rechts), die andere Hälfte, die Branch-Farbe der
  linken und ob der Bonus schon gezahlt ist. Für die Kollision ist jede Hälfte eine eigene Plattform.
- **Takt:** Zusammen bleiben sie `MERGE_HOLD = 1 s` stehen. Dann laufen sie in `MERGE_MOVE = 1,2 s` sanft
  auseinander, bis zwischen ihnen `MERGE_SPREAD = 110 px` frei sind, warten dort `MERGE_APART = 0,6 s` und
  laufen in 1,2 s wieder zusammen; ein Takt dauert 4 s, der Versatz kommt aus dem Seed. Jede Hälfte fährt
  dabei 55 px, am schnellsten mit etwa 70 px/s.
- **Trägt immer:** Beide Hälften tragen in jeder Lage und nehmen den Stehenden mit (`dx`). Zusammen sind sie
  120 px breit, fast doppelt so breit wie eine normale Plattform (68 px); auseinander sind es zwei Ziele,
  jedes fast so breit wie eine normale Plattform. Wer den richtigen Moment abpasst, landet leichter. (Erst
  waren es 40 px je Hälfte; das war im Spiel zu kurz.)
- **Merge-Bonus:** Steht der Spieler auf einer Hälfte, wenn beide zusammenstoßen, gibt es
  `MERGE_BONUS = +25` mit Popup `MERGED +25`, einmal pro Merge-Plattform. Warten kostet Zeit, bringt aber
  Punkte; ob es sich lohnt, entscheidet der Spieler.
- **Erzeugung:** eine Sonderplattform der Kette (Liste und Anteil in 4.9). Beide Hälften liegen auf
  derselben Höhe und bilden zusammen eine Stufe, wie eine einmalige Plattform mit ihrem zweiten Weg; weil
  beide immer tragen, braucht sie keinen. Die Mitte liegt so, dass auch auseinander beide ganz im Bild sind
  (zusammen 230 px, Mitte also zwischen 115 und 285 px). Keine Feder, kein Power-up.
- **Darstellung:** links eine Branch-Farbe (rot, lila oder grün aus dem Seed), rechts Blau wie `main`.
  Jede Hälfte hat an ihrem inneren Ende einen halben Commit-Kreis; zusammen ergeben sie einen ganzen, den
  Merge-Commit (`platform-merge-left-red.svg`, `-violet`, `-green`, `platform-merge-right.svg`, je 60 × 14).
  Stoßen sie zusammen, blitzt der Kreis weiß auf, und klein steigt `MERGED` auf. Auseinander zeigt eine
  dünne gestrichelte Linie zwischen den Hälften, wo sie wieder zusammenkommen.
- **Ereignisse und Sound:** `{ type: 'merged', x, y, points }` nur beim Bonus: „Klick-Klack“ zweier
  einrastender Teile und ein heller Ton. Ohne Spieler darauf stoßen sie lautlos zusammen, sonst klänge es bei
  mehreren im Bild ständig. Der Teamkollege bekommt den Bonus nicht, der Spieler unter Claude Code (5.15)
  schon.
- **Tests:** zusammen, auseinander, wieder zusammen im Takt; beide Hälften tragen in jeder Lage und nehmen
  den Spieler mit; der Bonus kommt genau einmal pro Merge-Plattform und nur, wenn der Spieler beim
  Zusammenstoßen darauf steht; auseinander ganz im Bild; nur in Development; die Kette bleibt kletterbar.

### 4.11 RAID-Plattform (Operations)

Eine Plattform nur für Operations: drei Festplatten nebeneinander, ein RAID. Es hält einiges aus, aber jede
Landung kostet eine Platte.

- **Typ:** `PlatformKind` bekommt `'raid'`, `Platform` das Feld `raid = { left, from, to, critical, failed }`:
  die linke Kante der ersten Platte, die noch vorhandenen Platten von `from` bis `to` (0 bis 3), ob die
  letzte kritisch ist, und die ausgefallenen (welche, wann). `RAID_DISKS = 3` Platten zu je
  `RAID_DISK = 30 px`, zusammen 90 px.
- **Jede Landung kostet eine Platte:** Landet jemand (Spieler oder Teamkollege), fällt die Platte aus, die
  am weitesten von der Mitte seiner Füße entfernt ist, also immer eine am Rand. Die Plattform wird um 30 px
  schmaler, die Platte fällt drehend heraus und verblasst (Ereignis `diskFail`). Wer auf der linken Seite
  landet, verliert die rechte Platte und steht weiter sicher.
- **Die letzte Platte** trägt die Landung noch, wird aber **kritisch** (rote LED blinkt). Springt man von ihr
  ab, fällt sie wie eine gebrochene Plattform (`diskFail`). Wer stehen bleibt, steht sicher; auf und ab
  hüpfen (Sprungtaste halten) verbraucht sie dagegen schnell. Eine RAID-Plattform trägt so drei Landungen.
- **Werkzeugkoffer (5.9):** Mit laufendem Koffer fällt keine Platte aus. Fehlen welche, setzt die Landung
  neue ein (Hot Swap): alle drei Platten wieder da, nicht mehr kritisch, `REPAIR_BONUS = +25` mit Popup
  `REBUILD +25` (Ereignis `rebuild`). Eine beschädigte RAID-Plattform hat dann wie eine brechende den gelben
  Rahmen „reparierbar“.
- **Erzeugung:** eine Sonderplattform der Kette nur für Operations. Operations bekommt dafür statt
  `ALL_SPECIALS` die Liste `['vanishing', 'crumbling', 'vertical', 'short', 'trampoline', 'trampoline',
  'raid', 'raid']`: RAID-Plattform und Kabel-Trampolin (4.12) stehen doppelt darin, wie Branch-Kurve und
  Merge-Plattform in Development. Gemessen: pro Durchgang durch Operations im Schnitt 10,1
  RAID-Plattformen (3 bis 17, über 100 Seeds). Weil sie verbraucht wird, steht sie **nie allein**: Wie
  neben einer verschwindenden steht auf derselben Höhe eine normale Plattform als zweiter Weg (4.2). Sie
  bewegt sich nicht und trägt keine Feder und kein Power-up.
- **Darstellung:** gezeichnet (`render.ts`), kein Sprite, damit sie mit jeder Platte schmaler werden kann:
  je Platte ein hellgrauer Einschub mit dunkler Kontur, ein schwarzer Laufwerksschacht mit Lüftungsschlitzen
  und eine Aktivitäts-LED, die grün flackert, jede in ihrem Rhythmus. Hell, damit sie sich vom fast
  schwarzen Rack abhebt.
- **Teamkollege und Claude Code (5.12, 5.15):** Sie lösen sie aus wie der Spieler. Für ein Power-up direkt
  über ihnen springen sie von einer RAID-Plattform nicht senkrecht hoch und zurück (wie von einer
  verschwindenden): Jede Rücklandung kostete eine Platte.
- **Sound:** Platte fällt aus: „Klonk“ und ein Ton, der wie eine anhaltende Festplatte nach unten läuft.
  Rebuild: Einschub-Klick, die Platte läuft hoch, zwei helle Töne („synchron“).
- **Tests:** Jede Landung kostet die Platte am anderen Rand, die Plattform wird schmaler; die letzte trägt,
  wird kritisch und fällt beim Absprung; mit Koffer kommt keine Platte weg, eine beschädigte wird bei der
  Landung wieder ganz (+25, einmal); nur in Operations; nie ohne zweiten Weg, die Kette bleibt ohne sie
  kletterbar.

### 4.12 Kabel-Trampolin (Operations)

Die zweite Plattform nur für Operations: ein Patchkabel, zwischen zwei Steckern gespannt. Es gibt unter den
Füßen nach und wirft höher.

- **Typ:** `PlatformKind` bekommt `'trampoline'`, `Platform` das Feld `cable = { color, twang }`: die
  Kabelfarbe (eine der Kabelfarben des Hintergrunds aus dem Seed) und wann zuletzt jemand gelandet oder
  abgesprungen ist (für das Schwingen). `TRAMPOLINE_WIDTH = 104 px`, breiter als eine normale Plattform.
- **Wirft höher:** Wer von ihm abspringt (aus dem Stand oder mit gehaltener Sprungtaste gleich bei der
  Landung), springt mit `TRAMPOLINE_VELOCITY = 1150` statt `JUMP_VELOCITY = 920`: etwa 367 px hoch statt
  235 px, gut anderthalbmal so hoch, aber weniger als die Feder (625 px). Anders als die Feder wirft es nicht
  von selbst: Man kann darauf stehen und den Absprung abpassen. Ereignis `trampoline` statt `jump`.
- **Erzeugung:** eine Sonderplattform der Kette (Liste und Anteil in 4.11), gemessen im Schnitt 9,7 pro
  Durchgang durch Operations (4 bis 17, über 100 Seeds). Es trägt immer und darf deshalb allein stehen.
  Es bewegt sich nicht und trägt keine Feder und kein Power-up. Für die Kette rechnet es wie eine normale
  Plattform (der höhere Sprung ist ein Bonus, kein Muss).
- **Darstellung:** gezeichnet (`render.ts`): links und rechts ein Stecker in der Kabelfarbe mit hellen
  Kontakten und grüner Link-LED, dazwischen das Kabel (4 px, dunkel umrandet, mit Glanzlinie), das leicht
  durchhängt. Wo jemand steht, hängt es etwas tiefer durch; nach einer Landung oder einem Absprung schwingt
  es gedämpft nach (`swing` 7 px, in etwa 0,6 s ausgeklungen).
- **Teamkollege und Claude Code (5.12, 5.15):** Sie springen von ihm ebenfalls höher (der Teamkollege nie
  höher als bis unter das Score-Overlay); Claude Code plant den Sprung mit dieser Geschwindigkeit.
- **Sound:** „Twang“: ein gezupfter Ton, der nach oben zieht, beim Absprung.
- **Tests:** trägt; Absprung aus dem Stand und mit gehaltener Taste mit `TRAMPOLINE_VELOCITY`, gut
  anderthalbmal so hoch wie ein normaler Sprung, Ereignis `trampoline`; die Landung lässt es schwingen; nur
  in Operations.

### 4.13 Preisverfall (Vertrieb)

Eine Plattform nur für den Vertrieb, das Gegenstück zur Umsatzkurve (5.21): eine Kachel mit fallender
Kurve. Wer darauf steht, drückt den Preis.

- **Typ:** `PlatformKind` bekommt `'slump'`. Ihre Ruhehöhe steht in `baseY`, wie bei der vertikal bewegten
  Plattform die Mitte.
- **Sinkt:** Solange jemand darauf steht (Spieler oder Teamkollege), sinkt sie mit `SLUMP_SPEED = 45 px/s`,
  höchstens `SLUMP_DEPTH = 150 px` unter ihre Ruhehöhe, und wer darauf steht, sinkt mit. **Nie aus dem
  Bild:** Sie hält 10 px über dem unteren Bildrand an, wer darauf steht, bleibt sichtbar und fällt nicht
  heraus. Ereignis `slump` bei jeder Landung.
- **Erholt sich:** Steht niemand darauf, steigt sie mit `SLUMP_RISE = 30 px/s` zurück auf ihre Ruhehöhe (aus
  der vollen Tiefe in 5 s).
- **Fair:** Die Kette rechnet von der Ruhehöhe aus (4.2); von dort ist der nächste Schritt erreichbar. Wer
  gleich wieder abspringt (oder bei der Landung die Sprungtaste hält), verliert nichts. Wer stehen bleibt,
  hat bei eingefrorener Schwierigkeit (Abstände bis 90 px) gut drei Sekunden, bis der nächste Schritt außer
  Reichweite ist. Steckt man doch zu tief, hüpft man mit gehaltener Taste auf der Stelle: In jedem Sprung
  steigt sie wieder ein Stück, weil dann niemand auf ihr steht.
- **Erzeugung:** eine Sonderplattform der Kette nur für den Vertrieb. Der Vertrieb bekommt dafür statt
  `ALL_SPECIALS` die Liste `['vanishing', 'crumbling', 'vertical', 'short', 'slump', 'slump', 'quarter',
  'quarter']`: Preisverfall und Quartalssäule (4.14) stehen doppelt darin, wie die Plattformen von
  Development und Operations. Sie trägt immer und darf allein stehen. Kein Power-up, keine Feder; neben
  ihr keine Stacheln (sie bewegt sich).
- **Darstellung:** `platform-slump.svg`: eine weiße Kachel wie im Dashboard des Hintergrunds, mit roter,
  fallender Kurve und rotem Pfeil nach unten. Ist sie gesunken, zeigt eine gestrichelte graue Linie ihre
  Ruhehöhe, und klein unter ihr steht, wie tief der Preis gefallen ist (`-12 %`, bei voller Tiefe `-23 %`,
  passend zu den `+23 %` der Umsatzkurve im Bild); darüber würde die Figur es verdecken.
- **Teamkollege und Claude Code (5.12, 5.15):** Sie lösen sie aus wie der Spieler und sinken mit.
- **Sound:** „Preisverfall“: eine Posaune, die in zwei Stufen nach unten rutscht („wah-wah“), bei der
  Landung.
- **Tests:** sinkt beim Stehen bis zur Tiefe und nie aus dem Bild, der Spieler sinkt mit; steigt danach
  zurück auf die Ruhehöhe; nur im Vertrieb; die Kette ist von der Ruhehöhe aus kletterbar.

### 4.14 Quartalssäule (Vertrieb)

Die zweite Plattform nur für den Vertrieb: ein Balken aus „Abschlüsse pro Quartal“, der von Quartal zu
Quartal wächst.

- **Typ:** `PlatformKind` bekommt `'quarter'`; `baseY` ist die Höhe in Q1, `phase` ihr Platz im Takt.
- **Wächst in vier Stufen:** Jede Stufe steht `QUARTER_HOLD = 1,2 s`, dann wächst die Säule in
  `QUARTER_GROW = 0,3 s` um `QUARTER_STEP = 30 px`: Q1 → Q2 → Q3 → Q4. Nach Q4 fällt sie in
  `QUARTER_DROP = 0,4 s` zurück auf Q1 (neues Geschäftsjahr). Ein Takt dauert 6,1 s; wo sie darin steht,
  kommt aus dem Seed, damit nicht alle im Gleichschritt wachsen. Wer darauf steht, wird mitgetragen, in Q4
  90 px über Q1, und beim Zurückfallen wieder mit hinunter.
- **Beschriftung:** Auf der Säule steht ihre Stufe `Q1` bis `Q4`, darunter im Balken klein der Wert wie im
  Balkendiagramm des Bilds (`21`, `30`, `37`, `54`); darüber würde die Figur ihn verdecken.
- **Fair:** Die Kette rechnet von Q1 aus, der tiefsten Stellung; höher getragen zu werden, ist nur ein
  Bonus. Sie trägt immer und darf allein stehen. Kein Power-up, keine Feder.
- **Darstellung:** gezeichnet: ein blauer Balken mit runden oberen Ecken, hell in Q1 und kräftiger mit jeder
  Stufe wie die Balken im Bild, von der Oberkante (der Plattform, 68 px breit) bis 40 px unter die Höhe von
  Q1, dort eine graue Grundlinie wie die Achse des Diagramms.
- **Teamkollege und Claude Code (5.12, 5.15):** Sie stehen darauf und werden getragen. Claude Code sagt
  voraus, wo sie stehen wird, wenn es landet (`platformAt`).
- **Sound:** „Quartal“: Wächst sie, während der Spieler darauf steht, ein heller Ton, der mit jeder Stufe
  höher wird; beim Zurückfallen ein kurzer Sweep nach unten. Ohne den Spieler bleibt sie still, sonst klänge
  jede Säule im Bild.
- **Tests:** wächst in vier Stufen um je 30 px und fällt nach Q4 zurück; trägt den Spieler mit; die Stufe
  passt zur Höhe; nur im Vertrieb.

### 4.15 Konkurrent (Vertrieb)

Der Gegner des Vertriebs ist kein Imp, sondern ein Verkäufer der Konkurrenz: dunkler Anzug, rote
Krawatte, Aktenkoffer, glatt gekämmte Haare und ein selbstzufriedenes Grinsen (`rival.svg`). Er will
dieselben Deals.

- **Modell:** eine eigene Liste `state.rivals` (kein `Monster`, er hat keinen Imp-Look je Zone): Lage,
  Geschwindigkeit, die Plattform, auf der er steht, und wie lange er schon im Bild ist.
- **Erscheint** nur im Vertrieb: mit `RIVAL_CHANCE = 7 %` pro Kettenschritt, auf dessen Plattform, wenn sie
  normal ist, sich nicht bewegt und weder Feder noch Fundstück trägt (sonst hätte er den Deal sofort);
  höchstens einer pro Bildschirmhöhe (600 px), nicht in den Rändern der Zone (4.1). Ein eigener Zufallsstrom pro Kettenschritt, die Imps bleiben, wie sie sind.
- **Verhalten:** Er läuft auf seiner Plattform hin und her (`RIVAL_WALK = 45 px/s`). Ist er ganz im Bild
  (unter dem Score-Overlay), wartet er erst `RIVAL_REACTION = 1 s`, damit man ihn kommen sieht. Dann springt
  er nach jeder Landung und `RIVAL_PAUSE = 0,9 s` Stehen zum nächsten Deal im Bild, den er mit einem Sprung
  erreicht (bis `RIVAL_REACH = 180 px` höher, bis 150 px tiefer, bis 200 px zur Seite): so, dass er durch
  den Deal hindurch auf dessen Plattform landet. Ist kein Deal in Reichweite, springt er auf die
  nächsthöhere normale Plattform in Reichweite, aber nie über den oberen Rand des Spielfelds: Er bleibt
  immer im Bild und rennt dem Spieler nicht voraus.
- **Schnappt weg:** Berührt er einen Deal oder Großauftrag (5.19, 5.20) vor dem Spieler, ist der Deal
  **verloren**: `DEAL_LOST_PENALTY = −100`, der Score-Reiter wird rot und wackelt, aus ihm fällt
  `DEAL VERLOREN -100`, über dem Konkurrenten steigt `MEINER!` auf. Was Visitenkarte, Umsatzkurve oder
  Raketenrucksack schon anziehen, ist sicher.
- **Kostet kein Herz:** Ihn zu berühren, tut nichts. Er schadet nur über die Minuspunkte. Ein Schuss oder
  ein Sprung auf den Kopf erledigt ihn: `RIVAL_BONUS = +100`, Ereignis `kill` wie bei einem Imp, mit Popup.
  Kugeln des Teamkollegen treffen ihn auch.
- **Fällt** er unten aus dem Bild (nur, wenn seine Plattform verschwindet), ist er weg; auch der Cheat-Modus
  holt ihn nicht zurück.
- **Sound:** Er taucht auf: ein selbstzufriedenes Pfeifen, zwei Töne nach oben (Ereignis `rivalNear`, wie
  das Knurren der Imps, 150 px bevor er ins Bild kommt). Schnappt er einen Deal: „Hehe“, zwei kurze
  fallende Töne, dazu der Alarm des Score-Reiters (Ereignis `dealLost`). Erledigt: wie ein Imp.
- **Tests:** wartet, bis er 1 s im Bild ist; springt zum Deal in Reichweite und schnappt ihn (−100,
  `dealLost`, der Deal zählt als verloren); ein angezogener Deal ist sicher; ein Schuss und ein Sprung von
  oben erledigen ihn (+100), Berühren kostet kein Herz; er springt nie über den oberen Rand; nur im
  Vertrieb, höchstens einer pro Bildschirmhöhe.
### 4.16 „Schnell weiter“ (Produktmanagement)

Eine Plattform nur für das Produktmanagement: Wer hier stehen bleibt, verliert Zeit, und Zeit ist Geld.
„Schnell weiter, nächstes Thema!“

- **Typ:** `PlatformKind` bekommt `'hurry'`, `Platform` das Feld `hurry`: wie lange der Spieler schon
  darauf steht (s).
- **Kostet Punkte:** Steht der Spieler darauf, kostet sie nach `HURRY_INTERVAL = 0,5 s` und danach alle
  0,5 s `HURRY_PENALTY = 10` Punkte vom `bonus`; an der Figur steigt rot `-10` auf (Ereignis `hurry`). Wer
  gleich weiterspringt, zahlt nichts, gehaltene Sprungtaste reicht. Ein Herz kostet sie nie. Der
  Score-Reiter bleibt ruhig: Die Abzüge sind klein und häufig, das Popup an der Figur zeigt sie.
- **Warnung:** In der Mitte ein Warndreieck. Solange jemand darauf steht, blinkt sie rot, und über ihr steht
  `SCHNELL WEITER!`.
- **Erzeugung:** eine Sonderplattform der Kette nur für das Produktmanagement. Es bekommt statt
  `ALL_SPECIALS` die Liste `['vanishing', 'crumbling', 'vertical', 'short', 'hurry', 'hurry', 'scope',
  'scope', 'later', 'later']`: jede seiner drei Plattformen doppelt, wie in Development und Operations. Sie
  trägt immer und darf allein stehen. Sie bewegt sich nicht und trägt weder Feder noch Power-up (man soll
  auf ihr nicht warten müssen).
- **Darstellung:** `platform-hurry.svg`: eine gelbe Kachel mit schwarz-gelben Warnstreifen an den Enden und
  einem Warndreieck in der Mitte; beim Blinken liegt ein roter Schimmer darüber.
- **Teamkollege und Claude Code (5.12, 5.15):** Claude Code steht für den Spieler; bleibt es stehen, kostet
  es wie beim Spieler. Unter dem Teamkollegen blinkt sie, kostet aber nichts: Er spielt mit, seine Wege
  soll der Spieler nicht bezahlen.
- **Sound:** pro Abzug ein kurzes, hohes Doppel-Ticken, wie eine Uhr, die drängelt.
- **Tests:** die ersten 0,5 s kosten nichts, danach −10 alle 0,5 s mit `hurry`; Weiterspringen beendet es;
  der Teamkollege zahlt nichts; nur im Produktmanagement.

### 4.17 Scope Creep: „Nur noch ein kleines Feature“ (Produktmanagement)

Die zweite Plattform nur für das Produktmanagement: Jedes „kleine Feature“ frisst etwas vom Platz, bis
nichts mehr übrig ist.

- **Typ:** `PlatformKind` bekommt `'scope'`. Sie beginnt mit `SCOPE_WIDTH = 80 px`, etwas breiter als eine
  normale Plattform.
- **Wird schmaler:** Mit jedem Absprung (Spieler oder Teamkollege) wird sie um `SCOPE_SHRINK = 12 px`
  schmaler, gleichmäßig von beiden Seiten. Über ihr erscheint für 1,5 s eine Sprechblase
  `NUR NOCH EIN KLEINES FEATURE …` (Ereignis `scopeShrink`). Wäre sie danach schmaler als
  `SCOPE_MIN = 30 px`, verschwindet sie wie eine verschwindende Plattform (Ereignis `vanish`). Sie trägt
  so fünf Landungen: 80, 68, 56, 44 und 32 px.
- **Erzeugung:** eine Sonderplattform der Kette (Liste in 4.16). Weil sie verbraucht wird, steht sie
  **nie allein**: Wie neben einer verschwindenden steht auf derselben Höhe eine normale Plattform als
  zweiter Weg (4.2). Sie bewegt sich nicht und trägt weder Feder noch Power-up.
- **Darstellung:** gezeichnet, damit sie schmaler werden kann: eine rosa Post-it-Kachel mit dunkler Kontur
  und einem kleinen `+1` am rechten Ende. Die Sprechblase ist weiß mit dunkler Kontur, wie die Sprechblasen
  im Hintergrund.
- **Teamkollege und Claude Code (5.12, 5.15):** Sie lassen sie beim Absprung schrumpfen wie der Spieler.
- **Sound:** ein kurzes Quietschen nach unten, wie ein Gummi, das gestaucht wird.
- **Tests:** jeder Absprung −12 px, mittig, mit `scopeShrink`; nach fünf Absprüngen ist sie weg; nie ohne
  zweiten Weg; nur im Produktmanagement.

### 4.18 „Kommt in Q3“ (Produktmanagement)

Die dritte Plattform nur für das Produktmanagement: ein Feature, das man fast erreicht hätte, und dann
heißt es „kommt in Q3“, und wenn Q3 da ist, „kommt in Q4“.

- **Typ:** `PlatformKind` bekommt `'later'`, `Platform` das Feld `later = { dodged, at }`: ob sie schon
  ausgewichen ist und wann.
- **Weicht aus:** Kommt der Spieler oder der Teamkollege von unten heran (steigend, der Kopf höchstens
  `LATER_NOTICE = 100 px` unter ihr und waagerecht unter ihr), weicht sie in `LATER_TIME = 0,3 s` um
  `LATER_DODGE = 60 px` nach oben aus. Aus `Q3` wird `Q4`, und kurz steht `KOMMT IN Q4` über ihr
  (Ereignis `later`). Das tut sie **nur einmal**; danach bleibt sie, wo sie ist. Wer von oben auf ihr
  landet, bevor sie ausgewichen ist, steht sicher, und sie weicht nicht mehr aus.
- **Fair:** siehe 4.2. Sie weicht nur senkrecht aus; Stacheln (4.4) liegen ohnehin nie waagerecht neben
  oder unter einer Kettenplattform, auch nach dem Ausweichen nicht.
- **Erzeugung:** eine Sonderplattform der Kette (Liste in 4.16). Sie trägt immer und darf allein stehen.
  Sie trägt weder Feder noch Power-up.
- **Darstellung:** `platform-later.svg`: eine hellblaue Roadmap-Karte mit Kalenderblatt links; das Quartal
  steht gezeichnet darauf (`Q3`, nach dem Ausweichen `Q4`).
- **Teamkollege und Claude Code (5.12, 5.15):** Der Teamkollege lässt sie ausweichen wie der Spieler. Claude
  Code plant nach dem Ausweichen neu.
- **Sound:** ein „Wusch“ nach oben und das „Ding“ einer Kalender-Erinnerung.
- **Tests:** weicht beim Anflug von unten einmal um 60 px aus, `Q3` → `Q4`, mit `later`; ein zweiter
  Anflug ändert nichts; von oben gelandet, weicht sie nicht aus; der neue Abstand ist mit einem Sprung zu
  schaffen; nur im Produktmanagement.

### 4.19 Schreibtischschublade (Chefsessel)

„Schubladenplanung“: Was der Chef nicht entscheiden will, verschwindet in der Schublade. Eine Plattform aus
dem Schreibtisch des Hintergrunds, die seitlich herausfährt und wieder hineingleitet.

- **Verhalten:** Ein schmaler Schreibtisch-Korpus (`DRAWER_BODY = 14 px`, reicht unter die Plattform) steht
  fest am einen Ende; aus ihm fährt die Schublade (`DRAWER_WIDTH = 72 px`) zur Seite heraus und wieder
  hinein, im Takt `DRAWER_CYCLE = 4 s`: 2 s offen, 0,5 s zu, 1 s ganz drin, 0,5 s auf (Phase aus dem Seed).
  Wer auf ihr steht, fährt mit. **Ganz eingefahren trägt sie nicht:** Wer dann darauf steht, fällt, wie
  von einer gefrorenen Wolke (4.5). Wer dabei bis an den Schreibtisch herangefahren wird, fällt schon früher.
- **Vorwarnung:** 0,5 s bevor sie zufährt, klappert sie (sie zittert, der Griff blinkt); beim Zufahren
  Ereignis `drawerClose`, beim Aufziehen `drawerOpen`, beides nur im Bild.
- **Fair:** Sie gehört wie die Wolke zur Kette und darf allein stehen: Je Takt ist sie höchstens 2 s nicht
  ganz offen, man wartet auf der Stufe darunter. Wie bei der Wolke kommen nie zwei hintereinander. Die
  Kette rechnet mit der offenen Schublade. Der Korpus ist kein Standplatz. Neben ihr liegen keine Stacheln
  (wie neben allem, was sich bewegt, 4.4).
- **Teamkollege und Claude Code:** stehen auf ihr wie der Spieler und fallen ebenso; als Ziel nehmen sie
  sie nur, solange sie ganz offen ist.
- **Darstellung:** gezeichnet: eine Schubladenfront aus dem Holz des Schreibtischs mit goldenem Griff wie im
  Bild, oben eine helle Kante, der Korpus dunkler mit Fuge; beim Klappern zittert sie, der Griff blinkt.
- **Sound:** Aufziehen: Holz gleitet. Zufahren: ein dumpfes „Klonk“.
- **Tests:** Takt offen → zu → drin → auf; wer drin steht, fällt; wer steht, fährt mit; die Kette bleibt
  kletterbar; nur im Chefsessel.

### 4.20 Bürodrehstuhl (Chefsessel)

Der Stuhl, auf dem man darauf wartet, dass der Chefsessel frei wird.

- **Verhalten:** Er federt wie eine Feder (Federsprung), dreht die Figur dabei einmal um sich selbst
  (`SWIVEL_SPIN = 0,6 s`) und wirft sie zur Seite: `SWIVEL_THROW = 240 px/s` nach links oder rechts, in
  `SWIVEL_DRIFT = 0,8 s` abklingend. Die Richtung ist zufällig, kommt aber aus dem Seed, der Plattform und
  der Zahl ihrer Würfe (gleicher Seed, gleiche Würfe). Lenken bleibt möglich und arbeitet dagegen an. Der
  Sitz dreht nach (Ereignis `swivel`).
- **Fair:** Er trägt immer und darf allein in der Kette stehen: Ein Federsprung kommt höher als jede Stufe,
  und über den Bildrand geht es auf der anderen Seite weiter.
- **Teamkollege und Claude Code:** werden genauso hochgeworfen und gedreht.
- **Darstellung:** `swivel-chair.svg`: schwarzer Sitz mit Lehne auf einer Gasfeder und einem Fünfstern-Fuß
  mit Rollen, so breit wie eine Plattform; nach einem Wurf dreht der Sitz kurz nach.
- **Sound:** Federn und das Quietschen des Drehgelenks, dazu ein „Wusch“.
- **Tests:** Landung → Federsprung, Drehung, Schwung zur Seite; die Richtung kommt aus dem Seed und geht mal
  nach links, mal nach rechts; der Teamkollege wird auch geworfen; nur im Chefsessel.

### 4.21 Finale: der Chefsessel (bei 8000 m)

Wer zum ersten Mal 8000 m erreicht, bekommt statt der Pause zum Rentenhimmel (4.6) das Finale
(`finale.ts`, als besondere Pause: `phase: 'zoneChange'` mit `finale`). Die Welt steht still, auch ihre
Uhr. Vorher wird der Chefsessel abgeschlossen: Was der Raketenrucksack heranzieht, kommt an, die Zahlen
(5.27) werden gezählt.

1. **Chefsessel-Szene** (`FINALE_SCENE = 6,5 s`): ein festes Bild, das nicht scrollt: der Ausschnitt von
   `chefsessel.png` mit Sessel, Schreibtisch und dem Rahmen „Mitarbeiter des Monats“, auf die Bildbreite
   gezogen; oben `CHEFSESSEL ERREICHT!`.
   - 0,6 s: Der Chef steht auf und schwebt mit goldenem Schein nach oben aus dem Bild, in den Rentenhimmel
     (dort kommt er in Zone 9 als „Ehemaliger Chef“ wieder). Dafür gibt es das Bild auch mit leerem Sessel
     (`chefsessel-leer.png`) und den Chef freigestellt (`chef.png`), beide aus dem Hintergrundbild.
   - 1,4 s: Die Figur des Spielers (sein Skin, anderthalbfach) springt von unten in einem Bogen auf den
     Sessel und landet um 2,4 s auf dem Sitz.
   - 3,2 s: Im Rahmen „Mitarbeiter des Monats“ blitzt es wie bei einem Foto, und statt des Chefs hängt dort
     jetzt die Mini-Figur des Spielers, dieselbe wie in der Bestenliste.
   - **Leertaste**/**Enter** überspringen die Szene (nach 0,5 s, wie die Pause), **Esc** auch den Rückblick.
2. **Rückblick:** die Bilanzen aller Zonen noch einmal, eine nach der anderen: Hotline, Professional
   Service, Projektmanagement, Development, Operations, Vertrieb, Produktmanagement und zuletzt der
   Chefsessel selbst mit seinen Zahlen (5.27). Es sind **dieselben Bilanzen in derselben Darstellung** wie
   in den Pausen: Jede Pause legt ihre Bilanz in `state.reports` ab, und der Rückblick zeigt diese Liste,
   ohne eigene Liste pro Zone. Eine Zone ohne Bilanz fehlt also auch hier (nicht an ihren Sammelstücken
   vorbeigekommen oder per Cheat übersprungen). Jede Bilanz läuft wie in der Pause ab, bleibt dann stehen
   und geht nach `REVIEW_HOLD = 2 s` von selbst weiter. **Leertaste**/**Enter** springt zur nächsten
   (Rascheln), **Esc** überspringt den ganzen Rückblick. Oben steht klein `RÜCKBLICK 3/8`.
3. **Dialog „In den Rentenhimmel aufsteigen?“** mit zwei Knöpfen: `RENTENHIMMEL (ENDLOSSPIEL)` (vorgewählt)
   und `BEENDEN`. **← →** (oder **A D**) wählen, **Enter** oder **Leertaste** bestätigt, mit der Maus zeigt
   man auf einen Knopf und klickt ihn.
   - **Rentenhimmel:** Das Terminal öffnet sich wie bei jedem Zonenwechsel und tippt
     `<name>@jump:~> jump rentenhimmel`; danach geht es am Start des Rentenhimmels bei 8000 m weiter.
   - **Beenden:** Die Runde endet regulär (`state.over`, Ereignis `retire`): normaler Game-Over-Screen mit
     `GAME OVER` (2.3), der Score wird gespeichert wie bei jedem Game Over, mit Cheat nicht.
- Wer im Chefsessel vor 8000 m stirbt, hat ganz normal Game Over. Fällt man nach dem Finale wieder unter
  8000 m, kommt es nicht noch einmal (die erreichte Zone sinkt nie). Mit dem Cheat-Sprung auf Taste **9**
  entfällt es; der Chefsessel wird still abgeschlossen.
- **Sound:** zu Beginn eine Fanfare; der Chef schwebt mit einem aufsteigenden Glockenspiel davon; die
  Landung im Sessel knarzt im Leder; die Kamera klickt; jede Bilanz im Rückblick bringt ihren Sound aus der
  Pause; Weiterblättern raschelt; der Dialog klickt beim Wählen.
- **Tests:** beim ersten Erreichen von 8000 m Szene, Rückblick mit den gespeicherten Bilanzen in ihrer
  Reihenfolge und den Zahlen zuletzt, Weiter, Überspringen mit Esc, Dialog mit beiden Wegen; Beenden ist
  Game Over; nicht noch einmal nach einem Sturz unter 8000 m; nicht nach dem Cheat-Sprung; wer vorher
  stirbt, hat normales Game Over.

### 4.22 Golfgrün mit Loch (Rentenhimmel)

Eine Wolkeninsel mit Golfgrün wie im Hintergrund („Golf um 10?“): sattgrüner Rasen auf einer weißen Wolke,
ein dunkles Loch und daneben die Fahne mit der 18.

- **Aufbau:** `GREEN_WIDTH = 128 px` breit; das Loch (`HOLE_WIDTH = 36 px`) liegt nicht in der Mitte,
  sondern 16 px vor einem Ende, auf welchem, sagt der Seed. Daneben steckt die Fahne. Links und rechts
  vom Loch trägt das Grün wie eine normale Plattform; das große Stück (76 px) ist breiter als eine
  normale Plattform (68 px).
- **Durchs Loch fallen:** Nur wer mit beiden Füßen (24 px) ganz über dem Loch ist, fällt hindurch, beim
  Landen von oben wie beim Laufen über das Grün (einlochen). Wer durchfällt, verliert Höhe, bekommt aber
  `HOLE_IN_ONE = +500` Punkte und das Popup `HOLE IN ONE +500`. **Jedes Loch zählt nur einmal**
  (`green.holed`); danach fällt man nur noch hindurch. Darunter liegt die Stufe, von der man kam.
- **Nicht im Flug:** Mit Hängematte, Engelsflügeln, Angelhaken, Raketenrucksack, Umsatzkurve oder im
  Cheat-Modus zählt kein Loch; man fliegt nur hindurch.
- **Fair:** Das Grün trägt immer und darf allein in der Kette stehen (4.2). Ein Fundstück schwebt über
  seiner Mitte, also über dem großen Stück.
- **Teamkollege und Claude Code:** Sie stehen nur auf dem großen Stück (ihr Stand auf der Plattform
  endet vor dem Loch) und lochen nicht absichtlich ein. Fällt der Teamkollege doch hindurch, zählt das
  Loch wie beim Spieler; Claude Code spielt ohnehin als Spieler.
- **Spawn:** nur im Rentenhimmel, zweimal in seiner Liste der Sonderplattformen.
- **Darstellung:** `platform-green.svg` (Wolke, Rasen mit hellen Streifen, das Loch) und `flag-18.svg`
  (Stange mit roter Fahne und weißer 18). Liegt das Loch links, wird das Grün gespiegelt, die Fahne nicht.
- **Sound:** Einlochen: der Ball rollt, „Plopp“ in den Becher und kurzer Applaus (Ereignis `holeInOne`).
- **Tests:** Landung auf beiden Stücken trägt; ganz über dem Loch fällt man durch und bekommt einmal +500,
  beim zweiten Mal nichts; Einlochen beim Laufen; nicht im Flug; der Teamkollege steht nie über dem Loch
  und bekommt das Loch, wenn er durchfällt; nur im Rentenhimmel.

### 4.23 Kreuzfahrtschiff (Rentenhimmel)

Ein weißes Kreuzfahrtschiff mit blauem Streifen, Bullaugen und rotem Schornstein fährt durch die Wolken:
eine Pause zum Durchatmen.

- **Aufbau:** `SHIP_WIDTH = 150 px` lang, gut doppelt so breit wie eine normale Plattform. Das Deck ist die
  Fläche, auf der man steht; Rumpf und Schornstein sind nur Bild.
- **Bewegung:** gemächlich mit `SHIP_SPEED = 30 px/s` quer durchs Bild und an den Rändern wieder zurück,
  wie eine Fähre; der Bug zeigt immer in Fahrtrichtung. Wer darauf steht, fährt mit.
- **Fair:** Es trägt immer und darf allein in der Kette stehen (4.2). Weil es sich bewegt, liegen neben
  ihm keine Stacheln und auf ihm kein Fundstück, wie bei allen bewegten Plattformen.
- **Sound:** Das Schiffshorn, ein tiefes „Tuuut“, wenn der Spieler zum ersten Mal an Bord springt
  (Ereignis `ship`, einmal pro Schiff).
- **Teamkollege und Claude Code:** wie auf jeder bewegten Plattform.
- **Spawn:** nur im Rentenhimmel, zweimal in seiner Liste der Sonderplattformen.
- **Darstellung:** `platform-ship.svg`, beim Wenden gespiegelt.
- **Tests:** fährt langsam hin und her und nimmt den Spieler mit; Horn einmal pro Schiff; trägt immer;
  nur im Rentenhimmel.

### 4.24 Ehemaliger Chef (Rentenhimmel)

Im Rentenhimmel gibt es keine Imps. Sein einziger Gegner ist der Chef von früher, jetzt selbst in Rente, mit Hawaiihemd auf
einer kleinen Wolke und dem Telefon am Ohr. Loslassen kann er trotzdem nicht.

- **Modell:** eine eigene Liste `state.retirement.bosses` (kein `Monster`, er hat keinen Imp-Look je
  Zone), wie der Konkurrent des Vertriebs (4.15).
- **Erscheint** nur im Rentenhimmel: mit `FORMER_BOSS_CHANCE = 6 %` pro Kettenschritt, höchstens einer
  pro anderthalb Bildschirmhöhen (900 px), nicht in den Rändern der Zone (4.1). Ein eigener Zufallsstrom
  pro Kettenschritt. Imps entstehen im Rentenhimmel nicht (`monsters: []` in `ZONES`).
- **Verhalten:** Er schwebt auf seiner Wolke und wippt leicht. Ist er im Bild, treibt er langsam
  (40 px/s) seitwärts auf die Figur zu, auf seiner Höhe.
- **Hält fest:** Berührt ihn der Spieler (nicht von oben), ruft er „Nur eine kurze Frage …“: Der Spieler
  hängt `QUESTION_DURATION = 3 s` neben ihm in der Luft fest, kann weder laufen noch springen, wie im
  Meeting auf dem Kalender (4.8). Über dem Chef steht die Frage in einer Sprechblase mit Restzeit-Balken.
  Danach ein normaler Sprung, und der Chef legt auf und schwebt nach oben davon; jeder fragt nur einmal.
- **Kostet kein Herz.** Ein Schuss oder ein Sprung auf den Kopf erledigt ihn (`FORMER_BOSS_BONUS = +100`,
  Ereignis `kill` wie bei einem Imp). Wird er abgeschossen, während er fragt, ist man sofort frei.
- **Hält nicht fest** mit dem Cocktail (5.32), mit Hängematte, Engelsflügeln, Angelhaken oder dem
  Golfabschlag im Flug, mit Raketenrucksack, Umsatzkurve, am Fallschirm, am Rückruf-Telefon und im
  Cheat-Modus: Dann schwebt er einfach vorbei. Unter Claude Code fragt er auch, Claude Code wartet.
- **Teamkollege:** Er schießt auf ihn wie auf einen Imp, wenn er genau darunter steht. Den Teamkollegen
  selbst hält der Chef nicht fest, er will nur den Spieler sprechen.
- **Fällt** er unten aus dem Bild, ist er weg; der Cheat-Modus holt ihn nicht zurück.
- **Sound:** Er taucht auf: ein altes Telefon klingelt zweimal (Ereignis `formerBossNear`, 150 px bevor er
  ins Bild kommt). Er hält fest: Klingeln und ein gemurmeltes „Ähm“ aus drei tiefen Tönen
  (`question`). Er legt auf: Klick des Hörers (`questionEnd`). Erledigt: wie ein Imp.
- **Tests:** hält 3 s fest, ohne Herz, dann ein Sprung, und er fragt nicht noch einmal; von oben, mit dem
  Cocktail und im Flug hält er nicht fest; ein Schuss erledigt ihn (+100), auch mitten in der Frage; der
  Teamkollege schießt auf ihn; nur im Rentenhimmel, höchstens einer pro 900 px; im Rentenhimmel entsteht
  kein Imp, im Chefsessel darunter schon.

## 5. Power-ups

### 5.1 Allgemeines Konzept

Power-ups liegen schwebend über Plattformen der Kette, sind also immer erreichbar. Eingesammelt werden sie
durch Berührung. Es gibt zwei Arten:

| Art | Wirkung | Power-ups |
|---|---|---|
| Sofort | Wirkt beim Einsammeln einmalig | Herz (5.2), Punkte (5.3, derzeit in keiner Zone), Stern (5.5, nur Hotline), Ticket und Prio-Ticket (5.7, 5.8, nur Professional Service), Meilenstein (5.11, nur Projektmanagement), Commit und Release-Tag (5.13, 5.14, nur Development), Patchkabel und Glasfaser-Uplink (5.16, 5.17, nur Operations), Deal und Großauftrag (5.19, 5.20, nur Vertrieb), Roadmap-Item und Kundenzusage (5.23, 5.24, nur Produktmanagement), Zahl und Budget-Ordner (5.27, 5.28, nur Chefsessel), Golfschläger, Angelhaken, Rentenanpassung und Kaffee & Kuchen (5.31, 5.34–5.36, nur Rentenhimmel) |
| Mit Dauer | Wirkt für einige Sekunden, Restzeit als Balken unter den Herzen (mit Symbol, untereinander) | Raketenrucksack (5.4), Werkzeugkoffer (5.9, nur Operations), Fernwartung (5.10, nur Professional Service), Teamkollege (5.12, nur Projektmanagement), Claude Code (5.15, nur Development), Umsatzkurve und Visitenkarte (5.21, 5.22, nur Vertrieb), Kundenlob und Post-it-Block (5.25, 5.26, nur Produktmanagement), Hängematte, Cocktail und Engelsflügel (5.30, 5.32, 5.33, nur Rentenhimmel); später weitere (siehe Abschnitt 9) |
| Auf Vorrat | Wirkt beim nächsten passenden Ereignis, bis dahin als Symbol im HUD | Rückruf-Telefon (5.6), USV (5.18, nur Operations), Goldener Fallschirm (5.29, nur Chefsessel) |

Datenmodell:

```ts
export type PowerUpKind = 'jetpack' | 'heart' | 'callback' | 'points' | 'star' | 'toolbox' | 'laptop' | 'prio' | 'ticket' | 'milestone' | 'buddy' | 'agent' | 'tag' | 'commit' | 'ups' | 'uplink' | 'cable' | 'curve' | 'card' | 'bigDeal' | 'deal' | 'praise' | 'notes' | 'promise' | 'roadmap' | 'goldenChute' | 'budget' | 'figures' | 'hammock' | 'golf' | 'cocktail' | 'wings' | 'hook' | 'raise' | 'cake';

export interface PowerUp {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  /** Motiv aus der Zone, in der das Power-up entstanden ist ('points'); Farbe eines Commits oder Patchkabels. */
  skin?: string;
  /** Vom Raketenrucksack angezogen: fliegt zur Figur (5.4). */
  pulled?: boolean;
  /** Fernwartung: Sekunden seit dem VPN-Tunnel zum Ticket (5.10). */
  tunnel?: number;
  /** Nummer des Meilensteins im Projektplan, 1 bis 10 (5.11). */
  milestone?: number;
  /** Nummer des Release-Tags, 1 bis 5: v4.3.0 bis v4.3.4 (5.14). */
  tag?: number;
  /** Kurz-Hash des Commits, 7 Zeichen aus dem Seed (5.13). */
  hash?: string;
  /** Port des Patchkabels, z. B. "PP-03:12", aus dem Seed (5.16). */
  port?: string;
  /** Branche des Kunden eines Deals, z. B. "PHARMA", aus dem Seed (5.19). */
  sector?: string;
  /** Feature des Roadmap-Items, z. B. "DARK MODE", aus dem Seed (5.23); seine Post-it-Farbe steht in `skin`. */
  feature?: string;
}
```

Erzeugt werden Power-ups in `generatePlatforms`, eingesammelt in einer neuen Funktion
`collectPowerUps(state)`. Jeder neue Typ braucht nur einen Eintrag in einer Tabelle (Größe, Spawn-Chance,
Mindestabstand, Wirkung, Ereignis für den Sound), keine Änderung an der Spielschleife. Pro Kettenplattform
entsteht höchstens ein Power-up. Die Prüfung läuft in der Reihenfolge Raketenrucksack, Herz,
Rückruf-Telefon, Punkte, Stern, Werkzeugkoffer, Remote-Laptop, Prio-Ticket, Ticket, Meilenstein, Ressource, Claude Code, Release-Tag, Commit, USV, Glasfaser-Uplink, Patchkabel, Umsatzkurve, Visitenkarte, Großauftrag, Deal, Kundenlob, Post-it-Block, Kundenzusage, Roadmap-Item, Goldener Fallschirm, Budget-Ordner, Zahl, Hängematte, Golfschläger, Cocktail, Engelsflügel, Angelhaken, Rentenanpassung, Kaffee & Kuchen, damit das seltene Power-up nicht vom häufigen verdrängt wird. Neue Typen kommen ans Ende, damit die Zufallszahlen der alten gleich bleiben (gleicher Seed, gleiche Map).

**Feste Plätze:** Alles außer Herz, Raketenrucksack und Punkten kommt nicht per Zufall, sondern garantiert
in fester Zahl (`FIXED_SPAWNS`): in der Hotline das Telefon dreimal und `STAR_COUNT = 15` Sterne, in
Professional Service der Laptop zweimal, `TICKET_COUNT = 25` Tickets und `PRIO_COUNT = 5` Prio-Tickets, in
Projektmanagement 10 Meilensteine und die Ressource zweimal, in Development `COMMIT_COUNT = 25` Commits,
`TAG_COUNT = 5` Release-Tags und Claude Code zweimal, in Operations der Koffer und die USV zweimal,
`CABLE_COUNT = 25` Patchkabel und `UPLINK_COUNT = 5` Glasfaser-Uplinks, im Vertrieb Umsatzkurve und
Visitenkarte zweimal, `DEAL_COUNT = 25` Deals und `BIG_DEAL_COUNT = 5` Großaufträge, im Produktmanagement
Kundenlob und Post-it-Block zweimal, `ROADMAP_COUNT = 25` Roadmap-Items und `PROMISE_COUNT = 5`
Kundenzusagen, im Chefsessel der Goldene Fallschirm zweimal, `FIGURES_COUNT = 25` Zahlen und
`BUDGET_COUNT = 5` Budget-Ordner. So steht
die Gesamtzahl der Sammelstücke schon am Anfang fest, und das HUD zählt `3/15`, `5/30`, `3/10`, `5/30`, `5/30`, `5/30`. Die Zone
(von `start` bis `span`) wird dafür in so viele gleich große Teile geteilt; in jedem wird es ab einer Höhe
aus dem Seed fällig (`fixedHeights`, mit eigenem Zufallsstrom) und liegt dann auf der nächsten
Kettenplattform, die ein Power-up tragen kann (auch die normale Plattform, die als zweiter Weg neben einer einmaligen liegt,
4.2). Bis zum Ende seines Teils bleiben dafür 150 m Luft (`slack`; Sterne 20 m, Tickets, Commits, Patchkabel, Deals und Roadmap-Items 10 m, Prio-Tickets,
Meilensteine, Release-Tags, Uplinks, Großaufträge und Kundenzusagen 30 m), und die 50 m an den Zonengrenzen bleiben frei. Die Teile der Sterne, Tickets, Commits, Release-Tags,
Patchkabel, Uplinks, Deals, Großaufträge, Roadmap-Items und Kundenzusagen reichen von 50 m bis 850 m der Zone, die der Meilensteine von 0 bis 850 m (der Projektplan): So hat auch
ein spätes letztes Stück noch Platz vor dem Rand. Fällig ist eins, solange weniger gelegt sind, als bis zu
dieser Höhe fällig waren (`powerUpsPlaced` zählt mit): Kommt eins spät, weil keine passende Plattform kam,
verschluckt es nicht das nächste. Gleicher Seed, gleiche Plätze; auch der Weg zurück nach einem Sturz
erzeugt keine zweiten. Über 1500 Seeds kamen immer alle, auch mit steigender Schwierigkeit
(`DIFFICULTY_RISES`), wo oben in der Zone weniger stehende Plattformen sind; das späteste Ticket lag dort
42 m vor dem Rand. Die Tests prüfen 30 Seeds (alle Typen) und 200 Seeds (Sterne, Tickets, Meilensteine,
Commits, Patchkabel); das späteste Patchkabel lag über 100 Seeds bei 4858 m.

**Im Rentenhimmel im Wechsel:** Die endlose Zone hat keine festen Teile, ihre Power-ups kommen in
regelmäßigen Abständen. Das n-te ist bei `8000 m + Summe der Abstände` fällig, jeder Abstand 250–400 m aus
dem Seed (eigener Zufallsstrom); es liegt dann auf der nächsten Kettenplattform, die ein Power-up tragen
kann. Die Reihenfolge ist fest: Hängematte, Golfschläger, Cocktail, Engelsflügel, Angelhaken, dann die
seltenere Rentenanpassung, danach zweimal die fünf und wieder eine Rentenanpassung (sie ist jedes elfte).
Gezählt wird über `powerUpsPlaced` aller sechs zusammen, ein spätes verschluckt also keins. Dazu kommen
häufig Kaffee & Kuchen per Zufall (5.36).

Übersicht (Startwerte). In den 50 m unter und über jeder Zonengrenze entsteht keins (4.1):

| Power-up | Wirkung | Chance pro Kettenplattform | Mindestabstand | Ab Höhe |
|---|---|---|---|---|
| Herz | +1 Herz, bei vollen Leben +100 Punkte | 0,5–3 % (siehe 5.2) | 80 m | 0 m |
| Punkte | +200 Punkte | 2 % | 30 m | – (nur in Zonen mit `pointsSkin`, derzeit keine, 5.3) |
| Raketenrucksack | 3 s Flug nach oben | 0,4 % | 500 m | 300 m |
| Rückruf-Telefon | Extra-Leben für einen Sturz (5.6); man trägt höchstens zwei, jedes weitere: +100 Punkte | fest dreimal, ab einer Höhe aus dem Seed | 150 m | 0 m, nur bis 1000 m |
| Stern | +50 Punkte, ein zufriedener Kunde (5.5) | fest 15-mal, ab einer Höhe aus dem Seed | 20 m | 50 m, nur bis 850 m (spät bis 950 m) |
| Werkzeugkoffer | 20 s lang werden brechende Plattformen bei der Landung repariert (+25) (5.9) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 4000 m, nur bis 5000 m |
| Remote-Laptop | 15 s Fernwartung: VPN-Tunnel lösen die Tickets im Bild (5.10) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 1000 m, nur bis 2000 m |
| Prio-Ticket | +150 Punkte, eine behobene Störung; verpasst −100 (5.8) | fest fünfmal, ab einer Höhe aus dem Seed | 30 m | 1050 m, nur bis 1850 m (spät bis 1950 m) |
| Ticket | +50 Punkte, eine behobene Störung (5.7) | fest 25-mal, ab einer Höhe aus dem Seed | 10 m | 1050 m, nur bis 1850 m (spät bis 1950 m) |
| Meilenstein | +100 Punkte, ein erreichter Meilenstein (5.11) | fest zehnmal, ab einer Höhe aus dem Seed | 30 m | 2000 m, nur bis 3000 m |
| Ressource | 30 s Teamkollege: spielt mit, schießt Imps, sammelt ein (5.12) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 2000 m, nur bis 3000 m |
| Commit | +50 Punkte, ein gemergter Commit (5.13) | fest 25-mal, ab einer Höhe aus dem Seed | 10 m | 3050 m, nur bis 3850 m (spät bis 3950 m) |
| Release-Tag | +150 Punkte, ein Release; verpasst −100 (5.14) | fest fünfmal, ab einer Höhe aus dem Seed | 30 m | 3050 m, nur bis 3850 m (spät bis 3950 m) |
| Claude Code | 12 s Agent-Modus: die Figur spielt sich selbst, abbrechbar (5.15) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 3000 m, nur bis 4000 m |
| USV | Überbrückt den nächsten Treffer (Imp, Exception, Stacheln) (5.18); man hält höchstens zwei, jede weitere: +100 Punkte | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 4000 m, nur bis 5000 m |
| Glasfaser-Uplink | +150 Punkte, ein gepatchter Uplink-Port; verpasst −100 (5.17) | fest fünfmal, ab einer Höhe aus dem Seed | 30 m | 4050 m, nur bis 4850 m (spät bis 4950 m) |
| Patchkabel | +50 Punkte, ein gepatchter Port (5.16) | fest 25-mal, ab einer Höhe aus dem Seed | 10 m | 4050 m, nur bis 4850 m (spät bis 4950 m) |
| Umsatzkurve | 2,5 s Turbo-Sprung auf einer steilen Kurve, sammelt alles im Abschnitt ein (5.21) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 5000 m, nur bis 6000 m |
| Visitenkarte | 15 s Networking: Deals in der Nähe fliegen zur Figur (5.22) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 5000 m, nur bis 6000 m |
| Großauftrag | +150 Punkte, ein abgeschlossener Deal; verpasst −100 (5.20) | fest fünfmal, ab einer Höhe aus dem Seed | 30 m | 5050 m, nur bis 5850 m (spät bis 5950 m) |
| Deal | +50 Punkte, ein abgeschlossener Deal (5.19) | fest 25-mal, ab einer Höhe aus dem Seed | 10 m | 5050 m, nur bis 5850 m (spät bis 5950 m) |
| Kundenlob | 10 s Schild: Treffer kosten kein Herz (5.25) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 6000 m, nur bis 7000 m |
| Post-it-Block | 15 s lang klebt ↓/S ein Post-it unter die Figur (5.26) | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 6000 m, nur bis 7000 m |
| Kundenzusage | +150 Punkte, ein umgesetztes Roadmap-Item; verpasst −100 (5.24) | fest fünfmal, ab einer Höhe aus dem Seed | 30 m | 6050 m, nur bis 6850 m (spät bis 6950 m) |
| Roadmap-Item | +50 Punkte, ein umgesetztes Roadmap-Item (5.23) | fest 25-mal, ab einer Höhe aus dem Seed | 10 m | 6050 m, nur bis 6850 m (spät bis 6950 m) |
| Goldener Fallschirm | Der nächste Sturz kostet kein Herz, +500 Punkte (5.29); man hält höchstens einen, jeder weitere: +100 Punkte | fest zweimal, ab einer Höhe aus dem Seed | 150 m | 7000 m, nur bis 8000 m |
| Budget-Ordner | +150 Punkte, eine gelieferte Zahl; verpasst −100 (5.28) | fest fünfmal, ab einer Höhe aus dem Seed | 30 m | 7050 m, nur bis 7850 m (spät bis 7950 m) |
| Zahl | +50 Punkte, eine gelieferte Zahl (5.27) | fest 25-mal, ab einer Höhe aus dem Seed | 10 m | 7050 m, nur bis 7850 m (spät bis 7950 m) |
| Hängematte | 6 s gemütlich nach oben, 150 m, lenkbar (5.30) | im Wechsel alle 250–400 m | – | 8000 m |
| Golfschläger | ein Abschlag, etwa 147 m hoch (5.31) | im Wechsel alle 250–400 m | – | 8000 m |
| Cocktail | 10 s unverwundbar, der Ehemalige Chef hält nicht fest (5.32) | im Wechsel alle 250–400 m | – | 8000 m |
| Engelsflügel | 7 s freier Flug (5.33) | im Wechsel alle 250–400 m | – | 8000 m |
| Angelhaken | zieht 60 m nach oben (5.34) | im Wechsel alle 250–400 m | – | 8000 m |
| Rentenanpassung | +5 % auf alle Punkte ab jetzt, stapelbar (5.35) | jedes elfte im Wechsel | – | 8000 m |
| Kaffee & Kuchen | +25 Punkte (5.36) | 10 % | 30 m | 8000 m |

### 5.2 Herz

- Wirkung: +1 Herz, maximal 3.
- **Herzen erscheinen auch bei vollen Leben.** Dann gibt es stattdessen **+100 Punkte** (Score-Popup), so ist
  ein Herz nie wertlos. Der Score wird dafür zu `Höhe / 10 + Kills-Bonus + bonus`.
- Spawn: auf einer Plattform der Kette, mindestens 80 m Abstand zum letzten Herz. Die Chance hängt davon ab,
  wie viele Herzen fehlen:

  | Fehlende Herzen | Chance pro Plattform |
  |---|---|
  | 0 | 0,5 % |
  | 1 | 1,5 % |
  | 2 | 3 % |

  So bekommt ein angeschlagener Spieler eher eine zweite Chance, ohne dass es geschenkt wirkt.
- Darstellung: rotes Herz, wippt leicht auf und ab und glitzert, damit es auch auf dunklen Hintergründen
  (Development, Operations) gut zu sehen ist.

### 5.3 Punkte

- Wirkung: **+200 Punkte** auf `bonus`, mit Score-Popup `+200` und Puls des Scores (1.1). Der Wert ist in
  allen Zonen gleich und steht als Startwert im Eintrag `points` der Power-up-Tabelle.
- Spawn: 2 % pro Kettenplattform, mindestens 30 m Abstand zum letzten Punkte-Power-up. Es ist damit das
  häufigste Power-up und belohnt Spieler, die nicht nur stur nach oben springen.
- **Derzeit in keiner Zone.** In der Hotline gibt es kein Punkte-Power-up (keinen Kreis mit der „1“); an seiner
  Stelle steht dort das Rückruf-Telefon (5.6). In Professional Service auch nicht (keinen Kreis mit der
  „2“): Dort sammelt man Tickets (5.7, 5.8), und der Remote-Laptop (5.10) ist das Fundstück der Zone. In
  Projektmanagement ebenso wenig (keinen Kreis mit der „3“): Dort sind es Meilensteine (5.11) und die
  Ressource (5.12). In Development auch nicht (keinen Kreis mit der „4“, der grüne Build entfällt): Dort
  sammelt man Commits und Release-Tags (5.13, 5.14), und Claude Code (5.15) ist das Fundstück der Zone. In
  Operations auch nicht (keine Uptime-LED, kein Kreis mit der „5“): Dort sind es Patchkabel und
  Glasfaser-Uplinks (5.16, 5.17), dazu Werkzeugkoffer und USV (5.9, 5.18). Im Vertrieb ebenso wenig (kein
  Vertrag mit Münze, kein Kreis mit der „6“): Dort sind es Deals und Großaufträge (5.19, 5.20), dazu
  Umsatzkurve und Visitenkarte (5.21, 5.22). Im Produktmanagement ebenso wenig (keine Glühbirne, kein
  Kreis mit der „7“): Dort sind es Roadmap-Items und Kundenzusagen (5.23, 5.24), dazu Kundenlob und
  Post-it-Block (5.25, 5.26). Im Chefsessel ebenso wenig: Dort sind es Zahlen und Budget-Ordner (5.27,
  5.28), dazu der Goldene Fallschirm (5.29). Im Rentenhimmel auch nicht (kein Rentenbescheid `pension`):
  Dort sind es Kaffee & Kuchen (5.36) und die Power-ups im Wechsel (5.30–5.35).
- **Welche Zone es hat, steht an ihrem Eintrag in `ZONES`:** Es kommt nur in Zonen mit `pointsSkin`. Eine
  Zone mit eigenem Sammelstück lässt `pointsSkin` und `pointsColor` einfach weg; die Chance der Zonen
  davor und danach bleibt, wie sie ist.
- **Jede Zone hat ein eigenes Motiv.** Es hängt wie beim Monster (4.3) an der Zone, in der das Power-up
  entsteht (`skin` aus `ZONES`). Die Wirkung ist überall gleich.
- **Zunächst nur Platzhalter:** ein Kreis mit 24 Weltpixeln Durchmesser in der Platzhalterfarbe der Zone,
  2 px dunkle Kontur (`#1a1a1a`) und die Zonennummer in der Mitte in Arcade-Schrift. Er wippt wie das Herz.
  So lässt sich das Spiel komplett testen, bevor die Motive gezeichnet sind. Ein fertiges Sprite ersetzt
  später den Kreis. Fehlt das Sprite für eine Zone, bleibt dort der Platzhalter.

  | # | Zone | Motiv (Ziel, später) | `skin` | Platzhalterfarbe |
  |---|---|---|---|---|
  | 1 | Hotline | – (stattdessen Rückruf-Telefon, 5.6) | – | – |
  | 2 | Professional Service | – (stattdessen Tickets und Remote-Laptop, 5.7–5.10) | – | – |
  | 3 | Projektmanagement | – (stattdessen Meilensteine und Ressource, 5.11, 5.12) | – | – |
  | 4 | Development | – (stattdessen Commits, Release-Tags und Claude Code, 5.13–5.15) | – | – |
  | 5 | Operations | – (stattdessen Patchkabel, Glasfaser-Uplinks und USV, 5.16–5.18) | – | – |
  | 6 | Vertrieb | – (stattdessen Deals, Großaufträge, Umsatzkurve und Visitenkarte, 5.19–5.22) | – | – |
  | 7 | Produktmanagement | – (stattdessen Roadmap-Items, Kundenzusagen, Kundenlob und Post-it-Block, 5.23–5.26) | – | – |
  | 8 | Chefsessel | – (stattdessen Zahlen, Budget-Ordner und Goldener Fallschirm, 5.27–5.29) | – | – |
  | 9 | Rentenhimmel | – (stattdessen Kaffee & Kuchen, 5.36) | – | – |

  Die Platzhalterfarben heben sich vom Platzhalter-Hintergrund der jeweiligen Zone (4.1) ab. Beim
  Festlegen der Palette („Name und Stil“) werden sie wie die Hintergrundfarben auf die nächste
  Palettenfarbe gesetzt.
- `ZONES` bekommt dafür die Felder `pointsSkin` und `pointsColor`; Hotline, Professional Service, Projektmanagement, Development, Operations, Vertrieb, Produktmanagement, Chefsessel und Rentenhimmel haben keine.

### 5.4 Raketenrucksack

Der Raketenrucksack schießt den Spieler ein gutes Stück nach oben. Er ist selten und deshalb ein Highlight.

- **Wirkung:** `JETPACK_DURATION = 3 s` Flug mit fester Geschwindigkeit `JETPACK_SPEED = 900 px/s` nach
  oben, also rund 270 m. Die Höhe zählt wie beim Klettern in den Score, extra Punkte gibt es nicht.
- **Während des Flugs:**
  - ← → steuern wie gewohnt, Umlaufen am Rand bleibt.
  - Kein Springen, kein Schießen, keine Landung auf Plattformen.
  - Unverwundbar: Monster, Geschosse und Stacheln haben keine Wirkung, der Spieler fliegt hindurch.
  - **Magnet:** Alles, woran der Spieler vorbeifliegt, wird eingesammelt, über die ganze Breite: Ein
    Power-up, das auf Höhe der Figur oder bis `MAGNET_LEAD = 120 px` über dem Kopf ist, wird angezogen
    (`pulled`) und fliegt mit 2000 px/s zur Figur, schneller als der Flug, auch noch nach dem Abfallen des
    Rucksacks. Was schon vor dem Start unter der Figur lag, bleibt liegen. So kostet der Raketenrucksack
    keinen Stern und kein Ticket, und ein Prio-Ticket eskaliert nicht im Vorbeiflug. Beginnt unterwegs ein
    Zonenwechsel, kommt das Angezogene vorher noch an.
  - Die Restzeit läuft als Balken unter den Herzen ab.
- **Ende:** In der letzten 0,75 s stottert die Flamme (Warnung). Danach fällt der Rucksack ab, der Spieler
  bekommt `vy = -JUMP_VELOCITY` und 1 s Unverwundbarkeit, damit er sicher auf der Kette landen kann.
- **Mit Teamkollege (5.12):** Wer den Raketenrucksack einsammelt, der Spieler oder der Kollege, beide
  bekommen einen und fliegen gleich lange; der Kollege unterhalb des Score-Overlays.
- **Spawn:** ab 300 m, 0,4 % pro Kettenplattform, mindestens 500 m Abstand zum letzten Raketenrucksack.
  Nicht im Fallschirm-Bereich (3.3) und nicht im Intro.
- **Engine:** `GameState` bekommt `jetpack` (Restsekunden, 0 = aus). Solange `jetpack > 0`, überspringt
  `update` Schwerkraft, Plattform- und Schadenskollision und setzt `vy = -JETPACK_SPEED`. Die Welt wird über
  `generatePlatforms` wie gewohnt nachgeneriert, weil sie nur an `cameraY` hängt. Ereignisse:
  `jetpackStart`, `jetpackSputter`, `jetpackEnd`.
- **Darstellung:** Der Rucksack hängt hinter der Figur, die Flamme flackert darunter. Hut und Brille (2.4)
  bleiben sichtbar.
- **Platzhalter**, bis das Sprite fertig ist: als Power-up ein graues Rechteck (`#7f8c8d`, 18 × 26 px) mit
  orangem Dreieck darunter (`#f39c12`), im Flug dasselbe Rechteck hinter der Figur und ein flackerndes
  Dreieck als Flamme.
- **Tests:** Einsammeln startet den Flug, nach 3 s ist `jetpack === 0` und `vy === -JUMP_VELOCITY`. Während
  des Flugs kosten Monster, Geschosse und Stacheln kein Herz. Ein Spieler im Fallschirm-Flug findet keinen
  Raketenrucksack im neu erzeugten Bereich. Die Erreichbarkeit der Kette ist nach dem Flug gegeben. Der
  Magnet sammelt über die ganze Breite ein, woran der Flug vorbeiführt, und nichts, was weiter als
  `MAGNET_LEAD` über dem Kopf ist oder ohne Raketenrucksack.

### 5.5 Stern: Kundenzufriedenheit (Hotline)

Das Sammel-Item der Hotline. Jeder eingesammelte Stern ist ein zufriedener Kunde, am Ende der Hotline
sieht man die Kundenzufriedenheit, z. B. „4,8/5“.

- **Spawn:** fest `STAR_COUNT = 15` pro Runde, einer in jedem Fünfzehntel von 50 m bis 850 m, wo genau aus
  dem Seed (feste Plätze, 5.1), mindestens 20 m auseinander.
- **Wirkung:** +50 Punkte (`STAR_BONUS`) mit Score-Popup, und der Stern zählt als zufriedener Kunde.
- **Verpasst:** Ein Stern, der unten aus dem Bild verschwindet, ist ein unzufriedener Kunde. Holt der
  Cheat-Modus (siehe README) ihn zurück ins Bild, zählt er nicht mehr als verpasst.
- **Bewertung:** der Durchschnitt aus 5 Sternen je zufriedenem und 1 Stern je unzufriedenem Kunden, also
  `1 + 4 · eingesammelt / (eingesammelt + verpasst)`. Angezeigt mit einer Nachkommastelle und Komma:
  `4,8/5`. Ohne einen Stern, an dem man vorbeigekommen ist, gibt es keine Bewertung.
- **Ende der Hotline:** Mit dem Zonenwechsel bei 1000 m (4.6) steht die Bewertung fest. Sterne, die dann
  noch nicht eingesammelt sind, zählen als verpasst. Ereignis `satisfaction`, Sound „Bewertung“, und die
  Pause des Zonenwechsels zeigt vor dem Terminal `HOTLINE GESCHAFFT!`, `4,8/5`, darunter
  `KUNDENZUFRIEDENHEIT` und fünf Sterne, so weit gefüllt wie die Bewertung, darunter `12 / 15 STERNE`
  (eingesammelt von allen der Zone, `starReport`). Danach entstehen keine Sterne
  mehr, auch nicht auf dem Rückweg nach einem Sturz, und eingesammelte zählen nur noch Punkte.
- **HUD:** Solange die Hotline läuft, steht klein `★ 3/15` unter den Herzen, zwischen `CHEAT` und dem
  Seed: eingesammelt von allen 15.
- **Game Over:** Der Screen zeigt die Kundenzufriedenheit mit Sternen und `12 / 15 STERNE`. Endet die Runde
  in der Hotline, ist es der Stand bis dahin (die Bewertung aus den Sternen, an denen man vorbei ist). Die meisten Runden enden heute noch dort.
- **Seed:** Wo die Sterne liegen, bestimmt der Seed; nach der Bewertung entstehen keine mehr. Plattformen
  und Imps verschiebt das nicht.
- **Tests:** genau 15 Sterne, nur in der Hotline außerhalb der Ränder, mindestens 20 m auseinander. Einsammeln gibt +50 und zählt.
  Unten aus dem Bild zählt als verpasst, vom Cheat-Modus zurückgeholt nicht mehr. Die Bewertung entsteht
  einmal beim ersten Zonenwechsel, zählt übrige Sterne als verpasst und ändert sich danach nicht mehr.

### 5.6 Rückruf-Telefon: Extra-Leben

Das Power-up der Hotline, an Stelle des Punkte-Power-ups dort (5.3): ein roter Telefonhörer
(`callback.svg`), der ab und zu klingelt (wackelt). Wer damit herunterfällt, wird „zurückgerufen“.

- **Nur in der Hotline, fest dreimal:** einmal in jedem Drittel der Hotline, ab einer Höhe aus dem Seed
  (feste Plätze, 5.1), nicht in den 50 m an den Grenzen. Wer welche hat, behält sie auch in den Zonen
  darüber, bis zu den nächsten Stürzen.
- **Einsammeln:** Der Spieler hat es dann auf Vorrat, **höchstens zwei** (`MAX_CALLBACKS`, Zähler
  `callbacks`). Jedes steht als Symbol oben links neben dem Lautsprecher und klingelt ab und zu (die zwei
  nicht im Gleichtakt). Sound: zweimal Klingeln. Jedes weitere gibt nur +100 Punkte wie ein Herz bei vollen
  Leben. Wer alle drei einsammelt, ohne zu stürzen, bekommt für das dritte also Punkte.
- **Wirkung:** Fällt der Spieler unten aus dem Bild, kostet das **kein Herz**, sondern ein Telefon, und es
  öffnet sich kein Fallschirm. Stattdessen:
  1. Eine Plattform (die Rettungsplattform, 140 px) erscheint 90 px über dem unteren Bildrand, unter dem
     Spieler, wenn dort Platz ist (nichts direkt daneben, keine Stacheln darüber), sonst am nächsten
     freien Platz.
  2. Ein Hörer fällt an seinem **Spiralkabel** vom oberen Bildrand bis zum Spieler (0,45 s).
  3. Die Schnur zieht den Spieler mit dem Hörer auf dem Kopf hoch auf die Plattform, leicht pendelnd und am
     Ende etwas darüber hinaus und zurück wie ein Gummiband (0,9 s).
  4. Landung: 1 s unverwundbar, der Hörer saust an der Schnur wieder nach oben aus dem Bild.
- Die Kamera bleibt stehen, der Spieler verliert also keine Höhe. Die Kette auf dem Bildschirm geht von der
  Plattform aus lückenlos weiter. Während des Hochziehens schadet nichts (Imps, Exceptions), Steuern und
  Schießen gehen nicht.
- Das Telefon rettet auch das letzte Herz. Wer durch einen Imp das letzte Herz verliert, ist aber tot und
  wird nicht zurückgerufen.
- **Sound:** Klingeln, dann ein aufsteigendes Gleiten beim Hochziehen; bei der Landung „Tapp“ und das
  Klicken eines aufgelegten Hörers.
- **Tests:** Einsammeln bis zwei, jedes weitere gibt Punkte; mit zweien kostet ein Sturz eins; fest dreimal,
  eins pro Drittel der Hotline (feste Plätze); in der Hotline keine Punkte-Power-ups;
  Sturz ohne Herzverlust auf die Plattform am unteren Rand, Kamera unverändert; rettet das letzte Herz;
  nichts schadet beim Hochziehen; Plattform weicht Stacheln aus, die Kette ist von ihr aus erreichbar.

### 5.7 Ticket: Störungen beheben (Professional Service)

Das Sammel-Item von Professional Service, wie der Stern in der Hotline. Jedes eingesammelte Ticket gilt als
abgearbeitet, am Ende der Zone steht z. B. „24 / 30 STÖRUNGEN BEHOBEN!“.

- **Wirkung:** +50 Punkte (`TICKET_BONUS`) mit Score-Popup, und eine behobene Störung.
- **Verpasst:** Ein Ticket, das unten aus dem Bild verschwindet, bleibt **offen**. Holt der Cheat-Modus es
  zurück ins Bild, zählt es nicht mehr als offen.
- **Spawn:** fest `TICKET_COUNT = 25` pro Runde, dazu die 5 Prio-Tickets (5.8), zusammen `TICKET_TOTAL = 30`:
  eins in jedem Fünfundzwanzigstel von 1050 m bis 1850 m, wo genau aus dem Seed (feste Plätze, 5.1),
  mindestens 10 m auseinander. Wer alles erwischt, liest „30 / 30 STÖRUNGEN BEHOBEN!“.
- **Ende von Professional Service:** Mit dem Zonenwechsel bei 2000 m (4.6) steht die Bilanz fest. Tickets,
  die dann noch nicht eingesammelt sind, bleiben offen, Prio-Tickets eskalieren (mit Abzug). Ereignis
  `ticketReport`, Sound „Bericht“ (Stempel und kurzer Jingle). Die Pause zeigt `PROFESSIONAL SERVICE`,
  `GESCHAFFT!`, groß behobene von allen 30 Tickets, `24 / 30` (zählt hoch), `STÖRUNGEN BEHOBEN!` (bei einer
  `STÖRUNG BEHOBEN!`) und darunter einen Balken in **Ampelfarben**, der sich von links füllt: grün behoben,
  gelb offen, rot eskaliert, jeweils anteilig, mit Legende (`24 BEHOBEN · 4 OFFEN · 2 ESKALIERT`). Danach
  entstehen keine Tickets mehr, und eingesammelte zählen nur noch Punkte.
- **HUD:** In Professional Service steht klein das Ticket-Symbol mit `5/30` unter den Herzen, an der Stelle
  der Sterne: behoben von allen 30 (Prio-Tickets eingeschlossen).
- **Game Over:** Der Screen zeigt `24 / 30 STÖRUNGEN BEHOBEN` und denselben Balken. Endet die Runde in
  Professional Service, ist es der Stand bis dahin; der Teil des Balkens für die Tickets, an denen man noch
  nicht vorbei war, bleibt dunkel.
- **Darstellung:** weißes Ticket mit Einkerbungen an den Seiten, blauem Abriss mit Perforation und grauen
  Textzeilen (`ticket.svg`).
- **Tests:** genau 25 Tickets und 5 Prio-Tickets, nur in Professional Service außerhalb der Ränder, mindestens
  10 m bzw. 30 m auseinander. Einsammeln gibt +50 und
  zählt. Unten aus dem Bild bleibt offen, vom Cheat-Modus zurückgeholt nicht mehr. Die Bilanz entsteht einmal
  beim Zonenwechsel nach Professional Service, zählt Übriges als offen bzw. eskaliert und ändert sich danach
  nicht mehr; nach der Hotline zeigt die Pause die Bewertung, nach Professional Service die Bilanz.

### 5.8 Prio-Ticket (Professional Service)

Ein seltenes, dringendes Ticket: ein rotes Ticket mit gelbem Warndreieck, das rot blinkt.

- **Wirkung:** +150 Punkte (`PRIO_BONUS`) und eine behobene Störung, Sound „Prio“ (Stempel und heller Lauf).
- **Verpasst:** Verschwindet es unten aus dem Bild, **eskaliert** es: −100 Punkte (`PRIO_PENALTY`) vom
  `bonus`, Ereignis `escalation`, Sound „Eskalation“ (fallender Zweiton-Alarm). Der Score-Reiter wird kurz
  rot und wackelt (0,6 s), aus ihm fällt rot `ESKALIERT -100` über die gedimmten Zeilen `HI` und `NEXT`
  (wie `HOTFIX -100` und `UPLINK DOWN -100`: jeder Abzug sagt, wofür er ist). Eskalieren mehrere im selben
  Moment, steht dort die Summe (`ESKALIERT -200`); Abzüge verschiedener Art fallen getrennt. Der Score sinkt nie unter 0. Holt der Cheat-Modus
  das Ticket zurück, gibt es die Punkte zurück.
- Fällt der Score durch den Abzug hinter einen Platz der Top 10 zurück, zeigt `NEXT` wieder diesen Platz;
  das gilt nicht als Überholen (kein „Ding-Ding“).
- **Spawn:** fest `PRIO_COUNT = 5` pro Runde, eins in jedem Fünftel von 1050 m bis 1850 m, wo genau aus dem
  Seed (feste Plätze, 5.1), mindestens 30 m auseinander. Sind ein Ticket und ein Prio-Ticket zugleich fällig,
  bekommt das Prio-Ticket die Plattform. Es schwebt wie jedes Power-up über einer Kettenplattform, ist also
  immer erreichbar.
- **Darstellung:** wechselt dreimal pro Sekunde zwischen hell (`ticket-prio.svg`, rotes Glühen dahinter,
  etwas größer) und dunkel (`ticket-prio-off.svg`) und zittert leicht wie ein Alarm.
- **Tests:** +150 beim Einsammeln; unten aus dem Bild −100, eskaliert und genau ein `escalation`-Ereignis;
  der Score bleibt ≥ 0; vom Cheat-Modus zurückgeholt gibt es die Punkte zurück.

### 5.9 Werkzeugkoffer (Operations)

Das Power-up mit Dauer von Operations: Mit dem Koffer repariert man, was sonst wegbricht.

- **Wirkung:** `TOOLBOX_DURATION = 20 s` lang wird jede brechende (braune) Plattform, auf der der Spieler
  landet, **repariert**: Sie wird zu `'repaired'`, trägt sofort und für den Rest der Runde, auch nach dem
  Koffer, und bringt `REPAIR_BONUS = 25` Punkte (Score-Popup, Sound „Reparatur“). Danach brechen braune
  Plattformen wieder. Ein zweiter Koffer füllt die Zeit wieder auf 20 s. Brechende Plattformen gibt es in
  jeder Zone als Köder zwischen den Kettenstufen; repariert werden sie zur zusätzlichen Stufe. Eine
  RAID-Plattform verliert mit Koffer keine Platte, und eine beschädigte wird bei der Landung wieder ganz
  (`REBUILD +25`, 4.11).
- **Mehr zu reparieren:** Operations hat deutlich mehr braune Plattformen als die anderen Zonen
  (`Zone.decoyChance = 60 %` statt `DECOY_CHANCE = 25 %` der Kettenschritte mit Platz für einen Köder):
  gemessen im Schnitt 51 statt 20 pro Durchgang (39 bis 65, über 100 Seeds). Die Stacheln werden dadurch
  nicht mehr (4.4): Ihr Anteil an den Ködern sinkt im selben Maß. Ohne Koffer sind es Fallen wie überall,
  mit Koffer viele Gelegenheiten für +25.
- **Spawn:** nur in Operations (4000–5000 m), und zwar **garantiert zweimal**: einmal in jeder Hälfte der
  Zone, ab einer Höhe aus dem Seed (feste Plätze, 5.1: 4050–4350 m und 4500–4800 m). Auch der
  Raketenrucksack sammelt ihn ein (5.4). Läuft er beim Zonenwechsel noch, gilt er in der
  nächsten Zone weiter.
- **Darstellung:** blauer Koffer mit Griff, gelbem Schloss und weißem Schraubenschlüssel (`toolbox.svg`).
  Solange er läuft, trägt die Figur ihn klein vorn, brechende Plattformen haben einen pulsierenden gelben
  Rahmen („reparierbar“), und unter den Herzen läuft ein blauer Balken mit Koffer-Symbol ab, in den letzten
  `TOOLBOX_WARNING = 3 s` blinken Balken und Koffer. Reparierte Plattformen sind die braunen mit einem
  verschraubten Blech über dem Riss (`platform-repaired.svg`).
- **Sound:** Koffer auf (Klappern und Ratsche nach oben), Reparatur (zwei Ratschen-Klicks und ein „Kling“),
  Koffer zu, wenn die Zeit um ist.
- **Tests:** Einsammeln startet 20 s; eine brechende Plattform wird bei der Landung repariert (+25, trägt,
  kein `break`), bleibt nach Ablauf repariert, und eine neue bricht wieder; ein zweiter Koffer füllt auf; nur
  in Operations, genau zwei, einer pro Hälfte, ab der Höhe aus dem Seed.

### 5.10 Remote-Laptop: Fernwartung (Professional Service)

Das Power-up mit Dauer von Professional Service, das Gegenstück zum Werkzeugkoffer (5.9): Wer den Laptop
einsammelt, arbeitet Tickets per **Fernwartung** ab.

- **Wirkung:** `REMOTE_DURATION = 15 s` lang schießt der Laptop der Figur **VPN-Tunnel** zu den Tickets im
  Bild, einen nach dem anderen, alle `TUNNEL_INTERVAL = 0,35 s` einen: zuerst Prio-Tickets (sie würden
  eskalieren), sonst das unterste (es verlässt das Bild als nächstes). Ein Tunnel braucht
  `TUNNEL_TIME = 0,25 s` bis zum Ticket; dann ist es **dort, wo es schwebt, gelöst**, als hätte man es
  eingesammelt (+50 bzw. +150 mit Popup am Ticket, behobene Störung). Tickets über oder unter dem Bild,
  vom Raketenrucksack angezogene und andere Power-ups bleiben unberührt. Tunnel, die unterwegs sind, kommen
  auch nach Ablauf noch an. Ein zweiter Laptop füllt die Zeit wieder auf 15 s.
- **Erst unter dem Score-Overlay:** Anvisiert wird ein Ticket erst, wenn es ganz unter dem Overlay am oberen
  Rand ist (`HUD_COVER = 110 px`: Score-Tab, HI und NEXT, SEED, Zonen-Label über dem Höhenmesser). So sieht
  man jedes Ticket, bevor es gelöst wird; die Engine kennt die Grenze als Zahl, ein Test prüft, dass das
  Overlay (`OVERLAY_BOTTOM` in hud.ts, derzeit 106 px) nicht darüber hinausreicht.
- **Spawn:** nur in Professional Service, **garantiert zweimal**, einmal in jeder Hälfte der Zone, ab einer
  Höhe aus dem Seed (feste Plätze, 5.1). Auch der Raketenrucksack sammelt ihn ein (5.4).
- **Darstellung:** Laptop mit türkisem Bildschirm, Mauszeiger und Funkwellen (`laptop.svg`). Solange die
  Fernwartung läuft, hält die Figur ihn aufgeklappt vor sich, und unter den Herzen läuft ein türkiser Balken
  mit Laptop-Symbol ab; in den letzten `REMOTE_WARNING = 3 s` blinken Balken und Laptop. Ein Tunnel ist eine
  leuchtende türkise Röhre vom Laptop zum Ticket, die in 0,25 s hinwächst, mit weißen Datenpaketen, die zum
  Ticket laufen; er liegt unter der Figur, damit der Laptop sichtbar bleibt. Beim Einsammeln steigt
  „FERNWARTUNG“ als Popup auf (im Bild gehalten).
- **Ereignisse:** `{ type: 'laptop', x, y }` beim Einsammeln, `{ type: 'tunnel' }` je Tunnel,
  `{ type: 'remoteEnd' }` am Ende; das gelöste Ticket meldet sich wie eingesammelt (`ticket`/`prio`).
  `PowerUp.tunnel` zählt die Sekunden seit dem Schuss.
- **Sound:** Einsammeln: kurzer Modem-Handshake, dann ein „Verbunden“-Ping. Tunnel: aufsteigendes Zappen
  und Datenrauschen. Ende: Verbindung bricht ab, zwei fallende Pieptöne.
- **Tests:** Einsammeln startet 15 s, ein zweiter füllt auf; ein Tunnel nach dem anderen, Prio zuerst, das
  Ticket wird an seiner Stelle gelöst (Punkte, behobene Störung), nichts über dem Bild und keine anderen
  Power-ups; ein Ticket, das noch einen Pixel unter dem Overlay steckt, wartet; nach 15 s `remoteEnd` und keine Tunnel mehr.

### 5.11 Meilenstein: Projektplan (Projektmanagement)

Das Sammelstück von Projektmanagement, wie die Sterne der Hotline und die Tickets von Professional Service.

- **Wirkung:** `MILESTONE_BONUS = +100` mit Popup, ein **erreichter Meilenstein**. Verpasst (unten aus dem
  Bild) bleibt er offen. `state.milestones` zählt `reached` und `missed`; im Cheat-Modus zurückgeholte
  Meilensteine gelten wieder als offen, nicht als verpasst.
- **Spawn:** nur in Projektmanagement, **garantiert zehnmal** (`MILESTONE_COUNT = 10`), feste Plätze
  (5.1): einer in jedem Zehntel der ersten 850 m der Zone, mindestens 30 m auseinander. Sie werden in der
  Reihenfolge des Plans nummeriert (`PowerUp.milestone`, 1 bis 10). Auch der Raketenrucksack und der
  Teamkollege sammeln sie ein.
- **Darstellung:** rote Fahne mit weißer Gantt-Raute an einem grauen Mast (`milestone.svg`), daneben klein
  die Nummer (`M3`). Im HUD steht unter den Herzen Fahne und Stand: `3/10`.
- **Bilanz bei 3000 m:** Was dann noch im Bild ist, zählt als verpasst, danach ist der Stand fest
  (`final`). Die Pause (4.6) zeigt `7 / 10` (zählt hoch) und `MEILENSTEINE ERREICHT`, darunter einen
  **Fortschrittsbalken** wie einen Vorgang im Gantt-Diagramm, der sich in 1,2 s von links füllt: violett, so
  weit erreicht, mit einer Raute je Meilenstein (rot erreicht, grau offen) und `PROJEKTFORTSCHRITT 70 %`,
  das mitzählt. Mit allen zehn füllt er sich ganz (`100 %`), und sobald er voll ist, kommt darunter
  `PROJEKT ABGESCHLOSSEN!` in Gold, das wie ein Stempel groß hereinkommt und sich setzt. Auf dem
  Game-Over-Screen steht nur die Zeile `7 / 10` mit dem Meilenstein (Stand bis dahin, 2.3); den Balken
  zeigt auch der Rückblick des Finales (4.21).
- **Ereignisse:** `{ type: 'milestone', x, y, points, number }` beim Einsammeln, `{ type:
  'milestoneReport', report }` bei 3000 m (`report = { reached, total }`).
- **Sound:** Einsammeln: Flattern der Fahne, heller Lauf nach oben zu einem gehaltenen Ton. Bilanz: alle
  erreicht „Projekt abgeschlossen“ (Stempel und kurze Fanfare), sonst „Bericht“ wie die Ticket-Bilanz.
- **Tests:** +100 und gezählt; verpasst und im Cheat-Modus zurückgeholt; bei 3000 m wird Übriges verpasst,
  der Report kommt, danach zählt nichts mehr; alle zehn kommen, nummeriert 1 bis 10, über viele Seeds.

### 5.12 Ressource: Teamkollege (Projektmanagement)

Das Power-up mit Dauer von Projektmanagement: Wer die **Ressource** (zwei Köpfe, `buddy.svg`) einsammelt,
bekommt Verstärkung.

- **Wirkung:** `BUDDY_DURATION = 30 s` lang spielt ein **Teamkollege** mit (`state.buddy`, `teamwork`),
  gesteuert vom Spiel, wie ein zweiter Spieler. Was er abschießt und einsammelt, zählt für den Spieler
  (Imp-Bonus, Punkte, Meilensteine, Herzen, auch ein Raketenrucksack). Eine zweite Ressource füllt die Zeit
  wieder auf 30 s. Er kommt beim Zonenwechsel mit auf die Startplattform der nächsten Zone, neben den
  Spieler, und geht, wenn seine Zeit um ist.
- **Bewegung wie ein Spieler:** dieselbe Schwerkraft, Sprungkraft und Laufgeschwindigkeit, um den Bildrand
  herum wie der Spieler. Auf einer Plattform läuft er zu seinem Ziel, aber nicht über die Kante, außer das
  Ziel liegt mindestens `BUDDY_DROP = 40 px` tiefer und kein Sprung bringt ihn hin: dann läuft er über die
  Kante und lässt sich fallen (auch dort, wo unter dem Overlay kein Platz für einen Sprung ist). Nach
  `BUDDY_REACTION = 0,12 s` Stehen springt er auf die Plattform, die ihn seinem Ziel am nächsten bringt,
  wenn sie ihn mindestens 24 px näher bringt und er sie mit dem Sprung erreicht (bis knapp unter den
  Scheitel, seitlich mit 75 % seines Tempos, eine bewegte Plattform dort, wo sie dann ist). In der Luft
  steuert er auf seinen Platz auf dieser Plattform und landet, wenn er von oben auf etwas fällt, das ihn
  trägt. Er springt nur auf Plattformen, auf denen er stehen bleiben kann: nicht auf braune, Stacheln oder
  Federn. Liegt ein Power-up direkt über ihm, springt er auf der Stelle danach (nicht von einer
  Verschwinde-Plattform). Seine Sprünge sind leise.
- **Ziel, der Reihe nach:** (1) ein Imp im Bild (unter dem Overlay), der dem Spieler am nächsten: der Buddy
  geht darunter, mindestens 60 px, und **schießt senkrecht nach oben** wie der Spieler, sobald der Imp
  höchstens 18 px neben ihm ist, alle `BUDDY_FIRE_COOLDOWN = 0,4 s` (Ereignis `buddyShoot`). Fällt er von
  oben auf einen Imp, springt er ihn platt. (2) das Power-up im Bild, das ihm am nächsten ist, sobald es
  ganz unter dem Score-Overlay ist, aber keins, das der Raketenrucksack anzieht oder ein Tunnel löst. (3)
  sonst sein Platz neben dem Spieler (`BUDDY_SIDE = 44 px`, auf der Seite, auf der er ist, oder auf der
  anderen, wenn dort der Bildrand ist), in dieselbe Richtung schauend.
- **Nie unter dem Score-Overlay:** Er kommt höchstens bis `HUD_COVER + BUDDY_HEADROOM` (110 + 28 px) unter
  den oberen Rand, so bleiben auch Hut und Namensschild frei. Seine Sprünge sind dort nur so hoch, dass der
  Scheitel darunter bleibt. Kommt die Kamera herunter (Fallschirm des Spielers), tritt er von seiner
  Plattform und fällt mit.
- **Unendlich viele Fallschirme:** Fällt er unten aus dem Bild, springt er sofort vom unteren Rand wieder
  hoch, unter seinem Ziel und etwa bis zu dessen Höhe (mindestens 200 px), mit einem „Boing“ (Ereignis
  `buddyReturn`). Das kostet nichts. So holt er den Spieler auch ein, wenn der schneller klettert.
- **Löst Plattformen aus wie ein Spieler** (`buddyLand`): Eine braune bricht unter ihm, er fällt hindurch
  (mit laufendem Werkzeugkoffer repariert er sie, +25). Eine bröckelnde beginnt zu bröckeln, eine
  Verschwinde-Plattform ist weg, wenn er abspringt. Eine Feder wirft ihn hoch (bis unter das Overlay),
  Stacheln auch, sie tun ihm aber nicht weh. Durch eingefrorene Wolken fällt er wie der Spieler. Auf einem
  **Kalender** hat er sein eigenes **Meeting**: `MEETING_DURATION = 3 s` sitzt er still (schießen kann er
  dabei), mit derselben Sprechblase „OH GOTT, SCHON WIEDER EIN MEETING!“ und ihrem Balken über dem
  Namensschild; wo dafür unter dem Overlay kein Platz ist, steht sie neben ihm, auf der Seite mit mehr
  Platz. Steht er im Meeting neben dem Spieler, der auch eins hat, spricht dessen Blase für beide. Ereignis
  `buddyMeeting`. Imps und Exceptions schaden ihm nicht.
- **Raketenrucksack:** Sammelt der Spieler oder der Kollege einen ein, bekommen beide einen
  (`buddy.jetpack`): Er fliegt wie der Spieler mit `JETPACK_SPEED` nach oben, lenkt zu seinem Ziel, landet
  nirgends und schießt nicht, unterhalb des Overlays, mit Rucksack und Flamme auf dem Rücken. Danach bekommt
  er einen Sprung.
- **Wer hilft:** **Platz 1 der Bestenliste**, mit dessen Skin (Farben, Hut, Brille) und dessen Namen auf
  einem Namensschild über dem Kopf (`buddy.ts`, `buddyLook`). Ist der Spieler selbst Platz 1, hilft
  **Platz 2**. Derselbe Spieler heißt wie im Backend (`PlayerName`): Leerzeichen am Rand und doppelte
  Leerzeichen zählen nicht, Groß- und Kleinschreibung schon. Hat der Helfer keinen gespeicherten Skin,
  kommt er in der Standardfigur. Gibt es keinen, hilft ein Kollege mit zufälligem Namen (`BUDDY_NAMES`) und
  zufälligem Skin. Das steht für die ganze Runde fest. Die Engine weiß davon nichts; die Sprites des
  Kollegen werden wie die des Spielers umgefärbt (`Sprites.setBuddySkin`).
- **Spawn:** nur in Projektmanagement, **garantiert zweimal**, einmal in jeder Hälfte der Zone (feste
  Plätze, 5.1).
- **Darstellung:** die Figur im Skin des Helfers, hinter dem Spieler, in den Posen des Spielers: stehen,
  springen, fallen, schießen (Nase nach oben), mit Raketenrucksack. Unter den Herzen läuft ein violetter Balken mit dem
  Ressourcen-Symbol ab; in den letzten `BUDDY_WARNING = 3 s` blinken Balken und Kollege. Popups:
  `VERSTÄRKUNG!` beim Einsammeln, `TSCHÜSS!`, wenn er geht.
- **Ereignisse und Sound:** `{ type: 'buddy', x, y }`: Abklatschen und ein freundliches „Hey!“ nach oben.
  `buddyShoot`: der Schuss des Spielers, etwas höher und leiser. `buddyReturn`: das „Boing“ der Feder, etwas
  höher. `buddyMeeting`: der Meeting-Ton des Spielers, etwas höher und leiser. Was er bricht oder
  verschwinden lässt, klingt wie beim Spieler (`break`, `vanish`, `spring`). `{ type: 'buddyEnd', x, y }`:
  zwei weiche, fallende Töne („Bye-bye“).
- **Tests:** 30 s ab dem Einsammeln, eine zweite füllt auf; fällt und landet; stellt sich neben den
  Spieler; klettert von Plattform zu Plattform zu ihm, wartet vorher kurz; sammelt auf einer anderen
  Plattform ein und springt nach einem Power-up über sich; nie unter dem Overlay (auch mit Namensschild),
  auch nicht, wenn die Kamera herunterkommt; springt von unten zurück; hält beim Davonklettern des
  Spielers mit (immer im Bild, nie unter dem Overlay); schießt Imps von unten ab, höchstens alle 0,4 s;
  springt auf Imps; bricht braune Plattformen (mit Koffer repariert er sie), lässt bröckeln und
  verschwinden, Federn und Stacheln werfen ihn hoch (ohne Schaden), ein Kalender hält ihn 3 s im Meeting,
  der Spieler hat keins; springt nur auf Plattformen, auf denen er stehen kann, und läuft für ein tieferes
  Ziel über die Kante; ein Raketenrucksack für beide, egal wer ihn einsammelt; lässt Verdecktes und
  Angezogenes liegen; geht nach 30 s; Zonenwechsel nimmt ihn mit. `buddyLook`: Platz 1, Platz 2 wenn man
  selbst Platz 1 ist (Namensvergleich wie im Backend), ohne Skin die Standardfigur, sonst zufällig.

### 5.13 Commit: Git-Graph (Development)

Das Sammelstück von Development, wie Sterne, Tickets und Meilensteine. Jeder eingesammelte Commit ist
gemergt; am Ende der Zone zeichnet sich daraus ein Git-Graph.

- **Wirkung:** `COMMIT_BONUS = +50` mit Popup, darunter klein der Kurz-Hash des Commits (`a743c91`,
  `PowerUp.hash`, 7 Hex-Zeichen aus dem Seed), ein **gemergter Commit**.
- **Verpasst:** Ein Commit, der unten aus dem Bild verschwindet, ist **nicht gepusht**. `state.commits`
  zählt `merged` und `missed`, die Release-Tags (5.14) eingeschlossen; im Cheat-Modus zurückgeholte gelten
  wieder als offen, nicht als verpasst.
- **Spawn:** nur in Development, fest `COMMIT_COUNT = 25`, dazu die 5 Release-Tags, zusammen
  `COMMIT_TOTAL = 30`: einer in jedem Fünfundzwanzigstel von 3050 m bis 3850 m, wo genau aus dem Seed
  (feste Plätze, 5.1), mindestens 10 m auseinander. Auch Raketenrucksack, Teamkollege und Claude Code (5.15)
  sammeln sie ein.
- **Darstellung:** ein Ring wie die Knoten im Hintergrund, 18 px, in einer Branch-Farbe (blau, rot, lila
  oder grün aus dem Seed; `commit-blue.svg`, `-red`, `-violet`, `-green`). Damit man ihn nicht für einen
  Knoten des Bilds hält, hat er anders als diese einen weißen Kern und einen hellen Schein und wippt wie
  jedes Power-up; im Spiel geprüft, er ist von den Knoten gut zu unterscheiden.
- **HUD:** In Development steht unter den Herzen ein Ring mit `5/30`, an der Stelle der Sterne: gemergt
  von allen 30, Release-Tags eingeschlossen.
- **Bilanz bei 4000 m:** Was dann noch nicht eingesammelt ist, zählt als nicht gepusht, Release-Tags als
  verpasst (mit Abzug, 5.14); danach ist der Stand fest (`final`). Die Pause (4.6) zeigt `DEVELOPMENT` /
  `GESCHAFFT!`, `23 / 30` (zählt hoch) und `COMMITS GEMERGT` (bei einem `COMMIT GEMERGT`), darunter den
  **Git-Graph** der Zone: eine waagrechte blaue Linie `main`, darüber von links nach rechts alle 30
  Sammelstücke in der Reihenfolge, in der sie lagen (Commits als Ringe, 8 px, etwa 11 px Abstand;
  Release-Tags als kleine gelbe Schilder). Er zeichnet sich in 1,2 s von links: Gemergte sitzen in ihrer
  Farbe auf einem kurzen Branch, der in einer S-Kurve in `main` zurückläuft; nicht gepushte bleiben grau auf
  einem Branch, der abbricht; ein verpasstes Release-Tag wird zum roten Schild `hotfix`. Darunter die Legende
  `23 GEMERGT · 7 NICHT GEPUSHT`. Mit allen fünf Release-Tags kommt danach in Gold
  `RELEASE AUSGELIEFERT!` und setzt sich wie ein Stempel (wie `PROJEKT ABGESCHLOSSEN!`, 5.11). Bei
  „Bewegung reduzieren“ steht der Graph sofort fertig da.
- **Game Over:** Der Screen zeigt dasselbe, auch wenn die Runde in Development endet (Stand bis dahin). Der
  Teil des Graphen für die Stücke, an denen man noch nicht vorbei war, bleibt dunkel.
- **Ereignisse:** `{ type: 'commit', x, y, points, hash }` beim Einsammeln, `{ type: 'commitReport',
  report }` bei 4000 m (`report = { merged, total, tags, items }`; `items` je Stück in der Reihenfolge der
  Höhe: Commit oder Tag, seine Farbe, gemergt, verpasst oder noch offen). Die Lage im Graphen rechnet
  `gitGraph` in `scoreboard.ts`, für die Pause und den Rückblick des Finales (`hud.ts`) gleich.
- **Sound:** Einsammeln: trockenes Tastatur-„Klack“ und ein heller Blip („committed“), kürzer als die
  Punkte. Bilanz: „Bericht“ wie die Ticket-Bilanz; mit allen Release-Tags danach „Release“.
- **Tests:** genau 25 Commits und 5 Release-Tags, nur in Development außerhalb der Ränder, mindestens 10 m
  bzw. 30 m auseinander, über viele Seeds; gleicher Seed, gleiche Hashes. +50 und gezählt; unten aus dem
  Bild nicht gepusht, im Cheat-Modus zurückgeholt wieder offen. Die Bilanz entsteht einmal bei 4000 m, zählt
  Übriges als nicht gepusht und ändert sich danach nicht mehr; `items` stimmt mit der Reihenfolge überein.

### 5.14 Release-Tag (Development)

Ein seltenes Sammelstück zwischen den Commits, wie das Prio-Ticket zwischen den Tickets: ein gelbes
Versionsschild wie die Tags im Hintergrund.

- **Wirkung:** `TAG_BONUS = +150` mit Popup, zählt als gemergt (eins der 30).
- **Nummeriert:** von unten nach oben `v4.3.0` bis `v4.3.4` (`PowerUp.tag`, 1 bis 5); die Version steht
  auf dem Schild.
- **Verpasst: Hotfix.** Verschwindet ein Tag unten aus dem Bild, muss ein Hotfix her: `TAG_PENALTY = −100`
  vom `bonus`, genau wie die Eskalation des Prio-Tickets (5.8). Der Score-Reiter wird kurz rot und wackelt,
  aus ihm fällt rot `HOTFIX -100`; mehrere im selben Moment ergeben die Summe. Der Score sinkt nie unter 0;
  holt der Cheat-Modus das Tag zurück, gibt es die Punkte zurück. Ereignis `hotfix`.
- **Spawn:** fest `TAG_COUNT = 5`, eins in jedem Fünftel von 3050 m bis 3850 m, wo genau aus dem Seed
  (feste Plätze, 5.1), mindestens 30 m auseinander. Sind ein Commit und ein Tag zugleich fällig, bekommt das
  Tag die Plattform.
- **Darstellung:** gelbes Schild mit abgerundeten Ecken, heller Glanzkante und dunkler Schrift (`v4.3.1`),
  64 × 20 (breit genug für die Version in der Arcade-Schrift), wippend wie jedes Power-up (`tag.svg`, die
  Version zeichnet `render.ts` darauf). Die Tags im Hintergrundbild sehen fast genauso aus, deshalb ist es
  auffälliger als jedes andere Sammelstück: Dahinter drehen sich langsam zehn goldene Lichtstrahlen (46 px
  lang) in einem gelben Schein, der pulsiert; um das Schild funkeln drei weiße Sterne, und alle 1,2 s läuft
  ein Glanz darüber. Die Trefferbox ist so groß wie das Schild (`TAG_BOX`), für Spieler, Teamkollege und
  Agent.
- **Sound:** Einsammeln: Sektkorken-„Plopp“ und ein kurzer heller Akkord. Hotfix: zwei tiefe, kratzige Töne
  wie ein gescheiterter Build.
- **Tests:** +150 beim Einsammeln; nummeriert 1 bis 5 von unten nach oben; unten aus dem Bild −100 und genau
  ein `hotfix`-Ereignis; der Score bleibt ≥ 0; im Cheat-Modus zurückgeholt gibt es die Punkte zurück; mit
  allen fünf meldet die Bilanz `RELEASE AUSGELIEFERT!`.

### 5.15 Claude Code: Agent-Modus (Development)

Das Power-up mit Dauer von Development: Wer **Claude Code** einsammelt, lässt eine Weile den Agenten spielen.

- **Erst fragen:** Beim Einsammeln fragt Claude Code wie im Terminal um Erlaubnis: unten im Bild steht ein
  Feld mit dem Maskottchen, `Darf Claude springen?`, darunter die Antwort `> Ja, nicht mehr fragen` (das
  `>` blinkt) und klein `(springen zum Bestätigen)`. Bis dahin spielt der Spieler ganz normal weiter, mit
  allen Gefahren (`Agent.asking`); die Zeit läuft noch nicht. Ein **neuer Druck auf Springen** bestätigt:
  Das Feld verschwindet, und erst jetzt beginnen Agent-Modus und Zeit. Eine Sprungtaste, die beim
  Einsammeln schon gehalten war, zählt erst, wenn sie losgelassen und wieder gedrückt wird
  (`Agent.jumpHeld`); sonst stimmte man aus Versehen zu.
- **„Nicht mehr fragen“:** Wie die Antwort sagt, fragt ein zweites Claude Code in derselben Runde nicht noch
  einmal (`state.agentAllowed`), es spielt sofort.
- **Wirkung:** `AGENT_DURATION = 15 s` lang steuert das Spiel die Figur (`state.agent`, Restsekunden).
  Laufen, Springen und Schießen übernimmt der Agent, der Spieler sieht zu. Was der Agent einsammelt und
  abschießt, zählt wie immer. Ein zweites Claude Code füllt die Zeit wieder auf 15 s. (Erst waren es 12 s
  ohne Frage.)
- **Abbrechen:** Ein neuer Druck auf eine Taste der Steuerung (Laufen, Springen, Schießen) oder auf **Esc**
  beendet den Agent-Modus sofort und gibt die Steuerung zurück; die Restzeit verfällt. Eine Taste, die beim
  Einsammeln schon gehalten war, zählt nicht, sonst bräche er sofort wieder ab.
- **Wie der Agent spielt:** mit der Wegfindung des Teamkollegen (5.12): dieselbe Sprungplanung (nur auf
  Plattformen, auf denen man stehen bleiben kann, eine bewegte dort, wo sie bei der Landung ist,
  `platformAt`, 4.9), dasselbe Laufen und Fallenlassen über die Kante, dasselbe Zielen. Sie ist dafür vom
  Objekt des Kollegen gelöst: `bestLanding`, `landingOn` und `impAbove` in `engine.ts` arbeiten für beide.
  Ziele der Reihe nach:
  1. das Power-up im Bild, das ihm am nächsten ist, sobald es ganz unter dem Score-Overlay ist;
     Release-Tags zuerst, denn verpasst kosten sie Punkte;
  2. sonst **nach oben**: die höchste Plattform, die er mit einem Sprung erreicht.

  Imps jagt er nicht. Er schießt aber jeden ab, der über ihm ist und höchstens 18 px neben ihm (mit der
  normalen Schussrate, `FIRE_COOLDOWN`), und springt einen platt, wenn er von oben auf ihn fällt.

  Beim Umsetzen dazugekommen, damit er nirgends hängen bleibt:
  - **Geduld:** Steht er `AGENT_PATIENCE = 1 s` auf einer Plattform, ohne ein Power-up als Ziel
    erreichen zu können (etwa eins, an das nur eine Feder heranbringt), lässt er es für den Rest seiner
    Zeit liegen (`Agent.ignored`) und nimmt das nächste Ziel.
  - **Im Sprung** hält er an seiner geplanten Landung fest, solange sie noch erreichbar ist (ohne den
    Sicherheitsabstand der Planung, sonst verlöre er sie durch die Zeitschritte); erst sonst plant er neu.
  - **Nach unten** springt er nicht auf eine Plattform direkt unter seiner eigenen, sondern läuft zur
    näheren Kante und lässt sich fallen.

  Gemessen über 40 Seeds: In 12 s steigt er mindestens 206 m, im Mittel etwa 240 m (in 15 s entsprechend
  mehr).
- **Unverwundbar:** Wie beim Raketenrucksack wirken Imps, Exceptions und Stacheln nicht. Danach ist die
  Figur 1 s unverwundbar (`LANDING_INVULNERABILITY`), damit die Übergabe fair ist.
- **Sturz:** Fällt die Figur trotzdem unten aus dem Bild, kostet das nichts: Sie springt wie der
  Teamkollege vom unteren Rand zurück, unter ihr Ziel, mit einem „Boing“. Kein Herz, kein Rückruf-Telefon,
  kein Fallschirm. So bezahlt der Spieler nie für einen Fehler des Agenten.
- **Mit anderen Power-ups:** Mit Raketenrucksack fliegt die Figur wie gewohnt, der Agent lenkt zum nächsten
  Power-up, seine Zeit läuft weiter. Der Teamkollege spielt daneben wie sonst. Beim Zonenwechsel läuft der
  Agent-Modus weiter, in der Pause steht seine Zeit still. Im Cheat-Modus (Fliegen) steuert der Spieler
  selbst; die Zeit läuft trotzdem ab.
- **Darstellung:**
  - Power-up: das Maskottchen von Claude Code, die kleine Pixelfigur in Claudes Orange mit zwei
    Augenschlitzen, Ärmchen und vier Beinchen (`agent.svg`). Für sie und alles um den Agenten kommt die
    Farbe `PALETTE.claude` (`#d97757`) in die Palette.
  - Beim Einsammeln steigt `CLAUDE CODE` als Popup auf, und unten erscheint die Frage (siehe oben).
  - Solange er läuft, steht über der Figur eine Statuszeile im Terminal-Stil, im Bild gehalten wie die
    Meeting-Blase (4.8): ein oranger Stern, der sich dreht (`✻`), ein Verb mit `…`, das alle 2 s wechselt
    (`Committing…`, `Refactoring…`, `Debugging…`, `Pondering…`, `Shipping…`), und klein
    `(esc zum Abbrechen)`. Die Figur hat einen dünnen Schein in Claudes Orange. Die Arcade-Schrift hat weder `✻`
    noch `…`: `render.ts` zeichnet den Stern selbst (sechs Strahlen) und schreibt `...`.
  - Unter den Herzen läuft ein Balken in Claudes Orange mit dem Maskottchen ab; in den letzten
    `AGENT_WARNING = 3 s` blinken Balken und Statuszeile.
  - Am Ende steigt `FERTIG!` auf, nach einem Abbruch `ABGEBROCHEN`.
- **Spawn:** nur in Development, **garantiert zweimal**, einmal in jeder Hälfte der Zone, ab einer Höhe aus
  dem Seed (feste Plätze, 5.1). Auch Raketenrucksack und Teamkollege sammeln es ein.
- **Ereignisse und Sound:** `{ type: 'agent', x, y }` beim Einsammeln: schnelles Tippen und ein weiches
  „Pling“, die Frage. `{ type: 'agentStart' }` beim Ja (oder sofort, wenn er nicht mehr fragt): ein
  Enter-Klick. Solange er läuft, leises, unregelmäßiges Tippen unter der Musik (`agentLoop`, etwa 15,7 s;
  es endet mit ihm, beim Zonenwechsel und beim Tod und beginnt nach der Pause neu). `{ type: 'agentEnd', interrupted }`: nach
  Ablauf ein kurzer Dreiklang („Done“), nach Abbruch ein kurzer Klick. `{ type: 'agentReturn', x }`: der
  Sprung von unten zurück, mit dem „Boing“ der Feder. Den Abbruch meldet `GameScreen.tsx` als
  `Input.interrupt`: ein neuer Tastendruck der Steuerung oder Esc, keine Wiederholung einer gehaltenen
  Taste und nicht, solange das Lautstärke-Menü offen ist.
- **Tests:** Erst fragt er: Der Spieler steuert selbst, Imps schaden, die Zeit steht; eine gehaltene
  Sprungtaste bestätigt nicht, ein neuer Sprung schon (`agentStart`), und dieser Druck bricht nicht gleich
  wieder ab; nach dem Ja fragt ein zweites nicht mehr. 15 s ab dem Ja, ein zweites füllt auf; ohne Eingabe
  steigt die Höhe; der Agent holt ein
  Power-up im Bild, ein Release-Tag vor einem Commit, und schießt einen Imp über sich ab; Imps, Exceptions
  und Stacheln schaden nicht; ein Sturz kostet weder Herz noch Rückruf-Telefon; ein neuer Tastendruck oder
  Esc bricht ab (`interrupted: true`), eine beim Einsammeln gehaltene Taste nicht; nach Ablauf `agentEnd`
  und 1 s Unverwundbarkeit; nur in Development, genau zwei, eins pro Hälfte; der Teamkollege spielt mit der
  gelösten Wegfindung wie bisher (seine Tests bleiben grün).

### 5.16 Patchkabel (Operations)

Das Sammelstück von Operations, wie Sterne, Tickets, Meilensteine und Commits. Jedes eingesammelte Kabel
patcht einen Port; am Ende der Zone füllt sich daraus ein Patchpanel.

- **Wirkung:** `CABLE_BONUS = +50` mit Popup, darunter klein der Port, in den es gehört (`PP-03:12`,
  `PowerUp.port`: eins der sechs Panels des Hintergrunds, Port 1 bis 24, aus dem Seed), wie der Hash beim
  Commit.
- **Verpasst:** Ein Kabel, das unten aus dem Bild verschwindet, lässt seinen Port **offen**. Es kostet
  nichts. `state.cables` führt jedes Kabel und jeden Uplink (5.17) in der Reihenfolge, in der er liegt:
  gepatcht, verpasst oder noch offen; im Cheat-Modus zurückgeholte gelten wieder als offen.
- **Spawn:** nur in Operations, fest `CABLE_COUNT = 25`, dazu die 5 Glasfaser-Uplinks, zusammen
  `CABLE_TOTAL = 30`: eins in jedem Fünfundzwanzigstel von 4050 m bis 4850 m, wo genau aus dem Seed (feste
  Plätze, 5.1), mindestens 10 m auseinander. Port und Farbe kommen aus einem eigenen Zufallsstrom
  (`cablePort`), gleicher Seed, gleiche Ports. Auch Raketenrucksack, Teamkollege und Claude Code sammeln
  sie ein.
- **Darstellung:** ein RJ45-Stecker nach oben (durchsichtiges Gehäuse, goldene Kontakte), darunter der
  Knickschutz in der Kabelfarbe und ein Stück Kabel, das herunterhängt, mit einem Schein in seiner Farbe
  (`cable-blue.svg`, `-red`, `-green`, `-yellow`, `-violet`, `-white`, 24 × 24). Die sechs Farben sind die
  der Kabel im Hintergrund (`PATCH_COLORS`). Das hängende Kabel und das Wippen unterscheiden es von den
  Ports und Steckern des Bilds.
- **HUD:** In Operations steht unter den Herzen ein Stecker mit `5/30`, an der Stelle der Sterne:
  gepatcht von allen 30, Uplinks eingeschlossen.
- **Bilanz bei 5000 m:** Was dann noch nicht eingesammelt ist, bleibt offen, Uplinks bleiben down (mit
  Abzug, 5.17); danach ist der Stand fest (`final`). Die Pause (4.6) zeigt `OPERATIONS` / `GESCHAFFT!`,
  `27 / 30` (zählt hoch) und `PORTS GEPATCHT`, darunter das Patchpanel **`PP-07`** im Stil der Panels im
  Hintergrund: dunkle Blende mit Schrauben an den Ohren, wie ein echtes Panel mit zwei Modulen. Links die
  **25 Kupfer-Ports** in zwei Reihen (13 und 12, `PANEL_COLUMNS`), rechts hinter einer Fuge der
  **Uplink-Block** mit Überschrift `UPLINK` in Orange: 5 LC-Duplex-Ports (türkis, je zwei Öffnungen), 3 oben
  und 2 mittig darunter (`UPLINK_COLUMNS`). Jeder Block in der Reihenfolge, in der seine Stücke lagen. In
  1,2 s füllen sie sich in der Reihenfolge, in der die Stücke lagen: ein gepatchter Kupfer-Port mit dem
  Stecker in seiner Farbe, einem herunterhängenden Kabelstück und grüner LED darüber; ein gepatchter Uplink
  mit zwei hellen LC-Steckern, orangem Schein und hängender oranger Faser; ein offener Port bleibt leer, mit
  roter LED. Darunter die Legende, erst Kupfer, dann Uplinks: `23 GEPATCHT · 2 OFFEN · 4/5 UPLINKS`. Mit
  allen fünf Uplinks kommt danach in Gold `SLA ERFÜLLT!` und setzt sich wie ein Stempel (wie
  `RELEASE AUSGELIEFERT!`, 5.13).
- **Game Over:** Der Screen zeigt dasselbe Panel als Grafik, auch wenn die Runde in Operations endet (Stand
  bis dahin; Ports, an denen man noch nicht vorbei war, bleiben leer).
- **Ereignisse:** `{ type: 'cable', x, y, points, port }` beim Einsammeln, `{ type: 'cableReport', report }`
  bei 5000 m (`report = { patched, total, uplinks, items }`; `items` je Stück in der Reihenfolge der Höhe:
  Kupferkabel oder Uplink, seine Farbe, gepatcht, verpasst oder offen). Die Lage im Panel rechnet
  `patchPanel` in `scoreboard.ts`, für die Pause und den Rückblick des Finales (`hud.ts`) gleich.
- **Sound:** Einsammeln: die Rastnase des Steckers klickt ein, dann zwei schnelle Blips (Link ist da).
  Bilanz: „Bericht“; mit allen Uplinks danach „SLA“: Stempel und Fanfare.
- **Tests:** genau 25 Kabel und 5 Uplinks, nur in Operations außerhalb der Ränder, über viele Seeds;
  Ports `PP-01:01` bis `PP-06:24`, Farben aus `CABLE_COLORS`; gleicher Seed, gleiche Ports. +50 mit Port;
  unten aus dem Bild offen, im Cheat-Modus zurückgeholt wieder offen. Die Bilanz entsteht einmal bei
  5000 m und ändert sich danach nicht mehr; überspringt der Cheat-Modus die Zone, wird sie still
  abgeschlossen.

### 5.17 Glasfaser-Uplink (Operations)

Das seltene Sammelstück zwischen den Patchkabeln, wie das Release-Tag zwischen den Commits: ein
Glasfaser-Patchkabel für einen der Uplink-Ports. Ein Patchpanel hat neben den Kupfer-Ports oft ein paar
Glasfaser-Ports für die Uplinks; so gehört das seltene Stück auf dasselbe Panel wie die Kabel. (Zuerst
war es ein TLS-Zertifikat, das man aber nirgends einsteckt.)

- **Wirkung:** `UPLINK_BONUS = +150` mit Popup, darunter `LINK UP`; zählt als gepatcht (eins der 30) und
  belegt einen der 5 Uplink-Ports des Panels.
- **Verpasst: Uplink down.** Verschwindet ein Uplink unten aus dem Bild, bleibt die Verbindung weg:
  `UPLINK_PENALTY = −100` vom `bonus`, wie Hotfix und Eskalation. Der Score-Reiter wird rot und wackelt, aus
  ihm fällt `UPLINK DOWN -100`. Der Cheat-Modus gibt die Punkte zurück, wenn er ihn zurückholt. Ereignis
  `uplinkDown`.
- **Spawn:** fest `UPLINK_COUNT = 5`, einer in jedem Fünftel von 4050 m bis 4850 m, wo genau aus dem Seed,
  mindestens 30 m auseinander. Sind ein Kabel und ein Uplink zugleich fällig, bekommt der Uplink die
  Plattform.
- **Darstellung:** ein LC-Duplex-Stecker nach oben: zwei helle Steckerkörper mit türkiser Duplex-Klammer,
  aus den Keramik-Ferrulen leuchtet Licht; darunter orange Knickschutze und das orange Duplex-Kabel, das
  herunterhängt, in einem orangen Schein (`uplink.svg`). Orange ist die Farbe von Multimode-Glasfaser und
  keine der sechs Kupferfarben. Darunter eine **Signalanzeige** mit vier Balken: alle vier am oberen
  Bildrand, keiner am unteren, wo der Uplink down geht; beim letzten Balken rot. Nur Optik, sie zeigt, wie
  viel Zeit noch bleibt.
- **Claude Code** holt Uplinks zuerst, wie Release-Tags (5.15).
- **Sound:** Einsammeln: der LC-Stecker klickt ein, der Laser sweept nach oben, dann ein heller Akkord
  (Link up). Verpasst: zwei flache Alarm-Pieptöne und ein fallendes Brummen.
- **Tests:** +150 beim Einsammeln; unten aus dem Bild −100 und genau ein `uplinkDown`; im Cheat-Modus
  zurückgeholt gibt es die Punkte zurück; mit allen fünf meldet die Bilanz `SLA ERFÜLLT!`. Das Panel legt
  Kupfer links und Uplinks rechts in der Reihenfolge, in der sie lagen; die Legende zählt beide getrennt.

### 5.18 USV (Operations)

Das Power-up auf Vorrat von Operations, wie das Rückruf-Telefon der Hotline: eine unterbrechungsfreie
Stromversorgung, wie sie im Serverraum steht.

- **Wirkung:** Der nächste Treffer (Imp, Exception, Stacheln) kostet **kein Herz**: Die USV überbrückt ihn
  und ist verbraucht. Popup `STROMAUSFALL ÜBERBRÜCKT`, Ereignis `upsSave`, kein `hurt` (kein roter Blitz).
  Der Rückstoß und die 2 s Unverwundbarkeit (Blinken) bleiben, damit man nicht gleich wieder getroffen wird.
- **Stromausfall:** Dafür flackert das Bild wie bei einem Stromausfall (`OUTAGE_SECONDS = 0,9 s`): Das Licht
  geht aus (0,1 s, 85 % dunkel), flackert kurz zurück, geht wieder aus (bis 0,42 s) und kommt dann langsam
  zurück. Dunkel wird nur das Spielfeld; das Popup und das HUD laufen auf der USV weiter und bleiben hell.
  Zwei dunkle Phasen, also weniger als drei Blitze pro Sekunde.
  Gegen einen Sturz hilft sie nicht, dafür gibt es Fallschirm und Rückruf-Telefon.
- **Vorrat:** Man hält höchstens `MAX_UPS = 2`; jede weitere gibt +100 Punkte (`heartBonus`), wie ein Herz
  bei vollen Leben. Sie bleibt über Operations hinaus.
- **Spawn:** nur in Operations, fest zweimal, einmal in jeder Hälfte der Zone, ab einer Höhe aus dem Seed
  (feste Plätze, 5.1). Der Werkzeugkoffer (5.9) bleibt daneben.
- **Darstellung:** eine Tower-USV (`ups.svg`): dunkles Gehäuse auf kleinen Füßen, grün hinterleuchtetes
  Display mit vollem Akku und Netzstecker, Power-Taste mit grünem Ring, eine grüne und eine orange
  Status-LED, darunter der Schriftzug `USV` und Lüftungsschlitze; ein grüner Schein hebt sie vom dunklen
  Rack ab. Im HUD steht jede gehaltene
  USV klein oben links in einer zweiten Reihe unter den Rückruf-Telefonen (neben ihnen könnte der
  Score-Reiter sie verdecken); alle 2 s läuft ein Glanz darüber.
- **Sound:** Einsammeln: ein Schalter klickt, der Akku lädt (Brummen, das ansteigt). Überbrückt: das
  Netzbrummen erstirbt, wenn das Licht ausgeht; das Relais schaltet auf Akku um, wenn es zurückflackert,
  dann zwei Pieptöne wie eine USV im Batteriebetrieb.
- **Tests:** Einsammeln bis `MAX_UPS`, danach +100; Stacheln und ein Imp kosten mit USV kein Herz, die USV ist
  weg, der nächste Treffer kostet eins; sie bleibt über die Zonengrenze; nur in Operations, genau zwei. Das
  Flackern beginnt sofort dunkel, hat zwei dunkle Phasen und ist nach 0,9 s vorbei.

### 5.19 Deal (Vertrieb)

Das Sammelstück des Vertriebs, wie Sterne, Tickets, Meilensteine, Commits und Patchkabel: jeder Deal ein
abgeschlossenes Geschäft. Am Ende der Zone fallen sie durch den Sales-Funnel aus dem Hintergrund.

- **Wirkung:** `DEAL_BONUS = +50` mit Popup, darunter klein die Branche des Kunden (`KLINIK-LABOR`,
  `PHARMA`, `LEBENSMITTEL` oder `UMWELT`, `PowerUp.sector`), aus dem Seed mit den Anteilen des Donuts im
  Hintergrund (42, 28, 18 und 12 %), wie der Port beim Patchkabel.
- **Verpasst:** Ein Deal, der unten aus dem Bild verschwindet, ist **verpasst**. Er kostet nichts.
  **Weggeschnappt** vom Konkurrenten (4.15) ist er **verloren** und kostet −100. `state.deals` führt jeden
  Deal und Großauftrag (5.20) in der Reihenfolge, in der er liegt: abgeschlossen, verloren, verpasst oder
  noch offen; im Cheat-Modus zurückgeholte gelten wieder als offen.
- **Spawn:** nur im Vertrieb, fest `DEAL_COUNT = 25`, dazu die 5 Großaufträge, zusammen
  `DEAL_TOTAL = 30`: einer in jedem Fünfundzwanzigstel von 5050 m bis 5850 m, wo genau aus dem Seed (feste
  Plätze, 5.1), mindestens 10 m auseinander. Die Branche kommt aus einem eigenen Zufallsstrom
  (`dealSector`), gleicher Seed, gleiche Branchen. Auch Raketenrucksack, Umsatzkurve, Visitenkarte,
  Teamkollege und Claude Code sammeln sie ein.
- **Darstellung:** `deal.svg` (24 × 24): zwei Hände im Handschlag, ein blauer und ein grauer Ärmel, über
  einem kleinen weißen Vertrag mit Unterschriftszeile, in einem blauen Schein. Dunkle Konturen, damit er sich
  vom hellen Dashboard abhebt.
- **HUD:** Im Vertrieb steht unter den Herzen der Handschlag mit `5/30`, an der Stelle der Sterne:
  abgeschlossen von allen 30, Großaufträge eingeschlossen.
- **Bilanz bei 6000 m:** Was dann noch nicht eingesammelt ist, gilt als verpasst, Großaufträge mit Abzug
  (5.20); danach ist der Stand fest (`final`). Die Pause (4.6) zeigt `VERTRIEB` / `GESCHAFFT!`, `27 / 30`
  (zählt hoch) und `ABGESCHLOSSENE DEALS`, darunter den **Sales-Funnel** im Stil des Bilds: vier
  Trichterstufen `LEADS`, `TERMINE`, `ANGEBOTE` und `DEALS`, nach unten schmaler und kräftiger blau. In
  1,2 s laufen die Deals in der Reihenfolge, in der sie lagen, durch den Trichter: Die Stufen leuchten
  nacheinander auf, ein Handschlag rutscht durch die Mitte nach unten, und in der Stufe `DEALS` füllt sich
  für jeden Deal ein Feld (drei Reihen à zehn): abgeschlossen ein Handschlag (beim Großauftrag gold),
  verloren ein rotes Kreuz, verpasst leer. Darunter die Legende `25 ABGESCHLOSSEN · 3 VERLOREN · 2 VERPASST`.
  Mit allen fünf Großaufträgen kommt danach in Gold `QUOTE ERFÜLLT!` und setzt sich wie ein Stempel (wie
  `SLA ERFÜLLT!`, 5.16).
- **Game Over:** nur eine kompakte Zeile `27 / 30` mit dem Handschlag-Symbol aus dem HUD, ohne Grafik; der
  Funnel bleibt der Pause vorbehalten. Wie bei den anderen Zonen nur, wenn man an einem Deal vorbeikam.
- **Ereignisse:** `{ type: 'deal', x, y, points, sector }` beim Einsammeln, `{ type: 'dealLost', points,
  x, y, snatched }` (weggeschnappt oder verpasster Großauftrag), `{ type: 'dealReport', report }` bei
  6000 m (`report = { closed, total, big, items }`; `items` je Deal in der Reihenfolge der Höhe:
  Großauftrag oder nicht, abgeschlossen, verloren, verpasst oder offen). Report, Legende und Stempel
  rechnet `vertrieb.ts`, gezeichnet wird in `vertriebArt.ts`.
- **Sound:** Einsammeln: zwei kurze Klatscher (Handschlag) und das helle „Ka-ching“ einer Kasse.
  Bilanz: „Bericht“; mit allen Großaufträgen danach „Quote“: Stempel und Fanfare.
- **Tests:** genau 25 Deals und 5 Großaufträge, nur im Vertrieb außerhalb der Ränder, über viele Seeds;
  Branchen aus den vieren, gleicher Seed, gleiche Branchen; +50 mit Branche; unten aus dem Bild verpasst,
  im Cheat-Modus zurückgeholt wieder offen. Die Bilanz entsteht einmal bei 6000 m und ändert sich danach
  nicht mehr; überspringt der Cheat-Modus die Zone, wird sie still abgeschlossen.

### 5.20 Großauftrag (Vertrieb)

Das seltene Sammelstück zwischen den Deals, wie Prio-Ticket, Release-Tag und Uplink: ein großer Vertrag,
der die Quote macht.

- **Wirkung:** `BIG_DEAL_BONUS = +150` mit Popup, darunter `GROSSAUFTRAG`; zählt als abgeschlossener Deal
  (einer der 30) und belegt ein goldenes Feld im Funnel.
- **Verpasst: Deal verloren.** Verschwindet ein Großauftrag unten aus dem Bild, geht er an die Konkurrenz:
  `DEAL_LOST_PENALTY = −100` vom `bonus`, wie Hotfix und Uplink down. Aus dem Score-Reiter fällt
  `DEAL VERLOREN -100`, derselbe Grund wie beim weggeschnappten Deal, weil es dasselbe ist: Der Auftrag ist
  weg. Der Cheat-Modus gibt die Punkte zurück, wenn er ihn zurückholt (einen weggeschnappten nicht, der ist
  fort).
- **Spawn:** fest `BIG_DEAL_COUNT = 5`, einer in jedem Fünftel von 5050 m bis 5850 m, wo genau aus dem
  Seed, mindestens 30 m auseinander. Sind ein Deal und ein Großauftrag zugleich fällig, bekommt der
  Großauftrag die Plattform.
- **Darstellung:** `big-deal.svg`: derselbe Handschlag in Gold über einem Vertrag mit rotem Siegel, in
  einem goldenen Schein, der langsam pulsiert.
- **Claude Code** holt Großaufträge zuerst, wie Release-Tags und Uplinks (5.15).
- **Sound:** Einsammeln: ein volleres „Ka-ching“ mit einem Akkord nach oben. Verloren (verpasst oder
  weggeschnappt): eine kurze Posaune nach unten.
- **Tests:** +150 beim Einsammeln; unten aus dem Bild −100 und genau ein `dealLost`; im Cheat-Modus
  zurückgeholt gibt es die Punkte zurück; mit allen fünf meldet die Bilanz `QUOTE ERFÜLLT!`.

### 5.21 Umsatzkurve (Vertrieb)

Das Power-up mit Dauer des Vertriebs, das Gegenstück zum Preisverfall: die Figur reitet die steile
Umsatzkurve aus dem Bild nach oben.

- **Wirkung:** ein Turbo-Sprung von `CURVE_DURATION = 2,5 s`: Die Figur steigt immer schneller, von
  `CURVE_SPEED_START = 450` auf `CURVE_SPEED_END = 1350 px/s`, zusammen etwa 225 m (der Raketenrucksack
  schafft 270 m in 3 s). Lenkbar wie der Raketenrucksack; keine Plattformen, kein Springen, kein Schießen.
- **Sammelt alles ein:** Wie beim Raketenrucksack (5.4) wird alles angezogen, was auf Höhe der Figur oder
  knapp darüber kommt, über die ganze Breite: Deals, Großaufträge, Herzen. Unverwundbar wie auf dem
  Rucksack: Imps, Exceptions und Stacheln können nichts.
- **Spur:** Hinter der Figur zeichnet sich die Kurve im Stil des Charts: eine grüne Linie mit hellgrüner
  Fläche darunter und weißen Datenpunkten mit grünem Rand, einer alle 0,25 s. Nach dem Ende verblasst sie
  in 1 s. Beim Einsammeln steigt `UMSATZ +23 %` auf.
- **Ende:** ein normaler Sprung und 1 s unverwundbar, wie nach dem Raketenrucksack. Kommt die Kurve
  während eines Raketenrucksacks, fliegt erst der Rucksack zu Ende, dann geht es auf der Kurve weiter.
- **Restzeit:** grüner Balken mit dem Kurven-Symbol unter den Herzen (5.1).
- **Spawn:** nur im Vertrieb, fest zweimal, einmal in jeder Hälfte der Zone (feste Plätze, 5.1).
- **Darstellung:** `curve.svg`: eine weiße Kachel mit grüner, steigender Kurve, Datenpunkten und grünem
  Pfeil nach oben.
- **Teamkollege und Claude Code:** Sammeln sie die Kurve ein, reitet der Spieler sie. Claude Code lenkt
  dabei wie auf dem Raketenrucksack zum nächsten Ziel.
- **Sound:** Einsammeln: „Ka-ching“ und ein schneller Lauf nach oben, der in einen steigenden Ton übergeht,
  solange die Fahrt dauert; am Ende ein heller Akkord.
- **Tests:** steigt in 2,5 s etwa 225 m, immer schneller; lenkbar; sammelt im Vorbeiflug ein; unverwundbar;
  danach ein normaler Sprung; nur im Vertrieb, genau zwei.

### 5.22 Visitenkarte (Vertrieb)

Networking: Wer seine Karte verteilt, dem kommen die Deals entgegen. Der Magnet aus Abschnitt 9, aber nur
für Deals.

- **Wirkung:** `CARD_DURATION = 15 s` lang fliegen Deals und Großaufträge im Umkreis von
  `CARD_RANGE = 140 px` um die Mitte der Figur zu ihr und werden eingesammelt, wie beim Magnet des
  Raketenrucksacks. Andere Power-ups bleiben, wo sie sind. Eine zweite Karte füllt die Zeit wieder auf.
- **Gegen den Konkurrenten:** Ein Deal, der schon fliegt, ist sicher (4.15).
- **Restzeit:** blauer Balken mit dem Karten-Symbol unter den Herzen, blinkt in den letzten 3 s.
- **Spawn:** nur im Vertrieb, fest zweimal, einmal in jeder Hälfte der Zone (feste Plätze, 5.1).
- **Darstellung:** `card.svg`: eine weiße Visitenkarte mit blauem Streifen, Namenszeilen und kleinem
  Logo. Beim Einsammeln steigt `NETWORKING` auf. Solange sie wirkt, zeigt ein gestrichelter Kreis um die
  Figur die Reichweite, und drei kleine Karten kreisen um sie.
- **Sound:** Einsammeln: die Karte schnippt aus dem Etui, ein „Pling“. Läuft ab: zwei fallende Töne wie
  bei der Fernwartung.
- **Tests:** zieht Deals im Umkreis an und sammelt sie ein, weiter entfernte und andere Power-ups nicht;
  15 s, eine zweite füllt auf; nur im Vertrieb, genau zwei.
### 5.23 Roadmap-Item (Produktmanagement)

Das Sammelstück des Produktmanagements, wie Sterne, Tickets, Meilensteine, Commits und Patchkabel: jedes
Post-it ein Feature von der Roadmap-Wand. Am Ende der Zone wandert es über das Kanban-Board nach `DONE`.

- **Wirkung:** `ROADMAP_BONUS = +50` mit Popup, darunter klein das Feature (`PowerUp.feature`), eins der
  zwölf Post-its des Hintergrunds: `ETIKETTEN GRÖSSER`, `HPLC-IMPORT`, `MOBILE SCAN`, `21 CFR PART 11`,
  `ISO 17025`, `AUDIT-TRAIL`, `ANWENDERTREFFEN`, `KUNDENPORTAL`, `SCHULUNG`, `PDF-BEFUND`, `FAVORITEN`,
  `DARK MODE`, aus dem Seed, wie der Port beim Patchkabel. Die Post-it-Farbe (`skin`) ist die des Features
  im Bild: gelb, rosa, blau, grün oder orange.
- **Verpasst:** Ein Item, das unten aus dem Bild verschwindet, bleibt **im Backlog**. Es kostet nichts.
  `state.roadmap` führt jedes Item und jede Kundenzusage (5.24) in der Reihenfolge, in der es liegt:
  umgesetzt, im Backlog oder noch offen; im Cheat-Modus zurückgeholte gelten wieder als offen.
- **Spawn:** nur im Produktmanagement, fest `ROADMAP_COUNT = 25`, dazu die 5 Kundenzusagen, zusammen
  `ROADMAP_TOTAL = 30`: eins in jedem Fünfundzwanzigstel von 6050 m bis 6850 m, wo genau aus dem Seed
  (feste Plätze, 5.1), mindestens 10 m auseinander. Das Feature kommt aus einem eigenen Zufallsstrom
  (`roadmapFeature`), gleicher Seed, gleiche Features. Auch Raketenrucksack, Teamkollege und Claude Code
  sammeln sie ein.
- **Darstellung:** `roadmap-yellow.svg`, `-pink`, `-blue`, `-green`, `-orange` (24 × 24): ein quadratisches
  Post-it, leicht schräg, mit Klebestreifen oben, umgeknickter Ecke und zwei gekritzelten Zeilen, darunter
  ein kleiner Roadmap-Pfeil. Kräftiger als die Pastell-Post-its des Bilds, mit dunkler Kontur und einem
  hellen Schein, damit es sich von der Wand abhebt; es wippt wie die anderen Sammelstücke.
- **HUD:** Im Produktmanagement steht unter den Herzen ein Post-it mit `5/30`, an der Stelle der Sterne:
  umgesetzt von allen 30, Kundenzusagen eingeschlossen.
- **Bilanz bei 7000 m:** Was dann noch nicht eingesammelt ist, bleibt im Backlog, Kundenzusagen mit Abzug
  (5.24); danach ist der Stand fest (`final`). Die Pause (4.6) zeigt `PRODUKTMANAGEMENT` / `GESCHAFFT!`,
  `24 / 30` (zählt hoch) und `UMGESETZTE ROADMAP-ITEMS`, darunter ein **Kanban-Board** auf Karopapier wie
  das Bild: drei Spalten `BACKLOG`, `IN ARBEIT` und `DONE`. Am Anfang kleben alle 30 Post-its im Backlog
  (fünf Reihen à sechs, in der Reihenfolge, in der sie lagen). In 1,2 s wandern die umgesetzten nacheinander
  durch `IN ARBEIT` nach `DONE` und kleben dort in derselben Reihenfolge; die übrigen bleiben blass im
  Backlog, eine gebrochene Kundenzusage mit rotem Kreuz. Darunter die Legende
  `24 UMGESETZT · 6 IM BACKLOG · 4/5 ZUSAGEN`. Mit allen fünf Kundenzusagen kommt danach in Gold
  `ZUSAGEN GEHALTEN!` und setzt sich wie ein Stempel (wie `SLA ERFÜLLT!`, 5.16).
- **Game Over:** nur eine kompakte Zeile `24 / 30` mit dem Post-it-Symbol aus dem HUD, ohne Grafik; das
  Board bleibt der Pause vorbehalten. Wie bei den anderen Zonen nur, wenn man an einem Item vorbeikam.
- **Ereignisse:** `{ type: 'roadmap', x, y, points, feature }` beim Einsammeln, `{ type: 'promiseBroken',
  points }` (verpasste Kundenzusage), `{ type: 'roadmapReport', report }` bei 7000 m (`report = { done,
  total, promises, items }`; `items` je Stück in der Reihenfolge der Höhe: Kundenzusage oder nicht, seine
  Farbe, umgesetzt, im Backlog oder offen). Report, Legende und Stempel rechnet `produktmanagement.ts`,
  gezeichnet wird in `produktmanagementArt.ts`.
- **Sound:** Einsammeln: das Post-it wird abgezogen (kurzes Ratschen) und klebt mit einem hellen „Plopp“.
  Bilanz: „Bericht“; mit allen Kundenzusagen danach „Zusagen gehalten“: Stempel und Fanfare.
- **Tests:** genau 25 Items und 5 Kundenzusagen, nur im Produktmanagement außerhalb der Ränder, über viele
  Seeds; Features aus den zwölf, Farben passend, gleicher Seed, gleiche Features; +50 mit Feature; unten
  aus dem Bild im Backlog, im Cheat-Modus zurückgeholt wieder offen. Die Bilanz entsteht einmal bei 7000 m
  und ändert sich danach nicht mehr; überspringt der Cheat-Modus die Zone, wird sie still abgeschlossen.

### 5.24 Kundenzusage (Produktmanagement)

Das seltene Sammelstück zwischen den Roadmap-Items, wie Prio-Ticket, Release-Tag und Uplink:
ein Feature, das einem Kunden fest zugesagt ist.

- **Wirkung:** `PROMISE_BONUS = +150` mit Popup, darunter `KUNDENZUSAGE`; zählt als umgesetztes Item
  (eins der 30) und klebt im Board als rotes Post-it mit Pin in `DONE`.
- **Verpasst: Zusage gebrochen.** Verschwindet eine Kundenzusage unten aus dem Bild, ist das Versprechen
  gebrochen: `PROMISE_PENALTY = −100` vom `bonus`, wie Hotfix und Uplink down. Aus dem Score-Reiter fällt
  `ZUSAGE GEBROCHEN -100`. Der Cheat-Modus gibt die Punkte zurück, wenn er sie zurückholt.
- **Spawn:** fest `PROMISE_COUNT = 5`, eine in jedem Fünftel von 6050 m bis 6850 m, wo genau aus dem Seed,
  mindestens 30 m auseinander. Sind ein Item und eine Zusage zugleich fällig, bekommt die Zusage die
  Plattform.
- **Darstellung:** `promise.svg`: ein rotes Post-it mit goldenem Pin oben und weißem Ausrufezeichen, in
  einem goldenen Schein, der langsam pulsiert.
- **Claude Code** holt Kundenzusagen zuerst, wie Release-Tags und Uplinks (5.15).
- **Sound:** Einsammeln: der Pin wird eingedrückt („Tock“) und ein heller Akkord nach oben. Gebrochen: zwei
  fallende Töne und ein enttäuschtes „Wah-wah“.
- **Tests:** +150 beim Einsammeln; unten aus dem Bild −100 und genau ein `promiseBroken`; im Cheat-Modus
  zurückgeholt gibt es die Punkte zurück; mit allen fünf meldet die Bilanz `ZUSAGEN GEHALTEN!`.

### 5.25 Kundenlob (Produktmanagement)

Das Schutz-Power-up des Produktmanagements: Ein zufriedener Kunde lobt das Produkt, und für eine Weile
prallt alles ab. Der Schild aus Abschnitt 9.

- **Wirkung:** `PRAISE_DURATION = 10 s` lang kostet kein Treffer ein Herz: Imp von der Seite oder von
  unten, Exception, Stacheln. Der Treffer prallt am Lob ab: Popup `KUNDENLOB!` an der Figur (höchstens
  einmal alle 0,5 s), Ereignis `praiseBlock`, kein `hurt`. Der Rückstoß vom Imp bleibt, damit man nicht in
  ihm hängen bleibt; die Exception ist weg, von Stacheln springt man wie immer ab. Eine zweite Sprechblase
  füllt die Zeit wieder auf.
- **Anders als die USV (5.18):** Die USV liegt **auf Vorrat** (höchstens zwei, auch über die Zone hinaus)
  und fängt genau **einen** Treffer ab, mit Stromausfall-Flackern und 2 s Blinken. Das Kundenlob wirkt
  **sofort und nur auf Zeit**, fängt in diesen 10 s **beliebig viele** Treffer ab, ohne Flackern und ohne
  Blinken, und ist danach weg. Solange es läuft, bleibt eine gehaltene USV unberührt: erst das Lob, dann die
  USV. Gegen einen Sturz hilft keins von beiden.
- **Restzeit:** rosa Balken mit dem Sprechblasen-Symbol unter den Herzen, blinkt in den letzten 3 s.
- **Darstellung:** `praise.svg`: eine weiße Sprechblase mit rosa Rand, darin fünf goldene Sterne und ein
  Herz. Solange es wirkt, umgibt die Figur ein rosa Schimmer aus kleinen Sprechblasen, die um sie kreisen;
  blockt es einen Treffer, leuchtet der Schimmer kurz auf.
- **Spawn:** nur im Produktmanagement, fest zweimal, einmal in jeder Hälfte der Zone (feste Plätze, 5.1).
- **Teamkollege und Claude Code:** Sammeln sie es ein, wirkt es für den Spieler. Unter Claude Code ist die
  Figur ohnehin unverwundbar (5.15); die Zeit läuft trotzdem.
- **Sound:** Einsammeln: kurzer Applaus und ein heller Glockenakkord. Treffer abgeprallt: ein weiches
  „Bong“ wie an einer Gummiwand. Läuft ab: zwei fallende Töne.
- **Tests:** 10 s lang kosten Imp, Exception und Stacheln kein Herz, auch mehrere hintereinander; die USV
  bleibt dabei; danach kostet ein Treffer wieder; eine zweite füllt auf; nur im Produktmanagement, genau
  zwei.

### 5.26 Post-it-Block (Produktmanagement)

Das zweite Power-up mit Dauer des Produktmanagements: Wer einen Block Post-its hat, klebt sich seine
Plattformen selbst.

- **Wirkung:** `NOTES_DURATION = 15 s` lang klebt ein neuer Druck auf **↓** oder **S** ein Post-it direkt
  unter die Füße der Figur, solange sie in der Luft ist: eine Plattform von `POSTIT_WIDTH = 44 px`, mittig
  unter ihr. Wer fällt, landet sofort darauf; wer steigt, kann gleich darauf zurückfallen.
- **Grenzen:** höchstens eins pro `POSTIT_COOLDOWN = 1 s` (ein Druck in dieser Zeit klebt nichts); nur ein
  neuer Druck zählt, nicht das Halten. Jedes Post-it hält `POSTIT_LIFETIME = 3 s`, die letzte Sekunde
  flattert es, dann löst es sich und fällt wie eine gebrochene Plattform. So bleibt es eine Rettung, keine
  Treppe. Es zählt nie zur Kette, trägt nichts und lässt sich nicht reparieren. Im Cheat-Modus klebt
  keins (dort fliegt ↓ nach unten). Läuft der Block ab, halten die geklebten noch ihre Zeit.
- **Restzeit:** gelber Balken mit dem Block-Symbol unter den Herzen, blinkt in den letzten 3 s.
- **Darstellung:** `notes.svg`: ein Block gelber Post-its, das oberste mit umgeknickter Ecke. Das geklebte
  Post-it ist gezeichnet: ein gelbes Rechteck mit dunkler Kontur, Klebestreifen und Schatten; beim
  Flattern hebt sich eine Ecke.
- **Steuerung:** Die Legende der Tasten (Startbildschirm) bekommt **↓ / S: Post-it kleben**.
- **Spawn:** nur im Produktmanagement, fest zweimal, einmal in jeder Hälfte der Zone (feste Plätze, 5.1).
- **Teamkollege und Claude Code:** Sammeln sie den Block ein, wirkt er für den Spieler. Der Teamkollege
  kann auf geklebten Post-its landen wie auf jeder Plattform. Claude Code klebt keine (Stürze kosten unter
  ihm nichts); die Zeit läuft trotzdem, danach kann der Spieler den Rest nutzen.
- **Sound:** Kleben: das Post-it wird abgerissen und klatscht an („Ratsch-Klapp“). Ablösen: ein leises
  Flattern nach unten.
- **Tests:** ein Druck klebt ein Post-it unter die Füße, die Figur landet darauf; ein zweiter Druck vor
  Ablauf der Sekunde klebt keins, danach wieder; nach 3 s fällt es; ohne Block und im Stand klebt keins;
  nur im Produktmanagement, genau zwei.

### 5.27 Zahlen: Bericht an den Chef (Chefsessel)

„Und? Wo sind meine Zahlen?“ fragt der Chef im Hintergrund. Das Sammelstück des Chefsessels sind Berichte
mit Kennzahlen.

- **Wirkung:** `FIGURES_BONUS = +50` mit Popup, darunter die Kennzahl des Berichts, z. B. `EBIT 8,4 %`.
  Oben rechts zählt ein Balkendiagramm mit (`5/30`, die Budget-Ordner eingeschlossen).
- **Kennzahl:** aus dem Seed (wie der Port beim Patchkabel), eine von zwölf: `UMSATZ +12 %`, `EBIT 8,4 %`,
  `MARGE 31 %`, `CASHFLOW +2,1 MIO`, `AUFTRAGSEINGANG +18 %`, `KOSTEN -4 %`, `NPS 62`, `DSO 41 TAGE`,
  `HEADCOUNT 128`, `SLA 99,9 %`, `LIZENZEN +240`, `CHURN 1,8 %`.
- **Verpasst:** Ein fehlender Bericht kostet nichts, im Bericht bleibt sein Balken leer.
- **Spawn:** fest `FIGURES_COUNT = 25`, eine in jedem Fünfundzwanzigstel von 7050 m bis 7850 m, wo genau aus
  dem Seed, über einer stehenden Plattform; dazu 5 Budget-Ordner (5.28). Ein Punkte-Fundstück gibt es im
  Chefsessel nicht mehr (5.3).
- **Bilanz:** nicht in einer Pause (bei 8000 m kommt das Finale), sondern als letzte im Rückblick des
  Finales (4.21), in derselben Darstellung wie die übrigen: `CHEFSESSEL` / `GESCHAFFT!`, `24 / 30` zählt
  hoch, darunter `ZAHLEN GELIEFERT` und der **Bericht an die Geschäftsführung**: ein weißes Blatt
  `BERICHT 2026` mit 25 Balken, die in der Reihenfolge wachsen, in der die Berichte lagen (geliefert in den
  Farben des Symbols, fehlend als leerer, gestrichelter Platz), darunter die Leiste `BUDGET 2027` mit fünf
  Ordnern (geliefert golden, gestrichen grau mit rotem Strich); darunter
  `23 GELIEFERT · 2 FEHLEN · 4/5 BUDGETS`. Mit allen fünf Budget-Ordnern kommt danach `ZAHLEN STIMMEN!` als
  Gold-Stempel, mit Fanfare. Die Daten liegen wie bei den anderen Zonen in `zoneResults` (`figures`).
- **Game Over:** nur die Zeile `24 / 30` mit dem Balkendiagramm (Stand bis dahin, 2.3).
- **Cheat-Sprung über den Chefsessel (Taste 9):** still abgeschlossen; Berichte gelten als verpasst,
  Budget-Ordner werden ohne Anzeige gestrichen, ein Finale gibt es nicht.
- **Darstellung:** `figures.svg`: ein Blatt mit Balkendiagramm (drei Balken in Blau, Grün und Gold) und
  einem roten Pfeil nach oben, oben eine Büroklammer.
- **Ereignisse:** `{ type: 'figures', x, y, points, kpi }` beim Einsammeln, `{ type: 'figuresReport',
  report }` zu Beginn des Finales.
- **Sound:** Einsammeln: Papier raschelt, ein Stempel-„Tock“ und ein heller Ton.
- **Tests:** genau 25 und 5 an festen Plätzen, nur im Chefsessel und außerhalb seiner Ränder; Kennzahlen
  aus dem Seed; +50; die Bilanz mit Legende; Cheat-Sprung still; kein Punkte-Fundstück im Chefsessel.

### 5.28 Budget 2027 (Chefsessel)

Das seltene Sammelstück zwischen den Berichten, wie Release-Tag, Uplink und Großauftrag: der Ordner, der
im Hintergrund auf dem Schreibtisch liegt.

- **Wirkung:** `BUDGET_BONUS = +150`, darunter `BUDGET 2027`; zählt als gelieferte Zahl (eine der 30).
- **Verpasst: gestrichen.** Verschwindet ein Budget-Ordner unten aus dem Bild, ist das Budget gestrichen:
  `BUDGET_PENALTY = −100`, aus dem Score-Reiter fällt `BUDGET GESTRICHEN -100` (Ereignis `budgetCut`). Der
  Cheat-Modus gibt die Punkte zurück, wenn er ihn zurückholt.
- **Spawn:** fest `BUDGET_COUNT = 5`, einer in jedem Fünftel von 7050 m bis 7850 m, wo genau aus dem Seed,
  mindestens 30 m auseinander. Sind ein Bericht und ein Ordner zugleich fällig, bekommt der Ordner die
  Plattform.
- **Darstellung:** `budget.svg`: ein dicker Ringordner wie der Stapel auf dem Schreibtisch, Etikett
  `BUDGET 2027`, in einem goldenen Schein, der langsam pulsiert.
- **Claude Code** holt Budget-Ordner zuerst (5.15).
- **Sound:** Einsammeln: ein schwerer Ordner landet dumpf, dazu ein Akkord nach oben. Gestrichen: kurzes
  Rotstift-Kratzen, dann eine Posaune nach unten.
- **Tests:** +150; verpasst −100 und genau ein `budgetCut`; zurückgeholt gibt es die Punkte zurück; mit allen
  fünf meldet die Bilanz `ZAHLEN STIMMEN!`.

### 5.29 Goldener Fallschirm (Chefsessel)

Wer im Chefsessel fällt, fällt weich: mit Abfindung. Das Power-up auf Vorrat des Chefsessels, wie
Rückruf-Telefon und USV.

- **Wirkung:** Der nächste Sturz unten aus dem Bild kostet **kein Herz**: Der Fallschirm öffnet sich wie in
  3.2 (Rettungsplattform 30 m tiefer, steuerbar), aber in Gold, und es gibt `SEVERANCE = +500` Punkte. Aus
  dem Score-Reiter fällt in Gold `ABFINDUNG +500` (Ereignis `severance`), kein `hurt`, kein roter Blitz. Er
  rettet auch das letzte Herz. Gegen Treffer hilft er nicht.
- **Reihenfolge beim Sturz:** erst der Goldene Fallschirm, dann das Rückruf-Telefon, dann ein Herz (unter
  Claude Code wie bisher keins davon, 5.15). Der Fallschirm zuerst, weil er „den nächsten Sturz“ abfängt
  und ihn dabei belohnt; das seltene Telefon der Hotline bleibt für später.
- **Vorrat:** Man hält höchstens `MAX_GOLDEN_CHUTES = 1`, oben links in einer dritten Reihe unter
  Rückruf-Telefonen und USV; jeder weitere gibt +100 (`heartBonus`). Er bleibt über den Chefsessel hinaus,
  auch im Rentenhimmel: Eine Abfindung verfällt nicht.
- **Spawn:** nur im Chefsessel, fest zweimal, einer in jeder Hälfte der Zone, ab einer Höhe aus dem Seed.
- **Darstellung:** `golden-chute.svg`: ein goldener Schirm über einem Päckchen mit Gurten; geöffnet ist der
  Fallschirm über der Figur golden statt bunt.
- **Sound:** Einsammeln: Münzen klimpern. Abfindung: Fallschirm auf, dazu ein volles „Ka-ching“.
- **Tests:** höchstens einer, der zweite gibt +100; ein Sturz damit kostet kein Herz, gibt +500 und öffnet
  den Fallschirm in Gold; er kommt vor dem Rückruf-Telefon; er bleibt über die Zonengrenze; nur im
  Chefsessel, genau zwei.

### 5.30 Hängematte (Rentenhimmel)

„Mittagsschlaf ✓“: Die Figur liegt in einer gelb-roten Hängematte, die an zwei kleinen Wolken hängt, und
schwebt gemütlich nach oben.

- **Wirkung:** `HAMMOCK_DURATION = 6 s` lang steigt die Figur mit `HAMMOCK_SPEED = 250 px/s`, zusammen
  150 m, also langsamer als der Raketenrucksack (900 px/s, 270 m in 3 s). Lenkbar mit ← →; keine
  Plattformen, kein Springen. Imps, Exceptions und Stacheln können ihr nichts, sie schwebt hindurch.
  Anders als beim Rucksack zieht sie nichts an: Fundstücke holt man durch Lenken.
- **Ende:** ein normaler Sprung und 1 s unverwundbar, wie nach dem Raketenrucksack.
- **Restzeit:** gelber Balken mit dem Hängematten-Symbol unter den Herzen, blinkt in den letzten 3 s.
- **Darstellung:** `hammock.svg`; beim Einsammeln steigt `MITTAGSSCHLAF` auf, über der Figur schweben
  „Z z z“.
- **Sound:** Einsammeln: ein leises Wiegenlied aus vier Tönen; Ende: zwei helle Töne.

### 5.31 Golfschläger (Rentenhimmel)

„Golf um 10?“: ein Abschlag, und die Figur fliegt wie der Ball.

- **Wirkung:** einmal kräftig nach oben mit `GOLF_VELOCITY = 2300 px/s`, also etwa 147 m hoch; eine Feder
  schafft 62 m (1500 px/s). Solange der Abschlag schneller steigt als ein normaler Sprung, können Imps,
  Exceptions und Stacheln nichts. Danach fällt die Figur wie nach jedem Sprung und landet normal.
- **Darstellung:** `golf.svg` (Schläger und Ball auf dem Tee); beim Einsammeln steigt `FORE!` auf, ein
  kleiner Ball fliegt mit.
- **Sound:** „Swoosh“ des Schwungs, „Klack“ beim Treffen, dann ein steigender Pfiff.

### 5.32 Cocktail (Rentenhimmel)

Ein Cocktail mit Schirmchen: Die Figur ist so entspannt, dass sie nichts mehr stresst.

- **Wirkung:** `COCKTAIL_DURATION = 10 s` unverwundbar gegen Imps, Exceptions und Stacheln, ohne Blinken
  und ohne Rückstoß; ein Sturz kostet weiter ein Herz. Der Ehemalige Chef hält einen nicht fest (4.24).
  Ein zweiter Cocktail füllt die Zeit wieder auf.
- **Restzeit:** rosa Balken mit dem Cocktail-Symbol unter den Herzen, blinkt in den letzten 3 s.
- **Darstellung:** `cocktail.svg`; beim Einsammeln steigt `PROST!` auf. Solange er wirkt, hält die Figur
  das Glas in der Hand, und ein rosa Schimmer liegt um sie.
- **Sound:** Eiswürfel klirren, dann ein entspanntes „Aaah“ nach unten; Ende: das Glas wird abgestellt.

### 5.33 Engelsflügel (Rentenhimmel)

Der Endspurt in den Himmel: Die Figur bekommt Flügel und einen Heiligenschein.

- **Wirkung:** `WINGS_DURATION = 7 s` freier Flug: ↑/W/Leertaste nach oben (500 px/s), ↓/S nach unten
  (400 px/s), ohne Taste steigt sie langsam (120 px/s); ← → wie immer. Keine Plattformen, unten aus dem
  Bild fällt sie nicht (sie hält am unteren Rand an). Imps, Exceptions und Stacheln können ihr nichts.
- **Ende:** ein normaler Sprung und 1 s unverwundbar, wie nach dem Raketenrucksack.
- **Restzeit:** weißer Balken mit dem Flügel-Symbol unter den Herzen, blinkt in den letzten 3 s.
- **Claude Code** fliegt damit nach oben und lenkt zu seinem Ziel.
- **Darstellung:** `wings.svg` als Fundstück; im Flug schlagen große weiße Flügel hinter der Figur, über
  dem Kopf schwebt ein goldener Heiligenschein. Beim Einsammeln steigt `HALLELUJA!` auf.
- **Sound:** Einsammeln: Harfe nach oben; Ende: Harfe nach unten.

### 5.34 Angelhaken (Rentenhimmel)

„Beißt was?“: Von oben kommt ein Angelhaken an der Schnur, und die Figur beißt an.

- **Wirkung:** Der Haken kommt in `HOOK_LOWER = 0,4 s` vom oberen Bildrand herunter, die Figur hält still.
  Dann zieht die Schnur sie in `HOOK_PULL = 1,2 s` um `HOOK_LIFT = 60 m` nach oben, leicht pendelnd. Danach
  ein normaler Sprung. Solange sie hängt, können Imps, Exceptions und Stacheln nichts.
- **Darstellung:** `hook.svg` (Haken mit rot-weißem Schwimmer); die Schnur ist eine dünne Linie vom oberen
  Bildrand mit dem Schwimmer darauf, gezeichnet wie die Telefonschnur des Rückrufs (`cord.ts`), nur
  gerade. Beim Einsammeln steigt `BEISST WAS?` auf.
- **Sound:** die Rolle rattert, solange sie zieht, am Ende ein „Plopp“.

### 5.35 Rentenanpassung (Rentenhimmel)

Ein Bescheid mit Siegel: Die Rente steigt.

- **Wirkung:** Alle Punkte, die ab jetzt dazukommen, bringen `PENSION_RAISE = +5 %`, und das stapelt sich
  mit jeder weiteren: nach drei `+15 %`. **Die Höhenpunkte zählen mit:** Im endlosen Rentenhimmel kommen
  die meisten Punkte aus der Höhe, ohne sie wäre die Anpassung kaum etwas wert; und „alle Punkte“ ist
  leichter zu verstehen als eine Ausnahme. Dazu zählen Kills, Fundstücke und `HOLE IN ONE`. Der Zuschlag
  selbst wird nicht noch einmal erhöht, und Abzüge (z. B. nach einem Cheat-Sprung nach unten) bringen
  nichts zurück. Er wird in ganzen Punkten zu `bonus` gezählt, der Rest wartet auf den nächsten Frame.
- **HUD:** oben rechts unter dem Seed `RENTE +15 %` in Gold mit dem Bescheid-Symbol; es bleibt bis zum
  Ende der Runde. Nicht am Platz des Zählers der anderen Zonen: Die NEXT-Zeile reicht bis x = 320 und
  liefe in einen so langen Wert hinein.
- **Seltener als die anderen:** Sie kommt als sechstes Power-up und dann nach jedem zehnten (5.1).
- **Darstellung:** `raise.svg`; beim Einsammeln steigt `RENTE +5 %` auf.
- **Sound:** ein Stempel und ein kurzes „Ka-ching“ mit einer Terz nach oben.

### 5.36 Kaffee & Kuchen (Rentenhimmel)

„Kaffee & Kuchen 15 Uhr“: Tasse und ein Stück Torte, das Punkte-Fundstück des Rentenhimmels.

- **Wirkung:** `CAKE_BONUS = +25` Punkte mit Popup.
- **Spawn:** häufig, mit `CAKE_CHANCE = 10 %` pro Kettenplattform und mindestens 30 m Abstand, nur im
  Rentenhimmel. Es ersetzt dort das Punkte-Power-up (der Platzhalter `pension` entfällt, 5.3).
- **Darstellung:** `cake.svg`.
- **Sound:** Porzellan, ein helles „Kling“.

**Tests (5.30–5.36):** Die Power-ups kommen im Wechsel, im Abstand von 250–400 m aus dem Seed, die
Rentenanpassung als sechste und dann jede elfte; gleicher Seed, gleiche Plätze; nur im Rentenhimmel.
Hängematte steigt 150 m in 6 s, lenkbar, unverwundbar; der Golfschläger schießt höher als eine Feder;
der Cocktail schützt 10 s vor Imp, Exception und Stacheln, nicht vor einem Sturz; Engelsflügel fliegen
hoch, runter und seitwärts, nicht unten aus dem Bild; der Angelhaken zieht 60 m hoch; die
Rentenanpassung gibt +5 % auf neue Punkte (auch Höhe), dreimal +15 %; Kaffee & Kuchen +25; Teamkollege
und Claude Code sammeln alles ein.

## 6. Sound

Sound ist für das Spielgefühl zentral. Jede Aktion des Spielers und jedes wichtige Ereignis bekommt einen
eigenen, kurzen 8-Bit-Retro-Effekt, dazu ein Chiptune-Loop pro Zone (Klangvorgaben siehe „Name und Stil“).

### 6.1 Soundliste

| Ereignis | Sound | Hinweis |
|---|---|---|
| Sprung | kurzes „Bloop“ aufwärts | Häufigster Sound: leise, leicht variierte Tonhöhe, damit er nicht nervt |
| Feder | „Boing“ | |
| Schuss | „Pew“ | |
| Monster durch Schuss getroffen (nicht tot) | „Tock“ | |
| Monster stirbt durch Schuss | Explosion/„Puff“ | |
| Monster stirbt durch Draufspringen | „Squash“ | |
| Spieler getroffen (Herz weg) | „Autsch“ + tiefer Ton | Dazu roter Bildschirmblitz |
| Herunterfallen | fallendes Pfeifen | Beginnt, wenn der Spieler unter den Bildrand fällt |
| Fallschirm öffnet sich | „Fwump“ (Stoff) | |
| Fallschirm-Landung | weiches „Tapp“ | |
| Brechende Plattform | „Krack“ | |
| Verschwindende Plattform | „Plopp“ | |
| Herz eingesammelt | aufsteigendes Arpeggio | |
| Herz bei vollen Leben (+100) | Münz-„Kling“ | |
| Punkte-Power-up (+200) | heller Doppel-„Kling“ | Gleicher Klang in allen Zonen, damit man ihn wiedererkennt |
| Raketenrucksack zündet | „Wusch“, dann Düsenrauschen als Loop | Loop endet mit dem Flug |
| Raketenrucksack stottert | „Puff-puff“ | Letzte 0,75 s |
| Raketenrucksack fällt ab | kurzes „Klonk“ | |
| Landung auf Stacheln | „Pieks“ + „Autsch“ | Dazu roter Bildschirmblitz wie bei jedem Treffer |
| Letztes Herz | Warnpiep, dreimal direkt nach dem Verlust | Danach nur noch das pulsierende Herz |
| Platz überholt (`NEXT` springt weiter) | kurzes „Ding-Ding“ | |
| Monster taucht auf | eigenes Geräusch je Typ, z. B. Telefonklingeln, Papierrascheln, Ticken, Summen | Warnt, bevor das Monster im Bild ist |
| Bug-Imp wirft eine Exception | „Zapp“ | |
| Zonenwechsel: Pause beginnt | Musik blendet aus | Danach ggf. „Bewertung“ (5.5) |
| Terminal: Taste | kurzes mechanisches Klicken | Ein Klick pro Zeichen, leicht variierte Tonhöhe |
| Terminal: Enter | schwererer Doppelklick | |
| Zonenwechsel: Weiter | Fanfare (1–2 s) | Mit dem Zonenbanner, danach die Musik der Zone |
| Rückruf-Telefon eingesammelt | zweimal Klingeln | |
| Ticket eingesammelt | kurzer Doppel-Blip „erledigt“ | Tiefer und trockener als die Punkte |
| Prio-Ticket eingesammelt | Stempel und heller Lauf nach oben | |
| Prio-Ticket eskaliert | fallender Zweiton-Alarm und tiefer Schlag | Dazu wird der Score-Reiter rot und wackelt |
| Ticket-Bilanz | Stempel auf den Bericht, kurzer Jingle | In der Pause nach Professional Service |
| Meilenstein erreicht | Flattern, heller Lauf zu einem gehaltenen Ton | |
| Meilenstein-Bilanz | wie Ticket-Bilanz; mit allen Meilensteinen „Projekt abgeschlossen“: Stempel und kurze Fanfare | In der Pause nach Projektmanagement |
| Ressource eingesammelt | Abklatschen, „Hey!“ nach oben | Der Teamkollege kommt |
| Teamkollege schießt | wie „Pew“, etwas höher und leiser | |
| Teamkollege springt von unten zurück | „Boing“ der Feder, etwas höher | Seine normalen Sprünge sind leise |
| Teamkollege hat ein Meeting | Meeting-Ton, etwas höher und leiser | Er landet auf einem Kalender |
| Teamkollege geht | zwei weiche, fallende Töne | |
| Landung auf Kalender (Meeting) | „Ding-Dong“ der Kalender-Erinnerung, Seufzer | |
| Meeting vorbei | kurzes „Pling“ | |
| Remote-Laptop eingesammelt | Modem-Handshake, „Verbunden“-Ping | |
| VPN-Tunnel (Fernwartung) | aufsteigendes Zappen, Datenrauschen | je Tunnel |
| Fernwartung läuft ab | zwei fallende Pieptöne | |
| Commit eingesammelt | trockenes Tastatur-„Klack“, heller Blip | Kürzer als die Punkte |
| Release-Tag eingesammelt | Sektkorken-„Plopp“, kurzer heller Akkord | |
| Release-Tag verpasst (Hotfix) | zwei tiefe, kratzige Töne wie ein gescheiterter Build | Dazu wird der Score-Reiter rot und wackelt |
| Commit-Bilanz | wie Ticket-Bilanz; mit allen Release-Tags danach „Release“: Stempel und kurze Fanfare | In der Pause nach Development |
| Merge-Bonus | „Klick-Klack“ einrastender Teile, heller Ton | Nur wenn der Spieler beim Zusammenstoßen darauf steht |
| Claude Code eingesammelt | schnelles Tippen, weiches „Pling“ | Danach leises, unregelmäßiges Tippen, solange der Agent spielt |
| Claude Code fertig / abgebrochen | zwei aufsteigende Töne / kurzer Klick | |
| Patchkabel eingesammelt | Rastnase klickt ein, zwei schnelle Blips | |
| Glasfaser-Uplink eingesammelt | Stecker-Klick, Laser-Sweep nach oben, heller Akkord | |
| Glasfaser-Uplink verpasst | zwei flache Alarm-Pieptöne, fallendes Brummen | Dazu wird der Score-Reiter rot und wackelt |
| Patchkabel-Bilanz | wie Ticket-Bilanz; mit allen Uplinks danach „SLA“: Stempel und Fanfare | In der Pause nach Operations |
| USV eingesammelt | Schalter-Klick, ansteigendes Brummen | |
| USV überbrückt einen Treffer | Netzbrummen erstirbt, Relais-„Klonk“, zwei Pieptöne | Statt „Autsch“; dazu flackert das Bild wie bei einem Stromausfall |
| Absprung vom Kabel-Trampolin | „Twang“, gezupft nach oben | Statt „Bloop“ |
| Festplatte fällt aus (RAID) | „Klonk“, Ton läuft nach unten aus | Auch die kritische letzte beim Absprung |
| RAID-Rebuild | Einschub-Klick, Anlaufen, zwei helle Töne | Mit Werkzeugkoffer |
| Deal eingesammelt | zwei Klatscher (Handschlag), helles Kassen-„Ka-ching“ | |
| Großauftrag eingesammelt | volleres „Ka-ching“, Akkord nach oben | |
| Deal verloren (weggeschnappt) | „Hehe“: zwei kurze fallende Töne | Dazu wird der Score-Reiter rot und wackelt |
| Großauftrag verpasst | kurze Posaune nach unten | Dazu wird der Score-Reiter rot und wackelt |
| Deal-Bilanz | wie Ticket-Bilanz; mit allen Großaufträgen danach „Quote“: Stempel und Fanfare | In der Pause nach dem Vertrieb |
| Umsatzkurve eingesammelt | „Ka-ching“, schneller Lauf nach oben, dann ein steigender Ton | Der Ton steigt, solange die Fahrt dauert |
| Umsatzkurve endet | heller Akkord | |
| Visitenkarte eingesammelt | Karte schnippt, „Pling“ | |
| Visitenkarte läuft ab | zwei fallende Töne | |
| Konkurrent taucht auf | selbstzufriedenes Pfeifen, zwei Töne nach oben | Bevor er im Bild ist |
| Landung auf Preisverfall | Posaune „wah-wah“ nach unten | |
| Zahl eingesammelt | Papier raschelt, Stempel-„Tock“, heller Ton | |
| Budget-Ordner eingesammelt | schwerer Ordner landet dumpf, Akkord nach oben | |
| Budget gestrichen | Rotstift-Kratzen, Posaune nach unten | Dazu wird der Score-Reiter rot und wackelt |
| Zahlen-Bilanz | wie Ticket-Bilanz; mit allen Budget-Ordnern danach „Zahlen stimmen“: Stempel und Fanfare | Zuletzt im Rückblick des Finales |
| Goldener Fallschirm eingesammelt | Münzen klimpern | |
| Abfindung (Sturz mit Goldenem Fallschirm) | Fallschirm auf, volles „Ka-ching“ | Statt „Autsch“ |
| Schublade fährt auf / zu | Holz gleitet / dumpfes „Klonk“ | Nur im Bild |
| Bürodrehstuhl | Federn, Quietschen des Drehgelenks, „Wusch“ | Statt „Bloop“ |
| Finale beginnt | Fanfare | Bei 8000 m |
| Chef schwebt davon | aufsteigendes Glockenspiel | |
| Landung im Chefsessel | Leder knarzt | |
| Foto „Mitarbeiter des Monats“ | Kamera-Klick | |
| Rückblick: nächste Bilanz | Papier raschelt | Jede Bilanz dazu mit ihrem Sound aus der Pause |
| Dialog: Auswahl | leiser Klick | |
| Quartalssäule wächst / fällt zurück | heller Ton, mit jeder Stufe höher / Sweep nach unten | Nur, wenn der Spieler darauf steht |
| Roadmap-Item eingesammelt | kurzes Ratschen, helles „Plopp“ | |
| Kundenzusage eingesammelt | „Tock“ des Pins, heller Akkord nach oben | |
| Kundenzusage gebrochen | zwei fallende Töne, „Wah-wah“ | Dazu wird der Score-Reiter rot und wackelt |
| Roadmap-Bilanz | wie Ticket-Bilanz; mit allen Kundenzusagen danach „Zusagen gehalten“: Stempel und Fanfare | In der Pause nach dem Produktmanagement |
| Kundenlob eingesammelt | kurzer Applaus, heller Glockenakkord | |
| Kundenlob blockt einen Treffer | weiches „Bong“ | Statt „Autsch“ |
| Kundenlob läuft ab | zwei fallende Töne | |
| Post-it-Block eingesammelt | Blättern durch den Block | |
| Post-it geklebt | „Ratsch-Klapp“ | |
| Post-it löst sich | leises Flattern nach unten | |
| „Schnell weiter“ kostet Punkte | kurzes, hohes Doppel-Ticken | Alle 0,5 s im Stand |
| Scope Creep wird schmaler | kurzes Quietschen nach unten | Beim Absprung |
| „Kommt in Q3“ weicht aus | „Wusch“ nach oben, Kalender-„Ding“ | Nur einmal pro Plattform |
| Hängematte eingesammelt / Ende | leises Wiegenlied aus vier Tönen / zwei helle Töne | |
| Golfschläger eingesammelt | „Swoosh“, „Klack“, steigender Pfiff | |
| Cocktail eingesammelt / Ende | Eiswürfel klirren, „Aaah“ nach unten / Glas wird abgestellt | |
| Engelsflügel eingesammelt / Ende | Harfe nach oben / Harfe nach unten | |
| Angelhaken | Rolle rattert, am Ende „Plopp“ | |
| Rentenanpassung | Stempel und kurzes „Ka-ching“ mit Terz nach oben | |
| Kaffee & Kuchen | Porzellan, helles „Kling“ | |
| Hole in one | Ball rollt, „Plopp“ in den Becher, kurzer Applaus | Einmal pro Loch |
| Kreuzfahrtschiff | tiefes Schiffshorn „Tuuut“ | Wenn der Spieler zum ersten Mal an Bord springt |
| Ehemaliger Chef taucht auf | altes Telefon klingelt zweimal | Bevor er im Bild ist |
| Ehemaliger Chef hält fest / legt auf | Klingeln und gemurmeltes „Ähm“ / Klick des Hörers | |
| Werkzeugkoffer eingesammelt | Klappern, Ratsche nach oben | |
| Plattform repariert | zwei Ratschen-Klicks und „Kling“ | |
| Werkzeugkoffer läuft ab | Deckel fällt zu | |
| Rückruf: Sturz | Klingeln, dann aufsteigendes Gleiten | Statt „Fallschirm auf“ |
| Rückruf: Landung | „Tapp“ und Klick des aufgelegten Hörers | |
| Tod / Game Over | absteigende Melodie | Musik bricht vorher ab |
| Neuer Highscore | Jubel-Jingle | Auf dem Game-Over-Screen |
| Spielstart | „Insert Coin“ | Beim Klick auf Los (Skin-Editor) oder Nochmal |
| Intro-Abstieg | leises Windrauschen | Keine Musik, bis `GO!` erscheint |
| Landung nach dem Intro | „Tapp“ + kurzer `GO!`-Jingle | Danach startet die Musik von Zone 1 |
| Menü-Navigation | kurzer Klick | |

### 6.2 Musik

- Ein Loop pro Zone (siehe Zonentabelle), Crossfade 2 s beim Zonenwechsel.
- Während des Fallschirm-Flugs wird die Musik leiser und gedämpft (Tiefpass), danach wieder normal.
- Im Intro (3.4) läuft keine Zonenmusik, nur Windrauschen. Die Musik von Zone 1 setzt mit `GO!` ein.
- Auf Highscore- und Game-Over-Screen läuft ein eigener ruhiger Titel-Loop.

### 6.3 Technik

- **Engine bleibt ohne Sound.** `update` legt stattdessen Ereignisse in `state.events` ab
  (`{ type: 'jump' }`, `{ type: 'zoneEnter', zone: 2 }`, …). `GameScreen` reicht sie nach jedem Frame an
  einen `SoundManager` weiter und leert die Liste. Vorteil: Die Engine bleibt ohne DOM testbar, und die
  Tests können prüfen, dass z. B. beim Landen auf einer Feder genau ein `spring`-Ereignis entsteht.
- `SoundManager` (neue Datei `frontend/src/audio/sound.ts`) nutzt die Web Audio API: alle Effekte beim
  Start einmal laden und dekodieren, dann ohne Verzögerung abspielen, auch mehrfach gleichzeitig.
- Browser erlauben Audio erst nach einer Nutzeraktion: Der `AudioContext` wird beim Klick auf **Play**
  (bzw. Leertaste) gestartet.
- Stumm schalten mit Taste **M**, Lautstärke für Musik und Effekte getrennt, gespeichert in `localStorage`.
  Ein kleines Lautsprecher-Symbol oben links im HUD zeigt den Zustand. Ein Klick darauf öffnet dieselben
  Ton-Einstellungen wie auf dem Startbildschirm (dort ebenfalls oben links); solange sie offen sind, steht
  das Spiel still (`PAUSE`), die Musik läuft weiter, damit man die Lautstärke hört.
- Dateien in `frontend/public/sounds/` und `frontend/public/music/`, Format `.mp3` (läuft in allen
  Browsern). Sie kommen vom eigenen Server, die CSP (`default-src 'self'`) erlaubt das ohne Änderung.
- Herkunft: Effekte selbst erzeugen mit **jsfxr** (sfxr.me, Ergebnis gehört uns), Musik selbst bauen mit
  **BeepBox** (nur Chip-Instrumente) oder CC0-Chiptunes von OpenGameArt. Lizenzen und Quellen von Sounds,
  Musik und Sprites in `docs/CREDITS.md` festhalten.

## 7. Umsetzung in Etappen

Jede Etappe ist für sich spielbar und kann einzeln gemergt werden.

| # | Inhalt | Wichtigste Dateien |
|---|---|---|
| 1 | Name imp@jump mit Untertitel, Rendering in zwei Ebenen (Pixel-Hintergrund im Offscreen-Canvas, scharfe SVG-Sprites für Spieler, Plattformen, Telefon-Imp mit Logo-Shirt), Palette, Arcade-HUD (Score mittig, `HI`/`NEXT`, Höhenmeter), Arcade-Schrift, Highscore-Liste in `App.tsx`, Scoreboard mit 10 festen Plätzen, Game-Over im Arcade-Stil | `index.html`, `App.tsx`, `render.ts`, `GameScreen.tsx`, `HighscoreScreen.tsx`, `GameOverScreen.tsx`, `theme.ts`, neu `public/sprites/` |
| 2 | 3 Leben, Unverwundbarkeit, Fallschirm, Herz-Power-up, Herzen im HUD | `engine.ts`, `engine.test.ts`, `render.ts` |
| 3 | Ereignis-System und alle Soundeffekte, Stummschalten | `engine.ts`, neu `audio/sound.ts`, `GameScreen.tsx`, `public/sounds/` |
| 4 | Zonen: Tabelle `ZONES` inkl. Obergrenze, Platzhalterfarben als Hintergrund, Musik, Banner; Intro-Abstieg durch alle Zonen (3.4); Punkte-Power-up mit Platzhalter je Zone (5.3) | `engine.ts`, `engine.test.ts`, `render.ts`, `audio/sound.ts`, `public/music/` |
| 5 | Neue Plattformtypen inkl. Stachelplattformen, Monster-Verhalten und Monster-Looks je Zone, Monster-Geschosse, Raketenrucksack mit Restzeit-Balken | `engine.ts`, `engine.test.ts`, `render.ts` |
| 6 | Name am Anfang, Skin-Editor mit Hut und Brille, automatisches Speichern nach Game Over, Tabelle `player_skin` und Skin-API, Mini-Figuren in der Bestenliste | neu `NameScreen.tsx`, `SkinScreen.tsx`, `game/skin.ts`, `002-player-skin.xml`, `PlayerController` u. a.; `App.tsx`, `GameOverScreen.tsx`, `api.ts`, `HighscoreService` |

Etappe 1 zuerst, weil sie ohne Änderung an der Spiellogik sofort den Arcade-Eindruck bringt. Etappe 2 vor
den Zonen, weil das Leben-System die höhere Schwierigkeit erst fair macht. Das Intro kommt mit Etappe 4,
weil es die Zonenhintergründe braucht und die Fallschirm-Grafik aus Etappe 2 wiederverwendet. Etappe 6
braucht nur die Sprites aus Etappe 1 und kann deshalb auch direkt danach kommen.

Zu jeder Etappe gehören: Engine-Tests (vitest) für die neue Logik, Aktualisierung von `Controls.tsx`
(Taste M, Intro überspringen) und der Abschnitt „Spielablauf“ im README.

## 8. Getroffene Entscheidungen

| Frage | Entscheidung | Abschnitt |
|---|---|---|
| Zeigt der Höhenmeter die aktuelle Zone oder die absolute Höhe ab 0 m? | Aktuelle Zone, die absolute Höhe steht als Zahl daneben | 1.3 |
| Gibt es nach dem Tod ein „Continue?“? | Nein, damit Highscores ihren Wert behalten | 2.2 |
| Erscheinen Herzen auch bei vollen Leben? | Ja, dann +100 Punkte | 5.2 |
| Welche Zonen? | 9 Zonen: 8 nach den Abteilungen von Hotline bis Chefsessel, je 1000 m, darüber der endlose Rentenhimmel | 4.1 |
| Letzte Zone: endlos schwerer oder Zonen im Kreis? | Endlos: Rentenhimmel ab 8000 m, Schwierigkeit steigt (eingeschaltet) bis 9000 m und bleibt dann konstant | 4.2 |
| Touch-Geräte? | Nicht in diesem Konzept, das HUD hält aber unten Platz frei | 1, 9 |
| Wie viele Plätze zeigt das Scoreboard immer an? | Alle 10, auch leere | 2.1 |
| Bestenliste auch im Spiel sichtbar? | Ja, als Zeile `NEXT #3 004210` unter `HI` | 1.1 |
| Warnton beim letzten Herz dauerhaft? | Nein, nur dreimal direkt nach dem Verlust | 1.2 |
| Wie heißt das Spiel? | `imp@jump`, Untertitel „der einzig wahre jumphost“; technische Namen bleiben | Name und Stil |
| Grafikstil? | Pixel-Art nur für Hintergründe (1 Art-Pixel = 2 Weltpixel); Figuren, Plattformen, Monster, HUD, Schrift und Menüs scharf in voller Auflösung; feste Palette | Name und Stil |
| Klang? | 8-Bit-Retro: jsfxr-Effekte, Chiptune mit höchstens 4 Stimmen | Name und Stil, 6 |
| Wie beginnt eine Runde? | Intro: am Fallschirm von der obersten Zone hinunter auf 0 m, gespielt wird erst nach der Landung | 3.4 |
| Ist das Intro überspringbar? | Ja, mit Leertaste oder Enter, direkt zur Landung | 3.4 |
| Wann gibt man den Namen ein? | Am Anfang vor der Runde; nach Game Over wird automatisch gespeichert | 2.3 |
| Was lässt sich an der Figur anpassen? | Farbe von Körper, T-Shirt und Tentakeln (je 12 aus der Palette), dazu Hut und Brille | 2.4 |
| Figuren in der Bestenliste? | Ja, Mini-Figur im Skin des Spielers vor jedem Namen | 2.1 |
| Wo wird der Skin gespeichert? | In der Datenbank pro Spielername, beim nächsten Start vorausgewählt | 2.5 |
| Welche Power-ups gibt es? | Herz, Punkte (+200, Motiv je Zone, zunächst Platzhalter), Raketenrucksack (3 s Flug), Stern (Hotline) und Rückruf-Telefon (Extra-Leben für einen Sturz) | 5 |
| Wie sehen die Monster aus? | Verschiedene Imps (Fabelwesen) je Zone und Verhalten, alle im gleichen weißen T-Shirt mit IMP-Logo | 4.3 |
| Gibt es Hindernisse außer Monstern? | Ja, Stachelplattformen ab Zone 5: Landung kostet ein Herz; in der Hotline „Bitte warten“-Wolken, die im Takt für 2 s einfrieren | 4.4, 4.5 |
| Hintergrund der Hotline? | Ein gezeichnetes Bild (Himmel mit Telefonleitungen und Sprechblasen), scharf statt Pixel-Art, damit die Sprechblasen lesbar sind | Grafik |
| Wie entsteht die Kundenzufriedenheit? | Durchschnitt: eingesammelter Stern = 5, verpasster = 1; Anzeige in der Pause nach der Hotline, Zähler im HUD, Anzeige auf dem Game-Over-Screen, +50 Punkte pro Stern | 5.5 |
| Gehört die „Bitte warten“-Wolke zum garantierten Weg? | Ja, als Sonderplattform der Kette ohne Ausweichplattform; nie zwei übereinander, damit Warten immer reicht | 4.5 |
| Was passiert an einer Zonengrenze? | Kurze Pause: nach der Hotline die Kundenzufriedenheit, dann ein Terminal, das `jump <zone>` tippt; weiter am Start der Zone | 4.6 |
| Was macht das Rückruf-Telefon? | Ein Sturz kostet kein Herz, die Telefonschnur zieht den Spieler zurück ins Bild auf eine Plattform; sammelbar nur in der Hotline, an Stelle der Punkte-Power-ups dort | 5.6 |
| Was bringt Development mit? | Branch-Kurve und Merge-Plattform als eigene Plattformen, Commits und Release-Tags als Sammelstücke mit Git-Graph als Bilanz, Claude Code als Power-up mit Dauer; dafür kein Punkte-Power-up (grüner Build) | 4.9, 4.10, 5.13–5.15 |
| Was macht Claude Code? | 12 s Agent-Modus: Die Figur spielt sich selbst mit der Wegfindung des Teamkollegen, unverwundbar, Stürze kosten nichts; jede Taste oder Esc bricht ab | 5.15 |
| Was bringt Operations mit? | RAID-Plattform und Kabel-Trampolin als eigene Plattformen, Patchkabel und Glasfaser-Uplinks als Sammelstücke mit Patchpanel (Kupfer-Ports und Uplink-Block) als Bilanz, die USV als Power-up auf Vorrat (mit Stromausfall-Flackern, wenn sie einen Treffer abfängt); der Werkzeugkoffer bleibt, mit gut doppelt so vielen braunen Plattformen zum Reparieren; dafür kein Punkte-Power-up (Uptime-LED) | 4.11, 4.12, 5.9, 5.16–5.18 |
| Woran sieht man, wofür Punkte abgezogen werden? | Jeder Abzug fällt mit seinem Grund aus dem Score-Reiter: `ESKALIERT -100` (Prio-Ticket), `HOTFIX -100` (Release-Tag), `UPLINK DOWN -100` (Glasfaser-Uplink), `DEAL VERLOREN -100` (Großauftrag verpasst oder Deal weggeschnappt); gleiche im selben Moment als Summe | 5.8, 5.14, 5.17, 5.20 |
| Was bringt der Vertrieb mit? | Preisverfall und Quartalssäule als eigene Plattformen, den Konkurrenten als Gegner, Deals und Großaufträge als Sammelstücke mit dem Sales-Funnel als Bilanz, Umsatzkurve (Turbo-Sprung) und Visitenkarte (Magnet für Deals) als Power-ups mit Dauer; dafür kein Punkte-Power-up (Vertrag mit Münze) | 4.13–4.15, 5.19–5.22 |
| Wie viele Deals, was bringen sie? | Wie Patchkabel und Uplinks: 25 Deals (+50) und 5 Großaufträge (+150), zusammen 30; ein verpasster Großauftrag kostet −100. Die Branche unter dem Popup kommt aus dem Donut des Hintergrunds | 5.19, 5.20 |
| Wie schadet der Konkurrent? | Nur über Punkte: Jeder Deal, den er wegschnappt, kostet −100 wie ein verpasster Großauftrag, ein Herz kostet er nie. Er wird erst nach 1 s im Bild aktiv, bleibt im Bild, und ein Schuss oder ein Sprung auf den Kopf erledigt ihn (+100). 7 % pro Kettenschritt, höchstens einer pro Bildschirmhöhe | 4.15 |
| Wie unterscheidet sich die Umsatzkurve vom Raketenrucksack? | Kürzer (2,5 s, etwa 225 m statt 3 s und 270 m) und beschleunigend wie die Kurve im Chart, mit Spur im Chart-Stil; Unverwundbarkeit, Magnet und Lenken wie beim Rucksack | 5.21 |
| Wie stark ist die Visitenkarte? | 15 s wie Fernwartung und Claude Code, Reichweite 140 px (gut drei Figurbreiten), nur Deals und Großaufträge, damit sie das Sammelstück der Zone betrifft und nicht alles | 5.22 |
| Wie tief sinkt der Preisverfall? | 45 px/s, höchstens 150 px und nie aus dem Bild; zurück mit 30 px/s. Die Kette rechnet von der Ruhehöhe, wer gleich weiterspringt, verliert nichts | 4.13 |
| Wie wächst die Quartalssäule? | Vier Stufen Q1–Q4 zu je 30 px, 1,2 s pro Stufe, dann zurück auf Q1; die Kette rechnet von Q1 | 4.14 |
| Woran hängt, ob eine Zone das Punkte-Power-up hat? | An `pointsSkin` in ihrem Eintrag in `ZONES`: Zonen mit eigenem Sammelstück lassen es weg. So ändert jede Zone nur ihre eigene Zeile | 5.3 |
| Stacheln, obwohl die Schwierigkeit eingefroren ist? | Ja, ab Operations mit dessen Startanteil (30 % der Köder), in den Zonen 6–8 nicht mehr; sie ersetzen brechende Köder und liegen nie im Weg | 4.2, 4.4 |
| Was bringt das Produktmanagement mit? | „Schnell weiter“, Scope Creep und „Kommt in Q3“ als eigene Plattformen, Roadmap-Items und Kundenzusagen als Sammelstücke mit Kanban-Board als Bilanz, Kundenlob und Post-it-Block als Power-ups mit Dauer; dafür kein Punkte-Power-up (Glühbirne). Das Bild (Roadmap-Wand auf Karopapier) liefert Features, Farben und Sprechblasen | 4.16–4.18, 5.23–5.26 |
| Was ist das seltene Sammelstück im Produktmanagement? | Die Kundenzusage: ein fest zugesagtes Feature. Verpasst kostet sie wie Hotfix und Uplink −100 (`ZUSAGE GEBROCHEN`), weil ein gebrochenes Versprechen das ist, was im Produktmanagement wirklich wehtut | 5.24 |
| Wie unterscheidet sich das Kundenlob von der USV? | Die USV liegt auf Vorrat und fängt einen Treffer ab (mit Flackern und Blinken); das Kundenlob wirkt sofort 10 s lang gegen beliebig viele Treffer und ist dann weg. Erst das Lob, dann die USV, damit eine gesparte USV nicht unnötig verbraucht wird | 5.25 |
| Wie bleibt der Post-it-Block fair und keine Treppe? | Nur ein neuer Druck in der Luft, höchstens eins pro Sekunde, jedes fällt nach 3 s; es zählt nie zur Kette. Er rettet einen Sturz, ersetzt aber das Klettern nicht | 5.26 |
| Kostet „Schnell weiter“ ein Herz? | Nein, nur Punkte (−10 alle 0,5 s im Stand, die ersten 0,5 s frei); so darf sie allein in der Kette stehen. Der Teamkollege lässt sie blinken, zahlt aber nichts, weil der Spieler seine Wege nicht steuert | 4.16 |
| Wann wird Scope Creep schmaler? | Bei jedem Absprung um 12 px, mittig; unter 30 px verschwindet sie. Beim Absprung statt bei der Landung, damit man auf ihr nie den Halt verliert. Weil sie verbraucht wird, steht sie wie die verschwindende nie allein | 4.17 |
| Wie oft weicht „Kommt in Q3“ aus? | Genau einmal, um 60 px nach oben (Q3 → Q4), dann bleibt sie. 60 px, damit der neue Abstand auch an der Obergrenze noch mit einem Sprung zu schaffen ist | 4.2, 4.18 |
| Was bringt der Chefsessel mit? | Schreibtischschublade und Bürodrehstuhl als eigene Plattformen, Zahlen und Budget-Ordner als Sammelstücke mit dem Bericht an die Geschäftsführung als Bilanz, den Goldenen Fallschirm als Power-up auf Vorrat und am Ende das Finale; dafür kein Punkte-Power-up (Bonus-Scheck). Das Bild (Chefbüro) liefert Sessel, Schreibtisch, Budget-Stapel und den Rahmen „Mitarbeiter des Monats“ | 4.19–4.21, 5.27–5.29 |
| Wie viele Zahlen, was bringen sie? | Wie Deals und Patchkabel: 25 Berichte (+50) und 5 Budget-Ordner (+150), zusammen 30; ein verpasster Budget-Ordner kostet −100. Die Kennzahl unter dem Popup kommt aus dem Seed | 5.27, 5.28 |
| Wann kommt die Zahlen-Bilanz? | Erst im Rückblick des Finales, als letzte: Bei 8000 m gibt es keine Pause, sondern das Finale. Wer vorher stirbt, sieht seine Zahlen als Zeile auf dem Game-Over-Screen | 4.21, 5.27 |
| In welcher Reihenfolge wird ein Sturz abgefangen? | Goldener Fallschirm, dann Rückruf-Telefon, dann Herz. Der Fallschirm fängt „den nächsten Sturz“ ab und belohnt ihn, das seltene Telefon bleibt für später. Er bleibt über den Chefsessel hinaus, eine Abfindung verfällt nicht; man hält höchstens einen | 3.1, 5.29 |
| Wie fair ist die Schublade? | 4 s Takt, davon höchstens 2 s nicht ganz offen, mit Klappern vorher; sie gehört zur Kette wie die Wolke (nie zwei hintereinander), man wartet darunter. Wer drin steht, fällt auf die Stufe darunter, nicht aus dem Bild | 4.19 |
| Wohin wirft der Bürodrehstuhl? | Nach links oder rechts mit 240 px/s, in 0,8 s abklingend und lenkbar; die Richtung kommt aus dem Seed, damit gleicher Seed gleiche Würfe bringt | 4.20 |
| Wie läuft das Finale ab? | Szene (fest, 6,5 s), Rückblick, Dialog. Der Rückblick läuft von selbst weiter (jede Bilanz plus 2 s), Leertaste/Enter blättert, Esc überspringt ihn ganz. Der Dialog ist auf dem Canvas gezeichnet und mit ← →, Enter und Maus bedienbar wie die Menüs | 4.21 |
| Woher kennt der Rückblick die Bilanzen? | Jede Pause legt ihre Bilanz in `state.reports` ab, und der Rückblick zeichnet sie mit derselben Funktion wie die Pause. So kommen die Bilanzen späterer Zonen (Produktmanagement) ohne eigene Liste dazu, und übersprungene Zonen fehlen von selbst | 4.6, 4.21 |
| Wie kommt der Chef aus dem Bild? | Aus dem Hintergrundbild freigestellt (`chef.png`), dazu das Bild mit leerem Sessel (`chefsessel-leer.png`), in dem die Polsterung weiterläuft; im Rahmen „Mitarbeiter des Monats“ hängt sein Porträt statt des Smileys, im Bild selbst, nicht als Sprite darüber | 4.1, 4.21 |
| Warum keine Grafiken mehr auf dem Game-Over-Screen? | Bei acht Zonen würde der Screen zu lang; die Grafiken bleiben in Pause und Rückblick, der Game-Over-Screen zeigt je Zone eine Zeile mit dem Symbol aus dem HUD | 2.3 |
| Was bringt der Rentenhimmel mit? | Golfgrün mit Loch und Kreuzfahrtschiff als eigene Plattformen, den Ehemaligen Chef als Gegner, sechs Power-ups im Wechsel (Hängematte, Golfschläger, Cocktail, Engelsflügel, Angelhaken, Rentenanpassung) und Kaffee & Kuchen als häufiges Punkte-Fundstück; kein Sammelstück, keine Bilanz, keine Zeile auf dem Game-Over-Screen, keine Abzüge: Hier zählen nur Punkte | 4.22–4.24, 5.30–5.36 |
| Wie zeigt der Höhenmeter eine endlose Zone? | Unten 8000 m, oben ∞; der Füllstand ist `h / (h + 1000 m)` mit der Höhe `h` über 8000 m, halb voll bei 9000 m. So bewegt er sich immer, wird aber nie voll | 1.3 |
| Wo steht der Hinweis „Ab hier geht es endlos weiter“? | Als gelbe Ausgabe im Terminal nach `jump rentenhimmel`, 2,5 s länger lesbar; das Banner bleibt zweizeilig wie bei jeder Zone | 4.6 |
| In welchen Abständen kommen die Power-ups? | Im Wechsel alle 250–400 m (Seed), fest in der Reihenfolge Hängematte, Golfschläger, Cocktail, Engelsflügel, Angelhaken; die Rentenanpassung ist jedes elfte, zuerst als sechstes, also halb so oft wie jedes andere | 5.1 |
| Zählen die Höhenpunkte bei der Rentenanpassung mit? | Ja: Im endlosen Rentenhimmel kommen die meisten Punkte aus der Höhe, und „alle Punkte“ ist leichter zu verstehen als eine Ausnahme. Der Zuschlag wird nicht selbst wieder erhöht | 5.35 |
| Wie stark sind die Ruhestands-Power-ups? | Hängematte 6 s mit 250 px/s (150 m, langsamer als der Rucksack), Golfschläger 2300 px/s (147 m, gut doppelt so hoch wie eine Feder), Cocktail 10 s wie das Kundenlob, Engelsflügel 7 s (500 px/s hoch, 400 runter, 120 ohne Taste), Angelhaken 60 m in 1,6 s | 5.30–5.34 |
| Wie oft gibt es Kaffee & Kuchen? | 10 % pro Kettenplattform, mindestens 30 m Abstand: etwa alle 60–80 m, also häufiger als das alte Punkte-Power-up (2 %), dafür nur +25 | 5.36 |
| Wie fair ist das Golfgrün? | Das Loch liegt 16 px vor einem Ende, das Stück daneben (76 px) ist breiter als eine normale Plattform; durch fällt nur, wer mit beiden Füßen ganz über dem 36 px breiten Loch ist. Jedes Loch zählt einmal | 4.22 |
| Wie bewegt sich das Kreuzfahrtschiff? | Wie eine Fähre hin und her, 30 px/s, 150 px lang; das Horn nur beim ersten Aufspringen, damit es nicht nervt | 4.23 |
| Wie lange hält der Ehemalige Chef fest? | 3 s wie das Meeting auf dem Kalender, ohne Herz, mit Restzeit-Balken in der Sprechblase; danach ein Sprung und er schwebt davon, damit er nicht sofort wieder fragt. Ein Schuss oder ein Sprung auf den Kopf erledigt ihn (+100), mit dem Cocktail und in jedem Flug schwebt er vorbei | 4.24 |

## 9. Spätere Erweiterungen (nicht Teil dieses Konzepts)

- **Weitere Power-ups mit Dauer:** Propellerhut, Doppelschuss. Das Modell aus 5.1 und der
  Restzeit-Balken des Raketenrucksacks (5.4) sind dafür vorbereitet. Den **Magnet** gibt es inzwischen
  als Visitenkarte im Vertrieb (5.22), nur für Deals, den **Schild** als Kundenlob im Produktmanagement
  (5.25).
- **Loop-System:** Nach dem Produktmanagement beginnen die Zonen 2–7 von vorn, schneller und mit Hinweis
  „LOOP 2“. Alternative zum endlosen Rentenhimmel, falls der sich auf Dauer zu gleichförmig anfühlt.
- **Touch-Steuerung:** Buttons für links, rechts, springen und schießen im freigehaltenen unteren Bereich.
