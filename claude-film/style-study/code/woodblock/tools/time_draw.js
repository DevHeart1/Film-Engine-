// time_draw.js: init time, draw-only time per frame (median/max over 48 frames), and the close-up's first draw.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const t0 = Date.now();
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  console.log('init ms', Date.now() - t0);
  const r = await p.evaluate(() => { const ts = []; for (let i = 0; i < 48; i++) { const a = performance.now(); window.draw('wide', i / 24 * 3); document.getElementById('c').getContext('2d').getImageData(0, 0, 1, 1); ts.push(performance.now() - a); } ts.sort((a, b) => a - b); return { med: ts[24], max: ts[47] }; });
  console.log('draw ms', r);
  const c = await p.evaluate(() => { const a = performance.now(); window.draw('cu', 0); document.getElementById('c').getContext('2d').getImageData(0, 0, 1, 1); return performance.now() - a; });
  console.log('cu first draw ms (incl cache build)', c);
  await b.close();
})();
