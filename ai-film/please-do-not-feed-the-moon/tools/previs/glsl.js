// Shared GLSL for the previs: noise, the night sky, the moon (closed, folding, open eye).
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
uniform vec2 uGaze;        // iris offset, in eye units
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

// The moon's surface in disc coordinates q (unit disc, +y up as seen from Earth).
vec3 moonSurface(vec2 q, out float eyeMask){
  eyeMask = 0.;
  float r2 = dot(q,q); float z = sqrt(max(1.-r2, 0.));
  // dark maria, placed roughly where the real near side has them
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
  float alb = mix(0.86, 0.46, mar);
  alb *= 0.90 + 0.20*fbm3(q*18.0);
  alb += craters(q, 14.0, 0.35) * (1.0-0.6*mar);
  alb += 0.6*craters(q, 34.0, 0.25) * (1.0-0.6*mar);
  // Tycho and its rays in the southern highlands
  vec2 ty = q - vec2(-0.13, -0.62); float tr = length(ty);
  float rays = pow(abs(sin(atan(ty.y, ty.x)*9.0 + 3.0*fbm3(ty*6.0))), 18.0) * smoothstep(0.42, 0.05, tr);
  alb += 0.10*rays + 0.25*smoothstep(0.035, 0.0, tr);

  // ---- the fold, and the eye that opens in it ----
  vec2 c = vec2(0.0, 0.30);
  float halfLen = 0.40;
  float t = (q.x - c.x)/halfLen;
  float inside = step(abs(t), 1.0);
  float lid = max(1.0 - t*t, 0.0);
  float wave = uFoldWave * 0.018 * sin(t*7.0 - uTime*3.2) * lid;
  float crease = c.y - 0.012*lid + wave;          // the closed line, slightly curved
  float dy = q.y - crease;
  float H = uEye * 0.092 * pow(lid, 0.85);        // half-height of the open eye
  float foldA = uFold * inside * sqrt(lid);
  // closed: a soft crease with a rounded upper lip and a shaded lower lip
  float cw = 0.009 + 0.006*uFoldWave;
  float closedTerm = -(0.20+0.12*uFoldWave)*exp(-pow(dy/cw,2.0)) + 0.07*exp(-pow((dy-0.020)/0.012,2.0)) - 0.07*exp(-pow((dy+0.020)/0.014,2.0));
  // fine wrinkles at the corners
  float corner = smoothstep(0.65, 1.0, abs(t)) * inside;
  closedTerm += -0.05*corner*pow(abs(sin(dy*180.0 + t*6.0)), 6.0) * exp(-abs(dy)/0.04);
  // lids thicken as it opens
  float lidFold = -0.10*exp(-pow((abs(dy) - H - 0.030)/0.012, 2.0)) + 0.05*exp(-pow((abs(dy) - H - 0.050)/0.012, 2.0));
  alb += mix(foldA*closedTerm, (uEye>0.0 ? inside*lid*(lidFold*smoothstep(0.0,0.3,uEye)) : 0.0), smoothstep(0.0, 0.25, uEye));
  vec3 col = vec3(alb) * mix(vec3(1.0), vec3(0.93, 0.97, 1.02), 0.6);

  if (uEye > 0.0 && inside > 0.5 && abs(dy) < H) {
    eyeMask = 1.0;
    vec2 e = vec2(q.x - c.x, q.y - crease) - uGaze*0.03;
    float er = length(e);
    float edge = smoothstep(H, H*0.55, abs(dy));          // dark under the lids
    // wet, pale grey-cream eyeball with faint veins toward the corners
    vec3 sclera = vec3(0.70, 0.66, 0.58);
    float vein = pow(abs(sin(fbm3(e*vec2(30.0,60.0))*14.0)), 30.0) * smoothstep(0.05, 0.35, abs(e.x));
    sclera = mix(sclera, vec3(0.45,0.25,0.22), 0.35*vein);
    sclera *= 0.55 + 0.45*smoothstep(0.42, 0.0, abs(e.x));
    // the iris: deep emerald with fibres and crypts, a darker limbal ring
    float ir = 0.078, pr = 0.030;
    float ang = atan(e.y, e.x);
    float fib = fbm3(vec2(ang*9.0, er*55.0));
    vec3 iris = C_EMERALD * (0.55 + 0.9*fib) * 2.2;
    iris = mix(iris, C_EMERALD*0.35, smoothstep(ir*0.72, ir, er));       // limbal ring
    iris = mix(iris, iris*0.45, smoothstep(0.55, 0.85, vnoise(vec2(ang*5.0, er*30.0))) * smoothstep(pr, ir, er)); // crypts
    vec3 eye = er < ir ? iris : sclera;
    eye = mix(eye, vec3(0.012), smoothstep(pr*1.05, pr*0.85, er));       // pupil
    // one small soft reflection of sunlight on the wet surface
    eye += vec3(0.9) * smoothstep(0.016, 0.0, length(e - vec2(-0.028, 0.026)));
    eye *= mix(0.25, 1.0, edge);
    // wet line along the lower lid
    eye += 0.25*exp(-pow((dy + H*0.92)/0.006, 2.0)) * lid;
    col = mix(col, eye, smoothstep(H, H*0.9, abs(dy)));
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
vec2 waveG(vec2 p){ vec2 g=vec2(0.); for(int i=0;i<4;i++){ float ph = dot(uW[i].xy,p)*uW[i].z - uWp[i].x*uTime2 + uWp[i].y; g += uW[i].w*uW[i].z*cos(ph)*uW[i].xy; } return g*uSwell + uMound.x*exp(-dot(p,p)/(uMound.y*uMound.y))*(-2.0/(uMound.y*uMound.y))*p; }
vec2 noiseG(vec2 p){ float e=0.07; return vec2(vnoise(p+vec2(e,0.))-vnoise(p-vec2(e,0.)), vnoise(p+vec2(0.,e))-vnoise(p-vec2(0.,e)))/(2.*e); }
vec3 rotY(vec3 v, float a){ float c=cos(a), s=sin(a); return vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z); }
void main(){
  vec3 P = vWorld;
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
      float gl = 0.45 + 0.35*vnoise(P.xz*7.0 + vec2(uTime2*1.3, -uTime2*0.9)) + 0.7*step(0.86, hash12(floor(P.xz*28.0 + floor(uTime2*12.0)*3.7)));
      col += C_SILVER * e * gl * uPatch.w * 1.6;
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
    if (dot(T,T) > 0.0) {
      col = skyColor(normalize(T), mW, 1.0) * 1.8 + C_MIDNIGHT*0.06;
      alphaOut = 0.55; // what is above the water shows dimly through Snell's window
    } else {
      col = C_ABYSS*0.25;
    }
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
