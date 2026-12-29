# TikTok: Geschichten vom Bau

**Idee (Simon, 29.12.2026):** Jede Funktion wird mit einer kleinen Geschichte gezeigt. Lauter und lustiger als Instagram, Hauptsache
Aufmerksamkeit. Bewusst ein eigener Stil, nicht „Planory erklärt“.

## Bauplan je Video (20–27 s, 1080 × 1920)
1. **Panne im ersten Satz** und sofort im Bild, kein Titelbild, kein Logo.
2. Rückblende: wie es dazu kam.
3. Der peinliche Moment (Musik weg, geflüsterte Antwort).
4. Planory löst es: echte App-Bilder, höchstens 6 Sekunden.
5. Letzter Satz greift den Anfang wieder auf. Dann 2 s Logo + „Jetzt testen“.

**Stil:** Zeichentrick mit dicken Linien, Orange/Papier/Dunkel, Texte auf Klebeband, alles mit Stimme und Geräuschen.
**Regeln:** erfundene Figuren und Firmen, nie „wahre Geschichte“ behaupten · App nur so zeigen, wie sie ist · Texte oben, unten und rechts
bleibt frei für die TikTok-Knöpfe · Zahlen passen zur Beispielrechnung.

## Technik
- `waschmaschine/`: `sprechen.py` (Stimme + Zeitplan → `daten.js`), `film.js` (Bilder), `ton.py` (Geräusche und Musik, selbst erzeugt).
- Stimme: Piper „Thorsten emotional“ (CC0, für Werbung frei): surprised, amused, angry, whisper, neutral … Modell von Hugging Face
  (`rhasspy/piper-voices`), nicht im Repo. „Planory“ als „Planori“ schreiben, sonst spricht sie es falsch aus.
- Rendern: `REEL_PAGE=marketing/tiktok/waschmaschine/index.html REEL_DUR=26.54 node marketing/reel/render.cjs full <ordner> 1`, ffmpeg 30 fps.

## Folgen
| Nr. | Erster Satz | Funktion | Stand |
|---|---|---|---|
| 01 | Unsere Rechnung vom Elektriker war in der Waschmaschine. | Rechnung scannen | fertig, wartet auf Simons Urteil |
| 02 | Mein Schwiegervater bohrt nur schnell ein Loch. | Pläne mit markierten Leitungen | Idee |
| 03 | Das Angebot war 8.000 Euro billiger. Ohne Montage. | Angebote vergleichen | Idee |
| 04 | Sechs Helfer haben zugesagt. Gekommen ist Opa. | Helfer planen | Idee |
| 05 | Der Installateur hat auf mein Handy geschaut. Und auf mein Budget. | Beträge verbergen | Idee |
| 06 | Zwei Prozent Skonto. Die Frist war gestern. | Skonto-Erinnerung | Idee |
| 07 | Wir hätten die Fenster fast zweimal bezahlt. | Doppelte Rechnung | Idee |
| 08 | War Salbeigrün fürs Schlafzimmer oder fürs Klo? | Notizen | Idee |

## Text zum Beitrag 01
```
15.168 € bei 40 Grad 🫧 Was ist bei euch am Bau schon alles verschwunden?

#hausbau #häuslbauer #baustelle #hausbauen #baustellenhumor #eigenheim #bauherrin #bauherren
```
Beim Hochladen: „Inhalt offenlegen → Deine Marke“ einschalten. Die Stimme ist computererzeugt, darum auch „KI-generierter Inhalt“.
