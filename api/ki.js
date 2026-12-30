// KI-Proxy zu Anthropic. Sicherheit:
//  - Modelle auf die tatsaechlich genutzten begrenzt (kein Anfragen teurer/
//    fremder Modelle ueber unseren Schluessel).
//  - max_tokens serverseitig gedeckelt (Kostenschutz gegen Missbrauch),
//    unabhaengig davon, was der Client schickt.
//  - Nur fuer angemeldete Planory-Konten: Token wird bei Supabase geprueft (_auth.js).
//  - Nur von unseren eigenen Seiten und Apps aus dem Browser aufrufbar (CORS).
//  - Grenze je Konto: 30 Anfragen pro Minute, 500 pro Tag (normale Nutzung liegt weit darunter).
//  - Nur die Felder, die Planory braucht, gehen weiter (keine kostenpflichtigen Zusatz-Werkzeuge).
import { nutzerAusToken } from './_auth.js';
// Laengere Auswertungen (z. B. KI-Vergleich zweier Angebots-Versionen) brauchen mehr als die Standardzeit.
export const config = { maxDuration: 60 };
const ALLOWED_MODELS = new Set([
  'claude-sonnet-4-6',
  'claude-haiku-4-5-20251001',
]);
const MAX_TOKENS_CAP = 4096;
const ERLAUBT = new Set(['https://planory.at', 'https://www.planory.at', 'https://bauplan-weld.vercel.app',
  'capacitor://localhost', 'ionic://localhost', 'https://localhost']);   // die letzten drei: iPhone- und Android-App
const FELDER = ['model', 'max_tokens', 'temperature', 'system', 'messages'];
const SUPA_URL = 'https://savrxykygruzyngttekl.supabase.co';
export const PRO_MINUTE = 30, PRO_TAG = 500;

// Zaehlt in der Datenbank (gilt fuer alle Server-Instanzen). Ist sie nicht erreichbar, zaehlt der Speicher
// dieser Instanz weiter – die KI faellt also nicht aus, bleibt aber gebremst.
const speicher = new Map();
export async function imLimit(userId, jetzt = Date.now()) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (key) {
    try {
      const r = await fetch(`${SUPA_URL}/rest/v1/rpc/ki_anfrage_zaehlen`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, apikey: key },
        body: JSON.stringify({ p_user: userId, p_minute: PRO_MINUTE, p_tag: PRO_TAG }) });
      if (r.ok) { const j = await r.json(); if (typeof j === 'boolean') return j; }
      else console.error('ki: Zaehler nicht verfuegbar', r.status);
    } catch (e) { console.error('ki: Zaehler nicht erreichbar', e?.message); }
  }
  if (speicher.size > 5000) speicher.clear();
  const alt = (speicher.get(userId) || []).filter(t => jetzt - t < 60000);
  if (alt.length >= PRO_MINUTE) return false;
  alt.push(jetzt); speicher.set(userId, alt); return true;
}
// Gleiche Form wie Fehler von Anthropic – die App zeigt error.message an.
const fehler = (res, code, type, message) => res.status(code).json({ error: { type, message } });

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ERLAUBT.has(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const user = await nutzerAusToken(req.headers.authorization);
  if (!user) return fehler(res, 401, 'login_required', 'Bitte neu anmelden, dann klappt die KI wieder.');
  if (!(await imLimit(user.id))) return fehler(res, 429, 'rate_limit', 'Gerade zu viele KI-Anfragen – bitte in einer Minute nochmal versuchen.');

  try {
    const body = (typeof req.body === 'string') ? JSON.parse(req.body) : (req.body || {});
    if (!ALLOWED_MODELS.has(body.model)) {
      return res.status(400).json({ error: 'model not allowed' });
    }
    // max_tokens serverseitig deckeln (Kostenschutz), egal was der Client schickt.
    body.max_tokens = Math.min(Number(body.max_tokens) || 1024, MAX_TOKENS_CAP);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(Object.fromEntries(FELDER.filter(f => body[f] !== undefined).map(f => [f, body[f]])))
    });

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
