// engine.js: a tiny indexed-colour pixel engine for the "HD Pixel" style.
// Native buffer 480x270 of palette indices; everything snaps to PAL; output is scaled x4 nearest.
(function () {
  const L = window.LIB;
  const PX = {};
  const W = PX.W = 480, H = PX.H = 270;

  // ------------------------------------------------------------------ palette
  // Hand-tuned dusk palette. Ramps are hue-shifted: shadows lean violet (sky ambient),
  // lights lean amber (horizon). Several ramps share colours on purpose.
  const DEF = [
    // darks / city (shared outlines)
    ['ink', '#100d1f'], ['nite', '#1d1731'], ['roof', '#2b2040'], ['cityM', '#3c2b55'], ['cityL', '#4f3c68'],
    ['farD', '#694f84'], ['farL', '#8a6a9a'],
    // sky, top -> horizon
    ['s0', '#161a45'], ['s1', '#22245a'], ['s2', '#34296a'], ['s3', '#4a3174'], ['s4', '#643a7b'], ['s5', '#82457f'],
    ['s6', '#a2507f'], ['s7', '#c45c7c'], ['s8', '#de7178'], ['s9', '#f28f6d'], ['s10', '#ffbd78'], ['s11', '#ffe2a4'],
    // skin (rim uses s9)
    ['sk0', '#4a2b1f'], ['sk1', '#6c422c'], ['sk2', '#8d5a3b'], ['sk3', '#b07449'],
    ['hair', '#1e1513'],
    // rust (jacket, pot, brick light)
    ['r0', '#5a2318'], ['r1', '#883a24'], ['r2', '#b35130'], ['r3', '#d9713f'],
    // brick + mortar + ledge stone
    ['b1', '#693c3f'], ['b2', '#87524f'], ['mort', '#9c7c7f'], ['lg2', '#ae9ea6'],
    // mustard
    ['y0', '#784c16'], ['y1', '#b67d1b'], ['y2', '#e0a42d'], ['y3', '#f8d36b'],
    // navy
    ['n1', '#2a3558'], ['n2', '#3d4a76'],
    // whites (dusk-tinted)
    ['w0', '#f6efe6'], ['w1', '#cdbdcb'],
    // teal
    ['t0', '#123941'], ['t1', '#226f6b'], ['t2', '#31958d'], ['t3', '#76c9b3'],
    // shirt red, greens
    ['red', '#c4453a'], ['g0', '#1c3b2c'], ['g1', '#336845'], ['g2', '#5b995a'],
  ];
  const P = PX.P = {}, RGB = PX.RGB = [];
  DEF.forEach(([n, h], i) => { P[n] = i; RGB.push(L.hex(h)); });
  P.lg1 = P.farL;   // the ledge's shaded stone shares the far-city violet: 48 colours in all
  PX.NCOL = DEF.length;
  PX.hexOf = i => DEF[i][1];
  // nearest palette colour (for manual-AA picks), restricted to a candidate list
  PX.nearest = function (rgb, cands) {
    let best = 0, bd = 1e9;
    for (const i of (cands || RGB.map((_, k) => k))) {
      const c = RGB[i], dr = c[0] - rgb[0], dg = c[1] - rgb[1], db = c[2] - rgb[2];
      const d = 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };

  // ------------------------------------------------------------------ buffers
  PX.buf = () => new Uint8Array(W * H);
  const B = PX.B = PX.buf();          // colour indices of the frame
  const LB = PX.LB = new Uint16Array(W * H);   // character part labels (0 = none)
  PX.set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) B[y * W + x] = c; };
  PX.get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? B[y * W + x] : -1;

  // ------------------------------------------------------------------ view (camera)
  // A view maps frame pixels (1920x1080 layout) to native pixels. k = frame px per native px.
  PX.view = function (mode) {
    if (mode === 'cu') { const cam = SCENE.CAMS.cu, k = 4 / cam.zoom; return { mode, k, ox: cam.cx - 240 * k, oy: cam.cy - 135 * k }; }
    return { mode: 'wide', k: 4, ox: 0, oy: 0 };
  };
  PX.nx = (V, x) => (x - V.ox) / V.k;
  PX.ny = (V, y) => (y - V.oy) / V.k;
  PX.toN = (V, p) => [(p[0] - V.ox) / V.k, (p[1] - V.oy) / V.k];
  PX.toNi = (V, p) => [Math.floor((p[0] - V.ox) / V.k), Math.floor((p[1] - V.oy) / V.k)];

  // ------------------------------------------------------------------ masks
  // A mask is a full-frame Uint8Array + bbox; pooled so a frame allocates nothing.
  const pool = [];
  PX.mask = function () {
    const m = pool.pop() || { d: new Uint8Array(W * H) };
    m.x0 = W; m.y0 = H; m.x1 = -1; m.y1 = -1; return m;
  };
  PX.free = function (m) {
    if (!m) return;
    for (let y = Math.max(0, m.y0 - 1); y <= Math.min(H - 1, m.y1 + 1); y++) m.d.fill(0, y * W + Math.max(0, m.x0 - 1), y * W + Math.min(W, m.x1 + 2));
    pool.push(m);
  };
  const grow = (m, x, y) => { if (x < m.x0) m.x0 = x; if (x > m.x1) m.x1 = x; if (y < m.y0) m.y0 = y; if (y > m.y1) m.y1 = y; };
  PX.mset = (m, x, y, v = 1) => { if (x >= 0 && y >= 0 && x < W && y < H) { m.d[y * W + x] = v; if (v) grow(m, x, y); } };
  PX.mget = (m, x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? m.d[y * W + x] : 0;

  // scanline fill of a polygon given in NATIVE float coords, sampling pixel centres
  PX.fillN = function (m, pts, v = 1) {
    const n = pts.length; if (n < 3) return m;
    let ymin = 1e9, ymax = -1e9;
    for (const p of pts) { if (p[1] < ymin) ymin = p[1]; if (p[1] > ymax) ymax = p[1]; }
    const j0 = Math.max(0, Math.ceil(ymin - 0.5)), j1 = Math.min(H - 1, Math.floor(ymax - 0.5));
    const X = [];
    for (let j = j0; j <= j1; j++) {
      const y = j + 0.5; X.length = 0;
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const ya = pts[a][1], yb = pts[b][1];
        if ((ya > y) !== (yb > y)) X.push(pts[a][0] + (y - ya) / (yb - ya) * (pts[b][0] - pts[a][0]));
      }
      X.sort((p, q) => p - q);
      for (let k = 0; k + 1 < X.length; k += 2) {
        const i0 = Math.max(0, Math.ceil(X[k] - 0.5)), i1 = Math.min(W - 1, Math.floor(X[k + 1] - 0.5));
        if (i1 < i0) continue;
        m.d.fill(v, j * W + i0, j * W + i1 + 1); grow(m, i0, j); grow(m, i1, j);
      }
    }
    return m;
  };
  // polygon in FRAME coords through a view
  PX.fill = (m, V, poly, v = 1) => PX.fillN(m, poly.map(p => PX.toN(V, p)), v);
  PX.disc = function (m, cx, cy, r, v = 1) { // native coords, pixel-centre sampled
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy <= r * r) PX.mset(m, x, y, v);
    }
    return m;
  };
  PX.count4 = (m, x, y) => PX.mget(m, x - 1, y) + PX.mget(m, x + 1, y) + PX.mget(m, x, y - 1) + PX.mget(m, x, y + 1);
  // clean-up pass: no orphan pixels, no one-pixel spurs, no one-pixel notches
  PX.clean = function (m, passes = 2) {
    if (m.x1 < 0) return m;
    for (let p = 0; p < passes; p++) {
      const add = [], del = [];
      for (let y = m.y0 - 1; y <= m.y1 + 1; y++) for (let x = m.x0 - 1; x <= m.x1 + 1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const v = m.d[y * W + x], c = PX.count4(m, x, y);
        if (v && c <= 1) del.push(y * W + x);
        else if (!v && c >= 3) add.push([x, y]);
      }
      for (const i of del) m.d[i] = 0;
      for (const [x, y] of add) PX.mset(m, x, y, 1);
    }
    return m;
  };
  PX.each = function (m, f) { for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) if (m.d[y * W + x]) f(x, y); };
  PX.paint = function (m, c) { PX.each(m, (x, y) => { B[y * W + x] = c; }); };

  // ------------------------------------------------------------------ lines
  // Bresenham, then the "pixel-perfect" filter that removes L-shaped doubles.
  PX.linePts = function (x0, y0, x1, y1, out = []) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (; ;) {
      const l = out[out.length - 1]; if (!l || l[0] !== x0 || l[1] !== y0) out.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
    }
    return out;
  };
  PX.perfect = function (pts) {
    if (pts.length < 3) return pts;
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
      const lshape = (a[0] === b[0] || a[1] === b[1]) && (c[0] === b[0] || c[1] === b[1]) && a[0] !== c[0] && a[1] !== c[1];
      if (!lshape) out.push(b);
    }
    out.push(pts[pts.length - 1]); return out;
  };
  // polyline in native float coords -> clean 1px stroke points
  PX.polyPts = function (pts) {
    const raw = [];
    for (let i = 1; i < pts.length; i++) PX.linePts(Math.floor(pts[i - 1][0]), Math.floor(pts[i - 1][1]), Math.floor(pts[i][0]), Math.floor(pts[i][1]), raw);
    if (pts.length === 1) raw.push([Math.floor(pts[0][0]), Math.floor(pts[0][1])]);
    return PX.perfect(raw);
  };
  PX.stroke = function (pts, c) { for (const p of PX.polyPts(pts)) PX.set(p[0], p[1], c); };

  // ------------------------------------------------------------------ sprites
  // ASCII sprites: rows of chars, key maps char -> palette name, '.' or ' ' transparent.
  PX.sprite = function (rows, key) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length)), d = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = rows[y][x]; d.push(ch && ch !== '.' && ch !== ' ' && key[ch] !== undefined ? P[key[ch]] : 255); }
    return { w, h, d };
  };
  PX.blit = function (s, x, y, flip = false) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const c = s.d[j * s.w + (flip ? s.w - 1 - i : i)]; if (c !== 255) PX.set(x + i, y + j, c);
    }
  };

  // ------------------------------------------------------------------ dithering
  // ordered 4x4 Bayer, used sparingly (sky band edges only)
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  PX.bayer = (x, y) => (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  // three-step pattern: only 25 / 50 / 75 % so the dither reads as deliberate texture
  PX.dither3 = function (f, x, y) {
    if (f < 0.125) return 0; if (f > 0.875) return 1;
    if (f < 0.375) return ((x & 1) === 0 && (y & 1) === 0) ? 1 : 0;
    if (f < 0.625) return ((x + y) & 1) ? 1 : 0;
    return ((x & 1) === 1 && (y & 1) === 1) ? 0 : 1;
  };

  // ------------------------------------------------------------------ output
  const nat = L.canvas(W, H), ng = nat.getContext('2d'), img = ng.createImageData(W, H);
  PX.nat = nat;
  PX.flush = function () {
    const d = img.data;
    for (let i = 0; i < W * H; i++) { const c = RGB[B[i]]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
    ng.putImageData(img, 0, 0); return nat;
  };
  window.PX = PX;
})();
