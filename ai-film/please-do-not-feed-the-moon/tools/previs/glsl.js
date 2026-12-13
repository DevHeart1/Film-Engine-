// Shared GLSL for the previs: noise, the night sky, the moon (closed, the eye rolling under its skin, the whole moon an open eye).
// The sky function is used by the sky dome and by the sea (reflections), so the moon's
// reflection on the water always comes from the same moon.

export const COMMON = /* glsl */ `
uniform vec3 uMoonDir;     // world direction to the moon's centre
uniform float uMoonRad;    // angular radius, radians
uniform float uMoonInt;    // brightness of the disc
uniform float uHaloInt;    // restrained halation round the disc
uniform float uSkyInt;     // overall night-sky level (rises as the moon nears)
uniform float uStarInt;
uniform float uFold;       // how readable the closed fold is (0..1)
uniform float uFoldWave;   // the fold moving like skin (0..1)
uniform float uEye;        // 0 closed .. 1 open
uniform vec2 uGaze;        // where the eye looks: the gaze direction is normalize(uGaze, 1) in disc axes
uniform float uPupil;      // pupil radius, fraction of the iris
uniform float uIrisLook;   // 0 emerald, 1 lunar grey with an emerald ring, 2 lunar grey
uniform float uCloudAmt;
uniform float uCloudPull;  // clouds drawn toward the moon (0..1)
uniform float uTime;

float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=.5;} return s; }
float fbm3(vec2 p){ float a=.5, s=0.; for(int i=0;i<3;i++){ s+=a*vnoise(p); p=p*2.07+vec2(5.1,1.3); a*=.5;} return s; }

const vec3 C_ABYSS = vec3(0.0021, 0.0052, 0.0103);   // #071019 linear
const vec3 C_MIDNIGHT = vec3(0.0185, 0.0482, 0.0802); // #253E50 linear
const vec3 C_SILVER = vec3(0.533, 0.610, 0.658);      // #C1CDD3 linear
const vec3 C_EMERALD = vec3(0.0091, 0.2384, 0.0742);  // #18864D linear

// Craters: one octave of cells, each maybe holding a crater (bowl + bright rim).
float craters(vec2 q, float scale, float density){
  vec2 p = q*scale; vec2 i = floor(p); float s = 0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 c = i + vec2(x,y); vec2 h = hash22(c);
    if(hash12(c+7.1) > density) continue;
    vec2 o = c + h; float r = 0.18 + 0.3*hash12(c+3.3);
    float d = length(p - o)/r;
    s += -0.10*smoothstep(1.0,0.2,d) + 0.12*smoothstep(0.75,1.0,d)*smoothstep(1.25,1.0,d);
  }
  return s;
}

// The moon's albedo: maria, craters, Tycho and its rays, in disc coordinates q (unit disc, +y up).
float lunarAlb(vec2 q0, float z){
  // the maria's shores are irregular: measure them in a warped space
  vec2 q = q0 + 0.16*(vec2(fbm(q0*2.6 + 1.3), fbm(q0*2.6 + 7.9)) - 0.5) + 0.05*(vec2(fbm3(q0*9.0), fbm3(q0*9.0 + 4.0)) - 0.5);
  float mar = 0.;
  mar += smoothstep(0.40, 0.0, length((q-vec2(-0.30,0.36))*vec2(1.0,1.25)));
  mar += 0.9*smoothstep(0.26, 0.0, length(q-vec2(0.10,0.30)));
  mar += 0.9*smoothstep(0.30, 0.0, length((q-vec2(0.24,0.06))*vec2(1.0,1.35)));
  mar += 0.9*smoothstep(0.15, 0.0, length(q-vec2(0.70,0.22)));
  mar += 0.9*smoothstep(0.52, 0.0, length((q-vec2(-0.62,-0.02))*vec2(1.35,0.85)));
  mar += 0.7*smoothstep(0.20, 0.0, length(q-vec2(-0.30,-0.44)));
  mar += 0.7*smoothstep(0.18, 0.0, length(q-vec2(0.40,-0.24)));
  float nz = fbm(q*4.0 + z*1.7);
  mar = clamp(mar*(0.55+0.9*nz) - 0.08, 0., 1.);
  mar = smoothstep(0.0, 0.85, mar);
  float alb = mix(0.88, 0.42, mar);
  q = q0;
  alb *= 0.84 + 0.18*fbm3(q*18.0) + 0.10*fbm3(q*47.0 + 3.0);
  alb += 0.30*craters(q, 14.0, 0.35) * (1.0-0.6*mar);
  alb += 0.22*craters(q, 34.0, 0.25) * (1.0-0.6*mar);
  // bright rayed craters: Tycho, Copernicus, Kepler
  vec2 ty = q - vec2(-0.13, -0.62); float tr = length(ty);
  float rays = pow(abs(sin(atan(ty.y, ty.x)*9.0 + 3.0*fbm3(ty*6.0))), 18.0) * smoothstep(0.42, 0.05, tr);
  alb += 0.12*rays + 0.25*smoothstep(0.035, 0.0, tr);
  vec2 cp = q - vec2(-0.30, 0.17); float cr = length(cp);
  alb += 0.07*pow(abs(sin(atan(cp.y, cp.x)*7.0 + 2.0*fbm3(cp*8.0))), 14.0)*smoothstep(0.22, 0.03, cr) + 0.18*smoothstep(0.025, 0.0, cr);
  vec2 kp = q - vec2(-0.58, 0.12); float kr = length(kp);
  alb += 0.05*pow(abs(sin(atan(kp.y, kp.x)*6.0 + 2.0*fbm3(kp*8.0))), 14.0)*smoothstep(0.15, 0.02, kr) + 0.14*smoothstep(0.018, 0.0, kr);
  return alb;
}

// The moon is the eye. The whole sphere is an eyeball under a skin of lunar crust; the crust's seam runs
// across the full disc, limb to limb. Closed (uEye 0), the seam is a faint crease, and when uFoldWave is up
// the cornea can be seen rolling under the skin, following uGaze. Opening, the crust peels back toward the
// top and bottom limbs as two lids, and the eyeball fills the disc: a pale wet sclera that is still the
// moon (its maria ghosting through), veins reaching in from the corners, an iris over a third of the sphere
// and a pupil that is a hole onto stars. uGaze turns the eye on its sphere (the iris foreshortens);
// uPupil is the pupil's radius as a fraction of the iris; uIrisLook 0 emerald, 1 lunar grey with an
// emerald ring round the pupil, 2 lunar grey.
vec3 moonSurface(vec2 q, out float eyeMask){
  eyeMask = 0.;
  float r2 = dot(q,q); float z = sqrt(max(1.-r2, 0.));
  vec3 n = vec3(q, z);

  vec3 g = normalize(vec3(uGaze, 1.0));
  float A = acos(clamp(dot(n, g), -1.0, 1.0));
  const float AI = 0.67;                       // the iris: 38 deg of the sphere (62 % of the disc's width)
  float sAI = sin(AI);

  // the cornea under the closed skin (shot 12): a convex lump where the eye points, moving in jerks.
  // It magnifies the surface over it, stretching the craters, and is lit from the upper left.
  vec2 cq = g.xy;
  vec2 dv = q - cq;
  float R0 = 0.30;
  float hB = uFoldWave * (1.0 - uEye) * exp(-1.6*dot(dv, dv)/(R0*R0));
  vec2 qa = cq + dv*(1.0 - 0.45*hB);
  float alb = lunarAlb(qa, z);
  vec2 grad = hB * (-3.2*dv/(R0*R0));
  alb *= 1.0 + 0.70*dot(-grad*R0, normalize(vec2(-0.6, 0.8)));

  // the seam, and the lids' margins: both meet the limb at the corners (x = -1 and +1).
  // Open, the upper lid hangs low over the iris (a predator's stare) and rides up when the eye looks up.
  float w = sqrt(max(1.0 - q.x*q.x, 0.0));
  float seam = -0.05*w + 0.10*hB*sign(dv.y + 0.5*R0) + uFoldWave*0.010*sin(q.x*9.0 - uTime*4.0)*w;
  float Au = clamp(0.84 + 1.1*uGaze.y, 0.60, 0.97) * uEye;
  float Al = 0.82 * pow(uEye, 1.3);
  float rag = smoothstep(0.0, 0.08, uEye)*w;
  float yU = seam + Au*w + 0.045*rag*(fbm3(vec2(q.x*13.0, 2.0)) - 0.5) + 0.012*rag*(vnoise(vec2(q.x*60.0, 5.0)) - 0.5);
  float yL = seam - Al*w + 0.036*rag*(fbm3(vec2(q.x*11.0, 8.0)) - 0.5) + 0.012*rag*(vnoise(vec2(q.x*55.0, 9.0)) - 0.5);
  float dU = q.y - yU, dL = yL - q.y;            // > 0 on the lids, < 0 inside the eye

  // closed: one long crease across the disc, a rounded upper lip, a shaded lower lip
  float foldA = uFold * pow(w, 0.6);
  float dy = q.y - seam;
  float cw = 0.008 + 0.006*uFoldWave;
  float closedTerm = -(0.22+0.14*uFoldWave)*exp(-pow(dy/cw,2.0)) + 0.07*exp(-pow((dy-0.020)/0.012,2.0)) - 0.07*exp(-pow((dy+0.020)/0.014,2.0));
  float corner = smoothstep(0.7, 0.98, abs(q.x));
  closedTerm += -0.06*corner*pow(abs(sin(dy*170.0 + q.x*9.0)), 6.0) * exp(-abs(dy)/0.05);
  // open: the crust bunched into a thick, torn, wrinkled rim along each margin, raw and dark red underneath
  float lidU = max(dU, 0.0), lidL = max(dL, 0.0);
  float dm = min(lidU + step(dU, 0.0)*9.0, lidL + step(dL, 0.0)*9.0);   // distance onto the nearer lid
  float rimTerm = 0.17*exp(-pow((dm - 0.050)/0.024, 2.0)) - 0.16*exp(-pow((dm - 0.105)/0.028, 2.0));
  float wrink = pow(abs(sin(dm*150.0 + 5.0*fbm3(q*vec2(9.0, 3.0)))), 5.0) * exp(-dm/0.14);
  float openTerm = rimTerm * (0.5 + 1.0*fbm3(vec2(q.x*7.0, dm*20.0))) - 0.14*wrink;
  float o = smoothstep(0.0, 0.12, uEye);
  alb += mix(foldA*closedTerm, openTerm, o);
  vec3 col = vec3(alb) * mix(vec3(1.0), vec3(0.93, 0.97, 1.02), 0.6);
  float raw = o * exp(-pow(dm/0.028, 2.0));
  col = mix(col, vec3(0.16, 0.035, 0.03) * (0.6 + 0.8*fbm3(q*40.0)), 0.9*raw);

  if (uEye > 0.0 && dU < 0.0 && dL < 0.0) {
    eyeMask = 1.0;
    // polar coordinates on the sphere round the gaze: rho 1 at the iris's rim
    float rho = A / AI;
    vec3 e1 = normalize(cross(vec3(0.0, 1.0, 0.0), g)); vec3 e2 = cross(g, e1);
    float phi = atan(dot(n, e2), dot(n, e1));
    vec2 dir = vec2(cos(phi), sin(phi));
    float lun = alb / 0.68;                      // the moon's own map, carried over the eye

    // the sclera: the moon itself, wet, a shade darker than its dust, flushed red toward the rim, with
    // hair-thin red-black capillaries that run in from the rim and taper toward the iris
    vec3 sclera = vec3(alb * alb * 1.08) * vec3(0.95, 0.90, 0.85);   // the maria darker on the wet eye
    sclera *= mix(vec3(1.0), vec3(0.85, 0.48, 0.42), smoothstep(1.15, 2.3, rho) * 0.75);
    float rr = log(max(rho, 1e-3));
    vec2 wv = vec2(fbm3(dir*5.0 + rr*2.0), fbm3(dir*5.0 - rr*2.0 + 3.0));
    float vt = 1.0 - abs(2.0*fbm3(dir*11.0 + vec2(rr*1.4, 0.0) + 1.2*wv) - 1.0);   // trunks
    float vc = 1.0 - abs(2.0*fbm3(dir*29.0 + vec2(rr*3.0, 2.0) + 1.6*wv) - 1.0);   // capillaries
    float taper = smoothstep(1.02, 1.8, rho);
    float veins = smoothstep(0.955 - 0.05*taper, 0.990, vt) + 0.8*smoothstep(0.972 - 0.03*taper, 0.995, vc) * smoothstep(1.15, 1.9, rho);
    veins = clamp(veins, 0.0, 1.0) * smoothstep(1.0, 1.12, rho);
    sclera = mix(sclera, vec3(0.09, 0.012, 0.010), 0.9*veins);
    float cornerK = smoothstep(0.66, 0.97, abs(q.x));
    sclera = mix(sclera, vec3(0.20, 0.05, 0.045) * (0.7 + 0.6*fbm3(q*30.0)), 0.85*cornerK);   // the raw corners

    // the iris: engraved, branching fibres like roots, the moon's craters and maria through it
    vec2 wi = vec2(fbm3(dir*6.0 + rho*3.0), fbm3(dir*6.3 - rho*2.0 + 5.0));
    float fA = fbm3(dir*18.0 + vec2(rho*2.4, 0.0) + 1.1*wi);
    float fibres = smoothstep(0.80, 0.985, 1.0 - abs(2.0*fA - 1.0));
    float fB = fbm3(dir*52.0 + vec2(rho*5.0, 1.0) + 1.4*wi);
    float fine = smoothstep(0.86, 0.99, 1.0 - abs(2.0*fB - 1.0));
    float crypts = smoothstep(0.56, 0.68, fbm3(dir*8.0 + vec2(rho*7.0, 2.0))) * smoothstep(0.28, 0.42, rho) * smoothstep(0.95, 0.72, rho);
    float colR = 0.42 + 0.08*(vnoise(dir*9.0 + 4.0) - 0.5)*2.0;                         // the ragged collarette
    float collar = exp(-pow((rho - colR)/0.035, 2.0));
    float tex = (0.22 + 0.85*fibres + 0.40*fine + 0.25*collar) * mix(1.0, lun, 0.5);
    vec3 iris;
    if (uIrisLook < 0.5) {
      iris = C_EMERALD * 1.7 * tex;
    } else {
      iris = vec3(0.62, 0.66, 0.70) * tex;
      if (uIrisLook < 1.5) iris = mix(iris, C_EMERALD * 1.8 * tex, smoothstep(colR + 0.05, colR - 0.08, rho) * 0.8);
    }
    iris *= 1.0 - 0.80*crypts;
    iris *= mix(1.0, 0.08, smoothstep(0.82, 1.0, rho));                                // thick dark limbal ring

    // the pupil: black, a hole, a little ragged; a few faint stars deep inside
    float pj = uPupil * (1.0 + 0.12*(vnoise(dir*7.0 + vec2(uTime*0.25, 0.0)) - 0.5));
    vec3 hole = vec3(0.002, 0.003, 0.006);
    vec3 sp = (n - 0.8*g)*650.0; float hs = hash13(floor(sp));
    if (hs > 0.9975) hole += vec3(0.45, 0.52, 0.65) * smoothstep(0.34, 0.0, length(fract(sp) - 0.5)) * pow((hs - 0.9975)/0.0025, 2.0);
    float ruff = exp(-pow((rho - pj - 0.03)/0.025, 2.0));
    float inPupil = smoothstep(pj + 0.014, pj - 0.014, rho);

    vec3 eye = rho < 1.0 ? iris : sclera * mix(0.55, 1.0, smoothstep(1.0, 1.10, rho));  // shadowed just outside the rim
    eye *= 1.0 - 0.55*ruff;
    eye = mix(eye, hole, inPupil);

    // wet strands of tissue across the opening: stretched, sagging, snapping before it is half open
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      float sx = -0.80 + 1.6*hash12(vec2(fi, 3.7));
      float snapAt = 0.26 + 0.30*hash12(vec2(fi, 8.1));
      float alive = 1.0 - smoothstep(snapAt - 0.05, snapAt, uEye);
      if (alive <= 0.0) continue;
      float k = clamp((q.y - yL) / max(yU - yL, 1e-4), 0.0, 1.0);
      float sag = (0.05 + 0.06*(1.0 - alive))*sin(k*3.14159)*(hash12(vec2(fi, 1.3)) - 0.5)*2.0;
      float wdt = (0.020 + 0.018*hash12(vec2(fi, 5.5))) * (1.0 - 0.45*sin(k*3.14159)) * mix(0.4, 1.0, alive);
      float sd = abs(q.x - sx - sag);
      float strand = smoothstep(wdt, wdt*0.2, sd) * alive;
      vec3 sc = vec3(0.26, 0.15, 0.14) * (0.6 + 0.4*k) + vec3(0.60) * smoothstep(wdt*0.30, 0.0, abs(sd - wdt*0.40));
      eye = mix(eye, sc, strand * 0.85);
    }

    // the lids overhang it: deep shadow under the upper, less over the lower; wet lines along both margins
    float shade = mix(0.10, 1.0, smoothstep(0.0, 0.20, -dU)) * mix(0.35, 1.0, smoothstep(0.0, 0.09, -dL));
    eye *= shade;
    eye += vec3(0.24, 0.20, 0.20) * exp(-pow((-dL - 0.010)/0.005, 2.0));
    eye += vec3(0.09) * exp(-pow((-dU - 0.014)/0.006, 2.0));
    // a sphere: the wet eyeball darkens toward its edge; on its tear film, a faint sheen and the line of the
    // sea's horizon curving across its lower half (no single round highlight)
    eye *= 0.40 + 0.60*pow(z, 0.8);
    float hz = q.y + 0.30 - 0.20*q.x*q.x;
    eye += vec3(0.07, 0.08, 0.09) * exp(-pow(hz/0.035, 2.0)) * (1.0 - inPupil*0.5);
    eye += vec3(0.04) * smoothstep(0.0, 0.25, hz) * exp(-length(q - vec2(-0.2, 0.25))/0.35);
    float edge = smoothstep(0.0, 0.006, min(-dU, -dL));
    col = mix(col, eye, edge);
  }
  return col * (0.86 + 0.14*z);
}

// The night sky in direction d, with the moon whose centre is m.
vec3 skyColor(vec3 d, vec3 m, float withMoon){
  float h = d.y;
  vec3 hm = normalize(vec3(m.x, 0.0, m.z));
  vec3 hd = normalize(vec3(d.x, 0.0, d.z) + 1e-5);
  float toward = pow(max(dot(hd, hm), 0.0), 3.0);
  vec3 col = mix(C_MIDNIGHT*0.62, C_ABYSS*0.85, smoothstep(0.0, 0.55, h));
  col += C_MIDNIGHT * 0.45 * exp(-max(h,0.0)/0.07) * (0.35 + 0.65*toward);
  float cm = dot(d, m);
  col += C_SILVER * 0.020 * pow(max(cm,0.0), 10.0);
  col *= uSkyInt;

  // stars: sparse, fewer near the bright moon and near the horizon
  vec3 sp = d*420.0; vec3 cell = floor(sp); float hs = hash13(cell);
  if (hs > 0.9972 && h > 0.0) {
    vec3 f = fract(sp) - 0.5;
    float s = smoothstep(0.32, 0.0, length(f)) * (hs - 0.9972)/0.0028;
    float wash = smoothstep(0.990, 0.9996, cm);
    col += vec3(0.75, 0.82, 0.95) * s * 0.55 * uStarInt * (1.0-wash) * smoothstep(0.0, 0.12, h);
  }

  // clouds: a few thin wisps near the moon; drawn into streaks toward it as it nears
  vec3 rr = normalize(cross(m, vec3(0.0,1.0,0.0)));
  vec3 uu = cross(rr, m);
  vec2 w = vec2(dot(d, rr), dot(d, uu));
  float wr = length(w) + 1e-4;
  float n1 = fbm(w*vec2(5.0, 16.0) + vec2(uTime*0.004, 3.0));
  float n2 = fbm(vec2(atan(w.y, w.x)*6.0, log(wr)*2.0 - uTime*0.35*uCloudPull));
  float n = mix(n1, n2, uCloudPull);
  float mask = exp(-wr/(0.22 + 0.25*uCloudPull)) * step(0.0, cm) * smoothstep(-0.02, 0.06, h);
  float dens = smoothstep(0.52, 0.80, n) * mask * uCloudAmt;
  vec3 cloudCol = mix(C_MIDNIGHT*0.6*uSkyInt, C_SILVER*0.32*uSkyInt*uMoonInt, exp(-wr/0.12));

  if (withMoon > 0.5) {
    float sr = sin(uMoonRad);
    float a = acos(clamp(cm, -1.0, 1.0));
    // restrained halation round the disc
    col += C_SILVER * uHaloInt * (0.30*exp(-max(a - uMoonRad, 0.0)/(uMoonRad*0.35)) + 0.06*exp(-a/(uMoonRad*5.0)) + 0.012*exp(-a/0.35));
    if (cm > 0.0 && a < uMoonRad*1.02) {
      vec2 q = w / sr;
      float em;
      vec3 mc = moonSurface(q, em) * uMoonInt;
      float aa = smoothstep(1.0, 0.985, length(q));
      col = mix(col, mc, aa);
    }
    // thin over the disc itself, so the surface (and the fold) still reads
    dens *= mix(0.18, 1.0, smoothstep(uMoonRad*0.95, uMoonRad*1.8, a));
  }
  col = mix(col, cloudCol, dens*0.85);
  return col;
}
`;

// Sky dome: a big sphere drawn behind everything.
export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
  vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;
export const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
` + COMMON + `
void main(){
  vec3 d = normalize(vDir);
  vec3 col = skyColor(d, uMoonDir, 1.0);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// The sea. A polar grid follows the camera; waves are evaluated in world space so nothing swims.
export const SEA_VERT = /* glsl */ `
uniform vec4 uW[4];   // dir.xy, k, amp
uniform vec4 uWp[4];  // omega, phase
uniform float uSwell;
uniform float uTime2;
varying vec3 vWorld;
uniform vec2 uMound;   // height, radius: the hill of water under the boat (shots 10-12)
float waveH(vec2 p){ float h=0.; for(int i=0;i<4;i++){ h += uW[i].w*sin(dot(uW[i].xy,p)*uW[i].z - uWp[i].x*uTime2 + uWp[i].y);} return h*uSwell + uMound.x*exp(-dot(p,p)/(uMound.y*uMound.y)); }
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y = waveH(wp.xz);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const SEA_FRAG = /* glsl */ `
uniform vec4 uW[4];
uniform vec4 uWp[4];
uniform float uSwell;
uniform float uRipple;
uniform float uTime2;
uniform float uReflYaw;     // the reflection's independent slide (shot 07)
uniform vec3 uPatchPos;     // an explicit moon-reflection patch on the water (overhead shot)
uniform vec4 uPatch;        // along, across, angle, amount
uniform float uUnder;       // camera below the surface
uniform sampler2D uReflTex; // the boat and the man reflected
uniform mat4 uReflMat;
uniform float uReflAmt;
uniform float uSpark;
uniform vec4 uSplash;       // xyz, radius: churned water
uniform float uSplashAmt;
varying vec3 vWorld;
` + COMMON + `
uniform vec2 uMound;
// the hull keeps the sea out: no water is drawn inside its outline (half-widths at 29 stations x 4 heights)
uniform mat4 uBoatInv;
uniform float uHullW[116];
uniform float uHullOn;
float hullW(vec2 xy){
  float f = clamp((xy.x + 2.1) / 4.2, 0.0, 1.0) * 28.0, g = clamp((xy.y + 0.12) / 0.12, 0.0, 3.0);
  int i = min(int(floor(f)), 27), j = min(int(floor(g)), 2); float u = f - float(i), v = g - float(j);
  float a = mix(uHullW[j*29 + i], uHullW[j*29 + i + 1], u), b = mix(uHullW[(j+1)*29 + i], uHullW[(j+1)*29 + i + 1], u);
  return mix(a, b, v);
}
vec2 waveG(vec2 p){ vec2 g=vec2(0.); for(int i=0;i<4;i++){ float ph = dot(uW[i].xy,p)*uW[i].z - uWp[i].x*uTime2 + uWp[i].y; g += uW[i].w*uW[i].z*cos(ph)*uW[i].xy; } return g*uSwell + uMound.x*exp(-dot(p,p)/(uMound.y*uMound.y))*(-2.0/(uMound.y*uMound.y))*p; }
vec2 noiseG(vec2 p){ float e=0.07; return vec2(vnoise(p+vec2(e,0.))-vnoise(p-vec2(e,0.)), vnoise(p+vec2(0.,e))-vnoise(p-vec2(0.,e)))/(2.*e); }
vec3 rotY(vec3 v, float a){ float c=cos(a), s=sin(a); return vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z); }
void main(){
  vec3 P = vWorld;
  if (uHullOn > 0.5 && uUnder < 0.5) {
    vec3 L = (uBoatInv * vec4(P, 1.0)).xyz;
    if (abs(L.y) < 0.3 && abs(L.x) < 2.1 && abs(L.z) < hullW(L.xy) - 0.004) discard;
  }
  float dist = length(cameraPosition - P);
  vec2 g = waveG(P.xz);
  float lod = exp(-dist/90.0);
  vec2 rg = vec2(0.);
  if (uRipple > 0.001) {
    rg += 0.060*noiseG(P.xz*1.6 + vec2(uTime2*0.35, uTime2*0.21));
    rg += 0.030*noiseG(P.xz*4.3 - vec2(uTime2*0.55, -uTime2*0.4)) * lod;
    rg += 0.018*noiseG(P.xz*11.0 + vec2(uTime2*0.9, uTime2*0.7)) * lod * lod;
  }
  float churn = uSplashAmt * smoothstep(uSplash.w, uSplash.w*0.2, length(P.xz - uSplash.xz));
  rg = rg*uRipple + churn*0.25*noiseG(P.xz*3.0 + uTime2*2.0);
  vec3 N = normalize(vec3(-(g.x + rg.x), 1.0, -(g.y + rg.y)));
  vec3 V = normalize(cameraPosition - P);
  vec3 mW = rotY(uMoonDir, uReflYaw);
  vec3 col;
  float alphaOut = 1.0;
  if (uUnder < 0.5) {
    vec3 R = reflect(-V, N);
    if (R.y < 0.0) R.y = -R.y*0.3;
    R = normalize(R);
    float fres = 0.02 + 0.98*pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 refl = skyColor(R, mW, 1.0);
    // the boat and the man, reflected
    vec4 rp = uReflMat * vec4(P, 1.0);
    vec2 ruv = rp.xy/rp.w + N.xz*0.04;
    vec4 ro = texture2D(uReflTex, ruv);
    refl = mix(refl, ro.rgb, ro.a*uReflAmt);
    vec3 deep = C_ABYSS*0.22*uSkyInt + C_MIDNIGHT*0.05*max(dot(N, vec3(0,1,0)),0.0)*uSkyInt;
    col = mix(deep, refl, fres);
    // glitter: small facets catching the moon
    vec2 cell = floor(P.xz*3.2);
    float hr = hash12(cell);
    vec3 Ns = normalize(N + 0.22*vec3(hash12(cell+1.7)-0.5, 0.0, hash12(cell+9.2)-0.5));
    float sp = pow(max(dot(reflect(-V, Ns), mW), 0.0), 900.0) * step(0.55, hr);
    col += C_SILVER * sp * uSpark * uMoonInt * 0.9 * smoothstep(0.0, 0.02, mW.y);
    // explicit silver patch (the reflection sliding on its own, seen from above)
    if (uPatch.w > 0.0) {
      vec2 lp = P.xz - uPatchPos.xz; float ca=cos(uPatch.z), sa=sin(uPatch.z);
      lp = vec2(ca*lp.x + sa*lp.y, -sa*lp.x + ca*lp.y);
      float e = exp(-(lp.x*lp.x/(uPatch.x*uPatch.x) + lp.y*lp.y/(uPatch.y*uPatch.y)));
      // not a blob: short silver dashes, scattered (not on a grid) and laid along its slide, flickering as the facets
      // turn, over a faint sheen
      vec2 sc = vec2(lp.x*2.2 + uTime2*0.6, lp.y*16.0);
      vec2 ci = floor(sc);
      vec2 fc = fract(sc) - 0.5 - 0.55*(hash22(ci + 3.1) - 0.5);
      float on = step(0.66, hash12(ci + floor(uTime2*7.0 + hash12(ci)*7.0)*1.31));
      float dash = smoothstep(0.42, 0.12, abs(fc.x)) * smoothstep(0.5, 0.12, abs(fc.y));
      float gl = 0.12 + 0.12*vnoise(P.xz*5.0 + vec2(uTime2*1.3, -uTime2*0.9)) + 1.9*on*dash;
      col += C_SILVER * e * gl * uPatch.w * 1.4;
      // a few of the same flecks round it: the water reads as moving water, not a void
      float e2 = exp(-(lp.x*lp.x/(5.0*uPatch.x*uPatch.x) + lp.y*lp.y/(5.0*uPatch.y*uPatch.y)));
      col += C_SILVER * e2 * on * dash * step(0.82, hash12(ci + 5.3)) * uPatch.w * 0.45;
    }
    { // rain on the sea: small round splashes that come and go
      vec2 rc = P.xz*9.0; vec2 ci = floor(rc); float ph = floor(uTime2*10.0);
      float on = step(0.82, hash12(ci + ph*1.37));
      float dd = length(fract(rc) - 0.5 - 0.3*(hash22(ci + ph) - 0.5));
      col += C_SILVER * churn * uSkyInt * 0.22 * on * smoothstep(0.16, 0.0, dd);
    }
  } else {
    // seen from below: Snell's window, then total internal reflection
    vec3 Nb = -N;
    vec3 I = -V;
    vec3 T = refract(I, Nb, 1.33);
    float cosI = dot(I, vec3(0,1,0));
    // the underside must read as a surface: a moving ceiling of silver-blue ripples, brightest at the window's rim
    float rip = vnoise(P.xz*1.6 + vec2(uTime2*0.35, -uTime2*0.22)) * 0.6 + vnoise(P.xz*4.3 - vec2(uTime2*0.6, uTime2*0.4)) * 0.4;
    float caus = pow(smoothstep(0.45, 0.95, rip), 2.0);
    float rim = exp(-pow((acos(clamp(cosI, -1.0, 1.0)) - 0.848)/0.06, 2.0)); // 48.6 deg from straight up: the edge of Snell's window
    if (dot(T,T) > 0.0) {
      // the sky above, softened and dimmed by the moving surface; a little moonlight caustic on top
      vec3 sk = skyColor(normalize(T + 0.06*vec3(N.x, 0.0, N.z)), mW, 1.0);
      col = mix(sk, vec3(dot(sk, vec3(0.33))), 0.35) * 1.1 + C_MIDNIGHT*0.22 + C_SILVER*caus*0.05*uMoonInt;
      alphaOut = 0.62;
    } else {
      // total internal reflection: the dark water mirrored, with moonlit ripples moving across it
      col = C_ABYSS*0.35 + C_MIDNIGHT*(0.18 + 0.55*rip) + C_SILVER*caus*0.06;
    }
    col += C_SILVER * rim * 0.20;
    float fogd = 1.0 - exp(-dist*0.11);
    col = mix(col, vec3(0.003, 0.008, 0.014), fogd);
    alphaOut = mix(alphaOut, 1.0, fogd);
  }
  gl_FragColor = vec4(col, alphaOut);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Final pass: grain, a touch of vignette, the grade kept close to monochrome silver and blue-black.
export const FINISH_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uGrain;
uniform float uFade;
varying vec2 vUv;
float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec4 c = texture2D(tDiffuse, vUv);
  vec2 q = vUv - 0.5;
  float vig = 1.0 - 0.28*dot(q*vec2(1.2,1.0), q*vec2(1.2,1.0))*2.0;
  vec3 col = c.rgb * vig;
  float lum = dot(col, vec3(0.299,0.587,0.114));
  float g = (h(vUv*vec2(1920.0,1080.0) + fract(uTime*7.13)*317.0) - 0.5);
  col += g * uGrain * (0.35 + 0.65*sqrt(max(lum,0.0)));
  col *= uFade;
  gl_FragColor = vec4(col, 1.0);
}`;
