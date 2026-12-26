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

## Fassung mit Serien-Infos (18.12.2026, aktuell)
Simon: Design und Animation dieser Fassung behalten, Serien-Infos einbauen. Jetzt 19 s:
- Titelbild 0–2,4 s „PLANORY ERKLÄRT – BUDGET“ (auch Vorschaubild `budget-titelbild.jpg`).
- Kopf oben rechts: Logo + „Planory erklärt · Budget“.
- Nummern ① Alles auf einen Blick, ② Geplant vs. ausgegeben, ③ Auf dem iPhone und im Web.
- Schluss: „Dein Budget. Immer im Blick.“, „▶ Als Nächstes: Rechnung scannen“, Knopf „Jetzt Planory testen“, „Im App Store und im Web verfügbar“, planory.at.
- Ton: `sound.cjs` (Effekte) + Serien-Musik `../serie/musik/close-up.mp3` (Mixkit ID 1167, nicht im Repo). Mischung: Musik −17 LUFS, Effekte −26 LUFS, −0,6 dB, Limiter 0,72, 2 s Ausblenden → ca. −15 LUFS.
- Rendern: `REEL_PAGE=marketing/motion/budget.html REEL_DUR=19 node marketing/reel/render.cjs full <ordner> 2`, dann ffmpeg `tmix=frames=2`, `-crf 20 -maxrate 9M -bufsize 18M`.
- **Werbe-Fassung** `budget-werbung.mp4` (16 s): `budget.html?werbung=1` ohne Titelbild und ohne „Als Nächstes“; Ton `WERBUNG=1 node sound.cjs`.
  Rendern aus dem Repo-Ordner: `python3 -m http.server 8765`, dann `REEL_PAGE='marketing/motion/budget.html?werbung=1' REEL_DUR=16 …`.
