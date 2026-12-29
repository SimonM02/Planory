// Echte App-Bilder zur Serie „Bau-Beichte“: nimmt das erfundene Projekt aus marketing/assets-skripte/screenshots.mjs und passt es je Folge an.
// node marketing/tiktok/serie/screens.mjs [folge …]  → marketing/tiktok/serie/screens/<name>.png (390 × 844, 2-fach). Ändert keinen App-Code.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, '../../..'), A = path.join(ROOT, 'marketing/assets-skripte');
const ziel = path.join(here, 'screens'); mkdirSync(ziel, { recursive: true });
const org = readFileSync(path.join(A, 'screenshots.mjs'), 'utf8'), kopf = org.slice(0, org.indexOf("await bild('01_Dashboard'")).replace('deviceScaleFactor: 3', 'deviceScaleFactor: 2');
const plan = readFileSync(path.join(ROOT, 'site-quelle/screens.mjs'), 'utf8'); const pv = plan.indexOf('const wand = ('), pb = plan.indexOf("const bild = 'data:image/svg+xml");
const grundriss = plan.slice(pv, plan.indexOf('\n', pb));
const eigen = readFileSync(path.join(here, 'screens-folgen.mjs'), 'utf8').replace('/*GRUNDRISS*/', grundriss);
const tmp = path.join(A, '.tiktok-screens.mjs'); writeFileSync(tmp, kopf + '\nconst NUR = process.argv.slice(3);\n' + eigen + '\nawait browser.close();\n');
const r = spawnSync('node', [tmp, ziel, ...process.argv.slice(2)], { stdio: 'inherit' }); rmSync(tmp); process.exit(r.status);
