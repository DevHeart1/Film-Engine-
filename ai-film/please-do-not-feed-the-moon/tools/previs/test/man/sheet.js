// Pose sheet for man.js: every pose in a three-quarter view, a side-on profile (his right side, facing frame
// right) and a 75 mm head close-up; one hard silver light from front-right-above, a dim blue ambient, a mid-grey
// ground, and a bare proxy of the boat (thwarts, gunwale rails, transom, oar, bucket, tackle box) so the hands
// and seat can be judged. The rod is drawn from man.rod. Red dots: the port-gunwale grip and the oar-reach point.
import * as THREE from 'three';
import { makeMan, POSE_NAMES } from '../../man.js';
import { BOAT, COL } from '../../spec.js';
import { POSES } from '../../timeline.js';

const q = new URLSearchParams(location.search);
const mode = q.get('mode') || 'sheet';
const outputs = {};
const D = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LDIR = V(2.2, 2.4, 1.7).normalize();           // the light comes from front-right-above (his front +X, his right +Z)

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2c3238);
const sun = new THREE.DirectionalLight(0xc1cdd3, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.006;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x3c5872, 0x1c2024, 0.7));

const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = BOAT.floorY - 0.001; ground.receiveShadow = true;
scene.add(ground);

const boat = new THREE.Group(); scene.add(boat);
const man = makeMan();
boat.add(man.group);

// ---------------------------------------------------------------- boat proxy
const std = (c, r = 0.9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const put = (geo, mat, p, parent = boat) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const wood = std(COL.gunwale), dark = std(COL.hullWood);
for (const x of Object.values(BOAT.seats)) put(new THREE.BoxGeometry(BOAT.seatDepth, BOAT.seatThick, 2 * BOAT.halfBeam(x) * 0.9), wood, [x, BOAT.seatTopY - BOAT.seatThick / 2, 0]);
for (const s of [1, -1]) {
  const pts = [];
  for (let i = 0; i <= 48; i++) { const x = -2.1 + 4.2 * i / 48; pts.push(V(x, BOAT.sheer(x), s * BOAT.halfBeam(x))); }
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.022, 6), wood, [0, 0, 0]);
}
put(new THREE.BoxGeometry(0.04, BOAT.sheer(-2.1) - BOAT.floorY, 2 * BOAT.halfBeam(-2.1)), dark, [-2.12, (BOAT.sheer(-2.1) + BOAT.floorY) / 2, 0]);
const bk = BOAT.bucket; put(new THREE.CylinderGeometry(bk.r, bk.r * 0.85, bk.h, 24), std(COL.galvanised, 0.6, 0.4), [bk.pos[0], bk.pos[1] + bk.h / 2, bk.pos[2]]);
const bt = BOAT.baitTin; put(new THREE.CylinderGeometry(bt.r, bt.r, bt.h, 16), std(COL.baitTin, 0.6, 0.4), [bt.pos[0], bt.pos[1] + bt.h / 2, bt.pos[2]]);
const tb = BOAT.tackleBox; put(new THREE.BoxGeometry(...tb.size), std(COL.tackleBox), [tb.pos[0], tb.pos[1] + tb.size[1] / 2, tb.pos[2]]);
const red = new THREE.MeshBasicMaterial({ color: 0xff3030 });
for (const p of [[-1.2, BOAT.sheer(-1.2) + 0.02, -BOAT.halfBeam(-1.2)], [-0.6, 0.11, 0.55]]) put(new THREE.SphereGeometry(0.018, 10, 8), red, p);

// the oar: lying along the starboard gunwale, or in his hands (HOLD_OAR)
const oar = new THREE.Group(); boat.add(oar);
put(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 10), wood, [0, 1.2, 0], oar);
put(new THREE.BoxGeometry(0.012, 0.5, 0.14), wood, [0, 2.65, 0], oar);
function placeOar(from, to) { oar.position.copy(from); oar.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize()); }

// the rod, drawn from man.rod
const rod = new THREE.Group(); boat.add(rod);
const blank = put(new THREE.CylinderGeometry(0.0025, 0.008, 1.6, 8), std(COL.rodBlank, 0.6), [0, 0.5 + 0.8, 0], rod);
put(new THREE.CylinderGeometry(0.015, 0.016, 0.5, 12), std(COL.cork, 0.85), [0, 0.25, 0], rod);
const reel = put(new THREE.BoxGeometry(0.05, 0.055, 0.045), std(COL.reel, 0.5, 0.5), [0, 0, 0]);
function placeRod() {
  const r = man.rod;
  rod.position.copy(r.butt); rod.quaternion.setFromUnitVectors(V(0, 1, 0), r.dir);
  const down = V(0, -1, 0).addScaledVector(r.dir, r.dir.y).normalize();
  reel.position.copy(r.butt).addScaledVector(r.dir, 0.25).addScaledVector(down, 0.06);
  reel.quaternion.copy(rod.quaternion);
}
void blank;

// ---------------------------------------------------------------- shooting
function aim(focus, half) {
  sun.target.position.copy(focus);
  sun.position.copy(focus).addScaledVector(LDIR, 6);
  const c = sun.shadow.camera;
  c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 0.5; c.far = 14;
  c.updateProjectionMatrix();
  sun.target.updateMatrixWorld();
}
function shoot(ctx, x, y, w, h, cam, focus, half) {
  renderer.setSize(w, h, false);
  aim(focus, half);
  cam.aspect = w / h; cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  ctx.drawImage(renderer.domElement, x, y, w, h);
}
const lens = (mm) => { const c = new THREE.PerspectiveCamera(30, 1, 0.05, 60); c.setFocalLength(mm); return c; };
function look(cam, from, at) { cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(); }

const firstT = (name) => { const p = POSES.find(([, n]) => n === name); return p ? p[0] : 0; };
function stage(name, t) {
  const wet = q.has('wet') ? +q.get('wet') : (t >= 44.15 ? 1 : 0);
  man.setWet(wet);
  man.setKnifeInHand(name === 'BRACE_KNIFE' || name === 'CUT');
  man.setPose(name, name, 0, t);
  placeRod();
  rod.visible = true;
  if (name === 'HOLD_OAR') {
    const a = man.handR.getWorldPosition(V()), b = man.handL.getWorldPosition(V());
    const d = b.clone().sub(a).normalize();
    placeOar(a.clone().addScaledVector(d, -0.3), b);
  } else placeOar(V(...BOAT.oar.from), V(...BOAT.oar.to));
  scene.updateMatrixWorld(true);
}
function headInfo() {
  const p = man.head.getWorldPosition(V());
  const f = V(1, 0, 0).applyQuaternion(man.head.getWorldQuaternion(new THREE.Quaternion()));
  const yaw = Math.atan2(f.z, f.x);
  return { p, yaw };
}
function bodyCentre() { return new THREE.Box3().setFromObject(man.group).getCenter(V()); }

async function sheet() {
  const names = q.get('poses') ? q.get('poses').split(',') : POSE_NAMES;
  const cols = 4, cw = 400, label = 22, ch = label + 300 + 200;
  const rows = Math.ceil(names.length / cols);
  const cv = document.getElementById('sheet');
  cv.width = cols * cw; cv.height = rows * ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#16191c'; ctx.fillRect(0, 0, cv.width, cv.height);
  const c34 = lens(50), cpro = lens(45), chead = lens(75);
  for (let i = 0; i < names.length; i++) {
    const name = names[i], t = firstT(name) + 0.35;
    stage(name, t);
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
    const c = bodyCentre();
    look(c34, c.clone().add(V(1.75, 0.62, 1.38)), c.clone().add(V(0, -0.02, 0)));
    shoot(ctx, x, y + label, 400, 300, c34, c, 1.4);
    look(cpro, c.clone().add(V(0, 0.08, 3.1)), c);
    shoot(ctx, x, y + label + 300, 200, 200, cpro, c, 1.4);
    const h = headInfo(), yaw = h.yaw + 35 * D;
    const dir = V(Math.cos(yaw), 0.12, Math.sin(yaw)).normalize();
    const at = h.p.clone().add(V(0, -0.035, 0));
    look(chead, at.clone().addScaledVector(dir, 0.78), at);
    shoot(ctx, x + 200, y + label + 300, 200, 200, chead, at, 0.35);
    ctx.fillStyle = '#e8e8e8'; ctx.font = '14px monospace';
    ctx.fillText(`${name}  t=${t.toFixed(2)}${man.rod.held < 0.5 ? '  (rod not in hand)' : ''}`, x + 6, y + 16);
    ctx.strokeStyle = '#000'; ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
    await new Promise((r) => setTimeout(r, 0));
  }
  outputs['pose_sheet.png'] = cv.toDataURL('image/png');
  // crops of two rows each, for close reading
  for (let r = 0; r < rows; r += 2) {
    const h = Math.min(2, rows - r) * ch;
    const cc = document.createElement('canvas'); cc.width = cv.width; cc.height = h;
    cc.getContext('2d').drawImage(cv, 0, r * ch, cv.width, h, 0, 0, cv.width, h);
    outputs[`pose_sheet_rows${r + 1}-${r + Math.min(2, rows - r)}.png`] = cc.toDataURL('image/png');
  }
}

// large views of a few poses: a close three-quarter, and the hands from the front-right
async function detail() {
  const names = (q.get('poses') || 'REEL,FIGHT,BRACE_KNIFE,CHECK_LINE').split(',');
  const cv = document.getElementById('sheet');
  const w = 800, h = 560; cv.width = 2 * w; cv.height = names.length * h;
  const ctx = cv.getContext('2d');
  const cam = lens(50), camH = lens(60);
  for (let i = 0; i < names.length; i++) {
    const name = names[i], t = firstT(name) + 0.35;
    stage(name, t);
    const c = bodyCentre();
    look(cam, c.clone().add(V(1.35, 0.42, 1.05)), c);
    shoot(ctx, 0, i * h, w, h, cam, c, 1.2);
    const hm = man.handR.getWorldPosition(V()).add(man.handL.getWorldPosition(V())).multiplyScalar(0.5);
    const az = q.has('az') ? +q.get('az') * D : 40 * D;
    look(camH, hm.clone().add(V(Math.cos(az) * 0.95, 0.35, Math.sin(az) * 0.95)), hm);
    shoot(ctx, w, i * h, w, h, camH, hm, 0.6);
    ctx.fillStyle = '#e8e8e8'; ctx.font = '16px monospace'; ctx.fillText(`${name}  t=${t.toFixed(2)}`, 8, i * h + 20);
  }
  outputs[`detail_${names.join('_')}.png`.slice(0, 120)] = cv.toDataURL('image/png');
}

// a large head study: front, three-quarter, right profile, left three-quarter (75 mm), under the same hard light
async function headStudy() {
  const pose = q.get('pose') || 'HESITATE';
  stage(pose, firstT(pose) + 0.35);
  const cv = document.getElementById('sheet');
  const n = 4, s = 400; cv.width = n * s; cv.height = s;
  const ctx = cv.getContext('2d');
  const cam = lens(75);
  // cameras ride the head's own frame, so the face is framed the same whatever the pose does with it
  const hq = man.head.getWorldQuaternion(new THREE.Quaternion());
  const at = man.head.localToWorld(V(-0.03, -0.035, 0));
  const ey = Math.tan((+(q.get('elev') || 6)) * D);   // camera elevation in the head's frame (elev=-35: from below)
  [0, 35, 90, -40].forEach((deg, i) => {
    const dir = V(Math.cos(deg * D), ey, Math.sin(deg * D)).normalize().applyQuaternion(hq);
    const up = V(0, 1, 0).applyQuaternion(hq);
    cam.up.copy(up);
    look(cam, at.clone().addScaledVector(dir, 0.85), at);
    shoot(ctx, i * s, 0, s, s, cam, at, 0.3);
  });
  cam.up.set(0, 1, 0);
  outputs[`head_study_${pose}${q.get('elev') ? '_e' + q.get('elev') : ''}.png`] = cv.toDataURL('image/png');
}

try {
  if (mode === 'head') await headStudy(); else if (mode === 'detail') await detail(); else await sheet();
  window.__outputs = outputs;
  window.__done = true;
} catch (e) {
  console.error(e.stack || e);
  window.__error = String(e && e.stack || e);
}
