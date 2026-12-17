# Motion-Briefing „Budget“ (Instagram, Test)

**Ziel:** In ca. 15 Sekunden zeigen, dass man mit Planory sofort sieht, wie viel vom Budget schon ausgegeben ist. Am Ende steht „Jetzt testen auf planory.at“.

**Vorlagen (keine Durchschnitts-KI-Optik)**
- Echte App-Ansicht: `budget-screen.png` (aus `Marketing_Assets/2_Screenshots/07_Budgetuebersicht.png`, fiktives Projekt „Wieser“, keine Kundendaten)
- Logo und Farben: `Marketing_Assets/1_Branding/Markenrichtlinien.md`
- Stil der Website planory.at: Papier-Beige, feines Bauplan-Raster, Schrift Archivo und IBM Plex Mono

**Farben:** Papier #f3f0e8 · Tinte #16191f · Orange #ff9f1c / #c96f00 · Grün #15803d (verfügbar)

**Licht und Tiefe:** weiches Licht von oben, leichter warmer Schimmer unten, weicher Bodenschatten unter dem Handy, das Handy schwebt ganz leicht

**Tempo:** 4 Szenen zu je 3–4 Sekunden, kein hektischer Schnitt. Nach jeder Bewegung ca. 1 Sekunde Ruhe. Jede Textzeile ist mindestens 1,5 Sekunden ruhig lesbar.
1. 0–3,7 s: Schlagzeile „Wie viel vom Budget ist schon weg?“
2. 3,3–8,3 s: Ring füllt sich auf 46 %, Zahlen zählen hoch, Balken je Kategorie
3. 8,1–12,4 s: Handy mit echter App-Ansicht, Hinweise „Geplant vs. ausgegeben“ und „Für jede Kategorie“
4. 12,3–15,5 s: Logo, „Dein Budget. Immer im Blick.“, „Jetzt testen auf planory.at“

**Instagram:** 1080×1920. Alles Wichtige liegt im 4:5-Ausschnitt (y ≈ 285–1635). Keine Musik im Video, die Musik wählt Simon in Instagram aus (nur lizenzfreie Titel).

**Rendern:** Server im Projekt-Hauptordner (`python3 -m http.server 8765`), dann
`REEL_PAGE=marketing/motion/budget.html REEL_DUR=15.5 node marketing/reel/render.cjs stills 1.2,3.0,5.8,9.6,12.0,14.8 <ordner>` (Storyboard) bzw. `… full <ordner>` (alle Bilder) und mit ffmpeg zu MP4.

## 3D-Version (`budget3d.html` → `budget-3d.mp4`)
Gleicher Ablauf und Text, aber Ring, Säulen, Handy und Logo sind echte 3D-Objekte (three.js, MIT-Lizenz, `lib/`): Kamerafahrt, Licht mit Spiegelung auf dem Glas, Schatten am Boden, Bauplan-Raster als Boden. Die Hinweise am Handy folgen dem Bildschirm, während es sich dreht.
Rendern mit `REEL_GL=1` (WebGL per Software): `REEL_GL=1 REEL_PAGE=marketing/motion/budget3d.html REEL_DUR=15.5 node marketing/reel/render.cjs full <ordner> 2`, dann ffmpeg mit `tmix=frames=2` (Bewegungsunschärfe).
