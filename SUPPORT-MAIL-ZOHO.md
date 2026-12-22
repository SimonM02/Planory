# support@planory.at mit Zoho Mail Lite (ca. 20–30 Min.)

Ziel: eigenes Postfach **support@planory.at**, das du in der **Gmail- oder Outlook-App** wie ein normales Konto nutzt.
Domain: planory.at bei **helloly** (dort trägst du die DNS-Einträge ein). Kosten: Zoho Mail Lite ca. 1 € pro Monat.

> ⚠️ Bei helloly nur **hinzufügen**, nichts löschen! Die bestehenden Einträge für die Website
> (GitHub Pages / Vercel) und die Google-Bestätigung müssen bleiben.
> Zoho zeigt dir bei jedem Schritt die **exakten Werte** an. Wenn sie von hier abweichen, gilt Zoho.

## 1. Zoho-Konto anlegen (EU-Rechenzentrum)
1. https://www.zoho.com/de/mail/zohomail-pricing.html → bei **Mail Lite** „Jetzt kaufen / Testen“.
   Darauf achten, dass die Adresse danach **zoho.eu** ist (EU-Server, wichtig für den Datenschutz).
2. „Ich besitze bereits eine Domain“ → `planory.at` eingeben → Organisation `Planory`.
3. Konto mit deiner Gmail-Adresse anlegen (du bist dann Administrator).

## 2. Domain bestätigen
1. Zoho zeigt einen **TXT-Eintrag** an, z. B. `zoho-verification=zb12345678.zmverify.zoho.eu`.
2. helloly: https://www.helloly.com → Kundenbereich → **Domains → planory.at → DNS verwalten**.
3. Neuer Eintrag: Typ **TXT**, Name/Host `@` (bzw. leer), Wert = der Text von Zoho → Speichern.
4. In Zoho auf **„Bestätigen“** klicken. Das kann 5–30 Minuten dauern, bis es klappt.

## 3. Postfach anlegen
1. Benutzer **support@planory.at** anlegen (Passwort gut merken, am besten im Passwort-Manager).
2. Unter **Aliase** zusätzlich (gratis): `info@planory.at`, `noreply@planory.at`, `rechnung@planory.at`.
   Alles landet im selben Postfach.

## 4. E-Mail-Empfang einschalten (MX-Einträge bei helloly)
Drei neue Einträge vom Typ **MX**, Name `@`:
| Priorität | Wert |
|---|---|
| 10 | `mx.zoho.eu` |
| 20 | `mx2.zoho.eu` |
| 50 | `mx3.zoho.eu` |
Gibt es schon MX-Einträge (z. B. von helloly), diese **ersetzen**.

## 5. Damit deine Mails nicht im Spam landen (SPF, DKIM, DMARC)
1. **SPF:** TXT, Name `@`, Wert `v=spf1 include:zohomail.eu ~all`.
   Gibt es schon einen Eintrag mit `v=spf1`, nicht doppelt anlegen. Schick mir dann einen Screenshot, ich sage dir, wie sie zusammengeführt werden.
2. **DKIM:** In Zoho → Admin-Konsole → **Domains → planory.at → E-Mail-Konfiguration → DKIM** → „Selektor hinzufügen“ (z. B. `zmail`).
   Zoho zeigt einen TXT-Eintrag: Name `zmail._domainkey`, Wert ein langer Text → bei helloly eintragen → in Zoho „Bestätigen“.
3. **DMARC:** TXT, Name `_dmarc`, Wert `v=DMARC1; p=none; rua=mailto:support@planory.at`.

## 6. IMAP einschalten
Zoho Mail (Web) → **Einstellungen → Mail-Konten → IMAP-Zugriff** aktivieren.
Hast du die Zwei-Faktor-Anmeldung eingeschaltet (empfohlen), dann unter **Sicherheit → App-Passwörter** ein Passwort für „Handy-App“ erzeugen.
Dieses Passwort nimmst du dann in der Gmail- oder Outlook-App statt des normalen.

## 7. In die App holen
**Gmail-App (iPhone/Android):** Profilbild → **Weiteres Konto hinzufügen → Andere** → `support@planory.at` → **IMAP**
- Eingang: Server `imap.zoho.eu`, Port `993`, SSL
- Ausgang: Server `smtp.zoho.eu`, Port `465`, SSL
- Benutzername: `support@planory.at`, Passwort: das App-Passwort bzw. Zoho-Passwort

**Outlook-App:** Konto hinzufügen → `support@planory.at` → „Manuell einrichten“ → **IMAP**, gleiche Werte wie oben.

**Alternative:** die kostenlose **Zoho-Mail-App**. Die braucht keine Server-Einstellungen.

## 7b. Signatur eintragen
Fertige Signatur (mit Logo und als reiner Text) samt Anleitung: `marketing/signatur/SIGNATUR.md`.

## 8. Testen
- Von deiner Gmail-Adresse an support@planory.at schreiben → kommt an?
- Von support@planory.at an deine Gmail antworten → kommt an, nicht im Spam?
- Optional: https://www.mail-tester.com, Ziel sind 9/10 oder mehr.

## 9. Danach (Claude)
Sag mir Bescheid, sobald die Testmail klappt. Dann stelle ich um:
- Impressum, Datenschutz, AGB, Hilfe-Seite und Website auf **support@planory.at**
- App-Store-Text (Support-Adresse) und Play-Store-Text
- Supabase-Mails (Bestätigung, Passwort vergessen) über **noreply@planory.at** mit Absender „Planory“. Dafür brauche ich in Supabase → Authentication → SMTP die Zoho-Daten (`smtp.zoho.eu`, Port 465), die trägst du selbst ein.
