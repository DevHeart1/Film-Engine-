// dbg_map.js: writes the two ink-density planks (A, B) as greyscale PNGs into out/woodblock/tests/.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  const outDir = path.resolve(__dirname, '../../../out/woodblock/tests'); fs.mkdirSync(outDir, { recursive: true });
  for (const m of ['A', 'B']) {
    const url = await p.evaluate(m => { const { MAPS, MS } = window.WB_DEBUG, [nx, ny] = MS[m], c = document.createElement('canvas'); c.width = nx; c.height = ny; const g = c.getContext('2d'), im = g.createImageData(nx, ny); const D = MAPS[m]; for (let i = 0; i < nx * ny; i++) { const v = D[i] * 255; im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v; im.data[i*4+3]=255; } g.putImageData(im,0,0); return c.toDataURL(); }, m);
    fs.writeFileSync(path.join(outDir, `map_${m}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
