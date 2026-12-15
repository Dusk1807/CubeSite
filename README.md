# Müll-Würfel – 3D-Modell

Interaktives 3D-Modell des Würfel-Spiels: 9 Holzwürfel in einer 3×3-Fassung.
Auf der Standard-Seite jedes Würfels ist eine Tonne (Papier, Gelbe Tonne, Restmüll, Bio),
auf den anderen 5 Seiten Müll – nur ein Teil gehört in die Tonne.
Liegt bei allen Würfeln der richtige Müll oben („Magnet auf dem Sensor“), leuchten die LEDs.

## Ansichten

Es gibt zwei Seiten:

- `/` – Planung mit Umschaltleiste zur Demo
- `/demo/` – nur die Demo, ohne Umschaltleiste

Über die Leiste oben wechselt man zwischen:

- **Planung** (Start): Skizzen-/Bauplan-Ansicht ohne Tisch, mit Fachbezeichnungen (A–C, 1–3),
  Kamera-Voreinstellungen (Perspektive, Draufsicht, Vorne, Seite), Würfel-Tabelle,
  Abwicklung jedes Würfels und Markierung der Magnet-Seite (roter Ring).
  Navigationswürfel unten rechts (X/Y/Z, Klick auf eine Fläche springt in diese Ansicht), Blick von unten
  auf die Sensoren, Würfel wahlweise in Holzoptik oder als einfache Würfel, LEDs mit einstellbarer
  Anzahl pro Seite, Farbe und Animation (Dauerlicht, Pulsieren, Blinken, Lauflicht, Regenbogen).
  **Maße (mm)**: Würfelkante, Spiel, Trennsteg, Rahmenbreite/-höhe, Rand und Plattenstärke einstellbar;
  das Modell wird daraus neu berechnet. Maßlinien wie in einer technischen Zeichnung (Kettenmaß,
  Außenmaße, Höhen) und wahlweise Projektion ohne Perspektive.
  **Motiv-Editor** („✎ Motive bearbeiten“): Tonne und Müll-Teile je Würfel wählen, eigene Teile mit
  Bild und Erklärung anlegen, Prüfung „genau ein passendes Teil“, Austausch per JSON.
- **Demo**: kindgerecht – das Spiel mit Holzoptik, großen Buttons, Klängen und Konfetti,
  Erklärungen beim Zurücklegen („Richtig! …“ / „Hmm … gehört in …“) und Knopf „Warum?“,
  Sprachen: Deutsch, Englisch, Türkisch, Arabisch, Ukrainisch (Übersetzungen bitte von Muttersprachlern prüfen).

Die LEDs sitzen auf allen vier Seiten (je 3): links/rechts stehen für die Reihen, vorne/hinten für die Spalten.

## Erscheinungsbild und Impressum

- Die Demo nutzt das Erscheinungsbild von aha (Logo, Grün `#045041`, Orange `#e84e0f`, Hellgrün `#c5d984`),
  Logos und Favicon liegen in [`src/brand/`](src/brand/).
- Unten auf beiden Seiten eine Fußleiste mit Links zu Impressum und Datenschutz von aha
  (https://www.aha-region.de/impressum); in der Planung weiß und schmal.

## Bedienung

- **Würfel anklicken**: Würfel wird herausgenommen
- **Würfel ziehen** oder Pfeil-Buttons / Pfeiltasten / Q, E: Würfel drehen
- **Zurücklegen** (oder Enter): zurück ins Fach; **anderes Fach/anderen Würfel anklicken**: tauschen
- Hintergrund ziehen: Modell drehen · Mausrad / zwei Finger: zoomen
- Oben: Mischen, Neu (alle Tonnen nach oben), Lösung, ⚙ Einstellungen

## Anpassen

Alles Inhaltliche steht in [`src/config.js`](src/config.js):

- `WUERFEL` – welche Tonne und welche 5 Müll-Motive auf jedem Würfel sind
- `MUELL` / `TONNEN` – Namen, Farben, Zuordnung und Erklärungen
- `MASSE` – Standardmaße in mm
- Übersetzungen in [`src/i18n.js`](src/i18n.js)
- `EINSTELLUNGEN` – z. B. `ledModus: 'alle'` oder `'reihen'` (jede LED = eine Reihe/Spalte)

Die Zeichnungen sind einfache SVGs in [`src/icons.js`](src/icons.js).

## Entwickeln / Bauen

```bash
npm install
npm run dev            # lokaler Server mit Live-Reload
npm run build          # Website in dist/
npm run build:single   # alles in EINER Datei: dist-single/index.html (offline doppelklickbar)
```

## Online

Besucherstatistik: https://dusk1807.goatcounter.com

Die Website wird bei jedem Push automatisch über GitHub Pages veröffentlicht
(Workflow `.github/workflows/pages.yml`): https://dusk1807.github.io/CubeSite/
