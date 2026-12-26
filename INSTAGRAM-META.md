# Planory-Instagram vom Privatkonto trennen + Werbung (Meta Ads)

Stand 26.12.2026. Die Hilfe-Seiten von Meta ließen sich nicht direkt öffnen – Menünamen können leicht abweichen.
Bei Unklarheit Screenshot an Claude.

**Warum immer das Privatkonto kommt (Screenshot Simon, 26.12.2026):** Der Browser ist bei Instagram als privates Konto
(simon__moser) angemeldet, und Meta Ads übernimmt diese Anmeldung. Man kann sich dort aber auch direkt mit dem
**Planory-Instagram** anmelden – ein privates Facebook-Profil ist dafür nicht zwingend nötig.
Lösung: eigenes Chrome-Profil „Planory“ (Chrome → Profilbild oben rechts → Profil hinzufügen). Dort nur Planory anmelden,
dann vermischt sich nichts mehr. Kein zweites (falsches) Facebook-Profil anlegen – Meta kann das sperren.

## Teil 1 – Support-Mail (zuerst!)
`SUPPORT-MAIL-ZOHO.md` durchgehen, bis eine Testmail an support@planory.at ankommt.
Vorher nicht bei Instagram eintragen: Der Bestätigungscode geht an diese Adresse.

## Teil 2 – Planory-Instagram bekommt eigene Zugangsdaten
Instagram-App → zum **Planory**-Konto wechseln → Einstellungen → **Kontenübersicht**:
1. **Persönliche Angaben → Kontaktinformationen:** support@planory.at hinzufügen, nur für das Planory-Konto, mit Code bestätigen.
2. **Passwort und Sicherheit → Passwort ändern → Planory:** eigenes Passwort (Passwort-Manager).
3. **Test:** im privaten Browserfenster auf instagram.com mit Planory-Benutzername + neuem Passwort anmelden.
   **Erst wenn das klappt, weiter** – sonst sperrst du dich aus.
4. Zwei-Faktor-Anmeldung für Planory einschalten.

## Teil 3 – Trennen
Kontenübersicht → **Konten** → Planory → **Entfernen**.
⚠️ „Entfernen“ trennt nur. Nicht „Konto löschen“ oder „deaktivieren“ wählen!

## Teil 4 – Unternehmenskonto für Werbung
1. Im Chrome-Profil „Planory“ business.facebook.com öffnen → **Mit Instagram anmelden** → Planory-Benutzername + Passwort.
   Oben prüfen, dass Planory steht und nicht simon__moser. Verlangt Meta an einer Stelle doch ein Facebook-Profil: Screenshot an Claude.
2. **Business-Portfolio** „Planory“ anlegen, E-Mail support@planory.at.
3. Unter Einstellungen → Konten hinzufügen:
   - **Facebook-Seite** „Planory“ (neu anlegen, falls es keine gibt)
   - **Instagram-Konto** Planory (muss ein Business-/Creator-Konto sein; Benutzername + Passwort aus Teil 2)
   - **Werbekonto** „Planory“: Zeitzone Wien, Währung EUR (genau prüfen, später kaum änderbar)
4. Im Werbeanzeigenmanager oben links das Werbekonto **Planory** wählen, nicht das private.
5. In der Anzeige bei „Identität“ Facebook-Seite Planory + Instagram Planory auswählen.

## Einfacher Weg für die erste Werbung
Nach Teil 3 auf **instagram.com im Browser** als Planory anmelden → Beitrag öffnen → **Beitrag bewerben**.
Nicht in der iPhone-App bezahlen: Dort kommen laut Instagram bis zu 30 % Apple-Gebühr dazu, im Browser nicht.

## Später: auch auf Facebook werben (Simon will das, nach der ersten Instagram-Werbung)
1. Facebook-Seite „Planory“ anlegen: Zahnrad → Accounts → Pages → Add → Create a new Facebook Page (evtl. verlangt Meta
   dafür ein echtes Facebook-Profil). Ohne Seite geht Werbung auf Facebook nach allem, was wir gefunden haben, nicht.
2. Ads Manager → Create (nicht „Boost“) → Placements: „Advantage+ placements“ → Identity: Seite + Instagram Planory.
3. URL parameters: `utm_source={{site_source_name}}&utm_medium=anzeige&utm_campaign=…` → Herkunft „fb“ bzw. „ig“.
