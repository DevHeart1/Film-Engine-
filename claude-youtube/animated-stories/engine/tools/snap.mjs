// node snap.mjs /path/page.html?x out.png W H   -> screenshot of a repo page once window.ready is true
import { serve, browser } from './lib.mjs';
const [, , url, out, W = 1080, H = 1920, dsf = 1] = process.argv; const s = await serve(), b = await browser();
const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dsf }); p.on('pageerror', e => console.log('ERR', e.stack || e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.goto(s.url + url); await p.waitForFunction('window.ready===true', null, { timeout: 60000 }).catch(e => console.log('not ready')); await p.screenshot({ path: out }); await b.close(); s.close();
