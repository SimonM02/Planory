// Erzeugt Marketing-Screenshots der echten App (Demo-Modus, fiktives Projekt „Einfamilienhaus Wieser“, Steyr).
// Ändert keinen App-Code: lädt index.html lokal, ersetzt nur die Beispieldaten im Browser.
// Aufruf: node marketing/assets-skripte/screenshots.mjs <zielordner>
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pw from '/opt/node22/lib/node_modules/playwright/index.js';
const { chromium } = pw;
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, '..', '..');
const ZIEL = process.argv[2]; mkdirSync(ZIEL, { recursive: true });
const lies = (...t) => { try { return readFileSync(path.join(ROOT, ...t)); } catch { return null; } };
const HTML = lies('index.html').toString();
const LIBS = { 'jspdf.umd.min.js': lies('node_modules/jspdf/dist/jspdf.umd.min.js'), 'jspdf.plugin.autotable': lies('node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js'),
  'pdf.worker.min.js': lies('node_modules/pdfjs-dist/build/pdf.worker.min.js'), 'pdf.min.js': lies('node_modules/pdfjs-dist/build/pdf.min.js'), 'chart.umd': lies('node_modules/chart.js/dist/chart.umd.js') };
const RECHNUNG_PNG = path.join(ROOT, 'marketing/Marketing_Assets/4_Beispielrechnung/Beispielrechnung_Elektro_Gruber_2026-0412.png');

const browser = await chromium.launch({ args: ['--lang=de-AT'], env: { ...process.env, LANG: 'de_AT.UTF-8', LANGUAGE: 'de_AT:de', LC_ALL: 'de_AT.UTF-8' } });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  locale: 'de-AT', timezoneId: 'Europe/Vienna', serviceWorkers: 'block' });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('JS-Fehler:', e.message));
await page.addInitScript(() => {
  try { localStorage.setItem('planoryLang', 'de'); localStorage.setItem('dsgvoAccepted', '1'); localStorage.setItem('planory_ki_hinweis', '1'); } catch (e) {}
  const q = () => { const o = { select(){return o}, eq(){return o}, in(){return o}, order(){return o}, maybeSingle(){return o}, single(){return o}, insert(){return o}, update(){return o}, upsert(){return o}, delete(){return o}, then(r){ return Promise.resolve({ data: null, error: null }).then(r); } }; return o; };
  window.supabase = { createClient: () => ({ from: q, auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange(){ return { data: { subscription: { unsubscribe(){} } } }; }, signOut: async () => ({}) },
    channel(){ const c = { on(){ return c; }, subscribe(){ return c; } }; return c; }, removeChannel(){}, storage: { from(){ return { upload: async () => ({}), getPublicUrl: () => ({ data: {} }) }; } } }) };
});
let kiAntwort = '', kiWarten = 0;
await page.route('**/*', async r => {
  const u = r.request().url();
  if (u.startsWith('https://planory.test/index.html')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML });
  if (u.includes('/api/ki')) { if (kiWarten) await new Promise(res => setTimeout(res, kiWarten)); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: kiAntwort }] }) }); }
  if (u.includes('supabase-js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
  for (const [k, v] of Object.entries(LIBS)) if (v && u.includes(k)) return r.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: v });
  const m = u.match(/^https:\/\/planory\.test\/(site\/.+)$/);
  if (m) { const b = lies(decodeURIComponent(m[1].split('?')[0])); if (b) return r.fulfill({ status: 200, body: b, contentType: m[1].endsWith('.jpg') ? 'image/jpeg' : m[1].endsWith('.pdf') ? 'application/pdf' : undefined }); }
  return r.abort();
});
await page.goto('https://planory.test/index.html?demo=planory2025', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => typeof _demoMode !== 'undefined' && _demoMode && state && state.kosten && state.kosten.length > 0, null, { timeout: 20000 });

// ── Fiktives Projekt ──
await page.evaluate(() => {
  const F = n => '/site/muster/fotos/foto-' + String(n).padStart(2, '0') + '.jpg';
  const K = (id, datum, beschr, anbieter, kat, betrag, status, bezahltVon) => ({ id, datum, beschr, anbieter, kat, netto: Math.round(betrag / 1.2 * 100) / 100, betrag, mwst: 20, status, bezahltVon: bezahltVon || '', _updatedAt: 1 });
  const p = {
    ...EMPTY_PROJECT(), id: 200001,
    settings: { name: 'Einfamilienhaus Wieser', type: 'Neubau', budget: 540000, start: '2026-03-02', end: '2027-10-29', address: 'Sonnenhang 7, 4400 Steyr', color: '#ff9f1c', modules: {} },
    budgetKat: [
      { id: 1, name: 'Planung & Behörden', budget: 38000, color: '#64748b', _order: 0 },
      { id: 2, name: 'Rohbau', budget: 165000, color: '#3d6ff8', _order: 1 },
      { id: 3, name: 'Dach', budget: 62000, color: '#7b5cfa', _order: 2 },
      { id: 4, name: 'Fenster & Türen', budget: 48000, color: '#0ea5e9', _order: 3 },
      { id: 5, name: 'Elektro', budget: 42000, color: '#f59e0b', _order: 4 },
      { id: 6, name: 'Sanitär & Heizung', budget: 68000, color: '#0d9488', _order: 5 },
      { id: 7, name: 'Innenausbau', budget: 92000, color: '#ea6c19', _order: 6 },
      { id: 8, name: 'Außenanlagen', budget: 25000, color: '#22c55e', _order: 7 }],
    zahlungspersonen: [{ id: 1, name: 'Gemeinschaftskonto' }, { id: 2, name: 'Bauspardarlehen' }],
    kosten: [
      K(2001, '2026-02-12', 'Einreichplanung', 'Planungsbüro Steinbauer', 'Planung & Behörden', 14400, 'Bezahlt', 'Gemeinschaftskonto'),
      K(2002, '2026-02-26', 'Statik & Bewehrungspläne', 'DI Hölzl Ziviltechniker', 'Planung & Behörden', 3960, 'Bezahlt', 'Gemeinschaftskonto'),
      K(2003, '2026-03-05', 'Baubewilligung – Gebühren', 'Magistrat Steyr', 'Planung & Behörden', 1850, 'Bezahlt', 'Gemeinschaftskonto'),
      K(2004, '2026-04-17', 'Aushub & Erdarbeiten', 'Erdbau Lindner GmbH', 'Rohbau', 19800, 'Bezahlt', 'Bauspardarlehen'),
      K(2005, '2026-05-08', 'Bodenplatte inkl. Dämmung', 'Baumeister Pichler GmbH', 'Rohbau', 38400, 'Bezahlt', 'Bauspardarlehen'),
      K(2006, '2026-06-19', 'Mauerwerk EG & OG – 1. Teilrechnung', 'Baumeister Pichler GmbH', 'Rohbau', 42000, 'Bezahlt', 'Bauspardarlehen'),
      K(2007, '2026-07-24', 'Geschossdecke', 'Baumeister Pichler GmbH', 'Rohbau', 26500, 'Bezahlt', 'Bauspardarlehen'),
      K(2008, '2026-08-21', 'Dachstuhl Abbund & Montage', 'Zimmerei Kerschbaumer', 'Dach', 28900, 'Bezahlt', 'Bauspardarlehen'),
      K(2009, '2026-09-25', 'Dacheindeckung – 1. Teilrechnung', 'Dachdeckerei Aigner', 'Dach', 18600, 'Bezahlt', 'Gemeinschaftskonto'),
      K(2010, '2026-10-09', 'Fenster – Anzahlung 35 %', 'Fensterbau Hofer GmbH', 'Fenster & Türen', 14448, 'Bezahlt', 'Gemeinschaftskonto'),
      K(2011, '2026-11-20', 'Sanitär-Rohinstallation – 1. Teilrechnung', 'Installateur Wimmer GmbH', 'Sanitär & Heizung', 16800, 'Ausstehend', 'Gemeinschaftskonto'),
      K(2012, '2026-11-27', 'Wärmepumpe – Anzahlung', 'Installateur Wimmer GmbH', 'Sanitär & Heizung', 9600, 'Ausstehend', 'Gemeinschaftskonto')],
    angebote: [
      { id: 3101, datum: '2026-07-14', beschr: 'Holz-Alu-Fenster & Haustür', anbieter: 'Fensterbau Hofer GmbH', kat: 'Fenster & Türen', betrag: 41280, status: 'Angenommen', gueltig: '2026-09-30', notiz: '', dateien: [{ name: 'Angebot_Hofer.pdf', type: 'application/pdf', url: '/site/muster/dokumente/angebot_fenster_huber.pdf' }] },
      { id: 3102, datum: '2026-07-21', beschr: 'Kunststoff-Alu-Fenster & Haustür', anbieter: 'Fenster Moser KG', kat: 'Fenster & Türen', betrag: 44950, status: 'Abgelehnt', gueltig: '2026-09-15', notiz: '', dateien: [{ name: 'Angebot_Moser.jpg', type: 'image/jpeg', url: '/site/muster/belege/beleg-9041.jpg' }] },
      { id: 3103, datum: '2026-11-30', beschr: 'Fliesen Bad, WC & Vorraum', anbieter: 'Fliesen Brandstätter', kat: 'Innenausbau', betrag: 18420, status: 'Ausstehend', gueltig: '2027-01-31', notiz: '', dateien: [{ name: 'Angebot_Brandstaetter.jpg', type: 'image/jpeg', url: '/site/muster/belege/beleg-9042.jpg' }] },
      { id: 3104, datum: '2026-12-04', beschr: 'Fliesen Bad, WC & Vorraum', anbieter: 'Fliesenstudio Eder', kat: 'Innenausbau', betrag: 17250, status: 'Ausstehend', gueltig: '2027-02-15', notiz: '', dateien: [{ name: 'Angebot_Eder.jpg', type: 'image/jpeg', url: '/site/muster/belege/beleg-9043.jpg' }] }],
    zahlungen: [
      { id: 4001, beschr: 'Sanitär-Rohinstallation – 1. Teilrechnung', kat: 'Sanitär & Heizung', anbieter: 'Installateur Wimmer GmbH', faellig: '2026-12-20', betrag: 16800, status: 'Offen' },
      { id: 4002, beschr: 'Fenster – Restzahlung nach Montage', kat: 'Fenster & Türen', anbieter: 'Fensterbau Hofer GmbH', faellig: '2027-01-15', betrag: 26832, status: 'Offen' }],
    gantt: [
      { id: 5101, name: 'Planung & Einreichung', start: '2026-01-07', end: '2026-03-01', status: 'Erledigt' },
      { id: 5102, name: 'Erdarbeiten & Bodenplatte', start: '2026-04-07', end: '2026-05-15', status: 'Erledigt' },
      { id: 5103, name: 'Rohbau EG & OG', start: '2026-05-18', end: '2026-07-31', status: 'Erledigt' },
      { id: 5104, name: 'Dachstuhl & Dach', start: '2026-08-03', end: '2026-10-02', status: 'Erledigt' },
      { id: 5105, name: 'Fenster & Haustür', start: '2026-10-12', end: '2026-11-06', status: 'Erledigt' },
      { id: 5106, name: 'Haustechnik roh', start: '2026-11-09', end: '2027-01-29', status: 'In Arbeit' },
      { id: 5107, name: 'Estrich & Innenputz', start: '2027-02-01', end: '2027-03-26', status: 'Offen' },
      { id: 5108, name: 'Innenausbau', start: '2027-04-05', end: '2027-08-27', status: 'Offen' },
      { id: 5109, name: 'Außenanlagen', start: '2027-08-30', end: '2027-10-08', status: 'Offen' }],
    meilensteine: [
      { id: 5001, name: 'Spatenstich', datum: '2026-04-07', status: 'erledigt', done: true, beschr: '' },
      { id: 5002, name: 'Dachgleiche', datum: '2026-09-18', status: 'erledigt', done: true, beschr: 'Feier mit allen Firmen' },
      { id: 5003, name: 'Haus dicht', datum: '2026-11-06', status: 'erledigt', done: true, beschr: '' },
      { id: 5004, name: 'Estrich fertig', datum: '2027-03-26', status: 'offen', beschr: '' },
      { id: 5005, name: 'Einzug', datum: '2027-10-29', status: 'offen', beschr: '' }],
    aufgaben: [
      { id: 6001, name: 'Fliesenangebote vergleichen und entscheiden', status: 'Offen', prio: 'Hoch', datum: _tkPlusTage(today(), 2), person: 'Lisa', notiz: '' },
      { id: 6002, name: 'Termin Elektriker: Steckdosen-Rundgang', status: 'Offen', prio: 'Mittel', datum: today(), time: '16:30', person: 'Thomas', notiz: '' },
      { id: 6003, name: 'Teilrechnung Sanitär überweisen', status: 'Offen', prio: 'Hoch', datum: _tkPlusTage(today(), 5), person: 'Thomas', notiz: '' },
      { id: 6004, name: 'Küchenplanung: Maße an Küchenstudio', status: 'In Arbeit', prio: 'Mittel', datum: _tkPlusTage(today(), 9), person: 'Lisa', notiz: '' },
      { id: 6005, name: 'Baustelle winterfest machen', status: 'Erledigt', prio: 'Mittel', datum: _tkPlusTage(today(), -3), person: 'Thomas', notiz: '' }],
    tagebuch: [
      { id: 7001, datum: '2026-12-11', title: 'Elektro-Rohinstallation OG fertig', text: 'Alle Dosen im OG gesetzt, Leerrohre für Netzwerk in jedem Zimmer. Abnahme mit Herrn Gruber, zwei zusätzliche Steckdosen im Arbeitszimmer vereinbart.', weather: '☁️', temp: 3, workers: [{ name: 'Elektro Gruber (2 Monteure)', hours: 16 }, { name: 'Thomas', hours: 3 }], fotos: [{ url: F(5) }, { url: F(6) }], tags: [] },
      { id: 7002, datum: '2026-12-04', title: 'Sanitär: Leitungen im Bad verlegt', text: 'Vorwandelemente für WC und Waschtisch montiert, Druckprobe bestanden.', weather: '🌧️', temp: 6, workers: [{ name: 'Installateur Wimmer', hours: 14 }], fotos: [{ url: F(8) }], tags: [] },
      { id: 7003, datum: '2026-11-06', title: 'Haus ist dicht – Fenster montiert', text: 'Letzte Fenster und Haustür eingebaut. Ab jetzt kann innen gearbeitet werden.', weather: '☀️', temp: 9, workers: [{ name: 'Fensterbau Hofer', hours: 24 }, { name: 'Lisa', hours: 4 }, { name: 'Thomas', hours: 6 }], fotos: [{ url: F(3) }, { url: F(4) }], tags: [] }],
    kontakte: [
      { id: 8001, name: 'Elektrotechnik Gruber GmbH', gewerk: 'Elektro', tel: '+43 7252 00 00 00', mail: 'office@elektro-gruber.example', status: 'Beauftragt', notiz: 'Ing. Markus Gruber' },
      { id: 8002, name: 'Baumeister Pichler GmbH', gewerk: 'Rohbau', tel: '+43 7252 00 00 01', mail: 'bau@pichler.example', status: 'Beauftragt', notiz: '' }],
    _deletedIds: {}
  };
  // gespeicherter KI-Vergleich der zwei Fliesenangebote (so wie ihn die App nach dem Vergleich anzeigt)
  p.angebote[2].kiFirmen = { '3104': { am: '2026-12-06T18:20:00.000Z', e: {
    zusammenfassung: 'Eder ist insgesamt rund 1.170 € günstiger, rechnet aber die Abdichtung im Bad extra und bietet ein kleineres Fliesenformat. Brandstätter hat die Silikonfugen und 5 Jahre Gewährleistung inklusive.',
    preisart: 'brutto', summe_a: 18420, summe_b: 17250,
    nur_a: [{ position: 'Silikonverfugung Bad & WC', betrag: 480 }, { position: 'Entsorgung Verschnitt', betrag: 220 }],
    nur_b: [{ position: 'Abdichtung Dusche (Aufpreis)', betrag: 390 }],
    beide: [{ position: 'Bodenfliesen Bad 60×120', a: 6840, b: 6120, hinweis: 'B bietet 60×60 statt 60×120' }, { position: 'Wandfliesen Bad bis 2,40 m', a: 5920, b: 5680, hinweis: '' }],
    hinweise: ['Brandstätter: 3 % Skonto bei Zahlung binnen 10 Tagen', 'Eder: Angebot gültig bis 15.02.2027, Ausführung frühestens April'] } } };
  projects = [p]; currentProjectId = p.id; state = JSON.parse(JSON.stringify(p));
  document.getElementById('current-project-name').textContent = p.settings.name;
  document.getElementById('current-project-sub').textContent = 'Neubau · Steyr';
  // Demo-Hinweis für die Bilder ausblenden
  const b = document.getElementById('demo-banner'); if (b) b.style.display = 'none';
  document.body.classList.remove('demo-aktiv'); document.body.style.setProperty('--demo-h', '0px');
  const sb = document.querySelector('.sidebar'); if (sb) sb.style.top = '';
  const mn = document.querySelector('.main'); if (mn) mn.style.paddingTop = '';
  document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
  ['landing-overlay', 'auth-overlay', 'onboarding-overlay'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
  window.scrollTo(0, 0);
  const st = document.createElement('style'); st.textContent = '[id^=page-hint-]{display:none!important}'; document.head.appendChild(st);
});
const warte = ms => page.waitForTimeout(ms);
const bild = async (name, vorbereiten) => {
  await page.evaluate(() => { [...document.body.children].forEach(t => { if (t.style && t.style.zIndex === '10080') t.remove(); }); });
  if (vorbereiten) await page.evaluate(vorbereiten);
  await warte(900);
  await page.screenshot({ path: path.join(ZIEL, name + '.png') });
  console.log('✓', name);
};
const seite = id => `(() => { document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open')); showPage(${JSON.stringify(id)}); window.scrollTo(0, 0); })()`;

await bild('01_Dashboard', seite('dashboard'));
await bild('02_Rechnung_scannen', () => { showPage('kosten'); resetScanModal(); openModal('modal-rechnung-scan'); });
// KI liest aus (Antwort kommt verzögert)
kiAntwort = JSON.stringify({ beschreibung: 'Elektro-Rohinstallation EG & OG', anbieter: 'Elektrotechnik Gruber GmbH', datum: '2026-12-10', netto: 12640, mwst_prozent: 20, brutto: 15168,
  kategorie: 'Elektro', skonto_prozent: 2, skonto_bis: '2026-12-24', hinweis: 'Rechnung Nr. 2026-0412 · Leistungszeitraum 17.11.–05.12.2026' });
kiWarten = 6000;
await page.setInputFiles('#scan-file-input', RECHNUNG_PNG);
await warte(1500);
await page.evaluate(() => { const s = document.querySelector('#scan-loading div'); if (s) s.style.animation = 'none'; });
await page.screenshot({ path: path.join(ZIEL, '04_KI_Rechnungserkennung.png') }); console.log('✓ 04_KI_Rechnungserkennung');
await page.waitForSelector('#scan-result', { state: 'visible', timeout: 15000 });
await page.evaluate(() => { const st = document.getElementById('scan-status'); st.value = 'Ausstehend'; st.dispatchEvent(new Event('change')); });
await bild('05_Erkannte_Rechnungsdaten', () => { document.querySelector('#modal-rechnung-scan .modal').scrollTop = 0; });
await bild('05b_Erkannte_Rechnungsdaten_unten', () => { const m = document.querySelector('#modal-rechnung-scan .modal'); m.scrollTop = m.scrollHeight; });
kiWarten = 0;
await page.evaluate(async () => { await confirmRechnungScan(); });
await warte(500);
await page.evaluate(() => { showPage('kosten'); window.scrollTo(0, 0); });
await warte(600);
await page.screenshot({ path: path.join(ZIEL, '06_Rechnung_gespeichert.png') }); console.log('✓ 06_Rechnung_gespeichert');
await bild('07_Budgetuebersicht', seite('budget'));
await bild('08_Kostenuebersicht', seite('kosten'));
await bild('09_Bautagebuch', seite('tagebuch'));
await bild('10_Zeitplan', seite('gantt'));
// KI-Bauassistent: 1) „Analysieren“ (Projekt-Auswertung), 2) Frage stellen
kiAntwort = JSON.stringify({ ampel: 'gelb', kurzfazit: 'Budget im Plan (46 % verbraucht bei ca. 55 % Baufortschritt), aber bis Mitte Jänner sind rund 43.600 € fällig.',
  alerts: [{ typ: 'warnung', titel: 'Zwei Zahlungen in den nächsten 5 Wochen', text: 'Sanitär-Teilrechnung (16.800 €, fällig 20.12.) und Fenster-Restzahlung (26.832 €, fällig 15.01.) – Liquidität einplanen.' },
           { typ: 'info', titel: 'Skonto möglich', text: 'Elektro Gruber: 2 % Skonto (303,36 €) bei Zahlung bis 24.12.2026.' }],
  insights: [{ icon: '💶', kategorie: 'Budget', prioritaet: 'mittel', titel: 'Innenausbau rechtzeitig vergeben', text: 'Für den Innenausbau sind noch 92.000 € frei. Die Fliesenangebote liegen 1.170 € auseinander – Leistungen vor der Entscheidung abgleichen.', aktion: 'Fliesenangebote vergleichen' },
             { icon: '📅', kategorie: 'Zeitplan', prioritaet: 'hoch', titel: 'Estrich-Termin fixieren', text: 'Die Haustechnik roh endet laut Plan am 29.01. – Estrichleger jetzt für Anfang Februar anfragen, Trocknungszeit einplanen.', aktion: 'Aufgabe anlegen' }] });
await bild('11_KI_Bauassistent_Analyse', async () => {
  showPage('dashboard');
  await runKIAnalysis();
  const el = document.getElementById('ki-advisor-panel');
  window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64);
});
kiAntwort = 'Ihr liegt aktuell bei 46 % des Budgets und im Zeitplan der Haustechnik. Plant die Fenster-Restzahlung (26.832 €) und die Sanitär-Teilrechnung bis Mitte Jänner ein. Beim Innenausbau bleiben 92.000 € – vergleicht die Fliesenangebote noch vor Weihnachten, Eder ist rund 1.170 € günstiger.';
await bild('11b_KI_Bauassistent_Frage', async () => {
  const inp = document.getElementById('ki-chat-input'); inp.value = 'Schaffen wir unser Budget und was steht als Nächstes an?';
  await askKI();
  const el = document.getElementById('ki-chat-answer');
  el.scrollIntoView({ block: 'end' }); window.scrollBy(0, 30);
});
await bild('12_Angebotsvergleich', () => { showPage('angebote'); setAngView('vergleich', document.getElementById('ang-tab-vergleich')); const el = document.getElementById('ang-tab-vergleich'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80); });
await bild('12b_KI_Angebotsvergleich', () => { showPage('angebote'); const a = state.angebote.find(x => x.id === 3103), b = state.angebote.find(x => x.id === 3104); _angFirmenZeigen(a, b); });
await browser.close();
