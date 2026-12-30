// ═════════════════════════════════════════════════
// PLANORY – Schutz der KI-Schnittstelle (api/ki.js) und des Erinnerungs-Dienstes (api/push-cron.js)
// ═════════════════════════════════════════════════
// Ohne Netz: Supabase und Anthropic werden nachgebaut.  Ausfuehren:  node tests/ki-api.mjs
process.env.SUPABASE_SERVICE_ROLE_KEY = 'svc-test'; process.env.ANTHROPIC_API_KEY = 'ki-test';
const UA = '11111111-1111-4111-8111-111111111111'; let ki = [], db = 'ok', zaehler = 0;
globalThis.fetch = async (url, o = {}) => { url = String(url); const h = Object.fromEntries(Object.entries(o.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  if (url.endsWith('/auth/v1/user')) return h.authorization === 'Bearer echt' ? new Response(JSON.stringify({ id: UA })) : new Response('{}', { status: 401 });
  if (url.includes('/rpc/ki_anfrage_zaehlen')) { if (db === 'weg') throw new Error('kein Netz'); const b = JSON.parse(o.body); if (b.p_user !== UA || h.apikey !== 'svc-test') return new Response('{}', { status: 400 }); return new Response(JSON.stringify(++zaehler <= b.p_minute)); }
  if (url.includes('api.anthropic.com')) { ki.push(JSON.parse(o.body)); return new Response(JSON.stringify({ content: [{ text: 'ok' }] })); }
  throw new Error('unerwartet: ' + url); };
const { default: kiHandler, PRO_MINUTE } = await import('../api/ki.js');
const ruf = async (handler, { token, origin = 'https://planory.at', body, method = 'POST', headers = {} } = {}) => { const r = { code: 0, h: {}, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, status(c) { this.code = c; return this; }, json(j) { this.j = j; return this; }, end() { return this; } };
  await handler({ method, headers: { origin, ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers }, body }, r); return r; };
let ok = 0, fehl = 0; const pruef = (n, b, x = '') => { b ? ok++ : fehl++; console.log((b ? '✅ ' : '❌ ') + n, b ? '' : x); };
const B = { model: 'claude-sonnet-4-6', max_tokens: 99999, temperature: 0, system: 's', messages: [{ role: 'user', content: 'x' }], tools: [{ type: 'web_search_20260209' }] };
let r = await ruf(kiHandler, { body: B }); pruef('ohne Anmeldung abgelehnt', r.code === 401 && !ki.length, r.code); pruef('Fehlertext in der Form, die die App anzeigt', /neu anmelden/.test(r.j?.error?.message || ''));
r = await ruf(kiHandler, { token: 'gefaelscht', body: B }); pruef('gefälschtes Token abgelehnt', r.code === 401 && !ki.length, r.code);
r = await ruf(kiHandler, { token: 'echt', body: B }); pruef('angemeldet klappt', r.code === 200 && r.j.content[0].text === 'ok', r.code);
pruef('Länge gedeckelt, nur erlaubte Felder weitergegeben', ki[0].max_tokens === 4096 && !('tools' in ki[0]) && ki[0].system === 's' && ki[0].temperature === 0, JSON.stringify(ki[0]));
for (const o of ['https://planory.at', 'https://www.planory.at', 'capacitor://localhost', 'https://localhost']) { r = await ruf(kiHandler, { method: 'OPTIONS', origin: o }); pruef('erlaubt: ' + o, r.code === 200 && r.h['access-control-allow-origin'] === o); }
r = await ruf(kiHandler, { method: 'OPTIONS', origin: 'https://boese.example' }); pruef('fremde Seite nicht erlaubt', !r.h['access-control-allow-origin']);
r = await ruf(kiHandler, { token: 'echt', body: { ...B, model: 'claude-opus-4-8' } }); pruef('fremdes Modell abgelehnt', r.code === 400);
zaehler = PRO_MINUTE; const vor = ki.length; r = await ruf(kiHandler, { token: 'echt', body: B }); pruef('zu viele Anfragen gebremst', r.code === 429 && ki.length === vor, r.code);
db = 'weg'; let gut = 0, zu = 0; for (let i = 0; i < PRO_MINUTE + 5; i++) (await ruf(kiHandler, { token: 'echt', body: B })).code === 200 ? gut++ : zu++; pruef('Datenbank weg: KI läuft weiter, bleibt aber gebremst', gut === PRO_MINUTE && zu === 5, gut + '/' + zu);
const { default: cron } = await import('../api/push-cron.js'); delete process.env.CRON_SECRET;
r = await ruf(cron, { method: 'GET' }); pruef('Erinnerungen: ohne Secret am Server abgelehnt', r.code === 500, r.code);
process.env.CRON_SECRET = 'geheim'; r = await ruf(cron, { method: 'GET' }); pruef('Erinnerungen: ohne Schlüssel abgelehnt', r.code === 401, r.code);
r = await ruf(cron, { method: 'GET', headers: { authorization: 'Bearer falsch' } }); pruef('Erinnerungen: falscher Schlüssel abgelehnt', r.code === 401, r.code);
r = await ruf(cron, { method: 'GET', headers: { authorization: 'Bearer geheim' } }); pruef('Erinnerungen: richtiger Schlüssel kommt durch', r.code === 500 && /VAPID/.test(r.j.error), JSON.stringify(r.j));
console.log(`${ok} bestanden, ${fehl} fehlgeschlagen`); process.exit(fehl ? 1 : 0);
