// engine.js — "Soft Pastel on Dark Paper": the medium.
// A pastel mark is a stroke stamp (pressure map: striations, ragged stick ends, pressure ramps) laid along a
// path into a pass layer; the layer's alpha is pressure. A pass is then "pressed into the paper": pigment is
// deposited only where the paper's tooth (a cached height map) rises above (1 - pressure), so light pressure
// catches only the peaks and the dark paper shows through the valleys. The tooth is sampled in each object's
// OWN rest coordinates, so a held or moving drawing carries its grain with it and never shimmers.
// Everything is deterministic: seeds only, no clocks.
(function () {
  const L = window.LIB, E = {};
  // every working canvas is a CPU (software) canvas: stamps are sampled into CPU scratch layers thousands of times
  // per drawing, and a GPU-backed source would be read back on each draw.
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; };
  E.canvas = cvs;
  const W = 1920, H = 1080;
  E.W = W; E.H = H;

  // ------------------------------------------------------------------ paper tooth (tileable height map)
  const TN = 1024, TM = TN - 1;
  let T, GX, GY, RL;
  const hp = (x, y, px, py, s) => L.h2(((x % px) + px) % px, ((y % py) + py) % py, s);
  function vnp(x, y, px, py, s) { // periodic value noise; period px, py in lattice units
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hp(xi, yi, px, py, s), b = hp(xi + 1, yi, px, py, s), c = hp(xi, yi + 1, px, py, s), d = hp(xi + 1, yi + 1, px, py, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  // periodic anisotropic felt: noise stretched along one direction, sampled on a rotated lattice that tiles TN
  function fibre(x, y, s) { const u = (x + y) / 8, v = (y - x) / 2; return vnp(u, v, TN / 8, TN / 2, s); }
  E.buildTooth = function () {
    const raw = new Float32Array(TN * TN);
    const NC = 256, cs = TN / NC; // faint mesh cells ~4 px
    const cx = new Float32Array(NC * NC), cy = new Float32Array(NC * NC);
    for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { cx[j * NC + i] = (i + 0.5 + (L.h2(i, j, 71) - 0.5) * 0.78) * cs; cy[j * NC + i] = (j + 0.5 + (L.h2(i, j, 72) - 0.5) * 0.78) * cs; }
    for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) {
      const ci = Math.floor(x / cs), cj = Math.floor(y / cs);
      let f1 = 1e9, f2 = 1e9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = ci + di, jj = cj + dj, wi = (ii + NC) % NC, wj = (jj + NC) % NC;
        const px = cx[wj * NC + wi] + (ii - wi) * cs, py = cy[wj * NC + wi] + (jj - wj) * cs;
        const ddx = x + 0.5 - px, ddy = y + 0.5 - py, d = ddx * ddx + ddy * ddy;
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
      }
      const ridge = Math.sqrt(f2) - Math.sqrt(f1);
      const hc = 1 - Math.min(1, ridge / (cs * 0.55)); // faint laid-felt mesh
      const grit = 0.42 * L.h2(x, y, 6) + 0.38 * vnp(x / 2, y / 2, TN / 2, TN / 2, 5) + 0.2 * vnp(x / 4, y / 4, TN / 4, TN / 4, 13);
      const fib = 0.5 * fibre(x, y, 7) + 0.5 * fibre(y, -x, 8); // felt fibres, two crossing directions
      const low = 0.55 * vnp(x / 64, y / 64, 16, 16, 9) + 0.3 * vnp(x / 32, y / 32, 32, 32, 10) + 0.15 * vnp(x / 128, y / 128, 8, 8, 11);
      raw[y * TN + x] = 0.12 * hc + 0.58 * grit + 0.17 * fib + 0.13 * low;
    }
    // equalise to a uniform distribution: coverage == pressure
    const B = 4096, hist = new Uint32Array(B);
    let mn = 1e9, mx = -1e9; for (let i = 0; i < raw.length; i++) { if (raw[i] < mn) mn = raw[i]; if (raw[i] > mx) mx = raw[i]; }
    const q = v => Math.min(B - 1, Math.floor((v - mn) / (mx - mn) * B));
    for (let i = 0; i < raw.length; i++) hist[q(raw[i])]++;
    const cdf = new Float32Array(B); let acc = 0; for (let b = 0; b < B; b++) { acc += hist[b]; cdf[b] = acc / raw.length; }
    T = new Float32Array(TN * TN); for (let i = 0; i < raw.length; i++) T[i] = cdf[q(raw[i])];
    GX = new Float32Array(TN * TN); GY = new Float32Array(TN * TN); RL = new Float32Array(TN * TN);
    for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) {
      const i = y * TN + x;
      const gx = (T[y * TN + ((x + 1) & TM)] - T[y * TN + ((x - 1) & TM)]) * 0.5, gy = (T[((y + 1) & TM) * TN + x] - T[((y - 1) & TM) * TN + x]) * 0.5;
      GX[i] = gx * 4; GY[i] = gy * 4;
      RL[i] = -(gx + gy) * 1.2; // relief lit from the top-left
    }
    E.T = T;
  };

  // ------------------------------------------------------------------ the dark pastel paper (screen space)
  E.PAPER = [38, 42, 57];
  E.GAIN = 1.28; // global hand pressure
  E.buildPaper = function () {
    const c = cvs(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, P = E.PAPER;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ti = (y & TM) * TN + (x & TM);
      const m = L.fbm(x / 420, y / 420, 3, 3) - 0.5, m2 = L.fbm(x / 90, y / 90, 4, 2) - 0.5;
      const lum = 1 + m * 0.10 + m2 * 0.05 + RL[ti] * 0.07 + (T[ti] - 0.5) * 0.06;
      const warm = (L.fbm(x / 600, y / 600, 12, 2) - 0.5) * 6;
      const i = (y * W + x) * 4;
      d[i] = P[0] * lum + warm; d[i + 1] = P[1] * lum; d[i + 2] = P[2] * lum - warm * 0.5; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  };

  // ------------------------------------------------------------------ stroke stamps (pressure maps)
  // side: the stick laid on its side (broad, striated, angled ragged ends). tip: the stick's edge/point
  // (tapered). dab: a pressed-in blob. smudge: a finger-soft ellipse.
  const K = {
    side: { w: 192, h: 40, n: 16, cols: 4, x: 0, y: 0 },
    tip: { w: 160, h: 18, n: 16, cols: 4, x: 0, y: 160 },
    dab: { w: 56, h: 56, n: 8, cols: 8, x: 0, y: 232 },
    smudge: { w: 112, h: 56, n: 4, cols: 4, x: 0, y: 288 },
  };
  E.K = K;
  const AW = 768, AH = 344;
  let ATLAS;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function n1(x, s) { return L.vnoise(x, 0.37, s); }
  E.buildStamps = function () {
    const c = cvs(AW, AH), g = c.getContext('2d'), img = g.createImageData(AW, AH), d = img.data;
    const put = (x, y, a) => { const i = (y * AW + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.max(0, Math.min(255, a * 255)); };
    for (const kind of Object.keys(K)) {
      const k = K[kind];
      for (let v = 0; v < k.n; v++) {
        const ox = k.x + (v % k.cols) * k.w, oy = k.y + Math.floor(v / k.cols) * k.h, r = L.rng('stamp' + kind + v), s = 100 + v * 13 + kind.length * 7;
        // per-stamp parameters
        const a0 = (r() - 0.5) * 0.16, a1 = (r() - 0.5) * 0.16, pin = 0.3 + r() * 0.55, pout = 0.15 + r() * 0.5, rin = 0.06 + r() * 0.22, rout = 0.08 + r() * 0.3;
        const grooves = []; const ng = kind === 'side' ? 2 + Math.floor(r() * 3) : 1; for (let gI = 0; gI < ng; gI++) grooves.push([r() * 1.8 - 0.9, 0.04 + r() * 0.07, 0.35 + r() * 0.35]);
        const crispSide = r() < 0.35 ? (r() < 0.5 ? -1 : 1) : 0;
        for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) {
          const u = (x + 0.5) / k.w, vv = ((y + 0.5) / k.h) * 2 - 1;
          let a = 0;
          if (kind === 'side') {
            const u0 = 0.015 + a0 * vv + (n1(vv * 5, s) - 0.5) * 0.05, u1 = 0.985 + a1 * vv + (n1(vv * 5, s + 1) - 0.5) * 0.05;
            const inside = sstep(u0 - 0.006, u0 + 0.006, u) * (1 - sstep(u1 - 0.006, u1 + 0.006, u));
            const along = (pin + (1 - pin) * sstep(u0, u0 + rin, u)) * (1 - (1 - pout) * sstep(u1 - rout, u1, u)) * (0.86 + 0.14 * n1(u * 4, s + 2));
            let str = 0.74 + 0.26 * n1(vv * 9, s + 3) + 0.1 * (n1(vv * 23, s + 4) - 0.5);
            for (const [gc, gw, gd] of grooves) str *= 1 - gd * Math.exp(-((vv - gc) * (vv - gc)) / (gw * gw));
            const av = Math.abs(vv), edge = crispSide && Math.sign(vv) === crispSide ? (av < 0.96 ? 1 : 0.2) : sstep(1.0, 0.72 + n1(u * 6, s + 5) * 0.2, av);
            a = inside * along * str * edge;
          } else if (kind === 'tip') {
            const hw = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.01) / 0.98)))), 0.42) * (0.9 + 0.1 * n1(u * 5, s));
            const edge = sstep(hw, hw * 0.62, Math.abs(vv));
            const along = (pin + (1 - pin) * sstep(0, rin + 0.1, u)) * (1 - (1 - pout) * sstep(1 - rout - 0.1, 1, u));
            let str = 0.8 + 0.2 * n1(vv * 6, s + 3); for (const [gc, gw, gd] of grooves) str *= 1 - gd * 0.6 * Math.exp(-((vv - gc) * (vv - gc)) / (gw * gw * 2));
            a = edge * along * str;
          } else if (kind === 'dab') {
            const dx = u * 2 - 1, dy = vv, ang = Math.atan2(dy, dx), dd = Math.hypot(dx, dy * (1.05 + r() * 0.0));
            const rad = 0.7 + 0.14 * (L.vnoise(Math.cos(ang) * 1.6 + 3, Math.sin(ang) * 1.6 + 3, s) - 0.5) * 2 + 0.06 * (L.vnoise(Math.cos(ang) * 5 + 9, Math.sin(ang) * 5, s + 1) - 0.5) * 2;
            a = sstep(rad, rad - 0.2, dd) * (0.9 + 0.1 * L.vnoise(dx * 4, dy * 4, s + 2));
          } else { // smudge
            const dx = u * 2 - 1, dy = vv, dd = dx * dx + dy * dy;
            a = Math.exp(-dd * 3.2) * (1 - sstep(0.85, 1, Math.sqrt(dd))) * (0.9 + 0.1 * L.vnoise(dx * 2, dy * 2, s));
          }
          put(ox + x, oy + y, a);
        }
      }
    }
    g.putImageData(img, 0, 0); ATLAS = c;
  };
  const TINT = {};
  function tinted(col) {
    let c = TINT[col]; if (c) return c;
    c = cvs(AW, AH); const g = c.getContext('2d');
    g.drawImage(ATLAS, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, AW, AH);
    return (TINT[col] = c);
  }

  // ------------------------------------------------------------------ views (camera): screen = z * scene + t
  E.view = function (cam) { const z = cam.zoom; return { z, tx: 960 - cam.cx * z, ty: 540 - cam.cy * z, cam }; };

  // draw one stroke (pts in CURRENT scene coords) into context g under view V
  E.drawStroke = function (g, V, st) {
    const k = K[st.k], atlas = tinted(st.col), vi = st.v % k.n;
    const sx0 = k.x + (vi % k.cols) * k.w, sy0 = k.y + Math.floor(vi / k.cols) * k.h;
    const pts = st.pts, z = V.z, w = st.w;
    let p = st.p;
    const segs = [];
    if (pts.length === 2) segs.push([pts[0], pts[1], 0, 1]);
    else {
      let tot = 0; const cum = [0];
      for (let i = 1; i < pts.length; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(tot); }
      if (tot < 1e-6) return;
      for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i], cum[i - 1] / tot, cum[i] / tot]);
    }
    while (p > 0.001) {
      g.globalAlpha = Math.min(1, p);
      for (const [a, b, f0, f1] of segs) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6, nx = -dy / l * w, ny = dx / l * w;
        g.setTransform(z * dx, z * dy, z * nx, z * ny, z * a[0] + V.tx, z * a[1] + V.ty);
        const sw = Math.max(0.5, (f1 - f0) * k.w);
        g.drawImage(atlas, sx0 + f0 * k.w, sy0, sw, k.h, 0, -0.5, 1, 1);
      }
      p -= 1;
    }
  };

  // ------------------------------------------------------------------ passes
  const SCR = cvs(W, H), SG = SCR.getContext('2d', { willReadFrequently: true });
  const SCR2 = cvs(W, H), SG2 = SCR2.getContext('2d', { willReadFrequently: true });
  const SM = cvs(64, 64), SMG = SM.getContext('2d');
  // erase polygons (scene coords) from a layer: pigment never sits behind a silhouette
  E.knockout = function (g, V, polys, grow = 0) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.beginPath();
    for (const poly of polys) { g.moveTo(poly[0][0] * V.z + V.tx, poly[0][1] * V.z + V.ty); for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0] * V.z + V.tx, poly[i][1] * V.z + V.ty); g.closePath(); }
    g.fillStyle = '#000'; g.fill('nonzero'); if (grow) { g.lineWidth = grow * 2; g.strokeStyle = '#000'; g.stroke(); } g.restore();
  };
  E.stats = { passes: 0, strokes: 0, px: 0 };
  E.tick = null; // optional profiling hook (set only by a test harness)
  // tooth map: screen pixel -> tooth uv. For a part with rest->current affine A, uv = V(rest) = V A^-1 V^-1 screen.
  E.toothMap = function (V, A) {
    if (!A) return [1, 0, 0, 1, 0, 0];
    // A = [a,b,c,d,e,f]: cur = (a x + c y + e, b x + d y + f). Inverse:
    const det = A[0] * A[3] - A[1] * A[2];
    const ia = A[3] / det, ib = -A[1] / det, ic = -A[2] / det, id = A[0] / det, ie = -(ia * A[4] + ic * A[5]), iF = -(ib * A[4] + id * A[5]);
    // screen -> scene: x' = (s - t)/z ; rest = Ainv x' ; uv = z rest + t
    const z = V.z;
    const e0 = -V.tx / z, f0 = -V.ty / z; // scene = s/z + (e0,f0)
    // rest = Ainv (s/z + e0f0) = (ia/z) sx + (ic/z) sy + (ia e0 + ic f0 + ie) ...
    const ra = ia / z, rb = ib / z, rc = ic / z, rd = id / z, re = ia * e0 + ic * f0 + ie, rf = ib * e0 + id * f0 + iF;
    return [ra * z, rb * z, rc * z, rd * z, re * z + V.tx, rf * z + V.ty];
  };
  // opt: gain, soft, bias, blend(0..1 tooth flattened by finger), blur(px), dir [dx,dy] (stroke direction, for
  // the directional bite of the tooth), dirK, amax, relief, clip [polys scene], comp, alpha, tm (tooth map), pad
  E.pass = function (target, V, strokes, opt) {
    if (!strokes.length && !opt.extra) return;
    const z = V.z, blur = opt.blur || 0, pad = (opt.pad || 0) + blur * 2.5 + 3;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const st of strokes) for (const p of st.pts) {
      const sx = p[0] * z + V.tx, sy = p[1] * z + V.ty, r = st.w * z * 0.6 + 2;
      if (sx - r < x0) x0 = sx - r; if (sx + r > x1) x1 = sx + r; if (sy - r < y0) y0 = sy - r; if (sy + r > y1) y1 = sy + r;
    }
    if (opt.extra) { const b = opt.extra.bbox; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    const bx = Math.max(0, Math.floor(x0 - pad)), by = Math.max(0, Math.floor(y0 - pad)), ex = Math.min(W, Math.ceil(x1 + pad)), ey = Math.min(H, Math.ceil(y1 + pad));
    const bw = ex - bx, bh = ey - by; if (bw <= 0 || bh <= 0) return;
    const tk = E.tick; tk && tk('pre');
    SG.setTransform(1, 0, 0, 1, 0, 0); SG.globalCompositeOperation = 'source-over'; SG.globalAlpha = 1; SG.clearRect(bx, by, bw, bh);
    SG.save();
    if (opt.clip) {
      SG.beginPath();
      for (const poly of opt.clip) { SG.moveTo(poly[0][0] * z + V.tx, poly[0][1] * z + V.ty); for (let i = 1; i < poly.length; i++) SG.lineTo(poly[i][0] * z + V.tx, poly[i][1] * z + V.ty); SG.closePath(); }
      SG.clip(opt.clipRule || 'nonzero');
    }
    for (const st of strokes) E.drawStroke(SG, V, st);
    if (opt.extra) { SG.setTransform(1, 0, 0, 1, 0, 0); SG.globalAlpha = 1; opt.extra.draw(SG); }
    SG.restore(); tk && tk('strokes');
    E.stats.passes++; E.stats.strokes += strokes.length; E.stats.px += bw * bh;
    let src = SG, srcC = SCR;
    if (opt.smear) { // finger-blend dragged sideways: squeeze x, blur, stretch back
      const kx = opt.smear[0], sb = opt.smear[1], sw = Math.max(1, Math.ceil(bw / kx));
      if (SM.width < sw + 4 || SM.height < bh + 4) { SM.width = Math.max(SM.width, sw + 4); SM.height = Math.max(SM.height, bh + 4); }
      SMG.setTransform(1, 0, 0, 1, 0, 0); SMG.clearRect(0, 0, sw + 4, bh + 4); SMG.save(); SMG.beginPath(); SMG.rect(0, 0, sw + 4, bh + 4); SMG.clip(); SMG.filter = `blur(${sb}px)`; SMG.drawImage(SCR, bx, by, bw, bh, 0, 0, sw, bh); SMG.filter = 'none'; SMG.restore();
      SG2.setTransform(1, 0, 0, 1, 0, 0); SG2.globalAlpha = 1; SG2.globalCompositeOperation = 'source-over'; SG2.clearRect(bx, by, bw, bh);
      SG2.drawImage(SM, 0, 0, sw, bh, bx, by, bw, bh); src = SG2; srcC = SCR2;
    } else if (blur > 0) {
      SG2.setTransform(1, 0, 0, 1, 0, 0); SG2.globalCompositeOperation = 'source-over'; SG2.globalAlpha = 1; SG2.clearRect(bx, by, bw, bh);
      // the clip bounds the filter's offscreen layer to the pass box (otherwise the blur runs over the whole frame)
      SG2.save(); SG2.beginPath(); SG2.rect(bx, by, bw, bh); SG2.clip();
      SG2.filter = `blur(${blur}px)`; SG2.drawImage(SCR, bx, by, bw, bh, bx, by, bw, bh); SG2.filter = 'none'; SG2.restore();
      src = SG2; srcC = SCR2;
    }
    tk && tk('blur');
    const img = src.getImageData(bx, by, bw, bh); tk && tk('get');
    E.threshold(img, bx, by, bw, bh, opt.tm || [1, 0, 0, 1, 0, 0], opt); tk && tk('thr');
    src.putImageData(img, bx, by); tk && tk('put');
    target.save(); target.setTransform(1, 0, 0, 1, 0, 0);
    target.globalCompositeOperation = opt.comp || 'source-over'; target.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
    target.drawImage(srcC, bx, by, bw, bh, bx, by, bw, bh);
    target.restore(); tk && tk('comp');
    return [bx, by, bw, bh];
  };
  // pressure -> pigment on the tooth
  E.threshold = function (img, bx, by, bw, bh, tm, o) {
    const d = img.data, gain = (o.gain == null ? 1 : o.gain) * E.GAIN, soft = Math.max(0.085, (o.soft == null ? 0.07 : o.soft) * 1.35), bias = o.bias || 0, blend = o.blend || 0;
    const dir = o.dir || [1, 0], dl = Math.hypot(dir[0], dir[1]) || 1, ddx = dir[0] / dl, ddy = dir[1] / dl, kk = o.dirK == null ? 0.12 : o.dirK;
    const amax = (o.amax == null ? 0.97 : o.amax) * 255, relief = o.relief == null ? 0.05 : o.relief, i2s = 1 / (2 * soft);
    const [ta, tb, tc, td, te, tf] = tm;
    for (let y = 0; y < bh; y++) {
      const sy = by + y + 0.5, sx = bx + 0.5;
      let u = ta * sx + tc * sy + te, v = tb * sx + td * sy + tf;
      let i = y * bw * 4;
      for (let x = 0; x < bw; x++, u += ta, v += tb, i += 4) {
        // below ~6% coverage the un-premultiplied colour is too quantised to trust (it gives stray red/yellow specks)
        const A = d[i + 3]; if (A < 16) { if (A) d[i + 3] = 0; continue; }
        const fu = Math.floor(u), fv = Math.floor(v), uu = u - fu, vv = v - fv;
        const xa = fu & TM, ya = fv & TM, xb = (xa + 1) & TM, yb = (ya + 1) & TM, r0 = ya * TN, r1 = yb * TN;
        const h = (T[r0 + xa] * (1 - uu) + T[r0 + xb] * uu) * (1 - vv) + (T[r1 + xa] * (1 - uu) + T[r1 + xb] * uu) * vv;
        const gi = r0 + xa;
        let he = h - kk * (GX[gi] * ddx + GY[gi] * ddy);
        he += (0.5 - he) * blend;
        let c = ((A / 255) * gain - 1 + he + bias + soft) * i2s;
        if (c <= 0) { d[i + 3] = 0; continue; }
        if (c > 1) c = 1; else c = c * c * (3 - 2 * c);
        d[i + 3] = c * amax;
        if (relief) { const rl = 1 + RL[gi] * relief; d[i] *= rl; d[i + 1] *= rl; d[i + 2] *= rl; }
      }
    }
  };

  // ------------------------------------------------------------------ geometry helpers
  E.area = poly => { let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1]); return a / 2; };
  E.centroid = poly => { let x = 0, y = 0; for (const p of poly) { x += p[0]; y += p[1]; } return [x / poly.length, y / poly.length]; };
  // light model for a polygon: l (0..1 along the light direction), rim (near an edge facing the light), top (near an edge facing up)
  E.shader = function (poly, Ld, opt = {}) {
    const n = poly.length, ccw = E.area(poly) > 0; // in y-down screen coords, area>0 means clockwise visually
    const edges = [];
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6;
      // outward normal
      const nx = ccw ? dy / l : -dy / l, ny = ccw ? -dx / l : dx / l;
      edges.push([a, b, dx, dy, l, nx, ny]);
    }
    const c = E.centroid(poly); let mn = 1e9, mx = -1e9;
    for (const p of poly) { const s = (p[0] - c[0]) * Ld[0] + (p[1] - c[1]) * Ld[1]; if (s < mn) mn = s; if (s > mx) mx = s; }
    const rimW = opt.rimW || 10, topW = opt.topW || 10, sky = opt.sky || [0, -1];
    return function (p) {
      const s = ((p[0] - c[0]) * Ld[0] + (p[1] - c[1]) * Ld[1] - mn) / (mx - mn || 1);
      let best = 1e9, bn = null;
      for (const e of edges) {
        const [a, , dx, dy, l, nx, ny] = e;
        let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (l * l); t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = a[0] + dx * t - p[0], qy = a[1] + dy * t - p[1], dd = qx * qx + qy * qy;
        if (dd < best) { best = dd; bn = e; }
      }
      const dist = Math.sqrt(best), nL = bn[5] * Ld[0] + bn[6] * Ld[1], nS = bn[5] * sky[0] + bn[6] * sky[1];
      const inside = L.inside(p, poly);
      const near = inside ? dist : -dist;
      return {
        l: Math.max(0, Math.min(1, s)), d: near,
        rim: Math.max(0, nL) * Math.max(0, 1 - Math.max(0, near) / rimW),
        top: Math.max(0, nS) * Math.max(0, 1 - Math.max(0, near) / topW),
        nx: bn[5], ny: bn[6],
      };
    };
  };
  // hatch: fill a polygon with strokes running at angle `ang` (rest/local coords). Sizes in scene units.
  // o.col(mid, r, info) -> {col, p, w?} or null (skip). Deterministic from o.seed.
  E.hatch = function (poly, o, out = []) {
    const r = L.rng(o.seed), ca = Math.cos(o.ang), sa = Math.sin(o.ang);
    const q = poly.map(p => [p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca]);
    let ya = 1e9, yb = -1e9; for (const p of q) { if (p[1] < ya) ya = p[1]; if (p[1] > yb) yb = p[1]; }
    const over = o.over || 0, ov = o.overlap || [0.1, 0.3], jit = o.jit || 0, nv = K[o.kind].n, minLen = o.minLen || o.len[0] * 0.3;
    const vr = o.viewRect;
    let line = 0;
    for (let Y = ya + o.sp * r() * 0.6; Y < yb; Y += o.sp * (0.75 + 0.5 * r()), line++) {
      const xs = [];
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
        const a = q[j], b = q[i];
        if ((a[1] > Y) !== (b[1] > Y)) xs.push(a[0] + (Y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = xs[k], xb = xs[k + 1];
        let X = xa + (r() * 2 - 1) * over - (o.stagger ? r() * o.len[1] * 0.5 : 0);
        let guard = 0;
        while (X < xb && guard++ < 4000) {
          const len = L.lerp(o.len[0], o.len[1], r());
          let Xe = X + len; const lim = xb + (r() * 2 - 1) * over; if (Xe > lim) Xe = lim;
          const Xs = Math.max(X, xa - over * 1.5);
          const rr = r(), rt = r(), rb = r(), rw = r(), rv = r();
          if (Xe - Xs >= minLen) {
            const yj = Y + (rr - 0.5) * o.sp * 0.45, tilt = (rt - 0.5) * 2 * jit, mx = (Xs + Xe) / 2, hl = (Xe - Xs) / 2;
            const ct = Math.cos(tilt), st = Math.sin(tilt);
            const A = [mx - hl * ct, yj - hl * st], B = [mx + hl * ct, yj + hl * st];
            const back = p => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca];
            const mid = back([mx, yj]);
            const vis = !vr || (mid[0] > vr[0] - 80 && mid[0] < vr[2] + 80 && mid[1] > vr[1] - 80 && mid[1] < vr[3] + 80);
            if (vis) {
              const c = o.col(mid, r, line);
              if (c) {
                let pts;
                if (o.bow) { const bo = (rb - 0.5) * 2 * o.bow * hl; pts = [back(A), back([mx - st * bo, yj + ct * bo]), back(B)]; }
                else pts = [back(A), back(B)];
                out.push({ pts, w: c.w || L.lerp(o.w[0], o.w[1], rw), p: c.p, col: c.col, k: c.k || o.kind, v: Math.floor(rv * nv) });
              }
            }
          }
          X = Xe - len * L.lerp(ov[0], ov[1], r());
          if (Xe >= lim) break;
        }
      }
    }
    return out;
  };
  // resample a closed polygon at spacing ds -> {pts, nrm(outward)}
  E.ring = function (poly, ds) {
    const pts = L.resample(poly, ds, true); if (pts.length > 2) pts.pop();
    const ccw = E.area(poly) > 0, n = pts.length, nrm = [];
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      nrm.push(ccw ? [dy / l, -dx / l] : [-dy / l, dx / l]);
    }
    return { pts, nrm };
  };
  // contour strokes: strokes that follow the outline where pred(normal, point) > 0 (weight scales pressure)
  E.edge = function (poly, o, out = []) {
    const r = L.rng(o.seed), R = E.ring(poly, o.ds || 3), n = R.pts.length, seg = Math.max(2, Math.round(o.len / (o.ds || 3)));
    let i = Math.floor(r() * seg);
    const end = o.open ? n - 1 : n + i;
    while (i < end) {
      const len = Math.max(2, Math.round(seg * (0.7 + 0.6 * r())));
      const mi = (i + (len >> 1)) % n;
      const wgt = o.pred(R.nrm[mi], R.pts[mi]);
      const inset = o.inset + (r() - 0.5) * (o.insetJ || 0), wj = r(), vj = r();
      if (wgt > 0.02) {
        const pts = [];
        for (let k = 0; k <= len; k += Math.max(1, Math.floor(len / 6))) {
          const j = (i + Math.min(k, len)) % n; if (o.open && i + k > n - 1) break;
          pts.push([R.pts[j][0] - R.nrm[j][0] * inset, R.pts[j][1] - R.nrm[j][1] * inset]);
        }
        if (pts.length >= 2) {
          const c = o.col ? o.col(R.pts[mi], wgt, r) : { col: o.color, p: o.p * wgt };
          if (c) out.push({ pts, w: c.w || L.lerp(o.w[0], o.w[1], wj), p: c.p, col: c.col, k: o.kind || 'tip', v: Math.floor(vj * K[o.kind || 'tip'].n) });
        }
      }
      i += Math.max(1, Math.round(len * (1 - (o.overlap == null ? 0.25 : o.overlap) - r() * 0.1)));
    }
    return out;
  };
  // a single path stroke (pastel-pencil line) — pts polyline
  E.line = (pts, w, p, col, v = 0, k = 'tip') => ({ pts, w, p, col, k, v });
  // scumble loop (a curl): a 1.2-turn spiral around c
  E.loop = function (c, rad, r, o) {
    const pts = [], a0 = r() * Math.PI * 2, turns = o.turns || (0.9 + r() * 0.5), n = Math.max(6, Math.round(turns * 10)), dirn = o.cw ? 1 : -1;
    for (let i = 0; i <= n; i++) {
      const u = i / n, ang = a0 + dirn * u * turns * Math.PI * 2, rr = rad * (0.75 + 0.35 * u) * (1 + (r() - 0.5) * 0.12);
      pts.push([c[0] + Math.cos(ang) * rr, c[1] + Math.sin(ang) * rr * (o.squash || 1)]);
    }
    return pts;
  };
  // least-squares affine from point pairs (rest -> cur): [a,b,c,d,e,f]
  E.fitAffine = function (P, Q) {
    let sxx = 0, sxy = 0, syy = 0, sx = 0, sy = 0, n = P.length;
    let bx0 = 0, bx1 = 0, bx2 = 0, by0 = 0, by1 = 0, by2 = 0;
    for (let i = 0; i < n; i++) {
      const [x, y] = P[i], [u, v] = Q[i];
      sxx += x * x; sxy += x * y; syy += y * y; sx += x; sy += y;
      bx0 += x * u; bx1 += y * u; bx2 += u; by0 += x * v; by1 += y * v; by2 += v;
    }
    const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]];
    const solve = (b) => { // Cramer
      const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      const D = det3(M); if (Math.abs(D) < 1e-9) return null;
      const col = (k) => M.map((row, i) => row.map((v, j) => j === k ? b[i] : v));
      return [det3(col(0)) / D, det3(col(1)) / D, det3(col(2)) / D];
    };
    const X = solve([bx0, bx1, bx2]), Y = solve([by0, by1, by2]);
    if (!X || !Y) { // translation only
      let dx = 0, dy = 0; for (let i = 0; i < n; i++) { dx += Q[i][0] - P[i][0]; dy += Q[i][1] - P[i][1]; } return [1, 0, 0, 1, dx / n, dy / n];
    }
    return [X[0], Y[0], X[1], Y[1], X[2], Y[2]];
  };
  E.applyAff = (A, p) => [A[0] * p[0] + A[2] * p[1] + A[4], A[1] * p[0] + A[3] * p[1] + A[5]];
  E.rigidAff = (c0, c1, rot) => { const co = Math.cos(rot), s = Math.sin(rot); return [co, s, -s, co, c1[0] - (co * c0[0] - s * c0[1]), c1[1] - (s * c0[0] + co * c0[1])]; };

  // limb frame from an L.limb polygon: spine mids, unit normals (to the "left" side), half widths
  E.limbFrame = function (poly, capStart, capEnd) {
    const cs = capStart ? 7 : 0, ce = capEnd ? 7 : 0, n = (poly.length - cs - ce) / 2;
    const left = poly.slice(0, n), right = poly.slice(n + ce, n + ce + n).reverse();
    const mid = [], nrm = [], hw = [], cum = [0];
    for (let i = 0; i < n; i++) {
      const a = left[i], b = right[i], dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1e-6;
      mid.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); nrm.push([dx / l, dy / l]); hw.push(l / 2);
      if (i) cum.push(cum[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
    }
    return { n, mid, nrm, hw, cum, len: cum[n - 1] };
  };
  // param (s = arc length at rest, o = -1..1 across) -> point on frame F (using rest arc table R for s->index)
  E.limbAt = function (F, R, s, o) {
    const n = F.n;
    let i, f;
    if (s <= 0) { i = 0; f = s / (R.cum[1] - R.cum[0] || 1); }
    else if (s >= R.len) { i = n - 2; f = 1 + (s - R.len) / (R.cum[n - 1] - R.cum[n - 2] || 1); }
    else { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.cum[m] <= s) lo = m; else hi = m; } i = lo; f = (s - R.cum[lo]) / (R.cum[lo + 1] - R.cum[lo] || 1); }
    const a = F.mid[i], b = F.mid[i + 1], fc = Math.max(0, Math.min(1, f));
    const mx = a[0] + (b[0] - a[0]) * f, my = a[1] + (b[1] - a[1]) * f;
    let nx = F.nrm[i][0] + (F.nrm[i + 1][0] - F.nrm[i][0]) * fc, ny = F.nrm[i][1] + (F.nrm[i + 1][1] - F.nrm[i][1]) * fc; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const hw = F.hw[i] + (F.hw[i + 1] - F.hw[i]) * fc;
    return [mx + nx * o * hw, my + ny * o * hw];
  };
  // the unrolled limb polygon in (s, y px) space, for hatching: y = o * hw
  E.limbUnrolled = function (R, ext = 0) {
    const top = [], bot = [];
    for (let i = 0; i < R.n; i++) { top.push([R.cum[i], R.hw[i]]); bot.push([R.cum[i], -R.hw[i]]); }
    if (ext) { top.unshift([-ext, R.hw[0]]); bot.unshift([-ext, -R.hw[0]]); top.push([R.len + ext, R.hw[R.n - 1]]); bot.push([R.len + ext, -R.hw[R.n - 1]]); }
    return top.concat(bot.reverse());
  };
  E.hwAt = function (R, s) {
    if (s <= 0) return R.hw[0]; if (s >= R.len) return R.hw[R.n - 1];
    let lo = 0, hi = R.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.cum[m] <= s) lo = m; else hi = m; }
    const f = (s - R.cum[lo]) / (R.cum[lo + 1] - R.cum[lo] || 1); return R.hw[lo] + (R.hw[lo + 1] - R.hw[lo]) * f;
  };

  window.PASTEL = E;
})();
