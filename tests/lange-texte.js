// Hilfe für den Test „Lange Texte“ (tests/mobile-e2e.mjs): füllt den Demo-Stand mit überlangen Texten und
// findet Stellen, an denen Text aus seiner Karte ragt oder Knöpfe/Felder/andere Texte überdeckt.
// Fuellt den Demo-Stand mit ueberlangen Texten und prueft alle Seiten auf Ueberlappungen (im Browser ausfuehren).
window.__langFuellen = function (kurz) {
  const W = kurz ? 'Elektro' : 'Donaudampfschifffahrtsgesellschaftskapitänswitwenrentenauszahlungsstelle';
  const L = kurz ? 'Kellerwände betoniert' : 'Sehr langer Titel mit vielen Wörtern damit die Zeile garantiert umbrechen muss ' + W;
  const h = today(), id = (() => { let n = 9970000; return () => ++n; })();
  const kat = state.budgetKat[0].name;
  state.budgetKat.push({ id: id(), name: 'Kategorie ' + W, budget: 12345, color: '#ff9f1c', _updatedAt: 1 });
  state.kosten.push({ id: id(), datum: h, beschr: L, anbieter: L, kat, betrag: 1234.56, netto: 1028.8, mwst: 20, status: 'Bezahlt', bezahltVon: '', _updatedAt: 1 });
  state.kosten.push({ id: id(), datum: h, beschr: L, anbieter: L, kat: 'Kategorie ' + W, betrag: 99.9, netto: 83.25, mwst: 20, status: 'Offen', _updatedAt: 1 });
  const gid = id(); state.gantt.push({ id: gid, name: L, start: h, end: h, status: 'Offen', _updatedAt: 1 });
  state.meilensteine.push({ id: id(), name: L, datum: h, status: 'offen', ganttId: gid, text: L, _updatedAt: 1 });
  state.aufgaben.push({ id: id(), name: L, notiz: L, person: L, status: 'Offen', prio: 'Hoch', datum: h, _updatedAt: 1 });
  state.kontakte.push({ id: id(), name: L, gewerk: L, tel: '+43 664 123456789012', mail: 'sehr.lange.adresse.ohne.ende.' + W.toLowerCase() + '@beispiel.at', notiz: L, _updatedAt: 1 });
  state.tagebuch = state.tagebuch || []; state.tagebuch.push({ id: id(), datum: h, title: L, text: L + '\n' + W, weather: 'sonnig', temp: 18, workers: [{ name: L, hours: 8 }], tags: [L], _updatedAt: 1 });
  state.notizen = state.notizen || []; state.notizen.push({ id: id(), title: L, text: L, datum: h, _updatedAt: 1 });
  state.dateien = state.dateien || []; state.dateien.push({ id: id(), name: L + '.pdf', kat: 'Bauplan', datum: h, size: 123456, type: 'application/pdf' });
  state.dokumentation = state.dokumentation || []; state.dokumentation.push({ id: id(), title: L, raum: L, typ: 'elektro', text: L, hinweis: L, datum: h, tags: [L], _updatedAt: 1 });
  state.foerderungen = state.foerderungen || []; state.foerderungen.push({ id: id(), name: L, art: 'zuschuss', betrag: 7500, status: 'bewilligt', kat: 'Kategorie ' + W, fristArt: 'nachweis', frist: h, notiz: L, _updatedAt: 1 });
  state.wartungen = state.wartungen || []; state.wartungen.push({ id: id(), name: L, desc: L, intervall: 12, einheit: 'Monate', last: h, kat: L, who: L, kosten: 100, _updatedAt: 1 });
  const hid = id(); state.helfer = state.helfer || []; state.helfer.push({ id: hid, name: L, tel: '0664 123', notiz: L, _updatedAt: 1 });
  state.helfereinsaetze = state.helfereinsaetze || []; state.helfereinsaetze.push({ id: id(), datum: h, bedarf: 3, stunden: 8, umfang: 'ganz', notiz: L, zugewiesen: [hid], _updatedAt: 1 });
  state.angebote = state.angebote || []; state.angebote.push({ id: id(), beschr: L, anbieter: L, betrag: 10000, datum: h, gueltig: h, kat, status: 'Offen', notiz: L, _updatedAt: 1 });
  state.zahlungen = state.zahlungen || []; state.zahlungen.push({ id: id(), beschr: L, anbieter: L, betrag: 5000, faellig: h, status: 'Offen', kat, notiz: L, _updatedAt: 1 });
  state.maengel = state.maengel || []; state.maengel.push({ id: id(), titel: L, beschr: L, raum: L, gewerk: L, zustaendig: L, prio: 'hoch', status: 'offen', datum: h, _updatedAt: 1 });
  state.gescannteRechnungen = state.gescannteRechnungen || []; state.gescannteRechnungen.push({ id: id(), beschr: L, anbieter: L, kat, brutto: 120, netto: 100, mwst: 20, status: 'Bezahlt', datum: h, gescannt: h, kostenId: 0 });
  state.zahlungspersonen = state.zahlungspersonen || []; state.zahlungspersonen.push({ id: id(), name: L, color: '#2563eb', _updatedAt: 1 });
  state.grundrisse = state.grundrisse || []; state.grundrisse.push({ id: id(), name: L, _updatedAt: 1 });
  state.abhaengigkeiten = state.abhaengigkeiten || []; state.abhaengigkeiten.push({ id: id(), name: L, notiz: L, status: 'offen', deps: [], _updatedAt: 1 });
  state.settings.name = L;
};
// Text-Rechteck (nur eigene Textknoten), auf sichtbare Bereiche (overflow != visible) zugeschnitten
window.__langPruefen = function (seite) {
  const root = document.getElementById('page-' + seite) || document.body, W = innerWidth, aus = [];
  if (document.documentElement.scrollWidth > W + 1) aus.push(`Seite scrollt seitwärts (${document.documentElement.scrollWidth}px)`);
  const sicht = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.opacity !== '0'; };
  const eigenText = el => { const rs = []; el.childNodes.forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); rs.push(...rg.getClientRects()); } }); return rs; };
  const vereint = rs => rs.length ? rs.reduce((a, r) => ({ l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom) }), { l: 1e9, t: 1e9, r: -1e9, b: -1e9 }) : null;
  const clip = (el, r, bis) => { for (let a = el; a && a !== bis.parentElement; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const k = a.getBoundingClientRect(); r = { l: Math.max(r.l, k.left), t: Math.max(r.t, k.top), r: Math.min(r.r, k.right), b: Math.min(r.b, k.bottom) }; } } return r; };
  const karte = el => { for (let a = el.parentElement; a && a !== root; a = a.parentElement) { const cs = getComputedStyle(a); if ((parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.boxShadow !== 'none') && /block|flex|grid|table-row|list-item/.test(cs.display) && !/^(TD|TH)$/.test(a.tagName)) return a; } return root; };
  const name = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
  const pfad = el => { const t = []; for (let a = el, i = 0; a && i < 4 && a !== root; a = a.parentElement, i++) t.unshift(name(a)); return t.join(' > ') + ' [' + getComputedStyle(el).whiteSpace + '|' + getComputedStyle(el.parentElement).display + ']'; };
  const marker = [...root.querySelectorAll('*')].filter(el => sicht(el) && [...el.childNodes].some(n => n.nodeType === 3 && /Donaudampf|Sehr langer Titel/.test(n.textContent)));
  for (const el of marker) {
    let r = vereint(eigenText(el)); if (!r) continue;
    const k = karte(el); r = clip(el, r, k); if (r.r <= r.l || r.b <= r.t) continue;
    const kr = k.getBoundingClientRect();
    if (r.r > kr.right + 2 || r.l < kr.left - 2) aus.push(`ragt aus Karte: ${pfad(el)} in ${name(k)} (${Math.round(r.r - kr.right)}px)`);
    
    for (const o of k.querySelectorAll('*')) {
      if (o === el || o.contains(el) || el.contains(o) || !sicht(o)) continue;
      const atomar = /^(BUTTON|INPUT|SELECT|TEXTAREA|IMG|svg)$/i.test(o.tagName);
      let orr = atomar ? (b => ({ l: b.left, t: b.top, r: b.right, b: b.bottom }))(o.getBoundingClientRect()) : vereint(eigenText(o));
      if (!orr) continue;
      if (o.closest('button') && !atomar) continue;   // Text im Knopf: der Knopf selbst zaehlt
      orr = clip(o, orr, k);
      // Zeile für Zeile vergleichen (das Gesamt-Rechteck mehrzeiliger Texte würde neben schwimmenden Knöpfen falsch anschlagen)
      for (const z of eigenText(el)) { let zr = clip(el, { l: z.left, t: z.top, r: z.right, b: z.bottom }, k);
        const w = Math.min(zr.r, orr.r) - Math.max(zr.l, orr.l), hh = Math.min(zr.b, orr.b) - Math.max(zr.t, orr.t);
        if (w > 3 && hh > 3) { aus.push(`überdeckt: ${pfad(el)} ↔ ${name(o)} (${Math.round(w)}×${Math.round(hh)}px)`); break; } }
    }
  }
  return [...new Set(aus)];
};
