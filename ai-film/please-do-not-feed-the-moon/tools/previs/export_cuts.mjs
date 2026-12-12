// Writes cuts.json (the annotation band under the picture) from the cut list in shots.js.
import fs from 'node:fs';
import { CUTS } from './shots.js';
const sub = {};
const rows = CUTS.map((c) => {
  const n = CUTS.filter((d) => d.shot === c.shot).length;
  sub[c.shot] = (sub[c.shot] || 0) + 1;
  const id = n > 1 ? c.shot + 'abcdef'[sub[c.shot] - 1] : c.shot;
  return { shot: id, t0: c.t0, t1: c.t1, frame: c.frame, lens: c.lens, action: c.action };
});
fs.writeFileSync(new URL('./cuts.json', import.meta.url), '[\n' + rows.map((r) => '  ' + JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(rows.length, 'cuts written');
