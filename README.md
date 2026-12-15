# Müll-Würfel – 3D-Modell

Interaktives 3D-Modell des Würfel-Spiels: 9 Holzwürfel in einer 3×3-Fassung.
Auf der Standard-Seite jedes Würfels ist eine Tonne (Papier, Gelbe Tonne, Restmüll, Bio),
auf den anderen 5 Seiten Müll – nur ein Teil gehört in die Tonne.
Liegt bei allen Würfeln der richtige Müll oben („Magnet auf dem Sensor“), leuchten die LEDs.

## Bedienung

- **Würfel anklicken**: Würfel wird herausgenommen
- **Würfel ziehen** oder Pfeil-Buttons / Pfeiltasten / Q, E: Würfel drehen
- **Zurücklegen** (oder Enter): zurück ins Fach; **anderes Fach/anderen Würfel anklicken**: tauschen
- Hintergrund ziehen: Modell drehen · Mausrad / zwei Finger: zoomen
- Oben: Mischen, Neu (alle Tonnen nach oben), Lösung, ⚙ Einstellungen

## Anpassen

Alles Inhaltliche steht in [`src/config.js`](src/config.js):

- `WUERFEL` – welche Tonne und welche 5 Müll-Motive auf jedem Würfel sind
- `MUELL` / `TONNEN` – Namen, Farben und Zuordnung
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

Die Website wird bei jedem Push automatisch über GitHub Pages veröffentlicht
(Workflow `.github/workflows/pages.yml`): https://dusk1807.github.io/CubeSite/
