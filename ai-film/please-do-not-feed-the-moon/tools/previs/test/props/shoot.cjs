// Render the props contact sheet headless: node test/props/shoot.cjs [panelName ...]
// Writes test/props/out/sheet.png, and out/<panel>.png for any panel named on the command line.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(__dirname, 'out');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/test/props/sheet.html`);
  await page.waitForFunction(() => window.__done === true, null, { timeout: 300000 });
  const info = await page.evaluate(() => window.__info);
  console.log('info', JSON.stringify(info));
  await page.setViewportSize({ width: 1600, height: info.H });
  await page.locator('#wrap').screenshot({ path: path.join(OUT, 'sheet.png') });
  for (const name of process.argv.slice(2)) {
    const url = await page.evaluate((n) => window.renderSingle(n, 1400, 900), name);
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close(); server.close();
  console.log('wrote', path.join(OUT, 'sheet.png'));
});
