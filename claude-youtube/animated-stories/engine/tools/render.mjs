// node engine/tools/render.mjs PROJECT OUTDIR FRAMES [--s 0.5] [--jobs 4] [--resume]
// FRAMES: "0-1906", "5,40,90" or "mids" (the middle of each shot). Writes f00000.jpg ...
import fs from 'node:fs'; import path from 'node:path'; import { serve, browser } from './lib.mjs';
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, [proj, out, spec] = a;
const scale = +opt('s', 1), jobs = +opt('jobs', 4), resume = a.includes('--resume'); fs.mkdirSync(out, { recursive: true });
const S = await serve(); const name = f => path.join(out, `f${String(f).padStart(5, '0')}.jpg`); let frames = null, done = 0; const t0 = Date.now(), errs = [];
async function worker(j) {
  const b = await browser(), p = await b.newPage(); p.on('pageerror', e => { errs.push(e.message); console.log('PAGE ERROR', e.stack || e.message); }); p.on('console', m => m.type() === 'error' && console.log('console:', m.text().slice(0, 400)));
  await p.goto(`${S.url}/engine/web/film.html?p=${proj}&s=${scale}`); await p.waitForFunction('window.ready===true', null, { timeout: 90000 });
  if (!frames) { const L = await p.evaluate('window.shotsList'), N = await p.evaluate('film.N'); if (spec === 'mids') frames = L.map(([, a, b]) => Math.floor((a + b) / 2)); else frames = spec.split(',').flatMap(x => { const [q, r] = x.split('-').map(Number); return r === undefined ? [q] : Array.from({ length: Math.min(r, N - 1) - q + 1 }, (_, i) => q + i); }); if (resume) frames = frames.filter(f => !fs.existsSync(name(f)) || fs.statSync(name(f)).size < 1000); frames.total = frames.length; if (j === 0) console.log('shots', JSON.stringify(L)); }
  while (frames.length) { const chunk = frames.splice(0, spec.includes('-') ? 12 : 1); for (const f of chunk) { const d = await p.evaluate(f => window.grab(f), f).catch(e => { errs.push(f + ' ' + e.message); console.log('FRAME', f, e.message.slice(0, 600)); return null; }); if (d) { fs.writeFileSync(name(f) + '.tmp', Buffer.from(d.slice(d.indexOf(',') + 1), 'base64')); fs.renameSync(name(f) + '.tmp', name(f)); } if (++done % 60 === 0) console.log(`${done}/${frames.total} ${((Date.now() - t0) / done / 1000).toFixed(2)} s/frame overall`); } }
  await b.close();
}
await worker0(); async function worker0() { const first = worker(0); while (!frames && !errs.length) await new Promise(r => setTimeout(r, 50)); await Promise.all([first, ...Array.from({ length: Math.min(jobs, frames?.total || 1) - 1 }, (_, i) => worker(i + 1))]); }
S.close(); console.log(`done ${done} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s, errors ${errs.length}`); process.exit(errs.length ? 1 : 0);
