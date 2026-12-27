// Toon world: 3D sets with ink lines, flat drawn people standing in them, one render per frame number.
import * as THREE from './vendor/three.module.min.js';
import { drawChar, VIS, PHONE, INK, clamp, lerp } from './toon.js';
export { THREE, clamp, lerp };
export const W = 1080, H = 1920, FPS = 30;

// ------------------------------------------------ easing
export const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const sss = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
export const outC = x => 1 - (1 - clamp(x)) ** 3;
export const inC = x => clamp(x) ** 3;
export const back = (x, s = 1.7) => { x = clamp(x) - 1; return 1 + (s + 1) * x ** 3 + s * x * x; };
export const spring = (x, fr = 2.2, d = 5) => x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(fr * 2 * Math.PI * x);
export const seg = (f, a, b) => clamp((f - a) / (b - a || 1));
export const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixv = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t);

/** Pose animation: keys [[frame, pose, ease?]...]; numbers blend, words (hand shapes, props) switch halfway. */
export function keys(f, ks) {
  if (f <= ks[0][0]) return { ...ks[0][1] };
  let acc = { ...ks[0][1] };
  for (let i = 1; i < ks.length; i++) {
    const [f1, p1, e = 'back', d = 8] = ks[i]; if (f < f1) break;
    const t = seg(f, f1, f1 + d), k = e === 'back' ? back(t, 1.4) : e === 'lin' ? t : e === 'spring' ? spring((f - f1) / 26) : ss(t), n = { ...acc };
    for (const q in p1) { const a = acc[q], b = p1[q]; if (typeof b === 'number') n[q] = lerp(typeof a === 'number' ? a : DEF[q] ?? 0, b, k); else if (Array.isArray(b)) n[q] = mixv(a || DEF[q] || b, b, k); else n[q] = t > .35 ? b : a; }
    acc = n;
  }
  return acc;
}
const DEF = { armR: [16, 262], armL: [16, 262], look: [0, 0], lid: 1, smile: .35 };
export const camKeys = (f, ks) => { let i = 0; while (i < ks.length - 1 && f >= ks[i + 1][0]) i++; const A = ks[i], B = ks[Math.min(i + 1, ks.length - 1)]; const e = B[2] || ss, t = A === B ? 0 : e(seg(f, A[0], B[0])); const o = {}; for (const k in A[1]) o[k] = B[1][k] === undefined ? A[1][k] : mixv(A[1][k], B[1][k], t); return o; };

// ------------------------------------------------ materials
const grad = new THREE.DataTexture(new Uint8Array([118, 118, 118, 255, 190, 190, 190, 255, 246, 246, 246, 255, 255, 255, 255, 255]), 4, 1); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
export function toon(col, o = {}) { const { map, em, emi = 1, side, vc, op } = o; const m = new THREE.MeshToonMaterial({ color: map && !col ? '#ffffff' : col, map: map || null, gradientMap: grad, side: side ?? THREE.FrontSide, vertexColors: !!vc }); if (em) { m.emissive = new THREE.Color(em); m.emissiveIntensity = emi; if (map) m.emissiveMap = map; } if (op !== undefined) { m.transparent = true; m.opacity = op; } return m; }
export const flat = (col, o = {}) => new THREE.MeshBasicMaterial({ color: col ?? '#fff', ...o });
export function canvasTex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.lineJoin = g.lineCap = 'round'; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } t.g = g; t.redraw = fn => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); fn(g, w, h); t.needsUpdate = true; }; return t; }

// ------------------------------------------------ building blocks
export const LAY = { world: 0, card: 1, fx: 2 };
export const add = (p, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s); m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; if (o.fx) { m.layers.set(LAY.fx); m.castShadow = m.receiveShadow = false; } p.add(m); return m; };
export const box = (p, w, h, d, mat, x, y, z, o) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
export const cyl = (p, r0, r1, h, mat, x, y, z, o = {}) => add(p, new THREE.CylinderGeometry(r0, r1, h, o.n || 24), mat, x, y, z, o);
export const ball = (p, r, mat, x, y, z, o = {}) => add(p, new THREE.SphereGeometry(r, o.n || 20, (o.n || 20) * .7 | 0), mat, x, y, z, o);
export const plane = (p, w, h, mat, x, y, z, o) => add(p, new THREE.PlaneGeometry(w, h), mat, x, y, z, o);
export const group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

const glowT = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export function glow(p, x, y, z, s, col = '#ffb347', a = .8) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: a })); m.position.set(x, y, z); m.scale.setScalar(s); m.layers.set(LAY.fx); m.renderOrder = 5; p.add(m); return m; }
const flameT = canvasTex(64, 96, g => { const f = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(32, 8 + (1 - k) * 46); g.bezierCurveTo(32 + 30 * k, 44, 32 + 28 * k, 90, 32, 90); g.bezierCurveTo(32 - 28 * k, 90, 32 - 30 * k, 44, 32, 8 + (1 - k) * 46); g.fill(); }; f(1, '#ff8a1f'); f(.72, '#ffd23f'); f(.4, '#fffbe0'); });
export function flame(p, x, y, z, s = .07, a = .55) { const g = group(p, x, y, z), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false })); m.scale.set(s, s * 1.5, 1); m.center.set(.5, 0); m.layers.set(LAY.fx); m.renderOrder = 6; g.add(m); g.fl = m; g.gl = glow(g, 0, s * .7, .01, s * 7, '#ffa03a', a); g.s = s; return g; }
export const flick = (g, f, i = 0) => { const k = 1 + .16 * Math.sin(f * .9 + i * 2.1) + .1 * Math.sin(f * 1.7 + i); g.fl.scale.set(g.s * (2 - k), g.s * 1.5 * k, 1); g.gl.scale.setScalar(g.s * 7 * (.9 + .12 * k)); };

/** A fir tree: jagged, drooping tiers. at(u, a) gives a spot on the branches for things to hang on. */
export function fir(p, h = 2, o = {}) {
  const g = group(p, o.x || 0, o.y || 0, o.z || 0), R = o.r || h * .36, T = o.tiers || 5, y0 = o.trunk ?? h * .1, cols = o.cols || ['#1c5f34', '#2f8a48'], sn = o.snow;
  cyl(g, h * .022, h * .03, y0 + h * .2, toon('#6a4527'), 0, (y0 + h * .2) / 2, 0, { n: 10 });
  const A = new THREE.Color(cols[0]), B = new THREE.Color(cols[1]), S = new THREE.Color('#f4f8ff'), N = o.n || 22; g.tiers = [];
  for (let t = 0; t < T; t++) {
    const u = t / T, yb = y0 + (h - y0) * u * .98, ht = (h - y0) * (1.75 / T) * (1 - u * .12), r = R * (1 - u * .86), top = Math.min(h, yb + ht), pos = [], col = [], idx = [];
    const V = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
    const ap = V(0, top, 0, sn ? S : B), mid = [], rim = [], und = V(0, yb + ht * .2, 0, A);
    for (let i = 0; i < N * 2; i++) { const a = i / (N * 2) * Math.PI * 2 + t * .37, z = i % 2, k = r * (z ? .8 : 1.04 + .07 * Math.sin(i * 2.3 + t)); mid.push(V(Math.cos(a) * r * .5, yb + ht * (.5 - (z ? .03 : -.03)), Math.sin(a) * r * .5, sn ? (z ? B : S) : (z ? A : B))); rim.push(V(Math.cos(a) * k, yb + (z ? ht * .13 : 0), Math.sin(a) * k, z ? A : (sn && i % 4 === 0 ? S : B))); }
    const n = N * 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(ap, mid[j], mid[i], mid[i], mid[j], rim[i], mid[j], rim[j], rim[i], und, rim[i], rim[j]); }
    let ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ge.setIndex(idx); ge = ge.toNonIndexed(); ge.computeVertexNormals();
    const m = add(g, ge, toon('#fff', { vc: 1 })); g.tiers.push(m); m.userData = { yb, ht, r };
  }
  g.at = (u, a, out = .02) => { const k = Math.min(T - 1, Math.floor(u * T)), v = u * T - k, { yb, ht, r } = g.tiers[k].userData, q = .1 + v * .42; const rr = q < .5 ? lerp(r * .98, r * .5, q / .5) : lerp(r * .5, 0, (q - .5) / .5); return [Math.cos(a) * (rr + out), yb + ht * q, Math.sin(a) * (rr + out)]; };
  g.h = h; g.R = R; return g;
}
export function snowfall(p, n = 120, area = [6, 5, 6], size = .035, c = [0, 0, 0]) { const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8), flat('#ffffff'), n); m.layers.set(LAY.fx); m.frustumCulled = false; p.add(m); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(); m.step = (f, cam, wind = .3, sp = 1) => { q.copy(cam.quaternion); for (let i = 0; i < n; i++) { const y = ((rnd(i) * area[1] - f / FPS * (.55 + rnd(i + 9) * .5) * sp) % area[1] + area[1]) % area[1]; v.set(c[0] + (rnd(i + 1e3) - .5) * area[0] + Math.sin(f * .04 + i) * wind, c[1] + y, c[2] + (rnd(i + 2e3) - .5) * area[2]); s.setScalar(size * (.5 + rnd(i + 3e3))); m.setMatrixAt(i, M.compose(v, q, s)); } m.instanceMatrix.needsUpdate = true; }; return m; }

// ------------------------------------------------ painted surfaces
const jit = (i, a) => (rnd(i) - .5) * a;
export const paint = {
  planks: (c1, c2, n = 6) => (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const x = i * w / n; g.globalAlpha = .35 * rnd(i + 5); g.fillStyle = c2; g.fillRect(x, 0, w / n, h); g.globalAlpha = .5; g.strokeStyle = c2; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const xx = x + w / n * (.2 + .2 * k); g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + jit(i + k, 14), h * .3, xx + jit(i * k + 3, 14), h * .7, xx, h); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); const y = rnd(i + 30) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / n, y); g.stroke(); } },
  bricks: (c1, c2, mortar, rows = 8, cols = 4) => (g, w, h) => { g.fillStyle = mortar; g.fillRect(0, 0, w, h); const rh = h / rows, cw = w / cols; for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const x = c * cw + (r % 2) * cw / 2; g.fillStyle = rnd(r * 13 + ((c + cols) % cols) * 7) > .5 ? c1 : c2; g.beginPath(); g.roundRect(x + 3, r * rh + 3, cw - 6, rh - 6, 5); g.fill(); g.fillStyle = 'rgba(255,240,210,.13)'; g.fillRect(x + 6, r * rh + 5, cw - 12, 4); } },
  stones: (c1, c2, mortar, rows = 6, cols = 4) => (g, w, h) => { g.fillStyle = mortar; g.fillRect(0, 0, w, h); const rh = h / rows, cw = w / cols; for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const k = r * 17 + ((c + cols) % cols) * 5, x = c * cw + (r % 2) * cw / 2; g.fillStyle = rnd(k) > .5 ? c1 : c2; g.beginPath(); g.roundRect(x + 4, r * rh + 4, cw - 8, rh - 8, rh * .28); g.fill(); g.strokeStyle = 'rgba(30,10,30,.55)'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,240,210,.16)'; g.beginPath(); g.roundRect(x + 12, r * rh + 10, cw * .5, rh * .16, 6); g.fill(); } },
  plaster: (c1, c2) => (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.globalAlpha = .12; g.fillStyle = c2; g.beginPath(); g.ellipse(rnd(i) * w, rnd(i + 50) * h, 20 + rnd(i + 9) * 60, 12 + rnd(i + 7) * 24, rnd(i) * 3, 0, 7); g.fill(); } g.globalAlpha = 1; },
  damask: (c1, c2) => (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = (c + (r % 2) * .5 + .25) * w / 3, y = (r + .5) * h / 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y - 34); g.bezierCurveTo(x + s * 32, y - 18, x + s * 26, y + 22, x, y + 34); g.bezierCurveTo(x + s * 8, y + 10, x + s * 8, y - 10, x, y - 34); g.fill(); } g.beginPath(); g.arc(x, y - 44, 6, 0, 7); g.arc(x, y + 44, 6, 0, 7); g.fill(); } },
  stripes: (c1, c2, n = 8) => (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (let i = 0; i < n; i += 2) g.fillRect(i * w / n, 0, w / n, h); },
  checker: (c1, c2, n = 4) => (g, w, h) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * w / n, j * h / n, w / n, h / n); } g.strokeStyle = 'rgba(30,10,30,.35)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } },
  rug: (c1, c2, c3) => (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.strokeStyle = c2; g.lineWidth = 22; g.strokeRect(28, 28, w - 56, h - 56); g.lineWidth = 6; g.strokeStyle = c3; g.strokeRect(56, 56, w - 112, h - 112); g.fillStyle = c2; for (let i = 0; i < 5; i++) { g.save(); g.translate(w / 2, (i + .5) * h / 5); g.rotate(Math.PI / 4); g.fillRect(-26, -26, 52, 52); g.fillStyle = c3; g.fillRect(-12, -12, 24, 24); g.fillStyle = c2; g.restore(); } },
};
export const tex = (fn, rep, s = 512, s2) => canvasTex(s, s2 || s, fn, { rep });
export function sky(scene, top, bot, o = {}) { const t = canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, top); l.addColorStop(.62, bot); g.fillStyle = l; g.fillRect(0, 0, w, h); }); const m = new THREE.Mesh(new THREE.SphereGeometry(o.r || 60, 20, 14), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })); m.layers.set(LAY.fx); m.renderOrder = -10; scene.add(m); return m; }
export function lights(scene, { sun = '#fff1d6', si = 2.4, az = -35, el = 48, sky: s = '#cfe0ff', gr = '#7a5a4a', hi = 1.1, span = 5, at = [0, 1, 0], map = 1024 } = {}) { const d = new THREE.DirectionalLight(sun, si), A = az * Math.PI / 180, E = el * Math.PI / 180; d.position.set(at[0] + Math.sin(A) * Math.cos(E) * 14, at[1] + Math.sin(E) * 14, at[2] + Math.cos(A) * Math.cos(E) * 14); d.target.position.set(...at); d.castShadow = true; d.shadow.mapSize.set(map, map); Object.assign(d.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 34 }); d.shadow.bias = -.0012; d.shadow.normalBias = .02; d.shadow.radius = 2; scene.add(d, d.target); const h = new THREE.HemisphereLight(s, gr, hi); scene.add(h); return { d, h }; }
export const lamp = (p, x, y, z, col = '#ffb45a', i = 6, dist = 7) => { const l = new THREE.PointLight(col, i, dist, 1.6); l.position.set(x, y, z); p.add(l); return l; };

// ------------------------------------------------ cards
const CV = `varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position,1.); vD = -m.z; gl_Position = projectionMatrix * m; }`;
const FILM = `vec3 film(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); } vec3 unfilm(vec3 y){ y = clamp(y,0.,.96); vec3 a = 2.51-2.43*y, b = .03-.59*y, c = -.14*y; return (-b+sqrt(max(b*b-4.*a*c,0.)))/(2.*a); }`;
const CF = `uniform float real; ${FILM} uniform sampler2D map; uniform vec2 px; uniform vec3 tint; uniform vec3 rim; uniform vec2 rdir; uniform float ow; uniform float nd; uniform float fade; uniform vec3 ink; uniform float shade; uniform float gray; varying vec2 vUv; varying float vD;
void main(){ vec4 t = texture2D(map, vUv); float a = t.a; float o = a;
 for(int i=0;i<12;i++){ float g = float(i)*.5236; o = max(o, texture2D(map, vUv + vec2(cos(g),sin(g))*px*ow).a); }
 if(nd>.5){ if(o<.5) discard; gl_FragColor = vec4(0.,0.,0.,vD); return; }
 if(o<.01) discard;
 vec3 c = a>0.001 ? t.rgb/a : ink; c *= tint;
 float ra = 1.-texture2D(map, vUv + rdir*px*ow*2.1).a; float sa = 1.-texture2D(map, vUv - rdir*px*ow*3.6).a;
 c += rim*ra*a*.55; c *= 1. - sa*a*shade;
 c = mix(ink*tint, c, a); if(gray>0.){ float l = dot(c, vec3(.2126,.7152,.0722)); l = smoothstep(.0,.62,pow(l,.75)); c = mix(c, mix(vec3(.045,.03,.035), vec3(.80,.70,.52), l), gray); } if(real>0.) c = unfilm(c)/real; gl_FragColor = vec4(c, o*fade);
 #include <colorspace_fragment>
}`;
class Card {
  constructor() { this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d', { willReadFrequently: true }); this.w = this.h = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: CV, fragmentShader: CF, transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: null }, px: { value: new THREE.Vector2() }, tint: { value: new THREE.Color(1, 1, 1) }, rim: { value: new THREE.Color(1, 1, 1) }, rdir: { value: new THREE.Vector2() }, ow: { value: 6 }, nd: { value: 0 }, fade: { value: 1 }, ink: { value: new THREE.Color(INK) }, shade: { value: .3 }, gray: { value: 0 }, real: { value: 0 } } });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.mesh.layers.set(LAY.card); this.mesh.frustumCulled = false;
    this.sh = new THREE.Mesh(this.mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); this.sh.castShadow = true; this.sh.layers.set(LAY.card);
    this.sh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .5, side: THREE.DoubleSide });
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: glowT, color: '#1a0818', transparent: true, depthWrite: false, opacity: .55 })); this.blob.rotation.x = -Math.PI / 2; this.blob.layers.set(LAY.fx); this.blob.renderOrder = 1; }
  size(w, h) { w = Math.max(64, Math.ceil(w / 64) * 64); h = Math.max(64, Math.ceil(h / 64) * 64); if (w !== this.w || h !== this.h) { this.cv.width = this.w = w; this.cv.height = this.h = h; this.tx?.dispose(); this.tx = new THREE.CanvasTexture(this.cv); this.tx.generateMipmaps = false; this.tx.minFilter = THREE.LinearFilter; this.tx.premultiplyAlpha = true; this.tx.colorSpace = THREE.SRGBColorSpace; this.mat.uniforms.map.value = this.tx; this.sh.customDepthMaterial.map = this.tx; this.sh.customDepthMaterial.needsUpdate = true; } }
}

// ------------------------------------------------ post: ink, focus blur, grade
const QV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`;
const PF = `uniform sampler2D tC, tN; uniform vec2 px; uniform float inkW, focus, blur, sat, con, vig, flash, fade, tm, far; uniform vec3 inkC, tint, flashC; uniform vec2 whip; varying vec2 vUv;
uniform float real, expo, ao, inkA; uniform vec2 pj; ${FILM}
// contact shade: how much of the half-metre around this point is filled with something
float crowd(vec2 uv, vec4 n){ vec3 N = normalize(n.rgb), P = vec3((uv*2.-1.)*pj*n.a, -n.a); float s = 0., j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), R = min(.55/(n.a*pj.y*2.), .12);
 for(int i=0;i<40;i++){ float r = (float(i)+j)/40., g = (float(i)+j)*2.39996; vec2 u = uv + vec2(cos(g)*pj.y/pj.x, sin(g))*R*(r*r*.9+.02*r+.004); float z = texture2D(tN,u).a; if(z>900.) continue; vec3 d = vec3((u*2.-1.)*pj*z, -z) - P; float q = dot(d,d); s += max(0., dot(d,N) - .012 - .002*n.a)/(q+.012) * smoothstep(.5,.05,q); }
 return clamp(s*.0205, 0., .85); }
float edge(vec2 uv, vec4 c){ float e = 0.; if(dot(c.rgb,c.rgb)<.01) return 0.;
 for(int i=0;i<8;i++){ float g = float(i)*.7854; vec4 s = texture2D(tN, uv + vec2(cos(g),sin(g))*px*inkW); float card = step(dot(s.rgb,s.rgb),.01); float dd = (s.a-c.a)/c.a; float de = smoothstep(.035,.07,dd); float ne = smoothstep(.35,.6,1.-dot(normalize(s.rgb+1e-4), normalize(c.rgb+1e-4))) * step(abs(dd),.03); float hush = step(dot(s.rgb,s.rgb),.5)*step(dot(c.rgb,c.rgb),.5)*(1.-card); e += max(de, ne)*(1.-card*step(s.a,c.a))*(1.-hush); }
 e = max(0., e - 1.) * 1.45; // one odd pixel is a speck, not an edge
 return clamp(e*.36,0.,1.) * (1.-smoothstep(far*.5, far, c.a)); }
vec3 col(vec2 uv){ return texture2D(tC, uv).rgb; }
void main(){ vec4 n = texture2D(tN, vUv); vec3 c;
 float coc = blur * clamp(abs(n.a-focus)/n.a - .06, 0., 1.);
 if(length(whip)>.001){ c = vec3(0.); for(int i=0;i<14;i++) c += col(vUv + whip*(float(i)/13.-.5)); c/=14.; }
 else if(coc>.8){ c = col(vUv); float w=1.; for(int i=0;i<22;i++){ float a = float(i)*2.39996, r = sqrt((float(i)+.5)/22.)*coc; vec2 u = vUv + vec2(cos(a),sin(a))*r*px; float d = texture2D(tN,u).a; float k = d>focus*1.06 || n.a<focus ? 1. : 0.; vec3 s = col(u); c += s*k; w += k; } c/=w; }
 else c = col(vUv);
 if(real>.5){ bool card = dot(n.rgb,n.rgb)<.01; if(n.a<900. && !card && dot(n.rgb,n.rgb)>.8) c *= 1.-ao*crowd(vUv,n)*(1.-smoothstep(.8,2.,max(c.r,max(c.g,c.b)))); c = film(c*expo); }
 float e = (dot(n.rgb,n.rgb)>.01 && dot(n.rgb,n.rgb)<.8 ? 1. : inkA)*edge(vUv, n)*(1.-clamp(coc*.12,0.,.85)); if(length(whip)>.001) e=0.; c = mix(c, inkC*c*.35+inkC*.6, e);
 c *= tint; float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat); c = pow(max(c,0.), vec3(con));
 vec2 q = vUv-.5; c *= 1. - vig*smoothstep(.32,.86,length(q*vec2(.82,1.)));
 c = mix(c, flashC, flash); c *= fade; gl_FragColor = vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb += (fract(sin(dot(vUv*991.+tm, vec2(12.98,78.23)))*43758.5)-.5)*.014;
}`;

/** Counts the parts of a set, so each gets its own random look. It restarts with every set: a set must look the same whichever worker builds it, and in any order. */
export const SEED = { n: 0 };
/** How the place lights a person on the new rig: set from the grade before each frame (0 = toon world). */
export const LIT = { uReal: { value: 0 }, uGain: { value: .5 }, uAmb: { value: new THREE.Color(1, 1, 1) }, uSunW: { value: new THREE.Vector3(0, 1, 0) } };
export const FILM_GLSL = FILM;

export class Film {
  constructor(o) { this.o = o; this.cast = o.cast; this.shots = o.shots; this.T = o.timing; this.sc = o.scale || 1;
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setSize(W * this.sc, H * this.sc, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.autoClear = false; r.info.autoReset = true;
    const w = W * this.sc, h = H * this.sc; this.rtC = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }); this.rtN = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.cam = new THREE.PerspectiveCamera(40, W / H, .05, 200); this.cam.layers.enableAll();
    this.nm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `attribute float quiet; varying float vQ; varying vec3 vN; varying float vD; void main(){ vQ = quiet; vec4 p = vec4(position,1.); vec3 n = normal;\n#ifdef USE_INSTANCING\n p = instanceMatrix*p; n = mat3(instanceMatrix)*n;\n#endif\n vec4 m = modelViewMatrix*p; vD=-m.z; vN = normalMatrix*n; gl_Position = projectionMatrix*m; }`, fragmentShader: `varying float vQ; varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing){ if(abs(n.z)<.3) discard; n=-n; } gl_FragColor = vec4(vQ > .5 ? n*.5 : vQ < -.5 ? n*.75 : n, vD); }` }); this.nm.defaultAttributeValues = { ...this.nm.defaultAttributeValues, quiet: [0] }; // quiet surfaces write a half-length normal: no ink between two quiet points (creases in bare skin). -1 marks a person's clothes and hair
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: PF, depthTest: false, depthWrite: false, uniforms: { tC: { value: this.rtC.texture }, tN: { value: this.rtN.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, inkW: { value: 2.3 * this.sc }, focus: { value: 5 }, blur: { value: 0 }, sat: { value: 1.12 }, con: { value: 1.06 }, vig: { value: .5 }, flash: { value: 0 }, fade: { value: 1 }, tm: { value: 0 }, far: { value: 60 }, inkC: { value: new THREE.Color(INK) }, tint: { value: new THREE.Color(1, 1, 1) }, flashC: { value: new THREE.Color(1, 1, 1) }, whip: { value: new THREE.Vector2() }, real: { value: 0 }, expo: { value: 1 }, ao: { value: 0 }, inkA: { value: 1 }, pj: { value: new THREE.Vector2(1, 1) } } })); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.pool = []; this.sets = {}; this.buildVoice();
  }
  buildVoice() { const { words, env, frames } = this.T, ph = []; for (const w of words) for (const [p, a, b] of w.p) ph.push([PHONE[p] || 'EH', a * FPS, b * FPS]); this.N = frames; const K = ['open', 'wide', 'round', 'teeth', 'tongue', 'press'];
    const raw = Array.from({ length: frames }, () => ({ ...VIS.rest })); for (const [v, a, b] of ph) for (let f = Math.max(0, Math.round(a - 1)); f <= Math.min(frames - 1, Math.max(Math.round(b - 1), Math.round(a - 1))); f++) raw[f] = VIS[v];
    this.mo = raw.map((_, f) => { const o = {}; for (const k of K) { const g = i => raw[clamp(i, 0, frames - 1)][k]; o[k] = raw[f].press ? g(f) : g(f - 1) * .22 + g(f) * .56 + g(f + 1) * .22; } const e = env[Math.min(f, env.length - 1)] ** .6; o.open *= .45 + .75 * e; return o; }); this.env = env; }
  mouth(f) { return this.mo[clamp(Math.round(f), 0, this.N - 1)]; }
  loud(f) { return this.env[clamp(Math.round(f), 0, this.N - 1)]; }
  shot(f) { return this.shots.find(s => f >= s.a && f < s.b) || this.shots.at(-1); }
  set(name) { if (!this.sets[name]) { SEED.n = 0; const scene = new THREE.Scene(); const s = this.o.sets[name](scene, this) || {}; s.scene = scene; this.sets[name] = s; } return this.sets[name]; }
  /** Draw frame f. */
  render(f) {
    const S = this.shot(f), lf = f - S.a, n = S.b - S.a, t = lf / n, set = this.set(S.set), ctx = { f, lf, n, t, set, film: this, loud: this.loud(f) };
    const C = S.cam(ctx), cam = this.cam; const kick = C.kick || 0; cam.fov = C.fov || 38; cam.position.set(...C.p); cam.position.y += Math.sin(f * .05) * .006 + kick * .05 * Math.sin(lf * 2.6); cam.position.x += Math.sin(f * .037) * .008 + kick * .03 * Math.cos(lf * 3.1); cam.up.set(0, 1, 0); cam.lookAt(...C.l); cam.rotateZ((C.roll || 0) + kick * .012 * Math.sin(lf * 2.2)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    ctx.cam = cam; set.update?.(ctx); S.world?.(ctx);
    const G = { ...set.grade, ...S.grade, ...(S.gradeAt?.(ctx) || {}) }, U = this.q.material.uniforms;
    const actors = (S.actors?.(ctx) || []).filter(Boolean); this.place(actors, ctx, set.scene, G);
    set.scene.fog = set.fog || null; const r = this.r; cam.layers.enableAll(); LIT.uReal.value = G.real ? G.expo ?? 1 : 0; LIT.uGain.value = G.pgain ?? .5; LIT.uAmb.value.set(G.pamb || '#c4bcc0'); if (set.sunDir) LIT.uSunW.value.copy(set.sunDir).normalize();
    r.setRenderTarget(this.rtC); r.setClearColor(G.bg || '#101018', 1); r.clear(); r.render(set.scene, cam);
    // normals + depth for ink, focus and contact shade (without the photographed sky, which would paint over the depths)
    const bgk = set.scene.background; set.scene.background = null; r.setRenderTarget(this.rtN); r.setClearColor(0, 1000); r.clear(); r.shadowMap.enabled = false; set.scene.overrideMaterial = this.nm; cam.layers.set(LAY.world); r.render(set.scene, cam); set.scene.overrideMaterial = null; cam.layers.set(LAY.card); for (const c of this.used) { c.mat.uniforms.nd.value = c.noND ? 0 : 1; c.mat.blending = THREE.NoBlending; c.mesh.visible = !c.noND; c.sh.visible = false; } r.render(set.scene, cam); for (const c of this.used) { c.mat.uniforms.nd.value = 0; c.mesh.visible = true; c.mat.blending = THREE.NormalBlending; c.sh.visible = true; } r.shadowMap.enabled = true; set.scene.background = bgk;
    U.focus.value = C.focus || cam.position.distanceTo(new THREE.Vector3(...C.l)); U.blur.value = (C.blur ?? 9) * this.sc; U.sat.value = G.sat ?? 1.14; U.con.value = G.con ?? 1.06; U.vig.value = G.vig ?? .42; U.flash.value = C.flash || 0; U.flashC.value.set(C.flashC || '#fff'); U.fade.value = C.fade ?? 1; U.tm.value = f % 17; U.far.value = G.far || 60; U.tint.value.set(G.tint || '#ffffff'); U.whip.value.set(...(C.whip || [0, 0]));
    U.real.value = G.real || 0; U.expo.value = G.expo ?? 1; U.ao.value = G.ao ?? 1; U.inkA.value = G.ink ?? (G.real ? 0 : 1); const ty = Math.tan(cam.fov * Math.PI / 360); U.pj.value.set(ty * W / H, ty);
    r.setRenderTarget(null); r.render(this.qs, this.qc); for (const c of this.used) set.scene.remove(c.mesh, c.sh, c.blob);
    return S;
  }
  place(actors, ctx, scene, G) {
    this.used = []; const { cam, f } = ctx, v = new THREE.Vector3(), sc = this.sc;
    actors.forEach((A, i) => {
      const c = this.pool[i] || (this.pool[i] = new Card()); const spec = A.who ? this.cast[A.who] : null, u = A.who ? spec.m * (A.scale || 1) / 1000 : (A.u || .001), [x, y, z] = A.at;
      const box = A.box || [-440, -1260, 440, 66]; v.set(x, y + .8 * u * 500, z).applyMatrix4(cam.matrixWorldInverse); const d = -v.z; if (d < .15) return;
      const ppu = H * sc / 2 / Math.tan(cam.fov * Math.PI / 360) / d * u, yaw = A.yaw ?? Math.atan2(cam.position.x - x, cam.position.z - z);
      // visible part of the drawing, in drawing units
      const p0 = v.set(x, y, z).project(cam), sx = (p0.x * .5 + .5) * W * sc, sy = (.5 - p0.y * .5) * H * sc, mg = .16, fl = A.flip ? -1 : 1; let x0 = (-mg * W * sc - sx) / ppu, x1 = (W * sc * (1 + mg) - sx) / ppu, y0 = (-mg * .6 * H * sc - sy) / ppu, y1 = (H * sc * (1 + mg * .6) - sy) / ppu;
      if (A.yaw !== undefined || A.rz) { x0 = box[0]; x1 = box[2]; y0 = box[1]; y1 = box[3]; } x0 = Math.max(box[0], x0); x1 = Math.min(box[2], x1); y0 = Math.max(box[1], y0); y1 = Math.min(box[3], y1); if (x1 - x0 < 4 || y1 - y0 < 4) return;
      const k = Math.min(ppu * 1.06, 2300 / (x1 - x0), 2600 / (y1 - y0)); c.size((x1 - x0) * k, (y1 - y0) * k); const g = c.g; x1 = x0 + c.w / k; y1 = y0 + c.h / k; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.w, c.h); g.setTransform(k * fl, 0, 0, k, (fl > 0 ? -x0 : -x0) * k, -y0 * k);
      if (A.who) { const P = A.pose || {}, sd = (A.seed ?? i) * 7.3, ph = (f + sd * 13) % (86 + sd % 31), bl = A.noBlink ? 1 : ph < 6 ? [.5, .06, 0, .1, .55, .9][ph | 0] : 1, sp = P.talk ? this.mouth(f) : null, ld = P.talk ? this.loud(f) : 0;
        drawChar(g, spec, { ...P, lid: (P.lid ?? 1) * bl, breath: Math.sin(f * .085 + sd), sway: (P.sway || 0) + Math.sin(f * .07 + sd) * .05, tilt: (P.tilt || 0) + Math.sin(f * .045 + sd) * .014 + (P.talk ? (ld - .5) * .045 * Math.sin(f * .21 + sd) : 0), headY: (P.headY || 0) - (P.talk ? ld * 5 : 0), lean: (P.lean || 0) + Math.sin(f * .038 + sd * 2) * .007, mouth: sp || P.mouth, look: [(P.look?.[0] || 0) * fl, P.look?.[1] || 0], turn: (P.turn || 0) * fl }, f);
      } else A.draw(g, ctx);
      c.tx.needsUpdate = true; const m = c.mesh, w = (x1 - x0) * u, h = (y1 - y0) * u; for (const q of [m, c.sh]) { q.position.set(x, y, z); q.rotation.set(0, yaw, A.rz || 0, 'YXZ'); q.scale.set(w, h, 1); q.translateX((x0 + x1) / 2 * u); q.translateY(-(y0 + y1) / 2 * u); }
      const U = c.mat.uniforms; U.px.value.set(1 / c.w, 1 / c.h); U.ow.value = Math.max(1.1 * sc, (A.ow ?? 4.2) * k); if (A.ow === 0) U.ow.value = 0; U.tint.value.set(A.tint || G.ctint || '#ffffff'); U.rim.value.set(A.rim || G.rim || '#fff2d0'); const a = (G.rimA ?? 130) * Math.PI / 180; U.rdir.value.set(Math.cos(a), Math.sin(a)); U.fade.value = A.fade ?? 1; U.gray.value = A.gray || 0; U.real.value = G.real ? G.expo ?? 1 : 0; U.shade.value = A.who ? (G.shade ?? .34) : 0; if (!A.who && !A.rim) U.rim.value.set('#000'); c.noND = A.noND || (A.fade ?? 1) < .5; m.renderOrder = 2 + (100 - d) * .01; if (A.order) m.renderOrder += A.order;
      scene.add(m); if (!A.noShadow) scene.add(c.sh); if (A.who && !A.noBlob) { c.blob.position.set(x, (A.floor ?? y) + .012, z); const r = spec.m * .24 * (A.scale || 1) * (1 - clamp((y - (A.floor ?? y)) * .7, 0, .6)); c.blob.scale.set(r * 1.3, r * .8, 1); scene.add(c.blob); } this.used.push(c);
    });
  }
}
/** Word lookup: W('tree', 2) = frame where the 2nd "tree" starts. */
export const wordAt = T => (w, n = 1, end = 0) => { let k = 0; for (const x of T.words) if (x.w === w && ++k === n) return Math.round((end ? x.e : x.s) * FPS); throw new Error('no word ' + w + ' ' + n); };
