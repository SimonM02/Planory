# ⭐ iOS-Upload Version 1.4 – Schritt für Schritt

**Stand 21.12.2026:** Code fertig und getestet (172 App-Tests, 25 Sync-Tests grün). Ins Update kommt der ganze Entwicklungsstand – auch die neuen „Demnächst fällig“-Karten; die Apple/Google-Anmeldung ist im Code, in der App aber ausgeblendet (kommt mit 1.5). Für das iPhone-Update braucht es
diese Datei, der Reihe nach abgearbeitet. Dauer insgesamt ca. 45 Minuten, plus Wartezeit bei Apple.

> **Erledigt (Claude, 01.12.2026): Anmeldung nach der E-Mail-Bestätigung.** Wer sich in der App registriert,
> wartet jetzt im Fenster „Bitte bestätige deine E-Mail“. Nach dem Tippen auf den Link in der Mail geht es in der
> App von selbst weiter, es gibt auch den Knopf „Ich habe bestätigt“. Der Link in der Mail öffnet die Seite
> `planory.at/?bestaetigt=app` mit „Zurück zur Planory-App“.
>
> 👉 **Dein Schritt dafür (Browser, 1 Min.):** Supabase › Authentication › URL Configuration › **Redirect URLs**:
> `https://planory.at/**` eintragen, falls es dort noch nicht steht. Ohne diesen Eintrag führt der Link nur
> zur Startseite. Dort kommt dann der Hinweis „Zurück zur App“, es funktioniert also trotzdem.
>
> ✅ Die Web-Seite für `?bestaetigt=app` ist seit 01.12.2026 live.
---

## Schritt 1 – RevenueCat prüfen (Browser, ca. 5 Min.) – WICHTIG
Ohne funktionierende Abos können neue iPhone-Nutzer nicht kaufen.

1. app.revenuecat.com → Projekt **Planory** → **Product catalog → Products**.
2. Bei allen Apple-Produkten muss **kein** orangefarbenes „Could not check“ mehr stehen (das kam von der
   App-Store-Connect-Störung am 18.11.). Steht es noch da: Screenshot an Claude.
3. Es gibt **zwei** Apple-Apps („Planory (App Store)“ und „Planory Bauassistent“). Die echte ist die, deren
   **Public API Key** mit `appl_eML…` beginnt: links **Apps** → App anklicken → API-Key ansehen.
   Die zwei Produkte genau dieser App müssen im **Offering „current“** (Product catalog → Offerings)
   als Monats- und Jahres-Paket eingetragen sein.
4. **Nichts löschen.** Wenn etwas nicht passt: Screenshot an Claude.

## Schritt 2 – Mac: Code holen (Terminal)
```bash
cd Planory
git pull origin claude/apple-feedback-changes-owr1go
npm install
npx cap sync ios
npx cap open ios
```
- In der Ausgabe von `npx cap sync ios` stehen jetzt auch **capacitor-widget-bridge** (für die Widgets) sowie
  wie bisher RevenueCat, Kamera, Teilen, Dateien und App.
- Der neue Ordner `android/` ist für die spätere Android-App und stört das iPhone nicht.
- Bricht `git pull` mit „local changes“ ab: `git checkout -- package.json package-lock.json` und nochmal.

## Schritt 3 – Optional: Widgets (ca. 15 Min.)
Wer die Home-Bildschirm-Widgets gleich mit 1.4 möchte: **`WIDGETS-EINRICHTEN.md` Schritt 2–5**.
Ohne diesen Schritt läuft die App ganz normal, nur ohne Widgets (dann kommen sie mit 1.5).

## Schritt 3b – Xcode: „Teilen → Planory“ für PDFs und Bilder (ca. 5 Min.) – NEU
Damit Planory im Teilen-Menü erscheint (z. B. PDF-Anhang in Gmail → Teilen → **Planory**):

1. Links **App** (blaues Symbol) → Target **App** → Tab **Info**.
2. Ganz unten **Document Types** aufklappen → **+**:
   - Name: `PDF` · Types: `com.adobe.pdf` · Handler Rank: **Alternate**
3. Nochmal **+**:
   - Name: `Bilder` · Types: `public.image` · Handler Rank: **Alternate**
4. Oben in der Liste „Custom iOS Target Properties“ mit **+** einen Eintrag hinzufügen:
   - `Supports opening documents in place` (`LSSupportsOpeningDocumentsInPlace`) = **NO**
   - (Falls Xcode zusätzlich `Application supports iTunes file sharing` vorschlägt: **nicht** nötig.)

Testen (TestFlight): Gmail → Mail mit PDF → Anhang antippen → Teilen-Symbol → in der App-Reihe **Planory**
(evtl. ganz rechts unter „Mehr“). Planory öffnet sich und fragt: **Rechnung / Angebot / Dokument / Plan**.

## Schritt 4 – Xcode: Version und Upload
1. Links das blaue Projekt **App** → Target **App** → **General**.
2. **Version** = `1.4`, **Build** = um 1 höher als beim letzten Upload.
   (Mit Widgets: beim Target **PlanoryWidget** dieselbe Version und denselben Build eintragen.)
3. Geräteauswahl **Any iOS Device (arm64)** → **Product → Archive**.
4. **Distribute App → App Store Connect → Upload** → bestätigen.
5. Auf die Mail „…has completed processing“ warten (10–30 Min.).

## Schritt 5 – TestFlight: kurz am iPhone testen
- [ ] **Abo:** neues Testkonto, nach dem Onboarding „Starte deinen Gratismonat“, mit Sandbox-Konto kaufen,
      „Käufe wiederherstellen“.
- [ ] **Betrag:** Ausgabe mit „18.359,56“ eintippen. In der Liste steht 18.359,56 €.
- [ ] **Rechnung scannen:** dieselbe Rechnung zweimal, beim zweiten Mal kommt „Gibt es diese Rechnung schon?“.
- [ ] **Angebote:** mehrere Fotos/PDFs anhängen, „Neue Version“ anlegen, „Angebote vergleichen“.
- [ ] **KI-Hinweis:** kommt vor der ersten KI-Nutzung genau einmal („Kurzer Hinweis“), danach nie wieder.
- [ ] **Rückgängig:** etwas löschen, dann unten „Rückgängig“ tippen. Der Eintrag ist wieder da.
- [ ] **Suche:** 🔍 oben rechts, Firma oder Betrag eingeben, Treffer antippen.
- [ ] **Ladebildschirm:** Logo baut sich einmal auf, darunter ein schmaler Ladebalken. Danach „Demnächst fällig“-Kärtchen auf der Startseite.
- [ ] **Projekt exportieren:** Einstellungen → „📦 Projekt exportieren“ → Exportieren. Das Teilen-Menü erscheint → „In Dateien sichern“. In der Dateien-App die ZIP antippen: Übersicht.pdf, Rechnungen, Fotos und Tabellen sind drin.
- [ ] **Bauzeitplan einlesen:** Zeitplan → „📄 Einlesen“ → eine PDF eines Bauzeitplans wählen. Die Vorschau zeigt Abschnitte und Termine → „übernehmen“. Danach im Zeitplan prüfen und unten einmal „Rückgängig“ testen.
- [ ] Mit Widgets: Widget hinzufügen und „Rechnung scannen“ antippen. Planory öffnet den Scan.

## Schritt 6 – App Store Connect: Version einreichen
1. Planory → **iOS-App** → **+ Version** → `1.4` → **Build** wählen → Verschlüsselung: **Nein**.
2. **„Neue Funktionen“** (Deutsch) – ohne Emoji und Pfeile, sonst meldet App Store Connect „ungültiges Zeichen“:
   ```
   • Neues Design: runde Felder, eigene Auswahlfelder und Knöpfe – in Hell und Dunkel
   • NEU: Bauzeitplan einlesen – den Zeitplan der Baufirma (PDF, Foto, Excel) hochladen, Planory übernimmt Abschnitte und Termine nach deiner Prüfung
   • NEU: Projekt exportieren – das ganze Projekt als ZIP: Übersicht und Bautagebuch als PDF, alle Rechnungen, Angebote, Fotos und Pläne im Original, alle Listen als Excel-Tabellen
• NEU: Teilen an Planory – PDF oder Foto z. B. aus Gmail oder Dateien direkt an Planory schicken und wählen: Rechnung, Angebot, Dokument, Plan oder Foto
   • NEU: Filter bei Ausgaben (Art, nicht im Budget, Status, bezahlt von, Zeitraum, mit/ohne Beleg) und bei Angeboten (Status, Kategorie, Suche)
   • NEU: Suche über alles und „Rückgängig“ nach dem Löschen
   • Angebote: mehrere Fotos/PDFs, Versionen und Angebote vergleichen – beim Einlesen bleibt das Original-PDF als Anhang
   • Doppelte Rechnungen werden erkannt; Mappe je Kategorie als ein PDF (z. B. für Bank oder Förderung)
   • Bautagebuch: Stunden eintippen und „Gleiche Stunden für alle“
   • Nach der E-Mail-Bestätigung bist du automatisch angemeldet
   • Beträge wie 18.359,56 € werden richtig übernommen; bei offenem Menü oder Fenster scrollt der Hintergrund nicht mehr mit
   • „Demnächst fällig“ auf der Startseite; Abmelden betrifft nur noch dieses Gerät
   • Schnellerer Start: Planory öffnet sofort, das Logo baut sich nur noch einmal auf
• Viele kleine Verbesserungen und Fehlerbehebungen
   ```
   Mit Widgets zusätzlich ganz oben: `• NEU: Widgets für den Home-Bildschirm – Schnellzugriff und nächste Termine`

   Englisch:
   ```
   • New design: rounded fields, custom pickers and buttons – in light and dark
   • NEW: Import construction schedule – upload your contractor's schedule (PDF, photo, Excel); Planory takes over sections and dates after you check them
   • NEW: Export project – your whole project as a ZIP: overview and site diary as PDF, all invoices, quotes, photos and plans as originals, every list as an Excel table
• NEW: Share to Planory – send a PDF or photo straight from Gmail, Files and more to Planory and choose: invoice, quote, document, plan or photo
   • NEW: Filters for expenses (type, not in budget, status, paid by, period, with/without receipt) and for quotes (status, category, search)
   • NEW: Search everything and "Undo" after deleting
   • Quotes: several photos/PDFs, versions and quote comparison – when a quote is read in, the original PDF stays attached
   • Duplicate invoices are detected; PDF folder per category (e.g. for your bank or a grant)
   • Site diary: type in hours and "Same hours for everyone"
   • You're signed in automatically after confirming your email
   • Amounts like 18,359.56 are taken over correctly; when a menu or window is open, the background no longer scrolls
   • "Coming up" on the home screen; signing out only affects this device
   • Faster start: Planory opens right away, the logo only builds once
• Many small improvements and bug fixes
   ```
   With widgets add at the top: `• NEW: Home Screen widgets – quick actions and upcoming dates`
3. **Untertitel und Keywords** (geht nur zusammen mit einer neuen Version – also jetzt): aus `APPSTORE-TEXT.md` übernehmen –
   Deutsch: Untertitel „Hausbau-Budget & Bautagebuch“ + Keywords-Zeile; Englisch: Subtitle + Keywords aus dem englischen Teil.
4. **App-Review-Informationen → Anmerkungen** (Prüfer-Konto bleibt, vorher einmal damit einloggen):
   ```
   Hello,
   Planory is a project-management app for adults building or renovating a house.
   New in 1.4: new design (light/dark); export of the whole project as a ZIP file (saved via the share sheet); filters for expenses and quotes; search; undo after delete;
   quotes with several attachments, versions and quote comparison; duplicate-invoice warning; PDF folder
   per category; site-diary hours; automatic sign-in after email confirmation; import of a construction schedule
   from a file the user picks (PDF, photo, Excel) – the user checks a preview before anything is saved.
   Share to Planory: the app registers for PDF and image document types, so a PDF or photo can be sent
   from another app (share sheet / "Open in Planory"). The user then chooses where to file it (invoice,
   quote, document, plan or photo). Nothing is uploaded or analysed without the user's choice.
   AI features (invoice/quote scan, schedule import, quote comparison, building advisor): before the FIRST transfer of any
   content to a third-party AI service, the app shows a one-time consent dialog ("Quick note … processed
   by an AI service – not for training", OK / Cancel). Cancel sends nothing. The provider (Anthropic, USA)
   is named in the privacy policy (https://planory.at/datenschutz.html). The demo account in the Sign-In
   Information has full access.
   Thank you!
   ```
5. **Zur Prüfung hinzufügen → Zur Prüfung einreichen.**

## Schritt 7 – Danach (nicht für den Upload nötig)
- ✅ **RevenueCat-Webhook** läuft bereits (Apple-Abos erscheinen in Supabase).
- **Fotos-Speicher absichern** (OFFENE-PUNKTE 10a): erst, wenn die meisten Nutzer 1.4 haben.
- Die neuen Funktionen ins Info-/Hilfe-Material und in einen Instagram-Post übernehmen.

## So erkennst du, dass alles geklappt hat
- Nach Schritt 4: Build in TestFlight „Bereit zum Testen“.
- Nach Schritt 6: Status „Warten auf Prüfung“, später Mail „Ready for Distribution“.
- Danach zeigt die alte App (1.3) beim Start unten „🆕 Neue Planory-Version verfügbar“.
