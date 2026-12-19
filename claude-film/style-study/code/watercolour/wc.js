// wc.js: a small transparent-watercolour engine for Canvas 2D.
// Model: paper = white; every wash is a Beer-Lambert glaze T = P^d (P = pigment transmittance at unit
// density, d = pigment density per pixel) composited with 'multiply'; the cold-press paper texture is
// multiplied over the finished frame. Techniques taken from watercolour NPR literature:
//  - edge darkening (pigment pooling at the wash border): d *= 1 + k*(mask - blur(mask))      [Curtis 97, Bousseau 06]
//  - pigment density variation from low (turbulent flow) and high (dispersion) frequency noise [Bousseau 06]
//  - granulation: pigment settles in the valleys of the paper height field                     [Curtis 97, Montesdeoca 16]
//  - gaps & overlaps: the reserve and the wash of a shape are displaced by different noise     [Montesdeoca 17]
//  - irregular boundaries: polygon edges displaced by fbm sampled in the shape's REST space,
//    so the edge texture stays locked to the object when it moves (no boil, no crawl).
// Everything is deterministic (seeded hashes), no Math.random / clocks.
(function () {
  const L = LIB, W = 1920, H = 1080, N = 512, NM = 511;
  const WC = { W, H, N };

  // ------------------------------------------------------------------ canvases
  WC.cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // pool of scratch canvases, bucketed by size so filters (blur) only ever touch a canvas about the size in use
  const pool = {};
  WC.pool = function (key, w, h) {
    const bw = Math.max(64, Math.ceil((w + 2) / 64) * 64), bh = Math.max(64, Math.ceil((h + 2) / 64) * 64), k = key + bw + 'x' + bh;
    let c = pool[k];
    if (!c) { c = pool[k] = WC.cv(bw, bh); c.ctx = c.getContext('2d', { willReadFrequently: true }); }
    const g = c.ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
    g.clearRect(0, 0, bw, bh);
    return c;
  };

  // ------------------------------------------------------------------ noise tiles (tileable, 512^2)
  function pn(x, y, P, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = ((xi % P) + P) % P, y0 = ((yi % P) + P) % P, x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
    const a = L.h2(x0, y0, s), b = L.h2(x1, y0, s), c = L.h2(x0, y1, s), d = L.h2(x1, y1, s);
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function normalise(t, std) {
    let m = 0, s = 0; for (let i = 0; i < t.length; i++) m += t[i]; m /= t.length;
    for (let i = 0; i < t.length; i++) s += (t[i] - m) * (t[i] - m); s = Math.sqrt(s / t.length) || 1;
    for (let i = 0; i < t.length; i++) t[i] = Math.min(1, Math.max(0, 0.5 + (t[i] - m) / s * std));
    return t;
  }
  function tile(cell, oct, seed, gain = 0.5, std = 0.17) {
    const t = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0, amp = 1, sum = 0, P = N / cell, f = 1 / cell;
      for (let o = 0; o < oct; o++) { v += amp * pn(x * f, y * f, P, seed + o * 31); sum += amp; amp *= gain; f *= 2; P *= 2; }
      t[y * N + x] = v / sum;
    }
    return normalise(t, std);
  }
  WC.T = {};
  WC.initTiles = function () {
    const T = WC.T;
    T.low = tile(128, 4, 11, 0.55);     // turbulent flow: big soft blotches
    T.low2 = tile(64, 4, 23, 0.55);
    T.mid = tile(16, 3, 37);
    const hi = tile(4, 2, 53);            // dispersion / flocculation speckle
    for (let i = 0; i < hi.length; i++) hi[i] = hi[i] * 0.9 + L.h2(i & NM, i >> 9, 61) * 0.1;
    T.high = normalise(hi, 0.17);
    const gr = tile(4, 2, 71, 0.5, 0.2);  // local granulation for moving shapes
    T.gran = gr;
  };
  WC.sampB = function (T, x, y) { // bilinear, wrapping
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = xi & NM, y0 = yi & NM, x1 = (x0 + 1) & NM, y1 = (y0 + 1) & NM;
    const a = T[y0 * N + x0], b = T[y0 * N + x1], c = T[y1 * N + x0], d = T[y1 * N + x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };

  // ------------------------------------------------------------------ cold-press paper
  // WC.HP: paper height field (screen space, 0..1). WC.paperCv: the paper colour multiplied over the frame.
  WC.initPaper = function () {
    const HP = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = L.vnoise(x / 3.1, y / 3.1, 401), b = L.vnoise(x / 6.3, y / 6.3, 402), c = L.vnoise(x / 13, y / 13, 403);
      const f = L.vnoise(x / 2.2, y / 26, 404); // faint fibres
      let v = 0.42 * a + 0.33 * b + 0.17 * c + 0.08 * f;
      v = v * v * (3 - 2 * v); // rounder bumps
      HP[y * W + x] = v;
    }
    normalise(HP, 0.17);
    const tmp = new Float32Array(W * H), HS = new Float32Array(W * H), R = 3;
    for (let pass = 0; pass < 2; pass++) {
      const src = pass ? HS : HP;
      for (let y = 0; y < H; y++) { let acc = 0; const o = y * W; for (let x = -R; x <= R; x++) acc += src[o + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { tmp[o + x] = acc / (2 * R + 1); acc += src[o + Math.min(W - 1, x + R + 1)] - src[o + Math.max(0, x - R)]; } }
      for (let x = 0; x < W; x++) { let acc = 0; for (let y = -R; y <= R; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { HS[y * W + x] = acc / (2 * R + 1); acc += tmp[Math.min(H - 1, y + R + 1) * W + x] - tmp[Math.max(0, y - R) * W + x]; } }
    }
    normalise(HS, 0.17);
    const GR = new Float32Array(W * H); for (let i = 0; i < W * H; i++) GR[i] = 0.5 * HP[i] + 0.5 * HS[i];
    normalise(GR, 0.17);
    WC.HP = HP; WC.GR = GR;   // GR: where pigment settles (fine tooth + clumps)
    const c = WC.cv(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    const base = [0.975, 0.958, 0.918];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, h = HP[i];
      const em = (HP[Math.max(0, i - W - 1)] - HP[Math.min(W * H - 1, i + W + 1)]); // raking light from top-left
      const lo = (L.vnoise(x / 260, y / 260, 405) - 0.5) * 0.022;
      const nx = (x - 960) / 960, ny = (y - 540) / 540, vig = 1 - 0.085 * Math.pow(nx * nx * 0.8 + ny * ny, 1.3);
      const tone = (1 + (h - 0.5) * 0.06 + em * 0.11 + lo) * vig;
      d[i * 4] = 255 * base[0] * tone; d[i * 4 + 1] = 255 * base[1] * tone; d[i * 4 + 2] = 255 * base[2] * tone; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    WC.paperCv = c;
    return c;
  };

  // ------------------------------------------------------------------ geometry helpers
  // least-squares affine (rest -> current): cur = A * rest + t. Locks textures to a moving shape.
  WC.affine = function (R, C) {
    const n = Math.min(R.length, C.length); let mx = 0, my = 0, mu = 0, mv = 0;
    for (let i = 0; i < n; i++) { mx += R[i][0]; my += R[i][1]; mu += C[i][0]; mv += C[i][1]; }
    mx /= n; my /= n; mu /= n; mv /= n;
    let sxx = 0, sxy = 0, syy = 0, sxu = 0, syu = 0, sxv = 0, syv = 0;
    for (let i = 0; i < n; i++) {
      const x = R[i][0] - mx, y = R[i][1] - my, u = C[i][0] - mu, v = C[i][1] - mv;
      sxx += x * x; sxy += x * y; syy += y * y; sxu += x * u; syu += y * u; sxv += x * v; syv += y * v;
    }
    const det = sxx * syy - sxy * sxy;
    if (Math.abs(det) < 1e-6) return [1, 0, mu - mx, 0, 1, mv - my];
    const a = (sxu * syy - syu * sxy) / det, b = (syu * sxx - sxu * sxy) / det;
    const d = (sxv * syy - syv * sxy) / det, e = (syv * sxx - sxv * sxy) / det;
    return [a, b, mu - a * mx - b * my, d, e, mv - d * mx - e * my];
  };
  WC.inv = function (A) {
    const [a, b, c, d, e, f] = A, det = a * e - b * d || 1e-9;
    const ia = e / det, ib = -b / det, id = -d / det, ie = a / det;
    return [ia, ib, -(ia * c + ib * f), id, ie, -(id * c + ie * f)];
  };
  // subdivide a polyline/polygon (with its rest twin) into ~step px pieces. returns arrays p, r, s(rest arclength)
  WC.subdiv = function (pts, rest, closed, step) {
    rest = rest || pts;
    const P = [], R = [], Sx = []; const n = pts.length, m = closed ? n : n - 1; let s = 0;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n], ra = rest[i], rb = rest[(i + 1) % n];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]);
      const k = Math.max(1, Math.ceil(len / step));
      for (let j = 0; j < k; j++) {
        const u = j / k;
        P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
        R.push([ra[0] + (rb[0] - ra[0]) * u, ra[1] + (rb[1] - ra[1]) * u]);
        Sx.push(s + rl * u);
      }
      s += rl;
    }
    if (!closed) { P.push(pts[n - 1].slice()); R.push(rest[n - 1].slice()); Sx.push(s); }
    return { P, R, S: Sx, len: s };
  };
  function normals(P, closed) {
    const n = P.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1;
      out.push([-dy / l, dx / l]);
    }
    return out;
  }
  WC.normals = normals;
  // hand-painted boundary: displace along the normal by fbm sampled at the REST position (stable in time)
  WC.orient = P => (WC.area(P) < 0 ? P.slice().reverse() : P);   // same winding for every ring: nonzero fill = union
  WC.area = function (P) { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]); return a / 2; };
  // wob: low-frequency hand wobble (a ruled line drawn freehand); bias: outward offset (px)
  WC.rough = function (poly, rest, amp, seed, freq = 1 / 34, step = 2.5, closed = true, wob = 0, bias = 0) {
    if (amp <= 0 && !wob && !bias) return poly;
    const sd = WC.subdiv(poly, rest, closed, step), nm = normals(sd.P, closed);
    const sg = closed && WC.area(sd.P) < 0 ? -1 : 1;
    return sd.P.map((p, i) => {
      const r = sd.R[i];
      let o = (L.fbm(r[0] * freq, r[1] * freq, seed, 4) - 0.5) * 2.6 * amp + bias * sg;
      if (wob) o += (L.vnoise(r[0] / 150, r[1] / 150, seed + 3) - 0.5) * 2 * wob;
      return [p[0] + nm[i][0] * o, p[1] + nm[i][1] * o];
    });
  };
  WC.circle = function (cx, cy, r, n = 18, rot = 0) { const o = []; for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  WC.rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  // ------------------------------------------------------------------ the wash
  // sp: polys[], rest[] (same structure, REST pose; locks noise), aff (rest->cur affine for textures),
  //     holes[] (reserved paper), amp/freq/seed (boundary), soft (wet edge blur px),
  //     pig [r,g,b] transmittance, dens, tl/th (turbulence/dispersion), ts (texture scale), tseed,
  //     gran (granulation), gloc (granulation from local tile instead of the paper),
  //     e1/r1 (narrow pooled rim), e2/r2 (wide rim), dfield(X,Y)->mult, dcv(g,x0,y0) draws a density
  //     modulator (alpha), light {x,y,d,ds,lit,shade,pig}, alpha, comp, clip [x0,y0,x1,y1], noRough
  const L_ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  WC.wash = function (dst, sp) {
    const amp = sp.amp ?? 1.4, r1 = sp.r1 ?? 1.6, r2 = sp.r2 ?? 10;
    const pad = Math.ceil(amp * 3 + (sp.wob || 0) * 2 + Math.abs(sp.bias || 0) + (sp.soft || 0) * 3 + r2 * 2.2 + 6 + (sp.light ? sp.light.ds || 0 : 0) + (sp.form ? sp.form.r * 2 : 0));
    const seed = sp.seed | 0;
    const polys = sp.noRough ? sp.polys : sp.polys.map((p, k) => WC.rough(p, sp.rest ? sp.rest[k] : p, amp, seed + k * 13, sp.freq, 2.5, true, sp.wob || 0, sp.bias || 0));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of polys) for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[0] > x1) x1 = q[0]; if (q[1] > y1) y1 = q[1]; }
    const cl = sp.clip || [0, 0, W, H];
    x0 = Math.max(cl[0], Math.floor(x0 - pad)); y0 = Math.max(cl[1], Math.floor(y0 - pad));
    x1 = Math.min(cl[2], Math.ceil(x1 + pad)); y1 = Math.min(cl[3], Math.ceil(y1 + pad));
    const w = x1 - x0, h = y1 - y0; if (w <= 2 || h <= 2) return null;
    const mc = WC.pool('m', w, h), mg = mc.ctx;
    mg.setTransform(1, 0, 0, 1, -x0, -y0); mg.fillStyle = '#fff'; mg.beginPath();
    for (const p of polys) L.trace(mg, WC.orient(p), true);
    mg.fill('nonzero');
    if (sp.holes && sp.holes.length) { mg.globalCompositeOperation = 'destination-out'; mg.beginPath(); for (const p of sp.holes) L.trace(mg, p, true); mg.fill(); mg.globalCompositeOperation = 'source-over'; }
    let Mc = mc;
    if (sp.soft) { const sc = WC.pool('s', w, h); sc.ctx.filter = `blur(${sp.soft}px)`; sc.ctx.drawImage(mc, 0, 0, w, h, 0, 0, w, h); Mc = sc; }
    const b1 = WC.pool('b1', w, h); b1.ctx.filter = `blur(${r1}px)`; b1.ctx.drawImage(Mc, 0, 0, w, h, 0, 0, w, h);
    const b2 = WC.pool('b2', w, h); b2.ctx.filter = `blur(${r2}px)`; b2.ctx.drawImage(Mc, 0, 0, w, h, 0, 0, w, h);
    const M = Mc.ctx.getImageData(0, 0, w, h).data, B1 = b1.ctx.getImageData(0, 0, w, h).data, B2 = b2.ctx.getImageData(0, 0, w, h).data;
    const Fm = sp.form; let B3 = null, flx = 0, fly = 0, fd = 0, fsl = null, fca = 1, fsa = 0, hiPts = null;
    if (Fm) {
      const b3 = WC.pool('b3', w, h); b3.ctx.filter = `blur(${Fm.r}px)`; b3.ctx.drawImage(Mc, 0, 0, w, h, 0, 0, w, h);
      B3 = b3.ctx.getImageData(0, 0, w, h).data; flx = Fm.L[0]; fly = Fm.L[1]; fd = Fm.d;
      fsl = Fm.pig.map(v => Math.log(Math.max(0.004, v)));
      if (Fm.flow) { fca = Math.cos(Fm.flow.ang); fsa = Math.sin(Fm.flow.ang); }
      hiPts = Fm.hi && Fm.hi.pts ? Fm.hi.pts : null;
    }
    const smp = (A, xx, yy) => { xx = Math.round(xx); yy = Math.round(yy); return (xx >= 0 && xx < w && yy >= 0 && yy < h) ? A[((yy * w + xx) << 2) + 3] / 255 : 0; };
    let D = null;
    if (sp.dcv) { const dc = WC.pool('d', w, h); dc.ctx.setTransform(1, 0, 0, 1, -x0, -y0); sp.dcv(dc.ctx); D = dc.ctx.getImageData(0, 0, w, h).data; }
    const out = WC.pool('o', w, h), img = out.ctx.createImageData(w, h), od = img.data;
    const P = sp.pig, l0 = Math.log(Math.max(0.004, P[0])), l1 = Math.log(Math.max(0.004, P[1])), l2 = Math.log(Math.max(0.004, P[2]));
    const dens = sp.dens ?? 1, tl = sp.tl ?? 0.4, th = sp.th ?? 0.07, gran = sp.gran || 0, e1 = sp.e1 ?? 0.85, e2 = sp.e2 ?? 0.3;
    const ch = sp.charge, chl = ch ? ch.pig.map(v => Math.log(Math.max(0.004, v))) : null, chs = ch ? (ch.scale || 0.6) : 0, chox = ch ? (ch.seed || 7) * 53 % 512 : 0;
    const ts = sp.ts ?? 1, tox = ((sp.tseed ?? seed) * 137) % 512, toy = ((sp.tseed ?? seed) * 271) % 512;
    const inv = sp.aff ? WC.inv(sp.aff) : null, dfield = sp.dfield, gloc = !!sp.gloc, tide = sp.tide ? Object.assign({ s: 0.8, c: 0.56, k: 0.25, w: 0.006 }, sp.tide) : null;
    const TL = WC.T.low, TH = WC.T.high, TG = WC.T.gran, HP = WC.GR;
    const Lt = sp.light; let lox = 0, loy = 0, sox = 0, soy = 0, s0 = 0, s1 = 0, s2 = 0, lit = 0, shade = 0;
    if (Lt) {
      lox = Math.round(Lt.x * Lt.d); loy = Math.round(Lt.y * Lt.d); sox = Math.round(-Lt.x * (Lt.ds || Lt.d)); soy = Math.round(-Lt.y * (Lt.ds || Lt.d));
      const SP = Lt.pig || [0.66, 0.6, 0.82]; s0 = Math.log(SP[0]); s1 = Math.log(SP[1]); s2 = Math.log(SP[2]); lit = Lt.lit || 0; shade = Lt.shade || 0;
    }
    const lowK = 0.5 / Math.max(0.5, ts);
    for (let y = 0; y < h; y++) {
      const Y = y0 + y;
      for (let x = 0; x < w; x++) {
        const i = y * w + x, i4 = i << 2, m = M[i4 + 3];
        if (m === 0) continue;
        const X = x0 + x;
        let lx = X, ly = Y;
        if (inv) { lx = inv[0] * X + inv[1] * Y + inv[2]; ly = inv[3] * X + inv[4] * Y + inv[5]; }
        const ux = lx * ts + tox, uy = ly * ts + toy;
        const fx = ux * lowK, fy = uy * lowK, ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
        const xa = ix & NM, xb = (ix + 1) & NM, ya = (iy & NM) << 9, yb = ((iy + 1) & NM) << 9;
        const tL = (TL[ya + xa] * (1 - ax) + TL[ya + xb] * ax) * (1 - ay) + (TL[yb + xa] * (1 - ax) + TL[yb + xb] * ax) * ay;
        const tH = TH[(((uy | 0) & NM) << 9) + ((ux | 0) & NM)];
        let d = dens * (1 + tl * (tL - 0.5) * 2) * (1 + th * (tH - 0.5) * 2);
        if (D) d *= D[i4 + 3] / 255;
        if (tide) {
          const gx = ux * tide.s + 211, gy = uy * tide.s + 77, jx = Math.floor(gx), jy = Math.floor(gy), bx = gx - jx, by = gy - jy;
          const p0 = jx & NM, p1 = (jx + 1) & NM, q0 = (jy & NM) << 9, q1 = ((jy + 1) & NM) << 9, T2 = WC.T.low2;
          const n2 = (T2[q0 + p0] * (1 - bx) + T2[q0 + p1] * bx) * (1 - by) + (T2[q1 + p0] * (1 - bx) + T2[q1 + p1] * bx) * by - tide.c;
          d *= n2 > 0 ? 1 - tide.k * 0.6 : 1 + tide.k * 1.6 * Math.exp(-(n2 * n2) / (tide.w * tide.w));
        }
        if (dfield) d *= dfield(X, Y);
        let fl = 0;
        if (Fm && Fm.flow) {   // brushed: pigment streaks and stroke bands running along the brush direction (drawing-locked)
          const al = ux * fca + uy * fsa, ac = -ux * fsa + uy * fca;
          const st = WC.sampB(WC.T.mid, al * Fm.flow.len, ac * Fm.flow.wid) - 0.5, bd = WC.sampB(WC.T.low2, al * 0.045 + 31, ac * 0.3 + 17);
          fl = Fm.flow.amp * st * 2 + Fm.flow.band * (L_ss(0.47, 0.53, bd) - 0.5);
          d *= 1 + fl;
        }
        const mm = m / 255, ef = 1 + 2 * (e1 * mm * (1 - B1[i4 + 3] / 255) + e2 * mm * (1 - B2[i4 + 3] / 255));
        d *= ef;
        if (gran) {
          const hp = gloc ? TG[((((uy * 0.5) | 0) & NM) << 9) + (((ux * 0.5) | 0) & NM)] : HP[Y * W + X];
          d *= Math.max(0.15, 1 + gran * (0.4 + 1.2 * tL) * (0.5 - hp) * 2);
        }
        let r = d * l0, g = d * l1, b = d * l2;
        if (ch) { // wet-in-wet: a second pigment dropped into the wet wash, soft-edged irregular patches
          const gx = ux * chs + chox, gy = uy * chs + 91, jx = Math.floor(gx), jy = Math.floor(gy), bx = gx - jx, by = gy - jy;
          const p0 = jx & NM, p1 = (jx + 1) & NM, q0 = (jy & NM) << 9, q1 = ((jy + 1) & NM) << 9, T2 = WC.T.low2;
          const n2 = (T2[q0 + p0] * (1 - bx) + T2[q0 + p1] * bx) * (1 - by) + (T2[q1 + p0] * (1 - bx) + T2[q1 + p1] * bx) * by;
          let cd = ch.amt * Math.min(1, Math.max(0, (n2 - (ch.thr ?? 0.5)) * 5)) * (d / dens);
          if (ch.dir) cd *= Math.max(0, Math.min(1, 0.5 + ((X - ch.dir[2]) * ch.dir[0] + (Y - ch.dir[3]) * ch.dir[1])));
          r += cd * chl[0]; g += cd * chl[1]; b += cd * chl[2];
        }
        if (Lt) {
          const xa = x + lox, ya = y + loy, xb = x + sox, yb = y + soy;
          const bt = (xa >= 0 && xa < w && ya >= 0 && ya < h) ? B2[((ya * w + xa) << 2) + 3] / 255 : 0;
          const ba = (xb >= 0 && xb < w && yb >= 0 && yb < h) ? B2[((yb * w + xb) << 2) + 3] / 255 : 0;
          const lv = Math.min(1, Math.max(0, (0.97 - bt) * 1.3)), sv = Math.min(1, Math.max(0, (0.97 - ba) * 1.25));
          const k = 1 - lit * lv; r *= k; g *= k; b *= k;
          const sd = shade * sv * (0.8 + 0.4 * tL);
          r += sd * s0; g += sd * s1; b += sd * s2;
        }
        if (Fm) {
          // second glaze: shadow laid on the side away from the light. Terminator is a hard wet edge in places, a soft bleed in others
          const bt = smp(B3, x + flx * fd, y + fly * fd), ba = smp(B3, x - flx * fd, y - fly * fd);
          const nT = WC.sampB(WC.T.low, ux * 0.9 + 140, uy * 0.9 + 60) - 0.5, nM = WC.sampB(WC.T.mid, ux * 0.7, uy * 0.7 + 200) - 0.5;
          const e = bt - ba + (Fm.tn ?? 0.22) * nT + 0.06 * nM, thr = Fm.thr ?? 0.12;
          const hs = L_ss(0.42, 0.58, WC.sampB(WC.T.low2, ux * (Fm.hsS ?? 0.4) + 333, uy * (Fm.hsS ?? 0.4) + 99));
          const hsx = hs * (Fm.hard ?? 1), ww = 0.2 * (1 - hsx) + 0.028 * hsx;
          const cov = L_ss(thr - ww, thr + ww, e);
          if (cov > 0.001 || hsx > 0.01) {
            const pool = hsx * (Fm.pool ?? 0.9) * Math.exp(-Math.pow((e - thr - 0.04) / 0.05, 2));
            const sd = (Fm.dens * cov * (0.85 + 0.3 * tL) * (1 + 0.6 * fl) + pool * Fm.dens) * (0.6 + 0.4 * ef);
            r += sd * fsl[0]; g += sd * fsl[1]; b += sd * fsl[2];
          }
          if (Fm.hi) {   // bare paper left on the lit edge: small broken spots
            const Hh = Fm.hi, b1t = smp(B1, x + flx * Hh.w, y + fly * Hh.w);
            let wgt = 1;
            if (hiPts) { wgt = 0; for (const q of hiPts) { const dd = Math.hypot(lx - q[0], ly - q[1]); wgt = Math.max(wgt, L_ss(q[2], q[2] * 0.45, dd)); } }
            if (wgt > 0) {
              const nh = WC.sampB(WC.T.mid, ux * 1.3 + 50, uy * 1.3 + 9);
              const kk = 1 - (Hh.amt ?? 1) * wgt * L_ss(0.62, 0.38, b1t) * L_ss(Hh.thr, Hh.thr + 0.07, nh) * mm;
              r *= kk; g *= kk; b *= kk;
            }
          }
        }
        od[i4] = 255 * Math.exp(r); od[i4 + 1] = 255 * Math.exp(g); od[i4 + 2] = 255 * Math.exp(b); od[i4 + 3] = m;
      }
    }
    out.ctx.putImageData(img, 0, 0);
    dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0);
    dst.globalCompositeOperation = sp.comp || 'multiply'; dst.globalAlpha = sp.alpha ?? 1;
    dst.drawImage(out, 0, 0, w, h, x0, y0, w, h); dst.restore();
    return { polys, x0, y0, w, h };
  };

  // ------------------------------------------------------------------ line work
  // variable-width stroke polygon from a centreline and per-point widths
  WC.ribbon = function (P, Wd) {
    const n = P.length; if (n < 2) return null;
    const nm = normals(P, false), Lf = [], Rt = [];
    for (let i = 0; i < n; i++) { const w = Wd[i] / 2; Lf.push([P[i][0] + nm[i][0] * w, P[i][1] + nm[i][1] * w]); Rt.push([P[i][0] - nm[i][0] * w, P[i][1] - nm[i][1] * w]); }
    return Lf.concat(Rt.reverse());
  };
  // broken sepia underdrawing / pen line. o: rest, closed, w, a, col, seed, amp, gap(0..1), gapLen, press, double, comp
  WC.ink = function (g, pts, o) {
    if (!pts || pts.length < 2) return;
    const closed = !!o.closed, seed = o.seed | 0, step = o.step || 2.2;
    const sd = WC.subdiv(pts, o.rest || pts, closed, step), nm = normals(sd.P, closed);
    const amp = o.amp ?? 1.1, gap = o.gap ?? 0.3, gl = o.gapLen || 46, press = o.press ?? 0.7, w0 = o.w || 1.4;
    const col = o.col || [0.36, 0.25, 0.18], a = o.a ?? 0.8;
    const passes = o.double ? 2 : 1;
    g.save(); g.globalCompositeOperation = o.comp || 'multiply';
    for (let pass = 0; pass < passes; pass++) {
      const ps = seed + pass * 101, off = pass ? (o.doubleOff ?? 1.3) : 0;
      const pts2 = sd.P.map((p, i) => {
        const r = sd.R[i], d = (L.fbm(r[0] / 21, r[1] / 21, ps + 5, 3) - 0.5) * 2.4 * amp + off;
        return [p[0] + nm[i][0] * d, p[1] + nm[i][1] * d];
      });
      const vis = sd.S.map(s => L.fbm(s / gl, 0.5, ps + 9, 3) > (pass ? gap + 0.22 : gap));
      // a folded limb makes its outline cross itself: drop the little loop instead of inking it
      const n3 = pts2.length, segX = (a, b, c, d) => { const r1 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), r2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]), r3 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]), r4 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]); return r1 * r2 < 0 && r3 * r4 < 0; };
      for (let i = 2; i < n3 - 1; i++) for (let j = Math.max(0, i - 60); j < i - 1; j++) if (segX(pts2[j], pts2[j + 1], pts2[i], pts2[i + 1])) { for (let k = j + 1; k <= i; k++) vis[k] = false; break; }
      if (o.keepEnds && !pass) { for (let i = 0; i < 3 && i < vis.length; i++) vis[i] = true; }
      let run = [];
      const flush = () => {
        if (run.length >= 3) {
          const n = run.length, P = run.map(k => pts2[k]);
          const Wd = run.map((k, j) => {
            const pr = 1 - press + press * 2 * L.fbm(sd.S[k] / 26, 3.5, ps + 3, 2);
            const tp = Math.min(1, Math.min(j, n - 1 - j) / 3.5);
            return Math.max(0.35, w0 * pr * (0.35 + 0.65 * tp));
          });
          const rb = WC.ribbon(P, Wd);
          if (rb) { g.fillStyle = `rgba(${255 * col[0] | 0},${255 * col[1] | 0},${255 * col[2] | 0},${pass ? a * 0.42 : a})`; g.beginPath(); L.trace(g, rb, true); g.fill(); }
        }
        run = [];
      };
      const n2 = pts2.length; let st = 0;
      if (closed) { st = vis.indexOf(false); if (st < 0) st = 0; }
      for (let j = 0; j < n2; j++) { const i = (st + j) % n2; if (vis[i]) run.push(i); else flush(); }
      flush();
      if (!o.double) break;
    }
    g.restore();
  };
  // calligraphic brush stroke (tapered, pressure from a width function u->w)
  WC.brush = function (g, pts, wf, col, a, comp, rough) {
    if (pts.length < 2) return;
    const n = pts.length, Wd = pts.map((p, i) => wf(i / (n - 1)));
    let P = pts;
    const rb = WC.ribbon(P, Wd); if (!rb) return;
    const poly = rough ? WC.rough(rb, rough.rest || rb, rough.amp, rough.seed, 1 / 9, 1.5) : rb;
    g.save(); g.globalCompositeOperation = comp || 'multiply';
    g.fillStyle = `rgba(${255 * col[0] | 0},${255 * col[1] | 0},${255 * col[2] | 0},${a})`;
    g.beginPath(); L.trace(g, poly, true); g.fill(); g.restore();
  };
  WC.quad = function (a, c, b, n = 10) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return o; };

  window.WC = WC;
})();
