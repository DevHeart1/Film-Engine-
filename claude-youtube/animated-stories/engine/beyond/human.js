// A cartoon person on Beyond-Engine's rig: Google's GNM Body (64 control joints, 24 twist helpers, 383 face controls).
// The body is restyled (bigger round head, big eyes), dressed with clothes cut from its own surface, and posed by a solver
// that keeps feet planted and bones the same length. Metres, y up, facing +z. "L" is the person's own left (+x).
import { THREE, LAY, LIT, FILM_GLSL, toon, clamp, lerp, ss } from '/engine/web/engine.js';
import { loadBodyModel } from '/beyond/src/gnm-body/model.js';
import { skinBody } from '/beyond/src/gnm-body/body-skin.js';
const { Vector3: V3, Quaternion: Q4, Color } = THREE, R = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z), step = (a, b, x) => ss((x - a) / (b - a)), spot = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2);
export const euler = (p = 0, y = 0, r = 0) => new Q4().setFromEuler(new THREE.Euler(p * R, y * R, r * R, 'YXZ'));
let wait; export const loadModel = () => wait ??= loadBodyModel({ base: '/gnm/', eager: true });

/** Rotation that carries the pair of directions (u0, h0) onto (u, h). */
function basis(u0, h0, u, h) {
  const m = (a, b) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(), z = x.clone().cross(y); return new THREE.Matrix4().makeBasis(x, y, z); };
  return new Q4().setFromRotationMatrix(m(u, h).multiply(m(u0, h0).transpose()));
}
const limit = (q, deg) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const a = 2 * Math.acos(clamp(q.w, -1, 1)); return a > deg * R ? new Q4().slerp(q, deg * R / a) : q; };

export const STAND = { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], headW: [0, 0, 0], shrug: 0,
  La: [.075, -.475, .03], Ra: [.075, -.475, .03], Lpole: [.35, -.2, -1], Rpole: [.35, -.2, -1], Lpalm: [-1, 0, 0], Rpalm: [-1, 0, 0], Ldir: [0, 0, 0], Rdir: [0, 0, 0], Lknee: 0, Rknee: 0,
  Lf: [.15, .16, .2, .24, .28], Rf: [.15, .16, .2, .24, .28], Lspread: 0, Rspread: 0, smile: .3, brow: 0, browA: 0, lid: 1, lidL: 0, lidR: 0, look: [0, 0], cheer: 0 };
/** Finger shapes: how far each finger curls, thumb first. */
export const HAND = { relax: [.15, .16, .2, .24, .28], open: [-.25, -.06, -.06, -.06, -.06], fist: [.95, 1, 1, 1, 1], point: [.9, -.05, 1, 1, 1], thumb: [-.55, 1, 1, 1, 1], hold: [.5, .55, .55, .55, .55], pinch: [.55, .6, .35, .25, .2] };

export class Human {
  constructor(m, spec) {
    this.m = m; this.spec = spec; const N = this.N = m.template.length / 3, id = this.id = new Float32Array(352), S = { head: [2.6, 1.9, 2], eye: [1, 1.72, 1.1], hand: 1.16, ball: [.206, .213, .2], square: 2.35, round: .92, jaw: .96, flat: 1, mouth: .02, ...spec.style }; this.S = S;
    for (const k in spec.id || {}) { const i = isNaN(k) ? m.identityNames.indexOf(k) : +k; if (i < 0) throw new Error('no shape control ' + k); id[i] = spec.id[k]; }
    this.J = Object.fromEntries(m.jointNames.map((n, i) => [n.replace(/^left_/, 'L_').replace(/^right_/, 'R_'), i]));
    const rest = this.rest = Float32Array.from(m.template, x => x * 1000), o = m.evaluate({ identity: id }), J = this.J, jp = i => v3().fromArray(o.joints, i * 3);
    // ---- restyle weights
    const eyes = new Uint8Array(N); for (const v of m.groups.eyes) eyes[v] = 1; const isSkin = this.isSkin = new Uint8Array(N); for (const v of m.groups.skin_exterior) isSkin[v] = 1;
    this.cE = [jp(J.L_eye), jp(J.R_eye)]; this.pv = v3(0, 1.468, .008); this.wr = [jp(J.L_hand), jp(J.R_hand)]; const W = this.w = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], ax = Math.abs(x), er = Math.hypot(ax - 31, y - 1604), inn = clamp((31 - ax) / (er || 1)), fr = step(40, 95, z); W[i * 3] = eyes[i] ? 1 : z > 55 ? (1 - step(17, lerp(74, 60, inn), er)) * step(50, 80, z) : 0; W[i * 3 + 1] = ax < 170 ? step(1456, lerp(1520, 1494, fr), y) : 0; W[i * 3 + 2] = ax > 500 ? step(-14, 26, (ax - 533) * .723 - (y - 1016) * .69) : 0; }
    this.shapeHead(o.positions); const B = []; for (let i = 0; i < N; i++) { const x = rest[i * 3], y = rest[i * 3 + 1] - 1533, z = rest[i * 3 + 2], ax = Math.abs(x); if (z < 50 || ax > 66 || Math.abs(y) > 62 || W[i * 3 + 1] <= 0) continue; const g = Math.exp(-((Math.max(0, Math.abs(y) - 5) / (y > 0 ? 25 : 20)) ** 2)) * (1 - step(25, 64, ax)) * step(50, 90, z); if (g > .004) B.push([i * 3, g * (Math.min(1.25, (x / 25) ** 2) * .0205 - .0065), g * x / 25 * .007]); } this.bow = B;
    // joints follow the same restyle
    const jb = this.jb = o.joints.slice(), aff = (A, p) => p.set(p.x * A[0] + A[3], p.y * A[1] + A[4], p.z * A[2] + A[5]); for (let j = 0; j < 64; j++) { const n = m.jointNames[j], p = jp(j); if (/eye/.test(n)) aff(this.affine(1, 1, 0, p.x, this.eyeS), p); else if (/head/.test(n)) aff(this.affine(0, .5, 0, p.x, 1), p); else if (/hand_/.test(n)) aff(this.affine(0, 0, 1, p.x, 1), p); p.toArray(jb, j * 3); }
    this.P = []; this.parts = { pos: [], rest: [], cnt: [], bone: [], wt: [], col: [], trim: [], aux: [], idx: [] };
    this.bone0 = new Uint32Array(N + 1); for (let i = 0; i < N; i++) this.bone0[i + 1] = this.bone0[i] + m.rig.counts[i];
    const bind = this.bind = o.positions.slice(); this.warp(bind); this.buildBody(); for (const g of spec.wear || []) g(this); this.finish();
  }
  /** The restyle is a scale and a shift per point, so expressions pass straight through it. */
  affine(we, wh, wa, side, ball) {
    const S = this.S, A = [1, 1, 1, 0, 0, 0], k = side > 0 ? 0 : 1, by = (D, c, w) => { for (let a = 0; a < 3; a++) { const f = 1 + w * (D[a] - 1), e = c.getComponent(a) * w * (1 - D[a]); A[a] *= f; A[a + 3] = A[a + 3] * f + e; } };
    if (we) by(S.eye, this.cE[k], we); if (wh) by(S.head, this.pv, wh); if (ball !== 1) by([ball, ball, ball], this.cH, 1); if (wa) by([S.hand, S.hand, S.hand], this.wr[k], wa); return A;
  }
  /** Wrap the head onto a ball: measure how far the skull reaches in every direction, then pull it to the ball's radius. */
  shapeHead(P) {
    const S = this.S, N = this.N, W = this.w, r = this.rest, m = this.m, NA = 72, NP = 36, G = new Float32Array(NA * NP), skip = new Uint8Array(N); for (const g of ['ears', 'mouth_sock', 'eye_sockets']) for (const v of m.groups[g] || []) skip[v] = 1;
    const mid = (1.483 + 1.708) / 2, zc = .036; this.cH = v3(0, this.pv.y + (mid - this.pv.y) * S.head[1], this.pv.z + (zc - this.pv.z) * S.head[2]); const c = this.cH, Q = new Float32Array(N * 3), A = this.aff = new Float32Array(N * 6), dir = (x, y, z) => [((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * NA, Math.acos(clamp(y, -1, 1)) / Math.PI * NP];
    for (let i = 0; i < N; i++) { const a = this.affine(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], r[i * 3], 1); A.set(a, i * 6); if (W[i * 3 + 1] <= 0) continue; for (let k = 0; k < 3; k++) Q[i * 3 + k] = P[i * 3 + k] * a[k] + a[k + 3] - c.getComponent(k); if (this.isSkin[i] && !skip[i] && W[i * 3 + 1] > .55) { const q = Q.subarray(i * 3, i * 3 + 3), l = Math.hypot(...q), [u, v] = dir(q[0] / l, q[1] / l, q[2] / l), g = (Math.floor(u) % NA) + NA * Math.min(NP - 1, Math.floor(v)); G[g] = Math.max(G[g], l); } }
    const near = (F, i, j) => { let t = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const jj = j + b, x = jj < 0 || jj >= NP ? 0 : F[((i + a + NA) % NA) + NA * jj]; if (x) { t += x; n++; } } return n ? t / n : 0; };
    for (let k = 0; k < 60; k++) { const F = G.slice(); let left = 0; for (let j = 0; j < NP; j++) for (let i = 0; i < NA; i++) if (!F[i + NA * j]) { G[i + NA * j] = near(F, i, j); left++; } if (!left) break; } for (let k = 0; k < 2; k++) { const F = G.slice(); for (let j = 0; j < NP; j++) for (let i = 0; i < NA; i++) G[i + NA * j] = near(F, i, j); }
    const at = (x, y, z) => { let [u, v] = dir(x, y, z); u -= .5; v = clamp(v - .5, 0, NP - 1.001); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => G[((p % NA) + NA) % NA + NA * q]; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); };
    const [ba, bb, bc] = S.ball, ball = (x, y, z) => { const t = y < 0 ? lerp(1, S.jaw, ss(-y * 1.3)) : 1, n = S.square; return (Math.abs(x / (ba * t)) ** n + Math.abs(y / bb) ** n + Math.abs(z / bc) ** n) ** (-1 / n); }, sc = (x, y, z) => lerp(1, ball(x, y, z) / at(x, y, z), S.round);
    this.headR = (x, y, z) => { const l = Math.hypot(x, y, z); return at(x / l, y / l, z / l) * sc(x / l, y / l, z / l); };
    const E = [31.09, 1604.32, 113].map(v => v / 1000), e = v3(E[0], E[1], .125).sub(this.pv).multiply(v3(...S.head)).add(this.pv).sub(c).normalize(); this.eyeS = sc(e.x, e.y, e.z);
    for (let i = 0; i < N; i++) { const w = W[i * 3 + 1]; if (w <= 0) continue; const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], l = Math.hypot(x, y, z) || 1, s = lerp(1, lerp(sc(x / l, y / l, z / l), this.eyeS, W[i * 3]), step(.1, .5, w)); A.set(this.affine(W[i * 3], w, W[i * 3 + 2], r[i * 3], s), i * 6); }
    // The mouth slides down as one piece (S.mouth metres). Under the nose the move starts just below the nostrils, on the cheeks higher up, so the skin there opens out instead of folding.
    const inner = new Uint8Array(N); for (const g of ['mouth_sock', 'teeth', 'gums', 'tongue']) for (const v of m.groups[g] || []) inner[v] = 1;
    for (let i = 0; i < N; i++) { if (W[i * 3 + 1] <= 0) continue; const ax = Math.abs(r[i * 3]), y = r[i * 3 + 1], z = r[i * 3 + 2], sd = step(12, 34, ax), g = inner[i] ? 1 : (1 - step(lerp(1541, 1545, sd), lerp(1552, 1577, sd), y)) * step(1481, 1514, y) * step(30, 78, z) * (1 - step(46, 84, ax)); A[i * 6 + 4] -= S.mouth * g; }
  }
  warp(b) { const A = this.aff, N = this.N; for (let i = 0, k = 0, a = 0; i < N; i++, k += 3, a += 6) { b[k] = b[k] * A[a] + A[a + 3]; b[k + 1] = b[k + 1] * A[a + 1] + A[a + 4]; b[k + 2] = b[k + 2] * A[a + 2] + A[a + 5]; } }
  /** Bind position of joint i, after the restyle. */
  b(i) { return v3().fromArray(this.jb, i * 3); }
  // ---- geometry collection. kind: 0 cloth, 1 skin, 2 eye, 3 mouth, 4 hair
  push(pos, rest, ws, col, trim, aux) { const P = this.parts; P.pos.push(pos.x, pos.y, pos.z); P.rest.push(rest[0], rest[1], rest[2]); P.cnt.push(ws.length); for (const [b, w] of ws) { P.bone.push(b); P.wt.push(w); } P.col.push(col.r, col.g, col.b); P.trim.push(trim.r, trim.g, trim.b); P.aux.push(...aux); return P.cnt.length - 1; }
  weights(i) { const r = this.m.rig, o = []; for (let k = this.bone0[i]; k < this.bone0[i + 1]; k++) o.push([r.bones[k], r.weights[k]]); return o; }
  buildBody() {
    const m = this.m, N = this.N, rs = this.rest, sp = this.spec, skin = new Color(sp.skin), lip = new Color(sp.lips || '#000').lerp(skin, sp.lips ? 0 : 1), G = {}, has = n => { const a = new Uint8Array(N); for (const v of m.groups[n] || []) a[v] = 1; return a; };
    if (!sp.lips) lip.copy(skin); for (const n of ['eye_exteriors', 'eye_interiors', 'teeth', 'gums', 'tongue', 'mouth_sock', 'upper_lip', 'lower_lip']) G[n] = has(n);
    const jaw = new Float32Array(383); jaw[200] = -2; const o0 = m.evaluate({ identity: this.id }).positions.slice(), jq = m.evaluate({ identity: this.id, expression: jaw }).positions; this.upper = []; const T = new Color('#fffaf0'), tg = new Color('#d8606a'), gm = new Color('#fffaf0'), dk = new Color('#5a1022'), p = v3(); this.eyeOut = G.eye_exteriors;
    for (let i = 0; i < N; i++) { const kind = G.eye_interiors[i] || G.eye_exteriors[i] ? 2 : G.teeth[i] || G.gums[i] || G.tongue[i] || G.mouth_sock[i] ? 3 : 1, tooth = G.teeth[i] || G.gums[i], low = tooth && jq[i * 3 + 1] < o0[i * 3 + 1] - .002, c = tooth ? (low ? dk : T) : G.tongue[i] ? tg : G.mouth_sock[i] ? dk : G.upper_lip[i] || G.lower_lip[i] ? lip : skin; if (tooth && !low) this.upper.push(i * 3 + 1); this.push(p.fromArray(this.bind, i * 3), rs.subarray(i * 3, i * 3 + 3), this.weights(i), c, c, [0, 0, kind]); }
    this.covers = [];
  }
  /** Clothes cut from the body's own surface: f(x,y,z in mm on the rest body) > 0 is covered, 0 is the hem. */
  shell({ f, off, smooth = 6, col, trim, band = 0, kind = 0, rim = 1.3, inset = 22, soften = 7, shape, open }) {
    const m = this.m, rs = this.rest, val = new Float32Array(this.N); for (let i = 0; i < this.N; i++) val[i] = this.isSkin[i] ? f(rs[i * 3], rs[i * 3 + 1], rs[i * 3 + 2]) : -99; for (let i = 0; i < this.N; i++) if (Math.abs(val[i]) < 1.5) val[i] = 0; this.covers.push([val, inset]);
    const V = [], T = [], map = new Map(), vert = (a, b, t) => { const k = b === undefined ? a : a < b ? a + '_' + b : b + '_' + a; if (!map.has(k)) { map.set(k, V.length); V.push([a, b, t]); } return map.get(k); };
    for (let k = 0; k < m.triangles.length; k += 3) { const t = [m.triangles[k], m.triangles[k + 1], m.triangles[k + 2]]; if (!t.every(i => this.isSkin[i]) || t.every(i => val[i] <= 0)) continue; const poly = []; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (val[a] > 0) poly.push(vert(a)); if (val[a] > 0 !== val[b] > 0) { const q = val[a] / (val[a] - val[b]); if (val[b] === 0) poly.push(vert(b)); else if (val[a] === 0) poly.push(vert(a)); else poly.push(vert(a, b, q)); } } for (let e = 1; e + 1 < poly.length; e++) T.push([poly[0], poly[e], poly[e + 1]]); }
    const n = V.length, P = V.map(([a, b, t]) => { const p = v3().fromArray(this.bind, a * 3); return b === undefined ? p : p.lerp(v3().fromArray(this.bind, b * 3), t); }), Rz = V.map(([a, b, t]) => [0, 1, 2].map(k => b === undefined ? rs[a * 3 + k] : lerp(rs[a * 3 + k], rs[b * 3 + k], t))), F = V.map(([a, b]) => b === undefined ? val[a] : 0);
    const nb = Array.from({ length: n }, () => new Set()), ed = new Map(); for (const t of T) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], k = a < b ? a + '_' + b : b + '_' + a; nb[a].add(b); nb[b].add(a); ed.set(k, ed.has(k) ? null : [a, b]); }
    const B = [...ed.values()].filter(Boolean), bn = new Map(); for (const [a, b] of B) { (bn.get(a) || bn.set(a, []).get(a)).push(b); (bn.get(b) || bn.set(b, []).get(b)).push(a); }
    let cur = P; const nrm = () => { const O = cur.map(() => v3()); for (const [a, b, c] of T) { const x = cur[b].clone().sub(cur[a]).cross(cur[c].clone().sub(cur[a])); O[a].add(x); O[b].add(x); O[c].add(x); } return O.map(x => x.normalize()); };
    const even = (O, n) => { for (let k = 0; k < n; k++) O = O.map((x, i) => { const a = x.clone(); for (const j of nb[i]) a.add(O[j]); return a.normalize(); }); return O; };
    let nn = even(nrm(), 2); for (let s = 0; s < smooth; s++) { cur = cur.map((p, i) => { const L = [...nb[i]], a = v3(); for (const j of L) a.add(cur[j]); return p.clone().addScaledVector(nn[i], a.divideScalar(L.length).sub(p).dot(nn[i]) * .6); }); if (s % 3 === 2) nn = even(nrm(), 2); } nn = even(nrm(), 3); const n1 = nn; cur = cur.map((p, i) => p.clone().addScaledVector(nn[i], off(...Rz[i], F[i]))); if (shape) cur = cur.map((p, i) => shape(p, Rz[i], F[i]) || p);
    const C = new Color(col), Tr = new Color(trim || col), base = this.parts.cnt.length, wOf = i => { const [a, b, t] = V[i]; if (b === undefined) return this.weights(a); const M = new Map(); for (const [k, w] of this.weights(a)) M.set(k, w * (1 - t)); for (const [k, w] of this.weights(b)) M.set(k, (M.get(k) || 0) + w * t); return [...M]; };
    let WW = V.map((_, i) => new Map(wOf(i))); for (let s = 0; s < soften; s++) WW = WW.map((w, i) => { const o = new Map(), L = [...nb[i]]; for (const [k, x] of w) o.set(k, x * .5); for (const j of L) for (const [k, x] of WW[j]) o.set(k, (o.get(k) || 0) + x * .5 / L.length); return o; }); WW = WW.map(w => { const a = [...w].filter(x => x[1] > .004), t = a.reduce((q, x) => q + x[1], 0); return a.map(([k, x]) => [k, x / t]); });
    cur.forEach((p, i) => this.push(p, Rz[i], WW[i], C, Tr, [F[i], band, kind])); for (const t of T) this.parts.idx.push(...t.map(i => i + base));
    const inner = new Map(), inn = i => { if (!inner.has(i)) inner.set(i, this.push(cur[i].clone().addScaledVector(n1[i], -off(...Rz[i], 0) * rim), Rz[i], WW[i], Tr, Tr, [F[i], band || 1, kind])); return inner.get(i); }; for (const [a, b] of B) if (!open?.(...Rz[a])) this.parts.idx.push(b + base, a + base, inn(a), b + base, inn(a), inn(b));
  }
  /** A solid piece (shoes, hair, buttons): geometry in rest space with a weight function. */
  solid(geo, wf, col, { trim, aux, rest } = {}) { const g = geo.index ? geo : geo, p = g.attributes.position, base = this.parts.cnt.length, C = new Color(col), Tr = new Color(trim || col), q = v3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); this.push(q, rest ? rest(q, i) : [q.x * 1000, q.y * 1000, q.z * 1000], wf(q), C, Tr, aux ? aux(q, i) : [99, 0, 0]); } const ix = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i); const c = v3(), at = i => v3().fromBufferAttribute(p, i), vol = () => { let t = 0; for (let k = 0; k < ix.length; k += 3) t += at(ix[k]).sub(c).dot(at(ix[k + 1]).sub(c).cross(at(ix[k + 2]).sub(c))); return t; }; for (let i = 0; i < p.count; i++) c.add(at(i)); c.divideScalar(p.count); const out = vol() >= 0; /* faces must look outward */ for (let k = 0; k < ix.length; k += 3) this.parts.idx.push(ix[k] + base, ix[k + (out ? 1 : 2)] + base, ix[k + (out ? 2 : 1)] + base); }
  finish() {
    const m = this.m, P = this.parts, N = this.N, hid = new Uint8Array(N); for (const [val, inset] of this.covers) for (let i = 0; i < N; i++) if (val[i] > inset) hid[i] = 1;
    const ix = []; for (let k = 0; k < m.triangles.length; k += 3) { const [a, b, c] = [m.triangles[k], m.triangles[k + 1], m.triangles[k + 2]]; if (this.eyeOut[a] || (hid[a] && hid[b] && hid[c])) continue; ix.push(a, b, c); } for (const i of P.idx) ix.push(i);
    this.all = Float32Array.from(P.pos); this.core = { ...m, rig: { ...m.rig, counts: Uint8Array.from(P.cnt), bones: Uint8Array.from(P.bone), weights: Float32Array.from(P.wt) } };
    const g = this.geo = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); at('position', new Float32Array(P.pos.length), 3); at('normal', new Float32Array(P.pos.length), 3); at('color', Float32Array.from(P.col), 3); at('trim', Float32Array.from(P.trim), 3); at('aux', Float32Array.from(P.aux), 3); at('rest', Float32Array.from(P.rest), 3);
    const ow = new Float32Array(this.all.length / 3), sty = [], ear = new Set(m.groups.ears), up = v3(); for (let i = 0; i < ow.length; i++) { const kd = P.aux[i * 3 + 2], neck = kd === 1 && Math.abs(P.rest[i * 3]) < 110 ? step(1425, 1445, P.rest[i * 3 + 1]) : 0, w = i < N ? Math.max(this.w[i * 3 + 1], neck) : kd === 4 ? 1 : 0; ow[i] = kd === 2 || kd === 3 ? 0 : kd === 4 ? 1 : w > .3 ? (this.w[i * 3] > .5 || (this.rest[i * 3 + 2] > 95 && Math.hypot(this.rest[i * 3], (this.rest[i * 3 + 1] - 1533) * 1.4) < 38) ? 0 : 1) : i < N && this.w[i * 3 + 2] > .2 ? .42 : .8; if (w > 0) { up.fromArray(P.pos, i * 3).sub(this.cH).normalize(); if (kd === 1) { up.lerp(v3(.12, .3, 1), .5 * step(.2, .8, w)); if (neck) up.lerp(v3(.12, .3, 1), 1 - this.w[i * 3 + 1]); up.normalize(); } if (kd === 2 || kd === 3) up.lerp(v3(0, .15, 1), .6).normalize(); sty.push([i, up.x, up.y, up.z, kd === 1 ? (ear.has(i) ? 0 : w * this.S.flat) : kd === 0 ? 0 : 1, kd === 1 ? (ear.has(i) ? 0 : this.w[i * 3 + 1] * this.S.flat) : kd === 0 ? 0 : 1]); } } this.sty = sty; at('ow', ow, 1); at('quiet', Float32Array.from(ow, (_, i) => i < N && P.aux[i * 3 + 2] === 1 && !ear.has(i) && P.rest[i * 3 + 1] > 1430 && Math.abs(P.rest[i * 3]) < 110 ? 1 : -1), 1);
    const hix = []; for (let k = 0; k < ix.length; k += 3) if (ow[ix[k]] > 0 && ow[ix[k + 1]] > 0 && ow[ix[k + 2]] > 0) hix.push(ix[k], ix[k + 1], ix[k + 2]); const hg = new THREE.BufferGeometry(); for (const n of ['position', 'ow']) hg.setAttribute(n, g.attributes[n]); hg.setAttribute('back', new THREE.BufferAttribute(Float32Array.from(ow, (_, i) => i < N && !ear.has(i) ? .1 * this.w[i * 3 + 1] : 0), 1)); hg.setAttribute('normal', this.hullN = new THREE.BufferAttribute(new Float32Array(this.all.length), 3)); hg.setIndex(new THREE.BufferAttribute(new Uint32Array(hix), 1));
    this.group = new THREE.Group(); this.hull = new THREE.Mesh(hg, outline(this.spec.line ?? .0062)); this.hull.frustumCulled = false; this.hull.layers.set(LAY.fx); this.group.add(this.hull); const pm = paint(this.spec, this.S); this.look = pm.look; this.headAt = pm.head; this.faceTo = pm.face; this.mesh = new THREE.Mesh(g, pm); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.group.add(this.mesh); this.parts = null; this.verts = P.cnt.length;
    // bind directions used by the solver
    const J = this.J, j = i => v3().fromArray(this.jb, i * 3); this.L = {}; for (const s of ['L', 'R']) { const a = j(J[s + '_arm']), b = j(J[s + '_elbow']), c = j(J[s + '_hand']), h = j(J[s + '_leg']), k = j(J[s + '_knee']), f = j(J[s + '_foot']), t = j(J[s + '_toe_base']), sg = s === 'L' ? 1 : -1, i1 = j(J[s + '_hand_index_1']), p1 = j(J[s + '_hand_pinky_1']), m1 = j(J[s + '_hand_middle_1']);
      this.L[s] = { sg, sx: Math.abs(a.x), up: b.distanceTo(a), fo: c.distanceTo(b), th: k.distanceTo(h), sh: f.distanceTo(k), u0: b.clone().sub(a), f0: c.clone().sub(b), t0: k.clone().sub(h), s0: f.clone().sub(k), palm0: i1.clone().sub(c).cross(p1.clone().sub(c)).normalize().multiplyScalar(-sg), hd0: m1.sub(c).normalize(), ank: f, toe: t, psi: Math.atan2(t.x - f.x, t.z - f.z), across: p1.sub(i1).normalize() }; }
    this.sole = .02; this.ankle = this.L.L.ank.y;
  }

  // ---- posing
  /** Where an ankle goes for a foot planted at world ground point (x,z): pitch > 0 lifts the heel off the ball, < 0 lifts the toes off the heel. */
  ankleAt(s, { x, z, y = 0, yaw = 0, pitch = 0 }) { const L = this.L[s], t = L.toe.clone().sub(L.ank), len = Math.hypot(t.x, t.z), up = this.ankle + this.sole, q = new Q4().setFromAxisAngle(v3(Math.cos(yaw), 0, -Math.sin(yaw)), pitch * R), dir = v3(Math.sin(yaw), 0, Math.cos(yaw)), k = pitch > 0 ? len : -.072, hi = pitch > 0 ? L.toe.y + this.sole : 0, piv = v3(x, y + hi, z).addScaledVector(dir, k); return piv.add(v3(0, up - hi, 0).addScaledVector(dir, -k).applyQuaternion(q)); }
  solve(p) {
    const m = this.m, J = this.J, W = [], X = [], par = m.parents, loc = Array.from({ length: 64 }, () => new Q4()), set = (i, q) => { const u = par[i]; W[i] = q; X[i] = u < 0 ? this.b(i).add(root) : this.b(i).sub(this.b(u)).applyQuaternion(W[u]).add(X[u]); loc[i] = u < 0 ? q.clone() : W[u].clone().invert().multiply(q); return X[i]; }, place = i => this.b(i).sub(this.b(par[i])).applyQuaternion(W[par[i]]).add(X[par[i]]);
    const g = this.group, inv = euler(0, -g.rotation.y / R, 0), toL = a => a.sub(g.position).applyQuaternion(inv), root = v3(p.hip[0], p.hip[1] + this.sole, p.hip[2]), feet = {};
    for (const s of ['L', 'R']) { const F = p['foot' + s]; feet[s] = F.ank ? { a: toL(F.ank.clone()), yaw: F.yaw - g.rotation.y, pitch: F.pitch } : { a: toL(this.ankleAt(s, F)), yaw: F.yaw - g.rotation.y, pitch: F.pitch || 0 }; }
    // never stretch a leg: lower the hips until both planted feet can be reached
    const hq = euler(...p.hipR); for (let n = 0; n < 2; n++) for (const s of ['L', 'R']) { const h = this.b(J[s + '_leg']).sub(this.b(0)).applyQuaternion(hq).add(this.b(0)).add(root), a = feet[s].a, r = (this.L[s].th + this.L[s].sh) * .994, dh = Math.hypot(a.x - h.x, a.z - h.z), mx = a.y + Math.sqrt(Math.max(0, r * r - dh * dh)); if (h.y > mx) root.y -= h.y - mx; }
    set(0, hq); const [a, b, c] = p.spine; [.3, .35, .35].reduce((q, k, i) => { q = q.clone().multiply(euler(a * k, b * k, c * k)); set(i + 1, q); return q; }, hq);
    const hw = euler(...p.headW), nk = W[3].clone().slerp(hw, .45); set(J.neck, nk); set(J.head, hw); for (const [s, d] of [['L', 1], ['R', -1]]) set(J[s + '_eye'], hw);
    const mid = X[3].clone().add(this.b(J.L_arm).add(this.b(J.R_arm)).multiplyScalar(.5).sub(this.b(3)).applyQuaternion(W[3]));
    for (const s of ['L', 'R']) { const L = this.L[s], sg = L.sg, F = feet[s], mir = q => v3(q[0] * sg, q[1], q[2]);
      // leg
      const hi = J[s + '_leg'], kn = J[s + '_knee'], fo = J[s + '_foot'], h = place(hi), fw = v3(Math.sin(F.yaw), 0, Math.cos(F.yaw)).multiplyScalar(.65).add(v3(sg * .1, 0, 1).applyQuaternion(hq).multiplyScalar(.45)), [qt, qs] = this.bend(h, F.a, L.th, L.sh, fw, L.t0, L.s0, v3(0, 0, 1)); set(hi, qt); set(kn, qs);
      const yq = new Q4().setFromAxisAngle(v3(0, 1, 0), F.yaw - L.psi), fq = yq.clone().multiply(new Q4().setFromAxisAngle(v3(Math.cos(L.psi), 0, -Math.sin(L.psi)), F.pitch * R)); set(fo, fq); set(J[s + '_toe_base'], F.pitch > 0 ? yq : fq);
      // shoulder blade, arm
      const T = mid.clone().add(v3(p[s + 'a'][0] * sg + sg * L.sx, p[s + 'a'][1], p[s + 'a'][2])); const kw = p[s + 'knee']; if (kw) T.lerp(X[kn].clone().add(v3(sg * -.005, .105 + (p.pat || 0), .0)), kw);
      const cl = J[s + '_shoulder'], ar = J[s + '_arm'], el = J[s + '_elbow'], ha = J[s + '_hand'], lift = clamp((T.y - mid.y + .12) / .5) * 20 + p.shrug * 16, fwd = clamp((T.z - mid.z - .15) / .35) * 14; set(cl, W[3].clone().multiply(euler(0, -sg * fwd, sg * lift)));
      const A = place(ar), [qu, qf] = this.bend(A, T, L.up, L.fo, mir(p[s + 'pole']), L.u0, L.f0, v3(0, 0, -1)); set(ar, qu); set(el, qf); place(ha);
      const fd = L.f0.clone().normalize().applyQuaternion(qf), dr = mir(p[s + 'dir']), w = Math.min(1, dr.length()), dirv = dr.lengthSq() ? fd.clone().lerp(dr.normalize(), w).normalize() : fd, want = basis(L.hd0, L.palm0, dirv, mir(p[s + 'palm'])), rel = limit(qf.clone().invert().multiply(want), 105); set(ha, qf.clone().multiply(rel));
      // fingers
      ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach((n, i) => { const cu = p[s + 'f'][i]; for (let k = 1; k < 5; k++) { const jn = J[`${s}_hand_${n}_${k}`]; let q = new Q4(); if (k < 4) { const d = this.b(jn + 1).sub(this.b(jn)).normalize(), to = i ? L.palm0 : cu < 0 ? L.across.clone().multiplyScalar(.8).addScaledVector(L.palm0, .75).normalize() : k === 1 ? L.across.clone().multiplyScalar(.35).add(L.palm0).normalize() : L.across.clone().addScaledVector(L.palm0, -.1).normalize(), ax = d.clone().cross(to).normalize(); q.setFromAxisAngle(ax, cu * (i ? [78, 96, 58] : cu < 0 ? [26, 42, 48] : [13, 60, 58])[k - 1] * R); if (k === 1 && i) q.premultiply(new Q4().setFromAxisAngle(L.palm0, sg * p[s + 'spread'] * (i - 2.4) * 9 * R)); } set(jn, W[par[jn]].clone().multiply(q)); } });
    }
    // into the engine's own bone-aligned axis angles
    const ang = new Float32Array(192), o = m.orientations; for (let i = 0; i < 64; i++) { const q = loc[i]; if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.sqrt(1 - Math.min(1, q.w * q.w)), an = 2 * Math.acos(clamp(q.w, -1, 1)), k = s < 1e-6 ? 2 : an / s, x = q.x * k, y = q.y * k, z = q.z * k; for (let r = 0; r < 3; r++) ang[i * 3 + r] = o[i * 9 + r] * x + o[i * 9 + 3 + r] * y + o[i * 9 + 6 + r] * z; }
    this.X = X; this.W = W; return { ang, root: [root.x, root.y, root.z] };
  }
  /** Two-bone solver: bone lengths never change; the joint bends toward the pole. */
  bend(A, T, l1, l2, pole, u0, f0, p0) { const d = T.clone().sub(A), D = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .9985); d.normalize(); const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize(); const c = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), s = Math.sqrt(1 - c * c), u = d.clone().multiplyScalar(c).addScaledVector(p, s), E = A.clone().addScaledVector(u, l1), f = A.clone().addScaledVector(d, D).sub(E).normalize(), h = p.clone().cross(d), hinge = x => { const e = x.clone().normalize(); return p0.clone().addScaledVector(e, -p0.dot(e)).normalize().cross(e); }; return [basis(u0, hinge(u0), u, h), basis(f0, hinge(f0), f, h)]; }
  face(p, mo) {
    const e = new Float32Array(383), { open = 0, wide = 0, round = 0, press = 0, teeth = 0 } = mo || {};
    e[200] = -3 * open + .4 * press; e[201] = 2.2 * round - 1.25 * wide; e[203] = -.35 * wide; e[204] = -.55 * teeth * (open < .3 ? 1 : .4);
    for (const [k, w] of [[0, p.lidL], [100, p.lidR]]) { const lid = p.lid + w, c = clamp(1 - lid), wi = clamp(lid) * .5 + Math.max(0, lid - 1) * 2.2; e[k] = -1.95 * c + wi + 1.05 * p.brow - .5 * p.browA; e[k + 1] = -1.95 * c + wi - 1.05 * p.brow + .9 * p.browA; }
    return e;
  }
  /** Pose the person. p: see STAND, plus footL/footR {x,z,yaw,pitch} in world metres. mo: mouth shape for this frame. */
  update(p, mo) {
    p = { ...STAND, ...p }; const { ang, root } = this.solve(p), bind = this.m.evaluate({ identity: this.id, expression: this.face(p, mo) }).positions; this.warp(bind); const bow = .3 + p.smile * (1 - .3 * ((mo && mo.round) || 0)); for (const [k, y, x] of this.bow) { bind[k + 1] += y * bow; bind[k] += x * Math.max(0, bow); } const td = .008 * clamp((mo && mo.open) || 0); if (td) for (const k of this.upper) bind[k] -= td; this.all.set(bind);
    const out = skinBody(this.core, this.all, this.jb, ang, root), g = this.geo, P = g.attributes.position, N = g.attributes.normal.array, I = g.index.array, a = out.positions; P.array.set(a); N.fill(0);
    for (let i = 0; i < I.length; i += 3) { const x = I[i] * 3, y = I[i + 1] * 3, z = I[i + 2] * 3, ax = a[y] - a[x], ay = a[y + 1] - a[x + 1], az = a[y + 2] - a[x + 2], bx = a[z] - a[x], by = a[z + 1] - a[x + 1], bz = a[z + 2] - a[x + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const k of [x, y, z]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; } }
    for (let i = 0; i < N.length; i += 3) { const l = 1 / (Math.hypot(N[i], N[i + 1], N[i + 2]) || 1); N[i] *= l; N[i + 1] *= l; N[i + 2] *= l; }
    const hq = this.W[this.J.head], q = v3(), H = this.hullN.array; H.set(N); this.hullN.needsUpdate = true; for (const [i, x, y, z, w, u] of this.sty) { q.set(x, y, z).applyQuaternion(hq); const k = i * 3; H[k] = lerp(N[k], q.x, u); H[k + 1] = lerp(N[k + 1], q.y, u); H[k + 2] = lerp(N[k + 2], q.z, u); N[k] = lerp(N[k], q.x, w); N[k + 1] = lerp(N[k + 1], q.y, w); N[k + 2] = lerp(N[k + 2], q.z, w); }
    this.look.value.set(p.look[0] * 7.4, p.look[1] * 5.2); P.needsUpdate = g.attributes.normal.needsUpdate = true; this.joints = out.joints;
    const G = this.group; G.updateWorldMatrix(true, false); this.headAt.value.copy(this.cH).sub(this.b(this.J.head)).applyQuaternion(hq).add(this.X[this.J.head]).applyMatrix4(G.matrixWorld); this.faceTo.value.set(0, 0, 1).applyQuaternion(hq).transformDirection(G.matrixWorld); return this;
  }
  /** World position of a joint, for props and checks. */
  at(name) { const i = this.J[name]; return this.group.localToWorld(v3().fromArray(this.joints, i * 3)); }
}

// ------------------------------------------------ painted face, eyes and cloth edges
/** The thick dark line round the whole person, like the drawn cast. w is metres, never thinner than a few pixels.
 * back pushes the shell behind the face without moving it on screen: it shows against the background but cannot poke through creases in the skin. */
function outline(w) { return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, c: { value: new Color('#1d1020') } }, vertexShader: 'attribute float ow, back; uniform float w; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float px = -m.z * 2. / (projectionMatrix[1][1] * 1920.); m.xyz += normalize(normalMatrix * normal) * clamp(w, 2.6 * px, 9. * px) * ow; m.xyz *= (m.z - back) / m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }' }); }
function paint(spec, S) {
  const f3 = x => x.toFixed(3), mat = toon('#ffffff', { vc: 1, side: THREE.DoubleSide }), u = { uHair: { value: new Color(spec.brow || spec.hairCol) }, uIris: { value: new Color(spec.iris) }, uInk: { value: new Color('#23121f') }, uBlush: { value: new Color(spec.blush || '#e0503a') }, uBrow: { value: spec.browW || 3.2 }, uStub: { value: spec.stubble || 0 }, uLook: { value: new THREE.Vector2() }, uHead: { value: v3() }, uFace: { value: v3(0, 0, 1) } };
  // drawing units are millimetres across the face; y is stretched so circles come out round
  const ry = f3(S.head[1] / S.head[0]), ex = f3(S.eye[0]), ey = f3(S.eye[1] * S.head[1] / S.head[0]);
  mat.look = u.uLook.value && u.uLook; mat.head = u.uHead; mat.face = u.uFace; mat.onBeforeCompile = s => { Object.assign(s.uniforms, u, LIT);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest, trim, aux; varying vec3 vRest, vTrim, vAux;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest; vTrim = trim; vAux = aux;')
      // realistic places: the head goes in and out of shadow as one piece, measured just outside it on the sun's side
      .replace('#include <common>', '#include <common>\nuniform float uReal; uniform vec3 uHead, uSunW;').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n if(uReal>0. && (aux.z>3.5 || (aux.z>.5 && rest.y>1430. && abs(rest.x)<125.))) worldPosition = vec4(uHead + uSunW*.34, 1.);\n#endif\n#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest, vTrim, vAux; uniform vec3 uHair, uIris, uInk, uBlush; uniform float uBrow, uStub; uniform vec2 uLook;
float spt(vec2 p, vec2 s){ p /= s; return exp(-dot(p,p)); }
float lineAt(float d, float r, float w){ return 1. - smoothstep(r - w, r + w, abs(d)); }
bool noSh = false;
float sg(vec2 p, vec2 a, vec2 b){ vec2 q = b-a; return length(p - a - q*clamp(dot(p-a,q)/dot(q,q),0.,1.)); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ float k = floor(vAux.z + .5); noSh = k > 3.5 || (k > .5 && vRest.y > 1430. && abs(vRest.x) < 125.); vec3 c = diffuseColor.rgb; float px = max(length(dFdx(vRest)), length(dFdy(vRest)));
 if(k < .5){ if(vAux.x < vAux.y) c = vTrim; if(vAux.y > 2.) c = mix(c, uInk, .85*lineAt(vAux.x - vAux.y, .9 + px*.5, .4 + px*.5)); }
 if(k > .5 && k < 1.5 && noSh){ float jaw = vRest.y - 1500. + (vRest.z - 60.)*.4; c = mix(c*vec3(.56,.47,.5), c, smoothstep(-1.-px, 1.+px, jaw)); }
 if(k < .5){} else if(k < 1.5 && vRest.y > 1470. && vRest.z > 40.){ float x = abs(vRest.x), y = vRest.y; vec2 P = vec2(vRest.x, (y-1604.)*${ry}); float aa = .35 + px*.5;
  float bl = length(vec2(x-47., P.y+27.)); c = mix(c, mix(c, uBlush, .42), 1.-smoothstep(8.,14.5,bl));
  if(uStub > 0.) c = mix(c, uHair, uStub*(1.-smoothstep(1543.,1572., y + max(0., x-30.)*-.35))*smoothstep(1476.,1492.,y));
  if(vRest.z > 84.){
   float ar = 1628. - .0135*(x-29.)*(x-29.), th = uBrow*(1.-.6*smoothstep(26.,52.,x)); c = mix(c, uHair, lineAt(y-ar, th, .4+px*.6)*smoothstep(12.5,14.5,x)*(1.-smoothstep(50.,52.,x)));
   float dx = (x-31.)/15.6, ld = 1604.6 + 5.4*(1.-dx*dx) + dx*1.2; c = mix(c, uInk, lineAt(y-ld, .95+.35*max(0.,dx), .3+px*.5)*(1.-smoothstep(.95,1.1,abs(dx))));
   c = mix(c, c*vec3(.62,.5,.5), .8*lineAt(y-ld-4.6, .35, .3+px*.5)*(1.-smoothstep(.55,.85,abs(dx))));
   float nl = min(sg(P, vec2(1.2,-11.), vec2(7.2,-33.)), min(sg(P, vec2(7.2,-33.), vec2(5.4,-36.2)), sg(P, vec2(5.4,-36.2), vec2(-2.4,-36.6)))); c = mix(c, uInk, .82*(1.-smoothstep(.55, .75+aa, nl))); c = mix(c, uInk, .6*(1.-smoothstep(.5,.7+aa, length(P-vec2(-6.6,-35.2)))));
   float seam = 1533.8 - .0042*x*x; c = mix(c, uInk, (1.-smoothstep(1.35,1.6+aa, abs(y-seam)))*(1.-smoothstep(25.2,26.,x)));
  } }
 else if(k > 1.5 && k < 2.5){ vec2 e = (vRest.xy - vec2(sign(vRest.x)*31.09, 1604.32))*vec2(${ex}, ${ey}), q = e - uLook + vec2(sign(vRest.x)*.9, 0.); float r = length(q); c = vec3(1.,.985,.96); if(vRest.z > 104.){ c = mix(c, c*vec3(.74,.74,.82), smoothstep(5.2,7.4,e.y)); vec3 ir = mix(uIris*1.7+.05, uIris*.62, smoothstep(-6.,6.,q.y)); c = mix(ir, c, smoothstep(7.5-px*.6,7.9+px*.6,r)); c = mix(c, uInk, lineAt(r-7.5,.55,.3+px*.5)); c = mix(vec3(.02,.01,.02), c, smoothstep(3.7-px*.6,4.0+px*.6,r)); c = mix(vec3(1.7), c, smoothstep(2.-px*.5,2.25+px*.5, length(q-vec2(-2.7,3.)))); c = mix(vec3(1.3), c, smoothstep(.9-px*.5,1.1+px*.5, length(q-vec2(2.9,-3.)))); } }
 else if(k > 3.5){ float b = vAux.x; if(b > 0.) c = mix(c, vTrim, .62*lineAt(b-.47, .045, .02+px*.004)*vRest.x); c = mix(c, vTrim*1.25, vAux.y); }
 diffuseColor.rgb = c; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('receiveShadow', 'receiveShadow && (uReal>0. || !noSh)')); // the face stays flat: nothing throws a shadow across it
    // in a realistic place the drawn colours are kept: sun and lamps lift them, the place's own light fills the rest, and the film curve is undone first
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uReal, uGain; uniform vec3 uAmb, uFace; ${FILM_GLSL}`)
      .replace('#include <gradientmap_pars_fragment>', THREE.ShaderChunk.gradientmap_pars_fragment.replace('float dotNL = dot( normal, lightDirection );', 'if(uReal>0. && noSh && vAux.z<3.5) return vec3(smoothstep(-.5, .8, dot(normalize((viewMatrix*vec4(uFace,0.)).xyz), lightDirection))); // the whole face takes one tone: no line across it\n\tfloat dotNL = dot( normal, lightDirection );')).replace('#include <opaque_fragment>', 'if(uReal>0.){ vec3 lt = reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.004))*uGain; lt = lt/(1.+.35*lt); outgoingLight = unfilm(diffuseColor.rgb*(uAmb + lt))/uReal; }\n#include <opaque_fragment>');
  }; return mat;
}

// ------------------------------------------------ wardrobe (all cut lines in mm on the rest body)
const hl = (v, bp) => { const a = Math.atan2(v.x, v.z) / R, e = Math.asin(clamp(v.y, -1, 1)) / R; return step(-58, -46, a) * (1 - step(-14, -4, a)) * lineish(e - 50 - (a + 30) * .06, 3.4) * .8 * step(.35, .75, bp); }, lineish = (d, w) => 1 - step(w * .6, w, Math.abs(d));
export const SHORT = [[0, .50], [38, .47], [57, .33], [67, .04], [72, -.15], [78, -.15], [81, .05], [97, .06], [102, -.06], [107, -.34], [124, -.55], [180, -.63]]; // [degrees round from the nose, height]: temple, sideburn, over the ear, close behind it, round to the nape
const wrist = (x, y) => (533 - Math.abs(x)) * .723 + (y - 1016) * .69;           // mm before the wrist, along the arm
export const wear = {
  jumper: ({ col, trim, hem = 925, off = .014, band = 30 }) => h => h.shell({ f: (x, y, z) => Math.min(1458 - y, y > 1340 ? Math.hypot(x, (z - 2) * .92) - 64 + Math.max(0, 1452 - y) * .85 - 16 * step(20, 90, z) : 400, Math.abs(x) > 300 && y < 1190 ? wrist(x, y) - 2 : 400, Math.abs(x) < 300 ? y - hem : 400), off: (x, y, z, f) => off + .007 * step(60, 0, f) * (y < 1200 ? 1 : .2) + .006 * spot(y - 1010, 0, 70, 1), smooth: 9, col, trim, band, open: (x, y) => Math.abs(x) < 300 && y < 1000 }),
  trousers: ({ col, trim, hem = 92, off = .012 }) => h => h.shell({ f: (x, y) => Math.abs(x) < 300 ? Math.min(985 - y, y - hem) : -9, off: (x, y) => off + .016 * step(420, 130, y) + .004 * step(900, 700, y), smooth: 8, col, trim, band: 0, open: () => true }),
  shoes: ({ col, sole = '#efe6d2', shaft = .165 }) => h => { h.covers.push([Float32Array.from({ length: h.N }, (_, i) => Math.abs(h.rest[i * 3]) < 300 ? 135 - h.rest[i * 3 + 1] : -99), 0]); for (const s of ['L', 'R']) { const J = h.J, a = h.b(J[s + '_foot']), t = h.b(J[s + '_toe_base']), d = v3(t.x - a.x, 0, t.z - a.z), len = d.length(); d.normalize(); const side = v3(d.z, 0, -d.x), o = v3(a.x, 0, a.z), nU = 26, nV = 28, pos = [], ix = [], back = -.082, front = len + .098;
      for (let i = 0; i <= nU; i++) { const e = -Math.cos(i / nU * Math.PI), u = (e + 1) / 2, z = lerp(back, front, u), rnd = Math.sqrt(Math.max(0, 1 - Math.abs(e) ** 5)), w = lerp(.040, .056, step(.2, .72, u)) * rnd, top = (lerp(.118, .062, step(.22, .72, u)) - .012 * step(.75, 1, u)) * Math.sqrt(Math.max(0, 1 - Math.abs(e) ** 6)); for (let j = 0; j < nV; j++) { const A = j / nV * 2 * Math.PI, c = Math.cos(A), q = Math.sin(A), x = Math.sign(c) * Math.abs(c) ** .62 * w, y = q > 0 ? .012 + q ** .8 * top : .012 + Math.max(-1, q * 2.4) * .032 * Math.min(1, rnd * 1.6); pos.push(...o.clone().addScaledVector(d, z).addScaledVector(side, x).setY(y).toArray()); } }
      for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const k = (j + 1) % nV, A = i * nV + j, B = i * nV + k, C = A + nV, D = B + nV; ix.push(A, C, B, B, C, D); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const D = h.core0 ??= h.m.rig.deformationNames, F = D.indexOf((s === 'L' ? 'left' : 'right') + '_foot'), T = D.indexOf((s === 'L' ? 'left' : 'right') + '_toe_base'), Kn = D.indexOf((s === 'L' ? 'left' : 'right') + '_knee');
      h.solid(merge(g.toNonIndexed()), p => { const z = p.clone().sub(o).dot(d), w = step(len - .035, len + .03, z); return [[F, 1 - w], [T, w]]; }, col, { trim: sole, aux: q => [q.y * 1000 + 20, 27, 0] });
      const sg = new THREE.CylinderGeometry(.056, .05, shaft - .06, 24, 5, true); sg.translate(a.x - d.x * .012, .06 + (shaft - .06) / 2, a.z - d.z * .012); h.solid(sg, p => { const w = step(.085, .15, p.y); return [[F, 1 - w], [Kn, w]]; }, col); } },
  /** Hair as one mass on the head ball. edge: hairline height by angle round the head (0 front, 180 back), -1 chin .. 1 crown.
   *  thick(up, angle) in metres. curls > 0 gives a scalloped edge with drawn curls; 0 gives a smooth cap. */
  hair: ({ col, light, edge = SHORT, thick = () => .03, curls = 0, bump = .014, detail = 42 }) => h => {
    const g = merge(new THREE.IcosahedronGeometry(1, detail)), P = g.attributes.position, D = h.m.rig.deformationNames.indexOf('head'), C = [], golden = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < curls; i++) { const y = 1 - (i + .5) / curls * 2, a = i * golden, q = Math.sqrt(1 - y * y); C.push([Math.cos(a) * q, y, Math.sin(a) * q]); }
    const cv = a => { let i = 0; while (i < edge.length - 2 && a > edge[i + 1][0]) i++; const [a0, y0] = edge[i], [a1, y1] = edge[i + 1]; return lerp(y0, y1, ss((a - a0) / (a1 - a0))); };
    const line = Array.from({ length: 361 }, (_, i) => { const a = i / 2; let y = cv(a), q = 1; for (let n = 0; n < 6; n++) { q = Math.sqrt(Math.max(0, 1 - y * y)); y = cv(a) * h.S.ball[1] / h.headR(Math.sin(a * R) * q, y, Math.cos(a * R) * q); } q = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.sin(a * R) * q, y, Math.cos(a * R) * q]; }), arc = []; const rad = curls ? 2.5 / Math.sqrt(curls) : 1;
    const f = [], au = [], b = h.S.ball[1], v = v3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const R0 = h.headR(v.x, v.y, v.z), a = Math.atan2(Math.abs(v.x), v.z) / R, up = v.y * R0 / b, k = up - cv(a); let d1 = 9, n1 = 0; for (let c = 0; c < C.length; c++) { const d = Math.acos(clamp(v.x * C[c][0] + v.y * C[c][1] + v.z * C[c][2], -1, 1)); if (d < d1) { d1 = d; n1 = c; } }
      const bp = curls ? Math.sqrt(Math.max(0, 1 - (d1 / rad) ** 2)) : 1; let near = -1; for (const q of line) near = Math.max(near, Math.abs(v.x) * q[0] + v.y * q[1] + v.z * q[2]);
      // e: distance in from the hairline (radians). The edge follows the curls, then the hair rounds up quickly at the front and thins out slowly behind the ear and at the nape.
      const bk = ss((a - 60) / 30), e = Math.sign(k) * Math.acos(clamp(near, -1, 1)) + (curls ? (bp - .6) * lerp(.02, .06, bk) : 0), t = clamp(e / lerp(.13, .42, bk)), T = e < 0 ? Math.max(-.03, e * .5) : (thick(up, a) + bump * (curls ? bp - .5 : 0) * ss(t * 1.6)) * lerp(1 - (1 - t) ** 2, Math.sin(t * Math.PI / 2), bk);
      if (curls) { const c = C[n1], l = Math.hypot(c[0], c[2]) || 1, e1 = [c[2] / l, 0, -c[0] / l], e2 = [c[1] * e1[2], c[2] * e1[0] - c[0] * e1[2], -c[1] * e1[0]], th = Math.atan2(v.x * e2[0] + v.y * e2[1] + v.z * e2[2], v.x * e1[0] + v.z * e1[2]), ph = 1.57 + 2.6 * Math.sin(n1 * 12.9898); arc.push(ss((Math.cos(th - ph) + .15) / .5) * ss(e / .1)); } else arc.push(0);
      f.push(e); au.push([curls ? d1 / rad : -1, (light ? 1 : 0) * hl(v, bp), 4]); v.multiplyScalar(R0 + T).add(h.cH); P.setXYZ(i, v.x, v.y, v.z); }
    const ix = []; for (let i = 0; i < g.index.count; i += 3) { const t = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]; if (t.some(j => f[j] > -.06)) ix.push(...t); } g.setIndex(ix); h.solid(g, () => [[D, 1]], col, { trim: light || col, aux: (q, i) => au[i], rest: (q, i) => [arc[i], 0, 0] }); },
};
/** Join duplicate corners so round things shade smoothly. */
function merge(g) { const p = g.attributes.position, m = new Map(), out = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 1e5)).join(); if (!m.has(k)) { m.set(k, out.length / 3); out.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(m.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); o.setIndex(ix); return o; }

// ------------------------------------------------ walking
/** A walk along a straight line with planted feet. t is a frame number. */
export function walk(h, { from, to, f0, T = 14, steps, yaw1, width = .085, lift = .075 }) {
  const dx = to[0] - from[0], dz = to[1] - from[1], len = Math.hypot(dx, dz), dir = Math.atan2(dx, dz), end = steps * T, SW = .76, ST = 1.24;
  const D = t => { const a = T * 1.1, v = 1 / (end - a), u = Math.min(t, end); return u < end - 2 * a ? u * v : 1 - (end - u) ** 2 * v / (4 * a); };   // steady, then eases to a stop
  const yawAt = t => lerp(dir, yaw1 ?? dir, step(end - 1.9 * T, end + .1 * T, t)), spotAt = (s, k) => { const t = k * T + SW * T + .62 * T, u = D(t), y = yawAt(Math.min(end + T, t)), sg = s === 'L' ? 1 : -1; return { x: from[0] + dx * u + Math.cos(y) * width * sg, z: from[1] + dz * u - Math.sin(y) * width * sg, yaw: y + sg * .1 }; };
  const foot = (s, t) => { const e = s === 'L' ? 0 : 1; let k = Math.floor(t / T); if (((k % 2) + 2) % 2 !== e) k--; const st = k * T, last = k >= steps; const kk = k > steps - 1 + (((steps - 1) % 2 + 2) % 2 === e ? 0 : 0) ? null : k; const lastK = steps - 1 - (((steps - 1 - e) % 2 + 2) % 2); if (k > lastK) k = lastK; const u = (t - k * T) / (SW * T), next = spotAt(s, k), prev = spotAt(s, k - 2);
    if (u < 1) { const p0 = 46, p1 = k >= steps - 2 ? -7 : -19, a = h.ankleAt(s, { ...prev, pitch: p0 }), b = h.ankleAt(s, { ...next, pitch: p1 }), e2 = u * u * (3 - 2 * u) * .75 + u * .25, q = a.lerp(b, e2); q.y += lift * Math.sin(Math.PI * Math.min(1, u * 1.04)) * .8; return { ank: q, yaw: lerp(prev.yaw, next.yaw, e2), pitch: u < .62 ? lerp(p0, 4, ss(u / .62)) : lerp(4, p1, ss((u - .62) / .38)), swing: true }; }
    const s1 = (t - k * T - SW * T) / (ST * T), p1 = k >= steps - 2 ? -7 : -19; let pitch = s1 < .16 ? lerp(p1, 0, ss(s1 / .16)) : 0; if (k < lastK && s1 > .52) pitch = 46 * ((s1 - .52) / .48) ** 1.7; return { ...next, pitch, ank: h.ankleAt(s, { ...next, pitch }) }; };
  return f => { const t = f - f0, u = D(t), w = clamp((end + T * .2 - t) / (T * 1.4)), th = Math.PI * (t / T - .38), S = Math.sin(th) * w, C = Math.cos(th) * w, arm = a => [.07 + .012 * Math.abs(a), -.47 * Math.cos(a * .52) + .035 * Math.max(0, a), .47 * Math.sin(a * .52) + .02];
    return { x: from[0] + dx * u, z: from[1] + dz * u, yaw: yawAt(t), w, footL: foot('L', t), footR: foot('R', t), hip: [-C * .02, -.018 * w - .008 + .015 * w * Math.cos(2 * th), 0], hipR: [2 * w, -8 * S, -3.5 * C], spine: [3 * w, 15 * S, 3 * C], La: arm(-S), Ra: arm(S), t }; };
}
