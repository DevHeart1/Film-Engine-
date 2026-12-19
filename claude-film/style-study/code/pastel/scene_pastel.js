// scene_pastel.js — "First Lights" drawn in soft pastel on dark paper.
// Every element is a recipe of marks (block-in with the side of the stick, feathering with the edge, contour
// accents, scumbled curls, pressed dabs, finger-blends) generated ONCE in the element's rest space and carried
// by a rig mapping (static / rigid / translate / limb / cloth-grid / soft-deform) into each drawing.
(function () {
  const L = window.LIB, S = window.SCENE, E = window.PASTEL, W = 1920, H = 1080;
  const nz = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const Ld = nz([1, -0.32]);           // warm afterglow from the right, a little above
  const SKYV = [0, -1];                // cool skylight from above
  const rnd = (r, a, b) => a + (b - a) * r();
  const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
  const ss = (a, b, x) => { const t = L.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const R0 = S.at(0);                  // the rest drawing
  const part = (F, id) => F.woman.parts.find(p => p.id === id);
  const ID = p => p;
  const dirOf = a => [Math.cos(a), Math.sin(a)];

  // ------------------------------------------------------------------ the pastel box (sticks)
  const M = {
    jacket: { deep: '#4a2526', shade: '#7a3524', base: '#ad4c2c', light: '#d0653a', rim: '#f4a060', hi: '#ffc88c', cool: '#875478' },
    jacketD: { deep: '#3e2226', shade: '#5e2a24', base: '#7a3424', light: '#9a4430', rim: '#d07a50', hi: '#e89a6a', cool: '#6a4462' },
    skin: { deep: '#3a2224', shade: '#5c3830', base: '#86543a', light: '#a86a40', rim: '#ef9c66', hi: '#ffc896', cool: '#6a4660' },
    skinD: { deep: '#33201f', shade: '#4e3029', base: '#6e432e', light: '#8a5638', rim: '#d0845a', hi: '#efa878', cool: '#5c3e56' },
    scarf: { deep: '#73501a', shade: '#a8751a', base: '#d99c28', light: '#efb935', rim: '#fad45c', hi: '#ffeb9e', cool: '#a48a70' },
    trousers: { deep: '#1d2238', shade: '#263052', base: '#323f6c', light: '#43548a', rim: '#9a7c9a', hi: '#b8aed0', cool: '#5c68a4' },
    trousersD: { deep: '#1a1f33', shade: '#222a48', base: '#2a3458', light: '#36446e', rim: '#7a6a8a', hi: '#9a90b8', cool: '#4c5890' },
    shoe: { deep: '#5e5878', shade: '#9690ae', base: '#e2dbd2', light: '#f2ece2', rim: '#fff2dc', hi: '#fffaf0', cool: '#b4b0d2' },
    mug: { deep: '#103538', shade: '#1d605e', base: '#2c8a85', light: '#43a99c', rim: '#8ce0cc', hi: '#d2fff0', cool: '#3c7896' },
    hair: { deep: '#0f0b12', shade: '#18121c', base: '#211925', light: '#3a3452', rim: '#b4623c', hi: '#d88a52', cool: '#4c4a80' },
    pot: { deep: '#4a2a26', shade: '#7a4030', base: '#b4603e', light: '#d27c4c', rim: '#f0a06c', hi: '#ffc490', cool: '#8a5a6a' },
    leaf: { deep: '#18302a', shade: '#244c38', base: '#3b744e', light: '#5c9858', rim: '#b8c66e', hi: '#dcdc8a', cool: '#4a7a8a' },
    leafD: { deep: '#142822', shade: '#1e4030', base: '#2c5a3e', light: '#447a4c', rim: '#9cb064', hi: '#c4cc7e', cool: '#3e6a7c' },
    sheet: { deep: '#5e5480', shade: '#9888b2', base: '#e6dcd6', light: '#f4ece4', rim: '#ffd2a6', hi: '#fff4e4', cool: '#b4aad0' },
    shirt: { deep: '#4e1c30', shade: '#86283a', base: '#c2403a', light: '#dc5c46', rim: '#f6946a', hi: '#ffb88a', cool: '#8a4a6e' },
  };
  const SKY = [[0, '#252a62', 0.30], [110, '#2f3478', 0.40], [200, '#423e8a', 0.50], [285, '#5f478f', 0.60], [365, '#814e8c', 0.68], [435, '#a35888', 0.75], [505, '#c66883', 0.82], [570, '#e07b7d', 0.88], [630, '#ee9279', 0.92], [685, '#f5aa6f', 0.96], [735, '#f8c386', 1.0], [790, '#fcdea6', 1.0]];
  function skyPick(y, r, shift) {
    let k = 0; while (k < SKY.length - 2 && SKY[k + 1][0] < y) k++;
    const f = L.clamp((y - SKY[k][0]) / (SKY[k + 1][0] - SKY[k][0]));
    let idx = r() < f ? k + 1 : k; idx = L.clamp(idx + (shift || 0), 0, SKY.length - 1);
    return { col: SKY[idx][1], p: L.lerp(SKY[k][2], SKY[k + 1][2], f) };
  }
  // a window: the square end of a stick pressed in and pulled down once
  const winDab = (w, k, col, p, sc) => ({ pts: [[w.x + w.w / 2, w.y - w.h * 0.04 * sc], [w.x + w.w / 2 + 0.6, w.y + w.h * (1 + 0.04 * sc)]], w: w.w * 1.05 * sc, p, col, k: 'side', v: k });
  const glow = (x, y) => 70 * ss(800, 1850, x) * ss(260, 700, y); // the afterglow sits right of frame

  // ------------------------------------------------------------------ context per camera
  const CTX = {};
  function getCtx(mode) {
    if (CTX[mode]) return CTX[mode];
    const cam = S.CAMS[mode] || S.CAMS.wide, V = E.view(cam), z = V.z;
    const C = { mode, cam, V, z, vr: [-V.tx / z, -V.ty / z, (W - V.tx) / z, (H - V.ty) / z], s: v => v / z, cache: {}, sprites: {} };
    C.sw = (a, b) => [C.s(a), C.s(b)];
    CTX[mode] = C;
    buildStatic(C);
    return C;
  }
  const TMP = E.canvas(W, H), TG = TMP.getContext('2d');
  // render a list of passes into a cropped sprite {c, x, y}
  function sprite(C, passes, tm) {
    TG.setTransform(1, 0, 0, 1, 0, 0); TG.clearRect(0, 0, W, H);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const ps of passes) {
      const bb = E.pass(TG, C.V, ps.strokes, Object.assign({ tm }, ps.opt));
      if (bb) { x0 = Math.min(x0, bb[0]); y0 = Math.min(y0, bb[1]); x1 = Math.max(x1, bb[0] + bb[2]); y1 = Math.max(y1, bb[1] + bb[3]); }
    }
    if (x1 <= x0) return null;
    const c = E.canvas(x1 - x0, y1 - y0); c.getContext('2d').drawImage(TMP, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    return { c, x: x0, y: y0 };
  }
  const blit = (g, sp, alpha = 1, comp = 'source-over') => { if (!sp) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha; g.globalCompositeOperation = comp; g.drawImage(sp.c, sp.x, sp.y); g.restore(); };

  // ------------------------------------------------------------------ generic volume recipe (polygon parts)
  // pass A: block-in with the side of the stick (softened); pass B: feathering with the edge (crisp);
  // pass C: contour accents — warm rim on edges facing the afterglow, cool skylight on edges facing up.
  function colA(Mt, sh, o) {
    return (m, r) => {
      const i = sh(m), l = i.l + (r() - 0.5) * 0.2, pA = o.pA || 1;
      if (l < (o.cutA == null ? 0.18 : o.cutA)) return r() < (o.skipA == null ? 0.55 : o.skipA) ? null : { col: Mt.deep, p: rnd(r, 0.32, 0.48) * pA };
      if (l < 0.45) return { col: r() < 0.7 ? Mt.shade : Mt.deep, p: rnd(r, 0.45, 0.62) * pA };
      if (l < 0.74) return { col: r() < 0.72 ? Mt.base : Mt.shade, p: rnd(r, 0.58, 0.76) * pA };
      return { col: r() < 0.68 ? Mt.light : Mt.base, p: rnd(r, 0.64, 0.84) * pA };
    };
  }
  function colB(Mt, sh, o) {
    return (m, r) => {
      const i = sh(m), l = i.l + (r() - 0.5) * 0.16, pB = o.pB || 1;
      if (i.rim > 0.4) return { col: r() < 0.25 ? Mt.hi : Mt.rim, p: rnd(r, 0.72, 0.95) * pB };
      if (i.top > 0.4 && r() < 0.8) return { col: Mt.cool, p: rnd(r, 0.48, 0.66) * pB };
      if (l < 0.3) return r() < (o.skipB == null ? 0.62 : o.skipB) ? null : { col: r() < 0.6 ? Mt.cool : Mt.shade, p: rnd(r, 0.34, 0.5) * pB };
      if (l < 0.62) return r() < 0.4 ? null : { col: r() < 0.55 ? Mt.base : Mt.light, p: rnd(r, 0.45, 0.62) * pB };
      return { col: r() < 0.72 ? Mt.light : Mt.rim, p: rnd(r, 0.55, 0.76) * pB };
    };
  }
  function edgesC(poly, Mt, C, o, out = []) {
    const seed = (o.seed || 'v') + 'C';
    if (o.rimP !== 0) E.edge(poly, {
      seed, ds: C.s(2.2), len: C.s(o.rimLen || 20), inset: C.s(o.rimInset || 2.2), insetJ: C.s(1.4), w: C.sw(2.4, o.rimW2 || 4.2), kind: 'tip',
      pred: n => Math.pow(Math.max(0, n[0] * (o.Ld || Ld)[0] + n[1] * (o.Ld || Ld)[1]) * 1.15, 1.7) - 0.08,
      col: (p, wg, r) => ({ col: wg > 0.55 && r() < 0.45 ? Mt.hi : Mt.rim, p: (0.72 + 0.45 * wg) * (o.rimP || 1) }),
    }, out);
    if (o.topP !== 0) E.edge(poly, {
      seed: seed + 't', ds: C.s(2.2), len: C.s(18), inset: C.s(2.4), insetJ: C.s(1.4), w: C.sw(2.2, 3.6), kind: 'tip',
      pred: n => Math.pow(Math.max(0, -n[1]), 2.2) - 0.15,
      col: (p, wg, r) => ({ col: Mt.cool, p: (0.42 + 0.35 * wg) * (o.topP || 1) }),
    }, out);
    return out;
  }
  function vol(poly, Mt, C, o = {}) {
    const sh = E.shader(poly, o.Ld || Ld, { rimW: C.s(o.rimWidth || 7), topW: C.s(o.topW || 6) });
    const seed = o.seed || 'vol';
    const angA = o.angA == null ? 1.3 : o.angA, angB = o.angB == null ? -1.02 : o.angB;
    const A = E.hatch(poly, { seed: seed + 'A', ang: angA, sp: C.s(o.spA || 6), w: C.sw(...(o.wA || [9, 14])), len: C.sw(...(o.lenA || [18, 46])), kind: 'side', jit: o.jitA || 0.12, over: C.s(o.overA == null ? 2 : o.overA), viewRect: C.vr, bow: 0.05, col: colA(Mt, sh, o) });
    const B = o.noB ? [] : E.hatch(poly, { seed: seed + 'B', ang: angB, sp: C.s(o.spB || 4.2), w: C.sw(...(o.wB || [2.8, 4.6])), len: C.sw(...(o.lenB || [10, 26])), kind: 'tip', jit: 0.16, over: C.s(o.overB == null ? 1.5 : o.overB), viewRect: C.vr, bow: 0.12, col: colB(Mt, sh, o) });
    const Cc = o.noC ? [] : edgesC(poly, Mt, C, o);
    return [
      { strokes: A, opt: { blur: o.blurA == null ? 1.1 : o.blurA, blend: o.blendA == null ? 0.22 : o.blendA, soft: 0.09, dir: dirOf(angA), clip: o.clipA === false ? null : 'self' } },
      { strokes: B, opt: { soft: 0.06, dir: dirOf(angB), clip: o.clipB ? 'self' : null, blur: 0.35 } },
      { strokes: Cc, opt: { soft: 0.05, clip: o.clipC ? 'self' : null, blur: 0.3 } },
    ];
  }

  // skin: low-contrast picks (neighbouring values only, never the rim/highlight sticks) — the form is carried by the
  // stroke direction and the blended underlayer, not by light streaks
  const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(L.lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
  function colSoft(Mt, sh, pr = [0.42, 0.6]) {
    const mid1 = mixHex(Mt.shade, Mt.base, 0.5), mid2 = mixHex(Mt.base, Mt.light, 0.5);
    return (m, r) => {
      const l = sh(m).l + (r() - 0.5) * 0.12, p = rnd(r, pr[0], pr[1]);
      if (l < 0.3) return { col: r() < 0.6 ? Mt.shade : mid1, p };
      if (l < 0.62) return { col: r() < 0.55 ? Mt.base : r() < 0.5 ? mid1 : mid2, p };
      return { col: r() < 0.55 ? mid2 : Mt.light, p };
    };
  }
  function colUnder(Mt, sh) {
    return (m, r) => {
      const l = sh(m).l + (r() - 0.5) * 0.12, p = rnd(r, 0.8, 0.95);
      return l < 0.3 ? { col: Mt.shade, p } : l < 0.66 ? { col: Mt.base, p } : { col: r() < 0.6 ? mixHex(Mt.base, Mt.light, 0.6) : Mt.base, p };
    };
  }

  // ------------------------------------------------------------------ limbs: strokes live in (arc length s, across o)
  function limbVol(restPoly, caps, Mt, C, o = {}) {
    const R = E.limbFrame(restPoly, caps[0], caps[1]);
    const sh = E.shader(restPoly, o.Ld || Ld, { rimW: C.s(o.rimWidth || 7), topW: C.s(o.topW || 6) });
    const ext = caps[0] || caps[1] ? Math.max(R.hw[0], R.hw[R.n - 1]) * 0.8 : 0;
    const U = E.limbUnrolled(R, ext);
    const toP = st => { st.pts = st.pts.map(([s, y]) => [s, y / E.hwAt(R, s)]); return st; };
    const restAt = (s, y) => E.limbAt(R, R, s, y / E.hwAt(R, s));
    const seed = o.seed || 'limb';
    const angA = o.angA || 0, angB = o.angB == null ? 0.95 : o.angB;
    const cA = o.colA ? o.colA(Mt, sh) : colA(Mt, sh, o), cB = o.colB ? o.colB(Mt, sh) : colB(Mt, sh, o);
    const A = E.hatch(U, { seed: seed + 'A', ang: angA, sp: C.s(o.spA || 6), w: C.sw(...(o.wA || [9, 14])), len: C.sw(...(o.lenA || [22, 56])), kind: 'side', jit: 0.08, over: C.s(2), bow: 0.05, col: (m, r) => cA(restAt(m[0], m[1]), r) }).map(toP);
    const B = o.noB ? [] : E.hatch(U, { seed: seed + 'B', ang: angB, sp: C.s(o.spB || 4.4), w: C.sw(...(o.wB || [2.8, 4.4])), len: C.sw(...(o.lenB || [10, 24])), kind: 'tip', jit: 0.15, over: C.s(1.5), bow: o.bowB || 0.18, col: (m, r) => cB(restAt(m[0], m[1]), r) }).map(toP);
    // contour accents along both sides
    const Cc = [];
    if (!o.noC) for (const sgn of [1, -1]) {
      const r = L.rng(seed + 'C' + sgn), step = C.s(o.rimLen || 22);
      for (let s = -r() * step; s < R.len; s += step * (0.65 + 0.3 * r())) {
        const s0 = Math.max(-ext * 0.5, s), s1 = Math.min(R.len + ext * 0.5, s + step * (0.8 + 0.4 * r()));
        const sm = (s0 + s1) / 2, i = Math.max(0, Math.min(R.n - 1, Math.round(sm / R.len * (R.n - 1))));
        const n = [R.nrm[i][0] * sgn, R.nrm[i][1] * sgn];
        const wr = Math.pow(Math.max(0, (n[0] * Ld[0] + n[1] * Ld[1]) * 1.15), 1.7) - 0.08, wt = Math.pow(Math.max(0, -n[1]), 2.2) - 0.15;
        const ins = C.s(o.rimInset || 2.2) + (r() - 0.5) * C.s(1.2), wj = r(), vj = r(), hj = r();
        const mk = (col, p) => {
          const pts = []; for (let k = 0; k <= 4; k++) { const sk = L.lerp(s0, s1, k / 4); const hw = E.hwAt(R, sk); pts.push([sk, sgn * Math.max(0, 1 - ins / hw)]); }
          Cc.push({ pts, w: L.lerp(C.s(2.4), C.s(4.2), wj), p, col, k: 'tip', v: Math.floor(vj * 16) });
        };
        if (wr > 0.02 && o.rimP !== 0) mk(wr > 0.55 && hj < 0.4 ? Mt.hi : Mt.rim, (0.72 + 0.45 * wr) * (o.rimP || 1));
        else if (wt > 0.02 && o.topP !== 0) mk(Mt.cool, (0.42 + 0.35 * wt) * (o.topP || 1));
      }
    }
    const dmain = nz([R.mid[R.n - 1][0] - R.mid[0][0], R.mid[R.n - 1][1] - R.mid[0][1]]);
    return {
      R, passes: [
        { strokes: A, opt: { blur: o.blurA == null ? 1.1 : o.blurA, blend: o.blendA == null ? 0.22 : o.blendA, soft: 0.09, dir: dmain, clip: o.clipA === false ? null : 'self' } },
        { strokes: B, opt: { soft: 0.06, dir: dmain, blur: 0.35, clip: o.clipB ? 'self' : null } },
        { strokes: Cc, opt: { soft: 0.05, blur: 0.3 } },
      ],
    };
  }

  // ------------------------------------------------------------------ rig mappings (rest -> current drawing)
  const MAP = {
    static: () => ({ f: ID, A: null }),
    translate: (rp, cp) => { const dx = cp.poly[0][0] - rp.poly[0][0], dy = cp.poly[0][1] - rp.poly[0][1]; return { f: p => [p[0] + dx, p[1] + dy], A: [1, 0, 0, 1, dx, dy] }; },
    head: (rp, cp, F) => { const A = E.rigidAff(R0.woman.head.C, F.woman.head.C, F.woman.head.rot - R0.woman.head.rot); return { f: p => E.applyAff(A, p), A }; },
    mug: (rp, cp) => { const A = E.rigidAff(rp.centre, cp.centre, Math.atan2(cp.rim[1][1] - cp.rim[0][1], cp.rim[1][0] - cp.rim[0][0]) - Math.atan2(rp.rim[1][1] - rp.rim[0][1], rp.rim[1][0] - rp.rim[0][0])); return { f: p => E.applyAff(A, p), A }; },
    limb: (rp, cp, F, t, spec) => {
      const R = spec._R || (spec._R = E.limbFrame(rp.poly, spec.caps[0], spec.caps[1]));
      const Fc = E.limbFrame(cp.poly, spec.caps[0], spec.caps[1]);
      const P = [], Q = []; for (let i = 0; i < R.n; i += 2) for (const o of [-1, 0, 1]) { P.push(E.limbAt(R, R, R.cum[i], o)); Q.push(E.limbAt(Fc, R, R.cum[i], o)); }
      const A = E.fitAffine(P, Q);
      return { f: p => E.limbAt(Fc, R, p[0], p[1]), A, res: resid(A, P, Q) };
    },
    idw: (rp, cp) => {
      const vs = [], ds = []; for (let i = 0; i < rp.poly.length; i += 2) { vs.push(rp.poly[i]); ds.push([cp.poly[i][0] - rp.poly[i][0], cp.poly[i][1] - rp.poly[i][1]]); }
      const f = p => { let sx = 0, sy = 0, sw = 0; for (let i = 0; i < vs.length; i++) { const dx = p[0] - vs[i][0], dy = p[1] - vs[i][1], w = 1 / (dx * dx + dy * dy + 4); sx += w * ds[i][0]; sy += w * ds[i][1]; sw += w; } return [p[0] + sx / sw, p[1] + sy / sw]; };
      const A = E.fitAffine(rp.poly, cp.poly);
      return { f, A, res: resid(A, rp.poly, cp.poly) };
    },
  };
  // how far a deformation is from its best affine fit (scene units)
  function resid(A, P, Q) { let m = 0; for (let i = 0; i < P.length; i++) { const a = E.applyAff(A, P[i]); m = Math.max(m, Math.hypot(a[0] - Q[i][0], a[1] - Q[i][1])); } return m; }

  // ------------------------------------------------------------------ static back: paper, sky, city, roofs
  function buildStatic(C) {
    const back = E.canvas(W, H), g = back.getContext('2d');
    g.drawImage(PAPER, 0, 0);
    const vr = C.vr, s = C.s;
    // ---- sky (on its own sheet so it can be lifted from behind the skyline)
    const SKYL = E.canvas(W, H), sg = SKYL.getContext('2d');
    const corner = (x, y) => ss(260, 0, y) * (0.55 + 0.45 * Math.max(ss(560, 0, x), ss(1360, 1920, x)));
    const skyPoly = [[vr[0] - 60, Math.max(-60, vr[1] - 60)], [vr[2] + 60, Math.max(-60, vr[1] - 60)], [vr[2] + 60, 805], [vr[0] - 60, 805]];
    const sA = E.hatch(skyPoly, { seed: 'skyA', ang: 0.0, sp: s(9), w: C.sw(24, 40), len: C.sw(160, 420), kind: 'side', jit: 0.012, over: s(30), bow: 0.02, viewRect: vr,
      col: (m, r) => { const y = m[1] + glow(m[0], m[1]) + (r() - 0.5) * 46; const c = skyPick(y, r); return { col: c.col, p: (c.p * rnd(r, 0.88, 1.04) + 0.05 * ss(900, 1800, m[0]) * ss(500, 760, m[1])) * (1 - 0.42 * corner(m[0], m[1])) }; } });
    E.pass(sg, C.V, sA, { smear: [6, 3.2], blend: 0.5, soft: 0.12, gain: 1.0, dir: [1, 0] });
    const sB = E.hatch(skyPoly, { seed: 'skyB', ang: 0.0, sp: s(15), w: C.sw(14, 26), len: C.sw(140, 420), kind: 'side', jit: 0.014, over: s(10), bow: 0.03, viewRect: vr,
      col: (m, r) => { if (r() < 0.42) return null; const y = m[1] + glow(m[0], m[1]) + (r() - 0.5) * 70; const sh = r() < 0.55 ? 1 : r() < 0.5 ? -1 : 0; const c = skyPick(y, r, sh); return { col: c.col, p: c.p * rnd(r, 0.5, 0.72) * (1 - 0.5 * corner(m[0], m[1])) }; } });
    E.pass(sg, C.V, sB, { blur: 0.9, soft: 0.07, dir: [1, 0], dirK: 0.16 });
    // the high, cool sky gets a few lilac strokes; the glow gets heavy pale strokes laid last
    const sC = E.hatch(skyPoly, { seed: 'skyC', ang: -0.01, sp: s(18), w: C.sw(9, 16), len: C.sw(90, 260), kind: 'side', jit: 0.015, over: 0, viewRect: vr,
      col: (m, r) => {
        const x = m[0], y = m[1];
        if (y > 560) { const wgt = 0.25 + 0.75 * ss(700, 1800, x); if (r() > wgt * 0.8 * ss(560, 700, y)) return null; return { col: pick(r, ['#fde3ae', '#fff0cc', '#f9c98e', '#fde3ae']), p: rnd(r, 0.7, 0.95) }; }
        if (y < 300 && y > 60 && r() < 0.12) return { col: pick(r, ['#5a5aa0', '#6a62a8', '#4c4c96']), p: rnd(r, 0.32, 0.45) };
        return null;
      } });
    E.pass(sg, C.V, sC, { blur: 0.6, soft: 0.06, dir: [1, 0] });
    // ---- the first star: a thick pressed dab (its halo breathes per frame)
    const st = R0.star;
    E.pass(g, C.V, [
      { pts: [[st.x - s(6), st.y], [st.x + s(6), st.y]], w: s(12), p: 1.8, col: '#fff3d0', k: 'dab', v: 3 },
      { pts: [[st.x - s(2.5), st.y - s(1)], [st.x + s(2.5), st.y - s(1)]], w: s(5), p: 1.2, col: '#ffffff', k: 'dab', v: 5 },
      { pts: [[st.x - s(13), st.y + s(0.5)], [st.x + s(13), st.y - s(0.5)]], w: s(2.2), p: 0.55, col: '#fff0d2', k: 'tip', v: 2 },
      { pts: [[st.x + s(0.5), st.y - s(12)], [st.x - s(0.5), st.y + s(12)]], w: s(2), p: 0.45, col: '#fff0d2', k: 'tip', v: 5 },
    ], { soft: 0.05, blur: 0.3 });
    C.sprites.starHalo = sprite(C, [{ strokes: [{ pts: [[st.x - s(26), st.y], [st.x + s(26), st.y]], w: s(46), p: 0.62, col: '#ffe9b8', k: 'smudge', v: 1 }], opt: { blur: 5, blend: 0.85, soft: 0.35, gain: 1.0, amax: 0.7, relief: 0 } }], null);
    // ---- far skyline: hazy mauve, vertical side strokes, crisp stick-edge roofs
    const far = S.CITY.layers[0].blocks.map(b => b.poly);
    const mid = S.CITY.layers[1].blocks.map(b => b.poly);
    const towerPolys = S.CITY.tower ? [S.CITY.tower.tank, S.CITY.tower.roof] : [];
    E.knockout(sg, C.V, far.concat(mid, towerPolys));
    g.drawImage(SKYL, 0, 0);
    const FARL = E.canvas(W, H), fgl = FARL.getContext('2d');
    const f0 = [], fA = [];
    far.forEach((poly, k) => {
      const sh = E.shader(poly, Ld, { rimW: s(10), topW: s(8) });
      E.hatch(poly, { seed: 'far0' + k, ang: -Math.PI / 2, sp: s(12), w: C.sw(18, 28), len: C.sw(40, 120), kind: 'side', jit: 0.03, over: s(4), viewRect: vr,
        col: (m, r) => ({ col: pick(r, ['#5e4c7c', '#66527e', '#6a5484']), p: rnd(r, 0.62, 0.78) }) }, f0);
      E.hatch(poly, { seed: 'far' + k, ang: -Math.PI / 2, sp: s(7.5), w: C.sw(7, 13), len: C.sw(22, 80), kind: 'side', jit: 0.05, over: s(3), viewRect: vr,
        col: (m, r) => { const i = sh(m), haze = ss(560, 760, m[1]), warm = ss(900, 1800, m[0]);
          if (r() < 0.2) return null;
          if (i.rim > 0.35 && r() < 0.8) return { col: pick(r, ['#b98aa6', '#c690a6', '#d09aaa']), p: rnd(r, 0.6, 0.85) };
          return { col: haze > 0.5 ? pick(r, ['#957598', '#a07a9c', warm > 0.5 ? '#b0809a' : '#8e7098', '#7e6a9a']) : pick(r, ['#76608e', '#806894', '#8a6e98', '#6a5a8e']), p: rnd(r, 0.4, 0.82) + haze * 0.08 }; } }, fA);
    });
    E.pass(fgl, C.V, f0, { blur: 4, blend: 0.6, soft: 0.12, dir: [0, -1], clip: far });
    E.pass(fgl, C.V, fA, { blur: 0.7, blend: 0.05, soft: 0.08, dir: [0, -1], clip: far });
    const fC = [];
    far.forEach((poly, k) => {
      E.edge(poly, { seed: 'farE' + k, ds: s(2.5), len: s(30), inset: s(1.4), insetJ: s(0.8), w: C.sw(2, 3.2), kind: 'tip', pred: n => (n[1] < -0.7 ? 1 : n[0] > 0.7 ? 0.55 : 0), col: (p, wg, r) => ({ col: wg > 0.8 ? pick(r, ['#c9a2bc', '#d4aec0']) : '#b98ca8', p: 0.5 + 0.3 * wg }) }, fC);
    });
    E.pass(fgl, C.V, fC, { soft: 0.05, blur: 0.3 });
    E.knockout(fgl, C.V, mid.concat(towerPolys));
    g.drawImage(FARL, 0, 0);
    // ---- middle skyline: deep violet, pressed and blended to a velvet, rose light on the roof edges
    const mA = [], mB = [];
    mid.forEach((poly, k) => {
      const top = S.CITY.layers[1].blocks[k].top;
      E.hatch(poly, { seed: 'mid' + k, ang: -Math.PI / 2, sp: s(12), w: C.sw(18, 28), len: C.sw(40, 120), kind: 'side', jit: 0.03, over: s(3), viewRect: vr,
        col: (m, r) => { const low = ss(660, 780, m[1]); return { col: pick(r, ['#35274f', '#3a2b55', '#3f2f5a']), p: rnd(r, 0.66, 0.8) - low * 0.18 }; } }, mA);
      E.hatch(poly, { seed: 'midB' + k, ang: -Math.PI / 2 + 0.03, sp: s(8), w: C.sw(6, 11), len: C.sw(18, 64), kind: 'side', jit: 0.05, over: s(1), viewRect: vr,
        col: (m, r) => { const nearTop = ss(top + 50, top, m[1]), low = ss(680, 780, m[1]); if (r() < 0.32 + low * 0.3) return null;
          return { col: nearTop > 0.4 && r() < 0.7 ? pick(r, ['#6a4c86', '#7a5088']) : pick(r, ['#4e3c72', '#56427a', '#463a74', '#5a3e6e', '#3c3466']), p: rnd(r, 0.4, 0.78) }; } }, mB);
    });
    E.pass(g, C.V, mA, { blur: 4, blend: 0.55, soft: 0.12, dir: [0, -1], clip: mid });
    E.pass(g, C.V, mB, { blur: 0.6, soft: 0.07, dir: [0, -1], clip: mid });
    const mC = [];
    mid.forEach((poly, k) => {
      E.edge(poly, { seed: 'midE' + k, ds: s(2.5), len: s(26), inset: s(1.4), insetJ: s(0.8), w: C.sw(2, 3.2), kind: 'tip', pred: n => (n[1] < -0.7 ? 1 : n[0] > 0.7 ? 0.45 : 0), col: (p, wg, r) => ({ col: wg > 0.8 ? pick(r, ['#c46a86', '#b8607e', '#d07a8a']) : '#8a527a', p: 0.5 + 0.35 * wg }) }, mC);
      const b = S.CITY.layers[1].blocks[k];
      if (b.antenna) { mC.push(E.line(b.antenna, s(3), 1.0, '#231b36', 3)); mC.push(E.line([[b.antenna[0][0] + s(1.4), b.antenna[0][1]], [b.antenna[1][0] + s(1.4), b.antenna[1][1] + s(6)]], s(1.4), 0.6, '#b0607e', 5)); }
    });
    // water tower
    const tw = S.CITY.tower;
    if (tw) {
      E.hatch(tw.tank, { seed: 'tank', ang: -Math.PI / 2, sp: s(6), w: C.sw(8, 12), len: C.sw(16, 40), kind: 'side', jit: 0.05, over: s(1), viewRect: vr, col: (m, r) => ({ col: m[0] > tw.tank[1][0] - 14 ? '#a0607e' : pick(r, ['#4c3a68', '#56437a']), p: rnd(r, 0.5, 0.66) }) }, mC);
      E.hatch(tw.roof, { seed: 'troof', ang: -0.7, sp: s(5), w: C.sw(6, 9), len: C.sw(14, 30), kind: 'side', jit: 0.1, over: s(1), viewRect: vr, col: (m, r) => ({ col: pick(r, ['#4a3866', '#56427a']), p: rnd(r, 0.5, 0.66) }) }, mC);
      const tk = tw.tank;
      mC.push(E.line([[tw.roof[0][0], tw.roof[0][1]], [tw.roof[1][0], tw.roof[1][1]], [tw.roof[2][0], tw.roof[2][1]]], s(2.4), 0.85, '#d08aa0', 1));
      for (const yy of [tk[0][1] + 15, tk[0][1] + 33]) mC.push(E.line([[tk[0][0] - s(2), yy], [tk[1][0] + s(2), yy - 1]], s(2.6), 0.85, '#241c36', 7));
      mC.push(E.line([[tk[1][0] - s(1.5), tk[1][1] + 2], [tk[2][0] - s(1.5), tk[2][1] - 2]], s(2.4), 0.8, '#c87890', 9));
      for (const lg of tw.legs) mC.push(E.line(lg, s(4.5), 1.0, '#251c38', 2));
    }
    E.pass(g, C.V, mC, { soft: 0.05, blur: 0.3 });
    // windows: thick bright dabs; dark windows pressed in with a darker stick
    const wl = [], halo = [];
    const hero = [];
    S.CITY.wins.forEach((w, k) => {
      if (w.hero) { hero.push(w); return; }
      const r = L.rng('win' + k);
      if (w.lit) {
        wl.push(winDab(w, k, pick(r, ['#ffd27a', '#ffcf6c', '#ffda8c']), 1.5, 1));
        wl.push({ pts: [[w.x + w.w * 0.45, w.y + w.h * 0.2], [w.x + w.w * 0.5, w.y + w.h * 0.62]], w: w.w * 0.42, p: 0.8, col: '#fff2c8', k: 'tip', v: k + 3 });
        halo.push({ pts: [[w.x - s(10), w.y + w.h / 2], [w.x + w.w + s(10), w.y + w.h / 2]], w: w.h + s(22), p: 0.36, col: '#f2a056', k: 'smudge', v: k });
      } else if (r() < 0.5) wl.push(winDab(w, k, '#2a2140', 0.7, 0.92));
    });
    E.pass(g, C.V, halo, { blur: 7, blend: 0.92, soft: 0.4, comp: 'screen', alpha: 0.7, relief: 0 });
    E.pass(g, C.V, wl, { soft: 0.05, blur: 0.25 });
    // hero windows: dab + halo sprites, switched per frame
    C.sprites.hero = hero.map((w, k) => ({
      w, on: w.on,
      dab: sprite(C, [{ strokes: [winDab(w, k + 1, '#ffd47e', 1.6, 1.05),
        { pts: [[w.x + w.w * 0.45, w.y + w.h * 0.18], [w.x + w.w * 0.52, w.y + w.h * 0.66]], w: w.w * 0.5, p: 1.0, col: '#fff6d6', k: 'tip', v: k + 5 }], opt: { soft: 0.05, blur: 0.25 } }], null),
      halo: sprite(C, [{ strokes: [{ pts: [[w.x - s(20), w.y + w.h / 2], [w.x + w.w + s(20), w.y + w.h / 2]], w: w.h + s(40), p: 0.5, col: '#f6aa5a', k: 'smudge', v: k }], opt: { blur: 8, blend: 0.9, soft: 0.38, amax: 0.85, relief: 0 } }], null),
      cx: (w.x + w.w / 2) * C.z + C.V.tx, cy: (w.y + w.h / 2) * C.z + C.V.ty,
    }));
    // ---- the neighbour's roof, chimney, laundry pole and line
    const Ld0 = R0.laundry, rr = [];
    const roofPoly = [[1150, 700], [1960, 690], [1960, 800], [1150, 800]];
    E.hatch(roofPoly, { seed: 'roof', ang: 0.012, sp: s(7), w: C.sw(9, 14), len: C.sw(50, 160), kind: 'side', jit: 0.02, over: s(2), viewRect: vr, col: (m, r) => r() < 0.25 ? null : { col: pick(r, ['#2f2542', '#382b4c', '#30283e']), p: rnd(r, 0.36, 0.5) } }, rr);
    E.pass(g, C.V, rr, { blur: 0.8, soft: 0.08, clip: [roofPoly] });
    const ch = [];
    E.hatch(Ld0.chimney, { seed: 'chim', ang: -Math.PI / 2, sp: s(6), w: C.sw(8, 12), len: C.sw(18, 50), kind: 'side', jit: 0.04, over: s(1), viewRect: vr, col: (m, r) => ({ col: m[0] > 1792 ? pick(r, ['#9a5a74', '#b06a7a']) : pick(r, ['#3c2e50', '#46385a', '#3a2c4a']), p: rnd(r, 0.48, 0.64) }) }, ch);
    E.hatch(Ld0.chimneyCap, { seed: 'cap', ang: 0, sp: s(4), w: C.sw(6, 9), len: C.sw(20, 50), kind: 'side', jit: 0.02, over: s(1), viewRect: vr, col: (m, r) => ({ col: pick(r, ['#4c3c62', '#56446c']), p: rnd(r, 0.6, 0.75) }) }, ch);
    E.pass(g, C.V, ch, { blur: 0.6, soft: 0.07, dir: [0, -1], clip: [Ld0.chimney, Ld0.chimneyCap] });
    const cl2 = [];
    for (let yy = 560; yy < 700; yy += 22) cl2.push(E.line([[1742, yy], [1790 + (yy % 3) * 4, yy + 1]], s(1.6), 0.45, '#251c34', yy % 7));
    cl2.push(E.line([[1806, 538], [1806, 700]], s(3), 0.9, '#cc8288', 4), E.line([[1730, 524], [1818, 523]], s(2.6), 0.9, '#e0a6a2', 6));
    cl2.push(E.line([[1740, 548], [1740, 506]], s(1.5), 0.34, '#a99cc4', 1), E.line([[1808, 548], [1808, 500]], s(1.5), 0.32, '#a99cc4', 8)); // construction plumb lines
    cl2.push(E.line([[1150, 701], [1960, 691]], s(2.6), 0.6, '#7a5272', 3));
    cl2.push(E.line(Ld0.pole, s(8), 1.1, '#1c1628', 2), E.line([[Ld0.pole[0][0] + s(3), Ld0.pole[0][1]], [Ld0.pole[1][0] + s(3), Ld0.pole[1][1] + 6]], s(2), 0.55, '#8a5068', 4));
    cl2.push(E.line(L.resample(Ld0.line, 12, false), s(2.4), 0.95, '#19132a', 6));
    for (const p of Ld0.pins) cl2.push({ pts: [[p[0] - s(1.5), p[1] - s(2)], [p[0] + s(1.5), p[1] + s(5)]], w: s(4), p: 1.0, col: '#e8dccc', k: 'dab', v: 2 });
    E.pass(g, C.V, cl2, { soft: 0.05, blur: 0.3 });
    // a faint construction line across the far skyline (the eye level, left from the lay-in)
    const gl = [];
    for (let x = -10; x < 1930; x += 240) gl.push(E.line([[x, 762 - x * 0.002], [x + 170 + (x % 50), 762 - (x + 170) * 0.002]], s(1.5), 0.3, '#a296c2', (x / 240) | 0));
    E.pass(g, C.V, gl, { soft: 0.05 });
    C.back = back;

    // ---- the front: the ledge, its bricks, pastel dust
    const front = E.canvas(W, H), fg = front.getContext('2d');
    const Le = S.LEDGE;
    const seat = x => 1 - 0.55 * ss(470, 520, x) * (1 - ss(940, 975, x)) - 0.5 * ss(130, 150, x) * (1 - ss(235, 255, x));
    const lt = E.hatch(Le.top, { seed: 'ltop', ang: 0, sp: s(4.4), w: C.sw(7, 11), len: C.sw(60, 220), kind: 'side', jit: 0.01, over: s(4), viewRect: vr,
      col: (m, r) => ({ col: pick(r, ['#b0a0b4', '#c2b2c2', '#a294ac', '#bca6b2']), p: rnd(r, 0.72, 0.92) * seat(m[0]) }) });
    E.pass(fg, C.V, lt, { blur: 0.5, soft: 0.07, clip: [Le.top] });
    const lc = E.hatch(Le.cap, { seed: 'lcap', ang: 0, sp: s(6), w: C.sw(9, 14), len: C.sw(60, 200), kind: 'side', jit: 0.01, over: s(4), viewRect: vr,
      col: (m, r) => m[1] < 812 ? { col: pick(r, ['#8a7c90', '#988a9c', '#80748c']), p: rnd(r, 0.55, 0.7) * (0.75 + 0.25 * seat(m[0])) } : { col: pick(r, ['#6a5e7e', '#74688a']), p: rnd(r, 0.42, 0.56) } });
    E.pass(fg, C.V, lc, { blur: 0.7, soft: 0.08, clip: [Le.cap] });
    const le = [];
    for (let x = -20, k = 0; x < 1940; k++) { const r = L.rng('le' + k), len = rnd(r, 70, 210); if (r() < 0.82) le.push({ pts: [[x, 792.4 + (r() - 0.5) * 0.8], [x + len, 792.4 + (r() - 0.5) * 0.8]], w: s(2.8), p: 0.85 * seat(x + len / 2), col: '#ddcfdc', k: 'tip', v: k }); x += len * rnd(r, 0.85, 1.1); }
    for (let x = -20, k = 0; x < 1940; k++) { const r = L.rng('lb' + k), len = rnd(r, 90, 260); le.push({ pts: [[x, 828.5], [x + len, 828.5 + (r() - 0.5)]], w: s(4.5), p: 0.8, col: '#211b2e', k: 'tip', v: k + 3 }); x += len * 0.9; }
    // contact shadows on the ledge top
    le.push({ pts: [[508, 783], [700, 784]], w: s(6), p: 0.55, col: '#2a2240', k: 'side', v: 2 }, { pts: [[143, 785], [237, 785]], w: s(6), p: 0.6, col: '#2a2240', k: 'side', v: 5 });
    E.pass(fg, C.V, le, { soft: 0.05, blur: 0.3 });
    // bricks: a few side strokes each, the mortar left as bare paper
    const bricks = [], bpolys = [];
    const vig = (x, y) => (0.86 - 0.7 * ss(870, 1085, y)) * (1 - 0.45 * ss(1760, 1930, x) * ss(860, 1000, y)) * (1 - 0.45 * ss(160, -10, x) * ss(860, 1000, y));
    Le.bricks.forEach((b, k) => {
      // a hand does not finish every brick: lower rows are more often only begun (a stroke or two) or left as paper
      const row = Math.max(0, Math.round((b.y - 836) / 38)), r0 = L.h2(k, 7, 3), mid = ss(1500, 900, Math.abs(b.x + b.w / 2 - 760));
      if (r0 < (0.02 + 0.035 * row) * (1 - 0.6 * mid)) return;
      const part = r0 < (0.08 + 0.06 * row) * (1 - 0.5 * mid) ? 0.3 + 0.4 * L.h2(k, 8, 3) : 1;
      const x0 = L.h2(k, 9, 3) < 0.5 ? b.x : b.x + b.w * (1 - part), x1 = x0 + b.w * part;
      const poly = [[x0, b.y], [x1, b.y], [x1, b.y + b.h], [x0, b.y + b.h]];
      if (b.x > vr[2] + 20 || b.x + b.w < vr[0] - 20 || b.y > vr[3] + 20 || b.y + b.h < vr[1] - 20) return;
      bpolys.push(poly);
      const set = b.v < 0.28 ? ['#55343a', '#5e3840'] : b.v < 0.6 ? ['#6e4446', '#784a48'] : b.v < 0.86 ? ['#80504a', '#88544c'] : ['#644658', '#6c4a5a'];
      E.hatch(poly, { seed: 'brick' + k, ang: (L.h2(k, 1, 9) - 0.5) * 0.06, sp: s(7.5), w: C.sw(10, 13), len: C.sw(34, 100), kind: 'side', jit: 0.03, over: s(4), viewRect: vr,
        col: (m, r) => ({ col: pick(r, set), p: rnd(r, 0.46, 0.66) * vig(m[0], m[1]) }) }, bricks);
      if (b.v > 0.5 && part === 1) bricks.push({ pts: [[b.x + s(3) + L.h2(k, 2, 1) * 20, b.y + s(2.5)], [b.x + b.w - s(4) - L.h2(k, 3, 1) * 30, b.y + s(2.5)]], w: s(2.6), p: 0.55 * vig(b.x, b.y), col: b.v > 0.8 ? '#b0705e' : '#9c6256', k: 'tip', v: k });
    });
    E.pass(fg, C.V, bricks, { blur: 0.5, soft: 0.07, clip: bpolys });
    const mort = [];
    for (let row = 0; row < 7; row++) { const y = 836 + row * 38 + 1.5; for (let x = -100, k = 0; x < 1940; k++) { const r = L.rng('mo' + row + '_' + k), len = rnd(r, 60, 240); if (r() < 0.45) mort.push({ pts: [[x, y], [x + len, y + (r() - 0.5)]], w: s(2.2), p: 0.38 * vig(x, y), col: '#6a5a6c', k: 'tip', v: k }); x += len * rnd(r, 1.0, 1.6); } }
    E.pass(fg, C.V, mort, { soft: 0.06 });
    // pastel dust that fell on the ledge top under the work
    const dust = [], dr = L.rng('dust');
    for (let i = 0; i < 70; i++) { const x = i < 50 ? rnd(dr, 480, 990) : rnd(dr, 120, 270), y = rnd(dr, 779, 791), c = pick(dr, ['#e0a02a', '#c0582e', '#f0a066', '#d8c8d0', '#3a9a90']); dust.push({ pts: [[x, y], [x + s(rnd(dr, 1, 3)), y]], w: s(rnd(dr, 1.4, 2.6)), p: rnd(dr, 0.5, 0.9), col: c, k: 'dab', v: i }); }
    E.pass(fg, C.V, dust, { soft: 0.05 });
    C.front = front;

    // ---- the pot (static, drawn above the leaves in the moving layer)
    const Pl = R0.plant;
    const potV = vol(Pl.pot, M.pot, C, { seed: 'pot', angA: -Math.PI / 2, angB: -1.05, spA: 6, wA: [8, 12], lenA: [18, 40], Ld: nz([1, -0.1]) });
    const rimV = vol(Pl.rim, M.pot, C, { seed: 'rim', angA: 0, angB: -1.05, spA: 4, wA: [6, 9], lenA: [20, 50], rimLen: 14, Ld: nz([1, -0.6]) });
    const potX = [{ strokes: [E.line([[Pl.rim[0][0] + s(4), Pl.rim[0][1] + s(1.2)], [Pl.rim[1][0] - s(4), Pl.rim[1][1] + s(1.2)]], s(2.6), 0.9, '#f2b080', 3), E.line(L.smooth([[133, 704], [190, 696], [247, 704]], false, 6), s(1.5), 0.3, '#a99cc4', 6)], opt: { soft: 0.05 } }];
    const withClip = (ps, poly) => ({ strokes: ps.strokes, opt: Object.assign({}, ps.opt, { clip: ps.opt.clip === 'self' ? [poly] : null }) });
    C.sprites.pot = sprite(C, potV.map(ps => withClip(ps, Pl.pot)).concat(rimV.map(ps => withClip(ps, Pl.rim)), potX), null);
  }

  // ------------------------------------------------------------------ the woman: part specs
  const SPEC = {};
  const add = (id, map, build, extra) => { SPEC[id] = Object.assign({ id, map, build }, extra || {}); };
  // scarf tail streaming left in the breeze: knitted ribs across, length strokes along
  add('scarfTail', 'limb', (rp, C) => {
    const lv = limbVol(rp.poly, [false, false], M.scarf, C, { seed: 'stail', wA: [8, 12], lenA: [20, 50], angB: Math.PI / 2, spB: 4.6, wB: [2.6, 3.6], lenB: [14, 26], bowB: 0.25, rimLen: 18, cutA: 0.05, skipA: 0.1, pA: 1.1, Ld: nz([0.3, -1]) });
    return lv.passes;
  }, { caps: [false, false] });
  add('legFar', 'static', (rp, C) => limbVol(rp.poly, [true, true], M.trousersD, C, { seed: 'legF', pA: 0.9, wA: [9, 13], lenA: [30, 70], topP: 1.2 }).passes, { group: 'back', caps: [true, true] });
  add('shoeFar', 'static', (rp, C) => vol(rp.poly, M.shoe, C, { seed: 'shoeF', angA: -1.4, wA: [7, 10], lenA: [12, 30], spA: 5, pA: 0.9 }), { group: 'back' });
  add('armFar', 'limb', (rp, C) => limbVol(rp.poly, [true, true], M.jacketD, C, { seed: 'armF', wA: [8, 12], lenA: [20, 46], pA: 0.85, rimP: 0.6 }).passes, { caps: [true, true] });
  add('handFar', 'translate', (rp, C) => vol(rp.poly, M.skinD, C, { seed: 'handF', angA: 0.3, wA: [5, 8], lenA: [8, 18], spA: 4, noB: true, rimLen: 10 }));
  // neck: a rubbed-in underlayer, then fine low-contrast strokes wrapping round the column (across it, a little bowed)
  add('neck', 'limb', (rp, C) => limbVol(rp.poly, [true, true], M.skin, C, { seed: 'neck', angA: 0, wA: [9, 13], lenA: [18, 34], spA: 4.6, blendA: 0.85, blurA: 3.2 * Math.max(1, C.z * 0.8), colA: colUnder,
    angB: Math.PI / 2 - 0.12, spB: 2.8, wB: [1.8, 2.6], lenB: [6, 12], bowB: 0.35, colB: (Mt, sh) => colSoft(Mt, sh, [0.38, 0.55]), clipB: true, rimLen: 14, rimP: 0.6, topP: 0, Ld: nz([1, 0.15]) }).passes, { caps: [true, true] });
  add('torso', 'idw', (rp, C) => {
    const ax = Math.atan2(784 - 540, 520 - 562);
    const v = vol(rp.poly, M.jacket, C, { seed: 'torso', angA: ax, angB: -1.02, spA: 6.2, wA: [10, 15], lenA: [24, 60], rimLen: 24, rimWidth: 11, topW: 9, clipB: true, cutA: 0.3, skipA: 0.35, rimP: 1.15, rimW2: 5 });
    // construction: the gesture line of the back, left visible beside the form
    const back = L.smooth([[548, 520], [512, 590], [494, 680], [490, 770]], false, 6);
    v.unshift({ strokes: [E.line(back.map(p => [p[0] - C.s(7), p[1]]), C.s(1.6), 0.34, '#a99cc4', 4), E.line([[600, 548], [640, 680], [662, 760]], C.s(1.4), 0.26, '#a99cc4', 9)], opt: { soft: 0.05 } });
    return v;
  });
  add('head', 'head', (rp, C) => buildHead(rp, C));
  add('ear', 'head', (rp, C) => vol(rp.poly, M.skinD, C, { seed: 'ear', angA: 1.2, wA: [5, 7], lenA: [8, 16], spA: 3.6, noB: true, rimLen: 10, rimInset: 1.6 }).concat([{ strokes: [E.line(L.smooth(rp.poly.slice(2, 9), false, 3).map(p => [p[0] - C.s(1.5), p[1]]), C.s(1.8), 0.55, '#3a2420', 5)], opt: { soft: 0.05 } }]));
  add('earring', 'head', (rp, C) => { const [x, y, r] = rp.circle; return [{ strokes: [
    { pts: [[x - r * 0.9, y], [x + r * 0.9, y]], w: r * 1.9, p: 1.5, col: '#e8b848', k: 'dab', v: 6 },
    { pts: [[x - r * 0.1, y - r * 0.35], [x + r * 0.5, y - r * 0.35]], w: r * 0.6, p: 1.3, col: '#fff2b4', k: 'dab', v: 2 },
    E.line([[x - r * 0.7, y + r * 0.6], [x + r * 0.5, y + r * 0.85]], C.s(1.5), 0.6, '#8a5a1a', 3)], opt: { soft: 0.05 } }]; }, { noGround: true });
  add('hair', 'head', (rp, C) => buildHair(rp, C), { noGround: true });
  add('scarf', 'translate', (rp, C) => {
    const v = vol(rp.poly, M.scarf, C, { seed: 'scarf', angA: -0.35, angB: 1.45, spA: 5.5, wA: [8, 12], lenA: [16, 40], spB: 4.2, wB: [2.6, 3.6], lenB: [10, 18], pB: 1.05, rimLen: 18, Ld: nz([1, -0.5]) });
    return v;
  });
  add('scarfFold', 'translate', (rp, C) => [], { lineFrom: true });
  add('thigh', 'static', (rp, C) => limbVol(rp.poly, [true, true], M.trousers, C, { seed: 'thigh', wA: [10, 15], lenA: [26, 64], topP: 1.25, rimP: 0.8 }).passes, { group: 'front', caps: [true, true] });
  add('shin', 'static', (rp, C) => limbVol(rp.poly, [true, true], M.trousers, C, { seed: 'shin', wA: [9, 14], lenA: [24, 56], rimP: 1.0, topP: 0.9 }).passes, { group: 'front', caps: [true, true] });
  add('shoe', 'static', (rp, C) => vol(rp.poly, M.shoe, C, { seed: 'shoe', angA: -0.1, wA: [7, 10], lenA: [16, 40], spA: 4.5, pA: 1.05, Ld: nz([0.6, -1]) }).concat([{ strokes: [
    E.line([[684, 772], [706, 768]], C.s(1.8), 0.6, '#6a6280', 2), E.line([[690, 778], [712, 773]], C.s(1.6), 0.5, '#6a6280', 6)], opt: { soft: 0.05 } }]), { group: 'front' });
  add('sole', 'static', (rp, C) => [{ strokes: [E.line([[rp.poly[0][0], rp.poly[0][1] + 2], [rp.poly[1][0], rp.poly[1][1] + 2]], C.s(5), 0.9, '#b8ad9e', 4), E.line([[rp.poly[0][0] + 2, rp.poly[2][1] + 0.5], [rp.poly[1][0], rp.poly[2][1] + 0.5]], C.s(2.2), 0.8, '#2a2236', 7)], opt: { soft: 0.05 } }], { group: 'front' });
  add('mug', 'mug', (rp, C) => buildMug(rp, C));
  add('arm', 'limb', (rp, C) => {
    const lv = limbVol(rp.poly, [true, true], M.jacket, C, { seed: 'arm', wA: [9, 13], lenA: [20, 50], rimLen: 22, angB: 0.95 });
    // elbow fold accents
    const R = lv.R, s1 = R.cum[Math.floor(R.n / 2)];
    lv.passes.push({ strokes: [{ pts: [[s1 - C.s(8), -0.7], [s1 + C.s(2), -0.1]], w: C.s(2.6), p: 0.7, col: '#4a2526', k: 'tip', v: 3 }, { pts: [[s1 - C.s(2), -0.9], [s1 + C.s(10), -0.4]], w: C.s(2.2), p: 0.55, col: '#5e2a24', k: 'tip', v: 8 }], opt: { soft: 0.05 } });
    return lv.passes;
  }, { caps: [true, true] });
  add('cuff', 'limb', (rp, C) => limbVol(rp.poly, [false, false], M.jacketD, C, { seed: 'cuff', angA: Math.PI / 2, wA: [5, 7], lenA: [10, 30], spA: 4, noB: true, rimP: 0.7 }).passes, { caps: [false, false] });
  add('hand', 'translate', (rp, C) => {
    const v = vol(rp.poly, M.skin, C, { seed: 'hand', angA: 0.25, wA: [5, 8], lenA: [8, 20], spA: 3.6, noB: true, rimLen: 12, Ld: nz([0.8, -0.6]), cutA: 0.1, skipA: 0.2 });
    // fingers wrapped round the mug: four bands, a lit top edge on each, a dark crease between
    const hd = [rp.poly[0][0] + 6, rp.poly[0][1] + 14], fw = Math.max(C.s(1.6), 0.9), fs = [];
    [-9.5, -3.2, 3.1, 9.2].forEach((dy, k) => {
      const x0 = hd[0] - 3 + k * 1.5, x1 = hd[0] + 25 - k * 1.2, y = hd[1] + dy;
      fs.push({ pts: [[x0, y + 0.6], [(x0 + x1) / 2, y - 0.6], [x1, y + 0.4]], w: 5.6, p: 0.8, col: k % 2 ? M.skin.base : M.skin.light, k: 'side', v: k + 2 });
      fs.push({ pts: [[x0 + 2, y - 2.2], [x1 - 1, y - 2.4]], w: Math.max(C.s(2), 1.1), p: 0.75, col: M.skin.rim, k: 'tip', v: k + 5 });
      if (k < 3) fs.push({ pts: [[x0 + 3, y + 3.1], [x1 - 2, y + 3.0]], w: fw, p: 0.6, col: '#3e2420', k: 'tip', v: k + 9 });
    });
    fs.push({ pts: [[hd[0] + 26, hd[1] - 11], [hd[0] + 29, hd[1] + 9]], w: Math.max(C.s(1.8), 1), p: 0.45, col: '#3e2420', k: 'tip', v: 3 });
    v.push({ strokes: fs, opt: { soft: 0.05, blur: 0.3, clip: 'self' } });
    return v;
  });
  function buildHead(rp, C) {
    const { C: Cc, r } = R0.woman.head, s = C.s, poly = rp.poly, Mt = M.skin, zb = Math.max(1, C.z * 0.8);
    const Hh = p => [Cc[0] + p[0] * r, Cc[1] + p[1] * r];
    const sh = E.shader(poly, nz([1, -0.12]), { rimW: s(8), topW: s(6) });
    // 1) warm underlayer, laid broad and rubbed in with a finger: no paper left showing in the face
    const under = E.hatch(poly, { seed: 'faceU', ang: 1.2, sp: s(5), w: C.sw(10, 14), len: C.sw(16, 30), kind: 'side', jit: 0.1, over: s(3), viewRect: C.vr, col: colUnder(Mt, sh) });
    // 2) fine strokes that wrap the form: short arcs on rings round the cheekbone (forehead dome, cheek, jaw)
    const form = [], rr = L.rng('faceF'), fc = Hh([0.5, 0.12]), pick2 = colSoft(Mt, sh, [0.52, 0.72]);
    const ringSp = s(3.4);
    const tilt = -0.35, ct = Math.cos(tilt), st = Math.sin(tilt);   // the rings lean with the jaw
    for (let rad = 0.22 * r, ring = 0; rad < 1.12 * r; rad += ringSp * (0.8 + 0.4 * rr()), ring++) {
      let th = rr() * Math.PI * 2; const th1 = th + Math.PI * 2;
      const ox = fc[0] + (rr() - 0.5) * 0.08 * r, oy = fc[1] + (rr() - 0.5) * 0.08 * r;   // a hand never hits the same centre twice
      while (th < th1) {
        const lenPx = L.lerp(s(7), s(15), rr()), dth = lenPx / rad, gap = dth * (0.2 + 0.7 * rr());
        const rj = rad + (rr() - 0.5) * ringSp * 0.9, bow = (rr() - 0.5) * 0.25, pts = [];
        for (let k = 0; k <= 4; k++) { const a = th + dth * k / 4, rk = rj * (1 + bow * Math.sin(Math.PI * k / 4) * 0.1), ex = Math.cos(a) * rk, ey2 = Math.sin(a) * rk * 1.2; pts.push([ox + ex * ct - ey2 * st, oy + ex * st + ey2 * ct]); }
        const mid = pts[2];
        if (L.inside(mid, poly)) { const c = pick2(mid, rr); form.push({ pts, w: L.lerp(s(1.8), s(2.8), rr()), p: c.p, col: c.col, k: 'tip', v: Math.floor(rr() * 16) }); }
        th += dth + gap;
      }
    }
    // 3) soft shadow under the jaw and warm blooms on cheekbone, nose, chin, brow — blended, low contrast
    const soft = [];
    E.edge(poly, { seed: 'jaw', ds: s(2), len: s(16), inset: s(3), insetJ: s(1.5), w: C.sw(4, 6), kind: 'side', pred: n => n[1] > 0.55 ? (n[1] - 0.5) * 2 : 0, col: (p, wg) => ({ col: '#5a3634', p: 0.4 + 0.2 * wg }) }, soft);
    const hiPts = [[0.56, 0.08, 0.15, 0.7], [0.94, 0.1, 0.07, 0.75], [0.86, 0.62, 0.08, 0.6], [0.7, -0.5, 0.1, 0.55]];
    for (const [hx, hy, hs, hp] of hiPts) { const c = Hh([hx, hy]); soft.push({ pts: [[c[0] - hs * r * 0.6, c[1] + hs * r * 0.3], [c[0] + hs * r * 0.6, c[1] - hs * r * 0.3]], w: hs * r * 0.8, p: hp, col: '#c98458', k: 'smudge', v: 2 }); }
    // 4) the sky's afterglow catches the profile: warm rim just inside the edge, heaviest on the nose and lips (last)
    const rim = [], rw = Math.max(s(3.2), 0.06 * r), rq = L.rng('headrim');
    const runs = [[[0.64, -0.74], [0.78, -0.5], [0.85, -0.3], [0.86, -0.12], 1.05, '#f9a878'], [[0.88, -0.04], [0.96, 0.06], [1.01, 0.15], 1.25, '#ffc08a'],
      [[0.89, 0.31], [0.91, 0.39], 1.1, '#fbb080'], [[0.9, 0.56], [0.88, 0.68], [0.82, 0.79], 1.05, '#f9a878']];
    for (const run of runs) {
      const col = run.pop(), p = run.pop();
      rim.push({ pts: L.smooth(run.map(q => Hh([q[0] - 0.045, q[1]])), false, 3), w: rw * (0.85 + 0.3 * rq()), p, col, k: 'tip', v: Math.floor(rq() * 16) });
    }
    const nt = Hh([0.96, 0.15]); rim.push({ pts: [[nt[0] - 0.03 * r, nt[1] - 0.01 * r], [nt[0] + 0.01 * r, nt[1]]], w: 0.05 * r, p: 1.15, col: '#ffd09a', k: 'dab', v: 3 });
    return [
      { strokes: under, opt: { blur: 3.2 * zb, blend: 0.85, soft: 0.2, dir: dirOf(1.2), clip: 'self', relief: 0.02 } },
      { strokes: form, opt: { blur: 0.35, blend: 0.3, soft: 0.08, clip: 'self' } },
      { strokes: soft, opt: { blur: 2.4 * zb, blend: 0.7, soft: 0.18, clip: 'self' } },
      { strokes: rim, opt: { soft: 0.07, blur: 0.5, blend: 0.15, clip: 'self' } },
    ];
  }
  // profile line, drawn on purpose with a darker pastel pencil: lost on the brow, found at the nose and lips
  function profileStrokes(Hh, C, r) {
    const prof = L.smooth([[0.6, -0.8], [0.84, -0.34], [0.86, -0.1], [1.02, 0.14], [1.03, 0.2], [0.88, 0.29], [0.92, 0.4], [0.86, 0.47], [0.9, 0.55], [0.82, 0.8], [0.56, 0.97]].map(p => Hh(p)), false, 5);
    const segs = [[0, 12, 0.32], [10, 26, 0.85], [24, 40, 0.9], [38, 51, 0.6]], lw = Math.max(C.s(2.3), 0.032 * r);
    return segs.map(([a, b, p], k) => ({ pts: prof.slice(a, Math.min(prof.length, b + 1)), w: k === 0 ? lw * 0.8 : lw, p, col: k === 0 ? '#4a2c2a' : '#2e1a1c', k: 'tip', v: 4 + k }));
  }
  // per-drawing features (blink, smile, purse, puff): sized by the head, redrawn only when they change
  function features(F, C) {
    const W0 = F.woman, { C: Cc, r, rot } = W0.head, s = C.s;
    const Hh = p => L.rot([Cc[0] + p[0] * r, Cc[1] + p[1] * r], Cc, rot);
    const lw = (px, u) => Math.max(s(px), u * r);
    const out = [];
    const eye = part(F, 'eye'), lash = part(F, 'lash'), brow = part(F, 'brow'), mouth = part(F, 'mouth'), nos = part(F, 'nostril');
    const open = eye.open, look = W0.pose ? W0.pose.wLook : 0, down = W0.pose ? W0.pose.wBlow : 0;
    // the eye, in profile: back corner to front corner; the upper lid lifts with `open` (the shared rig's lid and blinks)
    const X = u => 0.47 + 0.205 * u, chord = u => -0.095 + 0.01 * u, bump = u => Math.sin(Math.PI * Math.pow(L.clamp(u), 0.85));
    const up = u => chord(u) - 0.085 * open * bump(u), lo = u => chord(u) + 0.03 * bump(u);
    const along = (f, u0, u1, n, dy = 0) => { const q = []; for (let k = 0; k <= n; k++) { const u = L.lerp(u0, u1, k / n); q.push(Hh([X(u), f(u) + dy])); } return q; };
    const ball = [];
    if (open > 0.45) {   // on twos the 0.55 and 4.62 blinks land on one fully closed drawing each
      // upper lid: a firm darker-pastel line, heaviest over the iris, three short lashes at the front
      out.push({ pts: along(up, 0.0, 1.0, 10, -0.004), w: lw(1.9, 0.034), p: 1.1, col: '#1a100e', k: 'tip', v: 2 });
      for (const [u, dl] of [[0.6, 0.05], [0.75, 0.056], [0.89, 0.046]]) {
        const p0 = Hh([X(u), up(u) - 0.006]), p1 = Hh([X(u) + dl * 0.7, up(u) - dl * 0.85]);
        out.push({ pts: [p0, p1], w: lw(1.3, 0.02), p: 0.95, col: '#1a100e', k: 'tip', v: 5 });
      }
      out.push({ pts: along(up, 0.15, 0.85, 6, -0.05 * open - 0.014), w: lw(1.3, 0.022), p: 0.45, col: '#4e2c24', k: 'tip', v: 8 });   // lid crease, faint
      out.push({ pts: along(lo, 0.2, 0.95, 6, 0.006), w: lw(1.6, 0.03), p: 0.62, col: '#c88a62', k: 'tip', v: 10 });                    // lower lid, lighter
      // eyeball (own pass, clipped to the opening): shaded back, iris wedge turned up for the look, sclera, catchlight
      const cx = X(0.62) + 0.01 * look, cy = -0.112 - 0.024 * look + 0.02 * down, ir = 0.05;
      ball.push({ pts: [Hh([X(0.02), chord(0) - 0.01]), Hh([X(0.5), chord(0.5) - 0.01])], w: lw(4, 0.12), p: 0.8, col: '#3a221c', k: 'side', v: 3 });
      ball.push({ pts: [Hh([cx + 0.028, cy + 0.006]), Hh([X(1.0), chord(1.0)])], w: lw(2.6, 0.06), p: 1.05, col: '#efe0d2', k: 'tip', v: 9 });
      ball.push({ pts: [Hh([cx, cy - ir]), Hh([cx, cy + ir])], w: lw(4.2, 0.085), p: 1.5, col: '#1c110d', k: 'dab', v: 1 });
      ball.push({ pts: [Hh([cx + 0.004, cy + ir * 0.2]), Hh([cx + 0.004, cy + ir * 0.8])], w: lw(2, 0.04), p: 0.7, col: '#5a3220', k: 'dab', v: 7 });
      ball.push({ pts: [Hh([cx + 0.012, cy - ir * 0.42]), Hh([cx + 0.022, cy - ir * 0.42])], w: lw(1.7, 0.034), p: 1.55, col: '#fff3dc', k: 'dab', v: 6 });
      ball.push({ pts: along(up, 0.05, 0.95, 6, 0.014), w: lw(1.6, 0.03), p: 0.55, col: '#2a1814', k: 'tip', v: 11 });
      out.eyePoly = along(up, 0, 1, 12).concat(along(lo, 1, 0, 12));
    } else {
      // closed: the lid comes down to a soft downward curve, lashes pointing down
      const cl = along(u => chord(u) + 0.022 * bump(u), 0, 1, 8);
      out.push({ pts: cl, w: lw(2.2, 0.04), p: 1.05, col: '#1a100e', k: 'tip', v: 6 });
      for (const u of [0.55, 0.7, 0.84]) { const q = cl[Math.round(u * (cl.length - 1))]; out.push({ pts: [q, [q[0] + 0.035 * r, q[1] + 0.03 * r]], w: lw(1.2, 0.018), p: 0.85, col: '#1a100e', k: 'tip', v: 4 }); }
    }
    out.ball = ball;
    out.push({ pts: L.smooth(brow.line, false, 4), w: lw(3.4, 0.07), p: 0.9, col: '#1c1418', k: 'tip', v: 9 });
    out.push({ pts: L.smooth(mouth.line, false, 4), w: lw(mouth.purse > 0.3 ? 2.8 : 2.4, mouth.purse > 0.3 ? 0.055 : 0.045), p: 0.95, col: '#4e2420', k: 'tip', v: 11 });
    if (mouth.purse <= 0.3) { const lp = Hh([0.85, 0.53]); out.push({ pts: [[lp[0] - 0.05 * r, lp[1]], [lp[0] + 0.05 * r, lp[1] - 0.01 * r]], w: lw(2.2, 0.04), p: 0.55, col: '#b86a58', k: 'tip', v: 3 }); }
    out.push({ pts: nos.line, w: lw(2, 0.035), p: 0.8, col: '#3a221e', k: 'tip', v: 7 });
    return out;
  }
  function buildHair(rp, C) {
    const { C: Cc, r } = R0.woman.head, s = C.s, rr = L.rng('hair');
    const blobs = rp.blobs, outline = rp.poly;
    const hairline = p => { const u = (p[0] - Cc[0]) / r, v = (p[1] - Cc[1]) / r; const um = v < -0.72 ? 0.7 : v < -0.18 ? L.lerp(0.6, 0.3, (v + 0.72) / 0.54) : L.lerp(0.3, -0.02, L.clamp((v + 0.18) / 0.5)); return u < um + (L.vnoise(v * 9, 3.3, 41) - 0.5) * 0.12; };
    const insideHair = p => hairline(p) && (L.inside(p, outline) || blobs.some(b => Math.hypot(p[0] - b.x, p[1] - b.y) < b.r * 0.92));
    const base = [], sheen = [], rim = [], block = [];
    // mass: dark side-strokes under everything
    const bb = L.bbox(outline.concat(blobs.map(b => [b.x - b.r, b.y - b.r]), blobs.map(b => [b.x + b.r, b.y + b.r])));
    const rect = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]];
    E.hatch(rect, { seed: 'hairA', ang: 0.9, sp: s(5), w: C.sw(7, 11), len: C.sw(10, 26), kind: 'side', jit: 0.3, over: 0, viewRect: C.vr, col: (m, r) => insideHair(m) ? { col: pick(r, ['#150f18', '#1c1520', '#120d14']), p: rnd(r, 0.6, 0.8) } : null }, block);
    // curls: scumbled loops on a jittered grid
    const step = s(6.5);
    for (let y = bb[1]; y < bb[3]; y += step) for (let x = bb[0]; x < bb[2]; x += step) {
      const p = [x + (rr() - 0.5) * step * 0.9, y + (rr() - 0.5) * step * 0.9];
      const rad = s(rnd(rr, 2.6, 4.4)), ww = s(rnd(rr, 2.2, 3.2)), vv = Math.floor(rr() * 16), cw = rr() < 0.5, pp = rnd(rr, 0.75, 0.98), cc = pick(rr, ['#0e0a10', '#17111a', '#201824']);
      if (!insideHair(p)) continue;
      base.push({ pts: E.loop(p, rad, rr, { cw }), w: ww, p: pp, col: cc, k: 'tip', v: vv, sw: sway(p, Cc, r) });
    }
    // each curl of the silhouette gets its own loop, sheen on the upper side, warm rim on the side facing the glow
    blobs.forEach((b, k) => {
      const c = [b.x, b.y], rad = b.r * 0.62;
      if (!hairline(c)) return;
      base.push({ pts: E.loop(c, rad, rr, { cw: k % 2 === 0, turns: 1.1 }), w: s(2.8), p: 0.9, col: '#120d14', k: 'tip', v: k % 16, sw: sway(c, Cc, r) });
      const up = (Cc[1] - b.y) / r, back = (Cc[0] - b.x) / r, front = (b.x - Cc[0]) / r;
      if (up + back * 0.5 > 0.35 && rr() < 0.55) {
        const a0 = -Math.PI * rnd(rr, 0.7, 1.0), a1 = a0 + Math.PI * rnd(rr, 0.25, 0.6), rad2 = b.r * rnd(rr, 0.45, 0.8), pts = [];
        for (let i = 0; i <= 6; i++) { const a = L.lerp(a0, a1, i / 6); pts.push([b.x + Math.cos(a) * rad2, b.y + Math.sin(a) * rad2]); }
        sheen.push({ pts, w: s(rnd(rr, 2.2, 3.2)), p: rnd(rr, 0.55, 0.8), col: pick(rr, ['#4c4a82', '#5c5a92', '#45437a', '#6a5e98']), k: 'tip', v: k % 16, sw: sway(c, Cc, r) });
      }
      if (front > 0.2 && rr() < 0.85) {
        const a0 = -Math.PI * 0.45, a1 = Math.PI * 0.25, pts = [];
        for (let i = 0; i <= 5; i++) { const a = L.lerp(a0, a1, i / 5); pts.push([b.x + Math.cos(a) * b.r * 0.75, b.y + Math.sin(a) * b.r * 0.75]); }
        rim.push({ pts, w: s(rnd(rr, 2.2, 3)), p: rnd(rr, 0.6, 0.85), col: pick(rr, ['#b4623c', '#c87444', '#9a5236']), k: 'tip', v: (k + 5) % 16, sw: sway(c, Cc, r) });
      }
    });
    // construction: the skull's circle, an arc left behind the curls
    const arc = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.62 + i / 14 * 0.5); arc.push([Cc[0] + Math.cos(a) * r * 1.28, Cc[1] + Math.sin(a) * r * 1.22]); }
    return [
      { strokes: [E.line(arc, s(1.5), 0.3, '#a99cc4', 3)], opt: { soft: 0.05 } },
      { strokes: block, opt: { blur: 1.4, blend: 0.3, soft: 0.1, dir: [1, -1] } },
      { strokes: base, opt: { soft: 0.07, blur: 0.4 } },
      { strokes: sheen, opt: { soft: 0.06, blur: 0.3 } },
      { strokes: rim, opt: { soft: 0.06, blur: 0.3 } },
    ];
  }
  // back curls lift in the breeze: weight by how far behind the crown a curl sits
  function sway(p, Cc, r) { return L.clamp(((Cc[0] - p[0]) / r - 0.45) * 1.2, 0, 1); }

  function buildMug(rp, C) {
    const s0 = C.s, s = v => Math.max(s0(v), v * 0.42), poly = rp.poly; // [tl, tr, br, bl] at rest; lines scale with the mug
    const xl = poly[0][0], xr = poly[1][0], yt = poly[0][1], yb = poly[2][1];
    const strokes = [], hi = [], lines = [];
    // body: vertical side strokes, cylindrical light across
    E.hatch(poly, { seed: 'mugA', ang: -Math.PI / 2, sp: s0(4.6), w: C.sw(7, 10), len: C.sw(16, 40), kind: 'side', jit: 0.05, over: s(1), viewRect: C.vr,
      col: (m, r) => { const u = (m[0] - xl) / (xr - xl); if (u < 0.22) return { col: r() < 0.6 ? M.mug.shade : M.mug.deep, p: rnd(r, 0.5, 0.66) }; if (u < 0.55) return { col: M.mug.base, p: rnd(r, 0.62, 0.78) }; if (u < 0.85) return { col: r() < 0.6 ? M.mug.light : M.mug.base, p: rnd(r, 0.7, 0.86) }; return { col: M.mug.shade, p: rnd(r, 0.5, 0.65) }; } }, strokes);
    // the stick-edge highlight, laid last and heavy; warm reflected light from the jacket on the shadow side
    const hx = L.lerp(xl, xr, 0.7);
    hi.push({ pts: [[hx, yt + s(5)], [hx - s(1), yb - s(6)]], w: s(4.2), p: 1.25, col: M.mug.rim, k: 'tip', v: 5 });
    hi.push({ pts: [[hx + s(1.5), yt + s(8)], [hx + s(1), yt + s(22)]], w: s(2.6), p: 1.2, col: M.mug.hi, k: 'tip', v: 9 });
    hi.push({ pts: [[xl + s(3), yt + s(14)], [xl + s(4), yb - s(8)]], w: s(2.6), p: 0.55, col: '#b0603e', k: 'tip', v: 2 });
    // rim: tea surface and lip catching the sky
    hi.push({ pts: [[xl + s(1), yt + s(1.8)], [xr - s(1), yt + s(1.8)]], w: s(3.2), p: 0.95, col: '#2a1612', k: 'tip', v: 3 });
    hi.push({ pts: [[xl - s(1), yt - s(0.4)], [xr + s(1), yt - s(0.4)]], w: s(2.6), p: 1.0, col: M.mug.rim, k: 'tip', v: 6 });
    // handle: a thick teal stroke with a highlight
    const hd = L.smooth(rp.handle, false, 4);
    hi.push({ pts: hd, w: Math.max(s0(7.5), 6.5), p: 1.05, col: M.mug.base, k: 'tip', v: 1 }, { pts: hd.map(p => [p[0] - 0.8, p[1] + 1]), w: Math.max(s0(3), 2.2), p: 0.7, col: M.mug.shade, k: 'tip', v: 3 });
    hi.push({ pts: hd.map(p => [p[0] + s(1.5), p[1] - s(1.2)]), w: s(2.4), p: 0.9, col: M.mug.rim, k: 'tip', v: 8 });
    // outline drawn on purpose: left side, bottom, handle's outer edge — lost at the lit top right
    lines.push({ pts: [[xl - s(0.2), yt + s(4)], [poly[3][0], yb]], w: s(2.4), p: 0.85, col: '#0d2629', k: 'tip', v: 4 });
    lines.push({ pts: [[poly[3][0] + s(1), yb + s(0.5)], [poly[2][0] - s(2), yb + s(0.5)]], w: s(2.6), p: 0.9, col: '#0d2629', k: 'tip', v: 10 });
    lines.push({ pts: [[xr + s(0.3), yt + s(20)], [poly[2][0], yb - s(2)]], w: s(2.0), p: 0.55, col: '#0d2629', k: 'tip', v: 12 });
    lines.push({ pts: hd.map(p => [p[0] + s(3.4), p[1]]), w: s(1.8), p: 0.6, col: '#0d2629', k: 'tip', v: 13 });
    // construction: the ellipse of the rim, sketched first
    const el = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * 2 * i / 16; el.push([(xl + xr) / 2 + Math.cos(a) * (xr - xl) * 0.56, yt + Math.sin(a) * s(5)]); }
    return [
      { strokes: [E.line(el, s(1.4), 0.3, '#a99cc4', 2)], opt: { soft: 0.05 } },
      { strokes, opt: { blur: 0.9, blend: 0.2, soft: 0.08, dir: [0, -1], clip: 'self' } },
      { strokes: hi, opt: { soft: 0.05, blur: 0.3 } },
      { strokes: lines, opt: { soft: 0.05, blur: 0.25 } },
    ];
  }

  // ground: a part's silhouette is first rubbed back to bare paper, so whatever lies behind it (city, an
  // overlapped limb) does not shine through the gaps between its strokes: the gaps show paper, as on a real sheet.
  // The fill is blurred a little and goes through the tooth threshold, so its edge breaks like a pastel edge.
  function groundPass(C, polys) {
    const V = C.V; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const poly of polys) for (const p of poly) { const sx = p[0] * V.z + V.tx, sy = p[1] * V.z + V.ty; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; }
    return { strokes: [], opt: { blur: 1.1, soft: 0.1, gain: 1.45, relief: 0, dirK: 0.05, extra: { bbox: [x0, y0, x1, y1], draw: g => {
      g.beginPath();
      for (const poly of polys) { g.moveTo(poly[0][0] * V.z + V.tx, poly[0][1] * V.z + V.ty); for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0] * V.z + V.tx, poly[i][1] * V.z + V.ty); g.closePath(); }
      g.fillStyle = g.createPattern(PAPER, 'no-repeat'); g.fill('nonzero');
    } } } };
  }

  // ------------------------------------------------------------------ render a part into a drawing
  function partPasses(C, spec, rp) { const key = 'P_' + spec.id; return C.cache[key] || (C.cache[key] = spec.build(rp, C)); }
  // A part whose motion in this drawing is rigid, or within a fraction of a pixel of an affine move (breathing),
  // is not re-drawn: its drawing at rest (cached once per camera, grain locked to it) is carried by the motion.
  // Re-thresholding a sub-pixel move would flip single grains of tooth every drawing — a fizz on held poses.
  // Parts that really bend (an elbow closing) are re-drawn live with the same strokes and grain.
  function partSprite(C, spec, rp) {
    const key = 'S_' + spec.id; if (key in C.sprites) return C.sprites[key];
    const f = spec.map === 'limb' ? MAP.limb(rp, rp, R0, 0, spec).f : ID, list = [];
    if (!spec.noGround && rp.poly) list.push(groundPass(C, [rp.poly]));
    for (const ps of partPasses(C, spec, rp)) {
      const strokes = spec.id === 'hair' ? ps.strokes.filter(st => !st.sw) : ps.strokes;
      list.push({ strokes: f === ID ? strokes : strokes.map(st => Object.assign({}, st, { pts: st.pts.map(f) })), opt: Object.assign({}, ps.opt, { clip: ps.opt.clip === 'self' ? [rp.poly] : ps.opt.clip }) });
    }
    if (spec.id === 'head') list.push(cheekPass(C, part(R0, 'cheek'), rp.poly));
    return (C.sprites[key] = sprite(C, list, null));
  }
  // blit a rest sprite through the part's rest->current affine (scene space), as a screen-space transform
  function blitAff(g, C, sp, A) {
    if (!sp) return; const { z, tx, ty } = C.V;
    const e = z * A[4] + tx - (A[0] * tx + A[2] * ty), f = z * A[5] + ty - (A[1] * tx + A[3] * ty);
    g.save(); g.setTransform(A[0], A[1], A[2], A[3], e, f); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = true; g.drawImage(sp.c, sp.x, sp.y); g.restore();
  }
  function cheekPass(C, ck, clipPoly) {
    return { strokes: [{ pts: [[ck.circle[0] - ck.circle[2] * 1.1, ck.circle[1]], [ck.circle[0] + ck.circle[2] * 1.1, ck.circle[1]]], w: ck.circle[2] * 1.7, p: 0.5, col: '#b8664e', k: 'smudge', v: 1 }], opt: { blur: 3, blend: 0.7, soft: 0.25, clip: [clipPoly] } };
  }
  // the passes of a part drawn live at pose cp (strokes mapped, grain locked through the rest->cp affine)
  function livePasses(C, spec, rp, cp, mp, sw, onlySw) {
    const tm = E.toothMap(C.V, mp.A), out = [];
    if (!onlySw && !spec.noGround && cp.poly) { const gp = groundPass(C, [cp.poly]); gp.opt.tm = tm; out.push(gp); }
    for (const ps of partPasses(C, spec, rp)) {
      const src = onlySw ? ps.strokes.filter(st => st.sw) : ps.strokes;
      if (!src.length) continue;
      const strokes = (mp.f === ID && !sw) ? src : src.map(st => {
        let pts = st.pts.map(mp.f);
        if (sw && st.sw) pts = pts.map(p => [p[0] + sw[0] * st.sw, p[1] + sw[1] * st.sw]);
        return { pts, w: st.w, p: st.p, col: st.col, k: st.k, v: st.v };
      });
      const dir = ps.opt.dir && mp.A ? [mp.A[0] * ps.opt.dir[0] + mp.A[2] * ps.opt.dir[1], mp.A[1] * ps.opt.dir[0] + mp.A[3] * ps.opt.dir[1]] : ps.opt.dir;
      out.push({ strokes, opt: Object.assign({}, ps.opt, { tm, dir, clip: ps.opt.clip === 'self' ? [cp.poly] : ps.opt.clip }) });
    }
    return out;
  }
  const mapOf = (spec, rp, cp, F, t) => spec.map === 'limb' ? MAP.limb(rp, cp, F, t, spec) : MAP[spec.map](rp, cp, F, t, spec);
  const ANCH = 0.25, SUB = 0.6;   // hold anchors every quarter second; "near-affine" = within 0.6 screen px
  function renderPart(target, C, spec, rp, cp, F, t) {
    const mp = mapOf(spec, rp, cp, F, t), tm = E.toothMap(C.V, mp.A), z = C.V.z;
    const sw = spec.id === 'hair' ? hairSway(F, t) : null;
    // 1) rigid or breathing: the rest drawing, carried
    if (mp.A && (mp.res || 0) * z < SUB) {
      blitAff(target, C, partSprite(C, spec, rp), mp.A);
      if (sw) for (const ps of livePasses(C, spec, rp, cp, mp, sw, true)) E.pass(target, C.V, ps.strokes, ps.opt);
      return { tm, sprite: true };
    }
    // 2) a held pose away from rest (the mug at the lips): the drawing made at a nearby anchor time, carried
    if (!sw && cp.poly) for (const ta of [Math.floor(t / ANCH + 1e-6) * ANCH, Math.ceil(t / ANCH - 1e-6) * ANCH]) {
      const Fa = S.at(ta), ca = part(Fa, spec.id); if (!ca || !ca.poly || ca.poly.length !== cp.poly.length) continue;
      const Ar = E.fitAffine(ca.poly, cp.poly); if (resid(Ar, ca.poly, cp.poly) * z >= SUB) continue;
      const key = 'A_' + spec.id + '_' + ta.toFixed(3);
      if (!(key in C.sprites)) {
        for (const k of Object.keys(C.sprites)) if (k.startsWith('A_' + spec.id + '_') && Math.abs(+k.split('_').pop() - ta) > 1.01) delete C.sprites[k];
        C.sprites[key] = sprite(C, livePasses(C, spec, rp, ca, mapOf(spec, rp, ca, Fa, ta), null, false), null);
      }
      blitAff(target, C, C.sprites[key], Ar);
      return { tm, sprite: true };
    }
    // 3) really moving: drawn live this drawing
    for (const ps of livePasses(C, spec, rp, cp, mp, sw, false)) E.pass(target, C.V, ps.strokes, ps.opt);
    return { tm, sprite: false };
  }
  function hairSway(F, t) { const a = Math.sin(t * 2.6 + 0.5) * 0.6 + Math.sin(t * 4.3) * 0.4; return [-1.2 - a * 1.4, -0.4 + a * 0.6]; }

  function drawWoman(target, C, F, t) {
    const done = {};
    for (const cp of F.woman.parts) {
      const spec = SPEC[cp.id];
      if (cp.id === 'scarfFringe') { fringe(target, C, cp); continue; }
      if (cp.id === 'scarfFold') { const rp = part(R0, 'scarfFold'); const dy = cp.line[0][1] - rp.line[0][1]; E.pass(target, C.V, [{ pts: L.smooth(cp.line, false, 4), w: C.s(3), p: 0.85, col: '#8a5a14', k: 'tip', v: 3 }], { soft: 0.05, tm: E.toothMap(C.V, [1, 0, 0, 1, 0, dy]) }); continue; }
      if (cp.id === 'eye') { featuresPass(target, C, F); continue; }
      if (!spec) continue;
      const rp = part(R0, cp.id);
      if (spec.group) {
        if (done[spec.group]) continue; done[spec.group] = 1;
        const key = 'G_' + spec.group;
        if (!C.sprites[key]) {
          const passes = [];
          for (const id of Object.keys(SPEC)) if (SPEC[id].group === spec.group) {
            const sp2 = SPEC[id], rp2 = part(R0, id);
            const f = sp2.caps ? MAP.limb(rp2, rp2, R0, 0, sp2).f : ID;
            if (!sp2.noGround && rp2.poly) passes.push(groundPass(C, [rp2.poly]));
            for (const ps of partPasses(C, sp2, rp2)) passes.push({ strokes: ps.strokes.map(st => Object.assign({}, st, { pts: st.pts.map(f) })), opt: Object.assign({}, ps.opt, { clip: ps.opt.clip === 'self' ? [rp2.poly] : ps.opt.clip }) });
          }
          C.sprites[key] = sprite(C, passes, null);
        }
        blit(target, C.sprites[key]);
        continue;
      }
      const rr = renderPart(target, C, spec, rp, cp, F, t);
      if (cp.id === 'head' && !rr.sprite) {
        // the cheek's warm bloom (finger-blended); the profile line is drawn with the features
        const cpk = cheekPass(C, part(F, 'cheek'), cp.poly);
        E.pass(target, C.V, cpk.strokes, Object.assign(cpk.opt, { tm: rr.tm }));
      }
    }
  }
  function featuresPass(target, C, F) {
    const { C: Cc, r, rot } = F.woman.head;
    const A = E.rigidAff(R0.woman.head.C, Cc, rot - R0.woman.head.rot), tm = E.toothMap(C.V, A);
    const Hh = p => L.rot([Cc[0] + p[0] * r, Cc[1] + p[1] * r], Cc, rot);
    const fe = features(F, C);
    if (fe.ball.length) E.pass(target, C.V, fe.ball, { soft: 0.05, blur: 0.2, tm, clip: [fe.eyePoly] });
    E.pass(target, C.V, fe.concat(profileStrokes(Hh, C, r)), { soft: 0.05, blur: 0.25, tm });
  }
  function fringe(target, C, cp) {
    const st = cp.lines.map((ln, k) => ({ pts: ln, w: C.s(2.6), p: 0.9, col: k % 2 ? '#c8901e' : '#e8b03a', k: 'tip', v: k * 3 }));
    E.pass(target, C.V, st, { soft: 0.06, blur: 0.3 });
  }

  // ------------------------------------------------------------------ laundry (cloth grid rig)
  function clothBuild(C, k) {
    const cl = R0.laundry.cloths[k], g = cl.grid, rows = g.length - 1, cols = g[0].length - 1, Mt = M[cl.mat], s = C.s;
    const wpx = Math.hypot(g[0][cols][0] - g[0][0][0], g[0][cols][1] - g[0][0][1]), hpx = Math.hypot(g[rows][0][0] - g[0][0][0], g[rows][0][1] - g[0][0][1]);
    const ux = wpx / cols, uy = hpx / rows;
    const rect = [[0, 0], [wpx, 0], [wpx, hpx], [0, hpx]];
    const toP = st => { st.pts = st.pts.map(([x, y]) => [x / ux, y / uy]); return st; };
    const A = E.hatch(rect, { seed: 'clA' + k, ang: Math.PI / 2, sp: s(6), w: C.sw(8, 12), len: C.sw(20, 54), kind: 'side', jit: 0.06, over: s(1), col: (m, r) => ({ col: r() < 0.75 ? Mt.base : Mt.light, p: rnd(r, 0.66, 0.84) }) }).map(toP);
    const B = E.hatch(rect, { seed: 'clB' + k, ang: Math.PI / 2 + 0.08, sp: s(4.4), w: C.sw(3, 5), len: C.sw(14, 40), kind: 'tip', jit: 0.08, over: s(1), col: (m, r) => ({ col: r() < 0.6 ? Mt.shade : Mt.cool, p: rnd(r, 0.5, 0.7), fold: 1 }) }).map(toP);
    const Cc = E.hatch(rect, { seed: 'clC' + k, ang: Math.PI / 2 - 0.1, sp: s(5), w: C.sw(2.6, 4), len: C.sw(12, 30), kind: 'tip', jit: 0.08, over: s(1), col: (m, r) => ({ col: r() < 0.5 ? Mt.rim : Mt.hi, p: rnd(r, 0.6, 0.85), lit: 1 }) }).map(toP);
    // fold strokes carry a flag: their pressure is driven by the cloth's live compression
    const tag = (arr, key) => arr.forEach(st => { st[key] = 1; });
    tag(B, 'fold'); tag(Cc, 'lit');
    return { A, B, Cc, rows, cols };
  }
  function clothAt(grid, gi, gj) {
    const rows = grid.length - 1, cols = grid[0].length - 1;
    const i = Math.max(0, Math.min(cols - 1, Math.floor(gi))), j = Math.max(0, Math.min(rows - 1, Math.floor(gj))), u = gi - i, v = gj - j;
    const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i], d = grid[j + 1][i + 1];
    return [(a[0] * (1 - u) + b[0] * u) * (1 - v) + (c[0] * (1 - u) + d[0] * u) * v, (a[1] * (1 - u) + b[1] * u) * (1 - v) + (c[1] * (1 - u) + d[1] * u) * v];
  }
  function drawCloth(target, C, F, k) {
    const key = 'cloth' + k, B = C.cache[key] || (C.cache[key] = clothBuild(C, k));
    const cur = F.laundry.cloths[k], rest = R0.laundry.cloths[k];
    const P = [], Q = []; rest.grid.forEach((row, j) => row.forEach((p, i) => { P.push(p); Q.push(cur.grid[j][i]); }));
    const A = E.fitAffine(P, Q), tm = E.toothMap(C.V, A);
    // live shading: horizontal compression of the cloth (folds) darkens, stretch faces the light
    const shade = (gi, gj) => {
      const i = Math.max(0, Math.min(B.cols - 1, Math.floor(gi))), j = Math.max(0, Math.min(B.rows - 1, Math.round(gj)));
      const a = cur.grid[j][i], b = cur.grid[j][i + 1], a0 = rest.grid[0][i], b0 = rest.grid[0][i + 1];
      const r = (b[0] - a[0]) / ((b0[0] - a0[0]) || 1);
      const slope = (b[1] - a[1]) / ((b[0] - a[0]) || 1);
      return L.clamp(0.5 + (r - 1) * 1.6 - slope * 0.6, 0, 1);
    };
    const map = st => {
      const m = st.pts[Math.floor(st.pts.length / 2)];
      const l = shade(m[0], m[1]);
      let p = st.p; if (st.fold) p *= L.clamp(1.25 - l * 1.4, 0, 1.1); if (st.lit) p *= L.clamp((l - 0.45) * 2.2, 0, 1.1) * (0.5 + 0.5 * L.clamp(m[0] / B.cols * 1.6 - 0.4));
      return { pts: st.pts.map(q => clothAt(cur.grid, q[0], q[1])), w: st.w, p, col: st.col, k: st.k, v: st.v };
    };
    E.pass(target, C.V, B.A.map(map), { blur: 1.0, blend: 0.2, soft: 0.08, dir: [0, 1], tm, clip: [cur.poly] });
    E.pass(target, C.V, B.B.map(map).filter(s => s.p > 0.05), { soft: 0.06, blur: 0.35, dir: [0, 1], tm, clip: [cur.poly] });
    E.pass(target, C.V, B.Cc.map(map).filter(s => s.p > 0.05), { soft: 0.06, blur: 0.3, dir: [0, 1], tm, clip: [cur.poly] });
  }

  // ------------------------------------------------------------------ plant leaves (rigid about the stem)
  function drawLeaves(target, C, F) {
    F.plant.leaves.forEach((lf, k) => {
      const rl = R0.plant.leaves[k], key = 'leaf' + k;
      const Mt = lf.dark ? M.leafD : M.leaf;
      const ang0 = Math.atan2(rl.vein[1][1] - rl.vein[0][1], rl.vein[1][0] - rl.vein[0][0]);
      const passes = C.cache[key] || (C.cache[key] = (() => {
        const v = vol(rl.poly, Mt, C, { seed: key, angA: ang0, angB: ang0 + 0.5, spA: 4.2, wA: [5, 8], lenA: [12, 30], spB: 3.4, wB: [2.4, 3.4], lenB: [8, 18], rimLen: 14, blurA: 0.8 });
        v.push({ strokes: [E.line([rl.vein[0], [L.lerp(rl.vein[0][0], rl.vein[1][0], 0.85), L.lerp(rl.vein[0][1], rl.vein[1][1], 0.85)]], C.s(1.6), 0.5, lf.dark ? '#6a9a5e' : '#9ac478', k)], opt: { soft: 0.05 } });
        return v;
      })());
      const ang = Math.atan2(lf.vein[1][1] - lf.vein[0][1], lf.vein[1][0] - lf.vein[0][0]);
      const A = E.rigidAff(rl.vein[0], lf.vein[0], ang - ang0);
      // a leaf is rigid about its stem: its rest drawing is carried by the sway (no re-threshold, no grain fizz)
      const sk = 'L_' + k, sp = (sk in C.sprites) ? C.sprites[sk] : (C.sprites[sk] = sprite(C, [groundPass(C, [rl.poly])].concat(passes.map(ps => ({ strokes: ps.strokes, opt: Object.assign({}, ps.opt, { clip: ps.opt.clip === 'self' ? [rl.poly] : null }) }))), null));
      blitAff(target, C, sp, A);
    });
  }

  // ------------------------------------------------------------------ steam: finger-smudged wisps, grain rising with them
  function drawSteam(target, C, F, t) {
    // three warm-white wisps (the shared rig's paths: rise, breeze drift, pushed flat by the blow), each drawn as
    // a finger-rubbed body, feathered side strokes and a thin pressed core; strong near the mug, thinning upward
    const s = C.s, zb = Math.max(1, C.V.z * 0.85), body = [], feather = [], core = [];
    F.steam.forEach((w, k) => {
      const pts = L.smooth(w.pts, false, 3), n = pts.length, str = 0.75 + 0.6 * w.alpha;   // nearer wisp stronger
      const fade = u => ss(0, 0.08, u) * (1 - 0.82 * ss(0.45, 1.0, u));
      const nrm = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
      for (let i = 0; i < n - 3; i += 2) {
        const u = i / (n - 1), f = fade(u + 0.04);
        body.push({ pts: pts.slice(i, i + 4), w: w.width * (0.85 + 0.6 * u), p: str * 0.92 * f, col: k === 1 ? '#f3dcd2' : '#f8e6da', k: 'side', v: (k * 5 + i) % 16 });
        core.push({ pts: pts.slice(i, i + 3), w: s(1.9) + w.width * 0.16, p: str * 1.15 * f, col: '#fff6ea', k: 'tip', v: (k * 3 + i) % 16 });
      }
      // feathering: short strokes laid along each side of the wisp, alternating, slightly splayed
      for (let i = 1; i < n - 2; i++) {
        const u = i / (n - 1), f = fade(u), side = (i + k) % 2 ? 1 : -1, nn = nrm(i), off = w.width * (0.3 + 0.4 * u) * side;
        const a = pts[i], b = pts[i + 1];
        feather.push({ pts: [[a[0] + nn[0] * off, a[1] + nn[1] * off], [b[0] + nn[0] * off * 1.25, b[1] + nn[1] * off * 1.25]], w: s(1.6) + w.width * 0.08, p: str * 0.8 * f, col: '#fbeade', k: 'tip', v: (k * 7 + i) % 16 });
      }
    });
    const tm = E.toothMap(C.V, [1, 0, 0, 1, 0, -38 * t]);   // the grain rises with the vapour
    E.pass(target, C.V, body, { blur: 2.6 * zb, blend: 0.6, soft: 0.2, tm, dir: [0, -1], amax: 0.82, relief: 0 });
    E.pass(target, C.V, feather, { blur: 0.6 * zb, blend: 0.3, soft: 0.1, tm, dir: [0, -1], amax: 0.85, relief: 0 });
    E.pass(target, C.V, core, { blur: 0.7 * zb, blend: 0.3, soft: 0.1, tm, dir: [0, -1], amax: 0.92, relief: 0 });
  }

  // ------------------------------------------------------------------ birds: quick dark strokes (on ones)
  function drawBirds(target, C, F) {
    for (const b of F.birds) {
      const s = b.s, wy = b.wing * s * 0.5;
      const L1 = L.smooth([[b.x - s, b.y - wy], [b.x - s * 0.4, b.y - s * 0.2 - wy * 0.2], [b.x, b.y]], false, 3);
      const R1 = L.smooth([[b.x, b.y], [b.x + s * 0.4, b.y - s * 0.2 - wy * 0.2], [b.x + s, b.y - wy]], false, 3);
      const st = [{ pts: L1, w: C.s(3.6), p: 1.1, col: '#15101d', k: 'tip', v: 3 }, { pts: R1, w: C.s(3.4), p: 1.05, col: '#15101d', k: 'tip', v: 7 }, { pts: [[b.x - 3, b.y + 0.5], [b.x + 3, b.y]], w: C.s(3.4), p: 1.0, col: '#15101d', k: 'dab', v: 1 }];
      E.pass(target, C.V, st, { soft: 0.06, blur: 0.3, tm: E.toothMap(C.V, [1, 0, 0, 1, b.x, b.y]) });
    }
  }

  // ------------------------------------------------------------------ frame composer
  const LAY = { key: null, mid: E.canvas(W, H), top: E.canvas(W, H) };
  function twos(C, ts) {
    const key = C.mode + ':' + ts.toFixed(4);
    if (LAY.key === key) return LAY;
    const F = S.at(ts);
    const mg = LAY.mid.getContext('2d'), tg = LAY.top.getContext('2d');
    for (const g of [mg, tg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); }
    drawCloth(mg, C, F, 0); drawCloth(mg, C, F, 1);
    drawLeaves(tg, C, F);
    blit(tg, C.sprites.pot);
    drawWoman(tg, C, F, ts);
    drawSteam(tg, C, F, ts);
    LAY.key = key;
    return LAY;
  }
  let PAPER = null;
  window.PASTEL_SCENE = {
    init() { E.buildTooth(); E.buildStamps(); PAPER = E.buildPaper(); getCtx('wide'); },
    draw(g, mode, t) {
      const C = getCtx(mode); if (mode === 'cu') t = C.cam.t;
      const ts = L.step(t, 2);           // characters, cloth, plant, steam: on twos
      const lay = twos(C, ts);
      const F = S.at(t);                 // light, windows, birds: on ones
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(C.back, 0, 0);
      // star halo breathes; hero windows switch on as a dab, then bloom
      blit(g, C.sprites.starHalo, 0.55 + 0.45 * L.clamp((F.star.a - 0.5) * 2), 'screen');
      for (const h of C.sprites.hero) {
        const fw = F.wins.find(w => w.hero && Math.abs(w.x - h.w.x) < 0.01 && Math.abs(w.y - h.w.y) < 0.01);
        const on = fw ? fw.on : 0; if (on <= 0) continue;
        const bloom = L.ease.out(L.clamp((t - h.on) / 0.8));
        blit(g, h.dab, on);
        if (h.halo) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = on * (0.3 + 0.7 * bloom); const sc = 0.55 + 0.45 * bloom; g.translate(h.cx, h.cy); g.scale(sc, sc); g.translate(-h.cx, -h.cy); g.drawImage(h.halo.c, h.halo.x, h.halo.y); g.restore(); }
      }
      g.drawImage(lay.mid, 0, 0);
      drawBirds(g, C, F);
      g.drawImage(C.front, 0, 0);
      g.drawImage(lay.top, 0, 0);
    },
  };
})();
