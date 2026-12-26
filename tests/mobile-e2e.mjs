// ═══════════════════════════════════════════════════════════════════════
// PLANORY – Handy-Test (iPhone-Breite 390 px, Deutsch)
// ═══════════════════════════════════════════════════════════════════════
// Startet die ECHTE App (index.html) im eingebauten Demo-Modus und prueft, was
// Nutzer am Handy tatsaechlich sehen bzw. speichern:
//   • keine Tabelle ragt unsichtbar ueber den Rand (iPhone zeigt keinen Scrollbalken)
//   • Knoepfe (z.B. Wartung ✓/✏️/🗑) bleiben im Bild
//   • Auswahlfelder behalten ihre gespeicherten Werte (MwSt beim Bearbeiten!)
//   • Fotos: "Alle Kategorien" zeigt alle Fotos; Rechnungen erscheinen sofort
// Ausfuehren:  node tests/mobile-e2e.mjs     (PLANORY_FILE=… fuer eine andere Datei)
// Braucht Playwright + Chromium, sonst wird der Test uebersprungen.
// ═══════════════════════════════════════════════════════════════════════
import path from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let chromium = null;
for (const spec of ['playwright', '/opt/node22/lib/node_modules/playwright/index.js']) {
  try { const m = await import(spec); chromium = (m.default || m).chromium; if (chromium) break; } catch { /* naechste Quelle */ }
}
if (!chromium) { console.log('⏭  Playwright nicht installiert – Handy-Test übersprungen.'); process.exit(0); }

const here = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.resolve(process.env.PLANORY_FILE || path.join(here, '..', 'index.html'));
const HTML = readFileSync(FILE, 'utf8');
// jsPDF (sonst vom CDN) lokal ausliefern, damit PDF-Tests offline laufen
let JSPDF = null;
try { JSPDF = readFileSync(path.join(here, '..', 'node_modules', 'jspdf', 'dist', 'jspdf.umd.min.js'), 'utf8'); } catch { /* PDF-Test wird uebersprungen */ }
// Tabellen-Zusatz und pdf.js (Kategorie-Mappe: Tabellen, PDF-Belege als Bild)
const lokal = (...teile) => { try { return readFileSync(path.join(here, '..', 'node_modules', ...teile), 'utf8'); } catch { return null; } };
const AUTOTABLE = lokal('jspdf-autotable', 'dist', 'jspdf.plugin.autotable.min.js');
const JSZIP = lokal('jszip', 'dist', 'jszip.min.js');
const XLSXJS = lokal('xlsx', 'dist', 'xlsx.full.min.js');   // Excel-Leser (Bauzeitplan einlesen)
const PDFJS = lokal('pdfjs-dist', 'build', 'pdf.min.js'), PDFJS_WORKER = lokal('pdfjs-dist', 'build', 'pdf.worker.min.js');
// Chart.js ebenso (Budget-Grafik)
let CHART = null;
try { CHART = readFileSync(path.join(here, '..', 'node_modules', 'chart.js', 'dist', 'chart.umd.js'), 'utf8'); } catch { /* Grafik-Test wird uebersprungen */ }
// Nicht als file:// oeffnen (startet eine leere Vorschau) – echte Adresse + Demo-Parameter
const URL_DEMO = 'https://planory.test/index.html?demo=planory2025';

const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {});

async function boot(geraet = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true,
    hasTouch: true, locale: 'de-AT', timezoneId: 'Europe/Vienna', serviceWorkers: 'block', ...geraet });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.addInitScript(() => {
    try { localStorage.setItem('planoryLang', 'de'); localStorage.setItem('dsgvoAccepted', '1'); localStorage.setItem('planory_ki_hinweis', '1'); } catch (e) {}
    // Viele Szenarien buchen absichtlich gleiche Betraege: die Rueckfrage „Gibt es diese Rechnung schon?"
    // dann wie ein Nutzer mit „Trotzdem speichern" beantworten. Die Szenarien DAZU schalten das ab.
    window.__doppeltAuto = true; window.__doppeltGesehen = 0;
    setInterval(() => {
      const m = document.getElementById('modal-app-confirm');
      if (!window.__doppeltAuto || !m || !m.classList.contains('open') || m.classList.contains('closing')) return;
      if (!/Rechnung schon|invoice already/.test(document.getElementById('ac-title').textContent)) return;
      window.__doppeltGesehen++; _acResolve(true);
    }, 20);
    const q = () => { const o = { select(){return o}, eq(){return o}, in(){return o}, order(){return o}, maybeSingle(){return o},
      single(){return o}, insert(){return o}, update(){return o}, upsert(){return o}, delete(){return o},
      then(r){ return Promise.resolve({ data: null, error: null }).then(r); } }; return o; };
    window.supabase = { createClient: () => ({ from: q,
      auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange(){ return { data: { subscription: { unsubscribe(){} } } }; }, signOut: async () => ({}) },
      channel(){ const c = { on(){ return c; }, subscribe(){ return c; } }; return c; }, removeChannel(){},
      storage: { from(){ return { upload: async () => ({}), getPublicUrl: () => ({ data: {} }) }; } } }) };
  });
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('https://planory.test/index.html')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML });
    if (u.includes('supabase-js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    if (JSPDF && u.includes('jspdf.umd.min.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: JSPDF });
    if (AUTOTABLE && u.includes('jspdf.plugin.autotable')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: AUTOTABLE });
    if (JSZIP && u.includes('jszip.min.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: JSZIP });
    if (XLSXJS && u.includes('xlsx.full.min.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSXJS });
    if (PDFJS_WORKER && u.includes('pdf.worker.min.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: PDFJS_WORKER });
    if (PDFJS && u.includes('pdf.min.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: PDFJS });
    if (CHART && u.includes('chart.umd')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: CHART });
    return r.abort();
  });
  await page.goto(URL_DEMO, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof _demoMode !== 'undefined' && _demoMode && state && state.kosten && state.kosten.length > 0, null, { timeout: 15000 });
  await page.evaluate(() => {
    ['landing-overlay', 'auth-overlay', 'onboarding-overlay'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    // Realistische, laengere Daten (so wie echte Nutzer sie eintragen)
    state.zahlungspersonen = [{ id: 1, name: 'Kredit' }, { id: 2, name: 'Eigenkapital' }];
    state.kosten.forEach((k, i) => {
      k.anbieter = k.anbieter || 'Baumeister Huber GmbH & Co KG';
      k.bezahltVon = i % 3 === 0 ? 'Kredit' : i % 3 === 1 ? 'Eigenkapital' : '';
      if (i === 0) k.beschr = 'Fensterlieferung inklusive Montage und Abdichtung';
    });
    state.aufgaben.unshift({ id: 777001, name: 'Angebote für Photovoltaikanlage mit Batteriespeicher einholen', prio: 'Hoch', status: 'Offen', datum: '2026-11-01', notiz: '' });
    state.tagebuch = [
      { id: 880001, datum: '2026-09-01', title: 'Betonage Bodenplatte inklusive Abdichtung', text: '', weather: '☀️', temp: 18, tags: [],
        workers: [{ name: 'Simon', hours: 8 }, { name: 'Baumeister Huber', hours: 9.5 }] },
      { id: 880002, datum: '2026-09-02', title: 'Mauerwerk Erdgeschoss Außenwände', text: '', weather: '⛅', temp: 15, tags: [],
        workers: [{ name: 'Simon', hours: 6 }, { name: 'Nachbar Thomas', hours: 4 }] },
    ];
    state.wartungen = [
      { id: 990001, name: 'Rauchwarnmelderüberprüfung', kat: 'Sicherheit', intervall: 1, einheit: 'Jahre', last: '2026-01-10' },
      { id: 990002, name: 'Kältemittelprüfung Wärmepumpe', kat: 'Heizung', intervall: 1, einheit: 'Jahre', last: '2026-03-05' },
    ];
  });
  return { ctx, page, errors };
}

// Sichtbare Tabellen, die ohne Karten-Ansicht ueber den Rand ragen
const CLIPPED = () => [...document.querySelectorAll('.table-wrap')]
  .filter(w => w.offsetParent !== null && w.querySelector('table tbody tr'))
  .map(w => {
    const t = w.querySelector('table'), tr = w.querySelector('tbody tr');
    const card = ['block', 'flex'].includes(getComputedStyle(tr).display);
    const name = (w.querySelector('.table-title')?.textContent || [...w.querySelectorAll('th')].map(th => th.textContent).join('|')).trim().slice(0, 40);
    return { name, over: t.scrollWidth - w.clientWidth, card };
  })
  .filter(x => x.over > 8 && !x.card)
  .map(x => `${x.name} (+${x.over}px)`);
// Sichtbare Knoepfe ausserhalb des Bildschirms
const BUTTONS_OUT = sel => [...document.querySelectorAll(sel + ' button')]
  .filter(b => b.offsetParent !== null && b.getBoundingClientRect().width > 0)
  .filter(b => b.getBoundingClientRect().right > innerWidth + 1)
  .map(b => (b.textContent || b.title).trim().slice(0, 20));

const results = [];
async function scenario(name, fn) {
  if (process.env.NUR && !name.includes(process.env.NUR)) return;   // NUR=Teil-des-Namens: nur diese Szenarien
  const t0 = Date.now();
  try { const msg = await fn(); results.push([!msg, name, msg || '', Date.now() - t0]); }
  catch (e) { results.push([false, name, 'Abbruch: ' + String(e && e.message || e).split('\n')[0], Date.now() - t0]); }
}

const { ctx, page, errors } = await boot();
await page.evaluate(() => { window.__echtesConfirm = showConfirm; });   // manche Tests ersetzen die Rueckfrage

// Zuerst (die Seite darf vorher noch nie geoeffnet worden sein):
await scenario('Rechnungen: Einträge erscheinen schon beim ersten Öffnen', async () => {
  const n = await page.evaluate(() => {
    state.gescannteRechnungen = [1, 2].map(i => ({ id: 9300000 + i, kostenId: 0, datum: '2026-09-1' + i, beschr: 'Rechnung ' + i, anbieter: 'Lieferant',
      kat: state.budgetKat[0].name, mwst: 20, netto: 100, brutto: 120, status: 'Bezahlt', gescannt: '2026-09-1' + i }));
    showPage('rechnungen');
    return [...document.querySelectorAll('#gr-table tr')].filter(tr => !tr.querySelector('td[colspan]')).length;
  });
  return n >= 2 ? '' : `nur ${n} Einträge sichtbar (erwartet: 2) – Seite zeigt „Noch keine gescannten Rechnungen"`;
});


await scenario('Budget: Buchungsliste einer Kategorie ist am Handy vollständig sichtbar', async () => {
  await page.evaluate(() => { showPage('budget'); openBudgetDrilldown(state.kosten[0].kat); });
  await page.waitForTimeout(300);
  const c = await page.evaluate(CLIPPED);
  const btn = await page.evaluate(BUTTONS_OUT, '#modal-budget-drilldown');
  await page.evaluate(() => closeModal('modal-budget-drilldown'));
  await page.waitForTimeout(250);
  return [c.length ? 'abgeschnitten: ' + c.join(', ') : '', btn.length ? 'Knöpfe außerhalb: ' + btn.join(', ') : ''].filter(Boolean).join(' · ');
});
for (const [id, label, prep] of [
  ['dashboard', 'Startseite (Letzte Ausgaben, Offene Aufgaben)', ''],
  ['kosten', 'Ausgaben', ''],
  ['budget', 'Budget-Übersicht', ''],
  ['kostenaufteilung', 'Kostenaufteilung', ''],
  ['tagebuch', 'Bautagebuch-Zusammenfassung', "switchDiaryTab('summary', document.getElementById('diary-tab-summary'))"],
  ['kontakte', 'Kontakte', ''],
  ['rechnungen', 'Gescannte Rechnungen', ''],
]) {
  await scenario(`${label}: keine Tabelle am Handy abgeschnitten`, async () => {
    await page.evaluate(([pid, js]) => { showPage(pid); if (js) eval(js); }, [id, prep]);
    await page.waitForTimeout(250);
    const c = await page.evaluate(CLIPPED);
    return c.length ? 'abgeschnitten: ' + c.join(', ') : '';
  });
}
await scenario('Wartung: ✓/✏️/🗑 bleiben bei langen Namen im Bild', async () => {
  await page.evaluate(() => showPage('wartung'));
  await page.waitForTimeout(250);
  const b = await page.evaluate(BUTTONS_OUT, '#page-wartung');
  return b.length ? 'außerhalb des Bildschirms: ' + b.join(', ') : '';
});
await scenario('Wartung: Name bleibt lesbar (kein Umbruch Buchstabe für Buchstabe)', async () => {
  await page.evaluate(() => showPage('wartung'));
  await page.waitForTimeout(200);
  const w = await page.evaluate(() => Math.min(...[...document.querySelectorAll('#page-wartung .wartung-name')]
    .filter(e => e.offsetParent !== null).map(e => Math.round(e.getBoundingClientRect().width))));
  return w < 180 ? `Textspalte nur ${w}px breit – Namen zerfallen in Einzelbuchstaben` : '';
});
await scenario('Budget-Buchungsliste: keine zweite Scroll-Box im Fenster', async () => {
  const r = await page.evaluate(() => {
    showPage('budget'); openBudgetDrilldown(state.kosten[0].kat);
    const w = document.querySelector('#modal-budget-drilldown .table-wrap');
    return { sh: w.scrollHeight, ch: w.clientHeight };
  });
  await page.evaluate(() => closeModal('modal-budget-drilldown'));
  await page.waitForTimeout(250);
  return r.sh > r.ch + 4 ? `Liste scrollt innen (${r.ch}px sichtbar von ${r.sh}px)` : '';
});
await scenario('Einstellungen: Karten passen in die Bildschirmbreite', async () => {
  await page.evaluate(() => showPage('settings'));
  await page.waitForTimeout(250);
  const over = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('#page-settings .table-wrap, #page-settings .card')]
    .filter(e => e.offsetParent !== null).map(e => Math.round(e.getBoundingClientRect().right - (innerWidth - 4)))));
  return over > 0 ? `Karten ragen ${over}px über den Rand` : '';
});

// Sollwerte direkt aus dem HTML-Quelltext (so wie sie im Markup stehen)
const SELECTS = ['k-mwst', 'n-color', 'np-type', 'dk-typ', 'gr-pin-typ', 'g-type', 'gr-filter-kat', 'foto-filter', 'k-bezahlt-von', 'scan-bezahlt-von'];
const SOLL = {};
for (const id of SELECTS) {
  const m = HTML.match(new RegExp('<select[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</select>'));
  if (m) SOLL[id] = [...m[1].matchAll(/<option[^>]*?value="([^"]*)"/g)].map(x => x[1]);
}
await scenario('Auswahlfelder behalten ihre gespeicherten Werte (kein Überschreiben beim Start)', async () => {
  const bad = await page.evaluate(soll => {
    const out = [];
    for (const [id, werte] of Object.entries(soll)) {
      const el = document.getElementById(id); if (!el) continue;
      const ist = [...el.options].map(o => o.value);
      werte.forEach(w => { if (!ist.includes(w)) out.push(`${id}: Wert "${w}" fehlt (jetzt: ${ist.slice(0, 3).map(v => '"' + v + '"').join(', ')})`); });
    }
    return out;
  }, SOLL);
  if (Object.keys(SOLL).length < 6) return 'Sollwerte nicht gefunden (Test kaputt?)';
  return bad.length ? bad.slice(0, 5).join(' · ') : '';
});
await scenario('Ausgabe mit 0 % / 10 % MwSt bearbeiten → MwSt und Betrag bleiben gleich', async () => {
  const r = await page.evaluate(async () => {
    showPage('kosten');
    const mk = (id, mwst, netto, betrag) => ({ id, datum: '2026-10-01', beschr: 'Test ' + mwst + '%', kat: state.budgetKat[0].name, mwst, netto, betrag,
      status: 'Bezahlt', bezahltVon: '', anbieter: 'Firma', skontoProz: 0, skontoBis: '', _updatedAt: 1 });
    state.kosten.push(mk(9100001, 0, 100, 100), mk(9100002, 10, 100, 110), mk(9100003, 20, 100, 120));
    const out = [];
    for (const id of [9100001, 9100002, 9100003, 9100001]) {   // zuletzt nochmal 0 % nach einer 20-%-Ausgabe
      editKosten(id);
      document.getElementById('k-beschr').value += ' (bearbeitet)';
      await saveKosten();
      await new Promise(r => setTimeout(r, 250));
      const k = state.kosten.find(x => x.id === id);
      out.push({ id, mwst: k.mwst, betrag: k.betrag });
    }
    return out;
  });
  const neu = await page.evaluate(() => { editKosten(9100001); closeModal('modal-kosten'); document.getElementById('k-edit-id').value = '';
    openModal('modal-kosten'); const v = document.getElementById('k-mwst').value; closeModal('modal-kosten'); return v; });
  if (neu !== '20') return `Neue Ausgabe übernimmt MwSt "${neu}" der zuletzt bearbeiteten statt 20 %`;
  const soll = { 9100001: [0, 100], 9100002: [10, 110], 9100003: [20, 120] };
  const falsch = r.filter(x => x.mwst !== soll[x.id][0] || Math.abs(x.betrag - soll[x.id][1]) > 0.001)
    .map(x => `${soll[x.id][0]}% wurde zu ${x.mwst}% / ${x.betrag} €`);
  return falsch.join(' · ');
});
await scenario('Fotos: „Alle Kategorien" zeigt Fotos aller Kategorien', async () => {
  const r = await page.evaluate(() => {
    const px = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    state.fotoAlben = [];
    state.fotos = ['Rohbau', 'Dach', 'Elektro'].map((kat, i) => ({ id: 9200001 + i, url: px, data: px, kat, datum: '2026-09-0' + (i + 1), name: 'foto' + i + '.jpg' }));
    showPage('fotos');
    setFotoView('alle', document.getElementById('foto-tab-alle'));
    const grid = document.getElementById('photo-grid');
    return { filter: document.getElementById('foto-filter').value, shown: grid.querySelectorAll('img').length,
             hasAlle: [...document.getElementById('foto-filter').options].some(o => o.value === '') };
  });
  const p = [];
  if (!r.hasAlle) p.push('Auswahl „Alle Kategorien" fehlt');
  if (r.filter !== '') p.push(`Filter steht auf „${r.filter}"`);
  if (r.shown < 3) p.push(`nur ${r.shown} von 3 Fotos sichtbar`);
  return p.join(' · ');
});
await scenario('Englisch: Status wird trotzdem deutsch gespeichert (Werte bleiben gleich)', async () => {
  const r = await page.evaluate(async () => {
    setLang('en');
    openModal('modal-kosten');
    document.getElementById('k-edit-id').value = '';
    document.getElementById('k-beschr').value = 'EN-Test';
    const b = document.getElementById('k-betrag'); b.value = '50'; b.dispatchEvent(new Event('input', { bubbles: true }));
    const st = document.getElementById('k-status'); st.selectedIndex = 1; st.dispatchEvent(new Event('change', { bubbles: true }));
    const shown = st.options[1].textContent;
    await saveKosten();
    const k = state.kosten.find(x => x.beschr === 'EN-Test');
    setLang('de');
    return { status: k && k.status, mwst: k && k.mwst, shown };
  });
  if (r.status !== 'Ausstehend') return `gespeichert als "${r.status}" (angezeigt "${r.shown}") statt "Ausstehend"`;
  if (r.mwst !== 20) return `MwSt ${r.mwst} statt 20`;
  return '';
});
await scenario('Angebot → Rechnung: Ausgabe landet in der Kategorie des Angebots', async () => {
  const r = await page.evaluate(async () => {
    const kat = state.budgetKat[2]?.name || state.budgetKat[1]?.name;   // bewusst NICHT die erste Kategorie
    if (!kat) return null;
    showPage('angebote');
    state.angebote = (state.angebote || []).concat({ id: 9400001, _updatedAt: 1, beschr: 'Angebot Elektroinstallation', anbieter: 'Elektro GmbH',
      kat, datum: '2026-10-01', gueltig: '', betrag: 15000, status: 'Angenommen', notiz: '' });
    renderAngebote();
    editAngebot(9400001);
    document.getElementById('ang-to-rechnung-btn').click();
    const shown = document.getElementById('k-kat').value;
    await saveKosten();
    await new Promise(r => setTimeout(r, 300));
    const k = state.kosten.find(x => x.beschr === 'Angebot Elektroinstallation');
    return { kat, shown, saved: k && k.kat };
  });
  if (!r) return 'zu wenige Budget-Kategorien (Test kaputt?)';
  if (r.shown !== r.kat) return `Fenster zeigt Kategorie „${r.shown}" statt „${r.kat}"`;
  return r.saved !== r.kat ? `Ausgabe gespeichert in „${r.saved}" statt „${r.kat}"` : '';
});
await scenario('Umgewandeltes Angebot bearbeiten → kein zweites Umwandeln (Budget nicht doppelt belastet)', async () => {
  const r = await page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const zahl = () => state.kosten.filter(k => k.beschr === 'Angebot Dachdecker').length;
    showPage('angebote');
    state.angebote = (state.angebote || []).concat({ id: 9400002, _updatedAt: 1, beschr: 'Angebot Dachdecker', anbieter: 'Dach GmbH',
      kat: state.budgetKat[0].name, datum: '2026-10-01', gueltig: '', betrag: 15000, status: 'Angenommen', notiz: '' });
    renderAngebote();
    editAngebot(9400002);
    document.getElementById('ang-to-rechnung-btn').click();
    await saveKosten(); await sleep(300);
    const nach1 = zahl();
    editAngebot(9400002);                                   // nur die Notiz aendern
    document.getElementById('ang-notiz').value = 'Termin im Mai';
    await saveAngebot(); await sleep(250);
    const a = state.angebote.find(x => x.id === 9400002);
    const { status, konvertiert } = a;                      // Stand direkt nach dem Bearbeiten
    const btn = [...document.querySelectorAll('#angebot-table button')].find(b => b.textContent.includes('💶') && b.getAttribute('onclick').includes('9400002'));
    btn.click(); await sleep(100);
    if (document.getElementById('modal-kosten').classList.contains('open')) { await saveKosten(); await sleep(300); }
    return { nach1, nach2: zahl(), status, konvertiert };
  });
  if (r.nach1 !== 1) return `erste Umwandlung ergab ${r.nach1} Ausgaben (Test kaputt?)`;
  if (r.nach2 !== 1) return `${r.nach2} Ausgaben „Angebot Dachdecker" – nach dem Bearbeiten konnte es nochmal umgewandelt werden (Status jetzt „${r.status}", konvertiert=${r.konvertiert})`;
  return r.konvertiert ? '' : `Bearbeiten hat „konvertiert" gelöscht (Status „${r.status}")`;
});
await scenario('KI-Angebot: deutscher Betrag („12.345,00", „15.000") wird richtig übernommen', async () => {
  let antwort = '';
  const ki = r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: antwort }] }) });
  await page.route('**/api/ki', ki);
  const falsch = [];
  try {
    for (const [roh, soll] of [['"12.345,00"', 12345], ['"15.000"', 15000], ['"€ 9.990,-"', 9990], ['12345.5', 12345.5]]) {
      antwort = `{"beschr":"KI-Angebot ${soll}","anbieter":"Firma","betrag":${roh},"datum":null,"gueltig":null,"notiz":""}`;
      const ist = await page.evaluate(async soll => {
        showPage('angebote');
        openModal('modal-angebot-ki');
        document.getElementById('ang-ki-text').value = 'Angebot Dacharbeiten';
        await scanAngKI();
        confirmAngKI();
        await saveAngebot();
        await new Promise(r => setTimeout(r, 250));
        const a = state.angebote.find(x => x.beschr === 'KI-Angebot ' + soll);
        return a ? a.betrag : 'nicht gespeichert';
      }, soll);
      if (ist !== soll) falsch.push(`${roh} → ${ist} € statt ${soll} €`);
    }
  } finally { await page.unroute('**/api/ki', ki); }
  return falsch.join(' · ');
});
await scenario('Angebote-Vergleich: zuletzt gelöschtes Angebot verschwindet sofort', async () => {
  const r = await page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    showPage('angebote');
    state.angebote = [{ id: 9400003, _updatedAt: 1, beschr: 'Fenster', anbieter: 'A-Fenster', kat: state.budgetKat[0].name,
      datum: '2026-10-01', gueltig: '', betrag: 5000, status: 'Ausstehend', notiz: '' }];
    renderAngebote();
    setAngView('vergleich', document.getElementById('ang-tab-vergleich'));
    const vorher = document.getElementById('ang-vergleich-view').textContent.includes('A-Fenster');
    document.querySelector('#ang-vergleich-view button.del').click(); await sleep(100);
    document.getElementById('ac-ok-btn').click(); await sleep(250);
    const nachher = document.getElementById('ang-vergleich-view').textContent.includes('A-Fenster');
    const n = state.angebote.length;
    setAngView('liste', document.getElementById('ang-tab-liste'));
    return { vorher, nachher, n };
  });
  if (!r.vorher || r.n !== 0) return `Ausgangslage falsch (sichtbar=${r.vorher}, ${r.n} Angebote) – Test kaputt?`;
  return r.nachher ? 'gelöschtes Angebot „A-Fenster" wird im Vergleich weiter angezeigt' : '';
});

await scenario('Zahlungsplan „✓ Bezahlt" ohne Anbieter markiert keine fremde Rechnung', async () => {
  const r = await page.evaluate(() => {
    const k1 = { id: 9400001, datum: '2026-10-01', beschr: 'Fenster Erdgeschoss', kat: state.budgetKat[0].name, mwst: 20, netto: 4166.67, betrag: 5000, status: 'Ausstehend', anbieter: 'Fensterbau Müller', _updatedAt: 1 };
    const k2 = { id: 9400002, datum: '2026-10-02', beschr: 'Abschlag 2 Rohbau', kat: state.budgetKat[1].name, mwst: 20, netto: 4166.67, betrag: 5000, status: 'Ausstehend', anbieter: 'Baumeister Huber', _updatedAt: 1 };
    state.kosten.push(k1, k2);
    state.zahlungen = state.zahlungen || [];
    state.zahlungen.push({ id: 9400003, beschr: 'Abschlag 2 Rohbau', kat: '', anbieter: '', faellig: '2026-10-20', betrag: 5000, status: 'Offen' });
    markZahlungBezahlt(9400003);
    return [k1.status, k2.status];
  });
  return r.includes('Bezahlt') ? `fremde Rechnung als bezahlt markiert (Status: ${r.join(', ')})` : '';
});
await scenario('Namen mit Anführungszeichen bleiben in „Bezahlt von" und im Kategorie-Picker vollständig', async () => {
  const r = await page.evaluate(async () => {
    state.zahlungspersonen.push({ id: 9400010, name: 'Kredit "Raiffeisen"' });
    refreshBezahltVonSelects();
    const vals = [...document.getElementById('k-bezahlt-von').options].map(o => o.value);
    state.budgetKat.push({ id: 9400011, name: 'Fenster "Premium"', budget: 1000, color: '#3d6ff8' });
    const p = _pickDateiKat();
    const btn = [...document.querySelectorAll('#datei-kat-list button')].find(b => b.textContent.includes('Premium'));
    btn && btn.click();
    const picked = await Promise.race([p, new Promise(res => setTimeout(() => res('(nichts gewählt)'), 800))]);
    return { person: vals.includes('Kredit "Raiffeisen"'), picked };
  });
  const p = [];
  if (!r.person) p.push('Person in „Bezahlt von" abgeschnitten');
  if (r.picked !== 'Fenster "Premium"') p.push(`Kategorie-Picker lieferte „${r.picked}"`);
  return p.join(' · ');
});

await scenario('Gescannte Rechnungen folgen der Ausgabe (Bearbeiten/Löschen) und bleiben gelöscht', async () => {
  const r = await page.evaluate(async () => {
    window.showConfirm = async () => true;
    const kat = state.budgetKat[0].name;
    state.kosten.push({ id: 9500001, datum: '2026-10-01', beschr: 'Fliesen Bad', kat, mwst: 20, netto: 100, betrag: 120, status: 'Bezahlt', anbieter: 'Fliesen Koch', aiScanned: true, _updatedAt: 1 });
    state.gescannteRechnungen = [{ id: 9500002, kostenId: 9500001, datum: '2026-10-01', beschr: 'Fliesen Bad', anbieter: 'Fliesen Koch', kat, mwst: 20, netto: 100, brutto: 120, status: 'Bezahlt' }];
    editKosten(9500001);
    const b = document.getElementById('k-betrag'); b.value = '150'; b.dispatchEvent(new Event('input', { bubbles: true }));
    await saveKosten();
    const nachEdit = (state.gescannteRechnungen.find(x => x.id === 9500002) || {}).brutto;
    await deleteKosten(9500001);
    const nachLoeschen = state.gescannteRechnungen.filter(x => x.kostenId === 9500001).length;
    const grab = !!(state._deletedIds || {})['9500002'];
    // eigenstaendig geloeschte gescannte Rechnung bekommt einen Grabstein
    state.gescannteRechnungen.push({ id: 9500003, kostenId: 0, datum: '2026-10-02', beschr: 'X', kat, mwst: 20, netto: 1, brutto: 1.2, status: 'Bezahlt' });
    await deleteGescannteRechnung(9500003);
    return { nachEdit, nachLoeschen, grab, grab2: !!(state._deletedIds || {})['9500003'] };
  });
  const p = [];
  if (r.nachEdit !== 150) p.push(`Kopie zeigt nach Bearbeiten ${r.nachEdit} statt 150`);
  if (r.nachLoeschen) p.push('Kopie bleibt nach Löschen der Ausgabe stehen');
  if (!r.grab || !r.grab2) p.push('kein Lösch-Marker (kommt aus der Cloud zurück)');
  return p.join(' · ');
});
await scenario('Gelöschte Aufgaben-Notiz und Dokumente bekommen einen Lösch-Marker', async () => {
  const r = await page.evaluate(async () => {
    window.showConfirm = async () => true;
    state.aufgaben.push({ id: 9500010, name: 'Notiz-Test', prio: 'Mittel', status: 'Offen', datum: '', notiz: 'bitte anrufen' });
    _syncTaskNotiz(state.aufgaben.find(t => t.id === 9500010));
    const note = state.notizen.find(n => n.__taskId === 9500010);
    await deleteTask(9500010);
    state.dateien = state.dateien || [];
    state.dateien.push({ id: 9500011, name: 'Plan.pdf', type: 'application/pdf', size: 1, kat: 'Bauplan', datum: '2026-10-01' });
    await deleteDokument(9500011);
    const del = state._deletedIds || {};
    return { note: !!(note && del[String(note.id)]), doc: !!del['9500011'] };
  });
  const p = [];
  if (!r.note) p.push('Aufgaben-Notiz ohne Lösch-Marker');
  if (!r.doc) p.push('Dokument ohne Lösch-Marker');
  return p.join(' · ');
});
await scenario('Gelöschter Helfer kommt beim Speichern eines alten Helfer-Tags nicht zurück', async () => {
  const r = await page.evaluate(async () => {
    window.showConfirm = async () => true;
    state.helfer = [{ id: 9500020, name: 'Onkel Fritz', tel: '', notiz: '' }];
    state.helfereinsaetze = [{ id: 9500021, datum: '2099-05-01', bedarf: 2, umfang: 'full', zugewiesen: ['Onkel Fritz'], stunden: {} }];
    await deleteHelferPerson(9500020);
    editEinsatz(9500021);
    addEinsatz();
    return state.helfer.some(h => h.name === 'Onkel Fritz');
  });
  return r ? 'gelöschter Helfer wieder in „Meine Helfer"' : '';
});
await scenario('Dokumente: Bilder werden als echte Bilddatei hochgeladen', async () => {
  const r = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 40, 30);
    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    const datei = new File([blob], 'plan.png', { type: 'image/png' });
    let hochgeladen = null;
    const altFrom = supa.storage.from;
    supa.storage.from = () => ({ upload: async (p, f) => { hochgeladen = f; return { error: null }; }, getPublicUrl: () => ({ data: {} }) });
    currentUser = { id: 'test-user' };
    try {
      const p = uploadDokument({ files: [datei], value: '' });
      await new Promise(res => setTimeout(res, 150));
      document.querySelector('#datei-kat-list button')?.click();
      await p;
    } finally { currentUser = null; supa.storage.from = altFrom; }
    const d = (state.dateien || []).slice(-1)[0] || {};
    return { istBlob: hochgeladen instanceof Blob, typ: hochgeladen && hochgeladen.type, size: d.size };
  });
  const p = [];
  if (!r.istBlob) p.push('hochgeladen wurde kein Bild, sondern ein Objekt');
  if (!(r.size > 0)) p.push(`gespeicherte Größe ungültig (${r.size})`);
  return p.join(' · ');
});

await scenario('Wartung: nächster Termin über die Sommerzeit hinweg stimmt (kein Tag zu früh)', async () => {
  const r = await page.evaluate(() => [getNextDate('2026-01-15', 3, 'Monate'), getNextDate('2026-03-25', 1, 'Wochen'), getNextDate('2026-10-20', 1, 'Wochen')]
    .map(d => d.toISOString().slice(0, 10)));
  const soll = ['2026-04-15', '2026-04-01', '2026-10-27'];
  return r.join() === soll.join() ? '' : `berechnet ${r.join(', ')} statt ${soll.join(', ')}`;
});
await scenario('Wartung: einmalige Wartung ist nach „Erledigt" nicht mehr überfällig', async () => {
  const r = await page.evaluate(() => {
    state.wartungen = [{ id: 9600001, name: 'Kaminkehrer Abnahme', kat: state.wartungen?.[0]?.kat || '🔥 Heizung', intervall: 0, einheit: '', next: '2026-01-05' }];
    showPage('wartung');
    const vorher = document.getElementById('w-overdue').textContent;
    markWartungDone(9600001);
    return { vorher, nachher: document.getElementById('w-overdue').textContent, text: document.querySelector('#wartung-list .wartung-next')?.textContent || '' };
  });
  if (r.vorher !== '1') return `Ausgangslage falsch (überfällig: ${r.vorher})`;
  return r.nachher !== '0' ? `bleibt überfällig (${r.nachher}): ${r.text.trim().slice(0, 60)}` : '';
});
await scenario('Budgetkategorie umbenennen: Ausgaben bleiben in der Kategorie', async () => {
  const r = await page.evaluate(() => {
    const kat = state.budgetKat[0];
    state.kosten.push({ id: 9600010, datum: '2026-10-01', beschr: 'Umbenenn-Test', kat: kat.name, mwst: 20, netto: 100, betrag: 120, status: 'Bezahlt', anbieter: '', _updatedAt: 1 });
    showPage('budget');
    document.getElementById('bk-edit-id').value = String(kat.id);
    document.getElementById('bk-name').value = kat.name + ' NEU';
    const b = document.getElementById('bk-budget'); if (b && !b.value) b.value = String(kat.budget || 1000);
    addBudgetKat();
    return { neu: kat.name + ' NEU', ist: state.kosten.find(k => k.id === 9600010).kat };
  });
  return r.ist === r.neu ? '' : `Ausgabe steht jetzt in „${r.ist}" statt „${r.neu}"`;
});

await scenario('Rechnungen: Filter springt nach Löschen der letzten Rechnung einer Kategorie auf „Alle"', async () => {
  const r = await page.evaluate(async () => {
    window.showConfirm = async () => true;
    const [a, b] = [state.budgetKat[0].name, state.budgetKat[1].name];
    state.gescannteRechnungen = [
      { id: 9700001, kostenId: 0, datum: '2026-10-01', beschr: 'A-Rechnung', anbieter: 'X', kat: a, mwst: 20, netto: 1, brutto: 1.2, status: 'Bezahlt' },
      { id: 9700002, kostenId: 0, datum: '2026-10-02', beschr: 'B-Rechnung', anbieter: 'Y', kat: b, mwst: 20, netto: 1, brutto: 1.2, status: 'Bezahlt' }];
    showPage('rechnungen');
    const sel = document.getElementById('gr-filter-kat'); sel.value = b; renderGescannteRechnungen();
    await deleteGescannteRechnung(9700002);
    const rows = [...document.querySelectorAll('#gr-table tr')].filter(tr => !tr.querySelector('td[colspan]')).length;
    return { rows, filter: sel.value };
  });
  return r.rows >= 1 ? '' : `Liste leer (Filter „${r.filter}") obwohl noch eine Rechnung existiert`;
});
await scenario('Fotos: Suche findet Fotos innerhalb von Alben', async () => {
  const r = await page.evaluate(() => {
    const px = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    state.fotoAlben = [{ id: 9700010, title: 'Rohbau Woche 1', kat: 'Rohbau', datum: '2026-09-01' }];
    state.fotos = [{ id: 9700011, albumId: 9700010, title: 'Schalung Bodenplatte', kat: 'Rohbau', url: px, data: px, datum: '2026-09-01' }];
    showPage('fotos'); setFotoView('alben', document.getElementById('foto-tab-alben'));
    document.getElementById('foto-search').value = 'Schalung'; renderFotos();
    const g = document.getElementById('photo-grid');
    return { leer: !!g.querySelector('.empty'), text: g.textContent.trim().slice(0, 60) };
  });
  return r.leer ? `keine Treffer angezeigt („${r.text}")` : '';
});
await scenario('Startseite: dringende offene Aufgaben stehen oben (nicht nur die 5 ältesten)', async () => {
  const r = await page.evaluate(() => {
    for (let i = 0; i < 6; i++) state.aufgaben.push({ id: 9700020 + i, name: 'Alt ' + i, prio: 'Mittel', status: 'Offen', datum: '' });
    state.aufgaben.push({ id: 9700030, name: 'Dringend neu', prio: 'Hoch', status: 'Offen', datum: '2026-10-20' });
    showPage('dashboard');
    return [...document.querySelectorAll('#dash-tasks .dl-zeile')].map(z => z.textContent).join('|');
  });
  return r.includes('Dringend neu') ? '' : 'dringende neue Aufgabe fehlt auf der Startseite';
});
await scenario('Startseite: Letzte Ausgaben und Offene Aufgaben kompakt (eine Zeile je Eintrag), Antippen öffnet den Eintrag, Abhaken', async () => {
  const r = await page.evaluate(async () => {
    showPage('dashboard'); renderDashboard();
    const kz = [...document.querySelectorAll('#dash-recent-costs .dl-zeile')], az = [...document.querySelectorAll('#dash-tasks .dl-zeile')];
    const hoehe = z => Math.round(z.getBoundingClientRect().height);
    const erg = { kosten: kz.length, aufgaben: az.length, maxHoehe: Math.max(...kz.map(hoehe), ...az.map(hoehe)),
      statusText: /Status|Priorität/.test(document.getElementById('dash-tasks').innerText) };
    kz[0].click();
    await new Promise(res => setTimeout(res, 300));
    erg.kostenFenster = (c => c.contains('open') && !c.contains('closing'))(document.getElementById('modal-kosten').classList);
    closeModal('modal-kosten'); await new Promise(res => setTimeout(res, 300));
    az[0].querySelector('.dl-text').click();
    await new Promise(res => setTimeout(res, 300));
    erg.aufgabeFenster = (c => c.contains('open') && !c.contains('closing'))(document.getElementById('modal-task').classList);
    closeModal('modal-task'); await new Promise(res => setTimeout(res, 300));
    const t = state.aufgaben.find(x => String(x.id) === az[0].querySelector('.dl-haken').getAttribute('onclick').match(/'([^']+)'/)[1]);
    const vorher = t.status;
    az[0].querySelector('.dl-haken').click();
    erg.abgehakt = t.status === 'Erledigt' || (t.wdh && t.status === 'Offen');
    erg.ausListe = ![...document.querySelectorAll('#dash-tasks .dl-zeile')].some(z => z.textContent.includes(t.name)) || !!t.wdh;
    t.status = vorher; delete t.erledigtAm; renderDashboard();
    return erg;
  });
  const p = [];
  if (!r.kosten || !r.aufgaben) p.push(`Zeilen: ${r.kosten} Ausgaben, ${r.aufgaben} Aufgaben`);
  if (r.maxHoehe > 72) p.push(`Zeilen zu hoch (${r.maxHoehe} px)`);
  if (r.statusText) p.push('„Status/Priorität“-Beschriftungen noch da');
  if (!r.kostenFenster) p.push('Ausgabe antippen öffnet nichts');
  if (!r.aufgabeFenster) p.push('Aufgabe antippen öffnet nichts');
  if (!r.abgehakt || !r.ausListe) p.push('Abhaken auf der Startseite klappt nicht');
  return p.join(' · ');
});
await scenario('Zeitplan: Bearbeiten über den Meilenstein-Dialog behält Abschnitt und Status', async () => {
  const r = await page.evaluate(() => {
    state.meilensteine.push({ id: 9700040, name: 'Estrich', ganttId: 777, status: 'arbeit', done: false, remind: false, datum: '2026-11-01', text: '' });
    editMilestone(9700040);
    addMilestone();
    const m = state.meilensteine.find(x => x.id === 9700040);
    state.meilensteine = state.meilensteine.filter(x => x !== m);   // Testpunkt wieder weg
    return { ganttId: m.ganttId, status: m.status, remind: m.remind };
  });
  return (r.ganttId === 777 && r.status === 'arbeit' && r.remind === false) ? '' : `Felder verloren: ${JSON.stringify(r)}`;
});

// Abbrechen beim Bearbeiten -> "+ Neu" darf den alten Eintrag NICHT ueberschreiben
for (const [modal, label, prep, editFn, fill, saveFn, arr, field] of [
  ['modal-tagebuch', 'Bautagebuch', "state.tagebuch.push({ id: 9800001, datum: '2026-09-01', title: 'Alt', text: '', weather: '☀️', temp: 10, tags: [], workers: [] })", 'editDiary(9800001)', "document.getElementById('tb-title').value = 'Neu'", 'addDiary()', 'tagebuch', 'title'],
  ['modal-notiz', 'Notiz', "state.notizen.push({ id: 9800002, title: 'Alt', text: 'x', color: 'white', datum: '2026-09-01' })", 'editNotiz(9800002)', "document.getElementById('n-title').value = 'Neu'", 'addNotiz()', 'notizen', 'title'],
  ['modal-kontakt', 'Kontakt', "state.kontakte.push({ id: 9800003, name: 'Alt', gewerk: 'Elektro', tel: '', mail: '', status: 'Aktiv', notiz: '' })", 'editKontakt(9800003)', "document.getElementById('c-name').value = 'Neu'", 'addKontakt()', 'kontakte', 'name'],
  ['modal-doku', 'Doku/Leitungen', "state.dokumentation = state.dokumentation || []; state.dokumentation.push({ id: 9800005, title: 'Alt', typ: 'Elektro', raum: '', text: '', hinweis: '', datum: '2026-09-01', tags: [], fotos: [] })", 'editDoku(9800005)', "document.getElementById('dk-title').value = 'Neu'", 'addDoku()', 'dokumentation', 'title'],
  ['modal-budget-kat', 'Budgetkategorie', "state.budgetKat.push({ id: 9800006, name: 'Alt', budget: 1000, color: '#3d6ff8' })", 'editBudgetKat(9800006)', "document.getElementById('bk-name').value = 'Neu'; document.getElementById('bk-budget').value = '500'", 'addBudgetKat()', 'budgetKat', 'name'],
  ['modal-mangel', 'Mangel', "state.maengel = state.maengel || []; state.maengel.push({ id: 9800004, titel: 'Alt', gewerk: 'Elektro', prio: 'Hoch', status: 'Offen', datum: '2026-09-01', fotos: [] })", 'editMangel(9800004)', "document.getElementById('mg-titel').value = 'Neu'", 'saveMangel()', 'maengel', 'titel'],
]) {
  await scenario(`${label}: Abbrechen beim Bearbeiten → „+ Neu" legt neuen Eintrag an (überschreibt nichts)`, async () => {
    const r = await page.evaluate(async ([modal, prep, editFn, fill, saveFn, arr, field]) => {
      eval(prep); eval(editFn);
      const cancel = [...document.querySelectorAll('#' + modal + ' .modal-actions button')].find(b => /abbrechen/i.test(b.textContent));
      cancel.click();
      await new Promise(res => setTimeout(res, 300));
      openModal(modal); eval(fill); await eval(saveFn);
      await new Promise(res => setTimeout(res, 250));
      const list = state[arr] || [];
      return { alt: list.filter(x => x[field] === 'Alt').length, neu: list.filter(x => x[field] === 'Neu').length };
    }, [modal, prep, editFn, fill, saveFn, arr, field]);
    return (r.alt === 1 && r.neu === 1) ? '' : `alter Eintrag ${r.alt}×, neuer ${r.neu}× (alter wurde überschrieben)`;
  });
}
await scenario('Projekt: Abbrechen beim Bearbeiten → „+ Neues Projekt" legt ein neues Projekt an', async () => {
  const r = await page.evaluate(async () => {
    const origId = currentProjectId;
    const alt = projects.find(p => String(p.id) === String(currentProjectId)).settings.name;
    const anzahl = projects.length;
    editProject(currentProjectId);
    const cancel = [...document.querySelectorAll('#modal-new-project .modal-actions button')].find(b => /abbrechen/i.test(b.textContent));
    cancel.click();
    await new Promise(res => setTimeout(res, 300));
    openModal('modal-new-project');
    document.getElementById('np-name').value = 'Ferienhaus';
    saveProject();
    await new Promise(res => setTimeout(res, 250));
    const erg = { alt, jetzt: (projects.find(p => p.settings.name === alt) || {}).id ? alt : '(weg)', mehr: projects.length - anzahl };
    loadProject(origId, false);   // fuer die folgenden Tests zurueck ins Demo-Projekt
    return erg;
  });
  return (r.jetzt === r.alt && r.mehr === 1) ? '' : `altes Projekt „${r.alt}" → ${r.jetzt}, neue Projekte: ${r.mehr}`;
});
await scenario('Bearbeiten ohne Änderung: „nicht im Budget", Kategorie, Brutto 99,99 €, leeres Aufgaben-Datum bleiben', async () => {
  const r = await page.evaluate(async () => {
    const kat2 = state.budgetKat[1].name;
    state.kosten.push({ id: 9800010, datum: '2026-09-01', beschr: 'Schlitze selbst gestemmt', kat: kat2, mwst: 0, netto: 450, betrag: 450, status: 'Bezahlt', anbieter: '', imBudget: false, _updatedAt: 1 });
    editKosten(9800010); await saveKosten();
    const el = state.kosten.find(k => k.id === 9800010);
    state.kosten.push({ id: 9800011, datum: '2026-10-01', beschr: 'Cent-Test', kat: state.budgetKat[0].name, mwst: 20, netto: 83.33, betrag: 99.99, status: 'Bezahlt', anbieter: '', _updatedAt: 1 });
    editKosten(9800011); await saveKosten();
    state.aufgaben.push({ id: 9800012, name: 'Ohne Termin', prio: 'Mittel', status: 'Offen', datum: '', notiz: '' });
    editTask(9800012); await saveTask();
    return { kat: el.kat, kat2, imBudget: el.imBudget, betrag: state.kosten.find(k => k.id === 9800011).betrag,
             datum: state.aufgaben.find(t => t.id === 9800012).datum };
  });
  const p = [];
  if (r.kat !== r.kat2) p.push(`Kategorie wurde „${r.kat}"`);
  if (r.imBudget !== false) p.push('„nicht im Budget" ging beim Speichern verloren');
  if (Math.abs(r.betrag - 99.99) > 0.001) p.push(`Betrag wurde ${r.betrag}`);
  if (r.datum) p.push(`Aufgabe bekam das Datum ${r.datum}`);
  return p.join(' · ');
});

// ── „Bezahlt von": neue Person direkt eintragen · Scan sofort sichtbar · PDF-Belege ──
// Scan-Fenster wie nach einer erfolgreichen KI-Auswertung fuellen (im Demo-Modus ohne KI)
const SCAN_FORM = `window.__scanForm = (beschr, brutto) => {
  openModal('modal-rechnung-scan');
  document.getElementById('scan-result').style.display = 'block';
  document.getElementById('scan-confirm-btn').style.display = 'inline-flex';
  document.getElementById('scan-beschr').value = beschr;
  document.getElementById('scan-brutto').value = String(brutto);
  document.getElementById('scan-netto').value = (brutto / 1.2).toFixed(2);
  document.getElementById('scan-datum').value = '2026-10-10';
  document.getElementById('scan-anbieter').value = 'Fa. Test';
  const kat = document.getElementById('scan-kat'); if (kat && !kat.value && kat.options.length > 1) kat.value = kat.options[1].value;
};
window.__neuePerson = (selId, name) => {
  const sel = document.getElementById(selId);
  sel.value = '__neu__'; sel.dispatchEvent(new Event('change'));
  const inp = document.getElementById(selId + '-neu');
  if (!inp || sel.value !== '__neu__') return false;
  inp.value = name; return inp.style.display !== 'none';
};
window.__warte = ms => new Promise(res => setTimeout(res, ms));
// Wartet auf den App-Dialog, liest ihn aus und beantwortet ihn (true = OK, false = Abbrechen, 'extra' = dritter Knopf).
// null = es kam kein Dialog.
window.__dialog = async (antwort, ms = 1500) => {
  const m = document.getElementById('modal-app-confirm'), t0 = Date.now();
  // beim Schliessen bleibt „open" noch 190 ms stehen (Ausblenden) – das zaehlt nicht als neuer Dialog
  while (!m.classList.contains('open') || m.classList.contains('closing')) { if (Date.now() - t0 > ms) return null; await __warte(20); }
  await __warte(60);
  const ex = document.getElementById('ac-extra-btn'), ok = document.getElementById('ac-ok-btn');
  const ab = m.querySelector('[onclick="_acResolve(false)"]');
  const sichtbar = el => el.style.display !== 'none' && el.getBoundingClientRect().width > 0;
  const box = el => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
  const info = { titel: document.getElementById('ac-title').textContent, text: document.getElementById('ac-text').textContent,
    ok: ok.textContent, extra: sichtbar(ex) ? ex.textContent : '', breite: window.innerWidth,
    boxen: { ok: box(ok), ab: box(ab), ...(sichtbar(ex) ? { extra: box(ex) } : {}) } };
  (antwort === 'extra' ? ex : antwort ? ok : ab).click();
  return info;
};`;
await page.evaluate(SCAN_FORM);

await scenario('Scan: neue Person bei „Bezahlt von" eintragen → wird überall wie die anderen geführt', async () => {
  const r = await page.evaluate(async () => {
    __scanForm('Scan Oma', 240);
    if (!__neuePerson('scan-bezahlt-von', '  Oma   Erna ')) return { fehlt: true };
    await confirmRechnungScan();
    await __warte(250);
    const k = state.kosten.find(x => x.beschr === 'Scan Oma');
    const g = (state.gescannteRechnungen || []).find(x => String(x.kostenId) === String(k && k.id));
    const pe = state.zahlungspersonen.filter(p => p.name === 'Oma Erna');
    const hat = id => [...document.getElementById(id).options].some(o => o.value === 'Oma Erna');
    renderKostenaufteilung();
    return { bv: k && k.bezahltVon, anzahl: pe.length, k: hat('k-bezahlt-von'), s: hat('scan-bezahlt-von'),
             liste: document.getElementById('personen-list').textContent.includes('Oma Erna'),
             aufteilung: document.getElementById('kostenaufteilung-content').textContent.includes('Oma Erna'),
             ids: new Set([k && k.id, g && g.id, pe[0] && pe[0].id]).size };
  });
  if (r.fehlt) return 'im Scan-Fenster lässt sich keine neue Person eintragen';
  const p = [];
  if (r.bv !== 'Oma Erna') p.push(`Ausgabe „Bezahlt von" = „${r.bv}"`);
  if (r.anzahl !== 1) p.push(`Person ${r.anzahl}× angelegt`);
  if (!r.k || !r.s) p.push(`fehlt in Auswahl (Ausgabe ${r.k}, Scan ${r.s})`);
  if (!r.liste) p.push('fehlt in den Einstellungen (Zahlungspersonen)');
  if (!r.aufteilung) p.push('fehlt in der Kostenaufteilung');
  if (r.ids !== 3) p.push('Person/Ausgabe/Rechnung mit gleicher ID');
  return p.join(' · ');
});
await scenario('Ausgabe: neue Person eintragen – „kredit" landet bei „Kredit", keine Doppelten', async () => {
  const r = await page.evaluate(async () => {
    const neu = async (beschr, name) => {
      openModal('modal-kosten');
      document.getElementById('k-beschr').value = beschr;
      document.getElementById('k-betrag').value = '120';
      const ok = __neuePerson('k-bezahlt-von', name);
      await saveKosten(); await __warte(300);
      return ok ? (state.kosten.find(k => k.beschr === beschr) || {}).bezahltVon : null;
    };
    const a = await neu('Rate klein', 'kredit');
    const b = await neu('Papa 1', 'Papa Franz');
    const c = await neu('Papa 2', 'papa franz');
    const n = name => state.zahlungspersonen.filter(p => p.name.toLowerCase() === name).length;
    return { a, b, c, kredit: n('kredit'), papa: n('papa franz') };
  });
  if (r.a === null) return 'im Ausgabe-Fenster lässt sich keine neue Person eintragen';
  const p = [];
  if (r.a !== 'Kredit' || r.kredit !== 1) p.push(`„kredit" → „${r.a}", Kredit ${r.kredit}×`);
  if (r.b !== 'Papa Franz' || r.c !== 'Papa Franz' || r.papa !== 1) p.push(`Papa Franz: „${r.b}"/„${r.c}", ${r.papa}× angelegt`);
  return p.join(' · ');
});
await scenario('„Bezahlt von": Status „Ausstehend" und Abbrechen setzen das Feld zurück, nichts bleibt ausgegraut', async () => {
  const r = await page.evaluate(async () => {
    const out = {};
    const sel = document.getElementById('k-bezahlt-von'), inp = document.getElementById('k-bezahlt-von-neu');
    if (!inp) return { fehlt: true };
    // Ausstehend: Feld gesperrt/leer, keine Person angelegt
    openModal('modal-kosten');
    document.getElementById('k-beschr').value = 'Noch offen';
    document.getElementById('k-betrag').value = '50';
    __neuePerson('k-bezahlt-von', 'Niemand');
    const st = document.getElementById('k-status'); st.value = 'Ausstehend'; st.dispatchEvent(new Event('change'));
    out.ausstehendVersteckt = inp.style.display === 'none' && sel.value === '';
    await saveKosten(); await __warte(300);
    out.bv = (state.kosten.find(k => k.beschr === 'Noch offen') || {}).bezahltVon;
    out.niemand = state.zahlungspersonen.some(p => p.name === 'Niemand');
    // danach eine bezahlte Ausgabe bearbeiten: Feld darf nicht ausgegraut sein
    const bezahlt = state.kosten.find(k => k.status === 'Bezahlt');
    editKosten(bezahlt.id);
    out.gesperrt = sel.disabled;
    document.querySelector('#modal-kosten .modal-actions .btn-ghost').click(); await __warte(300);
    // Abbrechen mit offenem Namensfeld (Ausgabe + Scan)
    for (const [modal, id] of [['modal-kosten', 'k-bezahlt-von'], ['modal-rechnung-scan', 'scan-bezahlt-von']]) {
      if (modal === 'modal-rechnung-scan') __scanForm('Abbruch', 10); else openModal(modal);
      __neuePerson(id, 'Abbruch');
      [...document.querySelectorAll('#' + modal + ' .modal-actions button')].find(b => /abbrechen/i.test(b.textContent)).click();
      await __warte(300);
      openModal(modal);
      const i = document.getElementById(id + '-neu');
      out[id] = i.style.display === 'none' && i.value === '' && document.getElementById(id).value === '';
      [...document.querySelectorAll('#' + modal + ' .modal-actions button')].find(b => /abbrechen/i.test(b.textContent)).click();
      await __warte(300);
    }
    return out;
  });
  if (r.fehlt) return 'kein Feld für eine neue Person';
  const p = [];
  if (!r.ausstehendVersteckt) p.push('bei „Ausstehend" bleibt das Namensfeld offen');
  if (r.bv !== '' || r.niemand) p.push(`„Ausstehend" speicherte „Bezahlt von" = „${r.bv}"${r.niemand ? ' und legte die Person an' : ''}`);
  if (r.gesperrt) p.push('„Bezahlt von" nach einer ausstehenden Ausgabe beim Bearbeiten ausgegraut');
  if (!r['k-bezahlt-von']) p.push('Ausgabe-Fenster: nach Abbrechen steht das Namensfeld noch');
  if (!r['scan-bezahlt-von']) p.push('Scan-Fenster: nach Abbrechen steht das Namensfeld noch');
  return p.join(' · ');
});
await scenario('Bearbeiten: „Bezahlt von" mit Namen außerhalb der Liste bleibt erhalten', async () => {
  const r = await page.evaluate(async () => {
    state.kosten.push({ id: 9820001, datum: '2026-10-02', beschr: 'Sepp zahlt', kat: state.budgetKat[0].name, mwst: 20, netto: 100, betrag: 120,
      status: 'Bezahlt', bezahltVon: 'Onkel Sepp', anbieter: '', _updatedAt: 1 });
    editKosten(9820001);
    const angezeigt = document.getElementById('k-bezahlt-von').value;
    await saveKosten(); await __warte(300);
    return { angezeigt, gespeichert: state.kosten.find(k => k.id === 9820001).bezahltVon };
  });
  return (r.angezeigt === 'Onkel Sepp' && r.gespeichert === 'Onkel Sepp') ? '' : `angezeigt „${r.angezeigt}", gespeichert „${r.gespeichert}"`;
});
await scenario('Scan einbuchen: Rechnungen-Liste und Startseite zeigen den Betrag sofort', async () => {
  const r = await page.evaluate(async () => {
    showPage('rechnungen');
    __scanForm('Sofort in Liste', 360);
    await confirmRechnungScan();
    const liste = document.getElementById('gr-table').textContent.includes('Sofort in Liste');
    showPage('dashboard');
    const vorher = document.getElementById('d-spent').textContent;
    __scanForm('Sofort Startseite', 1000);
    await confirmRechnungScan();
    return { liste, vorher, nachher: document.getElementById('d-spent').textContent,
             neueste: document.getElementById('dash-recent-costs').textContent.includes('Sofort Startseite') };
  });
  const p = [];
  if (!r.liste) p.push('Rechnungen-Liste zeigt die neue Rechnung erst nach Seitenwechsel');
  if (r.vorher === r.nachher) p.push(`Startseite „Ausgegeben" bleibt bei ${r.vorher}`);
  if (!r.neueste) p.push('Startseite „Letzte Ausgaben" ohne die neue Rechnung');
  return p.join(' · ');
});
// ── Doppelte Rechnung: gleicher Betrag schon eingebucht → Rueckfrage (nur beim Anlegen) ──
await scenario('Doppelte Rechnung (Scan): Rückfrage zeigt den vorhandenen Eintrag · Abbrechen bucht nichts · „Trotzdem speichern" bucht', async () => {
  const r = await page.evaluate(async () => {
    const altConfirm = window.showConfirm;
    __doppeltAuto = false; window.showConfirm = window.__echtesConfirm;   // echte Rueckfrage, nicht automatisch beantworten
    try {
      state.kosten.push({ id: 9830001, datum: '2026-10-15', beschr: 'Tragwerksplanung Neubau', kat: state.budgetKat[0].name, mwst: 20,
        netto: 22734.23, betrag: 27281.08, status: 'Bezahlt', anbieter: 'CES Statik', _updatedAt: Date.now() });
      const n0 = state.kosten.length;
      __scanForm('Tragwerk nochmal gescannt', 27281.08);
      let lauf = confirmRechnungScan();
      const d1 = await __dialog(false); await lauf; await __warte(150);
      const nachAbbruch = state.kosten.length - n0;
      const offen = document.getElementById('modal-rechnung-scan').classList.contains('open');
      const wert = document.getElementById('scan-brutto').value;
      lauf = confirmRechnungScan();
      const d2 = await __dialog(true); await lauf; await __warte(200);
      const nachOk = state.kosten.length - n0;
      __scanForm('Anderer Betrag', 27281.09);                // ein Cent mehr: keine Rueckfrage
      lauf = confirmRechnungScan();
      const d3 = await __dialog(true, 400); await lauf; await __warte(150);
      return { d1, d2: !!d2, d3: !!d3, nachAbbruch, offen, wert, nachOk, anders: state.kosten.some(k => k.beschr === 'Anderer Betrag') };
    } finally { __doppeltAuto = true; window.showConfirm = altConfirm; closeModal('modal-app-confirm'); }
  });
  const p = [];
  if (!r.d1) return 'keine Rückfrage, obwohl es den Betrag schon gibt';
  if (!r.d1.titel.includes('Rechnung schon')) p.push(`Titel „${r.d1.titel}"`);
  if (!r.d1.text.replace(/[^\d,]/g, '').includes('27281,08')) p.push('Rückfrage nennt den Betrag nicht');
  for (const t of ['CES Statik', 'Tragwerksplanung Neubau', '15.10.2026'])
    if (!r.d1.text.includes(t)) p.push(`Rückfrage nennt „${t}" nicht`);
  if (r.d1.ok !== 'Trotzdem speichern') p.push(`Knopf heißt „${r.d1.ok}"`);
  if (r.d1.extra) p.push(`dritter Knopf „${r.d1.extra}" außerhalb der Angebote sichtbar`);
  if (r.nachAbbruch !== 0) p.push(`Abbrechen hat ${r.nachAbbruch} Ausgabe(n) gebucht`);
  if (!r.offen || r.wert !== '27281.08') p.push('nach Abbrechen ist das Scan-Fenster zu oder geleert');
  if (!r.d2 || r.nachOk !== 1) p.push(`„Trotzdem speichern" ergab ${r.nachOk} neue Ausgabe(n)`);
  if (r.d3 || !r.anders) p.push('anderer Betrag: Rückfrage erschien bzw. nicht gebucht');
  return p.join(' · ');
});
await scenario('Doppelte Rechnung (Ausgabe von Hand): Rückfrage beim Anlegen, nicht beim Bearbeiten', async () => {
  const r = await page.evaluate(async () => {
    const altConfirm = window.showConfirm;
    __doppeltAuto = false; window.showConfirm = window.__echtesConfirm;   // echte Rueckfrage, nicht automatisch beantworten
    try {
      const n0 = state.kosten.length;
      openModal('modal-kosten');
      document.getElementById('k-beschr').value = 'Statiker von Hand';
      document.getElementById('k-betrag').value = '27281.08';
      let lauf = saveKosten();
      const d1 = await __dialog(false); await lauf; await __warte(150);
      const nachAbbruch = state.kosten.length - n0;
      const offen = document.getElementById('modal-kosten').classList.contains('open');
      const beschr = document.getElementById('k-beschr').value;
      closeModal('modal-kosten');
      // Bearbeiten einer Ausgabe, deren Betrag es mehrfach gibt: keine Rueckfrage
      editKosten(9830001);
      lauf = saveKosten();
      const d2 = await __dialog(true, 400); await lauf; await __warte(200);
      return { d1: !!d1, extra: d1 && d1.extra, nachAbbruch, offen, beschr, d2: !!d2, nachEdit: state.kosten.length - n0,
               zu: !document.getElementById('modal-kosten').classList.contains('open') };
    } finally { __doppeltAuto = true; window.showConfirm = altConfirm; closeModal('modal-app-confirm'); closeModal('modal-kosten'); }
  });
  const p = [];
  if (!r.d1) p.push('keine Rückfrage beim Anlegen');
  if (r.extra) p.push('Angebots-Knopf bei normaler Ausgabe sichtbar');
  if (r.nachAbbruch !== 0) p.push(`Abbrechen hat ${r.nachAbbruch} Ausgabe(n) gebucht`);
  if (!r.offen || r.beschr !== 'Statiker von Hand') p.push('nach Abbrechen sind die Eingaben weg');
  if (r.d2) p.push('Rückfrage beim Bearbeiten');
  if (r.nachEdit !== 0 || !r.zu) p.push('Bearbeiten wurde nicht normal gespeichert');
  return p.join(' · ');
});
await scenario('Angebot umwandeln, Rechnung schon da: „Nur Angebot abschließen" hakt ab ohne doppelt zu buchen · „Trotzdem speichern" bucht', async () => {
  const r = await page.evaluate(async () => {
    const altConfirm = window.showConfirm;
    __doppeltAuto = false; window.showConfirm = window.__echtesConfirm;   // echte Rueckfrage, nicht automatisch beantworten
    try {
      const ang = (id, beschr) => ({ id, _updatedAt: 1, beschr, anbieter: 'Dr. Statik', kat: state.budgetKat[0].name,
        datum: '2026-06-13', gueltig: '', betrag: 27281.08, status: 'Ausstehend', notiz: '' });
      showPage('angebote');
      state.angebote = (state.angebote || []).concat(ang(9830010, 'Angebot Tragwerk A'), ang(9830011, 'Angebot Tragwerk B'));
      renderAngebote();
      const n0 = state.kosten.length, summe0 = state.kosten.reduce((s, k) => s + (k.betrag || 0), 0);
      const umwandeln = async (id, antwort) => {
        editAngebot(id);
        document.getElementById('ang-to-rechnung-btn').click(); await __warte(80);
        const lauf = saveKosten();
        const d = await __dialog(antwort); await lauf; await __warte(250);
        return d;
      };
      // 1) Abbrechen: nichts passiert, Angebot bleibt offen
      const dAb = await umwandeln(9830010, false);
      const nachAb = { neu: state.kosten.length - n0, status: state.angebote.find(a => a.id === 9830010).status,
                       offen: document.getElementById('modal-kosten').classList.contains('open') };
      closeModal('modal-kosten');
      // 2) Nur Angebot abschliessen
      const dEx = await umwandeln(9830010, 'extra');
      const a1 = state.angebote.find(a => a.id === 9830010);
      const nachEx = { neu: state.kosten.length - n0, status: a1.status, konv: a1.konvertiert === true, pend: _pendingAngebotId,
                       zu: !document.getElementById('modal-kosten').classList.contains('open'),
                       leer: document.getElementById('k-betrag').value === '',
                       summe: Math.abs(state.kosten.reduce((s, k) => s + (k.betrag || 0), 0) - summe0) < 0.001,
                       liste: document.getElementById('angebot-table').textContent.includes('Umgewandelt') };
      // 3) Trotzdem speichern
      const dOk = await umwandeln(9830011, true);
      const a2 = state.angebote.find(a => a.id === 9830011);
      const nachOk = { neu: state.kosten.length - n0, status: a2.status, da: state.kosten.some(k => k.beschr === 'Angebot Tragwerk B') };
      return { dAb, dEx, dOk: !!dOk, nachAb, nachEx, nachOk };
    } finally { __doppeltAuto = true; window.showConfirm = altConfirm; closeModal('modal-app-confirm'); closeModal('modal-kosten'); }
  });
  const p = [];
  if (!r.dEx) return 'keine Rückfrage beim Umwandeln, obwohl die Rechnung schon eingebucht ist';
  if (r.dEx.extra !== 'Nur Angebot abschließen') p.push(`dritter Knopf: „${r.dEx.extra}"`);
  // Handy 390 px: alle drei Knoepfe im Bild, der dritte steht ueber den beiden anderen
  const b = r.dEx.boxen;
  if (!b.extra || [b.extra, b.ok, b.ab].some(x => x.l < 0 || x.r > r.dEx.breite + 0.5)) p.push('Knöpfe ragen aus dem Bild');
  else if (b.extra.b > Math.min(b.ok.t, b.ab.t) + 0.5) p.push('dritter Knopf überlappt die anderen');
  if (r.nachAb.neu !== 0 || r.nachAb.status !== 'Ausstehend' || !r.nachAb.offen) p.push(`Abbrechen: ${JSON.stringify(r.nachAb)}`);
  const e = r.nachEx;
  if (e.neu !== 0 || !e.summe) p.push(`„Nur Angebot abschließen" hat ${e.neu} Ausgabe(n) gebucht`);
  if (e.status !== 'Umgewandelt' || !e.konv) p.push(`Angebot danach „${e.status}"`);
  if (e.pend || !e.zu || !e.leer) p.push('Ausgabe-Fenster nicht sauber geschlossen/geleert');
  if (!e.liste) p.push('Angebots-Liste zeigt „Umgewandelt" nicht');
  if (!r.dOk || r.nachOk.neu !== 1 || r.nachOk.status !== 'Umgewandelt' || !r.nachOk.da) p.push(`„Trotzdem speichern": ${JSON.stringify(r.nachOk)}`);
  return p.join(' · ');
});
await scenario('PDF-Beleg: wird nicht als kaputtes Bild gezeigt und öffnet als PDF', async () => {
  const r = await page.evaluate(async () => {
    const pdf = 'data:application/pdf;base64,JVBERi0xLjQK';
    state.kosten.push({ id: 9820002, datum: '2026-10-03', beschr: 'PDF Beleg', kat: state.budgetKat[0].name, mwst: 20, netto: 100, betrag: 120,
      status: 'Bezahlt', anbieter: '', aiScanned: true, scanData: pdf, _updatedAt: 1 });
    state.gescannteRechnungen.push({ id: 9820003, kostenId: 9820002, datum: '2026-10-03', beschr: 'PDF Beleg', anbieter: '', kat: state.budgetKat[0].name,
      mwst: 20, netto: 100, brutto: 120, status: 'Bezahlt', scanData: pdf, gescannt: '2026-10-03' });
    renderKosten(); renderGescannteRechnungen();
    const kaputt = [...document.querySelectorAll('img')].filter(i => (i.getAttribute('src') || '').startsWith('data:application/pdf')).length;
    let geoeffnet = '';
    const orig = window.open; window.open = u => { geoeffnet = String(u); return null; };
    document.getElementById('lightbox').classList.remove('open');
    try { openKostenBeleg(9820002); } finally { window.open = orig; }
    const lightbox = document.getElementById('lightbox').classList.contains('open');
    document.getElementById('lightbox').classList.remove('open');
    // gescannte PDF-Rechnung (Demo, ohne Upload) behaelt ihren Typ
    __scanForm('Scan PDF', 120);
    scanImageBase64 = 'JVBERi0xLjQK'; scanMediaType = 'application/pdf';
    await confirmRechnungScan();
    const neu = state.kosten.find(k => k.beschr === 'Scan PDF');
    return { kaputt, geoeffnet, lightbox, typ: ((neu && neu.scanData) || '').slice(0, 20) };
  });
  const p = [];
  if (r.kaputt) p.push(`${r.kaputt}× PDF als Bild eingebunden`);
  if (!r.geoeffnet || r.lightbox) p.push('PDF öffnet in der Bild-Ansicht statt als PDF');
  if (r.typ !== 'data:application/pdf') p.push(`gescanntes PDF gespeichert als „${r.typ}…"`);
  return p.join(' · ');
});
await scenario('Englisch: „Neue Person" und Namensfeld sind übersetzt', async () => {
  const r = await page.evaluate(async () => {
    setLang('en', false);
    openModal('modal-kosten'); await __warte(50);
    const opt = [...document.getElementById('k-bezahlt-von').options].find(o => o.value === '__neu__');
    const out = { opt: opt && opt.textContent, ph: (document.getElementById('k-bezahlt-von-neu') || {}).placeholder };
    document.querySelector('#modal-kosten .modal-actions .btn-ghost').click(); await __warte(300);
    setLang('de', false);
    const opt2 = [...document.getElementById('k-bezahlt-von').options].find(o => o.value === '__neu__');
    out.de = opt2 && opt2.textContent;
    return out;
  });
  const p = [];
  if (r.opt !== '➕ New person…') p.push(`Option „${r.opt}"`);
  if (r.ph !== 'Name of the new person') p.push(`Platzhalter „${r.ph}"`);
  if (r.de !== '➕ Neue Person…') p.push(`zurück auf Deutsch: „${r.de}"`);
  return p.join(' · ');
});

// ── ☰ bei offenem Fenster · Bautagebuch-Buch · PDF teilen ──
await scenario('☰ bei offenem Fenster: schließt es (mit Rückfrage, wenn etwas eingetippt wurde)', async () => {
  const p = [];
  await page.evaluate(() => { window.showConfirm = window.__echtesConfirm; closeMobileSidebar(); showPage('kosten'); openModal('modal-kosten'); });
  await page.fill('#k-beschr', 'Getippt und verworfen');
  // Im Demo-Modus lag das Banner ueber ☰ (Demo-Besucher kamen am Handy nicht ins Menue)
  try { await page.click('#mobile-topbar button', { timeout: 3000 }); }
  catch (e) { return '☰ ist verdeckt und lässt sich nicht antippen'; }
  await page.waitForTimeout(350);
  let r = await page.evaluate(() => ({ frage: document.getElementById('modal-app-confirm').classList.contains('open'),
    menue: document.querySelector('.sidebar').classList.contains('mobile-open') }));
  if (!r.frage) p.push('keine Rückfrage trotz Eingabe');
  if (r.menue) p.push('Menü öffnete sich trotz offener Rückfrage');
  if (r.frage) {
    await page.click('#modal-app-confirm .modal-actions .btn-ghost');   // "Abbrechen" in der Rueckfrage
    await page.waitForTimeout(350);
    r = await page.evaluate(() => ({ fenster: document.getElementById('modal-kosten').classList.contains('open'),
      wert: document.getElementById('k-beschr').value, menue: document.querySelector('.sidebar').classList.contains('mobile-open') }));
    if (!r.fenster || r.wert !== 'Getippt und verworfen' || r.menue) p.push('„Abbrechen" in der Rückfrage: Fenster/Eingabe nicht erhalten');
    await page.click('#mobile-topbar button');
    await page.waitForTimeout(350);
    await page.click('#ac-ok-btn');   // "Verwerfen"
    await page.waitForTimeout(400);
    r = await page.evaluate(() => ({ fenster: document.getElementById('modal-kosten').classList.contains('open'),
      menue: document.querySelector('.sidebar').classList.contains('mobile-open'),
      gespeichert: state.kosten.some(k => k.beschr === 'Getippt und verworfen') }));
    if (r.fenster) p.push('nach „Verwerfen" bleibt das Fenster offen');
    if (!r.menue) p.push('nach „Verwerfen" öffnet sich das Menü nicht');
    if (r.gespeichert) p.push('verworfene Eingabe wurde gespeichert');
  }
  // ohne Eingabe: sofort schliessen
  await page.evaluate(() => { closeMobileSidebar(); openModal('modal-kosten'); });
  await page.waitForTimeout(100);
  await page.click('#mobile-topbar button');
  await page.waitForTimeout(350);
  r = await page.evaluate(() => ({ frage: document.getElementById('modal-app-confirm').classList.contains('open'),
    fenster: document.getElementById('modal-kosten').classList.contains('open'), menue: document.querySelector('.sidebar').classList.contains('mobile-open') }));
  if (r.frage || r.fenster || !r.menue) p.push(`ohne Eingabe: Rückfrage ${r.frage}, Fenster offen ${r.fenster}, Menü ${r.menue}`);
  await page.evaluate(() => closeMobileSidebar());
  return p.join(' · ');
});

const BUCH_STAND = `window.__buchStand = (bild) => {
  window.__buchBak = { tb: state.tagebuch, f: state.fotos, a: state.fotoAlben, h: state.helfereinsaetze };
  state.tagebuch = [
    { id: 1, datum: '2026-03-14', title: 'Bodenplatte 🎉', text: 'Beton gegossen, alles trocken geblieben.', weather: '☀️ Sonnig', temp: 12,
      workers: [{ name: 'Papa', hours: 8 }, { name: 'onkel sepp', hours: 4 }] },
    { id: 2, datum: '2026-03-02', datumBis: '2026-03-04', title: 'Aushub', text: '', workers: [] },
    { id: 3, datum: '2026-05-01', title: 'Dachstuhl', text: 'Zimmerer war da.', workers: [{ name: 'Papa', hours: 2 }] },
  ];
  state.fotoAlben = [{ id: 50, title: 'Garten', datum: '2026-04-10' }];
  state.fotos = [
    { id: 11, datum: '2026-03-03', url: bild('#8899aa', 800, 600), title: 'IMG_1234' },
    { id: 12, datum: '2026-03-14', url: bild('#aa8866', 600, 800), title: 'Platte fertig' },
    { id: 15, datum: '2026-03-14', url: bild('#66aa88', 800, 600), title: '' },
    { id: 13, albumId: 50, url: bild('#88aa66', 800, 600), title: 'Rasen' },
    { id: 14, datum: '2025-12-01', url: bild('#aa6688', 800, 600), title: 'Grundstück' },
  ];
  state.helfereinsaetze = [{ id: 70, datum: '2026-03-14', zugewiesen: ['Onkel Sepp', 'Tante Mia'] }];
};
window.__buchZurueck = () => { const b = window.__buchBak; state.tagebuch = b.tb; state.fotos = b.f; state.fotoAlben = b.a; state.helfereinsaetze = b.h; };
window.__bild = (farbe, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = farbe; g.fillRect(0, 0, w, h); return c.toDataURL('image/jpeg', 0.8); };`;
await page.evaluate(BUCH_STAND);

await scenario('Buch: Inhalte stimmen (Reihenfolge, Fotos je Tag, Namen ohne Stunden, Zeitraum)', async () => {
  const r = await page.evaluate(() => {
    if (typeof _baubuchDaten !== 'function') return { fehlt: true };
    __buchStand(__bild);
    try {
      const d = _baubuchDaten({});
      const d2 = _baubuchDaten({ von: '2026-03-10', bis: '2026-04-30' });
      const maerz = d.kapitel.find(k => k.monat === '2026-03');
      return {
        monate: d.kapitel.map(k => k.monat), maerz: maerz ? maerz.eintraege.map(e => e.titel) : [],
        aushubFotos: (maerz?.eintraege.find(e => e.titel === 'Aushub')?.fotos || []).map(f => f.id + ':' + f.titel),
        plattenFotos: (maerz?.eintraege.find(e => /Bodenplatte/.test(e.titel))?.fotos || []).length,
        namen: maerz?.eintraege.find(e => /Bodenplatte/.test(e.titel))?.namen || [],
        wetter: maerz?.eintraege.find(e => /Bodenplatte/.test(e.titel))?.wetter,
        april: (d.kapitel.find(k => k.monat === '2026-04')?.eintraege || []).map(e => e.typ + ':' + e.titel + ':' + e.fotos.length),
        alleNamen: d.namen, stunden: /hours|\b\d+\s?h\b/.test(JSON.stringify(d)),
        zeitraum: d2.kapitel.map(k => k.monat + '=' + k.eintraege.map(e => e.titel).join('+')),
        anzahl: d.anzahl, titelbild: !!d.titelbild,
      };
    } finally { __buchZurueck(); }
  });
  if (r.fehlt) return 'Buch-Funktion fehlt';
  const p = [];
  if (r.monate.join() !== '2025-12,2026-03,2026-04,2026-05') p.push('Kapitel: ' + r.monate.join(', '));
  if (r.maerz.join('|') !== 'Aushub|Bodenplatte 🎉') p.push('März-Reihenfolge: ' + r.maerz.join(' | '));
  if (r.aushubFotos.join() !== '11:') p.push('Foto im Datumsbereich falsch zugeordnet/Dateiname als Titel: ' + r.aushubFotos.join());
  if (r.plattenFotos !== 2) p.push(`Bodenplatte hat ${r.plattenFotos} Fotos`);
  if (r.namen.join() !== 'Papa,onkel sepp,Tante Mia') p.push('Namen: ' + r.namen.join(', '));
  if (r.wetter !== 'Sonnig, 12 °C') p.push('Wetter: ' + r.wetter);
  if (r.april.join() !== 'bilder:Garten:1') p.push('Fotos ohne Eintrag: ' + r.april.join());
  if (r.stunden) p.push('Stunden stehen im Buch');
  if (r.zeitraum.join(' ; ') !== '2026-03=Bodenplatte 🎉 ; 2026-04=Garten') p.push('Zeitraum-Filter: ' + r.zeitraum.join(' ; '));
  if (r.anzahl.fotos !== 5 || r.anzahl.tage !== 3 || !r.titelbild) p.push('Überblick: ' + JSON.stringify(r.anzahl));
  return p.join(' · ');
});
await scenario('Buch: Fotobuch- und A4-PDF werden erstellt (richtige Größe, Text ohne Emojis)', async () => {
  if (!JSPDF) return '';   // jsPDF nicht installiert – uebersprungen
  const r = await page.evaluate(async () => {
    if (typeof _baubuchPDF !== 'function') return { fehlt: true };
    for (let i = 0; i < 50 && !window.jspdf; i++) await new Promise(res => setTimeout(res, 100));
    if (!window.jspdf) return { keinPdf: true };
    __buchStand(__bild);
    try {
      const d = _baubuchDaten({ titel: 'Haus Müller' });
      const fb = await _baubuchPDF(d, { format: 'fotobuch', komprimieren: false });
      const a4 = await _baubuchPDF(d, { format: 'a4', komprimieren: false });
      const roh = fb.doc.output();
      const g = x => [Math.round(x.doc.internal.pageSize.getWidth()), Math.round(x.doc.internal.pageSize.getHeight())].join('x');
      return { fb: g(fb), a4: g(a4), seitenFb: fb.seiten, seitenA4: a4.seiten, fehler: fb.fehler + a4.fehler,
        titel: roh.includes('(Bodenplatte)') || roh.includes('Bodenplatte'), dach: roh.includes('Dachstuhl'),
        namen: roh.includes('Tante Mia'), stunden: /\(8h\)|8 h\b/.test(roh), bilder: (roh.match(/\/Subtype \/Image/g) || []).length,
        emoji: /[\u{1F300}-\u{1FAFF}☀-➿]/u.test(roh) };
    } finally { __buchZurueck(); }
  });
  if (r.fehlt) return 'Buch-PDF-Funktion fehlt';
  if (r.keinPdf) return 'jsPDF wurde nicht geladen';
  const p = [];
  if (r.fb !== '216x216') p.push('Fotobuch-Größe ' + r.fb);
  if (r.a4 !== '210x297') p.push('A4-Größe ' + r.a4);
  if (r.seitenFb % 2 || r.seitenA4 % 2) p.push(`ungerade Seitenzahl (${r.seitenFb}/${r.seitenA4})`);
  if (r.fehler) p.push(`${r.fehler} Fotos nicht geladen`);
  if (!r.titel || !r.dach || !r.namen) p.push('Text fehlt im PDF');
  if (r.stunden) p.push('Stunden im PDF');
  if (r.bilder < 6) p.push(`nur ${r.bilder} Bilder im PDF`);
  if (r.emoji) p.push('Emojis im PDF (Zeichensalat)');
  return p.join(' · ');
});
await scenario('PDF ausgeben: iPhone-App teilt über das Teilen-Menü, sonst Download', async () => {
  if (!JSPDF) return '';
  const r = await page.evaluate(async () => {
    if (typeof _pdfAusgeben !== 'function') return { fehlt: true };
    for (let i = 0; i < 50 && !window.jspdf; i++) await new Promise(res => setTimeout(res, 100));
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF(); doc.text('Hallo', 10, 10);
    const aufrufe = [];
    const altCap = window.Capacitor;
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      Filesystem: { writeFile: async o => { aufrufe.push('write:' + o.path + ':' + o.directory + ':' + o.data.slice(0, 7)); return { uri: 'file:///cache/' + o.path }; },
                    appendFile: async () => { aufrufe.push('append'); } },
      Share: { share: async o => { aufrufe.push('share:' + o.url); } } } };
    let ok1;
    try { ok1 = await _pdfAusgeben(doc, 'Test.pdf', 'Test'); } finally { window.Capacitor = altCap; }
    let gespeichert = '';
    doc.save = n => { gespeichert = n; };
    const ok2 = await _pdfAusgeben(doc, 'Download.pdf', 'Download');
    return { ok1, aufrufe, ok2, gespeichert };
  });
  if (r.fehlt) return 'Teilen-Funktion fehlt';
  const p = [];
  if (!r.ok1 || r.aufrufe[0] !== 'write:Test.pdf:CACHE:JVBERi0' || r.aufrufe[r.aufrufe.length - 1] !== 'share:file:///cache/Test.pdf') p.push('App: ' + r.aufrufe.join(' → '));
  if (!r.ok2 || r.gespeichert !== 'Download.pdf') p.push('Browser: kein Download');
  return p.join(' · ');
});
await scenario('Englisch: Buch-Fenster übersetzt', async () => {
  const r = await page.evaluate(async () => {
    setLang('en', false);
    openModal('modal-baubuch'); await __warte(60);
    const out = { h: document.querySelector('#modal-baubuch h3').textContent.trim(),
      opt: [...document.getElementById('bb-format').options].map(o => o.textContent.trim() + '=' + o.value).join('|') };
    closeModal('modal-baubuch'); await __warte(300);
    setLang('de', false);
    return out;
  });
  const p = [];
  if (r.h !== '📖 Create book') p.push('Titel „' + r.h + '"');
  if (r.opt !== 'Photo book (21 × 21 cm, with bleed)=fotobuch|A4 for printing=a4') p.push('Format: ' + r.opt);
  return p.join(' · ');
});

await scenario('iPad/Handy quer: offenes Fenster liegt über der Seitenleiste (kein Seitenwechsel darunter)', async () => {
  await page.setViewportSize({ width: 820, height: 1180 });
  try {
    await page.waitForTimeout(150);
    const r = await page.evaluate(async () => {
      openModal('modal-kosten'); await __warte(250);
      const nav = [...document.querySelectorAll('.sidebar .nav-item')].find(n => n.offsetParent && n.getBoundingClientRect().width > 0);
      if (!nav) return { keinNav: true };
      const b = nav.getBoundingClientRect();
      const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      const getroffen = el && el.closest('.nav-item') ? 'Menüpunkt' : (el && el.closest('.modal-overlay') ? 'Fenster' : (el && el.tagName));
      closeModal('modal-kosten'); await __warte(250);
      return { getroffen };
    });
    if (r.keinNav) return 'keine Seitenleiste sichtbar (Test-Annahme)';
    return r.getroffen === 'Fenster' ? '' : `Tippen auf die Seitenleiste trifft „${r.getroffen}" – Fenster bliebe über der neuen Seite`;
  } finally { await page.setViewportSize({ width: 390, height: 844 }); }
});
await scenario('iPhone-Fotoauswahl im Fenster zählt als Eingabe (☰ fragt vor dem Verwerfen)', async () => {
  const r = await page.evaluate(async () => {
    const alt = _nativePickImageFiles;
    _nativePickImageFiles = async () => [new File([new Uint8Array([255, 216, 255])], 'mangel.jpg', { type: 'image/jpeg' })];
    try {
      openModal('modal-mangel'); await __warte(50);
      let erhalten = 0;
      await pickPhotosOrFile('mg-photo-input', inp => { erhalten = inp.files.length; });
      return { erhalten, dirty: !!document.getElementById('modal-mangel')._dirty };
    } finally { _nativePickImageFiles = alt; closeModal('modal-mangel'); await __warte(250); }
  });
  return r.dirty ? '' : `Foto übernommen (${r.erhalten}), aber nicht als Eingabe gemerkt – ☰ würde es ohne Rückfrage verwerfen`;
});
await scenario('Buch: langer Text über Seitenumbruch, viele Namen, Sonderzeichen, Dateiname', async () => {
  if (!JSPDF) return '';
  const r = await page.evaluate(async () => {
    for (let i = 0; i < 50 && !window.jspdf; i++) await new Promise(res => setTimeout(res, 100));
    if (!window.jspdf || typeof _baubuchPDF !== 'function') return { fehlt: true };
    const lang = Array.from({ length: 700 }, (_, i) => `Satz${i} wurde betoniert.`).join(" ");
    const namen = Array.from({ length: 43 }, (_, i) => 'Helfer' + String(i).padStart(2, '0'));
    const bak = { tb: state.tagebuch, f: state.fotos, a: state.fotoAlben, h: state.helfereinsaetze };
    state.tagebuch = [{ id: 1, datum: '2026-06-01', title: 'Kurzer Tag', text: 'Kurz.', workers: [] },
                      { id: 2, datum: '2026-06-02', title: 'Langer Tag', text: lang, workers: [{ name: 'Željko Šimić', hours: 3 }, { name: 'Kovačević', hours: 2 }] },
                      { id: 3, datum: '2026-06-03', title: 'Viele Helfer', text: '', workers: namen.map(n => ({ name: n, hours: 1 })) }];
    state.fotos = []; state.fotoAlben = []; state.helfereinsaetze = [];
    try {
      const erg = await _baubuchPDF(_baubuchDaten({ titel: 'Test' }), { format: 'fotobuch', komprimieren: false });
      const roh = erg.doc.output();
      const groessen = [...roh.matchAll(/BT\s*\/F\d+ ([\d.]+) Tf((?:(?!\bET\b)[\s\S])*?)\(([^)]*Satz\d+[^)]*)\) Tj/g)].map(m => m[1]);   // je Textblock
      return { groessen: [...new Set(groessen)], anzahlSatz: groessen.length,
        // jeder Name steht im Tag („Mit dabei") UND auf der Dankesseite
        fehlendeNamen: namen.filter(n => roh.split('(' + n).length - 1 + roh.split(' ' + n).length - 1 < 2).length,
        kovacevic: roh.includes('Kovacevic'), utf16: /FEFF|\\376\\377/.test(roh),
        datei: _pdfDateiname('Rechnungen-Ausgaben_' + 'Einfamilienhaus Musterhausen Zubau und Sanierung Familie Huber und noch mehr') };
    } finally { state.tagebuch = bak.tb; state.fotos = bak.f; state.fotoAlben = bak.a; state.helfereinsaetze = bak.h; }
  });
  if (r.fehlt) return 'Buch-Funktion fehlt';
  const p = [];
  if (r.groessen.length !== 1 || r.groessen[0] !== '10.5') p.push('Text nach Seitenumbruch in anderer Schrift: ' + r.groessen.join('/'));
  if (r.anzahlSatz < 10) p.push('Test-Annahme: zu wenig Textzeilen gefunden');
  if (r.fehlendeNamen) p.push(`${r.fehlendeNamen} Namen fehlen auf der Dankesseite`);
  if (!r.kovacevic) p.push('Sonderzeichen-Namen verstümmelt');
  if (r.utf16) p.push('Text als UTF-16-Zeichensalat');
  if (!/\.pdf$/.test(r.datei)) p.push('Dateiname ohne .pdf: ' + r.datei);
  return p.join(' · ');
});
await scenario('PDF teilen scheitert in der App → ehrliche Meldung statt „gespeichert"', async () => {
  if (!JSPDF) return '';
  const r = await page.evaluate(async () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF(); doc.text('x', 10, 10);
    let gespeichert = false; doc.save = () => { gespeichert = true; };
    const altCap = window.Capacitor;
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      Filesystem: { writeFile: async o => ({ uri: 'file:///c/' + o.path }), appendFile: async () => {} },
      Share: { share: async () => { throw new Error('Error sharing item'); } } } };
    try { return { ok: await _pdfAusgeben(doc, 'X.pdf', 'X'), gespeichert }; }
    finally { window.Capacitor = altCap; }
  });
  const p = [];
  if (r.ok) p.push('meldet Erfolg');
  if (r.gespeichert) p.push('versucht Download, der in der App nicht funktioniert');
  return p.join(' · ');
});

await scenario('Tippen neben ein Fenster mit Eingaben: erst Rückfrage, dann schließen', async () => {
  await page.evaluate(() => { window.showConfirm = window.__echtesConfirm; openModal('modal-notiz'); });
  await page.waitForTimeout(100);
  const feld = await page.evaluate(() => { const f = document.querySelector('#modal-notiz input[type="text"], #modal-notiz textarea'); return f ? '#' + f.id : ''; });
  if (!feld) return 'kein Eingabefeld im Notiz-Fenster (Test-Annahme)';
  await page.fill(feld, 'Wichtige Notiz');
  await page.evaluate(() => document.getElementById('modal-notiz').click());   // Tipp auf den Hintergrund
  await page.waitForTimeout(350);
  let r = await page.evaluate(() => ({ frage: document.getElementById('modal-app-confirm').classList.contains('open'), offen: document.getElementById('modal-notiz').classList.contains('open') }));
  const p = [];
  if (!r.frage) p.push('keine Rückfrage – Eingabe wäre weg');
  if (r.frage) {
    await page.click('#modal-app-confirm .modal-actions .btn-ghost');
    await page.waitForTimeout(350);
    r = await page.evaluate(sel => ({ offen: document.getElementById('modal-notiz').classList.contains('open'), wert: document.querySelector(sel).value }), feld);
    if (!r.offen || r.wert !== 'Wichtige Notiz') p.push('„Abbrechen" hat das Fenster trotzdem geschlossen');
    await page.evaluate(() => document.getElementById('modal-notiz').click());
    await page.waitForTimeout(350);
    await page.click('#ac-ok-btn');
    await page.waitForTimeout(400);
    if (await page.evaluate(() => document.getElementById('modal-notiz').classList.contains('open'))) p.push('nach „Verwerfen" bleibt das Fenster offen');
  }
  // ohne Eingabe schliesst ein Tipp daneben sofort
  await page.evaluate(() => openModal('modal-notiz'));
  await page.waitForTimeout(100);
  await page.evaluate(() => document.getElementById('modal-notiz').click());
  await page.waitForTimeout(350);
  r = await page.evaluate(() => ({ frage: document.getElementById('modal-app-confirm').classList.contains('open'), offen: document.getElementById('modal-notiz').classList.contains('open') }));
  if (r.frage || r.offen) p.push('ohne Eingabe: Fenster schließt nicht sofort');
  return p.join(' · ');
});
await scenario('PDF-Text: zerlegte Umlaute (a + ¨) bleiben Umlaute', async () => {
  const r = await page.evaluate(() => typeof _pdfText === 'function' ? _pdfText('Bäume Grün') : null);
  return r === 'Bäume Grün' ? '' : `wurde zu „${r}"`;
});

await scenario('Bautagebuch: Fotos hochladen, anzeigen, bearbeiten, abbrechen, ins Buch, löschen', async () => {
  const r = await page.evaluate(async () => {
    if (typeof addDiaryPhotos !== 'function') return { fehlt: true };
    const datei = async farbe => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d');
      g.fillStyle = farbe; g.fillRect(0, 0, 300, 200); const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8));
      return new File([b], farbe.slice(1) + '.jpg', { type: 'image/jpeg' }); };
    showPage('tagebuch'); openModal('modal-tagebuch');
    document.getElementById('tb-title').value = 'Foto-Tag';
    addDiaryPhotos({ files: [await datei('#aa0000'), await datei('#00aa00')], value: '' });
    await __warte(300);
    const vorschau = document.querySelectorAll('#tb-photo-previews img').length;
    await addDiary(); await __warte(300);
    const e = state.tagebuch.find(x => x.title === 'Foto-Tag');
    const inListe = [...document.querySelectorAll('#diary-list .diary-entry')].find(d => d.textContent.includes('Foto-Tag'))?.querySelectorAll('img').length || 0;
    editDiary(e.id); await __warte(100);
    const vorschauEdit = document.querySelectorAll('#tb-photo-previews img').length;
    const erstes = e.fotos[0].url;
    tbFotosBleiben.splice(0, 1); renderDiaryPhotoPreviews();
    addDiaryPhotos({ files: [await datei('#0000aa')], value: '' }); await __warte(300);
    await addDiary(); await __warte(300);
    const e2 = state.tagebuch.find(x => x.title === 'Foto-Tag');
    openModal('modal-tagebuch'); addDiaryPhotos({ files: [await datei('#888888')], value: '' }); await __warte(200);
    [...document.querySelectorAll('#modal-tagebuch .modal-actions button')].find(b => /abbrechen/i.test(b.textContent)).click(); await __warte(300);
    openModal('modal-tagebuch'); await __warte(50);
    const nachAbbruch = document.querySelectorAll('#tb-photo-previews img').length + tbPendingFiles.length;
    closeModal('modal-tagebuch'); await __warte(250);
    const tag = _baubuchDaten({}).kapitel.flatMap(k => k.eintraege).find(x => x.titel === 'Foto-Tag');
    e2.fotos.forEach((f, i) => { f.path = 'test/tb' + i; });
    const geloescht = []; const alt = deletePhotoFromStorage; deletePhotoFromStorage = async p => { geloescht.push(p); };
    window.showConfirm = async () => true;
    try { await deleteDiary(e2.id); } finally { deletePhotoFromStorage = alt; window.showConfirm = window.__echtesConfirm; }
    return { vorschau, anzahl: e.fotos.length, inListe, vorschauEdit, anzahl2: e2.fotos.length, ersteWeg: !e2.fotos.some(f => f.url === erstes),
             nachAbbruch, buchErstes: !!tag && tag.fotos[0]?.src === e2.fotos[0].url, buchAnzahl: tag ? tag.fotos.length : 0, geloescht: geloescht.length,
             noch: state.tagebuch.some(x => x.title === 'Foto-Tag') };
  });
  if (r.fehlt) return 'kein Foto-Upload im Bautagebuch';
  const p = [];
  if (r.vorschau !== 2) p.push(`Vorschau zeigt ${r.vorschau} statt 2 Fotos`);
  if (r.anzahl !== 2) p.push(`gespeichert ${r.anzahl} statt 2 Fotos`);
  if (r.inListe !== 2) p.push(`Liste zeigt ${r.inListe} Fotos`);
  if (r.vorschauEdit !== 2) p.push(`Bearbeiten zeigt ${r.vorschauEdit} Fotos`);
  if (r.anzahl2 !== 2 || !r.ersteWeg) p.push(`nach Bearbeiten ${r.anzahl2} Fotos, entferntes weg: ${r.ersteWeg}`);
  if (r.nachAbbruch) p.push('Abbrechen lässt Fotos im Fenster stehen');
  if (!r.buchErstes || r.buchAnzahl < 2) p.push('Buch: Fotos des Eintrags fehlen');
  if (r.geloescht !== 2 || r.noch) p.push(`Löschen: ${r.geloescht} Dateien entfernt, Eintrag noch da: ${r.noch}`);
  return p.join(' · ');
});

// ── Todoist (nur Web): nachgebauter Server unter /api/todoist ──
const TD = { calls: [], fail: null, status: { configured: true, connected: true, reason: null }, tasks: [], projektFehler: false, tasksDelay: 0 };
const TD_TASKS = () => [
  { id: 'T1', content: '<img src=x onerror="window.__xss=1">Fenster bestellen', description: 'Beim Tischler', priority: 4, parent_id: null, child_order: 1, due: { date: '2026-01-05', time: null, recurring: false, string: '5 Jan' }, url: 'https://app.todoist.com/app/task/T1', uncompletable: false },
  { id: 'T2', content: 'Wöchentlich Baustelle prüfen', description: '', priority: 1, parent_id: null, child_order: 2, due: { date: '2099-01-01', time: null, recurring: true, string: 'every week' }, url: 'https://app.todoist.com/app/task/T2', uncompletable: false },
  { id: 'T3', content: 'Speichern', description: '', priority: 2, parent_id: 'T1', child_order: 1, due: null, url: 'https://app.todoist.com/app/task/T3', uncompletable: false },
];
await page.route('**/api/todoist', async route => {
  const req = route.request();
  const hdr = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: hdr });
  const b = req.postDataJSON() || {};
  TD.calls.push(b);
  const send = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: hdr, body: JSON.stringify(body) });
  if (TD.fail && TD.fail.action === b.action) { const f = TD.fail; TD.fail = null; return send(f.status, f.body); }
  if (b.action === 'projects' && TD.projektFehler) return send(502, { error: 'todoist_unavailable' });
  if (b.action === 'tasks' && TD.tasksDelay) { const snap = JSON.parse(JSON.stringify(TD.tasks)); await new Promise(r => setTimeout(r, TD.tasksDelay)); return send(200, { tasks: snap, truncated: false }); }
  switch (b.action) {
    case 'status': return send(200, TD.status);
    case 'tasks': return send(200, { tasks: TD.tasks, truncated: false });
    case 'projects': return send(200, { projects: [{ id: 'P1', name: 'Inbox', depth: 0, inbox: true }, { id: 'P2', name: 'Hausbau', depth: 0 }, { id: 'P3', name: 'Elektro', depth: 1, parent_id: 'P2' }] });
    case 'close': case 'reopen': case 'delete': case 'disconnect': return send(200, { ok: true });
    case 'update': { const t = TD.tasks.find(x => x.id === b.id) || { id: b.id }; const n = { ...t, ...(b.content ? { content: b.content } : {}), ...(b.priority ? { priority: b.priority } : {}) }; return send(200, { task: n }); }
    case 'add': return send(200, { task: { id: 'N1', content: b.content, description: b.description || '', priority: b.priority || 1, parent_id: null, child_order: 9, due: b.due_date ? { date: b.due_date, time: null, recurring: false, string: '' } : null, url: 'https://app.todoist.com/app/task/N1', uncompletable: false } });
    case 'finish': return send(200, { connected: true });
    default: return send(400, { error: 'bad_request' });
  }
});
const TD_AN = `window.__tdAn = (projekt = 'P2') => {
  window.__tdVorher = { u: currentUser, h: _tdHasAccount, pid: state.settings.todoistProjectId, pn: state.settings.todoistProjectName };
  currentUser = { id: '33333333-3333-4333-8333-333333333333', email: 'test@planory.test', created_at: new Date().toISOString() };
  _tdHasAccount = () => true; _tdReset();
  state.settings.todoistProjectId = projekt; state.settings.todoistProjectName = 'Hausbau';
};
window.__tdAus = () => { const v = window.__tdVorher; currentUser = v.u; _tdHasAccount = v.h; state.settings.todoistProjectId = v.pid; state.settings.todoistProjectName = v.pn; _tdReset(); };
window.__bis = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise(r => setTimeout(r, 50)); } return false; };`;
await page.evaluate(TD_AN);
const tdReset = (status = { configured: true, connected: true, reason: null }) => { TD.calls = []; TD.fail = null; TD.status = status; TD.tasks = TD_TASKS(); TD.projektFehler = false; TD.tasksDelay = 0; };

await scenario('Todoist: Aufgaben erscheinen unter „Aus Todoist" (sicher, ins Handy-Format passend)', async () => {
  tdReset();
  const r = await page.evaluate(async () => {
    if (typeof renderTodoistSection !== 'function') return { fehlt: true };
    __tdAn(); window.showConfirm = window.__echtesConfirm;
    try {
      showPage('aufgaben');
      const da = await __bis(() => document.querySelectorAll('#td-section input[type=checkbox]').length === 3);
      const sec = document.getElementById('td-section');
      const raus = [...sec.querySelectorAll('button, a')].filter(b => b.getBoundingClientRect().right > innerWidth + 1).length;
      return { da, kopf: sec.textContent.includes('Aus Todoist'), text: sec.textContent.includes('<img src=x'), xss: !!window.__xss,
               rekurrent: sec.textContent.includes('every week'), ueberfaellig: sec.textContent.includes('Überfällig'), raus, hinweis: sec.textContent.includes('nicht von Doist') };
    } finally { __tdAus(); }
  });
  if (r.fehlt) return 'Todoist-Bereich fehlt';
  const p = [];
  if (!r.da || !r.kopf) p.push('Aufgaben nicht angezeigt');
  if (!r.text || r.xss) p.push('Aufgabentext nicht sicher als Text ausgegeben');
  if (!r.rekurrent || !r.ueberfaellig) p.push('Wiederholung/Fälligkeit fehlt');
  if (r.raus) p.push(`${r.raus} Knöpfe außerhalb des Bildschirms`);
  if (!r.hinweis) p.push('Hinweis „nicht von Doist" fehlt');
  return p.join(' · ');
});
await scenario('Todoist: Abhaken schickt „close"; Fehler nimmt das Häkchen zurück', async () => {
  tdReset();
  const r1 = await page.evaluate(async () => {
    if (typeof tdToggleTask !== 'function') return { fehlt: true };
    __tdAn();
    try {
      showPage('aufgaben'); await __bis(() => document.querySelectorAll('#td-section input[type=checkbox]').length === 3);
      await tdToggleTask('T1');
      return { zu: !!(_td.geschlossen.P2 || {}).T1, kind: !!(_td.geschlossen.P2 || {}).T3 };
    } finally { __tdAus(); }
  });
  if (r1.fehlt) return 'Abhaken fehlt';
  const close = TD.calls.find(c => c.action === 'close');
  tdReset(); TD.fail = { action: 'close', status: 502, body: { error: 'todoist_unavailable' } };
  const r2 = await page.evaluate(async () => {
    __tdAn();
    try { showPage('aufgaben'); await __bis(() => document.querySelectorAll('#td-section input[type=checkbox]').length === 3);
      await tdToggleTask('T1'); return { zu: !!(_td.geschlossen.P2 || {}).T1 }; } finally { __tdAus(); }
  });
  const p = [];
  if (!close || close.id !== 'T1') p.push('kein „close" an Todoist');
  if (!r1.zu || !r1.kind) p.push('abgehakt nicht angezeigt (inkl. Unteraufgabe)');
  if (r2.zu) p.push('nach Fehler bleibt das Häkchen');
  return p.join(' · ');
});
await scenario('Todoist: Bearbeiten schickt nur Geändertes; wiederkehrendes Datum gesperrt; Neu & Löschen', async () => {
  tdReset();
  const r = await page.evaluate(async () => {
    if (typeof tdEditTask !== 'function') return { fehlt: true };
    __tdAn(); const altConfirm = window.showConfirm; window.showConfirm = async () => true;
    const aufgabenVorher = state.aufgaben.length;
    try {
      showPage('aufgaben'); await __bis(() => document.querySelectorAll('#td-section input[type=checkbox]').length === 3);
      tdEditTask('T2'); await new Promise(r => setTimeout(r, 50));
      const gesperrt = document.getElementById('td-datum').disabled && document.getElementById('td-lock-hint').style.display !== 'none';
      document.getElementById('td-name').value = 'Wöchentlich Baustelle prüfen!';
      await tdSaveTask(); await new Promise(r => setTimeout(r, 250));
      tdNewTask(); await new Promise(r => setTimeout(r, 50));
      document.getElementById('td-name').value = 'Neue Sache';
      await tdSaveTask(); await new Promise(r => setTimeout(r, 250));
      const neuDa = document.getElementById('td-section').textContent.includes('Neue Sache');
      await tdDeleteTask('T1');
      return { gesperrt, neuDa, weg: !(_td.tasks.P2.liste || []).some(t => t.id === 'T1' || t.id === 'T3'), aufgaben: state.aufgaben.length - aufgabenVorher };
    } finally { window.showConfirm = altConfirm; __tdAus(); }
  });
  if (r.fehlt) return 'Bearbeiten fehlt';
  const p = [];
  const upd = TD.calls.find(c => c.action === 'update');
  if (!r.gesperrt) p.push('Datum der wiederkehrenden Aufgabe nicht gesperrt');
  if (!upd || JSON.stringify(Object.keys(upd).sort()) !== '["action","content","id"]') p.push('Ändern schickt: ' + JSON.stringify(upd));
  const add = TD.calls.find(c => c.action === 'add');
  if (!add || add.project_id !== 'P2' || 'due_date' in add || !r.neuDa) p.push('Neu: ' + JSON.stringify(add));
  if (!TD.calls.some(c => c.action === 'delete' && c.id === 'T1') || !r.weg) p.push('Löschen (inkl. Unteraufgabe)');
  if (r.aufgaben) p.push('Todoist-Aufgaben landen in den Planory-Aufgaben');
  return p.join(' · ');
});
await scenario('Todoist: abgelaufene Verbindung zeigt „Neu verbinden"; Einstellungen mit Projektwahl', async () => {
  tdReset({ configured: true, connected: false, reason: 'revoked' });
  const r = await page.evaluate(async () => {
    if (typeof renderTodoistCard !== 'function') return { fehlt: true };
    __tdAn();
    try {
      showPage('aufgaben'); await __bis(() => document.getElementById('td-section').textContent.includes('Neu verbinden'));
      const neu = document.getElementById('td-section').textContent.includes('Neu verbinden');
      _td.status = { configured: true, connected: true, reason: null }; _td.statusAt = Date.now();
      showPage('settings'); await __bis(() => document.querySelectorAll('#td-projekt option').length > 2);
      const optionen = [...document.querySelectorAll('#td-projekt option')].map(o => o.value).join();
      tdSetProject('P3');
      return { neu, optionen, gesetzt: state.settings.todoistProjectId, karte: document.getElementById('td-card').style.display !== 'none' };
    } finally { __tdAus(); }
  });
  if (r.fehlt) return 'Einstellungen fehlen';
  const p = [];
  if (!r.neu) p.push('„Neu verbinden" fehlt');
  if (!r.karte || r.optionen !== ',P1,P2,P3') p.push('Projektwahl: ' + r.optionen);
  if (r.gesetzt !== 'P3') p.push('Projekt nicht gespeichert');
  return p.join(' · ');
});
await scenario('Todoist: in der iPhone-App unsichtbar und keine Anfragen', async () => {
  tdReset();
  const r = await page.evaluate(async () => {
    if (typeof renderTodoistSection !== 'function') return { fehlt: true };
    __tdAn(); const altCap = window.Capacitor;
    window.Capacitor = { isNativePlatform: () => true, Plugins: {} };
    try {
      showPage('aufgaben'); renderTodoistSection(); showPage('settings'); renderTodoistCard();
      await new Promise(r => setTimeout(r, 400));
      return { sec: document.getElementById('td-section').style.display, card: document.getElementById('td-card').style.display };
    } finally { window.Capacitor = altCap; __tdAus(); }
  });
  if (r.fehlt) return 'Todoist-Bereich fehlt';
  const p = [];
  if (r.sec !== 'none' || r.card !== 'none') p.push('in der App sichtbar');
  if (TD.calls.length) p.push(`${TD.calls.length} Anfragen in der App`);
  return p.join(' · ');
});
await scenario('Todoist: Rückkehr nach der Anmeldung schließt die Verbindung ab; Englisch', async () => {
  tdReset({ configured: true, connected: false, reason: null });
  const r = await page.evaluate(async () => {
    if (typeof _tdHandleReturn !== 'function') return { fehlt: true };
    __tdAn();
    try {
      sessionStorage.setItem('planoryTodoist', JSON.stringify({ t: 'finish', n: 'abc', grund: '', at: Date.now() }));
      await _tdHandleReturn();
      const verbunden = !!(_td.status && _td.status.connected);
      setLang('en', false); showPage('aufgaben');
      await __bis(() => document.querySelectorAll('#td-section input[type=checkbox]').length === 3);
      const en = document.getElementById('td-section').textContent;
      setLang('de', false);
      return { verbunden, from: en.includes('From Todoist'), speichern: en.includes('Speichern'), hinweis: en.includes('not created by') };
    } finally { __tdAus(); }
  });
  if (r.fehlt) return 'Rückkehr-Funktion fehlt';
  const p = [];
  if (!TD.calls.some(c => c.action === 'finish' && c.n === 'abc') || !r.verbunden) p.push('finish nicht aufgerufen/verbunden');
  if (!r.from || !r.hinweis) p.push('Englisch fehlt');
  if (!r.speichern) p.push('Aufgabe „Speichern" wurde übersetzt');
  return p.join(' · ');
});

await scenario('Todoist: Projektliste nicht ladbar → keine Endlosschleife, „Erneut versuchen"', async () => {
  tdReset(); TD.projektFehler = true;
  const r = await page.evaluate(async () => {
    __tdAn();
    try {
      showPage('settings'); renderTodoistCard();
      await new Promise(r => setTimeout(r, 1500));
      return { knopf: document.getElementById('td-card-body').textContent.includes('Erneut versuchen') };
    } finally { __tdAus(); }
  });
  const n = TD.calls.filter(c => c.action === 'projects').length;
  const p = [];
  if (n > 2) p.push(`${n} Anfragen in 1,5 s (Endlosschleife)`);
  if (!r.knopf) p.push('kein „Erneut versuchen"');
  return p.join(' · ');
});
await scenario('Todoist: bewusst getrennt → kein „abgelaufen"; Status-Fehler blendet nicht dauerhaft aus', async () => {
  tdReset();
  const r = await page.evaluate(async () => {
    __tdAn(); const altConfirm = window.showConfirm; window.showConfirm = async () => true;
    try {
      showPage('settings'); renderTodoistCard(); await __bis(() => !!document.getElementById('td-projekt'));
      await tdDisconnect();
      showPage('aufgaben'); await new Promise(r => setTimeout(r, 300));
      const nachTrennen = document.getElementById('td-section').style.display;
      // Status-Abfrage scheitert einmal (offline) -> danach darf Todoist nicht dauerhaft "nicht eingerichtet" sein
      _tdReset(); window.__tdStatusFehler = true;
      return { nachTrennen };
    } finally { window.showConfirm = altConfirm; __tdAus(); }
  });
  TD.fail = { action: 'status', status: 502, body: { error: 'todoist_unavailable' } };
  const r2 = await page.evaluate(async () => {
    __tdAn();
    try {
      await _tdLoadStatus();
      const nachFehler = _td.status && _td.status.configured === false;
      const bald = Date.now() - _td.statusAt > 25000;   // naechster Versuch in ~30 s statt nie
      await _tdLoadStatus(true);
      return { nachFehler, bald, jetzt: !!(_td.status && _td.status.configured) };
    } finally { __tdAus(); }
  });
  const p = [];
  if (r.nachTrennen !== 'none') p.push('nach bewusstem Trennen steht „abgelaufen"');
  if (r2.nachFehler) p.push('ein Fehler merkt sich „nicht eingerichtet"');
  if (!r2.bald) p.push('kein baldiger neuer Versuch');
  if (!r2.jetzt) p.push('Status kommt nicht wieder');
  return p.join(' · ');
});
await scenario('Todoist: Neu laden nach Änderung nimmt nicht die alte, laufende Antwort', async () => {
  tdReset(); TD.tasksDelay = 400;
  const r = await page.evaluate(async () => {
    __tdAn();
    try {
      const alt = _tdLoadTasks('P2');                 // laeuft (liefert den alten Stand)
      await new Promise(r => setTimeout(r, 100));
      window.__tdNeuStand = true;
      return { gestartet: true };
    } finally { /* Fortsetzung unten */ }
  });
  TD.tasks = TD.tasks.map(t => t.id === 'T2' ? { ...t, due: { ...t.due, date: '2099-01-08' } } : t);   // Todoist hat weitergeschoben
  const r2 = await page.evaluate(async () => {
    try {
      _tdGeaendert('P2');
      await _tdLoadTasks('P2', true);
      return { datum: (_td.tasks.P2.liste.find(t => t.id === 'T2') || {}).due?.date };
    } finally { __tdAus(); }
  });
  const n = TD.calls.filter(c => c.action === 'tasks').length;
  const p = [];
  if (r2.datum !== '2099-01-08') p.push(`zeigt altes Datum ${r2.datum}`);
  if (n < 2) p.push('kein frischer Abruf');
  return p.join(' · ');
});
await scenario('Tagebuch-Fotos: Abbrechen während des Hochladens speichert nichts und räumt auf', async () => {
  const r = await page.evaluate(async () => {
    if (typeof addDiaryPhotos !== 'function') return { fehlt: true };
    const datei = async () => { const c = document.createElement('canvas'); c.width = 50; c.height = 50; const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8)); return new File([b], 'x.jpg', { type: 'image/jpeg' }); };
    const id = _neueId();
    state.tagebuch.push({ id, datum: '2026-09-01', title: 'Mit Fotos', text: 'Wichtiger Text', weather: '☀️ Sonnig', tags: ['a'], workers: [],
      fotos: [{ url: 'data:image/png;base64,AA', path: 'test/alt1' }, { url: 'data:image/png;base64,BB', path: 'test/alt2' }] });
    const altUp = uploadPhotoToStorage, altDel = deletePhotoFromStorage;
    const geloescht = [];
    uploadPhotoToStorage = async f => { await new Promise(r => setTimeout(r, 400)); return { url: 'data:image/png;base64,CC', path: 'test/neu1' }; };
    deletePhotoFromStorage = async p => { geloescht.push(p); };
    try {
      editDiary(id); await new Promise(r => setTimeout(r, 50));
      addDiaryPhotos({ files: [await datei()], value: '' }); await new Promise(r => setTimeout(r, 100));
      const laeuft = addDiary(); await new Promise(r => setTimeout(r, 120));
      const keinX = document.querySelectorAll('#tb-photo-previews button').length === 0;
      [...document.querySelectorAll('#modal-tagebuch .modal-actions button')].find(b => /abbrechen/i.test(b.textContent)).click();
      await laeuft; await new Promise(r => setTimeout(r, 300));
      const e = state.tagebuch.find(x => x.id === id);
      return { titel: e.title, text: e.text, fotos: e.fotos.length, geloescht, keinX };
    } finally { uploadPhotoToStorage = altUp; deletePhotoFromStorage = altDel; state.tagebuch = state.tagebuch.filter(x => x.id !== id); }
  });
  if (r.fehlt) return 'Foto-Upload fehlt';
  const p = [];
  if (r.titel !== 'Mit Fotos' || r.text !== 'Wichtiger Text' || r.fotos !== 2) p.push(`Eintrag verändert: ${r.titel} / ${r.text} / ${r.fotos} Fotos`);
  if (r.geloescht.includes('test/alt1') || r.geloescht.includes('test/alt2')) p.push('vorhandene Fotos gelöscht');
  if (!r.geloescht.includes('test/neu1')) p.push('hochgeladenes Foto nicht aufgeräumt');
  if (!r.keinX) p.push('✕ während des Hochladens bedienbar');
  return p.join(' · ');
});
await scenario('Tagebuch-Fotos: Foto von anderem Gerät bleibt beim Speichern erhalten', async () => {
  const r = await page.evaluate(async () => {
    if (typeof addDiaryPhotos !== 'function') return { fehlt: true };
    const id = _neueId();
    state.tagebuch.push({ id, datum: '2026-09-02', title: 'Zwei Geräte', text: '', workers: [], fotos: [{ url: 'data:image/png;base64,AA', path: 'test/a' }] });
    const altDel = deletePhotoFromStorage, geloescht = [];
    deletePhotoFromStorage = async p => { geloescht.push(p); };
    try {
      editDiary(id); await new Promise(r => setTimeout(r, 50));
      // anderes Geraet fuegt waehrenddessen ein Foto hinzu (Realtime ersetzt den Eintrag)
      const i = state.tagebuch.findIndex(x => x.id === id);
      state.tagebuch[i] = { ...state.tagebuch[i], fotos: [...state.tagebuch[i].fotos, { url: 'data:image/png;base64,YY', path: 'test/remote' }] };
      document.getElementById('tb-text').value = 'Tippfehler korrigiert';
      await addDiary(); await new Promise(r => setTimeout(r, 250));
      const e = state.tagebuch.find(x => x.id === id);
      return { pfade: e.fotos.map(f => f.path), geloescht };
    } finally { deletePhotoFromStorage = altDel; state.tagebuch = state.tagebuch.filter(x => x.id !== id); }
  });
  if (r.fehlt) return 'Foto-Upload fehlt';
  const p = [];
  if (!r.pfade.includes('test/remote')) p.push('Foto vom anderen Gerät verschwunden');
  if (r.geloescht.length) p.push('Dateien gelöscht: ' + r.geloescht.join(','));
  return p.join(' · ');
});

// ── Simons Liste: Zeitplan · Fotos · Wetter · Startseite · „nicht im Budget" · Budget-Grafik · Zahlungstermine ──
await scenario('Zeitplan: „+ Abschnitt" öffnet das Fenster (Name, Zeitraum), neuer Abschnitt kommt ins Bild', async () => {
  const r = await page.evaluate(async () => {
    showPage('planung'); window.scrollTo(0, 0);
    const n0 = state.gantt.length;
    const knopf = [...document.querySelectorAll('#plan-header-btns button')].find(b => b.textContent.includes('Abschnitt'));
    knopf.click();
    await new Promise(res => setTimeout(res, 400));
    const offen = (c => c.contains('open') && !c.contains('closing'))(document.getElementById('modal-pl-abschnitt').classList);
    const fokus = document.activeElement && document.activeElement.id === 'pla-name';
    const leer = state.gantt.length === n0;   // erst beim Speichern anlegen
    document.getElementById('pla-name').value = 'Fliesen Test';
    document.getElementById('pla-von').value = '2027-02-01'; document.getElementById('pla-bis').value = '2027-02-20';
    _plAbschnittSpeichern();
    await new Promise(res => setTimeout(res, 1400));
    const neu = state.gantt[state.gantt.length - 1];
    const sec = document.querySelector(`#plan-timeline .pl-sec[data-sec="${neu.id}"]`);
    const rc = sec ? sec.getBoundingClientRect() : null;
    const erg = { offen, fokus, leer, name: neu.name, start: neu.start, end: neu.end,
      imBild: !!rc && rc.top >= 0 && rc.top < innerHeight - 60, hervor: !!sec && sec.classList.contains('pl-neu'),
      zeitleiste: [...document.querySelectorAll('#plan-timeline .pl-zl-name')].some(x => x.textContent === 'Fliesen Test') };
    _trackDeletion(neu.id, 'gantt'); state.gantt = state.gantt.filter(g => g !== neu); renderZeitplan();
    return erg;
  });
  const p = [];
  if (!r.offen) p.push('Fenster „Neuer Abschnitt“ geht nicht auf');
  if (!r.fokus) p.push('Namensfeld hat keinen Fokus');
  if (!r.leer) p.push('Abschnitt schon vor dem Speichern angelegt');
  if (r.name !== 'Fliesen Test' || r.start !== '2027-02-01' || r.end !== '2027-02-20') p.push('gespeichert: ' + JSON.stringify(r));
  if (!r.imBild) p.push('neuer Abschnitt nicht im Bild');
  if (!r.hervor) p.push('nicht hervorgehoben');
  if (!r.zeitleiste) p.push('neuer Abschnitt fehlt in der Zeitleiste');
  return p.join(' · ');
});
await scenario('Zeitplan: Zeitleiste (Balken je Abschnitt, Heute-Linie, Punkte) und Termin-Fenster (Datum, Status, Erinnerung, Abschnitt, Löschen + Rückgängig)', async () => {
  const r = await page.evaluate(async () => {
    showPage('planung');
    const alt = JSON.stringify({ g: state.gantt, m: state.meilensteine });
    const erg = {};
    try {
      const mitDatum = state.gantt.filter(s => _plDatumOk(s.start) || _plDatumOk(s.end)).length;
      erg.balken = document.querySelectorAll('#plan-timeline .pl-zl .pl-zl-balken').length;
      erg.mitDatum = mitDatum;
      erg.punkte = document.querySelectorAll('#plan-timeline .pl-zl .pl-zl-punkt').length;
      erg.keineEingaben = document.querySelectorAll('#plan-timeline .pl-item input').length;
      // Balken antippen klappt den Abschnitt auf
      const s = state.gantt.find(x => x.id === 4102); s.collapsed = true; renderZeitplan();
      [...document.querySelectorAll('#plan-timeline .pl-zl-zeile')].find(b => /Dach/.test(b.textContent))?.click();
      erg.aufgeklappt = !s.collapsed;
      // Termin antippen → Fenster
      document.querySelector('#plan-timeline .pl-item[data-item="4004"] [data-plopen]').click();
      erg.fenster = (c => c.contains('open') && !c.contains('closing'))(document.getElementById('modal-pl-termin').classList);
      erg.felder = [document.getElementById('plt-name').value, document.getElementById('plt-abschnitt').value].join('|');
      document.getElementById('plt-datum').value = '2027-03-15';
      document.getElementById('plt-status').value = 'arbeit';
      document.getElementById('plt-erinnerung').checked = false;
      document.getElementById('plt-text').value = 'Firma Huber, 8 Uhr';
      document.getElementById('plt-abschnitt').value = '4104';
      _plTerminSpeichern();
      const m = state.meilensteine.find(x => x.id === 4004);
      erg.gespeichert = [m.datum, m.status, m.done, m.remind, m.text, String(m.ganttId)].join('|');
      erg.inNeuemAbschnitt = !!document.querySelector('#plan-timeline .pl-sec[data-sec="4104"] .pl-item[data-item="4004"]');
      // Löschen + Rückgängig
      window.showConfirm = async () => true;
      _plTerminOeffnen(4004); await _plTerminLoeschen();
      erg.weg = !state.meilensteine.some(x => x.id === 4004);
      document.getElementById('rg-knopf')?.click();
      await new Promise(res => setTimeout(res, 300));
      erg.zurueck = state.meilensteine.some(x => x.id === 4004);
    } finally {
      const a = JSON.parse(alt); state.gantt = a.g; state.meilensteine = a.m; showConfirm = window.__echtesConfirm;
      document.getElementById('rg-balken')?.remove(); document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id)); save(); renderZeitplan();
    }
    return erg;
  });
  const p = [];
  if (!r.mitDatum || r.balken !== r.mitDatum) p.push(`Zeitleiste: ${r.balken} Balken für ${r.mitDatum} Abschnitte mit Datum`);
  if (!r.punkte) p.push('keine Termine als Punkte in der Zeitleiste');
  if (r.keineEingaben) p.push(`${r.keineEingaben} Eingabefelder noch in den Termin-Zeilen`);
  if (!r.aufgeklappt) p.push('Balken antippen klappt den Abschnitt nicht auf');
  if (!r.fenster) p.push('Termin antippen öffnet kein Fenster');
  if (r.felder !== 'Rohinstallationen|4103') p.push('Fenster vorbelegt: ' + r.felder);
  if (r.gespeichert !== '2027-03-15|arbeit|false|false|Firma Huber, 8 Uhr|4104') p.push('gespeichert: ' + r.gespeichert);
  if (!r.inNeuemAbschnitt) p.push('Termin steht nicht im neuen Abschnitt');
  if (!r.weg || !r.zurueck) p.push(`Löschen/Rückgängig: weg=${r.weg} zurück=${r.zurueck}`);
  return p.join(' · ');
});
await scenario('Zeitplan: Punkte stehen im passenden Abschnitt – nichts doppelt, kein Kreis-Rätsel', async () => {
  const r = await page.evaluate(() => {
    showPage('planung');
    const el = document.getElementById('plan-timeline');
    const txt = el.innerText;
    const demoOk = (state.meilensteine || []).filter(m => m.id >= 4001 && m.id <= 4006)
      .every(m => el.querySelector(`.pl-sec[data-sec] .pl-item[data-item="${m.id}"]`));
    const zu = typeof _plZuordnen === 'function' && _plZuordnen() instanceof Map ? _plZuordnen() : new Map();
    const eff = m => m.ganttId ? String(m.ganttId) : (zu.get(String(m.id)) || '');
    const ohneBlock = (el.querySelector('.pl-ohne') || /Weitere Punkte/.test(txt)) ? (state.meilensteine || []).filter(m => !eff(m) || !state.gantt.some(g => String(g.id) === eff(m))).map(m => m.name + '/' + (m.datum || '-')).join(', ') || 'Block ohne Punkte' : '';
    return { ohne: ohneBlock, kreis: /Kreis antippen = Status/.test(txt), demoOk,
      hinweis: /Kreis antippen: Offen → In Arbeit → Erledigt/.test(txt), dots: el.querySelectorAll('.pl-dot').length, btn: el.querySelectorAll('.pl-stbtn').length };
  });
  const p = [];
  if (r.ohne) p.push('Block „Weitere Punkte/Ohne Abschnitt" erscheint, obwohl alles zuordenbar ist: ' + r.ohne);
  if (!r.demoOk) p.push('Demo-Punkte nicht im passenden Abschnitt');
  if (r.kreis || !r.hinweis) p.push('Hinweis zum Status fehlt oder ist der alte („Kreis antippen = Status ändern")');
  if (r.dots || !r.btn) p.push(`Status noch als Kreis (${r.dots}) statt Schaltfläche (${r.btn})`);
  return p.join(' · ');
});
await scenario('Zeitplan: Status-Kreis schaltet weiter (Offen → In Arbeit → Erledigt), mit Beschriftung', async () => {
  const r = await page.evaluate(() => {
    showPage('planung');
    const m = state.meilensteine.find(x => x.id === 4004);
    const vorher = m.status;
    const texte = [];
    for (let i = 0; i < 3; i++) {
      const b = document.querySelector(`#plan-timeline .pl-item[data-item="4004"] .pl-stbtn`);
      if (!b) return { fehlt: true };
      texte.push(b.getAttribute('aria-label') + (document.querySelector('#plan-timeline .pl-item[data-item="4004"] .pl-tag-arbeit') ? ' +Etikett' : ''));
      b.click();
    }
    const glocke = !!document.querySelector('#plan-timeline .pl-item[data-item="4004"] .pl-bell');
    m.status = vorher; m.done = vorher === 'erledigt'; renderZeitplan();
    return { texte, glocke };
  });
  if (r.fehlt) return 'keine Status-Schaltfläche';
  const soll = ['Status: Offen', 'Status: In Arbeit +Etikett', 'Status: Erledigt'];
  if (JSON.stringify(r.texte) !== JSON.stringify(soll)) return `Texte: ${r.texte.join(' | ')}`;
  return r.glocke ? '' : '🔔 fehlt bei Punkt mit Datum';
});
await scenario('Zeitplan: KI-Import ordnet Meilensteine den Phasen zu, Rest lässt sich zuordnen', async () => {
  const r = await page.evaluate(() => {
    const g0 = state.gantt.length, m0 = state.meilensteine.length;
    document.getElementById('ki-ms-list').innerHTML = ''; document.getElementById('ki-gantt-list').innerHTML = '';
    _kiZeitplanData = {
      phasen: [{ name: 'Keller', start: '2027-01-01', end: '2027-03-31' }, { name: 'Fassade', start: '2027-04-01', end: '2027-06-30' },
               { name: 'Übergabe', start: '2027-08-01', end: '2027-08-31' }],
      meilensteine: [{ name: 'Keller betoniert', datum: '2027-03-31' }, { name: 'Fassade fertig', datum: '' },
                     { name: 'Schlüssel', datum: '2027-09-15', phase: 'Übergabe' }, { name: 'Fenster bestellen', datum: '2027-07-15' }]
    };
    importKIZeitplan();
    const neuG = state.gantt.slice(g0), neuM = state.meilensteine.slice(m0);
    const sec = n => (neuG.find(g => g.name === n) || {}).id;
    const ist = n => { const m = neuM.find(x => x.name === n); return m && m.ganttId; };
    const erg = { keller: ist('Keller betoniert') === sec('Keller'), fassade: ist('Fassade fertig') === sec('Fassade'),
      schluessel: ist('Schlüssel') === sec('Übergabe'), fensterOhne: !ist('Fenster bestellen') };
    showPage('planung');
    const ohne = document.querySelector('#plan-timeline .pl-ohne');
    const fenster = neuM.find(x => x.name === 'Fenster bestellen');
    const sel = ohne && ohne.querySelector(`.pl-item[data-item="${fenster.id}"] select.pl-assign`);
    erg.block = !!ohne && ohne.innerText.includes('Ohne Abschnitt') && !!sel;
    if (sel) { sel.value = String(sec('Fassade')); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    erg.zugeordnet = String(fenster.ganttId) === String(sec('Fassade'));
    erg.blockWeg = !document.querySelector('#plan-timeline .pl-ohne');
    erg.idsEinzig = new Set([...state.gantt, ...state.meilensteine].map(x => String(x.id))).size === state.gantt.length + state.meilensteine.length;
    neuM.forEach(m => _trackDeletion(m.id, 'meilensteine')); neuG.forEach(g => _trackDeletion(g.id, 'gantt'));
    state.meilensteine = state.meilensteine.filter(m => !neuM.includes(m)); state.gantt = state.gantt.filter(g => !neuG.includes(g));
    renderZeitplan();
    return erg;
  });
  const p = [];
  if (!r.keller) p.push('„Keller betoniert" nicht per Datum zugeordnet');
  if (!r.fassade) p.push('„Fassade fertig" nicht per Name zugeordnet');
  if (!r.schluessel) p.push('„Schlüssel" nicht laut KI-Phase zugeordnet');
  if (!r.fensterOhne) p.push('„Fenster bestellen" falsch zugeordnet');
  if (!r.block) p.push('kein Block „Ohne Abschnitt" mit Auswahl');
  if (!r.zugeordnet || !r.blockWeg) p.push('Zuordnen per Auswahl klappt nicht');
  if (!r.idsEinzig) p.push('doppelte IDs');
  return p.join(' · ');
});
await scenario('Fotos/Einstellungen: Unterzeile steht unter der Überschrift', async () => {
  const r = await page.evaluate(() => ['fotos', 'settings'].map(id => {
    showPage(id);
    const h = document.querySelector(`#page-${id} .page-header h2`), s = document.querySelector(`#page-${id} .page-header p`);
    const a = h.getBoundingClientRect(), b = s.getBoundingClientRect();
    return b.top >= a.bottom - 2 ? '' : `${id}: Unterzeile neben der Überschrift`;
  }).filter(Boolean).join(' · '));
  return r;
});
await scenario('Bautagebuch: kein roter Fehler beim „+ Eintrag", Wetter per Antippen', async () => {
  const r = await page.evaluate(async () => {
    const alt = showToast, meldungen = [];
    showToast = (m, t) => meldungen.push(t + ':' + m);
    const adr = state.settings.address;
    try {
      state.settings.address = '4600 Wels';   // Ortssuche scheitert im Test (kein Netz) -> frueher rote Meldung
      showPage('tagebuch'); openModal('modal-tagebuch');
      await new Promise(res => setTimeout(res, 1200));
      const auto = meldungen.filter(m => m.startsWith('error')).length;
      const chips = [...document.querySelectorAll('#tb-wetter-chips .wx-chip')];
      const regen = chips.find(c => c.textContent.includes('Regen'));
      if (regen) regen.click();
      const wert = document.getElementById('tb-weather').value, an = regen && document.querySelector('#tb-wetter-chips .wx-chip.on')?.textContent;
      await fetchWetter(true);
      const manuell = meldungen.filter(m => m.startsWith('error')).length - auto;
      return { auto, chips: chips.length, wert, an, manuell, bleibt: document.getElementById('tb-weather').value };
    } finally {
      showToast = alt; state.settings.address = adr;
      const m = document.getElementById('modal-tagebuch'); m._dirty = false; closeModal('modal-tagebuch');
    }
  });
  const p = [];
  if (r.auto) p.push(`${r.auto} Fehlermeldung(en) beim Öffnen`);
  if (r.chips < 6) p.push(`nur ${r.chips} Wetter-Felder`);
  if (!/Regen/.test(r.wert || '') || !/Regen/.test(r.an || '')) p.push(`Antippen setzt Wetter nicht (${r.wert})`);
  if (r.manuell !== 1) p.push('„Abrufen" meldet den Fehler nicht');
  if (!/Regen/.test(r.bleibt || '')) p.push('gewähltes Wetter überschrieben');
  return p.join(' · ');
});
await scenario('Startseite: Statusbericht/Einstellungen weg, Schalter mit wechselnder Beschriftung werden gemerkt', async () => {
  const r = await page.evaluate(() => {
    showPage('dashboard');
    const kopf = document.querySelector('#page-dashboard .page-header').innerText;
    const pb = document.getElementById('privacy-btn');
    const l0 = pb.innerText.trim(); pb.click();
    const l1 = pb.innerText.trim(), versteckt = document.body.classList.contains('privacy-mode'), aria = pb.getAttribute('aria-checked');
    document.body.classList.remove('privacy-mode'); renderDashboard();   // wie nach Neustart
    const gemerkt = document.body.classList.contains('privacy-mode');
    pb.click();
    const kb = document.getElementById('ki-panel-btn'); kb.click();
    const kiAus = document.getElementById('ki-advisor-panel').style.display === 'none', leiste = getComputedStyle(document.getElementById('ki-advisor-off')).display !== 'none';
    document.getElementById('ki-advisor-panel').style.display = ''; renderDashboard();
    const kiGemerkt = document.getElementById('ki-advisor-panel').style.display === 'none';
    document.querySelector('#ki-advisor-off button, #ki-advisor-off [role=switch]').click();
    const kiWieder = document.getElementById('ki-advisor-panel').style.display !== 'none';
    return { statusbericht: /Statusbericht/.test(kopf), einst: /Einstellungen/.test(kopf), l0, l1, versteckt, aria, gemerkt,
      jetzt: document.body.classList.contains('privacy-mode'), kiAus, leiste, kiGemerkt, kiWieder };
  });
  const p = [];
  if (r.statusbericht || r.einst) p.push('Statusbericht/Einstellungen noch oben');
  if (r.l0 === r.l1 || !r.versteckt || r.aria !== 'false') p.push(`Beträge-Schalter: „${r.l0}" → „${r.l1}"`);
  if (!r.gemerkt) p.push('Beträge-Einstellung nicht gemerkt');
  if (r.jetzt) p.push('Beträge lassen sich nicht wieder einblenden');
  if (!r.kiAus || !r.leiste) p.push('KI ausblenden zeigt keine Leiste');
  if (!r.kiGemerkt) p.push('KI-Einstellung nicht gemerkt');
  if (!r.kiWieder) p.push('KI lässt sich über die Leiste nicht wieder einblenden');
  return p.join(' · ');
});
await scenario('Ausgaben: Eigenleistung raus – „Im Budget berücksichtigen" (Standard an), zählt nicht ins Budget', async () => {
  const r = await page.evaluate(async () => {
    showPage('kosten');
    const ui = !!document.getElementById('modal-eigenleistung') || /Eigenleistung \(Wert\)|\+ Eigenleistung/.test(document.getElementById('page-kosten').innerText);
    openModal('modal-kosten');
    const cb = document.getElementById('k-im-budget');
    const standard = !!cb && cb.checked;
    closeModal('modal-kosten');
    const summe = () => { showPage('budget'); const b = document.getElementById('bg-total-spent').textContent;
      showPage('dashboard'); const d = document.getElementById('dash-spent')?.textContent || document.querySelector('#dash-cards')?.innerText; return b + '|' + d; };
    const vorher = summe();
    state.kosten.push({ id: 9810001, datum: '2026-09-20', beschr: 'Fliesen selbst verlegt', kat: state.budgetKat[0].name, mwst: 0, netto: 1234, betrag: 1234, status: 'Bezahlt', anbieter: '', imBudget: false, _updatedAt: 1 });
    const nachher = summe();
    showPage('kosten');
    const zeile = [...document.querySelectorAll('#page-kosten tr, #page-kosten .mobile-card, #page-kosten .card')].find(x => x.innerText.includes('Fliesen selbst verlegt'));
    const badge = !!zeile && /nicht im Budget/i.test(zeile.innerText);
    const nibSoll = fmt(state.kosten.filter(k => k.imBudget === false && k.status !== 'Storniert').reduce((s, k) => s + (parseFloat(k.betrag) || 0), 0));
    const karte = document.getElementById('k-nib-card'), nib = karte && karte.style.display !== 'none' && document.getElementById('k-nib').textContent === nibSoll && /1\s?234|1\s?684/.test(nibSoll);
    // per Fenster: Haken raus -> imBudget:false, wieder rein -> Feld weg
    editKosten(9810001); const gezeigt = document.getElementById('k-im-budget').checked;
    document.getElementById('k-im-budget').checked = true; await saveKosten();
    const wiederDrin = state.kosten.find(k => k.id === 9810001).imBudget !== false;
    _trackDeletion(9810001, 'kosten'); state.kosten = state.kosten.filter(k => k.id !== 9810001);
    return { ui, standard, gleich: vorher === nachher, vorher, nachher, badge, nib, gezeigt, wiederDrin };
  });
  const p = [];
  if (r.ui) p.push('Eigenleistung-Bereich noch da');
  if (!r.standard) p.push('Häkchen „Im Budget berücksichtigen" fehlt oder ist aus');
  if (!r.gleich) p.push(`Budget/Startseite zählen es mit: ${r.vorher} → ${r.nachher}`);
  if (!r.badge) p.push('kein Hinweis „nicht im Budget" in der Liste');
  if (!r.nib) p.push('Karte „Nicht im Budget" fehlt');
  if (r.gezeigt) p.push('Bearbeiten zeigt Häkchen an, obwohl nicht im Budget');
  if (!r.wiederDrin) p.push('Häkchen wieder an wirkt nicht');
  return p.join(' · ');
});
await scenario('Ausgaben: bestehende Eigenleistungen werden einmalig übernommen, gelöschte kommen nicht wieder', async () => {
  const r = await page.evaluate(async () => {
    if (typeof _eigenleistungenUebernehmen !== 'function') return { fehlt: true };
    state.eigenleistungen = [{ id: 98200, datum: '2026-08-01', beschr: 'Dämmung selbst', kat: state.budgetKat[0].name, wert: 900, von: 'Simon', notiz: '' }];
    const n1 = _eigenleistungenUebernehmen(state), n2 = _eigenleistungenUebernehmen(state);
    const neu = state.kosten.filter(k => k.id === 982007);
    const ok = neu.length === 1 && neu[0].imBudget === false && neu[0].betrag === 900;
    const mitNotiz = (() => { state.eigenleistungen.push({ id: 98201, datum: '2026-08-02', beschr: 'Fliesen', kat: '', wert: 300, von: '', notiz: 'mit Papa' });
      _eigenleistungenUebernehmen(state); const k = state.kosten.find(x => x.id === 982017); return k && k.beschr; })();
    window.showConfirm = async () => true;
    await deleteKosten(982007);
    window.showConfirm = window.__echtesConfirm;
    const quelleWeg = !state.eigenleistungen.some(e => e.id === 98200) && !!state._deletedIds['98200'];
    // alte App-Version hat die Eigenleistung noch und speichert sie neu (ohne Merker)
    state.eigenleistungen.push({ id: 98200, datum: '2026-08-01', beschr: 'Dämmung selbst', kat: state.budgetKat[0].name, wert: 900, von: 'Simon', notiz: '' });
    _eigenleistungenUebernehmen(state);
    const wieder = state.kosten.some(k => k.id === 982007);
    state.kosten = state.kosten.filter(k => k.id !== 982017);
    state.eigenleistungen = [];
    return { n1, n2, ok, wieder, quelleWeg, mitNotiz };
  });
  if (r.fehlt) return 'Übernahme fehlt';
  const p = [];
  if (r.n1 !== 1 || r.n2 !== 0 || !r.ok) p.push(`Übernahme: ${r.n1}/${r.n2}, ok=${r.ok}`);
  if (r.wieder) p.push('gelöschte übernommene Ausgabe kam wieder');
  if (!r.quelleWeg) p.push('alte Eigenleistung bleibt nach dem Löschen der Ausgabe bestehen');
  if (!/mit Papa/.test(r.mitNotiz || '')) p.push(`Notiz der Eigenleistung geht verloren („${r.mitNotiz}")`);
  return p.join(' · ');
});
await scenario('Budget: Grafik (Ring + Balken je Kategorie) mit Zahlen, ohne „nicht im Budget"', async () => {
  if (!CHART) return '';
  const r = await page.evaluate(async () => {
    state.kosten.push({ id: 9830001, datum: '2026-09-21', beschr: 'Geschenk', kat: state.budgetKat[0].name, mwst: 0, netto: 5000, betrag: 5000, status: 'Bezahlt', imBudget: false, _updatedAt: 1 });
    showPage('budget'); await new Promise(res => setTimeout(res, 300));
    const ring = document.getElementById('bg-ring-chart'), bar = document.getElementById('bg-bar-chart');
    const soll = state.kosten.filter(k => k.status !== 'Storniert' && k.imBudget !== false).reduce((s, k) => s + (parseFloat(k.betrag) || 0), 0);
    const erg = { da: !!(ring && ring._chart && bar && bar._chart),
      ring: ring && ring._chart ? ring._chart.data.datasets[0].data[0] : null, soll,
      kats: bar && bar._chart ? bar._chart.data.labels.length : 0, anzKat: state.budgetKat.length,
      zahl: /\d/.test(document.getElementById('bg-total-spent').textContent),
      breit: document.querySelector('.bg-blick').scrollWidth <= document.querySelector('.bg-blick').clientWidth + 1 };
    _trackDeletion(9830001, 'kosten'); state.kosten = state.kosten.filter(k => k.id !== 9830001);
    return erg;
  });
  const p = [];
  if (!r.da) return 'Grafik fehlt';
  if (Math.abs(r.ring - r.soll) > 0.01) p.push(`Ring zeigt ${r.ring}, erwartet ${r.soll}`);
  if (r.kats !== r.anzKat) p.push(`Balken: ${r.kats} statt ${r.anzKat} Kategorien`);
  if (!r.zahl) p.push('Zahlen fehlen');
  if (!r.breit) p.push('Grafik ragt über den Rand');
  return p.join(' · ');
});
await scenario('Zahlungstermine: verständlicher Text statt „Abschlagszahlungen"', async () => {
  const t = await page.evaluate(() => { showPage('zahlungsplan'); return document.getElementById('page-zahlungsplan').innerText; });
  return /Abschlagszahlung/.test(t) ? 'Text „Abschlagszahlungen" noch da' : '';
});

await scenario('Zeitplan: Datum tippen (Computer) im Abschnitt-Fenster – vollständiges Datum gespeichert, Zeitraum-Text aktuell', async () => {
  // Am Computer tippt man das Datum ein (am Handy kommt ein Kalender) -> eigenes Desktop-Fenster
  const d = await boot({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  let r, waehrend;
  try {
    await d.page.evaluate(() => { showPage('planung'); planAddSection(); document.getElementById('pla-name').value = 'Tipptest'; });
    await d.page.waitForTimeout(400);
    const feld = d.page.locator('#pla-von');
    await feld.focus();
    await feld.pressSequentially('01012027', { delay: 40 });
    waehrend = await d.page.evaluate(() => document.activeElement && document.activeElement.type);
    await d.page.evaluate(() => _plAbschnittSpeichern());
    await d.page.waitForTimeout(400);
    r = await d.page.evaluate(() => { const s = state.gantt[state.gantt.length - 1];
      const erg = { name: s.name, start: s.start, text: document.querySelector(`#plan-timeline .pl-sec[data-sec="${s.id}"] .pl-range`)?.textContent || '' };
      state.gantt.pop(); renderZeitplan(); return erg; });
    if (d.errors.length) r.fehler = d.errors.join(' · ');
  } finally { await d.ctx.close(); }
  const p = [];
  if (r.fehler) p.push('JS-Fehler: ' + r.fehler);
  if (waehrend !== 'date') p.push('Fokus ging beim Tippen verloren');
  if (r.name !== 'Tipptest' || r.start !== '2027-01-01') p.push(`gespeichert: ${r.name} ${r.start}`);
  if (!/1\.1\.2027/.test(r.text)) p.push(`Zeitraum-Text nicht aktualisiert: ${r.text.trim()}`);
  return p.join(' · ');
});
await scenario('Zeitplan: Punkt lässt sich verschieben (auch „Ohne Abschnitt"), falsche Zuordnung rückgängig', async () => {
  const r = await page.evaluate(async () => {
    showPage('planung');
    const m = state.meilensteine.find(x => x.id === 4003), alt = m.ganttId;
    // Verschieben geht jetzt über das Termin-Fenster (Auswahl „Abschnitt“)
    _plTerminOeffnen(4003);
    const sel = document.getElementById('plt-abschnitt');
    if (!sel || ![...sel.options].some(o => o.value === 'ohne')) return { fehlt: true };
    sel.value = 'ohne'; _plTerminSpeichern();
    renderZeitplan();   // darf NICHT automatisch zurueckgeordnet werden
    const ohne = !!document.querySelector('#plan-timeline .pl-ohne .pl-item[data-item="4003"]');
    const sel2 = document.querySelector('#plan-timeline .pl-ohne .pl-item[data-item="4003"] select.pl-assign');
    sel2.value = '4104'; sel2.dispatchEvent(new Event('change', { bubbles: true }));
    const verschoben = String(m.ganttId) === '4104' && !!document.querySelector('#plan-timeline .pl-sec[data-sec="4104"] .pl-item[data-item="4003"]');
    m.ganttId = alt; renderZeitplan();
    // Namen nur als ganzes Wort/Wortanfang: „Bau" greift nicht bei „Baugenehmigung"
    state.gantt.push({ id: 4199, name: 'Bau', start: '', end: '' });
    state.meilensteine.push({ id: 4198, name: 'Baugenehmigung', datum: '', status: 'offen' }, { id: 4197, name: 'Dachstuhl fertig', datum: '' });
    // kaputtes Datum (z.B. von der KI) darf die Seite nicht leeren
    state.gantt.push({ id: 4196, name: 'Kaputt', start: '2026-3-5', end: '' });
    let fehler = '';
    try { renderZeitplan(); } catch (e) { fehler = e.message; }
    const zu = _plZuordnen();
    const bau = _plAbschnittVon(state.meilensteine.find(x => x.id === 4198), zu), dach = _plAbschnittVon(state.meilensteine.find(x => x.id === 4197), zu);
    state.meilensteine = state.meilensteine.filter(x => x.id !== 4198 && x.id !== 4197); state.gantt = state.gantt.filter(g => g.id !== 4199 && g.id !== 4196);
    renderZeitplan();
    return { ohne, verschoben, bau, dach, fehler, karten: document.querySelectorAll('#plan-timeline .pl-sec').length };
  });
  if (r.fehlt) return 'keine Verschieben-Auswahl bei den Punkten';
  const p = [];
  if (!r.ohne) p.push('„Ohne Abschnitt" wird sofort wieder automatisch zugeordnet');
  if (!r.verschoben) p.push('Zuordnen aus „Ohne Abschnitt" klappt nicht');
  if (r.bau) p.push('„Baugenehmigung" landete im Abschnitt „Bau"');
  if (String(r.dach) !== '4102') p.push(`„Dachstuhl fertig" nicht bei „Dach" (${r.dach})`);
  if (r.fehler) p.push('Absturz bei kaputtem Datum: ' + r.fehler);
  return p.join(' · ');
});
await scenario('Bautagebuch: automatischer Wetter-Abruf überschreibt Getipptes nicht, „Abrufen" schon', async () => {
  const r = await page.evaluate(async () => {
    const altFetch = window.fetch, alt = showToast, adr = state.settings.address;
    window.fetch = async (u) => ({ json: async () => String(u).includes('geocoding') ? { results: [{ name: 'Wels', latitude: 48.16, longitude: 14.03 }] } : { current: { weathercode: 61, temperature_2m: 7.4 } } });
    showToast = () => {};
    try {
      state.settings.address = '4600 Wels';
      showPage('tagebuch'); openModal('modal-tagebuch');
      document.getElementById('tb-temp').value = '12';   // selbst eingetragen, bevor der Abruf fertig ist
      await new Promise(res => setTimeout(res, 900));
      const auto = { temp: document.getElementById('tb-temp').value, wetter: document.getElementById('tb-weather').value };
      await fetchWetter(true);
      const manuell = { temp: document.getElementById('tb-temp').value, wetter: document.getElementById('tb-weather').value };
      return { auto, manuell };
    } finally {
      window.fetch = altFetch; showToast = alt; state.settings.address = adr;
      const m = document.getElementById('modal-tagebuch'); m._dirty = false; closeModal('modal-tagebuch');
    }
  });
  const p = [];
  if (r.auto.temp !== '12') p.push(`getippte Temperatur überschrieben (${r.auto.temp})`);
  if (!/Regen/.test(r.auto.wetter)) p.push(`Wetter nicht automatisch gesetzt (${r.auto.wetter})`);
  if (r.manuell.temp !== '7.4') p.push(`„Abrufen" setzt die Temperatur nicht (${r.manuell.temp})`);
  return p.join(' · ');
});
await scenario('Budget: Ring im Datenschutz-Modus verborgen, ohne Budget kein voller Ring, Titel auf Englisch', async () => {
  const r = await page.evaluate(() => {
    showPage('budget');
    document.body.classList.add('privacy-mode');
    const ring = document.querySelector('.bg-ring'), cs = getComputedStyle(ring);
    const verborgen = /blur/.test(cs.filter) && cs.pointerEvents === 'none';
    document.body.classList.remove('privacy-mode');
    const altKat = state.budgetKat; state.budgetKat = [];
    renderBudget();
    const c = document.getElementById('bg-ring-chart')._chart;
    const ohne = { mitte: document.getElementById('bg-ring-pct').textContent, daten: c ? c.data.datasets[0].data.join(',') : '' };
    state.budgetKat = altKat;
    setLang('en', false); showPage('budget');
    const en = document.querySelector('.bg-blick .table-title').textContent + ' | ' + document.querySelector('#bg-kat-grafik .bg-zl').textContent;
    setLang('de', false); showPage('budget');
    return { verborgen, ohne, en };
  });
  const p = [];
  if (!r.verborgen) p.push('Ring zeigt Beträge im Datenschutz-Modus');
  if (r.ohne.mitte !== '–' || (r.ohne.daten && r.ohne.daten !== '0,1')) p.push(`ohne Budget: Mitte „${r.ohne.mitte}", Ring ${r.ohne.daten}`);
  if (/Budget auf einen Blick|Geplant und ausgegeben/.test(r.en)) p.push('Englisch: ' + r.en);
  return p.join(' · ');
});

await scenario('Zeitplan am Computer (dunkel): ein Punkt = eine Zeile, kompakt, keine Eingabe-Balken', async () => {
  const d = await boot({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  let r;
  try {
    r = await d.page.evaluate(() => {
      document.body.classList.add('dark-mode'); showPage('planung');
      const tl = document.getElementById('plan-timeline');
      const zeilen = [...tl.querySelectorAll('.pl-item')].map(it => {
        const mitte = el => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
        const k = mitte(it.querySelector('.pl-stbtn')), n = mitte(it.querySelector('.pl-iname')), dt = mitte(it.querySelector('.pl-idate'));
        return Math.max(Math.abs(k - n), Math.abs(dt - n));
      });
      const bg = el => getComputedStyle(el).backgroundColor;
      const durchsichtig = [tl.querySelector('.pl-iname'), tl.querySelector('.pl-secname'), tl.querySelector('.pl-addrow input')]
        .every(el => /rgba\(0, 0, 0, 0\)|transparent/.test(bg(el)));
      return { breite: tl.getBoundingClientRect().width, versatz: Math.max(...zeilen), anzahl: zeilen.length, durchsichtig };
    });
    if (d.errors.length) r.fehler = d.errors.join(' · ');
  } finally { await d.ctx.close(); }
  const p = [];
  if (r.fehler) p.push('JS-Fehler: ' + r.fehler);
  if (r.breite > 861) p.push(`Zeitplan ${Math.round(r.breite)} px breit`);
  if (!r.anzahl || r.versatz > 10) p.push(`Status, Name und Datum nicht in einer Zeile (Versatz ${Math.round(r.versatz)} px)`);
  if (!r.durchsichtig) p.push('Eingabefelder zeigen im Dunkelmodus einen Balken');
  return p.join(' · ');
});
await scenario('Zeitplan am Handy: nichts ragt über den Rand', async () => {
  const r = await page.evaluate(() => { showPage('planung'); const tl = document.getElementById('plan-timeline');
    return [...tl.querySelectorAll('.pl-item, .pl-sechead')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1).length; });
  return r ? `${r} Zeilen ragen über den Rand` : '';
});

await scenario('Kostenentwicklung: Kategorien mit Namen (nicht „€0, €1"), App-Schrift, Ring mit Summe + Liste', async () => {
  if (!CHART) return '';
  const r = await page.evaluate(async () => {
    showPage('kostenchart');
    const tab = m => [...document.querySelectorAll('#page-kostenchart .chart-tab')].find(b => b.getAttribute('onclick').includes(m));
    tab('category').click(); await new Promise(res => setTimeout(res, 300));
    const kats = [...new Set(state.kosten.filter(_imBudget).map(k => k.kat))];
    const top = [...document.querySelectorAll('#top-list .kc-name')].map(e => e.textContent);
    const liste = [...document.querySelectorAll('#kc-cat-list .kc-name')].map(e => e.textContent);
    const ring = document.getElementById('cost-cat-chart')?._chart;
    const summe = document.getElementById('kc-cat-sum')?.textContent || '';
    const schrift = window.Chart ? String(Chart.defaults.font.family) : '';
    tab('monthly').click(); await new Promise(res => setTimeout(res, 300));
    const balken = document.getElementById('cost-chart')._chart;
    const ticks = balken ? balken.scales.y.ticks.map(t => t.label).join(' ') : '';
    return { kats, top, liste, ring: !!ring, rand: ring ? ring.data.datasets[0].borderColor : '', summe, schrift, ticks,
      breit: document.getElementById('page-kostenchart').scrollWidth <= innerWidth + 1 };
  });
  const p = [];
  if (!r.top.length || r.top.some(n => /^€\d/.test(n)) || !r.top.every(n => r.kats.includes(n))) p.push(`Top-Liste: ${r.top.join(', ') || 'leer'}`);
  if (r.liste.length !== r.kats.length) p.push(`Legende ${r.liste.length} statt ${r.kats.length} Kategorien`);
  if (!r.ring || !/\d/.test(r.summe)) p.push('Ring/Summe fehlt');
  if (/^#1a1814$/i.test(r.rand)) p.push('schwarzer Rand am Ring');
  if (!/Hanken/.test(r.schrift)) p.push(`Diagramm-Schrift: ${r.schrift}`);
  if (/€\d/.test(r.ticks.replace(/\s/g, '')) && !/€ /.test(r.ticks)) p.push('Achse ohne Kurzformat');
  if (!r.breit) p.push('Seite ragt über den Rand');
  return p.join(' · ');
});

// ── Aufgaben wie Todoist: Heute/Demnächst, Kategorien, Unteraufgaben, Wiederholung ──
const TK_AUFRAEUMEN = `window.__tkWeg = ids => { const s = new Set(ids.map(String)); state.aufgaben = state.aufgaben.filter(t => !s.has(String(t.id))); };`;
await page.evaluate(TK_AUFRAEUMEN);
await scenario('Aufgaben: „Heute" zeigt heute Fälliges, Überfälliges extra oben, nichts aus der Zukunft', async () => {
  const r = await page.evaluate(() => {
    const h = today();
    state.aufgaben.push({ id: 9900001, name: 'TK alt', prio: 'Mittel', status: 'Offen', datum: _tkPlusTage(h, -3) },
      { id: 9900002, name: 'TK heute', prio: 'Hoch', status: 'Offen', datum: h, time: '07:30' },
      { id: 9900003, name: 'TK später', prio: 'Mittel', status: 'Offen', datum: _tkPlusTage(h, 4) });
    showPage('aufgaben'); tkZeige('heute');
    const gruppen = [...document.querySelectorAll('#task-list-container .tk-gruppe')].map(g => ({ kopf: g.querySelector('.tk-gkopf').textContent, ids: [...g.querySelectorAll('.tk-row')].map(x => x.dataset.task) }));
    const ueber = gruppen.find(g => /Überfällig/.test(g.kopf)), heu = gruppen.find(g => /Heute/.test(g.kopf));
    const zeit = document.querySelector('#task-list-container .tk-row[data-task="9900002"]')?.innerText || '';
    __tkWeg([9900001, 9900002, 9900003]);
    return { ueber: ueber && ueber.ids, heu: heu && heu.ids, alle: gruppen.flatMap(g => g.ids), zeit };
  });
  const p = [];
  if (!r.ueber || !r.ueber.includes('9900001')) p.push('Überfälliges fehlt im Block „Überfällig"');
  if (!r.heu || !r.heu.includes('9900002') || r.heu.includes('9900001')) p.push('„Heute" falsch befüllt');
  if (r.alle.includes('9900003')) p.push('Zukünftiges steht in „Heute"');
  if (!/07:30/.test(r.zeit)) p.push('Uhrzeit nicht sichtbar');
  return p.join(' · ');
});
await scenario('Aufgaben: „Demnächst" nach Tagen gruppiert, Schnell-Anlegen setzt das Datum des Tages', async () => {
  const r = await page.evaluate(() => {
    const h = today(), d3 = _tkPlusTage(h, 3);
    state.aufgaben.push({ id: 9900011, name: 'TK in drei Tagen', prio: 'Mittel', status: 'Offen', datum: d3 },
      { id: 9900012, name: 'TK überfällig', prio: 'Mittel', status: 'Offen', datum: _tkPlusTage(h, -1) });
    showPage('aufgaben'); tkZeige('demnaechst');
    const grp = [...document.querySelectorAll('#task-list-container .tk-gruppe')].find(g => g.querySelector('.tk-row[data-task="9900011"]'));
    const kopf = grp ? grp.querySelector('.tk-gkopf').textContent : '';
    const ueber = !!document.querySelector('#task-list-container .tk-row[data-task="9900012"]');
    tkSchnellTag(d3);
    const inp = document.querySelector(`#task-list-container .tk-add[data-tag="${d3}"] input`);
    inp.value = 'TK schnell am Tag'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const neu = state.aufgaben.find(t => t.name === 'TK schnell am Tag');
    const erg = { kopf, soll: _tkTagMon(d3), ueber, neuDatum: neu && neu.datum, d3, karten: !!grp && grp.classList.contains('tk-spalte') && !!grp.querySelector('.tk-card .tk-row[data-task="9900011"]') };
    __tkWeg([9900011, 9900012, neu && neu.id].filter(Boolean));
    return erg;
  });
  const p = [];
  if (!r.kopf.includes(r.soll)) p.push(`Tag-Überschrift „${r.kopf}"`);
  if (!r.karten) p.push('Demnächst nicht als Spalten mit Karten');
  if (r.ueber) p.push('Überfälliges steht in „Demnächst"');
  if (r.neuDatum !== r.d3) p.push(`Schnell angelegt mit Datum ${r.neuDatum}`);
  return p.join(' · ');
});
await scenario('Aufgaben: Kategorie anlegen, umbenennen, darin anlegen, löschen → Aufgaben in den Eingang', async () => {
  const r = await page.evaluate(async () => {
    showPage('aufgaben');
    const vorher = (state.aufgabenKat || []).length;
    tkKatNeu();
    const k = state.aufgabenKat[state.aufgabenKat.length - 1];
    const ansicht = tkAnsicht === 'kat:' + k.id;
    const name = document.getElementById('tk-kat-name');
    name.value = 'Garten'; name.dispatchEvent(new Event('change', { bubbles: true }));
    const inp = document.querySelector('#task-list-container .tk-add-haupt input');
    inp.value = 'Rasen säen'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const t = state.aufgaben.find(x => x.name === 'Rasen säen');
    const inKat = t && String(t.katId) === String(k.id) && !!document.querySelector(`#task-list-container .tk-row[data-task="${t.id}"]`);
    const navName = [...document.querySelectorAll('#tk-nav .tk-nav-item')].some(b => b.textContent.includes('Garten'));
    window.showConfirm = async () => true;
    await tkKatLoeschen(k.id);
    window.showConfirm = window.__echtesConfirm;
    const weg = !(state.aufgabenKat || []).some(x => x.id === k.id) && !!state._deletedIds[String(k.id)];
    tkZeige('eingang');
    const imEingang = !t.katId && !!document.querySelector(`#task-list-container .tk-row[data-task="${t.id}"]`);
    __tkWeg([t.id]);
    return { neu: state.aufgabenKat.length === vorher, ansicht, inKat, navName, weg, imEingang, nameNeu: k.name };
  });
  const p = [];
  if (!r.ansicht) p.push('neue Kategorie wird nicht angezeigt');
  if (r.nameNeu !== 'Garten' || !r.navName) p.push('Umbenennen klappt nicht');
  if (!r.inKat) p.push('Schnell-Anlegen landet nicht in der Kategorie');
  if (!r.weg) p.push('Kategorie nicht gelöscht (oder ohne Grabstein)');
  if (!r.imEingang) p.push('Aufgabe nach dem Löschen nicht im Eingang');
  return p.join(' · ');
});
await scenario('Aufgaben: Unteraufgaben „1/3", Hauptaufgabe abhaken = alles erledigt, Löschen räumt alles auf', async () => {
  const r = await page.evaluate(async () => {
    state.aufgaben.push({ id: 9900021, name: 'TK Haupt', prio: 'Hoch', status: 'Offen', datum: '', notiz: 'Haupt-Notiz' },
      { id: 9900022, name: 'TK Unter 1', prio: 'Mittel', status: 'Erledigt', datum: '', parentId: 9900021 },
      { id: 9900023, name: 'TK Unter 2', prio: 'Mittel', status: 'Offen', datum: '', parentId: 9900021, notiz: 'Unter-Notiz' },
      { id: 9900024, name: 'TK Unter 3', prio: 'Mittel', status: 'Offen', datum: '', parentId: 9900021 });
    _syncTaskNotiz(_tkFind(9900021)); _syncTaskNotiz(_tkFind(9900023));
    showPage('aufgaben'); tkZeige('eingang');
    const btn = document.querySelector('#task-list-container .tk-row[data-task="9900021"] .tk-sub-btn');
    const zaehler = btn ? btn.textContent : '';
    const eingerueckt = !!document.querySelector('#task-list-container .tk-kinder .tk-row[data-task="9900023"]');
    toggleTask(9900021);
    const alleErl = [9900021, 9900022, 9900023, 9900024].every(id => _tkFind(id).status === 'Erledigt');
    toggleTask(9900021);
    const nurHaupt = _tkFind(9900021).status === 'Offen' && _tkFind(9900023).status === 'Erledigt';
    window.showConfirm = async () => true;
    await deleteTask(9900021);
    window.showConfirm = window.__echtesConfirm;
    const rest = [9900021, 9900022, 9900023, 9900024].filter(id => _tkFind(id)).length;
    const notizen = state.notizen.filter(n => [9900021, 9900023].includes(n.__taskId)).length;
    const steine = ['9900021', '9900024'].every(id => state._deletedIds[id]);
    return { zaehler, eingerueckt, alleErl, nurHaupt, rest, notizen, steine };
  });
  const p = [];
  if (!/1\/3/.test(r.zaehler)) p.push(`Zähler „${r.zaehler}"`);
  if (!r.eingerueckt) p.push('Unteraufgaben nicht eingerückt unter der Hauptaufgabe');
  if (!r.alleErl) p.push('Hauptaufgabe abhaken erledigt nicht alle Unteraufgaben');
  if (!r.nurHaupt) p.push('Wieder öffnen öffnet mehr als die Hauptaufgabe');
  if (r.rest || r.notizen || !r.steine) p.push(`Löschen: ${r.rest} Aufgaben, ${r.notizen} Notizen übrig`);
  return p.join(' · ');
});
await scenario('Aufgaben: Wiederholung springt auf den nächsten Termin (wöchentlich, Monatsende), Unteraufgaben wieder offen', async () => {
  const r = await page.evaluate(() => {
    const h = today();
    const woche = _tkNaechsterTermin(h, 'woechentlich');
    const monat = _tkNaechsterTermin('2027-01-31', 'monatlich');
    const schalt = _tkNaechsterTermin('2028-01-31', 'monatlich');
    const alt = _tkNaechsterTermin('2020-03-15', 'monatlich');
    const werktag = _tkNaechsterTermin('2027-01-08', 'werktags');   // Freitag -> Montag
    state.aufgaben.push({ id: 9900031, name: 'TK wöchentlich', prio: 'Mittel', status: 'Offen', datum: h, time: '08:00', wdh: 'woechentlich' },
      { id: 9900032, name: 'TK wöchentlich Unter', prio: 'Mittel', status: 'Erledigt', datum: '', parentId: 9900031 });
    showPage('aufgaben');
    toggleTask(9900031);
    const t = _tkFind(9900031), u = _tkFind(9900032);
    const erg = { woche, soll: _tkPlusTage(h, 7), monat, schalt, alt, h, werktag, datum: t.datum, status: t.status, time: t.time, unter: u.status };
    __tkWeg([9900031, 9900032]);
    return erg;
  });
  const p = [];
  if (r.woche !== r.soll) p.push(`wöchentlich: ${r.woche}`);
  if (r.monat !== '2027-02-28' || r.schalt !== '2028-02-29') p.push(`Monatsende: ${r.monat} / ${r.schalt}`);
  if (!(r.alt > r.h)) p.push(`alter Termin rutscht nicht in die Zukunft: ${r.alt}`);
  if (r.werktag !== '2027-01-11') p.push(`werktags: ${r.werktag}`);
  if (r.datum !== r.soll || r.status !== 'Offen' || r.time !== '08:00') p.push(`nach dem Abhaken: ${r.datum} ${r.status} ${r.time}`);
  if (r.unter !== 'Offen') p.push('Unteraufgabe nicht wieder offen');
  return p.join(' · ');
});
await scenario('Aufgaben: Fenster speichert Kategorie, Wiederholung und Unteraufgaben; Bearbeiten ohne Änderung behält alles', async () => {
  const r = await page.evaluate(async () => {
    showPage('aufgaben');
    const k = _tkKatAnlegen('TK Fenster-Kat');
    tkZeige('kat:' + k.id);
    tkNeu();
    const vorbelegt = document.getElementById('t-kat').value === String(k.id);
    document.getElementById('t-name').value = 'TK aus dem Fenster';
    _selectValue(document.getElementById('t-wdh'), 'monatlich'); onTaskWdhChange();
    const datumGesetzt = !!document.getElementById('t-datum').value;
    const ui = document.getElementById('t-unter-neu');
    ui.value = 'TK Teil A'; tkModalUnterAdd(ui); ui.value = 'TK Teil B'; tkModalUnterAdd(ui);
    await saveTask();
    const t = state.aufgaben.find(x => x.name === 'TK aus dem Fenster');
    const kinder = _tkKinder(t.id);
    const vor = JSON.stringify({ ...t, _updatedAt: 0 });
    editTask(t.id); await saveTask();
    const nach = JSON.stringify({ ..._tkFind(t.id), _updatedAt: 0 });
    editTask(kinder[0].id);
    const katVersteckt = document.getElementById('t-kat-row').style.display === 'none';
    await saveTask();
    const kindBleibt = String(_tkFind(kinder[0].id).parentId) === String(t.id) && String(_tkFind(kinder[0].id).katId) === String(k.id);
    const ids = [t.id, ...kinder.map(x => x.id)];
    __tkWeg(ids); state.aufgabenKat = state.aufgabenKat.filter(x => x !== k);
    return { vorbelegt, datumGesetzt, kat: String(t.katId) === String(k.id), wdh: t.wdh, kinder: kinder.map(x => x.name).sort().join(','), gleich: vor === nach, katVersteckt, kindBleibt };
  });
  const p = [];
  if (!r.vorbelegt) p.push('Kategorie im Fenster nicht vorbelegt');
  if (!r.datumGesetzt) p.push('Wiederholung ohne Datum setzt kein Datum');
  if (!r.kat || r.wdh !== 'monatlich') p.push(`gespeichert: Kategorie ${r.kat}, Wiederholung ${r.wdh}`);
  if (r.kinder !== 'TK Teil A,TK Teil B') p.push(`Unteraufgaben: ${r.kinder}`);
  if (!r.gleich) p.push('Bearbeiten ohne Änderung verändert die Aufgabe');
  if (!r.katVersteckt || !r.kindBleibt) p.push('Unteraufgabe bearbeiten verliert Hauptaufgabe/Kategorie');
  return p.join(' · ');
});
await scenario('Aufgaben am Handy: Ansichten als wischbare Leiste, nichts ragt über den Rand', async () => {
  const r = await page.evaluate(() => {
    showPage('aufgaben'); tkZeige('kat:3101');
    const nav = document.getElementById('tk-nav'), cs = getComputedStyle(nav);
    const ueber = [...document.querySelectorAll('#page-aufgaben .tk-row, #page-aufgaben .tk-kopfzeile')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length;
    tkZeige('heute');
    return { reihe: cs.flexDirection === 'row' && /auto|scroll/.test(cs.overflowX), ueber, seite: document.documentElement.scrollWidth <= innerWidth + 1 };
  });
  const p = [];
  if (!r.reihe) p.push('Navigation nicht als wischbare Leiste');
  if (r.ueber || !r.seite) p.push(`${r.ueber} Zeilen ragen über den Rand`);
  return p.join(' · ');
});
await scenario('Aufgaben am Computer (dunkel): zwei Spalten, Eingabefelder ohne Balken', async () => {
  const d = await boot({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  let r;
  try {
    r = await d.page.evaluate(() => {
      document.body.classList.add('dark-mode'); showPage('aufgaben'); tkZeige('kat:3101');
      const nav = document.getElementById('tk-nav').getBoundingClientRect(), list = document.getElementById('task-list-container').getBoundingClientRect();
      const bg = el => getComputedStyle(el).backgroundColor;
      const felder = [document.querySelector('#page-aufgaben .tk-add input'), document.getElementById('tk-kat-name')];
      return { spalten: nav.right <= list.left && Math.abs(nav.top - list.top) < 140, durchsichtig: felder.every(el => el && /rgba\(0, 0, 0, 0\)|transparent/.test(bg(el))) };
    });
    if (d.errors.length) r.fehler = d.errors.join(' · ');
  } finally { await d.ctx.close(); }
  const p = [];
  if (r.fehler) p.push('JS-Fehler: ' + r.fehler);
  if (!r.spalten) p.push('Navigation und Liste nicht nebeneinander');
  if (!r.durchsichtig) p.push('Eingabefelder mit Balken im Dunkelmodus');
  return p.join(' · ');
});

await scenario('Aufgaben: mehrere Unteraufgaben hintereinander per Enter, keine Doppel in „Heute"', async () => {
  await page.evaluate(() => {
    state.aufgaben.push({ id: 9900041, name: 'TK Eltern überfällig', prio: 'Mittel', status: 'Offen', datum: _tkPlusTage(_tkHeute(), -2) },
      { id: 9900042, name: 'TK Kind heute', prio: 'Mittel', status: 'Offen', datum: _tkHeute(), parentId: 9900041 });
    showPage('aufgaben'); tkZeige('eingang'); tkUnterNeu(9900041);
  });
  await page.keyboard.type('TK U1'); await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  await page.keyboard.type('TK U2'); await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const kinder = _tkKinder(9900041).map(k => k.name).sort();
    tkZeige('heute');
    const doppelt = document.querySelectorAll('#task-list-container .tk-row[data-task="9900042"]').length;
    __tkWeg([9900041, ..._tkKinder(9900041).map(k => k.id)]);
    return { kinder, doppelt };
  });
  const p = [];
  if (!(r.kinder.includes('TK U1') && r.kinder.includes('TK U2'))) p.push(`angelegt: ${r.kinder.join(', ')}`);
  if (r.doppelt !== 1) p.push(`Unteraufgabe ${r.doppelt}× in „Heute"`);
  return p.join(' · ');
});
await scenario('Aufgaben: Personen-Filter, Fenster-Eingaben, Kategorie-Abbruch, Farben, alte Wiederholung', async () => {
  const r = await page.evaluate(async () => {
    const k = _tkKatAnlegen('TK Filter-Kat');
    state.aufgaben.push({ id: 9900051, name: 'TK Haupt ohne Person', prio: 'Mittel', status: 'Offen', datum: '', katId: k.id },
      { id: 9900052, name: 'TK Unter für Zoe', prio: 'Mittel', status: 'Offen', datum: '', katId: k.id, parentId: 9900051, person: 'Zoe' });
    showPage('aufgaben'); tkZeige('kat:' + k.id); setTaskPersonFilter('Zoe');
    const filterOk = !!document.querySelector('#task-list-container .tk-row[data-task="9900051"]');
    setTaskPersonFilter('');
    // Unteraufgabe nur eingetippt (ohne Enter) und Speichern
    editTask(9900051);
    document.getElementById('t-unter-neu').value = 'TK nur getippt';
    // „+ Neue Kategorie…" waehlen und abbrechen -> Kategorie bleibt
    const sel = document.getElementById('t-kat');
    const altPrompt = window.showPrompt; window.showPrompt = async () => null;
    sel.value = '__neu'; await tkKatAuswahl(sel);
    window.showPrompt = altPrompt;
    const katBleibt = sel.value === String(k.id);
    await saveTask();
    const getippt = _tkKinder(9900051).some(x => x.name === 'TK nur getippt');
    const katGespeichert = String(_tkFind(9900051).katId) === String(k.id);
    // boesartige Farbe aus synchronisierten Daten
    k.color = 'red" onmouseover="alert(1)'; renderTasks();
    const injiziert = !!document.querySelector('#page-aufgaben [onmouseover*="alert"]');
    // sehr alter Termin bei taeglicher Wiederholung
    const alt = _tkNaechsterTermin('2000-01-01', 'taeglich');
    __tkWeg([9900051, ..._tkKinder(9900051).map(x => x.id)]); state.aufgabenKat = state.aufgabenKat.filter(x => x !== k); tkZeige('heute');
    return { filterOk, katBleibt, getippt, katGespeichert, injiziert, alt, heute: _tkHeute() };
  });
  const p = [];
  if (!r.filterOk) p.push('Hauptaufgabe verschwindet, obwohl eine Unteraufgabe zur Person passt');
  if (!r.getippt) p.push('nur eingetippte Unteraufgabe geht beim Speichern verloren');
  if (!r.katBleibt || !r.katGespeichert) p.push('Abbruch bei „Neue Kategorie" verschiebt in den Eingang');
  if (r.injiziert) p.push('Farbe kann Attribute einschleusen');
  if (!(r.alt > r.heute)) p.push(`alter Termin bleibt in der Vergangenheit: ${r.alt}`);
  return p.join(' · ');
});
await scenario('Aufgaben: „Heute" nach Ortszeit (nicht UTC) – auch kurz nach Mitternacht', async () => {
  // Zeitzone waehlen, in der jetzt schon/noch ein anderer Kalendertag ist als in UTC
  const zone = new Date().getUTCHours() >= 10 ? 'Pacific/Kiritimati' : 'Pacific/Pago_Pago';
  const d = await boot({ timezoneId: zone });
  let r;
  try {
    r = await d.page.evaluate(() => {
      const lokal = new Date().toLocaleDateString('sv');   // JJJJ-MM-TT in Ortszeit
      showPage('aufgaben'); tkZeige('heute');
      const kopf = [...document.querySelectorAll('#task-list-container .tk-gkopf')].map(g => g.textContent).join(' | ');
      const inp = document.querySelector('#task-list-container .tk-add-haupt input');
      inp.value = 'TK Ortszeit'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      const t = state.aufgaben.find(x => x.name === 'TK Ortszeit');
      return { lokal, utc: new Date().toISOString().slice(0, 10), kopf, datum: t && t.datum, soll: _tkTagMon(lokal) };
    });
  } finally { await d.ctx.close(); }
  const p = [];
  if (r.lokal === r.utc) return '';   // (kein Unterschied in dieser Minute – nichts zu pruefen)
  if (r.datum !== r.lokal) p.push(`Schnell-Anlegen in „Heute" speichert ${r.datum} statt ${r.lokal}`);
  if (!r.kopf.includes(r.soll)) p.push(`Überschrift „${r.kopf}" statt ${r.soll}`);
  return p.join(' · ');
});
await scenario('Aufgaben: wiederkehrende Hauptaufgabe verschiebt die Termine ihrer Unteraufgaben mit', async () => {
  const r = await page.evaluate(() => {
    const h = _tkHeute();
    state.aufgaben.push({ id: 9900061, name: 'TK Wochenputz', prio: 'Mittel', status: 'Offen', datum: h, wdh: 'woechentlich' },
      { id: 9900062, name: 'TK Fenster', prio: 'Mittel', status: 'Erledigt', datum: _tkPlusTage(h, -1), parentId: 9900061 });
    toggleTask(9900061);
    const k = _tkFind(9900062), erg = { datum: k.datum, soll: _tkPlusTage(h, 6), status: k.status };
    __tkWeg([9900061, 9900062]);
    return erg;
  });
  return (r.datum === r.soll && r.status === 'Offen') ? '' : `Unteraufgabe: ${r.datum} (${r.status}), erwartet ${r.soll}`;
});

await scenario('Aufgaben: „Demnächst" am Computer als Tages-Spalten nebeneinander, Uhrzeit statt doppeltem Datum', async () => {
  const d = await boot({ viewport: { width: 1920, height: 1000 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  let r;
  try {
    r = await d.page.evaluate(() => {
      showPage('aufgaben'); tkZeige('demnaechst');
      const sp = [...document.querySelectorAll('#task-list-container .tk-spalte')].slice(0, 3).map(e => e.getBoundingClientRect());
      const nebeneinander = sp.length === 3 && sp[1].left > sp[0].right && Math.abs(sp[1].top - sp[0].top) < 2;
      const erste = document.querySelector('#task-list-container .tk-spalte .tk-gkopf')?.textContent || '';
      const estrich = document.querySelector('#task-list-container .tk-row[data-task="3002"]')?.innerText || '';
      const symbole = [...document.querySelectorAll('#tk-nav .tk-nav-item .tk-ic')].slice(0, 3).every(e => e.querySelector('svg'));
      // auch mit (fast) leeren Tagen: Bereich nutzt die Hoehe und die Breite
      const vorher = state.aufgaben; state.aufgaben = state.aufgaben.filter(t => t.id === 3002); renderTasks();
      const b = document.querySelector('#task-list-container .tk-board').getBoundingClientRect();
      const rand = document.querySelector('#page-aufgaben .page-header').getBoundingClientRect().right;
      const breite = rand - b.right, hoehe = b.height; state.aufgaben = vorher; renderTasks();
      return { nebeneinander, erste, estrich, symbole, hoehe, breite };
    });
    if (d.errors.length) r.fehler = d.errors.join(' · ');
  } finally { await d.ctx.close(); }
  const p = [];
  if (r.fehler) p.push('JS-Fehler: ' + r.fehler);
  if (!r.nebeneinander) p.push('Spalten nicht nebeneinander');
  if (!/Heute/.test(r.erste)) p.push(`erste Spalte „${r.erste}" (Heute fehlt)`);
  if (!/16:00/.test(r.estrich) || /📅/.test(r.estrich)) p.push(`Karte zeigt „${r.estrich.replace(/\n/g, ' ')}"`);
  if (!r.symbole) p.push('Navigation noch mit Emoji-Symbolen');
  if (r.hoehe < 440) p.push(`Bereich nur ${Math.round(r.hoehe)} px hoch`);
  if (r.breite > 6) p.push(`Bereich endet ${Math.round(r.breite)} px vor dem rechten Rand`);
  return p.join(' · ');
});

await scenario('Englisch: Zeitplan-Knopf, Budget, Kostenentwicklung, Bautagebuch-Auswertung, Zahlungstermine', async () => {
  const r = await page.evaluate(() => {
    state.zahlungen = state.zahlungen || [];
    state.zahlungen.push({ id: 9910001, beschr: '<b>TK Rate</b>', kat: 'Rohbau', faellig: _tkPlusTage(today(), 3), betrag: 100, status: 'Offen' });
    setLang('en', false);
    const texte = {};
    showPage('planung'); texte.zeitplan = document.getElementById('plan-header-btns').innerText;
    showPage('budget'); texte.budget = document.getElementById('page-budget').innerText;
    showPage('kostenchart'); texte.kosten = document.getElementById('top-list').innerText;
    showPage('tagebuch'); try { switchDiaryTab('summary', document.getElementById('diary-tab-summary')); } catch (e) {}
    texte.tagebuch = document.getElementById('page-tagebuch').innerText;
    showPage('zahlungsplan'); texte.zahlung = document.getElementById('page-zahlungsplan').innerText;
    const fett = !!document.querySelector('#page-zahlungsplan b');
    setLang('de', false); showPage('dashboard');
    state.zahlungen = state.zahlungen.filter(z => z.id !== 9910001);
    return { texte, fett };
  });
  const p = [];
  const deutsch = { zeitplan: /\+ Abschnitt\b/, budget: /Buchungen|zum Öffnen|Kategorien\b|Gesamtbudget|\bRohbau\b(?! NEU)/, kosten: /\bRohbau\b(?! NEU)/,
    tagebuch: /Arbeitsstunden gesamt|über alle Einträge|Stunden nach Arbeiter|Alle Einträge/, zahlung: /Fällig:|In \d+ Tagen/ };
  for (const [k, re] of Object.entries(deutsch)) { const t = r.texte[k] || '', m = t.match(re); if (m) p.push(`${k}: „${t.slice(Math.max(0, m.index - 60), m.index + 30).replace(/\n/g, ' ')}"`); }
  if (r.fett) p.push('Zahlungstermin-Text wird als HTML ausgeführt');
  return p.join(' · ');
});

await scenario('Zeitplan: Anzeigen verändert keine Daten; Abschnitt löschen nimmt die angezeigten Punkte mit', async () => {
  const r = await page.evaluate(async () => {
    state.gantt.push({ id: 4190, name: 'TK Garten', start: '2031-01-01', end: '2031-12-31' });
    state.meilensteine.push({ id: 4191, name: 'TK Hecke', datum: '2031-05-01', status: 'offen' });
    const vorher = JSON.stringify(state.meilensteine);
    let gespeichert = 0; const altSave = window.save; window.save = (...a) => { gespeichert++; return altSave(...a); };
    showPage('planung');
    window.save = altSave;
    const unveraendert = JSON.stringify(state.meilensteine) === vorher && gespeichert === 0;
    const angezeigt = !!document.querySelector('#plan-timeline .pl-sec[data-sec="4190"] .pl-item[data-item="4191"]');
    window.showConfirm = async () => true;
    await planDelSection(4190);
    window.showConfirm = window.__echtesConfirm;
    const mitWeg = !state.meilensteine.some(m => m.id === 4191) && !!state._deletedIds['4191'];
    state.meilensteine = state.meilensteine.filter(m => m.id !== 4191); state.gantt = state.gantt.filter(g => g.id !== 4190);
    return { unveraendert, angezeigt, mitWeg };
  });
  const p = [];
  if (!r.unveraendert) p.push('Anzeigen hat Punkte verändert/gespeichert');
  if (!r.angezeigt) p.push('Punkt nicht im passenden Abschnitt angezeigt');
  if (!r.mitWeg) p.push('Löschen des Abschnitts ließ den angezeigten Punkt stehen');
  return p.join(' · ');
});
await scenario('Alte App v1.2: übernommene Eigenleistung bleibt außerhalb des Budgets; Unteraufgabe behält Hauptaufgabe', async () => {
  const r = await page.evaluate(async () => {
    state.eigenleistungen = [{ id: 98300, datum: '2026-08-01', beschr: 'Selbst', kat: state.budgetKat[0].name, wert: 700, _migriert: true }];
    // so sieht die Ausgabe aus, nachdem die alte App sie bearbeitet hat (imBudget/ausEigenleistung fehlen)
    const k = { id: 983007, datum: '2026-08-01', beschr: 'Selbst', kat: state.budgetKat[0].name, mwst: 0, netto: 700, betrag: 700, status: 'Bezahlt' };
    const imBudget = _imBudget(k);
    state.eigenleistungen = [];
    // Unteraufgabe bearbeiten, deren Hauptaufgabe (noch) nicht da ist
    state.aufgaben.push({ id: 9920001, name: 'TK Waise', prio: 'Mittel', status: 'Offen', datum: '', parentId: 99999999 });
    editTask(9920001); await saveTask();
    const parent = (_tkFind(9920001) || {}).parentId;
    state.aufgaben = state.aufgaben.filter(t => t.id !== 9920001);
    return { imBudget, parent };
  });
  const p = [];
  if (r.imBudget) p.push('übernommene Eigenleistung zählt wieder ins Budget');
  if (String(r.parent) !== '99999999') p.push(`Unteraufgabe verlor die Hauptaufgabe (${r.parent})`);
  return p.join(' · ');
});
await scenario('iPhone-App: Foto/Datei „Herunterladen" öffnet das Teilen-Menü statt festzustecken', async () => {
  const r = await page.evaluate(async () => {
    const altCap = window.Capacitor, aufrufe = [];
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {
      Filesystem: { writeFile: async o => { aufrufe.push('write:' + o.path); return { uri: 'file:///cache/' + o.path }; }, appendFile: async () => {}, getUri: async o => ({ uri: 'file:///cache/' + o.path }) },
      Share: { share: async o => { aufrufe.push('share:' + o.url); } } } };
    let klick = 0; const altClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { klick++; };
    try {
      document.getElementById('lightbox-img').src = 'data:image/png;base64,iVBORw0KGgo=';
      document.getElementById('lightbox-title').textContent = 'Baustelle Tag 1';
      downloadLightboxPhoto();
      await new Promise(res => setTimeout(res, 100));
      return { aufrufe, klick };
    } finally { window.Capacitor = altCap; HTMLAnchorElement.prototype.click = altClick; }
  });
  if (r.klick) return 'nutzt <a download> in der App';
  return r.aufrufe.some(a => a.startsWith('share:file:///cache/Baustelle_Tag_1')) ? '' : `kein Teilen: ${r.aufrufe.join(', ')}`;
});

await scenario('Ausgabenliste: nach Kategorie filtern, Anzahl + Summe der Auswahl, „Ohne Kategorie"', async () => {
  const r = await page.evaluate(() => {
    state.kosten.push({ id: 9930001, datum: '2026-10-02', beschr: 'TK ohne Kat', kat: '', mwst: 20, netto: 10, betrag: 12, status: 'Bezahlt' });
    showPage('kosten');
    const sel = document.getElementById('kosten-filter-kat');
    if (!sel) return { fehlt: true };
    const rand = document.querySelector('#kosten-ausgaben-panel .table-wrap').getBoundingClientRect().right;
    const passt = ['kosten-filter-kat', 'kosten-search'].every(id => document.getElementById(id).getBoundingClientRect().right <= rand + 1);
    const kat = state.kosten.find(k => k.kat).kat;
    sel.value = kat; sel.dispatchEvent(new Event('change'));
    const zeilen = [...document.querySelectorAll('#kosten-table tr')].filter(tr => !tr.querySelector('td[colspan]')).length;
    const soll = state.kosten.filter(k => k.kat === kat).length;
    const info = document.getElementById('kosten-filter-info').innerText;
    const summe = fmt(state.kosten.filter(k => k.kat === kat && k.status !== 'Storniert').reduce((a, k) => a + (parseFloat(k.betrag) || 0), 0));
    sel.value = '__ohne'; sel.dispatchEvent(new Event('change'));
    const ohne = [...document.querySelectorAll('#kosten-table tr')].filter(tr => !tr.querySelector('td[colspan]')).length;
    sel.value = ''; sel.dispatchEvent(new Event('change'));
    state.kosten = state.kosten.filter(k => k.id !== 9930001); renderKosten();
    return { zeilen, soll, info, summe, ohne, passt };
  });
  if (r.fehlt) return 'kein Kategorie-Filter';
  const p = [];
  if (r.zeilen !== r.soll) p.push(`${r.zeilen} Zeilen statt ${r.soll}`);
  if (!r.info.includes(String(r.soll)) || !r.info.replace(/\s/g, '').includes(r.summe.replace(/\s/g, ''))) p.push(`Info „${r.info}"`);
  if (r.ohne !== 1) p.push(`„Ohne Kategorie" zeigt ${r.ohne} Zeilen`);
  if (!r.passt) p.push('Filter/Suche ragen am Handy über den Rand');
  return p.join(' · ');
});
await scenario('Rechnung scannen: KI-Kategorie wird vorbelegt, wenn sie zu einer eigenen passt – sonst leer und Pflicht', async () => {
  let kat = '';
  const ki = rt => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text',
    text: JSON.stringify({ beschreibung: 'TK Scan', anbieter: 'Fa', datum: '2026-10-05', netto: 100, mwst_prozent: 20, brutto: 120, kategorie: kat }) }] }) });
  await page.route('**/api/ki', ki);
  const erg = [];
  try {
    for (const [vorschlag, soll] of [['Sanitär', 'Sanitär'], ['sanitär & bad', 'Sanitär'], ['Gartenmöbel', ''], ['', '']]) {
      kat = vorschlag;
      const r = await page.evaluate(async () => {
        showPage('kosten'); openModal('modal-rechnung-scan');
        const prompt = { text: '' };
        const altFetch = window.fetch;
        window.fetch = (u, o) => { try { prompt.text = JSON.parse(o.body).messages[0].content.find(c => c.type === 'text').text; } catch (e) {} return altFetch(u, o); };
        const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; cv.getContext('2d').fillRect(0, 0, 40, 40);
        const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg'));
        try { await _processScanFile(new File([blob], 'r.jpg', { type: 'image/jpeg' })); }
        finally { window.fetch = altFetch; }
        for (let i = 0; i < 40 && document.getElementById('scan-result').style.display !== 'block'; i++) await new Promise(res => setTimeout(res, 100));
        const wert = document.getElementById('scan-kat').value;
        const vorher = state.kosten.length;
        await confirmRechnungScan();
        const gebucht = state.kosten.length - vorher;
        if (gebucht) { const k = state.kosten[state.kosten.length - 1]; state.kosten = state.kosten.filter(x => x !== k); }
        const m = document.getElementById('modal-rechnung-scan'); m._dirty = false; closeModal('modal-rechnung-scan');
        return { wert, gebucht, eigeneListe: getKatList().every(n => prompt.text.includes(n.replace(/"/g, "'"))), fehlt: getKatList().filter(n => !prompt.text.includes(n.replace(/"/g, "'"))) };
      });
      if (r.wert !== soll) erg.push(`„${vorschlag}" → „${r.wert}" statt „${soll}"`);
      if (!soll && r.gebucht) erg.push(`ohne Kategorie eingebucht („${vorschlag}")`);
      if (soll && !r.gebucht) erg.push(`mit Kategorie nicht eingebucht („${vorschlag}")`);
      if (!r.eigeneListe) erg.push('KI bekommt nicht die eigenen Kategorien: ' + r.fehlt.join(', '));
    }
  } finally { await page.unroute('**/api/ki', ki); }
  return [...new Set(erg)].join(' · ');
});

await scenario('Aufgaben: „Neu planen" verschiebt angezeigte überfällige Aufgaben auf heute (nur mit Bestätigung)', async () => {
  const r = await page.evaluate(async () => {
    const h = _tkHeute(), alt = _tkPlusTage(h, -5);
    state.aufgaben.push({ id: 9940001, name: 'TK alt Zoe 1', prio: 'Mittel', status: 'Offen', datum: alt, time: '07:15', wdh: 'woechentlich', person: 'Zoe' },
      { id: 9940002, name: 'TK alt Zoe 2', prio: 'Mittel', status: 'Offen', datum: _tkPlusTage(h, -1), person: 'Zoe' },
      { id: 9940003, name: 'TK alt Max', prio: 'Mittel', status: 'Offen', datum: alt, person: 'Max' });
    showPage('aufgaben'); tkZeige('heute'); setTaskPersonFilter('Zoe');
    const knopf = document.querySelector('#task-list-container .tk-neuplanen');
    const navTexte = [...document.querySelectorAll('#tk-nav .tk-nav-item .tk-nl')].slice(0, 3).map(e => e.textContent).join(' | ');
    const knopfText = knopf ? knopf.textContent.trim() : '';
    if (!knopf) { setTaskPersonFilter(''); state.aufgaben = state.aufgaben.filter(t => ![9940001, 9940002, 9940003].includes(t.id)); return { fehlt: true }; }
    window.showConfirm = async () => false; await tkNeuPlanen();
    const abbruchOk = _tkFind(9940001).datum === alt;
    window.showConfirm = async () => true; await tkNeuPlanen();
    window.showConfirm = window.__echtesConfirm;
    const a = _tkFind(9940001), b = _tkFind(9940002), c = _tkFind(9940003);
    const blockWeg = !document.querySelector('#task-list-container .tk-neuplanen');
    setTaskPersonFilter('');
    state.aufgaben = state.aufgaben.filter(t => ![9940001, 9940002, 9940003].includes(t.id)); renderTasks();
    return { abbruchOk, a: [a.datum, a.time, a.wdh], b: b.datum, c: c.datum, h, alt, blockWeg, navTexte, knopfText };
  });
  if (r.fehlt) return 'kein Knopf „Neu planen"';
  const p = [];
  if (!r.abbruchOk) p.push('Abbrechen hat trotzdem verschoben');
  if (r.a[0] !== r.h || r.b !== r.h) p.push(`angezeigte nicht auf heute: ${r.a[0]}, ${r.b}`);
  if (r.a[1] !== '07:15' || r.a[2] !== 'woechentlich') p.push('Uhrzeit/Wiederholung verloren');
  if (r.c !== r.alt) p.push('Aufgabe einer anderen Person mitverschoben');
  if (!r.blockWeg) p.push('Block „Überfällig" bleibt');
  if (r.navTexte !== 'Heute | Kommende Tage | Ohne Kategorie' || r.knopfText !== 'Auf heute verschieben') p.push(`Namen: ${r.navTexte} / ${r.knopfText}`);
  return p.join(' · ');
});

await scenario('iPhone-App: Hinweis „Neue Version verfügbar" nur bei wirklich neuerer App-Store-Version', async () => {
  const r = await page.evaluate(async () => {
    const altCap = window.Capacitor, altFetch = window.fetch, offen = [];
    let store = '1.4', abfragen = 0;
    const altOpen = window.open; window.open = u => { offen.push(u); return null; };
    window.fetch = async (u, o) => String(u).includes('/api/app-version')
      ? (abfragen++, new Response(JSON.stringify({ version: store, url: 'https://apps.apple.com/at/app/planory/id1', id: 1 }), { status: 200 }))
      : altFetch(u, o);
    const reset = () => { ['planoryStoreVer', 'planoryUpdateSpaeter'].forEach(k => localStorage.removeItem(k)); document.getElementById('update-hinweis')?.remove(); };
    const da = () => !!document.getElementById('update-hinweis');
    try {
      const erg = {};
      reset(); window.Capacitor = undefined; await _pruefeAppUpdate(); erg.web = da();
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { App: { getInfo: async () => ({ version: '1.3', build: '7' }) } } };
      reset(); await _pruefeAppUpdate(); erg.neuer = da();
      erg.text = document.getElementById('update-hinweis')?.innerText || '';
      document.querySelector('#update-hinweis .btn-primary')?.click(); erg.geoeffnet = offen[0] || '';
      reset(); await _pruefeAppUpdate(); document.querySelector('#update-hinweis .btn-ghost')?.click();
      await _pruefeAppUpdate(); erg.nachSpaeter = da();
      reset(); store = '1.3'; await _pruefeAppUpdate(); erg.gleich = da();
      reset(); store = '1.2.9'; await _pruefeAppUpdate(); erg.aelter = da();
      reset(); store = '1.10'; await _pruefeAppUpdate(); erg.zweistellig = da();
      const vorher = abfragen; document.getElementById('update-hinweis')?.remove(); await _pruefeAppUpdate(); erg.gemerkt = abfragen === vorher;
      return erg;
    } finally { reset(); window.Capacitor = altCap; window.fetch = altFetch; window.open = altOpen; }
  });
  const p = [];
  if (r.web) p.push('Hinweis auch im Web');
  if (!r.neuer || !/1\.4/.test(r.text)) p.push(`kein Hinweis bei neuerer Version (${r.text})`);
  if (!/apps\.apple\.com/.test(r.geoeffnet)) p.push('„Jetzt aktualisieren" öffnet nicht den App Store');
  if (r.nachSpaeter) p.push('„Später" wirkt nicht');
  if (r.gleich || r.aelter) p.push('Hinweis obwohl keine neuere Version');
  if (!r.zweistellig) p.push('1.10 nicht als neuer als 1.3 erkannt');
  if (!r.gemerkt) p.push('App Store wird bei jedem Öffnen abgefragt');
  return p.join(' · ');
});

await scenario('Aufgaben: Aufklapp-Pfeil links, Linien-Symbole statt Emojis bei den Aktionen', async () => {
  const r = await page.evaluate(() => {
    showPage('aufgaben'); tkZeige('kat:3101');
    const row = document.querySelector('#task-list-container .tk-row[data-task="3006"]');
    const pfeil = row && row.querySelector('.tk-klapp');
    const vorher = !!document.querySelector('#task-list-container .tk-kinder .tk-row[data-task="3008"]');
    pfeil?.click();
    const nachher = !!document.querySelector('#task-list-container .tk-kinder .tk-row[data-task="3008"]');
    const pfeil2 = document.querySelector('#task-list-container .tk-row[data-task="3006"] .tk-klapp');
    const aria = pfeil2 ? pfeil2.getAttribute('aria-expanded') : null;
    pfeil2?.click();
    const akt = [...document.querySelectorAll('#task-list-container .tk-row[data-task="3006"] .tk-act button')];
    const emojis = akt.map(b => b.textContent.trim()).filter(Boolean);
    return { pfeil: !!pfeil, vorher, nachher, aria, svg: akt.length === 3 && akt.every(b => b.querySelector('svg')), emojis, leer: !!document.querySelector('#task-list-container .tk-row[data-task="3003"] .tk-klapp-leer') };
  });
  const p = [];
  if (!r.pfeil) p.push('kein Aufklapp-Pfeil bei Aufgabe mit Unteraufgaben');
  if (r.vorher === r.nachher || r.aria !== String(r.nachher)) p.push(`Pfeil klappt nicht (${r.vorher} → ${r.nachher}, aria ${r.aria})`);
  if (!r.svg || r.emojis.length) p.push(`Aktionen: ${r.emojis.join(' ') || 'keine Symbole'}`);
  if (!r.leer) p.push('Aufgaben ohne Unteraufgaben nicht bündig');
  return p.join(' · ');
});

await scenario('Listen: jede zweite Zeile abgesetzt (Computer), Bearbeiten/Löschen als Linien-Symbole', async () => {
  const d = await boot({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  let r;
  try {
    r = await d.page.evaluate(() => {
      showPage('kosten');
      const rows = [...document.querySelectorAll('#kosten-table tr')].filter(tr => !tr.querySelector('td[colspan]'));
      const bg = tr => getComputedStyle(tr.querySelector('td')).backgroundColor;
      const zebra = rows.length >= 3 && bg(rows[0]) !== bg(rows[1]) && bg(rows[0]) === bg(rows[2]);
      const knoepfe = [...document.querySelectorAll('#kosten-table .action-btn')];
      const emojis = knoepfe.filter(b => /✏️|🗑/.test(b.textContent)).length;
      const svg = knoepfe.length > 0 && knoepfe.every(b => b.querySelector('svg'));
      const ueberall = [...document.querySelectorAll('.action-btn')].filter(b => /^(✏️|🗑)$/.test(b.textContent.trim())).length;
      const brutto = rows[0] ? [...rows[0].querySelectorAll('td')].find(td => /€/.test(td.textContent) && td.getAttribute('style')?.includes('JetBrains')) : null;
      let einzeilig = true;
      if (brutto) { const rg = document.createRange(); rg.selectNodeContents(brutto); einzeilig = new Set([...rg.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size <= 1; }
      return { zebra, emojis, svg, ueberall, einzeilig };
    });
  } finally { await d.ctx.close(); }
  const p = [];
  if (!r.zebra) p.push('keine abwechselnde Zeilenfarbe');
  if (r.emojis || !r.svg) p.push(`Ausgaben-Knöpfe noch mit Emoji (${r.emojis})`);
  if (r.ueberall) p.push(`${r.ueberall} Emoji-Knöpfe auf anderen Seiten`);
  if (!r.einzeilig) p.push('Betrag bricht um');
  return p.join(' · ');
});

await scenario('Fotos hinzufügen (Bautagebuch/Mängel/Doku): ein Tipp öffnet die Auswahl genau einmal, Seite bleibt bedienbar', async () => {
  await page.evaluate(() => {
    window.__dateiKlicks = {};
    const orig = HTMLInputElement.prototype.click;
    window.__origInputClick = orig;
    HTMLInputElement.prototype.click = function () {
      if (this.type === 'file') { window.__dateiKlicks[this.id] = (window.__dateiKlicks[this.id] || 0) + 1; if (window.__dateiKlicks[this.id] > 50) return; }
      return orig.call(this);
    };
  });
  const p = [];
  for (const [modal, input] of [['modal-tagebuch', 'tb-photo-input'], ['modal-mangel', 'mg-photo-input'], ['modal-doku', 'dk-photo-input']]) {
    const da = await page.evaluate(([m, i]) => { if (!document.getElementById(i)) return false; openModal(m); return true; }, [modal, input]);
    if (!da) { p.push(`${input} fehlt`); continue; }
    await page.waitForTimeout(250);
    await page.evaluate(i => document.getElementById(i).parentElement.click(), input);
    await page.waitForTimeout(400);
    const r = await page.evaluate(([m, i]) => { const n = window.__dateiKlicks[i] || 0; closeModal(m); return n; }, [modal, input]);
    if (r !== 1) p.push(`${input}: ${r}× geöffnet`);
    await page.waitForTimeout(250);
  }
  const lebt = await Promise.race([page.evaluate(() => { HTMLInputElement.prototype.click = window.__origInputClick; return 1 + 1; }), new Promise(r => setTimeout(() => r(0), 3000))]);
  if (lebt !== 2) p.push('Seite reagiert nicht mehr');
  return p.join(' · ');
});

await scenario('Löschen von Plan, Foto und Album setzt Grabsteine (kommt nach Neustart nicht zurück)', async () => {
  const r = await page.evaluate(async () => {
    const vorher = window.showConfirm; window.showConfirm = async () => true;
    try {
      state.grundrisse = [{ id: 'gr-t1', name: 'EG', bildUrl: '', pins: [{ id: 'pin1', fotos: [] }] }];
      state.fotoAlben = [{ id: 'alb-t1', title: 'Rohbau' }];
      state.fotos = [{ id: 'fo-t1', albumId: 'alb-t1', url: '' }, { id: 'fo-t2', albumId: 'alb-t1', url: '' }, { id: 'fo-t3', albumId: '', url: '' }];
      await deleteGrundriss('gr-t1');
      await deletePhoto('fo-t3');
      deleteAlbumData('alb-t1');
      const d = state._deletedIds || {};
      return ['gr-t1', 'fo-t1', 'fo-t2', 'fo-t3', 'alb-t1'].filter(id => !d[id]).concat(state.grundrisse.length ? ['Plan noch da'] : []);
    } finally { window.showConfirm = vorher; }
  });
  return r.length ? 'ohne Grabstein: ' + r.join(', ') : '';
});

await scenario('Offenes Fenster: Seite dahinter scrollt nicht mit, danach wieder an derselben Stelle', async () => {
  await page.evaluate(() => { showPage('kosten'); window.scrollTo(0, 400); });
  await page.waitForTimeout(150);
  const y0 = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => openModal('modal-tagebuch'));
  await page.waitForTimeout(300);
  const offen = await page.evaluate(() => ({ klasse: document.documentElement.classList.contains('fenster-offen'),
    ov: getComputedStyle(document.body).overflow, os: getComputedStyle(document.querySelector('#modal-tagebuch .modal')).overscrollBehaviorY }));
  // ans Ende des Fensters und darueber hinaus wischen
  await page.mouse.move(195, 500);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(40); }
  // Seite ist waehrend der Sperre festgestellt (position:fixed, top = -Scrollposition)
  const yOffen = await page.evaluate(() => Math.round(-document.body.getBoundingClientRect().top));
  await page.evaluate(() => closeModal('modal-tagebuch'));
  await page.waitForTimeout(400);
  const zu = await page.evaluate(() => ({ klasse: document.documentElement.classList.contains('fenster-offen'), y: window.scrollY }));
  await page.evaluate(() => window.scrollTo(0, 0));
  const p = [];
  if (!offen.klasse || offen.ov !== 'hidden') p.push(`Seite nicht gesperrt (overflow ${offen.ov})`);
  if (offen.os !== 'contain') p.push('Fenster gibt das Scrollen weiter');
  if (yOffen !== y0) p.push(`Seite dahinter bewegt (${y0} → ${yOffen})`);
  if (zu.klasse) p.push('Sperre bleibt nach dem Schließen');
  if (zu.y !== y0) p.push(`Scroll-Position verloren (${y0} → ${zu.y})`);
  return p.join(' · ');
});

// ── Probeabo: angemeldetes Konto nachstellen (eigener Browser-Kontext, Abo-Zeile frei wählbar) ──
async function alsKonto(p, erstellt, zeile) {
  await p.evaluate(([c, z]) => {
    _demoMode = false;
    document.body.classList.remove('demo-aktiv');
    document.getElementById('demo-banner').style.display = 'none';
    currentUser = { id: 'u-probe', email: 'probe@test.at', created_at: c };
    ['_userPlan', '_hatteAbo', '_aboProbe', '_probeGratis'].forEach(k => { window[k] = undefined; });
    const orig = supa.from;
    supa.from = t => { if (t !== 'subscriptions') return orig(t);
      const o = { select() { return o; }, eq() { return o; }, maybeSingle: async () => ({ data: z, error: null }) }; return o; };
  }, [erstellt, zeile]);
}
const PA = () => {
  const o = document.getElementById('probeabo-overlay');
  const t = id => (document.getElementById(id)?.textContent || '').replace(/\s+/g, ' ').trim();
  return { plan: window._userPlan, offen: !!o?.classList.contains('open'), sperre: document.documentElement.classList.contains('fenster-offen'),
    jahrAn: document.getElementById('pa-plan-jahr')?.getAttribute('aria-pressed'), monatAn: document.getElementById('pa-plan-monat')?.getAttribute('aria-pressed'),
    jahr: t('pa-plan-jahr'), monat: t('pa-plan-monat'), recht: t('pa-recht'), titel: t('pa-titel'), start: t('pa-start'),
    agb: !!document.querySelector('#pa-recht a[href="agb.html"]'), wieder: !![...document.querySelectorAll('#probeabo-inhalt button')].find(b => /wiederherstellen/.test(b.textContent)),
    breit: o ? o.scrollWidth - innerWidth : 0 };
};

await scenario('Probeabo: neues Konto ohne Abo sieht nach dem Onboarding das Gratismonat-Fenster, Jahresabo vorausgewählt', async () => {
  const d = await boot();
  const f = [];
  try {
    await alsKonto(d.page, '2026-10-25T08:00:00Z', null);
    const beimLaden = await d.page.evaluate(() => { _initialCloudLoad = true; window._userPlan = 'ohneAbo'; _probeaboPruefen();
      const o = document.getElementById('probeabo-overlay').classList.contains('open'); _initialCloudLoad = false; window._userPlan = undefined; return o; });
    if (beimLaden) f.push('erscheint schon vor der Onboarding-Entscheidung (erstes Laden)');
    await d.page.evaluate(() => { document.getElementById('onboarding-overlay').style.display = 'flex'; });
    await d.page.evaluate(() => loadUserPlan());
    const waehrendOb = await d.page.evaluate(PA);
    if (waehrendOb.plan !== 'ohneAbo') f.push('Status ' + waehrendOb.plan);
    if (waehrendOb.offen) f.push('erscheint schon während des Onboardings');
    await d.page.evaluate(() => { document.getElementById('onboarding-overlay').style.display = 'none'; _probeaboPruefen(); });
    await d.page.waitForTimeout(200);
    const r = await d.page.evaluate(PA);
    if (!r.offen || !r.sperre) f.push('Fenster nicht offen/Seite nicht gesperrt');
    if (r.jahrAn !== 'true' || r.monatAn !== 'false') f.push('Jahresabo nicht vorausgewählt');
    if (!/30 Tage gratis, danach 28,99 € \/ Jahr/.test(r.jahr) || !/2,42 € pro Monat/.test(r.jahr)) f.push('Jahr: ' + r.jahr);
    if (!/30 Tage gratis, danach 3,99 € \/ Monat/.test(r.monat)) f.push('Monat: ' + r.monat);
    if (!/verlängert sich automatisch/.test(r.recht) || !/vor Ende des Gratismonats gekündigt, zahlst du nichts/.test(r.recht) || !r.agb) f.push('Pflichttext/AGB: ' + r.recht);
    if (r.titel !== 'Starte deinen Gratismonat' || r.start !== 'Gratismonat starten') f.push(`Titel/Knopf: ${r.titel} / ${r.start}`);
    if (r.breit > 1) f.push(`ragt ${r.breit}px über den Rand`);
    const toastOben = await d.page.evaluate(() => { showToast('Prüfmeldung', 'warning');
      const t = [...document.body.children].reverse().find(e => e.textContent === 'Prüfmeldung');
      return !!t && +getComputedStyle(t).zIndex > +getComputedStyle(document.getElementById('probeabo-overlay')).zIndex; });
    if (!toastOben) f.push('Meldungen (z. B. „Käufe wiederherstellen“) liegen hinter dem Fenster');
    const gesperrt = await d.page.evaluate(() => { const ok = requireSub(); return { ok, offen: document.getElementById('probeabo-overlay').classList.contains('open'), pw: document.getElementById('modal-paywall').classList.contains('open') }; });
    if (gesperrt.ok || !gesperrt.offen || gesperrt.pw) f.push('Eintragen nicht gesperrt bzw. falsches Fenster');
    await d.page.click('#pa-plan-monat');
    await d.page.evaluate(() => { window.startStripeCheckout = p => { window.__checkout = p; }; });
    await d.page.click('#pa-start');
    const m = await d.page.evaluate(() => ({ an: document.getElementById('pa-plan-monat').getAttribute('aria-pressed'), co: window.__checkout }));
    if (m.an !== 'true' || m.co !== 'monthly') f.push(`Monatsabo-Wahl → ${m.co}`);
    const en = await d.page.evaluate(() => { _lang = 'en'; _paRender(); const t = document.getElementById('pa-plan-monat').textContent.replace(/\s+/g, ' '); _lang = 'de'; _paRender(); return t; });
    if (!/30 days free, then €3\.99 \/ month/.test(en)) f.push('Englisch: ' + en);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
  } finally { await d.ctx.close(); }
  return f.join(' · ');
});

await scenario('Probeabo: „Erst die Demo ansehen“ öffnet die Demo, „Demo beenden“ führt zurück', async () => {
  const d = await boot();
  const f = [];
  try {
    await alsKonto(d.page, '2026-10-25T08:00:00Z', null);
    await d.page.evaluate(() => loadUserPlan());
    await d.page.evaluate(() => { _cloudLoadedOk = false; });
    await d.page.click('.pa-demo');
    await d.page.waitForTimeout(200);
    if (!(await d.page.evaluate(() => document.getElementById('probeabo-overlay').classList.contains('open') && !sessionStorage.getItem('planoryDemoVomKonto'))))
      f.push('ohne gesicherte Cloud trotzdem gewechselt');
    await d.page.evaluate(() => { _cloudLoadedOk = true; window.syncToCloud = async () => {}; localStorage.setItem('bauplan_projects', '"KONTO"'); });
    await Promise.all([d.page.waitForNavigation(), d.page.click('.pa-demo')]);
    await d.page.waitForFunction(() => typeof _demoMode !== 'undefined' && _demoMode && state.kosten.length > 0, null, { timeout: 15000 });
    const cache = await d.page.evaluate(() => { save(); return localStorage.getItem('bauplan_projects'); });
    if (cache !== '"KONTO"') f.push('Demo überschreibt den lokalen Speicher des Kontos');
    const demo = await d.page.evaluate(() => ({ flag: sessionStorage.getItem('planoryDemoVomKonto'), offen: document.getElementById('probeabo-overlay').classList.contains('open') }));
    if (demo.flag !== '1' || demo.offen) f.push('Demo: ' + JSON.stringify(demo));
    await Promise.all([d.page.waitForNavigation(), d.page.evaluate(() => setTimeout(exitDemo, 0))]);
    await d.page.waitForTimeout(800);
    const zur = await d.page.evaluate(() => ({ flag: sessionStorage.getItem('planoryDemoVomKonto'), demo: location.search.includes('demo') }));
    if (zur.flag || zur.demo) f.push('Demo beenden: ' + JSON.stringify(zur));
  } finally { await d.ctx.close(); }
  return f.join(' · ');
});

await scenario('Probeabo: ältere Konten wie bisher, beendetes Abo = Nur-Lesen, Stripe-Gratismonat zählt als Pro', async () => {
  const d = await boot();
  const f = [];
  try {
    const lauf = async (erstellt, zeile) => { await alsKonto(d.page, erstellt, zeile); await d.page.evaluate(() => loadUserPlan()); await d.page.waitForTimeout(100);
      return d.page.evaluate(() => ({ ...(() => { const o = document.getElementById('probeabo-overlay'); return { plan: window._userPlan, offen: o.classList.contains('open') }; })(),
        banner: document.getElementById('readonly-banner').style.display, ende: document.getElementById('plan-period-end').textContent })); };
    // Ältere Konten (vor dem 21.10.2026) haben 30 Tage ab Registrierung gratis – das späteste solche Konto
    // (20.10.) ist bis 19.11.2026 im Gratismonat; danach gibt es diesen Fall nicht mehr.
    if (Date.now() < Date.parse('2026-11-19T08:00:00Z')) {
      const a = await lauf('2026-10-20T08:00:00Z', null);
      if (a.plan !== 'trial' || a.offen) f.push('altes Konto im Gratismonat: ' + JSON.stringify(a));
    }
    const b = await lauf('2026-08-01T08:00:00Z', null);
    if (b.plan !== 'expired' || b.offen || b.banner !== '') f.push('altes Konto nach dem Gratismonat: ' + JSON.stringify(b));
    const c = await lauf('2026-10-25T08:00:00Z', { plan: 'free', status: 'canceled', stripe_subscription_id: 'sub_1' });
    if (c.plan !== 'expired' || c.offen) f.push('neues Konto nach gekündigtem Abo: ' + JSON.stringify(c));
    await d.page.evaluate(() => { window._userPlan = 'ohneAbo'; openProbeabo(); });
    const e = await lauf('2026-10-25T08:00:00Z', { plan: 'pro', status: 'trialing', current_period_end: '2026-11-24T09:00:00Z', stripe_subscription_id: 'sub_1' });
    if (e.plan !== 'pro' || e.offen) f.push('Stripe-Gratismonat: ' + JSON.stringify(e));
    if (!/Gratismonat bis 24\.11\.2026/.test(e.ende)) f.push('Hinweis Gratismonat fehlt: ' + e.ende);
    // iPhone-Abo-Prüfung nicht erreichbar → nicht aussperren (könnte ein zahlendes iPhone-Konto sein)
    await d.page.evaluate(() => { supa.auth.getSession = async () => ({ data: { session: { access_token: 'tok' } } }); });
    // Rueckfall: dann direkt in der Tabelle apple_subscriptions nachsehen
    await d.page.evaluate(() => { const orig = supa.from; window.__appleDb = { fehler: true };
      supa.from = t => { if (t !== 'apple_subscriptions') return orig(t);
        const o = { select() { return o; }, eq() { return o; }, maybeSingle: async () => window.__appleDb.fehler ? { data: null, error: { message: 'x' } } : { data: window.__appleDb.zeile, error: null } }; return o; }; });
    const g = await lauf('2026-10-25T08:00:00Z', null);
    if (g.plan !== 'trial' || g.offen) f.push('Prüfung UND Datenbank nicht erreichbar → gesperrt: ' + JSON.stringify(g));
    await d.page.evaluate(() => { window.__appleDb = { fehler: false, zeile: null }; });
    const h = await lauf('2026-10-25T08:00:00Z', null);
    if (h.plan !== 'ohneAbo') f.push('Prüfung nicht erreichbar, kein iPhone-Abo → trotzdem frei (Fall David): ' + JSON.stringify(h));
    await d.page.evaluate(() => { window.__appleDb = { fehler: false, zeile: { status: 'trialing', period_type: 'trial', expires_at: '2099-01-01T00:00:00Z', sandbox: false } }; });
    const k = await lauf('2026-10-25T08:00:00Z', null);
    if (k.plan !== 'pro' || k.offen) f.push('iPhone-Probeabo aus der Datenbank nicht erkannt: ' + JSON.stringify(k));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
  } finally { await d.ctx.close(); }
  return f.join(' · ');
});

await scenario('Probeabo iPhone: Apples Gratismonat wird angezeigt – ohne Anspruch der normale Preis', async () => {
  const d = await boot();
  const f = [];
  try {
    await alsKonto(d.page, '2026-10-25T08:00:00Z', null);
    const lauf = st => d.page.evaluate(async st => {
      const prod = (id, preis, wert) => ({ identifier: id, priceString: preis, price: wert, currencyCode: 'EUR',
        introPrice: { price: 0, priceString: '0,00 €', period: 'P1M', periodUnit: 'MONTH', periodNumberOfUnits: 1, cycles: 1 } });
      const P = { getOfferings: async () => ({ current: { annual: { identifier: '$rc_annual', product: prod('pro_jahr', '28,99 €', 28.99) },
                                                          monthly: { identifier: '$rc_monthly', product: prod('pro_monat', '3,99 €', 3.99) } } }),
                  checkTrialOrIntroductoryPriceEligibility: async () => ({ pro_jahr: { status: st }, pro_monat: { status: st } }) };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', registerPlugin: () => P };
      _rcOffering = null; _paNative = null; _paPlan = 'jahr'; window._userPlan = 'ohneAbo';
      await openProbeabo();
      const t = id => (document.getElementById(id)?.textContent || '').replace(/\s+/g, ' ').trim();
      return { jahr: t('pa-plan-jahr'), monat: t('pa-plan-monat'), recht: t('pa-recht'), titel: t('pa-titel'), start: t('pa-start'),
        wieder: !![...document.querySelectorAll('#probeabo-inhalt button')].find(b => /wiederherstellen/.test(b.textContent)),
        agb: !!document.querySelector('#pa-recht a[href="agb.html"]'), eula: !!document.querySelector('#pa-recht a[href*="stdeula"]') };
    }, st);
    const a = await lauf(2);
    if (!/1 Monat gratis, danach 28,99 € \/ Jahr/.test(a.jahr) || !/2,42/.test(a.jahr)) f.push('Jahr: ' + a.jahr);
    if (!/1 Monat gratis, danach 3,99 € \/ Monat/.test(a.monat)) f.push('Monat: ' + a.monat);
    if (!/Apple-Account/.test(a.recht) || !/24 Stunden/.test(a.recht) || !a.eula || a.agb) f.push('Apple-Pflichttext: ' + a.recht);
    if (!a.wieder) f.push('„Käufe wiederherstellen“ fehlt');
    const b = await lauf(1);
    if (/gratis/i.test(b.jahr + b.monat + b.titel) || !/Jahresabo 28,99 € \/ Jahr ≈ 2,42 € pro Monat/.test(b.jahr) || b.start !== 'Abo abschließen') f.push('ohne Anspruch: ' + JSON.stringify(b));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
  } finally { await d.ctx.close(); }
  return f.join(' · ');
});

await scenario('Fälligkeiten: ein ruhiges Erinnerungs-Kärtchen („heute fällig“) statt oranger Warn-Meldungen, einmal pro Tag', async () => {
  const r = await page.evaluate(async () => {
    const tag = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const alt = { ms: state.meilensteine, z: state.zahlungen, k: state.kosten };
    state.meilensteine = [{ id: 'm1', name: 'Rohbau fertig', datum: tag(0) }, { id: 'm2', name: 'Dach dicht', datum: tag(-2) }, { id: 'm3', name: 'Fenster', datum: tag(2) }];
    state.zahlungen = []; state.kosten = alt.k.map(k => ({ ...k, skontoProz: 0 }));
    Object.keys(localStorage).filter(k => k.startsWith('planory_erinnert_')).forEach(k => localStorage.removeItem(k));
    const vorher = document.body.children.length;
    checkAllDeadlines();
    await new Promise(res => setTimeout(res, 300));
    const karte = document.getElementById('erinnerung-karte');
    const text = karte ? karte.textContent.replace(/\s+/g, ' ') : '';
    const bg = karte ? getComputedStyle(karte).backgroundColor : '';
    const orange = [...document.body.children].slice(vorher).filter(e => /rgb\(217, 119, 6\)/.test(getComputedStyle(e).backgroundColor)).length;
    const breit = karte ? karte.getBoundingClientRect().right <= innerWidth + 1 && karte.getBoundingClientRect().left >= -1 : false;
    karte?.querySelector('.fl-karte')?.click();
    await new Promise(res => setTimeout(res, 400));
    const seite = document.querySelector('.page.active')?.id;
    const fenster = [...document.querySelectorAll('.modal-overlay.open')].map(m => m.id).join(',');
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    // Startseiten-Karte: anklickbare Karten
    showPage('dashboard'); renderDashReminders();
    const dash = document.querySelectorAll('#dash-reminders .fl-karte').length;
    checkAllDeadlines();   // derselbe Tag: nicht nochmal
    await new Promise(res => setTimeout(res, 200));
    const nochmal = !!document.getElementById('erinnerung-karte');
    state.meilensteine = alt.ms; state.zahlungen = alt.z; state.kosten = alt.k; showPage('dashboard');
    return { text, bg, orange, breit, seite, nochmal, fenster, dash };
  });
  const f = [];
  if (!/Demnächst fällig/.test(r.text) || !/Dach dicht ?Meilenstein · [\d.]+ 2 Tage überfällig/.test(r.text) || !/Rohbau fertig ?Meilenstein · [\d.]+ heute/.test(r.text) || !/Fenster ?Meilenstein · [\d.]+ in 2 Tagen/.test(r.text)) f.push('Text: ' + r.text);
  if (!r.fenster) f.push('Antippen öffnet den Meilenstein nicht');
  if (r.dash < 1) f.push('Startseite: keine anklickbaren Karten');
  if (/\dd\b/.test(r.text)) f.push('noch „0d“-Schreibweise');
  if (r.orange) f.push(`${r.orange} orange Warn-Meldung(en)`);
  if (/217, 119, 6|220, 38, 38/.test(r.bg)) f.push('Kärtchen wirkt wie Warnung: ' + r.bg);
  if (!r.breit) f.push('ragt über den Rand');
  if (r.seite !== 'page-planung') f.push('Antippen öffnet nicht den Zeitplan: ' + r.seite);
  if (r.nochmal) f.push('erscheint am selben Tag nochmal');
  return f.join(' · ');
});

await scenario('Web-Erinnerungen: Planung wird mit dem gültigen Schlüssel an Supabase geschickt (früher 401)', async () => {
  const r = await page.evaluate(async () => {
    const altFetch = window.fetch, altSession = supa.auth.getSession, altUser = currentUser;
    const aufrufe = [];
    window.fetch = async (url, opts = {}) => { aufrufe.push({ url: String(url), key: (opts.headers || {}).apikey, m: opts.method || 'GET' }); return new Response('[]', { status: 200 }); };
    supa.auth.getSession = async () => ({ data: { session: { access_token: 'tok' } } });
    currentUser = { id: 'u-push' };
    try { await _syncPushSchedule([{ notif_id: 'x', title: 't', body: 'b', scheduled_for: new Date().toISOString() }]); }
    finally { window.fetch = altFetch; supa.auth.getSession = altSession; currentUser = altUser; }
    return { n: aufrufe.length, falsch: aufrufe.filter(a => a.key !== SUPA_KEY || !a.url.startsWith(SUPA_URL + '/rest/v1/scheduled_notifications')).map(a => a.m) };
  });
  return r.n === 2 && !r.falsch.length ? '' : `${r.n} Aufrufe, mit falschem Schlüssel/Adresse: ${r.falsch.join(', ') || '-'}`;
});

await scenario('KI-Hinweis (kurz, ohne Anbieter): vor der ersten KI-Nutzung genau einmal, Abbrechen schickt nichts an die KI', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      localStorage.removeItem('planory_ki_hinweis');
      let fragen = 0, antwort = false, kiAufrufe = 0;
      window.showConfirm = async (text, o) => { fragen++; window.__kiText = text + ' | ' + (o && o.title); return antwort; };
      const altFetch = window.fetch;
      window.fetch = async (url, opts) => { if (String(url).includes('/api/ki')) { kiAufrufe++; return new Response(JSON.stringify({ content: [{ text: '{}' }] }), { status: 200 }); } return altFetch(url, opts); };
      const datei = new File([new Uint8Array([137, 80, 78, 71])], 'r.png', { type: 'image/png' });
      const lauf0 = _scanLauf;
      try {
        openModal('modal-rechnung-scan');
        await _processScanFile(datei);                 // Abbrechen
        const nachAbbruch = { fragen, kiAufrufe, lauf: _scanLauf, gemerkt: !!localStorage.getItem('planory_ki_hinweis') };
        antwort = true;
        await _processScanFile(datei);                 // Verstanden -> KI läuft
        await new Promise(res => setTimeout(res, 300));
        const nachOk = { fragen, kiAufrufe, lauf: _scanLauf, gemerkt: !!localStorage.getItem('planory_ki_hinweis') };
        await _processScanFile(datei);                 // zweites Mal: keine Frage mehr
        await new Promise(res => setTimeout(res, 300));
        return { lauf0, nachAbbruch, nachOk, ende: { fragen, kiAufrufe }, text: window.__kiText };
      } finally { window.fetch = altFetch; closeModal('modal-rechnung-scan'); }
    });
    const f = [];
    // Gestartet = Scan-Lauf weitergezählt (läuft erst NACH dem Hinweis los)
    if (r.nachAbbruch.fragen !== 1 || r.nachAbbruch.kiAufrufe !== 0 || r.nachAbbruch.lauf !== r.lauf0 || r.nachAbbruch.gemerkt) f.push('Abbrechen: ' + JSON.stringify(r.nachAbbruch));
    if (r.nachOk.fragen !== 2 || r.nachOk.lauf !== r.lauf0 + 1 || !r.nachOk.gemerkt) f.push('Verstanden: ' + JSON.stringify(r.nachOk));
    if (r.ende.fragen !== 2) f.push('fragt nach dem OK nochmal');
    if (!/KI-Dienst/.test(r.text || '') || !/nicht zum Trainieren/.test(r.text || '') || /Anthropic/.test(r.text || '')) f.push('Text: ' + r.text);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Abmelden meldet nur dieses Gerät ab (andere Geräte im selben Konto bleiben angemeldet)', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      _demoMode = false; currentUser = { id: 'u-logout' }; _cloudLoadedOk = true;
      window.showConfirm = async () => true; window.syncToCloud = async () => {};
      let arg = 'nicht aufgerufen';
      supa.auth.signOut = async a => { arg = a; return {}; };
      try { await doLogout(); } catch (e) {}
      return arg;
    });
    return r && r.scope === 'local' ? '' : 'signOut mit ' + JSON.stringify(r) + ' (meldet alle Geräte ab)';
  } finally { await d.ctx.close(); }
});

await scenario('Startseite: kein Querscroll (Handy + Computer), keine Emojis, App-Bilder da, Englisch vollständig, App-Store-Knopf nur mit Link', async () => {
  const ROOT = path.join(here, '..');
  const lauf = async (breite, appstore) => {
    const c = await browser.newContext({ viewport: { width: breite, height: 900 }, locale: 'de-AT', serviceWorkers: 'block' });
    try {
      const p = await c.newPage();
      const fehler = []; p.on('pageerror', e => fehler.push(String(e.message || e)));
      await p.addInitScript(() => {
        localStorage.setItem('planoryLang', 'de');
        window.supabase = { createClient: () => ({ from: () => { const o = { select() { return o; }, eq() { return o; }, maybeSingle: async () => ({ data: null }), then(r) { return Promise.resolve({ data: null, error: null }).then(r); } }; return o; },
          auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } },
          channel() { const k = { on() { return k; }, subscribe() { return k; } }; return k; }, removeChannel() {}, storage: { from() { return {}; } } }) };
      });
      await p.route('**/*', r => {
        const u = new URL(r.request().url());
        if (u.href.startsWith('https://planory.test/index.html')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML });
        if (u.pathname.endsWith('/api/app-version') && appstore) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ version: '1.3', url: 'https://apps.apple.com/at/app/planory/id6700000000' }) });
        const datei = path.join(ROOT, decodeURIComponent(u.pathname));
        if (u.host === 'planory.test' && /^\/(site\/(img|fonts)\/(geraet\/)?[\w.-]+|site\/site\.css|favicon\.svg)$/.test(u.pathname)) {
          const typ = { svg: 'image/svg+xml', webp: 'image/webp', css: 'text/css', woff2: 'font/woff2' }[u.pathname.split('.').pop()] || 'application/octet-stream';
          try { return r.fulfill({ status: 200, body: readFileSync(datei), contentType: typ }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
        }
        return r.abort();
      });
      await p.goto('https://planory.test/index.html', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => getComputedStyle(document.getElementById('landing-overlay')).display !== 'none', null, { timeout: 15000 });
      await p.waitForTimeout(500);
      return await p.evaluate(async () => {
        const o = document.getElementById('landing-overlay');
        for (let y = 0; y < o.scrollHeight; y += 700) { o.scrollTop = y; await new Promise(r => setTimeout(r, 40)); }
        await new Promise(r => setTimeout(r, 500)); o.scrollTop = 0;
        const imgs = [...o.querySelectorAll('img')];
        const zuBreit = [...o.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1; }).length;
        const emoji = (o.innerText.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []);
        const knopf = [...o.querySelectorAll('.lp-appstore')].map(a => ({ sicht: getComputedStyle(a).display !== 'none', href: a.getAttribute('href') }));
        const fehlend = imgs.filter(i => !(i.naturalWidth > 0) || !i.hasAttribute('alt')).map(i => i.getAttribute('src'));   // vor dem Sprachwechsel
        lpSetLang('en');
        const enText = o.innerText;
        const deutsch = enText.split('\n').filter(z => /[äöüßÄÖÜ]|\b(und|der|die|das|mit|für|nicht|oder)\b/.test(z));
        const bilderEn = imgs.filter(i => i.dataset.enSrc).every(i => i.getAttribute('src') === i.dataset.enSrc && i.alt === i.dataset.enAlt);
        lpSetLang('de');
        return { over: o.scrollWidth - o.clientWidth, zuBreit, emoji, fehlend,
          knopf, deutsch: deutsch.slice(0, 3), bilderEn, h1: o.querySelector('h1').textContent };
      }).then(r => ({ ...r, fehler }));
    } finally { await c.close(); }
  };
  const f = [];
  for (const [breite, appstore] of [[390, false], [1280, true]]) {
    const r = await lauf(breite, appstore);
    if (r.over > 0 || r.zuBreit) f.push(`${breite}px: ragt über den Rand (${r.over}px, ${r.zuBreit} Elemente)`);
    if (r.emoji.length) f.push(`${breite}px: Emojis ${r.emoji.slice(0, 5).join(' ')}`);
    if (r.fehlend.length) f.push(`${breite}px: Bilder fehlen/ohne alt: ${r.fehlend.join(', ')}`);
    if (r.deutsch.length) f.push(`${breite}px: auf Englisch noch deutsch: ${r.deutsch.join(' | ')}`);
    if (!r.bilderEn) f.push(`${breite}px: Bilder/alt nicht auf Englisch`);
    if (!/^Bauen ist kompliziert/.test(r.h1)) f.push(`${breite}px: zurück auf Deutsch klappt nicht`);
    // App-Store-Link steht fest in der Seite (für Suchmaschinen sichtbar), der Server kann ihn nur noch ersetzen
    const ok = r.knopf.every(k => k.sicht && /^https:\/\/apps\.apple\.com\//.test(k.href));
    if (!r.knopf.length || !ok) f.push(`${breite}px: App-Store-Knopf ${JSON.stringify(r.knopf)}`);
    if (r.fehler.length) f.push(`${breite}px: JS-Fehler ${r.fehler[0]}`);
  }
  return f.join(' · ');
});

await scenario('Startseite: Google bekommt die deutsche Fassung, englische Besucher weiterhin Englisch', async () => {
  const landing = async userAgent => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', serviceWorkers: 'block', ...(userAgent ? { userAgent } : {}) });
    try {
      const p = await c.newPage();
      await p.addInitScript(() => {
        window.supabase = { createClient: () => ({ from: () => { const o = { select() { return o; }, eq() { return o; }, maybeSingle: async () => ({ data: null }), then(r) { return Promise.resolve({ data: null, error: null }).then(r); } }; return o; },
          auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } },
          channel() { const k = { on() { return k; }, subscribe() { return k; } }; return k; }, removeChannel() {}, storage: { from() { return {}; } } }) };
      });
      await p.route('**/*', r => r.request().url().startsWith('https://planory.test/index.html')
        ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML }) : r.abort());
      await p.goto('https://planory.test/index.html', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => getComputedStyle(document.getElementById('landing-overlay')).display !== 'none', null, { timeout: 15000 });
      return await p.evaluate(() => ({ lang: document.documentElement.lang,
        faq: [...document.querySelectorAll('#lp-faq details p')][0]?.textContent.trim().slice(0, 40) }));
    } finally { await c.close(); }
  };
  const bot = await landing('Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');
  const mensch = await landing(null);
  const f = [];
  if (bot.lang !== 'de' || !/^Planory ist eine App/.test(bot.faq || '')) f.push('Google sieht: ' + JSON.stringify(bot));
  if (mensch.lang !== 'en' || !/^Planory is an app/.test(mensch.faq || '')) f.push('englischer Besucher sieht: ' + JSON.stringify(mensch));
  return f.join(' · ');
});

// ── Ladeanzeige, mehrere Anhänge bei Angeboten, Kategorie-Mappe ──────────────
// Kleines Testbild (JPEG) als Datei bzw. data:-Adresse
const TESTBILD = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d');
  g.fillStyle = '#d97706'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText('Beleg', 90, 130); return c.toDataURL('image/jpeg', 0.8); };
const bildDatei = (name) => ({ name, mimeType: 'image/jpeg', buffer: Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64') });

await scenario('Ladeanzeige: mehrere Fotos zeigen einen Zähler („1 von 3“ …) und die Anzeige verschwindet wieder', async () => {
  const d = await boot();
  try {
    const p = d.page;
    await p.evaluate(() => {
      window.__lade = []; const alt = window._lade;
      window._lade = (...a) => { const l = alt(...a); const s = l.schritt; __lade.push({ text: a[0], gesamt: a[1], schritte: [] }); const e = __lade[__lade.length - 1];
        l.schritt = k => { e.schritte.push(k); return s(k); }; return l; };
      // Hochladen künstlich bremsen (im Test geht es sonst zu schnell für eine sichtbare Anzeige)
      window.uploadPhotoToStorage = async (f) => { await new Promise(r => setTimeout(r, 220)); return { url: 'data:image/jpeg;base64,AAAA', path: null }; };
    });
    const f = [];
    // a) Mangel mit 3 Fotos
    await p.evaluate(() => { showPage('maengel'); openModal('modal-mangel'); document.getElementById('mg-titel').value = 'Lade-Test'; });
    await p.setInputFiles('#mg-photo-input', [bildDatei('a.jpg'), bildDatei('b.jpg'), bildDatei('c.jpg')]);
    await p.waitForTimeout(150);
    const lauf = p.evaluate(() => saveMangel());
    await p.waitForSelector('#lade-stapel .lade-karte', { timeout: 3000 });
    const sichtbar = await p.evaluate(() => { const k = document.querySelector('#lade-stapel .lade-karte'); const r = k.getBoundingClientRect();
      return { text: k.querySelector('.lade-text').textContent, imBild: r.width > 100 && r.bottom <= innerHeight && r.top > innerHeight / 2, z: +getComputedStyle(document.getElementById('lade-stapel')).zIndex,
               modalZ: +getComputedStyle(document.getElementById('modal-mangel')).zIndex || 0 }; });
    await lauf;
    const a = await p.evaluate(() => ({ lade: __lade[__lade.length - 1], rest: document.querySelectorAll('#lade-stapel .lade-karte').length, fotos: (state.maengel.find(m => m.titel === 'Lade-Test')?.fotos || []).length }));
    if (!/Fotos werden hochgeladen – \d von 3/.test(sichtbar.text)) f.push('Mangel: Text „' + sichtbar.text + '“');
    if (!sichtbar.imBild) f.push('Mangel: Anzeige nicht unten im Bild');
    if (!(sichtbar.z > sichtbar.modalZ)) f.push('Anzeige liegt nicht über dem Fenster');
    if (a.lade.gesamt !== 3 || a.lade.schritte.join() !== '1,2,3') f.push('Mangel: Zähler ' + JSON.stringify(a.lade));
    if (a.rest) f.push('Mangel: Anzeige bleibt stehen');
    if (a.fotos !== 3) f.push('Mangel: ' + a.fotos + ' Fotos gespeichert');
    // b) Leitungen & Rohre: Fotos nachträglich (vorher ganz ohne Rückmeldung)
    const b = await p.evaluate(async () => {
      state.dokumentation = [{ id: 4711, title: 'Leitung', typ: 'Elektro', raum: '', text: '', hinweis: '', datum: '2026-11-01', tags: [], fotos: [] }];
      addPhotoToDokuId = 4711;
      const dt = new DataTransfer(); ['x.jpg', 'y.jpg'].forEach(n => dt.items.add(new File([new Uint8Array([255, 216, 255])], n, { type: 'image/jpeg' })));
      const inp = document.getElementById('doku-add-photo-input'); inp.files = dt.files;
      const lauf = handleAddDokuPhoto(inp);
      await new Promise(r => setTimeout(r, 120));
      const waehrend = document.querySelector('#lade-stapel .lade-text')?.textContent || '';
      await lauf;
      return { waehrend, fotos: state.dokumentation[0].fotos.length, rest: document.querySelectorAll('#lade-stapel .lade-karte').length, lade: __lade[__lade.length - 1] };
    });
    if (!/Fotos werden hochgeladen – \d von 2/.test(b.waehrend)) f.push('Leitungen: Text „' + b.waehrend + '“');
    if (b.fotos !== 2 || b.rest || b.lade.schritte.join() !== '1,2') f.push('Leitungen: ' + JSON.stringify(b));
    // c) Plan-Markierung: jedes fertige Foto erscheint sofort
    const c = await p.evaluate(async () => {
      _grPinFotosPending = [];
      const dt = new DataTransfer(); ['1.jpg', '2.jpg', '3.jpg'].forEach(n => dt.items.add(new File([new Uint8Array([255, 216, 255])], n, { type: 'image/jpeg' })));
      const inp = document.getElementById('gr-pin-foto-input'); inp.files = dt.files;
      const lauf = addGrPinFotos(inp);
      await new Promise(r => setTimeout(r, 330));
      const mitten = { n: _grPinFotosPending.length, text: document.querySelector('#lade-stapel .lade-text')?.textContent || '' };
      await lauf;
      return { mitten, ende: _grPinFotosPending.length, rest: document.querySelectorAll('#lade-stapel .lade-karte').length };
    });
    if (!/von 3/.test(c.mitten.text) || c.mitten.n < 1 || c.mitten.n > 2) f.push('Plan-Markierung mittendrin: ' + JSON.stringify(c.mitten));
    if (c.ende !== 3 || c.rest) f.push('Plan-Markierung Ende: ' + JSON.stringify(c));
    // d) kurze Vorgänge flackern nicht; Englisch
    const e = await p.evaluate(async () => {
      const l = _lade('Beleg wird vorbereitet'); await new Promise(r => setTimeout(r, 60)); const kurz = document.querySelectorAll('#lade-stapel .lade-karte').length; l.ende();
      setLang('en'); const l2 = _lade('Fotos werden hochgeladen', 4, { verzoegert: 0 }); l2.schritt(1); await new Promise(r => setTimeout(r, 30));
      const en = document.querySelector('#lade-stapel .lade-text')?.textContent || ''; l2.ende(); setLang('de');
      return { kurz, en };
    });
    if (e.kurz) f.push('kurzer Vorgang zeigt sofort eine Anzeige (Flackern)');
    if (e.en !== 'Uploading photos – 2 of 4') f.push('Englisch: „' + e.en + '“');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Angebot: mehrere Fotos/PDFs anhängen, einzeln entfernen (Ablage wird aufgeräumt), alte Angebote funktionieren weiter', async () => {
  const d = await boot();
  try {
    const p = d.page;
    await p.evaluate(() => {
      window.__geloescht = []; window.deletePhotoFromStorage = pfad => { __geloescht.push(pfad); };
      window.__hoch = 0; window.uploadFileToStorage = async (f, ordner) => { __hoch++; await new Promise(r => setTimeout(r, 40)); return { url: 'https://ablage.test/' + ordner + '/' + f.name, path: 'u/' + ordner + '/' + f.name }; };
      state.angebote = [];
      showPage('angebote'); openNeuesAngebot();
      document.getElementById('ang-beschr').value = 'Küche komplett'; document.getElementById('ang-betrag').value = '18400';
    });
    const f = [];
    await p.setInputFiles('#ang-datei-input', [bildDatei('skizze.jpg'), bildDatei('muster.jpg')]);
    await p.setInputFiles('#ang-datei-input', [{ name: 'angebot.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') }, { name: 'liste.xlsx', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('x') }]);
    await p.waitForTimeout(150);
    const vor = await p.evaluate(() => ({ zeilen: [...document.querySelectorAll('#ang-datei-info .ang-anhang')].map(z => z.textContent.replace(/\s+/g, ' ').trim()), mehrfach: document.getElementById('ang-datei-input').multiple,
      breit: [...document.querySelectorAll('#ang-datei-info .ang-anhang')].some(z => z.getBoundingClientRect().right > innerWidth + 1) }));
    if (!vor.mehrfach) f.push('Auswahl erlaubt nur eine Datei');
    if (vor.zeilen.length !== 3 || !/skizze\.jpg/.test(vor.zeilen[0]) || !/angebot\.pdf/.test(vor.zeilen[2])) f.push('Liste vor dem Speichern: ' + JSON.stringify(vor.zeilen));
    if (vor.breit) f.push('Anhang-Zeile ragt am Handy über den Rand');
    await p.evaluate(() => saveAngebot());
    await p.waitForFunction(() => !document.getElementById('modal-angebot').classList.contains('open') || document.getElementById('modal-angebot').classList.contains('closing'), null, { timeout: 5000 });
    const a1 = await p.evaluate(() => { const a = state.angebote[0]; return { n: a.dateien.length, namen: a.dateien.map(x => x.name), erster: a.datei && a.datei.path === a.dateien[0].path, hoch: __hoch, id: a.id,
      klammer: document.querySelector('#angebot-table .ang-klammer')?.textContent.replace(/\s+/g, '') || '' }; });
    if (a1.n !== 3 || a1.hoch !== 3 || !a1.erster) f.push('nach dem Speichern: ' + JSON.stringify(a1));
    if (a1.klammer !== '📎3') f.push('Büroklammer zeigt „' + a1.klammer + '“');
    // Fenster „Anhänge"
    const fen = await p.evaluate(id => { openAngebotDatei(id); const o = document.getElementById('modal-ang-anhaenge'); const r = { offen: o.classList.contains('open'), kacheln: o.querySelectorAll('#ang-anh-liste button').length }; closeModal('modal-ang-anhaenge'); return r; }, a1.id);
    if (!fen.offen || fen.kacheln !== 3) f.push('Fenster Anhänge: ' + JSON.stringify(fen));
    // Bearbeiten: mittleren Anhang entfernen, einen neuen dazu
    await p.evaluate(id => { editAngebot(id); document.querySelectorAll('#ang-datei-info .ang-anhang button')[1].click(); }, a1.id);
    await p.setInputFiles('#ang-datei-input', [bildDatei('neu.jpg')]);
    await p.evaluate(() => saveAngebot());
    await p.waitForFunction(() => window.__hoch === 4, null, { timeout: 5000 });
    await p.waitForTimeout(250);
    const a2 = await p.evaluate(id => { const a = state.angebote.find(x => x.id === id); return { namen: a.dateien.map(x => x.name), geloescht: __geloescht.slice(), datei: a.datei.name }; }, a1.id);
    if (a2.namen.join() !== 'skizze.jpg,angebot.pdf,neu.jpg') f.push('nach dem Bearbeiten: ' + a2.namen.join());
    if (a2.geloescht.join() !== 'u/angebote/muster.jpg') f.push('Ablage aufgeräumt: ' + JSON.stringify(a2.geloescht));
    if (a2.datei !== 'skizze.jpg') f.push('erster Anhang (für die alte App) ist ' + a2.datei);
    // Alte Formate + höchstens 10 + Löschen räumt alles weg
    const alt = await p.evaluate(async () => {
      const D = n => ({ name: n, type: 'image/jpeg', url: 'https://ablage.test/' + n, path: 'u/' + n });
      const nurDatei = { id: 91, beschr: 'alt', betrag: 1, status: 'Ausstehend', datei: D('alt.jpg') };
      const ersetzt = { id: 92, beschr: 'von alter App geändert', betrag: 1, status: 'Ausstehend', datei: D('neu.jpg'), dateien: [D('weg.jpg'), D('zwei.jpg')] };
      const dazu = { id: 93, beschr: 'alte App hat angehängt', betrag: 1, status: 'Ausstehend', datei: D('erst.jpg'), dateien: [] };
      state.angebote.push(nurDatei, ersetzt, dazu); renderAngebote();
      editAngebot(91); const zeilen = document.querySelectorAll('#ang-datei-info .ang-anhang').length; closeModal('modal-angebot'); resetAngModal();
      // 10er-Grenze
      openNeuesAngebot(); const dt = new DataTransfer(); for (let i = 0; i < 13; i++) dt.items.add(new File(['x'], 'f' + i + '.jpg', { type: 'image/jpeg' }));
      const inp = document.getElementById('ang-datei-input'); inp.files = dt.files; onAngDateiPick(); const grenze = _angNeu.length; closeModal('modal-angebot'); resetAngModal();
      __geloescht.length = 0; window.showConfirm = async () => true; await deleteAngebot(92);
      return { nurDatei: _angDateien(nurDatei).map(x => x.name), ersetzt: ['neu.jpg', 'zwei.jpg'].join() === _angDateien(ersetzt).map(x => x.name).join(), dazu: _angDateien(dazu).map(x => x.name), zeilen, grenze, weg: __geloescht.slice().sort() };
    });
    if (alt.nurDatei.join() !== 'alt.jpg' || alt.zeilen !== 1) f.push('altes Angebot (nur datei): ' + JSON.stringify(alt));
    if (!alt.ersetzt) f.push('„alte App ersetzt den Anhang“ wird nicht erkannt');
    if (alt.dazu.join() !== 'erst.jpg') f.push('Anhang der alten App fehlt: ' + alt.dazu.join());
    if (alt.grenze !== 10) f.push('Grenze: ' + alt.grenze + ' statt 10 Anhänge');
    if (alt.weg.join() !== 'u/neu.jpg,u/zwei.jpg') f.push('Löschen räumt nicht alle Dateien weg: ' + JSON.stringify(alt.weg));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

// ── Angebote: Versionen (nachverhandelt) und KI-Vergleich der Versionen ──
await scenario('Angebot nachverhandelt: neue Version – der alte Stand bleibt mit seinen Anhängen im Verlauf, Liste zeigt „V2“ und die Ersparnis', async () => {
  const d = await boot();
  try {
    const p = d.page;
    const zu = () => p.waitForFunction(() => { const m = document.getElementById('modal-angebot'); return !m.classList.contains('open') || m.classList.contains('closing'); }, null, { timeout: 5000 });
    await p.evaluate(() => {
      window.__geloescht = []; window.deletePhotoFromStorage = pfad => { __geloescht.push(pfad); };
      window.uploadFileToStorage = async (f, ordner) => ({ url: 'https://ablage.test/' + ordner + '/' + f.name, path: 'u/' + ordner + '/' + f.name });
      const D = n => ({ name: n, type: 'image/jpeg', url: 'https://ablage.test/' + n, path: 'u/' + n });
      state.angebote = [{ id: 501, _updatedAt: 1, beschr: 'Fliesen Bad', anbieter: 'Fliesen GmbH', kat: state.budgetKat[0].name, datum: '2026-03-12', gueltig: '2026-04-12',
        betrag: 18400, status: 'In Verhandlung', notiz: 'erstes Angebot', dateien: [D('v1-a.jpg'), D('v1-b.jpg')], datei: D('v1-a.jpg') }];
      showPage('angebote'); renderAngebote(); editAngebot(501);
    });
    const f = [];
    const sichtbar = id => p.evaluate(i => getComputedStyle(document.getElementById(i)).display !== 'none', id);
    // Angebot ohne Versionen: Knopf ist da, aber noch kein Verlauf und kein KI-Vergleich
    const vor = { box: await sichtbar('ang-version-box'), aend: await sichtbar('ang-aenderung-row'), ki: await sichtbar('ang-version-ki-btn'),
      zeilen: await p.evaluate(() => document.querySelectorAll('#ang-version-liste .ang-version').length) };
    if (!vor.box || vor.aend || vor.ki || vor.zeilen) f.push('ohne Versionen: ' + JSON.stringify(vor));
    await p.click('#ang-version-neu-btn');
    const modus = await p.evaluate(() => ({ titel: document.getElementById('ang-modal-title').textContent, heute: document.getElementById('ang-datum').value === today(),
      gueltig: document.getElementById('ang-gueltig').value, anh: document.querySelectorAll('#ang-datei-info .ang-anhang').length,
      aend: getComputedStyle(document.getElementById('ang-aenderung-row')).display !== 'none', knoepfe: getComputedStyle(document.getElementById('ang-version-knoepfe')).display,
      verlauf: [...document.querySelectorAll('#ang-version-liste .ang-version')].map(z => z.textContent.replace(/\s+/g, ' ').trim()),
      breit: [...document.querySelectorAll('#ang-version-box *, #ang-aenderung-row *')].some(z => z.getBoundingClientRect().right > innerWidth + 1) }));
    if (!/Neue Version \(V2\)/.test(modus.titel) || !modus.heute || modus.gueltig || modus.anh || !modus.aend || modus.knoepfe !== 'none') f.push('Fenster „Neue Version“: ' + JSON.stringify(modus));
    if (modus.verlauf.length !== 1 || !/V1.*bisher.*12\.3\.2026/.test(modus.verlauf[0])) f.push('Verlauf beim Eintragen: ' + JSON.stringify(modus.verlauf));
    if (modus.breit) f.push('Versions-Bereich ragt am Handy über den Rand');
    await p.fill('#ang-betrag', '16900'); await p.fill('#ang-aenderung', 'Sockelleisten gestrichen, 3 % Nachlass');
    await p.setInputFiles('#ang-datei-input', [{ name: 'v2.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') }]);
    await p.waitForTimeout(120);
    await p.evaluate(() => saveAngebot());
    await p.waitForFunction(() => (state.angebote[0].versionen || []).length === 1, null, { timeout: 5000 });
    await zu(); await p.waitForTimeout(250);
    const a = await p.evaluate(() => { const a = state.angebote[0], v = a.versionen[0]; return { betrag: a.betrag, aend: a.aenderung, dateien: a.dateien.map(x => x.name), datei: a.datei && a.datei.name,
      v: { nr: v.nr, betrag: v.betrag, datum: v.datum, gueltig: v.gueltig, notiz: v.notiz, dateien: v.dateien.map(x => x.name).join() }, geloescht: __geloescht.slice(),
      badge: document.querySelector('#angebot-table .ang-vbadge')?.textContent || '', diff: (document.querySelector('#angebot-table .ang-vdiff')?.textContent || '').replace(/[^\dA-Za-zäöü,↓↑ ]/g, ''),
      zelle: document.querySelector('#angebot-table td[data-label="Betrag"]').textContent.replace(/[^\d,]/g, ''),
      ragt: [...document.querySelectorAll('#angebot-table .ang-vdiff, #angebot-table .ang-vbadge')].some(z => z.getBoundingClientRect().right > innerWidth + 1) }; });
    if (a.betrag !== 16900 || a.aend !== 'Sockelleisten gestrichen, 3 % Nachlass' || a.dateien.join() !== 'v2.pdf') f.push('neuer Stand: ' + JSON.stringify(a));
    if (a.datei !== 'v2.pdf') f.push('erster Anhang (für die iPhone-App v1.3) ist ' + a.datei);
    if (a.v.nr !== 1 || a.v.betrag !== 18400 || a.v.datum !== '2026-03-12' || a.v.gueltig !== '2026-04-12' || a.v.notiz !== 'erstes Angebot' || a.v.dateien !== 'v1-a.jpg,v1-b.jpg') f.push('alter Stand im Verlauf: ' + JSON.stringify(a.v));
    if (a.geloescht.length) f.push('Anhänge der alten Version wurden aus der Ablage gelöscht: ' + a.geloescht.join());
    if (a.badge !== 'V2' || !/↓.*1\s?500,00 günstiger als V1/.test(a.diff) || a.zelle !== '16900,00' || a.ragt) f.push('Liste: ' + JSON.stringify({ badge: a.badge, diff: a.diff, zelle: a.zelle, ragt: a.ragt }));
    // Vergleich und „Zu Rechnung“ rechnen mit der neuesten Version
    const nutzung = await p.evaluate(async () => {
      setAngView('vergleich', document.getElementById('ang-tab-vergleich'));
      const karte = document.getElementById('ang-vergleich-view').textContent.replace(/[^\dA-Za-z,]/g, '');
      setAngView('liste', document.getElementById('ang-tab-liste'));
      state.angebote[0].status = 'Angenommen'; document.getElementById('ang-edit-id').value = 501; angebotZuRechnung();
      const k = document.getElementById('k-betrag').value; closeModal('modal-kosten'); _pendingAngebotId = null; state.angebote[0].status = 'In Verhandlung';
      return { karte: karte.includes('16900,00') && karte.includes('V2'), k };
    });
    if (!nutzung.karte || nutzung.k !== '16900') f.push('Vergleich/Zu Rechnung nutzen nicht die neueste Version: ' + JSON.stringify(nutzung));
    await p.waitForTimeout(250);
    // Bearbeiten ohne neue Version: Verlauf sichtbar, „Was hat sich geändert?“ änderbar, nichts wird archiviert
    await p.evaluate(() => editAngebot(501));
    const bearb = await p.evaluate(() => ({ verlauf: [...document.querySelectorAll('#ang-version-liste .ang-version')].map(z => z.textContent.replace(/\s+/g, ' ').trim()),
      aend: document.getElementById('ang-aenderung').value, ki: getComputedStyle(document.getElementById('ang-version-ki-btn')).display !== 'none',
      anh: document.querySelectorAll('#ang-datei-info .ang-anhang').length }));
    if (bearb.verlauf.length !== 2 || !/^V2.*aktuell/.test(bearb.verlauf[0]) || !/Sockelleisten/.test(bearb.verlauf[0]) || !/^V1/.test(bearb.verlauf[1])) f.push('Verlauf: ' + JSON.stringify(bearb.verlauf));
    if (!/−.*1\s?500,00/.test(bearb.verlauf[0].replace(/[^\d,−+ ]/g, ''))) f.push('Verlauf zeigt die Änderung zum Vorgänger nicht: ' + bearb.verlauf[0]);
    if (bearb.aend !== 'Sockelleisten gestrichen, 3 % Nachlass' || !bearb.ki || bearb.anh !== 1) f.push('Bearbeiten: ' + JSON.stringify(bearb));
    await p.fill('#ang-aenderung', 'Sockelleisten gestrichen');
    await p.evaluate(() => saveAngebot()); await zu(); await p.waitForTimeout(250);
    const still = await p.evaluate(() => ({ n: state.angebote[0].versionen.length, aend: state.angebote[0].aenderung, dateien: state.angebote[0].dateien.length }));
    if (still.n !== 1 || still.aend !== 'Sockelleisten gestrichen' || still.dateien !== 1) f.push('normales Speichern: ' + JSON.stringify(still));
    // Dritte Version (teurer), Anhänge der alten Versionen öffnen, eine Version löschen, Angebot löschen
    await p.evaluate(() => { editAngebot(501); angNeueVersion(); document.getElementById('ang-betrag').value = '19000'; });
    await p.setInputFiles('#ang-datei-input', [bildDatei('v3.jpg')]);
    await p.waitForTimeout(120);
    await p.evaluate(() => saveAngebot());
    await p.waitForFunction(() => (state.angebote[0].versionen || []).length === 2, null, { timeout: 5000 });
    await zu(); await p.waitForTimeout(250);
    const drei = await p.evaluate(async () => {
      const a = state.angebote[0];
      const r = { nrn: a.versionen.map(v => v.nr).join(), v2: a.versionen[1].betrag + '/' + a.versionen[1].aenderung + '/' + a.versionen[1].dateien.map(x => x.name).join(),
        badge: document.querySelector('#angebot-table .ang-vbadge').textContent, diff: document.querySelector('#angebot-table .ang-vdiff').textContent, weg0: __geloescht.length };
      openAngebotDatei(501, null, 1); const o = document.getElementById('modal-ang-anhaenge');
      r.v1Fenster = o.classList.contains('open') && o.querySelectorAll('#ang-anh-liste button').length === 2 && /\(V1\)/.test(document.getElementById('ang-anh-titel').textContent);
      closeModal('modal-ang-anhaenge');
      window.showConfirm = async () => true;
      await angVersionLoeschen(501, 1);
      r.nachLoeschen = a.versionen.map(v => v.nr + ':' + v.betrag).join(); r.weg1 = __geloescht.slice().sort().join();
      __geloescht.length = 0; await deleteAngebot(501); r.weg2 = __geloescht.slice().sort().join();
      return r;
    });
    if (drei.nrn !== '1,2' || drei.v2 !== '16900/Sockelleisten gestrichen/v2.pdf' || drei.badge !== 'V3' || !/↑.*teurer als V1/.test(drei.diff) || drei.weg0) f.push('dritte Version: ' + JSON.stringify(drei));
    if (!drei.v1Fenster) f.push('Anhänge der Version 1 lassen sich nicht öffnen');
    if (drei.nachLoeschen !== '1:16900' || drei.weg1 !== 'u/v1-a.jpg,u/v1-b.jpg') f.push('Version löschen: ' + JSON.stringify([drei.nachLoeschen, drei.weg1]));
    if (drei.weg2 !== 'u/angebote/v2.pdf,u/angebote/v3.jpg') f.push('Angebot löschen räumt nicht alle Versionen weg: ' + drei.weg2);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Angebots-Versionen mit KI vergleichen: beide Versionen gehen an die KI, Ergebnis wird sicher angezeigt und gespeichert (nochmal ansehen kostet nichts)', async () => {
  const d = await boot();
  try {
    const p = d.page;
    const r = await p.evaluate(async (bildFn) => {
      const bild = (new Function('return (' + bildFn + ')()'))();
      const pdf = 'data:application/pdf;base64,JVBERi0xLjQK';
      const w = ms => new Promise(res => setTimeout(res, ms));
      const ergebnis = { zusammenfassung: 'Sockelleisten entfallen, Wandfliesen günstiger.', preisart: 'brutto', summe_alt: 18400, summe_neu: '16.900,00',
        entfallen: [{ position: 'Sockelleisten <b>Eiche</b>', betrag: 620 }], neu: [{ position: 'Silikonfugen', betrag: '120,50' }, { betrag: 5 }],
        geaendert: [{ position: 'Wandfliesen 60x60', alt: 9800, neu: 8900, hinweis: 'Einzelpreis gesenkt' }], hinweise: ['3 % Nachlass', '<img src=x onerror="window.__xss=1">'], fremd: 'x' };
      window.__ki = []; window.__kiStatus = 200; const echt = window.fetch;
      window.fetch = async (url, opt) => {
        if (!String(url).includes('/api/ki')) return echt(url, opt);
        __ki.push(JSON.parse(opt.body));
        return new Response(JSON.stringify(__kiStatus === 200 ? { content: [{ type: 'text', text: 'Hier das Ergebnis:\n' + JSON.stringify(ergebnis) }] } : { error: 'kaputt' }), { status: __kiStatus });
      };
      const D = (n, src, type) => ({ name: n, type, url: src });
      state.angebote = [
        { id: 601, _updatedAt: 1, beschr: 'Fliesen Bad', anbieter: 'Fliesen GmbH', kat: state.budgetKat[0].name, datum: '2026-03-28', betrag: 16900, status: 'In Verhandlung', notiz: '', aenderung: 'Nachlass',
          dateien: [D('v2.pdf', pdf, 'application/pdf')], datei: D('v2.pdf', pdf, 'application/pdf'), versionen: [{ nr: 1, datum: '2026-03-12', betrag: 18400, dateien: [D('v1.jpg', bild, 'image/jpeg')] }] },
        { id: 602, beschr: 'ohne Anhang', betrag: 5, status: 'Ausstehend', dateien: [], versionen: [{ nr: 1, datum: '2026-01-01', betrag: 6, dateien: [] }] }];
      showPage('angebote'); renderAngebote();
      const aus = {};
      await angVersionenKI(602); aus.ohneAnhang = __ki.length;                       // ohne Unterlagen: Hinweis statt KI
      editAngebot(601);
      await angVersionenKI();                                                         // Knopf im Fenster (ohne ID)
      await w(350);
      const m = document.getElementById('modal-ang-ki-vergleich'), inhalt = document.getElementById('ang-kiv-inhalt');
      const c = (__ki[0] || {}).messages?.[0]?.content || [];
      aus.aufrufe = __ki.length; aus.modell = (__ki[0] || {}).model; aus.tokens = (__ki[0] || {}).max_tokens;
      aus.reihenfolge = c.map(x => x.type === 'text' ? (x.text.match(/^(ALTE|NEUE) VERSION \(V\d/) || ['prompt'])[0] : x.type + ':' + x.source.media_type).join(' | ');
      aus.offen = m.classList.contains('open');
      aus.titel = document.getElementById('ang-kiv-titel').textContent;
      aus.summe = inhalt.querySelector('.ang-kiv-summe').textContent.replace(/[^\dV,→−+]/g, '');
      aus.bloecke = ['weg', 'dazu', 'preis'].map(k => inhalt.querySelectorAll('.ang-kiv-block.' + k + ' .ang-kiv-zeile').length).join();
      aus.text = inhalt.textContent.replace(/\s+/g, ' ');
      aus.html = !!inhalt.querySelector('b, img') || !!window.__xss;                  // Text der KI darf nie als HTML landen
      aus.ragt = [...inhalt.querySelectorAll('*')].some(z => z.getBoundingClientRect().right > innerWidth + 1);
      const k = (state.angebote[0].kiVergleiche || {})['1-2'] || {};
      aus.gespeichert = { von: k.von, nach: k.nach, neu: k.e && k.e.neu.length, betrag: k.e && k.e.neu[0].betrag, sNeu: k.e && k.e.summe_neu, fremd: k.e && 'fremd' in k.e, am: !!k.am };
      closeModal('modal-ang-ki-vergleich'); await w(250);
      await angVersionenKI(601); await w(100);                                        // nochmal ansehen: kein neuer KI-Aufruf
      aus.nochmal = __ki.length + '/' + m.classList.contains('open');
      document.getElementById('ang-kiv-neu').click(); await w(400);                   // „Neu vergleichen“ fragt die KI neu
      aus.neuVergleichen = __ki.length;
      __kiStatus = 500; document.getElementById('ang-kiv-neu').click(); await w(400); // Störung: altes Ergebnis bleibt
      aus.stoerung = { aufrufe: __ki.length, bleibt: !!state.angebote[0].kiVergleiche['1-2'].e.zusammenfassung, lade: document.querySelectorAll('#lade-stapel .lade-karte').length };
      closeModal('modal-ang-ki-vergleich'); await w(250);
      // Neue Version: der alte Vergleich wandert mit in den Verlauf (gehört zum alten Stand)
      editAngebot(601); angNeueVersion(); document.getElementById('ang-betrag').value = '16500'; await saveAngebot(); await w(250);
      const a = state.angebote[0];
      aus.archiv = { n: a.versionen.length, ki: !!(a.kiVergleiche && a.kiVergleiche['1-2'] && a.kiVergleiche['1-2'].e), aktuell: 'kiVergleich' in a };
      // Abfotografierte Angebote: 6 Seiten gehen alle an die KI; bei 10 Seiten die ersten 8 – mit Hinweis im Ergebnis
      const fotos = n => Array.from({ length: n }, (_, i) => D('seite' + (i + 1) + '.jpg', bild, 'image/jpeg'));
      const bilder = nr => { const c = __ki[__ki.length - 1].messages[0].content, i = c.findIndex(x => x.type === 'text' && x.text.startsWith('NEUE VERSION'));
        return (nr === 'alt' ? c.slice(0, i) : c.slice(i)).filter(x => x.type === 'image').length; };
      __kiStatus = 200;
      state.angebote.push({ id: 603, beschr: 'Sechs Fotos', betrag: 9, status: 'Ausstehend', dateien: fotos(6), versionen: [{ nr: 1, datum: '2026-01-01', betrag: 10, dateien: fotos(2) }] },
                          { id: 604, beschr: 'Zehn Fotos', betrag: 9, status: 'Ausstehend', dateien: fotos(10), versionen: [{ nr: 1, datum: '2026-01-01', betrag: 10, dateien: fotos(3) }] });
      await angVersionenKI(603); await w(300);
      aus.sechs = bilder('alt') + '/' + bilder('neu') + '/' + !!document.querySelector('#ang-kiv-inhalt .ang-kiv-gekuerzt') + '/' + ('gekuerzt' in state.angebote.find(x => x.id === 603).kiVergleiche['1-2']);
      closeModal('modal-ang-ki-vergleich'); await w(250);
      await angVersionenKI(604); await w(300);
      aus.zehn = bilder('alt') + '/' + bilder('neu') + '/' + (document.querySelector('#ang-kiv-inhalt .ang-kiv-gekuerzt')?.textContent || '').includes('ersten 8');
      aus.zehnGroesse = JSON.stringify(__ki[__ki.length - 1]).length < 4300000;
      return aus;
    }, TESTBILD.toString());
    const f = [];
    if (r.ohneAnhang !== 0) f.push('KI wurde ohne Unterlagen aufgerufen');
    if (r.aufrufe !== 1 || r.modell !== 'claude-sonnet-4-6' || !(r.tokens >= 2000)) f.push('Aufruf: ' + JSON.stringify([r.aufrufe, r.modell, r.tokens]));
    if (r.reihenfolge !== 'ALTE VERSION (V1 | image:image/jpeg | NEUE VERSION (V2 | document:application/pdf | prompt') f.push('Unterlagen an die KI: ' + r.reihenfolge);
    if (!r.offen || !/V1 → V2: Fliesen Bad/.test(r.titel)) f.push('Ergebnis-Fenster: ' + r.titel);
    if (!/V118400,00→V216900,00−1500,00/.test(r.summe)) f.push('Summenzeile: ' + r.summe);
    if (r.bloecke !== '1,1,1') f.push('Blöcke (weg, dazu, Preis): ' + r.bloecke);
    for (const t of ['Sockelleisten <b>Eiche</b>', 'Silikonfugen', 'Wandfliesen 60x60', 'Einzelpreis gesenkt', '3 % Nachlass', 'Sockelleisten entfallen'])
      if (!r.text.includes(t)) f.push(`Ergebnis nennt „${t}“ nicht`);
    if (r.html) f.push('Text der KI wurde als HTML eingefügt');
    if (r.ragt) f.push('Ergebnis ragt am Handy über den Rand');
    const g = r.gespeichert;
    if (g.von !== 1 || g.nach !== 2 || g.neu !== 1 || g.betrag !== 120.5 || g.sNeu !== 16900 || g.fremd || !g.am) f.push('gespeichert: ' + JSON.stringify(g));
    if (r.nochmal !== '1/true') f.push('nochmal ansehen: ' + r.nochmal);
    if (r.neuVergleichen !== 2) f.push('„Neu vergleichen“ ruft die KI nicht auf');
    if (r.stoerung.aufrufe !== 3 || !r.stoerung.bleibt || r.stoerung.lade) f.push('KI-Störung: ' + JSON.stringify(r.stoerung));
    if (r.archiv.n !== 2 || !r.archiv.ki || r.archiv.aktuell) f.push('neue Version nach einem Vergleich: ' + JSON.stringify(r.archiv));
    if (r.sechs !== '2/6/false/false') f.push('6 fotografierte Seiten (alt/neu/Hinweis/gemerkt): ' + r.sechs);
    if (r.zehn !== '3/8/true' || !r.zehnGroesse) f.push('10 fotografierte Seiten (alt/neu/Hinweis): ' + r.zehn + ' Größe ok: ' + r.zehnGroesse);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('KI-Vergleich: Versionen frei wählen (V1 mit V3) – richtige Unterlagen, Ergebnis je Paar, nichts kostet ohne Klick, altes Ergebnis bleibt lesbar', async () => {
  const d = await boot();
  try {
    const p = d.page;
    const r = await p.evaluate(async (bildFn) => {
      const bild = (new Function('return (' + bildFn + ')()'))();
      const w = ms => new Promise(res => setTimeout(res, ms));
      window.__ki = []; const echt = window.fetch;
      window.fetch = async (url, opt) => {
        if (!String(url).includes('/api/ki')) return echt(url, opt);
        __ki.push(JSON.parse(opt.body));
        return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ zusammenfassung: 'V1 gegen V3', summe_alt: 18400, summe_neu: 16500,
          entfallen: [{ position: 'Sockel', betrag: 620 }], neu: [], geaendert: [], hinweise: [] }) }] }), { status: 200 });
      };
      const D = n => ({ name: n, type: 'image/jpeg', url: bild });
      state.angebote = [{ id: 701, _updatedAt: 1, beschr: 'Fliesen Bad', anbieter: 'Huber', kat: state.budgetKat[0].name, datum: '2026-04-02', betrag: 16500, status: 'In Verhandlung',
        dateien: [D('v3.jpg')], datei: D('v3.jpg'),
        versionen: [{ nr: 1, datum: '2026-03-12', betrag: 18400, dateien: [D('v1a.jpg'), D('v1b.jpg')] }, { nr: 2, datum: '2026-03-28', betrag: 16900, dateien: [D('v2.jpg')] }],
        kiVergleich: { von: 2, nach: 3, am: '2026-04-02T10:00:00Z', e: { zusammenfassung: 'Altes Ergebnis V2 V3', preisart: '', summe_alt: 16900, summe_neu: 16500, entfallen: [], neu: [], geaendert: [], hinweise: ['alt'] } } }];
      showPage('angebote'); renderAngebote(); editAngebot(701);
      const aus = {};
      await angVersionenKI(); await w(200);                        // Standard V2 → V3: altes Ergebnis wird gezeigt, keine KI
      const inhalt = () => document.getElementById('ang-kiv-inhalt');
      aus.standard = __ki.length + '/' + inhalt().textContent.includes('Altes Ergebnis V2 V3') + '/' + document.getElementById('ang-kiv-titel').textContent;
      aus.wahl = [...document.querySelectorAll('#ang-kiv-von option')].map(o => o.textContent).join(',') + ' | ' + document.getElementById('ang-kiv-von').value + '-' + document.getElementById('ang-kiv-nach').value;
      // Paar V1 → V3 wählen: noch nicht verglichen → Knopf, KEIN automatischer KI-Aufruf
      document.getElementById('ang-kiv-von').value = '1'; document.getElementById('ang-kiv-von').dispatchEvent(new Event('change')); await w(150);
      aus.offen = __ki.length + '/' + !!document.getElementById('ang-kiv-jetzt') + '/' + (getComputedStyle(document.getElementById('ang-kiv-neu')).display === 'none');
      // gleiche Version gewählt → Hinweis, kein Knopf
      document.getElementById('ang-kiv-nach').value = '1'; document.getElementById('ang-kiv-nach').dispatchEvent(new Event('change')); await w(150);
      aus.gleich = !document.getElementById('ang-kiv-jetzt') && /zwei verschiedene Versionen/.test(inhalt().textContent);
      document.getElementById('ang-kiv-nach').value = '3'; document.getElementById('ang-kiv-nach').dispatchEvent(new Event('change')); await w(150);
      document.getElementById('ang-kiv-jetzt').click(); await w(500);
      const c = (__ki[0] || {}).messages?.[0]?.content || [];
      aus.unterlagen = c.map(x => x.type === 'text' ? (x.text.match(/^(ALTE|NEUE) VERSION \(V\d/) || ['prompt'])[0] : 'bild').join(' | ');
      const a = state.angebote[0];
      aus.gespeichert = Object.keys(a.kiVergleiche || {}).sort().join() + '/' + (a.kiVergleiche['1-3'] || {}).von + '-' + (a.kiVergleiche['1-3'] || {}).nach;
      aus.anzeige = document.getElementById('ang-kiv-titel').textContent + ' | ' + inhalt().textContent.includes('V1 gegen V3');
      aus.ragt = [...document.querySelectorAll('#modal-ang-ki-vergleich *')].some(z => z.getBoundingClientRect().right > innerWidth + 1);
      // zurück auf V2 → V3: altes Ergebnis, kein neuer Aufruf; nochmal V1 → V3: gespeichert, kein neuer Aufruf
      document.getElementById('ang-kiv-von').value = '2'; document.getElementById('ang-kiv-von').dispatchEvent(new Event('change')); await w(120);
      const zurueck = inhalt().textContent.includes('Altes Ergebnis V2 V3');
      await angVersionenKI(701, false, 1, 3); await w(120);
      aus.wieder = zurueck + '/' + inhalt().textContent.includes('V1 gegen V3') + '/' + __ki.length;
      // Version löschen: Nummern verschieben sich → alle gespeicherten Versions-Vergleiche weg
      closeModal('modal-ang-ki-vergleich'); window.showConfirm = async () => true; await angVersionLoeschen(701, 1);
      aus.geloescht = JSON.stringify([a.kiVergleiche, a.kiVergleich, a.versionen.map(v => v.ki)]);
      return aus;
    }, TESTBILD.toString());
    const f = [];
    if (r.standard !== '0/true/✨ V2 → V3: Fliesen Bad') f.push('Standard-Paar mit altem Ergebnis: ' + r.standard);
    if (r.wahl !== 'V1,V2,V3 (aktuell) | 2-3') f.push('Auswahl: ' + r.wahl);
    if (r.offen !== '0/true/true') f.push('nicht verglichenes Paar (KI-Aufrufe/Knopf/„Neu“ versteckt): ' + r.offen);
    if (!r.gleich) f.push('gleiche Version: kein Hinweis');
    if (r.unterlagen !== 'ALTE VERSION (V1 | bild | bild | NEUE VERSION (V3 | bild | prompt') f.push('Unterlagen V1 → V3: ' + r.unterlagen);
    if (r.gespeichert !== '1-3/1-3') f.push('gespeichert: ' + r.gespeichert);
    if (r.anzeige !== '✨ V1 → V3: Fliesen Bad | true') f.push('Anzeige: ' + r.anzeige);
    if (r.ragt) f.push('Fenster ragt am Handy über den Rand');
    if (r.wieder !== 'true/true/1') f.push('gespeicherte Paare erneut ansehen (V2→V3 / V1→V3 / Aufrufe): ' + r.wieder);
    if (r.geloescht !== '[null,null,[null]]') f.push('nach dem Löschen einer Version: ' + r.geloescht);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('KI-Vergleich zweier Firmen: genau zwei Angebote mit Anhang wählen, beide gehen an die KI, Ergebnis sicher angezeigt und gespeichert', async () => {
  const d = await boot();
  try {
    const p = d.page;
    const r = await p.evaluate(async (bildFn) => {
      const bild = (new Function('return (' + bildFn + ')()'))();
      const w = ms => new Promise(res => setTimeout(res, ms));
      window.__ki = []; const echt = window.fetch;
      window.fetch = async (url, opt) => {
        if (!String(url).includes('/api/ki')) return echt(url, opt);
        __ki.push(JSON.parse(opt.body));
        return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ zusammenfassung: 'Huber hat die Abdichtung dabei.', preisart: 'brutto', summe_a: 16900, summe_b: '15.400,00',
          nur_a: [{ position: 'Abdichtung Dusche', betrag: 240 }], nur_b: [{ position: 'Entsorgung <i>Altfliesen</i>', betrag: 180 }],
          beide: [{ position: 'Wandfliesen 60x60', a: 9120, b: 8400, hinweis: 'B anderes Format' }], hinweise: ['B: 5 Jahre Gewährleistung'], empfehlung: 'B nehmen' }) }] }), { status: 200 });
      };
      const D = n => ({ name: n, type: 'image/jpeg', url: bild });
      const k1 = state.budgetKat[0].name, k2 = state.budgetKat[1].name;
      state.angebote = [
        { id: 801, beschr: 'Fliesen Bad', anbieter: 'Huber GmbH', kat: k1, datum: '2026-03-28', betrag: 16900, status: 'Ausstehend', dateien: [D('huber1.jpg'), D('huber2.jpg')] },
        { id: 802, beschr: 'Fliesen Bad', anbieter: 'Maier Bau', kat: k1, datum: '2026-03-30', betrag: 15400, status: 'Ausstehend', dateien: [D('maier.jpg')] },
        { id: 803, beschr: 'Fliesen Bad', anbieter: 'Ohne Anhang KG', kat: k1, betrag: 17000, status: 'Ausstehend', dateien: [] },
        { id: 804, beschr: 'Elektro', anbieter: 'Strom AG', kat: k2, betrag: 9000, status: 'Ausstehend', dateien: [D('strom.jpg')] }];
      showPage('angebote'); renderAngebote();
      const aus = {};
      // Einstieg aus dem Reiter „Vergleich“ (Kategorie vorgefiltert)
      setAngView('vergleich', document.getElementById('ang-tab-vergleich'));
      const knoepfe = document.querySelectorAll('#ang-vergleich-view .ang-vgl-ki');
      aus.knoepfe = knoepfe.length;
      knoepfe[0].click(); await w(150);
      const zeilen = () => [...document.querySelectorAll('#ang-kiw-liste .ang-kiw-zeile')];
      aus.liste = zeilen().map(z => z.dataset.id + (z.querySelector('input').disabled ? '-' : '+')).join() + ' | ' + document.getElementById('ang-kiw-kat').value;
      const box = id => zeilen().find(z => z.dataset.id === String(id)).querySelector('input');
      const klick = async id => { box(id).click(); await w(60); };
      aus.los0 = document.getElementById('ang-kiw-los').disabled;
      await klick(803); aus.ohneAnhang = _angKiWahl.length;           // ausgegraut: nicht wählbar
      await klick(801); aus.los1 = document.getElementById('ang-kiw-los').disabled;
      // alle Kategorien: drittes Angebot ersetzt das zuerst gewählte
      document.getElementById('ang-kiw-kat').value = ''; document.getElementById('ang-kiw-kat').dispatchEvent(new Event('change')); await w(60);
      await klick(804); await klick(802);
      aus.wahl = _angKiWahl.join() + '/' + document.getElementById('ang-kiw-los').disabled + '/' + document.getElementById('ang-kiw-info').textContent.slice(0, 14);
      aus.ragt = [...document.querySelectorAll('#modal-ang-ki-wahl *')].some(z => z.getBoundingClientRect().right > innerWidth + 1);
      // 804 abwählen, 801 dazu → 802 + 801 → Vergleichen
      await klick(804); await klick(801);
      document.getElementById('ang-kiw-los').click(); await w(500);
      const c = (__ki[0] || {}).messages?.[0]?.content || [];
      aus.unterlagen = c.map(x => x.type === 'text' ? (x.text.match(/^ANGEBOT [AB] \([^,)]+/) || ['prompt'])[0] : 'bild').join(' | ');
      aus.prompt = /KEINE Empfehlung/.test((c[c.length - 1] || {}).text || '');
      const inhalt = document.getElementById('ang-kiv-inhalt');
      aus.titel = document.getElementById('ang-kiv-titel').textContent;
      aus.bloecke = ['nur-a', 'nur-b', 'beide'].map(k => inhalt.querySelectorAll('.ang-kiv-block.' + k + ' .ang-kiv-zeile').length).join();
      aus.text = inhalt.textContent.replace(/\s+/g, ' ');
      aus.html = !!inhalt.querySelector('i');
      aus.wahlSichtbar = !!inhalt.querySelector('.ang-kiv-wahl');
      aus.ragt2 = [...inhalt.querySelectorAll('*')].some(z => z.getBoundingClientRect().right > innerWidth + 1);
      const g = (state.angebote.find(a => a.id === 801).kiFirmen || {})['802'] || {};
      aus.gespeichert = JSON.stringify({ sb: g.e && g.e.summe_b, nb: g.e && g.e.nur_b.length, emp: g.e && ('empfehlung' in g.e), am: !!g.am, bei802: 'kiFirmen' in state.angebote.find(a => a.id === 802) });
      // nochmal (andere Reihenfolge): gespeichert, keine KI
      closeModal('modal-ang-ki-vergleich'); await w(250);
      await angFirmenKI(802, 801); await w(100);
      aus.nochmal = __ki.length + '/' + document.getElementById('modal-ang-ki-vergleich').classList.contains('open');
      document.getElementById('ang-kiv-neu').click(); await w(400);
      aus.neu = __ki.length;
      // ohne Anhang: Hinweis statt KI
      closeModal('modal-ang-ki-vergleich'); await w(250);
      await angFirmenKI(801, 803); aus.ohne = __ki.length;
      // Angebot löschen → Firmen-Vergleich weg
      window.showConfirm = async () => true; await deleteAngebot(802);
      aus.nachLoeschen = JSON.stringify(state.angebote.find(a => a.id === 801).kiFirmen);
      return aus;
    }, TESTBILD.toString());
    const f = [];
    if (r.knoepfe !== 1) f.push('Knopf im Reiter „Vergleich“: ' + r.knoepfe + ' (erwartet 1 – nur Kategorie mit mehreren Angeboten)');
    if (!/^801\+,802\+,803- \| /.test(r.liste)) f.push('Auswahlliste (Kategorie vorgefiltert, ohne Anhang ausgegraut): ' + r.liste);
    if (!r.los0 || r.ohneAnhang !== 0 || !r.los1) f.push(`„Vergleichen“ zu früh aktiv bzw. Angebot ohne Anhang wählbar (${r.los0}/${r.ohneAnhang}/${r.los1})`);
    if (r.wahl !== '804,802/false/2 von 2 gewähl') f.push('höchstens zwei: ' + r.wahl);
    if (r.ragt || r.ragt2) f.push('am Handy ragt etwas über den Rand');
    if (r.unterlagen !== 'ANGEBOT A (Huber GmbH | bild | bild | ANGEBOT B (Maier Bau | bild | prompt' || !r.prompt) f.push('Unterlagen an die KI: ' + r.unterlagen);
    if (r.titel !== '✨ Huber GmbH ↔ Maier Bau') f.push('Titel: ' + r.titel);
    if (r.bloecke !== '1,1,1') f.push('Blöcke (nur A, nur B, beide): ' + r.bloecke);
    for (const t of ['Abdichtung Dusche', 'Entsorgung <i>Altfliesen</i>', 'Wandfliesen 60x60', 'B anderes Format', '5 Jahre Gewährleistung', 'Nur bei A – Huber GmbH', 'Nur bei B – Maier Bau'])
      if (!r.text.includes(t)) f.push(`Ergebnis nennt „${t}“ nicht`);
    if (r.html) f.push('Text der KI als HTML eingefügt');
    if (r.wahlSichtbar) f.push('Versions-Auswahl beim Firmenvergleich sichtbar');
    if (r.gespeichert !== '{"sb":15400,"nb":1,"emp":false,"am":true,"bei802":false}') f.push('gespeichert: ' + r.gespeichert);
    if (r.nochmal !== '1/true') f.push('nochmal ansehen: ' + r.nochmal);
    if (r.neu !== 2) f.push('„Neu vergleichen“: ' + r.neu);
    if (r.ohne !== 2) f.push('ohne Anhang wurde die KI gefragt');
    if (r.nachLoeschen !== '{}') f.push('nach dem Löschen eines Angebots: ' + r.nachLoeschen);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Info-Felder: geänderte Hinweise (Angebote, Ausgaben, Budget) erscheinen einmal neu, andere nicht · Vergleich heißt nirgends „mit KI“', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      const w = ms => new Promise(res => setTimeout(res, ms));
      // Nutzer hatte die alten Hinweise schon weggeklickt
      _seenHints = new Set(['angebote', 'kosten', 'budget', 'maengel']);
      document.querySelectorAll('[id^="page-hint-"]').forEach(h => h.remove());
      const da = id => !!document.getElementById('page-hint-' + id);
      showPageHint('angebote'); showPageHint('kosten'); showPageHint('budget'); showPageHint('maengel');
      const aus = { neu: ['angebote', 'kosten', 'budget'].filter(da).join(), alt: da('maengel'),
        text: (document.getElementById('page-hint-angebote') || {}).textContent || '', kosten: (document.getElementById('page-hint-kosten') || {}).textContent || '' };
      dismissHint('angebote'); await w(300);
      showPageHint('angebote');
      aus.weg = !da('angebote');
      aus.gemerkt = JSON.parse(localStorage.getItem('bauplan_seen_hints') || '[]').includes('angebote@' + PAGE_HINT_VER.angebote);
      setLang('en'); showPageHint('kosten'); await w(50);
      aus.en = (document.getElementById('page-hint-kosten') || {}).textContent || '';
      setLang('de');
      // Beschriftungen: nirgends „mit KI vergleichen“ (auch nicht englisch „with AI“)
      state.angebote = [{ id: 1, beschr: 'A', kat: state.budgetKat[0].name, betrag: 1, status: 'Ausstehend', dateien: [] }, { id: 2, beschr: 'B', kat: state.budgetKat[0].name, betrag: 2, status: 'Ausstehend', dateien: [] }];
      showPage('angebote'); renderAngebote(); setAngView('vergleich', document.getElementById('ang-tab-vergleich'));
      // sichtbare Texte und Beschriftungen aller Fenster (ohne Programmcode und Kommentare)
      const kopie = document.body.cloneNode(true);
      kopie.querySelectorAll('script, style, noscript').forEach(x => x.remove());
      const titel = [...document.querySelectorAll('[title]')].map(x => x.getAttribute('title')).join(' | ');
      const text = kopie.textContent + ' | ' + titel + ' | ' + Object.keys(TEXTE).filter(k => /vergleich/i.test(k)).map(k => k + ' ' + TEXTE[k].en).join(' | ');
      aus.ki = (text.match(/mit KI vergleichen|KI-Vergleich|KI vergleicht|[Cc]ompar\w* (?:\w+ ){0,3}with AI|AI is comparing|AI comparison/g) || []).join();
      aus.knopf = (document.querySelector('#ang-vergleich-view .ang-vgl-ki') || {}).textContent || '';
      setAngView('liste', document.getElementById('ang-tab-liste'));
      // Neue Seiten haben ein Info-Feld; Kostenaufteilung beschreibt, wer wie viel bezahlt hat
      aus.seiten = ['planung', 'helfer', 'fotos', 'grundrisse'].filter(id => !PAGE_HINTS[id] || !PAGE_HINTS_EN[id]).join();
      aus.aufteilung = /wer wie viel bezahlt/.test(PAGE_HINTS.kostenaufteilung) && /50 MB/.test(PAGE_HINTS.dokumente) && !/Budget-Kategorien/.test(PAGE_HINTS.settings);
      // Willkommen beim ersten Start: alle großen Bereiche; Modul-Auswahl mit kurzer Beschreibung
      const w0 = document.querySelector('.ob-step[data-step="0"]');
      aus.willkommen = [...w0.querySelectorAll('div[style*="font-weight:700"]')].map(x => x.textContent.trim()).join(' | ');
      renderObModules();
      const ob = document.getElementById('modal-dummy') || document.getElementById('ob-module-grid');
      aus.module = ob.querySelectorAll('label').length + '/' + ob.querySelectorAll('.ob-mod-desc').length;
      aus.angDesc = [...ob.querySelectorAll('label')].find(l => l.querySelector('[data-module="angebote"]'))?.querySelector('.ob-mod-desc')?.textContent || '';
      return aus;
    });
    const f = [];
    if (r.seiten) f.push('Seiten ohne Info-Feld: ' + r.seiten);
    if (!r.aufteilung) f.push('Info-Feld Kostenaufteilung/Notizen/Einstellungen noch veraltet');
    if (r.willkommen !== 'Kosten & Budget | Angebote | Zeitplan & Aufgaben | Bautagebuch & Fotos | Pläne, Mängel & Wartung | Unterlagen & Alltag') f.push('Willkommen: ' + r.willkommen);
    if (r.module !== '17/17' || !/vergleichen/.test(r.angDesc)) f.push('Modul-Auswahl (Module/Beschreibungen): ' + r.module + ' ' + r.angDesc);
    if (r.neu !== 'angebote,kosten,budget' || r.alt) f.push('Hinweise neu angezeigt: ' + r.neu + ' / unveränderter wieder da: ' + r.alt);
    if (!/neue Version/.test(r.text) || !/Angebote vergleichen/.test(r.text)) f.push('Angebote-Hinweis: ' + r.text);
    if (!/Gleiche Rechnungen erkennt Planory/.test(r.kosten) || !/Mappe/.test(r.kosten) || !/Filter/.test(r.kosten)) f.push('Ausgaben-Hinweis: ' + r.kosten);
    if (!r.weg || !r.gemerkt) f.push('weggeklickter neuer Hinweis kommt wieder bzw. wird nicht gemerkt');
    if (!/Planory spots duplicate invoices/.test(r.en)) f.push('Englischer Hinweis: ' + r.en);
    if (r.ki) f.push('noch „mit KI“ in der Beschriftung: ' + r.ki);
    if (r.knopf.trim() !== '✨ Angebote vergleichen') f.push('Knopf im Reiter „Vergleich“: ' + r.knopf);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('iPhone-Widgets: Datensatz (Schnellzugriff, Termine & Aufgaben, ohne Beträge), nur in der App, Sprung aus dem Widget nur zu bekannten Zielen', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      const w = ms => new Promise(res => setTimeout(res, ms));
      const tag = n => _lokalTag(n), aus = {};
      state.wartungen = [];   // Demo-Wartungen werden je nach Datum fällig
      // 1) im Web: nichts passiert, Speichern läuft normal
      aus.web = !isNativeApp() && (() => { try { save(); _widgetPlanen(); return true; } catch (e) { return false; } })();
      // nachgebaute App mit Widget-Plugin
      const aufrufe = [], echtCap = window.Capacitor;
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {
        WidgetBridgePlugin: { setItem: async o => { aufrufe.push(['set', o]); return { results: true }; }, reloadAllTimelines: async () => { aufrufe.push(['reload']); return { results: true }; } } } };
      const altUser = currentUser, altDemo = _demoMode, altLang = _lang;
      try {
        currentUser = { id: '00000000-0000-4000-8000-000000000001' }; _demoMode = false;
        localStorage.setItem('quickAccess', JSON.stringify(['diary', 'scan', 'task', 'photo', 'budget']));
        state.settings.name = 'Haus Test';
        state.aufgaben = [
          { id: 1, name: 'Heute fällig', datum: tag(0), time: '17:00', status: 'Offen' },
          { id: 2, name: 'Überfällig', datum: tag(-2), status: 'Offen' },
          { id: 3, name: 'Zu weit weg', datum: tag(20), status: 'Offen' },
          { id: 4, name: 'Schon erledigt', datum: tag(1), status: 'Erledigt' },
          { id: 5, name: 'Ohne Datum', status: 'Offen' }];
        state.meilensteine = [{ id: 11, name: 'Dachgleiche', datum: tag(3) }, { id: 12, name: 'Vorbei', datum: tag(-3) }];
        state.zahlungen = [{ id: 21, beschr: 'Baumeister 3. Rate', betrag: 48250.5, faellig: tag(5), status: 'Offen' }];
        state.kosten = (state.kosten || []).concat({ id: 31, beschr: 'Fenster', anbieter: 'Fenster GmbH', betrag: 12345.67, skontoProz: 3, skontoBis: tag(2), status: 'Ausstehend', datum: tag(-1) });
        state.helfereinsaetze = [{ id: 41, datum: tag(1), bedarf: 3, zugewiesen: ['Max'] }];
        const dd = _widgetDaten();
        aus.schnell = dd.schnell.map(x => x.key + ':' + x.titel).join(',');
        aus.reihe = dd.eintraege.map(x => x.art + ':' + x.titel).join(' | ');
        const json = JSON.stringify(dd);
        aus.betraege = /48250|48\.250|12345|12\.345|€/.test(json);
        aus.projekt = dd.projekt + '/' + dd.sprache;
        setLang('en'); aus.en = _widgetDaten().schnell[0].titel + '/' + _widgetDaten().eintraege.find(x => x.art === 'helfer').titel; setLang('de');
        // 2) Aktualisieren schreibt in die App Group und lädt die Widgets neu – ohne Änderung nicht nochmal
        _widgetLetzter = '';
        await _widgetAktualisieren(); await _widgetAktualisieren();
        const sets = aufrufe.filter(a => a[0] === 'set');
        aus.geschrieben = sets.length + '/' + aufrufe.filter(a => a[0] === 'reload').length + '/' + (sets[0] && sets[0][1].group) + '/' + (sets[0] && sets[0][1].key)
          + '/' + (sets[0] && JSON.parse(sets[0][1].value).eintraege.length);
        // nach dem Speichern (gebündelt, 2 s später)
        state.aufgaben.push({ id: 6, name: 'Neu dazu', datum: tag(1), status: 'Offen' }); save();
        await w(2300);
        aus.nachSpeichern = aufrufe.filter(a => a[0] === 'set').length;
        // abgemeldet → leer
        currentUser = null; await _widgetAktualisieren();
        const letzt = aufrufe.filter(a => a[0] === 'set').pop();
        aus.leer = JSON.parse(letzt[1].value).leer === true && !JSON.parse(letzt[1].value).eintraege;
        // 3) Sprung aus dem Widget
        currentUser = { id: '00000000-0000-4000-8000-000000000001' };
        document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
        aus.scan = _widgetLink('planory://aktion/scan') && document.getElementById('modal-rechnung-scan').classList.contains('open');
        closeModal('modal-rechnung-scan'); await w(250);
        aus.seite = _widgetLink('planory://seite/aufgaben') && document.getElementById('page-aufgaben').classList.contains('active');
        aus.fremd = [_widgetLink('planory://aktion/evil'), _widgetLink('planory://seite/settings'), _widgetLink('https://planory.at/aktion/scan'), _widgetLink('planory://aktion/scan";alert(1)//')].map(Boolean).join();
        // noch nicht angemeldet: merken, nach dem Anmelden ausführen
        currentUser = null; document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
        _widgetLink('planory://aktion/diary');
        await w(700); const vorher = document.getElementById('modal-tagebuch').classList.contains('open');
        currentUser = { id: '00000000-0000-4000-8000-000000000001' };
        await w(1300); aus.spaeter = !vorher && document.getElementById('modal-tagebuch').classList.contains('open');
        closeModal('modal-tagebuch');
      } finally { window.Capacitor = echtCap; currentUser = altUser; _demoMode = altDemo; if (_lang !== altLang) setLang(altLang); localStorage.removeItem('quickAccess'); }
      return aus;
    });
    const f = [];
    if (!r.web) f.push('im Web gibt es einen Fehler beim Speichern');
    if (r.schnell !== 'diary:Bautagebuch-Eintrag,scan:Rechnung scannen,task:Aufgabe,photo:Foto hinzufügen') f.push('Schnellzugriff: ' + r.schnell);
    if (r.reihe !== 'aufgabe:Überfällig | aufgabe:Heute fällig | helfer:Helfer-Tag – noch 2 offen | skonto:Fenster GmbH | termin:Dachgleiche | zahlung:Baumeister 3. Rate') f.push('Termine & Aufgaben: ' + r.reihe);
    if (r.betraege) f.push('Beträge im Widget-Datensatz');
    if (r.projekt !== 'Haus Test/de') f.push('Projekt/Sprache: ' + r.projekt);
    if (r.en !== 'Site diary entry/Helper day – 2 still open') f.push('Englisch: ' + r.en);
    if (r.geschrieben !== '1/1/group.com.planory.bauassistent/planoryWidget/6') f.push('Schreiben in die App Group: ' + r.geschrieben);
    if (r.nachSpeichern !== 2) f.push('nach dem Speichern nicht aktualisiert: ' + r.nachSpeichern);
    if (!r.leer) f.push('abgemeldet: Widget nicht geleert');
    if (!r.scan) f.push('planory://aktion/scan öffnet das Scan-Fenster nicht');
    if (!r.seite) f.push('planory://seite/aufgaben öffnet die Aufgaben nicht');
    if (r.fremd !== 'false,false,false,false') f.push('unbekannte Ziele werden ausgeführt: ' + r.fremd);
    if (!r.spaeter) f.push('Sprung vor dem Anmelden wird danach nicht ausgeführt');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Kategorie-Mappe (PDF): Übersicht mit Summen, Bild- und PDF-Beleg als Seiten, fehlender Beleg markiert, kaputter Beleg bricht nichts ab', async () => {
  if (!JSPDF || !AUTOTABLE || !PDFJS) return '';
  const d = await boot({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  try {
    const p = d.page;
    await p.waitForFunction(() => window.jspdf && window.pdfjsLib && window.jspdf.jsPDF.API.autoTable, null, { timeout: 15000 });
    const r = await p.evaluate(async (bildFn) => {
      const bild = (new Function('return (' + bildFn + ')()'))();
      const pdf2 = new window.jspdf.jsPDF(); pdf2.text('Rechnung Seite 1', 20, 20); pdf2.addPage(); pdf2.text('Rechnung Seite 2', 20, 20);
      const pdfBeleg = pdf2.output('datauristring');
      state.settings.name = 'Testhaus'; state.settings.address = 'Testweg 1';
      state.budgetKat.push({ id: 5551, name: 'Küche', budget: 30000, color: '#333' });
      const K = (id, beschr, betrag, extra = {}) => ({ id, datum: '2026-10-0' + (id % 9 + 1), beschr, kat: 'Küche', mwst: 20, netto: Math.round(betrag / 1.2 * 100) / 100, betrag, status: 'Bezahlt', anbieter: 'Küchenstudio Muster', bezahltVon: 'Kredit', ...extra });
      state.kosten.push(K(61, 'Anzahlung Küche', 6000, { scanData: bild }), K(62, 'Geräte', 4800, { scanUrl: pdfBeleg }), K(63, 'Arbeitsplatte', 2400),
        K(64, 'Montage', 1200, { scanUrl: 'https://planory.test/gibt-es-nicht.jpg' }), K(65, 'Eigenleistung Abbau', 300, { imBudget: false, mwst: 0, netto: 300 }), K(66, 'Storno', 999, { status: 'Storniert' }));
      (state.gescannteRechnungen = state.gescannteRechnungen || []).push({ id: 71, kostenId: 63, scanUrl: null, scanData: null });
      state.angebote = [{ id: 81, datum: '2026-09-01', beschr: 'Küche Angebot A', anbieter: 'Küchenstudio Muster', kat: 'Küche', betrag: 15000, status: 'Angenommen', dateien: [{ name: 'a.jpg', type: 'image/jpeg', url: bild }], datei: { name: 'a.jpg', type: 'image/jpeg', url: bild } },
                        { id: 82, datum: '2026-09-02', beschr: 'Küche Angebot B', anbieter: 'Andere Firma', kat: 'Küche', betrag: 17000, status: 'Abgelehnt' }];
      state.zahlungen = [{ id: 91, beschr: 'Restzahlung Küche', kat: 'Küche', anbieter: 'Küchenstudio Muster', faellig: '2026-12-01', betrag: 9000, status: 'Offen' }];
      state.fotos.push({ id: 95, albumId: 1, data: bild, title: 'Küche fertig', kat: 'Küche', datum: '2026-10-20' });
      // Fenster: Vorschau-Zeile + Knöpfe
      showPage('kosten');
      const knopfSeite = !!document.querySelector('#page-kosten button[onclick^="openMappe"]');
      const sel = document.getElementById('kosten-filter-kat'); renderKosten(); sel.value = 'Küche'; renderKosten();
      const knopfFilter = !!document.querySelector('#kosten-filter-info button[onclick^="openMappe"]');
      openMappe('Küche');
      const info = document.getElementById('mp-info').textContent, gewaehlt = document.getElementById('mp-kat').value;
      // PDF abfangen statt speichern
      let aus = null; window._pdfAusgeben = async (doc, name) => { aus = { name, seiten: doc.getNumberOfPages(), daten: doc.output('arraybuffer') }; return true; };
      const meldungen = []; const altToast = showToast; window.showToast = (m, t) => { meldungen.push([m, t]); };
      const status = []; const st = document.getElementById('mp-status');
      const mo = new MutationObserver(() => { if (st.textContent) status.push(st.textContent); }); mo.observe(st, { childList: true, characterData: true, subtree: true });
      await mappeErstellen(); mo.disconnect(); window.showToast = altToast;
      const daten = _mappeDaten('Küche', {});
      // Text der Übersichts-Seite über pdf.js lesen
      let text = '';
      if (aus) { const dok = await pdfjsLib.getDocument({ data: new Uint8Array(aus.daten) }).promise; const s2 = await (await dok.getPage(2)).getTextContent(); text = s2.items.map(i => i.str).join(' '); }
      return { knopfSeite, knopfFilter, info, gewaehlt, seiten: aus && aus.seiten, name: aus && aus.name, meldungen, status: [...new Set(status)], summe: daten.summe, anzahl: daten.anzahl, text,
               zu: !document.getElementById('modal-mappe').classList.contains('open') || document.getElementById('modal-mappe').classList.contains('closing') };
    }, TESTBILD.toString());
    const f = [];
    if (!r.knopfSeite || !r.knopfFilter) f.push('Knopf „Mappe“ fehlt (Seite: ' + r.knopfSeite + ', Filterzeile: ' + r.knopfFilter + ')');
    if (r.gewaehlt !== 'Küche') f.push('Kategorie nicht vorausgewählt: ' + r.gewaehlt);
    if (!/6 Ausgaben · 3 Belege · 2 Angebote · 1 Zahlungstermin · 1 Foto · 3 ohne Beleg/.test(r.info)) f.push('Vorschau: ' + r.info);
    // Summen: im Budget 6000+4800+2400+1200 = 14400; Eigenleistung getrennt; Storno zählt nicht
    if (r.summe.brutto !== 14400 || r.summe.nichtBudget !== 300) f.push('Summen: ' + JSON.stringify(r.summe));
    if (r.anzahl.belege !== 3 || r.anzahl.ohneBeleg !== 3 || r.anzahl.bilder !== 5) f.push('Anzahl: ' + JSON.stringify(r.anzahl));
    // Seiten: Deckblatt + Übersicht + Bild-Beleg (1) + PDF-Beleg (2) + kaputter Beleg (1 Hinweisseite) + Angebots-Anhang (1) + Fotos (1) = 8
    if (r.seiten !== 8) f.push('Seitenzahl ' + r.seiten + ' statt 8');
    if (!/^Mappe_K.che_Testhaus_\d{4}-\d\d-\d\d\.pdf$/.test(r.name || '')) f.push('Dateiname: ' + r.name);
    for (const s of ['B1', 'B2', 'B3', 'Anzahlung', '14 400,00', 'Summe im Budget', 'nicht im Budget', 'kein Beleg hinterlegt (3 von 6', 'Angebote', 'Zahlungstermine', '9 000,00'])
      if (!r.text.replace(/[  ]/g, ' ').includes(s)) f.push('Übersicht ohne „' + s + '“');
    if (!r.status.some(s => /wird eingefügt – \d von 5/.test(s))) f.push('kein Fortschritt im Fenster: ' + JSON.stringify(r.status.slice(0, 3)));
    const m = r.meldungen[r.meldungen.length - 1] || [];
    if (!/Mappe erstellt \(1 Datei\(en\) nicht ladbar\)/.test(m[0] || '') || m[1] !== 'warning') f.push('Meldung: ' + JSON.stringify(m));
    if (!r.zu) f.push('Fenster bleibt offen');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


await scenario('Gesamtexport: ZIP mit Übersicht, Bautagebuch, Original-Dateien nach Ordnern, Excel-Tabellen und Daten', async () => {
  if (!JSPDF || !AUTOTABLE || !JSZIP) return '';   // Bibliotheken fehlen lokal → überspringen
  const d = await boot();
  try {
    const r = await d.page.evaluate(async (process_SHOT) => {
      const bildNr = n => { const c = document.createElement('canvas'); c.width = 20 + n; c.height = 10; const g = c.getContext('2d'); g.fillStyle = '#c60'; g.fillRect(0, 0, n, 5); return c.toDataURL('image/png'); };
      const pdfNr = n => 'data:application/pdf;base64,' + btoa('%PDF-1.4\n%' + n + '\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
      const bild = bildNr(1), pdf = pdfNr(1);
      state.settings.name = 'Haus Muster';
      state.budgetKat = [{ id: 1, name: 'Küche', budget: 20000 }];
      state.kosten = [
        { id: 61, datum: '2026-09-03', kat: 'Küche', beschr: 'Anzahlung Küche', anbieter: 'Küchenstudio Muster', betrag: 6000, netto: 5000, mwst: 20, status: 'Bezahlt', scanData: pdf },
        { id: 62, datum: '2026-09-04', kat: 'Küche', beschr: 'Arbeitsplatte; "Eiche"', anbieter: 'Tischlerei Holz', betrag: 1200.5, status: 'Ausstehend', scanUrl: bildNr(2) },
        { id: 63, datum: '2026-09-05', kat: '', beschr: 'Ohne Kategorie', anbieter: 'X', betrag: 50, status: 'Bezahlt' },
        { id: 64, datum: '2026-09-06', kat: 'Küche', beschr: 'Kaputter Beleg', anbieter: 'Y', betrag: 10, status: 'Bezahlt', scanUrl: 'https://kaputt.test/storage/v1/object/public/uploads/x.jpg' }];
      state.gescannteRechnungen = [{ id: 71, kostenId: 61, scanData: pdf, datum: '2026-09-03', lieferant: 'Küchenstudio Muster', brutto: 6000 }];
      state.angebote = [{ id: 81, datum: '2026-08-01', kat: 'Küche', beschr: 'Küche komplett', anbieter: 'Küchenstudio Muster', betrag: 15000, status: 'Angenommen', dateien: [{ name: 'angebot.pdf', type: 'application/pdf', data: pdfNr(3) }] }];
      state.fotoAlben = [{ id: 1, title: 'Rohbau', datum: '2026-07-01' }];
      state.fotos = [{ id: 95, albumId: 1, data: bildNr(4), title: 'Bodenplatte', datum: '2026-07-02' }];
      state.tagebuch = [{ id: 1, datum: '2026-07-02', title: 'Bodenplatte betoniert', text: 'Alles gut', weather: '☀️', temp: 20, workers: [{ name: 'Simon', hours: 8 }], fotos: [{ data: bildNr(5) }] }];
      state.dateien = [{ id: 5, name: 'Baubewilligung.pdf', type: 'application/pdf', kat: 'Behörde', data: pdfNr(6) }];
      state.grundrisse = [{ id: 7, name: 'Erdgeschoss', bild: bildNr(7), pins: [] }];
      state.zahlungen = [{ id: 91, beschr: 'Restzahlung', kat: 'Küche', faellig: '2026-12-01', betrag: 9000, status: 'Offen' }];
      state.maengel = []; state.kontakte = [{ id: 1, name: 'Huber', gewerk: 'Küche', tel: '0664 1', mail: 'h@x.at' }];
      openExport();
      const info = document.getElementById('ex-info').textContent;
      let aus = null; window._blobAusgeben = async (blob, name) => { aus = { blob, name }; return true; };
      const meldungen = []; const altToast = showToast; window.showToast = (m, t) => { meldungen.push([m, t]); };
      await exportErstellen(); window.showToast = altToast;
      if (!aus) return { info, meldungen };
      const zip = await JSZip.loadAsync(aus.blob);
      const namen = Object.keys(zip.files).filter(n => !zip.files[n].dir).map(n => n.split('/').slice(1).join('/')).sort();
      const lies = async n => { const k = Object.keys(zip.files).find(x => x.endsWith('/' + n)); return k ? zip.file(k).async('string') : ''; };
      const csv = await lies('Tabellen/Ausgaben.csv'), json = JSON.parse(await lies('Daten/planory-daten.json') || '{}'), liesmich = await lies('LIESMICH.txt');
      const pdfKopf = await lies('Rechnungen/Küche/2026-09-03 Küchenstudio Muster Anzahlung Küche 6000,00 EUR.pdf');
      const roh = process_SHOT ? btoa(String.fromCharCode(...new Uint8Array(await aus.blob.arrayBuffer()))) : '';
      return { roh, info, name: aus.name, namen, csv, json: JSON.stringify(json), liesmich, pdfKopf: pdfKopf.slice(0, 8), meldungen,
               zu: !document.getElementById('modal-export').classList.contains('open') || document.getElementById('modal-export').classList.contains('closing') };
    }, !!process.env.SHOT_EX);
    if (process.env.SHOT_EX && r.roh) writeFileSync(process.env.SHOT_EX, Buffer.from(r.roh, 'base64'));
    const f = [];
    if (!/4 Ausgaben · 1 Tagebuch-Einträge · 8 Dateien/.test(r.info || '')) f.push('Vorschau: ' + r.info);
    if (!r.namen) return 'kein ZIP: ' + JSON.stringify(r.meldungen);
    if (!/^Planory_Haus_Muster_\d{4}-\d\d-\d\d\.zip$/.test(r.name)) f.push('Dateiname: ' + r.name);
    const soll = ['Übersicht.pdf', 'Bautagebuch.pdf', 'LIESMICH.txt', 'Daten/planory-daten.json', 'Tabellen/Ausgaben.csv', 'Tabellen/Budget.csv', 'Tabellen/Angebote.csv',
      'Tabellen/Zahlungstermine.csv', 'Tabellen/Bautagebuch.csv', 'Tabellen/Kontakte.csv',
      'Rechnungen/Küche/2026-09-03 Küchenstudio Muster Anzahlung Küche 6000,00 EUR.pdf', 'Rechnungen/Küche/2026-09-04 Tischlerei Holz Arbeitsplatte; Eiche 1200,50 EUR.png',
      'Angebote/Küche/2026-08-01 Küchenstudio Muster Küche komplett.pdf', 'Fotos/Rohbau/2026-07-02 Bodenplatte.png', 'Bautagebuch-Fotos/2026-07-02 Bodenplatte betoniert.png',
      'Dokumente/Behörde/Baubewilligung.pdf', 'Pläne/Erdgeschoss.png'];
    soll.forEach(n => { if (!r.namen.includes(n)) f.push('fehlt: ' + n); });
    // derselbe Beleg (Ausgabe + gescannte Rechnung) nur einmal; kaputte Datei fehlt, steht aber in LIESMICH
    if (r.namen.filter(n => n.startsWith('Rechnungen/')).length !== 2) f.push('Rechnungen: ' + r.namen.filter(n => n.startsWith('Rechnungen/')).join(' | '));
    if (!/1 Datei\(en\) konnten nicht geladen werden[\s\S]*Kaputter Beleg/.test(r.liesmich)) f.push('LIESMICH ohne Hinweis auf kaputte Datei');
    if (r.pdfKopf !== '%PDF-1.4') f.push('PDF-Beleg nicht im Original: ' + r.pdfKopf);
    if (!r.csv.startsWith('﻿Datum;Kategorie;') || !r.csv.includes('"Arbeitsplatte; ""Eiche"""') || !r.csv.includes('1200,50') || !r.csv.includes('Rechnungen/Küche/2026-09-03 Küchenstudio Muster Anzahlung Küche 6000,00 EUR'))
      f.push('CSV: ' + r.csv.slice(0, 300));
    if (/data:application|data:image/.test(r.json) || !r.json.includes('datei:Pläne/Erdgeschoss.png') || !r.json.includes('datei:Dokumente/Behörde/Baubewilligung.pdf')) f.push('JSON enthält Rohdaten oder falsche Verweise');
    const m = r.meldungen[r.meldungen.length - 1] || [];
    if (!/Export erstellt \(1 Datei\(en\) nicht ladbar\)/.test(m[0] || '') || m[1] !== 'warning') f.push('Meldung: ' + JSON.stringify(m));
    if (!r.zu) f.push('Fenster bleibt offen');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

// ── Bauzeitplan aus Datei einlesen (KI-Antwort gestellt) ──
async function zpLauf(antwort, dateiJs, vorbereitung = '') {
  // antwort: { text, stop_reason, status } · dateiJs: JS-Ausdruck, der eine File liefert (im Browser)
  let anfrage = null, aufrufe = 0;
  const ki = async rt => {
    aufrufe++; try { anfrage = JSON.parse(rt.request().postData() || '{}'); } catch (e) {}
    if (antwort.status && antwort.status !== 200) return rt.fulfill({ status: antwort.status, contentType: 'application/json', body: JSON.stringify({ error: 'x' }) });
    return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: antwort.text }], stop_reason: antwort.stop_reason || 'end_turn' }) });
  };
  await page.route('**/api/ki', ki);
  try {
    const r = await page.evaluate(async ({ dateiJs, vorbereitung }) => {
      localStorage.setItem('planory_ki_hinweis', '1');
      if (vorbereitung) await (new Function('return (async () => {' + vorbereitung + '})()'))();
      showPage('planung'); openZeitplanImport();
      const f = await (new Function('return (async () => ' + dateiJs + ')()'))();
      await _zpEinlesen(f);
      const sicht = id => getComputedStyle(document.getElementById(id)).display !== 'none';
      return { vorschau: sicht('zp-vorschau'), fehler: sicht('zp-fehler'), fehlerText: document.getElementById('zp-fehler').innerText,
        hinweise: [...document.querySelectorAll('#zp-vorschau .zp-hinweise li')].map(li => li.innerText), abs: document.querySelectorAll('#zp-vorschau .zp-a').length,
        knopf: document.getElementById('zp-uebernehmen').textContent, beginn: !!document.getElementById('zp-beginn') };
    }, { dateiJs, vorbereitung });
    return { ...r, anfrage, aufrufe };
  } finally { await page.unroute('**/api/ki', ki); }
}
const ZP_SICHERN = `window.__zpAlt = JSON.stringify({ g: state.gantt, m: state.meilensteine });`;
const zpZurueck = () => page.evaluate(() => { const a = JSON.parse(window.__zpAlt); state.gantt = a.g; state.meilensteine = a.m; closeModal('modal-zp-import'); document.getElementById('rg-balken')?.remove(); showConfirm = window.__echtesConfirm; save(); });
const ZP_PDF = `new File([new Uint8Array([37,80,68,70,45,49,46,52,10])], 'Bauzeitplan Huber.pdf', { type: 'application/pdf' })`;

await scenario('Bauzeitplan einlesen: gegliederter Plan → Abschnitte, Termine, Notizen, Status; vorhandener Abschnitt ergänzt; zweites Einlesen ohne Doppelte', async () => {
  const text = ['INFO|Bauzeitplan EFH Huber|Muster Bau GmbH|2027-03-08',
    'A|Erdarbeiten|2027-03-08|2027-03-19|0', 'P|Erdarbeiten|Baustelle einrichten|2027-03-08|2027-03-09|Muster Bau||0', 'P|Erdarbeiten|Aushub Baugrube|2027-03-10|2027-03-15|Erdbau Leitner|E|0',
    'A|Rohbau|2027-03-22|2027-05-07|0', 'P|Rohbau|Bodenplatte|2027-03-22|2027-03-26|Muster Bau||0', 'P|Rohbau|1.2 Mauerwerk EG|2027-03-29|2027-04-09|Muster Bau|B|0', 'P|Rohbau|Rohbau fertig|2027-05-07||||0',
    'A|Dach|2027-05-10|2027-05-28|1', 'P|Dach|Dachstuhl|2027-05-10|2027-05-14|Zimmerei Pichler||1', 'P||Bauabnahme|2027-06-01||||0'].join('\n');
  const vorb = ZP_SICHERN + `state.gantt = [{ id: 9960001, name: 'Rohbau', start: '', end: '', status: 'Offen', _updatedAt: 1 }];
    state.meilensteine = [{ id: 9960002, name: 'Bodenplatte', datum: '2027-03-22', ganttId: 9960001, status: 'offen', _updatedAt: 1 }];`;
  const p = [];
  try {
    const r = await zpLauf({ text }, ZP_PDF, vorb);
    if (!r.vorschau) return 'keine Vorschau: ' + r.fehlerText;
    const inh = r.anfrage?.messages?.[0]?.content || [];
    if (r.anfrage?.model !== 'claude-sonnet-4-6' || inh[0]?.type !== 'document' || !/ABSCHNITT/.test(inh[inh.length - 1]?.text || '')) p.push('KI-Anfrage falsch aufgebaut');
    if (r.abs !== 4) p.push(`${r.abs} Abschnitte in der Vorschau statt 4 (3 + Ohne Abschnitt)`);
    if (!r.hinweise.some(h => /unsicher/.test(h))) p.push('kein Hinweis auf unsichere Daten');
    if (!r.hinweise.some(h => /„Rohbau“ gibt es schon/.test(h))) p.push('kein Hinweis auf vorhandenen Abschnitt');
    if (!/3 Abschnitte \+ 7 Termine/.test(r.knopf)) p.push('Knopf: ' + r.knopf);
    const s = await page.evaluate(async () => {
      await _zpUebernehmen();
      const g = n => state.gantt.find(x => x.name === n), m = n => state.meilensteine.filter(x => x.name === n);
      return { erd: g('Erdarbeiten'), roh: g('Rohbau'), dach: g('Dach'), n: state.gantt.length, einr: m('Baustelle einrichten')[0], aushub: m('Aushub Baugrube')[0], mauer: m('Mauerwerk EG')[0],
        boden: m('Bodenplatte').length, abnahme: m('Bauabnahme')[0], mN: state.meilensteine.length, balken: document.getElementById('rg-balken')?.innerText || '',
        seite: document.querySelector('.page.active')?.id, offen: (c => c.contains('open') && !c.contains('closing'))(document.getElementById('modal-zp-import').classList) };
    });
    if (s.n !== 3 || !s.erd || s.erd.start !== '2027-03-08' || s.erd.end !== '2027-03-19') p.push('Abschnitt Erdarbeiten falsch');
    if (!s.roh || s.roh.id !== 9960001 || s.roh.start !== '2027-03-22' || s.roh.end !== '2027-05-07') p.push('vorhandener Abschnitt Rohbau nicht ergänzt');
    if (!s.einr || String(s.einr.ganttId) !== String(s.erd?.id) || !/bis 0?9\.0?3\.2027/.test(s.einr.text) || !/Muster Bau/.test(s.einr.text) || s.einr.datum !== '2027-03-08') p.push('Termin/Notiz falsch: ' + JSON.stringify(s.einr));
    if (s.aushub?.status !== 'erledigt' || !s.aushub?.done) p.push('Status erledigt fehlt');
    if (s.mauer?.status !== 'arbeit') p.push('Status „in Arbeit“ fehlt bzw. Nummerierung nicht entfernt');
    if (s.boden !== 1) p.push(`Bodenplatte ${s.boden}× (doppelt)`);
    if (!s.abnahme || s.abnahme.datum !== '2027-06-01') p.push('Termin ohne Abschnitt fehlt');
    if (s.mN !== 7) p.push(`${s.mN} Termine statt 7`);
    if (!/3 Termine|übernommen/.test(s.balken) || !/Rückgängig/.test(s.balken)) p.push('Rückgängig-Balken fehlt: ' + s.balken);
    if (s.offen || s.seite !== 'page-planung') p.push(`Fenster nicht zu (${s.offen}) / nicht auf Zeitplan (${s.seite})`);
    // zweites Einlesen: nichts doppelt
    const r2 = await zpLauf({ text }, ZP_PDF);
    const s2 = await page.evaluate(async () => { await _zpUebernehmen(); return { n: state.gantt.length, mN: state.meilensteine.length, balken: document.getElementById('rg-balken')?.innerText || '' }; });
    if (!r2.vorschau || s2.n !== 3 || s2.mN !== 7) p.push(`zweites Einlesen: ${s2.n} Abschnitte, ${s2.mN} Termine (doppelt)`);
    if (!/schon vorhanden/.test(s2.balken)) p.push('zweites Einlesen meldet die übersprungenen nicht');
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: Plan nur mit Wochen ab Baubeginn → Baubeginn wählen, Daten werden berechnet; Erinnerungen abschaltbar', async () => {
  const text = 'INFO|Terminplan Zubau|Holzbau Steiner|\nA|Erdarbeiten|T+0|T+11|0\nA|Holzbau|T+21|T+32|0\nP|Holzbau|Fenster|T+49||||0\nA|Dach|W6|W7|1\nP|Dach|Dach|W6|W7|||1';
  const p = [];
  try {
    const r = await zpLauf({ text }, ZP_PDF, ZP_SICHERN + 'state.gantt = []; state.meilensteine = [];');
    if (!r.beginn) p.push('kein Feld „Baubeginn“');
    const s = await page.evaluate(async () => {
      _zpBeginn('2027-04-05'); _zpOpt('erinnern', false);
      const vorschauDatum = document.querySelector('#zp-vorschau .zp-a .zp-dtxt')?.dataset.iso;
      await _zpUebernehmen();
      const g = n => state.gantt.find(x => x.name === n);
      return { vorschauDatum, erd: g('Erdarbeiten'), holz: g('Holzbau'), dach: g('Dach'), dachPunkt: state.meilensteine.filter(m => m.name === 'Dach').length, fenster: state.meilensteine.find(m => m.name === 'Fenster') };
    });
    if (s.vorschauDatum !== '2027-04-05') p.push('Vorschau rechnet nicht mit dem Baubeginn');
    if (s.erd?.start !== '2027-04-05' || s.erd?.end !== '2027-04-16') p.push('Erdarbeiten: ' + JSON.stringify([s.erd?.start, s.erd?.end]));
    if (s.holz?.start !== '2027-04-26' || s.holz?.end !== '2027-05-07') p.push('Holzbau: ' + JSON.stringify([s.holz?.start, s.holz?.end]));
    if (s.fenster?.datum !== '2027-05-24' || String(s.fenster?.ganttId) !== String(s.holz?.id)) p.push('Fenster: ' + JSON.stringify(s.fenster));
    if (s.fenster?.remind !== false) p.push('Erinnerung trotz „aus“ an');
    if (s.dach?.start !== '2027-05-10' || s.dach?.end !== '2027-05-21') p.push('Wochen W6–W7: ' + JSON.stringify([s.dach?.start, s.dach?.end]));
    if (s.dachPunkt) p.push('Punkt mit gleichem Namen wie der Abschnitt wurde angelegt');
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: wenn es nicht klappt (kein Zeitplan, .mpp, Word, Zeitüberschreitung) → Meldung mit Tipps, Zeitplan unverändert', async () => {
  const p = [];
  try {
    const vor = await page.evaluate(() => { window.__zpAlt = JSON.stringify({ g: state.gantt, m: state.meilensteine }); return window.__zpAlt; });
    const a = await zpLauf({ text: 'FEHLER|Das ist ein Angebot, kein Terminplan.' }, ZP_PDF);
    if (!a.fehler || !/kein Bauzeitplan erkannt/.test(a.fehlerText) || !/Angebot, kein Terminplan/.test(a.fehlerText) || !/nicht verändert/.test(a.fehlerText)) p.push('FEHLER-Antwort: ' + a.fehlerText.slice(0, 80));
    const b = await zpLauf({ text: 'x' }, `new File(['x'], 'plan.mpp')`);
    if (b.aufrufe || !/\.mpp/.test(b.fehlerText) || !/PDF/.test(b.fehlerText)) p.push('.mpp: ' + b.aufrufe + ' KI-Aufrufe / ' + b.fehlerText.slice(0, 60));
    const c = await zpLauf({ text: 'x' }, `new File(['x'], 'plan.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })`);
    if (c.aufrufe || !/Dateiformat/.test(c.fehlerText)) p.push('Word-Datei nicht abgefangen');
    const d = await zpLauf({ status: 504 }, ZP_PDF);
    if (!/zu lange/.test(d.fehlerText)) p.push('Zeitüberschreitung: ' + d.fehlerText.slice(0, 60));
    const e = await zpLauf({ text: 'Hier ist leider nichts Brauchbares.' }, ZP_PDF);
    if (!e.fehler) p.push('leere Antwort führt nicht zur Meldung');
    const nach = await page.evaluate(() => JSON.stringify({ g: state.gantt, m: state.meilensteine }));
    if (nach !== vor) p.push('Zeitplan wurde verändert');
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: sehr langer Plan (abgeschnittene Antwort) → Hinweis, erkannter Teil übernehmbar', async () => {
  const zeilen = ['A|Rohbau|2027-03-01|2027-06-30|0'];
  for (let i = 1; i <= 30; i++) zeilen.push(`P|Rohbau|Vorgang ${i}|2027-03-${String(i).padStart(2, '0')}|||||0`.replace('|||||0', '||||0'));
  zeilen.push('P|Rohbau|Vorgang 31|2027-0');
  const p = [];
  try {
    const r = await zpLauf({ text: zeilen.join('\n'), stop_reason: 'max_tokens' }, ZP_PDF, ZP_SICHERN + 'state.gantt = []; state.meilensteine = [];');
    if (!r.hinweise.some(h => /sehr lang/.test(h))) p.push('kein Hinweis „sehr lang“');
    if (!/30 Termine/.test(r.knopf)) p.push('Knopf: ' + r.knopf);
    const n = await page.evaluate(async () => { await _zpUebernehmen(); return state.meilensteine.length; });
    if (n !== 30) p.push(`${n} Termine übernommen statt 30`);
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: „Bisherigen Zeitplan ersetzen“ + Rückgängig holt den alten zurück und entfernt die neuen', async () => {
  const p = [];
  try {
    const r = await zpLauf({ text: 'A|Neu A|2027-01-01|2027-01-31|0\nP|Neu A|Neu P|2027-01-10||||0' }, ZP_PDF, ZP_SICHERN + `state.gantt = [{ id: 9960101, name: 'Alt 1', start: '2026-01-01', end: '2026-02-01', _updatedAt: 1 }, { id: 9960102, name: 'Alt 2', _updatedAt: 1 }];
      state.meilensteine = [{ id: 9960103, name: 'Alt P', datum: '2026-01-05', ganttId: 9960101, status: 'erledigt', done: true, _updatedAt: 1 }];`);
    if (!r.vorschau) return 'keine Vorschau';
    const s = await page.evaluate(async () => {
      if (!document.querySelector('#zp-vorschau input[name="zp-modus"][value="ersetzen"]')) return { keineWahl: true };
      showConfirm = async () => true;
      _zpOpt('modus', 'ersetzen');
      await _zpUebernehmen();
      const nach = { g: state.gantt.map(x => x.name).sort().join(','), m: state.meilensteine.map(x => x.name).join(',') };
      document.getElementById('rg-knopf').click();
      return { nach, zurueck: { g: state.gantt.map(x => x.name).sort().join(','), m: state.meilensteine.map(x => x.name + ':' + x.status).join(',') }, grab: !!(state._deletedIds || {})['9960101'] };
    });
    if (s.keineWahl) return 'keine Wahl „ersetzen“ trotz vorhandenem Zeitplan';
    if (s.nach.g !== 'Neu A' || s.nach.m !== 'Neu P') p.push('Ersetzen: ' + JSON.stringify(s.nach));
    if (s.zurueck.g !== 'Alt 1,Alt 2' || s.zurueck.m !== 'Alt P:erledigt') p.push('Rückgängig: ' + JSON.stringify(s.zurueck));
    if (s.grab) p.push('Grabstein des wiederhergestellten Abschnitts blieb');
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: Excel (Datum DD.MM.YYYY → JJJJ-MM-TT) und MS-Project-XML (ohne Basisplan-Daten) kommen richtig bei der KI an', async () => {
  const p = [];
  try {
    const x = await zpLauf({ text: 'A|Rohbau|2027-04-06|2027-04-16|0' }, `(async () => {
      const X = await _ladeXlsx();
      const ws = X.utils.aoa_to_sheet([['Pos', 'Leistung', 'Start', 'Ende'], [1, 'Baustelleneinrichtung', 46483, 46484], [2, 'Erdarbeiten', 46485, 46493]]);
      ['C2', 'D2', 'C3', 'D3'].forEach(k => { ws[k].z = 'DD.MM.YYYY'; });
      const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Terminplan');
      return new File([X.write(wb, { type: 'array', bookType: 'xlsx' })], 'Terminplan.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    })()`, ZP_SICHERN);
    const t = (x.anfrage?.messages?.[0]?.content || []).map(c => c.text || '').join('\n');
    if (!/## Tabellenblatt: Terminplan/.test(t) || !/1;Baustelleneinrichtung;2027-04-06;2027-04-07/.test(t) || !/2;Erdarbeiten;2027-04-08;2027-04-16/.test(t)) p.push('Excel-Text: ' + t.slice(0, 160).replace(/\n/g, ' ⏎ '));
    if (!x.vorschau) p.push('Excel: keine Vorschau');
    const xml = `<?xml version="1.0"?><Project xmlns="http://schemas.microsoft.com/project"><Tasks>
      <Task><UID>1</UID><Name>Rohbau</Name><OutlineLevel>1</OutlineLevel><Start>2027-03-22T08:00:00</Start><Finish>2027-05-07T17:00:00</Finish><Milestone>0</Milestone><PercentComplete>0</PercentComplete></Task>
      <Task><UID>2</UID><Name>Bodenplatte</Name><OutlineLevel>2</OutlineLevel><Start>2027-03-22T08:00:00</Start><Finish>2027-03-26T17:00:00</Finish><Milestone>0</Milestone><PercentComplete>100</PercentComplete><Baseline><Start>2026-01-01T08:00:00</Start><Finish>2026-01-02T08:00:00</Finish></Baseline></Task>
    </Tasks></Project>`;
    const m = await zpLauf({ text: 'A|Rohbau|2027-03-22|2027-05-07|0' }, `new File([${JSON.stringify(xml)}], 'Plan.xml', { type: 'text/xml' })`);
    const tm = (m.anfrage?.messages?.[0]?.content || []).map(c => c.text || '').join('\n');
    if (!/Ebene;Name;Beginn;Ende/.test(tm) || !/2;Bodenplatte;2027-03-22;2027-03-26;;100/.test(tm) || /2026-01-01/.test(tm)) p.push('XML-Text: ' + tm.slice(0, 200).replace(/\n/g, ' ⏎ '));
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: Vorschau übersichtlich – Zeitleiste mit Balken je Abschnitt, Abschnitte zugeklappt, Datum antippen zum Ändern', async () => {
  const text = ['INFO|Bauzeitplan|Muster Bau|', 'A|Erdarbeiten|2027-03-01|2027-03-12|0', 'P|Erdarbeiten|Aushub|2027-03-01|2027-03-05|||0',
    'A|Rohbau|2027-03-15|2027-05-28|1', 'P|Rohbau|Keller|2027-03-15|2027-04-02|||0', 'P|Rohbau|EG|2027-04-05|2027-04-30|||1', 'A|Dach|2027-06-01|2027-06-30|0'].join('\n');
  const p = [];
  try {
    const r = await zpLauf({ text }, ZP_PDF, ZP_SICHERN + 'state.gantt = []; state.meilensteine = [];');
    if (!r.vorschau) return 'keine Vorschau';
    const s = await page.evaluate(async () => {
      const v = document.getElementById('zp-vorschau');
      const balken = [...v.querySelectorAll('.zp-zl-b')].map(b => ({ l: parseFloat(b.style.left), w: parseFloat(b.style.width), u: b.classList.contains('zp-zl-u') }));
      const namen = [...v.querySelectorAll('.zp-zl-z:not(.zp-zl-achse) .zp-zl-n')].map(n => n.textContent);
      const ticks = [...v.querySelectorAll('.zp-zl-t')].map(t => t.textContent);
      const summe = v.querySelector('.zp-summe')?.innerText || '';
      const zuAnfang = v.querySelectorAll('.zp-p').length;
      v.querySelectorAll('.zp-zl-b')[1].click();
      const nachKlick = v.querySelectorAll('.zp-a[data-ai="1"] .zp-p').length;
      // Datum des Termins „Keller“ antippen und aendern
      const knopf = v.querySelector('.zp-a[data-ai="1"] .zp-p .zp-dtxt');
      const vorher = knopf?.textContent;
      knopf.click();
      const feld = v.querySelector('.zp-a[data-ai="1"] .zp-p input[type=date]');
      const feldDa = !!feld;
      if (feld) { feld.value = '2027-03-22'; feld.dispatchEvent(new Event('change')); }
      const nachher = v.querySelector('.zp-a[data-ai="1"] .zp-p .zp-dtxt')?.textContent;
      const opt = v.querySelector('details.zp-optionen');
      const optZu = opt && !opt.open, optText = opt?.querySelector('summary')?.innerText || '';
      await _zpUebernehmen();
      return { balken, namen, ticks, summe, zuAnfang, nachKlick, vorher, feldDa, nachher, optZu, optText, keller: state.meilensteine.find(m => m.name === 'Keller')?.datum };
    });
    if (s.balken.length !== 3 || s.namen.join(',') !== 'Erdarbeiten,Rohbau,Dach') p.push('Zeitleiste: ' + JSON.stringify(s.namen));
    else {
      const [e, r2, d] = s.balken;
      if (!(e.l === 0 && r2.l > e.l + e.w - 1 && d.l > r2.l + r2.w - 1 && d.l + d.w <= 100.01)) p.push('Balken falsch gelegen: ' + JSON.stringify(s.balken));
      if (!r2.u || e.u) p.push('unsicherer Abschnitt nicht gestreift');
    }
    if (!s.ticks.some(t => /^Mär/.test(t)) || !s.ticks.some(t => /^Jun/.test(t))) p.push('Monate fehlen: ' + s.ticks.join(','));
    if (!/3 Abschnitte · 3 Termine · 01\.03\.2027 – 30\.06\.2027/.test(s.summe)) p.push('Zusammenfassung: ' + s.summe);
    if (s.zuAnfang !== 0) p.push('Abschnitte nicht zugeklappt');
    if (s.nachKlick !== 2) p.push('Balken antippen klappt den Abschnitt nicht auf');
    if (s.vorher !== '15.03.' || !s.feldDa || s.nachher !== '22.03.') p.push(`Datum ändern: ${s.vorher} → Feld ${s.feldDa} → ${s.nachher}`);
    if (s.keller !== '2027-03-22') p.push('geändertes Datum nicht übernommen: ' + s.keller);
    if (!s.optZu || !/Optionen/.test(s.optText)) p.push('Optionen nicht eingeklappt');
  } finally { await zpZurueck(); }
  return p.join(' · ');
});

await scenario('Bauzeitplan einlesen: Knopf „📄 Einlesen“ im Zeitplan und Vorschau passen aufs Handy (kein Seitwärts-Scrollen)', async () => {
  const text = 'A|Baustelleneinrichtung und Erdarbeiten mit langem Namen|2027-03-08|2027-03-19|0\nP|Baustelleneinrichtung und Erdarbeiten mit langem Namen|Fundamenterder und Streifenfundamente samt Bewehrung|2027-03-16|2027-03-19|Baumeister Muster Bau GmbH & Co KG|B|1';
  try {
    const r = await zpLauf({ text }, ZP_PDF, ZP_SICHERN);
    if (!r.vorschau) return 'keine Vorschau';
    return await page.evaluate(() => {
      const p = [], w = innerWidth;
      const k = document.getElementById('btn-zp-import');
      if (!k) p.push('kein Knopf „Einlesen“ im Zeitplan');
      [...document.querySelectorAll('#plan-header-btns button')].forEach(b => { const r = b.getBoundingClientRect(); if (r.right > w + 1 || r.left < -1) p.push('Knopf ragt raus: ' + b.textContent.trim()); });
      _zpToggle(0);
      const m = document.querySelector('#modal-zp-import .modal').getBoundingClientRect();
      if (!document.querySelector('#zp-vorschau .zp-p')) p.push('Aufklappen zeigt keine Termine');
      document.querySelectorAll('#zp-vorschau .zp-a-kopf, #zp-vorschau .zp-p, #zp-vorschau .zp-zl-z, #zp-vorschau .zp-a-zeit').forEach(el => { const r = el.getBoundingClientRect(); if (r.right > m.right + 1) p.push('ragt aus dem Fenster: ' + el.className); });
      const v = document.getElementById('zp-vorschau'); if (v.scrollWidth > v.clientWidth + 1) p.push('Vorschau scrollt seitwärts');
      if (document.documentElement.scrollWidth > w + 1) p.push('Seite scrollt seitwärts');
      return [...new Set(p)].join(' · ');
    });
  } finally { await zpZurueck(); }
});

// ── Förderungen (Kundenwunsch 22.12.2026): eigene Liste im Budget, das Budget rechnet mit Kosten nach Förderung ──
await scenario('Förderungen: erfassen, Budget rechnet mit Kosten nach Förderung (gesamt, je Kategorie, Startseite), Frist bei „Demnächst fällig“, Suche, Export, Löschen + Rückgängig', async () => {
  const p = [];
  await page.evaluate(() => { window.__foeAlt = JSON.stringify({ f: state.foerderungen || [], b: state.budgetKat, k: state.kosten, d: state.dateien || [] }); window.showConfirm = async () => true; });
  try {
    const r = await page.evaluate(async () => {
      state.budgetKat = [{ id: 9950001, name: 'Heizung', budget: 30000, _updatedAt: 1 }, { id: 9950002, name: 'Rohbau', budget: 100000, _updatedAt: 1 }];
      state.kosten = [{ id: 9950011, datum: today(), beschr: 'Wärmepumpe', kat: 'Heizung', betrag: 20000, status: 'Bezahlt', _updatedAt: 1 },
                      { id: 9950012, datum: today(), beschr: 'Ziegel', kat: 'Rohbau', betrag: 40000, status: 'Bezahlt', _updatedAt: 1 }];
      state.foerderungen = [];
      showPage('budget');
      const vorher = getComputedStyle(document.getElementById('bg-foe-box')).display;
      const leer = document.getElementById('foe-liste').innerText;
      const v = (id, x) => { document.getElementById(id).value = x; };
      neueFoerderung();
      const katOpt = [...document.getElementById('foe-kat').options].map(o => o.value);
      v('foe-name', 'Heizungstausch'); v('foe-art', 'zuschuss'); v('foe-betrag', '7.500'); v('foe-status', 'bewilligt');
      v('foe-kat', 'Heizung'); v('foe-frist-art', 'auszahlung'); v('foe-frist', _lokalTag(2));
      _foeDateiGewaehlt({ files: [new File([new Uint8Array([37, 80, 68, 70])], 'Bescheid Heizung.pdf', { type: 'application/pdf' })], value: '' });
      const anhangInfo = document.getElementById('foe-anhang-info').innerText;
      _foeAnhangWeg();
      await saveFoerderung();
      neueFoerderung(); v('foe-name', 'KfW-Kredit'); v('foe-art', 'kredit'); v('foe-betrag', '50000'); v('foe-status', 'beantragt'); _foeArtHinweis();
      const kreditHinweis = document.getElementById('foe-art-hinweis').innerText;
      await saveFoerderung();
      neueFoerderung(); v('foe-name', 'Landesförderung'); v('foe-betrag', '3000'); v('foe-status', 'beantragt');
      await saveFoerderung();
      const t = id => document.getElementById(id)?.textContent || '';
      const erg = { vorher, leer, katOpt, anhangInfo, kreditHinweis, n: state.foerderungen.length,
        box: getComputedStyle(document.getElementById('bg-foe-box')).display, foe: t('bg-foe'), foeSub: t('bg-foe-sub'), eigen: t('bg-total-spent'), eigenSub: t('bg-spent-sub'), rest: t('bg-total-rest'),
        deckel: (v => [v.netto, v.abzug, v.offen, v.kat.Heizung.netto, v.kat.Heizung.abzug].join('|'))(_foeVerrechnung(state.kosten, ['Heizung', 'Rohbau'],
          [{ art: 'zuschuss', status: 'bewilligt', betrag: 25000, kat: 'Heizung' }, { art: 'zuschuss', status: 'ausbezahlt', betrag: 1000, kat: '' }, { art: 'kredit', status: 'bewilligt', betrag: 9999, kat: 'Rohbau' }])),
        zeilen: [...document.querySelectorAll('#foe-liste .foe-zeile')].map(z => z.innerText), summe: t('foe-summe'),
        heiz: [...document.querySelectorAll('#budget-table tr')].find(tr => /Heizung/.test(tr.innerText))?.innerText || '',
        f1: JSON.parse(JSON.stringify(state.foerderungen.find(f => f.name === 'Heizungstausch') || {})),
        treffer: _sucheTreffer('Heizungstausch').map(x => x.titel + '|' + x.T?.t).join(' / '),
        tab: (_exDaten().tabellen['Förderungen'] || []).length };
      showPage('dashboard'); renderDashboard(); renderDashReminders();
      erg.faellig = document.getElementById('dash-reminders')?.innerText || '';
      erg.dash = t('d-spent') + ' | ' + t('d-spent-sub') + ' | ' + t('d-remaining');
      // ausbezahlt: Frist verschwindet, Kosten nach Förderung bleiben gleich
      showPage('budget'); editFoerderung(erg.f1.id); v('foe-status', 'ausbezahlt'); await saveFoerderung();
      erg.ausbez = { eigen: t('bg-total-spent'), sub: t('bg-foe-sub'), zeile: [...document.querySelectorAll('#foe-liste .foe-zeile')].find(z => /Heizungstausch/.test(z.innerText))?.innerText || '' };
      await deleteFoerderung(erg.f1.id);
      erg.geloescht = { n: state.foerderungen.length, eigen: t('bg-total-spent'), knopf: !!document.getElementById('rg-knopf') };
      document.getElementById('rg-knopf')?.click();
      await new Promise(r => setTimeout(r, 300));
      renderBudget();
      erg.zurueck = { n: (state.foerderungen || []).length, eigen: t('bg-total-spent') };
      return erg;
    });
    if (r.vorher !== 'none') p.push('Förder-Kennzahlen sichtbar, obwohl keine Förderung erfasst ist');
    if (!/Noch keine Förderungen/.test(r.leer)) p.push('Leerer Zustand fehlt: ' + r.leer.slice(0, 80));
    if (!r.katOpt.includes('Heizung') || r.katOpt[0] !== '') p.push('Kategorie-Auswahl falsch: ' + r.katOpt.join(','));
    if (!/Bescheid Heizung\.pdf/.test(r.anhangInfo)) p.push('gewählte Datei wird nicht angezeigt');
    if (!/zurückgezahlt/.test(r.kreditHinweis)) p.push('Hinweis bei Förderkredit fehlt');
    if (r.n !== 3) p.push(`${r.n} Förderungen statt 3`);
    if (r.box === 'none') p.push('Förder-Kennzahlen bleiben versteckt');
    if (!/^−\s?.*7[.\s\u202f\u00a0]500/.test(r.foe)) p.push('Förderungen-Kennzahl: ' + r.foe);
    if (!/3[.\s\u202f\u00a0]000/.test(r.foeSub) || !/Förderkredite.*50[.\s\u202f\u00a0]000/.test(r.foeSub)) p.push('Förder-Unterzeile: ' + r.foeSub);
    if (!/52[.\s\u202f\u00a0]500/.test(r.eigen)) p.push('Ausgegeben nach Förderung (60.000 − 7.500) falsch: ' + r.eigen);
    if (!/nach Förderung/.test(r.eigenSub) || !/60[.\s\u202f\u00a0]000/.test(r.eigenSub)) p.push('Hinweis Rechnungssumme fehlt: ' + r.eigenSub);
    if (!/77[.\s\u202f\u00a0]500/.test(r.rest)) p.push('Verbleibend (130.000 − 52.500) falsch: ' + r.rest);
    if (r.deckel !== '39000|21000|5000|0|20000') p.push('Verrechnung höchstens bis zur Rechnungssumme / Kredit zählt nicht: ' + r.deckel);
    if (!/52[.\s\u202f\u00a0]500/.test(r.dash) || !/nach Förderung/.test(r.dash)) p.push('Startseite rechnet nicht mit Kosten nach Förderung: ' + r.dash);
    if (!/Heizungstausch/.test(r.zeilen[0] || '') || !/Auszahlung erwartet/.test(r.zeilen[0]) || !/in 2 Tagen/.test(r.zeilen[0])) p.push('Liste: Förderung mit Frist nicht oben / Frist fehlt: ' + (r.zeilen[0] || '').replace(/\n/g, ' '));
    if (!/Zuschüsse bewilligt.*7[.\s\u202f\u00a0]500/.test(r.summe)) p.push('Summenzeile: ' + r.summe);
    if (!/12[.\s\u202f\u00a0]500/.test(r.heiz) || !/Förderung.*7[.\s\u202f\u00a0]500/s.test(r.heiz) || !/17[.\s\u202f\u00a0]500/.test(r.heiz)) p.push('Kategorie Heizung (ausgegeben 12.500, Rest 17.500) falsch: ' + r.heiz.replace(/\n/g, ' '));
    if (r.f1.betrag !== 7500 || r.f1.kat !== 'Heizung' || r.f1.art !== 'zuschuss' || r.f1.status !== 'bewilligt' || r.f1.remind !== '7' || !r.f1._updatedAt || r.f1.dateiId != null) p.push('gespeicherte Förderung: ' + JSON.stringify(r.f1));
    if (!/Heizungstausch\|foerderungen/.test(r.treffer)) p.push('Suche findet die Förderung nicht: ' + r.treffer);
    if (r.tab !== 4) p.push(`Export-Tabelle: ${r.tab} Zeilen statt 4`);
    if (!/Heizungstausch/.test(r.faellig) || !/Förder/.test(r.faellig)) p.push('„Demnächst fällig“ ohne Förder-Frist: ' + r.faellig.replace(/\n/g, ' '));
    if (!/52[.\s\u202f\u00a0]500/.test(r.ausbez.eigen) || !/ausbezahlt/.test(r.ausbez.sub) || /Auszahlung erwartet/.test(r.ausbez.zeile)) p.push('nach „ausbezahlt“: ' + JSON.stringify(r.ausbez));
    if (r.geloescht.n !== 2 || !/60[.\s\u202f\u00a0]000/.test(r.geloescht.eigen) || !r.geloescht.knopf) p.push('Löschen: ' + JSON.stringify(r.geloescht));
    if (r.zurueck.n !== 3 || !/52[.\s\u202f\u00a0]500/.test(r.zurueck.eigen)) p.push('Rückgängig: ' + JSON.stringify(r.zurueck));
  } finally {
    await page.evaluate(() => { const a = JSON.parse(window.__foeAlt); state.foerderungen = a.f; state.budgetKat = a.b; state.kosten = a.k; state.dateien = a.d;
      closeModal('modal-foerderung'); document.getElementById('rg-balken')?.remove(); showConfirm = window.__echtesConfirm; save(); showPage('dashboard'); });
  }
  return p.join(' · ');
});

// ── Skonto genutzt? (Simon, 22.12.2026): nach Ablauf bzw. beim Bezahlt-Markieren nachfragen, „Ja“ bucht mit Skonto ──
await scenario('Skonto: nach Ablauf Nachfrage, „Ja“ bucht mit Skonto (Budget), „Nein“ lässt den Betrag, Bearbeiten zeigt den Rechnungsbetrag, beim Bezahlt-Markieren gefragt', async () => {
  const p = [];
  await page.evaluate(() => { window.__skAlt = JSON.stringify({ k: state.kosten, b: state.budgetKat, f: state.foerderungen || [] }); });
  try {
    const r = await page.evaluate(async () => {
      const gestern = _lokalTag(-1), bald = _lokalTag(5);
      state.budgetKat = [{ id: 9930001, name: 'Heizung', budget: 30000, _updatedAt: 1 }];
      state.foerderungen = [];
      state.kosten = [
        { id: 9930011, datum: today(), beschr: 'Wärmepumpe', anbieter: 'Haustechnik Huber', kat: 'Heizung', mwst: 20, netto: 8333.33, betrag: 10000, status: 'Ausstehend', skontoProz: 2, skontoBis: gestern, _updatedAt: 1 },
        { id: 9930012, datum: today(), beschr: 'Fußbodenheizung', kat: 'Heizung', mwst: 20, netto: 4166.67, betrag: 5000, status: 'Bezahlt', skontoProz: 3, skontoBis: gestern, _updatedAt: 1 },
        { id: 9930013, datum: today(), beschr: 'Speicher', kat: 'Heizung', mwst: 20, netto: 1666.67, betrag: 2000, status: 'Ausstehend', skontoProz: 3, skontoBis: bald, _updatedAt: 1 }];
      try { Object.keys(localStorage).filter(x => x.startsWith('planory_skonto_frage_')).forEach(x => localStorage.removeItem(x)); } catch (e) {}
      document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
      const offen = m => (c => c.contains('open') && !c.contains('closing'))(document.getElementById(m).classList);
      const erg = {};
      window.__skontoAuchDemo = true;   // im Demo-Modus fragt die App beim Start bewusst nicht
      const zeilenNach = f => { _kfSchreiben(f); showPage('kosten'); renderKosten(); return [...document.querySelectorAll('#kosten-table tr')].map(tr => tr.innerText).filter(t => /Wärmepumpe|Fußbodenheizung|Speicher/.test(t)).map(t => t.split('\n').find(x => /Wärmepumpe|Fußbodenheizung|Speicher/.test(x))); };
      erg.filterOffen = zeilenNach({ skonto: 'offen' }).join(',');
      erg.chip = document.getElementById('kosten-filter-info')?.innerText || '';
      showPage('dashboard'); renderDashReminders();
      erg.start = document.getElementById('dash-reminders')?.innerText || '';
      _kfSchreiben({});
      erg.auto = _skontoNachfrage(null, false);
      erg.zeilen = [...document.querySelectorAll('#sk-liste .sk-zeile')].map(z => z.innerText.replace(/\n/g, ' '));
      _skontoAntwort('9930011', true);
      const k1 = state.kosten.find(k => k.id === 9930011);
      erg.k1 = { betrag: k1.betrag, rechnung: k1.betragRechnung, netto: k1.netto, status: k1.status, g: k1.skontoGenutzt };
      erg.nachJa = { offen: offen('modal-skonto'), n: document.querySelectorAll('#sk-liste .sk-zeile').length };
      _skontoAntwort('9930012', false);
      const k2 = state.kosten.find(k => k.id === 9930012);
      erg.k2 = { betrag: k2.betrag, g: k2.skontoGenutzt, rechnung: k2.betragRechnung };
      await new Promise(r => setTimeout(r, 400));
      erg.zu = !offen('modal-skonto');
      erg.zweitesMal = _skontoNachfrage(null, false);
      erg.filterGenutzt = zeilenNach({ skonto: 'genutzt' }).join(',');
      erg.filterNicht = zeilenNach({ skonto: 'nicht' }).join(',');
      _kfSchreiben({});
      showPage('dashboard'); renderDashReminders();
      erg.startDanach = document.getElementById('dash-reminders')?.innerText || '';
      showPage('budget'); renderBudget();
      erg.budget = document.getElementById('bg-total-spent').textContent;
      showPage('kosten'); renderKosten();
      erg.zeileK1 = [...document.querySelectorAll('#kosten-table tr')].map(tr => tr.innerText).find(t => /Wärmepumpe/.test(t)) || '';
      // Bearbeiten: Feld zeigt den Rechnungsbetrag, „Nein“ stellt zurück, „Ja“ wieder mit Skonto
      editKosten(9930011);
      erg.feld = document.getElementById('k-betrag').value; erg.wahl = document.getElementById('k-skonto-genutzt').value;
      erg.zeileSichtbar = getComputedStyle(document.getElementById('k-skonto-genutzt-row')).display !== 'none';
      document.getElementById('k-skonto-genutzt').value = 'nein'; await saveKosten();
      const k1b = state.kosten.find(k => k.id === 9930011);
      erg.nein = { betrag: k1b.betrag, g: k1b.skontoGenutzt, rechnung: k1b.betragRechnung };
      editKosten(9930011); document.getElementById('k-skonto-genutzt').value = 'ja'; await saveKosten();
      const k1c = state.kosten.find(k => k.id === 9930011);
      erg.ja = { betrag: k1c.betrag, g: k1c.skontoGenutzt, rechnung: k1c.betragRechnung };
      // Speicher (Frist läuft noch) als bezahlt markieren → sofort gefragt
      editKosten(9930013); document.getElementById('k-status').value = 'Bezahlt'; document.getElementById('k-skonto-genutzt').value = ''; await saveKosten();
      await new Promise(r => setTimeout(r, 700));
      erg.bezahltFrage = offen('modal-skonto') ? [...document.querySelectorAll('#sk-liste .sk-zeile')].map(z => z.innerText.replace(/\n/g, ' ')).join(' / ') : '';
      erg.export = ((_exDaten().tabellen['Ausgaben'] || []).find(z => z.includes('Wärmepumpe')) || []).join(' | ');
      return erg;
    });
    if (!/Wärmepumpe/.test(r.filterOffen) || !/Fußbodenheizung/.test(r.filterOffen) || /Speicher/.test(r.filterOffen)) p.push('Filter „Skonto offen“: ' + r.filterOffen);
    if (!/Skonto offen/.test(r.chip)) p.push('Filter-Chip fehlt: ' + r.chip);
    if (!/Skonto genutzt\?/.test(r.start) || !/2 Rechnungen/.test(r.start)) p.push('Startseite zeigt die offenen Skonto-Fragen nicht: ' + r.start.replace(/\n/g, ' '));
    if (r.filterGenutzt !== 'Wärmepumpe' || r.filterNicht !== 'Fußbodenheizung') p.push(`Filter genutzt/nicht genutzt: ${r.filterGenutzt} / ${r.filterNicht}`);
    if (/Skonto genutzt\?/.test(r.startDanach)) p.push('Startseite zeigt die Skonto-Frage nach der Antwort noch');
    if (!r.auto || r.zeilen.length !== 2 || !r.zeilen.some(z => /Wärmepumpe/.test(z) && /9[.\s\u202f\u00a0]800/.test(z)) || r.zeilen.some(z => /Speicher/.test(z))) p.push('Nachfrage beim Start: ' + JSON.stringify({ auto: r.auto, zeilen: r.zeilen }));
    if (r.k1.betrag !== 9800 || r.k1.rechnung !== 10000 || Math.abs(r.k1.netto - 8166.66) > 0.02 || r.k1.status !== 'Bezahlt' || r.k1.g !== true) p.push('„Ja“: ' + JSON.stringify(r.k1));
    if (!r.nachJa.offen || r.nachJa.n !== 1) p.push('nach „Ja“ bleibt die zweite Frage nicht stehen: ' + JSON.stringify(r.nachJa));
    if (r.k2.betrag !== 5000 || r.k2.g !== false || r.k2.rechnung != null) p.push('„Nein“: ' + JSON.stringify(r.k2));
    if (!r.zu) p.push('Fenster bleibt nach der letzten Antwort offen');
    if (r.zweitesMal) p.push('fragt am selben Tag noch einmal');
    if (!/16[.\s\u202f\u00a0]800/.test(r.budget)) p.push('Budget rechnet nicht mit Skonto (9.800 + 5.000 + 2.000): ' + r.budget);
    if (!/Skonto/.test(r.zeileK1) || !/10[.\s\u202f\u00a0]000/.test(r.zeileK1)) p.push('Liste ohne Skonto-Kennzeichen/Rechnungsbetrag: ' + r.zeileK1.replace(/\n/g, ' '));
    if (!/^10[.\s\u202f\u00a0]?000/.test(r.feld) || r.wahl !== 'ja' || !r.zeileSichtbar) p.push('Bearbeiten: ' + JSON.stringify({ feld: r.feld, wahl: r.wahl, sichtbar: r.zeileSichtbar }));
    if (r.nein.betrag !== 10000 || r.nein.g !== false || r.nein.rechnung != null) p.push('Bearbeiten „Nein“: ' + JSON.stringify(r.nein));
    if (r.ja.betrag !== 9800 || r.ja.g !== true || r.ja.rechnung !== 10000) p.push('Bearbeiten „Ja“: ' + JSON.stringify(r.ja));
    if (!/Speicher/.test(r.bezahltFrage)) p.push('beim Bezahlt-Markieren keine Nachfrage: ' + r.bezahltFrage);
    if (!/Skonto 2 %/.test(r.export)) p.push('Export ohne Skonto-Vermerk: ' + r.export);
  } finally {
    await page.evaluate(() => { delete window.__skontoAuchDemo; _kfSchreiben({}); const a = JSON.parse(window.__skAlt); state.kosten = a.k; state.budgetKat = a.b; state.foerderungen = a.f;
      document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); save(); showPage('dashboard'); });
  }
  return p.join(' · ');
});

// ── Lange Texte (Simon, 20.12.2026: im Bautagebuch schrieb ein langer Titel über die Knöpfe) ──
await scenario('Lange Texte: nichts ragt aus Karten, nichts überdeckt Knöpfe oder andere Texte (Handy + Computer)', async () => {
  const HILFE = readFileSync(path.join(here, 'lange-texte.js'), 'utf8');
  const SEITEN = ['dashboard', 'budget', 'kosten', 'rechnungen', 'zahlungsplan', 'kostenaufteilung', 'kostenchart', 'planung', 'aufgaben', 'helfer', 'tagebuch',
    'fotos', 'grundrisse', 'dokumente', 'angebote', 'maengel', 'kontakte', 'dokumentation', 'wartung', 'abhaengigkeiten', 'settings'];
  const fund = [];
  const pruefe = async (pg, breite) => {
    await pg.addScriptTag({ content: HILFE });
    const alt = await pg.evaluate(() => JSON.stringify(state));
    try {
      await pg.evaluate(() => { __langFuellen(); try { Object.keys(PAGE_HINTS || {}).forEach(k => _seenHints.add(k)); } catch (e) {} });
      for (const s of SEITEN) {
        const r = await pg.evaluate(async s => { try { showPage(s); } catch (e) { return ['Seite lässt sich nicht öffnen: ' + e.message]; } await new Promise(r => setTimeout(r, 200)); return __langPruefen(s); }, s);
        r.forEach(x => fund.push(`${breite} ${s}: ${x}`));
      }
    } finally { await pg.evaluate(a => { const o = JSON.parse(a); Object.keys(o).forEach(k => { state[k] = o[k]; }); showPage('dashboard'); }, alt); }
  };
  await pruefe(page, '390px');
  const d = await boot({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  try { await pruefe(d.page, '1280px'); } finally { await d.ctx.close(); }
  return fund.slice(0, 8).join(' · ') + (fund.length > 8 ? ` … (+${fund.length - 8} weitere)` : '');
});

await scenario('Anmelden mit Apple/Google: Knöpfe nur wenn eingeschaltet (nur Web), richtiger Anbieter, Fehler-Rückkehr, Herkunft', async () => {
  const d = await boot();
  try {
    let antwort = { external: { apple: true, google: true } };
    await d.page.route('**/auth/v1/settings', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(antwort) }));
    const sicht = async () => d.page.evaluate(async () => {
      _anbieterGeprueft = null; showAuthOverlay(); await new Promise(r => setTimeout(r, 200));
      const v = id => { const el = document.getElementById(id); return !!el && el.offsetParent !== null; };
      return { box: v('auth-anbieter'), apple: v('btn-anbieter-apple'), google: v('btn-anbieter-google') };
    });
    const f = [];
    const an = await sicht();
    if (!an.box || !an.apple || !an.google) f.push('eingeschaltet, aber Knöpfe fehlen: ' + JSON.stringify(an));
    antwort = { external: { apple: false, google: true } };
    const nurG = await sicht();
    if (nurG.apple || !nurG.google) f.push('nur Google eingeschaltet: ' + JSON.stringify(nurG));
    antwort = { external: { apple: false, google: false } };
    const aus = await sicht();
    if (aus.box) f.push('ausgeschaltet, Knöpfe trotzdem sichtbar');
    antwort = { external: { apple: true, google: true } };
    const r = await d.page.evaluate(async () => {
      const aufrufe = []; supa.auth.signInWithOAuth = async o => { aufrufe.push(o); return { error: null }; };
      await anmeldenMit('google'); await anmeldenMit('apple'); await anmeldenMit('facebook');
      // native App: ausgeblendet
      const echt = window.Capacitor; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} };
      _anbieterGeprueft = null; await _anbieterZeigen();
      const nativ = document.getElementById('auth-anbieter').style.display;
      window.Capacitor = echt;
      // Fehler-Rückkehr
      history.replaceState({}, '', location.pathname + '#error=access_denied&error_description=User+cancelled+the+authorization');
      const fehler = _anbieterFehler();
      const meldung = document.getElementById('auth-msg').textContent;
      // Herkunft bei neuem Google-Konto
      const upd = []; supa.auth.updateUser = async x => { upd.push(x); return {}; };
      localStorage.setItem('planory_herkunft', JSON.stringify({ quelle: 'instagram' }));
      await _anbieterHerkunft({ app_metadata: { provider: 'google' }, user_metadata: {}, created_at: new Date().toISOString() });
      await _anbieterHerkunft({ app_metadata: { provider: 'email' }, user_metadata: {}, created_at: new Date().toISOString() });
      await _anbieterHerkunft({ app_metadata: { provider: 'apple' }, user_metadata: {}, created_at: '2020-01-01T00:00:00Z' });
      return { aufrufe, nativ, fehler, meldung, upd };
    });
    if (r.aufrufe.length !== 2 || r.aufrufe[0].provider !== 'google' || r.aufrufe[1].provider !== 'apple') f.push('Aufrufe: ' + JSON.stringify(r.aufrufe));
    if (!r.aufrufe[0]?.options?.redirectTo?.endsWith('/') || r.aufrufe[0]?.options?.queryParams?.prompt !== 'select_account') f.push('Google-Optionen: ' + JSON.stringify(r.aufrufe[0]));
    if (r.nativ !== 'none') f.push('in der App sichtbar');
    if (!r.fehler || !/abgebrochen/.test(r.meldung)) f.push('Fehler-Rückkehr: ' + r.fehler + ' / ' + r.meldung);
    if (r.upd.length !== 1 || r.upd[0].data.herkunft.quelle !== 'instagram' || r.upd[0].data.herkunft.anmeldung !== 'google') f.push('Herkunft: ' + JSON.stringify(r.upd));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Android: Zurück-Taste (Foto → Rückfrage → Fenster → Menü → Startseite → Hintergrund), Push ohne Firebase aus, kein Stripe-Knopf', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      const w = ms => new Promise(res => setTimeout(res, ms));
      const echtCap = window.Capacitor, echtConfirm = window.showConfirm, aus = {};
      let klein = 0, pushReg = 0;
      aus.webAndroid = _istAndroid();   // im Browser: nein
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
        App: { minimizeApp: async () => { klein++; } },
        PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), requestPermissions: async () => ({ receive: 'granted' }),
                             addListener: () => {}, register: async () => { pushReg++; } } } };
      window.showConfirm = window.__echtesConfirm || echtConfirm;
      const altUser = currentUser;
      try {
        currentUser = currentUser || { id: '00000000-0000-4000-8000-000000000001' };
        aus.android = _istAndroid();
        await _registerNativePush(); aus.pushReg = pushReg;
        // Stripe-Knöpfe in der App versteckt
        applyNativePaymentPolicy();
        aus.stripe = ['btn-stripe-upgrade', 'btn-stripe-portal', 'btn-modal-stripe'].map(id => document.getElementById(id))
          .filter(el => el && el.style.display !== 'none').map(el => el.id);
        showPage('kosten'); await w(50);
        // 1) Foto-Ansicht
        document.getElementById('lightbox').classList.add('open');
        aus.s1 = await _androidZurueck(); aus.lbZu = !document.getElementById('lightbox').classList.contains('open');
        // 2) Fenster mit Eingabe → Rückfrage erscheint
        openModal('modal-kosten'); await w(250);
        const m = document.getElementById('modal-kosten'); m._dirty = true;
        const p = _androidZurueck(); await w(250);
        aus.frage = document.getElementById('modal-app-confirm').classList.contains('open');
        // 3) Zurück auf der Rückfrage = Abbrechen → Fenster bleibt
        aus.s3 = await _androidZurueck(); aus.s2 = await p; await w(300);
        aus.bleibt = m.classList.contains('open') && !m.classList.contains('closing');
        // 4) ohne Eingabe: Fenster schließt
        m._dirty = false;
        aus.s4 = await _androidZurueck(); await w(300);
        aus.fensterZu = !m.classList.contains('open');
        // 5) Menü
        document.querySelector('.sidebar').classList.add('mobile-open');
        aus.s5 = await _androidZurueck(); aus.menueZu = !document.querySelector('.sidebar').classList.contains('mobile-open');
        // 6) Seite → Startseite, 7) Startseite → Hintergrund
        aus.s6 = await _androidZurueck(); aus.dash = document.getElementById('page-dashboard').classList.contains('active');
        aus.s7 = await _androidZurueck(); aus.klein = klein;
      } finally { window.Capacitor = echtCap; window.showConfirm = echtConfirm; currentUser = altUser; }
      return aus;
    });
    const f = [];
    if (r.webAndroid) f.push('im Browser als Android erkannt');
    if (!r.android) f.push('Android nicht erkannt');
    if (r.pushReg !== 0) f.push('Push ohne Firebase registriert');
    if (r.stripe.length) f.push('Stripe-Knopf sichtbar: ' + r.stripe.join(','));
    if (r.s1 !== 'foto' || !r.lbZu) f.push('Foto-Ansicht: ' + r.s1);
    if (!r.frage) f.push('keine Rückfrage bei Eingaben');
    if (r.s3 !== 'rueckfrage' || !r.bleibt) f.push('Rückfrage-Abbrechen: ' + r.s3 + '/' + r.bleibt);
    if (r.s4 !== 'fenster' || !r.fensterZu) f.push('Fenster schließen: ' + r.s4 + '/' + r.fensterZu);
    if (r.s5 !== 'menue' || !r.menueZu) f.push('Menü: ' + r.s5);
    if (r.s6 !== 'startseite' || !r.dash) f.push('Startseite: ' + r.s6);
    if (r.s7 !== 'hintergrund' || r.klein !== 1) f.push('Hintergrund: ' + r.s7 + '/' + r.klein);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


await scenario('Beträge mit Tausenderpunkt: „18.359,56“ und „3.200“ werden richtig gespeichert (Angebot, Ausgabe, Budget, Zahlung, Bearbeiten)', async () => {
  const d = await boot();
  try {
    // echtes Tippen ins Feld (Handy-Tastatur), dann speichern
    const r1 = await d.page.evaluate(async () => {
      document.getElementById('ang-edit-id').value = '';
      document.getElementById('ang-beschr').value = 'Haustür Test'; document.getElementById('ang-anbieter').value = 'Test GmbH';
      const f = document.getElementById('ang-betrag');
      return { typ: f.type, mode: f.inputMode };
    });
    await d.page.evaluate(() => { openModal('modal-angebot'); document.getElementById('ang-betrag').value = ''; });
    await d.page.waitForTimeout(300);
    await d.page.$eval('#ang-betrag', el => el.focus());
    await d.page.keyboard.type('18.359,56');
    const r = await d.page.evaluate(async () => {
      const aus = {};
      aus.parse = ['18.359,56', '3.200', '1500,5', '1,234.56', '12', '20.000,81', '99,-', '0,5', ''].map(x => _betragFeld && _parseBetrag(x));
      await saveAngebot();
      const a = state.angebote.find(x => x.beschr === 'Haustür Test');
      aus.ang = a && a.betrag;
      // Bearbeiten → Feld zeigt eindeutigen Wert → unverändert speichern
      editAngebot(a.id); aus.feld = document.getElementById('ang-betrag').value;
      await saveAngebot(); aus.ang2 = state.angebote.find(x => x.id === a.id).betrag;
      closeModal('modal-angebot');
      // Ausgabe mit Netto/Brutto-Rechnung
      document.getElementById('k-edit-id').value = '';
      document.getElementById('k-beschr').value = 'Fenster Test';
      document.getElementById('k-mwst').value = '20';
      document.getElementById('k-betrag').value = '12.000,00';
      updateKostenNetto(); aus.netto = document.getElementById('k-netto-input').value;
      document.getElementById('k-netto-input').value = '10.000'; updateKostenBrutto(); aus.brutto = document.getElementById('k-betrag').value;
      window.showConfirm = async () => true;
      await saveKosten();
      aus.kosten = (state.kosten.find(k => k.beschr === 'Fenster Test') || {}).betrag;
      // Budget-Kategorie
      document.getElementById('bk-edit-id') && (document.getElementById('bk-edit-id').value = '');
      document.getElementById('bk-name').value = 'Tausender Test'; document.getElementById('bk-budget').value = '3.200';
      addBudgetKat(); aus.bk = (state.budgetKat.find(k => k.name === 'Tausender Test') || {}).budget;
      // Zahlungsplan (englisches Format)
      document.getElementById('zp-edit-id').value = ''; document.getElementById('zp-beschr').value = 'Rate Test';
      document.getElementById('zp-betrag').value = '1,234.56'; saveZahlung();
      aus.zp = (state.zahlungen.find(z => z.beschr === 'Rate Test') || {}).betrag;
      // keine Geld-Zahlenfelder mehr
      aus.zahlenfelder = ['ob-budget-total','k-netto-input','k-betrag','scan-netto','scan-brutto','bk-budget','ang-betrag','ang-ki-betrag','zp-betrag','wt-kosten']
        .filter(id => document.getElementById(id)?.type !== 'text');
      return aus;
    });
    const f = [];
    if (r1.typ !== 'text' || r1.mode !== 'decimal') f.push('Feld: ' + r1.typ + '/' + r1.mode);
    const soll = [18359.56, 3200, 1500.5, 1234.56, 12, 20000.81, 99, 0.5];
    soll.forEach((v, i) => { if (Math.abs(r.parse[i] - v) > 1e-9) f.push('Lesen ' + i + ': ' + r.parse[i] + ' statt ' + v); });
    if (r.ang !== 18359.56) f.push('Angebot ' + r.ang + ' statt 18359.56');
    if (r.feld !== '18359,56') f.push('Bearbeiten zeigt „' + r.feld + '“');
    if (r.ang2 !== 18359.56) f.push('nach Bearbeiten ' + r.ang2);
    if (r.netto !== '10000') f.push('Netto „' + r.netto + '“ statt 10000');
    if (r.brutto !== '12000') f.push('Brutto „' + r.brutto + '“ statt 12000');
    if (r.kosten !== 12000) f.push('Ausgabe ' + r.kosten);
    if (r.bk !== 3200) f.push('Budget ' + r.bk);
    if (r.zp !== 1234.56) f.push('Zahlung ' + r.zp);
    if (r.zahlenfelder.length) f.push('noch Zahlenfeld: ' + r.zahlenfelder.join(','));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


await scenario('KI-Hinweis gilt je Konto: nach OK im Konto gemerkt, anderes Gerät fragt nicht, andere KI-Funktion fragt nicht, Abmelden vergisst ihn am Gerät', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      const aus = {}; let fragen = 0, updates = [];
      const altDemo = _demoMode, altUser = currentUser, altConfirm = window.showConfirm, altUpd = supa.auth.updateUser, altGet = supa.auth.getUser;
      window.showConfirm = async () => { fragen++; return true; };
      supa.auth.updateUser = async x => { updates.push(x); return { data: {}, error: null }; };
      try {
        _demoMode = false;
        // 1) neues Konto, leeres Gerät: fragt einmal, merkt im Konto
        localStorage.removeItem('planory_ki_hinweis');
        currentUser = { id: 'u-ki', user_metadata: {} };
        supa.auth.getUser = async () => ({ data: { user: { user_metadata: {} } } });
        aus.erst = await _kiHinweis(); aus.f1 = fragen; aus.upd = JSON.stringify(updates[0] || null);
        aus.zweit = await _kiHinweis(); aus.f2 = fragen;           // andere KI-Funktion: keine Frage
        // 2) anderes Gerät (leer), Konto hat den Merker -> keine Frage
        localStorage.removeItem('planory_ki_hinweis');
        currentUser = { id: 'u-ki', user_metadata: { kiHinweis: true } };
        aus.geraet2 = await _kiHinweis(); aus.f3 = fragen;
        // 3) Konto-Merker nur auf dem Server (Sitzung alt) -> getUser liefert ihn
        localStorage.removeItem('planory_ki_hinweis');
        currentUser = { id: 'u-ki', user_metadata: {} };
        supa.auth.getUser = async () => ({ data: { user: { user_metadata: { kiHinweis: true } } } });
        aus.server = await _kiHinweis(); aus.f4 = fragen;
      } finally { _demoMode = altDemo; currentUser = altUser; window.showConfirm = altConfirm; supa.auth.updateUser = altUpd; supa.auth.getUser = altGet; }
      aus.logout = /removeItem\('planory_ki_hinweis'\)/.test(doLogout.toString());
      return aus;
    });
    const f = [];
    if (!r.erst || r.f1 !== 1) f.push('erste Frage: ' + r.f1);
    if (r.upd !== JSON.stringify({ data: { kiHinweis: true } })) f.push('nicht im Konto gemerkt: ' + r.upd);
    if (!r.zweit || r.f2 !== 1) f.push('fragt bei anderer KI-Funktion nochmal');
    if (!r.geraet2 || r.f3 !== 1) f.push('fragt auf anderem Gerät nochmal');
    if (!r.server || r.f4 !== 1) f.push('Konto-Merker vom Server nicht beachtet');
    if (!r.logout) f.push('Abmelden lässt die Zustimmung am Gerät stehen');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


await scenario('Tastatur: Esc schließt Fenster/Foto/Menü (bei Eingaben mit Rückfrage), Enter speichert, Enter bestätigt Rückfrage (nicht beim Löschen/Verwerfen)', async () => {
  const d = await boot({ viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  try {
    const p = d.page, aus = {};
    const offen = id => p.evaluate(id => { const m = document.getElementById(id); return !!m && m.classList.contains('open') && !m.classList.contains('closing'); }, id);
    await p.evaluate(() => { window.showConfirm = window.__echtesConfirm || window.showConfirm; window.__doppeltAuto = false; });
    // 1) Enter im Betragsfeld der Budget-Kategorie (Feld hat eigenes Enter) und in der Notiz (globales Enter)
    await p.evaluate(() => { showPage('notizen'); openModal('modal-notiz'); });
    await p.waitForTimeout(250);
    const notizFeld = await p.evaluate(() => { const f = [...document.querySelectorAll('#modal-notiz input')].find(x => x.offsetParent !== null && x.type === 'text'); if (f) { f.id = f.id || 'tmp-notiz-feld'; } return f && f.id; });
    const vorher = await p.evaluate(() => (state.notizen || []).length);
    await p.fill('#' + notizFeld, 'Enter-Test Notiz');
    await p.press('#' + notizFeld, 'Enter');
    await p.waitForTimeout(350);
    aus.notizNeu = (await p.evaluate(() => (state.notizen || []).length)) - vorher;
    aus.notizZu = !(await offen('modal-notiz'));
    // 2) Esc schließt leeres Fenster
    await p.evaluate(() => openModal('modal-kontakt')); await p.waitForTimeout(250);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    aus.escLeer = !(await offen('modal-kontakt'));
    // 3) Esc mit Eingabe -> Rückfrage; Esc auf Rückfrage = Abbrechen -> Fenster bleibt; Enter auf Rückfrage = Verwerfen
    await p.evaluate(() => openModal('modal-kontakt')); await p.waitForTimeout(250);
    const kFeld = await p.evaluate(() => { const f = [...document.querySelectorAll('#modal-kontakt input')].find(x => x.offsetParent !== null && x.type !== 'hidden'); f.id = f.id || 'tmp-k'; return f.id; });
    await p.type('#' + kFeld, 'Max');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    aus.frage = await offen('modal-app-confirm');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    aus.bleibt = (await offen('modal-kontakt')) && !(await offen('modal-app-confirm'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);          // „Verwerfen“ ist rot -> Enter tut nichts
    aus.enterVerwirftNicht = (await offen('modal-app-confirm')) && (await offen('modal-kontakt'));
    await p.click('#ac-ok-btn'); await p.waitForTimeout(400);
    aus.verworfen = !(await offen('modal-kontakt')) && !(await offen('modal-app-confirm'));
    // 4) Lösch-Rückfrage: Enter löscht NICHT
    const r = await p.evaluate(async () => {
      const pr = showConfirm('Wirklich löschen?', { okText: 'Löschen' });
      await new Promise(res => setTimeout(res, 250));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await new Promise(res => setTimeout(res, 100));
      const nochOffen = document.getElementById('modal-app-confirm').classList.contains('open');
      _acResolve(false); await pr;
      return nochOffen;
    });
    aus.loeschenBleibt = r;
    aus.okPerEnter = await p.evaluate(async () => {
      const pr = showConfirm('Weiter?', { okText: 'OK', danger: false });
      await new Promise(res => setTimeout(res, 250));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return await Promise.race([pr, new Promise(res => setTimeout(() => res('haengt'), 500))]);
    });
    // 5) Foto-Ansicht und Menü
    await p.evaluate(() => document.getElementById('lightbox').classList.add('open'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    aus.fotoZu = await p.evaluate(() => !document.getElementById('lightbox').classList.contains('open'));
    await p.evaluate(() => { document.querySelector('.sidebar').classList.add('mobile-open'); });
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    aus.menueZu = await p.evaluate(() => !document.querySelector('.sidebar').classList.contains('mobile-open'));
    // 6) Enter in einem Feld außerhalb eines Fensters macht nichts Unerwartetes
    aus.fehler = d.errors.slice(0, 2);
    const f = [];
    if (aus.notizNeu !== 1 || !aus.notizZu) f.push('Enter speichert Notiz nicht: ' + aus.notizNeu + '/' + aus.notizZu);
    if (!aus.escLeer) f.push('Esc schließt leeres Fenster nicht');
    if (!aus.frage) f.push('Esc mit Eingaben fragt nicht nach');
    if (!aus.bleibt) f.push('Esc auf Rückfrage schließt das Fenster');
    if (!aus.enterVerwirftNicht) f.push('Enter verwirft Eingaben ohne Klick');
    if (!aus.verworfen) f.push('Verwerfen per Klick schließt nicht');
    if (!aus.loeschenBleibt) f.push('Enter löscht ohne Klick');
    if (aus.okPerEnter !== true) f.push('Enter bestätigt normale Rückfrage nicht: ' + aus.okPerEnter);
    if (!aus.fotoZu) f.push('Esc schließt Foto nicht');
    if (!aus.menueZu) f.push('Esc schließt Menü nicht');
    if (aus.fehler.length) f.push('JS-Fehler: ' + aus.fehler[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


await scenario('Rückgängig nach Löschen: Ausgabe samt verknüpftem Scan zurück, Grabstein weg, geleerte Zuordnung zurück, Balken verschwindet', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      const aus = {}, w = ms => new Promise(res => setTimeout(res, ms));
      window.showConfirm = async () => true;
      const k = { id: 4242001, datum: '2026-11-01', beschr: 'Rückgängig-Test Fenster', kat: state.budgetKat[0].name, betrag: 4321.5, bezahltVon: 'Kredit' };
      state.kosten.push(k); state.gescannteRechnungen = state.gescannteRechnungen || [];
      state.gescannteRechnungen.push({ id: 4242002, kostenId: 4242001, anbieter: 'Test', betrag: 4321.5 });
      save();
      await deleteKosten(4242001);
      aus.weg = !state.kosten.some(x => x.id === 4242001) && !!(state._deletedIds || {})['4242001'];
      const b = document.getElementById('rg-balken'); aus.balken = !!b; aus.text = b && b.textContent;
      document.getElementById('rg-knopf').click(); await w(50);
      const zurueck = state.kosten.find(x => x.id === 4242001);
      aus.zurueck = !!zurueck && zurueck.beschr === 'Rückgängig-Test Fenster' && zurueck.betrag === 4321.5;
      aus.scan = state.gescannteRechnungen.some(x => x.id === 4242002);
      aus.grab = !(state._deletedIds || {})['4242001'] && !(state._deletedIds || {})['4242002'];
      aus.stempel = (zurueck && zurueck._updatedAt) > Date.now() - 5000;
      aus.balkenWeg = !document.getElementById('rg-balken');
      // Person löschen leert Zuordnungen -> Rückgängig stellt sie wieder her
      await deleteZahlungsPerson(1);   // „Kredit“
      aus.leer = (state.kosten.find(x => x.id === 4242001) || {}).bezahltVon === '';
      document.getElementById('rg-knopf').click(); await w(50);
      aus.person = state.zahlungspersonen.some(p => String(p.id) === '1');
      aus.zuordnung = (state.kosten.find(x => x.id === 4242001) || {}).bezahltVon === 'Kredit';
      return aus;
    });
    const f = [];
    if (!r.weg) f.push('nicht gelöscht/kein Grabstein');
    if (!r.balken || !/Rückgängig/.test(r.text || '') || !/gelöscht/i.test(r.text || '')) f.push('Balken: ' + r.text);
    if (!r.zurueck) f.push('Ausgabe nicht zurück');
    if (!r.scan) f.push('verknüpfter Scan nicht zurück');
    if (!r.grab) f.push('Grabsteine bleiben (Cloud würde wieder löschen)');
    if (!r.stempel) f.push('kein frischer Zeitstempel');
    if (!r.balkenWeg) f.push('Balken bleibt');
    if (!r.leer) f.push('Person-Löschen leert Zuordnung nicht (Test-Annahme)');
    if (!r.person || !r.zuordnung) f.push('Person/Zuordnung nicht zurück');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Suche über alles: Strg+K öffnet, findet nach Wort und Betrag, Enter öffnet den Eintrag; Cursor im 1. Feld nur am Computer; Warnung beim Schließen mit Eingaben', async () => {
  const d = await boot({ viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  try {
    const p = d.page, aus = {};
    await p.evaluate(() => { state.kosten.push({ id: 5151001, datum: '2026-11-02', beschr: 'Garagentor Sektional', anbieter: 'Bavaria Toranlagen', kat: state.budgetKat[0].name, betrag: 20000.81 }); save(); });
    await p.keyboard.press('Control+k'); await p.waitForTimeout(250);
    aus.offen = await p.evaluate(() => document.getElementById('modal-suche').classList.contains('open') && document.activeElement?.id === 'suche-feld');
    await p.keyboard.type('bavaria'); await p.waitForTimeout(100);
    aus.wort = await p.evaluate(() => (window._sucheListe || []).map(x => x.titel));
    await p.fill('#suche-feld', '20.000,81'); await p.waitForTimeout(100);
    aus.betrag = await p.evaluate(() => (window._sucheListe || []).some(x => x.id === 5151001));
    await p.press('#suche-feld', 'Enter'); await p.waitForTimeout(600);
    aus.geoeffnet = await p.evaluate(() => document.getElementById('modal-kosten').classList.contains('open') && document.getElementById('k-beschr').value);
    aus.seite = await p.evaluate(() => document.getElementById('page-kosten').classList.contains('active'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // Cursor im ersten Feld (Computer)
    await p.evaluate(() => { document.getElementById('k-edit-id').value = ''; openModal('modal-notiz'); });
    await p.waitForTimeout(300);
    aus.fokus = await p.evaluate(() => { const a = document.activeElement; return !!a && document.getElementById('modal-notiz').contains(a) && /INPUT|TEXTAREA/.test(a.tagName); });
    // Warnung beim Schließen: mit Eingaben ja, ohne nein
    aus.ohne = await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
    await p.keyboard.type('x');
    aus.mit = await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
    const f = [];
    if (!aus.offen) f.push('Strg+K öffnet die Suche nicht (oder kein Cursor im Feld)');
    if (!aus.wort.some(t => /Garagentor/.test(t))) f.push('Wortsuche: ' + JSON.stringify(aus.wort));
    if (!aus.betrag) f.push('Betragssuche findet nichts');
    if (aus.geoeffnet !== 'Garagentor Sektional' || !aus.seite) f.push('Enter öffnet Eintrag nicht: ' + aus.geoeffnet);
    if (!aus.fokus) f.push('kein Cursor im ersten Feld');
    if (aus.ohne) f.push('warnt ohne Eingaben');
    if (!aus.mit) f.push('warnt nicht trotz Eingaben');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Handy: kein automatischer Cursor (Tastatur springt nicht auf), Suche über 🔍 oben erreichbar', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      openModal('modal-notiz'); await new Promise(res => setTimeout(res, 300));
      const a = document.activeElement;
      const fokus = !!a && document.getElementById('modal-notiz').contains(a) && /INPUT|TEXTAREA/.test(a.tagName);
      closeModal('modal-notiz');
      const knopf = [...document.querySelectorAll('#mobile-topbar button')].find(b => (b.getAttribute('onclick') || '').includes('openSuche'));
      return { fokus, knopf: !!knopf && knopf.offsetParent !== null };
    });
    const f = [];
    if (r.fokus) f.push('Handy bekommt automatischen Cursor');
    if (!r.knopf) f.push('kein sichtbarer 🔍-Knopf oben');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


for (const [label, geraet] of [['Computer', { viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }], ['Handy', {}]]) {
  await scenario(`Bautagebuch-Stunden (${label}): „7,5“ eintippen, „Gleiche Stunden für alle“, Bearbeiten zeigt 7,5`, async () => {
    const d = await boot(geraet);
    try {
      const p = d.page, aus = {};
      await p.evaluate(() => { window.showConfirm = window.__echtesConfirm || window.showConfirm; showPage('tagebuch'); document.getElementById('tb-edit-id').value = ''; openModal('modal-tagebuch');
        document.getElementById('tb-worker-rows').innerHTML = ''; addWorkerRow(); addWorkerRow(); addWorkerRow();
        document.getElementById('tb-title').value = 'Stunden-Test'; });
      await p.waitForTimeout(300);
      const namen = await p.$$('#tb-worker-rows .tb-worker-name'), std = await p.$$('#tb-worker-rows .tb-worker-hours');
      aus.typ = await std[0].evaluate(e => e.type + '/' + e.inputMode);
      await namen[0].fill('Simon'); await namen[1].fill('Thomas'); await namen[2].fill('Baumeister');
      await std[0].click(); await p.keyboard.type('7,5');
      await std[1].click(); await p.keyboard.type('8');
      await std[2].click(); await p.keyboard.type('abc');
      await p.evaluate(async () => { await addDiary(); });
      await p.waitForTimeout(400);
      const e1 = await p.evaluate(() => (state.tagebuch.find(e => e.title === 'Stunden-Test') || {}));
      aus.h1 = (e1.workers || []).map(w => w.hours);
      await p.evaluate(id => editDiary(id), e1.id); await p.waitForTimeout(300);
      aus.feld = await p.evaluate(() => document.querySelector('#tb-worker-rows .tb-worker-hours').value);
      await p.evaluate(() => { tbStundenFuerAlle(); });
      await p.waitForTimeout(300);
      aus.vorbelegt = await p.evaluate(() => document.getElementById('ac-input').value);
      await p.fill('#ac-input', '6'); await p.press('#ac-input', 'Enter'); await p.waitForTimeout(300);
      aus.alle = await p.evaluate(() => [...document.querySelectorAll('#tb-worker-rows .tb-worker-hours')].map(f => f.value));
      await p.evaluate(async () => { await addDiary(); }); await p.waitForTimeout(400);
      aus.h2 = await p.evaluate(() => ((state.tagebuch.find(e => e.title === 'Stunden-Test') || {}).workers || []).map(w => w.hours));
      const f = [];
      if (aus.typ !== 'text/decimal') f.push('Feld: ' + aus.typ);
      if (JSON.stringify(aus.h1) !== '[7.5,8,0]') f.push('gespeichert: ' + JSON.stringify(aus.h1));
      if (aus.feld !== '7,5') f.push('Bearbeiten zeigt „' + aus.feld + '“');
      if (aus.vorbelegt !== '7,5') f.push('Vorbelegung „' + aus.vorbelegt + '“');
      if (JSON.stringify(aus.alle) !== '["6","6","6"]') f.push('für alle: ' + JSON.stringify(aus.alle));
      if (JSON.stringify(aus.h2) !== '[6,6,6]') f.push('nach Speichern: ' + JSON.stringify(aus.h2));
      if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
      return f.join(' · ');
    } finally { await d.ctx.close(); }
  });
}


await scenario('Gesamtbudget = Summe der Kategorien – auch im Text an die KI (KI-Zeitplan), nicht der Startwert aus dem Einrichten', async () => {
  const d = await boot();
  try {
    const r = await d.page.evaluate(async () => {
      state.settings.budget = 1350000;
      state.budgetKat = [{ id: 1, name: 'Rohbau', budget: 1000000 }, { id: 2, name: 'Einrichtung', budget: 428000 }];
      let gesendet = '';
      const alt = window.fetch;
      window.fetch = async (url, opts) => {
        if (String(url).includes('/api/ki')) { gesendet = (opts && opts.body) || ''; return new Response(JSON.stringify({ content: [{ text: '{"meilensteine":[],"phasen":[]}' }] }), { status: 200 }); }
        return alt(url, opts);
      };
      try { await generateKIMeilensteine(); } catch (e) {}
      await new Promise(res => setTimeout(res, 300));
      window.fetch = alt;
      return { gesamt: _budgetGesamt(), gesendet: gesendet.slice(0, 4000) };
    });
    const f = [];
    if (r.gesamt !== 1428000) f.push('Summe ' + r.gesamt);
    const zeile = (r.gesendet.match(/Gesamtbudget:[^\\]{0,40}/) || [''])[0], ziffern = zeile.replace(/\D/g, '');
    if (!ziffern.startsWith('1428000')) f.push('KI bekommt nicht die Summe: ' + zeile);
    if (ziffern.startsWith('1350000')) f.push('KI bekommt den alten Startwert');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});


await scenario('Herkunft automatisch: Instagram-Link (utm), Google (Referrer) und direkt werden beim ersten Besuch gemerkt und bei der Registrierung im Konto gespeichert', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    const lauf = async (url, referer) => {
      await p.evaluate(() => { try { localStorage.removeItem('planory_herkunft'); } catch (e) {} });
      await p.goto(url, referer ? { waitUntil: 'domcontentloaded', referer } : { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => typeof doRegister === 'function' && typeof supa !== 'undefined', null, { timeout: 15000 });
      return p.evaluate(async () => {
        const gemerkt = JSON.parse(localStorage.getItem('planory_herkunft') || 'null');
        let gesendet = null;
        supa.auth.signUp = async (a) => { gesendet = a; return { data: { user: null, session: null }, error: { message: 'test' } }; };
        document.getElementById('reg-email').value = 'test@example.com';
        document.getElementById('reg-password').value = 'geheim123';
        document.getElementById('reg-password2').value = 'geheim123';
        try { await doRegister(); } catch (e) {}
        return { gemerkt, gesendet: gesendet && gesendet.options && gesendet.options.data && gesendet.options.data.herkunft };
      });
    };
    const insta = await lauf('https://planory.test/index.html?demo=planory2025&utm_source=Instagram&utm_medium=paid&utm_campaign=Reel1');
    if (!insta.gemerkt || insta.gemerkt.quelle !== 'instagram' || insta.gemerkt.kampagne !== 'reel1') f.push('Instagram nicht gemerkt: ' + JSON.stringify(insta.gemerkt));
    if (!insta.gesendet || insta.gesendet.quelle !== 'instagram') f.push('Instagram nicht ans Konto: ' + JSON.stringify(insta.gesendet));
    const google = await lauf('https://planory.test/index.html?demo=planory2025', 'https://www.google.at/');
    if (!google.gemerkt || google.gemerkt.quelle !== 'google') f.push('Google nicht erkannt: ' + JSON.stringify(google.gemerkt));
    const direkt = await lauf('https://planory.test/index.html?demo=planory2025');
    if (!direkt.gemerkt || direkt.gemerkt.quelle !== 'direkt') f.push('direkt nicht erkannt: ' + JSON.stringify(direkt.gemerkt));
    // erster Besuch zählt: ein späterer Besuch über Google überschreibt Instagram nicht
    await p.evaluate(() => localStorage.setItem('planory_herkunft', JSON.stringify({ quelle: 'instagram' })));
    await p.goto('https://planory.test/index.html?demo=planory2025', { waitUntil: 'domcontentloaded', referer: 'https://www.google.com/' });
    const bleibt = await p.evaluate(() => JSON.parse(localStorage.getItem('planory_herkunft') || 'null'));
    if (!bleibt || bleibt.quelle !== 'instagram') f.push('erster Besuch wurde überschrieben: ' + JSON.stringify(bleibt));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Zur App: In der App registriert, Bestätigungslink in Safari geöffnet → Hinweis „zurück zur Planory-App“ (nur iPhone, nur ohne Herkunft)', async () => {
  const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1';
  const d = await boot({ userAgent: UA });
  try {
    const p = d.page, f = [];
    await p.goto('https://planory.test/index.html#access_token=x&type=signup', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof _zurAppNoetig === 'function', null, { timeout: 15000 });
    const r = await p.evaluate(() => ({
      ausApp: _zurAppNoetig({ user_metadata: {} }),
      ausWeb: _zurAppNoetig({ user_metadata: { herkunft: { quelle: 'instagram' } } }) }));
    if (!r.ausApp) f.push('App-Registrierung nicht erkannt');
    if (r.ausWeb) f.push('Web-Registrierung fälschlich umgeleitet');
    await p.evaluate(() => _zurAppZeigen());
    const sichtbar = await p.locator('#zur-app').isVisible();
    const text = await p.locator('#zur-app').innerText();
    if (!sichtbar || !/Planory-App/.test(text)) f.push('Hinweis nicht sichtbar: ' + text);
    if (await p.evaluate(() => _zurAppNoetig({ user_metadata: {} }))) f.push('Hinweis würde zweimal kommen');
    await p.click('#zur-app-web');
    if (await p.locator('#zur-app').count()) f.push('„Lieber im Browser weiter“ schließt nicht');
    // ohne Bestaetigungslink: nie
    await p.goto('https://planory.test/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof _zurAppNoetig === 'function', null, { timeout: 15000 });
    if (await p.evaluate(() => _zurAppNoetig({ user_metadata: {} }))) f.push('ohne Bestätigungslink umgeleitet');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});
await scenario('Zur App: am Computer oder Android kein Hinweis', async () => {
  const d = await boot({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0 Mobile Safari/537.36' });
  try {
    const p = d.page;
    await p.goto('https://planory.test/index.html#access_token=x&type=signup', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof _zurAppNoetig === 'function', null, { timeout: 15000 });
    return (await p.evaluate(() => _zurAppNoetig({ user_metadata: {} }))) ? 'Android fälschlich umgeleitet' : '';
  } finally { await d.ctx.close(); }
});

await scenario('Nach dem Start-Assistenten: erst die eigene Übersicht mit Hinweis-Balken, Abo-Fenster beim ersten Eintragen oder nach kurzer Zeit', async () => {
  const d = await boot();
  const f = [];
  try {
    await alsKonto(d.page, '2026-11-20T08:00:00Z', null);
    const r = await d.page.evaluate(async () => {
      const offen = () => document.getElementById('probeabo-overlay').classList.contains('open');
      const balken = () => !!document.getElementById('schnupper-balken');
      window._userPlan = 'ohneAbo'; _probeaboSchliessen();
      window.__schnupperMs = 400;
      _schnupperStart();
      _probeaboPruefen();
      const a = { offen: offen(), balken: balken(), text: document.getElementById('schnupper-balken')?.textContent || '' };
      const erlaubt = requireSub();              // erster Eintrage-Versuch
      const b = { erlaubt, offen: offen(), balken: balken() };
      _probeaboSchliessen(); _schnupperStart();
      await new Promise(r => setTimeout(r, 700));
      const c = { offen: offen(), balken: balken() };
      return { a, b, c };
    });
    if (r.a.offen || !r.a.balken || !/Das ist dein Projekt/.test(r.a.text)) f.push('Vorschau: ' + JSON.stringify(r.a));
    if (r.b.erlaubt || !r.b.offen || r.b.balken) f.push('Eintragen nicht gesperrt: ' + JSON.stringify(r.b));
    if (!r.c.offen || r.c.balken) f.push('Abo-Fenster kommt nicht von selbst: ' + JSON.stringify(r.c));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
  } finally { await d.ctx.close(); }
  return f.join(' · ');
});

await scenario('Abo-Fenster: eigenes Budget, 3 App-Bilder und Zeitleiste „Heute frei – erst dann zahlen“', async () => {
  const d = await boot();
  const f = [];
  try {
    await alsKonto(d.page, '2026-11-20T08:00:00Z', null);
    const r = await d.page.evaluate(async () => {
      state.budgetKat = [{ id: 1, name: 'Rohbau', budget: 300000 }, { id: 2, name: 'Dach', budget: 180000 }];
      window._userPlan = 'ohneAbo'; await openProbeabo();
      const box = document.getElementById('probeabo-inhalt');
      return { budget: box.querySelector('.pa-budget')?.textContent || '', bilder: box.querySelectorAll('.pa-bilder img').length,
        zeit: (box.querySelector('.pa-zeit')?.textContent || '').replace(/\s+/g, ' ').trim(), recht: document.getElementById('pa-recht').textContent };
    });
    if (!/480\.000\s€ in 2 Kategorien/.test(r.budget)) f.push('Budget-Zeile: ' + r.budget);
    if (r.bilder !== 3) f.push('App-Bilder: ' + r.bilder);
    if (!/Heute.*Alle Funktionen frei.*30 Tage später.*Erst dann 28,99 € pro Jahr.*Jederzeit/.test(r.zeit)) f.push('Zeitleiste: ' + r.zeit);
    if (!/AGB|Widerruf/.test(r.recht)) f.push('Rechtstext fehlt');
    if (process.env.SHOT) await d.page.screenshot({ path: process.env.SHOT });
    await d.page.evaluate(() => _paWahl('monat'));
    const z2 = await d.page.evaluate(() => document.querySelector('.pa-zeit')?.textContent || '');
    if (!/3,99 € pro Monat/.test(z2)) f.push('Zeitleiste Monat: ' + z2);
    // ohne Budget keine Budget-Zeile
    const ohne = await d.page.evaluate(async () => { state.budgetKat = []; _paRender(); return !!document.querySelector('.pa-budget'); });
    if (ohne) f.push('Budget-Zeile ohne Budget');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
  } finally { await d.ctx.close(); }
  return f.join(' · ');
});

await scenario('App 1.4: nach der Registrierung meldet sich die App nach der E-Mail-Bestätigung selbst an (Passwort nur im Arbeitsspeicher)', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.goto('https://planory.test/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof doRegister === 'function' && typeof supa !== 'undefined', null, { timeout: 15000 });
    const r = await p.evaluate(async () => {
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', registerPlugin: () => ({}) };
      let gesendet = null, versuche = 0, angemeldet = null;
      supa.auth.signUp = async a => { gesendet = a; return { data: { user: { id: 'u1' }, session: null }, error: null }; };
      supa.auth.signInWithPassword = async () => { versuche++; return versuche < 2 ? { data: {}, error: { message: 'Email not confirmed' } } : { data: { user: { id: 'u1', email: 'neu@example.com' } }, error: null }; };
      window.onAuthSuccess = async (u, neu) => { angemeldet = { id: u.id, neu }; };
      if (typeof showAuthOverlay === 'function') showAuthOverlay();
      if (typeof switchAuthTab === 'function') switchAuthTab('register');
      document.getElementById('reg-email').value = 'neu@example.com';
      document.getElementById('reg-password').value = 'geheim123';
      document.getElementById('reg-password2').value = 'geheim123';
      await doRegister();
      const text = document.getElementById('auth-overlay')?.textContent || '';
      const knopf = !!document.getElementById('btn-bestaetigt');
      await _bestaetigungVersuch(false);          // noch nicht bestaetigt
      const nachErstem = angemeldet;
      document.dispatchEvent(new Event('visibilitychange'));   // zurueck in die App
      await new Promise(r => setTimeout(r, 900));
      const gespeichert = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
      return { redirect: gesendet?.options?.emailRedirectTo, herkunft: gesendet?.options?.data?.herkunft?.quelle, text, knopf, nachErstem, angemeldet, versuche,
        pwGespeichert: gespeichert.includes('geheim123'), wartet: !!_wartetBestaetigung };
    });
    if (r.redirect !== 'https://planory.at/?bestaetigt=app') f.push('emailRedirectTo fehlt: ' + r.redirect);
    if (r.herkunft !== 'iphone-app') f.push('Herkunft: ' + r.herkunft);
    if (!/automatisch weiter/.test(r.text) || !r.knopf) f.push('Hinweis/Knopf fehlt');
    if (r.nachErstem) f.push('vor der Bestätigung angemeldet');
    if (!r.angemeldet || !r.angemeldet.neu) f.push('nach der Bestätigung nicht angemeldet: ' + JSON.stringify(r));
    if (r.pwGespeichert) f.push('Passwort im Speicher!');
    if (r.wartet) f.push('wartet nach Anmeldung weiter');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('App 1.4: Bestätigungslink ?bestaetigt=app zeigt im Browser „Zurück zur Planory-App“ (jedes Gerät)', async () => {
  const d = await boot({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0 Safari/537.36' });
  try {
    const p = d.page;
    await p.goto('https://planory.test/index.html?bestaetigt=app', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('#zur-app', { timeout: 15000 }).catch(() => {});
    const da = await p.locator('#zur-app').count();
    const t = da ? await p.locator('#zur-app').innerText() : '';
    return da && /Planory-App/.test(t) ? (d.errors.length ? 'JS-Fehler: ' + d.errors[0] : '') : 'Karte fehlt';
  } finally { await d.ctx.close(); }
});

await scenario('Offenes Menü oder Fenster: Hintergrund scrollt nicht mit, danach steht die Seite wieder an derselben Stelle', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.goto('https://planory.test/index.html?demo=planory2025', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof toggleMobileSidebar === 'function' && document.querySelector('.page.active'), null, { timeout: 15000 });
    await p.waitForTimeout(800);
    await p.evaluate(() => { const x = document.createElement('div'); x.id = 'test-lang'; x.style.height = '3000px'; document.querySelector('.page.active').appendChild(x); window.scrollTo(0, 400); });
    const y0 = await p.evaluate(() => window.scrollY);
    if (y0 < 300) f.push('Testseite nicht scrollbar: ' + y0);
    // 1) Menue
    await p.evaluate(() => toggleMobileSidebar());
    await p.waitForTimeout(300);
    const m = await p.evaluate(() => ({ fix: document.body.style.position, top: document.body.style.top }));
    if (m.fix !== 'fixed' || m.top !== '-' + 400 + 'px') f.push('Menü sperrt nicht: ' + JSON.stringify(m));
    await p.mouse.move(370, 600); await p.mouse.wheel(0, 600); await p.waitForTimeout(200);
    const r1 = await p.evaluate(() => document.body.getBoundingClientRect().top);
    if (Math.round(r1) !== -400) f.push('Hintergrund hat sich bewegt (Menü): ' + r1);
    await p.evaluate(() => closeMobileSidebar()); await p.waitForTimeout(300);
    const y1 = await p.evaluate(() => window.scrollY);
    if (Math.abs(y1 - 400) > 2) f.push('Position nach Menü: ' + y1);
    // 2) Fenster
    await p.evaluate(() => openModal('modal-notiz')); await p.waitForTimeout(250);
    await p.mouse.move(200, 120); await p.mouse.wheel(0, 600); await p.waitForTimeout(200);
    const r2 = await p.evaluate(() => document.body.getBoundingClientRect().top);
    if (Math.round(r2) !== -400) f.push('Hintergrund hat sich bewegt (Fenster): ' + r2);
    await p.evaluate(() => closeModal('modal-notiz')); await p.waitForTimeout(400);
    const y2 = await p.evaluate(() => window.scrollY);
    if (Math.abs(y2 - 400) > 2) f.push('Position nach Fenster: ' + y2);
    if (await p.evaluate(() => document.body.style.position)) f.push('Sperre bleibt hängen');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Website-Menü am Handy: Startseite dahinter scrollt nicht mit', async () => {
  const d = await boot();
  try {
    const p = d.page;
    await p.goto('https://planory.test/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('#landing-overlay [data-menu]', { state: 'visible', timeout: 15000 });
    await p.evaluate(() => { document.getElementById('landing-overlay').scrollTop = 500; });
    await p.click('#landing-overlay [data-menu]'); await p.waitForTimeout(200);
    const a = await p.evaluate(() => { const lp = document.getElementById('landing-overlay'); return { sperre: lp.classList.contains('menu-offen'), ov: getComputedStyle(lp).overflowY, top: lp.scrollTop }; });
    await p.click('#landing-overlay [data-menu]'); await p.waitForTimeout(200);
    const b = await p.evaluate(() => { const lp = document.getElementById('landing-overlay'); return { sperre: lp.classList.contains('menu-offen'), top: lp.scrollTop }; });
    const f = [];
    if (!a.sperre || a.ov !== 'hidden') f.push('nicht gesperrt: ' + JSON.stringify(a));
    if (b.sperre || Math.abs(b.top - a.top) > 2) f.push('nach Schließen: ' + JSON.stringify(b));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Angebot einlesen (PDF): die Datei bleibt als Anhang beim Angebot und ist danach einsehbar', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.waitForFunction(() => typeof confirmAngKI === 'function' && Array.isArray(state?.angebote), null, { timeout: 15000 });
    await p.evaluate(() => openModal('modal-angebot-ki'));
    await p.setInputFiles('#ang-ki-file', { name: 'angebot-fenster.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF') });
    const r = await p.evaluate(async () => {
      document.getElementById('ang-ki-beschr').value = 'Fenster Erdgeschoss';
      document.getElementById('ang-ki-anbieter').value = 'Fenster Huber GmbH';
      document.getElementById('ang-ki-betrag').value = '18450';
      const vorher = state.angebote.length;
      confirmAngKI();
      const anzeige = document.getElementById('ang-datei-info')?.textContent || '';
      const kat = document.getElementById('ang-kat'); if (kat && kat.options.length > 1) kat.selectedIndex = 1;
      await saveAngebot();
      await new Promise(r => setTimeout(r, 600));
      const neu = state.angebote.find(a => a.beschr === 'Fenster Erdgeschoss');
      return { anzeige, vorher, nachher: state.angebote.length, dateien: (neu?.dateien || []).map(x => ({ name: x.name, type: x.type, url: !!x.url })) };
    });
    if (!/angebot-fenster\.pdf/.test(r.anzeige)) f.push('PDF nicht im Angebots-Fenster: ' + r.anzeige.slice(0, 80));
    if (r.nachher !== r.vorher + 1) f.push('Angebot nicht gespeichert');
    if (!r.dateien.length || r.dateien[0].type !== 'application/pdf' || !r.dateien[0].url) f.push('PDF-Anhang fehlt: ' + JSON.stringify(r.dateien));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Teilen → Planory (App 1.4): PDF aus anderer App übernehmen und wählen, wohin (Rechnung, Angebot, Dokument, Plan)', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.waitForFunction(() => typeof _dateiGeteilt === 'function' && Array.isArray(state?.angebote), null, { timeout: 15000 });
    const r = await p.evaluate(async () => {
      const pdf = btoa('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF');
      window.Capacitor = { ...(window.Capacitor || {}), isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { ...(window.Capacitor?.Plugins || {}), Filesystem: { readFile: async () => ({ data: pdf }) } } };
      if (!currentUser) currentUser = { id: 'demo', email: 'demo@planory.at' };
      const log = [];
      window.scanAngKI = async () => log.push('angebot:' + document.getElementById('ang-ki-file').files[0]?.name);
      window._processScanFile = async file => log.push('rechnung:' + file.name + ':' + file.type);
      window.uploadDokument = inp => log.push('dokument:' + inp.files[0]?.name);
      const warte = () => new Promise(r => setTimeout(r, 700));
      _erinnerungZeigen([{ typ: 'meilenstein', id: 1, datum: today(), art: 'Meilenstein', name: 'Test', extra: '', diff: 0, seite: 'planung' }]);
      const erkannt = _dateiGeteilt('file:///private/var/mobile/Inbox/Angebot%20Huber.pdf');
      const ladeSofort = !!document.querySelector('#lade-stapel .lade-karte');
      await warte();
      const m = document.getElementById('modal-geteilt');
      const zeigt = { offen: !!m?.classList.contains('open'), text: m?.textContent || '', foto: !!m?.querySelector('[data-geteilt="foto"]'),
        ladeSofort, ladeWeg: !document.querySelector('#lade-stapel .lade-karte'), kaertchenWeg: !document.getElementById('erinnerung-karte'),
        abbrechen: !!m?.querySelector('.modal-actions button') && /Abbrechen/.test(m.querySelector('.modal-actions').textContent) };
      await _geteiltNach('angebot'); await warte();
      for (const z of ['rechnung', 'dokument', 'plan']) {
        document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id)); await new Promise(r => setTimeout(r, 250));
        _dateiGeteilt('file:///x/Angebot%20Huber.pdf'); await warte(); await _geteiltNach(z); await warte();
        if (z === 'plan') log.push('plan:' + (document.getElementById('gr-bild-input').files[0]?.name || '') + ':' + document.getElementById('modal-grundriss-add').classList.contains('open'));
      }
      const fremd = _dateiGeteilt('planory://aktion/scan');
      return { erkannt, zeigt, log, fremd };
    });
    if (!r.erkannt || r.fremd) f.push('Erkennung file:// falsch');
    if (!r.zeigt.offen || !/Angebot Huber\.pdf/.test(r.zeigt.text) || !/Wohin/.test(r.zeigt.text)) f.push('Auswahl-Fenster fehlt: ' + r.zeigt.text.slice(0, 80));
    if (r.zeigt.foto) f.push('Foto-Knopf bei PDF');
    if (!r.zeigt.ladeSofort) f.push('keine Ladeanzeige direkt nach dem Teilen');
    if (!r.zeigt.ladeWeg) f.push('Ladeanzeige bleibt über dem Auswahl-Fenster stehen');
    if (!r.zeigt.kaertchenWeg) f.push('„Demnächst fällig“-Kärtchen liegt über dem Auswahl-Fenster');
    if (!r.zeigt.abbrechen) f.push('„Abbrechen“ nicht in der Knopfleiste des Fensters');
    const soll = ['angebot:Angebot Huber.pdf', 'rechnung:Angebot Huber.pdf:application/pdf', 'dokument:Angebot Huber.pdf', 'plan:Angebot Huber.pdf:true'];
    for (const s of soll) if (!r.log.includes(s)) f.push('fehlt: ' + s + ' (' + r.log.join(' | ') + ')');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Ladeanzeigen: Bild groß ansehen, Plan vergrößern, Abo in der App kaufen/wiederherstellen, PDF in der App, Apple/Google-Anmeldung', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.waitForFunction(() => typeof openLightbox === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
    const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await p.route('**/__langsam-*.png', async r => { await new Promise(res => setTimeout(res, 900)); await r.fulfill({ status: 200, body: PNG, contentType: 'image/png' }); });
    const r = await p.evaluate(async () => {
      const warte = ms => new Promise(res => setTimeout(res, ms));
      const erg = {};
      // 1) Lightbox (Beleg groß ansehen)
      _zeigeBeleg(location.origin + '/__langsam-1.png', 'Beleg', 'Test');
      await warte(150);
      erg.lbAn = document.getElementById('lightbox').classList.contains('lb-laedt');
      await warte(1300);
      erg.lbAus = !document.getElementById('lightbox').classList.contains('lb-laedt');
      closeLightbox();
      // 2) Plan vergrößern
      state.grundrisse = state.grundrisse || [];
      state.grundrisse.push({ id: 9920001, name: 'Testplan', bild: location.origin + '/__langsam-2.png', pins: [] });
      openGrundrissZoom(9920001);
      await warte(150);
      erg.grAn = document.getElementById('gr-zoom-overlay').classList.contains('gr-laedt');
      await warte(1300);
      erg.grAus = !document.getElementById('gr-zoom-overlay').classList.contains('gr-laedt');
      closeGrundrissZoom(); state.grundrisse = state.grundrisse.filter(g => g.id !== 9920001);
      // 3) Abo in der App kaufen / wiederherstellen (Plugin gestellt)
      const alt = { pl: window._rcPlugin, pkg: window._rcPkg, rf: window._rcRefresh };
      window._rcPlugin = () => ({ purchasePackage: async () => { await warte(400); }, restorePurchases: async () => { await warte(400); } });
      window._rcPkg = () => ({ identifier: 'monthly' });
      window._rcRefresh = async () => {};
      const kauf = rcPurchase('monthly'); await warte(100);
      erg.kaufAn = /Kauf wird vorbereitet/.test(document.getElementById('lade-stapel')?.innerText || '');
      await kauf; erg.kaufAus = !document.querySelector('#lade-stapel .lade-karte');
      const wh = rcRestore(); await warte(100);
      erg.whAn = /Käufe werden geprüft/.test(document.getElementById('lade-stapel')?.innerText || '');
      await wh; erg.whAus = !document.querySelector('#lade-stapel .lade-karte');
      window._rcPlugin = alt.pl; window._rcPkg = alt.pkg; window._rcRefresh = alt.rf;
      // 4) PDF in der App (Schreiben dauert)
      const altCap = window.Capacitor;
      let geteilt = false;
      window.Capacitor = { ...(altCap || {}), isNativePlatform: () => true, getPlatform: () => 'ios',
        Plugins: { ...(altCap?.Plugins || {}), Filesystem: { writeFile: async () => { await warte(700); return { uri: 'file:///x.pdf' }; }, appendFile: async () => {}, getUri: async () => ({ uri: 'file:///x.pdf' }) },
          Share: { share: async () => { geteilt = !document.querySelector('#lade-stapel .lade-karte'); } } } };
      const fakeDoc = { output: t => t === 'datauristring' ? 'data:application/pdf;base64,JVBERi0=' : new Blob(['x']) };
      const pdf = _pdfAusgeben(fakeDoc, 'Test.pdf', 'Test'); await warte(550);
      erg.pdfAn = /PDF wird vorbereitet/.test(document.getElementById('lade-stapel')?.innerText || '');
      await pdf; erg.pdfAusVorTeilen = geteilt;
      window.Capacitor = altCap;
      // 5) Apple/Google-Anmeldung: Knopf zeigt „Weiterleitung…“
      const b = document.getElementById('btn-anbieter-google');
      const altOAuth = supa.auth.signInWithOAuth;
      supa.auth.signInWithOAuth = async () => { erg.knopf = b ? b.textContent : ''; return { error: { message: 'x' } }; };
      try { await anmeldenMit('google'); } catch (e) {}
      supa.auth.signInWithOAuth = altOAuth;
      erg.knopfZurueck = b ? !b.disabled && !/Weiterleitung/.test(b.textContent) : true;
      return erg;
    });
    if (!r.lbAn || !r.lbAus) f.push(`Lightbox: Lade-Kreis an=${r.lbAn} aus=${r.lbAus}`);
    if (!r.grAn || !r.grAus) f.push(`Plan vergrößern: Lade-Kreis an=${r.grAn} aus=${r.grAus}`);
    if (!r.kaufAn || !r.kaufAus) f.push(`Abo kaufen: Anzeige an=${r.kaufAn} aus=${r.kaufAus}`);
    if (!r.whAn || !r.whAus) f.push(`Wiederherstellen: Anzeige an=${r.whAn} aus=${r.whAus}`);
    if (!r.pdfAn || !r.pdfAusVorTeilen) f.push(`PDF in der App: Anzeige an=${r.pdfAn}, vor dem Teilen-Menü weg=${r.pdfAusVorTeilen}`);
    if (r.knopf !== undefined && !/Weiterleitung/.test(r.knopf)) f.push('Apple/Google-Knopf zeigt keine Weiterleitung: ' + r.knopf);
    if (!r.knopfZurueck) f.push('Apple/Google-Knopf nach Fehler nicht zurückgesetzt');
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Abo im Web: Jahresabo ist überall vorausgewählt (Standard, Einstellungen, Fenster „Pro-Funktion“), Monat als zweite Wahl', async () => {
  const d = await boot();   // eigener, frischer Stand (andere Tests ändern den Abo-Bereich)
  await d.page.waitForFunction(() => typeof startStripeCheckout === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
  const r = await d.page.evaluate(async () => {
    const plaene = [];
    const altFetch = window.fetch, altSess = supa.auth.getSession, altUser = currentUser;
    const altHref = Object.getOwnPropertyDescriptor(window, 'location');
    window.fetch = async (u, o) => { if (String(u).includes('/api/stripe-checkout')) { plaene.push(JSON.parse(o.body).plan); return { json: async () => ({ error: 'test' }) }; } return altFetch(u, o); };
    supa.auth.getSession = async () => ({ data: { session: { access_token: 't' } } });
    if (!currentUser) currentUser = { id: 'demo', email: 'demo@planory.at' };
    const altToast = showToast; showToast = () => {};
    try {
      await startStripeCheckout();
      const klick = async (...ids) => { const b = ids.map(i => document.getElementById(i)).find(Boolean); if (!b) return 'fehlt'; b.style.display = ''; b.click(); await new Promise(res => setTimeout(res, 150)); return 'ok'; };
      // Einstellungen: je nach Abo-Stand der Kasten „Gratis“ oder die Abo-Box im Gratismonat
      const k = [await klick('btn-stripe-upgrade', 'btn-sub-yearly'), await klick('btn-stripe-upgrade-monat', 'btn-sub-monthly')];
      openModal('modal-upgrade');
      const reihenfolge = [...document.querySelectorAll('#modal-upgrade button')].map(b => b.id).filter(Boolean);
      k.push(await klick('btn-modal-stripe'));
      openModal('modal-upgrade'); k.push(await klick('btn-modal-stripe-monat'));
      return { plaene, k, reihenfolge };
    } finally {
      window.fetch = altFetch; supa.auth.getSession = altSess; currentUser = altUser; showToast = altToast;
      document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id));
    }
  });
  await d.ctx.close();
  const p = [];
  if (r.k.includes('fehlt')) p.push('Knopf fehlt: ' + r.k.join(','));
  if (r.plaene.join(',') !== 'yearly,yearly,monthly,yearly,monthly') p.push('gewählte Pläne: ' + r.plaene.join(','));
  if (r.reihenfolge.indexOf('btn-modal-stripe') > r.reihenfolge.indexOf('btn-modal-stripe-monat')) p.push('Monat steht im Fenster über dem Jahr');
  return p.join(' · ');
});

await scenario('Feedback-Knopf: aus Einstellungen/Seitenleiste, richtige Felder, Fehler behält Text, ohne Abo möglich, Demo-Hinweis', async () => {
  const d = await boot();
  try {
    const p = d.page;
    await p.waitForFunction(() => typeof openFeedback === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
    const r = await p.evaluate(async () => {
      const warte = ms => new Promise(res => setTimeout(res, ms));
      const erg = { toasts: [] };
      const altToast = showToast; showToast = (m, t) => { erg.toasts.push(t + ':' + m); };
      const altFrom = supa.from, altUser = currentUser, altDemo = _demoMode, altPlan = window._userPlan;
      let zeilen = [], fehler = null;
      supa.from = tab => ({ insert: async row => { zeilen.push({ tab, row }); return { error: fehler }; } });
      try {
        // Demo: nur Hinweis
        showPage('settings'); await warte(50);
        erg.kartenKnopf = !!document.getElementById('s-feedback-btn') && !!document.getElementById('sidebar-feedback-btn');
        document.getElementById('s-feedback-btn').click(); await warte(50);
        erg.offen = document.getElementById('modal-feedback').classList.contains('open');
        document.getElementById('fb-text').value = 'Demo-Test';
        await feedbackSenden(); erg.demoKeinSenden = zeilen.length === 0 && erg.toasts.some(t => /Demo-Modus/.test(t));
        // Angemeldet, Gratismonat abgelaufen → darf trotzdem senden
        _demoMode = false; currentUser = { id: '33333333-3333-4333-8333-333333333333', email: 't@planory.test' }; window._userPlan = 'expired';
        document.getElementById('fb-text').value = '  ';
        await feedbackSenden(); erg.leerKeinSenden = zeilen.length === 0;
        _fbArt('problem');
        document.getElementById('fb-text').value = 'Der Zeitplan lädt langsam';
        document.getElementById('fb-antwort').checked = false;
        await feedbackSenden(); await warte(30);
        erg.zeile = zeilen[0] || null;
        erg.zuNachErfolg = !document.querySelector('#modal-feedback.open:not(.closing)');
        erg.paywallZu = !document.querySelector('#modal-paywall.open, .probeabo.open');
        // Fehler: Text bleibt, Fenster bleibt offen
        await warte(250); openFeedback(); await warte(30);
        document.getElementById('fb-text').value = 'Zweiter Versuch';
        fehler = { message: 'netz' };
        await feedbackSenden(); await warte(30);
        erg.fehlerText = document.getElementById('fb-text').value;
        erg.fehlerOffen = document.querySelector('#modal-feedback.open:not(.closing)') !== null;
        erg.fehlerToast = erg.toasts.some(t => /^error:.*Text bleibt stehen/.test(t));
        closeModal('modal-feedback');
      } finally { supa.from = altFrom; currentUser = altUser; _demoMode = altDemo; window._userPlan = altPlan; showToast = altToast; }
      return erg;
    });
    const f = [];
    if (!r.kartenKnopf) f.push('Knopf in Einstellungen oder Seitenleiste fehlt');
    if (!r.offen) f.push('Fenster geht nicht auf');
    if (!r.demoKeinSenden) f.push('Demo: kein Hinweis oder trotzdem gesendet');
    if (!r.leerKeinSenden) f.push('leerer Text wurde gesendet');
    const z = r.zeile;
    if (!z || z.tab !== 'feedback') f.push('nichts an Tabelle feedback gesendet');
    else {
      const w = z.row;
      if (w.art !== 'problem' || w.text !== 'Der Zeitplan lädt langsam' || w.seite !== 'settings' || w.plattform !== 'web' || w.antwort_ok !== false || 'user_id' in w)
        f.push('falsche Felder: ' + JSON.stringify(w));
    }
    if (!r.zuNachErfolg) f.push('Fenster bleibt nach Erfolg offen');
    if (!r.paywallZu) f.push('abgelaufenes Konto bekommt Abo-Fenster statt Senden');
    if (r.fehlerText !== 'Zweiter Versuch' || !r.fehlerOffen || !r.fehlerToast) f.push(`Fehlerfall: Text="${r.fehlerText}" offen=${r.fehlerOffen} Meldung=${r.fehlerToast}`);
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Flüssig: Fenster gleiten ein/aus und drehen beim Schließen um, Handy-Blatt von unten, Wischen schließt, Menü gleitet, kein Lila', async () => {
  const d = await boot();
  try {
    const p = d.page;
    await p.waitForFunction(() => typeof openModal === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
    const r = await p.evaluate(async () => {
      const warte = ms => new Promise(res => setTimeout(res, ms));
      const erg = {};
      const o = document.getElementById('modal-feedback'), m = o.querySelector('.modal');
      openModal('modal-feedback');
      erg.sofortOffen = o.classList.contains('open') && !o.classList.contains('fl-start');
      erg.gleitet = getComputedStyle(m).transitionDuration.split(',').some(x => parseFloat(x) > 0);
      await warte(450);
      const rm = m.getBoundingClientRect();
      erg.blattUnten = Math.abs(rm.bottom - innerHeight) < 2 && rm.width >= innerWidth - 1;
      // mitten im Schließen wieder öffnen → bleibt offen, kein Hängen
      closeModal('modal-feedback'); await warte(60);
      erg.schliesst = o.classList.contains('closing');
      openModal('modal-feedback'); await warte(260);
      erg.umgedreht = o.classList.contains('open') && !o.classList.contains('closing');
      // nach unten wischen schließt (ohne Eingaben)
      const h3 = m.querySelector('h3'), y0 = m.getBoundingClientRect().top + 20, x = innerWidth / 2;
      const tp = y => new Touch({ identifier: 1, target: h3, clientX: x, clientY: y });
      h3.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [tp(y0)], changedTouches: [tp(y0)] }));
      for (const dy of [20, 60, 120, 180]) { await warte(16); h3.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [tp(y0 + dy)], changedTouches: [tp(y0 + dy)] })); }
      erg.folgtFinger = /translateY\((1[5-9]\d|[2-9]\d\d)/.test(m.style.transform);
      h3.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [tp(y0 + 180)] }));
      await warte(300);
      erg.wischZu = !o.classList.contains('open');
      // mit Eingabe: erst nachfragen, Fenster bleibt
      openModal('modal-feedback'); await warte(400);
      const ta = document.getElementById('fb-text'); ta.value = 'x'; o._dirty = true;
      const y1 = m.getBoundingClientRect().top + 20;
      h3.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [tp(y1)], changedTouches: [tp(y1)] }));
      for (const dy of [40, 140]) { await warte(16); h3.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [tp(y1 + dy)], changedTouches: [tp(y1 + dy)] })); }
      h3.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [tp(y1 + 140)] }));
      await warte(150);
      erg.nachfrage = document.getElementById('modal-app-confirm').classList.contains('open') && o.classList.contains('open');
      document.querySelector('#modal-app-confirm .modal-actions button')?.click(); await warte(250);
      o._dirty = false; ta.value = ''; closeModal('modal-feedback'); await warte(250);
      // Seitenmenü gleitet (transform), Hintergrund blendet weich
      const sb = document.querySelector('.sidebar'), bd = document.getElementById('mobile-backdrop');
      erg.menuZuDraussen = sb.getBoundingClientRect().right <= 1;
      await toggleMobileSidebar(); await warte(400);
      erg.menuOffen = Math.abs(sb.getBoundingClientRect().left) < 1 && getComputedStyle(bd).opacity === '1';
      closeMobileSidebar(); await warte(400);
      erg.menuWiederZu = sb.getBoundingClientRect().right <= 1 && getComputedStyle(bd).visibility === 'hidden';
      // kein Lila mehr auf Knöpfen
      erg.lila = [...document.querySelectorAll('button, .btn')].filter(b => /7c3aed|124, 58, 237/i.test(b.getAttribute('style') || '')).map(b => b.id || b.textContent.trim().slice(0, 20));
      return erg;
    });
    const f = [];
    if (!r.sofortOffen || !r.gleitet) f.push(`Öffnen: offen=${r.sofortOffen} Übergang=${r.gleitet}`);
    if (!r.blattUnten) f.push('Handy: Fenster nicht als Blatt unten');
    if (!r.schliesst || !r.umgedreht) f.push(`Umdrehen: schließt=${r.schliesst} wieder offen=${r.umgedreht}`);
    if (!r.folgtFinger || !r.wischZu) f.push(`Wischen: folgt=${r.folgtFinger} zu=${r.wischZu}`);
    if (!r.nachfrage) f.push('Wischen mit Eingabe fragt nicht nach');
    if (!r.menuZuDraussen || !r.menuOffen || !r.menuWiederZu) f.push(`Menü: zu=${r.menuZuDraussen} offen=${r.menuOffen} wieder zu=${r.menuWiederZu}`);
    if (r.lila.length) f.push('noch Lila: ' + r.lila.join(', '));
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Fenster schließen das Seitenmenü am Handy (z. B. „Projekt wechseln“)', async () => {
  const r = await page.evaluate(async () => {
    document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id));
    await new Promise(res => setTimeout(res, 250));
    await toggleMobileSidebar();
    const offenVorher = document.querySelector('.sidebar').classList.contains('mobile-open');
    document.querySelector('.sidebar .logo').click();   // „Projekt wechseln ▾“
    await new Promise(res => setTimeout(res, 300));
    const erg = { offenVorher, menueZu: !document.querySelector('.sidebar').classList.contains('mobile-open'),
      hintergrundZu: !document.getElementById('mobile-backdrop')?.classList.contains('visible'),
      fenster: document.getElementById('modal-project-switcher').classList.contains('open') };
    closeModal('modal-project-switcher');
    return erg;
  });
  const p = [];
  if (!r.offenVorher) p.push('Menü ließ sich im Test nicht öffnen');
  if (!r.fenster) p.push('„Projekt wechseln“ öffnet kein Fenster');
  if (!r.menueZu || !r.hintergrundZu) p.push('Seitenmenü bleibt vor dem Fenster offen');
  return p.join(' · ');
});

await scenario('Ausgaben-Filter: Art, Status, Bezahlt von, Zeitraum, Beleg – mit Summe, Chips zum Entfernen und gemerkt nach Neuladen', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.waitForFunction(() => typeof _kfSetzen === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
    const heute = new Date().toISOString().slice(0, 10), y = new Date().getFullYear();
    await p.evaluate(([heute, y]) => {
      localStorage.removeItem('planory_kfilter');
      state.kosten = [
        { id: 1, beschr: 'Ziegel', kat: 'Rohbau', betrag: 1000, netto: 1000, mwst: 0, datum: heute, status: 'Bezahlt', bezahltVon: 'Kredit', scanUrl: 'https://x/beleg.pdf' },
        { id: 2, beschr: 'Eigenleistung Malen', kat: 'Innenausbau', betrag: 300, netto: 300, mwst: 0, datum: heute, status: 'Bezahlt', imBudget: false },
        { id: 3, beschr: 'Fenster Anzahlung', kat: 'Fenster', betrag: 5000, netto: 5000, mwst: 0, datum: (y - 1) + '-06-01', status: 'Ausstehend', bezahltVon: 'Sarah' },
      ];
      state.zahlungspersonen = [{ id: 9, name: 'Kredit' }, { id: 8, name: 'Sarah' }];
      showPage('kosten');
    }, [heute, y]);
    const zeilen = () => p.evaluate(() => [...document.querySelectorAll('#kosten-table tr')].map(r => r.textContent).filter(t => /Ziegel|Malen|Fenster/.test(t)).length);
    const setz = (id, v) => p.evaluate(([id, v]) => { _kfUmschalten && document.getElementById('kosten-filter-mehr').style.display === 'none' && _kfUmschalten(); const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change')); }, [id, v]);
    if (await zeilen() !== 3) f.push('Start: ' + await zeilen());
    await setz('kf-art', 'nib'); if (await zeilen() !== 1) f.push('Art nicht im Budget: ' + await zeilen());
    await setz('kf-art', ''); await setz('kf-status', 'Ausstehend'); if (await zeilen() !== 1) f.push('Status offen: ' + await zeilen());
    await setz('kf-status', ''); await setz('kf-person', 'Kredit'); if (await zeilen() !== 1) f.push('Bezahlt von: ' + await zeilen());
    await setz('kf-person', ''); await setz('kf-zeit', 'vorjahr'); if (await zeilen() !== 1) f.push('Zeitraum Vorjahr: ' + await zeilen());
    await setz('kf-zeit', ''); await setz('kf-beleg', 'ohne'); if (await zeilen() !== 2) f.push('Ohne Beleg: ' + await zeilen());
    const info = await p.evaluate(() => document.getElementById('kosten-filter-info').textContent);
    if (!/2 Ausgaben/.test(info) || !/Ohne Beleg/.test(info)) f.push('Info/Chip: ' + info.slice(0, 80));
    const zahl = await p.evaluate(() => document.getElementById('kosten-filter-zahl').textContent);
    if (zahl !== '1') f.push('Zähler am Knopf: ' + zahl);
    // gemerkt
    const gemerkt = await p.evaluate(() => JSON.parse(localStorage.getItem('planory_kfilter') || '{}'));
    if (gemerkt.beleg !== 'ohne') f.push('nicht gemerkt: ' + JSON.stringify(gemerkt));
    if (process.env.SHOT_KF) { await p.evaluate(() => document.getElementById('kosten-filter-mehr').scrollIntoView()); await p.evaluate(() => window.scrollBy(0, -140)); await p.screenshot({ path: process.env.SHOT_KF }); }
    // Chip entfernt Filter
    await p.evaluate(() => document.querySelector('#kosten-filter-info .k-chip').click());
    if (await zeilen() !== 3) f.push('Chip entfernt nicht: ' + await zeilen());
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

await scenario('Angebote-Filter: Status (offen, angenommen, abgelaufen), Kategorie und Suche', async () => {
  const d = await boot();
  try {
    const p = d.page, f = [];
    await p.waitForFunction(() => typeof _angFilterSetzen === 'function' && Array.isArray(state?.angebote), null, { timeout: 15000 });
    await p.evaluate(() => {
      localStorage.removeItem('planory_angfilter');
      state.angebote = [
        { id: 1, beschr: 'Fenster EG', anbieter: 'Huber', kat: 'Fenster', betrag: 18000, status: 'Ausstehend', gueltig: '2020-01-01' },
        { id: 2, beschr: 'Dachstuhl', anbieter: 'Zimmerei', kat: 'Dach', betrag: 30000, status: 'Angenommen' },
        { id: 3, beschr: 'Fenster OG', anbieter: 'Maier', kat: 'Fenster', betrag: 12000, status: 'In Verhandlung', gueltig: '2099-01-01' },
      ];
      showPage('angebote');
    });
    const n = () => p.evaluate(() => [...document.querySelectorAll('#angebot-table tr')].filter(r => /Fenster|Dachstuhl/.test(r.textContent)).length);
    const setz = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('change')); }, [id, v]);
    if (await n() !== 3) f.push('Start ' + await n());
    await setz('ang-f-status', 'offen'); if (await n() !== 2) f.push('offen ' + await n());
    await setz('ang-f-status', 'abgelaufen'); if (await n() !== 1) f.push('abgelaufen ' + await n());
    await setz('ang-f-status', ''); await setz('ang-f-kat', 'Dach'); if (await n() !== 1) f.push('Kategorie ' + await n());
    await setz('ang-f-kat', ''); await p.fill('#ang-f-suche', 'maier'); if (await n() !== 1) f.push('Suche ' + await n());
    const info = await p.evaluate(() => document.getElementById('ang-f-info').textContent);
    if (!/1 Angebot/.test(info)) f.push('Info: ' + info);
    await p.evaluate(() => _angFilterLeeren()); if (await n() !== 3) f.push('Aufheben ' + await n());
    if (d.errors.length) f.push('JS-Fehler: ' + d.errors[0]);
    return f.join(' · ');
  } finally { await d.ctx.close(); }
});

if (process.env.SHOT_FB) await scenario('Feedback/Flüssig-Screenshots (nur bei SHOT_FB)', async () => {
  const dir = process.env.SHOT_FB;
  const d = await boot();
  try {
    const p = d.page;
    await p.waitForFunction(() => typeof openFeedback === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
    await p.evaluate(() => { showPage('settings'); document.getElementById('s-feedback-btn').scrollIntoView({ block: 'center' }); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${dir}/1-einstellungen.png` });
    await p.evaluate(() => { openFeedback(); _fbArt('problem'); document.getElementById('fb-text').value = 'Beim Zeitplan würde ich gern …'; });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${dir}/2-feedback-blatt.png` });
    await p.evaluate(() => { closeModal('modal-feedback'); });
    await p.waitForTimeout(400);
    await p.evaluate(() => { showPage('settings'); const b = document.getElementById('btn-sub-yearly') || document.getElementById('btn-stripe-upgrade'); if (b) { b.style.display = ''; b.closest('[style*="display:none"]')?.style && (b.closest('[style*="display:none"]').style.display = ''); b.scrollIntoView({ block: 'center' }); } });
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${dir}/3-abo-knopf.png` });
    await p.evaluate(async () => { await toggleMobileSidebar(); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${dir}/4-menue.png` });
    return '';
  } finally { await d.ctx.close(); }
});

if (process.env.SHOT_UI) await scenario('Startseite/Zeitplan-Screenshots (nur bei SHOT_UI)', async () => {
  const dir = process.env.SHOT_UI;
  for (const [n, geraet] of [['handy', {}], ['computer', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false }]]) {
    const d = await boot(geraet);
    try {
      const p = d.page;
      await p.waitForFunction(() => typeof showPage === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
      for (const dunkel of [false, true]) {
        const m = dunkel ? 'dunkel' : 'hell';
        await p.evaluate(dk => { document.body.classList.toggle('dark-mode', dk); showPage('dashboard'); renderDashboard(); document.getElementById('dash-recent-costs')?.closest('.two-col')?.scrollIntoView({ block: 'start' }); }, dunkel);
        await p.waitForTimeout(500);
        await p.screenshot({ path: `${dir}/${n}-start-${m}.png` });
        await p.evaluate(() => { showPage('planung'); window.scrollTo(0, 0); });
        await p.waitForTimeout(600);
        await p.screenshot({ path: `${dir}/${n}-zeitplan-${m}.png` });
        await p.evaluate(() => { const s = document.querySelector('.pl-sec'); if (s) s.scrollIntoView({ block: 'start' }); });
        await p.waitForTimeout(300);
        await p.screenshot({ path: `${dir}/${n}-zeitplan-liste-${m}.png` });
        await p.evaluate(() => { const i = document.querySelector('.pl-item [data-plopen], .pl-item .pl-iname'); i?.click(); });
        await p.waitForTimeout(500);
        await p.screenshot({ path: `${dir}/${n}-zeitplan-termin-${m}.png` });
        await p.evaluate(() => document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id)));
        await p.waitForTimeout(300);
        await p.evaluate(() => { _geteilt = new File([new Uint8Array(5 * 1024 * 1024)], 'IMG_2078.jpeg', { type: 'image/jpeg' }); _geteiltZeigen(); });
        await p.waitForTimeout(500);
        await p.screenshot({ path: `${dir}/${n}-teilen-${m}.png` });
        await p.evaluate(() => { _geteilt = null; document.querySelectorAll('.modal-overlay.open').forEach(x => closeModal(x.id)); });
      }
    } finally { await d.ctx.close(); }
  }
  return '';
});

if (process.env.SHOT_FOE) await scenario('Förderungen-Screenshots (nur bei SHOT_FOE)', async () => {
  const dir = process.env.SHOT_FOE;
  for (const [n, geraet] of [['handy', {}], ['computer', { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false }]]) {
    const d = await boot(geraet);
    try {
      const p = d.page;
      await p.waitForFunction(() => typeof showPage === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
      await p.evaluate(() => {
        const k = state.budgetKat.find(x => /Heiz|Sanit/i.test(x.name)) || state.budgetKat[0];
        state.foerderungen = [
          { id: 9940001, name: 'Heizungstausch-Förderung', art: 'zuschuss', betrag: 7500, status: 'bewilligt', kat: k.name, fristArt: 'auszahlung', frist: _lokalTag(12), remind: '7', notiz: 'Rechnung + Inbetriebnahmeprotokoll hochladen', _updatedAt: 1 },
          { id: 9940002, name: 'Wohnbauförderung Land', art: 'zuschuss', betrag: 12000, status: 'ausbezahlt', kat: '', fristArt: 'antrag', frist: '', remind: '7', notiz: '', _updatedAt: 1 },
          { id: 9940003, name: 'Förderkredit Bank', art: 'kredit', betrag: 80000, status: 'beantragt', kat: '', fristArt: 'nachweis', frist: _lokalTag(30), remind: '7', notiz: '', _updatedAt: 1 }];
        showPage('budget');
      });
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${dir}/${n}-blick.png` });
      await p.evaluate(() => document.getElementById('foe-bereich').scrollIntoView({ block: 'start' }));
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${dir}/${n}-liste.png` });
      await p.evaluate(() => editFoerderung(9940001));
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${dir}/${n}-fenster.png` });
      await p.evaluate(() => { closeModal('modal-foerderung'); document.body.classList.add('dark-mode'); document.getElementById('foe-bereich').scrollIntoView({ block: 'start' }); });
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${dir}/${n}-dunkel.png` });
      await p.evaluate(() => { document.body.classList.remove('dark-mode'); window.__skontoAuchDemo = true;
        state.kosten.push({ id: 9940011, datum: today(), beschr: 'Wärmepumpe', anbieter: 'Haustechnik Huber', kat: state.budgetKat[0].name, mwst: 20, netto: 8333.33, betrag: 10000, status: 'Ausstehend', skontoProz: 2, skontoBis: _lokalTag(-1), _updatedAt: 1 });
        state.kosten.push({ id: 9940012, datum: today(), beschr: 'Fliesen', anbieter: 'Fliesen Mayr', kat: state.budgetKat[0].name, mwst: 20, netto: 2500, betrag: 3000, status: 'Bezahlt', skontoProz: 3, skontoBis: _lokalTag(-2), skontoGenutzt: true, betragRechnung: 3092.78, _updatedAt: 1 });
        try { Object.keys(localStorage).filter(x => x.startsWith('planory_skonto_frage_')).forEach(x => localStorage.removeItem(x)); } catch (e) {}
        showPage('kosten'); _skontoNachfrage(null, false); });
      await p.waitForTimeout(600);
      await p.screenshot({ path: `${dir}/${n}-skonto.png` });
      await p.evaluate(() => closeModal('modal-skonto')); await p.waitForTimeout(400);
      await p.screenshot({ path: `${dir}/${n}-skonto-liste.png` });
    } finally { await d.ctx.close(); }
  }
  return '';
});

if (process.env.SHOT_STIL) await scenario('Stil-Screenshots (nur bei SHOT_STIL)', async () => {
  const d = await boot();
  try {
    const p = d.page, dir = process.env.SHOT_STIL;
    await p.waitForFunction(() => typeof showPage === 'function' && Array.isArray(state?.kosten), null, { timeout: 15000 });
    for (const dunkel of [false, true]) {
      await p.evaluate(dk => document.body.classList.toggle('dark-mode', dk), dunkel);
      const n = dunkel ? 'dunkel' : 'hell';
      for (const pg of ['dashboard', 'kosten', 'angebote', 'settings', 'tagebuch']) { await p.evaluate(x => { document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); showPage(x); window.scrollTo(0, 0); }, pg); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}-${pg}.png` }); }
      await p.evaluate(() => { showPage('kosten'); openModal('modal-kosten'); }); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}-fenster.png` });
      await p.evaluate(() => closeModal('modal-kosten')); await p.waitForTimeout(300);
      await p.evaluate(() => toggleMobileSidebar()); await p.waitForTimeout(500); await p.screenshot({ path: `${dir}/${n}-menue.png` }); await p.evaluate(() => closeMobileSidebar());
    }
    await p.evaluate(() => { document.body.classList.remove('dark-mode'); document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id)); showOnboarding(); });
    await p.waitForTimeout(600); await p.screenshot({ path: `${dir}/onboarding.png` });
    await p.evaluate(() => { document.getElementById('onboarding-overlay').style.display = 'none'; setLang('en'); showPage('dashboard'); window.scrollTo(0, 0); });
    await p.waitForTimeout(600); await p.screenshot({ path: `${dir}/englisch-dashboard.png` });
    await p.evaluate(() => setLang('de'));
    return '';
  } finally { await d.ctx.close(); }
});


if (errors.length) results.push([false, 'Keine JavaScript-Fehler', errors.slice(0, 3).join(' · '), 0]);
await ctx.close();
await browser.close();

console.log('\n  PLANORY – Handy-Test (390 px, Deutsch)');
console.log('  ' + '─'.repeat(64));
let fail = 0;
for (const [ok, name, msg] of results) {
  console.log(`  ${ok ? '✅' : '❌'} ${name}`);
  if (!ok) { fail++; console.log('      → ' + msg); }
}
console.log('  ' + '─'.repeat(64));
console.log(`  ${results.length - fail} bestanden, ${fail} FEHLER\n`);
process.exit(fail ? 1 : 0);
