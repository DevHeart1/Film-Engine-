#!/usr/bin/env node
// Please Do Not Feed the Moon: headless render of the three.js previs.
//
//   node render.js video  --from 0 --to 88 --fps 24 --w 1280 --h 720 --workers 3 --out ../../out/previs/picture.mp4
//   node render.js stills --times 1.5,7.4,22 --w 1280 --h 720 --out ../../out/previs/stills/
//   node render.js bench  --w 1280 --h 720 --frames 24 [--workers 1]
//
// Common options: --page index.html (any page under tools/previs, e.g. test/render/dummy.html; may carry
// its own ?query), --log FILE, --lenient (console.error is logged but not fatal), --load-timeout 900,
// --frame-timeout 180 (seconds). Video only: --chunk 240 (frames per chunk), --crf 16, --jpeg 0.93,
// --resume (reuse finished chunks), --keep-chunks.
//
// The page contract: index.html?w=W&h=H sets window.previsReady (a Promise, resolved when the scene is
// built), window.renderFrame(t) (renders film time t seconds synchronously into <canvas id="c">,
// WebGL, preserveDrawingBuffer true) and window.previsInfo = { duration, fps }.
// The page is served over http by a tiny static server rooted at this folder (ES modules + import map).
// WebGL runs on SwiftShader (no GPU). Any page error, crash or (unless --lenient) console error fails the
// run with a non-zero exit.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.dirname(fileURLToPath(import.meta.url)); // tools/previs: the http root
const PROD = path.resolve(ROOT, '..', '..');
const GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// ---------------------------------------------------------------- arguments
function parseArgs(argv) {
  const mode = argv[0] && !argv[0].startsWith('--') ? argv[0] : null;
  const o = {};
  for (let i = mode ? 1 : 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`unexpected argument "${a}"`);
    const eq = a.indexOf('=');
    if (eq > 0) { o[a.slice(2, eq)] = a.slice(eq + 1); continue; }
    const nx = argv[i + 1];
    if (nx === undefined || nx.startsWith('--')) o[a.slice(2)] = true;
    else { o[a.slice(2)] = nx; i++; }
  }
  return { mode, o };
}
const num = (v, d) => (v === undefined || v === true ? d : Number(v));
const int = (v, d) => Math.round(num(v, d));
function need(cond, msg) { if (!cond) throw new Error(msg); }

// ---------------------------------------------------------------- logging
let logStream = null;
const T_START = Date.now();
const hms = (s) => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}h${String(m).padStart(2, '0')}m${String(x).padStart(2, '0')}s` : `${m}m${String(x).padStart(2, '0')}s`;
};
function log(...a) {
  const line = `[${new Date().toTimeString().slice(0, 8)} +${hms((Date.now() - T_START) / 1000)}] ${a.join(' ')}`;
  console.log(line);
  if (logStream) logStream.write(line + '\n');
}
function openLog(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  logStream = fs.createWriteStream(file, { flags: 'a' });
  logStream.write(`\n===== ${new Date().toISOString()} node render.js ${process.argv.slice(2).join(' ')}\n`);
  log(`log: ${file}`);
}

// ---------------------------------------------------------------- failure handling
// One fatal error stops everything: every awaited page/ffmpeg operation races against `aborted`.
let fatalErr = null;
let rejectAbort;
const aborted = new Promise((_, rej) => { rejectAbort = rej; });
aborted.catch(() => {});
function fatal(msg) {
  if (fatalErr) return;
  fatalErr = msg instanceof Error ? msg : new Error(msg);
  log(`FATAL: ${fatalErr.message}`);
  rejectAbort(fatalErr);
}
function guard(p, ms, what) {
  let to;
  const tp = new Promise((_, rej) => { to = setTimeout(() => rej(new Error(`timed out after ${ms / 1000} s: ${what}`)), ms); });
  return Promise.race([p, tp, aborted]).finally(() => clearTimeout(to));
}
const live = { browsers: new Set(), procs: new Set(), server: null };
let shuttingDown = false;
async function cleanup() {
  shuttingDown = true;
  for (const p of live.procs) { try { p.kill('SIGKILL'); } catch {} }
  await Promise.all([...live.browsers].map((b) => b.close().catch(() => {})));
  if (live.server) live.server.close();
}
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => { log(`${sig}: stopping`); await cleanup(); process.exit(130); });
}

// ---------------------------------------------------------------- static server
const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.map': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.glsl': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream', '.exr': 'application/octet-stream',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.wasm': 'application/wasm',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.mp4': 'video/mp4',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
};
function startServer(root) {
  const srv = http.createServer(async (req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (rel === '/favicon.ico') { res.writeHead(204).end(); return; }
    let file = path.join(root, rel); // join normalises '..'
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    try {
      let st = await fsp.stat(file);
      if (st.isDirectory()) { file = path.join(file, 'index.html'); st = await fsp.stat(file); }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': st.size, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*',
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch {
      log(`[http] 404 ${rel}`);
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
    }
  });
  return new Promise((resolve, reject) => {
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => { live.server = srv; resolve(srv.address().port); });
  });
}
function pageUrl(port, page, W, H) {
  const p = String(page).replace(/^\/+/, '');
  return `http://127.0.0.1:${port}/${p}${p.includes('?') ? '&' : '?'}w=${W}&h=${H}`;
}

// ---------------------------------------------------------------- one browser = one worker
async function launchWorker(id, ctx) {
  const tag = `w${id}`;
  const t0 = Date.now();
  const browser = await chromium.launch({ args: GL_ARGS });
  live.browsers.add(browser);
  let closing = false;
  browser.on('disconnected', () => { live.browsers.delete(browser); if (!closing && !shuttingDown) fatal(`${tag}: browser disconnected`); });
  const page = await browser.newPage({ viewport: { width: ctx.W, height: ctx.H }, deviceScaleFactor: 1 });
  let chatter = 0;
  page.on('console', (m) => {
    const type = m.type();
    const loc = m.location();
    const where = loc && loc.url ? ` (${loc.url.replace(/^http:\/\/127\.0\.0\.1:\d+/, '')}:${loc.lineNumber})` : '';
    if (type === 'error') {
      log(`[${tag} console.error] ${m.text()}${where}`);
      if (!ctx.lenient) fatal(`${tag}: console error on the page: ${m.text()}`);
    } else if (chatter < 200) {
      chatter++;
      log(`[${tag} console.${type}] ${m.text()}`);
      if (chatter === 200) log(`[${tag}] further console messages from this page are not logged`);
    }
  });
  page.on('pageerror', (e) => { log(`[${tag} pageerror] ${e.stack || e.message}`); fatal(`${tag}: page error: ${e.message}`); });
  page.on('crash', () => fatal(`${tag}: the page crashed (out of memory?)`));
  page.on('requestfailed', (r) => log(`[${tag} requestfailed] ${r.url()} ${r.failure() ? r.failure().errorText : ''}`));
  page.on('response', (r) => { if (r.status() >= 400) log(`[${tag} http ${r.status()}] ${r.url()}`); });

  await guard(page.goto(ctx.url, { waitUntil: 'load', timeout: 0 }), ctx.loadTimeout, `${tag} loading ${ctx.url}`);
  await guard(page.waitForFunction(() => window.previsReady !== undefined && typeof window.renderFrame === 'function',
    null, { timeout: 0, polling: 100 }), ctx.loadTimeout, `${tag} waiting for window.previsReady / renderFrame`);
  await guard(page.evaluate(() => Promise.resolve(window.previsReady).then(() => null)), ctx.loadTimeout, `${tag} awaiting previsReady`);
  const info = await guard(page.evaluate(() => {
    const c = document.getElementById('c');
    const r = { canvas: !!c, cw: c ? c.width : 0, ch: c ? c.height : 0, previsInfo: window.previsInfo || null, gl: '', pdb: null };
    try { // the context already exists: getContext returns it (never creates one before the scene's own)
      const gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        r.gl = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        r.pdb = gl.getContextAttributes().preserveDrawingBuffer;
      }
    } catch (e) { r.gl = `? ${e.message}`; }
    return r;
  }), 60000, `${tag} reading previsInfo`);
  need(info.canvas, `${tag}: the page has no <canvas id="c">`);
  log(`${tag}: ready in ${((Date.now() - t0) / 1000).toFixed(1)} s · canvas ${info.cw}x${info.ch} · ${info.gl || 'no WebGL context found'}` +
    ` · previsInfo ${JSON.stringify(info.previsInfo)}${info.pdb === false ? ' · WARNING preserveDrawingBuffer is false' : ''}`);
  if (info.cw !== ctx.W || info.ch !== ctx.H) log(`${tag}: WARNING canvas is ${info.cw}x${info.ch}, not ${ctx.W}x${ctx.H}; video frames are scaled`);
  return {
    id, tag, page, info,
    async close() { closing = true; await browser.close().catch(() => {}); live.browsers.delete(browser); },
  };
}

// Render film time t and read the canvas back (same task, so the drawing buffer is current).
async function grab(wk, t, type, quality, ctx) {
  const r = await guard(wk.page.evaluate(async ([t, type, quality]) => {
    const a = performance.now();
    const ret = window.renderFrame(t);
    if (ret && typeof ret.then === 'function') await ret;
    const b = performance.now();
    const url = document.getElementById('c').toDataURL(type, quality);
    return { url, render: b - a, capture: performance.now() - b };
  }, [t, type, quality]), ctx.frameTimeout, `${wk.tag} rendering t=${t.toFixed(4)}`);
  const comma = r.url.indexOf(',');
  if (!r.url.startsWith(`data:${type}`) || comma < 0 || r.url.length < comma + 100) throw new Error(`${wk.tag}: canvas capture failed at t=${t} (${r.url.slice(0, 40)})`);
  return { buf: Buffer.from(r.url.slice(comma + 1), 'base64'), render: r.render, capture: r.capture };
}

// ---------------------------------------------------------------- ffmpeg helpers
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${(r.stderr || '').trim()}`);
  return r.stdout;
}
function countFrames(file) {
  const out = run('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]);
  return parseInt(out.trim(), 10);
}
function probeDuration(file) {
  return parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());
}
function startEncoder(file, { fps, W, H, crf }) {
  const args = ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    // canvas JPEGs are full-range BT.601 YCbCr: convert to limited-range BT.709 and tag it
    '-vf', `scale=${W}:${H}:flags=bicubic:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p`,
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-threads', '2', '-r', String(fps), '-an', '-f', 'mp4', file];
  const p = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  live.procs.add(p);
  let err = '';
  let ended = false;
  p.stderr.on('data', (d) => { err = (err + d).slice(-20000); });
  const done = new Promise((res) => p.on('close', (code, sig) => { live.procs.delete(p); res({ code, sig }); }));
  p.on('error', (e) => fatal(`ffmpeg could not start: ${e.message}`));
  p.stdin.on('error', (e) => { if (!shuttingDown) fatal(`ffmpeg stdin (${path.basename(file)}): ${e.message} ${err.trim()}`); });
  done.then(({ code, sig }) => { if (!ended && !shuttingDown) fatal(`ffmpeg stopped early (${code ?? sig}) on ${path.basename(file)}: ${err.trim()}`); });
  return {
    async write(buf) { if (!p.stdin.write(buf)) await guard(once(p.stdin, 'drain'), 120000, 'ffmpeg accepting frames'); },
    async end() {
      ended = true;
      p.stdin.end();
      const { code, sig } = await guard(done, 600000, 'ffmpeg finishing a chunk');
      if (code !== 0) throw new Error(`ffmpeg exited ${code ?? sig} on ${path.basename(file)}: ${err.trim()}`);
    },
  };
}

// ---------------------------------------------------------------- common context
async function makeContext(o, defaultWorkers) {
  const W = int(o.w, 1280), H = int(o.h, 720);
  need(W > 0 && H > 0 && W % 2 === 0 && H % 2 === 0, '--w and --h must be positive even numbers');
  const page = o.page && o.page !== true ? String(o.page) : 'index.html';
  const pageFile = path.join(ROOT, page.split('?')[0]);
  need(fs.existsSync(pageFile), `page not found: ${pageFile}`);
  const port = await startServer(ROOT);
  const ctx = {
    W, H, page, port, url: pageUrl(port, page, W, H),
    workers: Math.max(1, int(o.workers, defaultWorkers)),
    lenient: !!o.lenient,
    loadTimeout: num(o['load-timeout'], 900) * 1000,
    frameTimeout: num(o['frame-timeout'], 180) * 1000,
  };
  log(`serving ${ROOT} · page ${ctx.url} · ${ctx.W}x${ctx.H} · workers ${ctx.workers}`);
  return ctx;
}
function loadCuts() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'cuts.json'), 'utf8')); } catch { return []; }
}
const cutAt = (cuts, t) => cuts.find((c) => t >= c.t0 && t < c.t1) || null;

// ---------------------------------------------------------------- video
async function cmdVideo(o) {
  const fps = num(o.fps, 24), from = num(o.from, 0), to = num(o.to, 88);
  const f0 = Math.round(from * fps), f1 = Math.round(to * fps), N = f1 - f0;
  need(N > 0, '--to must be after --from');
  if (Math.abs((to - from) * fps - N) > 1e-6) log(`WARNING (to-from)*fps = ${((to - from) * fps).toFixed(3)} is not whole; rendering ${N} frames`);
  const out = path.resolve(o.out && o.out !== true ? String(o.out) : path.join(PROD, 'out/previs/picture.mp4'));
  const base = out.replace(/\.mp4$/i, '');
  openLog(path.resolve(o.log && o.log !== true ? String(o.log) : `${base}.log`));
  const ctx = await makeContext(o, 3);
  const crf = num(o.crf, 16), quality = num(o.jpeg, 0.93);
  const chunkLen = Math.max(1, int(o.chunk, Math.min(240, Math.ceil(N / ctx.workers))));
  const chunkDir = `${base}.chunks`;
  if (!o.resume) fs.rmSync(chunkDir, { recursive: true, force: true });
  fs.mkdirSync(chunkDir, { recursive: true });

  const chunks = [];
  for (let a = 0; a < N; a += chunkLen) {
    const b = Math.min(N, a + chunkLen);
    chunks.push({ a, b, file: path.join(chunkDir, `chunk_${String(f0 + a).padStart(5, '0')}_${String(f0 + b).padStart(5, '0')}.mp4`) });
  }
  const prog = { done: 0, fresh: 0, t0: null, lastLog: 0, sumR: 0, sumC: 0 };
  const queue = [];
  for (const c of chunks) {
    if (o.resume && fs.existsSync(c.file)) {
      try { if (countFrames(c.file) === c.b - c.a) { prog.done += c.b - c.a; log(`resume: keeping ${path.basename(c.file)}`); continue; } } catch {}
    }
    queue.push(c);
  }
  log(`video: frames ${f0}..${f1 - 1} (${N} frames, t ${from}..${to} s at ${fps} fps) · ${chunks.length} chunks of <= ${chunkLen} · ${queue.length} to render · CRF ${crf} · JPEG ${quality}`);

  const report = (force) => {
    if (!force && prog.done - prog.lastLog < 50) return;
    prog.lastLog = prog.done;
    const el = prog.t0 ? (Date.now() - prog.t0) / 1000 : 0;
    const rate = el > 0 ? prog.fresh / el : 0;
    const eta = rate > 0 ? (N - prog.done) / rate : 0;
    const per = prog.fresh ? ` · per frame ${Math.round(prog.sumR / prog.fresh)} ms render + ${Math.round(prog.sumC / prog.fresh)} ms capture` : '';
    log(`frames ${prog.done}/${N} (${(100 * prog.done / N).toFixed(1)}%) · ${rate.toFixed(2)} fps${per} · elapsed ${hms(el)} · ETA ${hms(eta)}`);
  };

  const renderChunk = async (wk, c) => {
    const part = `${c.file}.part`;
    const enc = startEncoder(part, { fps, W: ctx.W, H: ctx.H, crf });
    log(`${wk.tag}: chunk frames ${f0 + c.a}..${f0 + c.b - 1}`);
    for (let f = c.a; f < c.b; f++) {
      if (fatalErr) throw fatalErr;
      const t = (f0 + f) / fps;
      const g = await grab(wk, t, 'image/jpeg', quality, ctx);
      await enc.write(g.buf);
      prog.done++; prog.fresh++; prog.sumR += g.render; prog.sumC += g.capture;
      report(false);
    }
    await enc.end();
    const n = countFrames(part);
    if (n !== c.b - c.a) throw new Error(`chunk ${path.basename(c.file)} has ${n} frames, expected ${c.b - c.a}`);
    fs.renameSync(part, c.file);
  };
  const worker = async (id) => {
    let wk = null;
    try {
      while (!fatalErr && queue.length) {
        if (!wk) { wk = await launchWorker(id, ctx); if (prog.t0 === null) prog.t0 = Date.now(); }
        const c = queue.shift();
        if (!c) break;
        await renderChunk(wk, c);
      }
    } catch (e) { fatal(e); } finally { if (wk) await wk.close(); }
  };
  const nw = Math.min(ctx.workers, Math.max(1, queue.length));
  await Promise.all(Array.from({ length: nw }, (_, i) => worker(i + 1)));
  if (fatalErr) throw fatalErr;
  report(true);

  // lossless join, then check the count
  const list = path.join(chunkDir, 'list.txt');
  fs.writeFileSync(list, chunks.map((c) => `file '${c.file.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
  const part = `${out}.part`;
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', part]);
  const n = countFrames(part);
  const dur = probeDuration(part);
  if (n !== N) throw new Error(`joined picture has ${n} frames, expected ${N}`);
  fs.renameSync(part, out);
  if (!o['keep-chunks']) fs.rmSync(chunkDir, { recursive: true, force: true });
  log(`DONE ${out} · ${n} frames · ${dur.toFixed(3)} s · ${(fs.statSync(out).size / 1048576).toFixed(1)} MiB · ${(prog.fresh / ((Date.now() - (prog.t0 || Date.now())) / 1000 || 1)).toFixed(2)} fps overall`);
}

// ---------------------------------------------------------------- stills
const SHEET_PY = String.raw`
import sys, json, math
from PIL import Image, ImageDraw, ImageFont
spec = json.loads(sys.argv[1])
items, cols, tw = spec['items'], spec['cols'], spec['thumbW']
f1 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
f2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
ims = [Image.open(it['file']).convert('RGB') for it in items]
th = round(tw * ims[0].height / ims[0].width)
pad, lab = 10, 44
rows = math.ceil(len(ims) / cols)
sheet = Image.new('RGB', (pad + cols * (tw + pad), pad + rows * (th + lab + pad)), (14, 14, 14))
d = ImageDraw.Draw(sheet)
def fit(text, font, w):
    while text and d.textlength(text, font=font) > w:
        text = text[:-2] + '…'
    return text
for i, (im, it) in enumerate(zip(ims, items)):
    r, c = divmod(i, cols)
    x, y = pad + c * (tw + pad), pad + r * (th + lab + pad)
    sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
    d.text((x + tw / 2, y + th + 6), fit(it['label'], f1, tw), font=f1, fill=(236, 236, 236), anchor='mt')
    if it.get('sub'):
        d.text((x + tw / 2, y + th + 26), fit(it['sub'], f2, tw), font=f2, fill=(150, 150, 150), anchor='mt')
sheet.save(spec['out'], quality=90)
print(spec['out'], sheet.size)
`;
const stillName = (t) => `t_${t.toFixed(2).padStart(6, '0')}.png`;
const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

async function cmdStills(o) {
  need(o.times && o.times !== true, '--times 1.5,7.4,22 is required');
  const times = String(o.times).split(',').map((s) => s.trim()).filter(Boolean).map(Number);
  need(times.every((t) => Number.isFinite(t) && t >= 0), `bad --times ${o.times}`);
  const outDir = path.resolve(o.out && o.out !== true ? String(o.out) : path.join(PROD, 'out/previs/stills'));
  fs.mkdirSync(outDir, { recursive: true });
  openLog(path.resolve(o.log && o.log !== true ? String(o.log) : path.join(outDir, 'stills.log')));
  const ctx = await makeContext(o, 1);
  const fps = num(o.fps, 24);
  const nw = Math.min(ctx.workers, times.length);
  const per = Math.ceil(times.length / nw);
  const groups = Array.from({ length: nw }, (_, i) => times.slice(i * per, (i + 1) * per)).filter((g) => g.length);
  const worker = async (id, group) => {
    let wk = null;
    try {
      wk = await launchWorker(id, ctx);
      for (const t of group) {
        const g = await grab(wk, t, 'image/png', undefined, ctx);
        const file = path.join(outDir, stillName(t));
        fs.writeFileSync(file, g.buf);
        log(`${wk.tag}: ${path.basename(file)} · ${Math.round(g.render + g.capture)} ms`);
      }
    } catch (e) { fatal(e); } finally { if (wk) await wk.close(); }
  };
  await Promise.all(groups.map((g, i) => worker(i + 1, g)));
  if (fatalErr) throw fatalErr;

  const cuts = loadCuts();
  const items = times.map((t) => {
    const c = cutAt(cuts, t);
    return {
      file: path.join(outDir, stillName(t)),
      label: `${t.toFixed(2)} s · ${clock(t)} · frame ${Math.floor(t * fps + 1e-6)}`,
      sub: c ? `SHOT ${c.shot} · ${c.frame}${c.lens && c.lens !== '—' ? ' · ' + c.lens : ''}` : '',
    };
  });
  const cols = Math.max(1, int(o.cols, Math.min(4, items.length)));
  const sheet = path.join(outDir, 'sheet.jpg');
  const thumbW = int(o['thumb-w'], cols <= 2 ? 640 : 400);
  const r = spawnSync('python3', ['-c', SHEET_PY, JSON.stringify({ items, cols, thumbW, out: sheet })], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`contact sheet failed: ${r.stderr}`);
  log(`DONE ${times.length} stills + ${sheet}`);
}

// ---------------------------------------------------------------- bench
async function cmdBench(o) {
  const n = Math.max(1, int(o.frames, 24));
  const fps = num(o.fps, 24), from = num(o.from, 0), to = num(o.to, 88);
  const f0 = Math.round(from * fps), N = Math.round(to * fps) - f0;
  const times = Array.from({ length: n }, (_, i) => (f0 + Math.floor(((i + 0.5) / n) * N)) / fps);
  if (o.log && o.log !== true) openLog(path.resolve(String(o.log)));
  const ctx = await makeContext(o, 1);
  const quality = num(o.jpeg, 0.93);
  const nw = Math.min(ctx.workers, n);
  // interleave so every worker samples the whole film
  const groups = Array.from({ length: nw }, (_, i) => times.filter((_, j) => j % nw === i));
  const t0 = Date.now();
  const wks = await Promise.all(groups.map((_, i) => launchWorker(i + 1, ctx).catch((e) => { fatal(e); throw e; })));
  const loadS = (Date.now() - t0) / 1000;
  // warm-up (shader compiles) on each worker, not counted
  const warm = await Promise.all(wks.map(async (wk, i) => {
    const a = Date.now(); await grab(wk, groups[i][0], 'image/jpeg', quality, ctx); return (Date.now() - a) / 1000;
  }));
  const rows = [];
  const w0 = Date.now();
  await Promise.all(wks.map(async (wk, i) => {
    for (const t of groups[i]) {
      const a = Date.now();
      const g = await grab(wk, t, 'image/jpeg', quality, ctx);
      rows.push({ t, w: wk.tag, total: (Date.now() - a) / 1000, render: g.render / 1000, capture: g.capture / 1000, kb: g.buf.length / 1024 });
    }
  }));
  const wall = (Date.now() - w0) / 1000;
  await Promise.all(wks.map((wk) => wk.close()));
  if (fatalErr) throw fatalErr;
  rows.sort((a, b) => a.t - b.t);
  const cuts = loadCuts();
  console.log('\n     t (s)  shot  worker   render   capture    total    JPEG');
  for (const r of rows) {
    const c = cutAt(cuts, r.t);
    console.log(`${r.t.toFixed(3).padStart(10)}  ${(c ? c.shot : '--').padEnd(4)}  ${r.w.padEnd(6)} ${r.render.toFixed(3).padStart(7)} s ${r.capture.toFixed(3).padStart(7)} s ${r.total.toFixed(3).padStart(7)} s ${Math.round(r.kb).toString().padStart(5)} KB`);
  }
  const tot = rows.map((r) => r.total).sort((a, b) => a - b);
  const mean = tot.reduce((s, x) => s + x, 0) / tot.length;
  const spf = wall / rows.length; // wall-clock seconds per frame with nw workers in parallel
  const full = N * spf;
  const lines = [
    `bench ${ctx.W}x${ctx.H}, page ${ctx.page}, ${rows.length} frames over ${from}..${to} s, ${nw} worker(s)`,
    `  load (scene build): ${loadS.toFixed(1)} s · first frame (warm-up): ${warm.map((x) => x.toFixed(2)).join(', ')} s`,
    `  per frame (one worker): mean ${mean.toFixed(3)} s · median ${tot[Math.floor(tot.length / 2)].toFixed(3)} s · max ${tot[tot.length - 1].toFixed(3)} s`,
    `  throughput: ${spf.toFixed(3)} s per frame wall-clock (${(1 / spf).toFixed(2)} fps) with ${nw} worker(s)`,
    `  estimate for ${N} frames: ${hms(full)} at this throughput, plus load`,
  ];
  console.log('\n' + lines.join('\n'));
  if (logStream) lines.forEach((l) => logStream.write(l + '\n'));
}

// ---------------------------------------------------------------- main
const HELP = `usage:
  node render.js video  --from 0 --to 88 --fps 24 --w 1280 --h 720 --workers 3 --out ../../out/previs/picture.mp4
  node render.js stills --times 1.5,7.4,22 --w 1280 --h 720 --out ../../out/previs/stills/
  node render.js bench  --w 1280 --h 720 --frames 24 [--workers 1]
options: --page index.html  --log FILE  --lenient  --load-timeout 900  --frame-timeout 180
video:   --chunk 240  --crf 16  --jpeg 0.93  --resume  --keep-chunks`;

async function main() {
  const { mode, o } = parseArgs(process.argv.slice(2));
  if (!mode || o.help) { console.log(HELP); return mode ? 0 : 2; }
  if (mode === 'video') await cmdVideo(o);
  else if (mode === 'stills') await cmdStills(o);
  else if (mode === 'bench') await cmdBench(o);
  else { console.log(HELP); return 2; }
  return 0;
}
const finish = (code) => (logStream ? logStream.end(() => process.exit(code)) : process.exit(code));
main().then(async (code) => { await cleanup(); finish(code); },
  async (e) => {
    if (!fatalErr) log(`FATAL: ${e && e.stack ? e.stack : e}`);
    else if (e && e !== fatalErr) log(`(then: ${e.message || e})`);
    await cleanup();
    finish(1);
  });
