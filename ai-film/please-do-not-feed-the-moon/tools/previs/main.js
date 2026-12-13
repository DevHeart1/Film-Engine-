// Please Do Not Feed the Moon: the previs scene. window.renderFrame(t) draws film time t into <canvas id="c">.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SKY_VERT, SKY_FRAG, SEA_VERT, SEA_FRAG, FINISH_FRAG } from './glsl.js';
import { COL, BOAT } from './spec.js';
import { MOON_DIR, moonDir, lineDir, F, WAVES, waveH, moundH, MOUND_R, worldState, poseAt, ramp, smooth, clamp01, lerp } from './timeline.js';
import * as W from './world.js';
import { CUTS, cutAt } from './shots.js';
import * as STUB from './stubs.js';

const qs = new URLSearchParams(location.search);
const WIDTH = +qs.get('w') || 1280, HEIGHT = +qs.get('h') || 720;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const LOOK = { exposure: 1.0, moonLight: 2.6, moonDisc: 1.12, hemi: 0.5, grain: 0.03 };
const UNDER_CLEAR = new THREE.Color(0.0045, 0.013, 0.018);

window.previsInfo = { duration: 88, fps: 24 };
window.previsCuts = CUTS.map(({ cam, ...c }) => c);
window.previsReady = init();

let S = null; // the built scene

async function load(name) {
  try { return await import(name); } catch (e) { console.warn(`${name} not loaded (${e.message}); using a stand-in`); return null; }
}
const obj = (r) => (r && r.isObject3D ? r : r.group || r.object);
const prop = (r, k) => (r[k] !== undefined ? r[k] : obj(r)[k]);

async function init() {
  const P = (await load('./props.js')) || STUB;
  const M = (await load('./man.js')) || STUB;

  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LOOK.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x03090c, 0.0);
  const camera = new THREE.PerspectiveCamera(30, WIDTH / HEIGHT, 0.03, 20000);

  // ---- sky and sea share one moon
  const U = {
    uMoonDir: { value: MOON_DIR.clone() }, uMoonRad: { value: 0.018 }, uMoonInt: { value: LOOK.moonDisc }, uHaloInt: { value: 1 },
    uSkyInt: { value: 1 }, uStarInt: { value: 1 }, uFold: { value: 0.2 }, uFoldWave: { value: 0 }, uEye: { value: 0 },
    uGaze: { value: new THREE.Vector2() }, uPupil: { value: 0.5 }, uIrisLook: { value: qs.has('iris') ? +qs.get('iris') : 2 /* C, lunar grey, until the author picks */ }, uCloudAmt: { value: 0.9 }, uCloudPull: { value: 0 }, uTime: { value: 0 },
  };
  const seaU = Object.assign({}, U, {
    uW: { value: WAVES.map((w) => new THREE.Vector4(w.dx, w.dz, w.k, w.A)) },
    uWp: { value: WAVES.map((w) => new THREE.Vector4(w.om, w.ph, 0, 0)) },
    uSwell: { value: 1 }, uRipple: { value: 1 }, uTime2: { value: 0 }, uReflYaw: { value: 0 },
    uPatchPos: { value: V() }, uPatch: { value: new THREE.Vector4() }, uMound: { value: new THREE.Vector2(0, 7.5) }, uUnder: { value: 0 },
    uBoatInv: { value: new THREE.Matrix4() }, uHullOn: { value: 0 },
    uHullW: { value: (() => { const a = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 29; i++) a.push(Math.max(0, P.hullHalfWidth(-2.1 + 4.2 * i / 28, -0.12 + 0.12 * j) || 0)); return a; })() },
    uReflTex: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflAmt: { value: 0.9 }, uSpark: { value: 1 },
    uSplash: { value: new THREE.Vector4(0, 0, 0, 1) }, uSplashAmt: { value: 0 },
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  const sea = new THREE.Mesh(polarGrid(230, 288, 4200), new THREE.ShaderMaterial({ uniforms: seaU, vertexShader: SEA_VERT, fragmentShader: SEA_FRAG, side: THREE.DoubleSide }));
  sea.frustumCulled = false; scene.add(sea);

  // ---- light: the moon, and the night sky's bounce
  const moonLight = new THREE.DirectionalLight(COL.silver, LOOK.moonLight);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonLight.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 140 });
  moonLight.shadow.bias = -0.0004; moonLight.shadow.normalBias = 0.025; moonLight.shadow.radius = 2.5;
  const hemi = new THREE.HemisphereLight(0x5f80a8, 0x0b1824, LOOK.hemi);
  const bounce = new THREE.DirectionalLight(0x9fb8d0, 0); bounce.position.set(-0.3, -1, 0.2);
  scene.add(moonLight, moonLight.target, hemi, bounce);
  bounce.layers.enable(1);
  for (const l of [moonLight, hemi]) l.layers.enable(1);

  // ---- the boat, the man, the tackle
  const boatRoot = new THREE.Group(); boatRoot.matrixAutoUpdate = false; scene.add(boatRoot);
  const boat = P.makeBoat(); boatRoot.add(obj(boat));
  const parts = boat.parts || {};
  const man = M.makeMan(); boatRoot.add(obj(man));
  obj(man).traverse((c) => { c.frustumCulled = false; });
  const rod = P.makeRod(); boatRoot.add(obj(rod));
  obj(rod).traverse((c) => { c.frustumCulled = false; }); // rebuilt every frame: never cull on stale bounds
  const oar = parts.oar || null;
  const oarRest = oar ? { pos: oar.position.clone(), quat: oar.quaternion.clone(), scale: oar.scale.clone() } : null;

  const smallFloat = obj(P.makeSmallFloat()); scene.add(smallFloat);
  const smallHookR = P.makeHook(); const smallHook = obj(smallHookR); smallHook.scale.setScalar(0.01); scene.add(smallHook);
  const lineMain = P.makeThinLine(), lineB = P.makeThinLine();
  scene.add(obj(lineMain), obj(lineB));
  const tubeGeo = new THREE.CylinderGeometry(0.0005, 0.0005, 1, 6, 1, true), tubeMat = new THREE.MeshBasicMaterial({ color: 0xc9d3dd });
  const lineTube = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(tubeGeo, tubeMat); m.visible = false; m.frustumCulled = false; scene.add(m); lineTube.push(m); }

  const giantFloatR = P.makeGiantFloat(); const giantFloat = obj(giantFloatR); scene.add(giantFloat);
  const giantHookR = P.makeHook(); const giantHook = obj(giantHookR); scene.add(giantHook);
  const bigUpper = P.makeBigLine(), bigLower = P.makeBigLine();
  scene.add(obj(bigUpper), obj(bigLower));
  // read the colossal tackle's real measurements into the world module
  giantFloat.updateMatrixWorld(true); giantHook.updateMatrixWorld(true);
  const topEye = prop(giantFloatR, 'topEye'), bottomLoop = prop(giantFloatR, 'bottomLoop'), bendBottom = prop(giantHookR, 'bendBottom');
  if (topEye) W.GIANT.floatToTop = topEye.getWorldPosition(V()).y;
  if (bottomLoop) W.GIANT.floatToBottom = -bottomLoop.getWorldPosition(V()).y;
  if (bendBottom) { const b = bendBottom.getWorldPosition(V()); W.GIANT.bendRel = b; W.GIANT.eyeToBend = -b.y; }
  if (P.hookCatchPose) { // where the hook sits on the starboard beam end (boat frame), searched by props.js
    const cp = P.hookCatchPose(1);
    W.GIANT.catchPose = { position: cp.position.clone(), quaternion: cp.quaternion.clone() };
    W.GIANT.stubLocal = W.GIANT.bendRel.clone().applyQuaternion(cp.quaternion).add(cp.position);
  }
  // the colossal iron must read against a night sky: lift its albedo a little
  giantHook.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.color.multiplyScalar(3.2); } });

  // layer 1 is what the sea mirrors; the small float's reflection smeared into a green column in the macro, so it is left out
  for (const o of [boatRoot, smallFloat, smallHook, giantFloat, giantHook, obj(bigUpper), obj(bigLower)]) o.traverse((c) => {
    if (o !== smallFloat && o !== smallHook) c.layers.enable(1);
    if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; }
  });

  // the tackle's shadow passing over him (shot 14): an invisible card in the moon's beam
  const occluder = new THREE.Mesh(new THREE.BoxGeometry(8.0, 5.0, 0.2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  // (on layer 1 too: the shadow map is drawn during the reflection pass, whose camera sees layer 1 only)
  occluder.castShadow = true; occluder.visible = false; occluder.layers.enable(1); scene.add(occluder);

  // ---- water in the air
  const PN = W.MAX_PARTICLES;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PN * 3), pSize = new Float32Array(PN), pBright = new Float32Array(PN);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
  pGeo.setAttribute('aBright', new THREE.BufferAttribute(pBright, 1).setUsage(THREE.DynamicDrawUsage));
  const pMat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 1 }, uCol: { value: new THREE.Color() } },
    vertexShader: /* glsl */`attribute float aSize; attribute float aBright; uniform float uScale; varying float vB; varying float vA;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); float px = aSize*uScale/max(-mv.z, 0.01);
        gl_PointSize = clamp(px, 1.2, 160.0); vB = aBright*clamp(px/2.0, 0.08, 1.0);
        vA = mix(0.85, 0.16, smoothstep(0.12, 0.9, aSize)); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform vec3 uCol; varying float vB; varying float vA;
      void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float a = smoothstep(0.5, 0.1, d)*vA;
        float hi = smoothstep(0.22, 0.0, length(c-vec2(-0.12,-0.12)));
        gl_FragColor = vec4(uCol*vB*(0.55+0.9*hi), a*0.9); }`,
    transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);

  // ---- the boat and man reflected in the water
  const mirrorRT = new THREE.WebGLRenderTarget(Math.round(WIDTH / 2), Math.round(HEIGHT / 2), { type: THREE.HalfFloatType });
  seaU.uReflTex.value = mirrorRT.texture;
  const mirrorCam = new THREE.PerspectiveCamera(); mirrorCam.layers.set(1);
  const clipAbove = [new THREE.Plane(V(0, 1, 0), 0.0)];
  const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  // ---- picture finishing
  const rt = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1); composer.setSize(WIDTH, HEIGHT);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.3, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: LOOK.grain }, uFade: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: FINISH_FRAG,
  });
  composer.addPass(finish);

  S = { renderer, scene, camera, U, seaU, sky, sea, moonLight, hemi, bounce, boatRoot, boat, man, rod, oar, oarRest, smallFloat, smallHook, lineMain, lineB, lineTube, giantFloat, giantHook, bigUpper, bigLower, occluder, points, pGeo, pPos, pSize, pBright, pMat, mirrorRT, mirrorCam, clipAbove, BIAS, composer, bloom, finish };
  renderFrame(1.0); // compile everything once
  return true;
}

function polarGrid(rings, segs, R) {
  const pos = [0, 0, 0], idx = [];
  const s = 0.4, b = Math.log(R / s + 1) / rings;
  for (let i = 1; i <= rings; i++) {
    const r = s * (Math.exp(i * b) - 1);
    for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2; pos.push(r * Math.cos(a), 0, r * Math.sin(a)); }
  }
  for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
  for (let i = 1; i < rings; i++) {
    const a0 = 1 + (i - 1) * segs, a1 = 1 + i * segs;
    for (let j = 0; j < segs; j++) { const j1 = (j + 1) % segs; idx.push(a0 + j, a0 + j1, a1 + j, a0 + j1, a1 + j1, a1 + j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- per frame
const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _q = new THREE.Quaternion();
function lineTension(t, flt) {
  // where the line pulls the rod tip (world direction) and how hard (metres of tip travel)
  const st = { dir: V(0, -1, 0), k: 0 };
  if (t < 4.1) { st.dir.copy(flt.p); st.k = 0.06; st.mode = 'to'; }
  else if (t < 6.2) { st.k = 0.02; }
  else if (t < 10.2) { st.dir.copy(F); st.k = 0.04; st.mode = 'to'; }
  else if (t < 25.6) {
    st.dir.copy(F); st.mode = 'to';
    st.k = 0.06 + 0.32 * ramp(t, 10.2, 10.7) + 0.08 * Math.sin(t * 7.0) * ramp(t, 10.5, 11) * (1 - ramp(t, 17.3, 17.6));
    st.k += 0.28 * Math.exp(-Math.pow((t - 18.65) / 0.18, 2));
  } else if (t < W.CUT_T) {
    lineDir(t, st.dir); st.k = 0.42 + 0.3 * ramp(t, 30, 36) + 0.025 * Math.sin(t * 41) * ramp(t, 34, 36);
  } else {
    const tau = t - W.CUT_T; lineDir(t, st.dir); st.k = -0.38 * Math.exp(-tau * 4.5) * Math.cos(tau * 22);
  }
  return st;
}

function renderFrame(t) {
  if (!S) throw new Error('scene not ready');
  const { renderer, scene, camera, U, seaU } = S;
  const cut = cutAt(t);
  if (t >= 85) { // title card: the assembly draws the title on black
    renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1); renderer.clear(); return;
  }
  const st = worldState(t);
  const empty = t >= 80;
  const DEG = Math.PI / 180;

  // ---- moon and sky
  U.uMoonRad.value = st.moonRadDeg * DEG;
  const MD = moonDir(t, U.uMoonDir.value); // it comes toward the boat on its bearing, and climbs as it swells
  U.uMoonInt.value = LOOK.moonDisc * (0.9 + 0.1 * st.moonLight);
  U.uHaloInt.value = 0.55 * (1 + 0.3 * (st.moonLight - 1));
  U.uSkyInt.value = 1 + 0.55 * (st.moonLight - 1);
  U.uStarInt.value = st.stars;
  U.uFold.value = st.fold; U.uFoldWave.value = st.foldWave; U.uEye.value = st.eye;
  U.uGaze.value.set(st.gaze[0], st.gaze[1]); U.uPupil.value = st.pupil;
  U.uCloudAmt.value = st.cloudAmt; U.uCloudPull.value = st.cloudPull; U.uTime.value = t;
  seaU.uSwell.value = st.swell; seaU.uRipple.value = st.ripple; seaU.uTime2.value = t;
  seaU.uSpark.value = clamp01(0.08 + st.ripple);
  seaU.uMound.value.set(moundH(t), MOUND_R);
  seaU.uPatchPos.value.copy(st.patch.pos); seaU.uPatch.value.set(st.patch.along, st.patch.across, st.patch.ang, st.patch.amt);
  const ch = W.churn(t); seaU.uSplash.value.set(ch[0], 0, ch[1], ch[2]); seaU.uSplashAmt.value = ch[3];

  // ---- the boat and the man
  const boatM = W.boatMatrix(t);
  S.boatRoot.matrix.copy(boatM); S.boatRoot.matrixWorldNeedsUpdate = true;
  S.seaU.uBoatInv.value.copy(boatM).invert(); S.seaU.uHullOn.value = t < 80 ? 1 : 0;
  S.boatRoot.visible = !empty;
  const pose = poseAt(t);
  S.man.setPose(pose.a, pose.b, pose.k, t);
  S.man.setKnifeInHand && S.man.setKnifeInHand(t >= 41.3 && t < 44.8);
  S.man.setWet && S.man.setWet(ramp(t, 44.6, 47.5));
  scene.updateMatrixWorld(true);
  _inv.copy(boatM).invert();
  const toW = (v) => v.clone().applyMatrix4(boatM);
  const handR = S.man.handR.getWorldPosition(V());
  const handL = S.man.handL.getWorldPosition(V());
  const head = S.man.head.getWorldPosition(V());

  // ---- the rod, in his right fist until he drops it for the oar
  const flt0 = W.smallFloat(t, V(0.3, 1.6, 1.3), st.swell); // first guess of the float, to aim the bend
  let butt, dir;
  const held = W.rodDirLocal(pose.a, pose.b, pose.k);
  const hR = handR.clone().applyMatrix4(_inv);
  const heldButt = hR.clone().addScaledVector(held, -0.3);
  const dropK = smooth((t - W.ROD_DROP_T) / 0.45);
  if (S.man.rod) { // the man model knows where the rod is in every pose: in his fist, jammed, or laid down
    butt = S.man.rod.butt.clone(); dir = S.man.rod.dir.clone().normalize();
  } else {
    butt = heldButt.lerp(W.ROD_REST.butt, dropK);
    dir = held.clone().lerp(W.ROD_REST.dir, dropK).normalize();
  }
  const lt = lineTension(t, flt0);
  const tip0 = toW(butt.clone().addScaledVector(dir, 2.1));
  const pull = lt.mode === 'to' ? lt.dir.clone().sub(tip0).normalize() : lt.dir.clone().normalize();
  const bendLocal = pull.transformDirection(_inv).multiplyScalar(lt.k * (1 - dropK));
  S.rod.update(butt, dir, bendLocal, { cut: t >= W.CUT_T });
  const tipW = toW(S.rod.tip), reelW = toW(S.rod.reelPos);
  const rodDirW = dir.clone().transformDirection(boatM);

  // ---- the oar, in both hands 69.6 - 75.8
  if (S.oar) {
    const k = smooth((t - 69.25) / 0.6) * (1 - smooth((t - 75.7) / 0.35));
    S.oar.position.copy(S.oarRest.pos); S.oar.quaternion.copy(S.oarRest.quat);
    if (k > 0) {
      const from = V(...BOAT.oar.from), to = V(...BOAT.oar.to);
      const a0 = to.clone().sub(from).normalize(), c0 = from.clone().add(to).multiplyScalar(0.5);
      const hl = handL.clone().applyMatrix4(_inv), hr = hR.clone();
      let a1 = hl.clone().sub(hr); if (a1.x + a1.y < 0) a1.negate(); a1.normalize();
      const rear = a1.dot(hl) < a1.dot(hr) ? hl : hr;
      const c1 = rear.clone().addScaledVector(a1, -0.3 + BOAT.oar.length / 2);
      const q = new THREE.Quaternion().setFromUnitVectors(a0, a1);
      const qk = new THREE.Quaternion().slerp(q, k);
      const cK = c0.clone().lerp(c1, k);
      // rotate the rest pose about its centre, then move the centre
      const restPos = S.oarRest.pos.clone().sub(c0).applyQuaternion(qk).add(cK);
      S.oar.position.copy(restPos);
      S.oar.quaternion.copy(qk).multiply(S.oarRest.quat);
    }
  }

  // ---- the small float, the small hook, the line
  const flt = W.smallFloat(t, tipW, st.swell);
  S.smallFloat.visible = flt.visible && !empty && t < 60;
  S.smallFloat.position.copy(flt.p);
  const hookHang = t > 3.3 && t < 7.3;
  let hookW = flt.p.clone().add(V(0, -0.3, 0));
  if (t >= 6.2) { const back = W.smallFloat(t - 0.06, tipW, st.swell).p; hookW = flt.p.clone().add(back.sub(flt.p).setLength(0.3)); }
  S.smallHook.visible = hookHang && !empty;
  S.smallHook.position.copy(hookW).add(V(0, 0.0295, 0));
  S.smallHook.rotation.set(0, 0.6 + 0.4 * Math.sin(t * 1.7), 0);
  const ln = W.smallLine(t, reelW, tipW, flt, st.swell);
  // the blade catches the line between the reel and the first guide, pulls it taut, and parts it
  let blade = null;
  const knife = S.knife || (S.knife = scene.getObjectByName('knife'));
  if (knife) { knife.updateWorldMatrix(true, false); blade = knife.localToWorld(V(0.075, 0, 0)); }
  const lm = ln.main.length >= 2 ? ln.main : [V(0, -50, 0), V(0, -50.01, 0)];
  // in the knife insert the line is drawn as a real monofilament, a tube about a millimetre thick, lit by the moon
  // behind the camera: through the guides, caught and pulled aside by the blade, then parted, its upper end running
  // out through the guides and away; the short end at the reel falls slack
  S.lineTube.forEach((m) => { m.visible = false; });
  obj(S.rod.line).visible = t < W.CUT_T;
  if (cut.lineTube && !empty) {
    obj(S.rod.line).visible = false;
    let path = S.rod.linePts().map(toW);
    path.push(lm[0].clone().lerp(lm[1], Math.min(1, 3 / Math.max(1e-6, lm[0].distanceTo(lm[1])))));
    if (blade && t < W.CUT_T && t > 43.45) {
      const a = path[0], ab = path[1].clone().sub(a);
      const q = a.clone().addScaledVector(ab, THREE.MathUtils.clamp(blade.clone().sub(a).dot(ab) / ab.lengthSq(), 0.1, 0.9));
      path.splice(1, 0, q.lerp(blade, smooth((t - 43.45) / 0.3)));
    } else if (t >= W.CUT_T) {
      // the upper end: from the cut, it runs up the path by the whip's distance
      const cutAt = path[0].clone().lerp(path[1], 0.5);
      const up = [cutAt, ...path.slice(1)];
      let s = W.cutWhip(t), i = 0;
      while (i + 1 < up.length && s > up[i].distanceTo(up[i + 1])) { s -= up[i].distanceTo(up[i + 1]); i++; }
      path = i + 1 < up.length ? [up[i].clone().lerp(up[i + 1], s / up[i].distanceTo(up[i + 1])), ...up.slice(i + 1)] : [];
      if (ln.stub) path = [...ln.stub.slice().reverse(), null, ...path];
    }
    let k = 0;
    for (let i = 0; i + 1 < path.length && k < S.lineTube.length; i++) {
      const a = path[i], b = path[i + 1]; if (!a || !b) continue;
      const L = a.distanceTo(b); if (L < 1e-5) continue;
      const m = S.lineTube[k++];
      m.position.copy(a).lerp(b, 0.5); m.scale.set(1, L, 1);
      m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); m.visible = true;
    }
  }
  S.lineMain.setPoints(lm); obj(S.lineMain).visible = !empty && ln.main.length >= 2;
  if (hookHang) { S.lineB.setPoints([flt.p.clone(), hookW.clone().add(V(0, 0.0295, 0))]); obj(S.lineB).visible = true; }
  else if (ln.stub) { S.lineB.setPoints(ln.stub); obj(S.lineB).visible = !empty; }
  else obj(S.lineB).visible = false;

  // ---- the colossal tackle
  const g = W.giantTackle(t, boatM);
  for (const o of [S.giantFloat, S.giantHook, obj(S.bigUpper), obj(S.bigLower)]) o.visible = g.visible;
  if (g.visible) {
    S.giantHook.position.copy(g.hook.pos); S.giantHook.quaternion.copy(g.hook.quat);
    S.giantFloat.position.copy(g.float.pos); S.giantFloat.quaternion.copy(g.float.quat);
    S.bigUpper.setPoints(g.line.upper); S.bigLower.setPoints(g.line.lower);
  }

  // ---- water in the air
  const n = W.particles(t, S.pPos, S.pSize, S.pBright);
  S.pGeo.setDrawRange(0, n);
  for (const k of ['position', 'aSize', 'aBright']) S.pGeo.attributes[k].needsUpdate = true;

  scene.updateMatrixWorld(true);

  // ---- camera
  const ctx = {
    t, st, boatM, toW, head, handR, reelW, tipW, rodDirW, flt, blade, smallHook: hookW.clone().add(V(0, 0.0, 0)),
    tackle: g,
    riseAt: (tt) => W.riseS(tt),
    aimTackle: (tt) => { const gg = W.giantTackle(tt, W.boatMatrix(tt)); return gg.hook.pos.clone().lerp(gg.float.pos, 0.45); },
  };
  S.ctx = ctx; // for probes
  const c = cut.cam(ctx);
  camera.position.copy(c.pos);
  camera.up.copy(c.up || UP);
  camera.fov = c.vfov; camera.updateProjectionMatrix();
  camera.lookAt(c.target);
  camera.updateMatrixWorld(true);
  const mExp = c.moonExp || 1;
  U.uMoonInt.value *= mExp; U.uHaloInt.value *= mExp;
  S.bloom.strength = c.bloom !== undefined ? c.bloom : 0.3;
  renderer.toneMappingExposure = LOOK.exposure * (c.exposure || 1); // per-cut stop, as a DP would open up
  S.pMat.uniforms.uScale.value = HEIGHT / (2 * Math.tan(c.vfov * DEG / 2));
  S.pMat.uniforms.uCol.value.setRGB(0.533, 0.61, 0.658).multiplyScalar(0.55 * st.moonLight);

  // ---- above or below the water
  const under = camera.position.y < waveH(camera.position.x, camera.position.z, t, st.swell);
  seaU.uUnder.value = under ? 1 : 0;
  S.sea.material.transparent = under;
  S.sky.visible = !under;
  scene.fog.density = under ? 0.16 : 0.0;
  if (under) renderer.setClearColor(UNDER_CLEAR, 1); else renderer.setClearColor(0x000000, 1);
  S.sea.position.set(camera.position.x, 0, camera.position.z);
  S.sky.position.copy(camera.position);

  // ---- the moon light and its shadow; the tackle's shadow crossing him in shot 14
  const focus = S.boatRoot.visible ? V(0, 0.3, 0).applyMatrix4(boatM) : V(0, 0, 0);
  S.moonLight.target.position.copy(focus);
  S.moonLight.position.copy(focus).addScaledVector(MD, 60);
  S.moonLight.intensity = LOOK.moonLight * st.moonLight * (under ? 0.55 : 1);
  S.hemi.intensity = LOOK.hemi * (1 + 0.4 * (st.moonLight - 1)) * (under ? 1.6 : 1) * (c.fill || 1);
  S.bounce.intensity = c.bounce || 0; // moonlight off the sea, from below: only where a cut asks for it
  S.occluder.visible = t > 55.2 && t < 59.0;
  if (S.occluder.visible) {
    // a broad card: its edge crosses his face slowly (about 56.6-57.4 s), and then he stays in its shadow
    const side = new THREE.Vector3().crossVectors(MD, UP).normalize();
    const s = lerp(-4.45, -3.55, ramp(t, 56.3, 57.8));
    S.occluder.position.copy(head).addScaledVector(MD, 7).addScaledVector(side, s).add(V(0, 0.6, 0));
    S.occluder.lookAt(S.occluder.position.clone().add(MD));
  }
  S.moonLight.target.updateMatrixWorld(); S.moonLight.updateMatrixWorld();
  if (S.occluder.visible) S.occluder.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true;

  // ---- reflection pass (above water only)
  const mc = S.mirrorCam, cp = camera.position;
  if (!under && S.boatRoot.visible || (!under && S.giantFloat.visible)) {
    const rot = new THREE.Matrix4().extractRotation(camera.matrixWorld);
    const fwd = V(0, 0, -1).applyMatrix4(rot).add(cp);
    const upv = V(0, 1, 0).applyMatrix4(rot); upv.y = -upv.y;
    // mirrored about the water under the boat, which stands up on the swell of shot 10
    const h0 = moundH(t);
    mc.position.set(cp.x, 2 * h0 - cp.y, cp.z);
    mc.up.copy(upv); mc.lookAt(fwd.x, 2 * h0 - fwd.y, fwd.z);
    S.clipAbove[0].constant = -h0;
    mc.updateMatrixWorld(true);
    mc.projectionMatrix.copy(camera.projectionMatrix); mc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    seaU.uReflMat.value.copy(S.BIAS).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    renderer.setRenderTarget(S.mirrorRT);
    renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.clippingPlanes = S.clipAbove;
    S.points.visible = false;
    renderer.render(scene, mc);
    renderer.clippingPlanes = [];
    S.points.visible = true;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 1);
    seaU.uReflAmt.value = 0.9;
  } else seaU.uReflAmt.value = 0.0;

  S.finish.uniforms.uTime.value = t;
  S.finish.uniforms.uFade.value = 1;
  S.composer.render();
}
window.renderFrame = renderFrame;
window.__previs = () => S; // for probes and tests
