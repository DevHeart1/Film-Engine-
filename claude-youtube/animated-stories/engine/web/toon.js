// Cartoon people drawn as vectors on a 2D canvas.
// Units: a grown-up is about 1000 units tall, feet at (0,0), y goes up as negative numbers.
// Arms: R is the right side of the SCREEN, L the left. Hand targets are [outward, down] from the shoulder.

export const INK = '#23121f';
const PI = Math.PI, cos = Math.cos, sin = Math.sin;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const P2 = fn => { const p = new Path2D(); fn(p); return p; };
export const svg = d => new Path2D(d);

const cache = new Map();
export function mix(a, b, t) {
  const k = a + b + t; if (cache.has(k)) return cache.get(k);
  const h = s => { s = s.replace('#', ''); if (s.length === 3) s = [...s].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); };
  const A = h(a), B = h(b), r = '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
  cache.set(k, r); return r;
}
export const dark = (c, t = .25) => mix(c, '#22082e', t);
export const light = (c, t = .25) => mix(c, '#fff6e0', t);

/** Fill a shape with soft side shading, an optional clipped detail pass, then ink. */
export function shape(c, p, col, o = {}) {
  const { lw = 5, sh = .26, x0 = -110, x1 = 110, y0, y1, ink = INK, inside } = o;
  c.fillStyle = col; c.fill(p);
  c.save(); c.clip(p);
  if (sh) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, `rgba(255,244,220,${sh * .55})`); g.addColorStop(.3, 'rgba(255,244,220,0)');
    g.addColorStop(.62, 'rgba(34,8,46,0)'); g.addColorStop(1, `rgba(34,8,46,${sh})`);
    c.fillStyle = g; c.fillRect(-600, -1500, 1200, 1700);
    if (y1 !== undefined) {
      const v = c.createLinearGradient(0, y0, 0, y1);
      v.addColorStop(0, 'rgba(34,8,46,0)'); v.addColorStop(1, `rgba(34,8,46,${sh * 1.1})`);
      c.fillStyle = v; c.fillRect(-600, -1500, 1200, 1700);
    }
  }
  if (inside) inside(c);
  c.restore();
  if (lw) { c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
}
export function line(c, pts, col = INK, lw = 4, a = 1) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  if (typeof pts === 'string') c.stroke(svg(pts));
  else {
    c.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    else for (const q of pts.slice(1)) c.lineTo(q[0], q[1]);
    c.stroke();
  }
  c.restore();
}
export const dot = (c, x, y, r, col, lw = 0, ry) => { c.beginPath(); c.ellipse(x, y, r, ry ?? r, 0, 0, 7); c.fillStyle = col; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
const soft = (c, x, y, r, col, a, sy = 1) => {
  c.save(); c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  const h = col.replace('#', ''); const rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
};

// ---------------------------------------------------------------- limbs
function limb(c, A, B, C, w0, w1, w2, col, inkW = 5) {
  const quad = (p, q, a, b) => { const an = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -sin(an), ny = cos(an);
    return [[p[0] + nx * a, p[1] + ny * a], [q[0] + nx * b, q[1] + ny * b], [q[0] - nx * b, q[1] - ny * b], [p[0] - nx * a, p[1] - ny * a]]; };
  const draw = g => {
    c.beginPath();
    for (const Q of [quad(A, B, w0 / 2 + g, w1 / 2 + g), quad(B, C, w1 / 2 + g, w2 / 2 + g)]) { c.moveTo(...Q[0]); for (const q of Q.slice(1)) c.lineTo(...q); c.closePath(); }
    c.fill();
    for (const [p, w] of [[A, w0], [B, w1], [C, w2]]) { c.beginPath(); c.arc(p[0], p[1], w / 2 + g, 0, 7); c.fill(); }
  };
  c.fillStyle = INK; draw(inkW);
  c.fillStyle = col; draw(0);
  // one soft shade along the lower edge, one thin sheen along the upper edge
  const off = (p, k) => [p[0] + k * .5, p[1] + k];
  c.save(); c.globalAlpha *= .13; c.strokeStyle = '#22082e'; c.lineWidth = w2 * .5; c.beginPath(); c.moveTo(...off(A, w0 * .2)); c.lineTo(...off(B, w1 * .2)); c.lineTo(...off(C, w2 * .18)); c.stroke(); c.restore();
  c.save(); c.globalAlpha *= .2; c.strokeStyle = '#fff6e0'; c.lineWidth = w2 * .13; c.beginPath(); const a1 = off(A, -w0 * .28), b1 = off(B, -w1 * .28), c1 = off(C, -w2 * .28); c.moveTo(lerp(a1[0], b1[0], .15), lerp(a1[1], b1[1], .15)); c.lineTo(lerp(a1[0], b1[0], .8), lerp(a1[1], b1[1], .8)); c.moveTo(lerp(b1[0], c1[0], .25), lerp(b1[1], c1[1], .25)); c.lineTo(lerp(b1[0], c1[0], .85), lerp(b1[1], c1[1], .85)); c.stroke(); c.restore();
}
export function ik(S, T, a, b, side, bend = 1) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 1; const mx = a + b - 1.5, mn = Math.abs(a - b) + 14;
  const k = clamp(d, mn, mx) / d; dx *= k; dy *= k; d *= k;
  const W = [S[0] + dx, S[1] + dy], h = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), an = Math.atan2(dy, dx);
  const e1 = [S[0] + a * cos(an + h), S[1] + a * sin(an + h)], e2 = [S[0] + a * cos(an - h), S[1] + a * sin(an - h)];
  const sc = e => side * e[0] * .7 + e[1];
  const first = sc(e1) >= sc(e2);
  return [(bend > 0) === first ? e1 : e2, W];
}

/** A real hand: palm, four fingers, thumb. Local x runs along the forearm. th is the thumb side. */
export function hand(c, kind, skin, th = 1, prop) {
  c.save(); c.scale(1, th);
  const W = 11.5, seg = [], over = [];
  const fin = (x, y, a, l, bend = 0, w = W, arr = seg) => { a *= PI / 180; bend *= PI / 180; const mx = x + cos(a) * l * .55, my = y + sin(a) * l * .55; arr.push([x, y, mx, my, mx + cos(a + bend) * l * .45, my + sin(a + bend) * l * .45, w]); };
  if (kind === 'open') { fin(32, 13, 16, 38); fin(35, 4.5, 4, 42); fin(34, -4.5, -8, 39); fin(31, -13, -21, 31); fin(10, 14, 58, 32, -16, 12.5); }
  else if (kind === 'flat') { fin(33, 11, 3, 38, -4); fin(35, 3.5, 1, 42, -4); fin(34, -4, -2, 40, -4); fin(31, -11, -5, 32, -4); fin(12, 13, 34, 30, -12, 12.5); }
  else if (kind === 'point') { fin(32, 11, 2, 46); fin(32, 2, 0, 15, 60); fin(31, -6, 0, 14, 60); fin(29, -13, 0, 12, 60); fin(12, 13, 18, 28, -30, 12.5, over); }
  else if (kind === 'fist' || kind === 'hold') { for (const [i, l] of [[13, 22], [4.4, 25], [-4.4, 24], [-13, 20]]) fin(16, i, 0, l, 0, W + .5, over); fin(6, 17, -10, 28, -34, 12.5, over); }
  else if (kind === 'pinch') { fin(30, 9, 14, 32, 22, W, over); fin(31, 1, 8, 28, 40); fin(30, -6, 0, 20, 70); fin(28, -12, -4, 17, 80); fin(9, 15, 30, 40, -10, 12.5, over); }
  else if (kind === 'thumb') { for (const [i, l] of [[13, 22], [4.4, 25], [-4.4, 24], [-13, 20]]) fin(16, i, 0, l, 0, W + .5, over); fin(16, 16, 88, 36, 6, 13); }
  else { fin(31, 11, 7, 32, -16); fin(34, 3.5, 2, 35, -18); fin(33, -4, -3, 33, -20); fin(30, -11, -8, 27, -22); fin(11, 13, 36, 30, -26, 12.5); }
  const strokes = (arr, col, g) => { c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; for (const s of arr) { c.lineWidth = s[6] + g; c.beginPath(); c.moveTo(s[0], s[1]); c.quadraticCurveTo(s[2], s[3], s[4], s[5]); c.stroke(); } };
  const palm = P2(p => { p.moveTo(-6, -12); p.bezierCurveTo(8, -21, 26, -21, 36, -16); p.quadraticCurveTo(42, 0, 36, 16); p.bezierCurveTo(26, 22, 8, 21, -6, 12); p.closePath(); });
  strokes(seg, INK, 7); c.fillStyle = INK; c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(palm);
  for (const s of seg) strokes([s], skin, 0);
  c.fillStyle = skin; c.fill(palm);
  c.globalAlpha = .4; for (let i = 0; i < seg.length - 1; i++) { const a = seg[i], b = seg[i + 1]; if (Math.abs(a[1] - b[1]) < 12) line(c, [[a[0] + 1, (a[1] + b[1]) / 2], [lerp(a[2], b[2], .5), lerp(a[3], b[3], .5)]], INK, 2.4); } c.globalAlpha = 1;
  if (prop) { c.save(); c.scale(1, th); prop(c); c.restore(); }
  for (const s of over) { strokes([s], INK, 6); strokes([s], skin, 0); }
  c.restore();
}

// ---------------------------------------------------------------- face
const REST = { open: 0, wide: 0, round: 0, teeth: 0, tongue: 0, press: 0 };
export const VIS = {
  rest: REST,
  MBP: { ...REST, press: 1 }, FV: { ...REST, open: .16, teeth: 1, wide: .1 },
  AA: { ...REST, open: .95, wide: .15, teeth: .5, tongue: .6 }, AE: { ...REST, open: .72, wide: .6, teeth: .8, tongue: .5 },
  EH: { ...REST, open: .52, wide: .5, teeth: .8, tongue: .4 }, IY: { ...REST, open: .28, wide: .95, teeth: 1 },
  OW: { ...REST, open: .66, round: .8, tongue: .2 }, UW: { ...REST, open: .34, round: 1 },
  S: { ...REST, open: .2, wide: .45, teeth: 1 }, L: { ...REST, open: .4, wide: .25, teeth: .7, tongue: 1 }, K: { ...REST, open: .34, wide: .3, teeth: .6, tongue: .2 },
};
export const PHONE = { AA: 'AA', AH: 'EH', AO: 'OW', AE: 'AE', AW: 'AA', AY: 'AA', EH: 'EH', EY: 'EH', ER: 'UW', IH: 'EH', IY: 'IY', OW: 'OW', OY: 'OW', UH: 'UW', UW: 'UW', W: 'UW',
  M: 'MBP', B: 'MBP', P: 'MBP', F: 'FV', V: 'FV', S: 'S', Z: 'S', SH: 'UW', ZH: 'UW', CH: 'S', JH: 'S', T: 'S', D: 'S', N: 'L', L: 'L', TH: 'L', DH: 'L', R: 'UW', K: 'K', G: 'K', NG: 'K', HH: 'K', Y: 'IY' };

function mouth(c, x, y, m, S, k) {
  const { open = 0, wide = 0, round = 0, teeth = 0, tongue = 0, press = 0, smile = 0, skew = 0 } = m;
  const lips = S.lips, w = (27 + wide * 9 - round * 13 - press * 3) * k, up = (3 + open * 7) * k, dn = (4 + open * 37) * k, cl = -smile * 8 * k, cr = -(smile + skew) * 8 * k;
  c.save(); c.translate(x, y);
  if (open < .07) {
    if (lips) { const p = P2(q => { q.moveTo(-w, cl); q.quadraticCurveTo(-w * .4, -8 * k, 0, -4 * k); q.quadraticCurveTo(w * .4, -8 * k, w, cr); q.quadraticCurveTo(0, 17 * k - (cl + cr) * .4, -w, cl); }); shape(c, p, lips, { lw: 0, sh: 0 }); c.globalAlpha = .35; dot(c, -4 * k, 6 * k, 7 * k, '#ffffff', 0, 2 * k); c.globalAlpha = 1; }
    line(c, [[-w, cl], [0, (3 + smile * 9 - press) * k], [w, cr]], lips ? dark(lips, .55) : '#4a1a26', 4.4 * k);
    line(c, [[-w - 3, cl - 3], [-w - 1, cl + 1], [-w + 3, cl + 3]], '#4a1a26', 3 * k); line(c, [[w + 3, cr - 3], [w + 1, cr + 1], [w - 3, cr + 3]], '#4a1a26', 3 * k);
    if (!lips) line(c, [[-10 * k, 17 * k], [0, 20 * k], [10 * k, 17 * k]], dark(S.skin, .45), 3 * k, .5);
  } else {
    const p = P2(q => { q.moveTo(-w, cl); q.bezierCurveTo(-w * .7, -up - 2, -w * .3, -up - 1, 0, -up * .8); q.bezierCurveTo(w * .3, -up - 1, w * .7, -up - 2, w, cr); q.bezierCurveTo(w * (.95 + round * .1), dn * .8, w * .45, dn, 0, dn); q.bezierCurveTo(-w * .45, dn, -w * (.95 + round * .1), dn * .8, -w, cl); });
    c.lineJoin = 'round'; if (lips) { c.lineWidth = 13 * k; c.strokeStyle = lips; c.stroke(p); }
    c.fillStyle = '#4d0f1e'; c.fill(p); c.save(); c.clip(p);
    if (tongue > .1 || open > .5) dot(c, 0, dn * (1.02 - tongue * .12), w * .72, '#d8606a', 0, dn * .42);
    if (teeth > .2) { c.fillStyle = '#fffaf0'; const th = (4 + 6 * teeth) * k; c.beginPath(); c.moveTo(-w, -30); c.lineTo(w, -30); c.lineTo(w, -up * .4 + th); c.quadraticCurveTo(0, -up * .2 + th * 1.5, -w, -up * .4 + th); c.fill(); if (open < .35 && teeth > .8) { c.fillRect(-w, dn * .62, 2 * w, dn); line(c, [[-w, dn * .5], [w, dn * .5]], '#b89a92', 2); } }
    c.restore(); c.lineWidth = 4.2 * k; c.strokeStyle = lips ? dark(lips, .5) : INK; c.stroke(p);
  }
  c.restore();
}

function eye(c, x, y, s, S, P, k) {
  const open = clamp(P.lid) , lash = S.lash, ew = 25 * k * (S.eyeW || 1) * (P.eyeS || 1), eh = 19 * k * (S.eyeH || 1) * (P.eyeS || 1) * (1 + Math.max(0, P.lid - 1) * .55);
  c.save(); c.translate(x, y); c.scale(s, 1);           // s=+1 outer corner to the right
  if (open < .12) { line(c, [[-ew, 1], [0, 11 * k], [ew + 2, -1]], INK, 5.2 * k); if (lash) for (const i of [.55, .8, 1]) line(c, [[ew * i, 5 * k * (1.1 - i)], [ew * i + 8 * k, 9 * k * (1.3 - i) + 3]], INK, 3 * k); c.restore(); return; }
  const top = -eh * (1.32 * open - .18), p = P2(q => { q.moveTo(-ew, 4 * k); q.bezierCurveTo(-ew * .55, top, ew * .5, top * 1.06, ew, -1 * k); q.bezierCurveTo(ew * .55, eh * .84, -ew * .5, eh * .88, -ew, 4 * k); });
  // lid skin and shadow
  soft(c, 0, -eh * .7, ew * 1.2, S.shadow || dark(S.skin, .4), S.shadow ? .5 : .22, .62);
  c.fillStyle = '#fffdf6'; c.fill(p); c.save(); c.clip(p);
  const lx = clamp(P.look[0], -1, 1) * 9.5 * k * s, ly = clamp(P.look[1], -1, 1) * 7 * k - (open < .7 ? -2 : 0), r = 14.6 * k * (S.irisR || 1) * (P.pup || 1);
  const g = c.createRadialGradient(lx, ly + r * .45, r * .1, lx, ly, r); g.addColorStop(0, light(S.iris, .45)); g.addColorStop(.6, S.iris); g.addColorStop(1, dark(S.iris, .62));
  c.fillStyle = g; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fill(); c.lineWidth = 2.2 * k; c.strokeStyle = dark(S.iris, .75); c.stroke();
  dot(c, lx, ly, r * .47, '#140a14'); c.fillStyle = 'rgba(40,14,50,.28)'; c.fillRect(-ew, top - 4, 2 * ew, eh * .5);
  dot(c, lx - 5 * k * s, ly - 5.4 * k, 4.6 * k, '#ffffff'); dot(c, lx + 5 * k * s, ly + 5 * k, 2.1 * k, 'rgba(255,255,255,.8)');
  c.restore();
  line(c, `M${-ew} ${4 * k} C${-ew * .55} ${eh * .88} ${ew * .5} ${eh * .84} ${ew} ${-1 * k}`, dark(S.skin, .62), 2.4 * k, .75);
  c.lineWidth = (lash ? 6 : 5) * k; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(svg(`M${-ew} ${4 * k} C${-ew * .55} ${top} ${ew * .5} ${top * 1.06} ${ew} ${-1 * k}`));
  if (lash) for (const [i, l] of [[.55, .8], [.78, 1], [.98, 1.05]]) { const yy = lerp(top * .72, 0, (i - .5) * 1.9); line(c, [[ew * i, yy], [ew * i + 8 * k * l, yy - 9 * k * l]], INK, 3.4 * k); }
  line(c, `M${-ew * .8} ${top * .9 - 3 * k} C${-ew * .4} ${top * 1.42 - 5 * k} ${ew * .5} ${top * 1.46 - 5 * k} ${ew * 1.02} ${top * .62 - 2 * k}`, dark(S.skin, .55), 2.6 * k, .55);
  if (S.age) line(c, [[-ew * .7, eh * 1.05], [0, eh * 1.45], [ew * .8, eh * .95]], dark(S.skin, .5), 2.4 * k, .4 * S.age);
  c.restore();
}

export function headPath(S) { const rx = S.rx || 112, ry = S.ry || 130, j = S.jaw ?? .9;
  return P2(p => { p.moveTo(0, -ry); p.bezierCurveTo(rx * .6, -ry, rx, -ry * .62, rx, -ry * .06); p.bezierCurveTo(rx, ry * .44, rx * (.42 + .42 * j), ry * .86, rx * (.14 + .24 * j), ry * .97); p.quadraticCurveTo(0, ry * 1.05, -rx * (.14 + .24 * j), ry * .97); p.bezierCurveTo(-rx * (.42 + .42 * j), ry * .86, -rx, ry * .44, -rx, -ry * .06); p.bezierCurveTo(-rx, -ry * .62, -rx * .6, -ry, 0, -ry); }); }

function head(c, spec, P) {
  const S = spec.face, rx = S.rx || 112, ry = S.ry || 130, k = S.feat || 1, tx = P.turn * 24, H = headPath(S), sk = S.skin, dk = dark(sk, .34);
  if (!spec.noEars) for (const s of [-1, 1]) { const ex = s * (rx - 1) - P.turn * 10; const e = P2(q => q.ellipse(ex, 8, 17, 25, s * .16, 0, 7)); shape(c, e, sk, { sh: 0 }); line(c, [[ex + s * 4, -4], [ex - s * 5, 6], [ex + s * 3, 18]], dk, 3, .7); if (spec.earring) dot(c, ex + s * 2, 37, 6, spec.earring, 2.5); }
  shape(c, H, sk, { sh: 0, inside: () => {
    soft(c, 74, 34, 110, dark(sk, .5), .36, 1.5); soft(c, 0, ry + 22, 120, dark(sk, .5), .4, .55); soft(c, -46, -62, 100, '#fff4e2', .3);
    const bl = P.blush ?? 1; for (const s of [-1, 1]) soft(c, tx * .7 + s * 62, 42, 36, S.blush || '#f0605c', .42 * bl, .72);
    if (P.red) { c.fillStyle = `rgba(226,42,30,${P.red * .5})`; c.fillRect(-200, -200, 400, 400); }
    if (S.stubble) for (let i = 0; i < 90; i++) { const a = (i * 2.399) % 6.283, r = Math.sqrt((i + .5) / 90); const X = cos(a) * r * 78 + tx * .5, Y = 82 + sin(a) * r * 40; if (Y > 48 + Math.abs(X) * -.1) dot(c, X, Y, 1.8, dark(S.stubble, .1)); }
    if (S.inside) S.inside(c, tx, P);
  } });
  if (S.freckles) for (const s of [-1, 1]) for (const [a, b] of [[36, 30], [46, 35], [56, 29], [51, 42], [66, 36], [40, 41]]) dot(c, tx * .85 + s * a, b, 2.1, dark(S.freckles, .1));
  if (S.beard) S.beard(c, tx, P);
  // eyes and brows
  const sep = (S.eyeX || 45), eyY = S.eyeY ?? 2;
  for (const s of [-1, 1]) {
    const sq = 1 - Math.max(0, s * P.turn) * .16, ex = tx + s * sep * sq; c.save(); c.translate(ex, eyY); c.scale(sq, 1); eye(c, 0, 0, s, S, { ...P, lid: P.lid + (s > 0 ? P.lidR || 0 : P.lidL || 0) }, k);
    const by = -36 * k - P.brow * 13 - (s > 0 ? P.browR || 0 : P.browL || 0) * 13 - Math.max(0, P.lid - 1) * 7, an = P.browA * 11, B = S.brow, t = (B.w || 9) * k, l = (B.l || 30) * k;
    const bp = P2(q => { q.moveTo(-s * l * .82, by + an + t * .3); q.quadraticCurveTo(0, by - 11 * k - an * .1 - (B.arch || 0), s * l * 1.08, by + 3 * k - an * .55); q.quadraticCurveTo(s * l * .1, by - 11 * k + t * 1.1 - an * .1 - (B.arch || 0) * .7, -s * l * .82, by + an + t * 1.15); q.closePath(); });
    c.fillStyle = B.col; c.fill(bp); c.lineWidth = 2; c.strokeStyle = dark(B.col, .5); c.lineJoin = 'round'; c.stroke(bp);
    c.restore();
  }
  // nose
  const nx = tx * 1.35, ny = (S.noseY ?? 42), nk = k * (S.nose || 1); soft(c, nx + 5, ny - 4, 20 * nk, dark(sk, .45), .3); soft(c, nx - 2, ny - 10, 12 * nk, '#ffffff', .28, 1.7);
  line(c, `M${nx + 6 * nk} ${ny - 26 * nk} Q${nx + 9 * nk} ${ny - 10 * nk} ${nx + 15 * nk} ${ny - 1} Q${nx + 13 * nk} ${ny + 8 * nk} ${nx + 4 * nk} ${ny + 6 * nk}`, dark(sk, .62), 3.4 * k); line(c, [[nx - 14 * nk, ny + 1], [nx - 13 * nk, ny + 8 * nk], [nx - 5 * nk, ny + 6 * nk]], dark(sk, .62), 3.2 * k, .85);
  if (S.age) for (const s of [-1, 1]) line(c, [[tx + s * 25, 48], [tx + s * 36, 60], [tx + s * 38, 74]], dark(sk, .5), 2.8, .45 * S.age);
  if (S.age > .6) line(c, [[tx - 34, -66], [tx, -71], [tx + 34, -66]], dark(sk, .5), 2.6, .4);
  const my = S.mouthY ?? 76; mouth(c, tx * 1.12, my, P.mouth, S, k * (S.mouthK || 1));
  if (S.stache && !P.noStache) { c.save(); c.globalAlpha *= P.stacheA ?? 1; S.stache(c, tx * 1.15, my - 15, P); c.restore(); }
  if (S.glasses) S.glasses(c, tx, eyY, P);
  if (P.tear) for (const s of [-1, 1]) dot(c, tx + s * 58, 26 + P.tear * 40, 6, '#8fd3f4', 2, 9);
  if (P.sweat) for (const [a, b] of [[-88, -34], [92, -20]]) { const p = P2(q => { q.moveTo(a, b - 16); q.quadraticCurveTo(a + 11, b + 4, a, b + 8); q.quadraticCurveTo(a - 11, b + 4, a, b - 16); }); c.globalAlpha = P.sweat; shape(c, p, '#9bdcf7', { lw: 3, sh: 0 }); c.globalAlpha = 1; }
}

// ---------------------------------------------------------------- whole person
export const BASE = { lean: 0, tilt: 0, turn: 0, bob: 0, sq: 0, headX: 0, headY: 0, look: [0, 0], brow: 0, browA: 0, lid: 1, smile: .35, skew: 0, armR: [16, 262], armL: [16, 262], handR: 'relax', handL: 'relax', rotR: 0, rotL: 0, bendR: 1, bendL: 1, sway: 0, walk: null, stride: 1, talk: 0, breath: 0, legs: 0 };

export function drawChar(c, spec, pose) {
  const P = { ...BASE, ...pose }, B = { sh: 96, wa: 74, hi: 82, up: 138, fo: 130, armW: 40, body: 1, headS: 1, ...spec.body }, S = spec.face;
  P.mouth = { ...(P.mouth || REST), smile: P.smile, skew: P.skew };
  if (P.mouthX) P.mouth = { ...P.mouth, ...P.mouthX };
  c.save(); c.scale(1 + P.sq, 1 - P.sq); c.translate(0, P.bob); c.lineJoin = c.lineCap = 'round';
  c.scale(B.body, B.body);
  const D = { P, B, S, spec, c };
  // walk: feet
  const legs = () => {
    const L = spec.legs; if (!L) return;
    for (const s of [-1, 1]) {
      const hx = s * (L.gap || 38), hip = [hx, -415]; let foot = [hx + s * (P.legs * 40), -26], kneeB = 1;
      if (P.walk !== null) { const a = P.walk * 2 * PI + (s > 0 ? 0 : PI); foot = [hx * .7 + sin(a) * 62 * P.stride, -26 - Math.max(0, cos(a)) * 46 * P.stride]; }
      const d = Math.hypot(foot[0] - hip[0], foot[1] - hip[1]), a = 195.4, b = 194.8, h = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), an = Math.atan2(foot[1] - hip[1], foot[0] - hip[0]);
      const dir = P.walk !== null ? (P.dir || 1) : s, k = [hip[0] + a * cos(an - h * dir), hip[1] + a * sin(an - h * dir)];
      const sd = P.walk !== null ? (P.dir || 1) : s;
      if (L.bootTop) limb(c, hip, k, foot, L.w || 60, (L.w || 60) * .88, (L.w || 60) * .72, L.col);
      else limb(c, hip, k, foot, L.w || 60, (L.w || 60) * .86, (L.w || 60) * .7, L.col);
      if (L.stock) limb(c, [lerp(k[0], foot[0], .02), lerp(k[1], foot[1], .02)], [lerp(k[0], foot[0], .4), lerp(k[1], foot[1], .4)], foot, 45, 45, 32, L.stock);
      if (L.bootTop) limb(c, [lerp(k[0], foot[0], .25), lerp(k[1], foot[1], .25)], [lerp(k[0], foot[0], .6), lerp(k[1], foot[1], .6)], foot, 54, 50, 44, L.shoe);
      const sh = P2(q => { q.moveTo(-23, -10); q.quadraticCurveTo(-26, 25, -20, 27); q.lineTo(48, 27); q.bezierCurveTo(58, 10, 36, 0, 21, -12); q.closePath(); });
      c.save(); c.translate(foot[0], foot[1]); c.scale(sd * .92, 1); shape(c, sh, L.shoe || '#2b2028', { sh: 0 }); line(c, [[2, -3], [16, 3], [30, 8]], '#ffffff', 3, .22); if (L.buckle) { c.fillStyle = L.buckle; c.fillRect(8, -2, 15, 12); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(8, -2, 15, 12); } c.restore();
    }
  };
  const hipSway = P.lean;
  const lean = () => { c.translate(0, -400); c.rotate(P.lean); c.translate(0, 400); };
  if (spec.cape) { c.save(); lean(); spec.cape(c, D); c.restore(); }
  if (spec.legs && !spec.skirtOver) { legs(); }
  c.save(); c.translate(0, -400); c.rotate(P.lean); c.translate(0, 400);
  const neckY = -712, hs = B.headS, hy = neckY - (S.ry || 130) * hs * .86;
  const inHead = fn => { c.save(); c.translate(P.headX, neckY + P.headY + P.breath * -2); c.rotate(P.tilt); c.translate(0, hy - neckY); c.scale(hs, hs); fn(c); c.restore(); };
  if (spec.hairBack) inHead(() => spec.hairBack(c, D));
  if (spec.legs && spec.skirtOver) { c.save(); c.translate(0, -400); c.rotate(-P.lean); c.translate(0, 400); legs(); c.restore(); }
  const arm = side => {
    const T = side > 0 ? P.armR : P.armL, kind = side > 0 ? P.handR : P.handL, A = spec.sleeve || {}, w = A.w || B.armW;
    const s0 = [side * (B.sh - w * .42), -676 - P.breath * 2], [e, wr] = ik(s0, [s0[0] + side * T[0], s0[1] + T[1]], B.up, B.fo, side, side > 0 ? P.bendR : P.bendL);
    const bare = A.bare; const col = bare ? S.skin : A.col;
    limb(c, s0, e, wr, w, w * .92, w * .74, A.half ? S.skin : col);
    if (A.half) limb(c, s0, [lerp(s0[0], e[0], .35), lerp(s0[1], e[1], .35)], [lerp(s0[0], e[0], .7), lerp(s0[1], e[1], .7)], w + 5, w + 7, w + 8, col);
    if (A.puff) { shape(c, P2(q => q.ellipse(lerp(s0[0], e[0], .16), lerp(s0[1], e[1], .16), A.puff, A.puff * .86, Math.atan2(e[1] - s0[1], e[0] - s0[0]) - PI / 2, 0, 7)), A.puffCol || col, { x0: s0[0] - 40, x1: s0[0] + 40 }); }
    const an = Math.atan2(wr[1] - e[1], wr[0] - e[0]);
    if (A.pattern) { c.save(); c.beginPath(); for (const [p, q, a, b] of [[s0, e, w, w * .92], [e, wr, w * .92, w * .74]]) { const g = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -sin(g) / 2, ny = cos(g) / 2; c.moveTo(p[0] + nx * a, p[1] + ny * a); c.lineTo(q[0] + nx * b, q[1] + ny * b); c.lineTo(q[0] - nx * b, q[1] - ny * b); c.lineTo(p[0] - nx * a, p[1] - ny * a); } c.clip(); A.pattern(c, D); c.restore(); }
    c.save(); c.translate(wr[0], wr[1]); c.rotate(an);
    const drawHand = () => { c.save(); c.translate(4, 0); c.rotate((side > 0 ? P.rotR : -P.rotL)); const g = an + (side > 0 ? P.rotR : -P.rotL), nx = -sin(g), ny = cos(g); let th = -(side * nx) - ny * 1.25 >= 0 ? 1 : -1; const fl = side > 0 ? P.thR : P.thL; if (fl) th = -th; c.scale(B.hand || 1.06, B.hand || 1.06); hand(c, kind, A.glove || S.skin, th, side > 0 ? P.propR : P.propL); c.restore(); };
    if (A.cuffOver) drawHand();
    if (A.cuff) { const cw = (A.cuffW || w * .92) / 2, cl = A.cuffL || 17; const q = P2(p => p.roundRect(-cl, -cw, cl + 5, cw * 2, 5)); shape(c, q, A.cuff, { sh: 0, lw: 4.5 }); if (A.lace) for (const y of [-.7, -.2, .3, .75]) dot(c, 8, cw * y, 7, A.lace, 3); }
    if (!A.cuffOver) drawHand();
    c.restore();
  };
  const over = side => { const o = side > 0 ? P.overR : P.overL; if (o !== undefined) return o; const T = side > 0 ? P.armR : P.armL; return T[1] < -30 && T[0] < 120; };
  const back = side => side > 0 ? P.backR : P.backL;
  for (const s of [-1, 1]) if (back(s)) arm(s);
  // neck and chest skin
  const nw = B.neck || 34;
  shape(c, P2(q => { q.moveTo(-nw, -762); q.lineTo(-nw, -712); q.quadraticCurveTo(-nw - 6, -696, -B.sh * .8, -688); q.lineTo(-B.sh * .5, -600); q.lineTo(B.sh * .5, -600); q.lineTo(B.sh * .8, -688); q.quadraticCurveTo(nw + 6, -696, nw, -712); q.lineTo(nw, -762); q.closePath(); }), S.skin, { sh: 0, inside: () => { c.fillStyle = 'rgba(60,14,50,.3)'; c.beginPath(); c.ellipse(P.headX * .5 + 6, -728, nw + 22, 30, 0, 0, 7); c.fill(); } });
  spec.outfit(c, D);
  for (const s of [-1, 1]) if (!back(s) && !over(s)) arm(s);
  if (spec.collar) spec.collar(c, D);
  inHead(() => { head(c, spec, P); if (spec.hair) spec.hair(c, D); if (spec.hat && !P.noHat) { c.save(); c.globalAlpha *= P.hatA ?? 1; if (P.hatY) { c.translate(0, -P.hatY); c.rotate(P.hatR || 0); } spec.hat(c, D); c.restore(); } if (P.steam) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (P.steam + i / 3) % 1; c.globalAlpha = (1 - u) * .9; dot(c, s * (118 + u * 90), 0 - u * 50, 12 + u * 26, '#ffffff', 0); c.globalAlpha = 1; } });
  for (const s of [-1, 1]) if (!back(s) && over(s)) arm(s);
  if (spec.front) spec.front(c, D);
  c.restore(); c.restore();
}

// ---------------------------------------------------------------- clothes and hair builders shared by casts
/** Torso from the neck to a hem. neck: 'v' | 'round' | 'high' | 'wide' */
export function torso(B, { hem = -400, flare = 0, neck = 'round', drop = 40, pad = 0 } = {}) {
  const sh = B.sh + pad, wa = B.wa + pad, dress = hem < -470, hi = dress ? wa + 1 : B.hi + pad + flare, nw = neck === 'wide' ? sh * .62 : neck === 'high' ? 33 : 40;
  return P2(p => {
    p.moveTo(-nw, -712 + (neck === 'wide' ? 14 : 0)); p.quadraticCurveTo(-sh * .8, -704, -sh, -676); p.quadraticCurveTo(-sh + 2, -600, -wa, dress ? hem : -508); if (!dress) p.bezierCurveTo(-wa - 2, -470, -hi, -450, -hi, hem);
    p.quadraticCurveTo(0, hem + 14, hi, hem); if (!dress) p.bezierCurveTo(hi, -450, wa + 2, -470, wa, -508); p.quadraticCurveTo(sh - 2, -600, sh, -676); p.quadraticCurveTo(sh * .8, -704, nw, -712 + (neck === 'wide' ? 14 : 0));
    if (neck === 'v') { p.lineTo(0, -712 + drop * 2.2); } else if (neck === 'high') { p.quadraticCurveTo(0, -702, -nw, -712); } else p.quadraticCurveTo(0, -712 + drop * 1.7, -nw, -712 + (neck === 'wide' ? 14 : 0));
    p.closePath();
  });
}
export function skirt(B, { top = -520, w = 170, hem = -14, sway = 0, tw } = {}) {
  const wa = tw || B.wa; return P2(p => { p.moveTo(-wa, top); p.bezierCurveTo(-wa - 16, top + 120, -w + sway * 22, hem - 170, -w + sway * 40, hem); p.quadraticCurveTo(sway * 40, hem + 22, w + sway * 40, hem); p.bezierCurveTo(w + sway * 22, hem - 170, wa + 16, top + 120, wa, top); p.quadraticCurveTo(0, top + 10, -wa, top); });
}
export function pleats(c, { top = -520, hem = -14, w = 170, tw = 60, n = 6, col = '#22082e', a = .22, sway = 0 }) { for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1; line(c, [[u * tw, top + 26], [u * lerp(tw, w, .4) + sway * 10, lerp(top, hem, .55)], [u * w * .95 + sway * 40, hem + 4]], col, 4, a); } }

/** Hair cap following the skull with a fringe. pts: fringe edge from right to left in head units */
export function hairCap(c, S, col, fringe, { lift = 10, side = 30, strands = 11, lw = 5 } = {}) {
  const rx = (S.rx || 112) + 7, ry = (S.ry || 130) + lift;
  const p = P2(q => { q.moveTo(-rx, side); q.bezierCurveTo(-rx - 6, -ry * .5, -rx * .72, -ry, 0, -ry); q.bezierCurveTo(rx * .72, -ry, rx + 6, -ry * .5, rx, side); q.lineTo(rx - 15, side + 4); for (const [x, y, cx, cy] of fringe) cx === undefined ? q.lineTo(x, y) : q.quadraticCurveTo(cx, cy, x, y); q.lineTo(-rx + 15, side + 4); q.closePath(); });
  shape(c, p, col, { sh: .3, lw, inside: () => { for (let i = 0; i < strands; i++) { const u = i / (strands - 1) * 2 - 1; line(c, [[u * 14, -ry + 2], [u * rx * .8, -ry * .86], [u * rx * 1.02, side]], i % 2 ? dark(col, .4) : light(col, .28), 3.4, .5); } soft(c, -38, -ry * .74, 52, '#ffffff', .3, .42); } });
}
export function curls(c, pts, r, col, lw = 4.5) { for (const [x, y, k = 1] of pts) shape(c, P2(q => q.arc(x, y, r * k, 0, 7)), col, { x0: x - r, x1: x + r, lw, sh: .3 }); for (const [x, y, k = 1] of pts) { c.beginPath(); c.arc(x, y, r * k * .5, .6, 4.4); c.strokeStyle = dark(col, .45); c.lineWidth = 3; c.globalAlpha = .6; c.stroke(); c.globalAlpha = 1; } }
export function plume(c, x, y, len, ang, col, bend = .9, w = 26) { c.save(); c.translate(x, y); c.rotate(ang); const N = 12, pt = t => { const a = -PI / 2 + bend * t * t; return [sin(bend * t * 1.2) * len * t * .62, -len * t * (1 - .22 * t * bend)]; }; for (let i = 0; i <= N; i++) { const t = i / N, [a, b] = pt(t); const r = w * (.55 + .6 * sin(PI * Math.min(1, t * .85 + .12))); shape(c, P2(q => q.ellipse(a, b, r, r * .56, bend * t * 1.2, 0, 7)), col, { x0: a - r, x1: a + r, lw: 3.6, sh: .16 }); } c.beginPath(); for (let i = 0; i <= N; i++) { const [a, b] = pt(i / N); i ? c.lineTo(a, b) : c.moveTo(a, b); } c.strokeStyle = 'rgba(80,60,90,.45)'; c.lineWidth = 3; c.stroke(); c.restore(); }
export const softDot = soft;
