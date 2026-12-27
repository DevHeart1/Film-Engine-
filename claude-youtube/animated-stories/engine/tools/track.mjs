// Where something is on screen in every frame, for type that follows it: story.js exports headAt(film, f) -> [x, y, size] in 1080x1920 pixels.
//   node engine/tools/track.mjs PROJECT OUT.json 0-419 [--fn headAt]
import fs from 'node:fs'; import { serve, browser } from './lib.mjs';
const [proj, out, span] = process.argv.slice(2), k = process.argv.indexOf('--fn'), fn = k < 0 ? 'headAt' : process.argv[k + 1], [a, b] = span.split('-').map(Number), S = await serve(), B = await browser(), p = await B.newPage(); p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.goto(`${S.url}/engine/web/film.html?p=${proj}&s=0.1`); await p.waitForFunction('window.ready===true', null, { timeout: 90000 });
const at = await p.evaluate(async ([proj, fn, a, b]) => { const m = await import(`/projects/${proj.split('&')[0]}/story.js`), o = {}; for (let f = a; f <= b; f++) o[f] = m[fn](window.film, f); return o; }, [proj, fn, a, b]); fs.writeFileSync(out, JSON.stringify(at)); console.log(`${b - a + 1} frames`, JSON.stringify(at[a]), JSON.stringify(at[b])); await B.close(); S.close(); process.exit(0);
