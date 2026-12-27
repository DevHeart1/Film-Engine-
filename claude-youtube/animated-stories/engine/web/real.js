// Realistic places for the cartoon cast: scanned surfaces, light taken from a photographed sky, rocks, plants, water.
// How and why: .claude/skills/animated-stories-by-peace-obasi/references/realistic-environments.md
// The method is learned from github.com/gokayfem/working-history (MIT, (c) 2026 Gokay Aydogan), rewritten for this engine.
import { THREE, LAY, SEED, add, group, rnd, lerp, clamp, glow } from './engine.js';
import { RGBELoader } from './vendor/RGBELoader.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

// ------------------------------------------------ files
const S = {}, clock = { value: 0 };
const NOISE = `float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
/** Call once at the top of story.js:  await load('red_brick', 'kloofendal_48d_partly_cloudy_puresky')  */
export async function load(...ids) {
  const list = await (await fetch('/engine/web/scans.json')).json(), T = new THREE.TextureLoader(), H = new RGBELoader();
  await Promise.all(ids.filter(i => !S[i]).map(async i => {
    const s = list[i]; if (!s) throw new Error(`no scan "${i}": python3 engine/tools/scans.py add ${i}`);
    const at = f => (s.sky ? H : T).loadAsync('/engine/web/scans/' + f).catch(() => { throw new Error(`missing ${f}: run python3 engine/tools/scans.py`); });
    if (s.sky) { const t = await at(i + '.hdr'); t.mapping = THREE.EquirectangularReflectionMapping; S[i] = { sky: t, ...readSky(t) }; return; }
    const o = S[i] = { metres: s.metres }; await Promise.all(Object.keys(s.files).map(async f => { const t = await at(f), k = f.match(/_(col|nor|arm)\.jpg$/)[1]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'col') t.colorSpace = THREE.SRGBColorSpace; o[k] = t; }));
  }));
}
/** Where the sun is in a sky photo, its colour, the haze colour at the horizon, and how bright the photo is on average. */
function readSky(t) {
  const { data, width: w, height: h } = t.image, F = THREE.DataUtils.fromHalfFloat, px = (x, y) => { const i = (y * w + x) * 4; return [F(data[i]), F(data[i + 1]), F(data[i + 2])]; };
  let best = -1, bx = 0, by = 0, sum = 0, n = 0; const hz = [0, 0, 0]; let hn = 0;
  for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const c = px(x, y), l = (c[0] + c[1] + c[2]) / 3; sum += c.reduce((a, v) => a + Math.min(v, 3), 0) / 3; n++; if (y < h * .5 && l > best) { best = l; bx = x; by = y; } if (y > h * .455 && y < h * .495) { for (let k = 0; k < 3; k++) hz[k] += Math.min(c[k], 4); hn++; } }
  const k = .36 / (sum / n), dir = (x, y) => { const e = (.5 - (y + .5) / h) * Math.PI, a = ((x + .5) / w - .5) * 2 * Math.PI; return new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); };
  const cap = 14 / k, H = THREE.DataUtils.toHalfFloat; for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) if (F(data[i + c]) > cap) data[i + c] = H(cap); t.needsUpdate = true; // the sun is a real light below; left in the photo it would sparkle and count twice
  return { k, sunDir: dir(bx, by), peak: best * k, horizon: new THREE.Color(...hz.map(v => v / hn * k)) };
}

// ------------------------------------------------ surfaces
/** A scanned surface at life size. tint: colour to multiply by. size: metres the photo covers (default: as photographed).
 *  vary: big soft patches that hide the repeat. grime: dirt creeping up from the ground, in metres. wet: puddles and damp, 0-1.
 *  grain, for wood: 'long' if the photo's grain runs sideways, 'longv' if it runs up; it then always follows the length of the piece. */
export function scan(id, { tint = '#fff', size, bump = 1, rough = 1, metal, vary = .5, grime = 0, floor = 0, wet = 0, grain = '' } = {}) {
  const s = S[id]; if (!s) throw new Error(`load('${id}') first`);
  const m = new THREE.MeshStandardMaterial({ map: s.col, normalMap: s.nor, roughnessMap: s.arm, metalnessMap: metal === undefined ? s.arm : null, aoMap: s.arm, color: tint, roughness: rough, metalness: metal ?? 1, vertexColors: true }); m.normalScale.setScalar(bump); m.aoMapIntensity = .8;
  m.userData = { metres: size || s.metres, grain };
  return patch(m, { vary, grime, floor, wet });
}
/** Painted, glazed or plain things that still need real light: no scan, but the same light and dirt. */
export const plain = (col, { rough = .6, metal = 0, em, emi = 1, vary = .25, side, ...o } = {}) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, side: side ?? THREE.FrontSide, ...o }); if (em) { m.emissive = new THREE.Color(em); m.emissiveIntensity = emi; } return patch(m, { vary, grime: 0, floor: 0, wet: 0 }); };
function patch(m, o) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uA = { value: new THREE.Vector4(o.vary, o.grime, o.floor, o.wet) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix*q;\n#endif\n vWP = (modelMatrix*q).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform vec4 uA; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float big = n3(vWP*.7)*.6 + n3(vWP*2.3+9.)*.4; diffuseColor.rgb *= mix(1., .55 + .9*big, uA.x);
        if(uA.y>0.){ float g = 1.-smoothstep(0., uA.y*(.35+1.1*big), vWP.y-uA.z); diffuseColor.rgb *= mix(vec3(1.), vec3(.42,.38,.31), g*.8); }
        float damp = uA.w>0. ? smoothstep(.62-.32*uA.w, .74-.26*uA.w, n3(vWP*vec3(1.1,1.,1.7)+4.)*.72+n3(vWP*5.)*.28) : 0.; diffuseColor.rgb *= 1.-.5*damp;`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));\n#endif')
      .replace('#include <opaque_fragment>', 'outgoingLight -= reflectedLight.indirectSpecular*.8*smoothstep(.3,.75,roughnessFactor); // rough things shade their own glints\n#include <opaque_fragment>')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .09, damp);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(mix(normal, nonPerturbedNormal, damp*.72));');
  };
  m.customProgramCacheKey = () => 'real'; return m;
}
/** Life-size texture coordinates: each face takes the photo straight on, in metres, from its own random spot. */
export function uvs(geo, metres = 2, seed = 0, grain = '') {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ou = rnd(seed * 3.1 + 1), ov = rnd(seed * 5.7 + 2), l = .82 + .36 * rnd(seed * 7.3 + 3);
  g.computeBoundingBox(); const d = g.boundingBox.getSize(new THREE.Vector3()).toArray(), P = [];
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const N = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], ax = N[1] > Math.max(N[0], N[2]) ? 1 : N[0] > N[2] ? 0 : 2;
    let U = ax === 0 ? 2 : 0, V = ax === 1 ? 2 : 1; if (grain && (d[U] >= d[V]) !== (grain === 'long')) [U, V] = [V, U];
    for (let k = 0; k < 3; k++) { P[0] = p.getX(i + k); P[1] = p.getY(i + k); P[2] = p.getZ(i + k); uv[(i + k) * 2] = P[U] / metres + ou; uv[(i + k) * 2 + 1] = P[V] / metres + ov; }
  }
  col.fill(l); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
/** Any geometry in a scanned surface. */
export const solid = (p, geo, mat, x = 0, y = 0, z = 0, o = {}) => add(p, uvs(geo, mat.userData.metres, o.seed ?? ++SEED.n, o.grain ?? mat.userData.grain), mat, x, y, z, o);
/** A box whose edges are worn round, so they catch the light. b: radius of the edge in metres. */
export const block = (p, w, h, d, mat, x, y, z, o = {}) => solid(p, new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(o.b ?? .02, w / 3, h / 3, d / 3)), mat, x, y, z, o);
/** Turned things: barrels, buckets, columns, pots. prof: [[radius, height], ...] from the bottom up. */
export const turned = (p, prof, mat, x, y, z, o = {}) => { const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-4), h)), o.n || 40), m = mat.userData.metres || 2, u = g.attributes.uv, q = g.attributes.position, R = Math.max(...prof.map(k => k[0])), off = rnd(++SEED.n); for (let i = 0; i < u.count; i++) { const A = u.getX(i) * Math.round(6.283 * R / m || 1), B = q.getY(i) / m + off; mat.userData.grain === 'long' ? u.setXY(i, B, A) : u.setXY(i, A, B); } g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); return add(p, g, mat, x, y, z, o); };
/** A lumpy stone. */
const noise3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), h = (a, b, c) => rnd((i + a) * 1.7 + (j + b) * 57.3 + (k + c) * 113.9); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w); };
export function rockGeo(r = .5, s = 0, squash = [1, .7, .85]) {
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, v = new THREE.Vector3(), nm = new Map();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .62 + .62 * noise3(v.x * 1.3 + s * 9, v.y * 1.3, v.z * 1.3) + .2 * noise3(v.x * 3.6, v.y * 3.6 + s * 5, v.z * 3.6); v.multiplyScalar(k * r); p.setXYZ(i, v.x * squash[0], v.y * squash[1], v.z * squash[2]); }
  g.computeVertexNormals(); const n = g.attributes.normal, key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; for (let i = 0; i < p.count; i++) { const k = key(i), a = nm.get(k) || new THREE.Vector3(); a.x += n.getX(i); a.y += n.getY(i); a.z += n.getZ(i); nm.set(k, a); } for (let i = 0; i < p.count; i++) { v.copy(nm.get(key(i))).normalize().multiplyScalar(.75); n.setXYZ(i, v.x + n.getX(i) * .25, v.y + n.getY(i) * .25, v.z + n.getZ(i) * .25); } return g;
}
export const rock = (p, r, mat, x, y, z, o = {}) => solid(p, rockGeo(r, o.shape ?? ++SEED.n % 9, o.squash), mat, x, y, z, o);

// ------------------------------------------------ growing things: many copies of a few blades or leaves
const swayed = (m, amt) => { const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh); sh.uniforms.uT = clock; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n { vec3 w = instanceMatrix[3].xyz; float k = max(position.y,0.); transformed.x += ${amt.toFixed(3)}*k*(sin(uT*1.7+w.x*1.3+w.z)+.5*sin(uT*4.1+w.x*5.)); }\n#endif`); }; m.customProgramCacheKey = () => 'sway' + amt; return m; };
const spread = (p, geo, mat, list, o = {}) => { const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(); list.forEach(([x, y, z, k = 1, r = [0, 0, 0], l = 1], i) => { m.setMatrixAt(i, M.compose(v.set(x, y, z), q.setFromEuler(e.set(...r)), s.setScalar(k))); m.setColorAt(i, c.setScalar(l)); }); m.castShadow = o.cast ?? true; m.receiveShadow = true; m.frustumCulled = false; p.add(m); return m; };
/** Tufts of grass at the given spots [[x, y, z, size], ...]. */
export function grass(p, spots, { cols = ['#26330f', '#7f9440'], blades = 26, h = .3, sway = .1 } = {}) {
  const pos = [], nor = [], col = [], A = new THREE.Color(cols[0]), B = new THREE.Color(cols[1]), c = new THREE.Color();
  for (let i = 0; i < blades; i++) { const a = rnd(i) * 6.283, r = rnd(i + 40) * .12, x = Math.cos(a * 3) * r, z = Math.sin(a * 3) * r, l = h * (.45 + .75 * rnd(i + 80)), lean = l * (.2 + .6 * rnd(i + 120)), w = .006 + .005 * rnd(i + 160), dx = Math.cos(a), dz = Math.sin(a), at = (t, s) => [x + dx * lean * t * t - dz * w * s * (1 - t * .9), l * t * (1 - .15 * t), z + dz * lean * t * t + dx * w * s * (1 - t * .9)]; const T = [0, .4, .75, 1]; for (let k = 0; k < 3; k++) for (const [t, s] of [[T[k], -1], [T[k], 1], [T[k + 1], 1], [T[k], -1], [T[k + 1], 1], [T[k + 1], -1]]) { pos.push(...at(t, s)); nor.push(dx * .35, .9, dz * .35); c.copy(A).lerp(B, t * (.6 + .4 * rnd(i + 200))); col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return spread(p, g, swayed(plain('#fff', { rough: .75, side: THREE.DoubleSide, vertexColors: true }), sway), spots.map(([x, y, z, k = 1], i) => [x, y, z, k * (.7 + .6 * rnd(i + 9)), [0, rnd(i) * 6.283, 0], .75 + .5 * rnd(i + 5)]));
}
/** Leaf outlines as triangles [x, y, z, brightness]: right half first, mirrored; folded along the middle and drooping at the tip. */
const LEAF = Object.fromEntries(Object.entries({ oval: [[0, -.5], [.17, -.30], [.27, -.05], [.22, .24], [0, .62]], ivy: [[0, -.30], [.24, -.44], [.30, -.16], [.50, .02], [.27, .14], [0, .62]] }).map(([k, o]) => { const F = [], p = (x, y, l) => [x, y, .34 * Math.abs(x) - .22 * (y + .1) ** 2, l]; for (const s of [1, -1]) for (let i = 0; i < o.length - 1; i++) { const a = o[i], b = o[i + 1], m = k === 'ivy' ? [0, -.12] : [0, lerp(a[1], b[1], .5)]; const t = k === 'ivy' ? [p(m[0], m[1], 1.22), p(a[0] * s, a[1], .82), p(b[0] * s, b[1], .86)] : null; if (t) F.push(...(s > 0 ? t : [t[0], t[2], t[1]])); else { const A = p(0, a[1], 1.2), B = p(0, b[1], 1.1), C = p(a[0] * s, a[1], .82), D = p(b[0] * s, b[1], .86); F.push(...(s > 0 ? [A, C, D, A, D, B] : [A, D, C, A, B, D])); } } return [k, F]; }));
/** Leaves at [[x, y, z, nx, ny, nz], ...]; n is the way out of the bush, which is what makes a crown look soft and round. */
export function leaves(p, at, { cols = ['#1d2f10', '#5f7d2c'], size = .09, sway = .06, shape = 'oval' } = {}) {
  const A = new THREE.Color(cols[0]), B = new THREE.Color(cols[1]), c = new THREE.Color(), pos = [], nor = [], col = [], v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), e = new THREE.Vector3(), F = LEAF[shape];
  at.forEach(([x, y, z, nx, ny, nz, dim = 1], i) => { n.set(nx, ny, nz).normalize(); e.set(nx + (rnd(i) - .5) * 1.7, ny + (rnd(i + .3) - .5) * 1.7, nz + (rnd(i + .6) - .5) * 1.7).normalize(); q.setFromUnitVectors(up, e); const s = size * (.6 + .9 * rnd(i + .9)), a = (shape === 'ivy' ? Math.PI + (rnd(i * 1.7) - .5) * 1.8 : rnd(i * 1.7) * 6.283), ca = Math.cos(a), sa = Math.sin(a), curl = .5 + rnd(i * 3.1); c.copy(A).lerp(B, clamp((.25 + .75 * rnd(i * 2.3)) * dim)); for (const [fx, fy, fz, l] of F) { v.set((fx * ca - fy * sa) * s, (fx * sa + fy * ca) * s, fz * s * curl).applyQuaternion(q); pos.push(x + v.x, y + v.y, z + v.z); const k = -fx * .9; nor.push(n.x * .8 + e.x * .3 + k * ca * .3, n.y * .8 + e.y * .3 + k * sa * .3, n.z * .8 + e.z * .3); col.push(c.r * l, c.g * l, c.b * l); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return add(p, g, plain('#fff', { rough: .62, side: THREE.DoubleSide, vertexColors: true }), 0, 0, 0);
}
/** A broad-leaved tree: trunk, limbs, and a crown of leaf clumps. */
export function tree(p, x, y, z, h, bark, o = {}) {
  const g = group(p, x, y, z), sd = o.seed ?? ++SEED.n, clumps = [], limb = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), m = solid(g, new THREE.CylinderGeometry(r1, r0, d.length(), 9), bark, 0, 0, 0); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const top = new THREE.Vector3((rnd(sd) - .5) * h * .1, h * .46, 0); limb(new THREE.Vector3(), top, h * .035, h * .022);
  for (let i = 0; i < (o.limbs || 9); i++) { const a = i * 2.4 + sd, r = h * (.12 + .17 * rnd(i + sd)), e = new THREE.Vector3(Math.cos(a) * r, h * (.55 + .36 * rnd(i * 3 + sd)), Math.sin(a) * r); limb(top.clone().multiplyScalar(.75 + .25 * rnd(i)), e, h * .013, h * .004); clumps.push([e, h * (.13 + .07 * rnd(i + 8))]); }
  const at = [], n = o.leaves || 620, mid = new THREE.Vector3(0, h * .7, 0), v = new THREE.Vector3(); clumps.forEach(([c, r], i) => { for (let k = 0; k < n; k++) { const u = rnd(i * 977 + k) * 2 - 1, a = rnd(i * 377 + k * 1.7) * 6.283, q = Math.sqrt(1 - u * u), R = r * (.55 + .5 * rnd(k * 2.9 + i)); v.set(q * Math.cos(a) * R, u * R * .75, q * Math.sin(a) * R).add(c); at.push([v.x, v.y, v.z, v.x - mid.x, v.y - mid.y + h * .08, v.z - mid.z, .45 + .75 * clamp((v.y - h * .5) / (h * .45))]); } });
  leaves(g, at, { size: h * .017, ...o }); return g;
}
/** Ivy on a wall facing +z: grows from the bottom of the box [x0, y0, x1, y1] at depth z, thinning out upwards. */
export const ivy = (p, [x0, y0, x1, y1], z, n = 1400, o = {}) => { const at = []; for (let i = 0; at.length < n && i < n * 9; i++) { const u = rnd(i * 1.3), v = rnd(i * 2.1 + 5), edge = noise3(u * 5, v * 4, 3) * 1.1 + .28 - v * .85 - Math.abs(u - .5) * .5; if (edge < .05) continue; at.push([lerp(x0, x1, u), lerp(y0, y1, v), z + .02 + .09 * rnd(i + 7), (rnd(i + 1) - .5) * .7, .5, 1.1, .4 + .8 * rnd(i + 3)]); } return leaves(p, at, { size: .062, shape: 'ivy', ...o }); };

// ------------------------------------------------ water
/** Still or running water that mirrors what stands over it. flow: metres a second along x and z. chop: height of the ripples. */
export function water(p, w, d, x, y, z, { col = '#16241f', flow = [.1, .04], chop = 1, mirror = 1 } = {}) {
  const rt = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType, samples: 2 }), vc = new THREE.PerspectiveCamera(), U = { uT: clock, uF: { value: new THREE.Vector3(...flow, chop) }, uR: { value: rt.texture }, uV: { value: new THREE.Matrix4() }, uM: { value: mirror } };
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: .07, metalness: 0 });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec4 vR; uniform mat4 uV;').replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix*vec4(transformed,1.)).xyz; vR = uV*vec4(vWP,1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec4 vR; uniform float uT, uM; uniform vec3 uF; uniform sampler2D uR; vec3 wn; ${NOISE}
      float wv(vec2 q){ q += .12*vec2(n3(vec3(q*1.7,uT*.2)), n3(vec3(q*1.7+7.,uT*.2))); vec2 a = q - uF.xy*uT; float s = 0.; s += n3(vec3(a*mat2(.94,.34,-.34,.94)*vec2(1.6,3.1), uT*.4))*.55; s += n3(vec3(a*mat2(.86,-.5,.5,.86)*vec2(3.9,6.3)+3., uT*.7))*.28; s += n3(vec3((a-uF.xy*uT)*mat2(.98,.17,-.17,.98)*vec2(9.7,13.1), uT*1.1))*.12; return s; }`)
      .replace('#include <normal_fragment_maps>', 'float ee = .02, w0 = wv(vWP.xz); wn = normalize(vec3(-(wv(vWP.xz+vec2(ee,0.))-w0)/ee*.05*uF.z, 1., -(wv(vWP.xz+vec2(0.,ee))-w0)/ee*.05*uF.z)); normal = normalize((viewMatrix*vec4(wn,0.)).xyz);')
      .replace('#include <opaque_fragment>', `if(uM>0.){ vec3 V = normalize(cameraPosition-vWP); outgoingLight -= reflectedLight.indirectSpecular*uM; float fr = .07+.93*pow(1.-max(dot(V,wn),0.),5.); vec2 u = vR.xy/vR.w*.5+.5 + wn.xz*vec2(.35,.55); vec3 r = texture2D(uR, clamp(u,.002,.998)).rgb; outgoingLight += min(r,vec3(3.))*fr*uM; }\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));\n#endif'); };
  m.customProgramCacheKey = () => 'water'; const me = add(p, new THREE.PlaneGeometry(w, d), m, x, y, z, { r: [-Math.PI / 2, 0, 0], cast: false });
  if (mirror) me.onBeforeRender = (r, scene, cam) => { // the same scene from under the surface, drawn once per frame
    if (scene.overrideMaterial || cam === vc || me.busy) return; me.busy = true; const h = me.getWorldPosition(new THREE.Vector3()).y, flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * h, 0), P = cam.position.clone().applyMatrix4(flip), D = cam.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); D.y *= -1; up.y *= -1;
    vc.position.copy(P); vc.up.copy(up); vc.lookAt(P.clone().add(D)); vc.layers.mask = cam.layers.mask; vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); U.uV.value.multiplyMatrices(vc.projectionMatrix, vc.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, h, 0)).applyMatrix4(vc.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = vc.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - .003; e[14] = c.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const T = r.getRenderTarget(), au = r.shadowMap.autoUpdate; me.visible = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(); r.render(scene, vc); r.setRenderTarget(T); r.shadowMap.autoUpdate = au; me.visible = true; me.busy = false; };
  return me;
}

// ------------------------------------------------ light
/** Light the whole set from a photographed sky, with a sun that casts shadows from where the sun is in the photo.
 *  turn: degrees to swing the sky (and sun) round. el: force the sun's height in degrees. sun, fill: how strong. haze: [starts, total] in metres; far hills should be about a third gone.
 *  Give back what it returns from the set:  return { ...daylight(...), update } */
export function daylight(scene, id, { turn = 0, el, sun = 3.4, fill = 1, sunCol, sky = 1, blur = .04, haze = [14, 120], span = 7, at = [0, 1, 0], map = 2048, soft = 3.5, expo = 1.15, ao = 1, show = true, ...grade } = {}) {
  const s = S[id]; if (!s) throw new Error(`load('${id}') first`); const a = turn * Math.PI / 180, D = s.sunDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a); if (el !== undefined) { const e = el * Math.PI / 180, f = Math.hypot(D.x, D.z) || 1; D.set(D.x / f * Math.cos(e), Math.sin(e), D.z / f * Math.cos(e)); }
  scene.environment = s.sky; scene.environmentIntensity = s.k * fill; scene.environmentRotation.set(0, a, 0); if (show) { scene.background = s.sky; scene.backgroundIntensity = s.k * sky; scene.backgroundRotation.set(0, a, 0); scene.backgroundBlurriness = blur; }
  const low = clamp(1 - Math.asin(D.y) / .6), L = new THREE.DirectionalLight(sunCol || new THREE.Color(1, lerp(.9, .62, low), lerp(.76, .3, low)), sun); L.position.set(...at).addScaledVector(D, 18); L.target.position.set(...at); L.castShadow = true; L.shadow.mapSize.set(map, map); Object.assign(L.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 40 }); L.shadow.bias = -.0004; L.shadow.normalBias = .02; L.shadow.radius = soft; scene.add(L, L.target);
  const hc = s.horizon.clone().multiplyScalar(sky), l = Math.max(hc.r, hc.g, hc.b); if (l > .8) hc.multiplyScalar(.8 / l); // a white horizon would turn haze into fog
  return { sunDir: D, light: L, fog: new THREE.Fog(hc, ...haze), grade: { real: 1, expo, ao, sat: 1.04, con: 1.03, vig: .3, shade: .22, rim: '#6b5c44', pamb: '#cdc8ca', ...grade } };
}
/** A room lit by its window: weak, even light from a photographed interior, one hard beam of sun, and whatever lamps you add.
 *  from: a point outside, on the line of the sun through the window; to: where the beam lands on the floor. */
export function indoors(scene, id, { from, to, sun = 9, fill = .5, sunCol = '#ffd9a0', turn = 0, span = 4, map = 2048, soft = 3, expo = 1.25, ao = 1.1, ...grade } = {}) {
  const s = S[id]; if (!s) throw new Error(`load('${id}') first`); scene.environment = s.sky; scene.environmentIntensity = s.k * fill; scene.environmentRotation.set(0, turn * Math.PI / 180, 0);
  const L = new THREE.DirectionalLight(sunCol, sun), D = new THREE.Vector3(...from).sub(new THREE.Vector3(...to)).normalize(); L.target.position.set(...to); L.position.set(...to).addScaledVector(D, 12); L.castShadow = true; L.shadow.mapSize.set(map, map); Object.assign(L.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .5, far: 26 }); L.shadow.bias = -.0004; L.shadow.normalBias = .015; L.shadow.radius = soft; scene.add(L, L.target);
  return { sunDir: D, light: L, grade: { real: 1, expo, ao, sat: 1.04, con: 1.04, vig: .45, shade: .3, rim: '#6b4f2c', ctint: '#f3e3cf', pamb: '#b9a594', pgain: .8, ...grade } };
}
/** The visible beam from a window. a, b, c, d: the corners of the opening; dir: the way the light travels; len: metres. */
export function beam(p, corners, dir, len, col = '#ffdca8', op = .045) {
  const D = new THREE.Vector3(...dir).normalize().multiplyScalar(len), g = group(p), P = corners.map(c => new THREE.Vector3(...c)), N = 9; for (let i = 0; i < N; i++) { const u = (i + .5) / N, a = P[0].clone().lerp(P[1], u), b = P[3].clone().lerp(P[2], u), q = [a, b, b.clone().add(D), a.clone().add(D)], ge = new THREE.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); ge.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    const m = new THREE.Mesh(ge, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col).multiplyScalar(op) }, uT: clock }, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 c; uniform float uT; varying vec2 v; varying vec3 w; ${NOISE} void main(){ float a = smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x)*(1.-v.y)*(.55+.9*n3(w*2.2+vec3(uT*.12,-uT*.05,0.))); gl_FragColor = vec4(c*a,1.); }` })); m.layers.set(LAY.fx); m.renderOrder = 4; g.add(m); } return g;
}
/** A wood fire: w wide, h high, in metres, standing at x, y, z. Burns by itself once tick(f) is called. */
export function fire(p, x, y, z, w = .6, h = .6, { gain = 1, layers = 3 } = {}) {
  const g = group(p, x, y, z); for (let i = 0; i < layers; i++) { const s = 1 - .16 * i, m = new THREE.Mesh(new THREE.PlaneGeometry(w * s, h * s).translate(0, h * s / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: clock, uS: { value: i * 7.3 + x }, uG: { value: gain } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT, uS, uG; varying vec2 v; ${NOISE} void main(){ vec2 q = vec2(v.x*2.-1., v.y); float t = uT*1.5; q.x += (n3(vec3(q.x*1.3+uS, q.y*2.2-t*1.3, t*.5))-.5)*.75*q.y;
      float a = n3(vec3(q.x*3.4+uS, q.y*2.3-t*1.9, t*.45)), b = n3(vec3(q.x*7.5-uS, q.y*4.6-t*3.1, t*.8)), top = (.42+.75*n3(vec3(q.x*2.1+uS*3., t*.55, uS)))*(1.-q.x*q.x*.75);
      float e = 1.-smoothstep(.62,.98,abs(q.x)), k = (1.-q.y/top)*1.15 + (a-.5)*1.25 + (b-.5)*.5; k = clamp(k*e*smoothstep(0.,.09,q.y),0.,1.);
      vec3 c = vec3(1.,.16,.02)*smoothstep(.12,.42,k)*.9 + vec3(1.,.42,.06)*smoothstep(.32,.68,k)*1.5 + vec3(1.,.8,.38)*smoothstep(.62,1.,k)*2.2; gl_FragColor = vec4(c*uG*.62,1.); }` }));
    m.position.set((i - 1) * w * .1, 0, i * .035); m.layers.set(LAY.fx); m.renderOrder = 5; g.add(m); } return g;
}
/** Dust hanging in a beam of light. */
export function motes(p, n, area, c, size = .008) { const L = []; for (let i = 0; i < n; i++) { const s = glow(p, 0, 0, 0, size * (1 + 2 * rnd(i)), '#ffe6b8', .5); L.push(s); } return t => L.forEach((s, i) => s.position.set(...[0, 1, 2].map(k => c[k] + (((rnd(i * 3 + k) + t * .012 * (rnd(i + k * 9) - .4)) % 1 + 1) % 1 - .5) * area[k] + .03 * Math.sin(t * .7 + i + k)))); }
/** Call from the set's update so wind and water move:  update({ f }) { tick(f); } */
export const tick = f => { clock.value = f / 30; };
