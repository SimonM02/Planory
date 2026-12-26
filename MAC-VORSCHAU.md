# Planory am Mac: Änderungen live sehen (wie die Entwickler)

Rechts neben dem Chat siehst du die App, während Claude daran arbeitet: die **Web-App** im Vorschau-Fenster
und die **iPhone-App** im iPhone-Simulator. Einrichten dauert ca. 20–30 Minuten, danach geht es jedes Mal sofort.

## Was du brauchst
- Mac mit **macOS 15** oder neuer
- **Xcode** (hast du schon) – empfohlen Xcode 26 oder 27
- **Claude-App für den Mac**, aktuelle Version: in der App oben **Claude → Nach Updates suchen…**, danach neu starten
- Claude-Abo Pro oder Max (der iPhone-Simulator in Claude ist noch eine Testphase)

## 1. Neuesten Stand holen (Terminal)
```
cd Planory
git pull origin claude/apple-feedback-changes-owr1go
npm install
```

## 2. Planory in Claude öffnen
1. Claude-App öffnen → oben den Tab **Code** wählen.
2. Vor der ersten Nachricht auf die **Ordner-Auswahl** klicken (neben der Umgebung) → **Open a folder** →
   deinen `Planory`-Ordner wählen.
3. Darauf achten, dass die Sitzung **lokal** läuft (auf deinem Mac, nicht in der Cloud).
   Claude liest dort automatisch die Projekt-Regeln (`CLAUDE.md`, Handbuch) – du musst nichts erklären.

## 3. Web-App rechts sehen
- Schreib: **„Starte die Vorschau von Planory.“**
- Rechts öffnet sich das **Browser**-Fenster (sonst: **⌘ + ⇧ + B** oder oben **Browser** wählen).
- Mit dem Knopf **Demo** auf der Anmeldeseite siehst du Planory mit Beispieldaten – nicht mit deinen echten Daten.
- Nach jeder Änderung lädt Claude die Vorschau neu und prüft selbst, ob alles passt.

## 4. iPhone-App rechts sehen
- Schreib: **„Baue die iPhone-App und starte sie im Simulator.“**
  (Claude macht dafür `npx cap sync ios` und baut mit Xcode.)
- Rechts öffnet sich das Fenster **iPhone-Simulator** (Name in der App: **iOS Simulator**). Beim ersten Mal fragt
  Claude, ob es das Gerät steuern darf → erlauben.
- Erscheint kein Gerät: oben **iOS Simulator** wählen → **Attach simulator**.
- Du kannst selbst tippen und wischen (mit der Maus). **⌘ + ⇧ + H** = Home-Taste.
- ⚠️ Im Simulator **nicht mit deinem echten Konto anmelden** – Claude macht Bildschirmfotos, die an Anthropic gehen.
  Nimm ein eigenes **Test-Konto** (z. B. eine zweite E-Mail-Adresse).

## Gut zu wissen
- Die lokale Sitzung arbeitet direkt in deinem Planory-Ordner am Mac. Am Ende lässt du Claude wie gewohnt
  speichern und hochladen („committen und pushen“) – dann bin ich auch hier in der Cloud auf dem gleichen Stand.
- Nicht gleichzeitig hier und am Mac an Planory arbeiten lassen, sonst gibt es doppelte Änderungen. Vor dem Start
  immer Schritt 1 (`git pull`).
- Live gestellt wird weiterhin nur mit deinem OK.
- Am Mac gibt es **kein 30-MB-Limit**: Videos (z. B. App-Tipps von TikTok/Instagram) in einen Ordner legen und
  schreiben „Werte die Videos im Ordner … aus“.
