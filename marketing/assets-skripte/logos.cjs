// Rendert Logo-PNGs (transparent) aus logo.svg + Wortmarke mit Hausschrift Archivo
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), Z = path.join(ROOT, 'marketing/Marketing_Assets/1_Branding');
const svg = fs.readFileSync(path.join(ROOT, 'logo.svg'), 'utf8');
const font = fs.readFileSync(path.join(ROOT, 'site/fonts/archivo.woff2')).toString('base64');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  const ff = `@font-face{font-family:A;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900;font-stretch:62% 125%}`;
  // 1) Icon transparent 2048
  await p.setViewportSize({ width: 2048, height: 2048 });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{width:2048px;height:2048px;display:block}</style>${svg}`);
  await p.screenshot({ path: path.join(Z, 'Planory_Logo_2048_transparent.png'), omitBackground: true });
  // 2) Wortmarke hell/dunkel (transparent)
  for (const [name, farbe] of [['dunkel', '#16191f'], ['hell', '#ffffff']]) {
    await p.setViewportSize({ width: 2400, height: 640 });
    await p.setContent(`<style>${ff}html,body{margin:0;background:transparent}.w{display:flex;align-items:center;gap:110px;padding:80px 90px;width:max-content}
      .w svg{width:480px;height:480px}.w span{font-family:A;font-weight:800;font-size:330px;letter-spacing:-6px;color:${farbe};line-height:1}</style><div class="w">${svg}<span>Planory</span></div>`);
    await p.evaluate(() => document.fonts.ready);
    const el = await p.$('.w');
    await el.screenshot({ path: path.join(Z, `Planory_Wortmarke_${name}_transparent.png`), omitBackground: true });
  }
  await b.close();
})();
