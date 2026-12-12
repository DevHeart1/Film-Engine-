// Props contact sheet: every prop from the views the film needs, under one hard silver key from front-right-above
// and a dim blue ambient, on a mid-grey ground. Rendered by shoot.cjs (Playwright, software WebGL).
import * as THREE from 'three';
import { makeBoat, makeRod, makeSmallFloat, makeGiantFloat, makeHook, makeThinLine, makeBigLine, hookCatchPose } from '../../props.js';
import { BOAT } from '../../spec.js';

const W = 1600;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x3b3e43);
document.getElementById('wrap').appendChild(renderer.domElement);

const v = (x, y, z) => new THREE.Vector3(x, y, z);
function stage({ ground = 0 } = {}) {
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0x5a74a0, 0.55));
  const key = new THREE.DirectionalLight(0xdfe8ee, 2.8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
  scene.add(key, key.target);
  let gnd = null;
  if (ground !== null) {
    gnd = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x7f7f7f, roughness: 1 }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.y = ground; gnd.receiveShadow = true; scene.add(gnd);
  }
  return { scene, key, gnd };
}
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh) n += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); }); return n; };

// --- the boat stage (used by several panels)
const boatStage = stage({ ground: BOAT.keel(-0.2) });
const boat = makeBoat(); boatStage.scene.add(boat.group);
const info = { boatTris: tris(boat.group) };
// the catch: a second boat with the hook on its starboard crossbeam end
const catchStage = stage({ ground: null });
const boat2 = makeBoat(); catchStage.scene.add(boat2.group);
const hook2 = makeHook(); const pose = hookCatchPose(1);
hook2.position.copy(pose.position); hook2.quaternion.copy(pose.quaternion); boat2.group.add(hook2);
info.pose = { yaw: pose.yaw, roll: pose.roll, zf: pose.zf, pen: pose.pen };
const bigL = makeBigLine(); hook2.updateMatrixWorld(true);
const eyeW = hook2.localToWorld(hook2.eyeTop.position.clone());
bigL.setPoints([eyeW, eyeW.clone().add(v(0.05, 0.6, 0)), eyeW.clone().add(v(0.3, 3.5, -0.1))]); catchStage.scene.add(bigL.object);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x29323a, roughness: 0.6, transparent: true, opacity: 0.55 }));
sea.rotation.x = -Math.PI / 2; sea.position.y = 0; sea.receiveShadow = true; catchStage.scene.add(sea);

// --- rods
const rodStage = stage({ ground: 0 });
const rodA = makeRod(); rodStage.scene.add(rodA.group);
rodA.update(v(-0.1, 0.22, 0.25), v(1, 0, 0), null, {});
const bentStage = stage({ ground: 0 });
const rodC = makeRod(); bentStage.scene.add(rodC.group);
rodC.update(v(0, 0.35, 0), v(1, 1.25, 0).normalize(), v(0.55, -0.75, 0), { crank: 0.8 });
const line = makeThinLine(); bentStage.scene.add(line.object);
const fl = makeSmallFloat(); fl.scale.setScalar(4); bentStage.scene.add(fl);
fl.position.set(2.6, 0.12, 0);
line.setPoints([rodC.tip, rodC.tip.clone().lerp(fl.position, 0.5).add(v(0, -0.12, 0)), fl.position.clone().add(v(0, 0.14, 0))]);
const rodCut = makeRod(); bentStage.scene.add(rodCut.group);
rodCut.update(v(-0.2, 0.3, -0.8), v(1, 0.45, 0).normalize(), null, { cut: true });
info.rodTip = rodC.tip.toArray().map((x) => +x.toFixed(3)); info.reel = rodC.reelPos.toArray().map((x) => +x.toFixed(3));

// --- small float, big in frame, hanging from its line
const sfStage = stage({ ground: null });
const sf = makeSmallFloat(); sfStage.scene.add(sf);
const sfl = makeThinLine(); sfl.setPoints([sf.topEye.position.clone(), sf.topEye.position.clone().add(v(0, 0.2, 0))]); sfStage.scene.add(sfl.object);

// --- giant float beside a 1.75 m grey stick figure
const gfStage = stage({ ground: 0 });
const gf = makeGiantFloat(); gf.position.y = -gf.bottomLoop.position.y + 0.1; gfStage.scene.add(gf);
gf.updateMatrixWorld(true);
const gfl = makeBigLine(); const te = gf.localToWorld(gf.topEye.position.clone()); gfl.setPoints([te, te.clone().add(v(0, 2, 0)), te.clone().add(v(0.2, 5, 0))]); gfStage.scene.add(gfl.object);
function stickFigure(h = 1.75) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x8c8c8c, roughness: 0.9 }), k = h / 1.75;
  const cap = (r, a, b) => { const d = b.clone().sub(a), L = d.length(); const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 4, 10), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize()); g.add(c); };
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11 * k, 16, 12), m); head.position.y = 1.64 * k; g.add(head);
  cap(0.13 * k, v(0, 0.92 * k, 0), v(0, 1.48 * k, 0));
  for (const s of [-1, 1]) { cap(0.06 * k, v(0.1 * s * k, 0.06 * k, 0), v(0.1 * s * k, 0.92 * k, 0)); cap(0.045 * k, v(0.2 * s * k, 1.44 * k, 0), v(0.26 * s * k, 0.82 * k, 0)); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
const fig = stickFigure(); fig.position.set(-2.7, 0, 0.6); gfStage.scene.add(fig);

// --- hook in profile, hanging, its lowest point 50 cm off the floor
const hkStage = stage({ ground: 0 });
const hk = makeHook(); hk.position.y = 3.17 + 0.5; hkStage.scene.add(hk);
const hkl = makeBigLine(); hkl.setPoints([v(0, hk.position.y + 0.125, 0), v(0, hk.position.y + 1.5, 0), v(0, hk.position.y + 4, 0)]); hkStage.scene.add(hkl.object);

const panels = {
  boat3q: { st: boatStage, cam: v(4.3, 2.7, 4.4), tgt: v(0.1, 0.0, 0), fov: 34, r: 3 },
  boatSide: { st: boatStage, cam: v(0, 0.25, -11), tgt: v(0, 0.15, 0), fov: 24, r: 3 },
  boatBow: { st: boatStage, cam: v(8, 0.05, 0), tgt: v(0, 0.12, 0), fov: 13, r: 3 },
  boatBelow: { st: boatStage, cam: v(1.6, -4.2, 2.6), tgt: v(0.1, 0, 0), fov: 40, r: 3, hideGround: true, lightCam: true },
  boatAbove: { st: boatStage, cam: v(0, 8.5, 0.0), tgt: v(0, 0, 0), fov: 31, r: 3, up: v(0, 0, -1) },
  rodStraight: { st: rodStage, cam: v(0.95, 0.9, 2.7), tgt: v(0.95, 0.18, 0.25), fov: 42, r: 1.6 },
  rodBent: { st: bentStage, cam: v(1.2, 1.2, 4.6), tgt: v(1.15, 1.0, -0.2), fov: 40, r: 2.5 },
  smallFloat: { st: sfStage, cam: v(0.05, 0.03, 0.16), tgt: v(0, 0.0, 0), fov: 30, r: 0.1, clear: 0x55595f },
  giantFloat: { st: gfStage, cam: v(3, 2.6, 15), tgt: v(-0.7, 3.4, 0), fov: 40, r: 6 },
  hookProfile: { st: hkStage, cam: v(-0.45, 2.0, 8.2), tgt: v(-0.45, 2.0, 0), fov: 33, r: 3 },
  reel: { st: rodStage, cam: v(0.5, 0.42, -0.42), tgt: v(0.33, 0.14, 0.25), fov: 34, r: 0.5 },
  interior: { st: boatStage, cam: v(-3.0, 1.75, 1.2), tgt: v(-0.5, -0.1, 0.05), fov: 46, r: 3 },
  catch: { st: catchStage, cam: v(5.2, 1.3, 4.6), tgt: v(1.4, 1.1, 0.4), fov: 44, r: 4, clear: 0x34383e },
  beamEnd: { st: boatStage, cam: v(2.55, -0.05, 1.45), tgt: v(1.62, 0.12, 0.25), fov: 34, r: 1 },
  catchClose: { st: catchStage, cam: v(2.9, -0.35, 2.4), tgt: v(1.65, 0.25, 0.35), fov: 40, r: 1.6, clear: 0x34383e },
};
const layout = [
  ['boat3q', 0, 0, 800, 500], ['boatSide', 800, 0, 800, 500],
  ['boatBow', 0, 500, 534, 380], ['boatBelow', 534, 500, 533, 380], ['boatAbove', 1067, 500, 533, 380],
  ['rodStraight', 0, 880, 800, 340], ['rodBent', 800, 880, 800, 340],
  ['smallFloat', 0, 1220, 320, 440], ['giantFloat', 320, 1220, 320, 440], ['hookProfile', 640, 1220, 320, 440], ['reel', 960, 1220, 320, 440], ['interior', 1280, 1220, 320, 440],
  ['catch', 0, 1660, 640, 520], ['catchClose', 640, 1660, 480, 520], ['beamEnd', 1120, 1660, 480, 520],
];
const H = Math.max(...layout.map((l) => l[2] + l[4]));

function renderPanel(name, x, y, w, h, Htot) {
  const p = panels[name], { scene, key, gnd } = p.st;
  const cam = new THREE.PerspectiveCamera(p.fov, w / h, 0.01, 200);
  cam.position.copy(p.cam); if (p.up) cam.up.copy(p.up); cam.lookAt(p.tgt); cam.updateMatrixWorld();
  const f = p.tgt.clone().sub(p.cam).normalize(), right = new THREE.Vector3().crossVectors(f, cam.up).normalize(), up = new THREE.Vector3().crossVectors(right, f);
  const lup = p.lightCam ? up : new THREE.Vector3(0, 1, 0);
  const ld = f.clone().multiplyScalar(-1.0).addScaledVector(right, 0.45).addScaledVector(lup, 0.75).normalize();
  if (p.up) ld.set(0.45, 1, 0.55).normalize();
  key.position.copy(p.tgt).addScaledVector(ld, p.r * 4); key.target.position.copy(p.tgt);
  const sc = key.shadow.camera; sc.left = -p.r; sc.right = p.r; sc.top = p.r; sc.bottom = -p.r; sc.near = 0.01; sc.far = p.r * 10; sc.updateProjectionMatrix();
  if (gnd) gnd.visible = !p.hideGround;
  renderer.setClearColor(p.clear ?? 0x3b3e43);
  renderer.setViewport(x, Htot - y - h, w, h); renderer.setScissor(x, Htot - y - h, w, h); renderer.setScissorTest(true);
  renderer.render(scene, cam);
}
function renderSheet() {
  renderer.setSize(W, H);
  for (const [name, x, y, w, h] of layout) renderPanel(name, x, y, w, h, H);
  const wrap = document.getElementById('wrap');
  for (const [name, x, y] of layout) { const d = document.createElement('div'); d.className = 'lab'; d.style.left = x + 'px'; d.style.top = y + 'px'; d.textContent = name; wrap.appendChild(d); }
}
window.renderSingle = (name, w = 1400, h = 900) => {
  renderer.setSize(w, h); renderPanel(name, 0, 0, w, h, h);
  return renderer.domElement.toDataURL('image/png');
};
const t0 = performance.now();
renderSheet();
info.ms = Math.round(performance.now() - t0); info.H = H;
window.__info = info; window.__done = true;
