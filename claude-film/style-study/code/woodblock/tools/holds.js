// holds.js: checks that drawings on twos hold perfectly still, and that a frame renders identically twice.
// node holds.js   (run from anywhere; needs playwright)
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const cv = document.getElementById('c'), g = cv.getContext('2d');
    const grab = t => { window.draw('wide', t); return g.getImageData(0, 0, 1920, 1080).data; };
    const regions = { woman: [440, 340, 780, 800], laundry: [1150, 545, 1950, 800], plant: [100, 560, 300, 800] };
    const diff = (a, c, [x0, y0, x1, y1]) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 1920 + x) * 4; if (a[i] !== c[i] || a[i + 1] !== c[i + 1] || a[i + 2] !== c[i + 2]) n++; } return n; };
    const out = [];
    let prev = grab(20 / 24);
    for (let f = 21; f <= 31; f++) { const cur = grab(f / 24); const row = { pair: `${f - 1}->${f}` }; for (const k in regions) row[k] = diff(prev, cur, regions[k]); out.push(row); prev = cur; }
    const a = grab(2.9), c = grab(2.9); out.push({ determinism: diff(a, c, [0, 0, 1920, 1080]) });
    return out;
  });
  console.log(r.map(o => JSON.stringify(o)).join('\n'));
  await b.close();
})();
