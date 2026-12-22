#!/usr/bin/env node
/**
 * Planory – Automatische Prüfungen vor jedem Hochladen.
 *
 * Aufruf:  node tests/pruefen.mjs
 * Ergebnis: Liste aller Prüfungen + am Ende BESTANDEN / FEHLGESCHLAGEN.
 * Exit-Code 1 bei Fehlern -> nichts darf live gehen.
 *
 * Zweck: Fehler finden, BEVOR sie bei echten Nutzern landen.
 * Entstanden nach dem Sync-Vorfall vom 23.07.2026 (alte lokale Daten wurden
 * beim Zusammenführen wieder eingespielt und in die Cloud geschrieben).
 */

import fs from 'fs';
import vm from 'vm';
import { execFileSync } from 'child_process';

const WEB = 'index.html';      // Web-Version (planory.at)
const APP = 'www/index.html';  // Datei, die in die iOS-App gebacken wird

const results = [];
let warnings = 0;

function check(name, fn) {
  try {
    const r = fn();
    if (r === true || r === undefined) results.push({ ok: true, name });
    else results.push({ ok: false, name, msg: String(r) });
  } catch (e) {
    results.push({ ok: false, name, msg: e.message });
  }
}
function warn(name, fn) {
  try {
    const r = fn();
    if (r === true || r === undefined) results.push({ ok: true, name });
    else { results.push({ ok: 'warn', name, msg: String(r) }); warnings++; }
  } catch (e) { results.push({ ok: 'warn', name, msg: e.message }); warnings++; }
}

const read = f => fs.readFileSync(f, 'utf8');
const web = read(WEB);
const app = read(APP);

/** Holt den Quelltext einer Funktion (per Klammer-Zählung). */
function extractFn(src, name) {
  const re = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(');
  const m = re.exec(src);
  if (!m) return null;
  // Erst die Parameterliste überspringen – sonst wird "= {}" als Rumpf gelesen.
  let i = src.indexOf('(', m.index), par = 0;
  for (; i < src.length; i++) {
    if (src[i] === '(') par++;
    else if (src[i] === ')') { par--; if (par === 0) { i++; break; } }
  }
  const start = src.indexOf('{', i);
  if (start < 0) return null;
  let depth = 0;
  for (let j = start; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') { depth--; if (depth === 0) return src.slice(m.index, j + 1); }
  }
  return null;
}

/** Holt den grossen <script>-Block, der einen bestimmten Text enthält. */
function mainScript(src, marker) {
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(src))) if (m[1].includes(marker)) return m[1];
  return null;
}

// ───────────────────────────────────────────────────────────────────
// 1. SYNTAX – bricht die App beim Laden?
// ───────────────────────────────────────────────────────────────────
for (const [label, src] of [['Web', web], ['App', app]]) {
  check(`Syntax ${label}: Haupt-Skript ist gültiges JavaScript`, () => {
    const body = mainScript(src, 'function syncToCloud');
    if (!body) return 'Haupt-Skript nicht gefunden';
    new vm.Script(body); // wirft bei Syntaxfehler
  });
}

// ───────────────────────────────────────────────────────────────────
// 2. WEB und APP im Gleichstand – der häufigste Flüchtigkeitsfehler
//    (Änderung nur in einer der beiden Dateien gemacht)
// ───────────────────────────────────────────────────────────────────
// Website (Startseite in index.html + Unterseiten) ist aus site-quelle/ gebaut und aktuell
check('Website: aus site-quelle/ gebaut und aktuell (node site-quelle/bauen.mjs)', () => {
  try { execFileSync(process.execPath, ['site-quelle/bauen.mjs', '--check'], { stdio: 'pipe' }); }
  catch (e) { return String(e.stdout || e.message).trim(); }
});
check('Website: Startseiten-Stile wirken nur unter .pl-site (keine Wirkung auf die App)', () => {
  const css = read('site/site.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\{[^}]*\}/g, '');
  const sel = [];
  css.replace(/:(where|is)\([^)]*\)/g, ':is()').replace(/(^|\})\s*([^{}@]+)\{/g, (m, a, s) => { s.split(',').forEach(x => { x = x.trim(); if (x && !/^(from|to|\d+%)$/.test(x) && !/^(body(\.[\w-]+)?\s+)?\.pl-site\b|^body\.pl-site\b/.test(x)) sel.push(x); }); return m; });
  return sel.length ? 'ohne .pl-site: ' + sel.slice(0, 5).join(' | ') : true;
});

check('Website: strukturierte Daten für Google gültig (WebSite, Organization, Brotkrumen auf Unterseiten)', () => {
  const ld = f => [...read(f).matchAll(/<script type="application\/ld\+json">\n?([\s\S]*?)\n?<\/script>/g)].map(m => JSON.parse(m[1]));
  const start = ld(WEB).map(x => x['@type']);
  for (const typ of ['WebSite', 'Organization', 'SoftwareApplication', 'FAQPage']) if (!start.includes(typ)) return 'Startseite ohne ' + typ;
  for (const f of ['funktionen/index.html', 'preise/index.html', 'ueber/index.html', 'hilfe/index.html', 'impressum.html'])
    if (!ld(f).some(x => x['@type'] === 'BreadcrumbList')) return f + ': keine Brotkrumen';
});
check('Website: keine private E-Mail/Adresse außerhalb von Impressum, Datenschutz, AGB', () => {
  const block = read(WEB).slice(read(WEB).indexOf('<!-- WEBSITE:START -->'), read(WEB).indexOf('<!-- WEBSITE:END -->'));
  const dateien = { 'Startseite': block };
  for (const f of ['funktionen/index.html', 'preise/index.html', 'ueber/index.html', 'hilfe/index.html', 'support.html']) dateien[f] = read(f);
  const treffer = Object.entries(dateien).filter(([, t]) => /moser\.simon5211|Sportplatzstra|Munderfing/.test(t)).map(([f]) => f);
  return treffer.length ? 'gefunden in: ' + treffer.join(', ') : true;
});

// Staerkste Pruefung zuerst: die App-Datei ist eine exakte Kopie der Web-Datei.
// Jede Abweichung heisst: eine Aenderung wurde nur in einer Datei gemacht.
check('Gleichstand: Web- und App-Datei sind Byte für Byte identisch', () => {
  if (web !== app) {
    const wl = web.split('\n'), al = app.split('\n');
    for (let i = 0; i < Math.max(wl.length, al.length); i++) {
      if (wl[i] !== al[i]) return `erste Abweichung in Zeile ${i + 1}`;
    }
    return 'Dateien unterschiedlich lang';
  }
});

const KRITISCH = ['syncToCloud', 'loadFromCloud', '_mergeArr', '_mergeProjects',
                  'saveAll', '_trackDeletion', 'requireSub', '_subActive'];
for (const fn of KRITISCH) {
  check(`Gleichstand: ${fn}() ist in Web und App identisch`, () => {
    const a = extractFn(web, fn), b = extractFn(app, fn);
    if (!a) return `${fn} fehlt in ${WEB}`;
    if (!b) return `${fn} fehlt in ${APP}`;
    if (a !== b) return `${fn} unterscheidet sich zwischen Web und App!`;
  });
}

check('Gleichstand: Übersetzungen (TEXTE) in beiden Dateien gleich', () => {
  const keys = src => {
    const s = src.indexOf('const TEXTE = {');
    const e = src.indexOf('const OPTIONEN');
    let b = src.slice(s, e); b = b.slice(0, b.lastIndexOf('}') + 1);
    const obj = vm.runInNewContext('(' + b.replace('const TEXTE = ', '') + ')');
    return Object.keys(obj).sort();
  };
  const a = keys(web), b = keys(app);
  if (a.length !== b.length) return `Web hat ${a.length}, App hat ${b.length} Einträge`;
  const diff = a.find((k, i) => k !== b[i]);
  if (diff) return `Unterschied bei: ${diff}`;
});

// ───────────────────────────────────────────────────────────────────
// 3. SYNC-REGELN – die Logik, die den Vorfall verursacht hat
// ───────────────────────────────────────────────────────────────────
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(extractFn(web, '_mergeArr') || '', sandbox);
const mergeArr = sandbox._mergeArr;

check('Sync-Regel: Zusammenführen-Funktion ist vorhanden', () =>
  typeof mergeArr === 'function' || 'Funktion _mergeArr nicht gefunden');

if (typeof mergeArr === 'function') {
  check('Sync-Regel: Gelöschtes kommt NICHT zurück (Grabstein wird beachtet)', () => {
    const lokal = [{ id: 1, name: 'A', _updatedAt: 500 }];       // Gerät hat es noch
    const cloud = [];                                            // in der Cloud gelöscht
    const grab  = { '1': { ts: 900 } };                          // Grabstein
    const r = mergeArr(lokal, cloud, grab);
    if (r.length !== 0) return `Gelöschter Eintrag kam zurück (${r.length} statt 0)`;
  });

  check('Sync-Regel: Neuere Änderung gewinnt', () => {
    const lokal = [{ id: 1, name: 'NEU', _updatedAt: 2000 }];
    const cloud = [{ id: 1, name: 'ALT', _updatedAt: 1000 }];
    const r = mergeArr(lokal, cloud, {});
    if (r[0]?.name !== 'NEU') return `Falsche Version gewonnen: ${r[0]?.name}`;
  });

  check('Sync-Regel: Frisch Angelegtes geht NICHT verloren', () => {
    const lokal = [{ id: 1, name: 'A', _updatedAt: 1 }, { id: 2, name: 'NEU', _updatedAt: 9 }];
    const cloud = [{ id: 1, name: 'A', _updatedAt: 1 }];  // Cloud kennt "NEU" noch nicht
    const r = mergeArr(lokal, cloud, {});
    if (!r.find(x => x.id === 2)) return 'Der neue Eintrag wurde verschluckt';
  });

  check('Sync-Regel: Keine Doppelten bei Text- vs. Zahlen-IDs', () => {
    const lokal = [{ id: 7, name: 'A' }];
    const cloud = [{ id: '7', name: 'A' }];               // gleiche ID, anderer Typ
    const r = mergeArr(lokal, cloud, {});
    if (r.length !== 1) return `Eintrag doppelt (${r.length} statt 1)`;
  });

  // Der Vorfall vom 23.07.: Der Browser hatte uralte lokale Daten. Beim
  // Zusammenführen sehen die aus wie "neu angelegt" -> wurden behalten und
  // hochgeladen. Reines Zusammenführen KANN das nicht unterscheiden.
  warn('⚠️ Bekannte Lücke: uralte lokale Daten sehen aus wie "neu angelegt"', () => {
    const uralt = Array.from({ length: 20 }, (_, i) => ({ id: 100 + i, name: 'alt' }));
    const cloud = [{ id: 1, name: 'aktuell' }];
    const r = mergeArr(uralt, cloud, {});
    if (r.length > 1) return `${r.length} statt 1 Einträge – deshalb darf beim Sync-Umbau nicht blind gemergt werden (Merkzettel, kein Fehler)`;
  });
}

// ───────────────────────────────────────────────────────────────────
// 3a. DATENVERLUST-SCHUTZ – der Fix, der Budgetkategorien gerettet hat.
//     Diese Prüfungen verhindern, dass der gefährliche Code je zurückkommt.
// ───────────────────────────────────────────────────────────────────
check('Datenschutz: _deduplicateProject löscht NICHTS aus der Cloud', () => {
  const fn = extractFn(web, '_deduplicateProject');
  if (!fn) return '_deduplicateProject nicht gefunden';
  if (/\.delete\s*\(/.test(fn)) return 'GEFÄHRLICH: _deduplicateProject enthält eine Löschung (.delete) – das hat schon einmal Daten gelöscht!';
  if (/_deletedIds\s*\[/.test(fn)) return 'GEFÄHRLICH: _deduplicateProject setzt Grabsteine (_deletedIds) – kann echte Einträge löschen!';
});

check('Datenschutz: syncToCloud schützt noch vorhandene Einträge (Sicherheitsnetz)', () => {
  const fn = extractFn(web, 'syncToCloud');
  if (!fn) return 'syncToCloud nicht gefunden';
  if (!/liveIds/.test(fn)) return 'Sicherheitsnetz fehlt: keine liveIds-Prüfung in syncToCloud';
  if (!/delete\s+proj\._deletedIds\[/.test(fn)) return 'Sicherheitsnetz fehlt: Grabstein wird für vorhandene Einträge nicht entfernt';
});

// ───────────────────────────────────────────────────────────────────
// 3b. FRISTEN & TERMINE – Zeitzonen-Fehler kosteten schon mal Skonto
// ───────────────────────────────────────────────────────────────────
{
  const dctx = {};
  vm.createContext(dctx);
  vm.runInContext(extractFn(web, '_daysUntilDateStr') || ';', dctx);
  vm.runInContext(extractFn(web, 'getNextDate') || ';', dctx);

  const lokalDatum = (verschiebungTage) => {
    const d = new Date(); d.setHours(12, 0, 0, 0); // Mittag: DST-sicher
    d.setDate(d.getDate() + verschiebungTage);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  check('Fristen: heute fällig = 0 Tage (kein Zeitzonen-Verschieber)', () => {
    if (typeof dctx._daysUntilDateStr !== 'function') return '_daysUntilDateStr fehlt';
    const r = dctx._daysUntilDateStr(lokalDatum(0));
    if (r !== 0) return `heute ergibt ${r} statt 0 – Fristen wären falsch!`;
  });
  check('Fristen: morgen = 1, gestern = -1', () => {
    const m = dctx._daysUntilDateStr(lokalDatum(1));
    const g = dctx._daysUntilDateStr(lokalDatum(-1));
    if (m !== 1) return `morgen ergibt ${m} statt 1`;
    if (g !== -1) return `gestern ergibt ${g} statt -1 (überfällig würde verschluckt)`;
  });
  check('Wartung: Intervalle Wochen/Monate/Jahre rechnen korrekt', () => {
    if (typeof dctx.getNextDate !== 'function') return 'getNextDate fehlt';
    const w = dctx.getNextDate('2026-01-01', 2, 'Wochen');
    const m = dctx.getNextDate('2026-01-31', 1, 'Monate');
    const j = dctx.getNextDate('2026-01-01', 1, 'Jahre');
    if (w.getDate() !== 15) return `2 Wochen ab 1.1. ergibt Tag ${w.getDate()} statt 15`;
    if (j.getFullYear() !== 2027) return `1 Jahr ab 2026 ergibt ${j.getFullYear()}`;
    if (isNaN(m.getTime())) return '1 Monat ab 31.1. ergibt ungültiges Datum';
  });
}

// ───────────────────────────────────────────────────────────────────
// 3c. GRABSTEIN-VEREINIGUNG – gelöschte Kategorien dürfen nie zurück
// ───────────────────────────────────────────────────────────────────
{
  const mctx = {};
  vm.createContext(mctx);
  vm.runInContext((extractFn(web, '_mergeArr') || ';') + '\n' + (extractFn(web, '_mergeProjects') || ';'), mctx);
  check('Merge: Grabsteine beider Seiten werden vereinigt', () => {
    if (typeof mctx._mergeProjects !== 'function') return '_mergeProjects fehlt';
    const lokal = [{ id: 1, _deletedIds: { 'a': { ts: 100 } }, kosten: [] }];
    const cloud = [{ id: 1, _deletedIds: { 'b': { ts: 200 } }, kosten: [{ id: 'a', name: 'Geist' }, { id: 'c', name: 'Echt' }] }];
    const r = mctx._mergeProjects(lokal, cloud);
    const del = r[0]._deletedIds || {};
    if (!del['a'] || !del['b']) return 'Vereinigung unvollständig – Gelöschtes käme zurück';
    if (r[0].kosten.some(k => String(k.id) === 'a')) return 'Grabstein-Eintrag überlebte den Merge';
    if (!r[0].kosten.some(k => String(k.id) === 'c')) return 'echter Eintrag ging verloren';
  });
}

// ───────────────────────────────────────────────────────────────────
// 3d. UNGESICHERTE ÄNDERUNGEN – Vorfall 11.10.2026: "Ausgabe erscheint kurz
//     und verschwindet wieder". Ein Neuladen aus der Cloud hat noch nicht
//     hochgeladene Einträge überschrieben (nachgestellt in tests/sync-e2e.mjs).
// ───────────────────────────────────────────────────────────────────
{
  const pctx = { ITEM_TYPES: ['kosten', 'aufgaben', 'budgetKat'] };
  vm.createContext(pctx);
  vm.runInContext(['_stableStr', '_reapplyPending'].map(n => extractFn(web, n) || ';').join('\n'), pctx);
  const re = pctx._reapplyPending, ss = pctx._stableStr;
  const P = (kosten, del = {}) => [{ id: 1, kosten, _deletedIds: del }];
  const pend = (item) => new Map([['1|kosten|' + item.id, { pid: '1', typ: 'kosten', id: String(item.id), item, j: 'x', syncedAt: 0 }]]);

  check('Ungesichert: Schutz-Funktionen vorhanden', () =>
    (typeof re === 'function' && typeof ss === 'function') || '_reapplyPending / _stableStr fehlen');
  if (typeof re === 'function' && typeof ss === 'function') {
    check('Ungesichert: neue Ausgabe überlebt das Neuladen aus der Cloud', () => {
      const cloud = P([{ id: 10, betrag: 1000, _updatedAt: 1 }]);
      re(cloud, pend({ id: 11, betrag: 4160, _updatedAt: 5 }), [], {}, 1, 0);
      if (!cloud[0].kosten.some(k => k.id === 11 && k.betrag === 4160)) return 'Ungesicherter Eintrag wurde vom Cloud-Stand überschrieben';
      if (!cloud[0].kosten.some(k => k.id === 10)) return 'Cloud-Eintrag ging verloren';
    });
    check('Ungesichert: lokale Änderung gewinnt gegen ältere Cloud-Fassung', () => {
      const cloud = P([{ id: 11, betrag: 100, _updatedAt: 3 }]);
      re(cloud, pend({ id: 11, betrag: 4160, _updatedAt: 5 }), [], {}, 1, 0);
      if (cloud[0].kosten[0].betrag !== 4160) return `Betrag ${cloud[0].kosten[0].betrag} statt 4160`;
    });
    check('Ungesichert: neuere Fassung von anderem Gerät gewinnt', () => {
      const cloud = P([{ id: 11, betrag: 999, _updatedAt: 9 }]);
      const p = pend({ id: 11, betrag: 4160, _updatedAt: 5 });
      re(cloud, p, [], {}, 1, 0);
      if (cloud[0].kosten[0].betrag !== 999) return 'Ältere lokale Fassung hat die neuere überschrieben';
      if (p.size) return 'Veralteter lokaler Stand bleibt als "ungesichert" hängen';
    });
    check('Ungesichert: frisch Gelöschtes kommt nicht zurück', () => {
      const cloud = P([{ id: 12, betrag: 5 }]);
      const p = pend({ id: 12, betrag: 5, _updatedAt: 7 });
      re(cloud, p, [], { '12': { ts: 500 } }, 1, 100);
      if (cloud[0].kosten.some(k => k.id === 12)) return 'Gelöschter Eintrag ist wieder da';
      if (p.size) return 'Gelöschter Eintrag bleibt als "ungesichert" hängen';
    });
    check('Ungesichert: alte lokale Grabsteine löschen keine echten Cloud-Einträge', () => {
      const cloud = P([{ id: 13, betrag: 5 }]);
      re(cloud, new Map(), [], { '13': { ts: 50 } }, 1, 100);
      if (!cloud[0].kosten.some(k => k.id === 13)) return 'Echter Eintrag wurde wegen eines alten Grabsteins entfernt';
    });
    check('Ungesichert: alte lokale Daten werden NICHT wiederbelebt, neue Projekte bleiben', () => {
      const cloud = P([]);
      re(cloud, new Map(), [{ id: 50, kosten: [] }, { id: 5000, kosten: [] }], {}, 1, 1000);
      if (cloud.some(p => p.id === 50)) return 'Uraltes lokales Projekt wurde wiederbelebt';
      if (!cloud.some(p => p.id === 5000)) return 'Gerade angelegtes Projekt ging verloren';
    });
    check('Ungesichert: Schlüssel-Reihenfolge spielt keine Rolle (Postgres ordnet um)', () =>
      ss({ a: 1, b: { c: 2, d: [1, { x: 1, y: 2 }] } }) === ss({ b: { d: [1, { y: 2, x: 1 }], c: 2 }, a: 1 })
        || 'Vergleich hängt von der Schlüssel-Reihenfolge ab – alles sähe "geändert" aus');
  }
}
for (const [label, src] of [['Web', web], ['App', app]]) {
  check(`${label}: Neuladen setzt ungesicherte Einträge wieder ein`, () => {
    const lf = extractFn(src, 'loadFromCloud');
    if (!lf) return 'loadFromCloud nicht gefunden';
    const a = lf.indexOf('_reapplyPending('), b = lf.indexOf('projects = finalProjects');
    if (a < 0) return 'loadFromCloud ruft _reapplyPending nicht auf – Eingetipptes kann beim Neuladen verschwinden';
    if (b > -1 && a > b) return '_reapplyPending kommt erst NACH dem Ersetzen – zu spät';
  });
  check(`${label}: Speichern merkt ungesicherte Änderungen`, () => {
    const sa = extractFn(src, 'saveAll');
    if (!sa || !sa.includes('_markPending()')) return 'saveAll ruft _markPending nicht auf';
  });
  check(`${label}: nie zwei Uploads gleichzeitig`, () => {
    const sc = extractFn(src, 'syncToCloud');
    if (!sc || !/if \(_syncRunning\)/.test(sc)) return 'syncToCloud hat keine Sperre gegen parallele Uploads';
  });
  check(`${label}: Abo-Prüfung sperrt nicht, solange der Status noch lädt`, () => {
    const rs = extractFn(src, 'requireSub');
    if (!rs || !/_userPlan === undefined/.test(rs)) return 'requireSub sperrt Einträge in den ersten Sekunden nach dem Start';
  });
}

// ───────────────────────────────────────────────────────────────────
// 3e. AUSWAHLFELDER – Vorfall 12.10.2026: translateOptions ersetzte beim Start
//     eigene Werte (MwSt 0/10/20, "Alle Kategorien" = "") durch den Anzeige-Text.
//     Folge: MwSt sprang beim Bearbeiten auf 20 %, Filter zeigten nichts.
// ───────────────────────────────────────────────────────────────────
{
  const octx = { OPTIONEN: { 'Ohne MwSt (0%)': { en: 'No VAT (0%)' }, 'Alle Kategorien': { en: 'All categories' }, 'Bezahlt': { en: 'Paid' } }, _lang: 'en' };
  vm.createContext(octx);
  vm.runInContext(extractFn(web, 'translateOptions') || ';', octx);
  const opt = (text, value) => {
    const attrs = value === undefined ? {} : { value };
    const o = { textContent: text, dataset: {}, hasAttribute: a => a in attrs,
      get value() { return 'value' in attrs ? attrs.value : this.textContent; }, set value(v) { attrs.value = v; } };
    return o;
  };
  const root = (opts) => ({ querySelectorAll: () => opts });
  check('Auswahl: eigener Wert (MwSt "0") bleibt beim Übersetzen erhalten', () => {
    if (typeof octx.translateOptions !== 'function') return 'translateOptions nicht gefunden';
    const o = opt('Ohne MwSt (0%)', '0');
    octx.translateOptions(root([o]));
    if (o.value !== '0') return `Wert wurde zu "${o.value}" – MwSt springt beim Bearbeiten falsch`;
    if (o.textContent !== 'No VAT (0%)') return 'Anzeige-Text wurde nicht übersetzt';
  });
  check('Auswahl: leerer Wert ("Alle Kategorien") bleibt leer', () => {
    const o = opt('Alle Kategorien', '');
    octx.translateOptions(root([o]));
    if (o.value !== '') return `Wert wurde zu "${o.value}" – Filter zeigt dann nichts mehr an`;
  });
  check('Auswahl: Option ohne eigenen Wert speichert weiter deutsch', () => {
    const o = opt('Bezahlt');
    octx.translateOptions(root([o]));
    if (o.value !== 'Bezahlt') return `Gespeicherter Wert wäre "${o.value}" statt "Bezahlt"`;
    if (o.textContent !== 'Paid') return 'Anzeige-Text wurde nicht übersetzt';
  });
}
check('Fotos: Filter bietet "Alle Kategorien" an', () => {
  const f = extractFn(web, 'refreshFotoKat');
  if (!f) return 'refreshFotoKat nicht gefunden';
  if (!/value=""/.test(f) || !/foto-filter/.test(f)) return 'Foto-Filter ohne "Alle"-Option – Fotos anderer Kategorien wirken verschwunden';
});
{
  const lctx = {};
  vm.createContext(lctx);
  const src = web.match(/const _LABEL_FIX = \{[\s\S]*?\n\};/);
  vm.runInContext((src ? src[0].replace('const _LABEL_FIX', 'var _LABEL_FIX') : '') + '\n' + (extractFn(web, '_fixLabelValues') || ';'), lctx);
  check('Reparatur: falsch gespeicherte Anzeige-Texte werden korrigiert', () => {
    if (typeof lctx._fixLabelValues !== 'function') return '_fixLabelValues nicht gefunden';
    const p = { settings: { type: '🏠 Neubau' }, grundrisse: [{ id: 1, pins: [{ typ: '🔥 Heizung' }, { typ: 'Elektro' }] }],
      notizen: [{ id: 2, color: 'Gelb' }], dokumentation: [{ id: 3, typ: '⚡ Elektro' }], gantt: [{ id: 4, type: 'phase' }] };
    const n = lctx._fixLabelValues(p);
    if (p.settings.type !== 'Neubau' || p.grundrisse[0].pins[0].typ !== 'Heizung' || p.notizen[0].color !== '#fef9c3' || p.dokumentation[0].typ !== 'Elektro')
      return 'nicht alle Werte korrigiert: ' + JSON.stringify(p);
    if (p.grundrisse[0].pins[1].typ !== 'Elektro' || p.gantt[0].type !== 'phase') return 'korrekte Werte wurden verändert';
    if (n !== 4) return `${n} statt 4 Korrekturen gezählt`;
    if (lctx._fixLabelValues(p) !== 0) return 'zweiter Durchlauf ändert noch etwas (nicht stabil)';
  });
}
for (const [label, src] of [['Web', web], ['App', app]]) {
  check(`${label}: Cloud-Laden repariert alte Auswahl-Werte`, () => {
    const lf = extractFn(src, 'loadFromCloud');
    if (!lf || !lf.includes('_fixLabelValues(')) return 'loadFromCloud ruft _fixLabelValues nicht auf';
  });
}

// ───────────────────────────────────────────────────────────────────
// 4. ZUGESAGTE FUNKTIONEN – dürfen nie versehentlich gesperrt werden
// ───────────────────────────────────────────────────────────────────
for (const [label, src] of [['Web', web], ['App', app]]) {
  check(`${label}: Scan bucht sofort ein (wartet nicht auf den Beleg-Upload)`, () => {
    const f = extractFn(src, 'confirmRechnungScan');
    if (!f) return 'confirmRechnungScan nicht gefunden';
    const i = f.indexOf('state.kosten.push');
    if (i < 0) return 'Scan bucht keine Ausgabe ein';
    // Die Rueckfrage „Gibt es diese Rechnung schon?" ist erlaubt (wartet auf den Nutzer, nicht auf einen Upload)
    const davor = f.slice(0, i).replace(/await\s+_doppeltFragen\(/g, '_doppeltFragen(');
    if (/\bawait\b/.test(davor)) return 'vor dem Einbuchen wird gewartet (Ausgabe erscheint erst nach dem Upload)';
    if (!f.includes('_belegVormerken(')) return 'Beleg wird nicht vorgemerkt (geht verloren, wenn die App gleich geschlossen wird)';
  });
  check(`${label}: Geldbeträge sind Textfelder und werden über _parseBetrag gelesen („18.359,56“ ≠ 18,36 €)`, () => {
    const felder = ['ob-budget-total', 'k-netto-input', 'k-betrag', 'scan-netto', 'scan-brutto', 'bk-budget', 'ang-betrag', 'ang-ki-betrag', 'zp-betrag', 'wt-kosten'];
    const f = [];
    for (const id of felder) {
      const m = src.match(new RegExp('<input[^>]*id="' + id + '"[^>]*>'));
      if (!m) { f.push(id + ' fehlt'); continue; }
      if (!/type="text"/.test(m[0]) || !/inputmode="decimal"/.test(m[0])) f.push(id + ' ist kein Textfeld mit Dezimal-Tastatur');
      if (new RegExp("parseFloat\\(document\\.getElementById\\('" + id + "'\\)").test(src)) f.push(id + ' wird mit parseFloat gelesen');
    }
    if (!src.includes('function _betragFeld(') || !src.includes('function _betragText(')) f.push('Helfer _betragFeld/_betragText fehlen');
    return f.length ? f.join(', ') : true;
  });
  check(`${label}: Doppelte Rechnung – Rückfrage beim Scan und bei neuer Ausgabe, nicht beim Bearbeiten`, () => {
    const sc = extractFn(src, 'confirmRechnungScan'), sk = extractFn(src, 'saveKosten');
    if (!sc || !sk) return 'confirmRechnungScan/saveKosten nicht gefunden';
    if (!extractFn(src, '_kostenDoppelt') || !extractFn(src, '_doppeltFragen')) return '_kostenDoppelt/_doppeltFragen fehlt';
    const iS = sc.indexOf('_doppeltFragen('), iP = sc.indexOf('state.kosten.push');
    if (iS < 0 || iS > iP) return 'Scan bucht ein, ohne vorher nach einer doppelten Rechnung zu fragen';
    if (!/if \(!editId\) \{\s*const w = await _doppeltFragen\(/.test(sk)) return 'neue Ausgabe: Rückfrage fehlt oder kommt auch beim Bearbeiten';
    if (sk.indexOf('_doppeltFragen(') > sk.indexOf('_uploadBeleg(')) return 'Rückfrage kommt erst nach dem Beleg-Upload';
    if (!/w === 'extra'\) \{ _angebotNurAbschliessen\(\)/.test(sk)) return '„Nur Angebot abschließen" ist nicht angebunden';
    if (!src.includes('id="ac-extra-btn"')) return 'dritter Knopf im Dialog fehlt';
  });
  check(`${label}: PDFs gehen über _pdfAusgeben (Teilen-Menü in der iPhone-App)`, () => {
    const f = extractFn(src, '_pdfAusgeben');
    if (!f) return '_pdfAusgeben fehlt';
    const ohne = src.replace(f, '');
    if (/\bdoc\.save\(/.test(ohne)) return 'doc.save( außerhalb von _pdfAusgeben – lädt in der iPhone-App nicht';
  });
  check(`${label}: ☰ schließt offene Fenster (sonst bleibt das Fenster über der neuen Seite)`, () => {
    const f = extractFn(src, 'toggleMobileSidebar');
    if (!f || !f.includes('_fensterVerlassen')) return 'toggleMobileSidebar verlässt offene Fenster nicht';
  });
  check(`${label}: Todoist nur im Web (in der iPhone-App ausgeblendet, nicht im Demo-Modus)`, () => {
    const a = extractFn(src, '_tdAvailable'), h = extractFn(src, '_tdHasAccount');
    if (!a || !a.includes('isNativeApp()')) return '_tdAvailable blendet die App nicht aus (Apple 5.2.2)';
    if (!h || !h.includes('_demoMode')) return '_tdHasAccount prüft den Demo-Modus nicht';
    if (/todoist[^"'\s]*\.(svg|png)/i.test(src)) return 'Todoist-Logo eingebunden (Markenrichtlinien)';
    const s2 = extractFn(src, 'tdSaveTask');
    if (!s2 || /state\.aufgaben/.test(s2)) return 'Todoist-Aufgaben landen in den Planory-Aufgaben';
    const r = extractFn(src, 'renderTodoistSection');
    if (!r || /\$\{t\.(content|description)\}/.test(r)) return 'Todoist-Text wird ungeschützt ausgegeben';
  });
  check(`${label}: „Bezahlt von" erlaubt eine neue Person`, () => {
    const f = extractFn(src, 'refreshBezahltVonSelects');
    if (!f || !f.includes('BV_NEU')) return 'Option „Neue Person…" fehlt beim Neuaufbau der Auswahl';
  });
  check(`${label}: Aufgaben abhaken bleibt ohne Abo möglich`, () => {
    const f = extractFn(src, 'toggleTask');
    if (!f) return 'toggleTask nicht gefunden';
    if (f.includes('requireSub')) return 'toggleTask ist gesperrt – muss gratis bleiben!';
  });
  check(`${label}: Wartung abhaken bleibt ohne Abo möglich`, () => {
    const f = extractFn(src, 'markWartungDone');
    if (!f) return 'markWartungDone nicht gefunden';
    if (f.includes('requireSub')) return 'markWartungDone ist gesperrt – muss gratis bleiben!';
  });
  check(`${label}: In der iOS-App sind alle Funktionen frei (Apple 3.1.1)`, () => {
    const f = extractFn(src, 'requireSub');
    if (!f) return 'requireSub nicht gefunden';
    if (!f.includes('isNativeApp()')) return 'Abo-Sperre greift in der App – Apple lehnt das ab!';
  });
}

// ───────────────────────────────────────────────────────────────────
// 4b. SICHERHEITSNETZ SYNC (nach dem Vorfall vom 29.07.)
// ───────────────────────────────────────────────────────────────────
for (const [label, src] of [['Web', web], ['App', app]]) {
  check(`${label}: Upload ist gesperrt, bis die Cloud geladen wurde`, () => {
    const f = extractFn(src, 'syncToCloud');
    if (!f) return 'syncToCloud nicht gefunden';
    if (!f.includes('_cloudLoadedOk')) return 'Sicherheitsnetz fehlt in syncToCloud!';
    const idxGate = f.indexOf('_cloudLoadedOk');
    const idxWork = f.indexOf('projektdaten');
    if (idxWork > -1 && idxGate > idxWork) return 'Sperre kommt zu spät (nach dem Schreiben)';
  });
  check(`${label}: Cloud-Laden setzt die Freigabe erst nach BEIDEN Abfragen`, () => {
    const f = extractFn(src, 'loadFromCloud');
    if (!f) return 'loadFromCloud nicht gefunden';
    if (!f.includes('itemsResult.error')) return 'itemsResult.error wird nicht geprüft';
    const ok = f.indexOf('_cloudLoadedOk = true');
    if (ok < 0) return 'Freigabe wird nie gesetzt';
    if (ok < f.indexOf('itemsResult.error')) return 'Freigabe kommt vor der Fehlerprüfung';
  });
  check(`${label}: gefährliche Sync-Knöpfe sind entfernt`, () => {
    for (const fn of ['forceCloudOverwrite', 'forceSyncFromCloud', 'forceSyncToCloud']) {
      if (src.includes(fn)) return `${fn} existiert noch`;
    }
    if (src.includes('sync-info-output')) return 'Diagnose-Feld existiert noch';
  });
  check(`${label}: Offline-Hinweis an allen drei Fehlstellen beim Laden`, () => {
    const f = extractFn(src, 'loadFromCloud');
    if (!f) return 'loadFromCloud nicht gefunden';
    const n = (f.match(/_notifyOffline\(\)/g) || []).length;
    if (n < 3) return `nur ${n} von 3 Fehlstellen melden Offline`;
  });
  check(`${label}: Abmelden gesperrt, wenn Änderungen nicht gesichert werden können`, () => {
    const f = extractFn(src, 'doLogout');
    if (!f) return 'doLogout nicht gefunden';
    const guard = f.indexOf('_cloudLoadedOk');
    const clear = f.indexOf('removeItem');
    if (guard < 0) return 'Abmelde-Schutz fehlt – lokaler Speicher würde ungesichert geleert';
    if (clear > -1 && guard > clear) return 'Schutz kommt erst NACH dem Leeren des Speichers';
  });
  check(`${label}: Bei Rückkehr der Verbindung wird automatisch neu geladen`, () => {
    if (!src.includes("addEventListener('online'")) return 'online-Listener fehlt';
  });
  check(`${label}: Wiederherstellen-Banner meldet keinen falschen Erfolg`, () => {
    const f = extractFn(src, '_confirmRestoreToCloud');
    if (!f) return '_confirmRestoreToCloud nicht gefunden';
    if (!f.includes('_cloudLoadedOk')) return 'zeigt Erfolg auch bei gesperrtem Sync';
  });
  check(`${label}: Datei-Umräumung bearbeitet das maßgebliche state-Objekt`, () => {
    const f = extractFn(src, '_migrateEmbeddedFiles');
    if (!f) return '_migrateEmbeddedFiles nicht gefunden';
    if (!f.includes('String(state.id) === String(p.id)')) return 'nutzt state nicht – Speichern während der Umräumung würde sie rückgängig machen';
    if (f.includes('state = cur')) return 'alte state-Ersetzung noch vorhanden (Verlust-Risiko)';
  });
  check(`${label}: Ersteinrichtung wird zuerst lokal gesichert`, () => {
    const f = extractFn(src, 'finishOnboarding');
    if (!f) return 'finishOnboarding nicht gefunden';
    const a = f.indexOf('saveAll()'), b = f.indexOf('syncToCloud()');
    if (a < 0) return 'saveAll fehlt – Onboarding ginge bei Reload ohne Verbindung verloren';
    if (b > -1 && a > b) return 'lokales Sichern kommt erst NACH dem Cloud-Versuch';
  });
  check(`${label}: Dokument-Anzeige unterstützt alte UND neue Ablage`, () => {
    const f = extractFn(src, '_getDokumentUrl');
    if (!f) return '_getDokumentUrl nicht gefunden';
    if (!f.includes('d.storage')) return 'alter Storage-Pfad wird nicht mehr unterstützt';
    if (!f.includes('d.url')) return 'neue Storage-URL wird nicht unterstützt';
    if (!f.includes('d.data')) return 'alte Base64-Einträge werden nicht mehr unterstützt';
  });
  check(`${label}: Budget-Kategorien werden ZEILENWEISE gespeichert (Umbau)`, () => {
    // Der eigentliche Fix gegen den Budget-Vorfall: jede Kategorie ist eine eigene
    // Zeile in projekt_items (wie Rechnungen), kein "ganzer Block" mehr.
    const sc = extractFn(src, 'syncToCloud');
    if (!sc) return 'syncToCloud nicht gefunden';
    if (/typ === 'budgetKat'\s*\)\s*continue/.test(sc))
      return 'syncToCloud überspringt budgetKat noch – Kategorien landen nicht als Zeilen';
    if (!sc.includes('_budgetKatV2'))
      return 'Umbau-Merker _budgetKatV2 fehlt in syncToCloud';
  });
  check(`${label}: Budget-Kategorie löschen setzt einen Grabstein`, () => {
    // Ohne Grabstein (_trackDeletion) konnte eine gelöschte Kategorie von einem
    // anderen Gerät wieder hochgeladen werden.
    const f = extractFn(src, 'deleteBudgetKat');
    if (!f) return 'deleteBudgetKat nicht gefunden';
    if (!f.includes('_trackDeletion'))
      return 'deleteBudgetKat setzt keinen Grabstein – gelöschte Kategorie kann zurückkommen';
  });
  check(`${label}: Budget-Kategorien werden aus den Zeilen geladen`, () => {
    const lf = extractFn(src, 'loadFromCloud');
    if (!lf) return 'loadFromCloud nicht gefunden';
    if (/hasBudgetKatInMeta/.test(lf))
      return 'loadFromCloud bevorzugt noch den alten Block statt der Zeilen';
    // Rückfall auf den Block MUSS existieren: wenn keine Kategorie-Zeilen ankamen
    // (z.B. Sync brach nach projektdaten, aber vor den Zeilen ab), rettet der Block
    // die Kategorien statt sie leer zu laden.
    if (!/meta\.budgetKat/.test(lf))
      return 'loadFromCloud hat keinen Block-Rückfall (Datenverlust bei abgebrochenem Sync möglich)';
    // …und dabei Grabsteine herausfiltern, damit "alle gelöscht" nicht zurückkommt.
    if (!/filter\(k => !del\[/.test(lf))
      return 'Block-Rückfall filtert keine Grabsteine – gelöschte Kategorie kann zurückkommen';
  });
}

// ───────────────────────────────────────────────────────────────────
// 5. KLEINKRAM, der schon mal Ärger gemacht hat
// ───────────────────────────────────────────────────────────────────
for (const [label, src] of [['Web', web], ['App', app]]) {
  check(`${label}: kein abgekündigtes KI-Modell`, () => {
    if (src.includes('claude-sonnet-4-20250514')) return 'Altes Modell liefert HTTP 404';
  });
  check(`${label}: API-Adresse gesetzt (sonst KI/Bezahlen tot in der App)`, () => {
    if (!/const API_BASE = 'https:\/\//.test(src)) return 'API_BASE fehlt oder ist relativ';
  });
  const fn = name => { const i = src.indexOf('function ' + name + '('); if (i < 0) return ''; const j = src.indexOf('\nfunction ', i + 10); return src.slice(i, j < 0 ? undefined : j); };
  check(`${label}: Budget-Summen zählen „nicht im Budget" nicht mit`, () => {
    if (!/function _imBudget\(k\)\s*\{[\s\S]{0,200}?imBudget === false\) return false/.test(src)) return '_imBudget fehlt';
    // _budgetKosten (Kosten nach Förderung) rechnet selbst mit _imBudget
    if (!/function _foeVerrechnung\([\s\S]{0,300}?_imBudget\(k\)/.test(src)) return '_foeVerrechnung ohne _imBudget';
    const ohne = ['renderBudget', 'renderDashboard', 'openBudgetDrilldown', 'buildProjectSnapshot', 'exportKostenPDF'].filter(f => !fn(f).includes('_imBudget') && !fn(f).includes('_budgetKosten()'));
    if (ohne.length) return 'ohne _imBudget: ' + ohne.join(', ');
  });
  check(`${label}: Statusbericht-Knopf und Eigenleistung-Fenster entfernt`, () => {
    if (src.includes('sendStatusReport')) return 'sendStatusReport noch da';
    if (src.includes('modal-eigenleistung')) return 'modal-eigenleistung noch da';
  });
  check(`${label}: Aufgaben-Kategorien werden synchronisiert (eigene Zeilen)`, () => {
    const m = src.match(/const ITEM_TYPES = \[([\s\S]*?)\];/);
    if (!m || !m[1].includes("'aufgabenKat'")) return 'aufgabenKat fehlt in ITEM_TYPES';
    if (!/const ARRS = \[[\s\S]*?'aufgabenKat'[\s\S]*?\];/.test(src)) return 'aufgabenKat fehlt in _mergeProjects';
  });
  check(`${label}: Aufgaben-Kategorie löschen setzt einen Grabstein`, () => {
    if (!fn('tkKatLoeschen').includes("_trackDeletion(k.id, 'aufgabenKat')")) return 'kein Grabstein';
  });
  check(`${label}: Jedes Löschen aus einer synchronisierten Liste setzt einen Grabstein`, () => {
    // Fehlt _trackDeletion, bleibt die Zeile in der Cloud und der Eintrag kommt nach dem Neustart zurück
    // (so war es bei Plänen, Fotos und Alben). renderBudget blendet nur exakte Doppel aus.
    const types = src.match(/const ITEM_TYPES = \[([\s\S]*?)\];/)[1].match(/'(\w+)'/g).map(s => s.slice(1, -1));
    const re = /\n(?:async )?function (\w+)\s*\(/g; const starts = []; let m;
    while ((m = re.exec(src))) starts.push([m.index, m[1]]);
    const fehlt = [];
    starts.forEach(([at, name], i) => {
      if (name === 'renderBudget') return;
      const body = src.slice(at, starts[i + 1]?.[0] ?? src.length);
      for (const t of types) {
        if (!new RegExp(`state\\.${t}\\s*=\\s*\\(?\\s*state\\.${t}[^;]*?\\.filter\\(`).test(body)) continue;
        if (!new RegExp(`_trackDeletion\\([^)]*['"]${t}['"]`).test(body)) fehlt.push(`${name} (${t})`);
      }
    });
    if (fehlt.length) return 'ohne Grabstein: ' + fehlt.join(', ');
  });
  check(`${label}: Foto-Auswahl startet sich nicht selbst neu (Web-App fror ein)`, () => {
    if (!/if \(_pickLaeuft\) return;/.test(fn('pickPhotosOrFile'))) return 'keine Sperre in pickPhotosOrFile';
    const ohne = ['tb-photo-input', 'mg-photo-input', 'dk-photo-input']
      .filter(id => !new RegExp(`id="${id}"[^>]*onclick="event\\.stopPropagation\\(\\)"`).test(src));
    if (ohne.length) return 'Klick blubbert zurück: ' + ohne.join(', ');
  });
  check(`${label}: Offenes Fenster sperrt das Scrollen der Seite dahinter`, () => {
    if (!/html\.fenster-offen,\s*html\.fenster-offen body\s*\{\s*overflow:\s*hidden/.test(src)) return 'CSS-Sperre fehlt';
    if (!/overscroll-behavior:\s*contain/.test(src)) return 'overscroll-behavior fehlt';
    if (!/MutationObserver\(\(\) => _fensterSperre\(\)\)/.test(src)) return 'Beobachter fehlt';
  });
  check(`${label}: Zeitplan-Automatik hängt nur Punkte OHNE Abschnitt um (Sync-sicher)`, () => {
    const z = fn('_plZuordnen');
    if (!z) return '_plZuordnen fehlt';
    if (!z.includes('if (m.ganttId) return;')) return 'Punkte mit (noch unbekanntem) Abschnitt könnten umgehängt werden';
  });
  check(`${label}: Zeitplan speichert beim Anzeigen nichts (überschreibt keine Änderungen anderer Geräte)`, () => {
    const r = fn('renderZeitplan');
    if (!r) return 'renderZeitplan fehlt';
    if (/\bsave\(\)/.test(r)) return 'renderZeitplan ruft save() auf';
    if (/_plZuordnen\(true\)/.test(r)) return 'renderZeitplan speichert die Zuordnung';
  });
  check(`${label}: iPhone-App lädt Dateien über „Teilen" (kein <a download> im App-WebView)`, () => {
    const ohne = ['downloadLightboxPhoto', 'downloadGrPinFoto', 'openAngebotDatei', '_oeffnePdf', 'openDokument'].filter(f => !fn(f).includes('_dateiTeilen'));
    if (ohne.length) return 'ohne _dateiTeilen: ' + ohne.join(', ');
  });
}

// Rechtstexte & Todoist-Server
check('Alle in der App genutzten iPhone-Plugins stehen in package.json (sonst entfernt „npm install" sie am Mac)', () => {
  const pkg = JSON.parse(read('package.json'));
  const deps = { ...(pkg.dependencies || {}) };
  const PAKET = { Camera: '@capacitor/camera', Purchases: '@revenuecat/purchases-capacitor', Share: '@capacitor/share',
    Filesystem: '@capacitor/filesystem', LocalNotifications: '@capacitor/local-notifications',
    PushNotifications: '@capacitor/push-notifications', StatusBar: '@capacitor/status-bar', App: '@capacitor/app',
    WidgetBridgePlugin: 'capacitor-widget-bridge' };
  const genutzt = new Set([...web.matchAll(/Plugins\??\.([A-Z][A-Za-z]+)|registerPlugin\??\.?\('([A-Za-z]+)'\)|P\?\.([A-Z][A-Za-z]+)/g)].map(m => m[1] || m[2] || m[3]));
  const fehlt = [...genutzt].filter(n => PAKET[n] && !deps[PAKET[n]]).map(n => PAKET[n]);
  const unbekannt = [...genutzt].filter(n => !PAKET[n]);
  if (fehlt.length) return 'fehlt in package.json: ' + fehlt.join(', ');
  if (unbekannt.length) return 'Plugin ohne Zuordnung (Liste ergänzen): ' + unbekannt.join(', ');
});
check('Android/Web: App-Manifest gültig und eingebunden (planory.at als App installierbar)', () => {
  let m; try { m = JSON.parse(read('manifest.webmanifest')); } catch (e) { return 'manifest.webmanifest fehlt oder ist kein gültiges JSON'; }
  if (!m.name || !m.short_name || m.display !== 'standalone' || !m.start_url) return 'Pflichtangaben fehlen (name, short_name, display, start_url)';
  const groessen = (m.icons || []).map(i => i.sizes);
  if (!groessen.includes('192x192') || !groessen.includes('512x512')) return 'Icons 192 und 512 nötig';
  for (const i of m.icons) { try { read(i.src.replace(/^\//, '')); } catch (e) { return 'Icon fehlt: ' + i.src; } }
  if (!/<link rel="manifest" href="\/manifest\.webmanifest">/.test(web)) return 'index.html bindet das Manifest nicht ein';
});
check('iPhone-Widgets: Swift-Code und Anleitung vorhanden, gleiche App Group wie die App', () => {
  let sw; try { sw = read('ios-widget/PlanoryWidgets.swift'); } catch (e) { return 'ios-widget/PlanoryWidgets.swift fehlt'; }
  try { read('WIDGETS-EINRICHTEN.md'); } catch (e) { return 'WIDGETS-EINRICHTEN.md fehlt'; }
  const gruppe = (web.match(/WIDGET_GRUPPE = '([^']+)'/) || [])[1], key = (web.match(/WIDGET_KEY = '([^']+)'/) || [])[1];
  if (!gruppe || !sw.includes('"' + gruppe + '"') || !sw.includes('"' + key + '"')) return 'App Group / Schlüssel in App und Widget verschieden';
  for (const k of [...web.matchAll(/\{ key:'([a-z]+)'/g)].map(x => x[1])) if (!sw.includes('case "' + k + '"')) return 'Widget kennt die Schnellzugriff-Aktion „' + k + '“ nicht';
});
check('Datenschutz nennt die Todoist-Anbindung', () => {
  const d = read('datenschutz.html');
  if (!/Todoist/.test(d)) return 'datenschutz.html erwähnt Todoist nicht';
});
check('Impressum ohne Link zur abgeschalteten EU-Streitbeilegungsplattform', () => {
  const d = read('impressum.html');
  if (d.includes('ec.europa.eu/consumers/odr')) return 'veralteter OS-Link (Plattform seit 20.07.2025 abgeschaltet)';
});
check('Server-Funktionen prüfen die Anmeldung echt (kein bloßes Auslesen des Tokens)', () => {
  const dateien = fs.readdirSync('api').filter(f => f.endsWith('.js'));
  const schlecht = dateien.filter(f => /split\(['"]\.['"]\)\[1\]/.test(read('api/' + f)));
  if (schlecht.length) return 'Token nur ausgelesen (fremde ID möglich): ' + schlecht.join(', ');
});
check('Supabase-Schlüssel nur einmal eingetragen (SUPA_KEY) – kein alter, ungültiger Schlüssel', () => {
  const w = read(WEB);
  const keys = w.match(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || [];
  if (keys.length !== 1) return `${keys.length} fest eingetragene Schlüssel (erlaubt: nur SUPA_KEY)`;
  if (!w.includes(`const SUPA_KEY = '${keys[0]}'`)) return 'der einzige Schlüssel ist nicht SUPA_KEY';
});
check('Startseite: App-Bilder vorhanden und klein, FAQ für Google = sichtbare FAQ', () => {
  const w = read(WEB);
  const bilder = [...new Set([...w.matchAll(/(?:src|data-en-src)="\/(site\/img\/(?:geraet\/)?[\w-]+\.webp)"/g)].map(m => m[1]))];
  if (bilder.length < 8) return `nur ${bilder.length} Startseiten-Bilder verlinkt`;
  for (const b of bilder) {
    if (!fs.existsSync(b)) return b + ' fehlt';
    if (fs.statSync(b).size > 200 * 1024) return b + ' größer als 200 KB';
  }
  const faq = w.slice(w.indexOf('id="lp-faq"'), w.indexOf('</div>', w.indexOf('id="lp-faq"')));
  const sichtbar = [...faq.matchAll(/<summary[^>]*>(.*?)<\/summary>/g)].map(m => m[1].replace(/&amp;/g, '&'));
  const ld = JSON.parse(w.match(/<script type="application\/ld\+json">\n(\{"@context":"https:\/\/schema.org","@type":"FAQPage".*?)\n<\/script>/s)[1]);
  const google = ld.mainEntity.map(q => q.name);
  if (JSON.stringify(sichtbar) !== JSON.stringify(google)) return 'FAQ für Google weicht ab: ' + google.join(' / ');
});
check('KI: Hinweis vor der Nutzung in allen KI-Funktionen, Datenschutz nennt Anthropic + Drittland', () => {
  const w = read(WEB);
  const ohne = ['_processScanFile', 'generateKIMeilensteine', 'runKIAnalysis', 'askKI', 'scanAngKI', 'angVersionenKI', 'angFirmenKI'].filter(f => {
    const i = w.indexOf('function ' + f + '('); const body = w.slice(i, w.indexOf('\nasync function ', i + 10));
    return i < 0 || !body.includes('await _kiHinweis()');
  });
  if (ohne.length) return 'ohne KI-Hinweis: ' + ohne.join(', ');
  const d = read('datenschutz.html');
  if (!/Anthropic PBC \(USA\)/.test(d) || !/nicht zum Trainieren/.test(d)) return 'Datenschutz: Anthropic nicht genau beschrieben';
  if (!/Übermittlung in Drittländer/.test(d) || !/Standardvertragsklauseln/.test(d)) return 'Datenschutz: Drittland-Absatz fehlt';
});
check('Website veröffentlicht keine internen Dateien, keine Kunden-E-Mails in Notizen', () => {
  // Das GitHub-Projekt ist öffentlich und planory.at liefert den Projektordner aus
  if (!fs.existsSync('_config.yml')) return '_config.yml fehlt (GitHub Pages würde alle Dateien veröffentlichen)';
  const cfg = read('_config.yml');
  for (const x of ['"*.md"', 'tests', 'api']) if (!new RegExp('^\\s*-\\s*' + x.replace(/[*.]/g, m => '\\' + m) + '\\s*$', 'm').test(cfg)) return '_config.yml schließt ' + x + ' nicht aus';
  if (!fs.existsSync('.vercelignore')) return '.vercelignore fehlt';
  const vi = read('.vercelignore').split('\n').map(z => z.trim()).filter(z => z && !z.startsWith('#'));
  if (!vi.includes('*.md')) return '.vercelignore schließt *.md nicht aus';
  if (vi.some(z => /^\/?api\/?$|^package/.test(z))) return '.vercelignore darf api/ und package.json nicht ausschließen (Server-Funktionen)';
  const erlaubt = /^(noreply@anthropic\.com|moser\.simon5211@gmail\.com|simon\.moser@iu-study\.org|info@planory\.app|[a-z]+@planory\.at|demo@planory\.app|deine@email\.at|deine-kontakt@e-mail\.at|office@mueller-bau\.at|huber@elektro-graz\.at|berger@architektur\.at)$/i;
  const fremd = [];
  for (const f of fs.readdirSync('.').filter(f => f.endsWith('.md'))) {
    for (const m of read(f).matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) if (!erlaubt.test(m[0])) fremd.push(`${f}: ${m[0]}`);
  }
  if (fremd.length) return 'fremde E-Mail-Adressen in Notizen: ' + fremd.slice(0, 3).join(', ');
});
check('Abmelden betrifft nur dieses Gerät (nicht alle Geräte des Kontos)', () => {
  const w = read(WEB);
  const i = w.indexOf('async function doLogout('), body = w.slice(i, w.indexOf('\nasync function ', i + 10));
  if (!body.includes("supa.auth.signOut({ scope: 'local' })")) return 'doLogout meldet alle Geräte ab';
  const ohne = (w.match(/supa\.auth\.signOut\(\)/g) || []).length;
  if (ohne > 1) return `${ohne}× signOut() ohne scope (erlaubt: nur Konto löschen)`;
});
check('Google-Search-Console-Bestätigung bleibt auf der Startseite', () => {
  // Entfernt man das Tag, verliert planory.at die Bestätigung in der Search Console
  if (!read(WEB).includes('<meta name="google-site-verification" content="TP9xcZaYMo--SASoN2I9H7PXi07fZcOnCw5B6R59YkE"')) return 'Bestätigungs-Tag fehlt';
});
check('Favicon als echte Datei (Google-Suche zeigt kein data:-Symbol)', () => {
  const groesse = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };   // PNG-Kopf
  for (const seite of [WEB, 'impressum.html', 'datenschutz.html', 'agb.html', 'support.html', 'privacy.html']) {
    const t = read(seite);
    if (/rel="(icon|apple-touch-icon)"[^>]*href="data:/.test(t)) return seite + ': Symbol nur als data:-Grafik';
    if (!t.includes('href="/favicon-96.png"')) return seite + ': Verweis auf /favicon-96.png fehlt';
  }
  for (const [f, n] of [['favicon-48.png', 48], ['favicon-96.png', 96], ['favicon-192.png', 192], ['apple-touch-icon.png', 180]]) {
    if (!fs.existsSync(f)) return f + ' fehlt';
    const [w, h] = groesse(f);
    if (w !== n || h !== n) return `${f}: ${w}×${h} statt ${n}×${n}`;
  }
  if (!fs.existsSync('favicon.ico') || !fs.existsSync('favicon.svg')) return 'favicon.ico/favicon.svg fehlt';
});
check('Probeabo: Umstellungstag in App und Stripe-Checkout gleich, „ohneAbo“ sperrt', () => {
  const datum = t => (t.match(/PROBEABO_AB = Date\.parse\('([^']+)'\)/) || [])[1];
  const app = datum(read(WEB)), srv = datum(read('api/stripe-checkout.js'));
  if (!app || app !== srv) return `App ${app} ≠ Server ${srv}`;
  const w = read(WEB);
  if (/_subActive\(\)\s*\{[^}]*ohneAbo/.test(w)) return 'ohneAbo zählt als aktives Abo';
  if (!/_userPlan === 'ohneAbo'\) \{ openProbeabo\(\); return false; \}/.test(w)) return 'requireSub öffnet das Probeabo-Fenster nicht';
});
check('Todoist-Server: verschlüsselt, CORS nur planory.at, keine Tokens im Log', () => {
  let a = '', l = '';
  try { a = read('api/todoist.js'); l = read('api/_todoist-lib.js'); } catch (e) { return 'api/todoist.js fehlt'; }
  if (!l.includes('aes-256-gcm') || !l.includes('sha256')) return 'Zugangsdaten nicht verschlüsselt/gehasht';
  if (/Allow-Origin', '\*'/.test(a)) return 'CORS für alle Seiten offen';
  if (/console\.(log|warn|error)\([^)]*token/i.test(a + l)) return 'Token im Log';
});

// ───────────────────────────────────────────────────────────────────
// Ausgabe
// ───────────────────────────────────────────────────────────────────
console.log('\n  PLANORY – Prüfung vor dem Hochladen\n' + '  ' + '─'.repeat(52));
let failed = 0;
for (const r of results) {
  if (r.ok === true) console.log(`  ✅ ${r.name}`);
  else if (r.ok === 'warn') console.log(`  ⚠️  ${r.name}\n      ${r.msg}`);
  else { failed++; console.log(`  ❌ ${r.name}\n      ${r.msg}`); }
}
console.log('  ' + '─'.repeat(52));
const passed = results.filter(r => r.ok === true).length;
console.log(`  ${passed} bestanden, ${warnings} Hinweise, ${failed} FEHLER\n`);
if (failed > 0) {
  console.log('  🛑 NICHT hochladen – zuerst die Fehler beheben.\n');
  process.exit(1);
}
console.log('  ✅ Alles in Ordnung – Hochladen ist freigegeben.\n');
