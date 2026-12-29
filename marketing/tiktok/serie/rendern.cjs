// node rendern.cjs bilder <folge> <t1,t2,…|auto> <ordner>   Einzelbilder (auto = zwei je Satz)
// node rendern.cjs film <folge> <datei.mp4> [seiten=4]       ganzes Video ohne Ton. Server im Projektordner: python3 -m http.server 8765
const { chromium } = require('/opt/node22/lib/node_modules/playwright'), fs = require('fs'), { spawn } = require('child_process');
const [, , art, folge, a, b] = process.argv, URL_ = `http://127.0.0.1:${process.env.PORT || 8765}/marketing/tiktok/serie/index.html?folge=${folge}`;
(async () => { const br = await chromium.launch();
  const auf = async () => { const p = await br.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('FEHLER', folge, e.message)); p.on('console', m => m.type() === 'error' && console.log('KONSOLE', m.text().slice(0, 160))); await p.goto(URL_); await p.waitForFunction(() => window.READY, null, { timeout: 20000 }); return p; };
  try {
    if (art === 'bilder') { const p = await auf(); fs.mkdirSync(b, { recursive: true }); const ts = a === 'auto' ? await p.evaluate(() => ORD.flatMap((z, i) => { const e = ORD[i + 1]?.start ?? D.ende; return [z.start + (e - z.start) * .3, z.start + (e - z.start) * .85]; })) : a.split(',').map(Number);
      let i = 0; for (const t of ts) { await p.evaluate(t => render(t), t); await p.screenshot({ path: `${b}/${folge}_${String(i++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 }); } }
    else { const n = +(b || 4), S = await Promise.all(Array.from({ length: n }, auf)), N = Math.floor(await S[0].evaluate(() => DAUER) * 30), puffer = new Map(); let raus = 0, naechst = 0;
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-movflags', '+faststart', a], { stdio: ['pipe', 'inherit', 'inherit'] });
      const fertig = new Promise(r => ff.on('close', r)); const schieb = async () => { while (puffer.has(raus)) { const x = puffer.get(raus); puffer.delete(raus++); if (!ff.stdin.write(x)) await new Promise(r => ff.stdin.once('drain', r)); } };
      let kette = Promise.resolve(); await Promise.all(S.map(async p => { while (naechst < N) { const k = naechst++; await p.evaluate(t => render(t), k / 30); puffer.set(k, await p.screenshot({ type: 'jpeg', quality: 94 })); kette = kette.then(schieb); } })); await kette; ff.stdin.end(); await fertig; console.log(folge, N, 'Bilder'); }
  } finally { await br.close(); } })();
