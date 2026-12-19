// paint.js: "First Lights" painted as a transparent-watercolour picture book.
// Background painted once per framing (cached). Figure, props, steam and birds are re-painted on twos,
// with every wash texture and every boundary wobble sampled in the shape's REST pose (locked, no crawl).
// Lights (windows, star) run on ones.
(function () {
  const L = LIB, S = SCENE, W = 1920, H = 1080;
  const cv = document.getElementById('c'), G = cv.getContext('2d');
  WC.initTiles(); WC.initPaper();
  const HP = WC.HP, GR = WC.GR, T = WC.T;
  const ss = (a, b, x) => { const t = L.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hh = (k, s = 0) => L.h2(k, 7, s);

  // ---------------------------------------------------------------- pigments (transmittance at unit density)
  const PG = {
    Y: [0.99, 0.80, 0.36], R: [0.94, 0.42, 0.56], V: [0.56, 0.34, 0.66], B: [0.28, 0.32, 0.68],
    far: [0.74, 0.68, 0.88], far2: [0.80, 0.70, 0.84], mid: [0.33, 0.37, 0.66], mid2: [0.40, 0.36, 0.62],
    winOff: [0.60, 0.55, 0.76], winOn: [0.99, 0.80, 0.40], glow: [1.0, 0.86, 0.62],
    roof: [0.36, 0.32, 0.52], chim: [0.46, 0.34, 0.44], dark: [0.27, 0.23, 0.36],
    ledgeTop: [0.88, 0.80, 0.78], ledgeFace: [0.70, 0.64, 0.72],
    wall: [0.90, 0.70, 0.62], brick: [0.68, 0.38, 0.31], brickD: [0.55, 0.30, 0.28], brickV: [0.64, 0.45, 0.52], brickO: [0.80, 0.50, 0.34],
    shadow: [0.68, 0.62, 0.84],
    pot: [0.84, 0.50, 0.32], potD: [0.66, 0.38, 0.27], leaf: [0.44, 0.62, 0.38], leafD: [0.30, 0.48, 0.34], leafY: [0.66, 0.74, 0.40],
    skin: [0.66, 0.43, 0.30], skinD: [0.54, 0.35, 0.27], hair: [0.21, 0.16, 0.17], lips: [0.56, 0.27, 0.25],
    jacket: [0.82, 0.40, 0.25], jacketD: [0.64, 0.32, 0.26], jshade: [0.72, 0.58, 0.74],
    scarf: [0.96, 0.72, 0.26], scarfD: [0.84, 0.60, 0.36],
    trousers: [0.29, 0.34, 0.54], trousersD: [0.23, 0.27, 0.44],
    shoe: [0.93, 0.91, 0.91], sole: [0.80, 0.76, 0.74], mug: [0.24, 0.62, 0.60],
    gold: [0.96, 0.76, 0.32], eye: [0.15, 0.11, 0.10], cheek: [0.90, 0.58, 0.58],
    sheet: [0.99, 0.94, 0.91], sheetS: [0.78, 0.76, 0.90], shirt: [0.86, 0.34, 0.27], shirtS: [0.66, 0.44, 0.58],
  };
  const SEP = [0.40, 0.27, 0.20];      // sepia underdrawing
  const INKD = [0.24, 0.19, 0.24];     // dark ink for night silhouettes

  function camOf(mode) {
    const c = S.CAMS[mode] || S.CAMS.wide, z = c.zoom;
    return { mode, z, bz: Math.sqrt(z), cx: c.cx, cy: c.cy, f: p => [(p[0] - c.cx) * z + 960, (p[1] - c.cy) * z + 540], ys: Y => (Y - 540) / z + c.cy, xs: X => (X - 960) / z + c.cx };
  }
  const TP = (C, pts) => pts.map(C.f);

  // ---------------------------------------------------------------- the sky: wet-in-wet glazes, per pixel
  const SKYV = [0, 0.22, 0.42, 0.60, 0.74, 0.86, 1.0];
  const DY = [0.38, 0.22, 0.10, 0.13, 0.28, 0.65, 0.45], DR = [0, 0.17, 0.36, 0.56, 0.62, 0.29, 0.06];
  const DV = [0, 0.36, 0.32, 0.31, 0.06, 0, 0], DB = [1.53, 0.96, 0.48, 0.11, 0.03, 0.01, 0];
  function interp(arr, v) {
    if (v <= 0) return arr[0]; if (v >= 1) return arr[arr.length - 1];
    let k = 0; while (v > SKYV[k + 1]) k++;
    let u = (v - SKYV[k]) / (SKYV[k + 1] - SKYV[k]); u = u * u * (3 - 2 * u);
    return arr[k] + (arr[k + 1] - arr[k]) * u;
  }
  const BLOOMS = [{ x: 905, y: 452, r: 44, s: 1 }, { x: 1488, y: 438, r: 34, s: 2 }];   // soft pale back-runs in the horizon glow
  function paintSky(g, C, resA) {
    const img = g.getImageData(0, 0, W, H), d = img.data, Z = C.z;
    const lnY = PG.Y.map(Math.log), lnR = PG.R.map(Math.log), lnV = PG.V.map(Math.log), lnB = PG.B.map(Math.log);
    // bloom edge radii tabulated per angle (fractal cauliflower edges)
    const bl = BLOOMS.map(b => { const tab = new Float32Array(720); for (let k = 0; k < 720; k++) { const a = k / 720 * Math.PI * 2; tab[k] = b.r * (0.84 + 0.42 * (L.fbm(Math.cos(a) * 2.4 + b.s * 9, Math.sin(a) * 2.4, 900 + b.s, 3) - 0.5) * 2); } return Object.assign({ tab }, b); });
    for (let Y = 0; Y < H; Y++) {
      const ys = C.ys(Y); if (ys > 790) break;
      for (let X = 0; X < W; X++) {
        const xs = C.xs(X);
        if (ys > 770 && ys > 779 + (L.vnoise(xs / 7, 3.3, 77) - 0.5) * 5) continue;
        const v0 = ys / 735;
        const wA = WC.sampB(T.low, xs * 0.33 + 40, ys * 0.42 + 90) - 0.5, wB = WC.sampB(T.low2, xs * 0.55 + 300, ys * 0.7) - 0.5, wC = WC.sampB(T.low, xs * 0.2 + 200, ys * 0.5 + 300) - 0.5;
        let dY = interp(DY, v0 + wA * 0.10 + wB * 0.05), dR = interp(DR, v0 + wB * 0.13 + wA * 0.04), dV = interp(DV, v0 + wC * 0.14 - wB * 0.04), dB = interp(DB, v0 + wA * 0.09 + wC * 0.07);
        const i = Y * W + X, hp = GR[i], th = T.high[((Y & 511) << 9) + (X & 511)], tg = T.gran[(((Y + 77) & 511) << 9) + ((X + 33) & 511)];
        const tm = WC.sampB(T.mid, X * 0.5 + 11, Y * 0.5) - 0.5;
        // granulation: ultramarine settling into the tooth, mostly in the deep indigo at the top; one smooth wash below
        const top = 1 - ss(0.12, 0.5, v0), gm = (0.45 + 0.55 * ss(-0.3, 0.3, wC + 0.6 * wB)) * (0.12 + 0.88 * top);
        const gv = (0.5 - (0.6 * WC.HP[i] + 0.4 * hp)) * 2;
        dB *= Math.max(0.1, 1 + 0.15 * gm * gv + 0.01 * tm * 2 + 0.14 * wC);
        dV *= Math.max(0.1, 1 + 0.12 * gm * gv);
        dR *= 1 + 0.012 * (th - 0.5) * 2 + 0.11 * wB;
        dY *= 1 + 0.01 * (th - 0.5) * 2 - 0.08 * wA;
        let f = 1;
        // back-runs / cauliflower blooms: lighter centre, dark fractal rim where the bloom stopped
        for (const b of bl) {
          const dx = xs - b.x, dy = ys - b.y; if (dx > b.r * 1.5 || dx < -b.r * 1.5 || dy > b.r * 1.5 || dy < -b.r * 1.5) continue;
          const ds = Math.hypot(dx, dy), a = Math.atan2(dy, dx), k = ((a / (Math.PI * 2) + 1) * 720 | 0) % 720;
          const rr = b.tab[k] * (1 + 0.08 * (L.vnoise(ds * 0.12, a * 6, 950 + b.s) - 0.5)), fr = ds / rr;
          // pale, feathered interior; a faint tide line where the water stopped (never a dark ring)
          f *= 0.8 + 0.2 * ss(0.35, 1.04, fr) + 0.07 * Math.exp(-Math.pow((fr - 1.0) / 0.035, 2));
        }
        // tide marks: faint hard-edged contour where a wash dried unevenly
        const tn = WC.sampB(T.low2, xs * 0.45 + 77, ys * 0.45 + 11);
        f *= (tn > 0.665 ? 0.955 : 1) + 0.09 * Math.exp(-Math.pow((tn - 0.665) / 0.0045, 2)) * (tn < 0.665 ? 1 : 0.4);
        // the star: paper left bare, with a soft lifted halo
        const sd = Math.hypot(xs - 1548, ys - 146) * Z;
        if (sd < 60) { const irr = 3.2 + 1.2 * L.vnoise(Math.atan2(ys - 146, xs - 1548) * 2 + 9, 1, 3); f *= ss(irr * 0.7, irr * 1.25, sd) * (1 - 0.32 * Math.exp(-sd * sd / (2 * 15 * 15))); }
        const res = resA[i * 4 + 3] / 255; f *= 1 - res;
        const e0 = f * (dY * lnY[0] + dR * lnR[0] + dV * lnV[0] + dB * lnB[0]);
        const e1 = f * (dY * lnY[1] + dR * lnR[1] + dV * lnV[1] + dB * lnB[1]);
        const e2 = f * (dY * lnY[2] + dR * lnR[2] + dV * lnV[2] + dB * lnB[2]);
        d[i * 4] = 255 * Math.exp(e0); d[i * 4 + 1] = 255 * Math.exp(e1); d[i * 4 + 2] = 255 * Math.exp(e2);
      }
    }
    g.putImageData(img, 0, 0);
  }

  // ---------------------------------------------------------------- background (painted once per framing)
  function windowPolys(C) {
    return S.CITY.wins.map((w, k) => {
      const q = WC.rect(w.x, w.y, w.w, w.h), skew = (hh(k, 3) - 0.5) * 1.6;
      q[0][0] += skew; q[1][0] += skew;
      const sq = TP(C, q);
      return { res: WC.rough(sq, q, 0.55 * C.bz, 3000 + k, 1 / 6, 1.5), glaze: WC.rough(sq, q, 0.8 * C.bz, 5000 + k, 1 / 7, 1.5), w, k };
    });
  }
  function buildBG(mode, heroOn) {
    const C = camOf(mode), Z = C.z, BZ = C.bz;
    const bg = WC.cv(W, H), g = bg.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const WP = windowPolys(C);
    const isLit = o => o.w.lit || (o.w.hero && heroOn);
    const lit = WP.filter(isLit), unlit = WP.filter(o => !isLit(o));
    // reserve (masking fluid) for lit windows: no sky pigment there either
    const rc = WC.cv(W, H), rg = rc.getContext('2d', { willReadFrequently: true });
    rg.fillStyle = '#fff'; rg.beginPath(); for (const o of lit) L.trace(rg, o.res, true); rg.fill();
    paintSky(g, C, rg.getImageData(0, 0, W, H).data);

    const base = (poly, yb, to) => poly.map(p => [p[0], p[1] >= yb ? to : p[1]]);
    // far skyline: one pale wash, softer, fading into haze at its foot
    const far = S.CITY.layers[0].blocks.map(b => base(b.poly, 759, 781));
    const farA = far.filter((p, k) => k % 3 !== 1), farB = far.filter((p, k) => k % 3 === 1);
    const haze = (X, Y) => 1 - 0.5 * ss(560, 770, C.ys(Y));
    WC.wash(g, { polys: farA.map(p => TP(C, p)), rest: farA, pig: PG.far, dens: 1.0, amp: 1.2 * BZ, wob: 2.2 * BZ, tide: { s: 0.5, c: 0.57, k: 0.2, w: 0.006 / BZ }, seed: 101, soft: 0.4, e1: 0.8, e2: 0.35, r1: 1.6 * BZ, r2: 12 * BZ, tl: 0.5, gran: 0.25, dfield: haze, charge: { pig: [0.92, 0.66, 0.74], amt: 0.7, scale: 0.35, seed: 3 } });
    WC.wash(g, { polys: farB.map(p => TP(C, p)), rest: farB, pig: PG.far2, dens: 1.05, amp: 1.2 * BZ, wob: 2.2 * BZ, tide: { s: 0.5, c: 0.57, k: 0.2, w: 0.006 / BZ }, seed: 141, soft: 0.4, e1: 0.8, e2: 0.35, r1: 1.6 * BZ, r2: 12 * BZ, tl: 0.5, gran: 0.25, dfield: haze, charge: { pig: [0.70, 0.72, 0.92], amt: 0.6, scale: 0.35, seed: 5 } });
    // mid skyline: each building its own wash (alternating groups so neighbours overlap / leave slivers)
    const midB = S.CITY.layers[1].blocks;
    const mids = [[], []], restM = [[], []];
    midB.forEach((b, k) => { const p = base(b.poly, 779, 781); mids[k % 2].push(TP(C, p)); restM[k % 2].push(p); });
    const tower = S.CITY.tower, tb = midB.findIndex(b => b.tower);
    if (tower) { mids[tb % 2].push(TP(C, tower.tank), TP(C, tower.roof)); restM[tb % 2].push(tower.tank, tower.roof); }
    const holes = lit.map(o => o.res);
    const haloDcv = gg => { gg.fillStyle = '#fff'; gg.fillRect(-10, -10, W + 20, H + 20); gg.globalCompositeOperation = 'destination-out';
      for (const o of lit) { const c = C.f([o.w.x + o.w.w / 2, o.w.y + o.w.h / 2]), r = 28 * Z; const gr = gg.createRadialGradient(c[0], c[1], 2, c[0], c[1], r); gr.addColorStop(0, 'rgba(0,0,0,0.58)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); gg.fillStyle = gr; gg.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r); }
      gg.globalCompositeOperation = 'source-over'; };
    const midHaze = (X, Y) => 1 - 0.22 * ss(690, 780, C.ys(Y));
    WC.wash(g, { polys: mids[0], rest: restM[0], holes, pig: PG.mid, dens: 1.0, amp: 1.2 * BZ, wob: 2.4 * BZ, tide: { s: 0.5, c: 0.57, k: 0.2, w: 0.006 / BZ }, seed: 201, e1: 0.8, e2: 0.35, r1: 1.6 * BZ, r2: 12 * BZ, tl: 0.5, gran: 0.3, dcv: haloDcv, dfield: midHaze, charge: { pig: [0.72, 0.50, 0.66], amt: 0.55, scale: 0.4, seed: 9 } });
    WC.wash(g, { polys: mids[1], rest: restM[1], holes, pig: PG.mid2, dens: 1.0, amp: 1.2 * BZ, wob: 2.4 * BZ, tide: { s: 0.5, c: 0.57, k: 0.2, w: 0.006 / BZ }, seed: 251, e1: 0.8, e2: 0.35, r1: 1.6 * BZ, r2: 12 * BZ, tl: 0.5, gran: 0.3, dcv: haloDcv, dfield: midHaze, charge: { pig: [0.50, 0.56, 0.80], amt: 0.5, scale: 0.4, seed: 11 } });
    // side-shadow glaze on a few buildings (light from the right: left faces darker)
    const sideP = [], sideR = [];
    midB.forEach((b, k) => { if (hh(k, 8) < 0.55 && b.w > 70) { const q = [[b.x, b.top + 4], [b.x + b.w * (0.22 + 0.2 * hh(k, 9)), b.top + 4], [b.x + b.w * (0.22 + 0.2 * hh(k, 9)), 781], [b.x, 781]]; sideP.push(TP(C, q)); sideR.push(q); } });
    WC.wash(g, { polys: sideP, rest: sideR, pig: PG.mid2, dens: 0.42, amp: 1.3 * BZ, wob: 2 * BZ, seed: 271, e1: 0.7, e2: 0.1, r1: 1.5 * BZ, r2: 6 * BZ, tl: 0.5, gran: 0.25, holes });
    // windows: lit = reserved paper + gamboge glaze (misregistered), unlit = dark dabs
    WC.wash(g, { polys: lit.map(o => o.glaze), pig: PG.winOn, dens: 0.78, noRough: true, e1: 0.9, e2: 0.35, r1: 1.2 * BZ, r2: 3.5 * BZ, tl: 0.6, th: 0.2, seed: 301 });
    WC.wash(g, { polys: lit.map(o => WC.circle(...C.f([o.w.x + o.w.w / 2, o.w.y + o.w.h / 2]), 15 * Z, 14)), pig: PG.glow, dens: 0.32, soft: 5 * Z, e1: 0, e2: 0, amp: 2, seed: 311 });
    const dabs = unlit.filter(o => hh(o.k, 5) < 0.82);
    WC.wash(g, { polys: dabs.map(o => o.glaze), pig: PG.winOff, dens: 0.85, noRough: true, e1: 0.5, e2: 0.2, r1: 1.2 * BZ, r2: 3 * BZ, tl: 0.5, seed: 321, gran: 0.3 });
    // water-tower legs, antennas: dry brush lines
    if (tower) for (const [k, l] of tower.legs.entries()) WC.brush(g, WC.subdiv(TP(C, l), null, false, 3).P, u => (k < 2 ? 5 : 3.2) * Z * (0.7 + 0.3 * Math.sin(u * Math.PI)), PG.dark, 0.85, 'multiply', { amp: 0.6, seed: 401 + k });
    midB.forEach((b, k) => { if (b.antenna) WC.brush(g, WC.subdiv(TP(C, b.antenna), null, false, 3).P, u => 2.6 * Z * (1 - u * 0.6), PG.dark, 0.8, 'multiply', { amp: 0.4, seed: 420 + k }); });

    // neighbour's roof, chimney, pole, line
    const Ld = S.at(0).laundry;
    const roof = [[1150, 700], [1960, 690], [1960, 781], [1150, 781]];
    WC.wash(g, { polys: [TP(C, roof)], rest: [roof], pig: PG.roof, dens: 1.15, amp: 1.5 * BZ, tide: { s: 0.5, c: 0.57, k: 0.2, w: 0.006 / BZ }, wob: 2.5 * BZ, seed: 501, charge: { pig: [0.62, 0.45, 0.62], amt: 0.5, scale: 0.4, seed: 13 }, e1: 0.5, e2: 0.25, tl: 0.5, gran: 0.5 });
    const chim = base(Ld.chimney, 700, 781);
    WC.wash(g, { polys: [TP(C, chim), TP(C, Ld.chimneyCap)], rest: [chim, Ld.chimneyCap], pig: PG.chim, dens: 1.2, amp: 1.2 * BZ, wob: 2 * BZ, seed: 511, e1: 0.55, e2: 0.25, tl: 0.5, gran: 0.55 });
    const chs = [[1740, 540], [1764, 540], [1764, 781], [1740, 781]];
    WC.wash(g, { polys: [TP(C, chs)], rest: [chs], pig: PG.mid2, dens: 0.5, amp: 1.2 * BZ, seed: 521, e1: 0.4, e2: 0.1, tl: 0.5 });
    WC.brush(g, WC.subdiv(TP(C, Ld.pole), null, false, 3).P, u => 7.5 * Z * (0.85 + 0.15 * Math.sin(u * 9)), PG.dark, 0.9, 'multiply', { amp: 0.8, seed: 531 });
    WC.ink(g, TP(C, Ld.line), { rest: Ld.line, w: 1.9 * BZ, a: 0.85, col: INKD, seed: 541, gap: 0.12, gapLen: 60, amp: 0.5, press: 0.35 });

    // ledge: lit top, cooler face, shadow on the bricks under the coping
    // coping slabs, painted alternately so joints leave slivers / overlaps. Two glazes: a light base, then the
    // shadow laid on the lower face with a wet edge; the top lip is warm where it catches the sky
    const slabs = [[], []], slabR = [[], []], tops = [[], []], topR = [[], []], joints = [];
    for (let k = 0, x = -60; x < 1960; k++) {
      const len = 205 + hh(k, 71) * 90, x1 = x + len, j0 = (hh(k, 72) - 0.5) * 3, j1 = (hh(k + 1, 72) - 0.5) * 3;
      const f = [[x + j0, 792], [x1 + j1, 792], [x1 + j1, 829], [x + j0, 829]], tp = [[x + j0, 777.5 + hh(k, 73)], [x1 + j1, 777.5 + hh(k, 74)], [x1 + j1, 792], [x + j0, 792]];
      slabs[k % 2].push(TP(C, f)); slabR[k % 2].push(f); tops[k % 2].push(TP(C, tp)); topR[k % 2].push(tp);
      joints.push(x1 + j1); x = x1;
    }
    const capFlow = { ang: 0, amp: 0.16, len: 0.08 / BZ, wid: 1.2 / BZ, band: 0.2 };
    for (let q = 0; q < 2; q++) {
      WC.wash(g, { polys: tops[q], rest: topR[q], pig: q ? [0.96, 0.82, 0.76] : [0.97, 0.86, 0.76], dens: 0.6, amp: 1.0 * BZ, wob: 1.5 * BZ, seed: 601 + q * 3, e1: 0.55, e2: 0.2, tl: 0.4, gran: 0.1,
        charge: { pig: [0.98, 0.76, 0.56], amt: 0.6, scale: 0.4, seed: 15 + q, thr: 0.45 },
        form: { L: [0, -1], d: 9 * Z, r: 3 * Z, thr: 0.15, pig: [0.80, 0.62, 0.66], dens: 0.45, hsS: 0.3, flow: capFlow, hi: { w: 1.8 * BZ, thr: 0.5, amt: 0.85 } } });
      WC.wash(g, { polys: slabs[q], rest: slabR[q], pig: q ? [0.82, 0.77, 0.84] : [0.84, 0.78, 0.80], dens: 0.85, amp: 1.2 * BZ, wob: 1.8 * BZ, seed: 611 + q * 3, e1: 0.6, e2: 0.25, tl: 0.35, gran: 0.12,
        charge: { pig: [0.70, 0.66, 0.86], amt: 0.45, scale: 0.4, seed: 17 + q, thr: 0.5 },
        form: { L: [0, -1], d: 22 * Z, r: 8 * Z, thr: 0.12, tn: 0.75, pig: [0.56, 0.52, 0.74], dens: 0.75, hsS: 0.25, flow: capFlow } });
    }
    WC.ink(g, TP(C, [[-20, 777.5], [1940, 777.5]]), { rest: [[-20, 777.5], [1940, 777.5]], w: 1.3 * BZ, a: 0.6, col: SEP, seed: 651, gap: 0.4, gapLen: 90, amp: 0.8, step: 3 });
    WC.ink(g, TP(C, [[-20, 792], [1940, 792]]), { rest: [[-20, 792], [1940, 792]], w: 1.2 * BZ, a: 0.5, col: SEP, seed: 652, gap: 0.5, gapLen: 80, amp: 0.8, step: 3 });
    joints.forEach((jx, k) => { if (hh(k, 75) < 0.6) { const ln = [[jx + 0.5, 793 + hh(k, 76) * 4], [jx - 0.5, 827 - hh(k, 77) * 6]]; WC.ink(g, TP(C, ln), { rest: ln, w: 1.1 * BZ, a: 0.55, col: SEP, seed: 660 + k, gap: 0.2, amp: 0.4, step: 2 }); } });
    // the wall
    const wall = [[-20, 829], [1940, 829], [1940, 1100], [-20, 1100]];
    WC.wash(g, { polys: [TP(C, wall)], rest: [wall], pig: [0.86, 0.63, 0.55], dens: 0.95, amp: 1.5 * BZ, seed: 621, tide: { s: 0.25, c: 0.58, k: 0.2, w: 0.005 }, e1: 0.3, e2: 0.1, tl: 0.6, ts: 0.7, gran: 0.35, charge: { pig: [0.70, 0.60, 0.80], amt: 0.8, scale: 0.3, seed: 19, thr: 0.45, dir: [0, 1 / 140, 960, 950] } });
    const groups = { brick: [], brickD: [], brickV: [], brickO: [], dry: [] }, gR = { brick: [], brickD: [], brickV: [], brickO: [], dry: [] }, bd = [];
    S.LEDGE.bricks.forEach((b, k) => {
      const cxs = b.x + b.w / 2, far = Math.abs(cxs - 700) / 1400, low = (b.y - 836) / 260;
      const cl = WC.sampB(T.low2, cxs * 0.35 + 50, b.y * 0.6 + 20);
      if (cl < 0.36 + 0.25 * far + 0.12 * low) return;  // bricks painted in clusters, thinning toward the corners: economy
      const key = hh(k, 19) < 0.16 ? 'dry' : b.v < 0.24 ? 'brickD' : hh(k, 12) < 0.2 ? 'brickV' : hh(k, 13) < 0.2 ? 'brickO' : 'brick';
      const q = [[b.x + (hh(k, 14) - 0.5) * 3, b.y + (hh(k, 15) - 0.5) * 2], [b.x + b.w + (hh(k, 16) - 0.5) * 4, b.y], [b.x + b.w, b.y + b.h + (hh(k, 17) - 0.5) * 2], [b.x, b.y + b.h]];
      groups[key].push(TP(C, q)); gR[key].push(q); bd.push({ q, d: (0.5 + 0.5 * hh(k, 18)) * (1 - 0.35 * low) });
    });
    const brickDcv = gg => { for (const b of bd) { gg.fillStyle = `rgba(0,0,0,${b.d})`; const s = TP(C, b.q); gg.beginPath(); L.trace(gg, WC.rough(s, b.q, 4, 7), true); gg.lineWidth = 8; gg.strokeStyle = gg.fillStyle; gg.stroke(); gg.fill(); } };
    let gs = 701;
    const dryF = (X, Y) => ss(0.48, 0.6, 0.35 * GR[Y * W + X] + 0.65 * L.vnoise(X / 30, Y / 2.6, 811));
    for (const key of Object.keys(groups)) WC.wash(g, { polys: groups[key], rest: gR[key], pig: key === 'dry' ? PG.brickD : PG[key], dfield: key === 'dry' ? dryF : null, dens: 0.95, amp: 1.5 * BZ, wob: 1.6 * BZ, seed: gs += 7, e1: 0.85, e2: 0.3, r1: 1.4 * BZ, r2: 7 * BZ, tl: 0.5, th: 0.08, gran: 0.35, dcv: brickDcv });
    // dry-brush drags across the bricks (paint catches only the ridges of the paper)
    const dry = [];
    for (let k = 0; k < 0; k++) {
      const x = -60 + hh(k, 21) * 1900, y = 852 + Math.floor(hh(k, 22) * 6) * 38, len = 180 + hh(k, 23) * 320, th = 16 + hh(k, 24) * 14;
      const q = []; for (let i = 0; i <= 12; i++) { const u = i / 12; q.push([x + u * len, y - th / 2 * (1 - Math.pow(Math.abs(2 * u - 1), 3) * 0.7) + Math.sin(u * 3 + k) * 3]); }
      for (let i = 12; i >= 0; i--) { const u = i / 12; q.push([x + u * len, y + th / 2 * (1 - Math.pow(Math.abs(2 * u - 1), 3) * 0.8) + Math.sin(u * 3 + k) * 3]); }
      dry.push(q);
    }
    WC.wash(g, { polys: dry.map(p => TP(C, p)), rest: dry, pig: PG.brickD, dens: 0.75, amp: 2.5 * BZ, seed: 801, e1: 0.15, e2: 0, tl: 0.4, dfield: (X, Y) => ss(0.52, 0.66, 0.6 * HP[Y * W + X] + 0.4 * L.vnoise(X / 22, Y / 3.5, 811)) });
    // shadow glazes: under the coping, the foot of the wall, the figure and the pot on the ledge
    const capSh = [[-20, 829], [1940, 829], [1940, 856], [-20, 852]];
    WC.wash(g, { polys: [TP(C, capSh)], rest: [capSh], pig: PG.shadow, dens: 0.9, soft: 7 * BZ, amp: 3, seed: 811, e1: 0.3, e2: 0, tl: 0.5 });
    const foot = [[-40, 990], [1960, 1010], [1960, 1120], [-40, 1120]];
    WC.wash(g, { polys: [TP(C, foot)], rest: [foot], pig: PG.shadow, dens: 0.55, soft: 30 * BZ, amp: 10, seed: 821, e1: 0, e2: 0, tl: 0.7 });
    const fsh = [[470, 781], [560, 778], [700, 782], [960, 784], [975, 791], [700, 794], [480, 797]];
    WC.wash(g, { polys: [TP(C, fsh)], rest: [fsh], pig: PG.shadow, dens: 0.8, soft: 4 * BZ, amp: 2, seed: 831, e1: 0.4, e2: 0, tl: 0.4 });
    const psh = [[145, 784], [240, 784], [250, 791], [140, 791]];
    WC.wash(g, { polys: [TP(C, psh)], rest: [psh], pig: PG.shadow, dens: 0.8, soft: 3 * BZ, amp: 2, seed: 841, e1: 0.4, e2: 0, tl: 0.4 });
    // spatter: a flick of brick pigment, a few clear-water drops (lifted)
    const sp = []; const rr = L.rng('spatter');
    for (const [cx, cy, n, s] of [[1380, 930, 26, 1], [300, 1010, 18, 0.8], [1760, 860, 12, 0.7]]) for (let k = 0; k < n; k++) { const a = rr() * 6.28, d = Math.pow(rr(), 1.6) * 90 * s; const r = (0.8 + Math.pow(rr(), 3) * 4.5) * s; sp.push(WC.circle(cx + Math.cos(a) * d * 1.6, cy + Math.sin(a) * d * 0.7, r, 10, rr())); }
    WC.wash(g, { polys: sp.map(p => TP(C, p)), rest: sp, pig: PG.brickD, dens: 1.2, amp: 0.4, seed: 851, e1: 0.6, e2: 0, r1: 1, r2: 3 });
    g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let k = 0; k < 7; k++) { const c = C.f([1100 + rr() * 500, 880 + rr() * 150]); g.beginPath(); g.arc(c[0], c[1], (2 + rr() * 4) * BZ, 0, 7); g.fill(); }
    g.restore();
    return bg;
  }

  // ---------------------------------------------------------------- the figure and moving props (on twos)
  const CH = {
    jacket: { pig: [0.84, 0.48, 0.56], amt: 0.8, scale: 0.55 }, jacketD: { pig: [0.70, 0.50, 0.66], amt: 0.6, scale: 0.6 },
    scarf: { pig: [0.90, 0.58, 0.30], amt: 0.75, scale: 0.7 }, trousers: { pig: [0.58, 0.48, 0.74], amt: 0.8, scale: 0.55 }, trousersD: { pig: [0.5, 0.42, 0.64], amt: 0.6, scale: 0.8 },
    skin: { pig: [0.90, 0.60, 0.56], amt: 0.6, scale: 0.7 }, skinD: { pig: [0.75, 0.55, 0.62], amt: 0.5, scale: 1.0 },
    mug: { pig: [0.45, 0.55, 0.88], amt: 0.6, scale: 1.2 }, shoe: { pig: [0.94, 0.86, 0.80], amt: 0.5, scale: 1.0 },
  };
  function chargeFor(ch, poly, seed) {
    const b = L.bbox(poly), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, s = Math.max(20, Math.hypot(b[2] - b[0], b[3] - b[1]) / 2);
    return Object.assign({ seed: seed % 97, thr: 0.47, dir: [-0.8 / s, 0.6 / s, cx, cy] }, ch);
  }
  // second-glaze (form shadow) pigments: the local colour pushed toward violet; light for the form comes from the sky, upper right
  const SHP = { jacket: [0.62, 0.40, 0.48], jacketD: [0.64, 0.46, 0.56], trousers: [0.42, 0.41, 0.64], trousersD: [0.48, 0.46, 0.68], scarf: [0.86, 0.58, 0.36],
    skin: [0.66, 0.46, 0.46], skinD: [0.68, 0.50, 0.50], mug: [0.36, 0.50, 0.66], shoe: [0.70, 0.66, 0.86], hair: [0.44, 0.38, 0.56] };
  const SDN = { jacket: 0.8, jacketD: 0.6, trousers: 0.85, trousersD: 0.6, scarf: 0.75, skin: 0.7, skinD: 0.5, mug: 0.7, shoe: 0.55, hair: 0.8 };
  const FLOWP = { torso: 0.35, arm: 0, thigh: 0, legFar: 0, armFar: 0, scarf: -0.5, scarfTail: 0 };
  const SLT = [0.5, -0.866];
  function axisAng(poly) { let mx = 0, my = 0; for (const q of poly) { mx += q[0]; my += q[1]; } mx /= poly.length; my /= poly.length; let a = 0, b = 0, c = 0; for (const q of poly) { const dx = q[0] - mx, dy = q[1] - my; a += dx * dx; b += dx * dy; c += dy * dy; } return 0.5 * Math.atan2(2 * b, a - c); }
  function formFor(id, pigKey, rest, BZ, hi) {
    let per = 0; for (let i = 0; i < rest.length; i++) { const a = rest[i], b = rest[(i + 1) % rest.length]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const t = 2 * Math.abs(WC.area(rest)) / Math.max(1, per);
    const f = { L: SLT, d: Math.max(3, 0.55 * t), r: Math.max(2, 0.3 * t), thr: 0.1, pig: SHP[pigKey] || PG.shadow, dens: SDN[pigKey] ?? 0.6, pool: 0.9, hsS: 0.35, hi };
    if (FLOWP[id] !== undefined) f.flow = { ang: axisAng(rest) + FLOWP[id], amp: 0.2, len: 0.11 / BZ, wid: 1.4 / BZ, band: 0.24 };
    if (pigKey === 'skin' || pigKey === 'skinD') f.hard = 0.45;
    if (id === 'head') Object.assign(f, { d: 0.3 * t, r: 0.22 * t, thr: 0.24, hard: 0.25 });
    return f;
  }
  const LIMB = { scarfTail: [0, 0], legFar: [1, 1], armFar: [1, 1], neck: [1, 1], thigh: [1, 1], shin: [1, 1], arm: [1, 1], cuff: [0, 0] };
  function limbRuns(poly, id, mode) {
    const [cs, ce] = LIMB[id], n = (poly.length - 7 * (cs + ce)) / 2;
    if (mode === 'sidesEnd') return [poly.slice(0, 2 * n + 7 * ce)];
    if (mode === 'outer') return [poly.slice(0, n)];
    return [poly.slice(0, n), poly.slice(n + 7 * ce, 2 * n + 7 * ce)];
  }
  const MAT = {
    scarfTail: { pig: 'scarf', ink: 'sidesEnd' }, legFar: { pig: 'trousersD', ink: 'sidesEnd', gran: 0.08 }, shoeFar: { pig: 'shoe', dens: 0.5, ink: 'full', shade: 0.9 },
    armFar: { pig: 'jacketD', ink: 'sides' }, handFar: { pig: 'skinD', ink: 'full' }, neck: { pig: 'skin', ink: 'sides' },
    torso: { pig: 'jacket', ink: 'full' }, head: { pig: 'skin', ink: 'full' }, scarf: { pig: 'scarf', ink: 'full' },
    thigh: { pig: 'trousers', with: 'shin', ink: 'sides', gran: 0.08 }, shoe: { pig: 'shoe', dens: 0.5, ink: 'full', shade: 0.9 },
    mug: { pig: 'mug', ink: 'full' }, arm: { pig: 'jacket', ink: 'sides' }, hand: { pig: 'skin', ink: 'full' },
  };
  let REST = {};
  function restOf(mode) {
    if (REST[mode]) return REST[mode];
    const F = S.at(0), parts = {};
    for (const p of F.woman.parts) parts[p.id] = p;
    return (REST[mode] = { F, parts });
  }
  function newFG() { const mk = () => { const c = WC.cv(W, H); c.g = c.getContext('2d', { willReadFrequently: true }); return c; }; return { M: mk(), K: mk(), lift: mk(), key: null }; }
  const FGS = {};

  function buildFG(mode, tc) {
    const C = camOf(mode), Z = C.z, BZ = C.bz;
    const FG = FGS[mode] || (FGS[mode] = newFG());
    const M = FG.M.g, K = FG.K.g, LF = FG.lift.g;
    for (const g of [M, K, LF]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none'; g.clearRect(0, 0, W, H); }
    M.fillStyle = '#fff'; M.fillRect(0, 0, W, H);
    const F = S.at(tc), R = restOf(mode), F0 = R.F;
    const LT = { x: 0.8, y: -0.6, d: 9 * BZ, ds: 16 * BZ, lit: 0.32, shade: 0.55, pig: PG.shadow };
    const reserve = (polys, rests, seed, amp = 0.9 * BZ) => {
      const rp = polys.map((p, k) => WC.rough(p, rests[k], amp, seed + k * 13));
      for (const g of [M, K]) { g.fillStyle = '#fff'; g.beginPath(); for (const p of rp) L.trace(g, WC.orient(p), true); g.fill(); }
    };
    const inkL = (pts, rest, o) => WC.ink(M, pts, Object.assign({ rest, w: 1.7 * BZ, a: 0.85, col: SEP, amp: 1.1 * BZ, gap: 0.28, gapLen: 48 * BZ, step: 2.2 }, o));

    // ---- the plant (left end of the ledge)
    F.plant.leaves.forEach((lf, k) => {
      const p = TP(C, lf.poly), r = TP(C, F0.plant.leaves[k].poly), aff = WC.affine(r, p);
      reserve([p], [r], 1100 + k * 31, 1.0 * BZ);
      const pig = L.mix(lf.dark ? PG.leafD : PG.leaf, PG.leafY, hh(k, 40) * 0.5);
      WC.wash(M, { polys: [p], rest: [r], aff, pig, dens: 1.0, amp: 1.1 * BZ, seed: 1200 + k * 31, e1: 0.6, e2: 0.3, r2: 6 * BZ, tl: 0.5, gloc: true, light: Object.assign({}, LT, { d: 4 * BZ, ds: 9 * BZ }) });
      const vein = WC.subdiv(TP(C, [lf.vein[0], [L.lerp(lf.vein[0][0], lf.vein[1][0], 0.85), L.lerp(lf.vein[0][1], lf.vein[1][1], 0.85)]]), null, false, 3).P;
      WC.brush(M, vein, u => 1.6 * BZ * (1 - u * 0.8), [1, 1, 1], 0.4, 'source-over');
      if (k % 2 === 0) inkL(p, r, { seed: 1300 + k, gap: 0.45, w: 1.1 * BZ, closed: true });
    });
    const pot = TP(C, F.plant.pot), potR = TP(C, F0.plant.pot), rim = TP(C, F.plant.rim), rimR = TP(C, F0.plant.rim);
    reserve([pot, rim], [potR, rimR], 1400);
    WC.wash(M, { polys: [pot], rest: [potR], pig: PG.pot, dens: 1.0, amp: 1.2 * BZ, seed: 1410, e1: 0.6, e2: 0.25, tl: 0.5, gran: 0.4, light: LT });
    WC.wash(M, { polys: [rim], rest: [rimR], pig: PG.potD, dens: 1.0, amp: 1.0 * BZ, seed: 1420, e1: 0.6, e2: 0.2, tl: 0.5, light: LT });
    inkL(pot, potR, { seed: 1430, closed: true }); inkL(rim, rimR, { seed: 1440, closed: true, gap: 0.4 });

    // ---- laundry: white sheet = bare paper + cool fold shadows; red shirt
    F.laundry.cloths.forEach((cl, k) => {
      const p = TP(C, cl.poly), r = TP(C, F0.laundry.cloths[k].poly), aff = WC.affine(r, p);
      const grid = cl.grid.map(row => TP(C, row));
      reserve([p], [r], 1500 + k * 41, 1.1 * BZ);
      const folds = gg0 => { let gg = gg0;
        const rows = grid.length - 1, cols = grid[0].length - 1, sp0 = (grid[0][cols][0] - grid[0][0][0]) / cols;
        const bb = L.bbox(grid.flat()), fx0 = Math.floor(bb[0]) - 4, fy0 = Math.floor(bb[1]) - 4, fw = Math.ceil(bb[2] - bb[0]) + 8, fh = Math.ceil(bb[3] - bb[1]) + 8;
        const fc = WC.pool('fold', fw, fh), dst = gg; gg = fc.ctx; gg.setTransform(1, 0, 0, 1, -fx0, -fy0);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
          const sp = ((b[0] - a[0]) + (c[0] - d[0])) / 2, comp = 1 - sp / sp0;
          const lean = ((d[0] - a[0]) + (c[0] - b[0])) / 2 / Math.max(1, d[1] - a[1]);
          const s = L.clamp(0.18 + comp * 1.7 + lean * 0.9 + (j / rows) * 0.15, 0, 1);
          gg.fillStyle = `rgba(0,0,0,${s})`; gg.beginPath(); L.trace(gg, [a, b, c, d], true); gg.fill();
        }
        dst.save(); dst.filter = `blur(${5 * BZ}px)`; dst.drawImage(fc, 0, 0, fw, fh, fx0, fy0, fw, fh); dst.restore();
      };
      if (cl.mat === 'sheet') {
        WC.wash(M, { polys: [p], rest: [r], aff, pig: PG.sheet, dens: 0.7, amp: 1.0 * BZ, seed: 1510 + k, e1: 0.4, e2: 0.2, tl: 0.6 });
        WC.wash(M, { polys: [p], rest: [r], aff, pig: PG.sheetS, dens: 1.05, amp: 1.2 * BZ, seed: 1520 + k, e1: 0.5, e2: 0.1, tl: 0.5, dcv: folds, light: Object.assign({}, LT, { lit: 0, shade: 0.35 }) });
      } else {
        WC.wash(M, { polys: [p], rest: [r], aff, pig: PG.shirt, dens: 1.0, amp: 1.2 * BZ, seed: 1530 + k, e1: 0.6, e2: 0.25, tl: 0.5, light: LT });
        WC.wash(M, { polys: [p], rest: [r], aff, pig: PG.shirtS, dens: 0.9, amp: 1.2 * BZ, seed: 1540 + k, e1: 0.4, e2: 0.1, tl: 0.5, dcv: folds });
      }
      inkL(p, r, { seed: 1550 + k, closed: true, gap: 0.42, w: 1.1 * BZ });
    });
    for (const [k, pin] of F.laundry.pins.entries()) { const c = C.f(pin); WC.brush(M, [[c[0] - 1.5 * Z, c[1] - 6 * Z], [c[0], c[1]], [c[0] + 1 * Z, c[1] + 7 * Z]], u => 2.6 * Z, INKD, 0.85, 'multiply'); }

    // ---- birds: one calligraphic stroke each
    for (const [k, b] of F.birds.entries()) {
      const c = C.f([b.x, b.y]), s = b.s * Z, wy = b.wing * s * 0.5;
      const lw = WC.quad([c[0] - s, c[1] - wy], [c[0] - s * 0.42, c[1] - s * 0.24 - wy * 0.2], c, 9), rw = WC.quad(c, [c[0] + s * 0.42, c[1] - s * 0.24 - wy * 0.2], [c[0] + s, c[1] - wy], 9);
      const pts = lw.concat(rw.slice(1));
      WC.brush(M, pts, u => (0.5 + 3.4 * Math.pow(Math.sin(u * Math.PI), 1.6)) * Z * (k === 0 ? 1 : 0.9), [0.22, 0.19, 0.29], 0.88, 'multiply', { amp: 0.35 * BZ, seed: 1600 + k });
    }

    // ---- the woman
    const parts = F.woman.parts, byId = {}; for (const p of parts) byId[p.id] = p;
    const RP = R.parts;
    const head = F.woman.head, hr = head.r * Z;
    let figBox = [1e9, 1e9, -1e9, -1e9];
    const grow = poly => { for (const q of poly) { figBox[0] = Math.min(figBox[0], q[0]); figBox[1] = Math.min(figBox[1], q[1]); figBox[2] = Math.max(figBox[2], q[0]); figBox[3] = Math.max(figBox[3], q[1]); } };
    let seedK = 2000;
    for (const p of parts) {
      const id = p.id, rp = RP[id]; seedK += 50;
      const mt = MAT[id];
      if (mt) {
        const polys = [TP(C, p.poly)], rests = [TP(C, rp.poly)];
        if (mt.with) { polys.push(TP(C, byId[mt.with].poly)); rests.push(TP(C, RP[mt.with].poly)); }
        const aff = WC.affine(rests[0], polys[0]);
        polys.forEach(grow);
        reserve(polys, rests, seedK);
        const lt = Object.assign({}, LT, { lit: 0.12, shade: 0 });
        // paper highlights: the knee, the nose tip, the top of the mug
        let hi = null;
        if (id === 'thigh') { const rpp = rp.poly, n = (rpp.length - 14) / 2, kn = C.f(rpp[n + 3]); hi = { w: 3 * BZ, thr: 0.5, pts: [[kn[0], kn[1], 34 * Z]] }; }
        if (id === 'head') { let nt = rp.poly[0]; for (const q of rp.poly) if (q[0] > nt[0]) nt = q; const c = C.f(nt); hi = { w: 2.4 * BZ, thr: 0.45, pts: [[c[0], c[1], 9 * Z]] }; }
        if (id === 'mug') { const c0 = C.f(rp.rim[0]), c = C.f(rp.rim[1]); hi = { w: 3.2 * BZ, thr: 0.4, pts: [[c[0], c[1], 16 * Z], [(c0[0] + c[0]) / 2, (c0[1] + c[1]) / 2, 12 * Z]] }; }
        const form = formFor(id, mt.pig, rests[0], BZ, hi);
        WC.wash(M, { polys, rest: rests, aff, form, pig: PG[mt.pig], dens: (mt.dens ?? 1.0) * 0.8, amp: 1.0 * BZ, bias: 0.5 * BZ, seed: seedK + 5, e1: 0.85, e2: 0.32, r1: 1.5 * BZ, r2: 9 * BZ, tl: form.flow ? 0.28 : 0.45, th: 0.06, gran: mt.gran || 0.1, gloc: true, light: lt, charge: CH[mt.pig] ? chargeFor(CH[mt.pig], polys[0], seedK) : null, tide: { s: (mt.pig === 'skin' ? 0.35 : 0.55 + hh(seedK, 2) * 0.3) / BZ, c: 0.55 + hh(seedK, 3) * 0.06, k: mt.pig === 'skin' ? 0.1 : form.flow ? 0.1 : 0.2, w: 0.007 } });
        // pencil / sepia underdrawing, deliberately off-register from the wash
        if (mt.ink === 'full') inkL(polys[0], rests[0], { seed: seedK + 7, closed: true, double: id === 'head' || id === 'torso' });
        else for (const [j, run] of limbRuns(polys[0], id, mt.ink).entries()) inkL(run, limbRuns(rests[0], id, mt.ink)[j], { seed: seedK + 9 + j, double: j === 0 && id !== 'neck' });
        if (mt.with) for (const [j, run] of limbRuns(polys[1], mt.with, 'sides').entries()) inkL(run, limbRuns(rests[1], mt.with, 'sides')[j], { seed: seedK + 19 + j });
        if (id === 'mug') {
          const h = TP(C, p.handle), hR = TP(C, rp.handle);
          WC.brush(M, WC.subdiv(h, null, false, 2).P, u => 6.5 * Z * (0.85 + 0.15 * Math.sin(u * 3.1)), PG.mug, 0.9, 'multiply');
          inkL(h, hR, { seed: seedK + 31, gap: 0.2 });
          const r0 = C.f(p.rim[0]), r1 = C.f(p.rim[1]);
          WC.brush(M, [[r0[0] + 3 * Z, r0[1] + 3 * Z], [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2 + 4.2 * Z], [r1[0] - 3 * Z, r1[1] + 3 * Z]], u => 2.4 * Z * Math.sin(u * Math.PI), [1, 1, 1], 0.75, 'source-over');
        }
        if (id === 'hand') {
          const hd = F.woman.pose.hand, hp = (x, y) => C.f([hd[0] + 2 + x, hd[1] - 4 + y]), hpr = (x, y) => C.f([RP.hand.poly[0][0] + 6 + x, RP.hand.poly[0][1] + 14 + y]);
          [[[-1, -11], [10, -13], [20, -12]], [[6, -3], [16, -4], [25, -1]], [[5, 5], [15, 5], [23, 7]]].forEach((f, j) => inkL(L.smooth(f.map(q => hp(q[0], q[1])), false, 5), L.smooth(f.map(q => hpr(q[0], q[1])), false, 5), { seed: seedK + 60 + j, gap: 0.15, w: 1.25 * BZ, a: 0.7, keepEnds: true }));
        }
        if (id === 'head') {
          // warm reflected glow from the sunset on the face, a cool glaze in the eye socket / under the jaw
          const HC = q => C.f(L.rot([head.C[0] + q[0] * head.r, head.C[1] + q[1] * head.r], head.C, head.rot));
          const H0 = F0.woman.head, HR = q => C.f(L.rot([H0.C[0] + q[0] * H0.r, H0.C[1] + q[1] * H0.r], H0.C, H0.rot));
          const jaw = [[0.05, 0.7], [0.4, 0.88], [0.55, 0.95], [0.2, 0.97], [-0.15, 0.8]];
          WC.wash(M, { polys: [jaw.map(HC)], rest: [jaw.map(HR)], aff, pig: PG.shadow, dens: 0.16, soft: 5 * BZ, amp: 1, seed: seedK + 41, e1: 0.15, e2: 0, tl: 0.4 });
        }
        continue;
      }
      // glazes over finished washes (no reserve)
      if (id === 'torsoShade' || id === 'ear' || id === 'cuff' || id === 'sole') {
        const poly = TP(C, p.poly), rest = TP(C, rp.poly), aff = WC.affine(rest, poly);
        const cfg = { torsoShade: [PG.jshade, 0.95, 3], ear: [PG.skinD, 0.75, 0], cuff: [PG.jacketD, 0.9, 0], sole: [PG.sole, 0.9, 0] }[id];
        WC.wash(M, { polys: [poly], rest: [rest], aff, pig: cfg[0], dens: cfg[1], soft: cfg[2] * BZ, amp: 1.0 * BZ, seed: seedK + 3, e1: 0.5, e2: 0.15, tl: 0.5, gloc: true });
        if (id === 'ear') inkL(poly, rest, { seed: seedK + 5, closed: true, gap: 0.45, w: 1.1 * BZ });
        if (id === 'sole') inkL(poly.slice(0, 2), rest.slice(0, 2), { seed: seedK + 5, w: 1.1 * BZ, gap: 0.2 });
        continue;
      }
      if (id === 'hair') {
        const polys = [TP(C, p.poly)], rests = [TP(C, rp.poly)];
        const H0 = F0.woman.head, front = (b, k) => { const rb = rp.blobs[k], q = L.rot([rb.x, rb.y], H0.C, -H0.rot), lx = (q[0] - H0.C[0]) / H0.r, ly = (q[1] - H0.C[1]) / H0.r; return lx > 0.26 && ly > -0.56; };
        p.blobs.forEach((b, k) => { if (front(b, k)) return; const rb = rp.blobs[k]; polys.push(TP(C, WC.circle(b.x, b.y, b.r, 14, k))); rests.push(TP(C, WC.circle(rb.x, rb.y, rb.r, 14, k))); });
        const aff = WC.affine(rests[0], polys[0]);
        polys.forEach(grow);
        reserve(polys, rests, seedK, 1.0 * BZ);
        WC.wash(M, { polys, rest: rests, aff, pig: PG.hair, dens: 1.0, form: Object.assign(formFor('hair', 'hair', rests[0], BZ, { w: 2.6 * BZ, thr: 0.56 }), { d: 26 * Z, r: 8 * Z, thr: 0.05 }), amp: 1.0 * BZ, seed: seedK + 5, e1: 0.6, e2: 0.25, r1: 1.6 * BZ, r2: 6 * BZ, tl: 0.5, th: 0.1, gloc: true, gran: 0.2, light: Object.assign({}, LT, { lit: 0.3, d: 5 * BZ, shade: 0 }), charge: { pig: [0.45, 0.42, 0.62], amt: 0.5, scale: 0.8, seed: 3 } });
        // curls: small calligraphic arcs and lifted sheen on the crown
        const hc = C.f(head.C);
        p.blobs.forEach((b, k) => {
          if (front(b, k)) return;
          const c = C.f([b.x, b.y]), r = b.r * Z, out = Math.atan2(c[1] - hc[1], c[0] - hc[0]);
          if (hh(k, 50) < 0.75) {
            const a0 = out - 1.2 + hh(k, 51) * 0.6, arc = [];
            for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * (1.9 + hh(k, 52)); arc.push([c[0] + Math.cos(a) * r * 0.78, c[1] + Math.sin(a) * r * 0.78]); }
            WC.brush(M, arc, u => (0.5 + 1.3 * Math.sin(u * Math.PI)) * BZ, [0.12, 0.09, 0.11], 0.6, 'multiply');
          }
          if (Math.cos(out) * 0.8 - Math.sin(out) * 0.6 > 0.2 && hh(k, 53) < 0.6) {
            const a0 = -1.9, arc = []; for (let i = 0; i <= 6; i++) { const a = a0 + i / 6 * 1.3; arc.push([c[0] + Math.cos(a) * r * 0.55, c[1] + Math.sin(a) * r * 0.55]); }
            WC.brush(M, arc, u => 1.6 * BZ * Math.sin(u * Math.PI), [1, 1, 1], 0.28, 'source-over');
          }
        });
        continue;
      }
      if (id === 'eye') {
        if (p.open > 0.3) {
          const poly = TP(C, p.poly), rest = TP(C, rp.poly);
          WC.wash(M, { polys: [poly], rest: [rest], pig: [0.86, 0.84, 0.88], dens: 0.5, amp: 0.2 * BZ, seed: seedK, e1: 0.6, e2: 0, r1: 1, r2: 2, tl: 0.2 });
          const Hh = q => C.f(L.rot([head.C[0] + q[0] * head.r, head.C[1] + q[1] * head.r], head.C, head.rot));
          const lk = F.woman.pose.wLook, ic = Hh([0.6, -0.085 - 0.015 * lk]), rx = 0.054 * hr, ry = Math.min(rx, 0.05 * hr * p.open + 0.006 * hr);
          const iris = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; iris.push([ic[0] + Math.cos(a) * rx, ic[1] + Math.sin(a) * ry]); }
          WC.wash(M, { polys: [iris], noRough: true, pig: PG.eye, dens: 1.15, e1: 0.5, e2: 0, r1: 1, r2: 2, tl: 0.2, seed: seedK + 1 });
          if (Z > 1.5) { const gl = [ic[0] + rx * 0.35, ic[1] - ry * 0.35]; M.fillStyle = 'rgba(255,255,255,0.85)'; M.beginPath(); M.arc(gl[0], gl[1], 1.6 * BZ, 0, 7); M.fill(); }
        }
        continue;
      }
      if (p.line) {
        const ln = L.smooth(TP(C, p.line), false, 6), lr = L.smooth(TP(C, rp.line), false, 6);
        const Hf = q => C.f(L.rot([head.C[0] + q[0] * head.r, head.C[1] + q[1] * head.r], head.C, head.rot)), pose = F.woman.pose;
        if (id === 'brow') { const lf = pose.wLook * 0.05 - pose.wBlow * 0.015; WC.brush(M, L.smooth([[0.43, -0.29 - lf], [0.53, -0.36 - lf], [0.63, -0.37 - lf], [0.71, -0.32 - lf]].map(Hf), false, 5), u => (0.4 + 1.9 * Math.pow(Math.sin(u * Math.PI), 0.8) * (1 - 0.35 * u)) * Z * 0.75, PG.hair, 0.72, 'multiply'); continue; }
        if (id === 'lash') { const o = Math.max(0.05, 1 - Math.max(pose.lid, pose.blink)); WC.brush(M, L.smooth([[0.45, -0.1], [0.52, -0.15 * o - 0.05], [0.61, -0.17 * o - 0.05], [0.69, -0.1]].map(Hf), false, 5), u => (0.5 + 2.3 * Math.sin(u * Math.PI) * (0.5 + 0.5 * u)) * BZ, [0.15, 0.10, 0.10], 0.9, 'multiply'); continue; }
        if (id === 'mouth' && p.purse <= 0.3) { const sm = pose.smile; WC.brush(M, L.smooth([[0.905, 0.46], [0.86, 0.495 + sm * 0.01], [0.8, 0.49 - sm * 0.01], [0.75, 0.455 - sm * 0.045]].map(Hf), false, 5), u => (0.5 + 2.2 * Math.sin(Math.min(1, u * 1.15) * Math.PI)) * BZ, PG.lips, 0.85, 'multiply'); continue; }
        if (id === 'brow') WC.brush(M, ln, u => (0.5 + 1.7 * Math.sin(u * Math.PI)) * Z * 0.8, PG.hair, 0.68, 'multiply', { amp: 0.4 * BZ, seed: seedK });
        else if (id === 'mouth') WC.brush(M, ln, u => (0.6 + (p.purse > 0.3 ? 3.4 : 2.0) * Math.sin(u * Math.PI)) * BZ, PG.lips, 0.85, 'multiply');
        else if (id === 'lash') WC.brush(M, ln, u => (0.5 + 2.0 * Math.pow(Math.sin(u * Math.PI), 0.7) * (0.6 + 0.4 * u)) * BZ, [0.16, 0.11, 0.10], 0.85, 'multiply');
        else if (id === 'nostril') WC.brush(M, ln, u => (0.4 + 1.3 * Math.sin(u * Math.PI)) * BZ, [0.36, 0.22, 0.17], 0.7, 'multiply');
        else if (id === 'scarfFold') WC.brush(M, ln, u => (0.8 + 3.5 * Math.sin(u * Math.PI)) * Z, PG.scarfD, 0.8, 'multiply', { amp: 0.6, seed: seedK });
        continue;
      }
      if (p.lines && id === 'scarfFringe') {
        p.lines.forEach((l, k) => { const q = TP(C, l); WC.brush(M, WC.subdiv(q, null, false, 2).P, u => (2.6 - 1.8 * u) * Z, PG.scarf, 0.95, 'multiply'); inkL(q, TP(C, rp.lines[k]), { seed: seedK + k, gap: 0.5, w: 0.9 * BZ }); });
        continue;
      }
      if (p.circle) {
        const [x, y, r] = p.circle, c = C.f([x, y]), rc = C.f([rp.circle[0], rp.circle[1]]);
        if (id === 'earring') {
          const poly = WC.circle(c[0], c[1], r * Z, 14), rest = WC.circle(rc[0], rc[1], r * Z, 14);
          reserve([poly], [rest], seedK, 0.5);
          WC.wash(M, { polys: [poly], rest: [rest], pig: PG.gold, dens: 1.0, amp: 0.5 * BZ, seed: seedK + 1, e1: 0.8, e2: 0.2, r1: 1.2, r2: 3, light: Object.assign({}, LT, { d: 2.5 * BZ, ds: 4 * BZ, lit: 0.8 }) });
          inkL(poly, rest, { seed: seedK + 2, closed: true, w: 1.0 * BZ, gap: 0.25 });
        } else if (id === 'cheek') {
          const poly = WC.circle(c[0], c[1], r * Z * 1.1, 16), rest = WC.circle(rc[0], rc[1], r * Z * 1.1, 16);
          WC.wash(M, { polys: [poly], rest: [rest], pig: PG.cheek, dens: 0.55, soft: r * Z * 0.35, amp: 1.5 * BZ, seed: seedK, e1: 0.15, e2: 0, tl: 0.5 });
        }
        continue;
      }
    }

    // ---- steam: lifted pigment (a damp brush taking colour off), soft dry-brush wisps
    const sbb = L.bbox(F.steam.flatMap(w => TP(C, w.pts))), sx0 = Math.max(0, Math.floor(sbb[0] - 40 * Z)), sy0 = Math.max(0, Math.floor(sbb[1] - 40 * Z));
    const sw = Math.min(W, Math.ceil(sbb[2] + 40 * Z)) - sx0, sh = Math.min(H, Math.ceil(sbb[3] + 40 * Z)) - sy0;
    const stc = WC.pool('steam', sw, sh), SL = stc.ctx; SL.setTransform(1, 0, 0, 1, -sx0, -sy0);
    F.steam.forEach((wsp, k) => {
      const pts = L.smooth(TP(C, wsp.pts), false, 4), n = pts.length, nm = WC.normals(pts, false), wd = wsp.width * Z;
      const NB = 9;
      for (let j = 0; j < NB; j++) {
        const o = (j / (NB - 1) - 0.5) * wd * 1.7, aj = Math.min(1, wsp.alpha * 0.95) * (1 - Math.abs(j / (NB - 1) - 0.5) * 1.2);
        let run = [];
        const flush = () => {
          if (run.length > 2) {
            const um = run.reduce((s, i) => s + i, 0) / run.length / (n - 1), fade = ss(0, 0.12, um) * (1 - ss(0.55, 1, um));
            SL.strokeStyle = `rgba(255,255,255,${aj * fade})`; SL.lineWidth = (1.8 + 1.6 * hh(j, 60 + k)) * BZ; SL.lineCap = 'round';
            SL.beginPath(); run.forEach((i, q) => { const u = i / (n - 1), sp = 0.45 + 0.75 * u, x = pts[i][0] + nm[i][0] * o * sp, y = pts[i][1] + nm[i][1] * o * sp; q ? SL.lineTo(x, y) : SL.moveTo(x, y); }); SL.stroke();
          }
          run = [];
        };
        for (let i = 0; i < n; i++) { const u = i / (n - 1); if (L.vnoise(u * 7 + j * 1.9, k * 3.3, 70) > 0.33) run.push(i); else flush(); }
        flush();
      }
    });
    LF.filter = `blur(${1.3 * BZ}px)`; LF.drawImage(stc, 0, 0, sw, sh, sx0, sy0, sw, sh); LF.filter = 'none';

    // ---- the background wash pooled against the figure (painted around her): a broken dark rim
    const pad = 8 * BZ; const x0 = Math.max(0, Math.floor(figBox[0] - pad)), y0 = Math.max(0, Math.floor(figBox[1] - pad)), x1 = Math.min(W, Math.ceil(figBox[2] + pad)), y1 = Math.min(H, Math.ceil(figBox[3] + pad));
    const w = x1 - x0, h = y1 - y0;
    if (w > 4 && h > 4) {
      const bk = WC.pool('pk', w, h); bk.ctx.filter = `blur(${2.4 * BZ}px)`; bk.ctx.drawImage(FG.K, x0, y0, w, h, 0, 0, w, h);
      const KB = bk.ctx.getImageData(0, 0, w, h).data, KK = K.getImageData(x0, y0, w, h).data;
      const bgd = BGD[mode], img = new ImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, a = KB[i + 3] / 255 - KK[i + 3] / 255; if (a <= 0.01) continue;
        const X = x0 + x, Y = y0 + y, br = ss(0.38, 0.62, WC.sampB(T.low2, X * 1.3, Y * 1.3)), j = (Y * W + X) * 4;
        d[i] = bgd[j]; d[i + 1] = bgd[j + 1]; d[i + 2] = bgd[j + 2]; d[i + 3] = 255 * Math.min(1, a * 1.8) * (0.25 + 0.75 * br);
      }
      const pc = FG.pool || (FG.pool = WC.cv(W, H)); const pg = pc.getContext('2d'); pg.clearRect(0, 0, W, H); pg.putImageData(img, x0, y0);
      FG.poolBox = [x0, y0, w, h];
    }
    FG.key = tc;
    return FG;
  }

  // ---------------------------------------------------------------- lights on ones
  function heroWindows(g, mode, t) {
    const C = camOf(mode), Z = C.z, on = BGS[mode].on;
    S.CITY.wins.forEach((w, k) => {
      if (!w.hero) return;
      const dt = t - w.on; if (dt < 0) return;
      const p = L.ease.out(L.clamp(dt / 0.75)), c = C.f([w.x + w.w / 2, w.y + w.h / 2]);
      const Rm = 44 * Z, R = (3 + p * 41) * Z, flick = dt < 0.06 ? 0.8 : dt < 0.1 ? 0.25 : 1;
      const s = Math.ceil(Rm * 2 + 8), x0 = Math.round(c[0] - s / 2), y0 = Math.round(c[1] - s / 2);
      const pc = WC.pool('hero', s, s), pg = pc.ctx;
      const fr = a => 0.74 + 0.5 * L.fbm(Math.cos(a) * 2.4 + k * 5, Math.sin(a) * 2.4, 77, 5);   // cauliflower front
      // bloom shape: an irregular wet front spreading outward
      pg.fillStyle = '#fff'; pg.beginPath();
      for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, rr = R * fr(a); const x = s / 2 + Math.cos(a) * rr * 0.92, y = s / 2 + Math.sin(a) * rr; i ? pg.lineTo(x, y) : pg.moveTo(x, y); }
      pg.closePath(); pg.fill();
      pg.globalCompositeOperation = 'source-in'; pg.drawImage(on, x0, y0, s, s, 0, 0, s, s);
      g.save(); g.globalAlpha = flick; g.drawImage(pc, 0, 0, s, s, x0, y0, s, s);
      // transient: the fresh glaze glows while wet, then settles
      const gl = Math.sin(Math.min(1, dt / 0.9) * Math.PI) * flick;
      if (gl > 0.01) { const gr = g.createRadialGradient(c[0], c[1], 2, c[0], c[1], R); gr.addColorStop(0, `rgba(255,214,140,${0.32 * gl})`); gr.addColorStop(0.6, `rgba(255,190,110,${0.12 * gl})`); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(c[0] - R, c[1] - R, 2 * R, 2 * R); }
      // the wet edge of the spreading glaze: a warm pooled rim that dries out
      if (p < 1) {   // broken, uneven pooled rim on the inside of the front; fades as it dries
        g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgb(206,128,74)'; g.lineCap = 'round';
        const fa = Math.min(1, (1 - p) * 1.6) * 0.55 * flick;
        for (let i = 0; i < 96; i++) {
          const a0 = i / 96 * Math.PI * 2, a1 = (i + 1) / 96 * Math.PI * 2, n = L.fbm(i * 0.21 + k * 3, 4.1, 79, 3);
          if (n < 0.4) continue;
          const r0 = R * fr(a0) * 0.96, r1 = R * fr(a1) * 0.96;
          g.globalAlpha = fa * L.clamp((n - 0.4) * 4); g.lineWidth = (0.8 + 2.6 * n) * C.bz; g.beginPath();
          g.moveTo(c[0] + Math.cos(a0) * r0 * 0.92, c[1] + Math.sin(a0) * r0); g.lineTo(c[0] + Math.cos(a1) * r1 * 0.92, c[1] + Math.sin(a1) * r1); g.stroke();
        }
      }
      g.restore();
    });
  }
  function starTwinkle(g, mode, t) {
    const C = camOf(mode), st = S.at(t).star, c = C.f([st.x, st.y]); if (c[0] < -50 || c[0] > W + 50 || c[1] < -50 || c[1] > H + 50) return;
    const a = L.clamp((st.a - 0.5) / 0.5), r = (10 + 6 * a) * C.bz;
    const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); gr.addColorStop(0, `rgba(255,255,255,${0.15 + 0.35 * a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r);
  }

  // ---------------------------------------------------------------- cache + compose
  const BGS = {}, BGD = {};
  function ensureBG(mode) {
    if (BGS[mode]) return BGS[mode];
    const off = buildBG(mode, false), on = buildBG(mode, true);
    BGD[mode] = off.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    return (BGS[mode] = { off, on });
  }
  window.draw = function (mode, t) {
    if (!S.CAMS[mode]) mode = 'wide';
    if (mode === 'cu') t = S.CAMS.cu.t;
    const bgs = ensureBG(mode);
    const tc = L.step(t, 2);                       // figure, props, steam, birds: on twos
    const FG = (FGS[mode] && FGS[mode].key === tc) ? FGS[mode] : buildFG(mode, tc);
    G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over';
    G.drawImage(bgs.off, 0, 0);
    heroWindows(G, mode, t);                       // light: on ones
    starTwinkle(G, mode, t);
    G.drawImage(FG.K.canvas || FG.K, 0, 0);        // reserved paper under the figure
    G.globalCompositeOperation = 'multiply';
    G.drawImage(FG.M, 0, 0);
    if (FG.pool) { G.globalAlpha = 0.8; G.drawImage(FG.pool, 0, 0); G.globalAlpha = 1; }
    G.globalCompositeOperation = 'source-over';
    G.drawImage(FG.lift, 0, 0);
    G.globalCompositeOperation = 'multiply';
    G.drawImage(WC.paperCv, 0, 0);                 // the sheet of cold-press paper
    G.globalCompositeOperation = 'source-over';
  };
  ensureBG('wide');
  window.READY = true;
})();
