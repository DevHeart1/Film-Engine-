// Renders the man.js pose sheet headless and writes PNGs to test/man/out/.
//   node test/man/render.cjs                 the full sheet (every pose: 3/4, profile, 75 mm head) + row crops
//   node test/man/render.cjs "mode=head"     a large head study under the hard side light
//   node test/man/render.cjs "mode=sheet&poses=REEL,FIGHT&wet=1"
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');          // tools/previs
const OUT = path.join(__dirname, 'out');
const query = process.argv[2] ? '?' + process.argv[2].replace(/^\?/, '') : '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    page.on('console', (m) => console.log('[page]', m.text()));
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    const t0 = Date.now();
    await page.goto(`http://127.0.0.1:${port}/test/man/sheet.html${query}`);
    await page.waitForFunction(() => window.__done === true || !!window.__error, null, { timeout: 20 * 60 * 1000, polling: 500 });
    const err = await page.evaluate(() => window.__error);
    if (err) throw new Error(err);
    const outputs = await page.evaluate(() => window.__outputs);
    for (const [name, url] of Object.entries(outputs)) {
      fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
      console.log('wrote', path.join(OUT, name));
    }
    console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  } finally {
    await browser.close();
    server.close();
  }
});
