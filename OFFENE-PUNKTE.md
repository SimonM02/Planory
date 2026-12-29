# Offene Punkte / To-do (Planory)

Kurze Merkliste, damit wir nichts vergessen. Stand: 03.11.2026.

## 🧭 Fahrplan für Simon (Stand 17.12.2026) – von oben nach unten abarbeiten
Grundsatz: zuerst, was **neue Kund:innen bringt** (gefunden werden, leicht anmelden), dann Vertrauen/Recht, dann Ausbau.
Alles Technische dahinter ist fertig – es fehlt nur dein Klick in den jeweiligen Konten.

**Block 1 – vor Weihnachten (ca. 1,5 Std.)**
1. [x] **iPhone-Update 1.4 im App Store** (hochgeladen 21.12.2026, Build 5; laut Simon am 22.12.2026 erschienen) – enthält u. a. Bauzeitplan einlesen, Export, Teilen an Planory, Filter, „Demnächst fällig“-Karten.
   - ⚠️ **Ab April 2027 verlangt Apple Xcode 27 (iOS-27-SDK)** für jeden Upload – vor dem nächsten Update am Mac Xcode aktualisieren. Altersfreigabe: neue Fragen (Standortfreigabe, Dating → „Nein“) bis 15.01.2027 beantworten; China (Festland) bei Verfügbarkeit abwählen (sonst Pflichtangaben bis 31.01.2027).
       Beim Einreichen neuen **Untertitel + Keywords** aus `APPSTORE-TEXT.md` mit eintragen.
       Vorher Supabase → Authentication → URL Configuration → Redirect URLs `https://planory.at/**`.
2. [ ] **Google Search Console** (15 Min.): Sitemap `sitemap.xml` neu einreichen + „URL prüfen → Indexierung beantragen“ für:
       `https://planory.at/`, `/funktionen/`, `/preise/`, `/ratgeber/`, `/hausbau-kosten-2027/`, `/baukosten-excel-vorlage/`,
       `/baukosten/`, `/hausbau-checkliste/`, `/angebote-vergleichen/`, `/bautagebuch/`.
3. [ ] **Bing Webmaster Tools** (5 Min.): bing.com/webmasters → mit Google anmelden → „Aus Search Console importieren“.
4. [ ] **Stripe** (5 Min.): Kundenportal → Abos kündigen „Am Ende des Abrechnungszeitraums“ + Erinnerung 7 Tage vor Ende des Testzeitraums.
5. [ ] **Supabase** (5 Min.): Authentication → Policies → „Leaked Password Protection“ einschalten.

**Block 2 – zwischen den Feiertagen (ca. 1,5 Std.)**
6. [ ] **Support-Mail** support@planory.at mit Zoho (`SUPPORT-MAIL-ZOHO.md`, 30 Min.) → Claude Bescheid geben
       (stellt Website/Impressum/AGB/App-Store um + Bestätigungs-Mails mit Absender „Planory“).
7. [ ] **Anmelden mit Apple/Google** einrichten (`ANMELDUNG-APPLE-GOOGLE.md`, 45 Min.) → testen → Claude stellt live.
8. [ ] **Instagram vom Privatkonto trennen + Meta Ads** (`INSTAGRAM-META.md`, ca. 45 Min.; braucht zuerst Punkt 6 Support-Mail).
       Danach: planory.at in die Bio, Konto auf „Business“, Posting-Plan `marketing/INSTAGRAM-PLAN.md` (2× pro Woche).
       Instagram-Name: **planory_bauassistent** (kommt mit der nächsten Website-Änderung auf die Website).
   - [ ] **TikTok-Konto für Planory** anlegen (Unternehmenskonto, Link planory.at) und die Serie „Bau-Beichte“ posten: 3 Folgen pro Woche, Dateien und
       Texte in `marketing/tiktok/PLAN.md`. Beim Hochladen „Deine Marke“ und „KI-generierter Inhalt“ einschalten.
9. [ ] **App Store Connect → Vereinbarungen**: prüfen, ob du im „App Store Small Business Program“ bist (15 % statt 30 % Provision).

**Block 3 – Jänner**
10. [ ] **WKO-Termin** (ein Termin für alles): Gewerbe/Kleinunternehmer/USt., AGB, Datenschutz, Widerrufs-Button fürs Web-Abo,
        Stripe-Knopftext, Ratgeber + Excel-Vorlage. Vorher Auftragsverarbeitungsverträge (Anthropic, Supabase, Vercel, Stripe,
        RevenueCat, Apple, GitHub) herunterladen und ablegen.
11. [ ] **OÖN**: `marketing/oen-2027/TEXTE.md` durchlesen, eigenes Foto (300 dpi). Abgabe online bis **23.02.**, Print bis **01.03., 12 Uhr**.
12. [ ] **Werbung:** Instagram zuerst (5 €/Tag, 7 Tage, `marketing/werbung/instagram-jaenner-2027.md`), nach 7 Tagen Screenshot an Claude zum Auswerten. Danach **Facebook-Seite „Planory“** anlegen und auf beiden werben (`INSTAGRAM-META.md`).

**Bewusst nicht (Simon 26.12.2026, aus App-Tipp-Videos):** Login-/Start-Umbau, Demo offen, Gastmodus, längeres Onboarding, Erste-Schritte-Liste, Absprung-Messung, Knopf-Animationen, Store-Bilder, 10-s-Video.

**Später (Claude meldet sich):** Update 1.5 (Apple/Google-Anmeldung in der App, Profile „Wer bin ich?“, Förderungen, Skonto-Nachfrage, neue Startseite/Zeitplan, Ladeanzeigen, Teilen-Fix) · Belege/Fotos privat speichern ·
Android · neue Ratgeber-Seite alle 1–2 Monate · Apple-Schlüssel für die Anmeldung alle 6 Monate erneuern.

**Claude erledigt ohne dich:** Cockpit im Blick (neue Konten/Abos), Serie „Planory erklärt“ (Folgen 3+), Motion-Graphics-Tests,
Texte für Posts, OÖN-Feinschliff, Feedback von Kund:innen umsetzen.

---

## 👉 Ältere Detail-Notizen (Stand 03.11.2026 – Erledigtes ist mit ✅ markiert)
**🔴 Diese Woche:**
0. **Support-Mail support@planory.at einrichten (Simon, gemerkt 16.12.2026):** Zoho Mail Lite (ca. 1 €/Monat), Anleitung Schritt für Schritt in `SUPPORT-MAIL-ZOHO.md` (Domain liegt bei helloly). Danach Claude Bescheid geben → stellt Website, Impressum, AGB, Datenschutz, App-Store-Texte und Supabase-Mails um.
1. ✅ **iOS v1.3 ist live** im App Store.
2. **Stripe → Kundenportal → Abos kündigen:** „Am Ende des Abrechnungszeitraums“ (sonst endet der
   Gratismonat beim Kündigen sofort). Optional: Erinnerungs-Mail 7 Tage vor Testende.
3. **Support-Fall einer Kundin** (Budget-Eingabe/Adresse fehlt) – Details im Chat, Antwort an sie offen.
4. **Serie „Planory erklärt“ starten:** Musik aus den 3 Proben wählen → Claude setzt sie unter Intro,
   Folge 1 und 2. Posten: Intro So 8.11., Folge 1 Di 10.11., Folge 2 Fr 13.11.
   (Texte + Titelbilder: `marketing/serie/PLAN.md`).
5. **Instagram:** Profil auf Business/Creator (nötig für „Beitrag bewerben“), planory.at in die Bio,
   Instagram-Namen an Claude (für „@…“ in den Texten).
   **Story-Highlights: Vorschaubilder (Cover) fehlen noch** – z. B. Budget, Rechnungen, Bautagebuch, Angebote,
   Tipps. Claude kann sie im Planory-Stil erstellen (Orange/Dunkel, Linien-Symbol, 1080×1920 mit rundem Mittelteil).

**🟠 Bald (1–2 Wochen):**
5a. ✅ **Neu in der App – im Web live seit 15.11.2026:** Ladeanzeige bei allen Uploads, mehrere Fotos/PDFs bei
   Angeboten, „📁 Mappe als PDF“ je Kategorie, Rückfrage bei doppelter Rechnung (gleicher Betrag schon eingebucht).
   Aufs iPhone kommt es mit dem nächsten Update (v1.4) – dort bitte die Foto-Auswahl kurz testen.
5d. ✅ **Angebote: Versionen + KI-Vergleich – im Web live seit 15.11.2026** (iPhone mit v1.4). Nachverhandelte Angebote
   als „V2, V3 …“ mit Verlauf; die KI zeigt, was weggefallen/dazugekommen ist und wo sich Preise geändert haben
   (Fotos oder PDF, bis 8 Seiten je Version). → Simon: mit einem echten Angebot ausprobieren und Rückmeldung geben
   (bisher nur mit nachgestellten KI-Antworten getestet).
   Seit 16.11.2026 außerdem: Versionen frei wählen (z. B. V1 mit V3) und zwei Angebote verschiedener Firmen mit KI
   vergleichen („✨ Angebote vergleichen“).
5c. ✅ **Erledigt – Apple-Abos kommen in Supabase an** (RevenueCat-Webhook läuft, Verlängerungen sichtbar). (Alt:) **Apple-Abos in Supabase sehen (2 kurze Schritte, Simon)** – Technik ist seit 15.11.2026 fertig und live,
   wartet nur auf den Code (denselben Code an beiden Stellen; er steht im Chat vom 15.11., sonst einfach einen
   neuen, langen ausdenken – nie ins Repo schreiben):
   1. **Vercel** → Projekt → Settings → Environment Variables → Name `RC_WEBHOOK_AUTH`, Wert = der Code →
      Save → „Redeploy“.
   2. **RevenueCat** → Projekt → Integrations → Webhooks → „Add new configuration“: URL
      `https://bauplan-weld.vercel.app/api/abo-status?hook=revenuecat`, „Authorization header value“ = der Code →
      speichern → **„Send test event“** (trägt alle laufenden Abos nach).
   Danach Claude Bescheid geben → prüft die Ansicht `abo_uebersicht`.
5e. **Apple Pay im Web prüfen (Simon, später – am 16.11. gemerkt):**
   1. Stripe → Einstellungen → Zahlungsmethoden: Apple Pay (und Google Pay) eingeschaltet?
   2. Am iPhone in Safari mit einem Testkonto bis zur Bezahlseite gehen: erscheint der schwarze Apple-Pay-Knopf?
      Wenn nicht → Screenshot an Claude.
   Hintergrund: Die Bezahlseite ist die gehostete Stripe-Checkout-Seite mit `payment_method_types: ['card']`
   (`api/stripe-checkout.js`); Apple Pay erscheint dort laut Stripe ohne weitere Einrichtung. In der iPhone-App läuft
   das Abo ohnehin über Apple (Face ID). iPhone-Abos stehen nie in Stripe, sondern in Supabase `abo_uebersicht`
   (sobald Punkt 5c erledigt ist).
5b. ✅ **Supabase-Kosten:** Testprojekt „buildora-staging“ am 15.11.2026 gelöscht → ab der nächsten Rechnung
   25 $ + MwSt. statt 42 $ im Monat. Planory läuft nur auf „Bau App Project“. Optional: Planory von „Nano“ auf
   „Micro“ stellen (im Pro-Guthaben enthalten, ein paar Minuten Ausfall → abends).
6. ✅ **Neue Website (5 Seiten, Stil „Bauplan“)** – live seit 09.11.2026 (planory.at, /funktionen/,
   /preise/, /ueber/, /hilfe/). Tipp: in der Instagram-Bio direkt auf eine Seite verlinken.
7. **Rechtlich prüfen lassen (ein Termin, WKO/Anwalt):** AGB, Datenschutzerklärung,
   **Widerrufs-Button** („Vertrag widerrufen“, § 13a FAGG) fürs Web-Abo, Stripe-Bestellknopf im
   Gratismonat, Kennzeichnung von KI-Personen in Werbung (Reel 3). Danach baut Claude ein, was nötig ist.
8. **Folgen 3–4** (Zeitplan, Aufgaben) – Claude baut mit derselben Vorlage, Simon prüft.
9. **Android-App (Google Play)** – bald starten:
   - ✅ **Ab sofort (16.11.2026):** planory.at lässt sich am Android-Handy in Chrome wie eine App installieren
     (Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm“) – eigenes Symbol, ohne Browserleiste, Abo über Stripe.
     Technik: `manifest.webmanifest` + `icon-512.png`. Das ist die Brücke, bis die Play-Store-App da ist.
   - **Weg ohne 12 Tester (Stand 16.11.):** Das Apple-Developer-Konto zählt für Google nicht. ① Nachsehen, ob es als
     **Organisation** angelegt ist (developer.apple.com → Account → Membership → „Entity Type“) – dann gibt es schon
     eine D-U-N-S-Nummer. ② Sonst: Mit Gewerbeanmeldung kostenlos eine D-U-N-S beantragen (Tage bis Wochen) → Google-
     Konto als **Organisation** → kein Testerzwang. Ob für den Abo-Verkauf ein Gewerbe nötig ist: beim WKO-Termin
     (Punkt 7) mitklären. ③ Plan B privates Konto: 12 Tester × 14 Tage (Familie, Bekannte, Instagram-Follower mit
     Android, Tester-Tauschgruppen); bezahlte „Tester-Dienste“ meiden – Google prüft echte Nutzung.
   - **Simon:** Google-Play-Entwicklerkonto anlegen (einmalig ca. 25 $, Identitätsprüfung dauert ein
     paar Tage). Wichtig: Bei einem **privaten** Konto verlangt Google vor der Veröffentlichung einen
     geschlossenen Test mit **mindestens 12 Testern über 14 Tage** – bei einem **Firmenkonto**
     (braucht D-U-N-S-Nummer) entfällt das. Vorher entscheiden, welches Konto.
     Weg zum Firmenkonto: ① prüfen, ob es schon eine D-U-N-S gibt (bei Apple-Firmenkonto vorhanden),
     sonst kostenlos über developer.apple.com/enroll/duns-lookup beantragen (Daten genau wie
     Gewerbeanmeldung, ca. 5 Werktage) → ② Google Play Console → „Organisation“ → D-U-N-S eingeben.
   - ✅ **Claude (18.11.2026):** Android-Projekt `android/` angelegt und Probe-Build erfolgreich. Fertig sind
     Icon/Startbild, Zurück-Taste, Berechtigungen und Schnellzugriffe, außerdem Store-Texte DE/EN, das
     Formular „Datensicherheit“, Feature-Grafik und Screenshots (`PLAY-STORE-TEXT.md`, `android/STORE/`).
     **Alle weiteren Schritte für Simon: `ANDROID-EINRICHTEN.md`.**
   - **Offen (nach Simons Schritten):** Push über Firebase (braucht `google-services.json`, Server-Versand
     über FCM). RevenueCat-Schlüssel `goog_…` eintragen. Datenschutzerklärung um Google/Firebase ergänzen.
     **Ohne Google-Abo nicht veröffentlichen.**
10. **Erste kleine Werbung testen:** z. B. 5 €/Tag, Österreich, Interessen Hausbau/Eigenheim
   (Musik ist eingebaut und für Werbung erlaubt).

**🟡 Wenn Zeit ist:**
10b. **E-Mail mit planory.at – entschieden 16.12.2026: Zoho Mail Lite (ca. 1 €/Monat), Domain liegt bei helloly.** Anleitung: `SUPPORT-MAIL-ZOHO.md`. Danach Claude: Website/Impressum/AGB/Datenschutz/App-Store auf support@planory.at, Supabase-SMTP über noreply@planory.at.
    (Alt:) z. B. support@planory.at.
    Empfehlung **Google Workspace Business Starter** (ca. 6,80 €/Monat im Jahrestarif bzw. 8,10 € monatlich, 1 Postfach;
    support@, info@, rechnung@ als kostenlose Zusatzadressen; Bedienung wie Gmail). Alternativen: Zoho Mail (gratis bis
    5 Nutzer bzw. ca. 1 $/Monat) oder Postfächer beim Domain-Anbieter, falls im Paket.
    ① **Simon:** herausfinden, wo planory.at gekauft wurde (Gmail nach „planory.at“/„Domain“ durchsuchen oder Konto-/
    Kartenauszug) → Namen an Claude. ② Claude: Klick-Anleitung für genau diesen Anbieter (Bestätigungs-Eintrag, MX,
    SPF/DKIM/DMARC, Testmail). ③ Danach Claude: Impressum/Datenschutz/AGB/Website auf support@planory.at umstellen,
    Supabase-Mails (Anmeldung, Passwort) über noreply@planory.at (eigener SMTP), restliche Stellen mit der Gmail-Adresse.
10a. **Belege/Fotos privat speichern (geplant 16.11.2026, Simon: „einplanen“):** Heute liegen Rechnungsbelege,
    Angebots-Anhänge und Fotos im öffentlichen Supabase-Speicher `uploads` – wer einen Link hat, kann die Datei ohne
    Anmeldung öffnen (Liste aller Dateien gibt es nicht, Links praktisch nicht zu erraten). Dokumente sind schon privat
    (`dokumente`). Ziel: `uploads` privat, die App holt beim Anzeigen kurzlebige Links (`createSignedUrl`) – auch für
    die Kategorie-Mappe (PDF) und die KI-Vergleiche. Reihenfolge: ① App liest Pfad statt fester Adresse (alte Einträge
    haben `scanUrl`/`url`) → ② erst wenn iPhone v1.4+ verbreitet ist (v1.3 kennt nur öffentliche Links) den Speicher
    privat schalten. Support danach: Claude erzeugt kurzlebige Links per Admin-Zugang; Simon sieht alles im
    Supabase-Dashboard unter Storage.
11. **GitHub privat machen:** Domain-Anbieter von planory.at nennen → Website zu Vercel, dann Projekt
    auf „Privat“. **Vorher:** App Store Connect → App-Informationen → Datenschutz-URL auf
    `https://planory.at/datenschutz.html`.
12. **Auftragsverarbeitungsverträge** ablegen + EU-US Data Privacy Framework je Anbieter prüfen
    (Checkliste in `VERARBEITUNGSVERZEICHNIS.md`).
13. **Reel 3 „Ein Tag auf der Baustelle“** (KI-Fotos + echte App): wartet auf Freischaltung der Domain
    `d8j0ntlcm91z4.cloudfront.net`; Fotos sind erstellt (0,6 von 6 Gratis-Credits verbraucht).
14. Vercel `APNS_BUNDLE_ID` = `com.planory.bauassistent` · die 3 seit 14.08. bearbeiteten Ausgaben auf
    MwSt prüfen · Supabase-Auth-E-Mails (Absender „Planory“, Texte, Leaked Password Protection) ·
    Todoist einrichten · v1.4 (Profile, Widgets, neue App-Store-Bilder).

## Aktueller Stand (kurz)
- ✅ **App ist LIVE im App Store** – „Planory - Bauassistent" (`com.planory.bauassistent`).
- ✅ **Web (planory.at) ist live** und bekommt alle Fixes sofort.
- ✅ **Sicherheit gehärtet** (RLS `subscriptions`, Stripe-Webhook/Checkout, KI-Kostenschutz,
  XSS, DB-Funktionen) – Backend live.
- ✅ Im Web bereits live & für den nächsten iOS-Build bereit: **Helfer-Modul**,
  **Abo-Glückwunsch + Pro-Knopf**, **Landing-Preis**, **komplette DE/EN-Übersetzung**,
  **Eigenleistung-Fix**.

## iOS-Build v1.3 – hochgeladen & eingereicht (21.10.2026), wartet auf Apple
**→ Genaue Schritt-für-Schritt-Anleitung: `NAECHSTER-BUILD-v1.3.md`**

Die iPhone-App läuft noch mit v1.2. Im Web (planory.at) sind seit 16.10.2026 alle Fixes live –
in die App kommen sie nur mit einem neuen Build. Stand Dev-Branch: alle Tests grün
(pruefen 118/118, mobile-e2e 120/120, sync-e2e 22/22, todoist-api 14/14, push-api 4/4, app-version-api 6/6,
abo-api 10/10).
- [x] **VOR dem Upload – App Store Connect → Planory → Abos (Monat UND Jahr), je:**
      „Einführungsangebote“ → **+** → alle Länder → Start: heute, kein Ende →
      **„Kostenlos“ (Free Trial), Dauer „1 Monat“**. Ohne dieses Angebot zeigt die App neuen Nutzern
      den normalen Preis ohne Gratismonat (sie zahlen dann sofort). Apple prüft automatisch, wer schon
      einmal gratis getestet hat.
- [x] Mac, im Planory-Ordner im Terminal (der Reihe nach):
      1. `git checkout -- package.json package-lock.json` (verwirft nur die lokal von Hand
         installierten Paket-Einträge – RevenueCat/Abo und Kamera stehen jetzt fest im Projekt;
         ohne diesen Schritt bricht der Pull ab)
      2. `git pull origin claude/apple-feedback-changes-owr1go`
      3. `npm install` (neu: Teilen + Dateien für PDFs; Abo + Kamera bleiben erhalten)
      4. `npx cap sync ios` → in der Ausgabe müssen u. a. **@revenuecat/purchases-capacitor**,
         **@capacitor/camera**, **@capacitor/share**, **@capacitor/filesystem** und **@capacitor/app**
         (neu: für den Hinweis „Neue Version verfügbar“) stehen
      5. Xcode: **Version 1.3**, Build +1 → Product → Archive → Distribute → Upload (Ablauf wie
         NAECHSTER-BUILD-v1.2.md; Info.plist-Kamera-Einträge sind schon drin)
- [x] What's New (final):
      „Großes Update:
       • 1 Monat gratis testen – danach jederzeit kündbar
       • NEU: Aufgaben – eigene Kategorien, Unteraufgaben, „Heute“ und „Kommende Tage“,
         wiederkehrende Aufgaben und Uhrzeit
       • Zeitplan neu: übersichtlicher, Status per Tipp, Punkte landen automatisch im richtigen Abschnitt
       • Budget und Kostenentwicklung als klare Grafiken
       • Ausgaben „nicht im Budget“ (z. B. Eigenleistung) per Häkchen
       • Startseite: Schalter für Beträge und KI-Berater
       • Bautagebuch: Fotos im Eintrag, Wetter per Antippen und als Erinnerungs-Buch (PDF)
       • PDFs und Fotos teilen, drucken oder in Dateien sichern
       • Rechnung scannen: Kategorie wird automatisch erkannt, „Bezahlt von“ direkt eintragen
       • Ausgabenliste nach Kategorie filtern – mit Summe
       • Viele Verbesserungen und Fehlerbehebungen – Einträge gehen nicht mehr verloren“
- [ ] Am iPhone prüfen: PDF-Beleg antippen (öffnet als PDF? zurück in die App möglich?) ·
      Bautagebuch → „📖 Buch" → Teilen-Menü erscheint → Drucken / „In Dateien sichern" ·
      ein Eingabefenster offen lassen und ☰ tippen (Fenster schließt, bei Eingaben Rückfrage) ·
      Zeitplan „+ Abschnitt" (springt zum neuen Abschnitt) · Bautagebuch „+ Eintrag" (Wetter-Felder) ·
      Foto öffnen → „⬇ Herunterladen“ (Teilen-Menü erscheint, kein Festhängen) · Demo starten: Banner
      „✕ Demo beenden“ steht unter der Uhrzeit und ist antippbar · Abo-Seite zeigt die Apple-Preise ·
      Aufgaben: Kategorie anlegen, Unteraufgabe, „Demnächst“.
- [ ] Vercel → Projekt → Settings → Environment Variables: steht `APNS_BUNDLE_ID` drin, muss der Wert
      `com.planory.bauassistent` sein (die Anleitung nannte früher fälschlich `com.planory.bau` – dann
      kommen keine Push-Mitteilungen an). Fehlt die Variable, passt es automatisch.
- Hinweis bis alle v1.3 haben: Bearbeitet jemand in der alten App v1.2 eine Aufgabe, verliert sie
  Kategorie/Unteraufgabe/Wiederholung (die alte App kennt diese Felder nicht) – kein Datenverlust
  am Inhalt, nur die neue Zuordnung. Mit v1.3 ist das erledigt.
- Hinweis: Alte Eigenleistungen werden beim ersten Öffnen mit der neuen Version automatisch zu
  Ausgaben „nicht im Budget" (einmalig; die alten Daten bleiben als Sicherung erhalten).
- [ ] Nach dem Update: die 3 seit 14.08. bearbeiteten Ausgaben (1 davon in Simons Konto) kurz auf
      die richtige MwSt prüfen (alter Fehler: MwSt vom letzten Bearbeiten blieb hängen).
- Ab v1.3 eingebaut: Die App prüft beim Start (höchstens alle 12 h) die Version im App Store und
  zeigt NUR bei einer wirklich neueren Version unten „🆕 Neue Planory-Version verfügbar · Jetzt
  aktualisieren“ (öffnet den App Store; „Später“ = 3 Tage Ruhe). Wirkt also ab dem Update auf v1.4.
- Seit 21.10.2026 im Web, kommt mit **v1.4** aufs iPhone (v1.3 war schon eingereicht):
  Ladebildschirm mit Logo, das sich aufbaut (Kran → Haus → Dach); ruhiges Erinnerungs-Kärtchen
  „Demnächst fällig“ statt oranger Warn-Meldungen.
  Abmelden meldet nur noch das eigene Gerät ab (vorher alle Geräte des Kontos).
- [ ] v1.4 – iPhone-Widgets: **Code fertig (16.11.2026)** – „Planory – Schnellzugriff“ (erste 4 Dashboard-
      Schnellzugriffe, Tippen springt direkt hin) und „Planory – Termine & Aufgaben“ (Aufgaben, Zeitplan, Zahlungen,
      Skonto, Wartung, Helfer; ohne Beträge). **Simon am Mac:** `WIDGETS-EINRICHTEN.md` Schritt für Schritt
      (Widget Extension anlegen, App Group, URL-Schema `planory`). Xcode-Fehler als Screenshot an Claude.
- [ ] Am iPhone (neues Testkonto, nach dem Einführungsangebot) prüfen: nach dem Onboarding erscheint
      „Starte deinen Gratismonat“ mit „1 Monat gratis, danach 28,99 € / Jahr“ · Kauf mit Sandbox-Konto
      → Glückwunsch „Dein Gratismonat läuft“ · „Käufe wiederherstellen“ · „Erst die Demo ansehen“ →
      „Demo beenden“ führt zurück.

## Probeabo (seit 20.10.2026 im Web live)
- Konten ab **21.10.2026** (`PROBEABO_AB` in index.html + api/stripe-checkout.js) bekommen den
  Gratismonat nur noch als **Probeabo**: 30 Tage gratis, danach automatisch 28,99 €/Jahr bzw.
  3,99 €/Monat, vorher kündbar. Ohne Abo: nur die Demo. Ältere Konten: unverändert.
- Web: Stripe-Testzeitraum (nur beim ersten Abo, Karte wird hinterlegt; kein zweiter Gratismonat,
  auch nicht nach einem Apple-Gratismonat). Kündigen über Einstellungen → Abo verwalten (Kundenportal).
- [ ] **Stripe-Dashboard → Einstellungen → Billing → Kundenportal → „Abos kündigen“:** auf
      **„Am Ende des Abrechnungszeitraums“** stellen (nicht „sofort“) – sonst endet der Gratismonat
      beim Kündigen sofort statt nach 30 Tagen.
- [ ] Empfehlung: Stripe → Einstellungen → Billing → Abos und E-Mails → **Erinnerung 7 Tage vor Ende
      des Testzeitraums** einschalten. Die Kartenfirmen (Visa/Mastercard) verlangen bei Gratismonaten mit
      hinterlegter Karte eine Vorab-Info; die schickt dann Stripe, nicht die App.
- Übergang bis v1.3: In der alten iPhone-App (v1.2) gilt für neue Konten noch der alte Gratismonat.
- Wer ein Abo hatte und es beendet, sieht seine Daten weiter (Nur-Lesen) – kein Aussperren.
- Abos aus der iPhone-App werden jetzt auch auf planory.at erkannt (neue Server-Funktion
  `api/abo-status`, fragt RevenueCat). Einmal mit einem echten Apple-Abo im Web einloggen und prüfen,
  dass „Pro-Mitglied“ erscheint.
- [ ] **AGB (`agb.html`) von WKO oder Anwalt prüfen lassen** (Entwurf mit Rücktrittsbelehrung nach
      FAGG, Laufzeit, Gratismonat, Kündigung). Ist bereits verlinkt (Startseite unten, Probeabo-Fenster).
      Dabei auch fragen: Reicht die Beschriftung des Stripe-Bestellknopfs im Gratismonat („Testphase
      starten“ + unser Hinweis „danach 28,99 €/Jahr“) für § 8 Abs. 2 FAGG („zahlungspflichtig bestellen“)?

- [ ] **Abo abgelaufen – Funktionen selbst prüfen** (Web + iPhone) mit einem Testkonto, dessen Abo
      beendet ist (Stripe-Testabo kündigen bzw. Apple-Sandbox-Abo auslaufen lassen):
      - eigene Daten bleiben sichtbar („Nur-Lese-Modus“, unten „👁 Nur-Lese-Modus · Abo aktivieren“)
      - Aufgaben und Wartungen abhaken geht weiterhin
      - Neues eintragen, bearbeiten, löschen und die KI (Bauberater, Rechnung scannen) öffnen das
        Abo-Fenster mit dem normalen Preis – **ohne** „gratis“ (kein zweiter Gratismonat)
      - neues Abo abschließen → sofort wieder alles frei
      - zum Vergleich: ein neues Konto **ohne** jedes Abo sieht nur „Starte deinen Gratismonat“ bzw. die Demo
- Testzeitraum bleibt **30 Tage** (Entscheidung 21.10.2026). Nach 2–3 Monaten mit echten Zahlen
  (wie viele nach dem Gratismonat zahlen) neu bewerten.

- [ ] Später überlegen: Live-Updates (z. B. Capgo/Appflow) – dann kämen reine Web-Fixes ohne
      neuen App-Store-Build aufs iPhone.

## Datenschutz (KI & Dienstleister) – Stand 28.10.2026
- [x] Datenschutzerklärung: Anthropic genau beschrieben (kein Training, kurze Aufbewahrung), RevenueCat
      ergänzt, neuer Punkt „Übermittlung in Drittländer“ (USA: DPF/Standardvertragsklauseln).
      `privacy.html` (alt) leitet auf `datenschutz.html` weiter.
- [x] App: einmaliger Hinweis vor der ersten KI-Nutzung („… an Anthropic (USA) … nicht zum Training“).
      Web live, iPhone mit v1.4.
- [ ] **Auftragsverarbeitungsverträge (DPA) herunterladen und ablegen**: Anthropic, Supabase, Vercel,
      Stripe, RevenueCat, GitHub – Liste in `VERARBEITUNGSVERZEICHNIS.md`.
- [ ] Je Anbieter prüfen, ob er im **EU-US Data Privacy Framework** zertifiziert ist
      (dataprivacyframework.gov) – sonst gelten die Standardvertragsklauseln aus dem DPA.
- [ ] **Datenschutzerklärung zusammen mit den AGB** von WKO/Anwalt gegenlesen lassen.
- [ ] Beim selben Termin: **Ratgeber-Seiten inkl. gratis Excel-Vorlage** (`/hausbau-kosten-2027/`, `/baukosten-excel-vorlage/`) kurz mit ansehen lassen.

## 🔐 Anmelden mit Apple / Google
- [ ] **Simon: Einrichtung bei Google, Apple und Supabase** nach `ANMELDUNG-APPLE-GOOGLE.md` (ca. 30–45 Min.). Danach erscheinen die Knöpfe auf planory.at automatisch.
- [ ] Apple-Schlüssel (Secret Key) alle **6 Monate** erneuern – Datum hier eintragen, sobald eingerichtet.
- [ ] **iPhone-App mit 1.5:** native Anmeldung (Plugin `@capacitor-community/apple-sign-in` + `supa.auth.signInWithIdToken`, Google nativ oder über `@capacitor/browser` mit `planory://`-Rückkehr). Apple verlangt Apple-Anmeldung, sobald Google angeboten wird.

## 🔎 SEO – Simon (nach dem Live-Stellen am 23.11.2026; Prüfung 14.12.: planory.at ist noch praktisch nicht in Suchmaschinen)
- [ ] **DRINGEND – Search Console:** Startseite + alle Ratgeber (auch `/hausbau-kosten-2027/`, `/baukosten-excel-vorlage/`)
      per „URL prüfen → Indexierung beantragen“ einreichen und `sitemap.xml` neu einreichen.
- [ ] **Bing Webmaster Tools** (bing.com/webmasters): mit Google anmelden → „Aus Google Search Console importieren“ (2 Min.).
      Bing ist auch die Quelle für ChatGPT/Copilot-Suchen. Danach `node site-quelle/indexnow.mjs` (Claude macht das beim Live-Stellen).
- [ ] **App Store Connect:** Untertitel/Schlüsselwörter prüfen (Hausbau, Baukosten, Bautagebuch, Rechnungen, Bauherr) – Vorschläge von Claude holen.
- [ ] **Links von außen (ehrlich, als Bauherr):** energiesparhaus.at-Forum (Threads zu Baukosten-Tracking/Excel – dort passt die
      gratis Excel-Vorlage), WKO-Firmen-A–Z mit Website, Instagram-Bio, OÖN-Online-Artikel (Link mit `utm_source=oen`).
- [ ] Instagram-Namen an Claude → wird auf der Website verlinkt (Fuß + strukturierte Daten).
- [ ] Search Console: **Sitemaps** → `sitemap.xml` neu einreichen.
- [ ] Search Console: **URL prüfen → Indexierung beantragen** für `/ratgeber/`, `/hausbau-checkliste/`,
      `/baukosten/`, `/angebote-vergleichen/` und `/bautagebuch/`.
- [ ] Nach 2–4 Wochen: Leistung → Suchanfragen als Screenshot an Claude, damit die Texte nachgeschärft werden.
- [ ] Backlinks: planory.at in der Instagram-Bio, im App-Store-Eintrag, ehrlich in Bauherren-Foren.
- [ ] Alle 1–2 Monate eine neue Ratgeber-Seite (Ideen in `marketing/SEO-KEYWORDS.md`, Liste C).

## ⭐ Nächstes iPhone-Update 1.4 – Anleitung: `NAECHSTER-BUILD-v1.4.md`
- Im Web live (bis 23.11.2026): Beträge mit Tausenderpunkt, KI-Hinweis einmal pro Konto, Esc/Enter, Rückgängig nach
  Löschen, Suche über alles, Cursor im 1. Feld, Warnung beim Schließen, Bautagebuch-Stunden, Gesamtbudget-Korrektur.
  Kommt mit 1.4 aufs iPhone.
- Vorher: RevenueCat-Produkte grün + richtige App/Offering prüfen (Anleitung Schritt 1).

## Geplant (v1.4)
- [ ] **Profile im gemeinsamen Konto („Wer bin ich?“)** – für Konten, die mehrere Personen nutzen:
      - je Gerät einmal Person wählen/anlegen (Name), lokal gespeichert – keine eigene Anmeldung
      - damit automatisch vorausfüllen: „Verantwortlich“ bei neuen Aufgaben, „Bezahlt von“ bei
        Ausgaben und Rechnungs-Scan, Autor im Bautagebuch
      - Filter **„Meine Aufgaben“** in der Aufgabenliste
      - kleines Namens-Kürzel oben in der App, in den Einstellungen wechselbar
      - keine Änderung an Datenbank/Anmeldung; Namen kommen aus den vorhandenen Personen- und
        Zahlungspersonen-Listen (auf allen Geräten gleich)
      - Tests: Handy-Test (Vorausfüllen, Filter), Cloud-Test (nichts doppelt gespeichert)

## OÖN-Werbung (Immobilienmagazin, Erscheinung 09.03.2027)
- [ ] Texte in `marketing/oen-2027/TEXTE.md` durchlesen, [Platzhalter] ergänzen, eigenes Foto (300 dpi) aussuchen.
- [ ] **Bis 23.02.2027:** Online-Teaser, Online-Artikel, Bild 16:9, Logo und Link an den OÖN-Ansprechpartner (siehe Mail).
- [ ] **Bis 01.03.2027, 12 Uhr:** Print-Artikel + Bild an die OÖN. Danach Korrekturabzug prüfen und freigeben.
- [ ] Ab 09.03.2027 im Cockpit beobachten, wie viele mit Herkunft „oen“ kommen.

## Später
- [ ] **Idee (Simon, 22.11.2026) – „Heute vor einem Jahr“ im Bautagebuch:** Ein Jahr nach einem Eintrag
      erinnert die App daran, was damals war (Titel, Foto, Datum). Ein Tipp öffnet den Eintrag. In den
      Einstellungen **ein-/ausschaltbar**. Als Kärtchen auf der Startseite und optional als Mitteilung.
      Noch nicht umsetzen.
- [ ] **Idee (24.11.2026) – „Mein Haus“-Abo nach dem Bau:** Ansehen + PDF-Export bleibt nach dem Abo
      immer gratis (Vertrauen, DSGVO). Optional ein günstiges Abo (ca. 1,99 €/Monat oder 14,99 €/Jahr) mit
      Wartungsplan + Erinnerungen, Gewährleistungsfristen, Dokumenten/Plänen und Mängeln – ohne die
      Bau-Funktionen. Erst angehen, wenn die ersten Projekte fertig sind (ca. 6–12 Monate).
- [ ] **Idee (24.11.2026) – Löschregel für alte Konten:** Daten 3 Jahre nach dem letzten Login löschen,
      vorher 2 Erinnerungs-E-Mails (mit Hinweis auf den PDF-Export). Regel in AGB + Datenschutz aufnehmen.
      Erst nötig bei einigen hundert inaktiven Konten (Stand 24.11.: 0,12 GB von 100 GB im Supabase-Pro-Abo).
- [x] **Förderungen (Kundenwunsch 22.12.2026) – gebaut:** Budget › „🏛️ Förderungen“ (Zuschuss/Förderkredit, Status,
      Frist + Erinnerung, Kategorie, Bescheid unter Dokumente). Bewilligte Zuschüsse senken den Eigenanteil. Web: siehe
      Handbuch; iPhone mit Update 1.5.
- [ ] **Projekt teilen** (Info, nach „Profile“; Kundenwunsch auch 22.12.2026): eigenes Login je Person, Besitzer lädt per E-Mail
      ein (Bearbeiten/Ansehen), ein Abo fürs Projekt (Apple-Familienfreigabe fürs Abo möglich).
      Großer Umbau von Datenbank-Rechten, Abgleich und Abo.
- [x] (21.10.2026 erledigt) **App Store Connect – Vertrag:** Apple verlangt die Zustimmung zum aktualisierten „Paid Applications
      Schedule“ (sonst keine Updates/In-App-Käufe): zuerst developer.apple.com/account → neue Lizenz-
      vereinbarung akzeptieren, dann App Store Connect → **Business** → Vereinbarung „Paid Apps“ ansehen
      und akzeptieren.
- [x] Google Search Console für planory.at bestätigt (21.10.2026, HTML-Tag in index.html – nicht entfernen).
      Sitemap `sitemap.xml` einreichen und „Indexierung beantragen“.
- [ ] Ab **April 2027**: App-Store-Bildschirmfotos auch für **iPhone Duo** (Pflicht bei Builds mit iOS-27.1-SDK).
      Bei der Gelegenheit die Bilder für Aufgaben/Zeitplan im neuen Look erneuern.
- [x] **Startseite verbessern:** neue Website mit eigener Funktionen-Seite und echten App-Bildern (Dev-Branch)
      (Budget, Rechnungen, Zeitplan, Aufgaben, Bautagebuch) – im Stil der Instagram-Postings aus
      Claude Design. Dafür die Postings als Bilder in den Chat schicken.

## Todoist-Anbindung (Web) – Code fertig, Einrichtung bei Simon
- [ ] Todoist → Einstellungen → Integrationen → Entwickler (App Management Console): App
      **„Planory“** anlegen. „Todoist“ darf NICHT im Namen stehen. Weiterleitungs-Adresse
      (OAuth redirect URL): `https://bauplan-weld.vercel.app/api/todoist`. Client-ID + Client-Secret kopieren.
- [ ] Vercel → Projekt → Settings → Environment Variables (Production, „Sensitive“):
      `TODOIST_CLIENT_ID`, `TODOIST_CLIENT_SECRET`, `TODOIST_TOKEN_KEY` (Schlüssel macht Claude),
      danach neu ausrollen (Redeploy).
- [ ] Einmal selbst testen: Einstellungen → Todoist → verbinden → Projekt wählen → Aufgaben →
      eine Aufgabe abhaken → wieder trennen.
- [ ] Vor einer iPhone-Version mit Todoist: kurze schriftliche Bestätigung von Doist einholen
      (Apple-Richtlinie 5.2.2) – in der App ist Todoist bis dahin ausgeblendet.
- [x] Datenbank-Tabelle `todoist_verbindungen` angelegt (RLS an, nur Server-Zugriff).

## Authentifizierungs-E-Mails (Supabase) – Texte fertig, Einbau bei Simon
- [ ] „Confirm signup" + „Reset password" (+ übrige) ins **Supabase → Authentication →
      Email Templates** einfügen (Texte in MAIL-VORLAGEN.md).
- [ ] Absendername in Supabase auf **„Planory"** setzen (statt „Supabase Auth").
- [ ] **„Leaked Password Protection" aktivieren** (Supabase → Authentication → Policies) –
      kleiner Klick, mehr Sicherheit. (Nur im Dashboard möglich.)

## Landing-Page (live auf planory.at)
- [x] **Preis eingetragen** (3,99 €/Monat · 28,99 €/Jahr) – im Preis-Abschnitt und in der FAQ.
- [x] **„Für iPhone laden"-Knopf** – in der neuen Startseite enthalten (Link kommt automatisch aus dem App Store).

## SEO / Google-Sichtbarkeit
- [x] **Google Search Console** eingerichtet (21.10.2026) (search.google.com/search-console →
      Property `https://planory.at` → HTML-Tag-Code **an Claude schicken** → einbauen →
      bestätigen → Sitemap `sitemap.xml` senden → Indexierung beantragen).
- [ ] Backlinks: planory.at in Instagram-Bio + App-Store-Eintrag hinterlegen.

## Android-Version (Play Store) – NACH iOS läuft
- [ ] Google-Play-Entwicklerkonto (~25 $ einmalig).
- [x] `npx cap add android` → Build aus derselben `www/index.html` (18.11.2026, Probe-Build ok).
- [ ] Abo: Google Play Billing + in RevenueCat als Google-Produkte ergänzen (Anleitung: ANDROID-EINRICHTEN.md).
- [x] RevenueCat-Schlüssel je Plattform – Weiche ist eingebaut, nur `goog_…` fehlt noch.

## ✅ Erledigt (zur Info)
- [x] **Helfer-Modul** (Kalender, Einteilung, offene Plätze, Erinnerung, Bautagebuch-Übernahme).
- [x] **Abo-Glückwunsch-Dialog + „⭐ Planory Pro"-Knopf** in der Seitenleiste.
- [x] **Komplette DE/EN-Übersetzung** – Menüs, Dialoge, Meldungen, Formularfelder, Landing;
      per Audit über die ganze App verifiziert (0 deutsche Reste im EN-Modus).
- [x] **Fix:** „Eigenleistung speichern" war kaputt – behoben.
- [x] **DB-Sicherheit:** `handle_new_user` + `rls_auto_enable` gehärtet (kein öffentlicher
      RPC, fixer `search_path`) – Trigger laufen unverändert.
- [x] **Storage-Bucket `uploads`** existiert & public geprüft (`dokumente` korrekt privat).
- [x] **Freigabe-Liste** (`.claude/settings.json`) für weniger Bestätigungs-Nachfragen.
- [x] Kamera-Foto-Verarbeitung speicherschonend/fehlertolerant; nativer Foto-Picker mit
      sicherem Fallback (Plugin optional).

## Mit Marie besprechen (Tester-Feedback, noch offen)
- [ ] **Zeitplan „oben/unten Aufgaben nicht abgrenzbar"** – vermutlich Phasen vs. Sammelblock
      „Weitere Punkte" (dort landen Einträge aus altem Meilenstein-Dialog + KI-Import ohne Phase).
- [ ] **Bautagebuch vs. Helfer** – „Arbeiter & Stunden" doppelt? (Tagebuch übernimmt jetzt die
      Helfer inkl. Stunden automatisch). Tagebuch evtl. reiner Text-Bericht?
- [ ] **Notizen & Dokumente ≈ Bautagebuch** – Zweck klarer trennen (Notizen = To-dos/Gespräche,
      Tagebuch = was auf der Baustelle passiert ist).
- [ ] Zurückgestellte Wünsche: Angebote → Budgetkategorien, mehrere Fotos je Tagebuch-Tag
      (heute kommen Galerie-Fotos mit gleichem Datum ins Buch), Tagebuch-Kategorien/Filter.
- [x] Bautagebuch-Buch (PDF mit Fotos) – erledigt; Ideen dazu: Titelbild selbst wählen,
      eigene Schrift, Vorschau in der App.

## Technik – später verbessern (bekannt, kein akuter Fehler)
- [x] **Sicherheit (19.10.2026 behoben):** `push-subscribe`, `native-token-register`, `push-test`
      und `stripe-portal` lasen die Nutzer-ID nur aus dem Login-Token, ohne es zu prüfen – mit
      einem gefälschten Token hätte man u. a. das Stripe-Kundenportal eines fremden Kontos öffnen
      können. Jetzt prüft Supabase jedes Token (`api/_auth.js`), Test `tests/push-api.mjs`.
- [x] `privacy.html` leitet jetzt auf `datenschutz.html` weiter (28.10.2026).
- [ ] Rechtlich prüfen lassen: Widerrufs-Button („Vertrag widerrufen“, § 13a FAGG seit
      01.10.2026) und AGB/Widerrufsbelehrung für das Web-Abo (Stripe). → steht jetzt oben unter
      „Jetzt zu tun“, Punkt 4.
- [ ] Wird die App in der ~1 Sekunde zwischen Speichern und Cloud-Abgleich hart beendet, ist ein
      eben eingetragener Eintrag beim nächsten Start weg (lokal Ungesichertes wird bewusst nicht
      wiederbelebt, damit Gelöschtes nicht zurückkommt). Lösung: ungesicherte Einträge dauerhaft
      vormerken und nach dem Start nachreichen. (Rechnungs-Belege haben das schon.)

## Ideen für später
- [ ] Todoist-Anbindung (optional).
- [ ] Zeitplan-Feinschliff (Standard-Zeitspanne, Drag & Drop zwischen Abschnitten).
- [ ] Fehlermeldungen mit dynamischem Detail (z. B. „Fehler: …") sind sprachabhängig – ok;
      rein englische Feinschliff-Runde bei Bedarf.
