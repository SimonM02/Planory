// Meldet alle Adressen aus sitemap.xml an IndexNow (Bing, Yandex, Seznam, Naver …),
// damit neue/geänderte Seiten schnell aufgenommen werden. Nach dem Live-Stellen einmal ausführen:
//   node site-quelle/indexnow.mjs
// Schlüssel: Datei /fa0cb2341685e9fdec1cb61c0dbebff9.txt im Hauptordner (muss auf planory.at erreichbar sein).
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const KEY = 'fa0cb2341685e9fdec1cb61c0dbebff9';
const urls = [...readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'planory.at', key: KEY, keyLocation: `https://planory.at/${KEY}.txt`, urlList: urls })
});
console.log('IndexNow:', r.status, r.statusText, '–', urls.length, 'Adressen');
if (r.status >= 300) { console.log(await r.text()); process.exit(1); }
