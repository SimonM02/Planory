# Anmelden mit Apple und Google – Einrichtung (Simon, ca. 30–45 Min.)

Der Code ist fertig. Die Knöpfe „Mit Apple fortfahren“ und „Mit Google fortfahren“ erscheinen auf planory.at
**automatisch**, sobald der jeweilige Anbieter in Supabase eingeschaltet ist. Vorher sieht man sie nicht.
iPhone-App: kommt mit Update 1.5 (native Anmeldung).

Supabase-Rückgabe-Adresse (wird mehrmals gebraucht):
`https://savrxykygruzyngttekl.supabase.co/auth/v1/callback`

---

## Teil A – Google (ca. 15 Min.)
1. https://console.cloud.google.com → oben „Projekt auswählen“ → **Neues Projekt** → Name `Planory` → Erstellen.
2. Menü **APIs & Dienste → OAuth-Zustimmungsbildschirm** (bzw. „Google Auth Platform“):
   - Nutzertyp **Extern**, App-Name `Planory`, Support-E-Mail: deine Adresse.
   - App-Logo: `appstore-icon-1024.png` (optional).
   - Startseite `https://planory.at`, Datenschutz `https://planory.at/datenschutz.html`, Nutzungsbedingungen `https://planory.at/agb.html`.
   - Autorisierte Domains: `planory.at` und `supabase.co`.
   - Bereiche (Scopes): nur `email`, `profile`, `openid` (Standard).
   - Danach **„App veröffentlichen“ / In Produktion** schalten, sonst können sich nur Testnutzer anmelden.
3. **APIs & Dienste → Anmeldedaten → Anmeldedaten erstellen → OAuth-Client-ID**:
   - Typ **Webanwendung**, Name `Planory Web`.
   - Autorisierte JavaScript-Quellen: `https://planory.at`.
   - Autorisierte Weiterleitungs-URIs: `https://savrxykygruzyngttekl.supabase.co/auth/v1/callback`.
   - Erstellen → **Client-ID** und **Clientschlüssel** kopieren (nicht in den Chat schicken).
4. **Supabase** → Authentication → **Sign In / Providers** → **Google** → einschalten → Client-ID und Clientschlüssel einfügen → Speichern.

## Teil B – Apple (ca. 20 Min.)
1. https://developer.apple.com/account → **Certificates, Identifiers & Profiles**.
2. **Identifiers → App IDs → `com.planory.bauassistent`** → Häkchen bei **Sign In with Apple** → Save.
   Das ist für die iPhone-App (1.5) und als Basis nötig.
3. **Identifiers → + → Services IDs** → Beschreibung `Planory Web`, Identifier `at.planory.web` → Continue → Register.
   - Danach `at.planory.web` öffnen → Häkchen **Sign In with Apple** → **Configure**:
   - Primary App ID: `com.planory.bauassistent`.
   - Domains: `planory.at` und `savrxykygruzyngttekl.supabase.co`.
   - Return URLs: `https://savrxykygruzyngttekl.supabase.co/auth/v1/callback`.
   - Next → Done → Continue → Save.
4. **Keys → +** → Name `Planory Sign in with Apple` → Häkchen **Sign in with Apple** → Configure → App ID `com.planory.bauassistent` → Save → Continue → Register.
   - **Download** der `.p8`-Datei. Sie geht nur **einmal**, also gut aufheben und nie ins Repo legen.
   - Notieren: **Key ID** (steht beim Schlüssel) und **Team ID** (oben rechts unter deinem Namen).
5. **Supabase** → Authentication → Sign In / Providers → **Apple** → einschalten:
   - **Client IDs:** `at.planory.web,com.planory.bauassistent` (beide, mit Komma).
   - **Secret Key (for OAuth):** wird aus Team ID, Key ID, Services ID und der `.p8` erzeugt. Wie genau, steht in der Supabase-Anleitung „Login with Apple“ (Abschnitt zum Secret Key). Erzeugten Schlüssel einfügen → Speichern. Hängst du dabei, schreib Claude, aber schick die `.p8` nicht in den Chat.
   - ⚠️ Dieser Schlüssel **läuft nach 6 Monaten ab**. Termin im Kalender eintragen und dann neu erzeugen (Claude erinnert über die offenen Punkte).

## Teil C – Supabase-Einstellungen
- Authentication → **URL Configuration** → Redirect URLs: `https://planory.at/**` (falls noch nicht drin).
- Site URL: `https://planory.at`.

## Teil D – Testen
1. Im privaten Browserfenster https://planory.at → „Kostenlos starten“ → die zwei Knöpfe sind da.
2. „Mit Google fortfahren“ → Konto wählen → du landest im Start-Assistenten (neues Konto) bzw. in deinem Projekt.
3. Dasselbe mit „Mit Apple fortfahren“ (einmal mit „E-Mail verbergen“ probieren).
4. Danach Claude Bescheid geben → prüft im Cockpit, ob Herkunft und Konto richtig angekommen sind.

Hinweis: Hat jemand schon ein E-Mail-Konto mit derselben Adresse, verbindet Supabase die Anmeldung automatisch mit diesem Konto.
