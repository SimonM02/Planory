// Dezente Soundeffekte für „Planory erklärt: Budget“ (Motion, marketing/motion/budget.html) – gleiche Art wie serie/sound.cjs:
// weiches Wusch bei Szenenwechseln, leises Klicken bei den Hinweis-Kärtchen. Die Musik („Close Up“) trägt das Video.
// node marketing/motion/sound.cjs ton.wav   (Zeiten passend zu budget.html: Titelbild 2,4 s, danach t)
// WERBUNG=1 → Ton zur Werbe-Fassung (budget.html?werbung=1, 16 s, ohne Titelbild)
const WERBUNG = process.env.WERBUNG === '1', DUR = WERBUNG ? 16 : 19, COVER = WERBUNG ? -.6 : 2.4;
const M = require('../reel/sfx.cjs')(DUR, 2402);
const sanft = (T, g = 0.1, auf = true) => M.whoosh(T, 0.45, { f0: auf ? 220 : 900, f1: auf ? 900 : 220, peak: 0.5, q: 0.7, gain: g, rev: 0.25 });
const klick = T => M.tick(T, { f: 1000, gain: 0.05, rev: 0.08 });
const t = x => x + COVER;
// Titelbild herein und hinaus
if (!WERBUNG) M.whoosh(0, 0.6, { f0: 180, f1: 700, peak: 0.6, q: 0.7, gain: 0.1, rev: 0.3 });
if (!WERBUNG) M.whoosh(COVER - 0.3, 0.5, { f0: 300, f1: 1000, f2: 400, peak: 0.5, q: 0.7, gain: 0.08, rev: 0.3 });
sanft(t(3.0), 0.08);            // Schlagzeile wird zum Titel, ① kommt
sanft(t(4.8), 0.06);            // ② Balken
sanft(t(8.1), 0.1);             // ③ Handy gleitet herein
klick(t(9.0)); klick(t(9.5));   // Hinweis-Kärtchen
sanft(t(12.2), 0.1);            // Schluss
M.write(process.argv[2] || 'ton.wav');
