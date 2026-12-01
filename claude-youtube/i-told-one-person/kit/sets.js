/* SEVEN DAYS OF NO · SETS kit (global SETS)
   Backgrounds drawn in the look of design/refs: flat fills, even dark outlines, one darker flat shadow shape per surface,
   warm peach walls with big soft light shapes, sunset windows, teal and blue accents.
   Palette and line widths come from the Characters kit (POV.C, POV.LW) when it is loaded; a copy is kept as a fallback.

   Every set:  const S = SETS.office(g, opts)  draws the full 1920x1080 frame and returns
     { floorY, wallY, zoom, anchors: {name: {x, y, s}}, anchorsSet, toScreen(x,y), apply(g), tint }
   anchors are in the coordinate space g had when the set was called (camera applied); s is the suggested figure
   scale there (1 = an 800 px tall standing figure) times the camera zoom. apply(g) applies the same camera so a
   figure can be drawn in set coordinates. tint is a multiply colour suggestion for figures (null = none).
   opts.cam = {x, y, zoom}: the set point kept at the frame centre and the zoom (>= 1, clamped to the set's edges).
   SETS.<name>Front(g, opts) draws the pieces a character stands behind (same opts, same camera).
   Static layers are cached on offscreen canvases keyed by the static opts; live parts (clock hands, panels, text)
   are drawn every frame. Await SETS.ready() once before the first frame (it loads the embedded font).

   YOU'VE CHANGED additions (all backward compatible: every older set, screen and card draws pixel-identically). Details sit by each piece.
   Sets (SETS.<name>(g, o) -> {floorY, anchors, tint, ...}, o.cam as above; <name>Front where something stands in front of figures):
     bedroom   o.tod 'night'|'day', o.lamp, o.phoneGlow 0..1, o.phone 'table'|'down'|false, o.clock ('11:00', '2:00'). Anchors pillow, lie
               (POV pose 'lie' there, facing -1, puts the head on the pillow), sitUp, bed (edge seat), standL, standR, door, phone, lamp,
               clock, window. bedroomFront = the duvet: covers a figure in pose 'lie' from the chest down (o.sitUp: the lap and legs of
               a figure sitting up); o.duvet 0..1 / o.duvetX, o.hump.
     atm       o.place 'street'|'lobby', o.screen 'welcome'|'cash'|'out' (OUT OF SERVICE), o.from + o.flip 0..1, o.cash, o.queue.
               Anchors atm {w, h of the screen}, slot, keypad, queue1..queue5 (facing right, toward it). atmFront (anchors only).
               SETS.atmScreen(g, x, y, w, h, {screen, from, flip, t}) draws the screen alone at any size.
     doorway   o.open 0..1, o.light, o.figure (POV opts, who 'stranger'; false: none) drawn as a silhouette at anchors.figure,
               o.reveal 0..1 (lit up), o.figureX/Y. Anchors figure, threshold, room. doorwayFront (anchors only).
     theatre   o.open 0..1 (curtains), o.banner: stage-meter options (or true) or a string. Anchors stage (s 0.56), stageL, stageR,
               banner. theatreFront: the front row of seats.
     SETS.dreamBubble(g, x, y, r, {t (grows 0..1), pop 0..1, from [x, y], time, cocktail}) -> {clip(g), outline(g), anchors: {chair
               {x, y, s, facing, rot}, sun, sea}, popped}: draw the hero inside B.clip, then B.outline.
   Phone screens (SETS.phoneScreen modes): 'chat' with o.group/o.topic or messages {who, text} (a group chat, 'Family'), 'lastSeen',
     'status', 'voiceNotes', 'flood' (piles up with o.t * o.rate, or o.n), 'silent', 'dm'. Text 48 px or more at scale 1.
   Cards (SETS.<card>(g, x, y, scale, o), or (g, o) with o.x/o.y/o.scale; o.k pops in, o.t = the card's action 0..1, o.time = idle
     motion; cards grow so titles stay >= 64 px and lines >= 48 px on screen; o.prop or o.minText 0 stops that for a prop card): stageMeter {lit, flash}, featurePopup {t}, memorySearch
     {query, t, year}, vibesMeter {t, tray}, translateCard {from, to}, memo {state 'unsent'|'sent', t}, groupsBoard {lit, shown} (returns
     anchors zone1..zone4), subscription {t}, permission {t}, oldDeal {t: tears}, updateWindow {t, tryRestart}, stepCard {n, title, lit, dim},
     apologyScroll {t, crumple}, invitation, volumeMeter {level}, loading {label 'OLD YOU'}, counter {n}, calendar {from, to, t, label},
     noLadder {rungs [{label, who, cross, lit}]} (returns slots), boundaryLine {t, w}, commentJar {n, comment}.
   Helpers: SETS.silhouette(g, draw, color, alpha), SETS.portrait(g, who, x, y, r, o) (a cast member's head in a round slot).
   Test pages: src/SETS_youve_<group>.html (bedroom, atm, doorway, theatre, dream, phones, cards?p=1..11) -> frames/SET_youve_*.png.

   I TOLD ONE PERSON additions (all backward compatible: every older set, screen and card draws pixel-identically; a wrapped set only
   changes when a new option is passed). Details sit by each piece, in the section at the end of this file.
   Sets ({floorY, anchors, tint, ...}, o.cam as above; <name>Front where something stands in front of figures):
     mirror    o.light 0..1 (1: the bulbs on; lower: a blue night), o.t (a drip). A bathroom seen as if you stand at the basin; the glass shows
               the room behind you. Draw the reflection inside S.clipGlass(g) (anchors.glass {x, y, w, h, r}; anchors.reflection, s 1),
               then mirrorFront: the counter, vessel basin, tap, cup and soap in front of the glass and a sheen over it. Anchors also basin,
               tap, light, towel, you (the real you from behind, cut by the frame: draw after mirrorFront).
     church    o.view 'hall' (from the back: cross, two banners (a dove, a heart), arched windows, pendant lamps, a carpeted platform, lectern,
               keyboard, flowers, the aisle runner, three rows of teal folding chairs) | 'front' (the platform close, from the third row) |
               'group' (the reverse shot: the group faces you before empty chairs, the doors behind; the pastor's wife's back in front);
               o.glow 0..1 (warm prayer light, motes with o.t). Anchors front (the pastor's wife on the platform), lectern, steps, row1..row3
               (row1 = the front row; each with seats [{x, y, s, seat}]), aisle. churchFront: the chair backs (o.rows 1|2|3|[..], draw row by
               row far to near); in 'group' the platform edge (hides the group's feet; draw the pastor's wife, view 'back', after it).
     street    with o.tod 'day'|'night' or o.windows (or view 'houses'; also SETS.houses): five two-storey houses, a pavement, the road.
               o.windows 0..1 pops shutters, sashes and doors open one by one; o.lit 0..1 lights rooms at night (default 1). Anchors
               win1..win10, door1..door5 {x, y, s, k, clip} put a peeking neighbour's head in each opening (clip to it), then streetFront
               (frames, sills, shutters). S.windows, S.doors (arrays). SETS.street(g, {}) is still the Seven Days street.
     shop      o.sign (a board above the roof, 84 px; works on the old kiosk too), o.mine: true (your shop: fresh teal and cream, tidy shelves,
               a glazed door with an OPEN sign and a brass bell over it, bunting, balloons, plants; o.door 0..1, o.ring 0..1, o.open false).
               shopFront with o.mine: the counter (hides you from the waist down) and the door frame. Anchors (mine) stand (you behind the
               counter, s 0.66), seller, sellerFloor, customer (s 0.7, in front: after shopFront), door, enter (off right), bell, sign, counter.
     mapRoute  o.t (the hand-drawn map unrolls), o.stops [{label}] (5; YOU FRIEND BEDROOM SISTER CHURCH), o.route 0..1 (the dotted route; pins
               pop as it arrives), o.arrows 0..1 (arrows to everywhere from the last pin), o.hl, o.time. Anchors pin1..pin5, center; S.pins,
               S.at(u) -> {x, y, a} (walk the parcel along the route), S.stopU.
     bedroom   (You've Changed) o.clock: false hides the wall clock, o.clockX moves it (set px; default 1262). o.two: true adds a second sleeper: anchors.lie2 (behind and above anchors.lie, facing -1, pose 'lie'; draw
               the far sleeper first) and pillow2; bedroomFront with o.two covers both from the chest down.
   Cards (SETS.<card>(g, x, y, scale, o); titles >= 64 px, lines >= 48 px on screen, the card grows instead of shrinking):
     tracking  {lit 0..5 (the newest pulses with o.time), stops [{label, time}], title, stamp ('CONTENTS\nCHANGED'), stampK, seal (true =
               '100%'), sealK, empty (NOTHING TO TRACK), wide} -> rows [{x, y}]. Default stops ACCEPTED, BEDROOM 10:40 PM, DEPARTED, OUT FOR
               DELIVERY, DELIVERED. vault {t (swings shut, clunk), spin (spins open, papers fly), label}. lineup {n, numbers} (the height wall,
               5 FT to 7 FT; returns floorY, anchors slot1..slotN) and SETS.placard(g, x, y, text, s) (a number held up). busStop {text ('LAST
               STOP'), time} ((x, y) = the pole's foot). newspaper {masthead, headline, kicker, picture} -> picture rect. scales {tilt, left,
               right} (NOTHING TO GAIN / NOTHING TO LOSE). drawer {t (slides shut, padlock clicks, key turns), content(g, x, y, s)} -> inside.
               van {speed, time, door, content, facing, text ('EXPRESS')} -> door {x, y, s}. scooter {speed, time, box, content, facing} ->
               rack, seat. warningSign {label, time}. nameSign {text (blank by default), tumbleweed 0..1, groundY, time}.
     stepCard (reused) takes o.icon 'news' | 'moon' | 'scales' as well. calendar and commentJar are reused as they are.
   Test pages: src/SETS_told_<group>.html (mirror, church, street, shop, map, bedroom, cards?p=1..13) -> frames/SET_told_*.png. */
(function (global) {
  'use strict';
  const W = 1920, H = 1080, TAU = Math.PI * 2;

  // ---------------------------------------------------------------- palette and line widths
  const FALLBACK = {
    ink: '#1c1c1c', skin: '#FCEBCB', hoodie: '#3A8594', hoodieSh: '#2F7280', white: '#FFFFFF',
    officeWallSide: '#FCC374', officeWallSideSh: '#E9A46B', officeWallBack: '#FBEABF', officeWallBackSh: '#F1C6A3', officeFloor: '#FDB569', officeFloorShadow: '#DC9967',
    officeDesk: '#EE8E5C', officeDeskLeg: '#B4C9DC', officeMonitor: '#B6CEE6', officeChair: '#DE875B', officePot: '#B6D0EA', leaf: '#87A26A', leafSh: '#6F8C57',
    windowFrame: '#FBB973', glassTop: '#FDCDB0', glassLow: '#FFE3B5', cloud: '#FEE6CC', cloudBlue: '#C9D3E3',
    livWall: '#C19280', livWallSh: '#B28173', livLampLight: '#EFC995', livFloor: '#B9714B', livFloorShadow: '#9A5E4C', livRug: '#BE917A',
    sofa: '#A9684C', sofaMid: '#915647', sofaSh: '#764540', pillow: '#DA9855', pillowSh: '#BC8157', lampShade: '#FCB953', lampPole: '#9B8981',
    curtain: '#B98E7F', door: '#935A47', doorFrame: '#AE7156', table: '#CD8B5F', tableSh: '#9C6752', livPot: '#8085A7', livLeaf: '#5F7357',
    stBrickBldg: '#B5714A', stBrickWin: '#854C32', stTan: '#BD8249', stOrange: '#F5A454', stSky: '#FCE9A7', stPier: '#C2753E', stRight: '#E77944',
    stDoorFrame: '#C45831', stDoor: '#88553B', stDoorGlass: '#5E9695', stLedgeTop: '#F4D780', stLedgeFace: '#9F9079', stPave: '#FBE689', stPaveLine: '#D9C26E',
    stTree: '#81A73A', stTreeSh: '#6D9233', stTrunk: '#9D6B3B', stPost: '#A9A8A3', stShadow: '#E2BF69',
    phone: '#3D3F48', phoneScreen: '#BFE3F2', box: '#C9995F', boxSh: '#B0834E', boxTop: '#D8AC74', tape: '#E3C38E',
    bubRed: '#E37F78', bubGreen: '#77CC81', bubBlue: '#7BAFE1', bubYellow: '#F4BF54', badgeRed: '#E5534B', clockRim: '#A3ADB8', clockFace: '#FDFEFA',
    tintEvening: '#D2B9C2',
  };
  // set-only colours (sampled from the refs where they exist there)
  const X = {
    inkSoft: '#6B4426',      // window frames and wall corners are drawn in a warm brown in the refs
    cork: '#D79F6E', corkFrame: '#D3956A', note: '#FBF6EF', noteBlue: '#A0CFE1', noteYellow: '#F8E696', pin: '#E26B5B',
    picture: '#E39362', deskSh: '#D97C4F', terracotta: '#F2A264', terracottaSh: '#D9874D', keyboard: '#F3F7F8', wheel: '#464646', pole: '#5E6064',
    teal: '#3A8594', tealLight: '#7FC4C9', tealPale: '#BFE3E0', plain: '#9DCFC6',
  };
  function pal() { return Object.assign({}, FALLBACK, (global.POV && global.POV.C) || {}, X); }
  function lws() {
    const L = (global.POV && global.POV.LW) || { figure: 5, detail: 3.1, set: 3.5, setDetail: 2.4 };
    // big furniture a little heavier than POV.LW.set (refs: desk edges ~4 px at 1920), small things at POV.LW.set.
    return { big: +(L.set * 1.3).toFixed(2), small: L.set, detail: L.setDetail, arch: +(L.set * 0.8).toFixed(2), frame: L.figure + 1 };
  }
  let C = pal(), LW = lws(), INK = C.ink;
  function refresh() { C = pal(); LW = lws(); INK = C.ink; }

  // ---------------------------------------------------------------- colour helpers
  function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map(ch => ch + ch).join(''); const n = parseInt(c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function toHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function dark(a, k) { const A = hex(a); return toHex(A[0] * k, A[1] * k, A[2] * k); }
  function mulTo(base, target) { const A = hex(base), B = hex(target); return toHex(255 * B[0] / A[0], 255 * B[1] / A[1], 255 * B[2] / A[2]); }
  function rgba(a, al) { const A = hex(a); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + al + ')'; }

  // ---------------------------------------------------------------- deterministic PRNG
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  // ---------------------------------------------------------------- canvas and path helpers
  function mkCanvas(w, h) {
    if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    return new OffscreenCanvas(w, h);
  }
  function paint(g, fill, lw, ink) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw) { g.lineWidth = lw; g.strokeStyle = ink || INK; g.stroke(); }
  }
  function rectP(g, x, y, w, h) { g.beginPath(); g.rect(x, y, w, h); }
  function rrP(g, x, y, w, h, r) {
    const rr = Array.isArray(r) ? r : [r, r, r, r];
    const [a, b, c, d] = rr.map(v => Math.max(0, Math.min(v, w / 2, h / 2)));
    g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + w - b, y); g.arcTo(x + w, y, x + w, y + b, b); g.lineTo(x + w, y + h - c);
    g.arcTo(x + w, y + h, x + w - c, y + h, c); g.lineTo(x + d, y + h); g.arcTo(x, y + h, x, y + h - d, d); g.lineTo(x, y + a); g.arcTo(x, y, x + a, y, a); g.closePath();
  }
  function polyP(g, p, open) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (!open) g.closePath(); }
  function ellP(g, cx, cy, rx, ry) { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); }
  function line(g, x1, y1, x2, y2, lw, ink) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = lw; g.strokeStyle = ink || INK; g.stroke(); }
  // shape(): fill a path, lay one flat shadow shape inside it, then outline it.
  function shape(g, path, fill, lw, sh, shPath, ink) {
    path(); if (fill) { g.fillStyle = fill; g.fill(); }
    if (sh && shPath) { g.save(); path(); g.clip(); shPath(); g.fillStyle = sh; g.fill(); g.restore(); }
    if (lw) { path(); g.lineWidth = lw; g.strokeStyle = ink || INK; g.stroke(); }
  }
  function clipDo(g, path, fn, evenodd) { g.save(); path(); evenodd ? g.clip('evenodd') : g.clip(); fn(); g.restore(); }
  function soft(g, blur, fn) { g.save(); if (blur > 0) g.filter = 'blur(' + blur + 'px)'; fn(); g.restore(); }
  function overlay(g, op, fn) { g.save(); g.globalCompositeOperation = op; fn(); g.restore(); }
  // a soft-edged flat shape (light pools, floor shadows)
  function softFill(g, blur, colour, path, op) { g.save(); if (op) g.globalCompositeOperation = op; if (blur > 0) g.filter = 'blur(' + blur + 'px)'; path(); g.fillStyle = colour; g.fill(); g.restore(); }

  // ---------------------------------------------------------------- font (Nunito, SIL OFL, embedded at the end of this file)
  const FONT_FAMILY = "'Nunito', 'Inter', 'DejaVu Sans', sans-serif";
  function font(weight, px) { return weight + ' ' + px + 'px ' + FONT_FAMILY; }
  let fontState = 0, fontPromise = null;
  function ready() {
    if (fontPromise) return fontPromise;
    if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !SETS._fontData) { fontState = 2; fontPromise = Promise.resolve(); return fontPromise; }
    const ff = new FontFace('Nunito', 'url(data:font/woff2;base64,' + SETS._fontData + ')', { weight: '200 1000', style: 'normal' });
    fontPromise = ff.load().then(f => { document.fonts.add(f); fontState = 1; }).catch(() => { fontState = 2; });
    return fontPromise;
  }

  // ---------------------------------------------------------------- layer cache and camera
  const CACHE = new Map(); const CACHE_MAX = 10;
  function layer(key, res, draw) {
    const k = key + '@' + res + (fontState === 1 ? 'f' : 'n');
    let c = CACHE.get(k);
    if (c) { CACHE.delete(k); CACHE.set(k, c); return c; }
    c = mkCanvas(Math.round(W * res), Math.round(H * res));
    const lg = c.getContext('2d');
    lg.scale(res, res); lg.lineJoin = 'round'; lg.lineCap = 'round';
    refresh(); draw(lg);
    CACHE.set(k, c);
    while (CACHE.size > CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
    return c;
  }
  function camXf(cam) {
    const z = Math.max(1, (cam && cam.zoom) || 1);
    let cx = cam && cam.x != null ? cam.x : W / 2, cy = cam && cam.y != null ? cam.y : H / 2;
    const hw = W / 2 / z, hh = H / 2 / z;
    cx = Math.max(hw, Math.min(W - hw, cx)); cy = Math.max(hh, Math.min(H - hh, cy));
    return { z, ox: W / 2 - cx * z, oy: H / 2 - cy * z };
  }
  function resFor(z) { return z <= 1.001 ? 1 : z <= 1.5 ? 1.5 : 2; }
  // cache resolution from the full device scale: camera zoom times whatever transform g already has (SETS.fit, a shake)
  function devRes(g, xf) { const m = g.getTransform ? g.getTransform() : null; return resFor(xf.z * (m ? Math.hypot(m.a, m.b) : 1)); }
  // Blit a cached layer through the camera. Only the visible part of the source is drawn (device bounds, an optional
  // clip hint from SETS.call panels, and the layer's bbox), so zoom 1 is a 1:1 copy (~1 ms in headless Chromium);
  // a scaled blit costs more (~8 ms for a full frame), which is why front layers carry a bbox.
  let CLIP_HINT = null;
  function blit(g, xf, canvas, alpha, bbox) {
    const res = canvas.width / W;
    g.save(); g.transform(xf.z, 0, 0, xf.z, xf.ox, xf.oy);
    if (alpha != null) g.globalAlpha *= alpha;
    const m = g.getTransform ? g.getTransform() : null;
    if (!m || Math.abs(m.b) > 1e-9 || Math.abs(m.c) > 1e-9 || m.a <= 0 || m.d <= 0) {
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium'; g.drawImage(canvas, 0, 0, W, H); g.restore(); return;
    }
    const dev = CLIP_HINT || { x: 0, y: 0, w: g.canvas ? g.canvas.width : W, h: g.canvas ? g.canvas.height : H };
    const B = bbox || { x: 0, y: 0, w: W, h: H };
    let x0 = Math.max(B.x, 0, (dev.x - m.e) / m.a), y0 = Math.max(B.y, 0, (dev.y - m.f) / m.d);
    let x1 = Math.min(B.x + B.w, W, (dev.x + dev.w - m.e) / m.a), y1 = Math.min(B.y + B.h, H, (dev.y + dev.h - m.f) / m.d);
    if (x1 <= x0 || y1 <= y0) { g.restore(); return; }
    // snap the source rect to whole source pixels
    const px0 = Math.max(0, Math.floor(x0 * res)), py0 = Math.max(0, Math.floor(y0 * res));
    const px1 = Math.min(canvas.width, Math.ceil(x1 * res)), py1 = Math.min(canvas.height, Math.ceil(y1 * res));
    const k = 1 / res;
    let dx = m.a * px0 * k + m.e, dy = m.d * py0 * k + m.f, dw = m.a * (px1 - px0) * k, dh = m.d * (py1 - py0) * k;
    const oneToOne = Math.abs(dw - (px1 - px0)) < 1e-6 && Math.abs(dh - (py1 - py0)) < 1e-6;
    if (oneToOne) { dx = Math.round(dx); dy = Math.round(dy); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // 'low' = plain bilinear: ~6 ms for a full scaled frame here, against ~11 ms for 'medium' (mipmapped)
    g.imageSmoothingEnabled = !oneToOne; g.imageSmoothingQuality = 'low';
    g.drawImage(canvas, px0, py0, px1 - px0, py1 - py0, dx, dy, dw, dh);
    g.restore();
  }
  function live(g, xf, fn) { g.save(); g.transform(xf.z, 0, 0, xf.z, xf.ox, xf.oy); g.lineJoin = 'round'; g.lineCap = 'round'; refresh(); fn(g); g.restore(); }
  function result(xf, anchorsSet, floorY, wallY, extra) {
    const anchors = {};
    for (const k in anchorsSet) { const a = anchorsSet[k]; if (!a) continue; anchors[k] = Object.assign({}, a, { x: a.x * xf.z + xf.ox, y: a.y * xf.z + xf.oy, s: (a.s || 1) * xf.z }); }
    return Object.assign({
      floorY: floorY * xf.z + xf.oy, wallY: wallY * xf.z + xf.oy, zoom: xf.z, anchors, anchorsSet, tint: null,
      toScreen: (x, y) => ({ x: x * xf.z + xf.ox, y: y * xf.z + xf.oy }),
      apply: (g) => g.transform(xf.z, 0, 0, xf.z, xf.ox, xf.oy),
    }, extra || {});
  }

  // ================================================================ shared props
  // Sky inside a window pane, clipped by the caller. kind: sunset | evening | morning | dusk | night | day
  function sky(g, x, y, w, h, kind, seed) {
    const r = rng(seed || 7);
    const grad = (stops) => { const gr = g.createLinearGradient(0, y, 0, y + h); stops.forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(x - 2, y - 2, w + 4, h + 4); };
    const cloud = (cx, cy, s, col) => { g.beginPath(); g.moveTo(cx - 60 * s, cy); g.arc(cx - 35 * s, cy - 8 * s, 22 * s, Math.PI, TAU * 0.87); g.arc(cx + 2 * s, cy - 20 * s, 30 * s, Math.PI * 1.05, TAU * 0.98); g.arc(cx + 40 * s, cy - 6 * s, 20 * s, Math.PI * 1.25, TAU); g.lineTo(cx + 60 * s, cy); g.closePath(); g.fillStyle = col; g.fill(); };
    const hills = (base, col, top, amp) => {
      g.beginPath(); g.moveTo(x - 4, y + h + 4); g.lineTo(x - 4, base);
      const n = 5; for (let i = 0; i <= n; i++) { const px = x + w * i / n, py = base - amp * (0.4 + 0.6 * Math.abs(Math.sin(i * 1.7 + seed))); g.quadraticCurveTo(px - w / n / 2, py - amp * 0.5, px, py); }
      g.lineTo(x + w + 4, y + h + 4); g.closePath(); g.fillStyle = col; g.fill();
      if (top) { g.save(); g.clip(); g.translate(0, amp * 0.35); g.fillStyle = top; g.fill(); g.restore(); }
    };
    const mountains = (base, col, lightCol, amp) => {
      const peaks = [[0, 0.35], [0.22, 1], [0.42, 0.45], [0.62, 0.85], [0.84, 0.4], [1.05, 0.7]];
      g.beginPath(); g.moveTo(x - 4, y + h + 4); g.lineTo(x - 4, base - amp * 0.3);
      for (let i = 1; i < peaks.length; i++) { const [px, ph] = peaks[i], [qx] = peaks[i - 1]; const vx = x + w * (qx + px) / 2, vy = base - amp * 0.18; g.lineTo(vx, vy); g.quadraticCurveTo(x + w * (px - 0.02), base - amp * ph * 1.12, x + w * (px + 0.05), base - amp * ph * 0.8); }
      g.lineTo(x + w + 4, y + h + 4); g.closePath(); g.fillStyle = col; g.fill();
      g.save(); g.clip(); g.fillStyle = lightCol;
      for (let i = 1; i < peaks.length; i++) { const [px, ph] = peaks[i]; polyP(g, [x + w * px, base - amp * ph, x + w * (px - 0.11), base + 4, x + w * (px - 0.03), base + 4]); g.fill(); }
      g.restore();
    };
    const streaks = (al) => {
      g.save(); g.globalAlpha = al; g.fillStyle = '#FFFFFF';
      for (const [o, ww] of [[0.18, 0.12], [0.44, 0.06]]) { const x0 = x + w * o; polyP(g, [x0, y + h, x0 + w * ww, y + h, x0 + w * ww + h * 0.85, y, x0 + h * 0.85, y]); g.fill(); }
      g.restore();
    };
    if (kind === 'sunset') {           // office refs: peach to cream, cream clouds, lavender cloud bank low
      grad([[0, C.glassTop], [1, C.glassLow]]);
      cloud(x + w * 0.22, y + h * 0.3, w / 300, C.cloud); cloud(x + w * 0.82, y + h * 0.5, w / 380, C.cloud);
      hills(y + h * 0.86, C.cloudBlue, '#DCE0EC', h * 0.08);
      streaks(0.32);
    } else if (kind === 'evening') {   // living refs: orange-pink to sun yellow, lavender hills, bright sun low
      grad([[0, '#F9A07F'], [0.55, '#FCC382'], [1, '#FDDF86']]);
      soft(g, 18, () => { ellP(g, x + w * 0.72, y + h * 0.88, w * 0.32, h * 0.16); g.fillStyle = 'rgba(255,240,170,0.9)'; g.fill(); });
      cloud(x + w * 0.2, y + h * 0.22, w / 380, '#FDC9A2');
      mountains(y + h * 0.9, '#BBAAC6', '#CFBDCC', h * 0.13);
      streaks(0.28);
    } else if (kind === 'morning') {
      grad([[0, '#BFE0EE'], [0.7, '#E9F3EE'], [1, '#FFF1D2']]);
      cloud(x + w * 0.25, y + h * 0.28, w / 330, '#FFFFFF'); cloud(x + w * 0.78, y + h * 0.45, w / 420, '#FFFFFF');
      hills(y + h * 0.86, '#BCD3C6', '#CFE0D4', h * 0.07);
      streaks(0.4);
    } else if (kind === 'dusk') {
      grad([[0, '#45497F'], [0.55, '#9A6C93'], [0.86, '#E8957A'], [1, '#F6B783']]);
      for (let i = 0; i < 7; i++) { const sx = x + r() * w, sy = y + r() * h * 0.45; g.fillStyle = 'rgba(255,246,220,' + (0.5 + r() * 0.5).toFixed(2) + ')'; ellP(g, sx, sy, 2.4, 2.4); g.fill(); }
      hills(y + h * 0.87, '#5E557F', '#6E6390', h * 0.07);
      streaks(0.1);
    } else if (kind === 'night') {
      grad([[0, '#232650'], [1, '#3F4278']]);
      for (let i = 0; i < 14; i++) { const sx = x + r() * w, sy = y + r() * h * 0.7; g.fillStyle = 'rgba(255,248,225,' + (0.45 + r() * 0.55).toFixed(2) + ')'; ellP(g, sx, sy, 2 + r() * 1.6, 2 + r() * 1.6); g.fill(); }
      const mx = x + w * 0.7, my = y + h * 0.26, mr = Math.min(w, h) * 0.09;
      soft(g, 14, () => { ellP(g, mx, my, mr * 2, mr * 2); g.fillStyle = 'rgba(255,240,200,0.25)'; g.fill(); });
      ellP(g, mx, my, mr, mr); g.fillStyle = '#FFF3CF'; g.fill();
      ellP(g, mx + mr * 0.45, my - mr * 0.2, mr * 0.85, mr * 0.85); g.fillStyle = '#2C2F5C'; g.fill();
      hills(y + h * 0.87, '#1C1E3E', '#22244A', h * 0.07);
      streaks(0.06);
    } else { // day
      grad([[0, '#A9DDF1'], [1, '#D3F0F8']]);
      cloud(x + w * 0.3, y + h * 0.3, w / 330, '#FFFFFF'); cloud(x + w * 0.8, y + h * 0.55, w / 420, '#FFFFFF');
      streaks(0.35);
    }
  }

  // Window: outer frame, two panes with a mullion, a sill. f: {frame, frameSh, ink, sky, seed, sill:true}
  function windowBox(g, x, y, w, h, f) {
    f = f || {};
    const frame = f.frame || C.windowFrame, sh = f.frameSh || dark(frame, 0.86), ink = f.ink || X.inkSoft, lw = f.lw || 3;
    const t = f.t || Math.round(w * 0.055), mull = f.mull || Math.round(w * 0.052);
    rectP(g, x, y, w, h); paint(g, frame, 0);
    // flat shadow inside the frame: the top and left inner rebate
    const gx = x + t, gy = y + t, gw = w - 2 * t, gh = h - 2 * t;
    const pw = (gw - mull) / 2;
    const panes = [[gx, gy, pw, gh], [gx + pw + mull, gy, pw, gh]];
    for (const p of panes) {
      clipDo(g, () => rectP(g, p[0], p[1], p[2], p[3]), () => sky(g, gx, gy, gw, gh, f.sky || 'sunset', f.seed || 3));
      // inner rebate shadow (one flat darker shape)
      polyP(g, [p[0] - 8, p[1] - 8, p[0] + p[2] + 8, p[1] - 8, p[0] + p[2], p[1], p[0], p[1], p[0], p[1] + p[3], p[0] - 8, p[1] + p[3] + 8]); paint(g, sh, 0);
      rectP(g, p[0], p[1], p[2], p[3]); paint(g, null, lw * 0.85, ink);
      rectP(g, p[0] - 8, p[1] - 8, p[2] + 16, p[3] + 16); paint(g, null, lw * 0.7, ink);
    }
    rectP(g, x, y, w, h); paint(g, null, lw, ink);
    if (f.sill !== false) {
      const sx = x - w * 0.03, sw = w * 1.06, sy = y + h, sh2 = Math.max(26, h * 0.075);
      shape(g, () => rectP(g, sx, sy, sw, sh2), frame, lw, sh, () => rectP(g, sx, sy + sh2 * 0.55, sw, sh2), ink);
    }
  }

  // Leaf: base (x,y), angle a (radians, 0 = right), length L, width wd. Half the blade in the shadow colour.
  function leaf(g, x, y, a, L, wd, col, sh, lw) {
    const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    const tx = x + ca * L, ty = y + sa * L, mx = x + ca * L * 0.5, my = y + sa * L * 0.5;
    const p1x = mx + nx * wd * 2, p1y = my + ny * wd * 2, p2x = mx - nx * wd * 2, p2y = my - ny * wd * 2;
    const path = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(p1x, p1y, tx, ty); g.quadraticCurveTo(p2x, p2y, x, y); g.closePath(); };
    path(); g.fillStyle = col; g.fill();
    g.save(); path(); g.clip(); g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.quadraticCurveTo(p2x, p2y, x, y); g.fillStyle = sh; g.fill(); g.restore();
    path(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(x + ca * L * 0.08, y + sa * L * 0.08); g.lineTo(x + ca * L * 0.78, y + sa * L * 0.78); g.lineWidth = lw * 0.6; g.stroke();
  }
  // Pot plant. kind 'tall' (office/living refs) or 'small' (desk). x = centre, y = floor (pot bottom).
  function plant(g, x, y, s, o) {
    o = o || {};
    const pot = o.pot || C.officePot, potSh = o.potSh || dark(pot, 0.88), lf = o.leaf || C.leaf, lfs = o.leafSh || C.leafSh;
    const lw = (o.lw || LW.small);
    if (o.kind === 'small') {
      const pw = 58 * s, ph = 50 * s;
      for (const [a, L] of [[-2.0, 62], [-1.75, 74], [-1.45, 80], [-1.2, 70], [-0.95, 56]]) leaf(g, x, y - ph + 4 * s, a, L * s, 9 * s, lf, lfs, lw * 0.8);
      shape(g, () => polyP(g, [x - pw / 2, y - ph, x + pw / 2, y - ph, x + pw * 0.4, y, x - pw * 0.4, y]), pot, lw, potSh, () => polyP(g, [x + pw * 0.12, y - ph, x + pw / 2, y - ph, x + pw * 0.4, y, x + pw * 0.08, y]));
      shape(g, () => rectP(g, x - pw * 0.56, y - ph - 12 * s, pw * 1.12, 14 * s), pot, lw, null, null);
      return;
    }
    const pw = 128 * s, ph = 112 * s, rimH = 24 * s;
    const top = y - ph;
    // stem
    const SH = 250 * s;
    g.beginPath(); g.moveTo(x, top + 4); g.quadraticCurveTo(x - 6 * s, top - SH * 0.55, x + 2 * s, top - SH); g.lineWidth = 7 * s + lw * 2; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 7 * s; g.strokeStyle = lfs; g.stroke();
    const L = (o.leafLen || 1) * s;
    const leaves = [[0.22, -2.8, 128], [0.3, -0.36, 124], [0.5, -2.45, 120], [0.58, -0.68, 116], [0.76, -2.15, 104], [0.82, -1.02, 100], [1.0, -1.6, 92]];
    for (const [t, a, len] of leaves) leaf(g, x - 3 * s * Math.sin(t * 5), top - SH * t, a, len * L, 25 * L, lf, lfs, lw * 0.85);
    // pot: tapered body, rim, one darker side
    shape(g, () => polyP(g, [x - pw * 0.45, top + rimH, x + pw * 0.45, top + rimH, x + pw * 0.38, y, x - pw * 0.38, y]), pot, lw, potSh,
      () => polyP(g, [x + pw * 0.16, top + rimH, x + pw * 0.45, top + rimH, x + pw * 0.38, y, x + pw * 0.12, y]));
    shape(g, () => rectP(g, x - pw / 2, top, pw, rimH), pot, lw, potSh, () => rectP(g, x + pw * 0.2, top, pw * 0.3, rimH));
  }

  // Wall clock. time: hours as a number (17.5) or 'h:mm'. Draws rim, face, numbers, hands.
  function parseTime(t) {
    if (t == null) return 17;
    if (typeof t === 'number') return t;
    const m = String(t).match(/(\d+)[:.](\d+)/); if (!m) return 17;
    let h = +m[1], mi = +m[2]; if (/pm/i.test(t) && h < 12) h += 12; return h + mi / 60;
  }
  function clockFace(g, x, y, r, shadowCol) {
    if (shadowCol) { ellP(g, x + r * 0.09, y + r * 0.12, r, r); paint(g, shadowCol, 0); }
    ellP(g, x, y, r, r); paint(g, C.clockRim, LW.small);
    ellP(g, x - r * 0.04, y - r * 0.05, r * 0.86, r * 0.86); g.save(); g.clip(); ellP(g, x + r * 0.06, y + r * 0.07, r * 0.95, r * 0.95); g.restore();
    ellP(g, x, y, r * 0.82, r * 0.82); paint(g, C.clockFace, LW.detail);
    g.fillStyle = '#2b2b2b'; g.font = font(700, Math.round(r * 0.16)); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU - Math.PI / 2; g.fillText(String(i), x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66 + r * 0.012); }
  }
  function clockHands(g, x, y, r, time) {
    const hrs = parseTime(time), h = (hrs % 12), m = (hrs * 60) % 60;
    const ah = h / 12 * TAU - Math.PI / 2, am = m / 60 * TAU - Math.PI / 2;
    g.lineCap = 'round'; g.strokeStyle = '#1c1c1c';
    line(g, x, y, x + Math.cos(ah) * r * 0.4, y + Math.sin(ah) * r * 0.4, r * 0.075);
    line(g, x, y, x + Math.cos(am) * r * 0.62, y + Math.sin(am) * r * 0.62, r * 0.05);
    ellP(g, x, y, r * 0.06, r * 0.06); paint(g, '#1c1c1c', 0);
  }
  function clock(g, x, y, r, time, shadowCol) { clockFace(g, x, y, r, shadowCol); clockHands(g, x, y, r, time); }

  // Floor shadow under furniture / feet: soft flat ellipse
  function floorShadow(g, cx, cy, rx, ry, col, blur) { softFill(g, blur == null ? 5 : blur, col, () => ellP(g, cx, cy, rx, ry)); }

  // ================================================================ OFFICE
  // Layout scaled from refs 04/06/09/11 (x1.395). view: 'desk' (back desk and corkboard on the left wall, refs 04/06/11)
  // or 'door' (the left wall in perspective with the doorway, ref 09).
  const OF = { wallX: 653, floorY: 841, vp: [1876, 509] };
  function vpY(px, py, x) { const [vx, vy] = OF.vp; return vy + (py - vy) * (vx - x) / (vx - px); } // line through (px,py) to the VP, at x

  function officeLeftDesk(g) {
    const WX = OF.wallX, FY = OF.floorY;
    rectP(g, 0, 0, WX, FY); paint(g, C.officeWallSide, 0);
    // picture (darker orange panel, ref top-left)
    rectP(g, -10, 126, 147, 205); paint(g, X.picture, LW.small);
    // corkboard with notes (ref 04)
    const cx = 230, cy = 95, cw = 356, ch = 257;
    rectP(g, cx, cy, cw, ch); paint(g, X.corkFrame, LW.small);
    rectP(g, cx + 16, cy + 16, cw - 32, ch - 32); paint(g, X.cork, LW.detail);
    const note = (x, y, w, h, col, lines, rot) => {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot || 0);
      shape(g, () => rectP(g, -w / 2, -h / 2, w, h), col, LW.detail, dark(col, 0.93), () => polyP(g, [w / 2, -h / 2, w / 2, h / 2, w * 0.2, h / 2]));
      g.strokeStyle = '#8f8a84'; g.lineWidth = 2;
      for (let i = 0; i < lines; i++) { const ly = -h / 2 + h * 0.28 + i * h * 0.14; g.beginPath(); g.moveTo(-w * 0.32, ly); g.lineTo(w * (i % 3 === 2 ? 0.1 : 0.32), ly); g.stroke(); }
      ellP(g, 0, -h / 2 + 9, 5.5, 5.5); paint(g, X.pin, 1.6);
      g.restore();
    };
    note(cx + 50, cy + 36, 86, 112, X.note, 5, 0);
    note(cx + 165, cy + 34, 56, 58, X.noteBlue, 0, 0.02);
    note(cx + 255, cy + 38, 58, 58, X.noteYellow, 0, -0.03);
    note(cx + 88, cy + 160, 58, 56, X.noteYellow, 0, 0.05);
    note(cx + 178, cy + 128, 122, 94, X.note, 5, 0);
  }
  function officeLeftDoor(g) {
    const WX = OF.wallX, FY = OF.floorY;
    const yFloor = (x) => vpY(WX, FY, x);
    polyP(g, [0, 0, WX, 0, WX, FY, 0, yFloor(0)]); paint(g, C.officeWallSide, 0);
    // doorway: outer frame and opening, edges toward the VP
    const D = officeDoorGeom();
    // corridor seen through the opening
    clipDo(g, () => polyP(g, D.open), () => {
      g.fillStyle = '#FDF1D2'; g.fillRect(0, 0, WX, H);
      polyP(g, [D.open[0] - 40, D.open[7] - 120, D.open[2] + 40, D.open[5] - 120, D.open[4] + 40, D.open[5] + 40, D.open[6] - 40, D.open[7] + 40]); paint(g, '#F8C886', 0);
      line(g, 0, D.open[7] - 120, WX, D.open[5] - 120, LW.detail, X.inkSoft);
      // the open door leaf against the corridor wall
      polyP(g, [D.open[0], D.open[1], D.open[0] + 70, D.open[1] + 40, D.open[6] + 70, D.open[7] - 30, D.open[6], D.open[7]]); paint(g, '#E7A36E', LW.small);
      polyP(g, [D.open[0] + 42, D.open[1] + 26, D.open[0] + 70, D.open[1] + 40, D.open[6] + 70, D.open[7] - 30, D.open[6] + 42, D.open[7] - 16]); paint(g, '#D38E5C', 0);
    });
    officeDoorFrame(g, D);
  }
  function officeDoorGeom() {
    // outer frame corners (TL, TR, BR, BL) and opening, from ref 09
    const WX = OF.wallX, FY = OF.floorY;
    const xl = 118, xr = 495, xli = 164, xri = 444;
    const top = (x) => vpY(xl, 4, x), topIn = (x) => vpY(xli, 46, x), fl = (x) => vpY(WX, FY, x);
    return {
      outer: [xl, top(xl), xr, top(xr), xr, fl(xr), xl, fl(xl)],
      open: [xli, topIn(xli), xri, topIn(xri), xri, fl(xri), xli, fl(xli)],
      floorMid: [(xli + xri) / 2, fl((xli + xri) / 2)],
    };
  }
  function officeDoorFrame(g, D) {
    const frame = '#D08F5F', frameSh = '#B97A4E';
    g.save(); g.beginPath(); polyP(g, D.outer); g.moveTo(D.open[0], D.open[1]); g.lineTo(D.open[6], D.open[7]); g.lineTo(D.open[4], D.open[5]); g.lineTo(D.open[2], D.open[3]); g.closePath();
    g.fillStyle = frame; g.fill('evenodd');
    // one darker flat shape: the inner reveal (left jamb face and lintel underside)
    g.clip('evenodd');
    polyP(g, [D.open[0] - 14, D.open[1] - 14, D.open[2], D.open[3] - 12, D.open[2], D.open[3], D.open[0], D.open[1], D.open[6], D.open[7], D.open[6] - 14, D.open[7]]); g.fillStyle = frameSh; g.fill();
    g.restore();
    polyP(g, D.outer); paint(g, null, LW.big);
    polyP(g, D.open); paint(g, null, LW.small);
  }

  function officeHeroDesk(g, o) {
    // ref 09/11 desk at x 1005-1367: blue-grey legs, orange modesty panel, orange top; side-view monitor; keyboard; small plant
    const x0 = 1005, x1 = 1367, ty = 617, th = 26;
    floorShadow(g, 1186, 952, 205, 20, C.officeFloorShadow, 6);
    const leg = C.officeDeskLeg, legSh = dark(leg, 0.85);
    // back legs (shorter, behind panel)
    shape(g, () => polyP(g, [1050, ty + th, 1072, ty + th, 1062, 900, 1044, 900]), legSh, LW.small);
    shape(g, () => polyP(g, [1300, ty + th, 1322, ty + th, 1330, 900, 1312, 900]), legSh, LW.small);
    // modesty panel
    shape(g, () => rectP(g, 1085, ty + th + 18, 205, 220), '#EB8755', LW.big, X.deskSh, () => rectP(g, 1085, ty + th + 18, 205, 26));
    // crossbar under the top
    shape(g, () => rectP(g, x0 + 22, ty + th, x1 - x0 - 44, 22), leg, LW.small, legSh, () => rectP(g, x0 + 22, ty + th + 12, x1 - x0 - 44, 10));
    // front legs, slightly splayed
    shape(g, () => polyP(g, [1028, ty + th, 1054, ty + th, 1044, 962, 1016, 962]), leg, LW.small, legSh, () => polyP(g, [1044, ty + th, 1054, ty + th, 1044, 962, 1034, 962]));
    shape(g, () => polyP(g, [1318, ty + th, 1344, ty + th, 1358, 962, 1330, 962]), leg, LW.small, legSh, () => polyP(g, [1334, ty + th, 1344, ty + th, 1358, 962, 1348, 962]));
    // top
    shape(g, () => rrP(g, x0, ty, x1 - x0, th, 4), '#E9905C', LW.big, '#D47A4C', () => rectP(g, x0, ty + th * 0.55, x1 - x0, th));
    // small plant (terracotta)
    plant(g, 1076, ty + 1, 1, { kind: 'small', pot: X.terracotta, potSh: X.terracottaSh });
    // monitor, side view (ref 09): thin slanted screen facing left, casing behind, neck curving back to a flat base
    const mon = C.officeMonitor, monSh = dark(mon, 0.84);
    shape(g, () => rrP(g, 1158, ty - 9, 96, 11, 4), monSh, LW.small);
    g.beginPath(); g.moveTo(1214, ty - 6); g.quadraticCurveTo(1236, ty - 60, 1206, ty - 118);
    g.lineWidth = 15 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 15; g.strokeStyle = monSh; g.stroke();
    shape(g, () => polyP(g, [1178, 386, 1204, 396, 1214, 560, 1190, 572]), monSh, LW.small);
    shape(g, () => polyP(g, [1150, 380, 1180, 376, 1192, 572, 1162, 578]), mon, LW.small, '#DDEBF6', () => polyP(g, [1154, 380, 1160, 380, 1172, 578, 1166, 578]));
    // keyboard
    shape(g, () => polyP(g, [1262, ty - 9, 1336, ty - 9, 1342, ty, 1254, ty]), X.keyboard, LW.detail);
    if (o.night) {
      // desk lamp (warm), drawn lit after the night grade
    }
  }
  function officeChair(g) {
    // office chair facing left (ref 06), seat ~ (1450-1690, 753-809)
    const c = C.officeChair, cs = dark(c, 0.84);
    floorShadow(g, 1572, 960, 125, 16, C.officeFloorShadow, 5);
    // base: pole and star with casters
    shape(g, () => rectP(g, 1560, 800, 22, 90), X.pole, LW.small);
    const legs = [[1478, 932], [1666, 932], [1532, 948], [1618, 948]];
    for (const [lx, ly] of legs) { g.beginPath(); g.moveTo(1571, 890); g.lineTo(lx, ly - 10); g.lineWidth = 14 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#55575C'; g.stroke(); }
    for (const [lx, ly] of legs) { ellP(g, lx, ly - 2, 14, 14); paint(g, X.wheel, LW.small); }
    // back (on the right, the sitter faces left): a rounded pad on a bent post, and a thick seat
    g.beginPath(); g.moveTo(1640, 786); g.quadraticCurveTo(1712, 790, 1712, 720); g.lineWidth = 14 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = X.pole; g.stroke();
    shape(g, () => { g.save(); g.translate(1716, 640); g.rotate(0.1); rrP(g, -34, -100, 68, 190, 30); g.restore(); }, c, LW.big, cs, () => { g.save(); g.translate(1716, 640); g.rotate(0.1); rectP(g, 4, -110, 40, 210); g.restore(); });
    shape(g, () => rrP(g, 1448, 754, 248, 46, 22), c, LW.big, cs, () => rectP(g, 1440, 780, 270, 30));
  }

  function officeStatic(g, o) {
    const WX = OF.wallX, FY = OF.floorY, view = o.view || 'desk';
    // walls and floor
    rectP(g, WX, 0, W - WX, FY); paint(g, C.officeWallBack, 0);
    rectP(g, 0, FY, W, H - FY); paint(g, C.officeFloor, 0);
    if (view === 'door') officeLeftDoor(g); else officeLeftDesk(g);
    // back wall items
    windowBox(g, 1284, 84, 537, 446, { sky: o.night ? 'night' : 'sunset', seed: 11 });
    clockFace(g, 960, 212, 95, '#E6C39F');
    // big soft light shapes (refs: a darker arc across the top of the back wall, a darker diagonal on the left wall)
    overlay(g, 'multiply', () => {
      clipDo(g, () => rectP(g, WX, 0, W - WX, FY), () => softFill(g, 3, mulTo(C.officeWallBack, C.officeWallBackSh), () => { g.beginPath(); g.moveTo(WX - 20, 112); g.bezierCurveTo(950, 34, 1330, 36, W + 20, 222); g.lineTo(W + 20, -20); g.lineTo(WX - 20, -20); g.closePath(); }));
      const leftClip = view === 'door' ? () => polyP(g, [0, 0, WX, 0, WX, FY, 0, vpY(WX, FY, 0)]) : () => rectP(g, 0, 0, WX, FY);
      clipDo(g, leftClip, () => softFill(g, 3, mulTo(C.officeWallSide, C.officeWallSideSh), () => { g.beginPath(); g.moveTo(WX + 20, 62); g.quadraticCurveTo(330, 112, -20, 270); g.lineTo(-20, -20); g.lineTo(WX + 20, -20); g.closePath(); }));
      // the floor: a long soft darker band at the front, one lighter pool under the window
    });
    if (view === 'door') { const D = officeDoorGeom(); officeDoorFrame(g, D); }
    if (!o.night) for (const [a, b2] of [[1320, 1540], [1575, 1790]]) softFill(g, 10, 'rgba(255,240,200,0.30)', () => polyP(g, [a - 40, FY + 30, b2 - 40, FY + 30, b2 - 330, H + 10, a - 330, H + 10]), 'screen');
    // wall/floor lines
    if (view === 'door') line(g, 0, vpY(WX, FY, 0), WX, FY, LW.arch, INK); else line(g, 0, FY, WX, FY, LW.arch, INK);
    line(g, WX, FY, W, FY, LW.arch, INK);
    line(g, WX, -5, WX, FY, LW.arch, INK);
    // furniture
    if (view !== 'door') officeBackDesk(g);
    plant(g, 704, 837, 1);
    officeHeroDesk(g, o);
    if (o.chair === true) officeChair(g);
    if (o.night) officeNight(g);
  }
  function officeBackDesk(g) {
    const FY = OF.floorY;
    floorShadow(g, 250, FY + 4, 300, 10, C.officeFloorShadow, 4);
    // chair back behind the desk
    shape(g, () => { g.beginPath(); g.moveTo(151, 590); g.lineTo(151, 520); g.quadraticCurveTo(156, 470, 242, 468); g.quadraticCurveTo(328, 470, 332, 520); g.lineTo(332, 590); g.closePath(); }, C.officeChair, LW.big, dark(C.officeChair, 0.88), () => rectP(g, 260, 460, 90, 140));
    // monitor (front view, cropped by the frame edge)
    shape(g, () => rrP(g, -30, 398, 156, 150, 12), C.officeMonitor, LW.big, dark(C.officeMonitor, 0.9), () => polyP(g, [60, 398, 140, 398, 140, 560, 20, 560]));
    shape(g, () => rectP(g, 14, 548, 34, 22), C.officeMonitor, LW.small);
    shape(g, () => rectP(g, -10, 568, 76, 10), C.officeMonitor, LW.small);
    // desk: top and front
    shape(g, () => rectP(g, -10, 600, 533, FY - 600 + 2), '#EB8A57', LW.big, X.deskSh, () => rectP(g, -10, 600, 533, 24));
    shape(g, () => rectP(g, -10, 575, 557, 28), '#E38A5B', LW.big, '#D07A4D', () => rectP(g, -10, 591, 557, 14));
  }
  function officeNight(g) {
    // grade the whole room cool and dark, keeping a warm pool around the desk lamp; then light the lamp and monitor
    const lx = 1290, ly = 560;
    overlay(g, 'multiply', () => {
      const gr = g.createRadialGradient(lx, ly, 40, lx, ly, 1100);
      gr.addColorStop(0, '#F2D2A6'); gr.addColorStop(0.25, '#B49AB0'); gr.addColorStop(0.6, '#7B7AA6'); gr.addColorStop(1, '#5C5F90');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    // window glass stays night-dark (redraw on top so the moon is not dimmed)
    clipDo(g, () => { const x = 1284, y = 84, w = 537, h = 446, t = Math.round(w * 0.055), m = Math.round(w * 0.052), gw = w - 2 * t, pw = (gw - m) / 2; g.beginPath(); g.rect(x + t, y + t, pw, h - 2 * t); g.rect(x + t + pw + m, y + t, pw, h - 2 * t); },
      () => { sky(g, 1284 + 30, 84 + 30, 537 - 60, 446 - 60, 'night', 11); });
    // lamp glow
    softFill(g, 40, 'rgba(255,196,110,0.42)', () => ellP(g, lx, ly + 30, 330, 230), 'screen');
    softFill(g, 24, 'rgba(255,214,140,0.5)', () => polyP(g, [lx - 40, ly - 40, lx + 40, ly - 40, lx + 190, 640, lx - 190, 640]), 'screen');
    // monitor glow on the wall
    softFill(g, 30, 'rgba(170,220,255,0.35)', () => ellP(g, 1110, 470, 90, 120), 'screen');
    // the desk lamp: base, two-part arm, cone head tipped toward the desk, bright opening
    const bx = 1300, by = 615, ex = 1334, ey = 528, hx = 1290, hy = 474;
    shape(g, () => ellP(g, bx, by - 5, 38, 10), X.teal, LW.small, C.hoodieSh || '#2F7280', () => rectP(g, bx - 40, by - 4, 80, 12));
    g.beginPath(); g.moveTo(bx, by - 10); g.lineTo(ex, ey); g.lineTo(hx, hy);
    g.lineWidth = 9 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = X.teal; g.stroke();
    ellP(g, ex, ey, 9, 9); paint(g, X.teal, LW.detail);
    g.save(); g.translate(hx, hy); g.rotate(0.62);
    shape(g, () => polyP(g, [-16, -10, 16, -10, 50, 66, -50, 66]), X.teal, LW.small, C.hoodieSh || '#2F7280', () => polyP(g, [4, -10, 16, -10, 50, 66, 20, 66]));
    ellP(g, 0, 66, 50, 13); paint(g, '#FFF1C2', LW.small);
    g.restore();
    ellP(g, hx, hy - 4, 10, 10); paint(g, X.teal, LW.detail);
  }

  function officeAnchors(o) {
    const D = officeDoorGeom();
    return {
      left: { x: 318, y: 962, s: 1 },          // hero standing, ref 11
      right: { x: 1618, y: 962, s: 1 },        // boss standing, ref 11
      center: { x: 900, y: 962, s: 1 },
      desk: { x: 1186, y: 617, s: 1 },         // top of the hero's desk (centre)
      deskPhone: { x: 1265, y: 612, s: 1 },    // a spot on the desk top for the phone
      chair: { x: 1560, y: 760, s: 1 },        // seat of the office chair (hips), sitter faces left
      backDesk: o.view === 'door' ? undefined : { x: 250, y: 575, s: 1 },
      door: { x: o.view === 'door' ? D.floorMid[0] : 318, y: o.view === 'door' ? 935 : 962, s: o.view === 'door' ? 0.95 : 1 }, // standing in the doorway
      doorway: { x: D.floorMid[0], y: D.floorMid[1], s: 0.95 },
      window: { x: 1552, y: 307, s: 1 },
      clock: { x: 960, y: 212, s: 1, r: 95 },
      plant: { x: 704, y: 837, s: 1 },
    };
  }

  const SETS = {};
  SETS.office = function (g, o) {
    o = o || {};
    const xf = camXf(o.cam), key = 'office|' + (o.view || 'desk') + '|' + (o.night ? 1 : 0) + '|' + (o.chair === true ? 1 : 0);
    blit(g, xf, layer(key, devRes(g, xf), (lg) => officeStatic(lg, o)));
    live(g, xf, (g2) => clockHands(g2, 960, 212, 95, o.clock != null ? o.clock : 17));
    return result(xf, officeAnchors(o), 962, OF.floorY, { tint: o.night ? '#9C98C4' : null });
  };
  SETS.officeFront = function (g, o) {
    o = o || {};
    const xf = camXf(o.cam), parts = o.parts || (o.view === 'door' ? ['door'] : []);
    if (!parts.length) return result(xf, officeAnchors(o), 962, OF.floorY);
    const key = 'officeFront|' + (o.view || 'desk') + '|' + parts.join(',') + '|' + (o.night ? 1 : 0);
    blit(g, xf, layer(key, devRes(g, xf), (lg) => {
      if (parts.includes('door') && o.view === 'door') {
        // the side wall around the opening and the frame: a figure standing in the doorway is seen through the opening
        const D = officeDoorGeom(), WX = OF.wallX, FY = OF.floorY;
        clipDo(lg, () => { lg.beginPath(); polyP(lg, [0, 0, D.outer[2] + 2, 0, D.outer[4] + 2, vpY(WX, FY, D.outer[4]) + 2, 0, vpY(WX, FY, 0) + 2]); lg.moveTo(D.open[0], D.open[1]); lg.lineTo(D.open[6], D.open[7] + 60); lg.lineTo(D.open[4], D.open[5] + 60); lg.lineTo(D.open[2], D.open[3]); lg.closePath(); }, () => officeStatic(lg, o), true);
      }
      if (parts.includes('desk')) officeHeroDesk(lg, o);
    }), null, parts.includes('desk') ? (parts.includes('door') ? null : { x: 980, y: 360, w: 420, h: 640 }) : { x: 0, y: 0, w: 520, h: 1060 });
    return result(xf, officeAnchors(o), 962, OF.floorY);
  };

  // ================================================================ LIVING ROOM (refs 03/07)
  const LV = { corner: 1263, floorY: 830 };
  const LIV_PAL = {
    evening: { wall: '#C19280', wallSh: '#B08072', lit: '#EFC995', floor: '#B9714B', floorSh: '#9A5E4C', floorLit: '#DB8F55', rug: '#BE917A', rugSh: '#AE8270',
      sofa: '#A9684C', sofaMid: '#915647', sofaSh: '#7E4A42', pillow: '#DA9855', pillowSh: '#BC8157', curtain: '#CFA387', curtainSh: '#B98E7F',
      door: '#935A47', doorSh: '#82503F', frame: '#AE7156', table: '#CD8B5F', tableTop: '#D99A6C', tableSh: '#9C6752', pot: '#8085A7', leaf: '#5F7357', leafSh: '#4E604A',
      shade: '#FFC55A', shadeSh: '#F4A94A', pole: '#9B8981', winFrame: '#D6976C', picFrame: '#BD7F5B', picA: '#C98F68', picB: '#C07752', base: '#B57658', rod: '#7E6E72', sky: 'evening', lamp: true, tint: '#D2B9C2' },
    morning: { wall: '#EBCDB3', wallSh: '#DDB79D', lit: '#FFF2DC', floor: '#CF915F', floorSh: '#B57A51', floorLit: '#E6AE78', rug: '#E2C2A7', rugSh: '#D1AF94',
      sofa: '#B9775A', sofaMid: '#A3654F', sofaSh: '#8C5546', pillow: '#E8B062', pillowSh: '#D19A55', curtain: '#E3C4AC', curtainSh: '#D2AF97',
      door: '#A86A52', doorSh: '#975E48', frame: '#C4876A', table: '#D99A6C', tableTop: '#E5AA7C', tableSh: '#B27A58', pot: '#8E96BD', leaf: '#6F8A64', leafSh: '#5E7756',
      shade: '#F6DDA8', shadeSh: '#E9C98F', pole: '#A8968E', winFrame: '#E8B78C', picFrame: '#CC8C66', picA: '#DCA27A', picB: '#CF8A62', base: '#C98A6A', rod: '#8C7C7E', sky: 'morning', lamp: false, tint: null },
    dusk: { wall: '#9E7C86', wallSh: '#8A6A78', lit: '#E7B98A', floor: '#8F5A4A', floorSh: '#744842', floorLit: '#C47E52', rug: '#A6817B', rugSh: '#94716D',
      sofa: '#8F5849', sofaMid: '#7B4B42', sofaSh: '#663E3B', pillow: '#C68752', pillowSh: '#A9714B', curtain: '#A3827F', curtainSh: '#8E6F70',
      door: '#7A4C44', doorSh: '#68403B', frame: '#8F6153', table: '#AD7759', tableTop: '#B9825F', tableSh: '#865A4B', pot: '#6E7399', leaf: '#4E604C', leafSh: '#405140',
      shade: '#FFC55A', shadeSh: '#F4A94A', pole: '#8A7A78', winFrame: '#A97F70', picFrame: '#9A6A56', picA: '#A87A64', picB: '#9C6750', base: '#8E6050', rod: '#6A5D66', sky: 'dusk', lamp: true, tint: '#B8A2BC' },
  };
  function livRightFloor(x) { return LV.floorY + 2 + (x - LV.corner) * (62 / (W - LV.corner)); }
  function doorQuad(xl, xr, topL, topR) { return [xl, topL, xr, topR, xr, livRightFloor(xr), xl, livRightFloor(xl)]; }

  function curtain(g, x, y, w, h, P, flip) {
    const path = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.quadraticCurveTo(x + w * (flip ? 1.04 : 0.98), y + h * 0.6, x + w * (flip ? 1.1 : 1.02), y + h); g.lineTo(x - w * (flip ? 0.02 : 0.1), y + h); g.quadraticCurveTo(x - w * (flip ? 0.0 : 0.04), y + h * 0.6, x, y); g.closePath(); };
    path(); paint(g, P.curtain, 0);
    clipDo(g, path, () => {
      g.fillStyle = P.curtainSh;
      for (let i = 0; i < 3; i++) { const fx = x + w * (0.18 + i * 0.3); polyP(g, [fx, y, fx + w * 0.11, y, fx + w * 0.13 + (flip ? 4 : -4), y + h, fx - (flip ? -4 : 4), y + h]); g.fill(); }
    });
    g.strokeStyle = INK; g.lineWidth = LW.detail;
    for (let i = 0; i < 4; i++) { const fx = x + w * (0.18 + i * 0.22); g.beginPath(); g.moveTo(fx, y + 18); g.quadraticCurveTo(fx - 3, y + h * 0.6, fx + (flip ? 6 : -6), y + h - 4); g.stroke(); }
    path(); paint(g, null, LW.small);
    // gathered heading under the rod
    for (let i = 0; i < 4; i++) { ellP(g, x + w * (0.125 + i * 0.25), y + 6, w * 0.125, 9); paint(g, P.curtain, LW.detail); }
  }

  function floorLamp(g, x, P) {
    // ref 03: tapered shade (31-209, 248-405), thin pole, round base, pull chain
    const top = 248, bot = 405;
    floorShadow(g, x, 905, 92, 14, P.floorSh, 4);
    shape(g, () => ellP(g, x, 893, 64, 18), P.pole, LW.small, dark(P.pole, 0.85), () => rectP(g, x - 70, 895, 140, 20));
    shape(g, () => rectP(g, x - 6, bot - 4, 12, 890 - bot), P.pole, LW.small);
    line(g, x + 34, bot, x + 34, bot + 70, 2.2); ellP(g, x + 34, bot + 76, 6, 6); paint(g, P.pole, 2);
    shape(g, () => polyP(g, [x - 58, top, x + 58, top, x + 90, bot, x - 90, bot]), P.lamp ? P.shade : P.shade, LW.big, P.shadeSh, () => polyP(g, [x + 22, top, x + 58, top, x + 90, bot, x + 40, bot]));
    if (P.lamp) { softFill(g, 14, 'rgba(255,232,160,0.55)', () => polyP(g, [x - 56, top + 6, x + 56, top + 6, x + 84, bot - 6, x - 84, bot - 6]), 'screen'); polyP(g, [x - 58, top, x + 58, top, x + 90, bot, x - 90, bot]); paint(g, null, LW.big); }
  }

  function sofa(g, P) {
    // frontal mid-century sofa (ref 03), x 188-1151
    floorShadow(g, 670, 925, 520, 34, P.floorSh, 8);
    const legs = [[262, 878, 236, 965], [1078, 878, 1104, 965], [372, 878, 362, 925], [968, 878, 978, 925]];
    for (const [x1, y1, x2, y2] of legs) shape(g, () => polyP(g, [x1 - 13, y1, x1 + 13, y1, x2 + 6, y2, x2 - 6, y2]), '#5C3D39', LW.small);
    // back
    shape(g, () => rrP(g, 236, 527, 868, 250, [46, 46, 10, 10]), P.sofa, LW.big, P.sofaMid, () => rectP(g, 236, 700, 868, 90));
    // seat cushions (top face and front)
    shape(g, () => polyP(g, [318, 722, 1022, 722, 1030, 770, 310, 770]), P.sofa, LW.big, P.sofaMid, () => rectP(g, 300, 756, 740, 20));
    line(g, 670, 724, 670, 770, LW.small);
    shape(g, () => rrP(g, 300, 768, 740, 112, 10), P.sofaMid, LW.big, P.sofaSh, () => rectP(g, 300, 846, 740, 40));
    line(g, 670, 772, 670, 846, LW.small);
    // arms with flared rounded tops, one darker side face each
    const arm = (x0, flip) => {
      const w = 150, sx = flip ? -1 : 1, X0 = flip ? x0 + w : x0;
      shape(g, () => { g.beginPath(); g.moveTo(X0 + sx * 18, 890); g.lineTo(X0 + sx * 6, 690); g.quadraticCurveTo(X0 - sx * 6, 640, X0 + sx * 50, 636); g.lineTo(X0 + sx * (w - 22), 640); g.quadraticCurveTo(X0 + sx * (w + 6), 646, X0 + sx * (w - 4), 700); g.lineTo(X0 + sx * (w - 14), 890); g.closePath(); }, P.sofa, LW.big, P.sofaMid,
        () => polyP(g, [X0 + sx * (w - 48), 700, X0 + sx * (w + 20), 690, X0 + sx * (w + 20), 900, X0 + sx * (w - 40), 900]));
    };
    arm(188, false); arm(1001, true);
    // cushions (mustard), tilted, one shadow half
    const pillow = (cx, cy, rot) => {
      g.save(); g.translate(cx, cy); g.rotate(rot);
      const path = () => { g.beginPath(); g.moveTo(-82, -70); g.quadraticCurveTo(0, -84, 82, -70); g.quadraticCurveTo(94, 0, 82, 70); g.quadraticCurveTo(0, 82, -82, 70); g.quadraticCurveTo(-94, 0, -82, -70); g.closePath(); };
      shape(g, path, P.pillow, LW.big, P.pillowSh, () => polyP(g, [-100, 20, 100, -40, 100, 100, -100, 100]));
      g.restore();
    };
    pillow(395, 655, -0.16); pillow(946, 655, 0.16);
  }

  function coffeeTable(g, P) {
    floorShadow(g, 1075, 1050, 380, 22, P.floorSh, 6);
    const leg = (x1, y1, x2, y2) => shape(g, () => polyP(g, [x1 - 13, y1, x1 + 13, y1, x2 + 7, y2, x2 - 7, y2]), P.table, LW.small, P.tableSh, () => polyP(g, [x1 + 2, y1, x1 + 13, y1, x2 + 7, y2, x2, y2]));
    leg(892, 900, 902, 1000); leg(1258, 900, 1248, 1000);
    leg(748, 905, 724, 1072); leg(1402, 905, 1426, 1072);
    shape(g, () => polyP(g, [744, 830, 1406, 830, 1446, 866, 704, 866]), P.tableTop, LW.big, P.table, () => polyP(g, [1150, 830, 1406, 830, 1446, 866, 1200, 866]));
    shape(g, () => rrP(g, 704, 866, 742, 40, [0, 0, 8, 8]), P.table, LW.big, P.tableSh, () => rectP(g, 704, 890, 742, 20));
  }

  function livingStatic(g, o, tod) {
    const P = LIV_PAL[tod] || LIV_PAL.evening, CX = LV.corner, FY = LV.floorY;
    // walls
    rectP(g, 0, 0, CX, FY); paint(g, P.wall, 0);
    polyP(g, [CX, 0, W, 0, W, livRightFloor(W), CX, livRightFloor(CX)]); paint(g, mix(P.wall, P.wallSh, 0.25), 0);
    // floor
    polyP(g, [0, FY, CX, FY, CX, livRightFloor(CX), W, livRightFloor(W), W, H, 0, H]); paint(g, P.floor, 0);
    // lamp light cones on the left wall (ref 03/07) or the morning beam from the window
    if (P.lamp) {
      clipDo(g, () => rectP(g, 0, 0, CX, FY), () => {
        softFill(g, 70, rgba(P.lit, 0.3), () => ellP(g, 130, 330, 330, 420));
        softFill(g, 5, rgba(P.lit, 0.8), () => polyP(g, [70, 252, 170, 252, 330, -20, -60, -20]));
        softFill(g, 5, rgba(P.lit, 0.8), () => polyP(g, [34, 402, 206, 402, 400, FY + 20, -110, FY + 20]));
      });
      softFill(g, 22, rgba(P.floorLit, 0.85), () => ellP(g, 120, 900, 300, 70));
    } else {
      clipDo(g, () => rectP(g, 0, 0, W, FY + 2), () => softFill(g, 14, rgba(P.lit, 0.45), () => polyP(g, [693, 160, 1010, 160, 1250, FY + 20, 820, FY + 20])));
      softFill(g, 14, rgba(P.lit, 0.4), () => polyP(g, [800, FY + 4, 1260, FY + 4, 1560, H, 980, H]));
    }
    // window, curtains, rod
    windowBox(g, 360, 105, 333, 404, { frame: P.winFrame, sky: P.sky, seed: 5, ink: '#5E3A2A', t: 22, mull: 18 });
    curtain(g, 251, 70, 112, 452, P, false); curtain(g, 690, 70, 112, 452, P, true);
    shape(g, () => rrP(g, 222, 62, 610, 12, 6), P.rod, LW.detail);
    ellP(g, 222, 68, 12, 12); paint(g, P.rod, LW.detail); ellP(g, 832, 68, 12, 12); paint(g, P.rod, LW.detail);
    // picture (two-tone abstract, ref 03)
    shape(g, () => rectP(g, 988, 216, 212, 265), P.picFrame, LW.small);
    shape(g, () => rectP(g, 1002, 230, 184, 237), P.picA, LW.detail, P.picB, () => { g.beginPath(); g.moveTo(1000, 228); g.lineTo(1190, 228); g.lineTo(1190, 300); g.quadraticCurveTo(1090, 330, 1000, 400); g.closePath(); });
    // door with frame on the right wall
    const outer = doorQuad(1423, 1814, 122, 104), inner = doorQuad(1462, 1776, 156, 140);
    shape(g, () => polyP(g, outer), P.frame, LW.small, dark(P.frame, 0.9), () => polyP(g, [outer[0], outer[1], outer[2], outer[3], outer[2], outer[3] + 18, outer[0], outer[1] + 18]));
    shape(g, () => polyP(g, inner), P.door, LW.small, P.doorSh, () => polyP(g, [inner[0], inner[1], inner[0] + 26, inner[1], inner[6] + 26, inner[7], inner[6], inner[7]]));
    for (const hy of [262, 720]) shape(g, () => rrP(g, 1458, hy, 10, 34, 3), '#7A6266', LW.detail);
    shape(g, () => rrP(g, 1728, 494, 22, 72, 6), '#8B7A80', LW.detail);
    shape(g, () => rrP(g, 1690, 500, 58, 14, 7), '#9C8B90', LW.detail);
    ellP(g, 1739, 548, 4, 6); paint(g, '#3A2E30', 0);
    // baseboard on the right wall
    polyP(g, [CX, livRightFloor(CX) - 18, outer[0], livRightFloor(outer[0]) - 18, outer[0], livRightFloor(outer[0]), CX, livRightFloor(CX)]); paint(g, P.base, LW.detail);
    polyP(g, [outer[2], livRightFloor(outer[2]) - 18, W, livRightFloor(W) - 18, W, livRightFloor(W), outer[2], livRightFloor(outer[2])]); paint(g, P.base, LW.detail);
    // top band of shade over both walls (multiply), drawn over the curtains as in the refs
    overlay(g, 'multiply', () => {
      const m = mulTo(P.wall, P.wallSh);
      clipDo(g, () => rectP(g, 0, 0, CX, FY), () => softFill(g, 4, m, () => { g.beginPath(); g.moveTo(240, -20); g.bezierCurveTo(520, 110, 900, 112, CX + 20, 96); g.lineTo(CX + 20, -20); g.closePath(); }));
      clipDo(g, () => rectP(g, CX, 0, W - CX, H), () => softFill(g, 4, m, () => { g.beginPath(); g.moveTo(CX - 20, 80); g.bezierCurveTo(1500, 92, 1780, 170, W + 20, 300); g.lineTo(W + 20, -20); g.lineTo(CX - 20, -20); g.closePath(); }));
      if (P.lamp) clipDo(g, () => rectP(g, 0, 0, CX, FY), () => softFill(g, 6, mulTo(P.wall, P.wallSh), () => polyP(g, [0, 150, 40, 330, 0, 400])));
    });
    // architecture lines
    line(g, CX, -5, CX, livRightFloor(CX), LW.arch * 0.8, '#5E3A2A');
    line(g, 0, FY, CX, FY, LW.arch, INK); line(g, CX, livRightFloor(CX), W, livRightFloor(W), LW.arch, INK);
    // rug (front, in perspective)
    shape(g, () => polyP(g, [490, 950, 1550, 950, 1650, H + 10, 400, H + 10]), P.rug, LW.small, P.rugSh, () => polyP(g, [490, 950, 1550, 950, 1556, 962, 486, 962]));
    // furniture
    plant(g, 1275, 866, 0.95, { pot: P.pot, potSh: dark(P.pot, 0.86), leaf: P.leaf, leafSh: P.leafSh });
    floorShadow(g, 1275, 870, 90, 12, P.floorSh, 4);
    floorLamp(g, 120, P);
    sofa(g, P);
    if (o.table !== false) coffeeTable(g, P);
  }
  function livingAnchors(o) {
    return {
      sofa: { x: 670, y: 742, s: 1 }, sofa_seat_l: { x: 500, y: 742, s: 1 }, sofa_seat_r: { x: 840, y: 742, s: 1 },
      table: { x: 1075, y: 848, s: 1 }, tablePhone: { x: 1180, y: 846, s: 1 },
      door: { x: 1619, y: 975, s: 1 }, window: { x: 527, y: 307, s: 1 }, lamp: { x: 120, y: 326, s: 1 }, plant: { x: 1275, y: 866, s: 1 },
      left: { x: 330, y: 990, s: 1.02 }, right: { x: 1560, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 },
    };
  }
  function bird(g, x, y, s, t) {
    const f = Math.sin(t * TAU * 3) * 0.5 + 0.5;
    g.beginPath(); g.moveTo(x - 22 * s, y - (6 + 10 * f) * s); g.quadraticCurveTo(x - 10 * s, y - 10 * s, x, y); g.quadraticCurveTo(x + 10 * s, y - 10 * s, x + 22 * s, y - (6 + 10 * f) * s);
    g.lineWidth = 3.4 * s; g.strokeStyle = '#3C3036'; g.stroke();
  }
  SETS.living = function (g, o) {
    o = o || {};
    const tod = LIV_PAL[o.tod] ? o.tod : 'evening';
    const xf = camXf(o.cam), base = (t) => 'living|' + t + '|' + (o.table === false ? 0 : 1);
    blit(g, xf, layer(base(tod), devRes(g, xf), (lg) => livingStatic(lg, o, tod)));
    if (o.todTo && LIV_PAL[o.todTo] && o.todK > 0) blit(g, xf, layer(base(o.todTo), devRes(g, xf), (lg) => livingStatic(lg, o, o.todTo)), Math.min(1, o.todK));
    if (o.bird != null) live(g, xf, (g2) => clipDo(g2, () => rectP(g2, 382, 127, 289, 360), () => { const k = o.bird; bird(g2, 360 + k * 360, 250 - 40 * Math.sin(k * 3), 1, k * 4); }));
    const P = LIV_PAL[o.todTo && o.todK >= 0.5 ? o.todTo : tod];
    return result(xf, livingAnchors(o), 990, LV.floorY, { tint: P.tint });
  };
  SETS.livingFront = function (g, o) {
    o = o || {};
    const tod = LIV_PAL[o.tod] ? o.tod : 'evening', xf = camXf(o.cam);
    if (o.table !== false) {
      const bb = { x: 680, y: 816, w: 800, h: 264 };
      blit(g, xf, layer('livingFront|' + tod, devRes(g, xf), (lg) => coffeeTable(lg, LIV_PAL[tod])), null, bb);
      if (o.todTo && LIV_PAL[o.todTo] && o.todK > 0) blit(g, xf, layer('livingFront|' + o.todTo, devRes(g, xf), (lg) => coffeeTable(lg, LIV_PAL[o.todTo])), Math.min(1, o.todK), bb);
    }
    return result(xf, livingAnchors(o), 990, LV.floorY);
  };

  // ================================================================ STREET (ref 05)
  const ST = { ledge: (x) => [684 - 49 * x / 1444, 725 - 69 * x / 1444, 851 - 118 * x / 1444] }; // ledge top edge, face top, face bottom at x
  function streetBuildings(g) {
    // pale sky
    rectP(g, 0, 0, W, 900); paint(g, C.stSky, 0);
    // orange stepped building (centre)
    shape(g, () => polyP(g, [700, 209, 963, 209, 963, -10, 1205, -10, 1205, 60, 1360, 60, 1360, 300, 1460, 300, 1460, 760, 700, 760]), C.stOrange, LW.small,
      dark(C.stOrange, 0.93), () => polyP(g, [1290, 60, 1360, 60, 1360, 300, 1460, 300, 1460, 760, 1290, 760]));
    // soft diagonal light across it
    clipDo(g, () => polyP(g, [700, 209, 963, 209, 963, -10, 1205, -10, 1205, 60, 1360, 60, 1360, 300, 1460, 300, 1460, 760, 700, 760]),
      () => softFill(g, 12, 'rgba(255,236,170,0.35)', () => polyP(g, [930, -10, 1080, -10, 820, 760, 670, 760])));
    // tan building behind the tree
    shape(g, () => rectP(g, 420, -10, 300, 770), C.stTan, LW.small, dark(C.stTan, 0.92), () => rectP(g, 660, -10, 60, 770));
    // brick building (left) with dark windows and a shadow side
    shape(g, () => rectP(g, -10, -10, 440, 770), C.stBrickBldg, LW.small, dark(C.stBrickBldg, 0.88), () => rectP(g, 392, -10, 40, 770));
    for (const [wx, ww] of [[-20, 70], [112, 74], [244, 72]]) for (const [wy, wh] of [[21, 160], [258, 156]]) {
      shape(g, () => rectP(g, wx, wy, ww, wh), C.stBrickWin, LW.small, dark(C.stBrickWin, 0.85), () => rectP(g, wx, wy, ww, 14));
    }
  }
  function streetGround(g) {
    const L = ST.ledge;
    // low wall: top face and front face
    polyP(g, [0, L(0)[0], 1460, L(1460)[0], 1460, L(1460)[1], 0, L(0)[1]]); paint(g, C.stLedgeTop, LW.small);
    polyP(g, [0, L(0)[1], 1460, L(1460)[1], 1460, L(1460)[2], 0, L(0)[2]]); paint(g, C.stLedgeFace, LW.small);
    // pavement
    polyP(g, [0, L(0)[2], 1460, L(1460)[2], W, 700, W, H, 0, H]); paint(g, C.stPave, 0);
    // a long soft light band and slab joints in perspective
    softFill(g, 20, 'rgba(255,248,210,0.3)', () => polyP(g, [0, 900, 1600, 760, 1920, 800, 0, 1010]));
    g.strokeStyle = C.stPaveLine; g.lineWidth = 3;
    const lines = [[0, 905, 1920, 742], [0, 1062, 1920, 860], [520, 772, 120, H], [1040, 742, 860, H], [1560, 760, 1720, H], [300, 820, -60, 1000]];
    for (const [a, b, c, d] of lines) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    line(g, 0, L(0)[2], 1460, L(1460)[2], LW.small, INK);
  }
  function streetTree(g) {
    floorShadow(g, 512, 700, 70, 9, dark(C.stLedgeTop, 0.85), 3);
    // trunk forking below the canopy, branches running up into it
    const trunkPath = () => { g.beginPath(); g.moveTo(494, 690); g.lineTo(500, 560); g.lineTo(440, 470); g.lineTo(458, 460); g.lineTo(510, 530); g.lineTo(522, 440); g.lineTo(540, 444); g.lineTo(530, 560); g.lineTo(534, 690); g.closePath(); };
    shape(g, trunkPath, C.stTrunk, LW.small, dark(C.stTrunk, 0.85), () => rectP(g, 518, 430, 30, 270));
    // canopy: a scalloped blob, lower right in shade; outline drawn once around the union
    const pts = [[506, 150, 70], [440, 205, 62], [600, 205, 64], [400, 300, 66], [630, 300, 62], [430, 392, 56], [584, 400, 60], [506, 280, 110], [506, 380, 60]];
    const blob = () => { g.beginPath(); for (const [x, y, r] of pts) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
    const fillBlob = () => { blob(); g.fillStyle = C.stTree; g.fill(); g.save(); blob(); g.clip(); g.beginPath(); g.ellipse(610, 400, 150, 120, -0.5, 0, TAU); g.fillStyle = C.stTreeSh; g.fill(); g.restore(); };
    g.lineWidth = LW.small * 2; g.strokeStyle = INK; blob(); g.stroke();
    fillBlob();
  }
  function streetLamp(g) {
    floorShadow(g, 209, 888, 54, 9, C.stShadow, 3);
    const post = C.stPost, sh = dark(post, 0.86);
    shape(g, () => rectP(g, 197, -20, 26, 600), post, LW.small, sh, () => rectP(g, 212, -20, 11, 600));
    shape(g, () => polyP(g, [188, 600, 232, 600, 246, 880, 174, 880]), post, LW.small, sh, () => polyP(g, [214, 600, 232, 600, 246, 880, 224, 880]));
    shape(g, () => rrP(g, 180, 572, 60, 30, 8), post, LW.small);
    shape(g, () => rrP(g, 168, 872, 84, 16, 5), post, LW.small);
  }
  function streetNear(g) {
    // near building on the right: brick quoins on its corner, orange-red wall, door
    shape(g, () => polyP(g, [1530, -10, W + 10, -10, W + 10, 912, 1530, 892]), C.stRight, LW.small, dark(C.stRight, 0.93), () => polyP(g, [1530, -10, 1600, -10, 1600, 894, 1530, 892]));
    softFill(g, 14, 'rgba(255,220,170,0.25)', () => polyP(g, [1640, -10, 1760, -10, 1560, 900, 1440, 900]));
    // door
    shape(g, () => rectP(g, 1752, 314, 200, 590), C.stDoorFrame, LW.small);
    shape(g, () => rectP(g, 1796, 356, 160, 548), C.stDoor, LW.small, dark(C.stDoor, 0.88), () => rectP(g, 1796, 356, 160, 20));
    shape(g, () => rectP(g, 1832, 396, 120, 226), C.stDoorGlass, LW.small, dark(C.stDoorGlass, 0.86), () => polyP(g, [1832, 396, 1952, 396, 1832, 520]));
    // quoins: alternate long/short blocks
    let y = -10, i = 0;
    while (y < 892) { const h = 82, long = i % 2 === 0; shape(g, () => rectP(g, 1444, y, long ? 150 : 104, h), C.stPier, LW.small, dark(C.stPier, 0.9), () => rectP(g, 1444, y + h - 14, 150, 14)); y += h; i++; }
  }
  function streetStatic(g, o) {
    streetBuildings(g); streetGround(g); streetTree(g); streetLamp(g); streetNear(g);
  }
  function streetAnchors() {
    return { left: { x: 765, y: 962, s: 1 }, right: { x: 1220, y: 962, s: 1 }, center: { x: 990, y: 962, s: 1 }, far: { x: 980, y: 860, s: 0.85 },
      corner: { x: 1444, y: 960, s: 1 }, lamp: { x: 209, y: 886, s: 1 }, offL: { x: -200, y: 962, s: 1 }, offR: { x: 2120, y: 962, s: 1 } };
  }
  SETS.street = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('street', devRes(g, xf), (lg) => streetStatic(lg, o)));
    return result(xf, streetAnchors(), 962, 851);
  };
  SETS.streetFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('streetFront', devRes(g, xf), (lg) => streetNear(lg)), null, { x: 1420, y: 0, w: 500, h: 930 });
    return result(xf, streetAnchors(), 962, 851);
  };

  // ================================================================ PLAIN (ref 08)
  SETS.plain = function (g, o) {
    o = o || {}; const col = o.color || X.plain, vig = o.vignette == null ? 0.1 : o.vignette;
    const xf = camXf(o.cam);
    blit(g, xf, layer('plain|' + col + '|' + vig, 1, (lg) => {
      lg.fillStyle = col; lg.fillRect(0, 0, W, H);
      if (vig > 0) overlay(lg, 'multiply', () => { const gr = lg.createRadialGradient(W / 2, H * 0.46, H * 0.35, W / 2, H * 0.5, H * 1.05); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, mix('#FFFFFF', dark(col, 0.7), vig * 1.5)); lg.fillStyle = gr; lg.fillRect(0, 0, W, H); });
    }));
    return result(xf, { center: { x: 960, y: 1180, s: 1.15 }, left: { x: 560, y: 1180, s: 1.15 }, right: { x: 1360, y: 1180, s: 1.15 }, stand: { x: 960, y: 980, s: 1 } }, 1180, 1080);
  };

  // ================================================================ shared room helpers
  function wallBand(g, wall, wallSh, clipRect, curve) {
    overlay(g, 'multiply', () => clipDo(g, () => rectP(g, clipRect[0], clipRect[1], clipRect[2], clipRect[3]), () => softFill(g, 4, mulTo(wall, wallSh), () => { g.beginPath(); g.moveTo(curve[0], curve[1]); g.bezierCurveTo(curve[2], curve[3], curve[4], curve[5], curve[6], curve[7]); g.lineTo(curve[6], -20); g.lineTo(curve[0], -20); g.closePath(); })));
  }
  function planks(g, y0, col, lineCol) {
    rectP(g, 0, y0, W, H - y0); paint(g, col, 0);
    g.strokeStyle = lineCol; g.lineWidth = 3;
    const rows = []; let y = y0, h = 26; while (y < H) { rows.push(y); y += h; h *= 1.22; }
    rows.forEach((ry, i) => { if (i) { g.beginPath(); g.moveTo(0, ry); g.lineTo(W, ry); g.stroke(); } const nh = (rows[i + 1] || H) - ry; for (let x = (i * 337) % 520 + 80; x < W; x += 520) { g.beginPath(); g.moveTo(x, ry); g.lineTo(x - 6, ry + nh); g.stroke(); } });
  }
  function box(g, x, y, w, h, o) {
    o = o || {}; const top = o.top == null ? Math.min(34, h * 0.16) : o.top;
    const bc = C.box, bs = C.boxSh, bt = C.boxTop;
    // top face (thin, perspective), front face with one shadow band on the right, tape, marker scribble
    if (top > 0) { shape(g, () => polyP(g, [x + 10, y - top, x + w - 10, y - top, x + w, y, x, y]), bt, LW.small); if (!o.open) { rectP(g, x + w / 2 - 18, y - top, 36, top); paint(g, C.tape, LW.detail); } }
    if (o.open) {
      shape(g, () => polyP(g, [x + 4, y, x + w * 0.46, y, x + w * 0.38, y - h * 0.32, x - w * 0.06, y - h * 0.26]), bt, LW.small, bs, () => polyP(g, [x - 20, y - h * 0.4, x + w * 0.12, y - h * 0.4, x + w * 0.2, y + 2, x - 20, y]));
      shape(g, () => polyP(g, [x + w * 0.54, y, x + w - 4, y, x + w * 1.08, y - h * 0.24, x + w * 0.64, y - h * 0.32]), bt, LW.small);
    }
    shape(g, () => rectP(g, x, y, w, h), bc, LW.big, bs, () => polyP(g, [x + w * 0.78, y, x + w, y, x + w, y + h, x + w * 0.72, y + h]));
    if (!o.open) { rectP(g, x + w / 2 - 18, y, 36, Math.min(h * 0.32, 70)); paint(g, C.tape, LW.detail); }
    if (o.label !== false) {
      g.strokeStyle = '#2a2a2a'; g.lineWidth = 4.5; g.beginPath();
      const lx = x + w * 0.16, ly = y + h * 0.58, lw2 = w * 0.36;
      g.moveTo(lx, ly); for (let i = 1; i <= 6; i++) g.lineTo(lx + lw2 * i / 6, ly + (i % 2 ? -10 : 6)); g.stroke();
      g.beginPath(); g.moveTo(lx + 4, ly + 30); g.lineTo(lx + lw2 * 0.7, ly + 26); g.stroke();
    }
  }

  // ================================================================ MUM'S KITCHEN
  const KI = { wall: '#F8DAA2', wallSh: '#EDC28A', tile: '#FFF3DA', tileLine: '#EAD3AE', cab: '#7DBAB4', cabSh: '#66A39E', cabLow: '#5E9E9F', cabLowSh: '#4F8889', top: '#D9A06A', topSh: '#BD8456', floor: '#D88E5E', floorB: '#E5A070', fridge: '#F4EEE3', fridgeSh: '#DDD3C3' };
  function kitchenIsland(g) {
    floorShadow(g, 960, 1070, 520, 26, '#B8734A', 8);
    shape(g, () => rectP(g, 470, 868, 980, 260), KI.cabLow, LW.big, KI.cabLowSh, () => rectP(g, 1300, 868, 150, 260));
    for (const x of [710, 960, 1210]) line(g, x, 900, x, 1100, LW.small);
    for (const x of [690, 730, 940, 980, 1190, 1230]) { ellP(g, x, 960, 7, 7); paint(g, '#F4E3C3', LW.detail); }
    shape(g, () => rrP(g, 440, 836, 1040, 38, 8), KI.top, LW.big, KI.topSh, () => rectP(g, 440, 858, 1040, 20));
    // teapot and cup on the island
    shape(g, () => { g.beginPath(); g.ellipse(640, 790, 62, 50, 0, Math.PI * 0.95, Math.PI * 2.05); g.lineTo(700, 836); g.lineTo(580, 836); g.closePath(); }, '#E37F78', LW.small, '#C9665F', () => rectP(g, 650, 730, 70, 110));
    shape(g, () => polyP(g, [698, 800, 744, 770, 750, 778, 706, 820]), '#E37F78', LW.small);
    shape(g, () => rrP(g, 616, 732, 48, 14, 6), '#E37F78', LW.small);
    shape(g, () => { g.beginPath(); g.moveTo(1240, 800); g.lineTo(1300, 800); g.lineTo(1294, 836); g.lineTo(1246, 836); g.closePath(); }, '#FFFFFF', LW.small, '#E9E2D6', () => rectP(g, 1276, 790, 30, 50));
    g.beginPath(); g.arc(1306, 816, 12, -1.2, 1.2); g.lineWidth = LW.small; g.strokeStyle = INK; g.stroke();
  }
  function kitchenStatic(g, o) {
    const FY = 880;
    rectP(g, 0, 0, W, FY); paint(g, KI.wall, 0);
    // floor: two-tone terracotta tiles in rows
    rectP(g, 0, FY, W, H - FY); paint(g, KI.floor, 0);
    { let y = FY, h = 40, row = 0; while (y < H) { const tw = 120 + row * 30; for (let x = -(row % 2) * tw / 2; x < W; x += tw * 2) { rectP(g, x, y, tw, h); paint(g, KI.floorB, 0); } y += h; h *= 1.25; row++; }
      g.strokeStyle = '#C47A4D'; g.lineWidth = 2.5; y = FY; h = 40; while (y < H) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); y += h; h *= 1.25; } }
    // splashback tiles
    rectP(g, 0, 440, W, 190); paint(g, KI.tile, 0);
    g.strokeStyle = KI.tileLine; g.lineWidth = 2.5;
    for (let y = 440; y <= 630; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (let x = 0; x <= W; x += 64) { g.beginPath(); g.moveTo(x, 440); g.lineTo(x, 630); g.stroke(); }
    line(g, 0, 440, W, 440, LW.detail);
    // window with a scalloped valance
    windowBox(g, 800, 150, 400, 270, { sky: o.sky || 'sunset', seed: 21, frame: '#F6E3BE', t: 22, mull: 18, sill: false });
    shape(g, () => rectP(g, 780, 420, 440, 24), '#F6E3BE', LW.small, '#E3CBA0', () => rectP(g, 780, 434, 440, 12), X.inkSoft);
    shape(g, () => { g.beginPath(); g.moveTo(784, 138); g.lineTo(1216, 138); g.lineTo(1216, 196); for (let i = 7; i >= 0; i--) { const x = 784 + i * 54; g.arc(x + 27, 196, 27, 0, Math.PI, false); } g.closePath(); }, C.bubRed, LW.small, '#CF6A63', () => rectP(g, 784, 138, 432, 18));
    plant(g, 1120, 420, 0.9, { kind: 'small', pot: '#F2F0EA', potSh: '#D8D4CA' });
    // upper cabinets
    const upper = (x, w) => {
      shape(g, () => rectP(g, x, 110, w, 300), KI.cab, LW.big, KI.cabSh, () => rectP(g, x, 380, w, 30));
      const n = Math.round(w / 170); for (let i = 1; i < n; i++) line(g, x + w * i / n, 110, x + w * i / n, 410, LW.small);
      for (let i = 0; i < n; i++) { const kx = x + w * (i + 0.5) / n + (i % 2 ? -w / n * 0.36 : w / n * 0.36); ellP(g, kx, 360, 8, 8); paint(g, '#F4E3C3', LW.detail); }
    };
    upper(90, 640); upper(1290, 270);
    // utensil rail with ladle, spatula, whisk
    line(g, 160, 470, 640, 470, 5);
    const hook = (x, len, kind) => {
      line(g, x, 470, x, 470 + len, 5, INK); line(g, x, 470, x, 470 + len, 2.5, '#B0B5BA');
      if (kind === 0) { ellP(g, x, 470 + len + 18, 22, 18); paint(g, '#B0B5BA', LW.detail); }
      else if (kind === 1) { rrP(g, x - 18, 470 + len, 36, 40, 6); paint(g, '#E2A35E', LW.detail); }
      else { ellP(g, x, 470 + len + 10, 14, 26); paint(g, null, LW.detail); }
    };
    hook(250, 70, 0); hook(360, 60, 1); hook(470, 64, 2); hook(570, 74, 0);
    // fridge
    floorShadow(g, 1735, FY + 4, 170, 10, '#B8734A', 4);
    shape(g, () => rrP(g, 1590, 120, 290, FY - 120, 18), KI.fridge, LW.big, KI.fridgeSh, () => rectP(g, 1830, 110, 60, FY));
    line(g, 1592, 420, 1878, 420, LW.small);
    shape(g, () => rrP(g, 1612, 300, 16, 90, 8), '#C9CED3', LW.small); shape(g, () => rrP(g, 1612, 450, 16, 120, 8), '#C9CED3', LW.small);
    for (const [mx, my, mc] of [[1700, 220, C.bubRed], [1760, 260, C.bubYellow], [1730, 520, C.bubBlue]]) { ellP(g, mx, my, 14, 14); paint(g, mc, LW.detail); }
    shape(g, () => { g.save(); g.translate(1760, 590); g.rotate(0.06); rectP(g, -48, -58, 96, 116); g.restore(); }, '#FFFFFF', LW.detail);
    g.save(); g.translate(1760, 590); g.rotate(0.06); ellP(g, -10, -14, 18, 18); paint(g, C.bubYellow, 2); g.beginPath(); g.moveTo(-40, 40); g.quadraticCurveTo(0, 10, 40, 40); g.lineWidth = 3; g.strokeStyle = C.leaf; g.stroke(); g.restore();
    // counter: lower cabinets, worktop
    shape(g, () => rectP(g, -10, 652, 1600, 210), KI.cabLow, LW.big, KI.cabLowSh, () => rectP(g, -10, 652, 1600, 22));
    for (let x = 190; x < 1590; x += 200) line(g, x, 674, x, 862, LW.small);
    for (let x = 90; x < 1590; x += 200) { ellP(g, x + (x % 400 < 200 ? 70 : -70), 720, 8, 8); paint(g, '#F4E3C3', LW.detail); }
    shape(g, () => rectP(g, -10, 862, 1600, 20), '#3F6E70', LW.small);
    shape(g, () => rrP(g, -14, 618, 1610, 38, 6), KI.top, LW.big, KI.topSh, () => rectP(g, -14, 640, 1610, 20));
    // worktop objects: utensil crock, kettle, mug, chopping board, fruit bowl
    shape(g, () => rrP(g, 230, 540, 70, 80, 10), '#F2F0EA', LW.small, '#D8D4CA', () => rectP(g, 276, 530, 30, 100));
    for (const [dx, dh] of [[-14, 70], [4, 86], [18, 64]]) { line(g, 265 + dx, 540, 265 + dx * 1.6, 540 - dh, 10); line(g, 265 + dx, 540, 265 + dx * 1.6, 540 - dh, 5, '#C98E5A'); ellP(g, 265 + dx * 1.6, 540 - dh, 9, 13); paint(g, '#C98E5A', LW.detail); }
    // kettle (coral)
    shape(g, () => { g.beginPath(); g.moveTo(430, 618); g.lineTo(560, 618); g.quadraticCurveTo(566, 520, 520, 500); g.lineTo(470, 500); g.quadraticCurveTo(424, 520, 430, 618); g.closePath(); }, C.bubRed, LW.small, '#C9665F', () => polyP(g, [520, 490, 580, 490, 580, 630, 524, 630]));
    shape(g, () => polyP(g, [438, 560, 398, 530, 392, 538, 432, 590]), C.bubRed, LW.small);
    g.beginPath(); g.moveTo(462, 502); g.quadraticCurveTo(495, 440, 528, 502); g.lineWidth = 9 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#3F3F44'; g.stroke();
    shape(g, () => rrP(g, 640, 560, 54, 58, 8), X.teal, LW.small, C.hoodieSh || '#2F7280', () => rectP(g, 672, 550, 30, 80));
    g.beginPath(); g.arc(694, 588, 14, -1.3, 1.3); g.lineWidth = LW.small; g.strokeStyle = INK; g.stroke();
    shape(g, () => { g.save(); g.translate(1010, 560); g.rotate(-0.12); rrP(g, -70, -90, 140, 180, 26); g.restore(); }, '#E2B07A', LW.small, '#CF9B66', () => { g.save(); g.translate(1010, 560); g.rotate(-0.12); rectP(g, 30, -100, 50, 200); g.restore(); });
    g.save(); g.translate(1010, 560); g.rotate(-0.12); ellP(g, 0, -64, 12, 12); paint(g, KI.tile, LW.detail); g.restore();
    for (const [fx, fy, fc] of [[1260, 580, '#F4A454'], [1300, 572, '#F4A454'], [1338, 584, C.bubRed], [1282, 556, '#9ACB6A']]) { ellP(g, fx, fy, 24, 24); paint(g, fc, LW.small); }
    shape(g, () => { g.beginPath(); g.moveTo(1220, 588); g.lineTo(1380, 588); g.quadraticCurveTo(1370, 620, 1340, 618); g.lineTo(1260, 618); g.quadraticCurveTo(1230, 620, 1220, 588); g.closePath(); }, '#F2F0EA', LW.small, '#D8D4CA', () => rectP(g, 1300, 580, 90, 50));
    // light: wall band and soft window beams
    wallBand(g, KI.wall, KI.wallSh, [0, 0, W, 440], [-20, 120, 600, 30, 1400, 30, W + 20, 140]);
    clipDo(g, () => rectP(g, 0, 440, 1590, 178), () => softFill(g, 12, 'rgba(255,248,226,0.4)', () => polyP(g, [820, 444, 1180, 444, 1300, FY, 760, FY]), 'screen'));
    softFill(g, 16, 'rgba(255,244,214,0.16)', () => polyP(g, [760, FY + 2, 1300, FY + 2, 1460, H, 640, H]), 'screen');
    line(g, 0, FY, 1590, FY, LW.arch);
    if (o.island) kitchenIsland(g);
  }
  function kitchenAnchors() { return { center: { x: 960, y: 985, s: 1 }, left: { x: 600, y: 985, s: 1 }, right: { x: 1320, y: 985, s: 1 }, counter: { x: 960, y: 620, s: 1 }, window: { x: 1000, y: 285, s: 1 }, island: { x: 960, y: 836, s: 1 } }; }
  SETS.mumKitchen = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('kitchen|' + (o.sky || 'sunset') + '|' + (o.island ? 1 : 0), devRes(g, xf), (lg) => kitchenStatic(lg, o)));
    return result(xf, kitchenAnchors(), 985, 880);
  };
  SETS.mumKitchenFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('kitchenFront', devRes(g, xf), (lg) => kitchenIsland(lg)), null, { x: 420, y: 720, w: 1080, h: 360 });
    return result(xf, kitchenAnchors(), 985, 880);
  };

  // ================================================================ FRIEND'S FLAT (moving boxes; colours from ref 10)
  const FF = { wall: '#EBDCBF', wallSh: '#DCC8A3', floor: '#C79764', floorLine: '#A37850', skirt: '#E2D3B6', curtain: '#6C8FAB', curtainSh: '#5B7C97', frame: '#F3EAD6' };
  function flatFrontBoxes(g) {
    floorShadow(g, 1700, 1086, 300, 24, '#9A7048', 8);
    box(g, 1460, 900, 520, 240, { top: 40 });
    box(g, 1560, 700, 340, 200, { top: 34, open: true });
  }
  function flatStatic(g, o) {
    const FY = 846;
    rectP(g, 0, 0, W, FY); paint(g, FF.wall, 0);
    planks(g, FY, FF.floor, FF.floorLine);
    // ghosts of pictures that were taken down, and their nails
    for (const [x, y, w, h] of [[560, 200, 230, 280], [840, 250, 120, 150]]) { rectP(g, x, y, w, h); paint(g, '#F4E9D2', 0); ellP(g, x + w / 2, y - 16, 4, 4); paint(g, '#6A5A4A', 0); }
    // window with blue curtains (ref 10)
    windowBox(g, 1260, 110, 500, 450, { sky: o.sky || 'sunset', seed: 31, frame: FF.frame, ink: '#6B5A48', t: 24, mull: 20 });
    const cur = (x, flip) => {
      const path = () => { g.beginPath(); g.moveTo(x, 78); g.lineTo(x + 130, 78); g.quadraticCurveTo(x + 134 + (flip ? 10 : -10), 360, x + 136 + (flip ? 14 : -6), 600); g.lineTo(x - (flip ? -6 : 14), 600); g.quadraticCurveTo(x - 4, 360, x, 78); g.closePath(); };
      shape(g, path, FF.curtain, LW.small, FF.curtainSh, () => { g.beginPath(); for (const fx of [x + 26, x + 78]) { g.rect(fx, 70, 22, 540); } });
      g.strokeStyle = INK; g.lineWidth = LW.detail; for (const fx of [x + 48, x + 102]) { g.beginPath(); g.moveTo(fx, 96); g.lineTo(fx + (flip ? 6 : -6), 590); g.stroke(); }
    };
    cur(1160, false); cur(1730, true);
    shape(g, () => rrP(g, 1130, 64, 760, 14, 7), '#9C9C9A', LW.detail); ellP(g, 1130, 71, 12, 12); paint(g, '#9C9C9A', LW.detail); ellP(g, 1890, 71, 12, 12); paint(g, '#9C9C9A', LW.detail);
    wallBand(g, FF.wall, FF.wallSh, [0, 0, W, FY], [-20, 150, 500, 40, 1300, 20, W + 20, 120]);
    softFill(g, 14, 'rgba(255,246,226,0.45)', () => polyP(g, [1290, 600, 1730, 600, 1300, FY, 760, FY]));
    softFill(g, 14, 'rgba(255,240,210,0.35)', () => polyP(g, [760, FY + 4, 1300, FY + 4, 1000, H, 360, H]));
    // skirting
    shape(g, () => rectP(g, -10, FY - 22, W + 20, 22), FF.skirt, LW.small);
    // stacks of moving boxes
    floorShadow(g, 300, FY + 30, 290, 18, '#9A7048', 6);
    box(g, 60, 600, 440, 262, {}); box(g, 110, 400, 340, 200, { top: 30 }); box(g, 190, 268, 190, 132, { top: 24, label: false });
    floorShadow(g, 700, FY + 26, 170, 14, '#9A7048', 6);
    box(g, 560, 690, 300, 172, {}); box(g, 590, 548, 240, 142, { top: 28, open: true });
    // rolled rug leaning, terracotta plant waiting to move, one box by the window
    shape(g, () => { g.save(); g.translate(1050, 860); g.rotate(-0.12); rrP(g, -32, -450, 64, 452, 30); g.restore(); }, '#C66A55', LW.small, '#A8564A', () => { g.save(); g.translate(1050, 860); g.rotate(-0.12); rectP(g, 8, -470, 40, 480); g.restore(); });
    g.save(); g.translate(1050, 860); g.rotate(-0.12);
    for (const by of [-330, -120]) { rectP(g, -33, by, 66, 12); paint(g, '#E8D5A8', LW.detail); }
    ellP(g, 0, -446, 32, 13); paint(g, '#E9B07A', LW.small);
    g.beginPath(); g.ellipse(0, -446, 20, 8, 0, 0.3, TAU * 0.9); g.lineWidth = LW.detail; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(0, -446, 9, 3.5, 0, 0.3, TAU * 0.85); g.stroke();
    g.restore();
    floorShadow(g, 1620, FY + 34, 180, 14, '#9A7048', 6);
    box(g, 1470, 712, 300, 160, { top: 28 });
    plant(g, 1330, 876, 0.75, { pot: '#BE7552', potSh: '#A5623F', leaf: '#7FA25F', leafSh: '#6A8A4E' });
    if (o.front !== false && o.frontInBg) flatFrontBoxes(g);
  }
  function flatAnchors() { return { center: { x: 960, y: 985, s: 1 }, left: { x: 640, y: 985, s: 1 }, right: { x: 1300, y: 985, s: 1 }, window: { x: 1510, y: 335, s: 1 }, boxes: { x: 280, y: 600, s: 1 } }; }
  SETS.friendFlat = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('flat|' + (o.sky || 'sunset'), devRes(g, xf), (lg) => flatStatic(lg, o)));
    return result(xf, flatAnchors(), 985, 846);
  };
  SETS.friendFlatFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('flatFront', devRes(g, xf), (lg) => flatFrontBoxes(lg)), null, { x: 1420, y: 640, w: 500, h: 440 });
    return result(xf, flatAnchors(), 985, 846);
  };

  // ================================================================ PARTY (hook montage)
  const PA = { wall: '#F4BB98', wallSh: '#E6A27F', floor: '#C98B5E', floorLine: '#A9714B', cloth: '#5FB0B5', clothSh: '#4A969B', frame: '#E9A97C' };
  const CHAIN = ['#3A8594', '#F4BF54', '#E37F78', '#7BAFE1', '#77CC81'];
  function paperChain(g, x0, y0, x1, y1, sag, n, phase) {
    const pt = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
    for (let i = 0; i <= n; i++) {
      const t = i / n, [x, y] = pt(t), [xa, ya] = pt(Math.min(1, t + 0.01)), a = Math.atan2(ya - y, xa - x);
      g.save(); g.translate(x, y); g.rotate(a);
      const col = CHAIN[(i + phase) % CHAIN.length];
      if (i % 2 === 0) { ellP(g, 0, 0, 26, 17); g.lineWidth = 9 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = col; g.stroke(); }
      else { ellP(g, 0, 0, 24, 7); g.lineWidth = 8 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = col; g.stroke(); }
      g.restore();
    }
  }
  function rosette(g, x, y, r, col) { // paper fan rosette
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; polyP(g, [x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + TAU / 12) * r, y + Math.sin(a + TAU / 12) * r]); paint(g, i % 2 ? col : dark(col, 0.85), 0); }
    g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); paint(g, null, LW.detail);
    ellP(g, x, y, r * 0.28, r * 0.28); paint(g, '#FFF4E3', LW.detail);
  }
  function bunting(g, x0, y0, x1, y1, sag, n) {
    const pt = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
    g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = pt(i / 40); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < n; i++) { const [ax, ay] = pt((i + 0.15) / n), [bx, by] = pt((i + 0.85) / n); const mx = (ax + bx) / 2, my = (ay + by) / 2 + 70; shape(g, () => polyP(g, [ax, ay, bx, by, mx, my]), CHAIN[(i + 2) % CHAIN.length], LW.detail, null, null); }
  }
  function balloon(g, x, y, r, col, tx, ty) {
    g.beginPath(); g.moveTo(x, y + r * 1.2 + 10); g.bezierCurveTo(x - 30, y + r * 1.6 + 60, x + 30, (y + ty) / 2 + 60, tx, ty); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke();
    shape(g, () => { g.beginPath(); g.moveTo(x, y + r * 1.2); g.bezierCurveTo(x - r * 1.35, y + r * 0.6, x - r * 1.1, y - r * 1.2, x, y - r * 1.15); g.bezierCurveTo(x + r * 1.1, y - r * 1.2, x + r * 1.35, y + r * 0.6, x, y + r * 1.2); g.closePath(); }, col, LW.small, dark(col, 0.85), () => { g.beginPath(); g.ellipse(x + r * 0.5, y + r * 0.35, r * 0.75, r * 1.1, -0.3, 0, TAU); });
    shape(g, () => polyP(g, [x - 9, y + r * 1.32, x + 9, y + r * 1.32, x, y + r * 1.18]), col, LW.detail);
    ellP(g, x - r * 0.42, y - r * 0.5, r * 0.13, r * 0.24); g.fillStyle = 'rgba(255,255,255,0.65)'; g.fill();
  }
  function snackTable(g) {
    floorShadow(g, 1310, 975, 360, 22, '#9C6644', 7);
    for (const x of [1010, 1610]) shape(g, () => rectP(g, x - 12, 820, 24, 150), '#9C6A48', LW.small);
    // tablecloth: top face, draped front with folds and a scalloped hem
    shape(g, () => polyP(g, [990, 636, 1630, 636, 1650, 662, 970, 662]), PA.cloth, LW.big);
    shape(g, () => { g.beginPath(); g.moveTo(970, 662); g.lineTo(1650, 662); g.lineTo(1656, 830); for (let i = 9; i >= 0; i--) { const x = 964 + i * 69.2; g.quadraticCurveTo(x + 34.6, 856, x, 830); } g.closePath(); }, PA.cloth, LW.big, PA.clothSh,
      () => { g.beginPath(); for (const x of [1060, 1250, 1440, 1610]) g.rect(x, 650, 34, 220); });
    // chips bowl, cake with candles, cups, jug
    shape(g, () => { g.beginPath(); g.moveTo(1030, 610); for (let i = 0; i < 7; i++) g.lineTo(1040 + i * 20, 590 - (i % 2) * 18); g.lineTo(1170, 610); g.closePath(); }, C.bubYellow, LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(1020, 608); g.lineTo(1180, 608); g.quadraticCurveTo(1170, 648, 1100, 650); g.quadraticCurveTo(1030, 648, 1020, 608); g.closePath(); }, C.bubRed, LW.small, '#C9665F', () => rectP(g, 1120, 600, 70, 60));
    shape(g, () => rrP(g, 1230, 560, 170, 82, 10), '#FFF6EA', LW.small, '#EADFCF', () => rectP(g, 1350, 550, 60, 100));
    shape(g, () => { g.beginPath(); g.moveTo(1230, 586); g.lineTo(1400, 586); g.lineTo(1400, 572); g.quadraticCurveTo(1400, 560, 1388, 560); g.lineTo(1242, 560); g.quadraticCurveTo(1230, 560, 1230, 572); g.closePath(); }, '#F2A7B6', LW.detail);
    for (const cx of [1275, 1315, 1355]) { rectP(g, cx - 5, 526, 10, 34); paint(g, X.tealLight, LW.detail); ellP(g, cx, 514, 6, 10); paint(g, C.bubYellow, 2); }
    for (let i = 0; i < 3; i++) shape(g, () => polyP(g, [1440 + i * 4, 640 - i * 22, 1500 - i * 4, 640 - i * 22, 1494 - i * 4, 596 - i * 22, 1446 + i * 4, 596 - i * 22]), i % 2 ? X.teal : C.bubRed, LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(1540, 640); g.lineTo(1600, 640); g.lineTo(1596, 560); g.lineTo(1580, 548); g.lineTo(1556, 548); g.lineTo(1544, 560); g.closePath(); }, 'rgba(255,255,255,0.9)', LW.small);
    rectP(g, 1546, 590, 50, 48); paint(g, '#F4A454', 0);
    g.beginPath(); g.moveTo(1544, 560); g.lineTo(1556, 548); g.lineTo(1580, 548); g.lineTo(1596, 560); g.lineTo(1600, 640); g.lineTo(1540, 640); g.closePath(); paint(g, null, LW.small);
  }
  function partyStatic(g, o) {
    const FY = 846;
    rectP(g, 0, 0, W, FY); paint(g, PA.wall, 0);
    planks(g, FY, PA.floor, PA.floorLine);
    windowBox(g, 220, 160, 400, 380, { sky: o.sky || 'dusk', seed: 41, frame: PA.frame, t: 22, mull: 18 });
    wallBand(g, PA.wall, PA.wallSh, [0, 0, W, FY], [-20, 200, 600, 60, 1300, 60, W + 20, 220]);
    softFill(g, 40, 'rgba(255,230,190,0.35)', () => ellP(g, 1300, 520, 560, 320), 'screen');
    line(g, 0, FY, W, FY, LW.arch);
    // decorations
    paperChain(g, -30, 40, 960, 54, 150, 26, 0); paperChain(g, 960, 54, 1950, 30, 160, 26, 2);
    for (const [rx, ry, rc] of [[960, 54, C.bubYellow], [-10, 40, X.teal], [1930, 32, C.bubRed]]) rosette(g, rx, ry, 46, rc);
    bunting(g, -20, 250, 1940, 230, 90, 16);
    balloon(g, 1760, 380, 70, X.teal, 1630, 650);
    balloon(g, 860, 360, 86, C.bubRed, 990, 650);
    snackTable(g);
  }
  function partyAnchors() { return { left: { x: 480, y: 985, s: 1 }, center: { x: 800, y: 985, s: 1 }, right: { x: 1560, y: 985, s: 1 }, table: { x: 1310, y: 636, s: 1 }, behindTable: { x: 1310, y: 930, s: 0.95 } }; }
  SETS.party = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('party|' + (o.sky || 'dusk'), devRes(g, xf), (lg) => partyStatic(lg, o)));
    return result(xf, partyAnchors(), 985, 846, { tint: null });
  };
  SETS.partyFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('partyFront', devRes(g, xf), (lg) => snackTable(lg)), null, { x: 940, y: 480, w: 740, h: 520 });
    return result(xf, partyAnchors(), 985, 846);
  };

  // ================================================================ CLOSE-UPS: window and clock
  // windowView: the living-room window filling the frame (Q04 "the window goes to dusk", "a calm sunset, a bird").
  // opts: tod (evening|morning|dusk), todTo + todK (crossfade), bird (0..1 across the glass), cam
  function windowViewStatic(g, tod) {
    const P = LIV_PAL[tod] || LIV_PAL.evening;
    rectP(g, 0, 0, W, H); paint(g, P.wall, 0);
    if (P.lamp) softFill(g, 80, rgba(P.lit, 0.35), () => ellP(g, 60, 600, 420, 700));
    windowBox(g, 470, 110, 980, 760, { frame: P.winFrame, sky: P.sky, seed: 5, ink: '#5E3A2A', t: 52, mull: 40, lw: 4.5 });
    curtain(g, 250, 40, 260, 1010, P, false); curtain(g, 1410, 40, 260, 1010, P, true);
    shape(g, () => rrP(g, 200, 26, 1520, 24, 12), P.rod, LW.small);
    ellP(g, 200, 38, 24, 24); paint(g, P.rod, LW.small); ellP(g, 1720, 38, 24, 24); paint(g, P.rod, LW.small);
    plant(g, 1280, 870, 1.0, { kind: 'small', pot: P.pot, potSh: dark(P.pot, 0.86), leaf: P.leaf, leafSh: P.leafSh });
    overlay(g, 'multiply', () => softFill(g, 6, mulTo(P.wall, P.wallSh), () => { g.beginPath(); g.moveTo(-20, 160); g.bezierCurveTo(600, 30, 1300, 30, W + 20, 160); g.lineTo(W + 20, -20); g.lineTo(-20, -20); g.closePath(); }));
  }
  SETS.windowView = function (g, o) {
    o = o || {}; const tod = LIV_PAL[o.tod] ? o.tod : 'evening', xf = camXf(o.cam);
    blit(g, xf, layer('windowView|' + tod, devRes(g, xf), (lg) => windowViewStatic(lg, tod)));
    if (o.todTo && LIV_PAL[o.todTo] && o.todK > 0) blit(g, xf, layer('windowView|' + o.todTo, devRes(g, xf), (lg) => windowViewStatic(lg, o.todTo)), Math.min(1, o.todK));
    if (o.bird != null) live(g, xf, (g2) => clipDo(g2, () => rectP(g2, 522, 162, 876, 656), () => { const k = o.bird; bird(g2, 440 + k * 1040, 420 - 120 * Math.sin(k * 3.1), 2.2, k * 5); }));
    return result(xf, { window: { x: 960, y: 490, s: 1 }, glass: { x: 960, y: 490, s: 1, w: 876, h: 656 }, sill: { x: 960, y: 870, s: 1 } }, 1080, 1080, { tint: (LIV_PAL[tod] || {}).tint || null });
  };
  // clockView: a big wall clock on the office wall. opts: clock (time), night, cam
  SETS.clockView = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), night = !!o.night;
    blit(g, xf, layer('clockView|' + (night ? 1 : 0), devRes(g, xf), (lg) => {
      rectP(lg, 0, 0, W, H); paint(lg, C.officeWallBack, 0);
      overlay(lg, 'multiply', () => softFill(lg, 6, mulTo(C.officeWallBack, C.officeWallBackSh), () => { lg.beginPath(); lg.moveTo(-20, 230); lg.bezierCurveTo(500, 60, 1300, 50, W + 20, 260); lg.lineTo(W + 20, -20); lg.lineTo(-20, -20); lg.closePath(); })); 
      softFill(lg, 14, 'rgba(255,248,226,0.35)', () => polyP(lg, [1300, -20, 1600, -20, 1100, H + 20, 800, H + 20]));
      clockFace(lg, 960, 540, 380, '#E6C39F');
      if (night) overlay(lg, 'multiply', () => { const gr = lg.createRadialGradient(1500, 900, 60, 1200, 700, 1500); gr.addColorStop(0, '#E9C6A0'); gr.addColorStop(0.4, '#9A8CB0'); gr.addColorStop(1, '#5E6192'); lg.fillStyle = gr; lg.fillRect(0, 0, W, H); });
    }));
    live(g, xf, (g2) => clockHands(g2, 960, 540, 380, o.clock != null ? o.clock : 17));
    return result(xf, { clock: { x: 960, y: 540, s: 1, r: 380 } }, 1080, 1080, { tint: night ? '#9C98C4' : null });
  };

  // ================================================================ easing and text helpers
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeInCubic = (t) => Math.pow(clamp(t), 3);
  const easeOutBack = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function wrap(g, text, maxW) {
    const words = String(text).split(/\s+/); const lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function handset(g, x, y, s, col) { // phone handset glyph
    g.save(); g.translate(x, y); g.rotate(-0.75); g.scale(s, s);
    g.beginPath(); g.moveTo(-14, -26); g.quadraticCurveTo(-24, 0, -14, 26); g.lineTo(-4, 26); g.lineTo(-2, 12); g.lineTo(-8, 8); g.quadraticCurveTo(-11, 0, -8, -8); g.lineTo(-2, -12); g.lineTo(-4, -26); g.closePath();
    g.fillStyle = col; g.fill(); g.restore();
  }
  function msgGlyph(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); rrP(g, -20, -16, 40, 28, 10); g.fillStyle = col; g.fill();
    polyP(g, [-8, 10, -14, 22, 2, 10]); g.fill(); g.restore();
  }

  // ================================================================ CALL (split screen)
  function panelFrame(g, r, cb, rad) {
    rad = rad || 44;
    rrP(g, r.x + 12, r.y + 14, r.w, r.h, rad); g.fillStyle = 'rgba(110,52,24,0.22)'; g.fill();
    rrP(g, r.x, r.y, r.w, r.h, rad); g.fillStyle = '#FFF4E3'; g.fill();
    const inner = { x: r.x + 14, y: r.y + 14, w: r.w - 28, h: r.h - 28 };
    g.save(); rrP(g, inner.x, inner.y, inner.w, inner.h, rad - 12); g.clip();
    const m = g.getTransform ? g.getTransform() : null, prev = CLIP_HINT;
    if (m && Math.abs(m.b) < 1e-9 && Math.abs(m.c) < 1e-9) CLIP_HINT = { x: m.a * inner.x + m.e, y: m.d * inner.y + m.f, w: m.a * inner.w, h: m.d * inner.h };
    try { if (cb) cb(g, inner); else { g.fillStyle = '#E9C9A5'; g.fillRect(inner.x, inner.y, inner.w, inner.h); } } finally { CLIP_HINT = prev; }
    g.restore();
    g.lineJoin = 'round';
    rrP(g, inner.x, inner.y, inner.w, inner.h, rad - 12); paint(g, null, 3.5);
    rrP(g, r.x, r.y, r.w, r.h, rad); paint(g, null, LW.frame);
    return inner;
  }
  function callBadge(g, x, y, k, t) {
    const pulse = 1 + 0.05 * Math.sin((t || 0) * TAU * 1.2);
    const s = easeOutBack(k) * pulse; if (s <= 0.01) return;
    g.save(); g.translate(x, y); g.scale(s, s);
    for (const [r, al] of [[74, 0.18], [60, 0.3]]) { ellP(g, 0, 0, r, r); g.fillStyle = 'rgba(255,248,232,' + al + ')'; g.fill(); }
    ellP(g, 0, 0, 46, 46); paint(g, X.teal, LW.frame);
    handset(g, 2, 0, 1.05, '#FFFFFF');
    g.restore();
  }
  SETS.call = function (g, o) {
    o = o || {}; refresh();
    const bg = o.bg || '#F2AE72';
    blit(g, camXf(null), layer('callbg|' + bg, 1, (lg) => {
      lg.fillStyle = bg; lg.fillRect(0, 0, W, H);
      softFill(lg, 16, 'rgba(255,232,190,0.35)', () => polyP(lg, [500, -20, 900, -20, 420, H + 20, 20, H + 20]));
      softFill(lg, 16, 'rgba(255,232,190,0.25)', () => polyP(lg, [1300, -20, 1460, -20, 980, H + 20, 820, H + 20]));
    }));
    const k = o.k == null ? 1 : o.k, split = o.split == null ? 0.5 : clamp(o.split);
    const M = o.margin == null ? 40 : o.margin, G = o.gap == null ? 34 : o.gap, top = M, ph = H - 2 * top, avail = W - 2 * M - G;
    const lw = avail * split, rw = avail - lw, e = easeOutCubic(k);
    const L = { x: M - (1 - e) * (lw + M + 60), y: top + (o.dropL || 0), w: lw, h: ph };
    const R = { x: M + lw + G + (1 - e) * (rw + M + 60), y: top + (o.dropR || 0), w: rw, h: ph };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    let li = null, ri = null;
    if (L.w > 40) li = panelFrame(g, L, o.left);
    if (R.w > 40) ri = panelFrame(g, R, o.right);
    if (o.badge !== false && L.w > 40 && R.w > 40) callBadge(g, M + lw + G / 2, H / 2, o.badgeK == null ? clamp((k - 0.4) / 0.6) : o.badgeK, o.t);
    g.restore();
    return { left: li, right: ri, floorY: H, anchors: {} };
  };
  // Fit a 1920x1080 set into a rect (cover), keeping set point (x, y) at the rect centre. Call inside a panel callback.
  SETS.fit = function (g, r, o) {
    o = o || {};
    const s = Math.max(r.w / W, r.h / H) * (o.zoom || 1);
    const hw = r.w / 2 / s, hh = r.h / 2 / s;
    const fx = clamp(o.x == null ? W / 2 : o.x, hw, W - hw), fy = clamp(o.y == null ? H / 2 : o.y, hh, H - hh);
    g.translate(r.x + r.w / 2, r.y + r.h / 2); g.scale(s, s); g.translate(-fx, -fy);
    return { s, x: fx, y: fy };
  };

  // ================================================================ PHONE SCREEN
  // Phone body 620x1050 (fills the frame height at scale 1); screen text sized to read on a phone watching the video:
  // bubbles 46 px, card titles 46 px, card bodies 42 px. All text comes from opts (no contact or date defaults).
  const PH = { w: 620, h: 1050, r: 84, sx: -288, sy: -503, sw: 576, sh: 1006, sr: 60 };
  const PHT = { bubble: 46, bubbleLine: 58, title: 46, body: 42, small: 30, status: 32, name: 46, input: 38 };
  function phoneBody(g) {
    for (const [y, h] of [[-270, 80], [-170, 120]]) { rrP(g, -PH.w / 2 - 10, y, 16, h, 6); paint(g, '#2E3038', 3); }
    rrP(g, PH.w / 2 - 6, -220, 16, 140, 6); paint(g, '#2E3038', 3);
    rrP(g, -PH.w / 2, -PH.h / 2, PH.w, PH.h, PH.r); paint(g, C.phone, 0);
    g.save(); rrP(g, -PH.w / 2, -PH.h / 2, PH.w, PH.h, PH.r); g.clip(); polyP(g, [PH.w / 2 - 28, -PH.h / 2, PH.w / 2, -PH.h / 2, PH.w / 2, PH.h / 2, PH.w / 2 - 28, PH.h / 2]); g.fillStyle = '#2C2E35'; g.fill(); g.restore();
    rrP(g, -PH.w / 2, -PH.h / 2, PH.w, PH.h, PH.r); paint(g, null, LW.frame);
  }
  function statusBar(g, o, light) {
    const col = light ? '#FFFFFF' : '#1c1c1c', y = PH.sy + 40, R = PH.sx + PH.sw;
    rrP(g, -72, PH.sy + 18, 144, 42, 21); g.fillStyle = '#121216'; g.fill();
    g.fillStyle = col; g.font = font(800, PHT.status); g.textBaseline = 'middle'; g.textAlign = 'left';
    if (o.mode === 'chat' && o.time) g.fillText(o.time, PH.sx + 44, y);
    for (let i = 0; i < 4; i++) { rrP(g, R - 148 + i * 11, y + 9 - (10 + i * 6), 7, 10 + i * 6, 2); g.fill(); }
    const b = o.battery == null ? 0.8 : clamp(o.battery);
    rrP(g, R - 92, y - 14, 54, 28, 7); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
    rrP(g, R - 37, y - 6, 5, 12, 2); g.fill();
    rrP(g, R - 88, y - 10, Math.max(4, 46 * b), 20, 4); g.fillStyle = b < 0.2 ? C.badgeRed : col; g.fill();
  }
  function lockScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, L = sx + 18, cw = sw - 36;
    const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#2C6E7B'); gr.addColorStop(1, '#86C7C8');
    g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
    ellP(g, 110, -120, 250, 250); g.fillStyle = 'rgba(214,240,232,0.22)'; g.fill();
    g.beginPath(); g.moveTo(sx, 320); g.quadraticCurveTo(-70, 210, 90, 300); g.quadraticCurveTo(210, 350, sx + sw, 270); g.lineTo(sx + sw, sy + sh); g.lineTo(sx, sy + sh); g.closePath(); g.fillStyle = '#3F8C98'; g.fill();
    g.beginPath(); g.moveTo(sx, 410); g.quadraticCurveTo(0, 340, sx + sw, 420); g.lineTo(sx + sw, sy + sh); g.lineTo(sx, sy + sh); g.closePath(); g.fillStyle = '#2F7280'; g.fill();
    statusBar(g, o, true);
    // padlock
    g.save(); g.translate(0, sy + 122); g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.beginPath(); g.arc(0, -8, 13, Math.PI, 0); g.stroke(); rrP(g, -19, -8, 38, 29, 6); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#FFFFFF';
    if (o.date) { g.font = font(800, 40); g.fillText(o.date, 0, sy + 212); }
    g.font = font(900, 184); g.fillText(o.time || '9:41', 0, sy + 380);
    const notes = o.notes || [];
    let y = sy + 420;
    const shown = o.notesK == null ? notes.length : o.notesK;
    notes.forEach((n, i) => {
      const k = clamp(shown - i); if (k <= 0) return;
      const e = easeOutBack(k);
      // note text read on a phone: title 62 px, body 56 px (the body runs the card's full width under the icon row)
      g.font = font(700, 56);
      const body = wrap(g, n.body || '', cw - 52), hgt = 128 + body.length * 64;
      g.save(); g.globalAlpha *= clamp(k * 3); g.translate(0, y + hgt / 2); g.scale(0.85 + 0.15 * e, 0.85 + 0.15 * e); g.translate(0, (1 - e) * 30);
      const extra = Math.min(2, Math.max(0, (n.count || 1) - 1));
      for (let j = extra; j >= 1; j--) { rrP(g, L + j * 18, -hgt / 2 + j * 16, cw - j * 36, hgt, 34); paint(g, j === 1 ? '#EDE6DA' : '#DCD3C6', 3.5); }
      rrP(g, L, -hgt / 2, cw, hgt, 34); paint(g, 'rgba(255,252,246,0.97)', 3.5);
      const icol = noteColour(n.icon), ix = L + 62, iy = -hgt / 2 + 62;   // noteColour/noteGlyph: call, mail, msg, bank, transfer
      ellP(g, ix, iy, 42, 42); paint(g, icol, 3.5);
      noteGlyph(g, n.icon, ix, iy, 1.0, '#FFFFFF');
      const tx = L + 122, tw = cw - 148 - (n.time ? 96 : 0);
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#1c1c1c'; fitFont(g, n.title || '', 900, 62, tw, 52);
      g.save(); rectP(g, tx, -hgt / 2, tw + 6, 124); g.clip(); moneyText(g, n.title || '', tx, iy + 2, 'left'); g.restore();
      if (n.time) { g.textAlign = 'right'; g.font = font(700, 40); g.fillStyle = '#8a8580'; g.fillText(n.time, L + cw - 24, iy + 2); }
      g.font = font(700, 56); g.fillStyle = '#333333'; g.textBaseline = 'middle';
      body.forEach((l, j) => moneyText(g, l, L + 28, -hgt / 2 + 152 + j * 64, 'left'));
      g.restore();
      y += (hgt + 24 + extra * 16) * easeOutCubic(k);
    });
  }
  function chatScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, R = sx + sw, headH = 196, inTop = sy + sh - 136;
    g.fillStyle = '#FBF3E7'; g.fillRect(sx, sy, sw, sh);
    // header
    rectP(g, sx, sy, sw, headH); paint(g, '#FFFFFF', 0); line(g, sx, sy + headH, R, sy + headH, 3.5);
    statusBar(g, o, false);
    const hy = sy + 132;
    g.strokeStyle = X.teal; g.lineWidth = 7; g.beginPath(); g.moveTo(sx + 50, hy - 24); g.lineTo(sx + 30, hy); g.lineTo(sx + 50, hy + 24); g.stroke();
    if (o.contact) {
      ellP(g, sx + 118, hy, 46, 46); paint(g, o.avatarColor || '#A6A6A6', 3.5);
      g.fillStyle = '#FFFFFF'; g.font = font(900, 44); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(o.contact).charAt(0).toUpperCase(), sx + 118, hy + 2);
      g.textAlign = 'left'; g.fillStyle = '#1c1c1c'; g.font = font(900, PHT.name); g.fillText(o.contact, sx + 184, hy - 16);
      if (o.status !== '') { g.fillStyle = '#6f827d'; g.font = font(700, PHT.small); g.fillText(o.status == null ? 'online' : o.status, sx + 184, hy + 28); }
    }
    // input bar
    rectP(g, sx, inTop, sw, sy + sh - inTop); paint(g, '#FFFFFF', 0); line(g, sx, inTop, R, inTop, 3);
    const fx = sx + 22, fy = inTop + 22, fw = sw - 140, fh = 80;
    rrP(g, fx, fy, fw, fh, 40); paint(g, '#F6F1EA', 3.5);
    g.font = font(700, PHT.input); g.textBaseline = 'middle';
    const draft = o.draft || '';
    if (draft) {
      g.save(); rrP(g, fx + 4, fy + 2, fw - 8, fh - 4, 38); g.clip();
      const tw = g.measureText(draft).width, x0 = Math.min(fx + 28, fx + fw - 30 - tw);
      g.fillStyle = '#1c1c1c'; g.fillText(draft, x0, fy + fh / 2 + 2);
      if (Math.floor((o.t || 0) * 2.4) % 2 === 0) { rectP(g, x0 + tw + 4, fy + 18, 4, fh - 36); paint(g, X.teal, 0); }
      g.restore();
    } else if (o.placeholder !== '') { g.fillStyle = '#A9A29A'; g.fillText(o.placeholder || 'Message', fx + 28, fy + fh / 2 + 2); }
    const bx = R - 62, by = fy + fh / 2;
    ellP(g, bx, by, 42, 42); paint(g, X.teal, 3.5);
    g.fillStyle = '#FFFFFF'; polyP(g, [bx - 18, by - 20, bx + 24, by, bx - 18, by + 20, bx - 10, by]); g.fill();
    // messages, laid out from the bottom up
    g.save(); rectP(g, sx, sy + headH + 2, sw, inTop - (sy + headH + 2)); g.clip();
    const msgs = (o.messages || []).slice();
    if (o.typing) msgs.push({ from: o.typing, typing: true, k: o.typingK == null ? 1 : o.typingK });
    g.font = font(700, PHT.bubble);
    const maxW = Math.round(sw * 0.72), padX = 30, padY = 24;
    const lay = msgs.map(m => {
      const k = m.k == null ? 1 : clamp(m.k);
      if (m.typing) return { m, k, lines: [], w: 150, h: 84 };
      const lines = wrap(g, m.text || '', maxW); const w = Math.max(...lines.map(l => g.measureText(l).width)) + padX * 2;
      return { m, k, lines, w, h: lines.length * PHT.bubbleLine + padY * 2 - 8 };
    });
    let y = inTop - 26;
    const lx = sx + 26, rx = R - 26;
    for (let i = lay.length - 1; i >= 0; i--) {
      const L = lay[i]; if (L.k <= 0) continue;
      const e = easeOutBack(L.k), me = L.m.from === 'me';
      const bx2 = me ? rx - L.w : lx, by2 = y - L.h;
      g.save(); g.globalAlpha *= clamp(L.k * 3);
      const ox = me ? bx2 + L.w : bx2, oy = by2 + L.h;
      g.translate(ox, oy); g.scale(0.5 + 0.5 * e, 0.5 + 0.5 * e); g.translate(-ox, -oy);
      const fill = me ? X.teal : '#FFFFFF';
      // tail first, then the bubble over its root, so the outline reads as one shape
      g.beginPath();
      if (me) { g.moveTo(bx2 + L.w - 40, by2 + L.h - 2); g.quadraticCurveTo(bx2 + L.w + 2, by2 + L.h + 4, bx2 + L.w + 18, by2 + L.h + 14); g.quadraticCurveTo(bx2 + L.w + 2, by2 + L.h - 10, bx2 + L.w - 2, by2 + L.h - 34); }
      else { g.moveTo(bx2 + 40, by2 + L.h - 2); g.quadraticCurveTo(bx2 - 2, by2 + L.h + 4, bx2 - 18, by2 + L.h + 14); g.quadraticCurveTo(bx2 - 2, by2 + L.h - 10, bx2 + 2, by2 + L.h - 34); }
      g.closePath(); paint(g, fill, 3.5);
      rrP(g, bx2, by2, L.w, L.h, 34); paint(g, fill, 0);
      g.save(); rrP(g, bx2, by2, L.w, L.h, 34); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); g.restore();
      // re-cover the outline where the tail joins
      g.beginPath(); if (me) { g.moveTo(bx2 + L.w - 38, by2 + L.h - 6); g.lineTo(bx2 + L.w - 4, by2 + L.h - 30); g.lineTo(bx2 + L.w - 4, by2 + L.h - 6); } else { g.moveTo(bx2 + 38, by2 + L.h - 6); g.lineTo(bx2 + 4, by2 + L.h - 30); g.lineTo(bx2 + 4, by2 + L.h - 6); }
      g.closePath(); g.fillStyle = fill; g.fill();
      if (L.m.typing) {
        for (let d = 0; d < 3; d++) { const bb = Math.sin(((o.t || 0) * 2.2 - d * 0.18) * TAU) * 0.5 + 0.5; ellP(g, bx2 + 42 + d * 33, by2 + L.h / 2 - bb * 9, 11, 11); g.fillStyle = me ? '#FFFFFF' : '#9C958C'; g.fill(); }
      } else {
        g.fillStyle = me ? '#FFFFFF' : '#1c1c1c'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = font(700, PHT.bubble);
        L.lines.forEach((l, j) => g.fillText(l, bx2 + padX, by2 + padY + 38 + j * PHT.bubbleLine));
      }
      g.restore();
      y -= (L.h + 26) * easeOutCubic(L.k);
    }
    g.restore();
  }
  SETS.phoneScreen = function (g, o) {
    o = o || {}; refresh();
    if (o.bg !== false) {
      const bg = o.bg || '#F2B587';
      blit(g, camXf(null), layer('phonebg|' + bg, 1, (lg) => {
        lg.fillStyle = bg; lg.fillRect(0, 0, W, H);
        softFill(lg, 60, 'rgba(255,236,200,0.45)', () => ellP(lg, 960, 540, 600, 520));
        softFill(lg, 14, 'rgba(255,236,200,0.3)', () => polyP(lg, [240, -20, 500, -20, 100, H + 20, -160, H + 20]));
        softFill(lg, 14, 'rgba(255,236,200,0.25)', () => polyP(lg, [1520, -20, 1660, -20, 1260, H + 20, 1120, H + 20]));
      }));
    }
    const buzz = o.buzz || 0, t = o.t || 0, sc = o.scale || 1, cx = o.x == null ? 960 : o.x, cy = o.y == null ? 540 : o.y;
    const jx = buzz ? Math.sin(t * TAU * 22) * 7 * buzz : 0, jr = buzz ? Math.sin(t * TAU * 17) * 0.012 * buzz : 0;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.translate(cx + jx, cy); g.rotate((o.rot || 0) + jr); g.scale(sc, sc);
    rrP(g, -PH.w / 2 + 18, -PH.h / 2 + 24, PH.w, PH.h, PH.r); g.fillStyle = 'rgba(100,48,22,0.22)'; g.fill();
    phoneBody(g);
    g.save(); rrP(g, PH.sx, PH.sy, PH.sw, PH.sh, PH.sr); g.clip();
    if (o.mode === 'chat') chatScreen(g, o); else lockScreen(g, o);
    g.restore();
    rrP(g, PH.sx, PH.sy, PH.sw, PH.sh, PH.sr); paint(g, null, 3.5);
    if (buzz > 0.05) { g.strokeStyle = INK; g.lineWidth = 6; g.globalAlpha = buzz; for (const sxn of [-1, 1]) for (const dy of [-70, 0, 70]) { g.beginPath(); g.moveTo(sxn * (PH.w / 2 + 36), dy - 22); g.quadraticCurveTo(sxn * (PH.w / 2 + 56), dy, sxn * (PH.w / 2 + 36), dy + 22); g.stroke(); } g.globalAlpha = 1; }
    g.restore();
    return { screen: { x: cx + PH.sx * sc, y: cy + PH.sy * sc, w: PH.sw * sc, h: PH.sh * sc } };
  };

  // ================================================================ DAY CARD, PILL, STAMP
  SETS.dayCard = function (g, label, sub, k, o) {
    o = o || {}; refresh();
    const kin = clamp(k), kout = clamp((k || 0) - 1);
    const e = easeOutBack(kin / 0.55), a = clamp(kin / 0.1) * (1 - easeInCubic(kout));
    if (a <= 0.001) return;
    const cx = o.x == null ? 960 : o.x, cy = o.y == null ? 470 : o.y, sc = (o.scale || 1) * (0.35 + 0.65 * e) * (1 + 0.08 * kout);
    const col = o.color || X.teal, colSh = o.colorSh || dark(col, 0.8);
    g.save(); g.globalAlpha *= a; g.lineJoin = 'round'; g.lineCap = 'round';
    g.translate(cx, cy - 60 * kout); g.rotate(-0.13 * (1 - e) - 0.03); g.scale(sc, sc);
    g.font = font(900, 138); if ('letterSpacing' in g) g.letterSpacing = '6px';
    const tw = g.measureText(label).width, w = tw + 160, h = 200, r = 56;
    rrP(g, -w / 2 + 14, -h / 2 + 18, w, h, r); g.fillStyle = 'rgba(70,32,16,0.28)'; g.fill();
    shape(g, () => rrP(g, -w / 2, -h / 2, w, h, r), col, 0, colSh, () => rectP(g, -w / 2, h * 0.2, w, h));
    rrP(g, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, r - 14); g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,248,236,0.55)'; g.stroke();
    rrP(g, -w / 2, -h / 2, w, h, r); paint(g, null, 7.5);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = colSh; g.fillText(label, 3, 16);
    g.fillStyle = '#FFF8EC'; g.fillText(label, 0, 8);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    if (sub) {
      const e2 = easeOutBack((kin - 0.28) / 0.5);
      if (e2 > 0.01) {
        g.save(); g.translate(0, h / 2 + 10); g.rotate(0.04 * (1 - e2) + 0.035); g.scale(e2, e2);
        g.font = font(900, 54); const tw2 = g.measureText(sub).width, w2 = tw2 + 80, h2 = 88;
        rrP(g, -w2 / 2 + 8, -h2 / 2 + 10, w2, h2, h2 / 2); g.fillStyle = 'rgba(70,32,16,0.25)'; g.fill();
        shape(g, () => rrP(g, -w2 / 2, -h2 / 2, w2, h2, h2 / 2), '#FFD47E', 0, '#F5B95C', () => rectP(g, -w2 / 2, h2 * 0.18, w2, h2));
        rrP(g, -w2 / 2, -h2 / 2, w2, h2, h2 / 2); paint(g, null, 6);
        g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sub, 0, 4);
        g.restore();
      }
    }
    g.restore();
  };
  // A rounded label or button. o: size (font px), fill, color (text), lw, pad, dim 0..1, lit 0..1, press 0..1, rot, scale
  SETS.pill = function (g, x, y, text, o) {
    o = o || {}; refresh();
    const size = o.size || 56, fill = o.fill || '#FFF4E3', tc = o.color || '#1c1c1c', lwid = o.lw == null ? 6 : o.lw;
    g.save(); g.lineJoin = 'round'; g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.scale) g.scale(o.scale, o.scale);
    g.font = font(900, size);
    const tw = g.measureText(text).width, padX = o.padX || size * 0.75, h = o.h || size * 1.7, w = Math.max(o.minW || 0, tw + padX * 2), r = o.r == null ? h / 2 : o.r;
    const press = clamp(o.press || 0), depth = size * 0.16;
    if (o.lit) { softFill(g, 20, 'rgba(255,226,120,' + (0.75 * clamp(o.lit)) + ')', () => rrP(g, -w / 2 - 26, -h / 2 - 26, w + 52, h + 52 + depth, r + 26)); }
    rrP(g, -w / 2, -h / 2 + depth, w, h, r); paint(g, dark(fill, 0.72), lwid);
    g.translate(0, depth * press);
    shape(g, () => rrP(g, -w / 2, -h / 2, w, h, r), fill, 0, dark(fill, 0.9), () => rectP(g, -w / 2, h * 0.16, w, h));
    rrP(g, -w / 2, -h / 2, w, h, r); paint(g, null, lwid);
    g.fillStyle = tc; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, size * 0.04);
    if (o.dim) { rrP(g, -w / 2 - lwid, -h / 2 - lwid, w + lwid * 2, h + depth + lwid * 2, r + lwid); g.fillStyle = 'rgba(70,60,60,' + (0.55 * clamp(o.dim)) + ')'; g.fill(); }
    g.restore();
    return { w, h: h + depth };
  };
  // A rubber stamp that slams down: k 0..1 (lands by k = 0.3, settles after). o: size, color, rot
  SETS.stamp = function (g, x, y, text, k, o) {
    o = o || {}; refresh(); if (!(k > 0)) return;
    const col = o.color || C.badgeRed, size = o.size || 120;
    const land = clamp(k / 0.3), s = land < 1 ? 2.3 - 1.3 * easeInCubic(land) : 1 + 0.07 * Math.exp(-(k - 0.3) * 12) * Math.cos((k - 0.3) * 40);
    g.save(); g.globalAlpha *= land < 1 ? 0.25 + 0.6 * land : 0.92; g.translate(x, y); g.rotate(o.rot == null ? -0.2 : o.rot); g.scale(s, s);
    g.font = font(1000, size); if ('letterSpacing' in g) g.letterSpacing = (size * 0.06) + 'px';
    const tw = g.measureText(text).width, w = tw + size * 0.7, h = size * 1.3;
    rrP(g, -w / 2, -h / 2, w, h, size * 0.18); g.lineWidth = size * 0.1; g.strokeStyle = col; g.stroke();
    rrP(g, -w / 2 + size * 0.13, -h / 2 + size * 0.13, w - size * 0.26, h - size * 0.26, size * 0.1); g.lineWidth = size * 0.035; g.stroke();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, size * 0.03, size * 0.06);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();
  };

  // ================================================================ FIRSTBORN IN AN AFRICAN HOME: the second video's sets
  // Rooms (same contract as above: SETS.<name>(g, o) -> {floorY, anchors, tint, ...}, SETS.<name>Front, cached static layers):
  //   maternity, home (view 'lounge' | 'dining', tod 'day' | 'evening' | 'night', tv), kitchen, shop, school (view 'class' | 'board'),
  //   partyHall (also SETS.party(g, {hall: true})).
  // Graphic stages: lifePath (milestones, progress; result.at(u)), lab, courtroom, podium, bankCounter (signs), doorTrio (labels).
  // Screens and cards: phoneScreen modes 'bank' and 'call' and o.banner; badge, jobCard, rulesBoard, billCard; SETS.icon (milestone icons).
  // Test pages: src/SETS_<name>.html (?o={...}&fig=1&anchors=1&bench=1); renders in frames/SET_<name>.png.
  const SKIN = ['#A9714F', '#8E5B3E', '#C08A63', '#7A4B32'];   // brown skin tones for photo busts (blank faces)
  const NIGHT = [[0, '#F2D2A6'], [0.22, '#B49AB0'], [0.6, '#7B7AA6'], [1, '#5C5F90']];
  const EVE = [[0, '#FFF6EA'], [0.45, '#F6DCC6'], [1, '#DDB2A6']];
  // radial multiply grade (night, evening), centred on the light source
  function grade(g, lx, ly, r0, r1, stops) {
    overlay(g, 'multiply', () => { const gr = g.createRadialGradient(lx, ly, r0, lx, ly, r1); stops.forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  }
  // Tiled floor in one-point perspective from y0 down: rows deepen toward the front, joints run to (vpx, vpy).
  // o: col, alt (checker colour), line, vpx, vpy, step (joint spacing at y0), h0 (first row), grow, lw
  function tileFloor(g, y0, o) {
    const vpx = o.vpx == null ? W / 2 : o.vpx, vpy = o.vpy == null ? y0 - 540 : o.vpy, step = o.step || 160;
    rectP(g, 0, y0, W, H - y0 + 2); paint(g, o.col, 0);
    const rows = []; let y = y0, h = o.h0 || 32; while (y < H) { rows.push(y); y += h; h *= (o.grow || 1.3); } rows.push(Math.max(y, H + 1));
    const xAt = (x0, yy) => vpx + (x0 - vpx) * (yy - vpy) / (y0 - vpy);
    const R = Math.max(vpx, W - vpx) + step, xs = [];
    for (let x = vpx - Math.ceil(R / step) * step + (o.off || 0); x <= vpx + R; x += step) xs.push(x);
    if (o.alt) {
      g.fillStyle = o.alt;
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < xs.length - 1; j++) if ((i + j) % 2) { const a = rows[i], b = rows[i + 1]; polyP(g, [xAt(xs[j], a), a, xAt(xs[j + 1], a), a, xAt(xs[j + 1], b), b, xAt(xs[j], b), b]); g.fill(); }
    }
    g.strokeStyle = o.line; g.lineWidth = o.lw || 2.5;
    g.beginPath(); for (const r of rows) { g.moveTo(0, r); g.lineTo(W, r); } for (const x of xs) { g.moveTo(x, y0); g.lineTo(xAt(x, H + 20), H + 20); } g.stroke();
  }
  // Burglar-proof bars over a window's glass (the Nigerian window): uprights, two rails, a row of loops between them.
  function burglarBars(g, x, y, w, h, col) {
    col = col || '#5A504C';
    const n = Math.max(3, Math.round(w / 52));
    g.save(); rectP(g, x, y, w, h); g.clip();
    g.lineCap = 'butt';
    const bar = (x1, y1, x2, y2, wd) => { line(g, x1, y1, x2, y2, wd + 3, INK); line(g, x1, y1, x2, y2, wd, col); };
    for (const fy of [0.36, 0.64]) bar(x - 10, y + h * fy, x + w + 10, y + h * fy, 6);
    for (let i = 1; i < n; i++) bar(x + w * i / n, y - 10, x + w * i / n, y + h + 10, 6);
    for (let i = 0; i < n; i++) { const cx = x + w * (i + 0.5) / n, cy = y + h * 0.5, rx = w / n * 0.36, ry = h * 0.1; ellP(g, cx, cy, rx, ry); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = col; g.stroke(); }
    g.restore();
  }
  // Louvre window (glass blades over the sky), the West African classroom/kitchen window. o: sky, seed, frame, bars, ink
  function louvreWindow(g, x, y, w, h, o) {
    o = o || {};
    const frame = o.frame || '#E8D3AE', sh = dark(frame, 0.86), ink = o.ink || X.inkSoft, t = o.t || 18;
    const ix = x + t, iy = y + t, iw = w - 2 * t, ih = h - 2 * t, cols = o.cols || (iw > 330 ? 2 : 1), mull = 14, pw = (iw - mull * (cols - 1)) / cols;
    rectP(g, x, y, w, h); paint(g, frame, 0);
    for (let c = 0; c < cols; c++) {
      const px = ix + c * (pw + mull);
      clipDo(g, () => rectP(g, px, iy, pw, ih), () => {
        sky(g, ix, iy, iw, ih, o.sky || 'day', o.seed || 9);
        const n = Math.max(5, Math.round(ih / 40)), bh = ih / n;
        for (let i = 0; i < n; i++) {
          const by = iy + i * bh;
          polyP(g, [px - 2, by + 3, px + pw + 2, by + 3, px + pw + 2, by + bh * 0.62, px - 2, by + bh * 0.62]); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill();
          line(g, px - 2, by + bh * 0.62, px + pw + 2, by + bh * 0.62, 2, rgba(ink, 0.55));
          line(g, px - 2, by + 3, px + pw + 2, by + 3, 1.6, 'rgba(255,255,255,0.7)');
        }
        // clips that hold the blades
        for (const cx of [px + 6, px + pw - 6]) { rectP(g, cx - 4, iy, 8, ih); paint(g, mix(frame, '#9AA3AA', 0.5), 0); }
      });
      polyP(g, [px - 7, iy - 7, px + pw + 7, iy - 7, px + pw, iy, px, iy, px, iy + ih, px - 7, iy + ih + 7]); paint(g, sh, 0);
      rectP(g, px, iy, pw, ih); paint(g, null, 2.6, ink);
      if (o.bars) burglarBars(g, px, iy, pw, ih, o.barCol);
    }
    rectP(g, x, y, w, h); paint(g, null, 3, ink);
    if (o.sill !== false) { const sy = y + h; shape(g, () => rectP(g, x - w * 0.03, sy, w * 1.06, 24), frame, 3, sh, () => rectP(g, x - w * 0.03, sy + 13, w * 1.06, 12), ink); }
  }
  // A bust in a photo: rounded shoulders, a blank round head, one hat or hairstyle. Faces stay blank (no real people).
  function bust(g, cx, base, r, skin, cloth, hat, hatCol) {
    const lw = Math.max(1.4, r * 0.09);
    if (hat === 'puffs') for (const sx of [-1, 1]) { ellP(g, cx + sx * r * 0.85, base - r * 3.05, r * 0.42, r * 0.42); paint(g, hatCol, lw); }
    if (hat === 'gele') { // a fanned headwrap rising above the head
      g.beginPath(); g.moveTo(cx - r * 1.05, base - r * 2.35); g.quadraticCurveTo(cx - r * 1.75, base - r * 3.7, cx - r * 0.5, base - r * 4.05);
      g.quadraticCurveTo(cx + r * 0.2, base - r * 3.5, cx + r * 0.65, base - r * 4.1); g.quadraticCurveTo(cx + r * 1.85, base - r * 3.75, cx + r * 1.05, base - r * 2.35); g.closePath(); paint(g, hatCol, lw);
      line(g, cx - r * 0.25, base - r * 3.6, cx + r * 0.3, base - r * 2.9, lw * 0.8);
    }
    // shoulders
    g.beginPath(); g.moveTo(cx - r * 1.95, base + 6); g.quadraticCurveTo(cx - r * 2.0, base - r * 1.45, cx, base - r * 1.5); g.quadraticCurveTo(cx + r * 2.0, base - r * 1.45, cx + r * 1.95, base + 6); g.closePath();
    paint(g, hat === 'cap' ? '#33333D' : cloth, lw);
    if (hat === 'cap') { polyP(g, [cx - r * 0.5, base - r * 1.42, cx + r * 0.5, base - r * 1.42, cx, base - r * 0.7]); paint(g, '#FFFFFF', lw * 0.8); }
    else { g.beginPath(); g.moveTo(cx - r * 0.42, base - r * 1.48); g.quadraticCurveTo(cx, base - r * 0.95, cx + r * 0.42, base - r * 1.48); paint(g, null, lw * 0.8); }
    // head (and neck under it)
    rectP(g, cx - r * 0.32, base - r * 1.9, r * 0.64, r * 0.5); paint(g, skin, 0);
    ellP(g, cx, base - r * 2.45, r, r * 1.06); paint(g, skin, lw);
    if (hat === 'hair' || hat === 'puffs') { g.save(); ellP(g, cx, base - r * 2.45, r, r * 1.06); g.clip(); ellP(g, cx, base - r * 3.05, r * 1.15, r * 0.82); g.fillStyle = hatCol; g.fill(); g.restore(); ellP(g, cx, base - r * 2.45, r, r * 1.06); paint(g, null, lw); }
    if (hat === 'gele') { g.beginPath(); g.ellipse(cx, base - r * 2.95, r * 1.08, r * 0.62, 0, Math.PI, TAU); g.closePath(); paint(g, hatCol, lw); }
    if (hat === 'fila') { g.save(); g.translate(cx + r * 0.1, base - r * 3.25); g.rotate(-0.16); rrP(g, -r * 0.95, -r * 0.42, r * 1.9, r * 0.72, [r * 0.5, r * 0.6, 3, 3]); paint(g, hatCol, lw); g.restore(); }
    if (hat === 'cap') {
      polyP(g, [cx - r * 1.45, base - r * 3.25, cx, base - r * 3.75, cx + r * 1.45, base - r * 3.25, cx, base - r * 2.8]); paint(g, '#2E2E36', lw);
      line(g, cx + r * 0.2, base - r * 3.3, cx + r * 1.15, base - r * 2.75, lw * 1.2, '#F4BF54');
    }
    if (hat === 'wrap') { g.beginPath(); g.moveTo(cx - r * 1.6, base + 6); g.quadraticCurveTo(cx - r * 1.5, base - r * 1.6, cx, base - r * 1.7); g.quadraticCurveTo(cx + r * 1.5, base - r * 1.6, cx + r * 1.6, base + 6); g.closePath(); paint(g, hatCol, lw); }
  }
  // [x 0..1, shoulder base 0..1, head radius (fraction of the photo width), skin index or colour, cloth, hat, hat colour]
  const PHOTO_KINDS = {
    family: [[0.28, 0.98, 0.12, 1, '#3A8594', 'fila', '#2F7280'], [0.7, 0.98, 0.115, 0, '#E37F78', 'gele', '#F4BF54'], [0.43, 1.06, 0.085, 2, '#F4BF54', 'puffs', '#2A1E18'], [0.58, 1.06, 0.085, 3, '#7BAFE1', 'hair', '#2A1E18']],
    couple: [[0.32, 1.0, 0.16, 1, '#FBF6EF', 'fila', '#E9A73F'], [0.69, 1.0, 0.15, 0, '#E9A73F', 'gele', '#E9A73F']],
    grad: [[0.5, 1.0, 0.2, 2, '#33333D', 'cap', '#2E2E36']],
    baby: [[0.5, 1.0, 0.22, '#FCEBCB', '#3A8594', 'wrap', '#3A8594']],
    elders: [[0.32, 1.0, 0.15, 3, '#8085A7', 'fila', '#6E5893'], [0.69, 1.0, 0.145, 1, '#77CC81', 'gele', '#3A8594']],
  };
  // A framed photo on the wall. kind: family | couple | grad | baby | elders. o: frame, bg (backdrop), wallSh
  function photo(g, x, y, w, h, kind, o) {
    o = o || {};
    const fr = o.frame || '#C98A3E', frSh = dark(fr, 0.8), t = Math.max(9, Math.min(w, h) * 0.075);
    rectP(g, x + 8, y + 10, w, h); paint(g, o.wallSh || 'rgba(120,60,30,0.16)', 0);
    shape(g, () => rectP(g, x, y, w, h), fr, LW.small, frSh, () => polyP(g, [x + w, y, x + w, y + h, x, y + h, x + t, y + h - t, x + w - t, y + h - t, x + w - t, y + t]));
    const ix = x + t, iy = y + t, iw = w - 2 * t, ih = h - 2 * t;
    clipDo(g, () => rectP(g, ix, iy, iw, ih), () => {
      g.fillStyle = o.bg || '#A9CFE0'; g.fillRect(ix, iy, iw, ih);
      ellP(g, ix + iw / 2, iy + ih * 0.42, iw * 0.46, ih * 0.42); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fill();
      for (const p of (PHOTO_KINDS[kind] || PHOTO_KINDS.family)) bust(g, ix + iw * p[0], iy + ih * p[1], iw * p[2], typeof p[3] === 'number' ? SKIN[p[3]] : p[3], p[4], p[5], p[6]);
      polyP(g, [ix + iw * 0.62, iy, ix + iw * 0.8, iy, ix + iw * 0.3, iy + ih, ix + iw * 0.12, iy + ih]); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fill();
    });
    rectP(g, ix, iy, iw, ih); paint(g, null, LW.detail);
  }
  // A lace doily (the sofa-back cover): straight top, scalloped hem, a row of holes.
  function doily(g, cx, y, w, h, col) {
    const n = Math.max(4, Math.round(w / 26)), r = w / n / 2, x0 = cx - w / 2;
    const path = () => { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.lineTo(x0 + w, y + h); for (let i = n - 1; i >= 0; i--) g.arc(x0 + (i + 0.5) * w / n, y + h, r, 0, Math.PI, false); g.closePath(); };
    path(); paint(g, col || '#FFF6E6', LW.detail);
    g.fillStyle = dark(col || '#FFF6E6', 0.86);
    for (let i = 0; i < n; i++) { ellP(g, x0 + (i + 0.5) * w / n, y + h + r * 0.15, r * 0.32, r * 0.32); g.fill(); }
    for (let i = 0; i < n - 1; i++) { ellP(g, x0 + (i + 1) * w / n, y + h * 0.55, r * 0.26, r * 0.26); g.fill(); }
  }
  // A clock face with a rim colour of its own (C.clockRim is swapped for the call)
  function clockFaceRim(g, x, y, r, rim, sh) { const k = C.clockRim; C.clockRim = rim || k; clockFace(g, x, y, r, sh); C.clockRim = k; }
  // Standing fan: base, pole and the motor seen from the front (static). Blades and cage are live (fanFace).
  function fanStatic(g, x, fy, s, P) {
    const hy = fy - 500 * s;
    floorShadow(g, x, fy + 4, 86 * s, 13 * s, P.floorSh, 4);
    shape(g, () => { g.beginPath(); g.moveTo(x - 74 * s, fy); g.quadraticCurveTo(x - 70 * s, fy - 30 * s, x, fy - 32 * s); g.quadraticCurveTo(x + 70 * s, fy - 30 * s, x + 74 * s, fy); g.closePath(); }, P.fanBody, LW.small, P.fanBodySh, () => rectP(g, x + 12 * s, fy - 40 * s, 80 * s, 50 * s));
    shape(g, () => rectP(g, x - 10 * s, fy - 260 * s, 20 * s, 230 * s), P.fanBody, LW.small, P.fanBodySh, () => rectP(g, x + 3 * s, fy - 270 * s, 8 * s, 250 * s));
    shape(g, () => rrP(g, x - 16 * s, fy - 282 * s, 32 * s, 40 * s, 6 * s), P.fanBody, LW.small, P.fanBodySh, () => rectP(g, x + 4 * s, fy - 290 * s, 16 * s, 50 * s));
    shape(g, () => rectP(g, x - 6 * s, hy, 12 * s, fy - 282 * s - hy), P.fanPole || '#C9CED3', LW.small);
    shape(g, () => rrP(g, x - 34 * s, hy - 20 * s, 68 * s, 64 * s, 22 * s), P.fanBody, LW.small, P.fanBodySh, () => rectP(g, x + 8 * s, hy - 30 * s, 40 * s, 80 * s));
    return { x, y: hy - 8 * s, r: 92 * s };
  }
  function fanFace(g, F, a, P) {
    const { x, y, r } = F;
    ellP(g, x, y, r, r); g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill();
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(x, y); g.rotate(a + i * TAU / 3);
      g.beginPath(); g.moveTo(r * 0.12, -r * 0.08); g.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.86, -r * 0.42, r * 0.84, -r * 0.02); g.bezierCurveTo(r * 0.8, r * 0.24, r * 0.34, r * 0.22, r * 0.12, r * 0.08); g.closePath();
      paint(g, P.blade, LW.detail);
      g.beginPath(); g.moveTo(r * 0.2, -r * 0.03); g.bezierCurveTo(r * 0.4, -r * 0.3, r * 0.7, -r * 0.3, r * 0.78, -r * 0.08); g.lineTo(r * 0.76, r * 0.04); g.bezierCurveTo(r * 0.6, -r * 0.06, r * 0.4, -r * 0.04, r * 0.2, r * 0.03); g.closePath(); g.fillStyle = P.bladeSh; g.fill();
      g.restore();
    }
    g.strokeStyle = rgba(INK, 0.75); g.lineWidth = 1.5; g.beginPath();
    for (let i = 0; i < 18; i++) { const b = i / 18 * TAU; g.moveTo(x + Math.cos(b) * r * 0.2, y + Math.sin(b) * r * 0.2); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.stroke();
    ellP(g, x, y, r * 0.6, r * 0.6); g.lineWidth = 1.5; g.stroke();
    ellP(g, x, y, r, r); paint(g, null, LW.small + 1.5, INK); ellP(g, x, y, r - 3, r - 3); g.lineWidth = 2.5; g.strokeStyle = P.fanBody; g.stroke();
    ellP(g, x, y, r * 0.2, r * 0.2); paint(g, P.fanBody, LW.small);
    ellP(g, x, y, r * 0.09, r * 0.09); paint(g, P.blade, LW.detail);
  }
  // TV: bezel, little feet, and the glass (dark when off, pale glowing blue when on)
  function tvBody(g, x, y, w, h) {
    shape(g, () => polyP(g, [x + w * 0.3, y + h + 6, x + w * 0.36, y + h + 6, x + w * 0.33, y + h + 22, x + w * 0.24, y + h + 22]), '#2B2D33', LW.small);
    shape(g, () => polyP(g, [x + w * 0.64, y + h + 6, x + w * 0.7, y + h + 6, x + w * 0.76, y + h + 22, x + w * 0.67, y + h + 22]), '#2B2D33', LW.small);
    shape(g, () => rrP(g, x - 9, y - 9, w + 18, h + 18, 7), '#34363D', LW.small, '#26282E', () => rectP(g, x - 9, y + h, w + 18, 10));
    ellP(g, x + w / 2, y + h + 4, 2.5, 2.5); g.fillStyle = '#E5534B'; g.fill();
  }
  function tvGlass(g, x, y, w, h, on, flick) {
    if (on) {
      const k = flick == null ? 0 : flick;
      rectP(g, x, y, w, h); paint(g, mix('#CFEFF7', '#E8F2FF', k), 0);
      ellP(g, x + w * 0.5, y + h * 0.5, w * 0.42, h * 0.38); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      rectP(g, x, y + h * (0.55 + 0.1 * k), w, h * 0.45); g.fillStyle = rgba('#9FD3E6', 0.35); g.fill();
    } else {
      rectP(g, x, y, w, h); paint(g, '#3A4150', 0);
      polyP(g, [x + w * 0.55, y, x + w * 0.75, y, x + w * 0.4, y + h, x + w * 0.2, y + h]); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
    }
    rectP(g, x, y, w, h); paint(g, null, LW.detail);
  }
  // A pot of jollof rice: a wide aluminium pot (or an enamel one), orange rice heaped over the rim, a ladle. (cx, by) = pot bottom.
  function ricePot(g, cx, by, s, o) {
    o = o || {};
    const w = 300 * s, h = 190 * s, top = by - h, pot = o.pot || '#C9CED3', potSh = o.potSh || '#A9B0B8', rice = o.rice || '#F08A3C', riceSh = o.riceSh || '#D9712E';
    if (o.shadow !== false) floorShadow(g, cx, by + 4, w * 0.62, 16 * s, o.floorSh || 'rgba(120,60,30,0.3)', 5);
    // handles
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * w * 0.53, top + h * 0.28, 26 * s, 18 * s, 0, 0, TAU); g.lineWidth = 11 * s + 2 * LW.small; g.strokeStyle = INK; g.stroke(); g.lineWidth = 11 * s; g.strokeStyle = potSh; g.stroke(); }
    // rice heap (behind the front rim)
    const heap = () => { g.beginPath(); g.moveTo(cx - w * 0.47, top + 6 * s); g.bezierCurveTo(cx - w * 0.42, top - h * 0.4, cx - w * 0.15, top - h * 0.62, cx + w * 0.02, top - h * 0.6); g.bezierCurveTo(cx + w * 0.22, top - h * 0.6, cx + w * 0.44, top - h * 0.38, cx + w * 0.47, top + 6 * s); g.closePath(); };
    shape(g, heap, rice, LW.small, riceSh, () => { g.beginPath(); g.ellipse(cx + w * 0.32, top - h * 0.05, w * 0.3, h * 0.42, -0.4, 0, TAU); });
    // grains and a few peas/peppers on top
    const r = rng(o.seed || 17);
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI, rr = r(); const gx = cx + Math.cos(a) * w * 0.4 * rr, gy = top - Math.sin(a) * h * 0.52 * rr + 4 * s; ellP(g, gx, gy, 5 * s, 2.6 * s); g.fillStyle = r() < 0.15 ? '#77CC81' : r() < 0.2 ? '#E5534B' : rgba('#FFE2B0', 0.8); g.fill(); }
    // the pot body: rim, body with one darker side
    shape(g, () => { g.beginPath(); g.moveTo(cx - w / 2, top); g.lineTo(cx + w / 2, top); g.lineTo(cx + w * 0.47, by - 14 * s); g.quadraticCurveTo(cx + w * 0.46, by, cx + w * 0.38, by); g.lineTo(cx - w * 0.38, by); g.quadraticCurveTo(cx - w * 0.46, by, cx - w * 0.47, by - 14 * s); g.closePath(); }, pot, LW.big, potSh,
      () => polyP(g, [cx + w * 0.18, top, cx + w * 0.6, top, cx + w * 0.6, by + 10, cx + w * 0.12, by + 10]));
    shape(g, () => rrP(g, cx - w * 0.53, top - 10 * s, w * 1.06, 22 * s, 10 * s), pot, LW.small, potSh, () => rectP(g, cx - w * 0.6, top + 2 * s, w * 1.2, 20 * s));
    line(g, cx - w * 0.36, top + h * 0.3, cx - w * 0.36, by - h * 0.18, 5 * s, 'rgba(255,255,255,0.55)');
    if (o.ladle !== false) {
      g.save(); g.translate(cx + w * 0.16, top - h * 0.45); g.rotate(0.5);
      shape(g, () => rrP(g, -8 * s, -150 * s, 16 * s, 160 * s, 8 * s), '#B9772F', LW.small, '#9C6227', () => rectP(g, 1 * s, -160 * s, 10 * s, 180 * s));
      g.restore();
    }
    if (o.heart) { // the aunties' rice: a little heart on the heap
      const hx = cx - w * 0.06, hy = top - h * 0.34, hs = 26 * s;
      g.beginPath(); g.moveTo(hx, hy + hs * 0.9); g.bezierCurveTo(hx - hs * 1.4, hy, hx - hs * 0.6, hy - hs * 1.0, hx, hy - hs * 0.35); g.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.0, hx + hs * 1.4, hy, hx, hy + hs * 0.9); g.closePath(); paint(g, '#E5534B', LW.small);
    }
    return { x: cx, y: top - h * 0.3, top: top - h * 0.6 };
  }
  // A dining chair. view 'side' (in profile, facing +1 right or -1 left) or 'back' (seen from the front of the table: the back rises behind it)
  function chair(g, x, fy, s, view, facing, col, colSh, cush) {
    const seatY = fy - 205 * s, f = facing || 1;
    if (view === 'back') {
      for (const sx of [-1, 1]) shape(g, () => rectP(g, x + sx * 92 * s - 9 * s, seatY - 300 * s, 18 * s, 300 * s + 205 * s), col, LW.small, colSh, () => rectP(g, x + sx * 92 * s + 2 * s, seatY - 300 * s, 9 * s, 520 * s));
      shape(g, () => rrP(g, x - 104 * s, seatY - 300 * s, 208 * s, 46 * s, 10 * s), col, LW.small, colSh, () => rectP(g, x - 110 * s, seatY - 272 * s, 220 * s, 22 * s));
      for (const fx of [-0.4, 0, 0.4]) shape(g, () => rectP(g, x + fx * 92 * s - 6 * s, seatY - 254 * s, 12 * s, 200 * s), col, LW.detail);
      shape(g, () => rectP(g, x - 100 * s, seatY - 60 * s, 200 * s, 26 * s), col, LW.small, colSh, () => rectP(g, x - 100 * s, seatY - 46 * s, 200 * s, 14 * s));
      return { x, y: seatY };
    }
    const bx = x - f * 80 * s;
    shape(g, () => polyP(g, [bx - 9 * s, seatY, bx + 9 * s, seatY, bx + 9 * s - f * 10 * s, seatY - 280 * s, bx - 9 * s - f * 10 * s, seatY - 280 * s]), col, LW.small, colSh, () => rectP(g, bx, seatY - 290 * s, 12 * s, 300 * s));
    shape(g, () => rrP(g, bx - 14 * s - f * 12 * s, seatY - 300 * s, 28 * s, 140 * s, 10 * s), col, LW.small, colSh, () => rectP(g, bx - f * 12 * s, seatY - 310 * s, 18 * s, 160 * s));
    for (const lx of [x - 74 * s, x + 74 * s]) shape(g, () => rectP(g, lx - 8 * s, seatY, 16 * s, 205 * s), col, LW.small, colSh, () => rectP(g, lx + 1 * s, seatY, 7 * s, 205 * s));
    line(g, x - 70 * s, seatY + 120 * s, x + 70 * s, seatY + 120 * s, 8 * s + 2 * LW.detail); line(g, x - 70 * s, seatY + 120 * s, x + 70 * s, seatY + 120 * s, 8 * s, col);
    shape(g, () => rrP(g, x - 92 * s, seatY - 10 * s, 184 * s, 24 * s, 6 * s), col, LW.small, colSh, () => rectP(g, x - 92 * s, seatY + 4 * s, 184 * s, 12 * s));
    if (cush) shape(g, () => rrP(g, x - 82 * s, seatY - 26 * s, 164 * s, 20 * s, 8 * s), cush, LW.detail, dark(cush, 0.85), () => rectP(g, x - 82 * s, seatY - 14 * s, 164 * s, 10 * s));
    return { x, y: seatY };
  }
  // money text: draws '₦' as an N with two bars (the kit font has no naira sign), otherwise fillText. align: left | center | right
  function moneyText(g, text, x, y, align) {
    text = String(text);
    if (text.indexOf('₦') < 0) { g.textAlign = align || 'left'; g.fillText(text, x, y); return g.measureText(text).width; }
    const parts = text.split('₦'), wN = g.measureText('N').width;
    let tw = 0; parts.forEach((p, i) => { tw += g.measureText(p).width; if (i < parts.length - 1) tw += wN; });
    let cx = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x;
    const m = /(\d+(?:\.\d+)?)px/.exec(g.font), px = m ? +m[1] : 40;
    const base = g.textBaseline;
    g.textAlign = 'left';
    parts.forEach((p, i) => {
      g.fillText(p, cx, y); cx += g.measureText(p).width;
      if (i < parts.length - 1) {
        g.fillText('N', cx, y);
        // bar heights relative to the baseline (cap height ~0.7 em); middle baseline shifts them
        const off = base === 'middle' ? px * 0.35 : base === 'top' ? px * 0.85 : 0;
        for (const f of [0.3, 0.46]) { g.fillRect(cx - px * 0.07, y + off - px * f - px * 0.035, wN + px * 0.14, px * 0.07); }
        cx += wN;
      }
    });
    return tw;
  }
  // text that shrinks to fit a width (never under min px)
  function fitFont(g, text, weight, px, maxW, min) { let p = px; g.font = font(weight, p); while (p > (min || 40) && g.measureText(String(text)).width > maxW) { p -= 2; g.font = font(weight, p); } return p; }
  // a soft-edged ellipse without a blur filter (cheap enough for live drawing): a radial gradient squashed to the ellipse
  function softEll(g, cx, cy, rx, ry, col) {
    const m = /rgba?\(([^)]+)\)/.exec(col), parts = m ? m[1].split(',').map(Number) : hex(col).concat([1]);
    const c0 = 'rgba(' + parts[0] + ',' + parts[1] + ',' + parts[2] + ',' + (parts[3] == null ? 1 : parts[3]) + ')', c1 = 'rgba(' + parts[0] + ',' + parts[1] + ',' + parts[2] + ',0)';
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, c0); gr.addColorStop(0.6, c0.replace(/,([\d.]+)\)$/, (a, v) => ',' + (v * 0.8).toFixed(3) + ')')); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
  }

  // ================================================================ MATERNITY (Q01 "born", Q02 the young parents): a bright hospital room
  // SETS.maternity(g, o): o.sky ('morning' default | day | sunset | evening | night), o.bed (false hides the hospital bed), o.t (monitor pulse),
  // o.clock. Anchors: cot (the mattress, where the newborn lies), cotFloor, parentL, parentR (standing either side of the cot),
  // bed (sitting on the bed edge), bedHead (head on the pillow), left, center, right, window, monitor, clock.
  // SETS.maternityFront: the clear front wall of the cot (draw it after the baby so the baby lies inside).
  const MT = { FY: 830, wall: '#FBEFD6', wallSh: '#F0D6B4', wain: '#BFE3E0', wainSh: '#A8D3CE', rail: '#7FC4C9', floor: '#F5D9B2', floorAlt: '#F1CFA4', floorLine: '#E2BA8A', floorSh: '#D6A576',
    metal: '#C9D3DC', metalSh: '#A9B6C2', plastic: '#B6CEE6', plasticSh: '#9DB8D4', sheet: '#FFFFFF', sheetSh: '#E3EBEF', blanket: '#F2A57E', blanketSh: '#DD8C66', curtain: '#9DCFC6', curtainSh: '#86BDB4',
    cot: { cx: 860, top: 598, bot: 714, wt: 350, wb: 312, mat: 652 } };
  function cotBack(g) {
    const K = MT.cot, cx = K.cx;
    floorShadow(g, cx, 942, 200, 15, MT.floorSh, 5);
    // trolley: two posts, a cabinet with a drawer, a foot bar on castors
    for (const sx of [-1, 1]) shape(g, () => rectP(g, cx + sx * 128 - 9, 730, 18, 196), MT.metal, LW.small, MT.metalSh, () => rectP(g, cx + sx * 128 + 1, 730, 8, 196));
    shape(g, () => rrP(g, cx - 168, 906, 336, 18, 8), MT.metal, LW.small, MT.metalSh, () => rectP(g, cx - 170, 916, 340, 10));
    for (const sx of [-1, 1]) { shape(g, () => rectP(g, cx + sx * 150 - 6, 922, 12, 12), MT.metalSh, LW.detail); ellP(g, cx + sx * 150, 940, 12, 12); paint(g, '#55575C', LW.small); }
    shape(g, () => rrP(g, cx - 140, 770, 280, 104, 10), MT.plastic, LW.big, MT.plasticSh, () => rectP(g, cx - 140, 846, 280, 30));
    line(g, cx - 140, 820, cx + 140, 820, LW.detail);
    shape(g, () => rrP(g, cx - 40, 790, 80, 14, 7), '#FFFFFF', LW.detail);
    // tray under the basin
    shape(g, () => rrP(g, cx - K.wb / 2 - 14, K.bot, K.wb + 28, 22, 8), MT.metal, LW.small, MT.metalSh, () => rectP(g, cx - 200, K.bot + 12, 400, 12));
    // the basin seen through its clear front: back wall tint, mattress, a sheet with little stars
    const basin = () => polyP(g, [cx - K.wt / 2, K.top, cx + K.wt / 2, K.top, cx + K.wb / 2, K.bot, cx - K.wb / 2, K.bot]);
    basin(); paint(g, 'rgba(222,242,246,0.9)', 0);
    clipDo(g, basin, () => {
      rectP(g, cx - 200, K.mat, 400, K.bot - K.mat); paint(g, '#FFFFFF', 0);
      rectP(g, cx - 200, K.mat, 400, 12); paint(g, '#EAF1F4', 0);
      line(g, cx - 200, K.mat, cx + 200, K.mat, LW.detail);
      g.fillStyle = '#F4BF54'; for (let i = 0; i < 6; i++) { ellP(g, cx - 130 + i * 52, K.mat + 34 + (i % 2) * 14, 4.5, 4.5); g.fill(); }
    });
    line(g, cx - K.wt / 2 + 14, K.top + 10, cx + K.wt / 2 - 14, K.top + 10, LW.detail, rgba(INK, 0.4));
  }
  function cotFront(g) {
    const K = MT.cot, cx = K.cx;
    const basin = () => polyP(g, [cx - K.wt / 2, K.top, cx + K.wt / 2, K.top, cx + K.wb / 2, K.bot, cx - K.wb / 2, K.bot]);
    basin(); g.fillStyle = 'rgba(214,238,242,0.16)'; g.fill();
    clipDo(g, basin, () => {
      g.fillStyle = 'rgba(255,255,255,0.5)';
      polyP(g, [cx + 96, K.top, cx + 124, K.top, cx + 92, K.bot, cx + 64, K.bot]); g.fill();
      polyP(g, [cx + 136, K.top, cx + 148, K.top, cx + 116, K.bot, cx + 104, K.bot]); g.fill();
    });
    basin(); paint(g, null, LW.small);
    shape(g, () => rrP(g, cx - K.wt / 2 - 6, K.top - 8, K.wt + 12, 16, 8), '#E6F4F7', LW.small);
    // a blank name card on the front
    shape(g, () => rrP(g, cx - 150, K.bot - 52, 96, 40, 8), '#FFFFFF', LW.detail, '#E3EBEF', () => rectP(g, cx - 150, K.bot - 26, 96, 14));
    g.fillStyle = MT.rail; polyP(g, [cx - 136, K.bot - 40, cx - 118, K.bot - 40, cx - 127, K.bot - 24]); g.fill();
    line(g, cx - 108, K.bot - 38, cx - 66, K.bot - 38, 3, '#C9D3DC'); line(g, cx - 108, K.bot - 28, cx - 80, K.bot - 28, 3, '#C9D3DC');
  }
  function hospitalBed(g) {
    floorShadow(g, 1590, 936, 330, 18, MT.floorSh, 6);
    for (const lx of [1350, 1820]) { shape(g, () => rectP(g, lx - 8, 790, 16, 120), MT.metal, LW.small, MT.metalSh, () => rectP(g, lx + 1, 790, 7, 120)); ellP(g, lx, 922, 15, 15); paint(g, '#55575C', LW.small); }
    shape(g, () => rrP(g, 1300, 776, 580, 26, 8), MT.metal, LW.small, MT.metalSh, () => rectP(g, 1300, 790, 580, 14));
    // head board (right) and foot board (left)
    shape(g, () => rrP(g, 1846, 492, 46, 330, 16), MT.plastic, LW.big, MT.plasticSh, () => rectP(g, 1874, 484, 30, 350));
    shape(g, () => rrP(g, 1282, 590, 42, 232, 14), MT.plastic, LW.big, MT.plasticSh, () => rectP(g, 1308, 584, 30, 250));
    // mattress, pillow, a blanket folded back near the pillow and hanging over the near side
    shape(g, () => rrP(g, 1316, 668, 536, 60, 16), MT.sheet, LW.big, MT.sheetSh, () => rectP(g, 1310, 708, 550, 30));
    shape(g, () => { g.beginPath(); g.moveTo(1690, 668); g.quadraticCurveTo(1680, 622, 1716, 616); g.quadraticCurveTo(1770, 610, 1830, 618); g.quadraticCurveTo(1852, 636, 1840, 668); g.closePath(); }, MT.sheet, LW.small, MT.sheetSh, () => rectP(g, 1690, 650, 170, 20));
    const bl = () => { g.beginPath(); g.moveTo(1334, 662); g.quadraticCurveTo(1480, 652, 1640, 660); g.quadraticCurveTo(1652, 700, 1646, 752); g.quadraticCurveTo(1600, 766, 1560, 756); g.quadraticCurveTo(1500, 770, 1440, 756); g.quadraticCurveTo(1390, 768, 1344, 756); g.quadraticCurveTo(1326, 704, 1334, 662); g.closePath(); };
    shape(g, bl, MT.blanket, LW.big, MT.blanketSh, () => { g.beginPath(); g.moveTo(1300, 728); g.quadraticCurveTo(1480, 716, 1670, 726); g.lineTo(1670, 800); g.lineTo(1300, 800); g.closePath(); });
    shape(g, () => { g.beginPath(); g.moveTo(1600, 659); g.quadraticCurveTo(1622, 657, 1642, 660); g.quadraticCurveTo(1654, 704, 1648, 750); g.quadraticCurveTo(1620, 742, 1604, 748); g.quadraticCurveTo(1610, 700, 1600, 659); g.closePath(); }, MT.sheet, LW.small, MT.sheetSh, () => rectP(g, 1590, 720, 70, 40));
    g.strokeStyle = INK; g.lineWidth = LW.detail; g.beginPath(); g.moveTo(1336, 690); g.quadraticCurveTo(1470, 682, 1600, 688); g.stroke();
  }
  function maternityStatic(g, o) {
    const FY = MT.FY, skyK = o.sky || 'morning';
    rectP(g, 0, 0, W, FY); paint(g, MT.wall, 0);
    rectP(g, 0, 560, W, FY - 560); paint(g, MT.wain, 0);
    tileFloor(g, FY, { col: MT.floor, alt: MT.floorAlt, line: MT.floorLine, vpx: 900, vpy: 300, step: 180, h0: 34 });
    // window with a roller blind
    windowBox(g, 230, 140, 480, 360, { sky: skyK, seed: 51, frame: '#F6E6C8', ink: X.inkSoft, t: 24, mull: 20 });
    shape(g, () => rectP(g, 254, 164, 432, 84), '#FFF7E6', LW.detail, '#F0E3C6', () => rectP(g, 254, 228, 432, 20), X.inkSoft);
    shape(g, () => rrP(g, 240, 150, 460, 22, 11), '#FFFFFF', LW.detail, null, null, X.inkSoft);
    line(g, 640, 248, 640, 300, 2, X.inkSoft); ellP(g, 640, 306, 6, 6); paint(g, '#FFFFFF', 2, X.inkSoft);
    // privacy curtain on its ceiling track (right)
    line(g, 1560, 26, W + 10, 26, 6, '#B9C3CC'); line(g, 1560, 26, W + 10, 26, 2, INK);
    curtain(g, 1716, 30, 220, 790, MT, true);
    // the medical rail above the bed: outlets, a little light
    shape(g, () => rrP(g, 1330, 438, 470, 56, 12), '#F4F7F8', LW.small, '#DCE4E8', () => rectP(g, 1330, 474, 470, 20));
    for (const [ox, oc] of [[1380, '#77CC81'], [1440, '#7BAFE1'], [1500, '#F4F7F8'], [1560, '#F4F7F8']]) { ellP(g, ox, 462, 13, 13); paint(g, oc, LW.detail); ellP(g, ox, 462, 4, 4); paint(g, '#55575C', 0); }
    shape(g, () => rrP(g, 1620, 452, 150, 22, 10), '#FFF4C9', LW.detail);
    // the monitor on a wall arm (screen glows blank; the glow pulses live)
    softFill(g, 34, 'rgba(180,240,232,0.55)', () => rrP(g, 1360, 200, 260, 200, 40), 'screen');
    shape(g, () => rrP(g, 1636, 270, 30, 70, 8), '#E3E9ED', LW.small);
    g.beginPath(); g.moveTo(1650, 305); g.lineTo(1600, 300); g.lineWidth = 16 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = '#D5DCE1'; g.stroke();
    shape(g, () => rrP(g, 1384, 222, 220, 160, 16), '#E3E9ED', LW.big, '#C9D3DA', () => rectP(g, 1384, 352, 220, 32));
    rrP(g, 1402, 240, 184, 112, 8); paint(g, '#CFF6EF', LW.detail);
    for (const [bx, bc] of [[1540, '#77CC81'], [1566, '#F4BF54']]) { ellP(g, bx, 367, 6, 6); paint(g, bc, 1.6); }
    // sanitiser and a little picture (sun over hills)
    shape(g, () => rrP(g, 770, 380, 58, 92, 10), '#FFFFFF', LW.small, '#E3EBEF', () => rectP(g, 802, 380, 30, 92));
    shape(g, () => rrP(g, 790, 472, 18, 14, 3), '#B6CEE6', LW.detail);
    shape(g, () => rectP(g, 1070, 214, 170, 132), '#F2A264', LW.small);
    clipDo(g, () => rectP(g, 1082, 226, 146, 108), () => { g.fillStyle = '#FFF1D2'; g.fillRect(1082, 226, 146, 108); ellP(g, 1190, 262, 20, 20); g.fillStyle = '#F4BF54'; g.fill(); ellP(g, 1110, 360, 90, 50); g.fillStyle = '#9DCFC6'; g.fill(); ellP(g, 1210, 370, 80, 54); g.fillStyle = '#7FC4C9'; g.fill(); });
    rectP(g, 1082, 226, 146, 108); paint(g, null, LW.detail);
    // light: top band, window beams on wall and floor
    wallBand(g, MT.wall, MT.wallSh, [0, 0, W, 560], [-20, 150, 620, 40, 1300, 40, W + 20, 160]);
    clipDo(g, () => rectP(g, 0, 0, W, FY), () => softFill(g, 12, 'rgba(255,250,232,0.35)', () => polyP(g, [700, 160, 760, 160, 1100, FY + 10, 900, FY + 10]), 'screen'));
    softFill(g, 16, 'rgba(255,248,226,0.4)', () => polyP(g, [250, FY + 6, 700, FY + 6, 980, H, 260, H]), 'screen');
    // rail, skirting, floor line
    shape(g, () => rectP(g, -10, 548, W + 20, 20), MT.rail, LW.small, dark(MT.rail, 0.88), () => rectP(g, -10, 560, W + 20, 8));
    rectP(g, -10, FY - 16, W + 20, 16); paint(g, MT.wainSh, LW.detail);
    line(g, 0, FY, W, FY, LW.arch);
    clockFaceRim(g, 960, 172, 64, '#A3ADB8', mix(MT.wall, MT.wallSh, 0.85));
    if (o.bed !== false) hospitalBed(g);
    cotBack(g);
  }
  function maternityAnchors(o) {
    return {
      cot: { x: MT.cot.cx, y: MT.cot.mat, s: 1 }, cotFloor: { x: MT.cot.cx, y: 940, s: 1 },
      parentL: { x: 545, y: 975, s: 1 }, parentR: { x: 1175, y: 975, s: 1 },
      bed: o.bed === false ? undefined : { x: 1480, y: 672, s: 1 }, bedHead: o.bed === false ? undefined : { x: 1760, y: 630, s: 1 },
      left: { x: 380, y: 985, s: 1.02 }, center: { x: 960, y: 985, s: 1.02 }, right: { x: 1520, y: 985, s: 1.02 },
      window: { x: 470, y: 320, s: 1 }, monitor: { x: 1494, y: 296, s: 1 }, clock: { x: 960, y: 172, s: 1, r: 64 },
    };
  }
  SETS.maternity = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('maternity|' + (o.sky || 'morning') + '|' + (o.bed === false ? 0 : 1), devRes(g, xf), (lg) => maternityStatic(lg, o)));
    live(g, xf, (g2) => {
      clockHands(g2, 960, 172, 64, o.clock != null ? o.clock : 8.25);
      const p = 0.5 + 0.5 * Math.sin((o.t || 0) * TAU * 1.1);
      rrP(g2, 1402, 240, 184, 112, 8); g2.fillStyle = 'rgba(255,255,255,' + (0.08 + 0.22 * p).toFixed(3) + ')'; g2.fill();
      ellP(g2, 1514, 367, 6, 6); g2.fillStyle = 'rgba(229,83,75,' + (0.3 + 0.7 * p).toFixed(3) + ')'; g2.fill();
    });
    return result(xf, maternityAnchors(o), 985, MT.FY);
  };
  SETS.maternityFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    if (o.cot !== false) blit(g, xf, layer('maternityFront', devRes(g, xf), (lg) => cotFront(lg)), null, { x: 660, y: 580, w: 400, h: 150 });
    return result(xf, maternityAnchors(o), 985, MT.FY);
  };

  // ================================================================ HOME (the family's living room in a Nigerian home)
  // SETS.home(g, o): o.view 'lounge' (default: sofa set with lace covers, standing fan, TV on its cabinet, wall clock, family photos,
  // the front door) | 'dining' (the dining table and chairs, the glass cabinet, a calendar, the kitchen doorway).
  // o.tod 'day' | 'evening' | 'night' (todTo + todK crossfade as in living); o.tv (true: the screen glows; at night it lights the room);
  // o.lamp (night: the tube light on; default on unless the TV is), o.fan (false stops the fan), o.doorOpen (lounge), o.table (false: no
  // centre table), o.food (dining, false: bare table), o.clock, o.t.
  // Anchors (lounge): sofaL, sofaM, sofaR, armchair (seats), tv (screen centre), tvFront, door (standing just inside), doorway (standing
  // in the opening), table (centre table top), fan, clock, window, photos, left, center, right.
  // Anchors (dining): seat1, seat2, seat3 (behind the table, facing out), seatL, seatR (table ends, in profile), table, standL, standR,
  // doorway, clock, window, calendar, left, center, right.
  // SETS.homeFront: lounge: the centre table (and the door frame when the door is open); dining: the table with its cloth and food.
  const HM = { FY: 820, CX: 1600, wall: '#F6D3A2', wallSh: '#E8B884', side: '#EDC591', floor: '#E4AB77', floorAlt: '#DDA26E', floorLine: '#CB8F5F', floorSh: '#B9774E',
    sofa: '#9E4A43', sofaMid: '#8A3F3A', sofaSh: '#74332F', lace: '#FFF6E6', cushA: '#E9A73F', cushASh: '#CF8E30', cushB: '#3A8594', cushBSh: '#2F7280',
    curtain: '#E2A23E', curtainSh: '#C88A2E', rod: '#7E5A3E', winFrame: '#F3E2C4', wood: '#8E5634', woodSh: '#774629', woodLt: '#B0703F', woodLtSh: '#965E35',
    door: '#8A5236', doorSh: '#764429', doorFrame: '#B07446', rug: '#B9473F', rugSh: '#A13D36', rugBorder: '#E9B04A',
    fanBody: '#F3F0E8', fanBodySh: '#D9D3C6', blade: '#7BAFE1', bladeSh: '#6497C9', fanPole: '#C9CED3', cloth: '#FFF4E3', clothSh: '#EADCC6' };
  const TVNIGHT = [[0, '#D6E2F4'], [0.18, '#A9B2D6'], [0.55, '#76769F'], [1, '#4F5285']];
  const HOME_TOD = { day: { sky: 'day', tint: null }, evening: { sky: 'evening', tint: '#E9CDBE' }, night: { sky: 'night', tint: '#9C98C4' } };
  function hmSideFloor(x) { return HM.FY + (x - HM.CX) * (66 / (W - HM.CX)); }
  function hmDoorQuads() {
    const q = (xl, xr, tl, tr) => [xl, tl, xr, tr, xr, hmSideFloor(xr), xl, hmSideFloor(xl)];
    return { outer: q(1668, 1878, 104, 80), inner: q(1696, 1850, 130, 110) };
  }
  // sofa or armchair, frontal: back, seat, front, flared arms, lace covers, two cushions. Returns seat anchors.
  function homeSofa(g, x0, x1, P, n) {
    const aw = n > 1 ? 96 : 82, yb = n > 1 ? 506 : 532, ys = 716, yf = 762, yfb = 864, legY = 936, armTop = 640;
    floorShadow(g, (x0 + x1) / 2, legY - 4, (x1 - x0) * 0.56, 22, P.floorSh, 7);
    for (const [lx, ly, d] of [[x0 + 44, legY, 1], [x1 - 44, legY, -1], [x0 + aw + 40, legY - 34, 0], [x1 - aw - 40, legY - 34, 0]]) shape(g, () => polyP(g, [lx - 12, yfb, lx + 12, yfb, lx + 6 - d * 8, ly, lx - 6 - d * 8, ly]), '#4E3330', LW.small);
    shape(g, () => rrP(g, x0 + 34, yb, x1 - x0 - 68, ys - yb + 50, [42, 42, 8, 8]), P.sofa, LW.big, P.sofaMid, () => rectP(g, x0, ys - 30, x1 - x0, 90));
    const sx0 = x0 + aw - 6, sx1 = x1 - aw + 6, sw = (sx1 - sx0) / n;
    for (let i = 1; i < n; i++) line(g, sx0 + sw * i, yb + 34, sx0 + sw * i, ys - 10, LW.small);
    shape(g, () => polyP(g, [sx0, ys, sx1, ys, sx1 + 8, yf, sx0 - 8, yf]), P.sofa, LW.big, P.sofaMid, () => rectP(g, sx0 - 20, yf - 14, sx1 - sx0 + 40, 20));
    shape(g, () => rrP(g, sx0 - 12, yf - 4, sx1 - sx0 + 24, yfb - yf + 4, 10), P.sofaMid, LW.big, P.sofaSh, () => rectP(g, sx0 - 20, yfb - 34, sx1 - sx0 + 40, 40));
    for (let i = 1; i < n; i++) { line(g, sx0 + sw * i, ys + 2, sx0 + sw * i + (i - n / 2) * 4, yf, LW.small); line(g, sx0 + sw * i, yf, sx0 + sw * i, yfb - 2, LW.small); }
    for (let i = 0; i < n; i++) doily(g, sx0 + sw * (i + 0.5), yb + 22, Math.min(150, sw * 0.62), 40, P.lace);
    const arm = (X0, sx) => {
      shape(g, () => { g.beginPath(); g.moveTo(X0 + sx * 14, yfb + 8); g.lineTo(X0 + sx * 4, armTop + 50); g.quadraticCurveTo(X0 - sx * 6, armTop + 4, X0 + sx * 36, armTop); g.lineTo(X0 + sx * (aw - 16), armTop + 4); g.quadraticCurveTo(X0 + sx * (aw + 6), armTop + 10, X0 + sx * (aw - 2), armTop + 56); g.lineTo(X0 + sx * (aw - 10), yfb + 8); g.closePath(); }, P.sofa, LW.big, P.sofaMid,
        () => polyP(g, [X0 + sx * (aw - 32), armTop + 56, X0 + sx * (aw + 20), armTop + 46, X0 + sx * (aw + 20), yfb + 20, X0 + sx * (aw - 26), yfb + 20]));
      doily(g, X0 + sx * aw * 0.46, armTop - 4, aw * 0.72, 22, P.lace);
    };
    arm(x0, 1); arm(x1, -1);
    const pillow = (cx, cy, rot, col, sh, s) => {
      g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s);
      const path = () => { g.beginPath(); g.moveTo(-72, -62); g.quadraticCurveTo(0, -74, 72, -62); g.quadraticCurveTo(82, 0, 72, 62); g.quadraticCurveTo(0, 72, -72, 62); g.quadraticCurveTo(-82, 0, -72, -62); g.closePath(); };
      shape(g, path, col, LW.big, sh, () => polyP(g, [-90, 18, 90, -36, 90, 90, -90, 90]));
      g.restore();
    };
    const ps = n > 1 ? 1 : 0.8;
    pillow(sx0 + 70 * ps, ys - 58 * ps, -0.14, P.cushA, P.cushASh, ps);
    if (n > 1) pillow(sx1 - 70, ys - 58, 0.14, P.cushB, P.cushBSh, 1);
    const seats = []; for (let i = 0; i < n; i++) seats.push({ x: sx0 + sw * (i + 0.5), y: ys + 22, s: 1 });
    return seats;
  }
  function homeWindowGlass(g, x, y, w, h, t, m, skyK, barCol) {
    const gw = w - 2 * t, pw = (gw - m) / 2;
    for (const px of [x + t, x + t + pw + m]) { clipDo(g, () => rectP(g, px, y + t, pw, h - 2 * t), () => sky(g, x + t, y + t, gw, h - 2 * t, skyK, 61)); burglarBars(g, px, y + t, pw, h - 2 * t, barCol); rectP(g, px, y + t, pw, h - 2 * t); paint(g, null, 2.6, X.inkSoft); }
  }
  function homeWindow(g, x, y, w, h, skyK, P) {
    const t = 20, m = 18;
    windowBox(g, x, y, w, h, { sky: skyK, seed: 61, frame: P.winFrame, ink: X.inkSoft, t, mull: m });
    homeWindowGlass(g, x, y, w, h, t, m, skyK, skyK === 'night' ? '#3B3437' : '#5A504C');
    curtain(g, x - 96, y - 38, 106, h + 92, P, false); curtain(g, x + w - 10, y - 38, 106, h + 92, P, true);
    shape(g, () => rrP(g, x - 118, y - 46, w + 236, 12, 6), P.rod, LW.detail);
    for (const ex of [x - 118, x + w + 118]) { ellP(g, ex, y - 40, 11, 11); paint(g, P.rod, LW.detail); }
  }
  function tubeLight(g, x, y, w, on) {
    if (on) softFill(g, 30, 'rgba(255,250,228,0.6)', () => ellP(g, x + w / 2, y + 10, w * 0.75, 70), 'screen');
    shape(g, () => rrP(g, x, y, w, 22, 6), '#F4F1EA', LW.small, '#DCD6CA', () => rectP(g, x, y + 14, w, 8));
    shape(g, () => rrP(g, x + 14, y + 22, w - 28, 16, 8), on ? '#FFFDF2' : '#E9ECEE', LW.detail);
  }
  function tvCabinet(g, x, y, w, P) {
    const h = 172;
    floorShadow(g, x + w / 2, y + h + 26, w * 0.56, 12, P.floorSh, 5);
    for (const lx of [x + 22, x + w - 22]) shape(g, () => polyP(g, [lx - 9, y + h, lx + 9, y + h, lx + 6, y + h + 24, lx - 6, y + h + 24]), P.woodSh, LW.small);
    shape(g, () => rectP(g, x, y + 18, w, h - 18), P.wood, LW.big, P.woodSh, () => rectP(g, x, y + h - 26, w, 26));
    // two glass doors with things inside, an open middle shelf with a decoder
    const dw = (w - 30) / 3;
    for (const [dx, glass] of [[x + 10, 1], [x + 20 + dw * 2, 1]]) {
      shape(g, () => rectP(g, dx, y + 32, dw, h - 66), '#6E4A3A', LW.small, '#5E3E31', () => rectP(g, dx, y + 32, dw, 18));
      if (glass) { for (let i = 0; i < 5; i++) { rectP(g, dx + 10 + i * 13, y + 70, 10, 56); paint(g, ['#E37F78', '#F4BF54', '#7BAFE1', '#77CC81', '#FBF6EF'][i], 1.4); } polyP(g, [dx + dw * 0.55, y + 32, dx + dw * 0.8, y + 32, dx + dw * 0.4, y + h - 34, dx + dw * 0.15, y + h - 34]); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill(); }
      ellP(g, dx + (dx < x + w / 2 ? dw - 10 : 10), y + h * 0.55, 4, 4); paint(g, '#E9B04A', 1.4);
    }
    shape(g, () => rectP(g, x + 15 + dw, y + 32, dw, h - 66), '#5E3E31', LW.small);
    shape(g, () => rrP(g, x + 22 + dw, y + 72, dw - 14, 30, 4), '#2E2F34', LW.small, '#25262B', () => rectP(g, x + 22 + dw, y + 92, dw - 14, 10));
    ellP(g, x + dw + dw * 0.75, y + 84, 3.5, 3.5); g.fillStyle = '#77CC81'; g.fill();
    shape(g, () => rrP(g, x - 8, y, w + 16, 22, 4), P.woodLt, LW.big, P.woodLtSh, () => rectP(g, x - 8, y + 13, w + 16, 9));
    doily(g, x + w / 2, y + 20, w * 0.5, 16, P.lace);
  }
  function plasticFlowers(g, x, y, s) {
    for (const [a, l, c] of [[-1.9, 110, '#E37F78'], [-1.55, 130, '#F4BF54'], [-1.25, 104, '#FFFFFF'], [-1.7, 84, '#E37F78']]) {
      const ex = x + Math.cos(a) * l * s, ey = y - 60 * s + Math.sin(a) * l * s;
      line(g, x, y - 60 * s, ex, ey, 3, '#5F7357');
      for (let i = 0; i < 5; i++) { const b = i / 5 * TAU; ellP(g, ex + Math.cos(b) * 9 * s, ey + Math.sin(b) * 9 * s, 7 * s, 7 * s); paint(g, c, 1.4); }
      ellP(g, ex, ey, 5 * s, 5 * s); paint(g, '#F4BF54', 1.2);
    }
    leaf(g, x, y - 58 * s, -2.3, 46 * s, 8 * s, '#87A26A', '#6F8C57', 1.6); leaf(g, x, y - 58 * s, -0.8, 42 * s, 8 * s, '#87A26A', '#6F8C57', 1.6);
    shape(g, () => { g.beginPath(); g.moveTo(x - 20 * s, y); g.quadraticCurveTo(x - 30 * s, y - 34 * s, x - 12 * s, y - 62 * s); g.lineTo(x + 12 * s, y - 62 * s); g.quadraticCurveTo(x + 30 * s, y - 34 * s, x + 20 * s, y); g.closePath(); }, '#7FC4C9', LW.small, '#5FA9AF', () => rectP(g, x + 2 * s, y - 70 * s, 30 * s, 80 * s));
  }
  function homeDoor(g, P, open) {
    const D = hmDoorQuads(), o = D.outer, i = D.inner;
    if (open) {
      clipDo(g, () => polyP(g, i), () => {
        g.fillStyle = '#FFF0CF'; g.fillRect(1600, 0, 320, H);
        polyP(g, [1690, 600, 1860, 590, 1860, 940, 1690, 940]); paint(g, '#E9C27C', 0);
        softFill(g, 10, 'rgba(255,255,255,0.5)', () => polyP(g, [1700, 160, 1760, 160, 1840, 940, 1720, 940]));
      });
      // the leaf swung into the room against the side wall, hinge on the far edge
      shape(g, () => polyP(g, [i[0], i[1], i[0] - 66, i[1] - 30, i[6] - 66, i[7] + 34, i[6], i[7]]), P.door, LW.small, P.doorSh, () => polyP(g, [i[0] - 40, i[1] - 18, i[0] - 66, i[1] - 30, i[6] - 66, i[7] + 34, i[6] - 40, i[7] + 20]));
    } else {
      shape(g, () => polyP(g, i), P.door, LW.small, P.doorSh, () => polyP(g, [i[0], i[1], i[0] + 24, i[1] - 2, i[6] + 24, i[7] + 1, i[6], i[7]]));
      // two raised panels per half, in perspective
      const lerpQ = (u, v) => { const tx = i[0] + (i[2] - i[0]) * u, ty = i[1] + (i[3] - i[1]) * u, bx = i[6] + (i[4] - i[6]) * u, by = i[7] + (i[5] - i[7]) * u; return [tx + (bx - tx) * v, ty + (by - ty) * v]; };
      for (const [u0, u1] of [[0.22, 0.48], [0.56, 0.84]]) for (const [v0, v1] of [[0.07, 0.43], [0.52, 0.92]]) {
        const a = lerpQ(u0, v0), b = lerpQ(u1, v0), c = lerpQ(u1, v1), d = lerpQ(u0, v1);
        polyP(g, [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); paint(g, P.doorSh, LW.detail);
      }
      const hd = lerpQ(0.9, 0.52);
      shape(g, () => rrP(g, hd[0] - 8, hd[1] - 34, 16, 68, 5), '#C9A15A', LW.detail); shape(g, () => rrP(g, hd[0] - 34, hd[1] - 6, 36, 12, 6), '#D8B26A', LW.detail);
      ellP(g, hd[0], hd[1] + 20, 3, 4); paint(g, '#3A2E30', 0);
      for (const v of [0.18, 0.78]) { const hp = lerpQ(0.02, v); shape(g, () => rrP(g, hp[0] - 5, hp[1] - 16, 10, 32, 3), '#7A6266', LW.detail); }
    }
    // frame (evenodd ring)
    g.save(); g.beginPath(); polyP(g, o); g.moveTo(i[0], i[1]); g.lineTo(i[6], i[7]); g.lineTo(i[4], i[5]); g.lineTo(i[2], i[3]); g.closePath(); g.fillStyle = P.doorFrame; g.fill('evenodd'); g.clip('evenodd');
    polyP(g, [o[0], o[1], o[2], o[3], o[2], o[3] + 16, o[0], o[1] + 16]); g.fillStyle = dark(P.doorFrame, 0.88); g.fill(); g.restore();
    polyP(g, o); paint(g, null, LW.small); polyP(g, i); paint(g, null, LW.small);
  }
  function homeDoorMat(g) {
    const sf = hmSideFloor;
    shape(g, () => polyP(g, [1676, sf(1676) + 12, 1866, sf(1866) + 12, 1812, sf(1812) + 70, 1600, sf(1600) + 62]), '#9C6A48', LW.small, '#865A3D', () => polyP(g, [1640, sf(1640) + 44, 1840, sf(1840) + 44, 1812, sf(1812) + 70, 1600, sf(1600) + 62]));
    // a pair of flip-flops by the door
    for (const [sx, sy, a, c] of [[1700, sf(1700) + 36, -0.25, '#3A8594'], [1748, sf(1748) + 40, -0.1, '#3A8594']]) {
      g.save(); g.translate(sx, sy); g.rotate(a); ellP(g, 0, 0, 16, 34); paint(g, c, LW.detail); g.beginPath(); g.moveTo(-12, 4); g.lineTo(0, -16); g.lineTo(12, 4); g.lineWidth = 3; g.strokeStyle = '#F4BF54'; g.stroke(); g.restore();
    }
  }
  function centreTable(g, P, noShadow) {
    if (!noShadow) floorShadow(g, 935, 978, 270, 16, P.floorSh, 6);
    const leg = (x1, y1, x2, y2) => shape(g, () => polyP(g, [x1 - 10, y1, x1 + 10, y1, x2 + 6, y2, x2 - 6, y2]), P.wood, LW.small, P.woodSh, () => polyP(g, [x1 + 1, y1, x1 + 10, y1, x2 + 6, y2, x2, y2]));
    leg(780, 900, 768, 972); leg(1090, 900, 1102, 972); leg(830, 896, 836, 940); leg(1040, 896, 1034, 940);
    shape(g, () => rectP(g, 790, 930, 290, 12), P.wood, LW.detail);
    // glass top in a wooden frame, a bowl of fruit and a biscuit tin
    shape(g, () => polyP(g, [776, 862, 1094, 862, 1124, 892, 746, 892]), 'rgba(196,226,232,0.9)', LW.big, 'rgba(160,200,210,0.9)', () => polyP(g, [960, 862, 1094, 862, 1124, 892, 1000, 892]));
    polyP(g, [990, 864, 1020, 864, 950, 890, 920, 890]); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
    shape(g, () => rrP(g, 746, 890, 378, 16, [0, 0, 6, 6]), P.wood, LW.small, P.woodSh, () => rectP(g, 746, 898, 378, 8));
    for (const [fx, fy, fc] of [[836, 846, '#F4BF54'], [866, 840, '#77CC81'], [890, 848, '#E37F78']]) { ellP(g, fx, fy, 18, 18); paint(g, fc, LW.detail); }
    shape(g, () => { g.beginPath(); g.moveTo(810, 852); g.lineTo(916, 852); g.quadraticCurveTo(910, 874, 880, 874); g.lineTo(846, 874); g.quadraticCurveTo(816, 874, 810, 852); g.closePath(); }, '#FBF6EF', LW.detail);
    shape(g, () => rrP(g, 996, 826, 70, 44, 6), '#E5534B', LW.detail, '#C9443D', () => rectP(g, 1040, 820, 30, 54));
    shape(g, () => rrP(g, 992, 820, 78, 12, 4), '#F4BF54', LW.detail);
  }
  function homeLounge(g, o, tod) {
    const P = HM, FY = P.FY, CX = P.CX, T = HOME_TOD[tod];
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 860, vpy: 280, step: 200, h0: 36 });
    rectP(g, 0, 0, CX, FY); paint(g, P.wall, 0);
    polyP(g, [CX, 0, W, 0, W, hmSideFloor(W), CX, hmSideFloor(CX)]); paint(g, P.side, 0);
    // skirting
    rectP(g, -10, FY - 18, CX + 10, 18); paint(g, P.woodLt, LW.detail);
    polyP(g, [CX, hmSideFloor(CX) - 18, W, hmSideFloor(W) - 18, W, hmSideFloor(W), CX, hmSideFloor(CX)]); paint(g, P.woodLt, LW.detail);
    homeWindow(g, 120, 168, 330, 300, T.sky, P);
    tubeLight(g, 1330, 150, 220, tod !== 'day');
    // family wall: the clock and the photos
    clockFaceRim(g, 935, 116, 52, '#C98A3E', mix(P.wall, P.wallSh, 0.9));
    photo(g, 828, 196, 214, 172, 'family', { frame: '#C98A3E' });
    photo(g, 690, 222, 112, 140, 'grad', { frame: '#9C6A48', bg: '#E7C9A0' });
    photo(g, 1068, 222, 112, 140, 'baby', { frame: '#9C6A48', bg: '#F6D9E0' });
    homeDoor(g, P, !!o.doorOpen);
    // light: top band on both walls, the window's light
    wallBand(g, P.wall, P.wallSh, [0, 0, CX, FY], [-20, 120, 600, 34, 1200, 30, CX + 20, 96]);
    overlay(g, 'multiply', () => clipDo(g, () => polyP(g, [CX, 0, W, 0, W, H, CX, H]), () => softFill(g, 4, mulTo(P.side, P.wallSh), () => { g.beginPath(); g.moveTo(CX - 20, 84); g.bezierCurveTo(1700, 96, 1840, 150, W + 20, 260); g.lineTo(W + 20, -20); g.lineTo(CX - 20, -20); g.closePath(); })));
    if (tod === 'day') {
      clipDo(g, () => rectP(g, 0, 0, CX, FY), () => softFill(g, 12, 'rgba(255,248,226,0.3)', () => polyP(g, [450, 190, 500, 190, 760, FY, 600, FY]), 'screen'));
      softFill(g, 16, 'rgba(255,246,220,0.35)', () => polyP(g, [130, FY + 4, 460, FY + 4, 780, H, 300, H]), 'screen');
    }
    line(g, CX, -5, CX, hmSideFloor(CX), LW.arch * 0.8, '#5E3A2A');
    line(g, 0, FY, CX, FY, LW.arch); line(g, CX, hmSideFloor(CX), W, hmSideFloor(W), LW.arch);
    homeDoorMat(g);
    // rug
    shape(g, () => polyP(g, [560, 880, 1320, 880, 1420, H + 10, 460, H + 10]), P.rugBorder, LW.small);
    shape(g, () => polyP(g, [590, 892, 1290, 892, 1378, H + 10, 502, H + 10]), P.rug, LW.detail, P.rugSh, () => polyP(g, [590, 892, 1290, 892, 1296, 906, 586, 906]));
    g.strokeStyle = P.rugBorder; g.lineWidth = 4; for (const [a, b] of [[940, 930], [940, 1010]]) { g.beginPath(); g.moveTo(a - 60, b); g.lineTo(a, b - 22); g.lineTo(a + 60, b); g.lineTo(a, b + 22); g.closePath(); g.stroke(); }
    // furniture: TV on its cabinet, fan, armchair, sofa
    tvCabinet(g, 1290, 690, 300, P);
    tvBody(g, 1318, 530, 244, 136);
    tvGlass(g, 1318, 530, 244, 136, !!o.tv);
    if (o.tv) softFill(g, 30, 'rgba(200,236,255,0.5)', () => ellP(g, 1440, 598, 200, 130), 'screen');
    plasticFlowers(g, 1300, 690, 0.8);
    homeSofa(g, 110, 450, P, 1);
    const F = fanStatic(g, 532, 902, 0.92, P);
    homeSofa(g, 612, 1258, P, 2);
    if (o.table !== false) centreTable(g, P);
    homeLoungeLight(g, o, tod);
    return F;
  }
  function homeLoungeLight(g, o, tod) {
    // evening and night: grade the room toward its light, then relight the glass, the tube and the screen
    if (tod === 'day') return;
    const T = HOME_TOD[tod], tvLit = !!o.tv, lampOn = o.lamp != null ? !!o.lamp : (tod === 'evening' || !tvLit);
    if (tod === 'night') { if (tvLit && !lampOn) grade(g, 1440, 600, 40, 1400, TVNIGHT); else grade(g, 1440, 170, 60, 1600, NIGHT); }
    else grade(g, 1440, 170, 80, 1500, EVE);
    homeWindowGlass(g, 120, 168, 330, 300, 20, 18, T.sky, tod === 'night' ? '#3B3437' : '#5A504C');
    if (lampOn) { tubeLight(g, 1330, 150, 220, true); softFill(g, 40, 'rgba(255,236,190,0.28)', () => ellP(g, 1440, 220, 420, 220), 'screen'); }
    if (tvLit) { softFill(g, 36, 'rgba(170,210,255,0.3)', () => ellP(g, 1440, 600, 230, 150), 'screen'); softFill(g, 30, 'rgba(170,210,255,0.12)', () => polyP(g, [1318, 680, 1562, 680, 1480, H, 820, H]), 'screen'); }
  }
  // keep only the pixels the piece drew before a lighting pass (the grade would paint the empty parts of a front layer)
  function maskedPass(lg, pass) {
    const c = lg.canvas, m = mkCanvas(c.width, c.height); m.getContext('2d').drawImage(c, 0, 0);
    pass(lg);
    lg.save(); lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'destination-in'; lg.drawImage(m, 0, 0); lg.restore();
  }
  function homeLoungeAnchors(o) {
    const sf = hmSideFloor;
    return {
      sofaL: { x: 820, y: 738, s: 1 }, sofaM: { x: 935, y: 738, s: 1 }, sofaR: { x: 1050, y: 738, s: 1 }, armchair: { x: 280, y: 738, s: 1 },
      tv: { x: 1440, y: 598, s: 1, w: 244, h: 136 }, tvFront: { x: 1440, y: 985, s: 1 },
      door: { x: 1730, y: 968, s: 0.98 }, doorway: { x: 1772, y: sf(1772) + 6, s: 0.9 }, table: { x: 935, y: 862, s: 1 },
      fan: { x: 532, y: 440, s: 1 }, clock: { x: 935, y: 116, s: 1, r: 52 }, window: { x: 285, y: 318, s: 1 }, photos: { x: 935, y: 282, s: 1 },
      left: { x: 330, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 }, right: { x: 1500, y: 990, s: 1.02 },
    };
  }
  // ---------------------------------------------------------------- dining view
  function calendar(g, x, y, w, h) {
    line(g, x + w / 2, y - 40, x + w * 0.2, y, 2); line(g, x + w / 2, y - 40, x + w * 0.8, y, 2); ellP(g, x + w / 2, y - 42, 5, 5); paint(g, '#6A5A4A', 0);
    shape(g, () => rectP(g, x, y, w, h), '#FFFDF6', LW.small, '#EFE6D6', () => rectP(g, x + w * 0.8, y, w * 0.2, h));
    clipDo(g, () => rectP(g, x + 10, y + 10, w - 20, h * 0.42), () => { g.fillStyle = '#9FCFE0'; g.fillRect(x, y, w, h); ellP(g, x + w * 0.3, y + h * 0.42, w * 0.5, h * 0.16); g.fillStyle = '#87A26A'; g.fill(); ellP(g, x + w * 0.75, y + h * 0.12, 14, 14); g.fillStyle = '#F4BF54'; g.fill(); });
    rectP(g, x + 10, y + 10, w - 20, h * 0.42); paint(g, null, LW.detail);
    rectP(g, x + 10, y + h * 0.46, w - 20, 16); paint(g, '#E5534B', 0);
    const gx = x + 12, gy = y + h * 0.46 + 24, cw = (w - 24) / 7, chh = (h * 0.5 - 30) / 5;
    g.fillStyle = '#D8CFC2';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { rectP(g, gx + c * cw + 3, gy + r * chh + 3, cw - 6, chh - 6); g.fill(); }
    ellP(g, gx + 4.5 * cw, gy + 2.5 * chh, cw * 0.55, chh * 0.6); g.lineWidth = 3; g.strokeStyle = '#E5534B'; g.stroke();
  }
  function glassCabinet(g, x, y, w, h, P) {
    floorShadow(g, x + w / 2, y + h + 8, w * 0.6, 12, P.floorSh, 5);
    shape(g, () => rectP(g, x, y, w, h), P.wood, LW.big, P.woodSh, () => rectP(g, x + w - 26, y, 26, h));
    const gy = y + 24, gh = h * 0.56, iw = (w - 44) / 2;
    for (const gx of [x + 16, x + 28 + iw]) {
      shape(g, () => rectP(g, gx, gy, iw, gh), '#F3E6D2', LW.small);
      for (const sy of [gy + gh * 0.36, gy + gh * 0.7]) line(g, gx, sy, gx + iw, sy, LW.detail);
      // plates standing, cups, a gold-rimmed dish
      for (let i = 0; i < 2; i++) { ellP(g, gx + iw * (0.3 + i * 0.4), gy + gh * 0.2, iw * 0.17, iw * 0.17); paint(g, '#FFFFFF', LW.detail); ellP(g, gx + iw * (0.3 + i * 0.4), gy + gh * 0.2, iw * 0.1, iw * 0.1); paint(g, null, 1.5, '#E9B04A'); }
      for (let i = 0; i < 3; i++) shape(g, () => rrP(g, gx + 12 + i * iw * 0.3, gy + gh * 0.52, iw * 0.2, gh * 0.16, 4), ['#7BAFE1', '#E37F78', '#F4BF54'][i], LW.detail);
      shape(g, () => { g.beginPath(); g.ellipse(gx + iw / 2, gy + gh * 0.84, iw * 0.34, gh * 0.08, 0, 0, Math.PI); g.closePath(); }, '#FFFFFF', LW.detail);
      polyP(g, [gx + iw * 0.6, gy, gx + iw * 0.8, gy, gx + iw * 0.35, gy + gh, gx + iw * 0.15, gy + gh]); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill();
      rectP(g, gx, gy, iw, gh); paint(g, null, LW.small);
      const dy = gy + gh + 16;
      shape(g, () => rectP(g, gx, dy, iw, h - (dy - y) - 20), P.woodLt, LW.small, P.woodLtSh, () => rectP(g, gx, dy, iw, 14));
      ellP(g, gx + (gx < x + w / 2 ? iw - 12 : 12), dy + 40, 5, 5); paint(g, '#E9B04A', 1.4);
    }
    shape(g, () => rectP(g, x - 10, y - 18, w + 20, 22), P.woodLt, LW.big, P.woodLtSh, () => rectP(g, x - 10, y - 6, w + 20, 10));
  }
  function kitchenDoorway(g, x, y, w, P) {
    const FY = P.FY;
    shape(g, () => rectP(g, x - 18, y - 18, w + 36, FY - y + 18), P.doorFrame, LW.small);
    rectP(g, x, y, w, FY - y); paint(g, '#F8DFA6', LW.small);
    softFill(g, 12, 'rgba(255,255,255,0.4)', () => polyP(g, [x + 30, y, x + 90, y, x + 140, FY, x + 40, FY]));
    // a patterned curtain hanging in the doorway, slightly parted
    const cur = (cx, cw, flip) => {
      const path = () => { g.beginPath(); g.moveTo(cx, y - 4); g.lineTo(cx + cw, y - 4); g.quadraticCurveTo(cx + cw + (flip ? 8 : -20), (y + FY) / 2, cx + cw + (flip ? 4 : -34), FY - 30); g.lineTo(cx + (flip ? 30 : 0), FY - 30); g.quadraticCurveTo(cx + (flip ? 14 : 0), (y + FY) / 2, cx, y - 4); g.closePath(); };
      shape(g, path, '#3A8594', LW.small, '#2F7280', () => { g.beginPath(); for (const fx of [cx + cw * 0.25, cx + cw * 0.65]) g.rect(fx, y - 10, cw * 0.14, FY); });
      clipDo(g, path, () => { g.fillStyle = '#F4BF54'; for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) { ellP(g, cx + cw * (0.2 + c * 0.32) + (r % 2) * 14, y + 30 + r * 66, 9, 9); g.fill(); } });
      path(); paint(g, null, LW.small);
    };
    cur(x + 4, w * 0.52, false); cur(x + w * 0.5, w * 0.48, true);
    shape(g, () => rrP(g, x - 24, y - 16, w + 48, 12, 6), P.rod, LW.detail);
  }
  function diningTable(g, P, o, noShadow) {
    if (!noShadow) floorShadow(g, 960, 932, 520, 20, P.floorSh, 7);
    for (const lx of [500, 1420]) shape(g, () => rectP(g, lx - 13, 700, 26, 226), P.wood, LW.small, P.woodSh, () => rectP(g, lx + 2, 700, 11, 226));
    shape(g, () => polyP(g, [488, 572, 1432, 572, 1452, 612, 468, 612]), P.cloth, LW.big, P.clothSh, () => polyP(g, [468, 600, 1452, 600, 1452, 612, 468, 612]));
    // the cloth hangs over the front edge with a lace hem
    shape(g, () => { g.beginPath(); g.moveTo(468, 612); g.lineTo(1452, 612); g.lineTo(1456, 690); const n = 22; for (let i = n - 1; i >= 0; i--) { const x = 464 + (i + 0.5) * 992 / n; g.arc(x, 690, 992 / n / 2, 0, Math.PI, false); } g.closePath(); }, P.cloth, LW.big, P.clothSh,
      () => { g.beginPath(); g.rect(460, 612, 1000, 16); });
    g.fillStyle = P.clothSh; for (let i = 0; i < 22; i++) { ellP(g, 464 + (i + 0.5) * 992 / 22, 694, 5, 5); g.fill(); }
    if (o.food !== false) {
      // a food flask (cooler), a bowl of stew, a plate stack, a water jug and cups
      shape(g, () => rrP(g, 700, 512, 130, 82, 18), '#E37F78', LW.small, '#C9665F', () => rectP(g, 780, 500, 60, 110));
      shape(g, () => { g.beginPath(); g.ellipse(765, 512, 66, 14, 0, 0, TAU); }, '#F4BF54', LW.small);
      shape(g, () => rrP(g, 748, 486, 34, 20, 6), '#F4BF54', LW.detail);
      shape(g, () => { g.beginPath(); g.moveTo(880, 556); g.lineTo(1040, 556); g.quadraticCurveTo(1030, 596, 960, 598); g.quadraticCurveTo(890, 596, 880, 556); g.closePath(); }, '#FBF6EF', LW.small, '#E9E0D2', () => rectP(g, 980, 550, 70, 50));
      shape(g, () => { g.beginPath(); g.ellipse(960, 556, 80, 12, 0, 0, TAU); }, '#C9443D', LW.detail);
      for (let i = 0; i < 4; i++) shape(g, () => { g.beginPath(); g.ellipse(1120, 590 - i * 9, 60, 11, 0, 0, TAU); }, '#FFFFFF', LW.detail);
      shape(g, () => { g.beginPath(); g.moveTo(1222, 594); g.lineTo(1276, 594); g.lineTo(1284, 520); g.lineTo(1214, 520); g.closePath(); }, 'rgba(220,240,246,0.95)', LW.small);
      rectP(g, 1219, 548, 61, 44); g.fillStyle = 'rgba(123,175,225,0.55)'; g.fill();
      g.beginPath(); g.moveTo(1282, 532); g.quadraticCurveTo(1310, 540, 1282, 576); g.lineWidth = LW.small; g.strokeStyle = INK; g.stroke();
      for (const cx of [580, 1350]) shape(g, () => { g.beginPath(); g.moveTo(cx - 20, 596); g.lineTo(cx + 20, 596); g.lineTo(cx + 24, 556); g.lineTo(cx - 24, 556); g.closePath(); }, 'rgba(220,240,246,0.95)', LW.small);
    }
  }
  function homeDining(g, o, tod) {
    const P = HM, FY = P.FY, T = HOME_TOD[tod];
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 960, vpy: 280, step: 200, h0: 36 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    rectP(g, -10, FY - 18, W + 20, 18); paint(g, P.woodLt, LW.detail);
    homeWindow(g, 795, 160, 330, 290, T.sky, P);
    clockFaceRim(g, 1430, 190, 58, '#C98A3E', mix(P.wall, P.wallSh, 0.9));
    calendar(g, 1440, 320, 150, 210);
    photo(g, 150, 150, 170, 140, 'elders', { frame: '#C98A3E', bg: '#E7C9A0' });
    photo(g, 470, 220, 150, 120, 'couple', { frame: '#9C6A48', bg: '#A9CFE0' });
    kitchenDoorway(g, 1690, 190, 200, P);
    // the pendant lamp over the table
    line(g, 960, -10, 960, 70, 3);
    shape(g, () => polyP(g, [930, 70, 990, 70, 1030, 118, 890, 118]), '#F4BF54', LW.small, '#E0A43E', () => polyP(g, [972, 70, 990, 70, 1030, 118, 990, 118]));
    wallBand(g, P.wall, P.wallSh, [0, 0, W, FY], [-20, 140, 600, 40, 1300, 40, W + 20, 140]);
    if (tod === 'day') { softFill(g, 16, 'rgba(255,246,220,0.35)', () => polyP(g, [790, FY + 4, 1130, FY + 4, 1300, H, 640, H]), 'screen'); }
    line(g, 0, FY, W, FY, LW.arch);
    glassCabinet(g, 60, 340, 320, 548, P);
    for (const cx of [640, 960, 1280]) chair(g, cx, 880, 0.92, 'back', 1, P.wood, P.woodSh);
    chair(g, 368, 905, 0.95, 'side', 1, P.wood, P.woodSh, '#E9A73F');
    chair(g, 1552, 905, 0.95, 'side', -1, P.wood, P.woodSh, '#E9A73F');
    diningTable(g, P, o);
    homeDiningLight(g, o, tod);
  }
  function homeDiningLight(g, o, tod) {
    if (tod === 'day') return;
    const T = HOME_TOD[tod];
    if (tod === 'night') grade(g, 960, 130, 60, 1500, NIGHT); else grade(g, 960, 130, 80, 1500, EVE);
    homeWindowGlass(g, 795, 160, 330, 290, 20, 18, T.sky, tod === 'night' ? '#3B3437' : '#5A504C');
    polyP(g, [890, 118, 1030, 118, 1020, 126, 900, 126]); paint(g, '#FFF4D0', LW.detail);
    softFill(g, 40, 'rgba(255,230,170,0.4)', () => polyP(g, [890, 120, 1030, 120, 1460, 620, 460, 620]), 'screen');
  }
  function homeDiningAnchors() {
    return {
      seat1: { x: 640, y: 691, s: 0.92 }, seat2: { x: 960, y: 691, s: 0.92 }, seat3: { x: 1280, y: 691, s: 0.92 },
      seatL: { x: 368, y: 710, s: 0.95, facing: 1 }, seatR: { x: 1552, y: 710, s: 0.95, facing: -1 },
      table: { x: 960, y: 590, s: 1 }, standL: { x: 220, y: 985, s: 1.02 }, standR: { x: 1720, y: 985, s: 1.02 }, doorway: { x: 1790, y: 905, s: 0.9 },
      clock: { x: 1430, y: 190, s: 1, r: 58 }, window: { x: 960, y: 305, s: 1 }, calendar: { x: 1515, y: 425, s: 1 },
      left: { x: 330, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 }, right: { x: 1560, y: 990, s: 1.02 },
    };
  }
  function homeKey(o, tod) { const v = o.view === 'dining' ? 'dining' : 'lounge'; return 'home|' + v + '|' + tod + '|' + (o.tv ? 1 : 0) + (o.lamp == null ? 'a' : o.lamp ? 1 : 0) + (o.doorOpen ? 1 : 0) + (o.table === false ? 0 : 1) + (o.food === false ? 0 : 1); }
  SETS.home = function (g, o) {
    o = o || {};
    const tod = HOME_TOD[o.tod] ? o.tod : 'day', dining = o.view === 'dining', xf = camXf(o.cam);
    let F = null;
    const draw = (t) => (lg) => { if (dining) homeDining(lg, o, t); else F = homeLounge(lg, o, t); };
    blit(g, xf, layer(homeKey(o, tod), devRes(g, xf), draw(tod)));
    if (o.todTo && HOME_TOD[o.todTo] && o.todK > 0) blit(g, xf, layer(homeKey(o, o.todTo), devRes(g, xf), draw(o.todTo)), Math.min(1, o.todK));
    const t = o.t || 0, todNow = o.todTo && o.todK >= 0.5 ? o.todTo : tod;
    live(g, xf, (g2) => {
      if (dining) { clockHands(g2, 1430, 190, 58, o.clock != null ? o.clock : 19); return; }
      clockHands(g2, 935, 116, 52, o.clock != null ? o.clock : (todNow === 'night' ? 0.1 : 17.2));
      const fanP = todNow === 'night' ? Object.assign({}, HM, { blade: '#6C7FA8', bladeSh: '#5A6B92', fanBody: '#B9B4C8' }) : todNow === 'evening' ? Object.assign({}, HM, { blade: '#7A9FD0', bladeSh: '#6688BC', fanBody: '#EAD9D0' }) : HM;
      fanFace(g2, { x: 532, y: 902 - 500 * 0.92 - 8 * 0.92, r: 92 * 0.92 }, o.fan === false ? 0.4 : t * TAU * 1.6, fanP);
      if (o.tv) { const r = rng(1 + Math.floor(t * 2.5)); r(); tvGlass(g2, 1318, 530, 244, 136, true, 0.5 + 0.5 * Math.sin(t * 9) * r()); }
    });
    const T = HOME_TOD[todNow];
    return result(xf, dining ? homeDiningAnchors() : homeLoungeAnchors(o), 990, HM.FY, { tint: o.tv && todNow === 'night' ? '#A3ABCF' : T.tint });
  };
  SETS.homeFront = function (g, o) {
    o = o || {};
    const tod = HOME_TOD[o.tod] ? o.tod : 'day', dining = o.view === 'dining', xf = camXf(o.cam);
    const doorPart = !dining && !!o.doorOpen, tablePart = dining || o.table !== false;
    const piece = (t) => (lg) => {
      if (tablePart) {
        if (dining) diningTable(lg, HM, o, true); else centreTable(lg, HM, true);
        if (t !== 'day') maskedPass(lg, (g2) => dining ? homeDiningLight(g2, o, t) : homeLoungeLight(g2, o, t));
      }
      // the open front door: the side wall around the opening and its frame, so a figure in the doorway stands inside it
      if (doorPart) clipDo(lg, () => { const i = hmDoorQuads().inner; polyP(lg, [HM.CX, 0, W, 0, W, hmSideFloor(W) + 2, HM.CX, hmSideFloor(HM.CX) + 2]); lg.moveTo(i[0], i[1]); lg.lineTo(i[6], i[7] + 60); lg.lineTo(i[4], i[5] + 60); lg.lineTo(i[2], i[3]); lg.closePath(); }, () => homeLounge(lg, Object.assign({}, o, { table: false }), t), true);
    };
    if (tablePart || doorPart) {
      const bb = dining ? { x: 450, y: 470, w: 1020, h: 470 } : doorPart ? { x: 740, y: 0, w: 1180, h: 990 } : { x: 740, y: 820, w: 390, h: 170 };
      const key = (t) => 'homeFront|' + homeKey(o, t) + (doorPart ? 'd' : '');
      blit(g, xf, layer(key(tod), devRes(g, xf), piece(tod)), null, bb);
      if (o.todTo && HOME_TOD[o.todTo] && o.todK > 0) blit(g, xf, layer(key(o.todTo), devRes(g, xf), piece(o.todTo)), Math.min(1, o.todK), bb);
    }
    return result(xf, dining ? homeDiningAnchors() : homeLoungeAnchors(o), 990, HM.FY);
  };

  // ================================================================ KITCHEN (a homely Nigerian kitchen corner; mumKitchen above is the fitted one)
  // SETS.kitchen(g, o): o.sky ('day' default | morning | sunset | evening | night), o.steam (false: no steam), o.t.
  // Anchors: cook (standing at the cooker), pot (the pot on the burner), counter, sink (standing at the sink), freezer (its lid),
  // mortar, window, left, center, right. SETS.kitchenFront draws nothing (it returns the anchors).
  const KT = { FY: 840, wall: '#F7DCA4', wallSh: '#EAC287', tile: '#FFF7E6', tileLine: '#E6D2AE', floor: '#D9915F', floorAlt: '#D0885A', floorLine: '#B8774A', floorSh: '#A86A43',
    top: '#E8DCC8', topSh: '#D3C4AA', cab: '#B0703F', cabSh: '#965E35', freezer: '#F4F1EA', freezerSh: '#DCD6CA', shelf: '#9C6A48', shelfSh: '#86593C', steel: '#C9CED3', steelSh: '#A9B0B8' };
  function enamelPot(g, cx, by, w, h, col, lid) {
    const sh = dark(col, 0.85);
    for (const sx of [-1, 1]) shape(g, () => rrP(g, cx + sx * (w / 2 + 2) - (sx < 0 ? 22 : 0), by - h * 0.78, 22, 12, 6), col, LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(cx - w / 2, by - h); g.lineTo(cx + w / 2, by - h); g.lineTo(cx + w * 0.46, by - 8); g.quadraticCurveTo(cx + w * 0.45, by, cx + w * 0.38, by); g.lineTo(cx - w * 0.38, by); g.quadraticCurveTo(cx - w * 0.45, by, cx - w * 0.46, by - 8); g.closePath(); }, col, LW.small, sh, () => rectP(g, cx + w * 0.16, by - h - 4, w * 0.4, h + 8));
    shape(g, () => rrP(g, cx - w / 2 - 4, by - h - 6, w + 8, 12, 6), '#FFFFFF', LW.detail);
    if (lid) { shape(g, () => { g.beginPath(); g.ellipse(cx, by - h - 6, w * 0.47, h * 0.24, 0, Math.PI, TAU); g.closePath(); }, col, LW.small, sh, () => rectP(g, cx + w * 0.1, by - h - 40, w * 0.4, 40)); shape(g, () => rrP(g, cx - 14, by - h - h * 0.24 - 18, 28, 14, 6), '#FFFFFF', LW.detail); }
  }
  function steamWisps(g, x, y, s, k) {
    g.save(); g.lineWidth = 6 * s; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const ph = (k + i / 3) % 1, yy = y - ph * 90 * s, a = Math.sin(ph * Math.PI); g.globalAlpha = a * 0.9; g.beginPath(); const xx = x + (i - 1) * 24 * s; g.moveTo(xx, yy); g.bezierCurveTo(xx - 14 * s, yy - 18 * s, xx + 14 * s, yy - 30 * s, xx, yy - 48 * s); g.stroke(); }
    g.restore();
  }
  function kitchenCornerStatic(g, o) {
    const P = KT, FY = P.FY;
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 980, vpy: 300, step: 190, h0: 34 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    // splashback tiles behind the counter
    rectP(g, 470, 420, 1330, 172); paint(g, P.tile, 0);
    g.strokeStyle = P.tileLine; g.lineWidth = 2.5; g.beginPath();
    for (let y = 420; y <= 592; y += 43) { g.moveTo(470, y); g.lineTo(1800, y); } for (let x = 470; x <= 1800; x += 58) { g.moveTo(x, 420); g.lineTo(x, 592); } g.stroke();
    rectP(g, 470, 420, 1330, 172); paint(g, null, LW.detail);
    // louvre window with bars over the sink, a little valance
    louvreWindow(g, 1340, 120, 360, 290, { sky: o.sky || 'day', seed: 71, frame: '#F3E2C4', bars: true });
    shape(g, () => { g.beginPath(); g.moveTo(1324, 104); g.lineTo(1716, 104); g.lineTo(1716, 150); for (let i = 6; i >= 0; i--) g.arc(1324 + (i + 0.5) * 56, 150, 28, 0, Math.PI, false); g.closePath(); }, '#E5534B', LW.small, '#C9443D', () => rectP(g, 1324, 104, 392, 16));
    g.fillStyle = '#FFF4E3'; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { rectP(g, 1334 + i * 56 + j * 28, 122 + j * 14, 14, 14); g.fill(); }
    // shelves with enamel bowls, cups on hooks, jars, a stack of plates, a radio
    for (const sy of [214, 336]) { shape(g, () => rectP(g, 510, sy, 680, 20), P.shelf, LW.small, P.shelfSh, () => rectP(g, 510, sy + 12, 680, 8)); for (const bx of [540, 1160]) shape(g, () => polyP(g, [bx - 8, sy + 20, bx + 8, sy + 20, bx + 8, sy + 60, bx - 8, sy + 44]), P.shelf, LW.detail); }
    [['#E5534B', 120], ['#3A8594', 100], ['#F4BF54', 80]].forEach(([c, w], i) => { const by = 214 - i * 26; shape(g, () => { g.beginPath(); g.moveTo(600 - w / 2, by - 26); g.lineTo(600 + w / 2, by - 26); g.quadraticCurveTo(600 + w * 0.42, by, 600, by); g.quadraticCurveTo(600 - w * 0.42, by, 600 - w / 2, by - 26); g.closePath(); }, c, LW.detail, dark(c, 0.86), () => rectP(g, 610, by - 30, w, 34)); line(g, 600 - w / 2, by - 26, 600 + w / 2, by - 26, 4, '#FFFFFF'); });
    for (let i = 0; i < 4; i++) shape(g, () => rrP(g, 720 + i * 46, 166, 34, 48, 6), ['#FBF6EF', '#F4BF54', '#E5534B', '#FBF6EF'][i], LW.detail, null, null);
    for (let i = 0; i < 4; i++) shape(g, () => rrP(g, 718 + i * 46, 160, 38, 12, 4), '#9C6A48', LW.detail);
    shape(g, () => rrP(g, 940, 132, 150, 82, 14), '#3A8594', LW.small, '#2F7280', () => rectP(g, 1040, 128, 60, 90));
    ellP(g, 978, 173, 24, 24); paint(g, '#2E3038', LW.detail); for (let i = 0; i < 3; i++) line(g, 1018, 158 + i * 14, 1070, 158 + i * 14, 3, '#BFE3E0');
    line(g, 1060, 132, 1086, 96, 3); ellP(g, 1087, 94, 4, 4); paint(g, INK, 0);
    for (let i = 0; i < 5; i++) shape(g, () => { g.beginPath(); g.ellipse(640, 336 - i * 9, 66, 10, 0, 0, TAU); }, '#FFFFFF', LW.detail);
    for (let i = 0; i < 5; i++) { const jx = 770 + i * 70; shape(g, () => rrP(g, jx, 270, 46, 66, 8), 'rgba(236,246,248,0.95)', LW.detail); rectP(g, jx + 4, 296, 38, 36); paint(g, ['#E5534B', '#F4BF54', '#9C6A48', '#77CC81', '#E98A3C'][i], 0); shape(g, () => rrP(g, jx - 2, 262, 50, 12, 4), '#E5534B', LW.detail); }
    for (const [hx, c] of [[1070, '#FFFFFF'], [1120, '#7BAFE1']]) { line(g, hx, 356, hx, 372, 3); shape(g, () => rrP(g, hx - 18, 372, 36, 40, 6), c, LW.detail); g.beginPath(); g.arc(hx + 20, 390, 10, -1.3, 1.3); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    wallBand(g, P.wall, P.wallSh, [0, 0, W, FY], [-20, 110, 600, 30, 1300, 30, W + 20, 120]);
    clipDo(g, () => rectP(g, 0, 0, W, FY), () => softFill(g, 12, 'rgba(255,248,226,0.35)', () => polyP(g, [1350, 420, 1690, 420, 1500, FY, 1060, FY]), 'screen'));
    line(g, 0, FY, W, FY, LW.arch);
    // chest freezer with things on top
    floorShadow(g, 250, 908, 220, 14, P.floorSh, 5);
    shape(g, () => rrP(g, 60, 626, 380, 274, 14), P.freezer, LW.big, P.freezerSh, () => rectP(g, 380, 620, 70, 290));
    line(g, 64, 662, 436, 662, LW.small);
    shape(g, () => rrP(g, 190, 670, 120, 16, 8), '#C9CED3', LW.detail);
    shape(g, () => rrP(g, 52, 600, 396, 30, 10), P.freezer, LW.big, P.freezerSh, () => rectP(g, 52, 618, 396, 12));
    ellP(g, 408, 640, 6, 6); paint(g, '#77CC81', 1.5);
    shape(g, () => { g.beginPath(); g.moveTo(100, 600); g.lineTo(250, 600); g.lineTo(236, 548); g.lineTo(114, 548); g.closePath(); }, '#C98A55', LW.small, '#A8703F', () => rectP(g, 200, 540, 60, 70));
    g.strokeStyle = INK; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(108 + i * 34, 552); g.lineTo(104 + i * 36, 598); g.stroke(); }
    for (const [tx, ty, tc] of [[138, 540, '#E5534B'], [172, 532, '#E5534B'], [206, 542, '#E98A3C'], [156, 516, '#77CC81']]) { ellP(g, tx, ty, 20, 18); paint(g, tc, LW.detail); }
    shape(g, () => rrP(g, 300, 470, 80, 130, 18), '#E5534B', LW.small, '#C9443D', () => rectP(g, 350, 460, 40, 150));
    shape(g, () => rrP(g, 306, 458, 68, 22, 8), '#FFFFFF', LW.detail);
    // counter: cabinets, an open bay with the gas cylinder, the worktop
    shape(g, () => rectP(g, 470, 618, 1330, 214), P.cab, LW.big, P.cabSh, () => rectP(g, 470, 618, 1330, 20));
    shape(g, () => rectP(g, 500, 650, 230, 170), '#6E4A3A', LW.small);
    for (let x = 760; x < 1800; x += 208) { shape(g, () => rectP(g, x, 650, 190, 170), P.cab, LW.small, P.cabSh, () => rectP(g, x, 650, 190, 12)); ellP(g, x + (x % 416 < 208 ? 170 : 20), 700, 6, 6); paint(g, '#E9B04A', LW.detail); }
    shape(g, () => rectP(g, 470, 828, 1330, 14), '#6E4A3A', LW.detail);
    // gas cylinder in the bay, hose up to the cooker
    shape(g, () => rrP(g, 548, 690, 128, 132, 34), '#3A8594', LW.small, '#2F7280', () => rectP(g, 630, 680, 60, 150));
    shape(g, () => rrP(g, 590, 668, 44, 26, 6), '#C9CED3', LW.detail);
    rectP(g, 552, 740, 120, 18); paint(g, '#F4BF54', LW.detail);
    g.beginPath(); g.moveTo(612, 668); g.bezierCurveTo(600, 630, 690, 640, 700, 600); g.lineWidth = 7 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#E98A3C'; g.stroke();
    shape(g, () => rrP(g, 456, 586, 1358, 36, 6), P.top, LW.big, P.topSh, () => rectP(g, 456, 606, 1358, 16));
    // sink under the window, with a tap
    shape(g, () => polyP(g, [1390, 592, 1650, 592, 1640, 604, 1400, 604]), '#9AA3AA', LW.detail);
    g.beginPath(); g.moveTo(1520, 590); g.lineTo(1520, 530); g.quadraticCurveTo(1520, 504, 1546, 504); g.quadraticCurveTo(1570, 504, 1572, 528); g.lineWidth = 9 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = P.steel; g.stroke();
    shape(g, () => rrP(g, 1496, 556, 20, 12, 4), P.steel, LW.detail); shape(g, () => rrP(g, 1524, 556, 20, 12, 4), P.steel, LW.detail);
    // the cooker: a tabletop two-burner on the worktop, a pot of soup steaming, a frying pan
    shape(g, () => rrP(g, 520, 540, 340, 50, 8), P.steel, LW.big, P.steelSh, () => rectP(g, 520, 568, 340, 22));
    for (const kx of [560, 600, 780, 820]) { ellP(g, kx, 576, 9, 9); paint(g, '#2E3038', LW.detail); }
    for (const bx of [620, 770]) { g.beginPath(); g.ellipse(bx, 540, 56, 8, 0, 0, TAU); paint(g, '#2E3038', LW.detail); }
    enamelPot(g, 624, 536, 160, 112, '#E5534B', true);
    shape(g, () => { g.beginPath(); g.ellipse(776, 528, 64, 12, 0, 0, TAU); }, '#3A3C42', LW.small);
    shape(g, () => rrP(g, 834, 520, 90, 12, 6), '#3A3C42', LW.small);
    // chopping board with plantain and a knife, a bowl of tomatoes and peppers, a kettle
    shape(g, () => rrP(g, 930, 568, 230, 22, 8), '#D9A86A', LW.small, '#C08E52', () => rectP(g, 930, 580, 230, 10));
    for (const [px, py, a] of [[990, 556, -0.08], [1080, 552, 0.06]]) { g.save(); g.translate(px, py); g.rotate(a); g.beginPath(); g.moveTo(-58, 6); g.quadraticCurveTo(0, -22, 58, 2); g.quadraticCurveTo(0, -4, -58, 14); g.closePath(); paint(g, '#F4BF54', LW.detail); g.restore(); }
    shape(g, () => polyP(g, [1120, 560, 1190, 548, 1194, 556, 1124, 568]), '#D8DDE2', LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(1190, 568); g.lineTo(1330, 568); g.quadraticCurveTo(1320, 590, 1290, 590); g.lineTo(1230, 590); g.quadraticCurveTo(1200, 590, 1190, 568); g.closePath(); }, '#7BAFE1', LW.small, '#6497C9', () => rectP(g, 1270, 560, 70, 34));
    for (const [tx, ty, tc] of [[1222, 552, '#E5534B'], [1256, 546, '#E5534B'], [1292, 552, '#E98A3C'], [1240, 528, '#C9443D'], [1276, 530, '#77CC81']]) { ellP(g, tx, ty, 18, 16); paint(g, tc, LW.detail); }
    // mortar and pestle on the floor, a water drum at the right
    floorShadow(g, 1236, 932, 70, 10, P.floorSh, 4);
    shape(g, () => { g.beginPath(); g.moveTo(1180, 790); g.lineTo(1292, 790); g.quadraticCurveTo(1262, 860, 1276, 930); g.lineTo(1196, 930); g.quadraticCurveTo(1210, 860, 1180, 790); g.closePath(); }, '#B0703F', LW.small, '#965E35', () => rectP(g, 1240, 780, 60, 160));
    shape(g, () => { g.beginPath(); g.ellipse(1236, 790, 56, 10, 0, 0, TAU); }, '#7A4B32', LW.detail);
    g.save(); g.translate(1262, 776); g.rotate(0.32); shape(g, () => rrP(g, -9, -220, 18, 240, 9), '#C98A55', LW.small, '#A8703F', () => rectP(g, 1, -230, 10, 260)); g.restore();
    floorShadow(g, 1860, 936, 90, 12, P.floorSh, 4);
    shape(g, () => rrP(g, 1790, 700, 150, 232, 22), '#3E7FB8', LW.big, '#336CA0', () => rectP(g, 1890, 690, 60, 250));
    for (const ry of [760, 860]) line(g, 1792, ry, 1938, ry, LW.small);
    shape(g, () => rrP(g, 1782, 684, 166, 26, 10), '#3E7FB8', LW.small, '#336CA0', () => rectP(g, 1782, 700, 166, 10));
    // the steam is drawn live
  }
  function kitchenCornerAnchors() {
    return { cook: { x: 700, y: 975, s: 1 }, pot: { x: 624, y: 410, s: 1 }, counter: { x: 1040, y: 588, s: 1 }, sink: { x: 1520, y: 975, s: 1 }, freezer: { x: 250, y: 600, s: 1 },
      mortar: { x: 1236, y: 930, s: 1 }, window: { x: 1520, y: 265, s: 1 }, left: { x: 300, y: 985, s: 1.02 }, center: { x: 960, y: 985, s: 1.02 }, right: { x: 1560, y: 985, s: 1.02 } };
  }
  SETS.kitchen = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('kitchenCorner|' + (o.sky || 'day'), devRes(g, xf), (lg) => kitchenCornerStatic(lg, o)));
    if (o.steam !== false) live(g, xf, (g2) => steamWisps(g2, 624, 380, 1, ((o.t || 0) * 0.45) % 1));
    return result(xf, kitchenCornerAnchors(), 985, KT.FY);
  };
  SETS.kitchenFront = function (g, o) { o = o || {}; return result(camXf(o.cam), kitchenCornerAnchors(), 985, KT.FY); };

  // ================================================================ SHOP (the corner kiosk for the salt errand)
  // SETS.shop(g, o): o.sky ('day' default | morning | sunset). Anchors: customer (standing at the counter), seller (seated behind the
  // counter: the seat point; give the figure sellerFloor.y as its floor so the feet stay behind the panel), sellerFloor, counter (counter top centre), coins (the coin tray), left, center, right.
  // SETS.shopFront: the counter ledge, its jars and bread, and the front panel (draw it after the seller).
  const SP = { sky: '#FCE9A7', wall: '#EDB872', wallSh: '#DDA05C', ground: '#EBCB92', groundSh: '#D9B47A', kiosk: '#3A8594', kioskSh: '#2F7280', trim: '#F4BF54', trimSh: '#DCA640',
    inside: '#7A4E36', insideSh: '#68402C', shelf: '#C98A55', shelfSh: '#A8703F', zinc: '#B9C3CC', zincSh: '#9AA6B2' };
  function goods(g, x0, x1, y, h, seed) {
    const r = rng(seed), cols = ['#E5534B', '#F4BF54', '#7BAFE1', '#77CC81', '#E98A3C', '#FBF6EF', '#3A8594', '#B07BD0'];
    let x = x0 + 6;
    while (x < x1 - 30) {
      const k = r(), c = cols[Math.floor(r() * cols.length)];
      if (k < 0.4) { // a box with a blank label
        const w = 46 + r() * 26, bh = h * (0.7 + r() * 0.28); if (x + w > x1 - 4) break;
        shape(g, () => rectP(g, x, y - bh, w, bh), c, LW.detail, dark(c, 0.85), () => rectP(g, x + w * 0.72, y - bh, w * 0.28, bh));
        rrP(g, x + 7, y - bh * 0.66, w * 0.56, bh * 0.3, 4); paint(g, '#FFFFFF', 1.4); x += w + 6;
      } else if (k < 0.72) { // tins
        for (let i = 0; i < 2 && x < x1 - 40; i++) { const w = 34, bh = h * 0.52; shape(g, () => rrP(g, x, y - bh, w, bh, 4), '#D8DDE2', LW.detail, '#B9C0C8', () => rectP(g, x + 24, y - bh, 10, bh)); rectP(g, x, y - bh * 0.7, w, bh * 0.4); paint(g, c, 1.4); x += w + 4; } x += 6;
      } else { // bottles
        for (let i = 0; i < 2 && x < x1 - 30; i++) { const w = 24, bh = h * 0.82; shape(g, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - bh * 0.6); g.quadraticCurveTo(x + 2, y - bh * 0.72, x + 8, y - bh * 0.78); g.lineTo(x + 8, y - bh); g.lineTo(x + 16, y - bh); g.lineTo(x + 16, y - bh * 0.78); g.quadraticCurveTo(x + 22, y - bh * 0.72, x + w, y - bh * 0.6); g.lineTo(x + w, y); g.closePath(); }, c === '#FBF6EF' ? '#9C5A3C' : c, LW.detail); rectP(g, x + 2, y - bh * 0.45, w - 4, bh * 0.18); paint(g, '#FFFFFF', 1.2); x += w + 5; } x += 6;
      }
    }
  }
  function sachetStrip(g, x, y, n, c1, c2) {
    line(g, x, y - 14, x, y + 2, 2);
    for (let i = 0; i < n; i++) { const c = i % 2 ? c2 : c1, yy = y + i * 31; shape(g, () => rectP(g, x - 14, yy, 28, 29), c, 1.6, dark(c, 0.86), () => rectP(g, x - 14, yy + 20, 28, 9)); rectP(g, x - 7, yy + 7, 14, 8); paint(g, '#FFFFFF', 0); }
  }
  function shopCounter(g) {
    const P = SP;
    shape(g, () => rectP(g, 540, 664, 880, 236), P.kiosk, LW.big, P.kioskSh, () => rectP(g, 540, 664, 880, 24));
    for (const px of [580, 1000]) shape(g, () => rectP(g, px, 708, 380, 160), mix(P.kiosk, '#FFFFFF', 0.12), LW.small, P.kioskSh, () => rectP(g, px, 708, 380, 14));
    for (const px of [580, 1000]) { rectP(g, px + 20, 730, 340, 10); paint(g, P.trim, LW.detail); }
    shape(g, () => rrP(g, 520, 636, 920, 32, 6), P.shelf, LW.big, P.shelfSh, () => rectP(g, 520, 654, 920, 14));
    // sweet jars, the coin tray, bread in its bag
    for (const [jx, c] of [[600, '#E5534B'], [690, '#F4BF54'], [780, '#77CC81']]) {
      shape(g, () => rrP(g, jx - 34, 552, 68, 86, 14), 'rgba(236,246,248,0.9)', LW.small);
      const r = rng(jx); for (let i = 0; i < 9; i++) { ellP(g, jx - 20 + r() * 40, 600 + r() * 30, 9, 9); paint(g, i % 3 ? c : '#FFFFFF', 1.2); }
      shape(g, () => rrP(g, jx - 30, 540, 60, 16, 5), '#E5534B', LW.detail);
      polyP(g, [jx + 8, 560, jx + 18, 560, jx + 10, 630, jx, 630]); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill();
    }
    shape(g, () => { g.beginPath(); g.ellipse(900, 632, 54, 10, 0, 0, TAU); }, '#C9CED3', LW.small);
    for (const [bx, by] of [[1220, 636], [1300, 636]]) shape(g, () => rrP(g, bx - 46, by - 64, 92, 64, 24), '#E6A15C', LW.small, '#CE8A47', () => rectP(g, bx - 46, by - 22, 92, 22));
    for (const [bx, by] of [[1220, 636], [1300, 636]]) { rrP(g, bx - 50, by - 68, 100, 70, 26); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fill(); line(g, bx - 30, by - 50, bx + 30, by - 50, 3, 'rgba(255,255,255,0.7)'); }
  }
  function shopStatic(g, o) {
    const P = SP, GY = 760;
    rectP(g, 0, 0, W, GY); paint(g, o.sky === 'sunset' ? '#FDD3A6' : P.sky, 0);
    // a cloud, a compound wall and a house behind, an electric pole and wires
    for (const [cx, cy, s] of [[1500, 90, 1.2], [300, 70, 0.9]]) { g.beginPath(); g.moveTo(cx - 70 * s, cy); g.arc(cx - 40 * s, cy - 8 * s, 26 * s, Math.PI, TAU * 0.9); g.arc(cx + 4 * s, cy - 22 * s, 34 * s, Math.PI * 1.05, TAU * 0.98); g.arc(cx + 46 * s, cy - 6 * s, 22 * s, Math.PI * 1.25, TAU); g.lineTo(cx + 70 * s, cy); g.closePath(); g.fillStyle = '#FFF6DE'; g.fill(); }
    shape(g, () => polyP(g, [1540, 330, 1720, 230, 1960, 330, 1960, 760, 1540, 760]), '#F2C38A', LW.small, '#E1AE74', () => rectP(g, 1540, 330, 70, 440));
    shape(g, () => polyP(g, [1520, 336, 1720, 222, 1960, 336, 1960, 350, 1720, 238, 1520, 350]), '#B5714A', LW.small);
    louvreWindow(g, 1700, 420, 170, 190, { sky: 'day', seed: 3, frame: '#FFF4E3', bars: true, sill: false });
    shape(g, () => rectP(g, -10, 470, W + 20, 290), P.wall, LW.small, P.wallSh, () => rectP(g, -10, 470, W + 20, 30));
    for (let x = -10; x < W; x += 160) line(g, x, 500, x, 760, LW.detail, rgba(INK, 0.35));
    shape(g, () => rectP(g, -10, 456, W + 20, 22), '#F6D3A2', LW.small);
    shape(g, () => rectP(g, 1846, -20, 28, 800), '#C9C2B5', LW.small, '#B0A99C', () => rectP(g, 1862, -20, 12, 800));
    shape(g, () => rectP(g, 1800, 60, 120, 14), '#9C9488', LW.small);
    g.strokeStyle = INK; g.lineWidth = 2.4; for (const [y0, sag] of [[66, 60], [74, 90]]) { g.beginPath(); g.moveTo(1800, y0); g.quadraticCurveTo(900, y0 + sag * 2, -20, y0 + 20); g.stroke(); }
    // a tree at the left
    shape(g, () => { g.beginPath(); g.moveTo(150, 770); g.lineTo(162, 520); g.lineTo(120, 430); g.lineTo(140, 422); g.lineTo(176, 488); g.lineTo(196, 400); g.lineTo(214, 404); g.lineTo(196, 540); g.lineTo(202, 770); g.closePath(); }, C.stTrunk, LW.small, dark(C.stTrunk, 0.85), () => rectP(g, 186, 390, 30, 390));
    const pts = [[170, 170, 90], [80, 250, 80], [270, 240, 86], [60, 360, 74], [300, 350, 76], [180, 300, 120], [170, 410, 70]];
    const blob = () => { g.beginPath(); for (const [x, y, r] of pts) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
    g.lineWidth = LW.small * 2; g.strokeStyle = INK; blob(); g.stroke(); blob(); g.fillStyle = C.stTree; g.fill();
    g.save(); blob(); g.clip(); g.beginPath(); g.ellipse(290, 410, 170, 130, -0.5, 0, TAU); g.fillStyle = C.stTreeSh; g.fill(); g.restore();
    // ground: a sandy street with a few pebbles and a long soft light band
    rectP(g, 0, GY, W, H - GY); paint(g, P.ground, 0);
    line(g, 0, GY, W, GY, LW.small);
    softFill(g, 20, 'rgba(255,248,214,0.35)', () => polyP(g, [0, 900, 1920, 820, 1920, 900, 0, 1000]));
    const r = rng(83); g.fillStyle = P.groundSh; for (let i = 0; i < 40; i++) { ellP(g, r() * W, GY + 30 + r() * 300, 4 + r() * 6, 2 + r() * 3); g.fill(); }
    // the kiosk: zinc roof, awning, the open front with stocked shelves, sachet strips
    floorShadow(g, 980, 906, 560, 22, P.groundSh, 8);
    shape(g, () => rectP(g, 520, 240, 920, 664), P.kiosk, LW.big, P.kioskSh, () => rectP(g, 1380, 240, 60, 664));
    shape(g, () => rectP(g, 560, 300, 840, 340), P.inside, LW.small, P.insideSh, () => rectP(g, 560, 300, 840, 40));
    for (const [sy, h] of [[400, 80], [500, 80], [600, 80]]) { goods(g, 566, 1394, sy, h, sy); shape(g, () => rectP(g, 560, sy, 840, 14), P.shelf, LW.small, P.shelfSh, () => rectP(g, 560, sy + 8, 840, 6)); }
    for (const [sx, n, a, b] of [[596, 4, '#F4BF54', '#E5534B'], [636, 3, '#7BAFE1', '#FBF6EF'], [1324, 3, '#77CC81', '#F4BF54'], [1364, 4, '#E5534B', '#FBF6EF']]) sachetStrip(g, sx, 324, n, a, b);
    shape(g, () => polyP(g, [470, 244, 1490, 244, 1470, 196, 490, 196]), P.zinc, LW.big, P.zincSh, () => polyP(g, [470, 230, 1490, 230, 1490, 244, 470, 244]));
    g.strokeStyle = P.zincSh; g.lineWidth = 3; g.beginPath(); for (let x = 520; x < 1460; x += 34) { g.moveTo(x, 198); g.lineTo(x - 6, 242); } g.stroke();
    shape(g, () => { g.beginPath(); g.moveTo(500, 244); g.lineTo(1460, 244); g.lineTo(1476, 300); for (let i = 15; i >= 0; i--) g.arc(484 + (i + 0.5) * 62, 300, 31, 0, Math.PI, false); g.closePath(); }, '#FFF4E3', LW.small);
    clipDo(g, () => { g.beginPath(); g.moveTo(500, 244); g.lineTo(1460, 244); g.lineTo(1476, 300); for (let i = 15; i >= 0; i--) g.arc(484 + (i + 0.5) * 62, 300, 31, 0, Math.PI, false); g.closePath(); }, () => {
      g.fillStyle = '#E5534B'; for (let i = 0; i < 16; i += 2) { polyP(g, [500 + i * 60, 244, 560 + i * 60, 244, 578 + i * 62, 340, 484 + i * 62, 340]); g.fill(); }
      rectP(g, 480, 244, 1010, 14); g.fillStyle = 'rgba(120,40,30,0.25)'; g.fill();
    });
    g.beginPath(); g.moveTo(500, 244); g.lineTo(1460, 244); g.lineTo(1476, 300); for (let i = 15; i >= 0; i--) g.arc(484 + (i + 0.5) * 62, 300, 31, 0, Math.PI, false); g.closePath(); paint(g, null, LW.small);
    // crates of bottles at the right, a wooden bench at the left
    for (const [cx, cy] of [[1560, 904], [1560, 820]]) {
      shape(g, () => rectP(g, cx - 90, cy - 84, 180, 84), '#F4BF54', LW.small, '#DCA640', () => rectP(g, cx + 50, cy - 84, 40, 84));
      for (let i = 0; i < 4; i++) { rectP(g, cx - 76 + i * 40, cy - 64, 30, 18); paint(g, '#DCA640', LW.detail); }
      if (cy === 820) for (let i = 0; i < 5; i++) { ellP(g, cx - 72 + i * 36, cy - 92, 13, 7); paint(g, ['#E5534B', '#77CC81', '#E5534B', '#7BAFE1', '#E5534B'][i], 1.6); }
    }
    floorShadow(g, 360, 908, 150, 10, P.groundSh, 4);
    for (const lx of [260, 460]) shape(g, () => rectP(g, lx - 8, 820, 16, 86), '#9C6A48', LW.small);
    shape(g, () => rrP(g, 230, 806, 260, 22, 6), '#B0703F', LW.small, '#965E35', () => rectP(g, 230, 818, 260, 10));
    shopCounter(g);
  }
  function shopAnchors() {
    return { customer: { x: 800, y: 985, s: 1 }, seller: { x: 1110, y: 800, s: 0.92 }, sellerFloor: { x: 1110, y: 890, s: 0.92 }, counter: { x: 980, y: 636, s: 1 }, coins: { x: 900, y: 630, s: 1 },
      bench: { x: 360, y: 806, s: 0.95 }, left: { x: 340, y: 985, s: 1.02 }, center: { x: 960, y: 985, s: 1.02 }, right: { x: 1600, y: 985, s: 1.02 } };
  }
  SETS.shop = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('shop|' + (o.sky || 'day'), devRes(g, xf), (lg) => shopStatic(lg, o)));
    return result(xf, shopAnchors(), 985, 760);
  };
  SETS.shopFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('shopFront', devRes(g, xf), (lg) => shopCounter(lg)), null, { x: 510, y: 530, w: 940, h: 380 });
    return result(xf, shopAnchors(), 985, 760);
  };

  // ================================================================ SCHOOL (a classroom, or the results noticeboard)
  // SETS.school(g, o): o.view 'class' (default: the blackboard with chalk marks and no legible writing, louvre windows, the teacher's
  // table, two wooden desks in profile facing the board) | 'board' (the corridor noticeboard of results sheets; o.highlight = index of
  // the sheet to light, 0-7, o.highlightK 0..1) | 'stage' (a graduation stage; o.banner = banner text, blank by default; the board widens
  // to fit it, up to the curtains, before the text shrinks, never under 44 px). o.sky, o.clock.
  // Anchors (stage): stage, stageL, stageR (on the stage, s 0.6), lectern (standing behind it), steps (foot of the centre steps),
  // stepsTop, diplomas, banner, audience1-3 (front-row seats, seen from behind, s 0.8), aisle. schoolFront (stage): the front row of
  // chairs and the lectern.
  // Anchors (class): teacher (standing at the board), board, desk1, desk2 (desk seats, sitters face left), table (teacher's table top),
  // left, center, right. Anchors (board): board, sheet0..sheet7 (sheet centres), left, center, right.
  // SETS.schoolFront: class: the near desk (desk2) over its sitter.
  const SC = { FY: 840, wall: '#FBE7C0', wallSh: '#EFCFA0', lower: '#8FC2B0', lowerSh: '#7DAF9D', board: '#2F5E57', boardSh: '#294F4A', frame: '#B0703F', frameSh: '#965E35',
    floor: '#D9B08A', floorAlt: '#D3A881', floorLine: '#BF9269', floorSh: '#AE7F58', desk: '#C98A55', deskSh: '#A8703F', cork: '#D79F6E', corkFrame: '#B0703F' };
  function schoolDesk(g, x0, fy, s, noShadow) {
    // a two-seater wooden desk in profile, the sitter facing left: slanted top on the left, bench on the right, a back rest
    const P = SC, top = fy - 350 * s;
    if (!noShadow) floorShadow(g, x0 + 220 * s, fy + 4, 250 * s, 14 * s, P.floorSh, 5);
    for (const lx of [x0 + 24 * s, x0 + 204 * s, x0 + 270 * s, x0 + 420 * s]) shape(g, () => rectP(g, lx - 9 * s, lx > x0 + 250 * s ? fy - 205 * s : top, 18 * s, lx > x0 + 250 * s ? 205 * s : fy - top), P.desk, LW.small, P.deskSh, () => rectP(g, lx + 2 * s, top, 7 * s, fy));
    shape(g, () => rectP(g, x0 + 16 * s, fy - 54 * s, 412 * s, 16 * s), P.desk, LW.small, P.deskSh, () => rectP(g, x0 + 16 * s, fy - 46 * s, 412 * s, 8 * s));
    shape(g, () => rectP(g, x0 + 438 * s - 9 * s, fy - 470 * s, 18 * s, 470 * s), P.desk, LW.small, P.deskSh, () => rectP(g, x0 + 438 * s, fy - 480 * s, 9 * s, 480 * s));
    shape(g, () => rrP(g, x0 + 412 * s, fy - 470 * s, 40 * s, 150 * s, 6 * s), P.desk, LW.small, P.deskSh, () => rectP(g, x0 + 434 * s, fy - 480 * s, 20 * s, 170 * s));
    shape(g, () => rectP(g, x0 + 20 * s, top + 16 * s, 190 * s, 74 * s), P.deskSh, LW.small);
    for (let i = 0; i < 3; i++) shape(g, () => rectP(g, x0 + 34 * s + i * 30 * s, top + 40 * s, 24 * s, 50 * s), ['#7BAFE1', '#E5534B', '#F4BF54'][i], LW.detail);
    shape(g, () => polyP(g, [x0 + 4 * s, top + 6 * s, x0 + 230 * s, top - 18 * s, x0 + 232 * s, top - 2 * s, x0 + 6 * s, top + 22 * s]), P.desk, LW.small, P.deskSh, () => polyP(g, [x0, top + 14 * s, x0 + 236 * s, top - 10 * s, x0 + 236 * s, top, x0, top + 26 * s]));
    shape(g, () => rrP(g, x0 + 250 * s, fy - 214 * s, 196 * s, 20 * s, 5 * s), P.desk, LW.small, P.deskSh, () => rectP(g, x0 + 250 * s, fy - 204 * s, 196 * s, 10 * s));
    return { x: x0 + 340 * s, y: fy - 214 * s, s: s * 0.98, facing: -1 };
  }
  const DESK1 = [1210, 900, 0.86], DESK2 = [1420, 1020, 1.06];
  function chalkMarks(g, x, y, w, h) {
    g.save(); g.strokeStyle = 'rgba(250,250,240,0.85)'; g.lineWidth = 4; g.lineCap = 'round';
    const r = rng(29);
    for (let row = 0; row < 4; row++) {
      let cx = x + 50 + (row === 0 ? 80 : 0); const cy = y + 70 + row * 64, end = x + w * (0.45 + r() * 0.15);
      while (cx < end) { const len = 30 + r() * 70; g.beginPath(); g.moveTo(cx, cy); for (let t = 0; t <= 1.001; t += 0.1) g.lineTo(cx + len * t, cy + Math.sin(t * Math.PI * (3 + r() * 2)) * 9); g.stroke(); cx += len + 22; }
    }
    // geometry on the right: a triangle, a circle, a little arrow, an underline
    g.beginPath(); g.moveTo(x + w * 0.66, y + h * 0.7); g.lineTo(x + w * 0.8, y + h * 0.28); g.lineTo(x + w * 0.92, y + h * 0.7); g.closePath(); g.stroke();
    ellP(g, x + w * 0.79, y + h * 0.56, 34, 34); g.stroke();
    g.beginPath(); g.moveTo(x + 60, y + h * 0.84); g.lineTo(x + w * 0.42, y + h * 0.84); g.stroke();
    g.restore();
  }
  function classStatic(g, o) {
    const P = SC, FY = P.FY;
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 860, vpy: 300, step: 200, h0: 34 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    rectP(g, 0, 580, W, FY - 580); paint(g, P.lower, 0);
    shape(g, () => rectP(g, -10, 572, W + 20, 14), P.frame, LW.small);
    // blackboard with a wooden frame and a chalk tray
    shape(g, () => rectP(g, 190, 140, 1000, 396), P.frame, LW.big, P.frameSh, () => rectP(g, 190, 516, 1000, 20));
    shape(g, () => rectP(g, 212, 160, 956, 356), P.board, LW.small, P.boardSh, () => polyP(g, [212, 160, 1168, 160, 1168, 180, 232, 180, 232, 516, 212, 516]));
    chalkMarks(g, 212, 160, 956, 356);
    softFill(g, 20, 'rgba(255,255,255,0.08)', () => polyP(g, [700, 160, 820, 160, 640, 516, 520, 516]));
    shape(g, () => rectP(g, 180, 536, 1020, 18), P.frame, LW.small, P.frameSh, () => rectP(g, 180, 546, 1020, 8));
    for (const [cx, c] of [[300, '#FFFFFF'], [330, '#F4BF54'], [360, '#FFFFFF']]) shape(g, () => rrP(g, cx, 526, 22, 9, 4), c, 1.6);
    shape(g, () => rrP(g, 1020, 514, 80, 24, 5), '#6E4A3A', LW.detail); shape(g, () => rectP(g, 1024, 532, 72, 8), '#F2EDE4', 1.4);
    clockFaceRim(g, 690, 80, 46, '#A3ADB8', mix(P.wall, P.wallSh, 0.9));
    // a chart beside the board: coloured blocks, no letters
    shape(g, () => rectP(g, 1230, 200, 160, 220), '#FFFDF6', LW.small, '#EFE6D6', () => rectP(g, 1360, 200, 30, 220));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { rrP(g, 1248 + c * 44, 220 + r * 48, 34, 36, 6); paint(g, ['#E5534B', '#F4BF54', '#7BAFE1', '#77CC81'][(r + c) % 4], 1.4); }
    louvreWindow(g, 1460, 150, 380, 330, { sky: o.sky || 'day', seed: 91, frame: '#F3E2C4', cols: 2 });
    wallBand(g, P.wall, P.wallSh, [0, 0, W, 572], [-20, 110, 600, 20, 1300, 20, W + 20, 110]);
    clipDo(g, () => rectP(g, 0, 0, W, FY), () => softFill(g, 12, 'rgba(255,248,226,0.3)', () => polyP(g, [1470, 480, 1830, 480, 1500, FY, 1020, FY]), 'screen'));
    softFill(g, 16, 'rgba(255,246,220,0.3)', () => polyP(g, [1020, FY + 4, 1500, FY + 4, 1260, H, 600, H]), 'screen');
    line(g, 0, FY, W, FY, LW.arch);
    // teacher's table: books, a register, the hand bell
    floorShadow(g, 330, 896, 230, 14, P.floorSh, 5);
    shape(g, () => rectP(g, 130, 664, 400, 224), P.desk, LW.big, P.deskSh, () => rectP(g, 130, 664, 400, 24));
    shape(g, () => rectP(g, 170, 708, 320, 150), mix(P.desk, '#FFFFFF', 0.08), LW.small, P.deskSh, () => rectP(g, 170, 708, 320, 12));
    shape(g, () => rrP(g, 116, 642, 428, 26, 6), P.desk, LW.big, P.deskSh, () => rectP(g, 116, 656, 428, 12));
    for (let i = 0; i < 5; i++) shape(g, () => rectP(g, 170 + i * 3, 624 - i * 14, 150, 14), ['#7BAFE1', '#E5534B', '#77CC81', '#F4BF54', '#7BAFE1'][i], LW.detail);
    shape(g, () => rectP(g, 350, 630, 110, 14), '#3A8594', LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(466, 640); g.lineTo(506, 640); g.quadraticCurveTo(502, 600, 486, 596); g.quadraticCurveTo(470, 600, 466, 640); g.closePath(); }, '#E9B04A', LW.small, '#CF9530', () => rectP(g, 488, 590, 30, 60));
    shape(g, () => rrP(g, 480, 562, 12, 36, 5), '#6E4A3A', LW.detail);
    schoolDesk(g, DESK1[0], DESK1[1], DESK1[2]);
    schoolDesk(g, DESK2[0], DESK2[1], DESK2[2]);
  }
  function classAnchors() {
    const d1 = { x: DESK1[0] + 340 * DESK1[2], y: DESK1[1] - 214 * DESK1[2], s: DESK1[2] * 0.98, facing: -1 }, d2 = { x: DESK2[0] + 340 * DESK2[2], y: DESK2[1] - 214 * DESK2[2], s: DESK2[2] * 0.98, facing: -1 };
    return { teacher: { x: 700, y: 975, s: 1 }, board: { x: 690, y: 338, s: 1 }, desk1: d1, desk2: d2, table: { x: 330, y: 642, s: 1 },
      left: { x: 360, y: 985, s: 1.02 }, center: { x: 900, y: 985, s: 1.02 }, right: { x: 1300, y: 985, s: 1.02 }, clock: { x: 690, y: 80, s: 1, r: 46 } };
  }
  const SHEETS = [[400, 190, 210, 270, -0.02], [640, 176, 210, 280, 0.015], [880, 196, 210, 270, -0.01], [1120, 180, 210, 280, 0.02], [1360, 192, 190, 260, -0.015], [460, 420, 230, 200, 0.01], [760, 430, 230, 190, -0.02], [1180, 424, 260, 196, 0.012]];
  function sheet(g, x, y, w, h, rot, seed) {
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
    rectP(g, -w / 2 + 6, -h / 2 + 8, w, h); paint(g, 'rgba(110,60,30,0.2)', 0);
    shape(g, () => rectP(g, -w / 2, -h / 2, w, h), '#FFFFFF', LW.detail, '#EEF0F2', () => polyP(g, [w / 2, -h / 2, w / 2, h / 2, w * 0.25, h / 2]));
    rectP(g, -w / 2 + 16, -h / 2 + 18, w * 0.6, 12); paint(g, '#9AA3AA', 0);
    const r = rng(seed), rows = Math.floor((h - 60) / 22);
    for (let i = 0; i < rows; i++) { const ry = -h / 2 + 48 + i * 22; rectP(g, -w / 2 + 16, ry, w * (0.25 + r() * 0.2), 7); paint(g, '#C9CED3', 0); rectP(g, w * 0.18, ry, w * 0.16, 7); paint(g, '#C9CED3', 0); }
    line(g, w * 0.12, -h / 2 + 42, w * 0.12, h / 2 - 12, 1.4, '#C9CED3');
    ellP(g, 0, -h / 2 + 10, 7, 7); paint(g, '#E26B5B', 1.6);
    g.restore();
  }
  function boardStatic(g, o) {
    const P = SC, FY = P.FY;
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 960, vpy: 300, step: 200, h0: 34 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    rectP(g, 0, 640, W, FY - 640); paint(g, P.lower, 0);
    shape(g, () => rectP(g, -10, 632, W + 20, 14), P.frame, LW.small);
    shape(g, () => rectP(g, 330, 120, 1240, 520), P.corkFrame, LW.big, P.frameSh, () => rectP(g, 330, 616, 1240, 24));
    shape(g, () => rectP(g, 352, 142, 1196, 476), P.cork, LW.small, dark(P.cork, 0.92), () => polyP(g, [352, 142, 1548, 142, 1548, 160, 370, 160, 370, 618, 352, 618]));
    const r = rng(5); g.fillStyle = dark(P.cork, 0.88); for (let i = 0; i < 90; i++) { ellP(g, 360 + r() * 1180, 150 + r() * 460, 2.5, 2.5); g.fill(); }
    SHEETS.forEach((s, i) => sheet(g, s[0], s[1], s[2], s[3], s[4], i + 3));
    louvreWindow(g, 1650, 170, 220, 330, { sky: o.sky || 'day', seed: 93, frame: '#F3E2C4', cols: 1 });
    wallBand(g, P.wall, P.wallSh, [0, 0, W, 632], [-20, 90, 600, 20, 1300, 20, W + 20, 90]);
    softFill(g, 16, 'rgba(255,246,220,0.3)', () => polyP(g, [1650, FY + 4, 1880, FY + 4, 1700, H, 1300, H]), 'screen');
    line(g, 0, FY, W, FY, LW.arch);
    // a long bench under the board
    floorShadow(g, 960, 902, 460, 14, P.floorSh, 5);
    for (const lx of [560, 1360]) shape(g, () => rectP(g, lx - 10, 790, 20, 110), P.desk, LW.small, P.deskSh, () => rectP(g, lx + 2, 790, 8, 110));
    shape(g, () => rrP(g, 500, 772, 920, 24, 6), P.desk, LW.small, P.deskSh, () => rectP(g, 500, 786, 920, 10));
  }
  function boardAnchors() {
    const a = { board: { x: 950, y: 380, s: 1 }, left: { x: 420, y: 985, s: 1.02 }, center: { x: 960, y: 985, s: 1.02 }, right: { x: 1500, y: 985, s: 1.02 }, bench: { x: 960, y: 776, s: 0.95 } };
    SHEETS.forEach((s, i) => { a['sheet' + i] = { x: s[0] + s[2] / 2, y: s[1] + s[3] / 2, s: 1, w: s[2], h: s[3] }; });
    return a;
  }
  // ---------------------------------------------------------------- graduation stage (view 'stage')
  // A hall stage: maroon curtains with a gold valance and a banner (blank, or o.banner text), a raised stage with centre steps, a lectern
  // (stage right) and a table of diplomas (stage left), a spotlight; rows of blue chairs seen from behind, with a centre aisle.
  const GS = { curtain: '#9E4A43', curtainSh: '#8A3F3A', curtainDeep: '#74332F', gold: '#F4BF54', goldSh: '#DCA640', banner: '#FFF8EC', bannerSh: '#EFE2CC',
    deck: '#D39A62', deckSh: '#B97F4C', face: '#B0703F', faceSh: '#965E35', skirt: '#3A8594', skirtSh: '#2F7280', chair: '#4F86A6', chairSh: '#43748F', floor: '#C98B5E', floorSh: '#A9714B' };
  const GS_ROW1 = [120, 310, 500, 690, 1230, 1420, 1610, 1800], GS_ROW2 = [80, 245, 410, 575, 740, 1180, 1345, 1510, 1675, 1840], GS_ROW3 = [130, 275, 420, 565, 710, 1210, 1355, 1500, 1645, 1790];
  function audienceChair(g, x, seatY, s) {
    // a plastic chair seen from behind: the back rest, its two posts, the back edge of the seat, the back legs
    const P = GS, bw = 150 * s, top = seatY - 200 * s;
    for (const sx of [-1, 1]) shape(g, () => polyP(g, [x + sx * bw * 0.4 - 7 * s, seatY, x + sx * bw * 0.4 + 7 * s, seatY, x + sx * bw * 0.46 + 6 * s, seatY + 190 * s, x + sx * bw * 0.46 - 6 * s, seatY + 190 * s]), P.chairSh, LW.small);
    shape(g, () => rrP(g, x - bw * 0.56, seatY - 12 * s, bw * 1.12, 24 * s, 8 * s), P.chair, LW.small, P.chairSh, () => rectP(g, x - bw, seatY, bw * 2, 20 * s));
    for (const sx of [-1, 1]) shape(g, () => rectP(g, x + sx * bw * 0.38 - 7 * s, top + 60 * s, 14 * s, seatY - top - 60 * s), P.chairSh, LW.small);
    shape(g, () => rrP(g, x - bw / 2, top, bw, 110 * s, [26 * s, 26 * s, 10 * s, 10 * s]), P.chair, LW.small, P.chairSh, () => rectP(g, x - bw / 2, top + 76 * s, bw, 40 * s));
    rrP(g, x - bw * 0.24, top + 26 * s, bw * 0.48, 18 * s, 9 * s); paint(g, P.chairSh, LW.detail);
  }
  function gradLectern(g) {
    const P = GS;
    shape(g, () => polyP(g, [1360, 470, 1500, 470, 1520, 708, 1340, 708]), P.face, LW.big, P.faceSh, () => polyP(g, [1470, 470, 1500, 470, 1520, 708, 1490, 708]));
    ellP(g, 1430, 570, 34, 34); paint(g, P.gold, LW.small); ellP(g, 1430, 570, 20, 20); paint(g, '#FFF4E3', LW.detail);
    polyP(g, [1418, 560, 1442, 560, 1430, 582]); paint(g, P.skirt, 0);
    shape(g, () => polyP(g, [1330, 440, 1530, 440, 1544, 474, 1316, 474]), mix(P.face, '#FFFFFF', 0.14), LW.big, P.faceSh, () => polyP(g, [1316, 466, 1544, 466, 1544, 474, 1316, 474]));
    g.beginPath(); g.moveTo(1490, 442); g.quadraticCurveTo(1506, 400, 1468, 378); g.lineWidth = 4 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#5A5E66'; g.stroke();
    g.save(); g.translate(1464, 374); g.rotate(-0.8); shape(g, () => rrP(g, -9, -16, 18, 30, 9), '#2E3038', LW.detail); g.restore();
  }
  function gradStageStatic(g, o) {
    const P = GS, banner = o.banner ? String(o.banner) : '';
    // hall walls either side of the stage, the proscenium
    rectP(g, 0, 0, W, 870); paint(g, SC.wall, 0);
    rectP(g, 0, 620, W, 250); paint(g, SC.lower, 0);
    shape(g, () => rectP(g, -10, 612, W + 20, 14), SC.frame, LW.small);
    wallBand(g, SC.wall, SC.wallSh, [0, 0, W, 612], [-20, 140, 600, 40, 1300, 40, W + 20, 140]);
    // backdrop curtain (pleats), side drapes tied back, valance with a gold trim
    shape(g, () => rectP(g, 210, 20, 1500, 650), P.curtain, LW.small);
    clipDo(g, () => rectP(g, 210, 20, 1500, 650), () => { g.fillStyle = P.curtainSh; for (let x = 210; x < 1710; x += 64) { polyP(g, [x + 36, 20, x + 64, 20, x + 60, 670, x + 40, 670]); g.fill(); } });
    g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 2; g.beginPath(); for (let x = 246; x < 1710; x += 64) { g.moveTo(x, 90); g.lineTo(x - 2, 668); } g.stroke();
    softFill(g, 70, 'rgba(255,226,170,0.35)', () => ellP(g, 960, 420, 520, 300), 'screen');
    for (const [x, flip] of [[170, false], [1600, true]]) {
      const cx = flip ? x + 40 : x + 110;
      shape(g, () => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 150, 0); g.quadraticCurveTo(flip ? x + 110 : x + 150, 300, cx, 440); g.quadraticCurveTo(flip ? x + 20 : x + 150, 560, flip ? x : x + 160, 670); g.lineTo(flip ? x + 150 : x, 670); g.lineTo(flip ? x + 150 : x, 0); g.closePath(); }, P.curtainDeep, LW.small, dark(P.curtainDeep, 0.85), () => { g.beginPath(); for (const fx of [x + 30, x + 84]) g.rect(fx, 0, 24, 680); });
      shape(g, () => rrP(g, cx - 30, 428, 60, 26, 12), P.gold, LW.small, P.goldSh, () => rectP(g, cx - 30, 442, 60, 12));
    }
    shape(g, () => { g.beginPath(); g.moveTo(150, 0); g.lineTo(1770, 0); g.lineTo(1770, 56); for (let i = 15; i >= 0; i--) g.arc(150 + (i + 0.5) * 101.25, 56, 50.6, 0, Math.PI, false); g.closePath(); }, P.curtainSh, LW.small, P.curtainDeep, () => rectP(g, 150, 0, 1620, 20));
    g.beginPath(); g.moveTo(150, 56); for (let i = 0; i < 16; i++) g.arc(150 + (i + 0.5) * 101.25, 56, 50.6, Math.PI, 0, true); g.lineWidth = 9 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = P.gold; g.stroke();
    // proscenium columns
    for (const px of [130, 1750]) shape(g, () => rectP(g, px, -10, 44, 890), SC.frame, LW.big, SC.frameSh, () => rectP(g, px + 28, -10, 16, 890));
    // the banner: cream with a gold border and swallowtail ends; text from o.banner. The board grows to fit its text (60 px padding a
    // side) up to the width between the side drapes (1140 px board, tails over the drapes' edges); only then does the text shrink, to 44 px
    let fpx = 76, bw = 800;
    if (banner) {
      if ('letterSpacing' in g) g.letterSpacing = '6px';
      g.font = font(1000, fpx); let tw = g.measureText(banner).width;
      bw = Math.max(800, Math.min(1140, tw + 120));
      while (tw + 120 > bw && fpx > 44) { fpx -= 2; g.font = font(1000, fpx); tw = g.measureText(banner).width; }
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    const bx0 = 960 - bw / 2, bx1 = 960 + bw / 2;
    for (const sx of [-1, 1]) shape(g, () => { const x0 = sx < 0 ? bx0 : bx1; g.beginPath(); g.moveTo(x0, 112); g.lineTo(x0 + sx * 70, 112); g.lineTo(x0 + sx * 48, 150); g.lineTo(x0 + sx * 70, 188); g.lineTo(x0, 188); g.closePath(); }, P.goldSh, LW.small);
    shape(g, () => rectP(g, bx0, 94, bw, 112), P.banner, LW.small, P.bannerSh, () => rectP(g, bx0, 182, bw, 24));
    rectP(g, bx0 + 14, 106, bw - 28, 88); paint(g, null, 3, P.goldSh);
    if (banner) { g.fillStyle = P.curtainDeep; g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '6px'; g.font = font(1000, fpx); g.fillText(banner, 960 + 3, 152); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    else for (const sx of [-1, 0, 1]) { const cx = 960 + sx * 120; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; g.lineTo(cx + Math.cos(a) * r, 150 + Math.sin(a) * r); } g.closePath(); paint(g, P.gold, LW.detail); }
    // the stage: deck, front face with a teal skirt and gold scallops
    shape(g, () => polyP(g, [210, 668, 1710, 668, 1750, 740, 170, 740]), P.deck, LW.small, P.deckSh, () => polyP(g, [210, 668, 1710, 668, 1712, 680, 208, 680]));
    g.strokeStyle = rgba(INK, 0.25); g.lineWidth = 2; g.beginPath(); for (const y of [690, 712]) { g.moveTo(200, y); g.lineTo(1720, y); } g.stroke();
    softFill(g, 24, 'rgba(255,244,210,0.55)', () => ellP(g, 960, 706, 300, 34), 'screen');
    shape(g, () => rectP(g, 170, 740, 1580, 130), P.skirt, LW.big, P.skirtSh, () => { g.beginPath(); for (let x = 210; x < 1750; x += 110) g.rect(x, 740, 26, 140); });
    g.beginPath(); for (let i = 0; i < 16; i++) { const x0 = 170 + i * 98.75; g.moveTo(x0, 748); g.quadraticCurveTo(x0 + 49.4, 800, x0 + 98.75, 748); } g.lineWidth = 12 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = P.gold; g.stroke();
    // a table of rolled diplomas (stage left), a plant at each corner
    shape(g, () => rectP(g, 420, 600, 200, 100), P.skirt, LW.small, P.skirtSh, () => rectP(g, 580, 600, 40, 100));
    shape(g, () => rrP(g, 410, 588, 220, 16, 4), '#FFF4E3', LW.small);
    for (let i = 0; i < 4; i++) { const sx = 450 + i * 38, sy = 572 - (i % 2) * 8; g.save(); g.translate(sx, sy); g.rotate(-0.2); shape(g, () => rrP(g, -30, -9, 60, 18, 9), '#FFFDF6', LW.detail); rectP(g, -5, -10, 10, 20); paint(g, '#E5534B', 1.4); g.restore(); }
    plant(g, 250, 742, 0.62, { pot: GS.gold, potSh: GS.goldSh }); plant(g, 1680, 742, 0.62, { pot: GS.gold, potSh: GS.goldSh });
    // the steps up the middle
    for (const [top, x0, x1] of [[748, 860, 1060], [792, 846, 1074], [836, 832, 1088]]) {
      shape(g, () => polyP(g, [x0 + 6, top, x1 - 6, top, x1, top + 14, x0, top + 14]), P.deck, LW.small);
      shape(g, () => rectP(g, x0, top + 14, x1 - x0, 884 - top - 14), P.face, LW.small, P.faceSh, () => rectP(g, x0, 870, x1 - x0, 14));
    }
    // hall floor and the far rows of chairs
    rectP(g, 0, 870, W, H - 870); paint(g, P.floor, 0);
    line(g, 0, 870, W, 870, LW.arch);
    g.strokeStyle = rgba(INK, 0.18); g.lineWidth = 2.5; g.beginPath(); for (const y of [900, 950, 1020]) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    floorShadow(g, 960, 884, 150, 10, P.floorSh, 4);
    GS_ROW3.forEach(x => audienceChair(g, x, 902, 0.56));
    GS_ROW2.forEach(x => audienceChair(g, x, 980, 0.67));
    gradLectern(g);
  }
  function gradStageFront(g) { GS_ROW1.forEach(x => audienceChair(g, x, 1072, 0.8)); gradLectern(g); }
  function gradStageAnchors() {
    return { stage: { x: 960, y: 704, s: 0.6 }, stageL: { x: 690, y: 704, s: 0.6 }, stageR: { x: 1240, y: 704, s: 0.6 }, lectern: { x: 1430, y: 704, s: 0.6 },
      steps: { x: 960, y: 884, s: 0.86 }, stepsTop: { x: 960, y: 748, s: 0.66 }, diplomas: { x: 520, y: 588, s: 0.6 }, banner: { x: 960, y: 150, s: 1 },
      audience1: { x: 690, y: 1072, s: 0.8 }, audience2: { x: 500, y: 1072, s: 0.8 }, audience3: { x: 310, y: 1072, s: 0.8 }, aisle: { x: 960, y: 1000, s: 0.95 },
      left: { x: 960, y: 1000, s: 0.95 }, center: { x: 960, y: 1000, s: 0.95 }, right: { x: 960, y: 1000, s: 0.95 } };
  }
  SETS.school = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), board = o.view === 'board';
    if (o.view === 'stage') { blit(g, xf, layer('school|stage|' + (o.banner || ''), devRes(g, xf), (lg) => gradStageStatic(lg, o))); return result(xf, gradStageAnchors(), 1000, 870); }
    blit(g, xf, layer('school|' + (board ? 'board' : 'class') + '|' + (o.sky || 'day'), devRes(g, xf), (lg) => board ? boardStatic(lg, o) : classStatic(lg, o)));
    live(g, xf, (g2) => {
      if (!board) { clockHands(g2, 690, 80, 46, o.clock != null ? o.clock : 10.4); return; }
      if (o.highlight != null && SHEETS[o.highlight]) {
        const s = SHEETS[o.highlight], k = o.highlightK == null ? 1 : clamp(o.highlightK);
        if (k > 0) {
          g2.save(); g2.translate(s[0] + s[2] / 2, s[1] + s[3] / 2); g2.rotate(s[4]);
          const ry = -s[3] / 2 + 48 + 22 * 3;
          rectP(g2, -s[2] / 2 + 10, ry - 7, (s[2] - 20) * easeOutCubic(k), 20); g2.fillStyle = 'rgba(244,224,84,0.75)'; g2.fill();
          rrP(g2, -s[2] / 2 - 10, -s[3] / 2 - 10, s[2] + 20, s[3] + 20, 10); g2.globalAlpha = k; g2.lineWidth = 6; g2.strokeStyle = '#F4BF54'; g2.stroke();
          g2.restore();
        }
      }
    });
    return result(xf, board ? boardAnchors() : classAnchors(), 985, SC.FY);
  };
  SETS.schoolFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), board = o.view === 'board';
    if (o.view === 'stage') { const c = layer('schoolFront|stage', devRes(g, xf), (lg) => gradStageFront(lg)); blit(g, xf, c, null, { x: 0, y: 860, w: W, h: 220 }); blit(g, xf, c, null, { x: 1300, y: 360, w: 260, h: 360 }); return result(xf, gradStageAnchors(), 1000, 870); }
    if (!board && o.desk !== false) blit(g, xf, layer('schoolFront', devRes(g, xf), (lg) => schoolDesk(lg, DESK2[0], DESK2[1], DESK2[2], true)), null, { x: 1400, y: 500, w: 520, h: 540 });
    return result(xf, board ? boardAnchors() : classAnchors(), 985, SC.FY);
  };

  // ================================================================ PARTY HALL (weddings, naming ceremonies: Q06)
  // SETS.partyHall(g, o) (also SETS.party(g, { hall: true, ... })): o.theme 'wedding' (default: gold, cream, teal, coral) | 'naming'
  // (sky blue, cream, yellow, green) | 'funeral' (white, silver, charcoal, lilac; no balloons, a framed portrait on an easel on the high
  // table); o.heart (a heart on the rice); o.t.
  // Draped ceiling swags and side drapes, a backdrop with flower pillars, a stage with the high table and two throne chairs, balloon
  // columns, rows of covered guest chairs (left), a serving table with food warmers and the giant pot of jollof rice (right).
  // Anchors: highSeat1, highSeat2 (the couple's seats behind the high table, s ~0.48), stage (standing on the stage), rice (top of the
  // heap), riceSide (standing beside the pot), serve (serving table top), aisle, left, center, right.
  // SETS.partyHallFront: the high table (over the seated couple).
  const PT = { FY: 800, wall: '#F7D9B5', wallSh: '#E9BF94', floor: '#D9A06E', floorAlt: '#D29766', floorLine: '#BE8556', floorSh: '#AE7448', stage: '#B0703F', stageSh: '#965E35', steel: '#D8DDE2', steelSh: '#B9C0C8' };
  const PARTY_THEMES = {
    wedding: { a: '#F4BF54', aSh: '#DCA640', b: '#FFF4E3', bSh: '#EBDCC6', c: '#3A8594', cSh: '#2F7280', d: '#E37F78', dSh: '#C9665F' },
    naming: { a: '#7BAFE1', aSh: '#6497C9', b: '#FFF4E3', bSh: '#EBDCC6', c: '#F4BF54', cSh: '#DCA640', d: '#77CC81', dSh: '#62B26C' },
    funeral: { a: '#E4E4EA', aSh: '#C8C8D2', b: '#FFF8EE', bSh: '#ECE2D2', c: '#3B3B4C', cSh: '#2E2E3C', d: '#9A8FC0', dSh: '#8276AC', quiet: true },
  };
  function flowerBall(g, x, y, r, T, seed) {
    const rr = rng(seed || 1), cols = [T.d, T.b, T.a, T.d];
    for (let i = 0; i < 4; i++) leaf(g, x, y, i * 1.6 + 0.3, r * 1.25, r * 0.22, '#87A26A', '#6F8C57', 1.6);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rr(), d = i ? r * 0.55 : 0; const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d * 0.8, fr = r * (0.36 + rr() * 0.1), c = cols[i % 4];
      for (let p = 0; p < 5; p++) { const b = p / 5 * TAU; ellP(g, fx + Math.cos(b) * fr * 0.55, fy + Math.sin(b) * fr * 0.55, fr * 0.5, fr * 0.5); paint(g, c, 1.4); }
      ellP(g, fx, fy, fr * 0.3, fr * 0.3); paint(g, T.a === c ? T.d : T.a, 1.2); }
  }
  function balloonColumn(g, x, fy, top, T) {
    const cols = [T.a, T.b, T.c, T.d];
    shape(g, () => rrP(g, x - 34, fy - 30, 68, 30, 6), T.c, LW.small, T.cSh, () => rectP(g, x, fy - 30, 34, 30));
    let i = 0;
    for (let y = fy - 60; y > top + 40; y -= 62, i++) {
      for (const [dx, dy, ci] of [[-30, 0, 0], [30, 0, 1], [0, 14, 2]]) {
        const c = cols[(i + ci) % 4], bx = x + dx, by = y + dy;
        ellP(g, bx, by, 31, 33); paint(g, c, LW.small);
        g.save(); ellP(g, bx, by, 31, 33); g.clip(); ellP(g, bx + 14, by + 12, 26, 30); g.fillStyle = dark(c, 0.88); g.fill(); g.restore();
        ellP(g, bx, by, 31, 33); paint(g, null, LW.small);
        ellP(g, bx - 11, by - 13, 5, 9); g.fillStyle = 'rgba(255,255,255,0.65)'; g.fill();
      }
    }
    balloon(g, x, top, 46, T.a, x, top + 120);
  }
  function eventChair(g, x, fy, s, T, sashC) {
    const back = fy - 380 * s, seat = fy - 200 * s;
    shape(g, () => { g.beginPath(); g.moveTo(x - 76 * s, fy); g.lineTo(x - 70 * s, seat); g.lineTo(x + 70 * s, seat); g.lineTo(x + 76 * s, fy); g.closePath(); }, '#FFFFFF', LW.small, '#E9E4DA', () => rectP(g, x + 30 * s, seat, 60 * s, 220 * s));
    g.strokeStyle = rgba(INK, 0.5); g.lineWidth = 1.6; g.beginPath(); for (const fx of [-36, 0, 36]) { g.moveTo(x + fx * s, seat + 20 * s); g.lineTo(x + fx * 1.06 * s, fy - 6); } g.stroke();
    shape(g, () => rrP(g, x - 66 * s, back, 132 * s, seat - back + 6, [40 * s, 40 * s, 4, 4]), '#FFFFFF', LW.small, '#E9E4DA', () => rectP(g, x + 28 * s, back, 50 * s, seat - back + 10));
    const by = back + (seat - back) * 0.55;
    shape(g, () => rectP(g, x - 66 * s, by - 16 * s, 132 * s, 32 * s), sashC, LW.detail, dark(sashC, 0.86), () => rectP(g, x - 66 * s, by + 4 * s, 132 * s, 12 * s));
    for (const sx of [-1, 1]) shape(g, () => { g.beginPath(); g.moveTo(x, by); g.quadraticCurveTo(x + sx * 40 * s, by - 34 * s, x + sx * 44 * s, by); g.quadraticCurveTo(x + sx * 40 * s, by + 30 * s, x, by); g.closePath(); }, sashC, LW.detail);
    for (const sx of [-1, 1]) shape(g, () => polyP(g, [x - 5 * s, by, x + 5 * s, by, x + sx * 26 * s + 6 * s, by + 70 * s, x + sx * 26 * s - 6 * s, by + 70 * s]), sashC, LW.detail);
    ellP(g, x, by, 9 * s, 9 * s); paint(g, dark(sashC, 0.9), LW.detail);
  }
  function chafingDish(g, cx, by, w, T) {
    for (const sx of [-1, 1]) shape(g, () => rectP(g, cx + sx * w * 0.38 - 4, by - 30, 8, 30), PT.steelSh, LW.detail);
    shape(g, () => rrP(g, cx - w / 2, by - 64, w, 36, 8), PT.steel, LW.small, PT.steelSh, () => rectP(g, cx + w * 0.2, by - 70, w * 0.3, 44));
    shape(g, () => { g.beginPath(); g.ellipse(cx, by - 64, w * 0.5, w * 0.26, 0, Math.PI, TAU); g.closePath(); }, PT.steel, LW.small, PT.steelSh, () => rectP(g, cx + w * 0.12, by - 64 - w * 0.3, w * 0.4, w * 0.3));
    shape(g, () => rrP(g, cx - 14, by - 64 - w * 0.26 - 12, 28, 14, 6), T.a, LW.detail);
    line(g, cx - w * 0.3, by - 76, cx - w * 0.12, by - 64 - w * 0.2, 4, 'rgba(255,255,255,0.7)');
  }
  function highTable(g, T, noShadow) {
    // table on the stage: cloth top, teal skirt with gold swags and bows, a flower centrepiece, two goblets
    shape(g, () => polyP(g, [618, 528, 1302, 528, 1314, 546, 606, 546]), T.b, LW.small, T.bSh, () => rectP(g, 600, 540, 720, 8));
    shape(g, () => { g.beginPath(); g.moveTo(606, 546); g.lineTo(1314, 546); g.lineTo(1320, 700); g.lineTo(600, 700); g.closePath(); }, T.c, LW.small, T.cSh, () => { g.beginPath(); for (let i = 0; i < 6; i++) g.rect(640 + i * 120, 546, 20, 160); });
    for (let i = 0; i < 6; i++) { const x0 = 606 + i * 118; g.beginPath(); g.moveTo(x0, 552); g.quadraticCurveTo(x0 + 59, 620, x0 + 118, 552); g.lineWidth = 14 + 2 * LW.detail; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = T.a; g.stroke(); }
    for (let i = 0; i <= 6; i++) { const bx = 606 + i * 118; ellP(g, bx, 556, 12, 12); paint(g, T.d, LW.detail); }
    if (T.quiet) { for (const sx of [-1, 1]) line(g, 960 + sx * 30, 528, 960 + sx * 12, 420, 5); line(g, 960, 528, 960, 440, 5); photo(g, 908, 412, 104, 116, 'elders', { frame: '#3B3B4C', bg: '#E7E2EE' }); flowerBall(g, 960, 520, 26, T, 7); }
    else { flowerBall(g, 960, 494, 40, T, 7); shape(g, () => { g.beginPath(); g.moveTo(940, 528); g.lineTo(980, 528); g.lineTo(972, 500); g.lineTo(948, 500); g.closePath(); }, T.a, LW.detail); }
    for (const gx of [840, 1080]) { shape(g, () => { g.beginPath(); g.moveTo(gx - 14, 470); g.lineTo(gx + 14, 470); g.quadraticCurveTo(gx + 14, 498, gx, 500); g.quadraticCurveTo(gx - 14, 498, gx - 14, 470); g.closePath(); }, 'rgba(236,246,248,0.95)', LW.detail); line(g, gx, 500, gx, 522, 3); line(g, gx - 10, 526, gx + 10, 526, 3); line(g, gx - 14, 472, gx + 14, 472, 3, T.a); }
  }
  function partyHallStatic(g, o) {
    const T = PARTY_THEMES[o.theme] || PARTY_THEMES.wedding, FY = PT.FY;
    tileFloor(g, FY, { col: PT.floor, alt: PT.floorAlt, line: PT.floorLine, vpx: 960, vpy: 260, step: 200, h0: 34 });
    rectP(g, 0, 0, W, FY); paint(g, PT.wall, 0);
    // backdrop: pleated cream with a scalloped valance and two flower pillars
    shape(g, () => rectP(g, 470, 140, 980, 560), T.b, LW.small);
    clipDo(g, () => rectP(g, 470, 140, 980, 560), () => { g.fillStyle = T.bSh; for (let x = 470; x < 1450; x += 70) { polyP(g, [x + 40, 140, x + 70, 140, x + 66, 700, x + 44, 700]); g.fill(); } });
    g.strokeStyle = rgba(INK, 0.35); g.lineWidth = 2; g.beginPath(); for (let x = 510; x < 1450; x += 70) { g.moveTo(x, 150); g.lineTo(x - 2, 696); } g.stroke();
    shape(g, () => { g.beginPath(); g.moveTo(460, 128); g.lineTo(1460, 128); g.lineTo(1460, 190); for (let i = 9; i >= 0; i--) g.arc(460 + (i + 0.5) * 100, 190, 50, 0, Math.PI, false); g.closePath(); }, T.c, LW.small, T.cSh, () => rectP(g, 460, 128, 1000, 22));
    for (let i = 0; i <= 10; i++) { ellP(g, 460 + i * 100, 192, 11, 11); paint(g, T.a, LW.detail); }
    for (const px of [500, 1420]) for (let y = 250; y < 700; y += 70) flowerBall(g, px, y, 34, T, px + y);
    flowerBall(g, 960, 140, 52, T, 3);
    // the stage
    shape(g, () => polyP(g, [430, 690, 1490, 690, 1520, 730, 400, 730]), '#C9443D', LW.small, '#A8392F', () => polyP(g, [400, 720, 1520, 720, 1520, 730, 400, 730]));
    shape(g, () => rectP(g, 400, 730, 1120, 112), PT.stage, LW.big, PT.stageSh, () => rectP(g, 400, 730, 1120, 20));
    shape(g, () => { g.beginPath(); g.moveTo(400, 730); g.lineTo(1520, 730); g.lineTo(1520, 790); for (let i = 13; i >= 0; i--) g.arc(400 + (i + 0.5) * 80, 790, 40, 0, Math.PI, false); g.closePath(); }, T.a, LW.small, T.aSh, () => rectP(g, 400, 730, 1120, 18));
    shape(g, () => rectP(g, 860, 842, 200, 22), PT.stage, LW.small, PT.stageSh, () => rectP(g, 860, 856, 200, 8));
    // throne chairs behind the table
    for (const cx of [830, 1090]) {
      shape(g, () => { g.beginPath(); g.moveTo(cx - 74, 610); g.lineTo(cx - 74, 430); g.quadraticCurveTo(cx - 76, 366, cx - 30, 360); g.quadraticCurveTo(cx, 330, cx + 30, 360); g.quadraticCurveTo(cx + 76, 366, cx + 74, 430); g.lineTo(cx + 74, 610); g.closePath(); }, T.a, LW.small, T.aSh, () => rectP(g, cx + 40, 330, 50, 290));
      shape(g, () => { g.beginPath(); g.moveTo(cx - 54, 600); g.lineTo(cx - 54, 438); g.quadraticCurveTo(cx - 54, 388, cx - 20, 384); g.quadraticCurveTo(cx, 362, cx + 20, 384); g.quadraticCurveTo(cx + 54, 388, cx + 54, 438); g.lineTo(cx + 54, 600); g.closePath(); }, T.b, LW.detail, T.bSh, () => rectP(g, cx + 24, 360, 40, 250));
      ellP(g, cx, 340, 12, 12); paint(g, T.a, LW.detail);
    }
    highTable(g, T);
    // ceiling swags and their tails, side drapes
    const n = 7, step = 2000 / n;
    for (let i = 0; i < n; i++) {
      const x0 = -40 + i * step, x1 = x0 + step, c = i % 2 ? T.b : T.a, cs = i % 2 ? T.bSh : T.aSh;
      const sw = () => { g.beginPath(); g.moveTo(x0, -10); g.quadraticCurveTo((x0 + x1) / 2, 70, x1, -10); g.lineTo(x1, 10); g.quadraticCurveTo((x0 + x1) / 2, 190, x0, 10); g.closePath(); };
      shape(g, sw, c, LW.small, cs, () => { g.beginPath(); g.moveTo(x0, 40); g.quadraticCurveTo((x0 + x1) / 2, 150, x1, 40); g.lineTo(x1, 200); g.lineTo(x0, 200); g.closePath(); });
      g.strokeStyle = rgba(INK, 0.4); g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 20, 6); g.quadraticCurveTo((x0 + x1) / 2, 120, x1 - 20, 6); g.stroke();
    }
    for (let i = 0; i <= n; i++) {
      const x = -40 + i * step, c = i % 2 ? T.c : T.d;
      shape(g, () => { g.beginPath(); g.moveTo(x - 16, 14); g.quadraticCurveTo(x - 24, 140, x - 12, 250); g.lineTo(x + 12, 262); g.quadraticCurveTo(x + 22, 140, x + 16, 14); g.closePath(); }, c, LW.small, dark(c, 0.86), () => rectP(g, x + 2, 10, 20, 260));
      ellP(g, x, 16, 26, 22); paint(g, c, LW.small); ellP(g, x, 16, 10, 9); paint(g, T.a, LW.detail);
    }
    for (const [x, flip] of [[-20, false], [1790, true]]) {
      const cx = flip ? x + 40 : x + 110;
      shape(g, () => { g.beginPath(); g.moveTo(x, -10); g.lineTo(x + 150, -10); g.quadraticCurveTo(flip ? x + 110 : x + 150, 380, cx, 520); g.quadraticCurveTo(flip ? x + 10 : x + 160, 700, flip ? x - 20 : x + 170, FY + 30); g.lineTo(flip ? x + 150 : x, FY + 30); g.lineTo(flip ? x + 150 : x, -10); g.closePath(); }, T.a, LW.small, T.aSh, () => { g.beginPath(); for (const fx of [x + 30, x + 80]) g.rect(fx, -10, 22, FY + 40); });
      shape(g, () => rrP(g, cx - 30, 506, 60, 28, 12), T.c, LW.small);
    }
    wallBand(g, PT.wall, PT.wallSh, [0, 0, W, FY], [-20, 180, 600, 60, 1300, 60, W + 20, 180]);
    softFill(g, 60, 'rgba(255,236,196,0.4)', () => ellP(g, 960, 420, 520, 300), 'screen');
    for (const lx of [400, 1500]) softFill(g, 26, 'rgba(255,240,210,0.3)', () => ellP(g, lx, 930, 260, 60), 'screen');
    line(g, 0, FY, 400, FY, LW.arch); line(g, 1520, FY, W, FY, LW.arch);
    // balloon columns beside the stage
    if (!T.quiet) { balloonColumn(g, 300, 830, 250, T); balloonColumn(g, 1610, 830, 250, T); }
    else for (const px of [300, 1610]) { shape(g, () => rrP(g, px - 40, 690, 80, 140, 8), T.b, LW.small, T.bSh, () => rectP(g, px + 10, 690, 30, 140)); flowerBall(g, px, 660, 46, T, px); }
    // guests' chairs (left), serving table and the rice (right)
    for (const [fy, s, xs] of [[850, 0.66, [100, 240, 380, 520, 660]], [925, 0.78, [70, 236, 402, 568]]]) xs.forEach((x, i) => eventChair(g, x, fy, s, T, i % 2 ? T.c : T.d));
    floorShadow(g, 1660, 912, 260, 14, PT.floorSh, 6);
    for (const lx of [1440, 1880]) shape(g, () => rectP(g, lx - 9, 680, 18, 228), '#8E5634', LW.small);
    shape(g, () => polyP(g, [1430, 640, 1900, 640, 1910, 660, 1420, 660]), T.b, LW.small);
    shape(g, () => { g.beginPath(); g.moveTo(1420, 660); g.lineTo(1910, 660); g.lineTo(1914, 760); for (let i = 7; i >= 0; i--) g.arc(1416 + (i + 0.5) * 62.25, 760, 31, 0, Math.PI, false); g.closePath(); }, T.b, LW.small, T.bSh, () => rectP(g, 1410, 660, 520, 14));
    chafingDish(g, 1520, 642, 130, T); chafingDish(g, 1680, 642, 130, T);
    for (let i = 0; i < 6; i++) shape(g, () => { g.beginPath(); g.ellipse(1830, 638 - i * 8, 50, 10, 0, 0, TAU); }, '#FFFFFF', LW.detail);
    ricePot(g, 1300, 958, 1.0, { floorSh: rgba(PT.floorSh, 0.8), heart: !!o.heart, seed: 23 });
  }
  function partyHallAnchors() {
    return { highSeat1: { x: 830, y: 607, s: 0.48 }, highSeat2: { x: 1090, y: 607, s: 0.48 }, stage: { x: 960, y: 708, s: 0.48 },
      rice: { x: 1300, y: 700, s: 1 }, riceSide: { x: 1080, y: 985, s: 1 }, serve: { x: 1660, y: 640, s: 1 }, aisle: { x: 900, y: 940, s: 0.95 },
      left: { x: 420, y: 990, s: 1.02 }, center: { x: 900, y: 990, s: 1.02 }, right: { x: 1640, y: 990, s: 1.02 } };
  }
  SETS.partyHall = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), th = PARTY_THEMES[o.theme] ? o.theme : 'wedding';   // themes: wedding | naming | funeral
    blit(g, xf, layer('partyHall|' + th + '|' + (o.heart ? 1 : 0), devRes(g, xf), (lg) => partyHallStatic(lg, Object.assign({}, o, { theme: th }))));
    return result(xf, partyHallAnchors(), 990, PT.FY);
  };
  SETS.partyHallFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), th = PARTY_THEMES[o.theme] ? o.theme : 'wedding';   // wedding | naming | funeral
    if (o.table !== false) blit(g, xf, layer('partyHallFront|' + th, devRes(g, xf), (lg) => highTable(lg, PARTY_THEMES[th])), null, { x: 590, y: 440, w: 740, h: 270 });
    return result(xf, partyHallAnchors(), 990, PT.FY);
  };
  // SETS.party keeps the first video's birthday room; { hall: true } (or theme: 'wedding' | 'naming') gives the hall
  { const birthday = SETS.party, birthdayFront = SETS.partyFront;
    SETS.party = function (g, o) { return o && (o.hall || PARTY_THEMES[o.theme]) ? SETS.partyHall(g, o) : birthday(g, o); };
    SETS.partyFront = function (g, o) { return o && (o.hall || PARTY_THEMES[o.theme]) ? SETS.partyHallFront(g, o) : birthdayFront(g, o); }; }

  // ================================================================ GRAPHIC STAGES
  // ---------------------------------------------------------------- milestone icons (drawn in a unit circle of radius r at x, y)
  // kinds: cot, bag (school bag), cap (graduation cap), office (briefcase), rice (pot of rice), ring, heart, house, baby, money
  function milestoneIcon(g, kind, x, y, r) {
    g.save(); g.translate(x, y); const s = r / 50, lw = Math.max(1.6, 3 * s);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const P = (fn, fill, sh, shFn) => shape(g, fn, fill, lw, sh, shFn);
    if (kind === 'cot') {
      P(() => rrP(g, -34 * s, -6 * s, 68 * s, 30 * s, 4 * s), '#7BAFE1', '#6497C9', () => rectP(g, -34 * s, 14 * s, 68 * s, 12 * s));
      for (let i = 0; i < 5; i++) line(g, -26 * s + i * 13 * s, -26 * s, -26 * s + i * 13 * s, -6 * s, lw);
      line(g, -36 * s, -26 * s, 36 * s, -26 * s, lw); for (const sx of [-1, 1]) line(g, sx * 36 * s, -32 * s, sx * 36 * s, 34 * s, lw * 1.3);
      ellP(g, -10 * s, -10 * s, 10 * s, 10 * s); paint(g, '#FCEBCB', lw);
    } else if (kind === 'bag') {
      g.beginPath(); g.arc(0, -22 * s, 14 * s, Math.PI, 0); g.lineWidth = lw * 1.6; g.strokeStyle = INK; g.stroke();
      P(() => rrP(g, -28 * s, -22 * s, 56 * s, 56 * s, 14 * s), '#E5534B', '#C9443D', () => rectP(g, 10 * s, -24 * s, 20 * s, 60 * s));
      P(() => rrP(g, -18 * s, 4 * s, 36 * s, 22 * s, 6 * s), '#F4BF54', null);
      line(g, -28 * s, -6 * s, 28 * s, -6 * s, lw);
    } else if (kind === 'cap') {
      P(() => { g.beginPath(); g.moveTo(-24 * s, 0); g.lineTo(-24 * s, 20 * s); g.quadraticCurveTo(0, 32 * s, 24 * s, 20 * s); g.lineTo(24 * s, 0); g.closePath(); }, '#33333D', null);
      P(() => polyP(g, [-44 * s, -6 * s, 0, -26 * s, 44 * s, -6 * s, 0, 14 * s]), '#3F3F4A', '#2E2E36', () => polyP(g, [0, -26 * s, 44 * s, -6 * s, 0, 14 * s]));
      line(g, 0, -6 * s, 30 * s, 6 * s, lw, '#F4BF54'); line(g, 30 * s, 6 * s, 30 * s, 26 * s, lw * 1.2, '#F4BF54');
    } else if (kind === 'office') {
      P(() => rrP(g, -14 * s, -30 * s, 28 * s, 14 * s, 4 * s), null, null);
      P(() => rrP(g, -38 * s, -18 * s, 76 * s, 52 * s, 8 * s), '#9C6A48', '#86593C', () => rectP(g, -38 * s, 10 * s, 76 * s, 24 * s));
      line(g, -38 * s, 4 * s, 38 * s, 4 * s, lw); P(() => rrP(g, -7 * s, -2 * s, 14 * s, 12 * s, 3 * s), '#F4BF54', null);
    } else if (kind === 'rice') {
      g.beginPath(); g.moveTo(-34 * s, -8 * s); g.bezierCurveTo(-30 * s, -36 * s, 30 * s, -36 * s, 34 * s, -8 * s); g.closePath(); paint(g, '#F08A3C', lw);
      P(() => { g.beginPath(); g.moveTo(-36 * s, -8 * s); g.lineTo(36 * s, -8 * s); g.lineTo(32 * s, 28 * s); g.lineTo(-32 * s, 28 * s); g.closePath(); }, '#C9CED3', '#A9B0B8', () => rectP(g, 14 * s, -10 * s, 24 * s, 40 * s));
      for (const sx of [-1, 1]) { ellP(g, sx * 42 * s, 2 * s, 7 * s, 5 * s); paint(g, null, lw); }
    } else if (kind === 'ring') {
      ellP(g, 0, 10 * s, 26 * s, 26 * s); g.lineWidth = 10 * s + lw * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10 * s; g.strokeStyle = '#F4BF54'; g.stroke();
      P(() => polyP(g, [-12 * s, -18 * s, 12 * s, -18 * s, 18 * s, -28 * s, 0, -42 * s, -18 * s, -28 * s]), '#BFE3F2', null);
    } else if (kind === 'heart') {
      g.beginPath(); g.moveTo(0, 30 * s); g.bezierCurveTo(-56 * s, -4 * s, -24 * s, -44 * s, 0, -16 * s); g.bezierCurveTo(24 * s, -44 * s, 56 * s, -4 * s, 0, 30 * s); g.closePath(); paint(g, '#E5534B', lw);
    } else if (kind === 'house') {
      P(() => rectP(g, -28 * s, -6 * s, 56 * s, 40 * s), '#F2A264', '#D9874D', () => rectP(g, 10 * s, -6 * s, 18 * s, 40 * s));
      P(() => polyP(g, [-38 * s, -4 * s, 0, -36 * s, 38 * s, -4 * s]), '#B9473F', null);
      P(() => rectP(g, -8 * s, 12 * s, 16 * s, 22 * s), '#8A5236', null);
    } else if (kind === 'baby') {
      P(() => { g.beginPath(); g.ellipse(4 * s, 12 * s, 30 * s, 20 * s, 0, 0, TAU); }, '#3A8594', '#2F7280', () => rectP(g, 10 * s, 0, 30 * s, 40 * s));
      ellP(g, -18 * s, -8 * s, 18 * s, 18 * s); paint(g, '#FCEBCB', lw);
    } else if (kind === 'money') {
      P(() => rrP(g, -38 * s, -22 * s, 76 * s, 44 * s, 6 * s), '#77CC81', '#62B26C', () => rectP(g, -38 * s, 6 * s, 76 * s, 16 * s));
      ellP(g, 0, 0, 12 * s, 12 * s); paint(g, '#FFFFFF', lw);
    }
    g.restore();
  }
  SETS.icon = (g, kind, x, y, r) => { refresh(); g.save(); milestoneIcon(g, kind, x, y, r || 50); g.restore(); };

  // ---------------------------------------------------------------- LIFE PATH (Q02 "walk through your entire life", Q04 the queue)
  // SETS.lifePath(g, o): o.milestones (icon kinds, default ['cot', 'bag', 'cap', 'office', 'rice']), o.progress 0..1 (the road draws
  // itself to there; a milestone pops as the road reaches it; default 1), o.t.
  // The result adds at(u) -> {x, y, s, a} (screen space): the road centre at u (0 = the near end, 1 = the far end), the suggested figure
  // scale there and the road's direction (radians). Anchors: start, end, m0..mN (on the road at each milestone), sign0..signN.
  // The path lies on the ground plane: world (X, Z), Z = depth, projected by proj(); its edges are offset in world space so the bends
  // stay clean in perspective. u runs by screen length (so milestones spread over the frame); a figure at depth Z has scale 0.85 / Z.
  const LP = (() => {
    const HZ = 292, F = 600, HW = 0.25;   // horizon, px per world unit at Z = 1, half the path's width
    const proj = (X, Z) => [960 + X * F / Z, HZ + 700 / Z];
    const pts = [[-1.6, 0.86], [-0.2, 1.02], [0.9, 1.12], [1.3, 1.38], [0.9, 1.66], [-0.6, 1.8], [-1.9, 2.05], [-2.2, 2.55], [-1.4, 2.95], [1.0, 3.2], [2.6, 3.7], [2.6, 4.6], [1.4, 5.6], [0.6, 7.0]];
    const N = 420, Wd = [];
    const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
    for (let i = 0; i <= N; i++) {
      const f = i / N * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), t = f - k, q = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))];
      Wd.push([0, 1].map(c => cr(q(k - 1)[c], q(k)[c], q(k + 1)[c], q(k + 2)[c], t)));
    }
    const S = [], L = [], R = [], Lg = [], Rg = [];
    for (let i = 0; i <= N; i++) {
      const a = Wd[Math.max(0, i - 1)], b = Wd[Math.min(N, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d, [X, Z] = Wd[i];
      const c = proj(X, Z); S.push([c[0], c[1], 2 * HW * F / Z]);
      L.push(proj(X + nx * HW, Z + nz * HW)); R.push(proj(X - nx * HW, Z - nz * HW));
      Lg.push(proj(X + nx * HW * 1.16, Z + nz * HW * 1.16)); Rg.push(proj(X - nx * HW * 1.16, Z - nz * HW * 1.16));
    }
    // u by screen length, starting where the path enters the frame
    const U = [0]; for (let i = 1; i <= N; i++) U.push(U[i - 1] + (S[i][1] > H + 40 || S[i][0] < -40 ? 0 : Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])));
    const tot = U[N]; for (let i = 0; i <= N; i++) U[i] /= tot;
    const at = (u) => { u = clamp(u); let i = 0; while (i < N - 1 && U[i + 1] < u) i++; const t = (u - U[i]) / ((U[i + 1] - U[i]) || 1); const p = S[i], q = S[i + 1], wp = Wd[i], wq = Wd[i + 1];
      const X = wp[0] + (wq[0] - wp[0]) * t, Z = wp[1] + (wq[1] - wp[1]) * t, c = proj(X, Z);
      return { x: c[0], y: c[1], w: 2 * HW * F / Z, Z, X, a: Math.atan2(q[1] - p[1], q[0] - p[0]), dX: wq[0] - wp[0], dZ: wq[1] - wp[1], i }; };
    // the bends (screen x turns back), where a sign can stand on the open outside of the curve
    const bends = []; for (let i = 2; i < N - 1; i++) { const d0 = S[i][0] - S[i - 1][0], d1 = S[i + 1][0] - S[i][0]; if (d0 * d1 < 0 && U[i] > 0.02 && U[i] < 0.97) bends.push({ u: U[i], dir: d0 > 0 ? 1 : -1 }); }
    return { S, U, L, R, Lg, Rg, N, at, proj, Wd, HW, bends };
  })();
  function lifeBg(g) {
    const gr = g.createLinearGradient(0, 0, 0, 330); gr.addColorStop(0, '#FCE3B8'); gr.addColorStop(1, '#FDF1D2'); g.fillStyle = gr; g.fillRect(0, 0, W, 340);
    softFill(g, 30, 'rgba(255,240,190,0.9)', () => ellP(g, 1500, 240, 120, 90));
    ellP(g, 1500, 236, 56, 56); paint(g, '#FFE08A', 0);
    for (const [cx, cy, s] of [[380, 110, 1.2], [1160, 80, 0.9], [1780, 140, 0.8]]) { g.beginPath(); g.moveTo(cx - 70 * s, cy); g.arc(cx - 40 * s, cy - 8 * s, 26 * s, Math.PI, TAU * 0.9); g.arc(cx + 4 * s, cy - 22 * s, 34 * s, Math.PI * 1.05, TAU * 0.98); g.arc(cx + 46 * s, cy - 6 * s, 22 * s, Math.PI * 1.25, TAU); g.lineTo(cx + 70 * s, cy); g.closePath(); g.fillStyle = '#FFF8E6'; g.fill(); }
    const hill = (base, amp, col, sh, seed) => { const r = rng(seed); g.beginPath(); g.moveTo(-10, H); g.lineTo(-10, base); for (let x = 0; x <= W + 200; x += 240) g.quadraticCurveTo(x + 120, base - amp * (0.6 + r() * 0.6), x + 240, base - amp * 0.2 * r()); g.lineTo(W + 10, H); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = LW.small; g.strokeStyle = INK; g.stroke(); if (sh) { g.save(); g.clip(); g.translate(0, amp * 0.5); g.fillStyle = sh; g.fill(); g.restore(); } };
    hill(320, 60, '#C9D6A6', '#BCCB97', 4); hill(380, 70, '#B5CB8A', '#A9C07E', 9); hill(470, 80, '#A3C27A', null, 13);
    rectP(g, 0, 520, W, H - 520); g.fillStyle = '#A3C27A'; g.fill();
    // little trees and bushes along the way (scaled by depth)
    const r = rng(41);
    for (let i = 0; i < 26; i++) {
      const y = 360 + Math.pow(r(), 1.4) * 680, s = 0.25 + (y - 360) / 680 * 1.1, x = r() * W;
      let onRoad = false; for (let k = 0; k <= LP.N; k += 6) { const p = LP.S[k]; if (Math.abs(p[1] - y) < 60 && Math.abs(p[0] - x) < p[2] * 0.75 + 60 * s) onRoad = true; } if (onRoad) continue;
      if (r() < 0.5) { shape(g, () => rectP(g, x - 6 * s, y - 50 * s, 12 * s, 50 * s), '#9D6B3B', LW.detail); ellP(g, x, y - 80 * s, 46 * s, 50 * s); paint(g, '#7FA24E', LW.detail); g.save(); ellP(g, x, y - 80 * s, 46 * s, 50 * s); g.clip(); ellP(g, x + 24 * s, y - 60 * s, 40 * s, 40 * s); g.fillStyle = '#6C8E42'; g.fill(); g.restore(); ellP(g, x, y - 80 * s, 46 * s, 50 * s); paint(g, null, LW.detail); }
      else { for (const [dx, rr] of [[-22, 20], [0, 28], [22, 20]]) { ellP(g, x + dx * s, y - rr * s, rr * s, rr * s); paint(g, '#8DB45A', LW.detail); } }
    }
  }
  function lifeRoad(g) {
    const { L, R, Lg, Rg, S, U, N } = LP;
    const poly = (k0, k1, A, B) => { g.beginPath(); for (let i = k0; i <= k1; i++) i === k0 ? g.moveTo(A[i][0], A[i][1]) : g.lineTo(A[i][0], A[i][1]); for (let i = k1; i >= k0; i--) g.lineTo(B[i][0], B[i][1]); g.closePath(); };
    const segs = 28, M = []; for (let i = 0; i <= N; i++) M.push([(S[i][0] * 0.4 + R[i][0] * 0.6), (S[i][1] * 0.4 + R[i][1] * 0.6)]);
    for (let sgi = segs - 1; sgi >= 0; sgi--) {
      const k0 = Math.floor(N * sgi / segs), k1 = Math.min(N, Math.floor(N * (sgi + 1) / segs) + 1);
      poly(k0, k1, Lg, Rg); paint(g, '#E2B878', 0);
      poly(k0, k1, L, R); paint(g, '#F7DCA6', 0);
      // one flat shadow shape: the right-hand half of the path
      poly(k0, k1, M, R); paint(g, '#EFCD92', 0);
      g.lineWidth = LW.small; g.strokeStyle = INK;
      for (const E of [Lg, Rg]) { g.beginPath(); for (let i = k0; i <= k1; i++) i === k0 ? g.moveTo(E[i][0], E[i][1]) : g.lineTo(E[i][0], E[i][1]); g.stroke(); }
      for (let i = k0; i < k1; i++) if (Math.floor(i / 7) % 2 === 0) line(g, S[i][0], S[i][1], S[i + 1][0], S[i + 1][1], Math.max(1.5, S[i][2] * 0.035), '#FFFFFF');
    }
  }
  function lifeSign(g, x, y, s, kind, k) {
    if (k <= 0) return;
    const e = easeOutBack(k), r = 54 * s, post = 150 * s;
    g.save(); g.translate(x, y); g.scale(0.4 + 0.6 * e, 0.4 + 0.6 * e); g.globalAlpha *= clamp(k * 3);
    ellP(g, 0, 0, 34 * s, 9 * s); g.fillStyle = 'rgba(70,90,40,0.35)'; g.fill();
    shape(g, () => rectP(g, -6 * s, -post, 12 * s, post), '#9C6A48', LW.small, '#86593C', () => rectP(g, 1 * s, -post, 5 * s, post));
    ellP(g, 0, -post - r + 6 * s, r + 7 * s, r + 7 * s); paint(g, '#F4BF54', LW.small);
    ellP(g, 0, -post - r + 6 * s, r, r); paint(g, '#FFF8EC', LW.detail);
    milestoneIcon(g, kind, 0, -post - r + 6 * s, r * 0.82);
    g.restore();
  }
  function lifeLayout(o) {
    const ms = o.milestones || ['cot', 'bag', 'cap', 'office', 'rice'], n = ms.length;
    // slots: each bend (the sign on the open outside of the curve) and the far end; extra milestones go between slots
    let slots = LP.bends.concat([{ u: 0.985, dir: 0 }]);
    while (slots.length < n) { let bi = 0, bg = 0; for (let i = 0; i < slots.length - 1; i++) if (slots[i + 1].u - slots[i].u > bg) { bg = slots[i + 1].u - slots[i].u; bi = i; } slots.splice(bi + 1, 0, { u: (slots[bi].u + slots[bi + 1].u) / 2, dir: 0 }); }
    const pick = n === slots.length ? slots : Array.from({ length: n }, (_, i) => slots[Math.round(i * (slots.length - 1) / Math.max(1, n - 1))]);
    return ms.map((kind, i) => { const sl = pick[i], p = LP.at(sl.u), sc = Math.max(0.62, Math.min(0.95, 0.9 / p.Z)), off = p.w * 0.5 * 1.25 + 40 * sc;
      let sx = p.x, sy = p.y;
      if (sl.dir) { sx += sl.dir * off; sy += 6; } else { const nx = -Math.sin(p.a), ny = Math.cos(p.a), f = ny > 0 ? -1 : 1; sx += nx * off * f; sy += ny * off * f; }
      return { kind, u: sl.u, p, sx, sy, s: sc }; });
  }
  SETS.lifePath = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), prog = o.progress == null ? 1 : clamp(o.progress);
    blit(g, xf, layer('lifePath|bg', devRes(g, xf), (lg) => lifeBg(lg)));
    const road = layer('lifePath|road', devRes(g, xf), (lg) => lifeRoad(lg));
    const M = lifeLayout(o);
    live(g, xf, (g2) => {
      if (prog >= 0.999) blit(g2, { z: 1, ox: 0, oy: 0 }, road);
      else if (prog > 0) {
        const { S, U, N } = LP; let k1 = 0; while (k1 < N && U[k1] < prog) k1++;
        g2.save(); g2.beginPath();
        // reveal mask: a fat stroke along the centreline up to the progress point
        for (let i = 0; i < k1; i++) { g2.moveTo(S[i][0] + S[i][2] * 0.75, S[i][1]); g2.arc(S[i][0], S[i][1], S[i][2] * 0.75, 0, TAU); }
        g2.clip(); blit(g2, { z: 1, ox: 0, oy: 0 }, road); g2.restore();
      }
      // far milestones first
      M.slice().sort((a, b) => a.sy - b.sy).forEach(m => lifeSign(g2, m.sx, m.sy, m.s, m.kind, clamp((prog - m.u + 0.02) / 0.08)));
    });
    const pa = (u) => { const p = LP.at(u); return { x: p.x, y: p.y, s: 0.85 / p.Z }; };
    const A = { start: pa(0.04), end: pa(0.98) };
    M.forEach((m, i) => { A['m' + i] = pa(m.u); A['sign' + i] = { x: m.sx, y: m.sy - (150 + 54) * m.s, s: m.s }; });
    return result(xf, A, A.start.y, 520, { at: (u) => { const p = LP.at(u); return { x: p.x * xf.z + xf.ox, y: p.y * xf.z + xf.oy, s: 0.85 / p.Z * xf.z, a: p.a }; }, milestones: M.map(m => ({ kind: m.kind, u: m.u })) });
  };

  // ---------------------------------------------------------------- LAB (Q02 "experiment / scientists")
  // SETS.lab(g, o): o.t (bubbles). Anchors: scientistL, scientistR, subject (centre), bench (worktop centre), board, beaker, left, center, right.
  const LB = { FY: 820, wall: '#E3F0E8', wallSh: '#CBE0D4', tile: '#F7FBF8', tileLine: '#D3E3DA', floor: '#DCCFBF', floorAlt: '#D4C6B5', floorLine: '#BDAE9C', floorSh: '#A99A88', cab: '#B6CEE6', cabSh: '#9DB8D4', top: '#4A4E58', topSh: '#3C4049' };
  function flask(g, x, by, w, h, liq, kind) {
    const neck = w * 0.26;
    const R = w / 2, cy = by - R, dl = Math.asin(Math.min(0.95, neck / w));
    const path = kind === 'round' ? () => { g.beginPath(); g.moveTo(x - neck / 2, by - h); g.lineTo(x - neck / 2, cy - R * Math.cos(dl)); g.arc(x, cy, R, -Math.PI / 2 - dl, -Math.PI / 2 + dl, true); g.lineTo(x + neck / 2, by - h); g.closePath(); }
      : kind === 'beaker' ? () => { g.beginPath(); g.moveTo(x - w / 2, by - h); g.lineTo(x - w / 2, by - 6); g.quadraticCurveTo(x - w / 2, by, x - w / 2 + 6, by); g.lineTo(x + w / 2 - 6, by); g.quadraticCurveTo(x + w / 2, by, x + w / 2, by - 6); g.lineTo(x + w / 2, by - h); g.closePath(); }
      : () => { g.beginPath(); g.moveTo(x - neck / 2, by - h); g.lineTo(x - neck / 2, by - h * 0.6); g.lineTo(x - w / 2, by - 8); g.quadraticCurveTo(x - w / 2, by, x - w / 2 + 8, by); g.lineTo(x + w / 2 - 8, by); g.quadraticCurveTo(x + w / 2, by, x + w / 2, by - 8); g.lineTo(x + neck / 2, by - h * 0.6); g.lineTo(x + neck / 2, by - h); g.closePath(); };
    path(); paint(g, 'rgba(236,246,248,0.85)', 0);
    clipDo(g, path, () => { rectP(g, x - w, by - h * 0.42, w * 2, h); paint(g, liq, 0); rectP(g, x - w, by - h * 0.42, w * 2, 6); paint(g, 'rgba(255,255,255,0.45)', 0); polyP(g, [x + w * 0.1, by - h, x + w * 0.24, by - h, x + w * 0.06, by, x - w * 0.08, by]); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill(); });
    path(); paint(g, null, LW.small);
  }
  function labStatic(g, o) {
    const P = LB, FY = P.FY;
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 960, vpy: 280, step: 200, h0: 36 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    rectP(g, 0, 440, W, 166); paint(g, P.tile, 0);
    g.strokeStyle = P.tileLine; g.lineWidth = 2.5; g.beginPath(); for (let y = 440; y <= 606; y += 42) { g.moveTo(0, y); g.lineTo(W, y); } for (let x = 0; x <= W; x += 56) { g.moveTo(x, 440); g.lineTo(x, 606); } g.stroke();
    line(g, 0, 440, W, 440, LW.detail);
    // shelves with bottles and jars (blank labels)
    for (const sy of [210, 330]) { shape(g, () => rectP(g, 110, sy, 820, 18), '#F4F1EA', LW.small, '#DCD6CA', () => rectP(g, 110, sy + 10, 820, 8)); }
    const r = rng(11);
    for (const sy of [210, 330]) { let x = 130; while (x < 900) { const w = 40 + r() * 30, h = 50 + r() * 50, c = ['#9C5A3C', '#7BAFE1', '#F4F1EA', '#77CC81', '#E98A3C', '#B07BD0'][Math.floor(r() * 6)]; shape(g, () => rrP(g, x, sy - h, w, h, 6), c, LW.detail, dark(c, 0.86), () => rectP(g, x + w * 0.7, sy - h, w * 0.3, h)); rrP(g, x + 6, sy - h * 0.62, w - 12, h * 0.3, 3); paint(g, '#FFFFFF', 1.4); shape(g, () => rrP(g, x + w * 0.2, sy - h - 10, w * 0.6, 12, 3), '#4A4E58', LW.detail); x += w + 14; } }
    // whiteboard with diagrams (no text)
    shape(g, () => rectP(g, 1130, 130, 660, 300), '#FFFFFF', LW.big, '#EEF2F4', () => polyP(g, [1130, 400, 1790, 400, 1790, 430, 1130, 430]));
    rectP(g, 1130, 130, 660, 300); paint(g, null, LW.big);
    shape(g, () => rectP(g, 1110, 430, 700, 14), '#C9CED3', LW.small);
    g.lineWidth = 4; g.strokeStyle = '#3E7FB8';
    const mol = [[1230, 230], [1300, 190], [1370, 230], [1370, 310], [1300, 350], [1230, 310]];
    g.beginPath(); mol.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(1370, 230); g.lineTo(1430, 196); g.moveTo(1230, 310); g.lineTo(1180, 340); g.stroke();
    for (const [mx, my, c] of [[1430, 196, '#E5534B'], [1180, 340, '#E5534B'], [1300, 190, '#3E7FB8']]) { ellP(g, mx, my, 14, 14); paint(g, c, 2.5); }
    g.strokeStyle = '#2E3038'; g.beginPath(); g.moveTo(1500, 180); g.lineTo(1500, 380); g.lineTo(1740, 380); g.stroke();
    g.strokeStyle = '#E5534B'; g.beginPath(); g.moveTo(1510, 360); g.bezierCurveTo(1580, 350, 1600, 220, 1720, 200); g.stroke();
    g.strokeStyle = '#77CC81'; g.beginPath(); g.moveTo(1510, 370); g.lineTo(1720, 300); g.stroke();
    wallBand(g, P.wall, P.wallSh, [0, 0, W, 440], [-20, 120, 600, 30, 1300, 30, W + 20, 120]);
    softFill(g, 40, 'rgba(255,240,206,0.35)', () => ellP(g, 960, 300, 700, 260), 'screen');
    line(g, 0, FY, W, FY, LW.arch);
    // the bench: cabinets, a dark worktop, glassware, a microscope, a rack of test tubes
    floorShadow(g, 960, 830, 960, 12, P.floorSh, 5);
    shape(g, () => rectP(g, 40, 622, 1840, 196), P.cab, LW.big, P.cabSh, () => rectP(g, 40, 622, 1840, 20));
    for (let x = 60; x < 1860; x += 230) { shape(g, () => rectP(g, x, 652, 210, 150), P.cab, LW.small, P.cabSh, () => rectP(g, x, 652, 210, 10)); shape(g, () => rrP(g, x + 70, 664, 70, 12, 6), '#F4F7F8', LW.detail); }
    shape(g, () => rrP(g, 24, 600, 1872, 26, 5), P.top, LW.big, P.topSh, () => rectP(g, 24, 614, 1872, 12));
    // microscope
    shape(g, () => rrP(g, 240, 584, 130, 18, 6), '#F4F7F8', LW.small, '#DCE3E8', () => rectP(g, 240, 594, 130, 8));
    g.beginPath(); g.moveTo(336, 588); g.quadraticCurveTo(370, 520, 330, 450); g.lineWidth = 26 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 26; g.strokeStyle = '#F4F7F8'; g.stroke();
    shape(g, () => rectP(g, 250, 530, 90, 12), '#C9CED3', LW.detail);
    g.save(); g.translate(300, 470); g.rotate(-0.5); shape(g, () => rrP(g, -16, -70, 32, 110, 10), '#3A8594', LW.small, '#2F7280', () => rectP(g, 4, -80, 16, 130)); shape(g, () => rrP(g, -12, -92, 24, 24, 5), '#2E3038', LW.detail); g.restore();
    // rack of test tubes
    shape(g, () => rectP(g, 470, 560, 200, 16), '#F4F1EA', LW.small); shape(g, () => rectP(g, 470, 590, 200, 10), '#F4F1EA', LW.small);
    for (const lx of [478, 654]) shape(g, () => rectP(g, lx, 560, 8, 40), '#F4F1EA', LW.detail);
    ['#E5534B', '#F4BF54', '#77CC81', '#7BAFE1', '#B07BD0'].forEach((c, i) => { const tx = 500 + i * 34; rrP(g, tx - 10, 500, 20, 96, 10); paint(g, 'rgba(236,246,248,0.9)', 0); clipDo(g, () => rrP(g, tx - 10, 500, 20, 96, 10), () => { rectP(g, tx - 12, 540 + i * 4, 24, 70); paint(g, c, 0); }); rrP(g, tx - 10, 500, 20, 96, 10); paint(g, null, LW.detail); });
    shape(g, () => rectP(g, 470, 560, 200, 16), '#F4F1EA', LW.small);
    flask(g, 790, 600, 120, 160, '#5FB0B5', 'conical');
    flask(g, 920, 600, 90, 120, '#F4BF54', 'conical');
    flask(g, 1060, 600, 110, 130, '#E37F78', 'beaker');
    // a round flask on a ring stand over a little burner
    shape(g, () => rrP(g, 1220, 590, 150, 12, 4), '#5A5E66', LW.small);
    shape(g, () => rectP(g, 1350, 360, 10, 232), '#8A8F96', LW.small);
    line(g, 1355, 470, 1300, 470, 5); ellP(g, 1280, 470, 34, 8); paint(g, null, 3);
    flask(g, 1280, 470, 96, 150, '#77CC81', 'round');
    shape(g, () => rrP(g, 1262, 540, 36, 50, 6), '#3A8594', LW.small);
    shape(g, () => { g.beginPath(); g.moveTo(1280, 540); g.quadraticCurveTo(1262, 516, 1280, 492); g.quadraticCurveTo(1298, 516, 1280, 540); g.closePath(); }, '#7BAFE1', LW.detail);
    // a clipboard hanging and a little plant on the right end
    plant(g, 1700, 600, 0.8, { kind: 'small', pot: X.terracotta, potSh: X.terracottaSh });
    shape(g, () => rrP(g, 1520, 500, 80, 100, 6), '#876245', LW.small); shape(g, () => rectP(g, 1530, 512, 60, 80), '#FFFFFF', LW.detail); shape(g, () => rrP(g, 1544, 494, 32, 14, 4), '#A9ADB2', LW.detail);
    for (let i = 0; i < 4; i++) rectP(g, 1538, 530 + i * 14, 40 - (i % 2) * 12, 5), paint(g, '#C9CED3', 0);
  }
  function labAnchors() {
    return { scientistL: { x: 540, y: 985, s: 1 }, scientistR: { x: 1390, y: 985, s: 1 }, subject: { x: 960, y: 985, s: 1 }, bench: { x: 960, y: 600, s: 1 }, board: { x: 1460, y: 280, s: 1 }, beaker: { x: 1060, y: 540, s: 1 },
      left: { x: 360, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 }, right: { x: 1560, y: 990, s: 1.02 } };
  }
  SETS.lab = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('lab', devRes(g, xf), (lg) => labStatic(lg, o)));
    live(g, xf, (g2) => {
      const t = o.t || 0, r = rng(5);
      for (let i = 0; i < 7; i++) { const ph = (t * (0.5 + r() * 0.5) + r()) % 1, bx = 1020 + r() * 80, by = 596 - ph * 50; ellP(g2, bx + Math.sin(ph * 9 + i) * 4, by, 4 + r() * 4, 4 + r() * 4); g2.fillStyle = 'rgba(255,255,255,' + (0.85 * Math.sin(ph * Math.PI)).toFixed(2) + ')'; g2.fill(); }
      for (let i = 0; i < 4; i++) { const ph = (t * 0.6 + i / 4) % 1; ellP(g2, 1280 + Math.sin(ph * 7 + i) * 10, 420 - ph * 60, 6 * (1 - ph * 0.5), 6 * (1 - ph * 0.5)); g2.fillStyle = 'rgba(255,255,255,' + (0.8 * Math.sin(ph * Math.PI)).toFixed(2) + ')'; g2.fill(); }
    });
    return result(xf, labAnchors(), 990, LB.FY);
  };
  SETS.labFront = function (g, o) { o = o || {}; return result(camXf(o.cam), labAnchors(), 990, LB.FY); };

  // ---------------------------------------------------------------- COURTROOM (Q03 "if the small one cries, you did it")
  // A living-room corner turned court: Mum's bench (a raised desk with a cloth, a sound block for the wooden spoon, case files), Dad's
  // high-back chair behind it, a little dock for the accused (left), the sofa as the jury box (right). Home palette; o.tod as home.
  // Anchors: judge (standing behind the bench; the bench hides the legs), judgeSeat (sitting in the chair), gavel (the sound block),
  // accused (standing in the dock), juryL, juryR (sofa seats), evidence, left, center, right. SETS.courtroomFront: the bench and the dock
  // (o.parts), and o.evidence (true or {text: 'EVIDENCE', k, x, y}): an empty evidence tray on a stand with a 72 px tag.
  function courtBench(g, P) {
    shape(g, () => rectP(g, 690, 556, 540, 344), P.wood, LW.big, P.woodSh, () => rectP(g, 1170, 556, 60, 344));
    for (const [px, pw] of [[724, 220], [976, 220]]) { shape(g, () => rectP(g, px, 640, pw, 220), P.woodLt, LW.small, P.woodLtSh, () => rectP(g, px, 640, pw, 14)); rectP(g, px + 20, 664, pw - 40, 172); paint(g, null, LW.detail); }
    shape(g, () => rrP(g, 670, 532, 580, 28, 6), P.woodLt, LW.big, P.woodLtSh, () => rectP(g, 670, 548, 580, 12));
    shape(g, () => { g.beginPath(); g.moveTo(760, 556); g.lineTo(1160, 556); g.lineTo(1160, 610); for (let i = 7; i >= 0; i--) g.arc(760 + (i + 0.5) * 50, 610, 25, 0, Math.PI, false); g.closePath(); }, '#3A8594', LW.small, '#2F7280', () => rectP(g, 760, 556, 400, 14));
    shape(g, () => { g.beginPath(); g.ellipse(960, 640, 34, 34, 0, 0, TAU); }, '#F4BF54', LW.small, '#DCA640', () => rectP(g, 960, 600, 40, 80));
    ellP(g, 960, 640, 18, 18); paint(g, '#FFF4E3', LW.detail);
    // case files, a glass of water, the sound block
    for (let i = 0; i < 4; i++) shape(g, () => rectP(g, 730 + i * 3, 516 - i * 10, 150, 12), ['#F4F1EA', '#F4BF54', '#FFFFFF', '#7BAFE1'][i], LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(900, 532); g.lineTo(930, 532); g.lineTo(934, 488); g.lineTo(896, 488); g.closePath(); }, 'rgba(220,240,246,0.95)', LW.detail);
    rectP(g, 898, 506, 34, 24); g.fillStyle = 'rgba(123,175,225,0.5)'; g.fill();
    shape(g, () => rrP(g, 1080, 512, 90, 22, 5), '#7A4B32', LW.small, '#66402B', () => rectP(g, 1080, 524, 90, 10));
  }
  function courtDock(g, P) {
    shape(g, () => rectP(g, 230, 760, 330, 160), P.woodLt, LW.big, P.woodLtSh, () => rectP(g, 520, 760, 40, 160));
    for (let x = 262; x < 540; x += 46) shape(g, () => rectP(g, x, 790, 22, 110), P.wood, LW.detail);
    shape(g, () => rrP(g, 214, 740, 362, 26, 8), P.wood, LW.big, P.woodSh, () => rectP(g, 214, 754, 362, 12));
  }
  function courtStatic(g, o, tod) {
    const P = HM, FY = P.FY, T = HOME_TOD[tod];
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 960, vpy: 280, step: 200, h0: 36 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    rectP(g, -10, FY - 18, W + 20, 18); paint(g, P.woodLt, LW.detail);
    homeWindow(g, 1480, 170, 300, 280, T.sky, P);
    clockFaceRim(g, 960, 130, 60, '#C98A3E', mix(P.wall, P.wallSh, 0.9));
    photo(g, 380, 190, 180, 150, 'family', { frame: '#C98A3E' });
    photo(g, 600, 230, 100, 120, 'grad', { frame: '#9C6A48', bg: '#E7C9A0' });
    wallBand(g, P.wall, P.wallSh, [0, 0, W, FY], [-20, 130, 600, 40, 1300, 40, W + 20, 130]);
    line(g, 0, FY, W, FY, LW.arch);
    shape(g, () => polyP(g, [560, 880, 1360, 880, 1460, H + 10, 460, H + 10]), P.rugBorder, LW.small);
    shape(g, () => polyP(g, [590, 892, 1330, 892, 1418, H + 10, 502, H + 10]), P.rug, LW.detail, P.rugSh, () => polyP(g, [590, 892, 1330, 892, 1336, 906, 586, 906]));
    // Dad's high-back chair behind the bench
    shape(g, () => { g.beginPath(); g.moveTo(820, 620); g.lineTo(820, 380); g.quadraticCurveTo(820, 300, 960, 296); g.quadraticCurveTo(1100, 300, 1100, 380); g.lineTo(1100, 620); g.closePath(); }, P.sofa, LW.big, P.sofaMid, () => rectP(g, 1050, 290, 60, 340));
    for (const bx of [880, 960, 1040]) for (const by of [380, 450]) { ellP(g, bx, by, 6, 6); paint(g, P.sofaSh, LW.detail); }
    doily(g, 960, 318, 140, 40, P.lace);
    homeSofa(g, 1360, 2020, P, 2);
    courtBench(g, P);
    courtDock(g, P);
    if (tod !== 'day') { if (tod === 'night') grade(g, 960, 200, 60, 1500, NIGHT); else grade(g, 960, 200, 80, 1500, EVE); homeWindowGlass(g, 1480, 170, 300, 280, 20, 18, T.sky, tod === 'night' ? '#3B3437' : '#5A504C'); }
  }
  function courtAnchors() {
    return { judge: { x: 960, y: 905, s: 1 }, judgeSeat: { x: 960, y: 640, s: 1 }, gavel: { x: 1125, y: 512, s: 1 }, accused: { x: 395, y: 985, s: 1 },
      juryL: { x: 1570, y: 738, s: 1 }, juryR: { x: 1810, y: 738, s: 1 }, evidence: { x: 1480, y: 470, s: 1 }, left: { x: 330, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 }, right: { x: 1560, y: 990, s: 1.02 } };
  }
  SETS.courtroom = function (g, o) {
    o = o || {}; const tod = HOME_TOD[o.tod] ? o.tod : 'day', xf = camXf(o.cam);
    blit(g, xf, layer('courtroom|' + tod, devRes(g, xf), (lg) => courtStatic(lg, o, tod)));
    live(g, xf, (g2) => clockHands(g2, 960, 130, 60, o.clock != null ? o.clock : 18.6));
    return result(xf, courtAnchors(), 990, HM.FY, { tint: HOME_TOD[tod].tint });
  };
  // the evidence box: an empty white tray on a stand with a big EVIDENCE tag (o.evidence: true | {text, k, x, y}); text 72 px
  function evidenceBox(g, ev) {
    const k = ev.k == null ? 1 : clamp(ev.k); if (k <= 0) return;
    const x = ev.x == null ? 1480 : ev.x, y = ev.y == null ? 470 : ev.y, e = easeOutBack(k), text = ev.text == null ? 'EVIDENCE' : String(ev.text);
    g.save(); g.translate(x, y); g.scale(e, e); g.globalAlpha *= clamp(k * 3);
    shape(g, () => rectP(g, -8, 70, 16, 140), '#8A8F96', LW.small); shape(g, () => rrP(g, -70, 204, 140, 18, 8), '#8A8F96', LW.small);
    rrP(g, -186, -66, 384, 150, 22); g.fillStyle = 'rgba(70,32,16,0.2)'; g.fill();
    shape(g, () => rrP(g, -192, -76, 384, 150, 22), '#FFFFFF', LW.frame - 1, '#E3E8EE', () => rectP(g, -192, 40, 384, 40));
    g.save(); g.setLineDash([16, 12]); rrP(g, -150, -42, 300, 84, 14); g.lineWidth = 4; g.strokeStyle = '#B9C0C8'; g.stroke(); g.restore();
    g.font = font(1000, 72); const tw = g.measureText(text).width;
    shape(g, () => rrP(g, -tw / 2 - 30, -196, tw + 60, 104, 18), '#F4BF54', LW.frame - 1, '#DCA640', () => rectP(g, -tw / 2 - 30, -112, tw + 60, 20));
    g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, -142);
    g.restore();
  }
  SETS.courtroomFront = function (g, o) {
    o = o || {}; const tod = HOME_TOD[o.tod] ? o.tod : 'day', xf = camXf(o.cam);
    const parts = o.parts || ['bench', 'dock'];
    blit(g, xf, layer('courtroomFront|' + tod + '|' + parts.join(','), devRes(g, xf), (lg) => {
      if (parts.includes('bench')) courtBench(lg, HM); if (parts.includes('dock')) courtDock(lg, HM);
      if (tod !== 'day') maskedPass(lg, (g2) => { if (tod === 'night') grade(g2, 960, 200, 60, 1500, NIGHT); else grade(g2, 960, 200, 80, 1500, EVE); });
    }), null, { x: 200, y: 480, w: 1060, h: 450 });
    if (o.evidence) live(g, xf, (g2) => evidenceBox(g2, o.evidence === true ? {} : o.evidence));
    return result(xf, courtAnchors(), 990, HM.FY);
  };

  // ---------------------------------------------------------------- PODIUM (Q06 "you are the United Nations")
  // A lectern on a carpeted stage with plain coloured flags (no real flags), a medallion of plain rings. o.t waves the flags.
  // Anchors: speaker (standing behind the lectern; legs hidden), lectern (its top), mic, left, right (the two sides), center.
  // SETS.podiumFront: the lectern.
  const PD = { FY: 800, wall: '#C9DDEA', wallSh: '#B3CDDF', carpet: '#4F86A6', carpetSh: '#43748F', wood: '#9C6A48', woodSh: '#86593C', gold: '#F4BF54', goldSh: '#DCA640' };
  const FLAGS = [['#3A8594', 240], ['#F4BF54', 420], ['#E37F78', 600], ['#7BAFE1', 1320], ['#77CC81', 1500], ['#B07BD0', 1680]];
  function lectern(g) {
    const P = PD;
    shape(g, () => polyP(g, [870, 600, 1050, 600, 1080, 910, 840, 910]), P.wood, LW.big, P.woodSh, () => polyP(g, [1010, 600, 1050, 600, 1080, 910, 1036, 910]));
    ellP(g, 960, 720, 46, 46); paint(g, P.gold, LW.small); ellP(g, 960, 720, 30, 30); paint(g, '#FFF4E3', LW.detail); ellP(g, 960, 720, 14, 14); paint(g, P.gold, LW.detail);
    shape(g, () => polyP(g, [826, 560, 1094, 560, 1110, 604, 810, 604]), mix(P.wood, '#FFFFFF', 0.12), LW.big, P.woodSh, () => polyP(g, [810, 594, 1110, 594, 1110, 604, 810, 604]));
    g.beginPath(); g.moveTo(1040, 562); g.quadraticCurveTo(1060, 500, 1010, 470); g.lineWidth = 5 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#5A5E66'; g.stroke();
    g.save(); g.translate(1006, 466); g.rotate(-0.8); shape(g, () => rrP(g, -12, -22, 24, 40, 12), '#2E3038', LW.detail); g.restore();
    shape(g, () => { g.beginPath(); g.moveTo(860, 560); g.lineTo(886, 560); g.lineTo(890, 526); g.lineTo(856, 526); g.closePath(); }, 'rgba(220,240,246,0.95)', LW.detail);
  }
  function podiumStatic(g) {
    const P = PD, FY = P.FY;
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    g.strokeStyle = rgba(INK, 0.22); g.lineWidth = 2.5; g.beginPath(); for (let x = 120; x < W; x += 240) { g.moveTo(x, 0); g.lineTo(x, FY); } g.stroke();
    // a medallion of plain rings
    ellP(g, 960, 270, 170, 170); paint(g, P.gold, LW.big); ellP(g, 960, 270, 140, 140); paint(g, '#FFF4E3', LW.small);
    for (const rr of [110, 80]) { ellP(g, 960, 270, rr, rr); g.lineWidth = 4; g.strokeStyle = P.goldSh; g.stroke(); }
    ellP(g, 960, 270, 44, 44); paint(g, PD.gold, LW.small);
    wallBand(g, P.wall, P.wallSh, [0, 0, W, FY], [-20, 140, 600, 40, 1300, 40, W + 20, 140]);
    softFill(g, 60, 'rgba(255,244,214,0.45)', () => ellP(g, 960, 420, 520, 320), 'screen');
    // stage and carpet
    rectP(g, 0, FY, W, H - FY); paint(g, P.carpet, 0);
    softFill(g, 30, 'rgba(255,244,214,0.18)', () => ellP(g, 960, 930, 620, 110), 'screen');
    rectP(g, 0, FY, W, 18); paint(g, P.carpetSh, 0);
    line(g, 0, FY, W, FY, LW.arch);
    for (const [, x] of FLAGS) { floorShadow(g, x, 832, 44, 8, P.carpetSh, 3); shape(g, () => rrP(g, x - 26, 812, 52, 18, 6), P.gold, LW.small); shape(g, () => rectP(g, x - 5, 160, 10, 656), '#C9CED3', LW.small, '#A9B0B8', () => rectP(g, x + 1, 160, 4, 656)); ellP(g, x, 152, 12, 12); paint(g, P.gold, LW.small); }
    floorShadow(g, 960, 915, 170, 14, P.carpetSh, 5);
  }
  function flagCloth(g, x, col, t, i) {
    const w = 150, h = 112, y = 172, ph = t * 2.2 + i * 1.3, wv = (u) => Math.sin(ph + u * 3.2) * 9 * u;
    const path = () => { g.beginPath(); g.moveTo(x + 5, y); for (let k = 1; k <= 6; k++) { const u = k / 6; g.lineTo(x + 5 + w * u, y + wv(u)); } g.lineTo(x + 5 + w, y + h + wv(1)); for (let k = 5; k >= 0; k--) { const u = k / 6; g.lineTo(x + 5 + w * u, y + h + wv(u) + u * 6); } g.closePath(); };
    path(); paint(g, col, 0);
    clipDo(g, path, () => { g.fillStyle = dark(col, 0.88); g.beginPath(); g.moveTo(x, y + h * 0.62); for (let k = 0; k <= 6; k++) { const u = k / 6; g.lineTo(x + 5 + w * u, y + h * 0.62 + wv(u) + Math.sin(ph * 0.7 + u * 4) * 8); } g.lineTo(x + w + 20, y + h + 40); g.lineTo(x, y + h + 40); g.closePath(); g.fill(); });
    path(); paint(g, null, LW.small);
  }
  function podiumAnchors() { return { speaker: { x: 960, y: 905, s: 1 }, lectern: { x: 960, y: 560, s: 1 }, mic: { x: 1006, y: 466, s: 1 }, left: { x: 470, y: 990, s: 1.02 }, right: { x: 1450, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 } }; }
  SETS.podium = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('podium', devRes(g, xf), (lg) => podiumStatic(lg)));
    live(g, xf, (g2) => FLAGS.forEach(([c, x], i) => flagCloth(g2, x, c, o.t || 0, i)));
    return result(xf, podiumAnchors(), 990, PD.FY);
  };
  SETS.podiumFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('podiumFront', devRes(g, xf), (lg) => lectern(lg)), null, { x: 790, y: 440, w: 340, h: 480 });
    return result(xf, podiumAnchors(), 990, PD.FY);
  };

  // ---------------------------------------------------------------- BANK COUNTER (Q05 "you are now the family bank")
  // SETS.bankCounter(g, o): the teller's counter with a glass screen (right), the queue rope behind the queue (left), a bank clock, a
  // savings poster (coins, no text). Anchors: teller (standing behind the counter; legs hidden), window (the opening in the glass),
  // counter (counter top at the window), q1..q5 (queue places, q1 at the window; queuers face right), left, center, right.
  // SETS.bankCounterFront(g, o): the counter front and the glass screen, then the signs: o.signs = [{text, k, color}] (up to 3 plaques
  // stacked on the counter front, right-aligned to x 1810, sized to their text (up to ~22 characters); color fills the plaque, e.g.
  // '#E5534B' for CLOSED; k 0..1 pops each in) and/or o.sign = 'text' (a desk sign on the counter, o.signK, o.signColor). Text 60 px.
  const BK = { FY: 820, wall: '#F3E4C8', wallSh: '#E3CDA8', band: '#3A8594', floor: '#E9D9BF', floorAlt: '#E1CFB2', floorLine: '#CDB894', floorSh: '#BBA37E', counter: '#3A8594', counterSh: '#2F7280', top: '#F3EEE6', topSh: '#DCD3C6', glass: 'rgba(200,232,240,0.32)' };
  function bankCounterPiece(g) {
    const P = BK;
    shape(g, () => rectP(g, 990, 636, 940, 270), P.counter, LW.big, P.counterSh, () => rectP(g, 990, 636, 940, 24));
    for (let x = 1020; x < 1920; x += 230) { shape(g, () => rectP(g, x, 680, 200, 196), mix(P.counter, '#FFFFFF', 0.1), LW.small, P.counterSh, () => rectP(g, x, 680, 200, 14)); rectP(g, x + 16, 700, 168, 8); paint(g, '#F4BF54', LW.detail); }
    shape(g, () => rrP(g, 970, 606, 970, 34, 6), P.top, LW.big, P.topSh, () => rectP(g, 970, 624, 970, 16));
    // the glass screen with an arched window and a slot
    const gl = () => { g.beginPath(); g.rect(1000, 230, 920, 376); g.moveTo(1180, 606); g.lineTo(1180, 400); g.arc(1300, 400, 120, Math.PI, 0); g.lineTo(1420, 606); g.closePath(); };
    gl(); g.fillStyle = P.glass; g.fill('evenodd');
    clipDo(g, gl, () => { g.fillStyle = 'rgba(255,255,255,0.4)'; for (const [a, w] of [[1060, 30], [1110, 12], [1520, 36], [1580, 14]]) { polyP(g, [a, 230, a + w, 230, a + w - 140, 606, a - 140, 606]); g.fill(); } }, true);
    g.beginPath(); g.moveTo(1000, 606); g.lineTo(1000, 230); g.lineTo(1920, 230); g.moveTo(1180, 606); g.lineTo(1180, 400); g.arc(1300, 400, 120, Math.PI, 0); g.lineTo(1420, 606); g.lineWidth = LW.small; g.strokeStyle = INK; g.stroke();
    for (const x of [1000, 1640]) shape(g, () => rectP(g, x - 8, 222, 16, 386), '#C9CED3', LW.small);
    shape(g, () => rectP(g, 990, 214, 940, 18), '#C9CED3', LW.small);
    shape(g, () => rrP(g, 1230, 590, 140, 16, 6), '#9AA3AA', LW.detail);
  }
  function bankStatic(g) {
    const P = BK, FY = P.FY;
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 960, vpy: 280, step: 200, h0: 36 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    shape(g, () => rectP(g, -10, 580, W + 20, 40), P.band, LW.small, dark(P.band, 0.88), () => rectP(g, -10, 606, W + 20, 14));
    rectP(g, -10, FY - 18, W + 20, 18); paint(g, '#D9C29C', LW.detail);
    clockFaceRim(g, 1460, 130, 56, '#A3ADB8', mix(P.wall, P.wallSh, 0.9));
    // savings poster: a stack of coins and a plant, no text
    shape(g, () => rectP(g, 280, 150, 260, 320), '#FFFDF6', LW.small, '#EFE6D6', () => rectP(g, 510, 150, 30, 320));
    clipDo(g, () => rectP(g, 298, 168, 224, 284), () => { g.fillStyle = '#BFE3E0'; g.fillRect(298, 168, 224, 284); ellP(g, 410, 470, 170, 80); g.fillStyle = '#9DCFC6'; g.fill(); });
    for (let i = 0; i < 6; i++) shape(g, () => { g.beginPath(); g.ellipse(380, 400 - i * 22, 52, 14, 0, 0, TAU); }, '#F4BF54', LW.detail, '#DCA640', () => rectP(g, 380, 400 - i * 22, 60, 20));
    leaf(g, 450, 400, -1.4, 80, 14, '#87A26A', '#6F8C57', 2); leaf(g, 450, 360, -0.6, 60, 12, '#87A26A', '#6F8C57', 2);
    rectP(g, 298, 168, 224, 284); paint(g, null, LW.detail);
    wallBand(g, P.wall, P.wallSh, [0, 0, W, 580], [-20, 120, 600, 30, 1300, 30, W + 20, 120]);
    softFill(g, 30, 'rgba(255,248,226,0.3)', () => ellP(g, 700, 420, 520, 260), 'screen');
    line(g, 0, FY, W, FY, LW.arch);
    plant(g, 880, 876, 0.85, { pot: '#B6D0EA', potSh: '#9DB8D4' }); floorShadow(g, 880, 880, 80, 10, P.floorSh, 4);
    // queue rope on its posts (behind the queue)
    const posts = [110, 370, 630];
    posts.forEach(x => { floorShadow(g, x, 884, 40, 8, P.floorSh, 3); shape(g, () => { g.beginPath(); g.ellipse(x, 876, 36, 10, 0, 0, TAU); }, '#C9CED3', LW.small); shape(g, () => rectP(g, x - 6, 520, 12, 356), '#D8DDE2', LW.small, '#B9C0C8', () => rectP(g, x + 1, 520, 5, 356)); ellP(g, x, 516, 12, 12); paint(g, '#D8DDE2', LW.small); });
    for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; g.beginPath(); g.moveTo(a, 530); g.quadraticCurveTo((a + b) / 2, 600, b, 530); g.lineWidth = 12 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = '#B9473F'; g.stroke(); }
    bankCounterPiece(g);
  }
  function bankAnchors() {
    return { teller: { x: 1300, y: 905, s: 1 }, window: { x: 1300, y: 470, s: 1 }, counter: { x: 1300, y: 606, s: 1 },
      q1: { x: 1060, y: 985, s: 1 }, q2: { x: 820, y: 985, s: 1 }, q3: { x: 590, y: 985, s: 1 }, q4: { x: 360, y: 985, s: 1 }, q5: { x: 130, y: 985, s: 1 },
      sign0: { x: 1810, y: 688, s: 1 }, sign1: { x: 1810, y: 776, s: 1 }, sign2: { x: 1810, y: 864, s: 1 }, signDesk: { x: 1560, y: 606, s: 1 },
      left: { x: 360, y: 990, s: 1.02 }, center: { x: 900, y: 990, s: 1.02 }, right: { x: 1560, y: 990, s: 1.02 } };
  }
  // a desk sign on a little stand (standing on y), or a plaque fixed to the counter front (centred on y). align 'right': x is the right
  // edge. col = the plaque's fill (default cream); dark fills get white text. Text 60 px (letters ~42 px tall); the plaque sizes to it.
  function signHolder(g, x, y, text, k, plaque, col, align) {
    if (!(k > 0)) return;
    const e = easeOutBack(k), fill = col || '#FFFDF6', c = hex(fill), darkFill = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 < 0.6;
    g.save(); g.font = font(900, 60); const tw = g.measureText(text).width, w = tw + 56, h = 80, top = plaque ? -h / 2 : -h - 14;
    g.translate(align === 'right' ? x - w / 2 : x, y); g.scale(e, e); g.globalAlpha *= clamp(k * 3);
    if (!plaque) shape(g, () => polyP(g, [-30, 0, 30, 0, 18, -16, -18, -16]), '#C9CED3', LW.detail);
    rrP(g, -w / 2 + 6, top + 8, w, h, 12); g.fillStyle = 'rgba(70,32,16,0.2)'; g.fill();
    shape(g, () => rrP(g, -w / 2, top, w, h, 12), fill, LW.small, dark(fill, 0.9), () => rectP(g, -w / 2, top + h - 12, w, 12));
    g.fillStyle = darkFill ? '#FFFFFF' : '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, top + h / 2 - 2);
    if (plaque) for (const sx of [-1, 1]) { ellP(g, sx * (w / 2 - 14), top + 14, 4, 4); g.fillStyle = darkFill ? 'rgba(255,255,255,0.7)' : '#9AA3AA'; g.fill(); }
    g.restore();
  }
  SETS.bankCounter = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('bankCounter', devRes(g, xf), (lg) => bankStatic(lg)));
    live(g, xf, (g2) => clockHands(g2, 1460, 130, 56, o.clock != null ? o.clock : 9.1));
    return result(xf, bankAnchors(), 990, BK.FY);
  };
  SETS.bankCounterFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('bankCounterFront', devRes(g, xf), (lg) => bankCounterPiece(lg)), null, { x: 960, y: 200, w: 960, h: 720 });
    const A = bankAnchors(), at = [A.sign0, A.sign1, A.sign2];
    live(g, xf, (g2) => {
      if (o.sign) signHolder(g2, A.signDesk.x, A.signDesk.y, String(o.sign), o.signK == null ? 1 : o.signK, false, o.signColor);
      // plaques: stacked on the counter front under the window (clear of the teller), right-aligned to x 1810 (inside title-safe at zoom 1,
      // and inside the frame for any camera that keeps x 1920 in view); each sizes to its text and may carry its own color
      (o.signs || []).slice(0, 3).forEach((s, i) => signHolder(g2, s.right || at[i].x, at[i].y, String(s.text || ''), s.k == null ? 1 : s.k, true, s.color, 'right'));
    });
    return result(xf, A, 990, BK.FY);
  };

  // ---------------------------------------------------------------- DOORS (Q04 "Doctor, lawyer, engineer ... the fourth one is also doctor")
  // SETS.doorTrio(g, o): o.labels (default ['Doctor', 'Lawyer', 'Engineer']; four for the gag), o.n (doors shown: a float, each pops in
  // as n passes its index; default all), o.open {i, k} (door i swings open to light), o.glow (index lit), o.bg (false: doors only, on
  // whatever is under them), o.t. A door's colour and icon follow its label, so a second 'Doctor' matches the first. Plate text 56-60 px (plates widen to it).
  // Anchors: door0..door3 (standing in front of each door), center.
  const DOOR_COLS = ['#3A8594', '#E37F78', '#7BAFE1', '#77CC81', '#B07BD0', '#F2A264'];
  function doorGeom(n) { const dw = n >= 4 ? 300 : 340, gap = n >= 4 ? 120 : 190, tot = n * dw + (n - 1) * gap, x0 = 960 - tot / 2; return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (dw + gap), w: dw, top: 270, bot: 850 })); }
  function doorIcon(g, label, x, y, r) {
    const l = String(label).toLowerCase();
    g.save(); g.translate(x, y);
    ellP(g, 0, 0, r, r); paint(g, '#FFF8EC', LW.small);
    if (/doc|nurse|med/.test(l)) { rectP(g, -r * 0.18, -r * 0.6, r * 0.36, r * 1.2); paint(g, '#E5534B', LW.detail); rectP(g, -r * 0.6, -r * 0.18, r * 1.2, r * 0.36); paint(g, '#E5534B', 0); line(g, -r * 0.18, -r * 0.18, -r * 0.6, -r * 0.18, LW.detail); }
    else if (/law/.test(l)) { line(g, 0, -r * 0.62, 0, r * 0.5, 4); line(g, -r * 0.6, -r * 0.4, r * 0.6, -r * 0.4, 4); for (const sx of [-1, 1]) { line(g, sx * r * 0.6, -r * 0.4, sx * r * 0.42, r * 0.06, 2); line(g, sx * r * 0.6, -r * 0.4, sx * r * 0.78, r * 0.06, 2); g.beginPath(); g.arc(sx * r * 0.6, r * 0.06, r * 0.2, 0, Math.PI); g.closePath(); paint(g, '#F4BF54', 2); } line(g, -r * 0.3, r * 0.52, r * 0.3, r * 0.52, 4); }
    else if (/eng/.test(l)) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = i % 2 ? r * 0.5 : r * 0.68; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); paint(g, '#9AA3AA', LW.detail); ellP(g, 0, 0, r * 0.2, r * 0.2); paint(g, '#FFF8EC', LW.detail); }
    g.restore();
  }
  function oneDoor(g, d, label, col, k, openK, glow, t) {
    if (k <= 0) return;
    const e = easeOutBack(k), cx = d.x + d.w / 2;
    g.save(); g.translate(cx, d.bot); g.scale(0.5 + 0.5 * e, 0.5 + 0.5 * e); g.translate(-cx, -d.bot); g.globalAlpha *= clamp(k * 3);
    if (glow) softEll(g, cx, (d.top + d.bot) / 2 - 40, d.w * 0.95, (d.bot - d.top) * 0.75, 'rgba(255,226,120,' + (0.8 * glow).toFixed(2) + ')');
    softEll(g, cx, d.bot + 6, d.w * 0.66, 18, 'rgba(110,50,20,0.3)');
    shape(g, () => rectP(g, d.x - 22, d.top - 22, d.w + 44, d.bot - d.top + 22), '#B07446', LW.big, '#965E35', () => rectP(g, d.x - 22, d.top - 22, d.w + 44, 18));
    rectP(g, d.x, d.top, d.w, d.bot - d.top); paint(g, '#FFF4D0', 0);
    if (openK > 0) { rectP(g, d.x + 14, d.top + 14, d.w - 28, d.bot - d.top - 14); g.fillStyle = 'rgba(255,255,255,' + (0.85 * clamp(openK)).toFixed(2) + ')'; g.fill(); }
    // the leaf: shrinks toward its hinge as it opens
    const lw2 = d.w * (1 - 0.82 * clamp(openK || 0)), sk = 30 * clamp(openK || 0);
    shape(g, () => polyP(g, [d.x, d.top, d.x + lw2, d.top - sk, d.x + lw2, d.bot + sk * 0.3, d.x, d.bot]), col, LW.big, dark(col, 0.86), () => polyP(g, [d.x + lw2 * 0.8, d.top, d.x + lw2, d.top - sk, d.x + lw2, d.bot + sk * 0.3, d.x + lw2 * 0.8, d.bot]));
    if (lw2 > d.w * 0.5) {
      for (const [py, ph] of [[d.top + 40, 200], [d.top + 290, 220]]) { rectP(g, d.x + 34, py, lw2 - 68, ph); paint(g, null, LW.detail); }
      doorIcon(g, label, d.x + lw2 / 2, d.top + 140, 54);
      ellP(g, d.x + lw2 - 34, d.top + (d.bot - d.top) * 0.55, 13, 13); paint(g, '#F4BF54', LW.small);
    }
    // nameplate over the door
    const fs = fitFont(g, label, 900, 60, d.w + 40, 56); const tw = g.measureText(label).width, pw = Math.max(d.w * 0.8, tw + 50), ph = fs * 1.5;
    rrP(g, cx - pw / 2 + 6, d.top - 52 - ph + 8, pw, ph, 14); g.fillStyle = 'rgba(70,32,16,0.22)'; g.fill();
    shape(g, () => rrP(g, cx - pw / 2, d.top - 52 - ph, pw, ph, 14), '#FFF8EC', LW.small, '#EFE2CC', () => rectP(g, cx - pw / 2, d.top - 52 - ph * 0.25, pw, ph * 0.25));
    g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, cx, d.top - 52 - ph / 2 + 2);
    g.restore();
  }
  SETS.doorTrio = function (g, o) {
    o = o || {}; refresh();
    const labels = o.labels || ['Doctor', 'Lawyer', 'Engineer'], n = labels.length, D = doorGeom(n), xf = camXf(o.cam);
    if (o.bg !== false) blit(g, xf, layer('doorTrio|bg', devRes(g, xf), (lg) => {
      lg.fillStyle = '#F6D3A2'; lg.fillRect(0, 0, W, 850); tileFloor(lg, 850, { col: '#E4AB77', alt: '#DDA26E', line: '#CB8F5F', vpx: 960, vpy: 300, step: 220, h0: 36 });
      wallBand(lg, '#F6D3A2', '#E8B884', [0, 0, W, 850], [-20, 130, 600, 30, 1300, 30, W + 20, 130]);
      softFill(lg, 60, 'rgba(255,244,214,0.4)', () => ellP(lg, 960, 520, 800, 360), 'screen');
      line(lg, 0, 850, W, 850, LW.arch);
    }));
    const colOf = {}; let ci = 0; labels.forEach(l => { const k = String(l).toLowerCase(); if (colOf[k] == null) colOf[k] = DOOR_COLS[ci++ % DOOR_COLS.length]; });
    const shown = o.n == null ? n : o.n;
    live(g, xf, (g2) => D.forEach((d, i) => oneDoor(g2, d, labels[i], colOf[String(labels[i]).toLowerCase()], clamp(shown - i), o.open && o.open.i === i ? o.open.k : 0, o.glow === i ? 1 : 0, o.t || 0)));
    const A = { center: { x: 960, y: 990, s: 1.02 } }; D.forEach((d, i) => { A['door' + i] = { x: d.x + d.w / 2, y: 985, s: 1 }; });
    return result(xf, A, 990, 850);
  };

  // ================================================================ PHONE SCREEN: bank app, incoming call, notification banner
  // SETS.phoneScreen keeps its lock and chat modes and adds:
  //   mode 'bank': a banking app. o.app (app name, optional), o.balanceLabel ('Balance'), o.balance (text, or a number shown as naira),
  //     o.balanceK (0..1 bump when it changes), o.title ('Salary credited'), o.amount (the credited amount; text or number), o.creditK
  //     (0..1: the card pops in), o.rows [{label, amount, out: true|false, k}] (transactions sliding in under the card; two fit,
  //     o.newestFirst puts the last row on top).
  //   mode 'call': an incoming call. o.contact (name), o.status ('incoming call'), o.avatarColor, o.answered (true: the call is on,
  //     o.timer shows its time), o.t (the rings pulse).
  //   o.banner {icon: 'transfer'|'bank'|'call'|'msg', title, body, time, k}: a notification dropping in at the top of any mode
  //     (k 0..1 slides it down, 1..2 slides it away). The lock screen's notes also take icon 'bank' and 'transfer'.
  // Text on these screens is 48 px or more at scale 1 (keep the phone at scale >= 1; it fills the frame height). A naira sign (U+20A6) in any amount is drawn as an N with two bars.
  function bankGlyph(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col;
    polyP(g, [-22, -8, 0, -22, 22, -8]); g.fill(); rectP(g, -20, 14, 40, 6); g.fill();
    for (const cx of [-14, 0, 14]) { rectP(g, cx - 3.5, -5, 7, 18); g.fill(); }
    g.restore();
  }
  function transferGlyph(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-18, -8); g.lineTo(12, -8); g.stroke(); polyP(g, [10, -17, 22, -8, 10, 1]); g.fill();
    g.beginPath(); g.moveTo(18, 9); g.lineTo(-12, 9); g.stroke(); polyP(g, [-10, 0, -22, 9, -10, 18]); g.fill();
    g.restore();
  }
  function noteGlyph(g, kind, x, y, s, col) {
    if (kind === 'bank') bankGlyph(g, x, y, s, col); else if (kind === 'transfer') transferGlyph(g, x, y, s, col);
    else if (kind === 'call') handset(g, x + 2, y, s, col); else msgGlyph(g, x, y - 2, s * 1.12, col);
  }
  function noteColour(kind) { return kind === 'call' ? C.bubGreen : kind === 'mail' ? C.bubRed : (kind === 'bank' || kind === 'transfer') ? X.teal : C.bubBlue; }
  function fmtMoney(v) {
    if (typeof v !== 'number') return v == null ? '' : String(v);
    const s = Math.abs(v).toFixed(2).split('.'); return (v < 0 ? '-' : '') + '₦' + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s[1];
  }
  function bankScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, L = sx + 30, cw = sw - 60, hh = 430;
    g.fillStyle = '#F6F1EA'; g.fillRect(sx, sy, sw, sh);
    rectP(g, sx, sy, sw, hh); paint(g, X.teal, 0);
    ellP(g, sx + sw * 0.9, sy + 120, 220, 220); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
    ellP(g, sx + sw * 0.1, sy + hh, 180, 120); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fill();
    statusBar(g, o, true);
    // app bar
    ellP(g, L + 30, sy + 136, 30, 30); paint(g, '#FFFFFF', 0); bankGlyph(g, L + 30, sy + 138, 0.95, X.teal);
    g.textBaseline = 'middle'; g.textAlign = 'left';
    if (o.app) { g.fillStyle = '#FFFFFF'; fitFont(g, o.app, 900, 54, cw - 90, 50); g.fillText(o.app, L + 76, sy + 138); }
    // balance
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = font(700, 50); g.fillText(o.balanceLabel == null ? 'Balance' : o.balanceLabel, L, sy + 208);
    if (o.balance != null) {
      const txt = fmtMoney(o.balance), bk = o.balanceK == null ? 0 : clamp(o.balanceK), bump = 1 + 0.12 * Math.sin(bk * Math.PI);
      g.save(); g.translate(L, sy + 278); g.scale(bump, bump); g.fillStyle = '#FFFFFF'; fitFont(g, txt, 900, 78, cw, 56); g.textBaseline = 'middle'; moneyText(g, txt, 0, 0, 'left'); g.restore();
    }
    // the credited card
    const ck = o.creditK == null ? 1 : clamp(o.creditK);
    if (ck > 0) {
      const e = easeOutBack(ck), cy = sy + 334, ch = 236;
      g.save(); g.globalAlpha *= clamp(ck * 3); g.translate(sx + sw / 2, cy + ch / 2); g.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); g.translate(-(sx + sw / 2), -(cy + ch / 2));
      rrP(g, L + 6, cy + 10, cw, ch, 30); g.fillStyle = 'rgba(40,40,40,0.12)'; g.fill();
      rrP(g, L, cy, cw, ch, 30); paint(g, '#FFFFFF', 3.5);
      const bxC = L + cw - 34, byC = cy + 4; ellP(g, bxC, byC, 34, 34); paint(g, C.bubGreen, 3);
      g.beginPath(); g.moveTo(bxC - 15, byC); g.lineTo(bxC - 4, byC + 12); g.lineTo(bxC + 16, byC - 11); g.lineWidth = 7; g.strokeStyle = '#FFFFFF'; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
      const title = o.title == null ? 'Salary credited' : o.title;
      g.fillStyle = '#1c1c1c'; g.textAlign = 'left'; g.textBaseline = 'middle'; fitFont(g, title, 900, 60, cw - 50, 52); g.fillText(title, L + 26, cy + 76);
      if (o.amount != null) { const at = fmtMoney(o.amount); g.fillStyle = '#3E9E57'; fitFont(g, at, 900, 68, cw - 50, 54); moneyText(g, (String(at).charAt(0) === '+' || String(at).charAt(0) === '-') ? at : '+' + at, L + 26, cy + 168, 'left'); }
      g.restore();
    }
    // transactions: two-line rows (label, then amount), newest at the top when o.newestFirst
    let y = sy + 596;
    const rows = (o.rows || []).slice(); if (o.newestFirst) rows.reverse();
    g.save(); rectP(g, sx, sy + 584, sw, sh - 584 - 96); g.clip();
    rows.forEach((r) => {
      const k = r.k == null ? 1 : clamp(r.k); if (k <= 0) return;
      const e = easeOutCubic(k), rh = 158;
      g.save(); g.globalAlpha *= clamp(k * 2); g.translate((1 - e) * 120, 0);
      rrP(g, L, y, cw, rh - 16, 24); paint(g, '#FFFFFF', 2.5);
      const out = r.out !== false, ic = out ? C.badgeRed : C.bubGreen, my = y + (rh - 16) / 2;
      ellP(g, L + 50, my, 32, 32); paint(g, rgba(ic, 0.18), 0);
      g.save(); g.translate(L + 50, my); g.rotate(out ? -Math.PI / 4 : Math.PI * 3 / 4); g.strokeStyle = ic; g.fillStyle = ic; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-12, 0); g.lineTo(8, 0); g.stroke(); polyP(g, [6, -9, 18, 0, 6, 9]); g.fill(); g.restore();
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#1c1c1c'; fitFont(g, r.label || '', 800, 52, cw - 120, 48);
      g.save(); rectP(g, L + 96, y, cw - 110, rh); g.clip(); g.fillText(r.label || '', L + 96, y + 42);
      const amt = r.amount == null ? '' : fmtMoney(r.amount), amtTxt = amt && !/^[+-]/.test(amt) ? (out ? '-' : '+') + amt : amt;
      if (amtTxt) { g.fillStyle = out ? '#C9443D' : '#3E9E57'; fitFont(g, amtTxt, 900, 54, cw - 120, 48); moneyText(g, amtTxt, L + 96, y + 102, 'left'); }
      g.restore(); g.restore();
      y += rh * e;
    });
    g.restore();
    // bottom bar
    rectP(g, sx, sy + sh - 96, sw, 96); paint(g, '#FFFFFF', 0); line(g, sx, sy + sh - 96, sx + sw, sy + sh - 96, 2.5);
    for (let i = 0; i < 4; i++) { const bx = sx + sw * (i + 0.5) / 4; rrP(g, bx - 18, sy + sh - 66, 36, 36, 10); paint(g, i === 0 ? X.teal : '#D8D2C8', 0); }
  }
  function callScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, cx = 0, t = o.t || 0;
    const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#2C6E7B'); gr.addColorStop(1, '#1F4E58'); g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
    statusBar(g, o, true);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.85)'; fitFont(g, o.answered ? (o.timer || '') : (o.status == null ? 'incoming call' : o.status), 700, 52, sw - 60, 48); g.fillText(o.answered ? (o.timer || '') : (o.status == null ? 'incoming call' : o.status), cx, sy + 166);
    if (o.contact) { g.fillStyle = '#FFFFFF'; fitFont(g, o.contact, 900, 80, sw - 60, 56); g.fillText(o.contact, cx, sy + 250); }
    const ay = sy + 520;
    if (!o.answered) for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; ellP(g, cx, ay, 130 + ph * 120, 130 + ph * 120); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,' + (0.4 * (1 - ph)).toFixed(3) + ')'; g.stroke(); }
    ellP(g, cx, ay, 130, 130); paint(g, o.avatarColor || '#E9A73F', LW.frame);
    if (o.contact) { g.fillStyle = '#FFFFFF'; g.font = font(900, 120); g.fillText(String(o.contact).charAt(0).toUpperCase(), cx, ay + 6); }
    const by = sy + sh - 150;
    if (o.answered) { ellP(g, cx, by, 66, 66); paint(g, C.badgeRed, 4); g.save(); g.translate(cx, by); g.rotate(Math.PI * 0.75); handset(g, 0, 0, 1.4, '#FFFFFF'); g.restore(); }
    else {
      const wob = Math.sin(t * TAU * 2.2) * 0.12;
      ellP(g, cx - 150, by, 66, 66); paint(g, C.badgeRed, 4); g.save(); g.translate(cx - 150, by); g.rotate(Math.PI * 0.75); handset(g, 0, 0, 1.4, '#FFFFFF'); g.restore();
      ellP(g, cx + 150, by, 66, 66); paint(g, C.bubGreen, 4); g.save(); g.translate(cx + 150, by); g.rotate(wob); handset(g, 2, 0, 1.4, '#FFFFFF'); g.restore();
    }
  }
  function phoneBanner(g, b) {
    const k = b.k == null ? 1 : b.k; if (!(k > 0) || k >= 2) return;
    const kin = clamp(k), kout = clamp(k - 1), e = easeOutBack(kin) - easeInCubic(kout) * 1.2;
    const L = PH.sx + 16, cw = PH.sw - 32;
    g.font = font(700, 54); const body = b.body ? wrap(g, b.body, cw - 52).slice(0, 2) : [];
    const hgt = 124 + body.length * 62, y = PH.sy + 76 - (1 - e) * (hgt + 120);
    g.save();
    rrP(g, L + 4, y + 8, cw, hgt, 32); g.fillStyle = 'rgba(40,40,40,0.25)'; g.fill();
    rrP(g, L, y, cw, hgt, 32); paint(g, 'rgba(255,252,246,0.98)', 3.5);
    const ix = L + 62, iy = y + 62; ellP(g, ix, iy, 40, 40); paint(g, noteColour(b.icon || 'transfer'), 3); noteGlyph(g, b.icon || 'transfer', ix, iy, 1.0, '#FFFFFF');
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#1c1c1c';
    const tw = cw - 140 - (b.time ? 90 : 0); fitFont(g, b.title || '', 900, 60, tw, 52);
    g.save(); rectP(g, L + 118, y, tw + 4, hgt); g.clip(); moneyText(g, b.title || '', L + 118, y + 62, 'left'); g.restore();
    if (b.time) { g.font = font(700, 40); g.fillStyle = '#8a8580'; g.textAlign = 'right'; g.fillText(b.time, L + cw - 22, y + 62); }
    g.font = font(700, 54); g.fillStyle = '#333333'; g.textAlign = 'left'; body.forEach((l, i) => moneyText(g, l, L + 28, y + 150 + i * 62, 'left'));
    g.restore();
  }
  { const prevPhone = SETS.phoneScreen;
    SETS.phoneScreen = function (g, o) {
      o = o || {};
      if (o.mode !== 'bank' && o.mode !== 'call' && !o.banner) return prevPhone(g, o);
      refresh();
      if (o.bg !== false) {
        const bg = o.bg || '#F2B587';
        blit(g, camXf(null), layer('phonebg|' + bg, 1, (lg) => {
          lg.fillStyle = bg; lg.fillRect(0, 0, W, H);
          softFill(lg, 60, 'rgba(255,236,200,0.45)', () => ellP(lg, 960, 540, 600, 520));
          softFill(lg, 14, 'rgba(255,236,200,0.3)', () => polyP(lg, [240, -20, 500, -20, 100, H + 20, -160, H + 20]));
          softFill(lg, 14, 'rgba(255,236,200,0.25)', () => polyP(lg, [1520, -20, 1660, -20, 1260, H + 20, 1120, H + 20]));
        }));
      }
      const buzz = o.buzz || 0, t = o.t || 0, sc = o.scale || 1, cx = o.x == null ? 960 : o.x, cy = o.y == null ? 540 : o.y;
      const jx = buzz ? Math.sin(t * TAU * 22) * 7 * buzz : 0, jr = buzz ? Math.sin(t * TAU * 17) * 0.012 * buzz : 0;
      g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
      g.translate(cx + jx, cy); g.rotate((o.rot || 0) + jr); g.scale(sc, sc);
      rrP(g, -PH.w / 2 + 18, -PH.h / 2 + 24, PH.w, PH.h, PH.r); g.fillStyle = 'rgba(100,48,22,0.22)'; g.fill();
      phoneBody(g);
      g.save(); rrP(g, PH.sx, PH.sy, PH.sw, PH.sh, PH.sr); g.clip();
      if (o.mode === 'bank') bankScreen(g, o); else if (o.mode === 'call') callScreen(g, o); else if (o.mode === 'chat') chatScreen(g, o); else lockScreen(g, o);
      if (o.banner) phoneBanner(g, o.banner);
      g.restore();
      rrP(g, PH.sx, PH.sy, PH.sw, PH.sh, PH.sr); paint(g, null, 3.5);
      if (buzz > 0.05) { g.strokeStyle = INK; g.lineWidth = 6; g.globalAlpha = buzz; for (const sxn of [-1, 1]) for (const dy of [-70, 0, 70]) { g.beginPath(); g.moveTo(sxn * (PH.w / 2 + 36), dy - 22); g.quadraticCurveTo(sxn * (PH.w / 2 + 56), dy, sxn * (PH.w / 2 + 36), dy + 22); g.stroke(); } g.globalAlpha = 1; }
      g.restore();
      return { screen: { x: cx + PH.sx * sc, y: cy + PH.sy * sc, w: PH.sw * sc, h: PH.sh * sc } };
    }; }

  // ================================================================ CARDS (overlays: draw them over any set)
  // Each takes (g, o) with o.x, o.y (centre), o.scale, o.rot, o.k (0..1 entrance pop; 1..2 exit, as dayCard), o.t, and returns its rect.
  // Legibility, ON SCREEN (counting o.scale and whatever transform g already has, e.g. a camera): body lines at least MIN_TEXT = 48 px,
  // key labels (titles, amounts) at least MIN_KEY = 64 px (letters ~45 px tall at 1080p). If the caller's scale would make them smaller,
  // the whole card grows; text is never shrunk to fit: cards widen to their longest line instead. o.minText: 0 turns the growth off.
  const MIN_TEXT = 48, MIN_KEY = 64;
  function devScale(g) { const m = g.getTransform ? g.getTransform() : null; return m ? Math.hypot(m.a, m.b) : 1; }
  function cardIn(g, o, defX, defY, minFont, keyFont) {
    const k = o.k == null ? 1 : o.k, kin = clamp(k), kout = clamp(k - 1);
    const e = easeOutBack(kin / 0.6), a = clamp(kin / 0.12) * (1 - easeInCubic(kout));
    if (a <= 0.001) return null;
    const want = o.minText == null ? MIN_TEXT : o.minText, ds = devScale(g) * (o.scale || 1);
    const grow = want > 0 && minFont ? Math.max(1, want / (minFont * ds), keyFont ? want / MIN_TEXT * MIN_KEY / (keyFont * ds) : 1) : 1;
    const x = o.x == null ? defX : o.x, y = o.y == null ? defY : o.y, sc = (o.scale || 1) * grow * (0.4 + 0.6 * e) * (1 + 0.06 * kout);
    g.save(); g.globalAlpha *= a; g.lineJoin = 'round'; g.lineCap = 'round';
    g.translate(x, y + 60 * (1 - e) - 50 * kout); g.rotate((o.rot == null ? -0.02 : o.rot) - 0.1 * (1 - e)); g.scale(sc, sc);
    return { x, y, sc, grow };
  }
  function strikeLine(g, x0, x1, y, k, col) {
    if (!(k > 0)) return;
    const e = easeOutCubic(k), xe = x0 + (x1 - x0) * e;
    g.save(); g.lineCap = 'round'; g.strokeStyle = col || '#E5534B'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(x0 - 10, y + 4); g.bezierCurveTo(x0 + (xe - x0) * 0.3, y - 6, x0 + (xe - x0) * 0.7, y + 10, xe + 10, y - 2); g.stroke(); g.restore();
  }
  // ---------------------------------------------------------------- ID badge (and its lanyard)
  // SETS.badge(g, x, y, o): (x, y) = the clip at the top of the badge. o.text ('FIRSTBORN'), o.sub (a second line), o.color (header),
  // o.photo (false: no portrait; the portrait is the hero's round bald head in his teal hoodie), o.lanyard (true: the strap rises in a
  // V from the clip, o.strap px long), o.swing (radians), o.scale, o.k (pop). Returns {x, y, w, h} of the card.
  SETS.badge = function (g, x, y, o) {
    o = o || {}; refresh();
    const k = o.k == null ? 1 : clamp(o.k); if (k <= 0) return null;
    const want = o.minText == null ? MIN_TEXT : o.minText, ds = devScale(g) * (o.scale || 1);
    const grow = want > 0 ? Math.max(1, want / ((o.sub ? 50 : 64) * ds), want / MIN_TEXT * MIN_KEY / (64 * ds)) : 1;
    const name = o.text == null ? 'FIRSTBORN' : String(o.text);
    g.save(); g.font = font(1000, 64); const nw = g.measureText(name).width; g.font = font(800, 50); const subw = o.sub ? g.measureText(String(o.sub)).width : 0; g.restore();
    const e = easeOutBack(k), sc = (o.scale || 1) * grow * (0.5 + 0.5 * e), col = o.color || X.teal, w = Math.max(360, nw + 48, subw + 48), h = o.sub ? 470 : 450, ph = o.photo !== false;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha *= clamp(k * 3);
    g.translate(x, y); g.scale(sc, sc);
    if (o.lanyard) { const st = o.strap || 300; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 12, -6); g.lineTo(sx * 110, -st); g.lineWidth = 26 + 2 * LW.small; g.strokeStyle = INK; g.stroke(); g.lineWidth = 26; g.strokeStyle = C.lanyard || '#3E6FA6'; g.stroke(); } }
    g.rotate(o.swing || 0);
    shape(g, () => rrP(g, -20, -14, 40, 34, 8), '#C9CED3', LW.small);
    rrP(g, -w / 2 + 8, 30, w, h, 26); g.fillStyle = 'rgba(70,32,16,0.22)'; g.fill();
    shape(g, () => rrP(g, -w / 2, 22, w, h, 26), '#FFFFFF', LW.frame - 1, '#EEF0F2', () => rectP(g, -w / 2, 22 + h - 40, w, 40));
    clipDo(g, () => rrP(g, -w / 2, 22, w, h, 26), () => { rectP(g, -w / 2, 22, w, 92); paint(g, col, 0); ellP(g, w * 0.32, 60, 70, 70); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill(); });
    rrP(g, -46, 34, 92, 18, 9); paint(g, '#FFFFFF', 2.5);
    line(g, -w / 2, 114, w / 2, 114, LW.small);
    if (ph) {
      shape(g, () => rrP(g, -72, 130, 144, 144, 16), '#D8ECEE', LW.small);
      clipDo(g, () => rrP(g, -72, 130, 144, 144, 16), () => {
        g.beginPath(); g.moveTo(-70, 290); g.quadraticCurveTo(-64, 230, 0, 226); g.quadraticCurveTo(64, 230, 70, 290); g.closePath(); paint(g, C.hoodie, LW.small);
        g.beginPath(); g.moveTo(-18, 228); g.lineTo(0, 252); g.lineTo(18, 228); g.closePath(); paint(g, '#FFFFFF', LW.detail);
        ellP(g, 0, 186, 46, 46); paint(g, C.skin, LW.small);
      });
      rrP(g, -72, 130, 144, 144, 16); paint(g, null, LW.small);
    }
    g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = font(1000, 64); g.fillText(name, 0, ph ? 328 : 200);
    if (o.sub) { g.fillStyle = '#5E6064'; g.font = font(800, 50); g.fillText(String(o.sub), 0, ph ? 394 : 266); }
    else { g.fillStyle = '#1c1c1c'; for (let i = 0; i < 24; i++) { const bw = (i * 7) % 3 + 2; rectP(g, -106 + i * 9, 376, bw, 40); g.fill(); } }
    g.restore();
    return { x: x - w / 2 * sc, y: y + 22 * sc, w: w * sc, h: h * sc };
  };
  // ---------------------------------------------------------------- job offer card
  // SETS.jobCard(g, o): o.title ('JOB OFFER'), o.lines: strings or {text, strike: 0..1 (a red pen line through it)}, o.sign (false: no
  // signature line), o.badge (badge text, 'FIRSTBORN'; false hides the badge), o.badgeSub, o.badgeK (0..1), o.t (the badge swings).
  // Card 980 x 660 or wider (it follows the longest line, 52 px) at scale 1, centred on (o.x, o.y). Returns {x, y, w, h, badge: {x, y}} (the badge clip, screen space).
  SETS.jobCard = function (g, o) {
    o = o || {}; refresh();
    const lines = (o.lines || []).map(l => typeof l === 'string' ? { text: l } : l), LF = 52;
    g.save(); g.font = font(800, LF); const maxL = lines.reduce((m, l) => Math.max(m, g.measureText(l.text || '').width), 0); g.restore();
    const st = cardIn(g, o, 900, 540, o.badge === false ? LF : 50, 76); if (!st) return null;
    const w = Math.max(980, maxL + (o.badge === false ? 180 : 560)), h = Math.max(660, 300 + lines.length * 80), x0 = -w / 2, y0 = -h / 2;
    rrP(g, x0 + 16, y0 + 20, w, h, 30); g.fillStyle = 'rgba(70,32,16,0.25)'; g.fill();
    shape(g, () => rrP(g, x0, y0, w, h, 30), '#FFFAF0', LW.frame, '#F1E6D2', () => polyP(g, [x0, y0 + h - 60, x0 + w, y0 + h - 140, x0 + w, y0 + h, x0, y0 + h]));
    clipDo(g, () => rrP(g, x0, y0, w, h, 30), () => { rectP(g, x0, y0, w, 140); paint(g, X.teal, 0); rectP(g, x0, y0 + 112, w, 28); paint(g, C.hoodieSh || '#2F7280', 0); });
    line(g, x0, y0 + 140, x0 + w, y0 + 140, LW.small);
    rrP(g, x0, y0, w, h, 30); paint(g, null, LW.frame);
    const title = o.title == null ? 'JOB OFFER' : String(o.title);
    g.fillStyle = '#FFF8EC'; g.textAlign = 'left'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '4px';
    fitFont(g, title, 1000, 76, w - 120, 44); g.fillText(title, x0 + 56, y0 + 66);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    lines.forEach((l, i) => {
      const ly = y0 + 216 + i * 80; g.fillStyle = '#1c1c1c'; g.font = font(800, LF); g.textAlign = 'left';
      ellP(g, x0 + 70, ly, 9, 9); paint(g, X.teal, 0); g.fillText(l.text || '', x0 + 100, ly + 2);
      if (l.strike) strikeLine(g, x0 + 92, x0 + 108 + g.measureText(l.text || '').width, ly + 2, l.strike);
    });
    if (o.sign !== false) { const sy = y0 + h - 90; line(g, x0 + 70, sy, x0 + 420, sy, 3, '#9AA3AA'); g.beginPath(); g.moveTo(x0 + 90, sy - 14); g.bezierCurveTo(x0 + 140, sy - 70, x0 + 170, sy + 10, x0 + 220, sy - 30); g.bezierCurveTo(x0 + 250, sy - 54, x0 + 270, sy - 6, x0 + 330, sy - 26); g.lineWidth = 4; g.strokeStyle = '#3E6FA6'; g.stroke(); }
    // gold seal
    const zx = x0 + w - 130, zy = y0 + h - 110;
    g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 54 : 62; g.lineTo(zx + Math.cos(a) * r, zy + Math.sin(a) * r); } g.closePath(); paint(g, '#F4BF54', LW.small);
    ellP(g, zx, zy, 38, 38); paint(g, '#FFE08A', LW.detail); ellP(g, zx, zy, 16, 16); paint(g, '#F4BF54', LW.detail);
    let badge = null;
    if (o.badge !== false) {
      const bx = x0 + w - 230, by = y0 + 150, bk = o.badgeK == null ? 1 : o.badgeK;
      const sw = Math.sin((o.t || 0) * 2.6) * 0.06 + (1 - clamp(bk)) * 0.4;
      SETS.badge(g, bx, by, { text: o.badge == null ? 'FIRSTBORN' : o.badge, sub: o.badgeSub, k: bk, lanyard: true, strap: 200, swing: sw, scale: 0.92, minText: 0 });
      const m = g.getTransform ? g.getTransform() : null; if (m) badge = { x: m.a * bx + m.c * by + m.e, y: m.b * bx + m.d * by + m.f };
    }
    g.restore();
    return { x: st.x - w / 2 * st.sc, y: st.y - h / 2 * st.sc, w: w * st.sc, h: h * st.sc, badge };
  };
  // ---------------------------------------------------------------- rules board
  // SETS.rulesBoard(g, o): a framed chalkboard on a nail. o.title ('HOUSE RULES'), o.rules: strings or {text, strike: 0..1, k},
  // o.ruleK (rules shown, a float; default all), o.check (true: a chalk box before each rule). Rules 58 px; the board is 900 wide or more
  // (it follows the longest rule); height follows the count.
  SETS.rulesBoard = function (g, o) {
    o = o || {}; refresh();
    const rules = (o.rules || []).map(r => typeof r === 'string' ? { text: r } : r), RF = 58;
    g.save(); g.font = font(800, RF); const maxR = rules.reduce((m, r) => Math.max(m, g.measureText(r.text || '').width), 0); g.restore();
    const st = cardIn(g, o, 960, 520, RF, 70); if (!st) return null;
    const w = Math.max(900, maxR + 240), h = 230 + Math.max(1, rules.length) * 100, x0 = -w / 2, y0 = -h / 2;
    line(g, -150, y0 + 10, 0, y0 - 80, 3); line(g, 150, y0 + 10, 0, y0 - 80, 3); ellP(g, 0, y0 - 82, 9, 9); paint(g, '#8A8F96', 2);
    rrP(g, x0 + 14, y0 + 18, w, h, 22); g.fillStyle = 'rgba(70,32,16,0.28)'; g.fill();
    shape(g, () => rrP(g, x0, y0, w, h, 22), '#B0703F', LW.frame, '#965E35', () => rectP(g, x0, y0 + h - 30, w, 30));
    shape(g, () => rectP(g, x0 + 30, y0 + 30, w - 60, h - 60), '#2F5E57', LW.small, '#294F4A', () => polyP(g, [x0 + 30, y0 + 30, x0 + w - 30, y0 + 30, x0 + w - 30, y0 + 48, x0 + 48, y0 + 48, x0 + 48, y0 + h - 30, x0 + 30, y0 + h - 30]));
    polyP(g, [x0 + w * 0.55, y0 + 30, x0 + w * 0.7, y0 + 30, x0 + w * 0.45, y0 + h - 30, x0 + w * 0.3, y0 + h - 30]); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fill();
    const title = o.title == null ? 'HOUSE RULES' : String(o.title);
    g.fillStyle = '#FFF8E6'; g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '3px';
    fitFont(g, title, 1000, 70, w - 120, 58); g.fillText(title, 0, y0 + 100); if ('letterSpacing' in g) g.letterSpacing = '0px';
    line(g, -g.measureText(title).width / 2, y0 + 142, g.measureText(title).width / 2, y0 + 142, 4, 'rgba(255,248,230,0.7)');
    const shown = o.ruleK == null ? rules.length : o.ruleK;
    rules.forEach((r, i) => {
      const k = r.k != null ? clamp(r.k) : clamp(shown - i); if (k <= 0) return;
      const ry = y0 + 214 + i * 100;
      g.save(); g.globalAlpha *= k; g.translate((1 - easeOutCubic(k)) * -40, 0);
      if (o.check) { rrP(g, x0 + 80, ry - 22, 44, 44, 6); g.lineWidth = 4; g.strokeStyle = 'rgba(255,248,230,0.85)'; g.stroke(); } else { ellP(g, x0 + 100, ry, 10, 10); g.fillStyle = '#FFF8E6'; g.fill(); }
      g.fillStyle = '#FFF8E6'; g.textAlign = 'left'; g.font = font(800, RF); g.fillText(r.text || '', x0 + 150, ry + 2);
      if (r.strike) strikeLine(g, x0 + 140, x0 + 160 + g.measureText(r.text || '').width, ry + 2, r.strike, '#F28B82');
      g.restore();
    });
    // a stub of chalk on the ledge
    shape(g, () => rrP(g, x0 + w - 200, y0 + h - 40, 60, 16, 6), '#FFFFFF', 2);
    g.restore();
    return { x: st.x - w / 2 * st.sc, y: st.y - h / 2 * st.sc, w: w * st.sc, h: h * st.sc };
  };
  // ---------------------------------------------------------------- bill / invoice
  // SETS.billCard(g, o): o.kind 'bill' (a small torn-off bill: o.title (84 px), o.amount (96 px), o.sub (64 px), o.color accent) or
  // 'invoice' (default when o.lines are given: o.title ('INVOICE'), o.lines [{label, amount}] (54 px), o.total {label, amount} or text,
  // o.stamp (text, slammed on with o.stampK)). Amounts may be numbers (shown as naira) or text. Cards widen to their text: 'bill' is
  // 640 wide or more, 'invoice' 900 or more at scale 1, and both grow on screen to keep MIN_TEXT (see above).
  SETS.billCard = function (g, o) {
    o = o || {}; refresh();
    const kind = o.kind || (o.lines ? 'invoice' : 'bill'), acc = o.color || C.badgeRed;
    const mw = (txt, wt, px) => { g.save(); g.font = font(wt, px); const v = g.measureText(String(txt).replace(/\u20A6/g, 'N')).width; g.restore(); return v; };
    const torn = (x0, y1, w) => { const n = Math.round(w / 40); g.lineTo(x0 + w, y1); for (let i = n; i >= 0; i--) g.lineTo(x0 + w * i / n, y1 + (i % 2 ? 0 : 18)); };
    const darkAcc = (() => { const c = hex(acc); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 < 0.72; })();
    let w, h, st;
    if (kind === 'bill') {
      const title = o.title || '', at = o.amount != null ? fmtMoney(o.amount) : '', sub = o.sub ? String(o.sub) : '';
      w = Math.max(640, mw(title, 1000, 84) + 90, mw(at, 1000, 96) + 90, mw(sub, 800, 64) + 90); h = sub ? 450 : 380;
      st = cardIn(g, o, 960, 540, sub ? 64 : 84, 84); if (!st) return null;
      const x0 = -w / 2, y0 = -h / 2;
      const path = () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0); torn(x0, y0 + h, w); g.closePath(); };
      g.save(); g.translate(12, 16); path(); g.fillStyle = 'rgba(70,32,16,0.25)'; g.fill(); g.restore();
      shape(g, path, '#FFFDF6', LW.frame - 1, '#F1E9DA', () => rectP(g, x0, y0 + h - 60, w, 80));
      clipDo(g, path, () => { rectP(g, x0, y0, w, 140); paint(g, acc, 0); });
      line(g, x0, y0 + 140, x0 + w, y0 + 140, LW.small);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = darkAcc ? '#FFFFFF' : '#1c1c1c'; g.font = font(1000, 84); g.fillText(title, 0, y0 + 74);
      if (at) { g.fillStyle = '#1c1c1c'; g.font = font(1000, 96); moneyText(g, at, 0, y0 + 248, 'center'); }
      if (sub) { g.fillStyle = '#6A4A3A'; g.font = font(800, 64); g.fillText(sub, 0, y0 + 352); }
    } else {
      const lines = o.lines || [], LF = 54, T = o.total == null ? null : typeof o.total === 'object' ? o.total : { label: 'Total', amount: o.total };
      const maxRow = lines.reduce((m, l) => Math.max(m, mw(l.label || '', 700, LF) + mw(fmtMoney(l.amount), 900, LF)), 0), totRow = T ? mw(T.label || 'Total', 1000, 64) + mw(fmtMoney(T.amount), 1000, 64) : 0;
      w = Math.max(900, maxRow + 190, totRow + 160, mw(o.title == null ? 'INVOICE' : o.title, 1000, 80) + 120); h = 270 + lines.length * 84 + (T ? 120 : 0);
      st = cardIn(g, o, 960, 540, LF, 80); if (!st) return null;
      const x0 = -w / 2, y0 = -h / 2;
      const path = () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0); torn(x0, y0 + h, w); g.closePath(); };
      g.save(); g.translate(14, 18); path(); g.fillStyle = 'rgba(70,32,16,0.25)'; g.fill(); g.restore();
      shape(g, path, '#FFFDF6', LW.frame, '#F1E9DA', () => polyP(g, [x0, y0 + h - 40, x0 + w, y0 + h - 120, x0 + w, y0 + h + 30, x0, y0 + h + 30]));
      clipDo(g, path, () => { rectP(g, x0, y0, w, 136); paint(g, acc, 0); });
      line(g, x0, y0 + 136, x0 + w, y0 + 136, LW.small);
      const title = o.title == null ? 'INVOICE' : String(o.title);
      g.fillStyle = darkAcc ? '#FFFFFF' : '#1c1c1c'; g.textAlign = 'left'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '4px';
      g.font = font(1000, 80); g.fillText(title, x0 + 50, y0 + 70); if ('letterSpacing' in g) g.letterSpacing = '0px';
      lines.forEach((l, i) => {
        const ly = y0 + 206 + i * 84, k = l.k == null ? 1 : clamp(l.k); if (k <= 0) return;
        g.save(); g.globalAlpha *= k;
        const amt = fmtMoney(l.amount), aw = amt ? mw(amt, 900, LF) : 0;
        g.fillStyle = '#1c1c1c'; g.textBaseline = 'middle'; g.font = font(900, LF); if (amt) moneyText(g, amt, x0 + w - 50, ly, 'right');
        g.font = font(700, LF); g.textAlign = 'left'; g.fillText(l.label || '', x0 + 50, ly);
        const lw2 = g.measureText(l.label || '').width; g.fillStyle = '#C9C2B5'; for (let x = x0 + 70 + lw2; x < x0 + w - 70 - aw; x += 18) { ellP(g, x, ly + 16, 3, 3); g.fill(); }
        g.restore();
      });
      if (T) {
        const ty = y0 + 206 + lines.length * 84 + 36;
        line(g, x0 + 40, ty - 42, x0 + w - 40, ty - 42, 4);
        g.fillStyle = '#1c1c1c'; g.textBaseline = 'middle'; g.font = font(1000, 64); const amt = fmtMoney(T.amount); if (amt) moneyText(g, amt, x0 + w - 50, ty + 6, 'right');
        g.textAlign = 'left'; g.font = font(1000, 64); g.fillText(T.label || 'Total', x0 + 50, ty + 6);
      }
      if (o.stamp) { g.save(); SETS.stamp(g, x0 + w * 0.68, y0 + h * 0.42, String(o.stamp), o.stampK == null ? 1 : o.stampK, { size: 104, rot: -0.22, color: C.badgeRed }); g.restore(); }
    }
    g.restore();
    return { x: st.x - w / 2 * st.sc, y: st.y - h / 2 * st.sc, w: w * st.sc, h: h * st.sc };
  };

  // ================================================================ YOU'VE CHANGED: the third video's sets, screens and cards
  // The API is listed in the header at the top of this file. Everything here is new; nothing above changed.
  const lerp = (a, b, t) => a + (b - a) * t;
  function ycText(g, s, x, y, px, wt, col, align, base) {
    g.font = font(wt || 900, px); g.fillStyle = col || INK; g.textAlign = align || 'center'; g.textBaseline = base || 'middle'; g.fillText(String(s), x, y);
    return g.measureText(String(s)).width;
  }
  function ycMeasure(g, s, px, wt) { g.save(); g.font = font(wt || 900, px); const w = g.measureText(String(s)).width; g.restore(); return w; }
  function spaced(g, px) { if ('letterSpacing' in g) g.letterSpacing = px + 'px'; }
  // cards take (g, x, y, scale, o) (this video) or (g, o) with o.x, o.y, o.scale (the older cards' form)
  function cardArgs(x, y, s, o) {
    if (x != null && typeof x === 'object') { const r0 = Object.assign({}, x); if (r0.prop) r0.minText = 0; return r0; }
    const r = Object.assign({}, o || {}); if (x != null) r.x = x; if (y != null) r.y = y; if (s != null) r.scale = s; if (r.prop) r.minText = 0; return r;
  }
  // the caller's coordinates of a local point inside a card (cardIn has translated, rotated and scaled g since M0)
  function localToCaller(g, M0, x, y) {
    const M1 = g.getTransform ? g.getTransform() : null;
    if (!M1 || !M0 || typeof DOMMatrix === 'undefined') return { x, y, k: 1 };
    const M = M0.inverse().multiply(M1), p = M.transformPoint(new DOMPoint(x, y));
    return { x: p.x, y: p.y, k: Math.hypot(M.a, M.b) };
  }
  function cardShadow(g, path, dx, dy, al) { g.save(); g.translate(dx, dy); path(); g.fillStyle = 'rgba(70,32,16,' + (al || 0.25) + ')'; g.fill(); g.restore(); }
  // a paper card: drop shadow, a fill with one flat shadow band low down, an optional header band, the outline
  function paperCard(g, x0, y0, w, h, o) {
    o = o || {}; const r = o.r == null ? 30 : o.r, fill = o.fill || '#FFFAF0', sh = o.sh || '#F1E6D2';
    const path = () => rrP(g, x0, y0, w, h, r);
    cardShadow(g, path, 14, 18);
    shape(g, path, fill, 0, sh, () => polyP(g, [x0, y0 + h - 50, x0 + w, y0 + h - 110, x0 + w, y0 + h + 4, x0, y0 + h + 4]));
    if (o.band) {
      clipDo(g, path, () => { rectP(g, x0, y0, w, o.bandH); paint(g, o.band, 0); rectP(g, x0, y0 + o.bandH - 22, w, 22); paint(g, dark(o.band, 0.87), 0); });
      line(g, x0, y0 + o.bandH, x0 + w, y0 + o.bandH, LW.small);
    }
    path(); paint(g, null, LW.frame);
  }
  function cardDone(g, st, w, h, extra) { g.restore(); return Object.assign({ x: st.x - w / 2 * st.sc, y: st.y - h / 2 * st.sc, w: w * st.sc, h: h * st.sc }, extra || {}); }
  // the first u (0..1) of a polyline's length
  function partialLine(g, pts, u) {
    let L = 0; const seg = []; for (let i = 2; i < pts.length; i += 2) { const d = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); seg.push(d); L += d; }
    let left = L * clamp(u); g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 0; i < seg.length && left > 0; i++) { const f = Math.min(1, left / seg[i]); g.lineTo(lerp(pts[i * 2], pts[i * 2 + 2], f), lerp(pts[i * 2 + 1], pts[i * 2 + 3], f)); left -= seg[i]; }
  }
  // a round badge with a tick that draws itself (k 0..1)
  function tickBadge(g, x, y, r, k, col) {
    if (!(k > 0)) return; const e = easeOutBack(clamp(k / 0.45));
    g.save(); g.translate(x, y); g.scale(e, e);
    ellP(g, 0, 0, r, r); paint(g, col || C.bubGreen, LW.frame);
    const u = clamp((k - 0.25) / 0.6);
    if (u > 0) { partialLine(g, [-r * 0.46, r * 0.02, -r * 0.12, r * 0.36, r * 0.5, -r * 0.34], u); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = r * 0.2 + 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.2; g.strokeStyle = '#FFFFFF'; g.stroke(); }
    g.restore();
  }
  // a red cross drawn in two strokes (k 0..1)
  function crossMark(g, x, y, r, k, col) {
    if (!(k > 0)) return; g.save(); g.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const u = clamp(k * 2 - i); if (u <= 0) continue; const sx = i ? -1 : 1;
      partialLine(g, [x - r * sx, y - r, x + r * sx, y + r], u); g.lineWidth = r * 0.24 + 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.24; g.strokeStyle = col || C.badgeRed; g.stroke();
    }
    g.restore();
  }
  // a rubber stamp of one or more lines (text with \n), slamming down at k (as SETS.stamp)
  function stampBlock(g, x, y, text, k, o) {
    o = o || {}; if (!(k > 0)) return null;
    const col = o.color || C.badgeRed, size = o.size || 80, lines = String(text).split('\n');
    const land = clamp(k / 0.3), s = land < 1 ? 2.3 - 1.3 * easeInCubic(land) : 1 + 0.07 * Math.exp(-(k - 0.3) * 12) * Math.cos((k - 0.3) * 40);
    g.save(); g.globalAlpha *= land < 1 ? 0.25 + 0.6 * land : 0.94; g.translate(x, y); g.rotate(o.rot == null ? -0.18 : o.rot); g.scale(s, s);
    g.font = font(1000, size); spaced(g, size * 0.05);
    const tw = Math.max(...lines.map(l => g.measureText(l).width)), lh = size * 1.06, w = tw + size * 0.8, h = lines.length * lh + size * 0.5;
    rrP(g, -w / 2, -h / 2, w, h, size * 0.18); g.lineWidth = size * 0.1; g.strokeStyle = col; g.stroke();
    rrP(g, -w / 2 + size * 0.14, -h / 2 + size * 0.14, w - size * 0.28, h - size * 0.28, size * 0.1); g.lineWidth = size * 0.035; g.stroke();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, size * 0.03, (i - (lines.length - 1) / 2) * lh + size * 0.06));
    spaced(g, 0); g.restore();
    return { w: w * s, h: h * s };
  }
  // small icons (centred on x, y; s = scale; drawn with the kit's ink)
  function bellIcon(g, x, y, s, col, slashK) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.moveTo(-46, 30); g.quadraticCurveTo(-36, 18, -36, -6); g.bezierCurveTo(-36, -44, -20, -58, 0, -58); g.bezierCurveTo(20, -58, 36, -44, 36, -6); g.quadraticCurveTo(36, 18, 46, 30); g.closePath(); paint(g, col || '#F4BF54', 5);
    ellP(g, 0, 40, 12, 10); paint(g, col || '#F4BF54', 5); rrP(g, -6, -72, 12, 16, 6); paint(g, col || '#F4BF54', 4);
    if (slashK > 0) { partialLine(g, [-58, -66, 58, 58], slashK); g.lineCap = 'round'; g.lineWidth = 20; g.strokeStyle = INK; g.stroke(); g.lineWidth = 11; g.strokeStyle = C.badgeRed; g.stroke(); }
    g.restore();
  }
  function lockIcon(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.arc(0, -10, 18, Math.PI, 0); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#C9CED3'; g.stroke();
    rrP(g, -27, -12, 54, 42, 8); paint(g, col || '#F4BF54', 4); ellP(g, 0, 6, 5, 5); paint(g, INK, 0); rectP(g, -2, 6, 4, 12); paint(g, INK, 0);
    g.restore();
  }
  function heartIcon(g, x, y, s, col, broken) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const path = () => { g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-62, -6, -40, -62, 0, -28); g.bezierCurveTo(40, -62, 62, -6, 0, 34); g.closePath(); };
    if (!broken) { path(); paint(g, col || C.badgeRed, 5); g.restore(); return; }
    for (const sd of [-1, 1]) { g.save(); g.translate(sd * 8, sd * 3); g.rotate(sd * 0.12); clipDo(g, () => { g.beginPath(); g.moveTo(0, -40); g.lineTo(-8, -18); g.lineTo(8, -2); g.lineTo(-6, 16); g.lineTo(2, 40); g.lineTo(sd * 80, 40); g.lineTo(sd * 80, -40); g.closePath(); }, () => { path(); paint(g, col || C.badgeRed, 5); }); g.restore(); }
    g.restore();
  }
  function micGlyph(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round';
    rrP(g, -9, -24, 18, 32, 9); g.fill(); g.beginPath(); g.arc(0, -2, 16, 0.15, Math.PI - 0.15); g.stroke(); g.beginPath(); g.moveTo(0, 14); g.lineTo(0, 22); g.stroke();
    g.restore();
  }
  function calmFace(g, x, y, r) {
    ellP(g, x, y, r, r); paint(g, C.skin, LW.frame);
    softEll(g, x - r * 0.52, y + r * 0.2, r * 0.2, r * 0.12, 'rgba(240,150,140,0.55)'); softEll(g, x + r * 0.52, y + r * 0.2, r * 0.2, r * 0.12, 'rgba(240,150,140,0.55)');
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = r * 0.07;
    for (const sd of [-1, 1]) { g.beginPath(); g.arc(x + sd * r * 0.36, y - r * 0.12, r * 0.16, Math.PI * 0.12, Math.PI * 0.88); g.stroke(); }
    g.beginPath(); g.arc(x, y + r * 0.22, r * 0.22, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  }
  function magnifier(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
    line(g, 10, 10, 30, 30, 12, col); ellP(g, -4, -4, 20, 20); g.lineWidth = 7; g.strokeStyle = col; g.stroke(); g.restore();
  }
  function speakerIcon(g, x, y, s, waves, col) {
    g.save(); g.translate(x, y); g.scale(s, s);
    polyP(g, [-40, -20, -14, -20, 14, -48, 14, 48, -14, 20, -40, 20]); paint(g, col || '#3A8594', 5);
    g.lineCap = 'round'; for (let i = 0; i < waves; i++) { g.beginPath(); g.arc(14, 0, 34 + i * 26, -0.7, 0.7); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
    g.restore();
  }
  // a figure from the Characters kit drawn as a flat silhouette (or any draw(g) callback), through one reused offscreen canvas
  let SIL = null;
  function silhouette(g, draw, col, alpha) {
    if (alpha != null && alpha <= 0.001) return;
    const cw = g.canvas ? g.canvas.width : W, ch = g.canvas ? g.canvas.height : H;
    if (!SIL || SIL.width !== cw || SIL.height !== ch) SIL = mkCanvas(cw, ch);
    const sg = SIL.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, cw, ch);
    if (g.getTransform) sg.setTransform(g.getTransform()); sg.lineCap = 'round'; sg.lineJoin = 'round';
    draw(sg);
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = col || '#2B2622'; sg.fillRect(0, 0, cw, ch); sg.globalCompositeOperation = 'source-over';
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (alpha != null) g.globalAlpha *= alpha; g.drawImage(SIL, 0, 0); g.restore();
  }
  // a cast member's head and shoulders inside a round slot (needs the Characters kit); head offsets are measured once per id
  const HEADM = {};
  function portrait(g, who, x, y, r, o) {
    o = o || {}; const P = global.POV; if (!P || typeof P.figure !== 'function') return false;
    let m = HEADM[who];
    if (!m) { try { const c = mkCanvas(2, 2), cg = c.getContext('2d'); const a = P.figure(cg, who, { x: 0, y: 0, scale: 1, shadow: false }); m = HEADM[who] = { hx: a.head[0], hy: a.head[1], hr: a.headR || 100 }; } catch (e) { return false; } }
    const sc = r * (o.fill || 0.56) / m.hr;
    g.save(); ellP(g, x, y, r, r); g.clip();
    try { P.figure(g, who, Object.assign({ x: x - m.hx * sc, y: y + r * 0.12 - m.hy * sc, scale: sc, shadow: false }, o.fig || {})); } catch (e) { /* the slot stays empty */ }
    g.restore(); return true;
  }

  // ---------------------------------------------------------------- BEDROOM (Q02 "eleven at night", Q05 "lately, I sleep", Q06 "two in the morning")
  // SETS.bedroom(g, o): a bed seen side-on (headboard left, pillow, bottom sheet), a bedside table with a lamp and the phone, a window
  // with curtains, a wall clock (o.clock '11:00' | '2:00' | hours), a door (right), a rug. o.tod 'night' (default) | 'day'; o.lamp (true:
  // the bedside lamp on, a warm pool; default off); o.phoneGlow 0..1 (the phone on the table lights up, cold blue; it pulses with o.t);
  // o.phone 'table' (default) | 'down' (face down, dark) | false (not on the table: the hero holds it). Text: none.
  // Anchors: pillow (where the pillow is under a lying head), lie (the bed line under the pelvis: POV.figure(g, 'hero', {pose: 'lie', x, y,
  // scale: s, facing: -1}) puts the head on the pillow), sitUp (the hips of a figure sitting up in bed, facing 1, legs along the
  // bed: draw bedroomFront with o.sitUp), bed (sitting on the bed's
  // front edge: a seatAt point, s 0.95, feet on the floor; fold the duvet back, o.duvet 0), standL, standR (standing either side),
  // door (just inside the door, s 0.92), phone (the phone on the table), lamp, clock {r}, window, left, center, right.
  // SETS.bedroomFront(g, o): the duvet, drawn over whoever lies in the bed (draw it for an empty bed too: it is the made bed).
  // It is fitted to the Characters kit's pose 'lie' (or 'lie_side') drawn at anchors.lie with facing -1 (head on the pillow): it covers
  // that figure from the chest down. o.sitUp: true fits it to a figure sitting up at anchors.sitUp instead (over the lap and the legs).
  // o.duvet 0..1 (1 default: up to the chin, or the waist when sitting up; lower values pull it down toward the foot; 0: folded at the
  // foot, for sitting on the edge), o.duvetX (its head-end edge, set px, overriding o.duvet), o.hump (1: the body's lump under it; 0
  // flat), o.tod/o.lamp as the set (the night light falls on it too).
  const YB = { FY: 800, wall: '#F3CFAE', wallSh: '#E6B48E', skirt: '#E0A87E', floor: '#C98B5E', floorLine: '#B07A50', floorSh: '#9C6247',
    wood: '#9C6A48', woodSh: '#86593C', woodLt: '#B9824F', woodLtSh: '#9C6A48', duvet: '#E37F78', duvetSh: '#C9655F', duvetHi: '#F2A49B', sheet: '#FFF8EE', sheetSh: '#EADFCF',
    curtain: '#3A8594', curtainSh: '#2F7280', rod: '#7E5A3E', winFrame: '#F6E6C8', rug: '#7FC4C9', rugSh: '#6AB0B5', shade: '#F4BF54', shadeSh: '#DCA640',
    lampBase: '#3A8594', door: '#B07446', doorSh: '#965E35', doorFrame: '#C98A55',
    win: { x: 720, y: 140, w: 440, h: 330, t: 22, m: 18 }, bed: { x0: 476, x1: 1334, top: 655, edge: 690, side: 765, rail: 838, floor: 905 }, clock: [1262, 214, 70], phone: [349, 628] };
  const BEDNIGHT = [[0, '#DCD8F0'], [0.22, '#ABA2C8'], [0.55, '#7774A6'], [1, '#55588A']];
  const BEDLAMP = [[0, '#FFF1D8'], [0.18, '#E9C6A8'], [0.5, '#8E84AE'], [1, '#5A5D90']];
  function bedroomGrade(g, o) {
    if (o.tod === 'day') return;
    if (o.lamp) grade(g, 268, 520, 40, 1500, BEDLAMP); else grade(g, 940, 300, 60, 1550, BEDNIGHT);
  }
  function bedroomPanes(g, skyK) {
    const Wn = YB.win, gw = Wn.w - 2 * Wn.t, pw = (gw - Wn.m) / 2;
    for (const px of [Wn.x + Wn.t, Wn.x + Wn.t + pw + Wn.m]) { clipDo(g, () => rectP(g, px, Wn.y + Wn.t, pw, Wn.h - 2 * Wn.t), () => sky(g, Wn.x + Wn.t, Wn.y + Wn.t, gw, Wn.h - 2 * Wn.t, skyK, 71)); rectP(g, px, Wn.y + Wn.t, pw, Wn.h - 2 * Wn.t); paint(g, null, 2.6, X.inkSoft); }
  }
  function bedFrame(g) {
    const B = YB.bed, P = YB;
    floorShadow(g, 905, B.floor + 2, 500, 18, P.floorSh, 6);
    // headboard (left) and footboard (right) seen edge-on, legs, the side rail
    shape(g, () => rrP(g, 408, 452, 70, B.floor - 452, [30, 30, 4, 4]), P.wood, LW.big, P.woodSh, () => rectP(g, 452, 440, 30, 480));
    rrP(g, 420, 480, 46, 200, 16); paint(g, null, LW.detail);
    shape(g, () => rrP(g, 1330, 598, 58, B.floor - 598, [24, 24, 4, 4]), P.wood, LW.big, P.woodSh, () => rectP(g, 1366, 590, 30, 330));
    for (const lx of [512, 1296]) shape(g, () => rectP(g, lx - 12, B.rail - 4, 24, B.floor - B.rail + 4), P.woodSh, LW.small);
    // the mattress: top surface strip, side; the bottom sheet over it
    shape(g, () => rrP(g, B.x0, B.top, B.x1 - B.x0, B.side - B.top, 18), P.sheet, LW.big, P.sheetSh, () => rectP(g, B.x0, B.side - 26, B.x1 - B.x0, 30));
    line(g, B.x0 + 14, B.edge, B.x1 - 14, B.edge, LW.detail, rgba(INK, 0.45));
    shape(g, () => rrP(g, 470, B.side - 6, 866, B.rail - B.side + 6, 8), P.woodLt, LW.big, P.woodLtSh, () => rectP(g, 470, B.rail - 22, 866, 22));
    // pillow
    shape(g, () => { g.beginPath(); g.moveTo(498, B.edge); g.bezierCurveTo(470, 630, 490, 580, 548, 576); g.quadraticCurveTo(620, 566, 700, 580); g.bezierCurveTo(746, 590, 748, 660, 726, B.edge); g.closePath(); }, P.sheet, LW.big, P.sheetSh, () => ellP(g, 660, 690, 120, 40));
    g.beginPath(); g.moveTo(556, 630); g.quadraticCurveTo(610, 646, 672, 626); g.lineWidth = LW.detail; g.strokeStyle = rgba(INK, 0.5); g.stroke();
  }
  function bedsideTable(g, o) {
    const P = YB;
    floorShadow(g, 305, 884, 120, 12, P.floorSh, 4);
    for (const lx of [222, 386]) shape(g, () => rectP(g, lx - 9, 820, 18, 62), P.woodSh, LW.small);
    shape(g, () => rectP(g, 206, 650, 196, 176), P.woodLt, LW.big, P.woodLtSh, () => rectP(g, 366, 650, 36, 176));
    rectP(g, 224, 690, 160, 56); paint(g, null, LW.detail); ellP(g, 304, 718, 8, 8); paint(g, '#F4BF54', LW.detail);
    rectP(g, 224, 760, 160, 50); paint(g, null, LW.detail); ellP(g, 304, 785, 8, 8); paint(g, '#F4BF54', LW.detail);
    // the top seen a little from above
    shape(g, () => polyP(g, [212, 616, 396, 616, 410, 652, 198, 652]), P.wood, LW.big, P.woodSh, () => polyP(g, [198, 642, 410, 642, 410, 652, 198, 652]));
    // lamp: a round teal base, a stem, a tapered shade
    shape(g, () => { g.beginPath(); g.moveTo(240, 628); g.quadraticCurveTo(226, 590, 252, 566); g.lineTo(284, 566); g.quadraticCurveTo(310, 590, 296, 628); g.closePath(); }, P.lampBase, LW.small, dark(P.lampBase, 0.82), () => rectP(g, 276, 556, 40, 80));
    shape(g, () => rectP(g, 264, 528, 8, 40), '#C9CED3', LW.detail);
    shape(g, () => polyP(g, [222, 470, 314, 470, 340, 534, 196, 534]), P.shade, LW.big, P.shadeSh, () => polyP(g, [290, 470, 314, 470, 340, 534, 306, 534]));
    if (o.lamp) { softFill(g, 10, 'rgba(255,244,200,0.7)', () => polyP(g, [226, 474, 310, 474, 334, 530, 202, 530]), 'screen'); polyP(g, [222, 470, 314, 470, 340, 534, 196, 534]); paint(g, null, LW.big); }
    // a glass of water
    shape(g, () => polyP(g, [366, 612, 390, 612, 388, 580, 368, 580]), 'rgba(220,240,246,0.95)', LW.detail);
    // the phone lying on the table top (seen at an angle)
    const ph = o.phone == null ? 'table' : o.phone;
    if (ph) { const [px, py] = YB.phone; shape(g, () => polyP(g, [px - 34, py - 8, px + 26, py - 10, px + 36, py + 6, px - 26, py + 8]), ph === 'down' ? '#2E3038' : '#3D3F48', LW.small);
      if (ph !== 'down') { polyP(g, [px - 27, py - 5, px + 23, py - 7, px + 30, py + 4, px - 21, py + 5]); paint(g, '#2B3E4A', 0); } }
  }
  function bedroomStatic(g, o) {
    const P = YB, FY = P.FY, day = o.tod === 'day', skyK = day ? 'morning' : 'night';
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    planks(g, FY, P.floor, P.floorLine);
    shape(g, () => rectP(g, -10, FY - 22, W + 20, 22), P.skirt, LW.detail);
    // window with teal curtains on a rod
    const Wn = P.win;
    windowBox(g, Wn.x, Wn.y, Wn.w, Wn.h, { sky: skyK, seed: 71, frame: P.winFrame, ink: X.inkSoft, t: Wn.t, mull: Wn.m });
    curtain(g, Wn.x - 100, Wn.y - 40, 110, Wn.h + 96, P, false); curtain(g, Wn.x + Wn.w - 10, Wn.y - 40, 110, Wn.h + 96, P, true);
    shape(g, () => rrP(g, Wn.x - 124, Wn.y - 48, Wn.w + 248, 12, 6), P.rod, LW.detail);
    for (const ex of [Wn.x - 124, Wn.x + Wn.w + 124]) { ellP(g, ex, Wn.y - 42, 11, 11); paint(g, P.rod, LW.detail); }
    // a small framed picture over the bedside table (hills and a sun, no text)
    shape(g, () => rectP(g, 228, 236, 150, 120), '#C98A3E', LW.small);
    clipDo(g, () => rectP(g, 240, 248, 126, 96), () => { g.fillStyle = '#FFF1D2'; g.fillRect(240, 248, 126, 96); ellP(g, 330, 280, 16, 16); g.fillStyle = '#F4BF54'; g.fill(); ellP(g, 270, 366, 90, 50); g.fillStyle = '#9DCFC6'; g.fill(); ellP(g, 360, 372, 70, 50); g.fillStyle = '#7FC4C9'; g.fill(); });
    rectP(g, 240, 248, 126, 96); paint(g, null, LW.detail);
    // the wall clock (hands are live)
    const [cx0, cy, cr] = P.clock, cx = o.clockX != null ? o.clockX : cx0; if (o.clock !== false) clockFaceRim(g, cx, cy, cr, '#C98A3E', mix(P.wall, P.wallSh, 0.85));
    // the door (right)
    shape(g, () => rectP(g, 1580, 196, 250, FY - 196 + 2), P.doorFrame, LW.big, dark(P.doorFrame, 0.86), () => rectP(g, 1580, 196, 250, 18));
    shape(g, () => rectP(g, 1602, 216, 206, FY - 216 + 2), P.door, LW.small, P.doorSh, () => rectP(g, 1770, 216, 38, FY - 214));
    for (const [py, ph] of [[250, 220], [500, 250]]) { rectP(g, 1630, py, 150, ph); paint(g, null, LW.detail); }
    ellP(g, 1782, 500, 12, 12); paint(g, '#F4BF54', LW.small);
    wallBand(g, P.wall, P.wallSh, [0, 0, W, FY - 22], [-20, 110, 600, 20, 1300, 20, W + 20, 110]);
    line(g, 0, FY, W, FY, LW.arch);
    // rug and slippers
    shape(g, () => ellP(g, 990, 968, 470, 64), P.rug, LW.small, P.rugSh, () => ellP(g, 1010, 990, 470, 50));
    g.save(); g.setLineDash([14, 12]); ellP(g, 990, 968, 420, 48); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.stroke(); g.restore();
    for (const [sx, rot] of [[690, -0.1], [772, 0.1]]) { g.save(); g.translate(sx, 944); g.rotate(rot); shape(g, () => rrP(g, -46, -14, 92, 28, 14), '#E9EEF2', LW.small, '#C9D3DC', () => rectP(g, -50, 4, 100, 20)); shape(g, () => { g.beginPath(); g.moveTo(-6, 6); g.quadraticCurveTo(-4, -26, 16, -26); g.quadraticCurveTo(34, -26, 34, 6); g.closePath(); }, '#7BAFE1', LW.small, '#6497C9', () => rectP(g, 18, -30, 30, 40)); g.restore(); }
    if (day) {
      clipDo(g, () => rectP(g, 0, 0, W, FY), () => softFill(g, 14, 'rgba(255,250,232,0.35)', () => polyP(g, [742, 160, 1140, 160, 1500, FY, 980, FY]), 'screen'));
      softFill(g, 16, 'rgba(255,248,226,0.35)', () => polyP(g, [980, FY + 6, 1500, FY + 6, 1720, H, 1080, H]), 'screen');
    }
    bedsideTable(g, o);
    bedFrame(g);
    bedroomGrade(g, o);
    if (!day) {
      bedroomPanes(g, 'night');
      softFill(g, 40, 'rgba(160,170,230,0.16)', () => polyP(g, [760, 470, 1120, 470, 1420, FY + 40, 700, FY + 40]), 'screen');
      if (o.lamp) { softFill(g, 46, 'rgba(255,214,150,0.4)', () => ellP(g, 268, 540, 300, 210), 'screen'); softFill(g, 10, 'rgba(255,244,200,0.75)', () => polyP(g, [226, 474, 310, 474, 334, 530, 202, 530]), 'screen'); }
    }
  }
  function bedroomAnchors() {
    const [cx, cy, cr] = YB.clock, [px, py] = YB.phone;
    return { pillow: { x: 620, y: 568, s: 0.9 }, lie: { x: 880, y: 672, s: 0.9, facing: -1 }, lie2: { x: 880 + LIE2.dx, y: 672 + LIE2.dy, s: LIE2.s, facing: -1 }, pillow2: { x: 620 + LIE2.dx, y: 568 + LIE2.dy, s: LIE2.s }, sitUp: { x: 720, y: 676, s: 0.9, facing: 1 }, bed: { x: 1010, y: 690, s: 0.95 },
      standL: { x: 330, y: 985, s: 1 }, standR: { x: 1500, y: 985, s: 1 }, door: { x: 1705, y: 905, s: 0.92 },
      phone: { x: px, y: py, s: 1 }, lamp: { x: 268, y: 500, s: 1 }, clock: { x: cx, y: cy, s: 1, r: cr }, window: { x: 940, y: 305, s: 1 },
      left: { x: 330, y: 985, s: 1 }, center: { x: 1000, y: 985, s: 1 }, right: { x: 1500, y: 985, s: 1 } };
  }
  function bedroomKey(o) { return 'bedroom|' + (o.tod === 'day' ? 'day' : 'night') + '|' + (o.lamp ? 1 : 0) + '|' + (o.phone == null ? 'table' : o.phone || 'none') + (o.clock === false ? '|noclock' : o.clockX != null ? '|cx' + o.clockX : ''); }
  // the second sleeper (o.two): lies behind the first, further up the frame; its pillow peeks over the first pillow
  const LIE2 = { dx: 100, dy: -122, s: 0.88 };
  function bedPillow(g, dx, dy) {
    const B = YB.bed, P = YB, path = () => { g.beginPath(); g.moveTo(498 + dx, B.edge + dy); g.bezierCurveTo(470 + dx, 630 + dy, 490 + dx, 580 + dy, 548 + dx, 576 + dy); g.quadraticCurveTo(620 + dx, 566 + dy, 700 + dx, 580 + dy); g.bezierCurveTo(746 + dx, 590 + dy, 748 + dx, 660 + dy, 726 + dx, B.edge + dy); g.closePath(); };
    shape(g, path, P.sheet, LW.big, P.sheetSh, () => ellP(g, 660 + dx, 690 + dy, 120, 40));
    g.beginPath(); g.moveTo(556 + dx, 630 + dy); g.quadraticCurveTo(610 + dx, 646 + dy, 672 + dx, 626 + dy); g.lineWidth = LW.detail; g.strokeStyle = rgba(INK, 0.5); g.stroke();
    return path;
  }
  SETS.bedroom = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), day = o.tod === 'day';
    blit(g, xf, layer(bedroomKey(o), devRes(g, xf), (lg) => bedroomStatic(lg, o)));
    if (o.two) live(g, xf, (g2) => { for (const [dx, dy] of [[LIE2.dx, LIE2.dy], [0, 0]]) { const path = bedPillow(g2, dx, dy); if (!day) { g2.save(); path(); g2.clip(); bedroomGrade(g2, o); g2.restore(); path(); paint(g2, null, LW.big); } } });
    live(g, xf, (g2) => {
      const [cx0, cy, cr] = YB.clock, cx = o.clockX != null ? o.clockX : cx0; if (o.clock !== false) clockHands(g2, cx, cy, cr, o.clock != null ? o.clock : (day ? 7.5 : 23));
      const glow = clamp(o.phoneGlow || 0), ph = o.phone == null ? 'table' : o.phone;
      if (glow > 0 && ph === 'table') {
        const [px, py] = YB.phone, p = 0.85 + 0.15 * Math.sin((o.t || 0) * TAU * 1.6);
        softEll(g2, px, py - 30, 190 * glow, 150 * glow, 'rgba(170,220,255,' + (0.45 * glow * p).toFixed(3) + ')');
        polyP(g2, [px - 27, py - 5, px + 23, py - 7, px + 30, py + 4, px - 21, py + 5]); g2.fillStyle = mix('#2B3E4A', '#E6F7FF', glow); g2.fill();
        softEll(g2, px + 10, py - 150, 80 * glow, 120 * glow, 'rgba(200,236,255,' + (0.26 * glow * p).toFixed(3) + ')');
      }
    });
    const R = result(xf, bedroomAnchors(), 985, YB.FY, { tint: day ? null : (o.lamp ? '#C3B2C6' : '#9C98C4') });
    if (o.clock === false) delete R.anchors.clock; else if (o.clockX != null) R.anchors.clock.x = o.clockX * xf.z + xf.ox;
    return R;
  };
  // the duvet: from its head-end edge to the foot, a lump where the body lies, a turned-down sheet band, the hem hanging over the side
  // heights above the mattress's front edge, fitted to the Characters kit's pose 'lie' at anchors.lie and to a figure sitting up at anchors.sitUp
  const DUVET_LIE = [[640, 222], [700, 262], [770, 268], [850, 228], [910, 198], [990, 170], [1070, 150], [1120, 150], [1172, 162], [1236, 104], [1300, 56], [1340, 36]];
  const DUVET_SIT = [[640, 104], [720, 116], [800, 104], [900, 94], [1000, 98], [1060, 106], [1130, 72], [1210, 52], [1290, 40], [1340, 34]];
  function duvetTop(x, hump, P) {
    P = P || DUVET_LIE; if (x <= P[0][0]) return YB.bed.edge - P[0][1] * hump;
    for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const u = (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), s = u * u * (3 - 2 * u); return YB.bed.edge - lerp(P[i - 1][1], P[i][1], s) * hump; }
    return YB.bed.edge - P[P.length - 1][1] * hump;
  }
  function duvetDraw(g, o) {
    const B = YB.bed, P = YB, cover = o.duvet == null ? 1 : clamp(o.duvet), hump = o.hump == null ? 1 : clamp(o.hump, 0, 2), foot = 1340;
    let path;
    if (cover < 0.12) {   // folded at the foot of the bed
      const x0 = 1110;
      path = () => { g.beginPath(); g.moveTo(x0, B.edge - 4); g.bezierCurveTo(x0 - 14, B.edge - 50, x0 + 10, B.edge - 74, x0 + 60, B.edge - 72); g.lineTo(foot - 10, B.edge - 70); g.quadraticCurveTo(foot + 14, B.edge - 40, foot, B.edge + 40); g.lineTo(foot, B.side + 24); g.quadraticCurveTo(lerp(x0, foot, 0.5), B.side + 34, x0 + 10, B.side + 20); g.closePath(); };
      shape(g, path, P.duvet, LW.big, P.duvetSh, () => rectP(g, x0 - 20, B.edge - 4, 400, 140));
      line(g, x0 + 30, B.edge - 30, foot - 20, B.edge - 32, LW.detail, rgba(INK, 0.5));
      return path;
    }
    const prof = o.sitUp ? DUVET_SIT : DUVET_LIE, ex = o.duvetX != null ? o.duvetX : lerp(1150, 650, (cover - 0.12) / 0.88), hemY = B.side + 26, n = 28;
    // o.two (I Told One Person): a second sleeper at anchors.lie2, behind and above the first; the duvet's top follows the higher of the two
    const topAt = (x) => {
      const a = duvetTop(x, hump, prof), xs = DUVET_LIE[0][0] + LIE2.dx + 120; if (!o.two || o.sitUp || x < xs - 100) return a;
      const far = duvetTop(Math.max(x, xs) - LIE2.dx, hump, prof) + LIE2.dy;
      if (x >= xs) return Math.min(a, far);
      const u = (x - xs + 100) / 100; return Math.min(a, lerp(a, far, u * u * (3 - 2 * u)));   // the duvet climbs over the far sleeper's shoulder
    };
    const tops = []; for (let i = 0; i <= n; i++) { const x = lerp(ex, foot, i / n); tops.push([x, topAt(x)]); }
    path = () => {
      g.beginPath(); g.moveTo(ex - 4, B.edge + 6); g.quadraticCurveTo(ex - 14, tops[0][1] + 10, tops[0][0] + 6, tops[0][1] - 2);
      for (let i = 1; i <= n; i++) g.lineTo(tops[i][0], tops[i][1]);
      g.quadraticCurveTo(foot + 18, B.edge - 20, foot + 4, B.edge + 24); g.lineTo(foot + 2, hemY);
      for (let i = 6; i >= 0; i--) { const x = lerp(ex, foot, i / 6); g.quadraticCurveTo(x + (foot - ex) / 12, hemY + (i % 2 ? 14 : 4), x, hemY + (i % 2 ? 2 : 10)); }
      g.closePath();
    };
    shape(g, path, P.duvet, LW.big, P.duvetSh, () => { g.beginPath(); g.moveTo(ex - 40, B.edge + 18); for (let i = 0; i <= 10; i++) g.lineTo(lerp(ex, foot + 40, i / 10), B.edge + 18 + Math.sin(i * 1.3) * 6); g.lineTo(foot + 40, hemY + 40); g.lineTo(ex - 40, hemY + 40); g.closePath(); });
    // a print of soft dots, the side seam, a fold line or two
    clipDo(g, path, () => { g.fillStyle = P.duvetHi; for (let i = 0; i < 44; i++) { const x = ex + 30 + ((i * 97) % Math.max(60, foot - ex - 40)), y = B.edge - 250 + ((i * 53) % 330); ellP(g, x, y, 6, 6); g.fill(); } });
    g.beginPath(); for (let i = 0; i <= 12; i++) { const x = lerp(ex + 10, foot - 6, i / 12); i ? g.lineTo(x, B.edge + 12 + Math.sin(i * 1.3) * 5) : g.moveTo(x, B.edge + 12); } g.lineWidth = LW.detail; g.strokeStyle = rgba(INK, 0.55); g.stroke();
    if (hump > 0.3) { g.beginPath(); g.moveTo(1095, topAt(1095) + 14); g.quadraticCurveTo(1080, B.edge - 20, 1050, B.edge - 6); g.lineWidth = LW.detail; g.strokeStyle = rgba(INK, 0.4); g.stroke(); }
    // the turned-down sheet at the head end
    if (cover > 0.3) {
      const bw = 40, top0 = tops[0][1], top1 = topAt(ex + bw);
      shape(g, () => { g.beginPath(); g.moveTo(ex - 4, B.edge + 6); g.quadraticCurveTo(ex - 14, top0 + 10, ex + 6, top0 - 2); g.lineTo(ex + bw, top1 - 1); g.quadraticCurveTo(ex + bw - 8, lerp(top1, hemY, 0.5), ex + bw + 4, hemY + 6); g.lineTo(ex + 2, hemY + 4); g.closePath(); }, P.sheet, LW.small, P.sheetSh, () => rectP(g, ex - 20, B.edge + 10, 80, 80));
    }
    return path;
  }
  SETS.bedroomFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    live(g, xf, (g2) => {
      const path = duvetDraw(g2, o);
      if (o.tod !== 'day') { g2.save(); path(); g2.clip(); bedroomGrade(g2, o); g2.restore(); path(); paint(g2, null, LW.big); }
    });
    return result(xf, bedroomAnchors(), 985, YB.FY);
  };

  // ---------------------------------------------------------------- ATM (Q06 "the ATM went offline")
  // SETS.atm(g, o): a cash machine with no face, set in a wall: o.place 'street' (default: a stone bank front, a canopy, the pavement) |
  // 'lobby' (a bank lobby: tiles, a teal band, a plant). o.screen 'welcome' (default) | 'cash' | 'out' (OUT OF SERVICE, red, ~70 px
  // letters at zoom 1); o.from + o.flip 0..1 flip the screen from one to the other (a quick vertical squash with a flash at 0.5);
  // o.cash 0..1 (notes out of the slot; default 1 on 'cash'); o.queue (false: no queue rope or floor line); o.t (the out screen blinks).
  // Anchors: atm (screen centre; w, h = the screen in set px), slot (cash slot), keypad, queue1..queue5 (in line to the left, facing
  // right, toward the machine; queue1 next to it, clear of the screen), left, center, right. SETS.atmFront: nothing stands in front
  // (returns the anchors). SETS.atmScreen(g, x, y, w, h, o): the screen alone, centred on (x, y), at any size, for a close-up flip
  // (o.screen, o.from, o.flip, o.t, o.glass false: no glare).
  const YA = { FY: 820, cab: '#5B6B78', cabSh: '#4C5A66', cabLt: '#6E7E8B', bezel: '#3F4B55', key: '#D9E0E5', keySh: '#B5C0C8', slot: '#1E262C',
    stone: '#EDCB98', stoneSh: '#DDB37C', stoneLine: '#C99E68', plinth: '#B9824F', plinthSh: '#9C6A48', pave: '#E9D9B5', paveLine: '#CDB894', kerb: '#BDB4A3',
    scr: { x: 1490, y: 422, w: 384, h: 236 } };
  function atmScreenContent(g, kind, t) {
    // design space 384 x 236, centred on 0, 0
    const w = 384, h = 236;
    if (kind === 'out') {
      g.fillStyle = '#1E2A33'; g.fillRect(-w / 2, -h / 2, w, h);
      const blink = 0.82 + 0.18 * (Math.sin((t || 0) * TAU * 0.8) > -0.3 ? 1 : 0);
      g.save(); g.globalAlpha *= blink;
      softEll(g, 0, 0, 200, 110, 'rgba(255,90,78,0.18)');
      g.fillStyle = '#FF6B5E'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(1000, 70); spaced(g, 3);
      g.fillText('OUT OF', 0, -42); g.fillText('SERVICE', 0, 42); spaced(g, 0);
      g.restore();
      return;
    }
    const gr = g.createLinearGradient(0, -h / 2, 0, h / 2);
    if (kind === 'cash') { gr.addColorStop(0, '#2F8A72'); gr.addColorStop(1, '#22675A'); } else { gr.addColorStop(0, '#2C7A8A'); gr.addColorStop(1, '#215E6B'); }
    g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h);
    ellP(g, 120, -90, 160, 120); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fill();
    if (kind === 'cash') {
      for (let i = 2; i >= 0; i--) { g.save(); g.translate(-100 + i * 8, 4 - i * 10); g.rotate(-0.12); rrP(g, -60, -34, 120, 68, 8); paint(g, i ? '#9CCB8A' : '#B9DCA8', 3.5); ellP(g, 0, 0, 18, 18); paint(g, i ? '#86B874' : '#9CCB8A', 3); g.restore(); }
      g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(1000, 76); g.fillText('CASH', 66, 6);
    } else {
      g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(1000, 64); g.fillText('WELCOME', 0, -36);
      rrP(g, -56, 22, 112, 70, 10); paint(g, '#F4BF54', 3.5); rectP(g, -56, 38, 112, 14); paint(g, '#3F4B55', 0); rrP(g, -42, 62, 30, 20, 4); paint(g, '#FFE9A8', 2.5);
    }
  }
  SETS.atmScreen = function (g, x, y, w, h, o) {
    o = o || {}; refresh();
    const flip = o.from ? clamp(o.flip == null ? 1 : o.flip) : 1, kind = o.from && flip < 0.5 ? o.from : (o.screen || 'welcome');
    const sy = o.from ? Math.max(0.04, Math.abs(Math.cos(flip * Math.PI))) : 1, k = Math.min(w / 384, h / 236);
    g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round';
    rectP(g, -w / 2, -h / 2, w, h); paint(g, '#10171C', 0);
    g.save(); rectP(g, -w / 2, -h / 2, w, h); g.clip(); g.scale(1, sy); g.scale(w / 384, h / 236); atmScreenContent(g, kind, o.t);
    // scanlines
    g.fillStyle = 'rgba(0,0,0,0.07)'; for (let yy = -118; yy < 118; yy += 6) g.fillRect(-192, yy, 384, 2);
    g.restore();
    if (o.from && Math.abs(flip - 0.5) < 0.16) { const a = 1 - Math.abs(flip - 0.5) / 0.16; rectP(g, -w / 2, -3 * k - h * 0.04 * a, w, 6 * k + h * 0.08 * a); g.fillStyle = 'rgba(255,255,255,' + (0.9 * a).toFixed(3) + ')'; g.fill(); }
    if (o.glass !== false) clipDo(g, () => rectP(g, -w / 2, -h / 2, w, h), () => { g.fillStyle = 'rgba(255,255,255,0.08)'; polyP(g, [w * 0.05, -h / 2, w * 0.22, -h / 2, -w * 0.05, h / 2, -w * 0.22, h / 2]); g.fill(); });
    rectP(g, -w / 2, -h / 2, w, h); paint(g, null, Math.max(2, 3 * k));
    g.restore();
  };
  function atmMachine(g, o) {
    const P = YA;
    // the niche in the wall: a dark reveal with an inner shadow, a stone or teal surround
    shape(g, () => rrP(g, 1196, 136, 588, 668, 26), o.place === 'lobby' ? '#3A8594' : P.stoneSh, LW.big, o.place === 'lobby' ? '#2F7280' : dark(P.stoneSh, 0.9), () => rectP(g, 1196, 770, 588, 40));
    shape(g, () => rrP(g, 1230, 170, 520, 610, 16), '#3A434B', LW.small, '#2E363D', () => polyP(g, [1230, 170, 1750, 170, 1750, 200, 1262, 200, 1262, 780, 1230, 780]));
    // the cabinet face
    shape(g, () => rrP(g, 1262, 200, 456, 580, 12), P.cab, LW.big, P.cabSh, () => rectP(g, 1662, 200, 56, 580));
    // hood with a light strip
    shape(g, () => rectP(g, 1262, 200, 456, 56), P.cabLt, LW.small, P.cab, () => rectP(g, 1262, 240, 456, 16));
    rrP(g, 1300, 220, 380, 14, 7); paint(g, '#CFF3F0', LW.detail);
    // screen bezel and side buttons (the screen itself is live)
    shape(g, () => rrP(g, 1284, 288, 412, 268, 14), P.bezel, LW.small, dark(P.bezel, 0.85), () => rectP(g, 1284, 536, 412, 20));
    for (const bx of [1270, 1702]) for (let i = 0; i < 3; i++) { rrP(g, bx - 10, 330 + i * 64, 20, 34, 6); paint(g, P.key, LW.detail); }
    // card and receipt slots
    shape(g, () => rrP(g, 1560, 578, 120, 34, 8), P.cabLt, LW.small); rrP(g, 1574, 590, 92, 10, 5); paint(g, P.slot, 0);
    ellP(g, 1546, 595, 7, 7); paint(g, C.bubGreen, LW.detail);
    shape(g, () => rrP(g, 1300, 578, 140, 34, 8), P.cabLt, LW.small); rrP(g, 1314, 592, 112, 6, 3); paint(g, P.slot, 0);
    // keypad on a sloped shelf
    shape(g, () => polyP(g, [1290, 632, 1690, 632, 1710, 712, 1270, 712]), P.cabLt, LW.small, P.cab, () => polyP(g, [1270, 700, 1710, 700, 1710, 712, 1270, 712]));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const kx = 1404 + c * 50 + (r - 1.5) * -3, ky = 640 + r * 17; rrP(g, kx, ky, 40, 13, 3); paint(g, P.key, 1.8); }
    for (const [c, col] of [[0, C.badgeRed], [1, '#F4BF54'], [2, C.bubGreen]]) { rrP(g, 1572, 642 + c * 22, 60, 16, 4); paint(g, col, 1.8); }
    // cash slot
    shape(g, () => rrP(g, 1360, 732, 260, 34, 10), P.cabSh, LW.small); rrP(g, 1376, 744, 228, 10, 5); paint(g, P.slot, 0);
  }
  function atmStreet(g, o) {
    const P = YA, FY = P.FY;
    rectP(g, 0, 0, W, FY); paint(g, P.stone, 0);
    // stone blocks
    g.strokeStyle = P.stoneLine; g.lineWidth = 2.6; g.beginPath();
    for (let y = 60, r = 0; y < FY - 90; y += 92, r++) { g.moveTo(0, y); g.lineTo(W, y); for (let x = (r % 2) * 150; x < W; x += 300) { g.moveTo(x, y); g.lineTo(x, Math.min(y + 92, FY - 90)); } }
    g.stroke();
    shape(g, () => rectP(g, -10, FY - 92, W + 20, 92), P.plinth, LW.small, P.plinthSh, () => rectP(g, -10, FY - 30, W + 20, 30));
    // a shop window on the left (behind the queue): dark glass, reflections, a frame
    shape(g, () => rectP(g, 70, 150, 960, 560), '#9C6A48', LW.big, '#86593C', () => rectP(g, 70, 690, 960, 20));
    rectP(g, 96, 176, 908, 510); paint(g, '#4E7F86', LW.small);
    clipDo(g, () => rectP(g, 96, 176, 908, 510), () => { g.fillStyle = 'rgba(255,255,255,0.14)'; for (const [a, w] of [[220, 70], [330, 26], [640, 90], [780, 30]]) { polyP(g, [a, 176, a + w, 176, a + w - 260, 686, a - 260, 686]); g.fill(); } softFill(g, 30, 'rgba(255,240,210,0.18)', () => ellP(g, 560, 420, 380, 160)); });
    line(g, 550, 176, 550, 686, LW.small); shape(g, () => rectP(g, 62, 706, 976, 18), '#B9824F', LW.small);
    // the canopy and the lit sign over the machine
    shape(g, () => polyP(g, [1170, 70, 1810, 70, 1840, 128, 1140, 128]), '#3A8594', LW.big, '#2F7280', () => polyP(g, [1140, 112, 1840, 112, 1840, 128, 1140, 128]));
    for (let i = 0; i < 7; i++) { const x0 = 1140 + i * 100; g.beginPath(); g.moveTo(x0, 128); g.quadraticCurveTo(x0 + 50, 160, x0 + 100, 128); g.closePath(); paint(g, i % 2 ? '#FFF8EC' : '#3A8594', LW.small); }
    softFill(g, 30, 'rgba(255,248,220,0.4)', () => ellP(g, 1490, 330, 330, 240), 'screen');
    rectP(g, 0, FY, W, H - FY); paint(g, P.pave, 0);
    g.strokeStyle = P.paveLine; g.lineWidth = 3; g.beginPath();
    for (const y of [852, 900, 966, 1050]) { g.moveTo(0, y); g.lineTo(W, y); }
    for (let x = -1200; x < W + 1200; x += 240) { g.moveTo(960 + (x - 960) * 0.55, FY); g.lineTo(x, H); }
    g.stroke();
    line(g, 0, FY, W, FY, LW.arch);
    if (o.queue !== false) { g.save(); g.setLineDash([46, 30]); line(g, 60, 1010, 1240, 1010, 10, '#F4BF54'); g.restore(); }
  }
  function atmLobby(g, o) {
    const P = BK, FY = YA.FY;
    tileFloor(g, FY, { col: P.floor, alt: P.floorAlt, line: P.floorLine, vpx: 960, vpy: 280, step: 200, h0: 36 });
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    shape(g, () => rectP(g, -10, 580, W + 20, 40), P.band, LW.small, dark(P.band, 0.88), () => rectP(g, -10, 606, W + 20, 14));
    rectP(g, -10, FY - 18, W + 20, 18); paint(g, '#D9C29C', LW.detail);
    // a framed poster (coins, no text), a plant, a bench
    shape(g, () => rectP(g, 300, 160, 240, 300), '#FFFDF6', LW.small, '#EFE6D6', () => rectP(g, 510, 160, 30, 300));
    clipDo(g, () => rectP(g, 318, 178, 204, 264), () => { g.fillStyle = '#BFE3E0'; g.fillRect(318, 178, 204, 264); ellP(g, 420, 460, 160, 80); g.fillStyle = '#9DCFC6'; g.fill(); });
    for (let i = 0; i < 5; i++) shape(g, () => { g.beginPath(); g.ellipse(410, 400 - i * 22, 50, 14, 0, 0, TAU); }, '#F4BF54', LW.detail, '#DCA640', () => rectP(g, 410, 400 - i * 22, 60, 20));
    rectP(g, 318, 178, 204, 264); paint(g, null, LW.detail);
    wallBand(g, P.wall, P.wallSh, [0, 0, W, 580], [-20, 120, 600, 30, 1300, 30, W + 20, 120]);
    softFill(g, 30, 'rgba(255,248,226,0.3)', () => ellP(g, 1490, 420, 420, 300), 'screen');
    line(g, 0, FY, W, FY, LW.arch);
    plant(g, 1870, 880, 0.85, { pot: '#B6D0EA', potSh: '#9DB8D4' }); floorShadow(g, 1870, 884, 80, 10, P.floorSh, 4);
    // the lit sign over the machine
    shape(g, () => rrP(g, 1340, 66, 300, 54, 12), '#3A8594', LW.small, '#2F7280', () => rectP(g, 1340, 102, 300, 18));
    if (o.queue !== false) {
      const posts = [110, 400, 690, 980];
      posts.forEach(x => { floorShadow(g, x, 884, 40, 8, P.floorSh, 3); shape(g, () => { g.beginPath(); g.ellipse(x, 876, 36, 10, 0, 0, TAU); }, '#C9CED3', LW.small); shape(g, () => rectP(g, x - 6, 560, 12, 316), '#D8DDE2', LW.small, '#B9C0C8', () => rectP(g, x + 1, 560, 5, 316)); ellP(g, x, 556, 12, 12); paint(g, '#D8DDE2', LW.small); });
      for (let i = 0; i < posts.length - 1; i++) { const a = posts[i], b = posts[i + 1]; g.beginPath(); g.moveTo(a, 570); g.quadraticCurveTo((a + b) / 2, 640, b, 570); g.lineWidth = 12 + LW.small * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = '#B9473F'; g.stroke(); }
    }
  }
  function atmSign(g, o) {
    const lobby = o.place === 'lobby', cy = lobby ? 93 : 99;
    if (!lobby) { shape(g, () => rrP(g, 1360, 72, 260, 56, 12), '#FFF8EC', LW.small, '#EFE2CC', () => rectP(g, 1360, 110, 260, 18)); }
    g.fillStyle = lobby ? '#FFFFFF' : '#2F7280'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(1000, 50); spaced(g, 6); g.fillText('CASH', 1492, cy + 2); spaced(g, 0);
  }
  function atmAnchors() {
    const S = YA.scr;
    return { atm: { x: S.x, y: S.y, s: 1, w: S.w, h: S.h }, slot: { x: 1490, y: 749, s: 1 }, keypad: { x: 1490, y: 672, s: 1 },
      queue1: { x: 1115, y: 985, s: 1, facing: 1 }, queue2: { x: 880, y: 985, s: 1, facing: 1 }, queue3: { x: 645, y: 985, s: 1, facing: 1 }, queue4: { x: 410, y: 985, s: 1, facing: 1 }, queue5: { x: 175, y: 985, s: 1, facing: 1 },
      left: { x: 420, y: 990, s: 1.02 }, center: { x: 960, y: 990, s: 1.02 }, right: { x: 1490, y: 990, s: 1.02 } };
  }
  SETS.atm = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), lobby = o.place === 'lobby';
    blit(g, xf, layer('atm|' + (lobby ? 'lobby' : 'street') + '|' + (o.queue === false ? 0 : 1), devRes(g, xf), (lg) => { if (lobby) atmLobby(lg, o); else atmStreet(lg, o); atmSign(lg, o); atmMachine(lg, o); }));
    live(g, xf, (g2) => {
      const S = YA.scr; SETS.atmScreen(g2, S.x, S.y, S.w, S.h, o);
      const screen = o.from && clamp(o.flip == null ? 1 : o.flip) < 0.5 ? o.from : (o.screen || 'welcome');
      const cash = o.cash != null ? clamp(o.cash) : (screen === 'cash' ? 1 : 0);
      if (cash > 0) {
        const e = easeOutCubic(cash);
        g2.save(); rectP(g2, 1300, 600, 380, 149); g2.clip();
        for (let i = 0; i < 3; i++) { const nx = 1420 + i * 46, ny = 749 - 70 * e + i * 6; rrP(g2, nx, ny, 90, 80, 6); paint(g2, i % 2 ? '#9CCB8A' : '#B9DCA8', LW.detail); ellP(g2, nx + 45, ny + 34, 14, 14); paint(g2, '#86B874', 2); }
        g2.restore();
        rrP(g2, 1376, 744, 228, 10, 5); paint(g2, YA.slot, 0);
      }
      if (screen === 'out') { const a = 0.5 + 0.5 * Math.sin((o.t || 0) * TAU * 0.8); rrP(g2, 1300, 220, 380, 14, 7); g2.fillStyle = 'rgba(255,107,94,' + (0.25 + 0.5 * a).toFixed(3) + ')'; g2.fill(); }
    });
    return result(xf, atmAnchors(), 990, YA.FY);
  };
  SETS.atmFront = function (g, o) { o = o || {}; return result(camXf(o.cam), atmAnchors(), 990, YA.FY); };

  // ---------------------------------------------------------------- DOORWAY (Q08 the secret fourth group)
  // SETS.doorway(g, o): a dark room, a door in the middle opening onto a warm lit room beyond. o.open 0..1 (0: shut, a line of light
  // under it; 1: swung right back, away from us; the figure fades in as it opens past ~0.15), o.light 0..1 (default 1: how bright the room beyond is), o.figure: the Characters kit's figure options
  // ({who: 'stranger' default, nod, pose, expr, ...}; false: none) drawn as a dark silhouette at anchors.figure; o.reveal 0..1 lights the
  // figure up as it steps into the light (0: silhouette); o.figureX/o.figureY move it (default the anchor). o.t.
  // Anchors: figure (standing in the doorway, s 0.74), threshold, room (standing in the dark room, near us), left, center, right.
  // SETS.doorwayFront: nothing stands in front (returns the anchors). SETS.silhouette(g, draw, color, alpha) draws any draw(g) as a
  // flat silhouette.
  const YD = { FY: 880, wall: '#3B3648', wallSh: '#2F2B3B', floor: '#2D2937', floorLine: '#262230', frame: '#5E4A3A', frameSh: '#4A3A2E', leaf: '#6B5442', leafSh: '#574436',
    x0: 820, x1: 1100, top: 250, f: 1500 };
  function doorwayStatic(g, o) {
    const P = YD, FY = P.FY;
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    planks(g, FY, P.floor, P.floorLine);
    rectP(g, -10, FY - 18, W + 20, 18); paint(g, P.wallSh, LW.detail);
    // dim shapes in the dark room: an armchair, a side table and lamp (off), a picture, a window with the night
    windowBox(g, 120, 160, 300, 300, { sky: 'night', seed: 33, frame: '#4A4552', ink: '#1c1c1c', t: 18, mull: 14 });
    shape(g, () => rectP(g, 1350, 250, 180, 140), '#4E4558', LW.small); rectP(g, 1366, 266, 148, 108); paint(g, '#3E3848', LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(160, FY + 70); g.lineTo(160, 640); g.quadraticCurveTo(160, 580, 230, 580); g.lineTo(470, 580); g.quadraticCurveTo(540, 580, 540, 640); g.lineTo(540, FY + 70); g.closePath(); }, '#453E50', LW.small, '#3A3444', () => rectP(g, 160, 760, 380, 200));
    for (const ax of [118, 470]) shape(g, () => rrP(g, ax, 690, 112, 260, 28), '#4B4357', LW.small, '#423B4D', () => rectP(g, ax, 880, 112, 80));
    for (const lx of [190, 510]) shape(g, () => rectP(g, lx - 10, FY + 70, 20, 40), '#2E2A36', LW.small);
    shape(g, () => rectP(g, 1500, 640, 160, 270), '#463F51', LW.small); shape(g, () => polyP(g, [1530, 520, 1630, 520, 1660, 600, 1500, 600]), '#4E4558', LW.small); shape(g, () => rectP(g, 1574, 600, 12, 40), '#3A3444', LW.detail);
    // the room beyond the door: a warm wall, a lamp's glow, a shelf
    const x0 = P.x0, x1 = P.x1, top = P.top;
    clipDo(g, () => rectP(g, x0, top, x1 - x0, FY - top), () => {
      const gr = g.createRadialGradient(960, 470, 40, 960, 520, 520); gr.addColorStop(0, '#FFF6DA'); gr.addColorStop(0.5, '#FFE3A6'); gr.addColorStop(1, '#F6C27A'); g.fillStyle = gr; g.fillRect(x0, top, x1 - x0, FY - top);
      rectP(g, x0, 760, x1 - x0, FY - 760); paint(g, '#E9B479', 0); line(g, x0, 760, x1, 760, 2.4, rgba('#9C6A48', 0.6));
      shape(g, () => rectP(g, 1010, 420, 80, 12), '#C98A55', 2); shape(g, () => rectP(g, 1020, 392, 18, 28), '#7BAFE1', 2); shape(g, () => rectP(g, 1044, 400, 14, 20), '#E37F78', 2);
    });
    // the door frame
    shape(g, () => { g.beginPath(); g.rect(x0 - 34, top - 34, x1 - x0 + 68, FY - top + 34); g.moveTo(x0, top); g.lineTo(x0, FY); g.lineTo(x1, FY); g.lineTo(x1, top); g.closePath(); }, P.frame, LW.big, P.frameSh, () => rectP(g, x0 - 40, top - 40, x1 - x0 + 80, 16));
    rectP(g, x0, top, x1 - x0, FY - top); paint(g, null, LW.small);
    // the threshold strip
    shape(g, () => polyP(g, [x0 - 6, FY - 6, x1 + 6, FY - 6, x1 + 14, FY + 8, x0 - 14, FY + 8]), '#7A6150', LW.small);
    wallBand(g, P.wall, P.wallSh, [0, 0, W, FY - 18], [-20, 120, 600, 40, 1300, 40, W + 20, 120]);
  }
  function doorProject(X, Y, Z) { const k = YD.f / (YD.f - Z); return [960 + (X - 960) * k, 540 + (Y - 540) * k]; }
  function doorwayLive(g, o) {
    const P = YD, FY = P.FY, x0 = P.x0, x1 = P.x1, top = P.top, open = clamp(o.open == null ? 1 : o.open), light = o.light == null ? 1 : clamp(o.light);
    const th = easeOutCubic(open) * Math.PI * 0.5 * 0.96, Xe = x0 + (x1 - x0) * Math.cos(th), Ze = -(x1 - x0) * Math.sin(th);
    const eT = doorProject(Xe, top, Ze), eB = doorProject(Xe, FY, Ze);
    // the gap of light at the threshold (from the leaf's free edge, or the hinge once it swings past it, to the far jamb)
    const ga = Math.max(x0, Math.min(x1, lerp(eB[0], x0, 0.5 * Math.sin(th))));
    const vis = (x1 - ga) / (x1 - x0);
    if (vis > 0.01 && light > 0) {
      const Sx = 960, Sy = 560, f = (H + 40 - Sy) / (FY - Sy), bx = (x) => Sx + (x - Sx) * f;
      const al = 0.42 * light * Math.min(1, vis * 1.6), lg2 = g.createLinearGradient(0, FY, 0, H + 40); lg2.addColorStop(0, 'rgba(255,214,140,' + al.toFixed(3) + ')'); lg2.addColorStop(1, 'rgba(255,214,140,' + (al * 0.55).toFixed(3) + ')');
      g.save(); g.globalCompositeOperation = 'screen'; polyP(g, [ga, FY, x1, FY, bx(x1) + 30, H + 40, bx(ga) - 30, H + 40]); g.fillStyle = lg2; g.fill(); g.restore();
      softEll(g, 960, 560, 520 * (0.4 + 0.6 * vis), 460, 'rgba(255,214,150,' + (0.16 * light * vis).toFixed(3) + ')');
    }
    // light round the edges when nearly shut
    if (open < 0.2 && light > 0) { const a = (1 - open / 0.2) * light; rectP(g, x0 + 4, FY - 6, x1 - x0 - 8, 6); g.fillStyle = 'rgba(255,226,160,' + (0.9 * a).toFixed(3) + ')'; g.fill(); softEll(g, 960, FY + 30, 260, 50, 'rgba(255,214,140,' + (0.4 * a).toFixed(3) + ')'); }
    return { eT, eB };
  }
  function doorLeaf(g, o, E) {
    const P = YD, FY = P.FY, x0 = P.x0, top = P.top, { eT, eB } = E;
    const quad = [x0, top, eT[0], eT[1], eB[0], eB[1], x0, FY];
    shape(g, () => polyP(g, quad), P.leaf, LW.big, P.leafSh, () => polyP(g, [lerp(x0, eT[0], 0.82), lerp(top, eT[1], 0.82), eT[0], eT[1], eB[0], eB[1], lerp(x0, eB[0], 0.82), lerp(FY, eB[1], 0.82)]));
    const at = (u, v) => [lerp(lerp(x0, eT[0], u), lerp(x0, eB[0], u), v), lerp(lerp(top, eT[1], u), lerp(FY, eB[1], u), v)];
    if (Math.abs(eT[0] - x0) > 60) for (const [v0, v1] of [[0.07, 0.42], [0.5, 0.92]]) { const a = at(0.14, v0), b = at(0.86, v0), c = at(0.86, v1), d = at(0.14, v1); polyP(g, [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]); paint(g, null, LW.detail); }
    if (Math.abs(eT[0] - x0) > 30) { const k = at(0.88, 0.55); ellP(g, k[0], k[1], 11, 11); paint(g, '#C9A050', LW.small); }
    // the free edge catches the light
    if (Math.abs(eT[0] - x0) < 200) line(g, eT[0], eT[1], eB[0], eB[1], 3, 'rgba(255,236,190,0.7)');
  }
  function doorwayAnchors() { return { figure: { x: 960, y: 878, s: 0.74 }, threshold: { x: 960, y: 880, s: 0.74 }, room: { x: 1240, y: 1000, s: 0.95 }, left: { x: 420, y: 990, s: 1 }, center: { x: 960, y: 990, s: 1 }, right: { x: 1500, y: 990, s: 1 } }; }
  SETS.doorway = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('doorway', devRes(g, xf), (lg) => doorwayStatic(lg, o)));
    const A = doorwayAnchors();
    live(g, xf, (g2) => {
      const E = doorwayLive(g2, o);
      clipDo(g2, () => rectP(g2, YD.x0, YD.top, YD.x1 - YD.x0, YD.FY - YD.top), () => doorLeaf(g2, o, E));
      const P = global.POV, fa = clamp(((o.open == null ? 1 : o.open) - 0.1) / 0.15);
      if (o.figure !== false && P && typeof P.figure === 'function') {
        const fo = Object.assign({ who: 'stranger' }, o.figure && typeof o.figure === 'object' ? o.figure : {});
        const who = fo.who, opts = Object.assign({ x: o.figureX == null ? A.figure.x : o.figureX, y: o.figureY == null ? A.figure.y : o.figureY, scale: A.figure.s, shadow: false }, fo); delete opts.who;
        const rv = clamp(o.reveal || 0);
        try {
          if (rv > 0 && fa > 0) { g2.save(); g2.globalAlpha *= fa; P.figure(g2, who, opts); g2.restore(); }
          if (rv < 1 && fa > 0) silhouette(g2, (sg) => P.figure(sg, who, opts), '#2B2622', (1 - rv) * fa);
        } catch (e) { /* the doorway stays empty */ }
      }
    });
    return result(xf, A, 990, YD.FY, { tint: '#8E86A8' });
  };
  SETS.doorwayFront = function (g, o) { o = o || {}; return result(camXf(o.cam), doorwayAnchors(), 990, YD.FY); };
  SETS.silhouette = (g, draw, color, alpha) => silhouette(g, draw, color, alpha);
  SETS.portrait = (g, who, x, y, r, o) => { refresh(); return portrait(g, who, x, y, r, o); };

  // ---------------------------------------------------------------- THEATRE (Q02 "now the show begins")
  // SETS.theatre(g, o): red stage curtains that open with o.open 0..1 (0 closed, 1 tied back) on an empty stage: a dark backdrop, a
  // spotlight that comes up as they open, footlights, a gold valance. o.banner: true or the stage meter's options ({lit, flash, ...},
  // see SETS.stageMeter) hang the meter under the valance; a string hangs a plain banner with that text (76 px). o.t.
  // Anchors: stage (centre stage, s 0.56: heads stay clear of the meter), stageL, stageR, banner (the slot's centre; s = the meter's scale,
  // 0.92: labels 52 px), left, center, right.
  // SETS.theatreFront: the front row of seats (draw it after figures standing in the stalls; it never covers the stage).
  const YT = { wall: '#5A2A35', wallSh: '#48212B', curtain: '#B8323A', curtainSh: '#93262E', curtainHi: '#D4504F', curtainDeep: '#741D25', gold: '#F4BF54', goldSh: '#DCA640',
    deck: '#B9824F', deckSh: '#9C6A48', back: '#2B2A3F', seat: '#9E2F38', seatSh: '#7E242C', top: 108, bot: 760, L: 176, R: 1744 };
  function theatreBack(g) {
    const P = YT;
    rectP(g, 0, 0, W, H); paint(g, P.wall, 0);
    // the stage opening: dark backdrop, the deck in perspective, a soft pool
    rectP(g, P.L, 60, P.R - P.L, 640); paint(g, P.back, 0);
    softFill(g, 60, 'rgba(120,110,170,0.25)', () => ellP(g, 960, 420, 600, 260), 'screen');
    shape(g, () => polyP(g, [P.L, 640, P.R, 640, P.R + 30, 790, P.L - 30, 790]), P.deck, LW.small, P.deckSh, () => polyP(g, [P.L, 640, P.R, 640, P.R + 2, 652, P.L - 2, 652]));
    g.strokeStyle = rgba(INK, 0.28); g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 16; i++) { const xb = P.L - 30 + (P.R - P.L + 60) * i / 16, xt = P.L + (P.R - P.L) * i / 16; g.moveTo(xt, 640); g.lineTo(xb, 790); } g.stroke();
    // apron front, footlights, the stalls floor
    shape(g, () => rectP(g, P.L - 40, 790, P.R - P.L + 80, 80), '#6E3B2C', LW.big, '#5A2F23', () => rectP(g, P.L - 40, 850, P.R - P.L + 80, 20));
    for (let i = 0; i < 14; i++) { const x = 260 + i * 108; g.beginPath(); g.ellipse(x, 792, 22, 14, 0, Math.PI, TAU); g.closePath(); paint(g, '#FFE9A8', LW.detail); softEll(g, x, 780, 60, 34, 'rgba(255,226,150,0.35)'); }
    rectP(g, 0, 870, W, H - 870); paint(g, '#3A2228', 0); line(g, 0, 870, W, 870, LW.arch);
  }
  function theatreArch(g, o) {
    const P = YT, banner = typeof o.banner === 'string' ? o.banner : '';
    // side columns
    for (const px of [120, 1744]) shape(g, () => rectP(g, px, -10, 56, 890), P.wall, LW.big, P.wallSh, () => rectP(g, px + 36, -10, 20, 890));
    for (const px of [140, 1764]) { rectP(g, px, 120, 16, 700); paint(g, P.gold, LW.detail); }
    // valance: swags with a gold trim
    shape(g, () => { g.beginPath(); g.moveTo(100, 0); g.lineTo(1820, 0); g.lineTo(1820, 74); for (let i = 11; i >= 0; i--) g.arc(100 + (i + 0.5) * 143.33, 74, 71.67, 0, Math.PI, false); g.closePath(); }, P.curtainSh, LW.small, P.curtainDeep, () => rectP(g, 100, 0, 1720, 26));
    g.beginPath(); g.moveTo(100, 74); for (let i = 0; i < 12; i++) g.arc(100 + (i + 0.5) * 143.33, 74, 71.67, Math.PI, 0, true); g.lineWidth = 10 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = P.gold; g.stroke();
    for (let i = 0; i <= 12; i++) { const x = 100 + i * 143.33; shape(g, () => { g.beginPath(); g.moveTo(x - 10, 70); g.lineTo(x + 10, 70); g.lineTo(x + 6, 104); g.lineTo(x - 6, 104); g.closePath(); }, P.gold, LW.detail); }
    if (banner) {
      g.font = font(1000, 76); spaced(g, 6); let fpx = 76, tw = g.measureText(banner).width; const bw = Math.min(1500, Math.max(700, tw + 140));
      while (tw + 140 > bw && fpx > 48) { fpx -= 2; g.font = font(1000, fpx); tw = g.measureText(banner).width; }
      for (const sx of [-1, 1]) line(g, 960 + sx * (bw / 2 - 60), 100, 960 + sx * (bw / 2 - 60), 150, 4, '#2E2E2E');
      shape(g, () => rectP(g, 960 - bw / 2, 150, bw, 116), '#FFF8EC', LW.small, '#EFE2CC', () => rectP(g, 960 - bw / 2, 240, bw, 26));
      rectP(g, 960 - bw / 2 + 14, 164, bw - 28, 88); paint(g, null, 3, P.goldSh);
      g.fillStyle = P.curtainDeep; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(banner, 963, 210); spaced(g, 0);
    }
  }
  // one main curtain: side -1 left, 1 right; e = openness. Inner edge: straight down when shut; gathered to a tie-back when open.
  function theatreCurtain(g, side, e) {
    const P = YT, top = P.top - 30, bot = P.bot + 30, tieY = 560;
    const outer = side < 0 ? 150 : 1770, xt = 960 + side * lerp(-8, 520, e), xTie = 960 + side * lerp(-8, 700, e), xb = 960 + side * lerp(-8, 610, e);
    const inner = (y) => {
      if (y <= tieY) { const s = (y - top) / (tieY - top), u = s * s; return lerp(xt, xTie, u * (2 - u) * 0.15 + u * 0.85); }
      const s = (y - tieY) / (bot - tieY); return lerp(xTie, xb, Math.sqrt(s));
    };
    const N = 28, ys = []; for (let i = 0; i <= N; i++) ys.push(lerp(top, bot, i / N));
    const path = () => { g.beginPath(); g.moveTo(outer, top); ys.forEach(y => g.lineTo(inner(y), y)); g.lineTo(outer, bot); g.closePath(); };
    path(); paint(g, P.curtain, 0);
    clipDo(g, path, () => {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const u0 = (i + 0.55) / n, u1 = (i + 0.95) / n;
        g.beginPath(); ys.forEach((y, j) => { const x = lerp(outer, inner(y), u0); j ? g.lineTo(x, y) : g.moveTo(x, y); }); for (let j = N; j >= 0; j--) g.lineTo(lerp(outer, inner(ys[j]), u1), ys[j]); g.closePath(); g.fillStyle = P.curtainSh; g.fill();
        g.beginPath(); ys.forEach((y, j) => { const x = lerp(outer, inner(y), (i + 0.25) / n); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineWidth = 6; g.strokeStyle = rgba(P.curtainHi, 0.7); g.stroke();
      }
      const sg = g.createLinearGradient(outer - side * 10, 0, outer - side * 130, 0); sg.addColorStop(0, 'rgba(60,10,20,0.35)'); sg.addColorStop(1, 'rgba(60,10,20,0)'); g.fillStyle = sg; g.fillRect(outer - 140, top, 280, bot - top);
    });
    path(); paint(g, null, LW.small);
    // gold fringe along the hem
    g.beginPath(); g.moveTo(outer, bot - 8); g.lineTo(xb, bot - 8); g.lineWidth = 14 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = P.gold; g.stroke();
    if (e > 0.35) { // the tie-back rope and tassel
      const a = clamp((e - 0.35) / 0.4), xi = inner(tieY);
      g.save(); g.globalAlpha *= a;
      g.beginPath(); g.moveTo(outer, tieY - 6); g.quadraticCurveTo(lerp(outer, xi, 0.5), tieY + 16, xi + side * 6, tieY); g.lineWidth = 16 + LW.detail * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = P.gold; g.stroke();
      shape(g, () => { g.beginPath(); g.moveTo(xi - 12, tieY + 6); g.lineTo(xi + 12, tieY + 6); g.lineTo(xi + 20, tieY + 70); g.lineTo(xi - 20, tieY + 70); g.closePath(); }, P.gold, LW.detail, P.goldSh, () => rectP(g, xi, tieY, 30, 80));
      g.restore();
    }
  }
  // figures on the stage stand small (s 0.56) so their heads stay under the hanging meter (it spans y ~40-290 at its default scale 0.92)
  function theatreAnchors() { return { stage: { x: 960, y: 760, s: 0.56 }, stageL: { x: 620, y: 760, s: 0.56 }, stageR: { x: 1300, y: 760, s: 0.56 }, banner: { x: 960, y: 166, s: 0.92 }, left: { x: 620, y: 760, s: 0.56 }, center: { x: 960, y: 760, s: 0.56 }, right: { x: 1300, y: 760, s: 0.56 } }; }
  SETS.theatre = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), e = easeOutCubic(clamp(o.open || 0));
    blit(g, xf, layer('theatre|back', devRes(g, xf), (lg) => theatreBack(lg)));
    live(g, xf, (g2) => {
      if (e > 0.02) { softEll(g2, 960, 730, 430 * (0.5 + 0.5 * e), 90, 'rgba(255,240,200,' + (0.55 * e).toFixed(3) + ')'); g2.save(); g2.globalCompositeOperation = 'screen'; polyP(g2, [900, 60, 1020, 60, 1300, 740, 620, 740]); g2.fillStyle = 'rgba(255,244,214,' + (0.12 * e).toFixed(3) + ')'; g2.fill(); g2.restore(); }
      theatreCurtain(g2, -1, e); theatreCurtain(g2, 1, e);
      if (e < 0.98) softEll(g2, 960, 470, 560, 380, 'rgba(255,226,170,' + (0.2 * (1 - e)).toFixed(3) + ')');
    });
    blit(g, xf, layer('theatre|arch|' + (typeof o.banner === 'string' ? o.banner : ''), devRes(g, xf), (lg) => theatreArch(lg, o)), null, { x: 0, y: 0, w: W, h: 300 });
    blit(g, xf, layer('theatre|arch|' + (typeof o.banner === 'string' ? o.banner : ''), devRes(g, xf), (lg) => theatreArch(lg, o)), null, { x: 100, y: 300, w: 80, h: 600 });
    blit(g, xf, layer('theatre|arch|' + (typeof o.banner === 'string' ? o.banner : ''), devRes(g, xf), (lg) => theatreArch(lg, o)), null, { x: 1740, y: 300, w: 80, h: 600 });
    if (o.banner && typeof o.banner !== 'string') live(g, xf, (g2) => {
      const bo = Object.assign({ minText: 0 }, o.banner === true ? {} : o.banner), A = theatreAnchors().banner;
      for (const sx of [-1, 1]) line(g2, 960 + sx * 560, 0, 960 + sx * 560, A.y - 90, 5, '#2E2E2E');
      SETS.stageMeter(g2, A.x, A.y, bo.scale || A.s, Object.assign({ rot: 0 }, bo));
    });
    return result(xf, theatreAnchors(), 760, 640);
  };
  function theatreSeats(g) {
    const P = YT;
    for (let i = 0; i < 9; i++) { const x = 110 + i * 212; shape(g, () => rrP(g, x - 92, 966, 184, 150, [40, 40, 6, 6]), P.seat, LW.big, P.seatSh, () => rectP(g, x + 40, 960, 60, 160)); rrP(g, x - 60, 990, 120, 20, 10); paint(g, P.seatSh, LW.detail); }
  }
  SETS.theatreFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('theatreFront', devRes(g, xf), (lg) => theatreSeats(lg)), null, { x: 0, y: 950, w: W, h: 130 });
    return result(xf, theatreAnchors(), 760, 640);
  };

  // ---------------------------------------------------------------- DREAM BUBBLE (Q02 "you were on a beach in your dream")
  // SETS.dreamBubble(g, x, y, r, o): a thought cloud centred on (x, y), radius r (about 1.25 r wide), holding a beach: sky, sun, sea,
  // sand, a palm, a striped deckchair, a cocktail in the sand. o.t 0..1 grows it in (a little overshoot), o.pop 0..1 bursts it into
  // puffs, o.from [x, y]: the sleeper's head (three small puffs trail to it), o.time (s: waves, sun), o.cocktail (false: none).
  // Returns {x, y, r, clip(g), outline(g), anchors: {chair, sun, sea}, popped}. chair: where the Characters kit's pose 'lie' (hands 'head')
  // goes, its pelvis on the sling: translate to (x, y), rotate by chair.rot, draw at 0, 0 with scale s and facing -1. Draw the
  // hero after it between g.save(); B.clip(g); ... g.restore(); then B.outline(g) to re-ink the cloud's edge over him.
  function cloudPath(g, x, y, rx, ry) {
    const n = 11; g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a0 = (i - 1) / n * TAU - Math.PI / 2, a1 = i / n * TAU - Math.PI / 2, am = (a0 + a1) / 2;
      const p1 = [x + Math.cos(a1) * rx, y + Math.sin(a1) * ry], c = [x + Math.cos(am) * rx * 1.2, y + Math.sin(am) * ry * 1.22];
      if (i === 0) g.moveTo(p1[0], p1[1]); else g.quadraticCurveTo(c[0], c[1], p1[0], p1[1]);
    }
    g.closePath();
  }
  function beachScene(g, x, y, r, o) {
    const time = o.time || 0, L = x - r * 1.5, R = x + r * 1.5, T = y - r * 1.3, B = y + r * 1.3, sea = y + r * 0.02, sand = y + r * 0.42;
    const gr = g.createLinearGradient(0, T, 0, sea); gr.addColorStop(0, '#9FD8EE'); gr.addColorStop(1, '#FFF0CF'); g.fillStyle = gr; g.fillRect(L, T, R - L, sea - T + 2);
    const sx = x + r * 0.55, sy = y - r * 0.42, sr = r * 0.17;
    g.save(); g.translate(sx, sy); g.rotate(time * 0.3); g.strokeStyle = '#F7C948'; g.lineWidth = r * 0.03; g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * sr * 1.35, Math.sin(a) * sr * 1.35); g.lineTo(Math.cos(a) * sr * 1.75, Math.sin(a) * sr * 1.75); g.stroke(); } g.restore();
    ellP(g, sx, sy, sr, sr); paint(g, '#F7D25A', Math.max(2, r * 0.012));
    rectP(g, L, sea, R - L, sand - sea); paint(g, '#4FB3BF', 0);
    rectP(g, L, sea, R - L, r * 0.06); paint(g, '#7FCAD2', 0);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = Math.max(2, r * 0.016); g.lineCap = 'round';
    for (let row = 0; row < 3; row++) { const wy = sea + r * (0.11 + row * 0.1), off = (time * 40 * (row % 2 ? -1 : 1) + row * 50) % 120; for (let wx = L - 120 + off; wx < R; wx += 160) { g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 20, wy - r * 0.03, wx + 40, wy); g.stroke(); } }
    line(g, L, sea, R, sea, Math.max(2, r * 0.012));
    g.beginPath(); g.moveTo(L, sand); for (let i = 0; i <= 8; i++) g.lineTo(L + (R - L) * i / 8, sand + Math.sin(i * 1.7 + time) * r * 0.012); g.lineTo(R, B); g.lineTo(L, B); g.closePath(); paint(g, '#F6D9A0', Math.max(2, r * 0.012));
    ellP(g, x - r * 0.3, sand + r * 0.5, r * 0.9, r * 0.12); g.fillStyle = '#EBC889'; g.fill();
    // palm (left)
    const px = x - r * 0.78, pb = sand + r * 0.36, ptx = x - r * 0.58, pty = y - r * 0.5, lw = Math.max(2, r * 0.012);
    g.beginPath(); g.moveTo(px - r * 0.05, pb); g.quadraticCurveTo(px - r * 0.12, y, ptx - r * 0.02, pty); g.lineTo(ptx + r * 0.04, pty + r * 0.02); g.quadraticCurveTo(px - r * 0.02, y, px + r * 0.06, pb); g.closePath(); paint(g, '#B07446', lw);
    g.strokeStyle = rgba(INK, 0.5); g.lineWidth = lw * 0.7; for (let i = 1; i < 6; i++) { const yy = lerp(pb, pty, i / 6), xx = lerp(px, ptx, i / 6) - r * 0.04 * Math.sin(i / 6 * Math.PI); g.beginPath(); g.moveTo(xx - r * 0.05, yy); g.lineTo(xx + r * 0.05, yy + r * 0.01); g.stroke(); }
    const sway = Math.sin(time * 1.4) * 0.05;
    for (const [a, Lf] of [[-2.9, 0.5], [-2.3, 0.46], [-1.6, 0.38], [-0.85, 0.46], [-0.25, 0.5], [0.35, 0.36], [2.6, 0.34]]) leaf(g, ptx, pty, a + sway, r * Lf, r * 0.06, '#77B05A', '#5E9447', lw);
    for (const [cx2, cy2] of [[-0.03, 0.04], [0.04, 0.05]]) { ellP(g, ptx + r * cx2, pty + r * cy2, r * 0.04, r * 0.04); paint(g, '#8A5A3E', lw); }
    // the deckchair (seen side-on, facing right toward the sea)
    const cx = x + r * 0.05, cb = sand + r * 0.42;
    const fr = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineWidth = r * 0.03 + lw * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.03; g.strokeStyle = '#C98A55'; g.stroke(); };
    fr(cx - r * 0.34, cb, cx + r * 0.1, cb - r * 0.36); fr(cx + r * 0.3, cb, cx - r * 0.18, cb - r * 0.18); fr(cx - r * 0.28, cb - r * 0.52, cx - r * 0.08, cb - r * 0.06);
    const sling = () => { g.beginPath(); g.moveTo(cx - r * 0.32, cb - r * 0.58); g.quadraticCurveTo(cx - r * 0.12, cb - r * 0.18, cx + r * 0.08, cb - r * 0.22); g.lineTo(cx + r * 0.24, cb - r * 0.28); g.lineTo(cx + r * 0.2, cb - r * 0.36); g.quadraticCurveTo(cx - r * 0.02, cb - r * 0.3, cx - r * 0.22, cb - r * 0.64); g.closePath(); };
    sling(); paint(g, '#FFF8EC', 0); clipDo(g, sling, () => { g.fillStyle = '#E37F78'; for (let i = -6; i < 6; i++) { g.save(); g.translate(cx, cb - r * 0.4); g.rotate(-0.9); g.fillRect(-r, i * r * 0.1, 2 * r, r * 0.05); g.restore(); } });
    sling(); paint(g, null, lw);
    if (o.cocktail !== false) {
      const gx = x + r * 0.55, gy = sand + r * 0.34, k = r / 300;
      g.save(); g.translate(gx, gy); g.scale(k, k);
      line(g, 0, -10, 0, 20, 6); ellP(g, 0, 22, 18, 5); paint(g, '#E9F6F7', 3);
      polyP(g, [-36, -60, 36, -60, 0, -10]); paint(g, 'rgba(220,240,246,0.95)', 3.5); polyP(g, [-28, -52, 28, -52, 0, -16]); paint(g, '#F5A454', 0);
      ellP(g, 26, -62, 11, 11); paint(g, '#F4BF54', 3);
      line(g, -8, -60, -30, -100, 3.5); g.beginPath(); g.moveTo(-58, -94); g.quadraticCurveTo(-30, -126, -2, -98); g.closePath(); paint(g, '#E37F78', 3);
      g.restore();
    }
    return { chair: { x: cx - r * 0.02, y: cb - r * 0.27, s: r / 1000, facing: -1, rot: 0.45 }, sun: { x: sx, y: sy, s: 1 }, sea: { x: x, y: sea + r * 0.15, s: 1 } };
  }
  SETS.dreamBubble = function (g, x, y, r, o) {
    o = o || {}; refresh();
    const t = o.t == null ? 1 : clamp(o.t), pop = clamp(o.pop || 0), grow = easeOutBack(t) * (1 + 0.14 * easeOutCubic(clamp(pop / 0.25)));
    const rr = r * Math.max(0.001, grow), rx = rr * 1.25, ry = rr, lw = Math.max(3, LW.frame * Math.min(1.4, r / 300));
    const out = { x, y, r: rr, popped: pop >= 0.25, anchors: {}, clip: (q) => { if (pop >= 0.25 || t <= 0) { q.beginPath(); q.rect(0, 0, 0, 0); q.clip(); return; } cloudPath(q, x, y, rx * 0.97, ry * 0.97); q.clip(); }, outline: () => {} };
    if (t <= 0) return out;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    // the trail of small puffs to the sleeper's head
    if (o.from && pop < 0.25) {
      const [fx, fy] = o.from, ang = Math.atan2((fy - y) / ry, (fx - x) / rx), ex = x + Math.cos(ang) * rx * 1.02, ey = y + Math.sin(ang) * ry * 1.02;
      for (let i = 0; i < 3; i++) { const u = (i + 1) / 4, k = clamp(t * 3 - i * 0.6); if (k <= 0) continue; const px = lerp(fx, ex, u), py = lerp(fy, ey, u) - Math.sin(u * Math.PI) * r * 0.1, pr = r * (0.04 + i * 0.03) * easeOutBack(k); ellP(g, px, py, pr, pr); paint(g, '#FFFFFF', Math.max(2.5, lw * 0.75)); }
    }
    if (pop < 0.25) {
      const sa = clamp((t - 0.25) / 0.5) * (1 - clamp(pop / 0.25));
      cloudPath(g, x + 10, y + 14, rx, ry); g.fillStyle = 'rgba(40,40,70,0.18)'; g.fill();
      cloudPath(g, x, y, rx, ry); paint(g, '#FFFFFF', 0);
      g.save(); cloudPath(g, x, y, rx * 0.97, ry * 0.97); g.clip(); g.globalAlpha *= sa;
      out.anchors = beachScene(g, x, y, rr, o);
      g.restore();
      softEll(g, x - rx * 0.35, y - ry * 0.5, rx * 0.3, ry * 0.16, 'rgba(255,255,255,0.35)');
      cloudPath(g, x, y, rx, ry); paint(g, null, lw);
      out.outline = (q) => { q.save(); q.lineJoin = 'round'; cloudPath(q, x, y, rx, ry); q.lineWidth = lw; q.strokeStyle = INK; q.stroke(); q.restore(); };
    } else {
      // burst: puffs flying out, fading
      const u = clamp((pop - 0.25) / 0.75), e = easeOutCubic(u), al = 1 - u;
      g.globalAlpha *= al;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.3, d = 1 + e * 0.7, pr = rr * (0.22 - 0.14 * u) * (i % 2 ? 0.8 : 1); ellP(g, x + Math.cos(a) * rx * 0.8 * d, y + Math.sin(a) * ry * 0.8 * d, pr, pr); paint(g, '#FFFFFF', Math.max(2.5, lw * 0.8)); }
      g.strokeStyle = INK; g.lineWidth = lw; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r0 = rr * (0.9 + e * 0.5), r1 = r0 + rr * 0.25 * (1 - u); g.beginPath(); g.moveTo(x + Math.cos(a) * r0 * 1.2, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1 * 1.2, y + Math.sin(a) * r1); g.stroke(); }
    }
    g.restore();
    return out;
  };

  // ---------------------------------------------------------------- PHONE SCREENS for this video (SETS.phoneScreen modes; the older ones draw as before)
  // mode 'chat' with o.group / o.topic, or messages carrying `who`: a group chat. o.group ('Family'), o.topic (a pinned bar under the
  //   header, 64 px, e.g. 'Topic: you'), o.messages [{who, text, k}] (who 'me' sends; others get their name over the bubble in a colour
  //   of their own), o.typing (a name: dots), o.draft. Bubbles 64 px (letters ~45 px tall with the phone at scale 1), names 52 px; long
  //   messages wrap to 4 lines and end in an ellipsis (o.maxLines), never shrink. Two or three messages fill the screen: send few.
  // mode 'lastSeen': o.contact (name, 72 px), o.lastSeen ('last seen 2 weeks ago', 54 px, wraps), o.avatarColor, o.messages [{text, k}]
  //   (your unanswered messages, one grey tick each), o.cobweb (true: a small cobweb on the picture).
  // mode 'status': a full-screen text status: o.from (name), o.when ('just now'), o.text (72-84 px, wraps), o.highlight (a word drawn in
  //   gold, e.g. 'loyalty'), o.color (background), o.progress 0..1 (the bar at the top), o.heart (true default: a broken heart).
  // mode 'voiceNotes': o.contact, o.notes [{dur: '4:32', k, who}] (default four long ones), o.n (notes shown, a float), o.playing (index:
  //   its wave fills with o.t). Durations 48 px.
  // mode 'flood': notifications piling up: o.items [{icon: 'call'|'msg'|'voice', title, body}] (default calls, messages and voice notes
  //   from the family), o.n (how many have arrived, a float) or o.t * o.rate (per second, default 3); the newest drops in on top, four
  //   show in full and the rest stack under them with a '+N' count. o.time (the lock-screen clock). Titles 56 px, bodies 48 px.
  // mode 'silent': o.time, o.k 0..1 (the bell's slash draws and the switch slides on), o.label ('Silent'). Calm colours.
  // mode 'dm': a private message: o.from (name), o.text (54 px), o.messages (more [{who, text}]), o.k (the message pops in).
  // All of them take o.banner, o.buzz, o.scale, o.x, o.y, o.bg like the other modes. Sizes above are at scale 1 (the phone 1050 px tall);
  // the text grows with o.scale. Flood: 64 px titles, 60 px bodies wrapping to two lines, three cards in full. dm 68 px, status 64-84 px.
  const NAME_COLS = ['#B9473F', '#2F7280', '#8A5AA8', '#B86E10', '#3E7D4F', '#3E6FA6'];
  function nameCol(who) { let h = 0; for (const ch of String(who)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return NAME_COLS[h % NAME_COLS.length]; }
  function ycHeader(g, o, title, sub, avatar) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, R = sx + sw, headH = 200, hy = sy + 134;
    rectP(g, sx, sy, sw, headH); paint(g, '#FFFFFF', 0); line(g, sx, sy + headH, R, sy + headH, 3.5);
    statusBar(g, o, false);
    g.strokeStyle = X.teal; g.lineWidth = 7; g.beginPath(); g.moveTo(sx + 48, hy - 24); g.lineTo(sx + 28, hy); g.lineTo(sx + 48, hy + 24); g.stroke();
    avatar(sx + 114, hy);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#1c1c1c'; g.font = font(900, 60); g.fillText(ycWrap(g, title, sw - 196, 1)[0] || '', sx + 176, sub ? hy - 18 : hy + 2);
    if (sub) { g.fillStyle = '#4E5F5A'; g.font = font(800, 44); g.fillText(ycWrap(g, sub, sw - 196, 1)[0] || '', sx + 176, hy + 34); }
    return sy + headH;
  }
  function groupAvatar(g, x, y) {
    ellP(g, x, y, 48, 48); paint(g, '#BFE3E0', 3.5);
    g.save(); ellP(g, x, y, 46, 46); g.clip();
    for (const [dx, dy, c] of [[-20, 6, '#A9714F'], [20, 6, '#8E5B3E'], [0, -4, '#C08A63']]) { ellP(g, x + dx, y + dy + 42, 22, 22); paint(g, c === '#C08A63' ? '#E37F78' : '#3A8594', 2.5); ellP(g, x + dx, y + dy, 14, 14); paint(g, c, 2.5); }
    g.restore();
  }
  function letterAvatar(g, x, y, r, name, col) {
    ellP(g, x, y, r, r); paint(g, col || '#A6A6A6', 3.5);
    g.fillStyle = '#FFFFFF'; g.font = font(900, Math.round(r * 0.95)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(name || '?').charAt(0).toUpperCase(), x, y + r * 0.04);
  }
  function inputBar(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, R = sx + sw, inTop = sy + sh - 136;
    rectP(g, sx, inTop, sw, sy + sh - inTop); paint(g, '#FFFFFF', 0); line(g, sx, inTop, R, inTop, 3);
    const fx = sx + 22, fy = inTop + 22, fw = sw - 140, fh = 80;
    rrP(g, fx, fy, fw, fh, 40); paint(g, '#F6F1EA', 3.5);
    g.font = font(700, 40); g.textBaseline = 'middle'; g.textAlign = 'left';
    if (o.draft) { g.save(); rrP(g, fx + 4, fy + 2, fw - 8, fh - 4, 38); g.clip(); const tw = g.measureText(o.draft).width, x0 = Math.min(fx + 28, fx + fw - 30 - tw); g.fillStyle = '#1c1c1c'; g.fillText(o.draft, x0, fy + fh / 2 + 2); g.restore(); }
    else { g.fillStyle = '#A9A29A'; g.fillText(o.placeholder || 'Message', fx + 28, fy + fh / 2 + 2); }
    const bx = R - 62, by = fy + fh / 2; ellP(g, bx, by, 42, 42); paint(g, X.teal, 3.5);
    micGlyph(g, bx, by + 2, 1.3, '#FFFFFF');
    return inTop;
  }
  // bubbles laid out from the bottom of area up. m: {who, text, k, voice: '4:32', ticks: 1|2, read}; o: names, size, t, playing
  // wrap text to maxW in the current font: long words are broken, and past maxLines the last line ends in an ellipsis (text never shrinks)
  function ycWrap(g, text, maxW, maxLines) {
    const out = [];
    for (const l of wrap(g, String(text || ''), maxW)) {
      if (g.measureText(l).width <= maxW) { out.push(l); continue; }
      let cur = ''; for (const ch of l) { if (g.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur);
    }
    if (maxLines && out.length > maxLines) { out.length = maxLines; let last = out[maxLines - 1]; while (last.length > 1 && g.measureText(last + '\u2026').width > maxW) last = last.slice(0, -1); out[maxLines - 1] = last.replace(/\s+$/, '') + '\u2026'; }
    return out;
  }
  // phone text for this video: message and notification lines 64 px at scale 1 (letters ~45 px tall when the phone fills the frame height)
  const YPT = { text: 64, name: 52, title: 64, body: 60, small: 44 };
  function ycBubbles(g, msgs, area, o) {
    o = o || {}; const TS = o.size || YPT.text, LH = Math.round(TS * 1.2), NS = YPT.name, padX = 26, padY = 20, maxW = Math.round(area.w * 0.88), maxLines = o.maxLines || 4;
    g.font = font(700, TS);
    const lay = msgs.map((m, idx) => {
      if (typeof m === 'string') m = { text: m }; else if (m && m.who == null && m.from != null) m = Object.assign({}, m, { who: m.from });
      m = m || { text: '' };
      const k = m.k == null ? 1 : clamp(m.k), me = m.who === 'me' || m.from === 'me', named = !me && o.names && m.who;
      const nameW = named ? ycMeasure(g, m.who, NS, 900) : 0, top = named ? NS + 14 : 0;
      if (m.typing) return { m, k, me, w: 150, h: 84, lines: [], top: 0, idx };
      if (m.voice) return { m, k, me, w: Math.min(area.w * 0.9, 500), h: 164 + top, lines: [], top, nameW, idx };
      g.font = font(700, TS); const lines = ycWrap(g, m.text || '', maxW - padX * 2 - (me ? 46 : 0), maxLines);
      const w = Math.min(area.w - 52, Math.max(nameW, ...lines.map(l => g.measureText(l).width)) + padX * 2 + (me ? 46 : 0));
      return { m, k, me, w, h: lines.length * LH + padY * 2 - 8 + top, lines, top, nameW, idx };
    });
    g.save(); rectP(g, area.x, area.y, area.w, area.h); g.clip();
    let y = area.y + area.h - 24; const lx = area.x + 26, rx = area.x + area.w - 26;
    for (let i = lay.length - 1; i >= 0; i--) {
      const L = lay[i]; if (L.k <= 0) continue;
      const ek = easeOutCubic(L.k), sc = 0.3 + 0.7 * ek, me = L.me, bx = me ? rx - L.w : lx, by = y - L.h, fill = me ? (L.m.voice ? '#D9F0EE' : X.teal) : '#FFFFFF';
      g.save(); g.globalAlpha *= clamp(L.k * 3);
      const ox = me ? bx + L.w : bx, oy = by + L.h; g.translate(ox, oy); g.scale(sc, sc); g.translate(-ox, -oy);
      g.beginPath();
      if (me) { g.moveTo(bx + L.w - 40, by + L.h - 2); g.quadraticCurveTo(bx + L.w + 2, by + L.h + 4, bx + L.w + 18, by + L.h + 14); g.quadraticCurveTo(bx + L.w + 2, by + L.h - 10, bx + L.w - 2, by + L.h - 34); }
      else { g.moveTo(bx + 40, by + L.h - 2); g.quadraticCurveTo(bx - 2, by + L.h + 4, bx - 18, by + L.h + 14); g.quadraticCurveTo(bx - 2, by + L.h - 10, bx + 2, by + L.h - 34); }
      g.closePath(); paint(g, fill, 3.5);
      rrP(g, bx, by, L.w, L.h, 34); paint(g, fill, 0); rrP(g, bx, by, L.w, L.h, 34); paint(g, null, 3.5);
      g.beginPath(); if (me) { g.moveTo(bx + L.w - 38, by + L.h - 6); g.lineTo(bx + L.w - 4, by + L.h - 30); g.lineTo(bx + L.w - 4, by + L.h - 6); } else { g.moveTo(bx + 38, by + L.h - 6); g.lineTo(bx + 4, by + L.h - 30); g.lineTo(bx + 4, by + L.h - 6); }
      g.closePath(); g.fillStyle = fill; g.fill();
      if (L.top) { g.fillStyle = L.m.color || nameCol(L.m.who); g.font = font(900, NS); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(L.m.who, bx + padX, by + padY + NS / 2 - 2); }
      const cy0 = by + L.top;
      if (L.m.typing) { for (let d = 0; d < 3; d++) { const bb = Math.sin(((o.t || 0) * 2.2 - d * 0.18) * TAU) * 0.5 + 0.5; ellP(g, bx + 42 + d * 33, by + L.h / 2 - bb * 9, 11, 11); g.fillStyle = '#9C958C'; g.fill(); } }
      else if (L.m.voice) {
        const pcx = bx + 62, pcy = cy0 + 60, played = o.playing === L.idx ? (((o.t || 0) * 0.25) % 1) : (L.m.played || 0);
        ellP(g, pcx, pcy, 38, 38); paint(g, X.teal, 3.5);
        if (o.playing === L.idx) { rectP(g, pcx - 13, pcy - 15, 9, 30); paint(g, '#FFFFFF', 0); rectP(g, pcx + 4, pcy - 15, 9, 30); paint(g, '#FFFFFF', 0); }
        else { polyP(g, [pcx - 11, pcy - 18, pcx + 19, pcy, pcx - 11, pcy + 18]); paint(g, '#FFFFFF', 0); }
        const wx0 = bx + 118, wx1 = bx + L.w - 34, r = rng(31 + L.idx * 7), nb = Math.floor((wx1 - wx0) / 13);
        for (let b = 0; b < nb; b++) { const hgt = 10 + r() * 46 * (0.4 + 0.6 * Math.abs(Math.sin(b * 0.55 + L.idx))); rrP(g, wx0 + b * 13, pcy - hgt / 2, 7, hgt, 3.5); g.fillStyle = b / nb < played ? X.teal : '#B8C2C6'; g.fill(); }
        g.fillStyle = '#3F4A52'; g.font = font(900, 64); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(L.m.voice, wx0, cy0 + 126);
        micGlyph(g, bx + L.w - 50, cy0 + 124, 1.2, C.bubGreen);
      } else {
        g.fillStyle = me ? '#FFFFFF' : '#1c1c1c'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = font(700, TS);
        L.lines.forEach((l, j) => g.fillText(l, bx + padX, cy0 + padY + TS * 0.78 + j * LH));
      }
      if (me && !L.m.voice && !L.m.typing) {   // ticks: one grey (sent), two (delivered), two teal-white (read)
        const tx = bx + L.w - 58, ty = by + L.h - 26, n = L.m.ticks || 1, col = L.m.read ? '#BFF0FF' : 'rgba(255,255,255,0.75)';
        g.lineWidth = 4.5; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let j = 0; j < n; j++) { g.beginPath(); g.moveTo(tx + j * 13, ty - 4); g.lineTo(tx + 7 + j * 13, ty + 4); g.lineTo(tx + 22 + j * 13, ty - 12); g.stroke(); }
      }
      g.restore();
      y -= L.h * sc + 24 * ek;   // older bubbles move up exactly as far as the new one grows: they never overlap, newest at the bottom
    }
    g.restore();
  }
  function groupChatScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw;
    g.fillStyle = '#FBF3E7'; g.fillRect(sx, sy, sw, PH.sh);
    let top = ycHeader(g, o, o.group == null ? 'Family' : String(o.group), '', (x, y) => groupAvatar(g, x, y));
    if (o.topic) {
      const th = 104; rectP(g, sx, top, sw, th); paint(g, '#FFF1C2', 0); line(g, sx, top + th, sx + sw, top + th, 3);
      g.save(); g.translate(sx + 50, top + th / 2); g.rotate(0.5); ellP(g, 0, -12, 13, 13); paint(g, C.badgeRed, 3); line(g, 0, 0, 0, 22, 4); g.restore();
      g.fillStyle = '#1c1c1c'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = font(900, 64); g.fillText(ycWrap(g, o.topic, sw - 110, 1)[0] || '', sx + 86, top + th / 2 + 2);
      top += th;
    }
    const inTop = inputBar(g, o);
    const msgs = (o.messages || []).slice(); if (o.typing) msgs.push({ who: o.typing, typing: true, k: o.typingK == null ? 1 : o.typingK });
    ycBubbles(g, msgs, { x: sx, y: top + 2, w: sw, h: inTop - top - 2 }, { names: true, t: o.t });
  }
  function lastSeenScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, cx = 0;
    const ls = o.lastSeen == null ? 'last seen 2 weeks ago' : String(o.lastSeen);
    g.font = font(800, 64); const rows = ycWrap(g, ls, sw - 60, 3), headH = 520 + rows.length * 72;
    g.fillStyle = '#FBF3E7'; g.fillRect(sx, sy, sw, PH.sh);
    rectP(g, sx, sy, sw, headH); paint(g, '#FFFFFF', 0); line(g, sx, sy + headH, sx + sw, sy + headH, 3);
    statusBar(g, o, false);
    g.strokeStyle = X.teal; g.lineWidth = 7; g.beginPath(); g.moveTo(sx + 48, sy + 110); g.lineTo(sx + 28, sy + 134); g.lineTo(sx + 48, sy + 158); g.stroke();
    const ay = sy + 250, ar = 120;
    letterAvatar(g, cx, ay, ar, o.contact, o.avatarColor || '#B7A9C9');
    if (o.cobweb !== false) {   // a cobweb in the header's corner: nobody has been here for a while
      const wx = sx + sw, wy = sy + 96, R = 150, n = 5;
      g.save(); g.strokeStyle = 'rgba(90,90,100,0.7)'; g.lineWidth = 2.5; g.lineCap = 'round';
      const sp = []; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / (n - 1) * Math.PI / 2; sp.push([Math.cos(a), Math.sin(a)]); g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + sp[i][0] * R, wy + sp[i][1] * R); g.stroke(); }
      for (const rr of [40, 78, 116]) { g.beginPath(); for (let i = 0; i < n; i++) { const px = wx + sp[i][0] * rr, py = wy + sp[i][1] * rr; if (!i) g.moveTo(px, py); else { const mx = wx + (sp[i][0] + sp[i - 1][0]) * rr * 0.4, my = wy + (sp[i][1] + sp[i - 1][1]) * rr * 0.4; g.quadraticCurveTo(mx, my, px, py); } } g.stroke(); }
      g.restore();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1c1c1c'; g.font = font(900, 76); g.fillText(ycWrap(g, o.contact || '', sw - 50, 1)[0] || '', cx, sy + 428);
    g.font = font(800, 64); g.fillStyle = '#5E5A56'; rows.forEach((l, i) => g.fillText(l, cx, sy + 506 + i * 72));
    const msgs = (o.messages || []).map(m => Object.assign({ who: 'me', ticks: 1 }, typeof m === 'string' ? { text: m } : m));
    ycBubbles(g, msgs, { x: sx, y: sy + headH + 4, w: sw, h: PH.sh - headH - 24 }, { t: o.t });
  }
  function statusScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, col = o.color || '#6B3F86';
    const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, dark(col, 0.82)); gr.addColorStop(1, mix(col, '#E37F78', 0.35)); g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
    ellP(g, sx + sw * 0.85, sy + sh * 0.2, 260, 260); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fill(); ellP(g, sx + sw * 0.1, sy + sh * 0.85, 220, 220); g.fill();
    statusBar(g, o, true);
    // progress segments, the poster
    const segs = 3, pg = o.progress == null ? 0.6 : clamp(o.progress), sw2 = (sw - 60 - (segs - 1) * 10) / segs;
    for (let i = 0; i < segs; i++) { const x = sx + 30 + i * (sw2 + 10); rrP(g, x, sy + 84, sw2, 8, 4); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill(); const f = i === 0 ? clamp(pg * 3) : clamp(pg * 3 - i); if (f > 0) { rrP(g, x, sy + 84, sw2 * f, 8, 4); g.fillStyle = '#FFFFFF'; g.fill(); } }
    if (o.from) { letterAvatar(g, sx + 70, sy + 160, 42, o.from, o.avatarColor || '#E9A73F'); g.fillStyle = '#FFFFFF'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = font(900, 56); g.fillText(ycWrap(g, o.from, sw - 150, 1)[0] || '', sx + 126, sy + 140); g.font = font(800, 44); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillText(o.when == null ? 'just now' : o.when, sx + 126, sy + 190); }
    // the text: big, centred, the highlighted word in gold
    const text = String(o.text || ''), hl = o.highlight ? String(o.highlight).toLowerCase() : null;
    const areaT = sy + 250, areaB = sy + sh - (o.heart === false ? 170 : 300);
    let px = 84; g.font = font(1000, px); let rows = wrap(g, text, sw - 70);
    while ((rows.length * px * 1.18 > areaB - areaT || rows.some(r => g.measureText(r).width > sw - 60)) && px > 64) { px -= 4; g.font = font(1000, px); rows = wrap(g, text, sw - 70); }
    rows = ycWrap(g, text, sw - 60, Math.max(1, Math.floor((areaB - areaT) / (px * 1.18))));
    const lh = px * 1.18, y0 = (areaT + areaB) / 2 - (rows.length - 1) * lh / 2;
    rows.forEach((row, i) => {
      const words = row.split(' '); let w = g.measureText(row).width, x = -w / 2; const y = y0 + i * lh;
      words.forEach((wd, j) => {
        const piece = wd + (j < words.length - 1 ? ' ' : ''), pw = g.measureText(piece).width, isH = hl && wd.toLowerCase().replace(/[^a-z']/g, '').indexOf(hl) === 0;
        g.textAlign = 'left'; g.textBaseline = 'middle';
        g.lineWidth = 8; g.strokeStyle = 'rgba(40,10,50,0.45)'; g.strokeText(wd, x, y + 4);
        g.fillStyle = isH ? '#FFD45E' : '#FFFFFF'; g.fillText(wd, x, y);
        if (isH) { const ww = g.measureText(wd).width; line(g, x, y + px * 0.52, x + ww, y + px * 0.52, 7, '#FFD45E'); }
        x += pw;
      });
    });
    if (o.heart !== false) heartIcon(g, 0, Math.min(sy + sh - 220, y0 + (rows.length - 1) * lh + px * 0.6 + 80), 1.5, C.badgeRed, true);
    // reply bar
    rrP(g, sx + 30, sy + sh - 120, sw - 60, 80, 40); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = font(700, 38); g.textAlign = 'left'; g.fillText('Reply', sx + 66, sy + sh - 78);
  }
  const VOICE_DEFAULT = ['4:32', '7:05', '3:58', '9:41'];
  function voiceNotesScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw;
    g.fillStyle = '#FBF3E7'; g.fillRect(sx, sy, sw, PH.sh);
    const top = ycHeader(g, o, o.contact || '', o.status == null ? '' : o.status, (x, y) => letterAvatar(g, x, y, 46, o.contact, o.avatarColor || '#E9A73F'));
    const inTop = inputBar(g, o);
    const notes = (o.notes || VOICE_DEFAULT.map(d => ({ dur: d }))).map(n => typeof n === 'string' ? { dur: n } : n), shown = o.n == null ? notes.length : o.n;
    const msgs = notes.map((n, i) => ({ who: n.who || 'them', voice: n.dur || n.voice || '0:59', k: n.k != null ? n.k : clamp(shown - i), played: n.played }));
    ycBubbles(g, msgs, { x: sx, y: top + 2, w: sw, h: inTop - top - 2 }, { t: o.t, playing: o.playing });
  }
  const FLOOD_DEFAULT = [
    { icon: 'call', title: 'Missed call', body: 'Auntie' }, { icon: 'msg', title: 'Family', body: 'Call me back!!' }, { icon: 'voice', title: 'Voice note', body: 'Mum, 4:32' },
    { icon: 'call', title: 'Missed call', body: 'Uncle' }, { icon: 'msg', title: 'Auntie', body: 'So it is like that?' }, { icon: 'voice', title: 'Voice note', body: 'Auntie, 7:05' },
    { icon: 'msg', title: 'Family', body: 'Is he okay??' }, { icon: 'call', title: 'Missed call', body: 'Mum' }, { icon: 'voice', title: 'Voice note', body: 'Uncle, 9:41' },
    { icon: 'msg', title: 'Cousin', body: 'Everyone is asking' }, { icon: 'call', title: 'Missed call', body: 'Auntie' }, { icon: 'msg', title: 'Family', body: 'Pray for him' },
  ];
  function floodIcon(g, kind, x, y) {
    const col = kind === 'call' ? C.bubGreen : kind === 'voice' ? '#F5A454' : C.bubBlue;
    ellP(g, x, y, 40, 40); paint(g, col, 3);
    if (kind === 'voice') micGlyph(g, x, y + 2, 1.25, '#FFFFFF'); else if (kind === 'call') handset(g, x + 2, y, 1.0, '#FFFFFF'); else msgGlyph(g, x, y - 2, 1.12, '#FFFFFF');
  }
  function floodScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, L = sx + 16, cw = sw - 32;
    const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#2C6E7B'); gr.addColorStop(1, '#86C7C8'); g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
    statusBar(g, o, true);
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(900, 112); g.fillText(o.time || '2:00', 0, sy + 200);
    const items = o.items || FLOOD_DEFAULT, n = Math.max(0, o.n != null ? o.n : (o.t || 0) * (o.rate || 3)), arrived = Math.min(Math.ceil(n), 99);
    const card = 204, gap = 14, y0 = sy + 226, full = 3, eNew = easeOutCubic(clamp(n - (arrived - 1)));
    const extra = Math.max(0, arrived - full);
    // the pile under the four newest
    if (extra > 0) {
      const py = y0 + full * (card + gap) - gap;
      for (let j = Math.min(3, extra); j >= 1; j--) { rrP(g, L + j * 16, py - card + j * 18, cw - j * 32, card, 30); paint(g, j === 1 ? '#EDE6DA' : '#DCD3C6', 3.5); }
      const bw = ycMeasure(g, '+' + extra, 64, 900) + 52; rrP(g, sx + sw / 2 - bw / 2, py + 36, bw, 84, 42); paint(g, C.badgeRed, 3.5);
      g.fillStyle = '#FFFFFF'; g.font = font(900, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + extra, sx + sw / 2, py + 80);
    }
    g.save(); rectP(g, sx, sy + 214, sw, sh); g.clip();
    for (let slot = Math.min(full, arrived) - 1; slot >= 0; slot--) {
      const idx = arrived - 1 - slot, it = items[idx % items.length], k = slot === 0 ? clamp(n - (arrived - 1)) : 1;
      // the newest slides in from the right into the top slot (never from under the clock); the others step down to make room
      const y = y0 + slot * (card + gap) - (slot > 0 ? (1 - eNew) * (card + gap) : 0), dx = slot === 0 ? (1 - eNew) * (sw * 0.9) : 0;
      g.save(); g.translate(dx, 0); g.globalAlpha *= slot === 0 ? clamp(k * 3) : 1;
      rrP(g, L + 4, y + 8, cw, card, 30); g.fillStyle = 'rgba(30,40,40,0.2)'; g.fill();
      rrP(g, L, y, cw, card, 30); paint(g, 'rgba(255,252,246,0.98)', 3.5);
      floodIcon(g, it.icon || 'msg', L + 58, y + 58);
      const tcol = L + 120, tw5 = cw - 136;   // a fixed icon column: both lines start clear of the icon
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#1c1c1c'; g.font = font(900, YPT.title); g.fillText(ycWrap(g, it.title || '', tw5, 1)[0] || '', tcol, y + 54);
      g.fillStyle = '#333333'; g.font = font(700, YPT.body); ycWrap(g, it.body || '', tw5, 2).forEach((l, j) => g.fillText(l, tcol, y + 120 + j * 60));
      g.restore();
    }
    g.restore();
  }
  function silentScreen(g, o) {
    const sx = PH.sx, sy = PH.sy, sw = PH.sw, sh = PH.sh, k = o.k == null ? 1 : clamp(o.k);
    const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#8E88C8'); gr.addColorStop(0.55, '#A9A6DA'); gr.addColorStop(1, '#9FD3CB'); g.fillStyle = gr; g.fillRect(sx, sy, sw, sh);
    ellP(g, 120, -220, 260, 260); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fill();
    g.beginPath(); g.moveTo(sx, 330); g.quadraticCurveTo(-60, 250, 100, 320); g.quadraticCurveTo(210, 360, sx + sw, 300); g.lineTo(sx + sw, sy + sh); g.lineTo(sx, sy + sh); g.closePath(); g.fillStyle = 'rgba(120,190,180,0.45)'; g.fill();
    statusBar(g, o, true);
    // a crescent moon in the status bar's place, the clock
    ellP(g, sx + 70, sy + 120, 24, 24); paint(g, '#FFF3CF', 0); ellP(g, sx + 82, sy + 112, 20, 20); g.fillStyle = '#8E88C8'; g.fill();
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(900, 160); if (o.time !== '') g.fillText(o.time || '10:30', 0, sy + 300);
    const cy = sy + 520;
    ellP(g, 0, cy, 150, 150); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill(); ellP(g, 0, cy, 120, 120); paint(g, 'rgba(255,255,255,0.9)', 4);
    bellIcon(g, 0, cy + 4, 1.25, '#F4BF54', k);
    const label = o.label || 'Silent';
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(1000, 84); g.lineWidth = 8; g.strokeStyle = 'rgba(60,50,110,0.35)'; g.strokeText(label, 0, cy + 228); g.fillText(label, 0, cy + 224);
    // the switch
    const tw = 170, th = 86, tx = 0, ty = cy + 350, on = easeOutCubic(clamp((k - 0.2) / 0.6));
    rrP(g, tx - tw / 2, ty - th / 2, tw, th, th / 2); paint(g, mix('#C9C6D6', '#77CC81', on), LW.frame);
    ellP(g, tx - tw / 2 + th / 2 + on * (tw - th), ty, th / 2 - 10, th / 2 - 10); paint(g, '#FFFFFF', 4);
  }
  function dmScreen(g, o) {
    const sx = PH.sx, sw = PH.sw;
    g.fillStyle = '#FBF3E7'; g.fillRect(sx, PH.sy, sw, PH.sh);
    const top = ycHeader(g, o, o.from || '', '', (x, y) => { letterAvatar(g, x, y, 46, o.from, o.avatarColor || '#8085A7'); lockIcon(g, x + 36, y + 32, 0.62, '#F4BF54'); });
    // a 'private' chip under the header
    g.font = font(900, 52); const cw2 = g.measureText('private').width + 116; rrP(g, -cw2 / 2, top + 24, cw2, 78, 39); paint(g, '#E9E2F2', 3);
    lockIcon(g, -cw2 / 2 + 46, top + 64, 0.66, '#B7A9C9'); g.fillStyle = '#4A3870'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('private', -cw2 / 2 + 84, top + 63);
    const inTop = inputBar(g, o);
    const msgs = (o.messages || []).slice(); if (o.text) msgs.push({ who: o.from || 'them', text: o.text, k: o.k == null ? 1 : o.k });
    ycBubbles(g, msgs, { x: sx, y: top + 114, w: sw, h: inTop - top - 114 }, { size: 68, t: o.t });
  }
  const YC_MODES = { lastSeen: lastSeenScreen, status: statusScreen, voiceNotes: voiceNotesScreen, flood: floodScreen, silent: silentScreen, dm: dmScreen };
  { const prevPhone2 = SETS.phoneScreen;
    SETS.phoneScreen = function (g, o) {
      o = o || {};
      const group = o.mode === 'chat' && (o.group != null || o.topic != null || (o.messages || []).some(m => m && m.who != null));
      if (!YC_MODES[o.mode] && !group) return prevPhone2(g, o);
      refresh();
      if (o.bg !== false) {
        const bg = o.bg || '#F2B587';
        blit(g, camXf(null), layer('phonebg|' + bg, 1, (lg) => {
          lg.fillStyle = bg; lg.fillRect(0, 0, W, H);
          softFill(lg, 60, 'rgba(255,236,200,0.45)', () => ellP(lg, 960, 540, 600, 520));
          softFill(lg, 14, 'rgba(255,236,200,0.3)', () => polyP(lg, [240, -20, 500, -20, 100, H + 20, -160, H + 20]));
          softFill(lg, 14, 'rgba(255,236,200,0.25)', () => polyP(lg, [1520, -20, 1660, -20, 1260, H + 20, 1120, H + 20]));
        }));
      }
      const buzz = o.buzz || 0, t = o.t || 0, sc = o.scale || 1, cx = o.x == null ? 960 : o.x, cy = o.y == null ? 540 : o.y;
      const jx = buzz ? Math.sin(t * TAU * 22) * 7 * buzz : 0, jr = buzz ? Math.sin(t * TAU * 17) * 0.012 * buzz : 0;
      g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
      g.translate(cx + jx, cy); g.rotate((o.rot || 0) + jr); g.scale(sc, sc);
      rrP(g, -PH.w / 2 + 18, -PH.h / 2 + 24, PH.w, PH.h, PH.r); g.fillStyle = 'rgba(100,48,22,0.22)'; g.fill();
      phoneBody(g);
      g.save(); rrP(g, PH.sx, PH.sy, PH.sw, PH.sh, PH.sr); g.clip();
      if (group) groupChatScreen(g, o); else YC_MODES[o.mode](g, o);
      if (o.banner) phoneBanner(g, o.banner);
      g.restore();
      rrP(g, PH.sx, PH.sy, PH.sw, PH.sh, PH.sr); paint(g, null, 3.5);
      if (buzz > 0.05) { g.strokeStyle = INK; g.lineWidth = 6; g.globalAlpha = buzz; for (const sxn of [-1, 1]) for (const dy of [-70, 0, 70]) { g.beginPath(); g.moveTo(sxn * (PH.w / 2 + 36), dy - 22); g.quadraticCurveTo(sxn * (PH.w / 2 + 56), dy, sxn * (PH.w / 2 + 36), dy + 22); g.stroke(); } g.globalAlpha = 1; }
      g.restore();
      return { screen: { x: cx + PH.sx * sc, y: cy + PH.sy * sc, w: PH.sw * sc, h: PH.sh * sc } };
    }; }

  // ---------------------------------------------------------------- CARDS for this video: SETS.<card>(g, x, y, scale, o) (or (g, o) with o.x, o.y, o.scale)
  // As the older cards: o.k 0..1 pops in (1..2 out), o.rot, and the card grows on screen so titles stay >= 64 px and lines >= 48 px
  // (o.minText: 0 or o.prop: true turns that off, for a card that is a prop in a busy shot rather than read). o.t is the card's own
  // action (0..1); o.time (s) drives idle motion. Each returns its rect {x, y, w, h}.
  const STAGE_LABELS = ['SHOCK', 'GUILT', 'COMMITTEE', 'VERDICT'], STAGE_COLS = ['#F4BF54', '#F5A454', '#EE8B4A', '#E5534B'];
  // stage meter: o.lit (tiles lit, a float: 2.5 = the third half lit), o.labels, o.flash 0..1 (the last tile pulses red, with o.time)
  SETS.stageMeter = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const labels = o.labels || STAGE_LABELS, n = labels.length, LF = 56, NF = 72;
    const tw = labels.map(l => Math.max(230, ycMeasure(g, l, LF, 1000) + 70)), gap = 46, w = tw.reduce((a, b) => a + b, 0) + gap * (n - 1) + 64, h = 268;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 170, LF, NF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, lit = o.lit == null ? 0 : o.lit, cur = Math.ceil(lit) - 1, time = o.time || 0;
    cardShadow(g, () => rrP(g, x0, y0, w, h, 40), 12, 16);
    shape(g, () => rrP(g, x0, y0, w, h, 40), '#2F4F5E', LW.frame, '#284452', () => rectP(g, x0, y0 + h - 40, w, 40));
    let tx = x0 + 32;
    for (let i = 0; i < n; i++) {
      const k = clamp(lit - i), cw = tw[i], cx = tx + cw / 2, last = i === n - 1, col = (o.colors || STAGE_COLS)[Math.min(i, STAGE_COLS.length - 1)];
      const pop = i === cur && k > 0 && k < 1 ? 1 + 0.1 * Math.sin(k * Math.PI) : 1;
      g.save(); g.translate(cx, 0); g.scale(pop, pop);
      if (last && k > 0 && o.flash) { const p = clamp(o.flash) * (0.6 + 0.4 * Math.sin(time * TAU * 2.2)); softEll(g, 0, 0, cw * 0.85, h * 0.7, 'rgba(255,80,70,' + (0.75 * p).toFixed(3) + ')'); }
      shape(g, () => rrP(g, -cw / 2, -h / 2 + 28, cw, h - 56, 28), mix('#3F6272', col, k), LW.small, mix('#365766', dark(col, 0.88), k), () => rectP(g, -cw / 2, h / 2 - 60, cw, 40));
      ellP(g, 0, -40, 50, 50); paint(g, mix('#557A8A', '#FFFFFF', k), LW.small);
      ycText(g, String(i + 1), 0, -36, NF, 1000, mix('#86A0AC', last ? '#D93A30' : '#1c1c1c', k));
      ycText(g, labels[i], 0, 64, LF, 1000, mix('#86A0AC', last ? '#FFFFFF' : '#1c1c1c', k));
      g.restore();
      if (i < n - 1) { const ax = tx + cw + gap / 2, kc = clamp(lit - i - 0.6) ; polyP(g, [ax - 12, -24, ax + 14, 0, ax - 12, 24]); paint(g, mix('#557A8A', '#FFF8EC', kc), LW.detail); }
      tx += cw + gap;
    }
    return cardDone(g, st, w, h);
  };
  // new feature pop-up: o.title ('NEW FEATURE'), o.label ('No'), o.t 0..1 (the switch slides on and turns green)
  SETS.featurePopup = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'NEW FEATURE' : String(o.title), label = o.label == null ? 'No' : String(o.label), TF = 76;
    const w = Math.max(900, ycMeasure(g, title, TF, 1000) + 260, ycMeasure(g, label, 110, 1000) + 640), h = 560;
    const st = cardIn(g, o, 960, 520, TF, TF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, on = easeOutCubic(clamp(o.t == null ? 1 : o.t));
    paperCard(g, x0, y0, w, h, { band: X.teal, bandH: 150 });
    // a sparkle star before the title
    const sx = x0 + 78, sy = y0 + 74; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 14 : 38; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); paint(g, '#F4BF54', LW.small);
    spaced(g, 4); ycText(g, title, x0 + 136, y0 + 78, TF, 1000, '#FFF8EC', 'left'); spaced(g, 0);
    calmFace(g, x0 + 190, 74, 104);
    ycText(g, label, x0 + 350, 80, 110, 1000, INK, 'left');
    const tw2 = 230, th = 116, tcx = x0 + w - 70 - tw2 / 2, tcy = 74;
    if (on > 0.6) softEll(g, tcx, tcy, tw2 * 0.8, th * 0.9, 'rgba(119,204,129,' + (0.35 * (on - 0.6) / 0.4).toFixed(3) + ')');
    rrP(g, tcx - tw2 / 2, tcy - th / 2, tw2, th, th / 2); paint(g, mix('#C9C6D6', C.bubGreen, on), LW.frame);
    ellP(g, tcx - tw2 / 2 + th / 2 + on * (tw2 - th), tcy, th / 2 - 12, th / 2 - 12); paint(g, '#FFFFFF', 4);
    return cardDone(g, st, w, h);
  };
  function carIcon(g, cx, cy, s) {
    g.save(); g.translate(cx, cy); g.scale(s, s);
    shape(g, () => { g.beginPath(); g.moveTo(-120, 20); g.lineTo(-120, -10); g.quadraticCurveTo(-116, -26, -90, -28); g.lineTo(-60, -30); g.lineTo(-30, -66); g.lineTo(46, -66); g.lineTo(82, -30); g.quadraticCurveTo(118, -26, 122, -6); g.lineTo(122, 20); g.closePath(); }, '#E37F78', 4, '#C9655F', () => rectP(g, -130, 0, 260, 30));
    for (const [a, b] of [[-50, 6], [10, 44]]) { polyP(g, [a + 0, -34, a + 18, -58, b, -58, b, -34]); paint(g, '#BFE3F2', 3); }
    for (const wx of [-70, 70]) { ellP(g, wx, 22, 26, 26); paint(g, '#3D3F48', 4); ellP(g, wx, 22, 10, 10); paint(g, '#C9CED3', 2.5); }
    rrP(g, 104, -14, 16, 10, 3); paint(g, '#FFE9A8', 2);
    g.restore();
  }
  // memory search: o.query (typed), o.t 0..1 (0-0.35 typing, 0.35-0.65 the bar loads, then one result: a car photo stamped o.year '2016')
  SETS.memorySearch = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const q = o.query == null ? 'everything they did for me' : String(o.query), t = o.t == null ? 1 : clamp(o.t), QF = 54, year = o.year == null ? '2016' : String(o.year);
    const w = Math.max(900, ycMeasure(g, q, QF, 800) + 250), h = 860;
    const st = cardIn(g, o, 960, 540, 50, 64); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    paperCard(g, x0, y0, w, h, { band: '#2F4F5E', bandH: 120, fill: '#FBFDFD', sh: '#E9F0F2' });
    [C.bubRed, C.bubYellow, C.bubGreen].forEach((c, i) => { ellP(g, x0 + 56 + i * 48, y0 + 60, 15, 15); paint(g, c, 3); });
    spaced(g, 3); ycText(g, o.title == null ? 'MEMORY SEARCH' : o.title, 40, y0 + 62, 64, 1000, '#FFFFFF'); spaced(g, 0);
    // search bar
    const by = y0 + 156, bh = 108;
    rrP(g, x0 + 50, by, w - 100, bh, bh / 2); paint(g, '#FFFFFF', LW.small);
    magnifier(g, x0 + 112, by + bh / 2, 1.3, '#5A6670');
    const nch = Math.round(q.length * clamp(t / 0.35)), shown = q.slice(0, nch);
    g.font = font(800, QF); g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(shown, x0 + 166, by + bh / 2 + 2);
    if (t < 0.4 && Math.floor((o.time || 0) * 2.4) % 2 === 0) { const cw = g.measureText(shown).width; rectP(g, x0 + 170 + cw, by + 26, 5, bh - 52); paint(g, X.teal, 0); }
    // loading bar
    const u = clamp((t - 0.35) / 0.3), ly = y0 + 300;
    if (t > 0.33) {
      rrP(g, x0 + 50, ly, w - 100, 36, 18); paint(g, '#E3E8EE', LW.detail);
      if (u > 0) { rrP(g, x0 + 50, ly, Math.max(36, (w - 100) * u), 36, 18); paint(g, u >= 1 ? C.bubGreen : X.teal, LW.detail); }
      ycText(g, u < 1 ? 'searching...' : (o.resultLabel || '1 result'), x0 + 54, ly + 84, 52, 900, u < 1 ? '#7A8A8C' : '#2F7280', 'left');
    }
    // the one result: a photo of a car
    const r = clamp((t - 0.65) / 0.18);
    if (r > 0) {
      const e = easeOutBack(r), pw = 440, ph = 340, pcx = 70, pcy = y0 + 640;
      g.save(); g.translate(pcx, pcy); g.rotate(0.03); g.scale(e, e); g.globalAlpha *= clamp(r * 3);
      rrP(g, -pw / 2 + 10, -ph / 2 + 14, pw, ph, 10); g.fillStyle = 'rgba(70,32,16,0.25)'; g.fill();
      shape(g, () => rrP(g, -pw / 2, -ph / 2, pw, ph, 10), '#FFFFFF', LW.small, '#EEF0F2', () => rectP(g, -pw / 2, ph / 2 - 70, pw, 70));
      const ix = -pw / 2 + 24, iy = -ph / 2 + 24, iw = pw - 48, ih = ph - 110;
      clipDo(g, () => rectP(g, ix, iy, iw, ih), () => { g.fillStyle = '#BFE6F5'; g.fillRect(ix, iy, iw, ih); ellP(g, ix + iw * 0.8, iy + 46, 26, 26); g.fillStyle = '#F7D25A'; g.fill(); rectP(g, ix, iy + ih * 0.66, iw, ih); paint(g, '#9AA3AA', 0); g.save(); g.setLineDash([30, 22]); line(g, ix, iy + ih * 0.84, ix + iw, iy + ih * 0.84, 5, '#FFF8EC'); g.restore(); carIcon(g, ix + iw * 0.48, iy + ih * 0.62, 1.1); });
      rectP(g, ix, iy, iw, ih); paint(g, null, LW.detail);
      g.restore();
      stampBlock(g, pcx + 170, pcy + 100, year, clamp((t - 0.8) / 0.2), { size: 84, rot: -0.2, color: C.badgeRed });
    }
    return cardDone(g, st, w, h);
  };
  // vibes meter and the empty evidence tray: o.t 0..1 (the needle swings into the red), o.time (it trembles), o.label ('VIBES'),
  // o.tray (false: no tray), o.trayLabel ('EVIDENCE'), o.count ('0 ITEMS')
  SETS.vibesMeter = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const tray = o.tray !== false, w = tray ? 1340 : 780, h = 680;
    const st = cardIn(g, o, 960, 540, 56, 80); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, v = clamp(o.t == null ? 1 : o.t), time = o.time || 0;
    paperCard(g, x0, y0, w, h, {});
    const gx = tray ? x0 + 380 : 0, gy = 120, R = 280, bw = 80;
    const zones = [[Math.PI, Math.PI * 1.36, '#77CC81'], [Math.PI * 1.36, Math.PI * 1.68, '#F4BF54'], [Math.PI * 1.68, Math.PI * 2, '#E5534B']];
    g.lineCap = 'butt';
    g.beginPath(); g.arc(gx, gy, R, Math.PI, TAU); g.lineWidth = bw + LW.frame * 2; g.strokeStyle = INK; g.stroke();
    for (const [a0, a1, c] of zones) { g.beginPath(); g.arc(gx, gy, R, a0, a1 + 0.002); g.lineWidth = bw; g.strokeStyle = c; g.stroke(); }
    g.lineCap = 'round';
    for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; line(g, gx + Math.cos(a) * (R - bw / 2 - 30), gy + Math.sin(a) * (R - bw / 2 - 30), gx + Math.cos(a) * (R - bw / 2 - 8), gy + Math.sin(a) * (R - bw / 2 - 8), i % 5 ? 3 : 5); }
    const ang = Math.PI + (0.06 + 0.88 * easeOutBack(v)) * Math.PI + Math.sin(time * 23) * 0.025 * v + Math.sin(time * 9) * 0.03 * v;
    const nx = gx + Math.cos(ang) * (R - 24), ny = gy + Math.sin(ang) * (R - 24);
    g.beginPath(); g.moveTo(gx - Math.sin(ang) * 16, gy + Math.cos(ang) * 16); g.lineTo(nx, ny); g.lineTo(gx + Math.sin(ang) * 16, gy - Math.cos(ang) * 16); g.closePath(); paint(g, '#2F4F5E', LW.small);
    ellP(g, gx, gy, 34, 34); paint(g, '#2F4F5E', LW.small); ellP(g, gx, gy, 12, 12); paint(g, '#F4BF54', LW.detail);
    spaced(g, 8); ycText(g, o.label == null ? 'VIBES' : o.label, gx, gy + 96, 80, 1000, '#B9473F'); spaced(g, 0);
    if (tray) {
      const tx = x0 + w - 300, ty = 60, tl = o.trayLabel == null ? 'EVIDENCE' : o.trayLabel;
      shape(g, () => rectP(g, tx - 8, ty + 80, 16, 120), '#8A8F96', LW.small); shape(g, () => rrP(g, tx - 80, ty + 196, 160, 20, 9), '#8A8F96', LW.small);
      shape(g, () => rrP(g, tx - 210, ty - 80, 420, 170, 24), '#FFFFFF', LW.frame - 1, '#E3E8EE', () => rectP(g, tx - 210, ty + 46, 420, 44));
      g.save(); g.setLineDash([16, 12]); rrP(g, tx - 168, ty - 46, 336, 100, 14); g.lineWidth = 4; g.strokeStyle = '#B9C0C8'; g.stroke(); g.restore();
      const lw2 = ycMeasure(g, tl, 64, 1000);
      shape(g, () => rrP(g, tx - lw2 / 2 - 30, ty - 210, lw2 + 60, 100, 18), '#F4BF54', LW.frame - 1, '#DCA640', () => rectP(g, tx - lw2 / 2 - 30, ty - 130, lw2 + 60, 20));
      ycText(g, tl, tx, ty - 158, 64, 1000, INK);
      ycText(g, o.count == null ? '0 ITEMS' : o.count, tx, ty + 6, 56, 900, '#9AA0A6');
    }
    return cardDone(g, st, w, h);
  };
  // translate card: o.title ('TRANSLATE'), o.from ('FAMILY'), o.to ('ENGLISH'), o.time (the arrows nudge)
  SETS.translateCard = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'TRANSLATE' : String(o.title), from = o.from == null ? 'FAMILY' : String(o.from), to = o.to == null ? 'ENGLISH' : String(o.to), PF = 64;
    const fw = ycMeasure(g, from, PF, 1000) + 80, tw2 = ycMeasure(g, to, PF, 1000) + 80;
    const w = Math.max(1080, fw + tw2 + 360, ycMeasure(g, title, 84, 1000) + 300), h = 500;
    const st = cardIn(g, o, 960, 520, PF, 84); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, time = o.time || 0;
    paperCard(g, x0, y0, w, h, { band: X.teal, bandH: 160 });
    // two speech bubbles (icon)
    const ix = x0 + 96, iy = y0 + 80;
    rrP(g, ix - 48, iy - 42, 70, 52, 14); paint(g, '#FFF8EC', LW.small); polyP(g, [ix - 30, iy + 8, ix - 40, iy + 28, ix - 14, iy + 10]); paint(g, '#FFF8EC', LW.small); rrP(g, ix - 46, iy - 40, 66, 46, 12); paint(g, '#FFF8EC', 0);
    rrP(g, ix - 6, iy - 18, 70, 52, 14); paint(g, '#F4BF54', LW.small); polyP(g, [ix + 44, iy + 32, ix + 56, iy + 52, ix + 28, iy + 34]); paint(g, '#F4BF54', LW.small); rrP(g, ix - 4, iy - 16, 66, 46, 12); paint(g, '#F4BF54', 0);
    ycText(g, 'A', ix - 13, iy - 15, 34, 1000, X.teal); ycText(g, 'B', ix + 29, iy + 8, 34, 1000, INK);
    spaced(g, 6); ycText(g, title, 40 + 30, y0 + 82, 84, 1000, '#FFF8EC'); spaced(g, 0);
    // the two languages and the arrows between
    const py = 80, ph = 120, lx = x0 + 60 + fw / 2, rx = x0 + w - 60 - tw2 / 2;
    for (const [cx, pw, txt, fill] of [[lx, fw, from, '#FFE3A6'], [rx, tw2, to, '#BFE3E0']]) {
      rrP(g, cx - pw / 2 + 8, py - ph / 2 + 10, pw, ph, ph / 2); g.fillStyle = 'rgba(70,32,16,0.2)'; g.fill();
      shape(g, () => rrP(g, cx - pw / 2, py - ph / 2, pw, ph, ph / 2), fill, LW.frame - 1, dark(fill, 0.9), () => rectP(g, cx - pw / 2, py + ph * 0.18, pw, ph));
      ycText(g, txt, cx, py + 3, PF, 1000, INK);
    }
    const mx = (lx + fw / 2 + rx - tw2 / 2) / 2, nud = Math.sin(time * TAU * 0.8) * 8;
    for (const [dy, dir] of [[-26, 1], [26, -1]]) {
      const ax = mx + nud * dir; g.save(); g.translate(ax, py + dy); g.scale(dir, 1);
      g.beginPath(); g.moveTo(-60, 0); g.lineTo(30, 0); g.lineWidth = 14 + 6; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); g.lineWidth = 14; g.strokeStyle = dir > 0 ? '#F5A454' : X.teal; g.stroke();
      polyP(g, [26, -22, 62, 0, 26, 22]); paint(g, dir > 0 ? '#F5A454' : X.teal, 3); g.restore();
    }
    return cardDone(g, st, w, h);
  };
  // memo: an envelope stamped MEMO in the outbox. o.state 'unsent' (default: stuck, a red UNSENT tag) | 'sent' (o.t 0..1: it flies off),
  // o.label ('MEMO'), o.tray ('OUTBOX'), o.stampK (the stamp landing, default 1)
  SETS.memo = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 900, h = 720, sent = o.state === 'sent', t = clamp(o.t || 0), tray = o.tray == null ? 'OUTBOX' : String(o.tray);
    const st = cardIn(g, o, 960, 540, 64, 104); if (!st) return null;
    // tray back
    shape(g, () => polyP(g, [-400, 120, 400, 120, 370, 300, -370, 300]), '#B9824F', LW.big, '#9C6A48', () => rectP(g, -420, 270, 840, 40));
    // the envelope, standing up out of the tray
    const fly = sent ? easeInCubic(t) : 0;
    g.save(); g.translate(fly * 900, -fly * 600); g.rotate(-0.06 + fly * 0.6); g.globalAlpha *= 1 - clamp((fly - 0.7) / 0.3);
    const ew = 600, eh = 380, ex = 0, ey = -40;
    cardShadow(g, () => rrP(g, ex - ew / 2, ey - eh / 2, ew, eh, 14), 12, 16, 0.22);
    shape(g, () => rrP(g, ex - ew / 2, ey - eh / 2, ew, eh, 14), '#FFFDF6', LW.frame, '#F1E9DA', () => polyP(g, [ex - ew / 2, ey + eh / 2, ex, ey + 20, ex + ew / 2, ey + eh / 2]));
    g.beginPath(); g.moveTo(ex - ew / 2 + 6, ey - eh / 2 + 6); g.lineTo(ex, ey + 40); g.lineTo(ex + ew / 2 - 6, ey - eh / 2 + 6); g.lineWidth = LW.small; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(ex - ew / 2 + 6, ey + eh / 2 - 6); g.lineTo(ex - 60, ey + 20); g.moveTo(ex + ew / 2 - 6, ey + eh / 2 - 6); g.lineTo(ex + 60, ey + 20); g.lineWidth = LW.detail; g.stroke();
    stampBlock(g, ex + 20, ey + 30, o.label == null ? 'MEMO' : String(o.label), o.stampK == null ? 1 : o.stampK, { size: 104, rot: -0.14, color: C.badgeRed });
    g.restore();
    // tray front with its label
    shape(g, () => polyP(g, [-430, 150, 430, 150, 400, 330, -400, 330]), '#C98A55', LW.big, '#B07446', () => rectP(g, -440, 296, 880, 40));
    g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 3; g.beginPath(); for (const yy of [200, 250]) { g.moveTo(-420, yy); g.lineTo(420, yy); } g.stroke();
    const tw2 = ycMeasure(g, tray, 64, 1000) + 60;
    shape(g, () => rrP(g, -tw2 / 2, 188, tw2, 100, 14), '#FFF8EC', LW.small, '#EFE2CC', () => rectP(g, -tw2 / 2, 264, tw2, 24));
    ycText(g, tray, 0, 240, 64, 1000, INK);
    if (!sent) {   // the UNSENT tag on a string from the tray's corner
      const tx = 330, ty = -170, tl = o.tag == null ? 'UNSENT' : String(o.tag), tw3 = ycMeasure(g, tl, 64, 1000) + 50;
      line(g, 400, 140, tx + 20, ty + 44, 3);
      g.save(); g.translate(tx, ty); g.rotate(0.12 + Math.sin((o.time || 0) * 2.4) * 0.04);
      shape(g, () => { g.beginPath(); g.moveTo(-tw3 / 2, -44); g.lineTo(tw3 / 2 - 24, -44); g.lineTo(tw3 / 2 + 12, 0); g.lineTo(tw3 / 2 - 24, 44); g.lineTo(-tw3 / 2, 44); g.closePath(); }, '#E5534B', LW.small, '#C9443D', () => rectP(g, -tw3, 22, tw3 * 2, 30));
      ellP(g, tw3 / 2 - 22, 0, 8, 8); paint(g, '#FFF8EC', 2.5);
      ycText(g, tl, -14, 3, 64, 1000, '#FFFFFF');
      g.restore();
    }
    return cardDone(g, st, w, h);
  };
  // the four groups: o.labels (default 1 QUICK ADJUSTERS, 2 SULKERS, 3 DISAPPEARERS, 4 ???), o.lit (the zone, 1-4, lit; the others dim),
  // o.shown (zones shown, a float: each pops in; default 4). About 1840 x 1000 at scale 1 (a full-frame board). Returns the rect and
  // anchors {zone1..zone4: {x, y (where figures stand), s (figure scale, two fit side by side), w}} in the caller's coordinates. Labels 50 px.
  const GROUP_LABELS = ['QUICK ADJUSTERS', 'SULKERS', 'DISAPPEARERS', '???'], GROUP_COLS = ['#77CC81', '#7BAFE1', '#B9B4C9', '#F4BF54'];
  SETS.groupsBoard = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const labels = o.labels || GROUP_LABELS, n = labels.length, LF = 50, gap = 18, pad = 26;
    g.save(); g.font = font(1000, LF);
    const rows = labels.map(l => { const ws = String(l).split(' '); return ws.length > 1 && g.measureText(l).width > 400 ? [ws.slice(0, Math.ceil(ws.length / 2)).join(' '), ws.slice(Math.ceil(ws.length / 2)).join(' ')] : [String(l)]; });
    const zw = Math.max(400, ...rows.flat().map(r => g.measureText(r).width + 30)); g.restore();
    const w = n * zw + (n - 1) * gap + pad * 2, h = 1000;
    const M0 = g.getTransform ? g.getTransform() : null;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, LF, 72); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, shown = o.shown == null ? n : o.shown, lit = o.lit || 0, anchors = {};
    cardShadow(g, () => rrP(g, x0, y0, w, h, 34), 14, 18);
    shape(g, () => rrP(g, x0, y0, w, h, 34), '#FFF8EC', LW.frame, '#F1E6D2', () => rectP(g, x0, y0 + h - 40, w, 40));
    for (let i = 0; i < n; i++) {
      const zx = x0 + pad + i * (zw + gap), zy = y0 + pad, zh = h - pad * 2, k = clamp(shown - i), col = GROUP_COLS[i % GROUP_COLS.length], floorY = zy + zh - 46;
      const fs = 0.62, a = localToCaller(g, M0, zx + zw / 2, floorY);
      anchors['zone' + (i + 1)] = { x: a.x, y: a.y, s: fs * a.k, w: zw * a.k };
      if (k <= 0) continue;
      const e = easeOutBack(k);
      g.save(); g.translate(zx + zw / 2, zy + zh); g.scale(1, 0.6 + 0.4 * e); g.translate(-(zx + zw / 2), -(zy + zh)); g.globalAlpha *= clamp(k * 3);
      if (lit === i + 1) softEll(g, zx + zw / 2, zy + zh / 2, zw * 0.8, zh * 0.62, rgba(col, 0.7));
      shape(g, () => rrP(g, zx, zy, zw, zh, 26), mix(col, '#FFFFFF', 0.62), LW.small, mix(col, '#FFFFFF', 0.45), () => rectP(g, zx, floorY, zw, zh));
      line(g, zx + 6, floorY, zx + zw - 6, floorY, LW.detail, rgba(INK, 0.5));
      shape(g, () => rrP(g, zx, zy, zw, 236, [26, 26, 0, 0]), col, LW.small, dark(col, 0.9), () => rectP(g, zx, zy + 200, zw, 36));
      ellP(g, zx + zw / 2, zy + 58, 44, 44); paint(g, '#FFFFFF', LW.small);
      ycText(g, String(i + 1), zx + zw / 2, zy + 62, 72, 1000, INK);
      rows[i].forEach((r, j) => ycText(g, r, zx + zw / 2, zy + (rows[i].length > 1 ? 140 : 162) + j * 54, LF, 1000, INK));
      if (lit && lit !== i + 1) { rrP(g, zx, zy, zw, zh, 26); g.fillStyle = 'rgba(70,60,60,0.35)'; g.fill(); }
      if (lit === i + 1) { rrP(g, zx - 6, zy - 6, zw + 12, zh + 12, 30); g.lineWidth = 8; g.strokeStyle = dark(col, 0.85); g.stroke(); }
      g.restore();
    }
    return cardDone(g, st, w, h, { anchors });
  };
  // subscription cancelled: o.title ('SUBSCRIPTION'), o.text ('CANCELLED'), o.sub (an optional line), o.t 0..1 (the tick draws)
  SETS.subscription = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'SUBSCRIPTION' : String(o.title), text = o.text == null ? 'CANCELLED' : String(o.text), TF = 80, XF = 92;
    const w = Math.max(1000, ycMeasure(g, title, TF, 1000) + 180, ycMeasure(g, text, XF, 1000) + 420), h = o.sub ? 640 : 560;
    const st = cardIn(g, o, 960, 520, o.sub ? 52 : TF, TF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    paperCard(g, x0, y0, w, h, { band: '#2F4F5E', bandH: 160 });
    spaced(g, 5); ycText(g, title, 0, y0 + 82, TF, 1000, '#FFF8EC'); spaced(g, 0);
    tickBadge(g, x0 + 190, y0 + 330, 116, o.t == null ? 1 : o.t, C.bubGreen);
    ycText(g, text, x0 + 340, y0 + 334, XF, 1000, '#3E7D4F', 'left');
    if (o.sub) ycText(g, o.sub, 0, y0 + h - 80, 52, 800, '#6A6A6A');
    return cardDone(g, st, w, h);
  };
  // permission slip: o.title ('PERMISSION SLIP'), o.rows (form labels), o.stamp ('PERMISSION\nGRANTED'), o.t 0..1 (the stamp slams)
  SETS.permission = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'PERMISSION SLIP' : String(o.title), rows = o.rows || ['Name', 'Signed'];
    const w = Math.max(960, ycMeasure(g, title, 68, 1000) + 140), h = 470 + rows.length * 100;
    const st = cardIn(g, o, 960, 540, 50, 68); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    paperCard(g, x0, y0, w, h, { fill: '#FFF6D6', sh: '#F3E6BC', r: 16 });
    for (let i = 0; i < 9; i++) { const yy = y0 + 40 + i * 70; if (yy > y0 + h - 30) break; line(g, x0 + 14, yy, x0 + w - 14, yy, 2, 'rgba(123,175,225,0.35)'); }
    line(g, x0 + 90, y0 + 14, x0 + 90, y0 + h - 14, 2.5, 'rgba(229,83,75,0.4)');
    ycText(g, title, 40, y0 + 92, 68, 1000, INK);
    rows.forEach((r, i) => { const ry = y0 + 210 + i * 100; ycText(g, r + ':', x0 + 130, ry, 50, 800, '#5A5040', 'left'); line(g, x0 + 150 + ycMeasure(g, r + ':', 50, 800), ry + 22, x0 + w - 70, ry + 22, 3, '#9A9080'); });
    const sk = o.t == null ? 1 : clamp(o.t);
    stampBlock(g, 40, y0 + h - 150, o.stamp == null ? 'PERMISSION\nGRANTED' : String(o.stamp), sk, { size: 76, rot: -0.1, color: '#2E8B57' });
    return cardDone(g, st, w, h);
  };
  // the old deal: a contract, o.title ('THE OLD DEAL'), o.lines (default three terms), o.t 0..1 (it tears in two, the halves fly apart)
  SETS.oldDeal = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'THE OLD DEAL' : String(o.title), lines = o.lines || ['Always say yes', 'Pick up at any hour', 'Lend, never ask back'], LF = 54, TF = 80;
    const w = Math.max(900, ycMeasure(g, title, TF, 1000) + 140, ...lines.map(l => ycMeasure(g, l, LF, 800) + 220)), h = 420 + lines.length * 104;
    const st = cardIn(g, o, 960, 540, LF, TF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, t = clamp(o.t || 0), e = easeOutCubic(t);
    const body = () => {
      shape(g, () => rectP(g, x0, y0, w, h), '#FFFBF0', LW.frame, '#F1E9DA', () => polyP(g, [x0, y0 + h - 40, x0 + w, y0 + h - 110, x0 + w, y0 + h, x0, y0 + h]));
      rectP(g, x0 + 24, y0 + 24, w - 48, h - 48); paint(g, null, 3, '#C9A050');
      spaced(g, 4); ycText(g, title, 0, y0 + 108, TF, 1000, '#7A1F27'); spaced(g, 0);
      line(g, x0 + 90, y0 + 166, x0 + w - 90, y0 + 166, 4, '#C9A050');
      lines.forEach((l, i) => { const ly = y0 + 250 + i * 104; tickMini(g, x0 + 100, ly); ycText(g, l, x0 + 150, ly + 2, LF, 800, INK, 'left'); });
      const sy = y0 + h - 100; line(g, x0 + 80, sy, x0 + 420, sy, 3, '#9AA3AA');
      g.beginPath(); g.moveTo(x0 + 100, sy - 14); g.bezierCurveTo(x0 + 150, sy - 70, x0 + 180, sy + 10, x0 + 230, sy - 30); g.bezierCurveTo(x0 + 260, sy - 54, x0 + 280, sy - 6, x0 + 340, sy - 26); g.lineWidth = 4; g.strokeStyle = '#3E6FA6'; g.stroke();
      const zx = x0 + w - 140, zy = y0 + h - 120; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 50 : 58; g.lineTo(zx + Math.cos(a) * r, zy + Math.sin(a) * r); } g.closePath(); paint(g, '#C0392B', LW.small); ellP(g, zx, zy, 32, 32); paint(g, '#D9534A', LW.detail);
    };
    if (t <= 0) { cardShadow(g, () => rectP(g, x0, y0, w, h), 14, 18); body(); return cardDone(g, st, w, h); }
    const jag = []; for (let yy = y0 - 20, i = 0; yy <= y0 + h + 20; yy += 46, i++) jag.push([(i % 2 ? 22 : -22) + Math.sin(i * 2.3) * 8, yy]);
    for (const side of [-1, 1]) {
      g.save(); g.translate(side * 160 * e, 50 * e); g.rotate(side * 0.22 * e);
      const half = () => { g.beginPath(); g.moveTo(side * (w / 2 + 40), y0 - 40); jag.forEach(([jx, jy]) => g.lineTo(jx, jy)); g.lineTo(side * (w / 2 + 40), y0 + h + 40); g.closePath(); };
      clipDo(g, half, () => { cardShadow(g, () => rectP(g, x0, y0, w, h), 14, 18); body(); });
      g.beginPath(); jag.forEach(([jx, jy], i) => i ? g.lineTo(jx, jy) : g.moveTo(jx, jy)); g.save(); half(); g.clip(); g.lineWidth = LW.frame; g.strokeStyle = INK; g.stroke(); g.restore();
      g.restore();
    }
    return cardDone(g, st, w, h);
  };
  function tickMini(g, x, y) { g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x - 4, y + 13); g.lineTo(x + 18, y - 14); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#3E7D4F'; g.stroke(); }
  // update window: o.title ('SYSTEM UPDATE'), o.text ('UPDATE INSTALLED'), o.button ('RESTART'), o.t 0..1 (0-0.6 the bar fills, then the
  // tick, the text, the greyed button and its little lock; default 1), o.tryRestart 0..1 (someone tries the greyed button: it nudges and
  // the lock wiggles, flushing red)
  SETS.updateWindow = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'SYSTEM UPDATE' : String(o.title), text = o.text == null ? 'UPDATE INSTALLED' : String(o.text), btn = o.button == null ? 'RESTART' : String(o.button), XF = 80;
    const w = Math.max(1240, ycMeasure(g, text, XF, 1000) + 380), h = 720;
    const st = cardIn(g, o, 960, 520, 56, XF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, t = o.t == null ? 1 : clamp(o.t), p = clamp(t / 0.6), done = t >= 0.6;
    cardShadow(g, () => rrP(g, x0, y0, w, h, 30), 14, 18);
    shape(g, () => rrP(g, x0, y0, w, h, 30), '#FFFFFF', 0, '#EEF2F4', () => rectP(g, x0, y0 + h - 60, w, 60));
    clipDo(g, () => rrP(g, x0, y0, w, h, 30), () => { rectP(g, x0, y0, w, 104); paint(g, '#2F4F5E', 0); });
    line(g, x0, y0 + 104, x0 + w, y0 + 104, LW.small); rrP(g, x0, y0, w, h, 30); paint(g, null, LW.frame);
    [C.bubRed, C.bubYellow, C.bubGreen].forEach((c, i) => { ellP(g, x0 + 56 + i * 50, y0 + 52, 16, 16); paint(g, c, 3.5); });
    ycText(g, title, 60, y0 + 54, 56, 900, '#FFFFFF');
    const tk = clamp((t - 0.6) / 0.22);
    if (done) tickBadge(g, x0 + 170, y0 + 250, 90, tk, C.bubGreen); else { g.save(); g.translate(x0 + 170, y0 + 250); g.rotate((o.time || 0) * 4); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ellP(g, Math.cos(a) * 60, Math.sin(a) * 60, 9, 9); g.fillStyle = rgba('#2F7280', 0.25 + 0.75 * i / 10); g.fill(); } g.restore(); }
    ycText(g, done ? text : 'INSTALLING...', x0 + 300, y0 + 254, XF, 1000, done ? INK : '#5A6670', 'left');
    const by = y0 + 380; rrP(g, x0 + 80, by, w - 160, 56, 28); paint(g, '#E3E8EE', LW.small);
    if (p > 0) { rrP(g, x0 + 80, by, Math.max(56, (w - 160) * p), 56, 28); paint(g, done ? C.bubGreen : X.teal, LW.small); }
    ycText(g, Math.round(p * 100) + '%', x0 + w - 80, by - 38, 56, 900, '#5A6670', 'right');
    // the restart button, greyed out, with a small lock
    const tr = clamp(o.tryRestart || 0), env = Math.sin(tr * Math.PI), wig = Math.sin(tr * TAU * 5) * env;
    const bk = clamp((t - 0.72) / 0.2), bw2 = ycMeasure(g, btn, 64, 1000) + 140, bh = 116, bcx = wig * 8, bcy = y0 + h - 130 + 6 * env;
    rrP(g, bcx - bw2 / 2, bcy - bh / 2 + 14, bw2, bh, bh / 2); paint(g, '#BDB7AE', LW.small);
    shape(g, () => rrP(g, bcx - bw2 / 2, bcy - bh / 2, bw2, bh, bh / 2), mix(X.teal, '#DAD6CF', done ? bk : 0), LW.small, mix('#2F7280', '#CFCAC2', done ? bk : 0), () => rectP(g, bcx - bw2 / 2, bcy + 10, bw2, bh));
    ycText(g, btn, bcx, bcy + 3, 64, 1000, mix('#FFFFFF', '#A39D94', done ? bk : 0));
    if (done && bk > 0) { const e = easeOutBack(bk) * (1 + 0.18 * env); g.save(); g.translate(bcx + bw2 / 2 - 6, bcy - bh / 2 + 6); g.rotate(wig * 0.45); g.scale(e, e); lockIcon(g, 0, 0, 1.15, tr > 0 ? mix('#F4BF54', '#E5534B', env) : '#F4BF54'); g.restore(); }
    return cardDone(g, st, w, h);
  };
  // step card: o.n (1-3), o.title (default START KIND, SAY THE LINE, STOP TALKING; two lines), o.icon ('heart'|'speech'|'zip', by n),
  // o.lit 0..1 (a glow), o.dim 0..1 (greyed while another step is on)
  const STEP_TITLES = ['START KIND', 'SAY THE LINE', 'STOP TALKING'], STEP_COLS = ['#E37F78', '#3A8594', '#F4BF54'], STEP_ICONS = ['heart', 'speech', 'zip'];
  function stepIcon(g, kind, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (kind === 'heart') heartIcon(g, 0, 0, 1.2, '#E5534B');
    else if (kind === 'news') { g.rotate(-0.06); shape(g, () => rrP(g, -78, -54, 156, 108, 8), '#FAF6EC', 5); rectP(g, -62, -40, 124, 18); paint(g, '#2B2B2B', 0); rectP(g, -62, -12, 56, 48); paint(g, '#C9C2B5', 3); for (let i = 0; i < 4; i++) { rrP(g, 6, -10 + i * 13, 56, 6, 3); g.fillStyle = '#B8B0A2'; g.fill(); } }
    else if (kind === 'moon') { g.beginPath(); g.arc(0, 0, 54, 0.9, TAU - 0.9 + 0.001, false); g.quadraticCurveTo(-10, 0, 54 * Math.cos(0.9), 54 * Math.sin(0.9)); g.closePath(); paint(g, '#F4BF54', 5); for (const [sx, sy, r] of [[62, -40, 9], [76, 14, 6], [40, 44, 5]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.4 : r; g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } g.closePath(); paint(g, '#F4BF54', 2.5); } }
    else if (kind === 'scales') { line(g, 0, -50, 0, 44, 9); line(g, 0, -50, 0, 44, 5, '#E9B949'); line(g, -70, -40, 70, -40, 9); line(g, -70, -40, 70, -40, 5, '#E9B949'); for (const sx of [-1, 1]) { line(g, sx * 70, -40, sx * 52, 6, 3); line(g, sx * 70, -40, sx * 88, 6, 3); g.beginPath(); g.moveTo(sx * 70 - 30, 6); g.lineTo(sx * 70 + 30, 6); g.quadraticCurveTo(sx * 70, 34, sx * 70 - 30, 6); g.closePath(); paint(g, '#E9B949', 4); } rrP(g, -34, 40, 68, 14, 6); paint(g, '#C98A3E', 4); }
    else if (kind === 'speech') { rrP(g, -70, -48, 140, 84, 30); paint(g, '#FFFFFF', 5); polyP(g, [-34, 34, -50, 62, -10, 36]); paint(g, '#FFFFFF', 5); rrP(g, -66, -44, 132, 76, 26); paint(g, '#FFFFFF', 0); for (const dx of [-32, 0, 32]) { ellP(g, dx, -6, 9, 9); paint(g, INK, 0); } }
    else { rrP(g, -80, -30, 160, 60, 30); paint(g, '#E37F78', 5); line(g, -70, 0, 70, 0, 4); for (let i = -6; i <= 6; i++) line(g, i * 10, -8, i * 10, 8, 3); shape(g, () => rrP(g, 62, -10, 34, 46, 8), '#C9CED3', 4); }
    g.restore();
  }
  SETS.stepCard = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const n = Math.max(1, Math.min(9, Math.round(o.n || 1))), title = o.title == null ? (STEP_TITLES[n - 1] || '') : String(o.title), TF = 76;
    const ws = title.split(' '), cut = ws.length >= 3 ? 2 : 1, rows = ws.length > 1 ? [ws.slice(0, cut).join(' '), ws.slice(cut).join(' ')] : [title];
    const w = Math.max(540, ...rows.map(r => ycMeasure(g, r, TF, 1000) + 90)), h = 800, col = o.color || STEP_COLS[(n - 1) % 3];
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, TF, TF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    if (o.lit) softEll(g, 0, 0, w * 0.75, h * 0.62, rgba(col, 0.6 * clamp(o.lit)));
    paperCard(g, x0, y0, w, h, { r: 40 });
    ellP(g, 0, y0 + 200, 134, 134); paint(g, col, LW.frame);
    g.font = font(1000, 200); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = INK; g.strokeText(String(n), 0, y0 + 212); g.fillStyle = '#FFFFFF'; g.fillText(String(n), 0, y0 + 212);
    rows.forEach((r, i) => ycText(g, r, 0, y0 + 430 + i * 88 - (rows.length - 1) * 20, TF, 1000, INK));
    stepIcon(g, o.icon || STEP_ICONS[(n - 1) % 3], 0, y0 + h - 130, 1);
    if (o.dim) { rrP(g, x0, y0, w, h, 40); g.fillStyle = 'rgba(80,70,70,' + (0.5 * clamp(o.dim)).toFixed(3) + ')'; g.fill(); }
    return cardDone(g, st, w, h);
  };
  // apology scroll: (x, y) = the top roller. o.t 0..1 (unrolls to o.length, default 2600 px: off the frame), o.crumple 0..1 (screws up into
  // a paper ball), o.title ('APOLOGY'), o.paragraphs (count, default 10)
  SETS.apologyScroll = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const sw = 600, t = o.t == null ? 1 : clamp(o.t), cr = clamp(o.crumple || 0), maxL = o.length || 2600, len = 200 + (maxL - 200) * easeOutCubic(t), title = o.title == null ? 'APOLOGY' : String(o.title);
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 120, 52, 64); if (!st) return null;
    const fade = 1 - clamp((cr - 0.35) / 0.3);
    if (fade > 0) {
      g.save(); g.globalAlpha *= fade; g.translate(0, 300); g.scale(1 - 0.6 * cr, 1 - 0.85 * cr); g.translate(0, -300);
      const paper = () => { g.beginPath(); g.moveTo(-sw / 2, 0); g.lineTo(sw / 2, 0); g.lineTo(sw / 2, len); g.lineTo(-sw / 2, len); g.closePath(); };
      shape(g, paper, '#FFFBF0', LW.frame, '#F1E9DA', () => rectP(g, sw / 2 - 60, 0, 60, len));
      clipDo(g, paper, () => {
        ycText(g, title, 0, 90, 64, 1000, '#7A1F27'); line(g, -200, 140, 200, 140, 4, '#C9A050');
        const np = o.paragraphs || 10, r = rng(77);
        for (let p = 0; p < np; p++) {
          const py = 200 + p * 240; if (py > len) break;
          ycText(g, (p + 1) + '.', -sw / 2 + 44, py + 18, 52, 1000, '#B9473F', 'left');
          for (let l = 0; l < 4; l++) { const lw2 = (sw - 200) * (l === 3 ? 0.45 + r() * 0.2 : 0.8 + r() * 0.2); rrP(g, -sw / 2 + 130, py + l * 46, lw2, 16, 8); g.fillStyle = '#C9C2B5'; g.fill(); }
        }
      });
      // the roll at the bottom, the roller at the top
      shape(g, () => rrP(g, -sw / 2 - 18, len - 30, sw + 36, 60, 30), '#F6EEDD', LW.frame, '#E3D6BE', () => rectP(g, -sw / 2 - 20, len + 6, sw + 40, 30));
      g.beginPath(); g.ellipse(-sw / 2 - 2, len, 12, 26, 0, 0, TAU); paint(g, '#E3D6BE', LW.detail);
      shape(g, () => rrP(g, -sw / 2 - 50, -22, sw + 100, 44, 22), '#B07446', LW.frame, '#965E35', () => rectP(g, -sw / 2 - 50, 6, sw + 100, 20));
      for (const sx of [-1, 1]) { ellP(g, sx * (sw / 2 + 62), 0, 26, 26); paint(g, '#F4BF54', LW.small); }
      g.restore();
    }
    if (cr > 0.3) {   // the paper ball
      const k = easeOutBack(clamp((cr - 0.3) / 0.5)), R = 150 * k, r = rng(91);
      if (R > 1) {
        g.save(); g.translate(0, 300); g.rotate(cr * 1.5);
        g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, rr = R * (0.86 + r() * 0.22); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); paint(g, '#FFFBF0', LW.frame);
        g.strokeStyle = rgba(INK, 0.55); g.lineWidth = 3; for (let i = 0; i < 9; i++) { const a = r() * TAU, b = a + 1 + r() * 2; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.15, Math.sin(a) * R * 0.15); g.lineTo(Math.cos(a) * R * 0.75, Math.sin(a) * R * 0.75); g.lineTo(Math.cos(b) * R * 0.55, Math.sin(b) * R * 0.55); g.stroke(); }
        g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; } g.restore();
      }
    }
    return cardDone(g, st, sw + 140, len + 60);
  };
  // invitation: o.over ('YOU ARE INVITED'), o.title ('INVITATION'), o.sub ('TO NEGOTIATE'); a wax seal with a little chair
  SETS.invitation = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const over = o.over == null ? 'YOU ARE INVITED' : String(o.over), title = o.title == null ? 'INVITATION' : String(o.title), sub = o.sub == null ? 'TO NEGOTIATE' : String(o.sub);
    const w = Math.max(960, ycMeasure(g, title, 96, 1000) + 200, ycMeasure(g, sub, 68, 1000) + 200, ycMeasure(g, over, 60, 900) + 220), h = 620;
    const st = cardIn(g, o, 960, 540, 60, 96); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    paperCard(g, x0, y0, w, h, { fill: '#FFF8EC', sh: '#F3E8D2', r: 20 });
    rectP(g, x0 + 26, y0 + 26, w - 52, h - 52); paint(g, null, 6, '#D9A640'); rectP(g, x0 + 42, y0 + 42, w - 84, h - 84); paint(g, null, 2.5, '#D9A640');
    for (const [cx, cy] of [[x0 + 42, y0 + 42], [x0 + w - 42, y0 + 42], [x0 + 42, y0 + h - 42], [x0 + w - 42, y0 + h - 42]]) { g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); rectP(g, -12, -12, 24, 24); paint(g, '#F4BF54', 2.5); g.restore(); }
    spaced(g, 4); ycText(g, over, 0, y0 + 110, 60, 900, '#B86E10'); spaced(g, 0);
    ycText(g, title, 0, y0 + 222, 96, 1000, '#7A1F27');
    ycText(g, sub, 0, y0 + 322, 68, 1000, INK);
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 60, y0 + 386); g.bezierCurveTo(sx * 160, y0 + 360, sx * 220, y0 + 410, sx * 320, y0 + 386); g.lineWidth = 4; g.strokeStyle = '#D9A640'; g.stroke(); }
    const zx = 0, zy = y0 + h - 120; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = 64 + (i % 2 ? -6 : 4) + Math.sin(i * 1.7) * 4; g.lineTo(zx + Math.cos(a) * r, zy + Math.sin(a) * r); } g.closePath(); paint(g, '#C0392B', LW.small);
    ellP(g, zx, zy, 44, 44); paint(g, '#D9534A', LW.detail);
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 28; g.lineTo(zx + Math.cos(a) * r, zy + 2 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#9E2A22'; g.fill();
    return cardDone(g, st, w, h);
  };
  // volume meter: o.level 0..1 (bars lit, with a jitter from o.time), o.label ('VOLUME'); at the top a red MAX blinks
  SETS.volumeMeter = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 1040, h = 560, label = o.label == null ? 'VOLUME' : String(o.label);
    const st = cardIn(g, o, 960, 540, 64, 72); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, lv = clamp(o.level == null ? 0.5 : o.level), time = o.time || 0;
    paperCard(g, x0, y0, w, h, { band: '#2F4F5E', bandH: 130 });
    spaced(g, 6); ycText(g, label, 0, y0 + 66, 72, 1000, '#FFF8EC'); spaced(g, 0);
    speakerIcon(g, x0 + 140, y0 + 340, 1.3, 1 + Math.round(lv * 2), '#3A8594');
    const nb = 10, bx0 = x0 + 290, bx1 = x0 + w - 70, bwid = (bx1 - bx0) / nb - 16, base = y0 + h - 70, litN = lv * nb + (lv > 0.05 ? Math.sin(time * 19) * 0.5 + Math.sin(time * 7) * 0.4 : 0);
    for (let i = 0; i < nb; i++) {
      const bh = 70 + i * 28, bx = bx0 + i * (bwid + 16), on = i < litN, col = i < 5 ? C.bubGreen : i < 8 ? '#F4BF54' : '#E5534B';
      rrP(g, bx, base - bh, bwid, bh, 10); paint(g, on ? col : '#E3E0DA', LW.small);
    }
    if (lv > 0.95 && Math.sin(time * TAU * 2.5) > -0.2) { const mw = ycMeasure(g, 'MAX', 64, 1000) + 40; rrP(g, x0 + w - 70 - mw, y0 + 150, mw, 84, 18); paint(g, '#E5534B', LW.small); ycText(g, 'MAX', x0 + w - 70 - mw / 2, y0 + 194, 64, 1000, '#FFFFFF'); }
    return cardDone(g, st, w, h);
  };
  // loading: a spinner that is stuck (it creeps two dots, then snaps back), o.label ('OLD YOU', 100 px), o.title ('LOADING...'),
  // o.progress (the bar, default 0.99), o.time
  SETS.loading = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const label = o.label == null ? 'OLD YOU' : String(o.label), title = o.title == null ? 'LOADING...' : String(o.title), LF = 100;
    const w = Math.max(980, ycMeasure(g, label, LF, 1000) + 440), h = 480;
    const st = cardIn(g, o, 960, 540, 52, 64); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, time = o.time || 0, p = o.progress == null ? 0.99 : clamp(o.progress);
    paperCard(g, x0, y0, w, h, { band: '#2F4F5E', bandH: 104, fill: '#FFFFFF', sh: '#EEF2F4' });
    ycText(g, title, 0, y0 + 54, 56, 900, '#FFFFFF');
    const sx = x0 + 190, sy = y0 + 250, step = TAU / 12, a = o.stuck === false ? time * TAU * 0.9 : ((time * 1.4) % 1) * step * 2;
    g.save(); g.translate(sx, sy); g.rotate(a); for (let i = 0; i < 12; i++) { const b = i * step; ellP(g, Math.cos(b) * 72, Math.sin(b) * 72, 13, 13); g.fillStyle = rgba('#2F7280', 0.18 + 0.82 * i / 11); g.fill(); } g.restore();
    ycText(g, label, x0 + 330, y0 + 252, LF, 1000, INK, 'left');
    const by = y0 + h - 100; rrP(g, x0 + 330, by - 18, w - 330 - 190, 36, 18); paint(g, '#E3E8EE', LW.detail);
    rrP(g, x0 + 330, by - 18, Math.max(36, (w - 330 - 190) * p), 36, 18); paint(g, X.teal, LW.detail);
    ycText(g, Math.floor(p * 100) + '%', x0 + w - 60, by, 52, 900, '#5A6670', 'right');
    return cardDone(g, st, w, h);
  };
  // request counter: o.n (the number; a fraction rolls to the next), o.title ('REQUEST'), digits on a dark display
  SETS.counter = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const title = o.title == null ? 'REQUEST' : String(o.title), n = o.n == null ? 17 : o.n, DF = 210;
    const base = Math.floor(n), frac = n - base, txt = (k) => '#' + k, dw = Math.max(ycMeasure(g, txt(base + 1), DF, 1000), ycMeasure(g, txt(base), DF, 1000));
    const w = Math.max(820, dw + 220, ycMeasure(g, title, 80, 1000) + 160), h = 560;
    const st = cardIn(g, o, 960, 520, 80, 80); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    paperCard(g, x0, y0, w, h, { band: X.teal, bandH: 150 });
    spaced(g, 8); ycText(g, title, 0, y0 + 76, 80, 1000, '#FFF8EC'); spaced(g, 0);
    const px0 = x0 + 60, py0 = y0 + 196, pw = w - 120, ph = 300;
    shape(g, () => rrP(g, px0, py0, pw, ph, 24), '#1E2A33', LW.frame, '#18222A', () => rectP(g, px0, py0 + ph - 40, pw, 40));
    clipDo(g, () => rrP(g, px0 + 10, py0 + 10, pw - 20, ph - 20, 18), () => {
      softEll(g, 0, py0 + ph / 2, pw * 0.45, ph * 0.4, 'rgba(255,90,78,0.2)');
      const e = easeOutCubic(clamp(frac / 0.6)), cy = py0 + ph / 2 + 10;
      g.font = font(1000, DF); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FF6B5E';
      g.fillText(txt(base), 0, cy - e * ph); if (frac > 0) g.fillText(txt(base + 1), 0, cy + (1 - e) * ph);
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let yy = py0; yy < py0 + ph; yy += 8) g.fillRect(px0, yy, pw, 3);
      line(g, px0, py0 + ph / 2, px0 + pw, py0 + ph / 2, 3, 'rgba(0,0,0,0.35)');
    });
    return cardDone(g, st, w, h);
  };
  // calendar: tear-off pages flipping from o.from (1) to o.to (14) as o.t runs 0..1; o.label ('2 WEEKS LATER', on a ribbon under it,
  // 72 px; o.labelK pops it, default 1), o.unit ('DAY')
  SETS.calendar = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const label = o.label == null ? '' : String(o.label), lw2 = label ? ycMeasure(g, label, 72, 1000) + 140 : 0;
    const cw = 600, ch = 660, w = Math.max(cw, lw2), h = ch + (label ? 170 : 0);
    const st = cardIn(g, o, 960, 520, 52, label ? 72 : 0); if (!st) return null;
    const from = o.from == null ? 1 : o.from, to = o.to == null ? 14 : o.to, t = o.t == null ? 1 : clamp(o.t), cur = from + (to - from) * t, idx = Math.min(to, Math.floor(cur)), frac = idx >= to ? 0 : cur - idx;
    const x0 = -cw / 2, y0 = -h / 2;
    cardShadow(g, () => rrP(g, x0, y0, cw, ch, 26), 14, 18);
    const page = (num, yTop) => {
      shape(g, () => rrP(g, x0, yTop, cw, ch - (yTop - y0), [0, 0, 26, 26]), '#FFFFFF', LW.frame, '#EEF0F2', () => rectP(g, x0, y0 + ch - 70, cw, 70));
      ycText(g, o.unit == null ? 'DAY' : o.unit, 0, yTop + 70, 52, 1000, '#9AA3AA');
      ycText(g, String(num), 0, yTop + 300, 260, 1000, num === to && t >= 1 ? '#B9473F' : INK);
    };
    page(Math.min(to, idx + (frac > 0 ? 1 : 0)), y0 + 120);
    if (frac > 0) {   // the old page flips up over the binding
      const sy = Math.cos(Math.min(1, frac / 0.7) * Math.PI / 2 * 1.0);
      if (sy > 0.02) { g.save(); g.translate(0, y0 + 120); g.scale(1, sy); g.translate(0, -(y0 + 120)); g.globalAlpha *= clamp(sy * 2); page(idx, y0 + 120); g.restore(); }
    }
    shape(g, () => rrP(g, x0, y0, cw, 132, [26, 26, 0, 0]), '#B9473F', LW.frame, '#A13D36', () => rectP(g, x0, y0 + 100, cw, 32));
    for (const rx of [-170, 0, 170]) { rrP(g, rx - 14, y0 - 30, 28, 70, 14); paint(g, '#C9CED3', LW.small); }
    if (label) {
      const lk = o.labelK == null ? 1 : clamp(o.labelK); if (lk > 0) {
        const e = easeOutBack(lk), ly = y0 + ch + 90;
        g.save(); g.translate(0, ly); g.scale(e, e); g.globalAlpha *= clamp(lk * 3);
        for (const sx of [-1, 1]) shape(g, () => polyP(g, [sx * (lw2 / 2 - 30), -40, sx * (lw2 / 2 + 50), -40, sx * (lw2 / 2 + 20), 0, sx * (lw2 / 2 + 50), 40, sx * (lw2 / 2 - 30), 40]), '#2F7280', LW.small);
        shape(g, () => rectP(g, -lw2 / 2, -56, lw2, 112), X.teal, LW.frame, '#2F7280', () => rectP(g, -lw2 / 2, 30, lw2, 26));
        spaced(g, 4); ycText(g, label, 0, 2, 72, 1000, '#FFFFFF'); spaced(g, 0);
        g.restore();
      }
    }
    return cardDone(g, st, w, h);
  };
  // ladder of nos: o.rungs [{label, who (a cast id: its portrait in the slot), cross 0..1 (the label struck through and greyed, the portrait
  // softly faded: never a mark on a face), tag (a soft pill after the label, e.g. 'LATER'), lit, k}] top to bottom (o.fromBottom: true lists
  // them bottom up; o.hl: the index of the rung to light). Default MUM, BOSS struck through, FRIEND, FREE SAMPLE lit at the bottom. Labels 60 px. Returns the rect and slots [{x, y, r}] (caller
  // coordinates) so the Engine can draw its own faces (o.portraits false: the kit leaves the slots empty).
  SETS.noLadder = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    let rungs = (o.rungs || [{ label: 'MUM', who: 'fb_mum', cross: 1 }, { label: 'BOSS', who: 'boss', cross: 1 }, { label: 'FRIEND', who: 'friend' }, { label: 'FREE SAMPLE', who: 'stranger', lit: 1 }]).map((r, i) => (o.hl != null && o.hl === i) ? Object.assign({}, r, { lit: r.lit == null ? 1 : r.lit }) : r);
    if (o.fromBottom) rungs = rungs.slice().reverse();
    const n = rungs.length, LF = 60, sp = 214, w = Math.max(980, ...rungs.map(r => ycMeasure(g, r.label || '', LF, 1000) + 470)), h = n * sp + 120;
    const M0 = g.getTransform ? g.getTransform() : null;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, LF, 0); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, slots = [];
    for (const sx of [-1, 1]) shape(g, () => rrP(g, sx * (w / 2 - 50) - 24, y0, 48, h, 14), '#B07446', LW.big, '#965E35', () => rectP(g, sx * (w / 2 - 50) + 8, y0, 20, h));
    rungs.forEach((r, i) => {
      const ry = y0 + 120 + i * sp, k = r.k == null ? 1 : clamp(r.k), px = x0 + 200, pr = 82;
      const a = localToCaller(g, M0, px, ry - 6); slots.push({ x: a.x, y: a.y, r: pr * a.k });
      if (k <= 0) return;
      g.save(); g.globalAlpha *= clamp(k * 3); g.translate(0, (1 - easeOutBack(k)) * 30);
      if (r.lit) softEll(g, 0, ry, w * 0.55, 120, 'rgba(255,214,110,' + (0.7 * clamp(r.lit)).toFixed(3) + ')');
      shape(g, () => rrP(g, x0 + 30, ry - 36, w - 60, 72, 14), r.lit ? '#F4D58E' : '#E2B479', LW.big, r.lit ? '#E3BC6A' : '#C99A5E', () => rectP(g, x0 + 30, ry + 14, w - 60, 22));
      const cr = clamp(r.cross || 0), lw3 = ycMeasure(g, r.label || '', LF, 1000);
      ellP(g, px, ry - 6, pr, pr); paint(g, '#FFF8EC', LW.frame);
      if (r.who && o.portraits !== false) { g.save(); g.globalAlpha *= 1 - 0.4 * cr; portrait(g, r.who, px, ry - 6, pr - 4, { fig: r.fig }); g.restore(); }
      if (cr > 0) { ellP(g, px, ry - 6, pr - 2, pr - 2); g.fillStyle = 'rgba(236,232,226,' + (0.35 * cr).toFixed(3) + ')'; g.fill(); }
      ellP(g, px, ry - 6, pr, pr); paint(g, null, LW.frame);
      ycText(g, r.label || '', x0 + 320, ry + 2, LF, 1000, mix('#1c1c1c', '#6E6660', cr), 'left');
      if (cr > 0) strikeLine(g, x0 + 312, x0 + 328 + lw3, ry + 2, cr);
      if (r.tag) { const tg = String(r.tag), tw4 = ycMeasure(g, tg, 52, 1000) + 44, tx4 = Math.min(x0 + w - 70 - tw4, x0 + 360 + lw3); rrP(g, tx4, ry - 34, tw4, 68, 34); paint(g, '#F4EFE6', LW.small); ycText(g, tg, tx4 + tw4 / 2, ry + 2, 52, 1000, '#6E6660'); }
      g.restore();
    });
    if (o.fromBottom) slots.reverse();   // slots[i] matches o.rungs[i]
    return cardDone(g, st, w, h, { slots });
  };
  // boundary line: one line drawn on the ground, centred on (x, y), left to right as o.t runs 0..1; o.w (length, 1000), o.color
  // ('#FFF8EC'), o.thick (22); a stick of chalk draws it. Returns {x0, x1, y}.
  SETS.boundaryLine = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const t = o.t == null ? 1 : clamp(o.t), L = o.w || 1000, th = o.thick || 22, col = o.color || '#FFF8EC', sc = o.scale || 1, cx = o.x == null ? 960 : o.x, cy = o.y == null ? 900 : o.y;
    if (t > 0) {
      g.save(); g.translate(cx, cy); g.scale(sc, sc); g.lineJoin = 'round'; g.lineCap = 'round';
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(-L / 2 + L * u, Math.sin(u * 9) * 3 + Math.sin(u * 23) * 1.5); }
      partialLine(g, pts, t); g.save(); g.translate(0, 7); g.lineWidth = th + 6; g.strokeStyle = 'rgba(40,20,10,0.18)'; g.stroke(); g.restore();
      partialLine(g, pts, t); g.lineWidth = th + 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = th; g.strokeStyle = col; g.stroke();
      if (t < 1) {
        const ex = -L / 2 + L * t, ey = Math.sin(t * 9) * 3 + Math.sin(t * 23) * 1.5;
        g.save(); g.translate(ex, ey - 6); g.rotate(-0.9); shape(g, () => rrP(g, -12, -70, 24, 80, 8), '#FFFFFF', LW.small, '#E6E6E6', () => rectP(g, 2, -74, 12, 90)); g.restore();
        g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 6; i++) { ellP(g, ex - 10 - i * 14, ey - 14 - (i % 3) * 10, 3, 3); g.fill(); }
      }
      g.restore();
    }
    return { x0: cx - L / 2 * sc, x1: cx + L / 2 * sc, y: cy };
  };
  // comment jar: comment cards drop into a glass jar: o.n (cards in, a float: the next one falls), o.label (on the jar, "YOU'VE\nCHANGED",
  // 56 px), o.comment (a sample comment card beside it, 52 px, o.name the commenter), o.time
  SETS.commentJar = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const n = o.n == null ? 6 : Math.max(0, o.n), label = o.label == null ? "YOU'VE\nCHANGED" : String(o.label), JW = 460, JH = 560;
    g.save(); g.font = font(800, 52); const cl = o.comment ? wrap(g, String(o.comment), 560) : []; g.restore();
    const cmW = o.comment ? 680 : 0, w = JW + 80 + (cmW ? cmW + 60 : 0), h = JH + 260;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 560, 52, 56); if (!st) return null;
    const jx = cmW ? w / 2 - 40 - JW / 2 : 0, jy = 90, top = jy - JH / 2, bot = jy + JH / 2;
    const jar = () => { g.beginPath(); g.moveTo(jx - JW / 2 + 40, top + 40); g.quadraticCurveTo(jx - JW / 2, top + 60, jx - JW / 2, top + 140); g.lineTo(jx - JW / 2, bot - 50); g.quadraticCurveTo(jx - JW / 2, bot, jx - JW / 2 + 50, bot); g.lineTo(jx + JW / 2 - 50, bot); g.quadraticCurveTo(jx + JW / 2, bot, jx + JW / 2, bot - 50); g.lineTo(jx + JW / 2, top + 140); g.quadraticCurveTo(jx + JW / 2, top + 60, jx + JW / 2 - 40, top + 40); g.closePath(); };
    floorShadow(g, jx, bot + 8, JW * 0.55, 18, 'rgba(70,32,16,0.25)', 6);
    jar(); g.fillStyle = 'rgba(214,236,242,0.55)'; g.fill();
    const card = (cx, cy, rot, i) => { g.save(); g.translate(cx, cy); g.rotate(rot); const c = ['#FFFFFF', '#FFF1C2', '#E3F2F1', '#FDE3E1'][i % 4]; rrP(g, -66, -40, 132, 80, 14); paint(g, c, 3.5); polyP(g, [-40, 38, -52, 58, -22, 38]); paint(g, c, 3.5); rrP(g, -62, -36, 124, 72, 12); paint(g, c, 0); ellP(g, -40, -14, 12, 12); paint(g, nameCol('c' + i), 2.5); rrP(g, -20, -20, 70, 10, 5); g.fillStyle = '#B8B2A8'; g.fill(); rrP(g, -48, 6, 96, 10, 5); g.fill(); g.restore(); };
    const r = rng(123), pos = []; for (let i = 0; i < 40; i++) { const row = Math.floor(i / 3), col = i % 3; pos.push([jx - 130 + col * 130 + (r() - 0.5) * 40, bot - 60 - row * 64 + (r() - 0.5) * 16, (r() - 0.5) * 0.9]); }
    const inJar = Math.floor(n), frac = n - inJar;
    clipDo(g, jar, () => { for (let i = 0; i < Math.min(inJar, pos.length); i++) card(pos[i][0], pos[i][1], pos[i][2], i); });
    if (frac > 0 && inJar < pos.length) {
      const [px, py, pr] = pos[inJar], e = easeInCubic(frac), cy = lerp(top - 520, py, e), cx = lerp(jx + 60, px, e);
      if (cy < top + 40) card(cx, cy, pr + (1 - e) * 1.2, inJar); else clipDo(g, jar, () => card(cx, cy, pr, inJar));
    }
    // glass highlights, outline, the lid ring
    clipDo(g, jar, () => { g.fillStyle = 'rgba(255,255,255,0.35)'; polyP(g, [jx - JW / 2 + 40, top, jx - JW / 2 + 90, top, jx - JW / 2 + 90, bot, jx - JW / 2 + 40, bot]); g.fill(); polyP(g, [jx + JW / 2 - 90, top, jx + JW / 2 - 76, top, jx + JW / 2 - 76, bot, jx + JW / 2 - 90, bot]); g.fill(); });
    jar(); paint(g, null, LW.frame);
    shape(g, () => rrP(g, jx - JW / 2 + 26, top + 10, JW - 52, 40, 14), '#C9CED3', LW.frame, '#A9B0B8', () => rectP(g, jx - JW / 2 + 26, top + 34, JW - 52, 16));
    // the label
    const rows = label.split('\n'), lwid = Math.max(...rows.map(l => ycMeasure(g, l, 56, 1000))) + 60, lh = rows.length * 64 + 40;
    const ly = jy - 90;
    shape(g, () => rrP(g, jx - lwid / 2, ly - lh / 2, lwid, lh, 12), '#FFF8EC', LW.small, '#EFE2CC', () => rectP(g, jx - lwid / 2, ly + lh / 2 - 20, lwid, 20));
    rows.forEach((l, i) => ycText(g, l, jx, ly + (i - (rows.length - 1) / 2) * 64 + 2, 56, 1000, '#B9473F'));
    if (o.comment) {   // a sample comment card beside the jar
      const cx0 = -w / 2, cy0 = -h / 2 + 40, chh = 150 + cl.length * 64;
      cardShadow(g, () => rrP(g, cx0, cy0, cmW, chh, 30), 12, 16);
      shape(g, () => rrP(g, cx0, cy0, cmW, chh, 30), '#FFFFFF', LW.frame, '#F1F1F1', () => rectP(g, cx0, cy0 + chh - 30, cmW, 30));
      letterAvatar(g, cx0 + 70, cy0 + 70, 38, o.name || 'V', '#7BAFE1');
      ycText(g, o.name || 'viewer', cx0 + 128, cy0 + 70, 48, 900, '#5A6670', 'left');
      cl.forEach((l, i) => ycText(g, l, cx0 + 40, cy0 + 160 + i * 64, 52, 800, INK, 'left'));
      heartIcon(g, cx0 + cmW - 60, cy0 + 70, 0.6, C.badgeRed);
    }
    return cardDone(g, st, w, h);
  };

  // ================================================================ I TOLD ONE PERSON: the fourth video's sets and cards
  // The API is listed in the header at the top of this file. Everything here is new or a wrapper that only changes behaviour when a new
  // option is passed; nothing above changed.
  // shared: a soft warm glow (screen) used by several pieces
  function glowAt(g, x, y, rx, ry, col, a) { if (a > 0.002) softEll(g, x, y, rx, ry, rgba(col, a)); }
  // camera-scaled rect from set coordinates
  function xfRect(xf, r) { return { x: r.x * xf.z + xf.ox, y: r.y * xf.z + xf.oy, w: r.w * xf.z, h: r.h * xf.z, r: (r.r || 0) * xf.z }; }

  // ---------------------------------------------------------------- MIRROR (Q02 "you have not even told your mirror")
  // SETS.mirror(g, o): a bathroom seen straight on, as if you stand at the basin: a wide mirror over a vanity, a vessel basin and a tap in
  // front of the glass, a light bar above it, tiles, a towel ring, a shelf. o.light 0..1 (1 default: the bulbs on, a warm wash; lower dims
  // the room to a blue night), o.t (s: a drip falls from the tap now and then), o.drip (false: none).
  // The glass shows the room behind you (a door, a towel hook). The Engine draws the reflection clipped to the glass:
  //   const S = SETS.mirror(g, o); g.save(); S.clipGlass(g); POV.figure(g, 'hero', {x: S.anchors.reflection.x, ...}); g.restore();
  //   SETS.mirrorFront(g, o);   // the counter, basin, tap, cup and soap in front of the glass, and a sheen over the reflection
  // Anchors: glass {x, y (top left), w, h, r} (screen px), reflection (feet of a figure facing you in the glass, s 1: its head sits
  // in the upper glass, its waist behind the basin), basin, tap, light, towel, you (optional: the real you seen from behind, cut by the
  // frame bottom right: draw after mirrorFront), left, center, right. Also S.glass (= anchors.glass) and S.clipGlass(g).
  const MR = { wall: '#F6E1C3', wallSh: '#EAC9A2', tile: '#CFE7E1', tileSh: '#B9D9D2', grout: '#A9CBC4', frame: '#3A8594', frameSh: '#2F7280',
    glass: { x: 584, y: 176, w: 752, h: 506, r: 26 }, counter: 700, vanity: '#F1D3A6', vanitySh: '#DDB98A', top: '#FFF8EE', topSh: '#E9DCC8',
    bowl: '#FFFFFF', bowlSh: '#E3E8EC', chrome: '#C9D3DC', chromeSh: '#A3B0BC', floor: '#E9D2B0', floorAlt: '#DDBF97', towel: '#E37F78', towelSh: '#C9655F' };
  function mirrorGlassPath(g) { const G = MR.glass; rrP(g, G.x, G.y, G.w, G.h, G.r); }
  function mirrorReflectedRoom(g) {
    // the wall behind you, reversed: pale tiles, a door on the right, a hook with a towel, a cooler cast so it reads as glass
    const G = MR.glass;
    g.fillStyle = '#DCEFEB'; g.fillRect(G.x - 4, G.y - 4, G.w + 8, G.h + 8);
    g.strokeStyle = 'rgba(150,190,186,0.55)'; g.lineWidth = 2; g.beginPath();
    for (let y = G.y + 40; y < G.y + G.h; y += 64) { g.moveTo(G.x, y); g.lineTo(G.x + G.w, y); }
    for (let x = G.x + 30; x < G.x + G.w; x += 64) { g.moveTo(x, G.y); g.lineTo(x, G.y + G.h); } g.stroke();
    shape(g, () => rectP(g, G.x + G.w - 230, G.y + 40, 200, G.h), '#D9A877', LW.small, '#C8935F', () => rectP(g, G.x + G.w - 70, G.y + 40, 40, G.h));
    rectP(g, G.x + G.w - 206, G.y + 70, 152, 150); paint(g, null, LW.detail); rectP(g, G.x + G.w - 206, G.y + 250, 152, 200); paint(g, null, LW.detail);
    ellP(g, G.x + G.w - 214, G.y + 300, 9, 9); paint(g, '#F4BF54', LW.detail);
    ellP(g, G.x + 110, G.y + 96, 10, 10); paint(g, '#C9CED3', LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(G.x + 70, G.y + 100); g.lineTo(G.x + 150, G.y + 100); g.lineTo(G.x + 160, G.y + 330); g.quadraticCurveTo(G.x + 110, G.y + 345, G.x + 60, G.y + 330); g.closePath(); }, '#7FC4C9', LW.small, '#6AB0B5', () => rectP(g, G.x + 125, G.y + 90, 50, 260));
    softFill(g, 30, 'rgba(255,255,255,0.35)', () => ellP(g, G.x + G.w * 0.45, G.y + G.h * 0.35, G.w * 0.32, G.h * 0.3));
  }
  function mirrorStatic(g, o) {
    const P = MR, G = P.glass, CT = P.counter;
    rectP(g, 0, 0, W, 1000); paint(g, P.wall, 0);
    // tiles from the light bar down
    rectP(g, 0, 300, W, 700); paint(g, P.tile, 0);
    g.strokeStyle = P.grout; g.lineWidth = 2.5; g.beginPath();
    for (let y = 340; y < 1000; y += 80) { g.moveTo(0, y); g.lineTo(W, y); }
    for (let r = 0, y = 300; y < 1000; y += 80, r++) for (let x = (r % 2) * 60; x < W; x += 120) { g.moveTo(x, y + (y === 300 ? 0 : 40)); g.lineTo(x, Math.min(1000, y + (y === 300 ? 40 : 120))); }
    g.stroke();
    shape(g, () => rectP(g, -10, 288, W + 20, 18), P.tileSh, LW.detail);
    wallBand(g, P.wall, P.wallSh, [0, 0, W, 288], [-20, 80, 600, 10, 1300, 10, W + 20, 80]);
    // the light bar
    shape(g, () => rrP(g, 640, 92, 640, 40, 20), P.chrome, LW.small, P.chromeSh, () => rectP(g, 640, 116, 640, 20));
    for (const bx of [760, 960, 1160]) { ellP(g, bx, 136, 30, 30); paint(g, '#FFF1CF', LW.small); }
    // the mirror: a teal frame with rounded corners, the glass with the room behind you
    rrP(g, G.x - 34 + 14, G.y - 34 + 18, G.w + 68, G.h + 68, G.r + 30); g.fillStyle = 'rgba(70,90,90,0.18)'; g.fill();
    shape(g, () => rrP(g, G.x - 34, G.y - 34, G.w + 68, G.h + 68, G.r + 30), P.frame, LW.big, P.frameSh, () => rectP(g, G.x - 40, G.y + G.h - 10, G.w + 80, 60));
    clipDo(g, () => mirrorGlassPath(g), () => mirrorReflectedRoom(g));
    mirrorGlassPath(g); paint(g, null, LW.small);
    // towel ring on the left, a shelf with a plant and bottles on the right
    ellP(g, 300, 330, 46, 46); g.lineWidth = 9 + 2 * LW.detail; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = P.chrome; g.stroke();
    shape(g, () => rrP(g, 286, 270, 28, 22, 6), P.chrome, LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(244, 360); g.quadraticCurveTo(300, 340, 356, 360); g.lineTo(366, 620); g.quadraticCurveTo(300, 640, 234, 620); g.closePath(); }, P.towel, LW.small, P.towelSh, () => rectP(g, 320, 340, 60, 300));
    for (const y of [580, 600]) line(g, 240, y, 362, y + 2, 4, 'rgba(255,255,255,0.7)');
    shape(g, () => rectP(g, 1500, 420, 300, 22), '#B07446', LW.small, '#965E35', () => rectP(g, 1500, 432, 300, 10));
    plant(g, 1560, 420, 0.5, { kind: 'small' });
    for (const [bx, bw, bh, c] of [[1640, 40, 92, '#7BAFE1'], [1696, 34, 70, '#F4BF54'], [1744, 38, 84, '#E37F78']]) {
      shape(g, () => rrP(g, bx - bw / 2, 420 - bh, bw, bh, 8), c, LW.small, dark(c, 0.86), () => rectP(g, bx + 4, 420 - bh, bw / 2, bh));
      shape(g, () => rectP(g, bx - 8, 420 - bh - 16, 16, 18), '#FFFFFF', LW.detail);
    }
    // the vanity under the counter, the floor
    rectP(g, 0, 1000, W, 80); paint(g, P.floor, 0);
    g.fillStyle = P.floorAlt; for (let x = 0; x < W; x += 160) { rectP(g, x, 1000, 80, 40); g.fill(); rectP(g, x + 80, 1040, 80, 40); g.fill(); }
    line(g, 0, 1000, W, 1000, LW.arch);
    floorShadow(g, 960, 1012, 500, 12, 'rgba(120,80,50,0.3)', 6);
    shape(g, () => rectP(g, 500, CT + 30, 920, 1006 - CT - 30), P.vanity, LW.big, P.vanitySh, () => rectP(g, 1360, CT + 30, 60, 300));
    for (const dx of [530, 970]) { rectP(g, dx, CT + 60, 420, 210); paint(g, null, LW.detail); }
    for (const kx of [920, 1000]) { shape(g, () => rrP(g, kx - 7, CT + 120, 14, 60, 7), P.chrome, LW.detail); }
  }
  // what stands in front of the glass: the counter, the basin, the tap, a cup with toothbrushes, the soap; the sheen goes over the reflection
  function mirrorFrontDraw(g, o) {
    const P = MR, G = P.glass, CT = P.counter;
    clipDo(g, () => mirrorGlassPath(g), () => {
      g.fillStyle = 'rgba(255,255,255,0.16)';
      polyP(g, [G.x + 120, G.y, G.x + 250, G.y, G.x + 60, G.y + G.h, G.x - 70, G.y + G.h]); g.fill();
      polyP(g, [G.x + 300, G.y, G.x + 340, G.y, G.x + 150, G.y + G.h, G.x + 110, G.y + G.h]); g.fill();
      polyP(g, [G.x + G.w - 120, G.y, G.x + G.w - 80, G.y, G.x + G.w - 270, G.y + G.h, G.x + G.w - 310, G.y + G.h]); g.fill();
    });
    // counter top and lip
    shape(g, () => rrP(g, 480, CT - 14, 960, 48, 10), P.top, LW.big, P.topSh, () => rectP(g, 480, CT + 14, 960, 24));
    // the tap: a tall chrome swan neck behind the bowl
    shape(g, () => rrP(g, 944, CT - 150, 32, 150, 10), P.chrome, LW.small, P.chromeSh, () => rectP(g, 962, CT - 160, 20, 170));
    shape(g, () => { g.beginPath(); g.moveTo(944, CT - 140); g.quadraticCurveTo(944, CT - 196, 1000, CT - 196); g.quadraticCurveTo(1050, CT - 196, 1050, CT - 150); g.lineTo(1028, CT - 150); g.quadraticCurveTo(1028, CT - 172, 1000, CT - 172); g.quadraticCurveTo(976, CT - 172, 976, CT - 140); g.closePath(); }, P.chrome, LW.small);
    shape(g, () => rrP(g, 1022, CT - 152, 34, 14, 5), P.chromeSh, LW.detail);
    shape(g, () => rrP(g, 900, CT - 120, 44, 16, 8), P.chrome, LW.detail);
    // the bowl
    shape(g, () => { g.beginPath(); g.moveTo(820, CT - 96); g.lineTo(1100, CT - 96); g.quadraticCurveTo(1098, CT - 6, 1020, CT - 6); g.lineTo(900, CT - 6); g.quadraticCurveTo(822, CT - 6, 820, CT - 96); g.closePath(); }, P.bowl, LW.big, P.bowlSh, () => ellP(g, 1050, CT - 40, 90, 60));
    shape(g, () => { g.beginPath(); g.ellipse(960, CT - 96, 140, 16, 0, 0, TAU); }, '#F3F6F8', LW.small);
    clipDo(g, () => { g.beginPath(); g.ellipse(960, CT - 96, 140, 16, 0, 0, TAU); }, () => { g.beginPath(); g.ellipse(960, CT - 86, 130, 14, 0, 0, TAU); g.fillStyle = '#D6E0E6'; g.fill(); });
    line(g, 846, CT - 70, 862, CT - 26, 5, 'rgba(255,255,255,0.9)');
    // cup with toothbrushes (left) and a soap dish (right)
    for (const [tx, c, a] of [[640, '#7BAFE1', -0.18], [664, '#E37F78', 0.14]]) { g.save(); g.translate(tx, CT - 80); g.rotate(a); shape(g, () => rrP(g, -6, -110, 12, 120, 6), c, LW.detail); shape(g, () => rrP(g, -9, -132, 18, 30, 6), '#FFFFFF', LW.detail); g.restore(); }
    shape(g, () => { g.beginPath(); g.moveTo(612, CT - 96); g.lineTo(692, CT - 96); g.lineTo(684, CT - 8); g.lineTo(620, CT - 8); g.closePath(); }, '#F4BF54', LW.small, '#DCA640', () => rectP(g, 664, CT - 100, 30, 100));
    shape(g, () => rrP(g, 1210, CT - 24, 120, 18, 9), '#FFFFFF', LW.small);
    shape(g, () => rrP(g, 1226, CT - 52, 88, 32, 16), '#9DCFC6', LW.small, '#7FB5AC', () => rectP(g, 1226, CT - 34, 88, 14));
    // a drip now and then
    if (o.drip !== false) {
      const t = o.t || 0, ph = (t / 2.4) % 1;
      if (ph < 0.55) { const r = 4 + 5 * clamp(ph / 0.4); g.beginPath(); g.moveTo(1039, CT - 138); g.quadraticCurveTo(1039 + r, CT - 138 + r * 1.6, 1039, CT - 136 + r * 2.2); g.quadraticCurveTo(1039 - r, CT - 138 + r * 1.6, 1039, CT - 138); paint(g, '#BFE3F2', 2); }
      else { const u = (ph - 0.55) / 0.2; if (u < 1) { const y = CT - 128 + u * 40; ellP(g, 1039, y, 5, 7); paint(g, '#BFE3F2', 2); } }
    }
  }
  const MIRROR_NIGHT = [[0, '#E9E2F2'], [0.4, '#A9A3C9'], [1, '#6E6E9E']];
  function mirrorLight(g, o) {
    const L = o.light == null ? 1 : clamp(o.light);
    if (L > 0) { for (const bx of [760, 960, 1160]) { glowAt(g, bx, 136, 110, 80, '#FFE6A8', 0.55 * L); ellP(g, bx, 136, 30, 30); paint(g, mix('#E8E2D6', '#FFF6D8', L), LW.small); }
      overlay(g, 'screen', () => softEll(g, 960, 260, 760, 380, 'rgba(255,226,170,' + (0.22 * L).toFixed(3) + ')')); }
    if (L < 1) overlay(g, 'multiply', () => { g.globalAlpha = 1 - L; const gr = g.createRadialGradient(960, 200, 80, 960, 400, 1300); MIRROR_NIGHT.forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  }
  function mirrorAnchors() {
    const G = MR.glass;
    return { glass: { x: G.x, y: G.y, w: G.w, h: G.h, r: G.r, s: 1 }, reflection: { x: 960, y: 1080, s: 1 }, basin: { x: 960, y: MR.counter - 96, s: 1 }, tap: { x: 1039, y: MR.counter - 140, s: 1 },
      light: { x: 960, y: 136, s: 1 }, towel: { x: 300, y: 480, s: 1 }, you: { x: 1580, y: 1450, s: 1.25 }, left: { x: 420, y: 1060, s: 1.05 }, center: { x: 960, y: 1060, s: 1.05 }, right: { x: 1500, y: 1060, s: 1.05 } };
  }
  function mirrorResult(xf, o) {
    const R = result(xf, mirrorAnchors(), 1000, 288, { tint: (o.light == null ? 1 : o.light) < 0.5 ? '#B4B0D2' : null });
    const gr = xfRect(xf, MR.glass); Object.assign(R.anchors.glass, { w: gr.w, h: gr.h, r: gr.r }); R.glass = R.anchors.glass;
    R.clipGlass = (g2) => { rrP(g2, gr.x, gr.y, gr.w, gr.h, gr.r); g2.clip(); };
    return R;
  }
  SETS.mirror = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    blit(g, xf, layer('mirror', devRes(g, xf), (lg) => mirrorStatic(lg, o)));
    live(g, xf, (g2) => mirrorLight(g2, o));
    return mirrorResult(xf, o);
  };
  SETS.mirrorFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam);
    const L = o.light == null ? 1 : clamp(o.light);
    live(g, xf, (g2) => {
      if (L >= 1) { mirrorFrontDraw(g2, o); return; }
      // dim only what this layer draws (the multiply is applied on an offscreen copy, source-atop)
      offscreenDo(g2, (sg) => mirrorFrontDraw(sg, o), (sg) => { sg.globalCompositeOperation = 'source-atop'; sg.globalAlpha = (1 - L) * 0.6; sg.fillStyle = '#3E3C6E'; sg.fillRect(0, 0, sg.canvas.width, sg.canvas.height); });
    });
    return mirrorResult(xf, o);
  };
  // draw(sg) on a reused offscreen canvas with g's transform, then post(sg) in device space, then blit it onto g
  let OFF = null;
  function offscreenDo(g, draw, post) {
    const cw = g.canvas ? g.canvas.width : W, ch = g.canvas ? g.canvas.height : H;
    if (!OFF || OFF.width !== cw || OFF.height !== ch) OFF = mkCanvas(cw, ch);
    const sg = OFF.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1; sg.clearRect(0, 0, cw, ch);
    if (g.getTransform) sg.setTransform(g.getTransform()); sg.lineCap = 'round'; sg.lineJoin = 'round';
    draw(sg);
    sg.setTransform(1, 0, 0, 1, 0, 0); if (post) { sg.save(); post(sg); sg.restore(); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(OFF, 0, 0); g.restore();
  }

  // ---------------------------------------------------------------- CHURCH HALL (Q04 "her sister is in a prayer group")
  // SETS.church(g, o): a modest church hall seen from the back: a cream wall with a wood wainscot, a plain wooden cross, two warm banners
  // (a dove, a heart), four arched windows with soft light falling in, two pendant lamps, a low carpeted platform with steps, a lectern,
  // a keyboard and flowers, a red aisle runner, three rows of teal folding chairs either side of the aisle. No text, no denomination marks.
  // o.view 'hall' (default: the whole room) | 'front' (the same room from the third row: the platform big, the front rows in the
  // foreground; o.cam overrides the framing) | 'group' (the reverse shot from the platform: the group faces you in a row in front of
  // empty chairs, the entrance doors behind them; the pastor's wife's back in the left foreground).
  // o.glow 0..1: a warm glow of prayer (round the front, the window light stronger, motes rising with o.t).
  // Anchors ('hall', 'front'): front (the pastor's wife's place on the platform, facing you), lectern, steps, row1, row2, row3 (row1 = the
  // front row, by the platform; each is the first chair left of the aisle, with seats [{x, y, s, seat}] = every chair in the row, left
  // to right: a standing figure's feet at (x, y), or POV seatAt {x, y: seat} with view 'back' to sit), aisle (the runner, near you), left, center, right.
  // SETS.churchFront(g, o): the chair backs ('hall', 'front'), drawn over whoever stands or sits in the rows (figures face away: view 'back').
  //   o.rows: 1 | 2 | 3 or an array (default all); with people in more than one row, draw row by row, far to near: figures of row 1, then
  //   churchFront({rows: 1}), figures of row 2, churchFront({rows: 2}) ...
  // Anchors ('group'): front (the pastor's wife in the left foreground on the platform: draw her with view 'back' AFTER churchFront),
  //   row1 (the group's line, facing you, seats = 5 places in it), row2, row3 (empty rows behind), aisle, door, left, center, right.
  //   churchFront('group') draws the platform's front edge across the bottom (it hides the group's feet); draw the pastor's wife after it.
  const CH = { FY: 640, wall: '#F5DDBB', wallSh: '#E9C79E', wain: '#D9A877', wainSh: '#C8935F', rail: '#B07446', floor: '#C98B5E', floorLine: '#B07A50', floorSh: '#A06A45',
    wood: '#B9824F', woodSh: '#9C6A48', carpet: '#9E4A43', carpetSh: '#86403A', gold: '#F4BF54', goldSh: '#DCA640', chair: '#4E8E92', chairSh: '#3F7A7E', tube: '#8E99A4', tubeSh: '#6F7A86',
    glassA: '#FFF1C4', glassB: '#FCD99A', lead: '#C9A060', bannerA: '#E37F78', bannerASh: '#C9655F', bannerB: '#F4BF54', bannerBSh: '#DCA640' };
  // rows: floor y and scale; chairs at 960 -/+ (250 + 233 k) * s
  const CH_ROWS = [{ y: 800, s: 0.62 }, { y: 905, s: 0.74 }, { y: 1020, s: 0.88 }];
  function chRowSeats(r) { const R = CH_ROWS[r], xs = []; for (let k = 4; k >= 0; k--) xs.push(960 - (250 + 233 * k) * R.s); for (let k = 0; k <= 4; k++) xs.push(960 + (250 + 233 * k) * R.s); return xs.map(x => ({ x, y: R.y, s: R.s, seat: R.y - 224 * R.s })); }
  function archWin(g, x, y, w, h, P, light) {
    const path = () => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };
    const fr = 14;
    g.save(); g.translate(8, 10); path(); g.fillStyle = 'rgba(120,70,30,0.16)'; g.fill(); g.restore();
    shape(g, () => { g.beginPath(); g.moveTo(x - fr, y + h + fr); g.lineTo(x - fr, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + fr, Math.PI, 0); g.lineTo(x + w + fr, y + h + fr); g.closePath(); }, '#FFF4E3', LW.small);
    clipDo(g, path, () => {
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, P.glassA); gr.addColorStop(1, P.glassB); g.fillStyle = gr; g.fillRect(x - 2, y - 2, w + 4, h + 4);
      g.strokeStyle = P.lead; g.lineWidth = 2.5; g.beginPath(); const st = w / 3;
      for (let d = -h; d < w + h; d += st) { g.moveTo(x + d, y); g.lineTo(x + d + h, y + h); g.moveTo(x + d, y + h); g.lineTo(x + d + h, y); } g.stroke();
      softFill(g, 14, 'rgba(255,255,255,0.45)', () => ellP(g, x + w * 0.4, y + h * 0.3, w * 0.3, h * 0.25));
    });
    path(); paint(g, null, LW.small, X.inkSoft);
    line(g, x + w / 2, y, x + w / 2, y + h, 4, X.inkSoft);
    shape(g, () => rectP(g, x - fr - 8, y + h + fr - 2, w + 2 * fr + 16, 18), '#FFF4E3', LW.small, '#EADCC4', () => rectP(g, x - fr - 8, y + h + fr + 8, w + 2 * fr + 16, 8));
  }
  function chBanner(g, x, y, w, h, col, sh, kind) {
    // a hanging banner: rod with finials, a cloth with a swallowtail hem, a gold border and one symbol
    const cloth = () => { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.lineTo(x, y + h - 46); g.lineTo(x - w / 2, y + h); g.closePath(); };
    shape(g, cloth, col, LW.small, sh, () => rectP(g, x + w * 0.22, y, w * 0.3, h));
    g.save(); cloth(); g.clip(); g.beginPath(); g.moveTo(x - w / 2 + 14, y + 10); g.lineTo(x - w / 2 + 14, y + h - 22); g.lineTo(x, y + h - 62); g.lineTo(x + w / 2 - 14, y + h - 22); g.lineTo(x + w / 2 - 14, y + 10); g.lineWidth = 5; g.strokeStyle = CH.gold; g.stroke(); g.restore();
    cloth(); paint(g, null, LW.small);
    const cx = x, cy = y + h * 0.42;
    if (kind === 'dove') {
      g.save(); g.translate(cx, cy); g.scale(w / 170, w / 170);
      shape(g, () => { g.beginPath(); g.moveTo(-52, 6); g.quadraticCurveTo(-20, -6, 6, 4); g.quadraticCurveTo(22, -40, 4, -64); g.quadraticCurveTo(40, -46, 34, 4); g.quadraticCurveTo(52, 2, 62, -10); g.quadraticCurveTo(58, 10, 40, 16); g.quadraticCurveTo(10, 36, -26, 22); g.lineTo(-56, 30); g.lineTo(-44, 14); g.closePath(); }, '#FFFBF0', 3.2);
      ellP(g, 50, -6, 3, 3); paint(g, INK, 0);
      g.beginPath(); g.moveTo(62, -8); g.lineTo(74, -4); g.lineTo(62, -1); paint(g, CH.gold, 2);
      g.beginPath(); g.moveTo(68, -2); g.quadraticCurveTo(80, 10, 72, 22); g.lineWidth = 3; g.strokeStyle = '#87A26A'; g.stroke(); leaf(g, 72, 12, 0.6, 16, 4, '#87A26A', '#6F8C57', 1.6);
      g.restore();
    } else {
      g.save(); g.translate(cx, cy); g.scale(w / 170, w / 170);
      g.strokeStyle = '#FFFBF0'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2; g.moveTo(Math.cos(a) * 52, Math.sin(a) * 52 - 4); g.lineTo(Math.cos(a) * 70, Math.sin(a) * 70 - 4); } g.stroke();
      heartIcon(g, 0, -2, 0.9, CH.bannerA);
      g.restore();
    }
    shape(g, () => rrP(g, x - w / 2 - 22, y - 12, w + 44, 14, 7), CH.rail, LW.detail);
    for (const sx of [-1, 1]) { ellP(g, x + sx * (w / 2 + 26), y - 5, 10, 10); paint(g, CH.gold, LW.detail); }
    line(g, x - w / 2 + 10, y - 12, x, y - 54, 2.4); line(g, x + w / 2 - 10, y - 12, x, y - 54, 2.4);
  }
  function chPendant(g, x, y, P) {
    line(g, x, -10, x, y - 30, 3);
    shape(g, () => { g.beginPath(); g.moveTo(x - 20, y - 34); g.lineTo(x + 20, y - 34); g.lineTo(x + 58, y + 14); g.lineTo(x - 58, y + 14); g.closePath(); }, '#F6E6C8', LW.small, '#E3CBA4', () => rectP(g, x + 10, y - 40, 60, 60));
    ellP(g, x, y + 16, 20, 9); paint(g, '#FFF6D8', LW.detail);
  }
  function chLectern(g, x, fy) {
    const P = CH;
    floorShadow(g, x, fy + 2, 80, 8, 'rgba(90,40,30,0.3)', 4);
    shape(g, () => polyP(g, [x - 56, fy - 190, x + 56, fy - 190, x + 66, fy, x - 66, fy]), P.wood, LW.big, P.woodSh, () => polyP(g, [x + 30, fy - 190, x + 56, fy - 190, x + 66, fy, x + 38, fy]));
    rrP(g, x - 34, fy - 150, 68, 100, 8); paint(g, null, LW.detail);
    shape(g, () => polyP(g, [x - 80, fy - 214, x + 80, fy - 214, x + 90, fy - 186, x - 90, fy - 186]), mix(P.wood, '#FFFFFF', 0.15), LW.big, P.woodSh, () => polyP(g, [x - 90, fy - 192, x + 90, fy - 192, x + 90, fy - 186, x - 90, fy - 186]));
    shape(g, () => polyP(g, [x - 40, fy - 222, x + 34, fy - 226, x + 40, fy - 214, x - 46, fy - 212]), '#FFFBF0', LW.detail);
  }
  function chKeyboard(g, x, fy) {
    for (const sx of [-1, 1]) { line(g, x + sx * 70, fy, x - sx * 50, fy - 110, 6 + 2 * LW.detail); line(g, x + sx * 70, fy, x - sx * 50, fy - 110, 6, '#5A5E66'); }
    shape(g, () => rrP(g, x - 120, fy - 140, 240, 34, 8), '#2E3038', LW.small);
    rectP(g, x - 108, fy - 124, 216, 14); paint(g, '#FFFFFF', LW.detail);
    g.fillStyle = INK; for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) g.fillRect(x - 104 + i * 15.4 + 10, fy - 124, 6, 8);
  }
  function chFlowers(g, x, fy, s) {
    shape(g, () => polyP(g, [x - 30 * s, fy - 80 * s, x + 30 * s, fy - 80 * s, x + 20 * s, fy, x - 20 * s, fy]), '#FFF4E3', LW.small, '#E9DCC8', () => rectP(g, x + 6 * s, fy - 90 * s, 30 * s, 100 * s));
    const r = rng(Math.round(x));
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32, L = (70 + r() * 40) * s; leaf(g, x, fy - 76 * s, a, L, 9 * s, C.leaf, C.leafSh, 2); }
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.36, L = (96 + r() * 30) * s, fx = x + Math.cos(a) * L, fyy = fy - 76 * s + Math.sin(a) * L; for (let p = 0; p < 5; p++) { const b = p / 5 * TAU; ellP(g, fx + Math.cos(b) * 10 * s, fyy + Math.sin(b) * 10 * s, 9 * s, 9 * s); paint(g, i % 2 ? '#FFFBF0' : '#F2A49B', 1.8); } ellP(g, fx, fyy, 6 * s, 6 * s); paint(g, CH.gold, 1.6); }
  }
  function chCross(g, x, y, h) {
    const P = CH, w = h * 0.13, bar = h * 0.62, by = y + h * 0.28;
    g.save(); g.translate(10, 12); rectP(g, x - w / 2, y, w, h); g.fillStyle = 'rgba(120,70,30,0.18)'; g.fill(); rectP(g, x - bar / 2, by, bar, w); g.fill(); g.restore();
    const path = () => { g.beginPath(); g.rect(x - w / 2, y, w, h); g.rect(x - bar / 2, by, bar, w); };
    path(); g.fillStyle = P.wood; g.fill();
    g.save(); path(); g.clip(); g.fillStyle = P.woodSh; g.fillRect(x + w * 0.1, y, w, h); g.fillRect(x - bar / 2, by + w * 0.62, bar, w); g.restore();
    g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, by); g.lineTo(x + bar / 2, by); g.lineTo(x + bar / 2, by + w); g.lineTo(x + w / 2, by + w); g.lineTo(x + w / 2, y + h); g.lineTo(x - w / 2, y + h); g.lineTo(x - w / 2, by + w); g.lineTo(x - bar / 2, by + w); g.lineTo(x - bar / 2, by); g.lineTo(x - w / 2, by); g.closePath(); paint(g, null, LW.big);
  }
  // a teal folding chair seen from behind (back rest toward you) or from the front; (x, fy) = the floor under its middle, s = figure scale
  function foldChair(g, x, fy, s, front) {
    const P = CH, bw = 170 * s, seatY = fy - 224 * s, top = fy - 372 * s, t = Math.max(3, 10 * s);
    const tube = (x1, y1, x2, y2) => { line(g, x1, y1, x2, y2, t + 2 * LW.detail); line(g, x1, y1, x2, y2, t, P.tube); };
    if (!front) {
      tube(x - bw * 0.36, top + 30 * s, x - bw * 0.44, fy); tube(x + bw * 0.36, top + 30 * s, x + bw * 0.44, fy);
      tube(x - bw * 0.3, seatY + 10 * s, x - bw * 0.2, fy - 4 * s); tube(x + bw * 0.3, seatY + 10 * s, x + bw * 0.2, fy - 4 * s);
      tube(x - bw * 0.42, fy - 70 * s, x + bw * 0.42, fy - 70 * s);
      shape(g, () => rrP(g, x - bw * 0.44, seatY - 14 * s, bw * 0.88, 26 * s, 8 * s), P.chair, LW.small, P.chairSh, () => rectP(g, x - bw, seatY, bw * 2, 20 * s));
      shape(g, () => rrP(g, x - bw / 2, top, bw, 100 * s, [30 * s, 30 * s, 14 * s, 14 * s]), P.chair, LW.small, P.chairSh, () => rectP(g, x - bw / 2, top + 70 * s, bw, 34 * s));
      rrP(g, x - bw * 0.22, top + 22 * s, bw * 0.44, 15 * s, 7 * s); paint(g, P.chairSh, LW.detail);
    } else {
      tube(x - bw * 0.36, top + 30 * s, x - bw * 0.36, seatY); tube(x + bw * 0.36, top + 30 * s, x + bw * 0.36, seatY);
      shape(g, () => rrP(g, x - bw / 2, top, bw, 100 * s, [30 * s, 30 * s, 14 * s, 14 * s]), P.chair, LW.small, P.chairSh, () => rectP(g, x - bw / 2, top + 70 * s, bw, 34 * s));
      tube(x - bw * 0.4, seatY, x - bw * 0.46, fy); tube(x + bw * 0.4, seatY, x + bw * 0.46, fy);
      tube(x - bw * 0.42, fy - 70 * s, x + bw * 0.42, fy - 70 * s);
      shape(g, () => polyP(g, [x - bw * 0.42, seatY - 30 * s, x + bw * 0.42, seatY - 30 * s, x + bw * 0.5, seatY + 6 * s, x - bw * 0.5, seatY + 6 * s]), mix(P.chair, '#FFFFFF', 0.12), LW.small);
      shape(g, () => rrP(g, x - bw * 0.5, seatY + 2 * s, bw, 22 * s, 6 * s), P.chair, LW.small, P.chairSh, () => rectP(g, x - bw, seatY + 14 * s, bw * 2, 14 * s));
    }
  }
  function chFloor(g, y0) {
    const P = CH;
    rectP(g, 0, y0, W, H - y0); paint(g, P.floor, 0);
    g.strokeStyle = P.floorLine; g.lineWidth = 2.5; g.beginPath();
    let y = y0, h = 18; while (y < H) { y += h; h *= 1.25; g.moveTo(0, y); g.lineTo(W, y); }
    for (let k = -14; k <= 14; k++) { const xb = 960 + k * 150; g.moveTo(960 + (xb - 960) * 0.42, y0); g.lineTo(960 + (xb - 960) * 1.9, H + 10); }
    g.stroke();
    line(g, 0, y0, W, y0, LW.arch);
  }
  function chHallStatic(g, o) {
    const P = CH, FY = P.FY;
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    shape(g, () => rectP(g, -10, -10, W + 20, 52), '#E9C9A0', LW.small, '#DDB98A', () => rectP(g, -10, 28, W + 20, 14));
    wallBand(g, P.wall, P.wallSh, [0, 42, W, 420], [-20, 150, 600, 70, 1300, 70, W + 20, 150]);
    // wainscot and rail
    rectP(g, 0, 478, W, FY - 478); paint(g, P.wain, 0);
    g.strokeStyle = rgba(INK, 0.35); g.lineWidth = LW.detail; g.beginPath(); for (let x = 60; x < W; x += 120) { g.rect(x, 500, 96, FY - 524); } g.stroke();
    shape(g, () => rectP(g, -10, 462, W + 20, 18), P.rail, LW.small, dark(P.rail, 0.86), () => rectP(g, -10, 472, W + 20, 8));
    // windows, banners, the cross with a soft glow behind it, pendant lamps
    for (const wx of [170, 410, 1360, 1600]) archWin(g, wx, 140, 150, 270, P);
    softFill(g, 40, 'rgba(255,236,190,0.6)', () => ellP(g, 960, 230, 190, 170), 'screen');
    chCross(g, 960, 82, 300);
    chBanner(g, 700, 118, 150, 300, P.bannerA, P.bannerASh, 'dove');
    chBanner(g, 1220, 118, 150, 300, P.bannerB, P.bannerBSh, 'heart');
    chPendant(g, 560, 70, P); chPendant(g, 1360, 70, P);
    // floor, the platform (carpeted top, wooden face, two steps), the aisle runner
    chFloor(g, FY);
    floorShadow(g, 960, 700, 520, 16, P.floorSh, 6);
    shape(g, () => polyP(g, [520, 570, 1400, 570, 1446, 616, 474, 616]), P.carpet, LW.small, P.carpetSh, () => polyP(g, [474, 606, 1446, 606, 1446, 616, 474, 616]));
    shape(g, () => rectP(g, 474, 616, 972, 74), P.wood, LW.big, P.woodSh, () => rectP(g, 474, 676, 972, 14));
    g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 2; g.beginPath(); for (let x = 594; x < 1440; x += 120) { g.moveTo(x, 618); g.lineTo(x, 688); } g.stroke();
    for (const [top, x0, x1] of [[690, 846, 1074], [716, 830, 1090]]) {
      shape(g, () => polyP(g, [x0 + 6, top, x1 - 6, top, x1, top + 10, x0, top + 10]), P.carpet, LW.small);
      shape(g, () => rectP(g, x0, top + 10, x1 - x0, 16), P.wood, LW.small, P.woodSh, () => rectP(g, x0, top + 20, x1 - x0, 6));
    }
    shape(g, () => polyP(g, [900, 742, 1020, 742, 1150, H + 10, 770, H + 10]), P.carpet, LW.small, P.carpetSh, () => polyP(g, [990, 742, 1020, 742, 1150, H + 10, 1060, H + 10]));
    for (const sx of [-1, 1]) line(g, 960 + sx * 52, 744, 960 + sx * 168, H + 10, 4, P.gold);
    // on the platform: a keyboard, the lectern, flowers; plants on the floor either side
    chKeyboard(g, 640, 598);
    chFlowers(g, 1330, 600, 0.85); chFlowers(g, 590, 606, 0.7);
    chLectern(g, 1130, 604);
    plant(g, 400, 690, 0.66, { pot: P.gold, potSh: P.goldSh }); plant(g, 1520, 690, 0.66, { pot: P.gold, potSh: P.goldSh });
    // soft light from the windows across the floor
    softFill(g, 26, 'rgba(255,240,200,0.28)', () => { g.beginPath(); for (const [wx, dx] of [[170, 260], [410, 230], [1360, -230], [1600, -260]]) { g.moveTo(wx + 10, 420); g.lineTo(wx + 140, 420); g.lineTo(wx + 140 + dx * 1.6, 900); g.lineTo(wx + 10 + dx * 1.6, 900); g.closePath(); } }, 'screen');
    // the chairs' floor shadows (the chairs themselves are the front layer)
    for (let r = 0; r < 3; r++) for (const c of chRowSeats(r)) softEll(g, c.x, c.y + 2, 92 * c.s, 15 * c.s, rgba(P.floorSh, 0.85));
  }
  function chGroupStatic(g, o) {
    // the reverse shot: the hall's entrance wall, double doors, two windows, a noticeboard and a clock; empty chairs facing you
    const P = CH, FY = 600;
    rectP(g, 0, 0, W, FY); paint(g, P.wall, 0);
    shape(g, () => rectP(g, -10, -10, W + 20, 52), '#E9C9A0', LW.small, '#DDB98A', () => rectP(g, -10, 28, W + 20, 14));
    wallBand(g, P.wall, P.wallSh, [0, 42, W, 400], [-20, 140, 600, 60, 1300, 60, W + 20, 140]);
    rectP(g, 0, 440, W, FY - 440); paint(g, P.wain, 0);
    g.strokeStyle = rgba(INK, 0.35); g.lineWidth = LW.detail; g.beginPath(); for (let x = 60; x < W; x += 120) g.rect(x, 462, 96, FY - 486); g.stroke();
    shape(g, () => rectP(g, -10, 424, W + 20, 18), P.rail, LW.small, dark(P.rail, 0.86), () => rectP(g, -10, 434, W + 20, 8));
    for (const wx of [220, 1550]) archWin(g, wx, 120, 150, 250, P);
    // the doors
    shape(g, () => rectP(g, 780, 150, 360, FY - 150 + 2), P.rail, LW.big, dark(P.rail, 0.86), () => rectP(g, 780, 150, 360, 16));
    for (const dx of [800, 962]) { shape(g, () => rectP(g, dx, 170, 158, FY - 170 + 2), P.wood, LW.small, P.woodSh, () => rectP(g, dx + 130, 170, 28, FY - 168)); rrP(g, dx + 34, 210, 90, 120, 45); paint(g, '#FFF1C4', LW.detail); rectP(g, dx + 24, 370, 110, 180); paint(g, null, LW.detail); }
    for (const kx of [940, 980]) { shape(g, () => rrP(g, kx - 6, 380, 12, 70, 6), P.gold, LW.detail); }
    // a noticeboard with pinned notes (no text) and a clock
    shape(g, () => rectP(g, 470, 200, 220, 160), X.corkFrame, LW.small); rectP(g, 484, 214, 192, 132); paint(g, X.cork, LW.detail);
    for (const [nx, ny, nw, nh, c] of [[500, 226, 60, 70, X.note], [574, 232, 50, 50, X.noteYellow], [636, 224, 30, 40, X.noteBlue], [520, 302, 70, 34, X.noteBlue], [604, 290, 60, 46, X.note]]) { rectP(g, nx, ny, nw, nh); paint(g, c, 2); ellP(g, nx + nw / 2, ny + 6, 4, 4); paint(g, X.pin, 1.2); }
    clockFaceRim(g, 1320, 250, 56, P.rail, mix(P.wall, P.wallSh, 0.8));
    chFloor(g, FY);
    shape(g, () => polyP(g, [890, FY + 2, 1030, FY + 2, 1200, H + 10, 720, H + 10]), P.carpet, LW.small, P.carpetSh, () => polyP(g, [1000, FY + 2, 1030, FY + 2, 1200, H + 10, 1100, H + 10]));
    for (const sx of [-1, 1]) line(g, 960 + sx * 60, FY + 4, 960 + sx * 210, H + 10, 4, P.gold);
    for (const [wx, dx] of [[220, 200], [1550, -200]]) softFill(g, 26, 'rgba(255,240,200,0.26)', () => polyP(g, [wx + 10, 380, wx + 140, 380, wx + 140 + dx * 1.6, 860, wx + 10 + dx * 1.6, 860]), 'screen');
    // empty rows facing you (far), then the group's own chairs right behind where they stand
    for (const [fy, s] of [[660, 0.5], [730, 0.6]]) for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) { const x = 960 + sx * (260 + 230 * k) * s; softEll(g, x, fy + 2, 92 * s, 14 * s, rgba(P.floorSh, 0.85)); foldChair(g, x, fy, s, true); }
    for (const c of chGroupSpots()) { const x = c.x, fy = c.y - 70, s = c.s * 0.9; softEll(g, x, fy + 2, 92 * s, 14 * s, rgba(P.floorSh, 0.85)); foldChair(g, x, fy, s, true); }
  }
  function chGroupSpots() { return [520, 740, 960, 1180, 1400].map(x => ({ x, y: 1000, s: 0.8, seat: 1000 - 224 * 0.8 })); }
  function chGroupFront(g) {
    // the platform's front edge along the bottom (you stand on it), a flower trough
    const P = CH;
    shape(g, () => polyP(g, [-20, 968, W + 20, 968, W + 20, H + 20, -20, H + 20]), P.carpet, LW.big, P.carpetSh, () => polyP(g, [-20, 1040, W + 20, 1040, W + 20, H + 20, -20, H + 20]));
    shape(g, () => rectP(g, -20, 952, W + 40, 22), P.wood, LW.big, P.woodSh, () => rectP(g, -20, 964, W + 40, 10));
    chFlowers(g, 1700, 960, 1.0);
  }
  function chAnchors(view) {
    if (view === 'group') {
      const sp = chGroupSpots(), m = sp[2];
      return { front: { x: 330, y: 1300, s: 1.1 }, row1: Object.assign({}, sp[0], { seats: sp }), row2: { x: 960 - 260 * 0.6, y: 730, s: 0.6, seats: [] }, row3: { x: 960 - 260 * 0.5, y: 660, s: 0.5, seats: [] },
        aisle: { x: 960, y: 760, s: 0.62 }, door: { x: 960, y: 600, s: 0.5 }, left: { x: sp[1].x, y: m.y, s: m.s }, center: { x: m.x, y: m.y, s: m.s }, right: { x: sp[3].x, y: m.y, s: m.s } };
    }
    const rows = [0, 1, 2].map(r => chRowSeats(r));
    const A = { front: { x: 830, y: 604, s: 0.5 }, lectern: { x: 1130, y: 604, s: 0.5 }, steps: { x: 960, y: 742, s: 0.58 }, aisle: { x: 960, y: 990, s: 0.86 },
      left: { x: rows[2][3].x, y: rows[2][3].y, s: rows[2][3].s }, center: { x: 960, y: 990, s: 0.86 }, right: { x: rows[2][6].x, y: rows[2][6].y, s: rows[2][6].s } };
    rows.forEach((seats, r) => { A['row' + (r + 1)] = Object.assign({}, seats[4], { seats }); });
    return A;
  }
  function chXf(o) { return camXf(o.cam || (o.view === 'front' ? { zoom: 1.45, x: 960, y: 470 } : null)); }
  function chResult(xf, o) {
    const view = o.view === 'group' ? 'group' : 'hall', R = result(xf, chAnchors(view), view === 'group' ? 1000 : 990, view === 'group' ? 600 : CH.FY);
    for (const k of ['row1', 'row2', 'row3']) { const a = R.anchors[k]; if (a && a.seats) a.seats = a.seats.map(c => ({ x: c.x * xf.z + xf.ox, y: c.y * xf.z + xf.oy, s: c.s * xf.z, seat: c.seat * xf.z + xf.oy })); }
    return R;
  }
  SETS.church = function (g, o) {
    o = o || {}; const xf = chXf(o), group = o.view === 'group';
    blit(g, xf, layer('church|' + (group ? 'group' : 'hall'), devRes(g, xf), (lg) => group ? chGroupStatic(lg, o) : chHallStatic(lg, o)));
    const gl = clamp(o.glow || 0);
    if (gl > 0) live(g, xf, (g2) => overlay(g2, 'screen', () => {
      const t = o.t || 0;
      if (group) softEll(g2, 960, 640, 900, 420, 'rgba(255,214,140,' + (0.32 * gl).toFixed(3) + ')');
      else { softEll(g2, 960, 300, 520, 360, 'rgba(255,220,150,' + (0.45 * gl).toFixed(3) + ')'); softEll(g2, 960, 760, 900, 260, 'rgba(255,214,140,' + (0.25 * gl).toFixed(3) + ')');
        for (const wx of [170, 410, 1360, 1600]) softEll(g2, wx + 75, 280, 120, 170, 'rgba(255,240,200,' + (0.4 * gl).toFixed(3) + ')'); }
      const r = rng(41); g2.fillStyle = 'rgba(255,236,170,' + (0.8 * gl).toFixed(3) + ')';
      for (let i = 0; i < 26; i++) { const bx = 300 + r() * 1320, sp = 0.05 + r() * 0.08, ph = (r() + t * sp) % 1, y = 900 - ph * 700, a = Math.sin(ph * Math.PI); ellP(g2, bx + Math.sin(t * 1.3 + i) * 12, y, 3 + 3 * a, 3 + 3 * a); g2.fill(); }
    }));
    return chResult(xf, o);
  };
  SETS.churchFront = function (g, o) {
    o = o || {}; const xf = chXf(o);
    if (o.view === 'group') { blit(g, xf, layer('churchFront|group', devRes(g, xf), (lg) => chGroupFront(lg)), null, { x: 0, y: 800, w: W, h: 280 }); return chResult(xf, o); }
    const rows = o.rows == null ? [1, 2, 3] : [].concat(o.rows), key = rows.slice().sort().join('');
    blit(g, xf, layer('churchFront|' + key, devRes(g, xf), (lg) => { for (const r of [1, 2, 3]) if (rows.indexOf(r) >= 0) for (const c of chRowSeats(r - 1)) foldChair(lg, c.x, c.y, c.s, false); }), null, { x: 0, y: 420, w: W, h: 660 });
    return chResult(xf, o);
  };

  // ---------------------------------------------------------------- STREET OF HOUSES (Q06 "the whole street knows", Q07 "by tonight")
  // SETS.street(g, o) with o.tod or o.windows (or o.view 'houses'; SETS.houses is the same): a row of five small two-storey houses
  // (peach, mint, butter, coral, lavender) with gable roofs, a pavement and the road. SETS.street(g, {}) is still the Seven Days street.
  // o.tod 'day' (default) | 'night' (dark sky, moon, lamps on, the houses lit from inside); o.windows 0..1 pops the shutters and doors
  // open one by one (seeded order, a little overshoot); o.lit 0..1 (night: rooms light up one by one, default 1); o.t (s: lamp flicker).
  // Every opening has an anchor: win1..win10 (house i: win(2i-1) upstairs, win(2i) downstairs) and door1..door5, each {x, y, s, k, clip}
  // (screen px): (x, y) = the feet of a standard adult at scale s so the head sits in the opening (a window shows head and shoulders),
  // k = how open it is now (0..1), clip = {x, y, w, h} the opening. Draw a peeking neighbour clipped to it, then SETS.streetFront:
  //   g.save(); g.beginPath(); g.rect(a.clip.x, a.clip.y, a.clip.w, a.clip.h); g.clip(); POV.figure(g, who, {x: a.x, y: a.y, scale: a.s}); g.restore();
  // streetFront (houses) draws the frames, sills and shutters over them (closed shutters cover the opening). Also S.windows, S.doors (arrays)
  // and left, center, right, far (on the pavement), offL, offR.
  const HSE = { GY: 850, pave: '#EAD9B4', paveLine: '#D2BE95', kerb: '#C2B6A0', road: '#8F9AA3', roadLine: '#F6EEDB' };
  const HOUSES = [
    { wall: '#F2B98A', roof: '#B5604A', acc: '#3A8594', top: 330, peak: 170, chim: 0.7, flip: false },
    { wall: '#A9D3C9', roof: '#5E6B7A', acc: '#E37F78', top: 360, peak: 210, chim: 0, flip: true },
    { wall: '#F4D58E', roof: '#9C5A3C', acc: '#3A8594', top: 320, peak: 160, chim: 0.3, flip: false },
    { wall: '#EBA382', roof: '#4F6E75', acc: '#F4BF54', top: 350, peak: 200, chim: 0.75, flip: true },
    { wall: '#C9B8DD', roof: '#8A4E44', acc: '#2F7280', top: 334, peak: 176, chim: 0.25, flip: false },
  ];
  function hsGeom() {
    return HOUSES.map((h, i) => {
      const x0 = 24 + i * 376, x1 = x0 + 358, cx = (x0 + x1) / 2, f = h.flip ? -1 : 1;
      const up = { x: cx - 76, y: h.top + 70, w: 152, h: 150, kind: 'win', shutters: true };
      const dn = { x: cx - f * 92 - 74, y: 640, w: 148, h: 140, kind: 'win', shutters: false };
      const door = { x: cx + f * 85 - 64, y: 604, w: 128, h: HSE.GY - 604, kind: 'door' };
      return { i, x0, x1, cx, h, up, dn, door };
    });
  }
  function hsOpenings() { const G = hsGeom(), wins = [], doors = []; G.forEach(H => { wins.push(Object.assign({ house: H.i }, H.up), Object.assign({ house: H.i }, H.dn)); doors.push(Object.assign({ house: H.i }, H.door)); }); return { wins, doors, all: wins.concat(doors) }; }
  // open amount of each opening (0..1+, with overshoot) and lights at night, in a seeded order
  function hsDelays(n, seed) { const r = rng(seed), d = []; for (let i = 0; i < n; i++) d.push(r()); const order = d.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const out = new Array(n); order.forEach(([, i], rank) => { out[i] = rank / Math.max(1, n - 1); }); return out; }
  function hsK(o, idx, n) { const w = clamp(o.windows || 0), d = hsDelays(n, 515)[idx] * 0.65; return w <= 0 ? 0 : w >= 1 ? 1 : clamp((w - d) / 0.35); }
  function hsLit(o, idx, n) { if (o.tod !== 'night') return 0; const l = o.lit == null ? 1 : clamp(o.lit), d = hsDelays(n, 733)[idx] * 0.8; return l >= 1 ? 1 : clamp((l - d) / 0.2); }
  function hsStatic(g, o) {
    const P = HSE, night = o.tod === 'night', GY = P.GY;
    sky(g, 0, 0, W, GY, night ? 'night' : 'day', 23);
    // far rooftops and two trees behind the row
    for (const [x, w, h] of [[-20, 260, 250], [300, 220, 300], [760, 300, 270], [1180, 240, 320], [1560, 380, 260]]) { rectP(g, x, GY - 380 - h * 0.4, w, 400); paint(g, night ? '#3D4170' : '#CFE3EA', 0); }
    for (const [tx, ty, r] of [[390, 300, 70], [1160, 280, 80]]) { const blob = () => { g.beginPath(); for (const [dx, dy, rr] of [[0, 0, r], [-r * 0.7, r * 0.4, r * 0.8], [r * 0.7, r * 0.4, r * 0.8]]) { g.moveTo(tx + dx + rr, ty + dy); g.arc(tx + dx, ty + dy, rr, 0, TAU); } }; blob(); g.fillStyle = night ? '#2E4A3E' : C.stTree; g.fill(); }
    // the houses
    hsGeom().forEach(H => {
      const h = H.h, wall = h.wall, wsh = dark(wall, 0.88), roof = h.roof, rsh = dark(roof, 0.82);
      floorShadow(g, H.cx, GY + 4, 200, 10, 'rgba(90,60,40,0.25)', 5);
      if (h.chim) { const chx = H.x0 + (H.x1 - H.x0) * h.chim; shape(g, () => rectP(g, chx - 22, h.top - h.peak * 0.85, 44, h.peak * 0.7), dark(wall, 0.8), LW.small, dark(wall, 0.7), () => rectP(g, chx + 8, h.top - h.peak, 14, h.peak)); shape(g, () => rectP(g, chx - 28, h.top - h.peak * 0.85 - 14, 56, 16), dark(wall, 0.7), LW.small); }
      shape(g, () => rectP(g, H.x0, h.top, H.x1 - H.x0, GY - h.top), wall, LW.big, wsh, () => rectP(g, H.x1 - 34, h.top, 34, GY - h.top));
      // floor band between the storeys
      line(g, H.x0 + 4, 592, H.x1 - 4, 592, 3, rgba(INK, 0.25));
      // roof: a gable with a fascia board
      shape(g, () => polyP(g, [H.x0 - 22, h.top + 6, H.cx, h.top - h.peak, H.x1 + 22, h.top + 6]), roof, LW.big, rsh, () => polyP(g, [H.cx, h.top - h.peak, H.x1 + 22, h.top + 6, H.cx + 30, h.top + 6]));
      g.strokeStyle = rgba(INK, 0.3); g.lineWidth = 2.4; g.beginPath(); for (let k = 1; k < 4; k++) { const yy = h.top + 6 - h.peak * k / 4, half = (H.x1 - H.x0 + 44) / 2 * (1 - k / 4); g.moveTo(H.cx - half + 8, yy); g.lineTo(H.cx + half - 8, yy); } g.stroke();
      shape(g, () => polyP(g, [H.x0 - 30, h.top + 8, H.x0 - 22, h.top - 2, H.cx, h.top - h.peak - 12, H.x1 + 22, h.top - 2, H.x1 + 30, h.top + 8, H.cx, h.top - h.peak + 2]), '#FFF4E3', LW.small);
      // the door step, a lamp by the door, a little bush
      const D = H.door; shape(g, () => rectP(g, D.x - 16, GY - 12, D.w + 32, 14), '#D8CBB5', LW.small);
      const bx = H.h.flip ? H.x0 + 40 : H.x1 - 40;
      shape(g, () => { g.beginPath(); for (const [dx, dy, rr] of [[0, -26, 30], [-26, -10, 24], [26, -10, 24]]) { g.moveTo(bx + dx + rr, GY + dy); g.arc(bx + dx, GY + dy, rr, 0, TAU); } }, night ? '#3E6050' : C.leaf, LW.small, night ? '#33503F' : C.leafSh, () => rectP(g, bx, GY - 60, 40, 60));
    });
    // pavement, kerb, road
    rectP(g, 0, GY, W, 96); paint(g, P.pave, 0);
    g.strokeStyle = P.paveLine; g.lineWidth = 3; g.beginPath(); for (let x = 60; x < W; x += 150) { g.moveTo(x, GY); g.lineTo(x - 30, GY + 96); } g.moveTo(0, GY + 46); g.lineTo(W, GY + 46); g.stroke();
    line(g, 0, GY, W, GY, LW.small);
    shape(g, () => rectP(g, -10, GY + 96, W + 20, 18), P.kerb, LW.small);
    rectP(g, 0, GY + 114, W, H - GY - 114); paint(g, P.road, 0);
    g.save(); g.setLineDash([70, 50]); line(g, 0, 1020, W, 1020, 8, P.roadLine); g.restore();
    // two street lamps on the pavement, in the gaps
    const LY = 604;
    for (const lx of [391, 1143]) { floorShadow(g, lx, GY + 30, 34, 6, 'rgba(90,60,40,0.3)', 3); shape(g, () => rectP(g, lx - 7, LY + 40, 14, GY + 28 - LY - 40), '#5E6064', LW.small); shape(g, () => rrP(g, lx - 16, GY + 18, 32, 14, 5), '#5E6064', LW.small); shape(g, () => polyP(g, [lx - 24, LY, lx + 24, LY, lx + 16, LY - 30, lx - 16, LY - 30]), '#5E6064', LW.small); shape(g, () => rrP(g, lx - 15, LY, 30, 40, 8), night ? '#FFE9A8' : '#F6EEDB', LW.small); }
    if (night) {
      g.save(); g.beginPath(); hsGeom().forEach(Hh => { g.rect(Hh.x0 - 34, Hh.h.top - Hh.h.peak - 110, Hh.x1 - Hh.x0 + 68, GY - Hh.h.top + Hh.h.peak + 112); }); g.rect(-10, GY - 4, W + 20, H - GY + 14); g.clip();
      overlay(g, 'multiply', () => { g.fillStyle = '#8C8BC0'; g.fillRect(0, 0, W, H); }); g.restore();
      for (const lx of [391, 1143]) { softFill(g, 30, 'rgba(255,226,150,0.55)', () => ellP(g, lx, LY + 20, 100, 80), 'screen'); softFill(g, 30, 'rgba(255,226,150,0.3)', () => polyP(g, [lx - 16, LY + 30, lx + 16, LY + 30, lx + 130, GY + 90, lx - 130, GY + 90]), 'screen'); }
    }
  }
  // inside an opening (behind a peeking figure): a room colour, a lamp glow at night, a door leaf swinging in
  function hsInside(g, a, k, lit, H, night) {
    const room = lit > 0 ? mix(night ? '#4A3B4A' : '#7A5642', '#FFD98A', lit) : (night ? '#3A2E3E' : '#7A5642');
    if (k <= 0.001 && a.kind === 'door') return;
    rectP(g, a.x, a.y, a.w, a.h); paint(g, room, 0);
    if (lit > 0) softEll(g, a.x + a.w * 0.5, a.y + a.h * 0.35, a.w * 0.6, a.h * 0.5, 'rgba(255,246,214,' + (0.7 * lit).toFixed(3) + ')');
    if (a.kind === 'door') {
      // the leaf swings inward from the hinge side: it narrows and darkens
      const e = clamp(k), hingeL = !H.h.flip, lw2 = a.w * Math.max(0.12, Math.cos(e * Math.PI * 0.45)), lx = hingeL ? a.x : a.x + a.w - lw2;
      shape(g, () => rectP(g, lx, a.y + 2, lw2, a.h - 2), mix(H.h.acc, '#2A2A30', 0.25 * e), LW.small);
      rectP(g, a.x, a.y + a.h - 10, a.w, 10); paint(g, 'rgba(0,0,0,0.18)', 0);
    } else {
      if (!a.shutters && k > 0.001) {   // two casement panes swinging inward from the sides: they narrow toward their hinges
        const e = clamp(k), pw = a.w / 2 * Math.max(0.14, Math.cos(e * Math.PI * 0.45));
        for (const sd of [0, 1]) { const px = sd ? a.x + a.w - pw : a.x; rectP(g, px, a.y, pw, a.h); paint(g, mix(night ? '#4A5070' : '#BFE3F2', '#2A2A30', 0.35 * e), LW.detail); rectP(g, px + 5, a.y + 5, pw - 10, a.h - 10); paint(g, null, 2.2, rgba(INK, 0.5)); }
      }
      // curtains pulled back to either side
      for (const sx of [0, 1]) { const cw = a.w * 0.22, cx0 = sx ? a.x + a.w - cw : a.x; shape(g, () => { g.beginPath(); g.moveTo(cx0, a.y); g.lineTo(cx0 + cw, a.y); g.quadraticCurveTo(cx0 + cw * (sx ? 0.2 : 0.8), a.y + a.h * 0.6, cx0 + (sx ? 0 : cw), a.y + a.h); g.lineTo(sx ? cx0 + cw : cx0, a.y + a.h); g.closePath(); }, lit > 0 ? '#F2A49B' : '#C9655F', LW.detail); }
    }
  }
  // the closed glass of a window (behind the shutters when they are open, so neighbours look out of an open sash)
  function hsFrame(g, a, k, lit, H, night) {
    const nm = (c) => night ? mix(c, '#34375F', 0.5) : c, acc = nm(H.h.acc), frame = nm('#FFF4E3');
    if (a.kind === 'door') {
      shape(g, () => { g.beginPath(); g.rect(a.x - 16, a.y - 18, a.w + 32, 18); g.rect(a.x - 16, a.y, 16, a.h); g.rect(a.x + a.w, a.y, 16, a.h); }, frame, LW.small);
      if (k <= 0.001) {   // the closed door: panels, a little window, a knob
        shape(g, () => rectP(g, a.x, a.y, a.w, a.h), acc, LW.small, dark(acc, 0.86), () => rectP(g, a.x + a.w - 22, a.y, 22, a.h));
        rrP(g, a.x + 30, a.y + 22, a.w - 60, 60, 26); paint(g, lit > 0 ? mix('#5E6A80', '#FFE6A0', lit) : (night ? '#4A5070' : '#BFE3F2'), LW.detail);
        rectP(g, a.x + 22, a.y + 110, a.w - 44, a.h - 140); paint(g, null, LW.detail);
        ellP(g, H.h.flip ? a.x + 18 : a.x + a.w - 18, a.y + a.h * 0.55, 7, 7); paint(g, '#F4BF54', LW.detail);
      }
      return;
    }
    // window: the frame, a sill, and two shutters that swing open (k 0 closed .. 1 flat against the wall; a little overshoot on the way)
    const e = k <= 0 ? 0 : k >= 1 ? 1 : easeOutBack(k), th = Math.PI * Math.min(1.05, e);
    if (k < 1) { // closed glass behind the shutters
      if (k <= 0.001) { rectP(g, a.x, a.y, a.w, a.h); paint(g, lit > 0 ? mix('#5E6A80', '#FFD98A', lit) : (night ? '#4A5070' : '#BFE3F2'), 0); }
    }
    shape(g, () => { g.beginPath(); g.rect(a.x - 12, a.y - 12, a.w + 24, 12); g.rect(a.x - 12, a.y, 12, a.h); g.rect(a.x + a.w, a.y, 12, a.h); }, frame, LW.small);
    shape(g, () => rectP(g, a.x - 22, a.y + a.h, a.w + 44, 18), frame, LW.small, nm('#EADCC4'), () => rectP(g, a.x - 22, a.y + a.h + 10, a.w + 44, 8));
    if (k <= 0.001) { line(g, a.x + a.w / 2, a.y, a.x + a.w / 2, a.y + a.h, 6, frame); line(g, a.x, a.y + a.h * 0.45, a.x + a.w, a.y + a.h * 0.45, 6, frame); rectP(g, a.x, a.y, a.w, a.h); paint(g, null, LW.detail); }
    if (!a.shutters) return;
    for (const sd of [-1, 1]) {
      const hx = sd < 0 ? a.x - 12 : a.x + a.w + 12, half = a.w / 2 + 12, c = Math.cos(th), wpx = Math.abs(c) * half;
      if (wpx < 1.5) { line(g, hx, a.y - 6, hx, a.y + a.h + 6, 5); continue; }
      const inward = c > 0, x0 = inward ? (sd < 0 ? hx : hx - wpx) : (sd < 0 ? hx - wpx : hx);
      const col = inward ? acc : dark(acc, 0.82 + 0.1 * (1 - Math.abs(c)));
      shape(g, () => rectP(g, x0, a.y - 6, wpx, a.h + 12), col, LW.small);
      g.strokeStyle = rgba(INK, 0.45); g.lineWidth = 2.2; g.beginPath(); for (let yy = a.y + 8; yy < a.y + a.h; yy += 16) { g.moveTo(x0 + 6, yy); g.lineTo(x0 + wpx - 6, yy + 4); } g.stroke();
      if (inward && lit > 0) { g.save(); rectP(g, x0, a.y - 6, wpx, a.h + 12); g.clip(); g.strokeStyle = 'rgba(255,226,150,' + (0.8 * lit).toFixed(3) + ')'; g.lineWidth = 3; g.beginPath(); for (let yy = a.y + 12; yy < a.y + a.h; yy += 16) { g.moveTo(x0 + 6, yy); g.lineTo(x0 + wpx - 6, yy + 4); } g.stroke(); g.restore(); }
    }
  }
  function hsAnchors(o) {
    const O = hsOpenings(), n = O.all.length, A = { left: { x: 520, y: 930, s: 0.62 }, center: { x: 960, y: 930, s: 0.62 }, right: { x: 1400, y: 930, s: 0.62 }, far: { x: 960, y: 880, s: 0.5 }, offL: { x: -160, y: 930, s: 0.62 }, offR: { x: 2080, y: 930, s: 0.62 } };
    O.all.forEach((a, idx) => {
      const k = hsK(o, idx, n), win = a.kind === 'win', s = win ? a.h * 0.34 / 100 : a.h * 0.86 / 800;
      const ax = { x: a.x + a.w / 2, y: win ? a.y + a.h * 0.46 + 700 * s : a.y + a.h, s, k, clip: { x: a.x, y: a.y, w: a.w, h: a.h }, house: a.house + 1 };
      if (win) A['win' + (idx + 1)] = ax; else A['door' + (idx - O.wins.length + 1)] = ax;
    });
    return A;
  }
  function housesResult(xf, o) {
    const R = result(xf, hsAnchors(o), HSE.GY + 80, HSE.GY, { tint: o.tod === 'night' ? '#A9A6D2' : null });
    const wins = [], doors = [];
    for (const key in R.anchors) { const a = R.anchors[key]; if (!a.clip) continue; a.clip = { x: a.clip.x * xf.z + xf.ox, y: a.clip.y * xf.z + xf.oy, w: a.clip.w * xf.z, h: a.clip.h * xf.z }; (key.startsWith('win') ? wins : doors).push(Object.assign({ name: key }, a)); }
    R.windows = wins; R.doors = doors; return R;
  }
  SETS.houses = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), night = o.tod === 'night', G = hsGeom(), O = hsOpenings(), n = O.all.length;
    blit(g, xf, layer('houses|' + (night ? 'night' : 'day'), devRes(g, xf), (lg) => hsStatic(lg, o)));
    live(g, xf, (g2) => O.all.forEach((a, idx) => { const k = hsK(o, idx, n), lit = hsLit(o, idx, n); hsInside(g2, a, k, lit, G[a.house], night); if (lit > 0 && night) overlay(g2, 'screen', () => softEll(g2, a.x + a.w / 2, a.y + a.h / 2, a.w * 0.9, a.h * 0.8, 'rgba(255,214,130,' + (0.35 * lit).toFixed(3) + ')')); }));
    return housesResult(xf, o);
  };
  SETS.housesFront = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), night = o.tod === 'night', G = hsGeom(), O = hsOpenings(), n = O.all.length;
    live(g, xf, (g2) => O.all.forEach((a, idx) => hsFrame(g2, a, hsK(o, idx, n), hsLit(o, idx, n), G[a.house], night)));
    return housesResult(xf, o);
  };
  { const streetOld = SETS.street, streetFrontOld = SETS.streetFront;
    const isHouses = (o) => !!o && (o.view === 'houses' || o.windows != null || o.tod != null || o.lit != null);
    SETS.street = function (g, o) { return isHouses(o) ? SETS.houses(g, o) : streetOld(g, o); };
    SETS.streetFront = function (g, o) { return isHouses(o) ? SETS.housesFront(g, o) : streetFrontOld(g, o); }; }

  // ---------------------------------------------------------------- YOUR SHOP (Q08 "your own little shop"): Firstborn's kiosk, with a sign and a fresh look
  // SETS.shop(g, o) as before, plus: o.sign (text on a board above the roof, 84 px; the board grows to fit) and o.mine: true (your shop,
  // freshly opened: repainted teal and cream, tidy shelves in neat rows, a glazed door at the right with an OPEN sign and a brass bell on
  // a bracket over it, bunting under the sign, two balloons, plants by the door, a chalkboard; no crates, no wires).
  // o.mine options: o.door 0..1 (the door swings in), o.ring 0..1 (the bell swings and rings, dying away), o.open (false: the door sign
  // shows CLOSED). SETS.shopFront(g, o) with o.mine: the counter (it hides a standing figure from the waist down) and the door frame.
  // Anchors (o.mine): stand (you standing behind the counter: feet hidden, s 0.66), seller (seated behind it, a seatAt point), sellerFloor,
  // customer (in front of the counter, s 0.7: draw after shopFront), door (in the doorway), enter (off the right edge: walk in from
  // there), bell, sign, counter, coins, left, center, right. Without o.mine the kiosk and its anchors are unchanged.
  const SM = { kiosk: '#3E9C9A', kioskSh: '#33807E', trim: '#FFF4E3', trimSh: '#EADCC4', awnA: '#3A8594', awnB: '#FFF4E3', inside: '#8A5A3E', insideSh: '#764B33', shelf: '#D9A877', shelfSh: '#BD8456',
    wall: '#F6E3C0', wallSh: '#E9CDA0', cap: '#3A8594', ground: '#EED3A0', groundSh: '#DDBE88', door: '#2F7280', doorSh: '#26605F', brass: '#E9B949', brassSh: '#C9962F' };
  const SM_G = { top: 220, x0: 470, x1: 1450, win: { x: 510, y: 330, w: 680, h: 310 }, door: { x: 1236, y: 410, w: 172, h: 494 }, counterTop: 636 };
  function smTidyShelf(g, x0, x1, y, h, row) {
    // goods in neat runs: a row of jars, a row of boxes, a row of bottles, each run one colour
    const runs = [['#E5534B', '#F4BF54', '#77CC81'], ['#7BAFE1', '#F5A454', '#B07BD0'], ['#3A8594', '#E37F78', '#F4BF54']][row % 3];
    const n = 3, rw = (x1 - x0) / n;
    for (let r = 0; r < n; r++) {
      const c = runs[r], rx0 = x0 + r * rw + 10, rx1 = x0 + (r + 1) * rw - 10;
      if (row === 0) { for (let x = rx0; x + 40 <= rx1; x += 46) { shape(g, () => rrP(g, x, y - h * 0.62, 40, h * 0.62, 8), 'rgba(236,246,248,0.95)', LW.detail); rectP(g, x + 4, y - h * 0.4, 32, h * 0.36); paint(g, c, 1.2); shape(g, () => rrP(g, x + 4, y - h * 0.7, 32, 10, 3), c, 1.4); } }
      else if (row === 1) { for (let x = rx0; x + 50 <= rx1; x += 56) { shape(g, () => rectP(g, x, y - h * 0.8, 50, h * 0.8), c, LW.detail, dark(c, 0.86), () => rectP(g, x + 36, y - h * 0.8, 14, h * 0.8)); rrP(g, x + 8, y - h * 0.55, 30, h * 0.22, 3); paint(g, '#FFFFFF', 1.2); } }
      else { for (let x = rx0; x + 26 <= rx1; x += 32) { const bh = h * 0.84; shape(g, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - bh * 0.6); g.quadraticCurveTo(x + 2, y - bh * 0.72, x + 9, y - bh * 0.78); g.lineTo(x + 9, y - bh); g.lineTo(x + 17, y - bh); g.lineTo(x + 17, y - bh * 0.78); g.quadraticCurveTo(x + 24, y - bh * 0.72, x + 26, y - bh * 0.6); g.lineTo(x + 26, y); g.closePath(); }, c, LW.detail); rectP(g, x + 3, y - bh * 0.45, 20, bh * 0.18); paint(g, '#FFFFFF', 1.1); } }
    }
  }
  function smCounter(g) {
    const P = SM, top = SM_G.counterTop, x0 = SM_G.win.x - 20, x1 = SM_G.win.x + SM_G.win.w + 20;
    shape(g, () => rectP(g, x0, top + 28, x1 - x0, 904 - top - 28), P.kiosk, LW.big, P.kioskSh, () => rectP(g, x0, top + 28, x1 - x0, 22));
    const pw = (x1 - x0 - 90) / 2; for (const px of [x0 + 30, x0 + 60 + pw]) { shape(g, () => rectP(g, px, top + 72, pw, 160), mix(P.kiosk, '#FFFFFF', 0.14), LW.small, P.kioskSh, () => rectP(g, px, top + 72, pw, 14)); rectP(g, px + 20, top + 94, pw - 40, 10); paint(g, P.brass, LW.detail); }
    shape(g, () => rrP(g, x0 - 20, top, x1 - x0 + 40, 32, 6), P.shelf, LW.big, P.shelfSh, () => rectP(g, x0 - 20, top + 18, x1 - x0 + 40, 14));
    // on the counter: a little plant, a coin tray, a jar of sweets, a desk bell
    plant(g, x0 + 70, top, 0.55, { kind: 'small', pot: P.trim, potSh: P.trimSh });
    shape(g, () => { g.beginPath(); g.ellipse(840, top - 4, 50, 9, 0, 0, TAU); }, '#C9CED3', LW.small);
    shape(g, () => rrP(g, 1010, top - 84, 64, 84, 14), 'rgba(236,246,248,0.95)', LW.small); { const r = rng(1010); for (let i = 0; i < 8; i++) { ellP(g, 1022 + r() * 40, top - 50 + r() * 34, 8, 8); paint(g, i % 3 ? '#F4BF54' : '#E5534B', 1.2); } } shape(g, () => rrP(g, 1014, top - 96, 56, 14, 5), P.cap, LW.detail);
    shape(g, () => { g.beginPath(); g.moveTo(1112, top - 4); g.quadraticCurveTo(1112, top - 44, 1140, top - 44); g.quadraticCurveTo(1168, top - 44, 1168, top - 4); g.closePath(); }, P.brass, LW.small, P.brassSh, () => rectP(g, 1146, top - 50, 30, 50));
    shape(g, () => rrP(g, 1104, top - 8, 72, 10, 4), '#5A5E66', LW.detail); ellP(g, 1140, top - 50, 6, 6); paint(g, P.brass, LW.detail);
  }
  function smDoorFrame(g) {
    const D = SM_G.door, P = SM;
    shape(g, () => { g.beginPath(); g.rect(D.x - 18, D.y - 20, D.w + 36, 20); g.rect(D.x - 18, D.y, 18, D.h); g.rect(D.x + D.w, D.y, 18, D.h); }, P.trim, LW.small, P.trimSh, () => { g.beginPath(); g.rect(D.x + D.w + 8, D.y, 10, D.h); });
    shape(g, () => rectP(g, D.x - 30, 900, D.w + 60, 12), '#D8CBB5', LW.small);
  }
  function smStatic(g, o) {
    const P = SM, GY = 760, G = SM_G, Wn = G.win, D = G.door;
    rectP(g, 0, 0, W, GY); paint(g, '#FCECB8', 0);
    for (const [cx, cy, s] of [[1560, 90, 1.2], [260, 60, 0.9]]) { g.beginPath(); g.moveTo(cx - 70 * s, cy); g.arc(cx - 40 * s, cy - 8 * s, 26 * s, Math.PI, TAU * 0.9); g.arc(cx + 4 * s, cy - 22 * s, 34 * s, Math.PI * 1.05, TAU * 0.98); g.arc(cx + 46 * s, cy - 6 * s, 22 * s, Math.PI * 1.25, TAU); g.lineTo(cx + 70 * s, cy); g.closePath(); g.fillStyle = '#FFF8E6'; g.fill(); }
    shape(g, () => polyP(g, [1560, 330, 1740, 230, 1980, 330, 1980, 760, 1560, 760]), '#F2C38A', LW.small, '#E1AE74', () => rectP(g, 1560, 330, 70, 440));
    shape(g, () => polyP(g, [1540, 336, 1740, 222, 1980, 336, 1980, 350, 1740, 238, 1540, 350]), '#B5714A', LW.small);
    louvreWindow(g, 1720, 420, 170, 190, { sky: 'day', seed: 3, frame: '#FFF4E3', sill: false });
    shape(g, () => rectP(g, -10, 480, W + 20, 280), P.wall, LW.small, P.wallSh, () => rectP(g, -10, 480, W + 20, 26));
    for (let x = -10; x < W; x += 160) line(g, x, 506, x, 760, LW.detail, rgba(INK, 0.22));
    shape(g, () => rectP(g, -10, 464, W + 20, 22), P.cap, LW.small, dark(P.cap, 0.86), () => rectP(g, -10, 476, W + 20, 10));
    // a tree at the left
    shape(g, () => { g.beginPath(); g.moveTo(150, 770); g.lineTo(162, 520); g.lineTo(120, 430); g.lineTo(140, 422); g.lineTo(176, 488); g.lineTo(196, 400); g.lineTo(214, 404); g.lineTo(196, 540); g.lineTo(202, 770); g.closePath(); }, C.stTrunk, LW.small, dark(C.stTrunk, 0.85), () => rectP(g, 186, 390, 30, 390));
    const pts = [[170, 170, 90], [80, 250, 80], [270, 240, 86], [60, 360, 74], [300, 350, 76], [180, 300, 120], [170, 410, 70]];
    const blob = () => { g.beginPath(); for (const [x, y, r] of pts) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
    g.lineWidth = LW.small * 2; g.strokeStyle = INK; blob(); g.stroke(); blob(); g.fillStyle = C.stTree; g.fill();
    g.save(); blob(); g.clip(); g.beginPath(); g.ellipse(290, 410, 170, 130, -0.5, 0, TAU); g.fillStyle = C.stTreeSh; g.fill(); g.restore();
    // swept ground
    rectP(g, 0, GY, W, H - GY); paint(g, P.ground, 0); line(g, 0, GY, W, GY, LW.small);
    softFill(g, 20, 'rgba(255,250,222,0.4)', () => polyP(g, [0, 900, 1920, 820, 1920, 900, 0, 1000]));
    { const r = rng(91); g.fillStyle = P.groundSh; for (let i = 0; i < 14; i++) { ellP(g, r() * W, GY + 40 + r() * 280, 4 + r() * 5, 2 + r() * 2); g.fill(); } }
    // the kiosk body, the serving window with tidy shelves, the zinc roof, a striped awning
    floorShadow(g, 960, 906, 560, 22, P.groundSh, 8);
    shape(g, () => rectP(g, G.x0, G.top, G.x1 - G.x0, 904 - G.top), P.kiosk, LW.big, P.kioskSh, () => rectP(g, G.x1 - 50, G.top, 50, 904 - G.top));
    line(g, G.x0 + 30, G.top + 120, G.x0 + 30, 880, 6, 'rgba(255,255,255,0.3)');
    shape(g, () => rectP(g, Wn.x, Wn.y, Wn.w, Wn.h), P.inside, LW.small, P.insideSh, () => rectP(g, Wn.x, Wn.y, Wn.w, 34));
    [[430, 0], [530, 1], [630, 2]].forEach(([sy, row]) => { smTidyShelf(g, Wn.x + 6, Wn.x + Wn.w - 6, sy, 84, row); shape(g, () => rectP(g, Wn.x, sy, Wn.w, 14), P.shelf, LW.small, P.shelfSh, () => rectP(g, Wn.x, sy + 8, Wn.w, 6)); });
    // the door: a recess (the live layer draws the leaf), its frame is the front layer's
    rectP(g, D.x, D.y, D.w, D.h); paint(g, '#7A4E36', 0);
    shape(g, () => polyP(g, [G.x0 - 50, G.top + 4, G.x1 + 50, G.top + 4, G.x1 + 30, G.top - 44, G.x0 - 30, G.top - 44]), SP.zinc, LW.big, SP.zincSh, () => polyP(g, [G.x0 - 50, G.top - 10, G.x1 + 50, G.top - 10, G.x1 + 50, G.top + 4, G.x0 - 50, G.top + 4]));
    g.strokeStyle = SP.zincSh; g.lineWidth = 3; g.beginPath(); for (let x = G.x0; x < G.x1 + 20; x += 34) { g.moveTo(x, G.top - 42); g.lineTo(x - 6, G.top + 2); } g.stroke();
    const n = 16, aw = (G.x1 - G.x0 + 40) / n, ax0 = G.x0 - 20, ay = G.top + 4, ab = G.top + 60;
    const awning = () => { g.beginPath(); g.moveTo(ax0 + 10, ay); g.lineTo(ax0 + n * aw - 10, ay); g.lineTo(ax0 + n * aw, ab); for (let i = n - 1; i >= 0; i--) g.arc(ax0 + (i + 0.5) * aw, ab, aw / 2, 0, Math.PI, false); g.closePath(); };
    shape(g, awning, P.awnB, LW.small);
    clipDo(g, awning, () => { g.fillStyle = P.awnA; for (let i = 0; i < n; i += 2) { polyP(g, [ax0 + i * aw, ay, ax0 + (i + 1) * aw, ay, ax0 + (i + 1) * aw + 6, ab + 40, ax0 + i * aw + 6, ab + 40]); g.fill(); } rectP(g, ax0, ay, n * aw, 12); g.fillStyle = 'rgba(30,60,60,0.22)'; g.fill(); });
    awning(); paint(g, null, LW.small);
    // the sign's posts on the roof, bunting under the board
    for (const px of [700, 1220]) shape(g, () => rectP(g, px - 9, 150, 18, G.top - 194), '#5E6064', LW.small);
    g.beginPath(); g.moveTo(560, 180); g.quadraticCurveTo(960, 214, 1360, 180); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14, bx = lerp(560, 1360, u), by = 180 + 34 * 4 * u * (1 - u) * 0.5 + 2; polyP(g, [bx - 18, by, bx + 18, by, bx, by + 30]); paint(g, ['#E5534B', '#F4BF54', '#7FC4C9', '#77CC81'][i % 4], 2); }
    // balloons at the left corner, plants by the door, a chalkboard with a cup drawn on it
    for (const [bx, by, c] of [[400, 330, '#E37F78'], [440, 290, '#F4BF54']]) { g.beginPath(); g.moveTo(bx, by + 50); g.quadraticCurveTo(bx + 20, by + 160, G.x0 + 4, 470); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); shape(g, () => { g.beginPath(); g.ellipse(bx, by, 40, 50, 0, 0, TAU); }, c, LW.small, dark(c, 0.88), () => ellP(g, bx + 18, by + 14, 30, 40)); ellP(g, bx - 14, by - 18, 8, 12); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill(); polyP(g, [bx - 7, by + 56, bx + 7, by + 56, bx, by + 48]); paint(g, c, 2); }
    plant(g, 1500, 906, 0.55, { pot: P.trim, potSh: P.trimSh }); plant(g, 1612, 906, 0.48, { pot: P.awnA, potSh: dark(P.awnA, 0.86) });
    floorShadow(g, 330, 912, 90, 9, P.groundSh, 4);
    for (const sx of [-1, 1]) line(g, 330 + sx * 60, 910, 330 + sx * 30, 770, 8 + 2 * LW.detail); for (const sx of [-1, 1]) line(g, 330 + sx * 60, 910, 330 + sx * 30, 770, 8, '#B07446');
    shape(g, () => polyP(g, [290, 760, 370, 760, 396, 890, 264, 890]), '#33383D', LW.small);
    g.strokeStyle = '#FFF8EC'; g.lineWidth = 4; g.beginPath(); g.moveTo(306, 820); g.lineTo(312, 860); g.lineTo(346, 860); g.lineTo(352, 820); g.closePath(); g.moveTo(352, 830); g.quadraticCurveTo(372, 836, 350, 852); g.moveTo(318, 806); g.quadraticCurveTo(312, 796, 320, 786); g.moveTo(336, 806); g.quadraticCurveTo(330, 796, 338, 786); g.stroke();
    smCounter(g);
    smDoorFrame(g);
  }
  function smSignDraw(g, text, cx, cy) {
    // a cream board with a teal border: 84 px letters; the board grows to fit (900 px minimum)
    const px = 84, tw = text ? ycMeasure(g, text, px, 1000) + (text.length - 1) * 4 : 0, bw = Math.max(900, tw + 140), bh = 130;
    cardShadow(g, () => rrP(g, cx - bw / 2, cy - bh / 2, bw, bh, 18), 10, 12, 0.22);
    shape(g, () => rrP(g, cx - bw / 2, cy - bh / 2, bw, bh, 18), '#FFF8EC', LW.big, '#F1E6D2', () => rectP(g, cx - bw / 2, cy + bh / 2 - 30, bw, 30));
    rrP(g, cx - bw / 2 + 14, cy - bh / 2 + 14, bw - 28, bh - 28, 10); paint(g, null, 4, '#3A8594');
    if (text) { spaced(g, 4); ycText(g, text, cx + 2, cy + 4, px, 1000, '#2F7280'); spaced(g, 0); }
    return { w: bw, h: bh };
  }
  function smLive(g, o) {
    const D = SM_G.door, P = SM, open = clamp(o.door || 0), t = o.t || 0;
    // the door: a warm room behind, the leaf hinged on the right swings in
    g.save(); rectP(g, D.x, D.y, D.w, D.h); g.clip(); paint(g, '#FFE2A8', 0);
    softEll(g, D.x + D.w / 2, D.y + 160, D.w * 0.8, 220, 'rgba(255,246,214,0.8)');
    for (const sy of [540, 660, 780]) shape(g, () => rectP(g, D.x - 10, sy, D.w * 0.7, 10), P.shelf, LW.detail);
    g.restore();
    const lw2 = D.w * Math.max(0.1, Math.cos(open * Math.PI * 0.46)), lx = D.x + D.w - lw2, sq = lw2 / D.w;
    shape(g, () => rectP(g, lx, D.y, lw2, D.h), mix(P.door, '#1E3A3A', 0.3 * open), LW.small, P.doorSh, () => rectP(g, lx + lw2 * 0.84, D.y, lw2 * 0.16, D.h));
    if (sq > 0.3) {
      const gx = lx + 18 * sq, gw = lw2 - 36 * sq;
      rectP(g, gx, D.y + 24, gw, 236); paint(g, 'rgba(214,236,242,0.85)', LW.detail);
      polyP(g, [gx + gw * 0.55, D.y + 24, gx + gw * 0.8, D.y + 24, gx + gw * 0.35, D.y + 260, gx + gw * 0.1, D.y + 260]); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill();
      rectP(g, gx, D.y + 286, gw, 180); paint(g, null, LW.detail);
      // the OPEN sign hanging on the glass (48 px)
      g.save(); g.translate(lx + lw2 / 2, D.y + 150); g.scale(sq, 1); g.rotate(Math.sin(t * 1.4) * 0.03);
      line(g, -40, -70, 0, -96, 2.4); line(g, 40, -70, 0, -96, 2.4);
      shape(g, () => rrP(g, -72, -70, 144, 70, 12), o.open === false ? '#E5534B' : '#77CC81', LW.small);
      ycText(g, o.open === false ? 'CLOSED' : 'OPEN', 0, -33, o.open === false ? 34 : 48, 1000, '#FFFFFF');
      g.restore();
      ellP(g, lx + 16 * sq, D.y + 300, 8, 8); paint(g, P.brass, LW.detail);
    }
    // the bell on its bracket over the door, swinging when it rings
    const bx = D.x + D.w / 2, by = D.y - 22, rg = clamp(o.ring || 0), sw = rg > 0 && rg < 1 ? Math.sin(rg * TAU * 4) * 0.5 * (1 - rg) : 0;
    g.beginPath(); g.moveTo(bx - 50, D.y - 24); g.lineTo(bx - 50, by - 46); g.quadraticCurveTo(bx - 50, by - 64, bx - 26, by - 64); g.lineTo(bx, by - 64); g.lineWidth = 6 + 2 * LW.detail; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#5E6064'; g.stroke();
    g.beginPath(); g.arc(bx - 34, by - 48, 10, 0, TAU * 0.75); g.lineWidth = 3; g.strokeStyle = '#5E6064'; g.stroke();
    g.save(); g.translate(bx, by - 64); g.rotate(sw);
    line(g, 0, 0, 0, 14, 3);
    shape(g, () => { g.beginPath(); g.moveTo(-26, 52); g.quadraticCurveTo(-20, 44, -20, 30); g.bezierCurveTo(-20, 12, -10, 12, 0, 12); g.bezierCurveTo(10, 12, 20, 12, 20, 30); g.quadraticCurveTo(20, 44, 26, 52); g.closePath(); }, P.brass, LW.small, P.brassSh, () => rectP(g, 6, 8, 30, 50));
    ellP(g, Math.sin(sw * 3) * 6, 56, 6, 6); paint(g, P.brassSh, LW.detail);
    g.restore();
    if (rg > 0 && rg < 0.8) { const a = 1 - rg / 0.8; g.save(); g.globalAlpha *= a; g.lineCap = 'round'; for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(bx, by - 34, 46 + i * 20 + rg * 30, sd < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, sd < 0 ? Math.PI * 1.2 : Math.PI * 0.2); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); } g.restore(); }
  }
  function smAnchors() {
    const D = SM_G.door;
    return { stand: { x: 860, y: 905, s: 0.66 }, seller: { x: 860, y: 905 - 224 * 0.66, s: 0.66 }, sellerFloor: { x: 860, y: 905, s: 0.66 }, customer: { x: 760, y: 1000, s: 0.7 },
      door: { x: D.x + D.w / 2, y: 900, s: 0.6 }, enter: { x: 2080, y: 1000, s: 0.7 }, bell: { x: D.x + D.w / 2, y: D.y - 50, s: 1 }, sign: { x: 960, y: 106, s: 1 },
      counter: { x: 850, y: SM_G.counterTop, s: 1 }, coins: { x: 840, y: SM_G.counterTop - 4, s: 1 }, left: { x: 340, y: 1000, s: 0.7 }, center: { x: 960, y: 1000, s: 0.7 }, right: { x: 1600, y: 1000, s: 0.7 } };
  }
  { const shopOld = SETS.shop, shopFrontOld = SETS.shopFront;
    SETS.shop = function (g, o) {
      o = o || {};
      if (!o.mine) {
        const R = shopOld(g, o);
        if (o.sign != null) live(g, camXf(o.cam), (g2) => { for (const px of [700, 1260]) shape(g2, () => rectP(g2, px - 9, 140, 18, 60), '#5E6064', LW.small); smSignDraw(g2, String(o.sign), 980, 106); });
        if (o.sign != null) R.anchors.sign = R.toScreen(980, 106);
        return R;
      }
      const xf = camXf(o.cam);
      blit(g, xf, layer('shop|mine', devRes(g, xf), (lg) => smStatic(lg, o)));
      live(g, xf, (g2) => { smLive(g2, o); smSignDraw(g2, o.sign == null ? '' : String(o.sign), 960, 106); });
      return result(xf, smAnchors(), 1000, 760);
    };
    SETS.shopFront = function (g, o) {
      o = o || {};
      if (!o.mine) return shopFrontOld(g, o);
      const xf = camXf(o.cam);
      blit(g, xf, layer('shopFront|mine', devRes(g, xf), (lg) => { smCounter(lg); smDoorFrame(lg); }), null, { x: 460, y: 340, w: 1000, h: 590 });
      return result(xf, smAnchors(), 1000, 760);
    }; }

  // ---------------------------------------------------------------- MAP WITH A ROUTE (Q02 "how a secret travels", Q04 "destination everywhere", Q05)
  // SETS.mapRoute(g, o): a hand-drawn town map on paper that unrolls left to right with o.t (0..1; 1 default), over a warm ground. On it a
  // river, a lake, roads, blocks of houses, trees, a compass rose. A dotted route runs through five pins: o.stops [{label}] (default YOU,
  // FRIEND, BEDROOM, SISTER, CHURCH; labels 52 px on tags), o.route 0..1 (how much of the route is drawn; default 1; each pin pops in as the
  // route reaches it), o.arrows 0..1 (arrows burst out of the last pin in every direction, past the paper's edge), o.hl (index of a pin to
  // pulse), o.time (s: the pulse). Returns {floorY, anchors: pin1..pin5 ({x, y} = the pin's point on the map, s), center}, pins (the same,
  // as an array), at(u) -> {x, y, a} (a point on the whole route, u 0..1, with its direction: walk the parcel along it), stopU (the u of
  // each pin), tint: null. Camera: o.cam as for the sets.
  const MP = { paper: '#FBEFD4', paperSh: '#EED9B2', edge: '#C9A66E', ink: '#5B4636', water: '#9FD0DF', waterSh: '#86BCCD', road: '#FFF8EA', block: '#F1C99A', blockSh: '#E2B27C', park: '#BBD69A', tree: '#87A26A',
    x0: 150, x1: 1770, y0: 110, y1: 990, pins: [[330, 760], [640, 430], [980, 690], [1300, 390], [1590, 650]] };
  function mpWobble(g, pts, amp, seed) { const r = rng(seed); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], mx = (ax + bx) / 2 + (r() - 0.5) * amp, my = (ay + by) / 2 + (r() - 0.5) * amp; g.quadraticCurveTo(mx, my, bx, by); } }
  function mpContent(g) {
    const P = MP, X0 = P.x0, X1 = P.x1, Y0 = P.y0, Y1 = P.y1;
    // paper with a dashed inner border and a couple of stains
    shape(g, () => rectP(g, X0, Y0, X1 - X0, Y1 - Y0), P.paper, 0, P.paperSh, () => polyP(g, [X0, Y1 - 60, X1, Y1 - 120, X1, Y1, X0, Y1]));
    softFill(g, 30, 'rgba(214,170,110,0.18)', () => ellP(g, 1500, 220, 140, 90)); softFill(g, 30, 'rgba(214,170,110,0.14)', () => ellP(g, 420, 900, 160, 70));
    clipDo(g, () => rectP(g, X0, Y0, X1 - X0, Y1 - Y0), () => {
      // the river and a lake
      g.save(); mpWobble(g, [[X0 - 20, 300], [420, 250], [760, 300], [1100, 220], [1420, 260], [X1 + 20, 200]], 40, 5); g.lineWidth = 62; g.strokeStyle = P.ink; g.stroke(); g.lineWidth = 54; g.strokeStyle = P.water; g.stroke();
      g.setLineDash([24, 30]); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke(); g.restore();
      shape(g, () => { g.beginPath(); g.ellipse(1530, 880, 150, 70, -0.1, 0, TAU); }, P.water, LW.small, P.waterSh, () => ellP(g, 1560, 910, 140, 50), P.ink);
      // roads: a grid that is not quite straight
      const roads = [[[X0 - 20, 560], [600, 580], [1100, 540], [X1 + 20, 520]], [[X0 - 20, 860], [700, 830], [1200, 850], [X1 + 20, 800]], [[480, Y0 - 20], [500, 420], [470, 700], [500, Y1 + 20]], [[1150, Y0 - 20], [1130, 400], [1170, 700], [1140, Y1 + 20]], [[820, 320], [800, 600], [830, Y1 + 20]]];
      roads.forEach((rd, i) => { g.save(); mpWobble(g, rd, 20, 11 + i); g.lineWidth = 40; g.strokeStyle = P.ink; g.stroke(); g.lineWidth = 34; g.strokeStyle = P.road; g.stroke(); g.restore(); });
      // a bridge over the river
      for (const bx of [495, 1140]) { const by = bx < 800 ? 262 : 236; shape(g, () => rectP(g, bx - 30, by - 44, 60, 88), '#E8C99A', LW.detail, null, null, P.ink); line(g, bx - 30, by - 44, bx - 30, by + 44, 4, P.ink); line(g, bx + 30, by - 44, bx + 30, by + 44, 4, P.ink); }
      // blocks of little houses and parks
      const r = rng(77);
      const blocks = [[210, 380, 230, 140], [560, 360, 200, 150], [880, 350, 210, 150], [1220, 330, 230, 150], [1500, 340, 220, 140], [210, 640, 230, 170], [560, 640, 200, 160], [880, 620, 230, 180], [1220, 600, 260, 200], [1520, 580, 200, 170], [210, 900, 230, 70], [600, 900, 160, 70], [900, 900, 200, 70]];
      blocks.forEach(([bx, by, bw, bh], i) => {
        if (i % 5 === 3) { shape(g, () => rrP(g, bx, by, bw, bh, 18), P.park, LW.detail, null, null, P.ink); for (let k = 0; k < 5; k++) { const tx = bx + 30 + r() * (bw - 60), ty = by + 30 + r() * (bh - 60); ellP(g, tx, ty, 18, 18); paint(g, P.tree, 2.4, P.ink); } return; }
        for (let k = 0; k < Math.floor(bw / 62); k++) for (let j = 0; j < Math.max(1, Math.floor(bh / 76)); j++) {
          const hx = bx + 10 + k * 62, hy = by + 12 + j * 76, hw = 46, hh = 40;
          shape(g, () => rectP(g, hx, hy + 14, hw, hh), P.block, 2.6, P.blockSh, () => rectP(g, hx + hw * 0.65, hy + 14, hw * 0.35, hh), P.ink);
          shape(g, () => polyP(g, [hx - 4, hy + 16, hx + hw / 2, hy - 6, hx + hw + 4, hy + 16]), ['#E37F78', '#C98A55', '#7FC4C9'][(k + j + i) % 3], 2.6, null, null, P.ink);
        }
      });
      // trees dotted about
      for (let k = 0; k < 26; k++) { const tx = X0 + 40 + r() * (X1 - X0 - 80), ty = Y0 + 60 + r() * (Y1 - Y0 - 100); if (Math.abs(ty - 560) < 40 || Math.abs(ty - 300) < 60) continue; ellP(g, tx, ty, 14, 14); paint(g, P.tree, 2.2, P.ink); }
      // compass rose
      g.save(); g.translate(1650, 262);
      ellP(g, 0, 0, 62, 62); paint(g, 'rgba(255,248,234,0.9)', 3, P.ink);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); polyP(g, [0, -58, 13, 0, -13, 0]); paint(g, i === 0 ? '#E5534B' : '#FFF8EA', 3, P.ink); g.restore(); }
      ycText(g, 'N', 0, -84, 40, 1000, P.ink); g.restore();
    });
    // the paper's edge: a hand-inked border
    rectP(g, X0, Y0, X1 - X0, Y1 - Y0); paint(g, null, LW.frame, P.ink);
    g.save(); g.setLineDash([18, 14]); rectP(g, X0 + 22, Y0 + 22, X1 - X0 - 44, Y1 - Y0 - 44); g.lineWidth = 3; g.strokeStyle = P.edge; g.stroke(); g.restore();
  }
  function mpRoute() {
    // a smooth path through the pins (Catmull-Rom as beziers), sampled to a polyline with its running length
    const p = MP.pins, pts = [], stopIdx = [0];
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 5, p1[1] + (p2[1] - p0[1]) / 5], c2 = [p2[0] - (p3[0] - p1[0]) / 5, p2[1] - (p3[1] - p1[1]) / 5];
      for (let k = i ? 1 : 0; k <= 40; k++) { const u = k / 40, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3; pts.push([a * p1[0] + b * c1[0] + c * c2[0] + d * p2[0], a * p1[1] + b * c1[1] + c * c2[1] + d * p2[1]]); }
      stopIdx.push(pts.length - 1);
    }
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = L[L.length - 1];
    const at = (u) => { const d = clamp(u) * total; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); const x = lerp(pts[i - 1][0], pts[i][0], f), y = lerp(pts[i - 1][1], pts[i][1], f); return { x, y, a: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) }; };
    return { pts, L, total, at, stopU: stopIdx.map(i => L[i] / total) };
  }
  let MP_ROUTE = null;
  function mpPin(g, x, y, k, hl) {
    if (k <= 0) return; const e = easeOutBack(clamp(k / 0.6)), s = e * (1 + 0.12 * hl);
    g.save(); g.translate(x, y); g.scale(s, s);
    ellP(g, 0, 0, 22, 8); g.fillStyle = 'rgba(70,40,20,0.3)'; g.fill();
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-14, -26, -38, -46, -38, -76); g.arc(0, -76, 38, Math.PI, 0); g.bezierCurveTo(38, -46, 14, -26, 0, 0); g.closePath(); paint(g, '#E5534B', LW.small);
    ellP(g, 0, -78, 15, 15); paint(g, '#FFFFFF', LW.detail);
    g.restore();
  }
  function mpTag(g, x, y, text, k, below) {
    if (k <= 0 || !text) return; const px = 52, tw = ycMeasure(g, text, px, 1000) + 44, th = 76, e = easeOutBack(clamp((k - 0.2) / 0.6)); if (e <= 0) return;
    const ty = below ? y + 30 : y - 128 - th;
    g.save(); g.translate(x, ty + th / 2); g.scale(e, e); g.rotate(below ? 0.02 : -0.02);
    cardShadow(g, () => rrP(g, -tw / 2, -th / 2, tw, th, 16), 6, 8, 0.2);
    shape(g, () => rrP(g, -tw / 2, -th / 2, tw, th, 16), '#FFFFFF', LW.small, '#F1EBE2', () => rectP(g, -tw / 2, th / 2 - 16, tw, 16));
    ycText(g, text, 0, 3, px, 1000, MP.ink);
    g.restore();
  }
  SETS.mapRoute = function (g, o) {
    o = o || {}; const xf = camXf(o.cam), P = MP, t = o.t == null ? 1 : clamp(o.t), R = MP_ROUTE || (MP_ROUTE = mpRoute());
    const stops = o.stops || [{ label: 'YOU' }, { label: 'FRIEND' }, { label: 'BEDROOM' }, { label: 'SISTER' }, { label: 'CHURCH' }];
    blit(g, xf, layer('mapground', 1, (lg) => { lg.fillStyle = '#E2B888'; lg.fillRect(0, 0, W, H); overlay(lg, 'multiply', () => { const gr = lg.createRadialGradient(W / 2, H * 0.46, H * 0.35, W / 2, H * 0.5, H * 1.05); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#D9B48C'); lg.fillStyle = gr; lg.fillRect(0, 0, W, H); }); }));
    const e = easeOutCubic(t), revX = P.x0 + (P.x1 - P.x0) * e;
    if (t > 0) {
      g.save(); g.transform(xf.z, 0, 0, xf.z, xf.ox, xf.oy); cardShadow(g, () => rectP(g, P.x0, P.y0, revX - P.x0, P.y1 - P.y0), 14, 18, 0.25); g.restore();
      g.save(); { const m = g.getTransform ? g.getTransform() : null; g.transform(xf.z, 0, 0, xf.z, xf.ox, xf.oy); g.beginPath(); g.rect(P.x0 - 40, P.y0 - 40, revX - P.x0 + 40, P.y1 - P.y0 + 80); if (m) g.setTransform(m); else g.setTransform(1, 0, 0, 1, 0, 0); } g.clip();
      blit(g, xf, layer('mapcontent', devRes(g, xf), (lg) => mpContent(lg)));
      g.restore();
    }
    const route = o.route == null ? 1 : clamp(o.route), arrows = clamp(o.arrows || 0), time = o.time || 0;
    live(g, xf, (g2) => {
      g2.save(); if (t < 1) { g2.beginPath(); g2.rect(P.x0 - 200, P.y0 - 200, revX - P.x0 + 200, P.y1 - P.y0 + 400); g2.clip(); }
      // the dotted route
      if (route > 0) { const flat = []; R.pts.forEach(p => flat.push(p[0], p[1])); g2.save(); g2.setLineDash([0.1, 30]); g2.lineCap = 'round'; partialLine(g2, flat, route); g2.lineWidth = 20; g2.strokeStyle = '#FFF8EA'; g2.stroke(); partialLine(g2, flat, route); g2.lineWidth = 13; g2.strokeStyle = '#D9483E'; g2.stroke(); g2.restore(); }
      // arrows bursting out of the last pin
      if (arrows > 0) {
        const [ex, ey] = P.pins[P.pins.length - 1], n = 12, r = rng(19);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + 0.2, len = (330 + r() * 330) * easeOutCubic(arrows), bend = (r() - 0.5) * 0.45, col = i % 2 ? '#D9483E' : '#2F7280';
          const sx = ex + Math.cos(a) * 60, sy = ey - 70 + Math.sin(a) * 60, mx = sx + Math.cos(a + bend) * len * 0.55, my = sy + Math.sin(a + bend) * len * 0.55, tx = sx + Math.cos(a) * len, ty = sy + Math.sin(a) * len;
          if (len < 20) continue;
          g2.save(); g2.beginPath(); g2.moveTo(sx, sy); g2.quadraticCurveTo(mx, my, tx, ty); g2.setLineDash([26, 18]); g2.lineCap = 'round'; g2.lineWidth = 16; g2.strokeStyle = INK; g2.stroke(); g2.lineWidth = 10; g2.strokeStyle = col; g2.stroke(); g2.restore();
          const ha = Math.atan2(ty - my, tx - mx); g2.save(); g2.translate(tx, ty); g2.rotate(ha); polyP(g2, [18, 0, -22, -20, -14, 0, -22, 20]); paint(g2, col, 4); g2.restore();
        }
      }
      g2.restore();
      // pins and tags (a pin pops when the route reaches it)
      P.pins.forEach(([px, py], i) => {
        if (px > revX + 10) return;
        const k = clamp((route - R.stopU[i] + 0.06) / 0.06), hl = o.hl === i ? 0.5 + 0.5 * Math.sin(time * TAU * 1.5) : 0;
        mpPin(g2, px, py, k, hl); mpTag(g2, px, py, (stops[i] && stops[i].label) || '', k, i % 2 === 1 ? false : true);
      });
      // the roll at the unrolling edge
      if (t < 1) {
        const rw = 64 * (1 - 0.4 * e);
        shape(g2, () => rrP(g2, revX - rw / 2, P.y0 - 24, rw, P.y1 - P.y0 + 48, rw / 2), P.paper, LW.frame, P.paperSh, () => rectP(g2, revX, P.y0 - 30, rw, P.y1 - P.y0 + 60), P.ink);
        line(g2, revX - rw * 0.15, P.y0 + 20, revX - rw * 0.15, P.y1 - 20, 3, rgba(P.ink, 0.4));
      }
    });
    const anchors = { center: { x: 960, y: 550, s: 1 } };
    P.pins.forEach(([px, py], i) => { anchors['pin' + (i + 1)] = { x: px, y: py, s: 1, label: (stops[i] && stops[i].label) || '' }; });
    const res = result(xf, anchors, P.y1, P.y0);
    res.pins = P.pins.map((p, i) => res.anchors['pin' + (i + 1)]);
    res.at = (u) => { const q = R.at(u); return { x: q.x * xf.z + xf.ox, y: q.y * xf.z + xf.oy, a: q.a }; };
    res.stopU = R.stopU.slice();
    return res;
  };

  // ---------------------------------------------------------------- CARDS for this video: SETS.<card>(g, x, y, scale, o) (or (g, o) with o.x, o.y, o.scale)
  // As the You've Changed cards: o.k 0..1 pops in (1..2 out), o.rot, o.t the card's action, o.time (s) idle motion, and the card grows so
  // titles stay >= 64 px and lines >= 48 px on screen (o.minText: 0 / o.prop: true turns that off). Each returns its rect {x, y, w, h}.
  function parcelIcon(g, x, y, s) {   // a plain cardboard box (no face: the parcel character is the Characters kit's)
    g.save(); g.translate(x, y); g.scale(s, s);
    shape(g, () => polyP(g, [-44, -26, 44, -26, 56, -44, -32, -44]), C.boxTop, 4);
    shape(g, () => polyP(g, [44, -26, 56, -44, 56, 30, 44, 46]), C.boxSh, 4);
    shape(g, () => rectP(g, -44, -26, 88, 72), C.box, 4, C.boxSh, () => rectP(g, 26, -26, 18, 72));
    rectP(g, -8, -26, 16, 30); paint(g, C.tape, 2.5); polyP(g, [-8, -26, 8, -26, 18, -44, 2, -44]); paint(g, C.tape, 2.5);
    g.restore();
  }
  const TRACK_STOPS = [{ label: 'ACCEPTED' }, { label: 'BEDROOM', time: '10:40 PM' }, { label: 'DEPARTED' }, { label: 'OUT FOR DELIVERY' }, { label: 'DELIVERED' }];
  // tracking update: o.lit 0..5 (stops lit one by one; a fraction is the next one arriving; the newest pulses with o.time), o.stops
  // [{label, time}] (default ACCEPTED, BEDROOM 10:40 PM, DEPARTED, OUT FOR DELIVERY, DELIVERED), o.title ('TRACKING UPDATE', 72 px; labels
  // 60 px, times 48 px), o.stamp (text, e.g. 'CONTENTS\nCHANGED': a red rubber stamp slams on; o.stampK 0..1), o.seal (true or text:
  // a '100%' rosette by the first stop; o.sealK), o.empty: true (no stops: STATUS / NOTHING TO TRACK and an empty dotted box), o.wide
  // (true: the wider card a stamp needs, 420 px more, so it sits beside the labels: pass it on every update for one width throughout).
  // Returns the rect and rows [{x, y}] (each stop's dot, caller coordinates).
  SETS.tracking = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const stops = o.stops || TRACK_STOPS, title = o.title == null ? 'TRACKING UPDATE' : String(o.title), TF = 72, LF = 60, SF = 48, rowH = 148;
    const lw0 = Math.max(...stops.map(st => ycMeasure(g, st.label || '', LF, 1000) + (st.time ? ycMeasure(g, st.time, SF, 900) + 50 : 0)));
    const wide = !!(o.wide || o.stamp) && !o.empty, w = Math.max(1040, ycMeasure(g, title, TF, 1000) + 260, lw0 + 280 + (wide ? 420 : 0)), h = o.empty ? 760 : 200 + stops.length * rowH + 30;
    const M0 = g.getTransform ? g.getTransform() : null;
    const st0 = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, LF, TF); if (!st0) return null;
    const x0 = -w / 2, y0 = -h / 2, lit = o.lit == null ? 0 : clamp(o.lit, 0, stops.length), time = o.time || 0, rows = [];
    paperCard(g, x0, y0, w, h, { band: '#2F4F5E', bandH: 150, fill: '#FFFFFF', sh: '#F0F2F2' });
    parcelIcon(g, x0 + 96, y0 + 82, 0.95);
    spaced(g, 3); ycText(g, title, x0 + 170, y0 + 78, TF, 1000, '#FFFFFF', 'left'); spaced(g, 0);
    if (o.empty) {
      const cy = y0 + 150 + (h - 150) / 2 - 10;
      g.save(); g.setLineDash([22, 18]); rrP(g, -110, cy - 230, 220, 170, 18); g.lineWidth = 7; g.strokeStyle = '#B9C3C8'; g.stroke(); g.restore();
      ycText(g, '?', 0, cy - 140, 96, 1000, '#B9C3C8');
      ycText(g, o.statusLabel == null ? 'STATUS' : o.statusLabel, 0, cy + 10, 52, 900, '#7A8A8C');
      ycText(g, o.emptyText == null ? 'NOTHING TO TRACK' : o.emptyText, 0, cy + 100, TF, 1000, '#2F7280');
    } else {
      const lx = x0 + 120, ly0 = y0 + 150 + 30 + rowH / 2;
      // the line between dots: grey, filling green as stops light
      for (let i = 0; i < stops.length - 1; i++) {
        const a = ly0 + i * rowH, b = a + rowH; line(g, lx, a, lx, b, 14, '#E3E6E8');
        const f = clamp(lit - i - 1); if (f > 0) line(g, lx, a, lx, a + (b - a) * easeOutCubic(f), 14, C.bubGreen);
      }
      stops.forEach((sp, i) => {
        const cy = ly0 + i * rowH, k = clamp(lit - i), newest = k > 0 && (i === Math.ceil(lit) - 1), p = newest ? 0.5 + 0.5 * Math.sin(time * TAU * 1.4) : 0;
        rows.push(localToCaller(g, M0, lx, cy));
        if (newest) softEll(g, lx, cy, 70 + 12 * p, 70 + 12 * p, 'rgba(119,204,129,' + (0.35 + 0.25 * p).toFixed(3) + ')');
        ellP(g, lx, cy, 34, 34); paint(g, '#FFFFFF', LW.small, k > 0 ? INK : '#B9C3C8');
        if (k > 0) { g.save(); g.translate(lx, cy); const e = easeOutBack(clamp(k / 0.6)) * (1 + 0.08 * p); g.scale(e, e); ellP(g, 0, 0, 34, 34); paint(g, C.bubGreen, LW.small); partialLine(g, [-15, 0, -4, 12, 16, -10], clamp((k - 0.2) / 0.6)); g.lineWidth = 8; g.strokeStyle = '#FFFFFF'; g.stroke(); g.restore(); }
        const col = k > 0 ? INK : '#B9B2A8', tx = lx + 76;
        ycText(g, sp.label || '', tx, cy + 4, LF, 1000, col, 'left');
        if (sp.time) ycText(g, sp.time, x0 + w - 60, cy + 4, SF, 900, k > 0 ? '#2F7280' : '#C9C2B8', 'right');
        if (i < stops.length - 1) line(g, tx, cy + rowH / 2, x0 + w - 50, cy + rowH / 2, 2, '#ECEFF0');
      });
    }
    if (o.seal) { const sk = o.sealK == null ? 1 : clamp(o.sealK); if (sk > 0) {
      const sx = x0 + w - 190, sy = o.empty ? y0 + 300 : y0 + 150 + 30 + rowH / 2, e = easeOutBack(clamp(sk / 0.6)), txt = o.seal === true ? '100%' : String(o.seal);
      g.save(); g.translate(sx, sy); g.scale(e, e); g.rotate(0.14);
      g.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = i % 2 ? 98 : 110; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); paint(g, '#F4BF54', LW.small);
      ellP(g, 0, 0, 80, 80); paint(g, '#FFE08A', LW.detail); ellP(g, 0, 0, 70, 70); paint(g, null, 2.5, '#C9962F');
      ycText(g, txt, 0, 4, txt.length > 4 ? 44 : 56, 1000, '#7A4A10');
      g.restore(); } }
    if (o.stamp) stampBlock(g, o.empty ? 0 : w / 2 - 280, o.empty ? y0 + 300 : y0 + h - 30 - rowH * 0.62, String(o.stamp), o.stampK == null ? 1 : clamp(o.stampK), { size: 80, rot: -0.14 });
    return cardDone(g, st0, w, h, { rows });
  };
  // vault door: a round steel door in a wall that swings shut with o.t (0 open, the dark vault inside; 1 shut with a clunk), o.spin 0..1
  // (the wheel spins and the door swings open far too easily, papers flying out), o.label (a brass plate over it, 64 px; none by default)
  SETS.vault = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 980, h = 940, R = 350, label = o.label ? String(o.label) : '';
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, label ? 64 : 0, label ? 64 : 0); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2, cy = label ? 50 : 0, t = o.t == null ? 1 : clamp(o.t), spin = clamp(o.spin || 0);
    // the wall, the frame ring, the vault inside
    cardShadow(g, () => rrP(g, x0, y0, w, h, 30), 14, 18);
    shape(g, () => rrP(g, x0, y0, w, h, 30), '#B9C0C8', LW.frame, '#A5ADB6', () => polyP(g, [x0, y0 + h - 80, x0 + w, y0 + h - 160, x0 + w, y0 + h, x0, y0 + h]));
    g.strokeStyle = 'rgba(80,90,100,0.25)'; g.lineWidth = 3; g.beginPath(); for (let yy = y0 + 90; yy < y0 + h; yy += 90) { g.moveTo(x0 + 10, yy); g.lineTo(x0 + w - 10, yy); } g.stroke();
    ellP(g, 0, cy, R + 40, R + 40); paint(g, '#8E99A4', LW.big); ellP(g, 0, cy, R + 4, R + 4); paint(g, '#2A2F36', LW.small);
    clipDo(g, () => ellP(g, 0, cy, R, R), () => {
      for (const sy of [-120, 0, 120]) { rectP(g, -R, cy + sy + 40, 2 * R, 16); paint(g, '#4A525C', 0); }
      for (const [bx, by] of [[-120, -70], [-40, -70], [80, 50], [-90, 50], [130, -70]]) { shape(g, () => rectP(g, bx - 30, cy + by - 30, 60, 70), '#E9B949', 3, '#C9962F', () => rectP(g, bx + 10, cy + by - 30, 20, 70)); }
      softEll(g, 0, cy, R * 0.9, R * 0.8, 'rgba(255,220,120,0.18)');
    });
    if (label) { shape(g, () => rrP(g, -ycMeasure(g, label, 64, 1000) / 2 - 50, y0 + 26, ycMeasure(g, label, 64, 1000) + 100, 96, 14), '#E9B949', LW.small, '#C9962F', () => rectP(g, -400, y0 + 98, 800, 24)); spaced(g, 6); ycText(g, label, 3, y0 + 76, 64, 1000, '#5A3A10'); spaced(g, 0); }
    // papers flying out when it spins open
    const openFromSpin = easeOutCubic(clamp((spin - 0.15) / 0.35)), shut = easeInCubic(t), open = Math.max(1 - shut, openFromSpin);
    if (spin > 0.3) { const r = rng(57); for (let i = 0; i < 16; i++) { const u = clamp((spin - 0.3 - r() * 0.25) / 0.45); if (u <= 0) { r(); r(); r(); continue; } const a = -Math.PI * (0.1 + 0.8 * r()), d = (200 + r() * 520) * easeOutCubic(u), px = Math.cos(a) * d * 1.2 + 60, py = cy + Math.sin(a) * d + 400 * u * u * 0.6, rot = (r() - 0.5) * 6 * u; g.save(); g.translate(px, py); g.rotate(rot); shape(g, () => rectP(g, -36, -46, 72, 92), '#FFFFFF', 3, '#EEF0F2', () => rectP(g, 10, -46, 26, 92)); for (let l = 0; l < 4; l++) line(g, -24, -26 + l * 16, 20 - (l === 3 ? 20 : 0), -26 + l * 16, 4, '#C9C2B5'); g.restore(); } }
    // the door: hinged on the left of the ring; it squashes toward the hinge as it opens (a cos of the swing), its edge showing
    const ang = open * Math.PI * 0.46, sx = Math.max(0.04, Math.cos(ang)), hx = -R - 20, edge = Math.sin(ang) * 70;
    const jolt = t > 0.92 && t < 1 ? Math.sin((t - 0.92) / 0.08 * Math.PI * 3) * 6 : 0;
    g.save(); g.translate(hx + jolt, cy); g.scale(sx, 1); g.translate(R + 20, 0);
    if (edge > 2) { g.save(); g.scale(1 / sx, 1); rectP(g, -(R + 20) * sx - edge, -R * 0.96, edge, R * 1.92); g.restore(); }
    ellP(g, 0, 0, R + 16, R + 16); paint(g, '#C9D1D8', LW.frame);
    ellP(g, 0, 0, R - 30, R - 30); paint(g, '#B2BCC5', LW.small);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ellP(g, Math.cos(a) * (R - 4), Math.sin(a) * (R - 4), 12, 12); paint(g, '#8E99A4', 2.5); }
    // the wheel (spins with o.spin, turns a quarter as it shuts)
    g.save(); g.rotate(spin * TAU * 3 + shut * Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.save(); g.rotate(a); shape(g, () => rrP(g, -10, -170, 20, 170, 8), '#8E99A4', LW.small); ellP(g, 0, -176, 22, 22); paint(g, '#E9B949', LW.small); g.restore(); }
    ellP(g, 0, 0, 110, 110); g.lineWidth = 26 + 2 * LW.small; g.strokeStyle = INK; g.stroke(); g.lineWidth = 26; g.strokeStyle = '#A3AEB8'; g.stroke();
    ellP(g, 0, 0, 44, 44); paint(g, '#E9B949', LW.small); ellP(g, 0, 0, 16, 16); paint(g, '#C9962F', LW.detail);
    g.restore();
    polyP(g, [-R * 0.55, -R * 0.7, -R * 0.35, -R * 0.78, R * 0.1, R * 0.8, -R * 0.1, R * 0.86]); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    g.restore();
    // hinges
    for (const hy of [-200, 200]) shape(g, () => rrP(g, hx - 30, cy + hy - 40, 50, 80, 10), '#8E99A4', LW.small, '#6F7A86', () => rectP(g, hx - 6, cy + hy - 40, 26, 80));
    // the clunk
    if (t > 0.9 && t < 1 && spin <= 0) { const a = 1 - (t - 0.9) / 0.1; g.save(); g.globalAlpha *= a; g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const b = i / 10 * TAU; line(g, Math.cos(b) * (R + 70), cy + Math.sin(b) * (R + 70), Math.cos(b) * (R + 120), cy + Math.sin(b) * (R + 120), 10); } g.restore(); }
    return cardDone(g, st, w, h);
  };
  // line-up wall: a police line-up height wall, centred on (x, y) (default 960, 540: the whole frame), lines every 6 inches, labels 5 FT
  // to 7 FT (52 px) at both edges, numbers over each place (o.numbers false hides them). o.n places (5). The figures are the Engine's:
  // returns {x, y, w, h, floorY, anchors: slot1..slotN {x, y (the floor), s (0.8: a 5 ft 7 adult)}} in caller coordinates.
  SETS.lineup = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 1920, h = 1080, n = o.n || 5, FL = 400, FT = 115;
    const M0 = g.getTransform ? g.getTransform() : null;
    const st = cardIn(g, Object.assign({ k: 1 }, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, 52, 0); if (!st) return null;
    rectP(g, -w / 2, -h / 2, w, FL + h / 2); paint(g, '#B8C7D3', 0);
    softFill(g, 60, 'rgba(255,255,255,0.35)', () => ellP(g, 0, -120, 800, 420));
    for (let i = 0; i <= 8; i++) {
      const yy = FL - (4 * FT + i * FT / 2) * 1, major = i % 2 === 0;
      line(g, -w / 2, yy, w / 2, yy, major ? 6 : 3, major ? '#2B3A46' : 'rgba(43,58,70,0.55)');
      if (major) { const ft = 4 + i / 2, lab = ft + ' FT'; if (ft >= 5) { ycText(g, lab, -w / 2 + 40, yy - 34, 52, 1000, '#2B3A46', 'left'); ycText(g, lab, w / 2 - 40, yy - 34, 52, 1000, '#2B3A46', 'right'); } }
    }
    rectP(g, -w / 2, FL, w, h / 2 - FL); paint(g, '#8E8A86', 0); line(g, -w / 2, FL, w / 2, FL, LW.big);
    rectP(g, -w / 2, FL + 8, w, 20); paint(g, 'rgba(0,0,0,0.12)', 0);
    const anchors = {}, gap = (w - 400) / n;
    for (let i = 0; i < n; i++) {
      const sx = -w / 2 + 200 + gap * (i + 0.5);
      if (o.numbers !== false) { ellP(g, sx, -h / 2 + 90, 46, 46); paint(g, '#FFFFFF', LW.small); ycText(g, String(i + 1), sx, -h / 2 + 94, 64, 1000, '#2B3A46'); }
      g.save(); g.setLineDash([16, 14]); line(g, sx - 80, FL + 40, sx + 80, FL + 40, 5, '#F4BF54'); g.restore();
      const a = localToCaller(g, M0, sx, FL); anchors['slot' + (i + 1)] = { x: a.x, y: a.y, s: 0.8 * a.k };
    }
    const fl = localToCaller(g, M0, 0, FL);
    return cardDone(g, st, w, h, { floorY: fl.y, anchors, tint: null });
  };
  // a number card held up (for the line-up): (x, y) = its centre; o.color
  SETS.placard = function (g, x, y, text, s, o) {
    o = o || {}; refresh(); s = s || 1; const t = String(text == null ? '1' : text), tw = Math.max(150, ycMeasure(g, t, 80, 1000) + 60);
    g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.rot || 0); g.lineJoin = 'round';
    shape(g, () => rrP(g, -tw / 2, -60, tw, 120, 12), o.color || '#FFFFFF', LW.small, '#E3E6E8', () => rectP(g, -tw / 2, 30, tw, 30));
    ycText(g, t, 0, 4, 80, 1000, '#2B3A46'); g.restore();
  };
  // bus stop sign: (x, y) = the FOOT of the pole; a round sign with a little bus, a plate o.text ('LAST STOP', 64 px), o.time sways it
  SETS.busStop = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const text = o.text == null ? 'LAST STOP' : String(o.text), rowsT = text.split('\n'), tw = Math.max(...rowsT.map(r => ycMeasure(g, r, 64, 1000))) + 70, ph = 40 + rowsT.length * 74, poleH = 560;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 900, 64, 64); if (!st) return null;
    const sway = Math.sin((o.time || 0) * 1.7) * 0.02;
    softEll(g, 0, 4, (80) * 1.15, (12) * 1.6, 'rgba(70,40,20,0.3)');
    shape(g, () => rrP(g, -46, -16, 92, 20, 6), '#5E6064', LW.small);
    g.save(); g.rotate(sway);
    shape(g, () => rectP(g, -11, -poleH, 22, poleH - 10), '#8E99A4', LW.small, '#6F7A86', () => rectP(g, 2, -poleH, 9, poleH));
    const py = -poleH + 150;
    shape(g, () => rrP(g, -tw / 2, py, tw, ph, 18), '#2F7280', LW.big, '#26605F', () => rectP(g, -tw / 2, py + ph - 18, tw, 18));
    rrP(g, -tw / 2 + 10, py + 10, tw - 20, ph - 20, 12); paint(g, null, 3, 'rgba(255,255,255,0.6)');
    rowsT.forEach((r, i) => { spaced(g, 3); ycText(g, r, 2, py + 20 + 37 + i * 74 + 4, 64, 1000, '#FFFFFF'); spaced(g, 0); });
    ellP(g, 0, -poleH + 60, 88, 88); paint(g, '#FFFFFF', LW.big); ellP(g, 0, -poleH + 60, 74, 74); paint(g, null, 8, '#E5534B');
    const bx = 0, by = -poleH + 64; shape(g, () => rrP(g, bx - 40, by - 32, 80, 56, 10), '#F4BF54', 3.5); rectP(g, bx - 32, by - 24, 64, 20); paint(g, '#BFE3F2', 2.5); for (const wx of [-22, 22]) { ellP(g, bx + wx, by + 26, 9, 9); paint(g, '#3D3F48', 2.5); }
    g.restore();
    const rr = cardDone(g, st, tw + 40, poleH + 60); return Object.assign(rr, { y: st.y - (poleH + 30) * st.sc });
  };
  // newspaper: o.masthead ('LOCAL NEWS'), o.headline ('LOCAL SHOP OPENS', 76 px, wraps to two lines), o.picture (false: an empty slot;
  // default a drawing of a little shop with a ribbon), o.kicker (a strap over the headline, 48 px, e.g. 'SIX MONTHS ON'). Returns the rect
  // and picture {x, y, w, h} (caller coordinates: draw a portrait into it).
  SETS.newspaper = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const mast = o.masthead == null ? 'LOCAL NEWS' : String(o.masthead), head = o.headline == null ? 'LOCAL SHOP OPENS' : String(o.headline), HF = 76;
    const w = Math.max(860, Math.min(1300, ycMeasure(g, head, HF, 1000) + 120)), M0 = g.getTransform ? g.getTransform() : null;
    g.save(); g.font = font(1000, HF); const hl = wrap(g, head, w - 100); g.restore();
    const h = 360 + hl.length * 86 + 380 + (o.kicker ? 60 : 0);
    const st = cardIn(g, o, 960, 540, 48, HF); if (!st) return null;
    const x0 = -w / 2, y0 = -h / 2;
    cardShadow(g, () => rectP(g, x0, y0, w, h), 14, 18);
    shape(g, () => rectP(g, x0, y0, w, h), '#FAF6EC', LW.frame, '#EFE8D8', () => polyP(g, [x0 + w / 2, y0, x0 + w, y0, x0 + w, y0 + h, x0 + w / 2, y0 + h]));
    line(g, x0 + w / 2, y0 + 8, x0 + w / 2, y0 + h - 8, 2, 'rgba(120,100,70,0.25)');
    spaced(g, 4); ycText(g, mast, 0, y0 + 74, 72, 1000, '#2B2B2B'); spaced(g, 0);
    line(g, x0 + 40, y0 + 126, x0 + w - 40, y0 + 126, 6, '#2B2B2B'); line(g, x0 + 40, y0 + 140, x0 + w - 40, y0 + 140, 2.5, '#2B2B2B');
    let yy = y0 + 180;
    if (o.kicker) { ycText(g, String(o.kicker), x0 + 50, yy + 10, 48, 900, '#B9473F', 'left'); yy += 60; }
    hl.forEach((l, i) => ycText(g, l, x0 + 50, yy + 40 + i * 86, HF, 1000, '#1c1c1c', 'left'));
    yy += hl.length * 86 + 30;
    const pic = { x: x0 + 50, y: yy, w: w * 0.56, h: 300 };
    rectP(g, pic.x, pic.y, pic.w, pic.h); paint(g, '#E9E3D6', LW.small);
    if (o.picture !== false) clipDo(g, () => rectP(g, pic.x, pic.y, pic.w, pic.h), () => {
      const cx = pic.x + pic.w / 2, base = pic.y + pic.h - 30, gw = pic.w * 0.62;
      g.fillStyle = '#D8D0C0'; g.fillRect(pic.x, base, pic.w, 40);
      shape(g, () => rectP(g, cx - gw / 2, base - 170, gw, 170), '#BCB4A6', 3, '#A9A194', () => rectP(g, cx + gw / 2 - 30, base - 170, 30, 170));
      shape(g, () => rectP(g, cx - gw / 2 - 16, base - 200, gw + 32, 34), '#8E877C', 3);
      shape(g, () => rectP(g, cx - gw / 2 + 20, base - 130, gw * 0.5, 80), '#E9E3D6', 3);
      shape(g, () => rectP(g, cx + gw * 0.12, base - 140, gw * 0.24, 140), '#8E877C', 3);
      line(g, cx - gw / 2 - 30, base - 60, cx + gw / 2 + 30, base - 60, 8, '#5E5A55'); ellP(g, cx, base - 60, 14, 10); paint(g, '#5E5A55', 2.5);
    });
    const pr = localToCaller(g, M0, pic.x, pic.y), picture = { x: pr.x, y: pr.y, w: pic.w * pr.k, h: pic.h * pr.k };
    // columns of grey text bars
    const r = rng(303), bar = (bx, by, bw) => { rrP(g, bx, by, bw, 13, 6); g.fillStyle = '#B8B0A2'; g.fill(); };
    for (let i = 0; i < 9; i++) bar(pic.x + pic.w + 30, pic.y + 8 + i * 33, (x0 + w - 50) - (pic.x + pic.w + 30) - (i % 4 === 3 ? 60 : r() * 30));
    for (let c = 0; c < 2; c++) for (let i = 0; i < 2; i++) bar(x0 + 50 + c * (w - 100) / 2, pic.y + pic.h + 26 + i * 33, (w - 140) / 2 - (r() * 40));
    return cardDone(g, st, w, h, { picture });
  };
  // balance scales: o.tilt -1..1 (left pan down .. right pan down; 0 level), o.left ('NOTHING\nTO GAIN'), o.right ('NOTHING\nTO LOSE')
  // on plaques under the pans (52 px), a small dial at the pivot reads zero when level. o.time: a little settling bob.
  SETS.scales = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const L = (o.left == null ? 'NOTHING\nTO GAIN' : String(o.left)).split('\n'), Rr = (o.right == null ? 'NOTHING\nTO LOSE' : String(o.right)).split('\n'), LF = 52;
    const pw = Math.max(320, ...L.concat(Rr).map(l => ycMeasure(g, l, LF, 1000) + 60)), arm = Math.max(380, pw / 2 + 200), w = 2 * arm + pw + 40, h = 900;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 540, LF, 0); if (!st) return null;
    const tilt = clamp(o.tilt || 0, -1, 1) * 0.22 + Math.sin((o.time || 0) * 2.2) * 0.01, py = -h / 2 + 180;
    // base and post
    softEll(g, 0, h / 2 - 20, (260) * 1.15, (20) * 1.6, 'rgba(70,40,20,0.3)');
    shape(g, () => { g.beginPath(); g.moveTo(-220, h / 2 - 20); g.quadraticCurveTo(-200, h / 2 - 110, 0, h / 2 - 116); g.quadraticCurveTo(200, h / 2 - 110, 220, h / 2 - 20); g.closePath(); }, '#C98A3E', LW.big, '#A96F2E', () => rectP(g, 40, h / 2 - 130, 200, 120));
    shape(g, () => rectP(g, -18, py, 36, h / 2 - 110 - py), '#E9B949', LW.big, '#C9962F', () => rectP(g, 4, py, 14, h));
    // the beam, the pans on chains
    const ends = [-1, 1].map(sd => ({ x: Math.cos(tilt) * sd * arm, y: py + Math.sin(tilt) * sd * arm }));
    g.save(); g.translate(0, py); g.rotate(tilt); shape(g, () => rrP(g, -arm - 20, -14, 2 * arm + 40, 28, 14), '#E9B949', LW.big, '#C9962F', () => rectP(g, -arm - 20, 2, 2 * arm + 40, 12)); g.restore();
    ends.forEach((e, i) => {
      const panY = e.y + 250, lab = i ? Rr : L;
      for (const sd of [-1, 1]) line(g, e.x, e.y, e.x + sd * 130, panY, 4, '#7A6A50');
      shape(g, () => { g.beginPath(); g.moveTo(e.x - 160, panY); g.lineTo(e.x + 160, panY); g.quadraticCurveTo(e.x + 140, panY + 70, e.x, panY + 74); g.quadraticCurveTo(e.x - 140, panY + 70, e.x - 160, panY); g.closePath(); }, '#E9B949', LW.big, '#C9962F', () => ellP(g, e.x + 70, panY + 50, 110, 40));
      ellP(g, e.x, e.y, 14, 14); paint(g, '#C9962F', LW.small);
      // the plaque hangs under the pan
      const ph = 30 + lab.length * 62, top = panY + 110;
      line(g, e.x, panY + 72, e.x, top, 3, '#7A6A50');
      shape(g, () => rrP(g, e.x - pw / 2, top, pw, ph, 14), '#FFF8EC', LW.small, '#EFE2CC', () => rectP(g, e.x - pw / 2, top + ph - 16, pw, 16));
      lab.forEach((l, j) => ycText(g, l, e.x, top + 15 + 31 + j * 62 + 2, LF, 1000, INK));
    });
    // pivot cap and the dial
    ellP(g, 0, py, 30, 30); paint(g, '#F4D58E', LW.small);
    const dy = py + 120; g.beginPath(); g.arc(0, dy, 70, Math.PI, 0); g.closePath(); paint(g, '#FFFFFF', LW.small);
    for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.35; line(g, Math.cos(a) * 52, dy + Math.sin(a) * 52, Math.cos(a) * 64, dy + Math.sin(a) * 64, i ? 3 : 6, i ? '#9AA3AA' : '#2F7280'); }
    g.save(); g.translate(0, dy); g.rotate(tilt * 2.4); line(g, 0, 0, 0, -56, 6, '#E5534B'); g.restore(); ellP(g, 0, dy, 8, 8); paint(g, INK, 0);
    return cardDone(g, st, w, h);
  };
  // desk drawer: o.t 0..1: 0-0.55 the drawer slides shut (o.content(g, x, y, s) draws what is inside, e.g. the parcel, at the drawer's
  // floor centre in card space, before the front covers it), 0.6-0.8 a padlock drops onto the hasp and clicks shut, 0.8-1 its key turns and
  // comes out. Returns the rect and inside {x, y, w, h} (the open drawer, caller coordinates).
  SETS.drawer = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 1100, h = 720, M0 = g.getTransform ? g.getTransform() : null;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 560, 0, 0); if (!st) return null;
    const t = o.t == null ? 1 : clamp(o.t), shut = easeInCubic(clamp(t / 0.55)), slam = t >= 0.55 && t < 0.62 ? Math.sin((t - 0.55) / 0.07 * Math.PI) * 6 : 0;
    const DW = 620, DH = 210, dx0 = -DW / 2, dyTop = -40;
    // the desk: top, body, legs
    softEll(g, 0, h / 2 - 10, (520) * 1.15, (20) * 1.6, 'rgba(70,40,20,0.3)');
    for (const sx of [-1, 1]) shape(g, () => rectP(g, sx * 470 - 22, -120, 44, h / 2 + 100), '#9C6A48', LW.big, '#86593C', () => rectP(g, sx * 470 + 4, -120, 18, h / 2 + 120));
    shape(g, () => rectP(g, -440, -120, 880, 340), '#B9824F', LW.big, '#9C6A48', () => rectP(g, 380, -120, 60, 340));
    shape(g, () => polyP(g, [-530, -150, 530, -150, 510, -196, -510, -196]), '#C98A55', LW.big, '#B07446', () => polyP(g, [-530, -160, 530, -160, 530, -150, -530, -150]));
    shape(g, () => rectP(g, -530, -150, 1060, 30), '#B07446', LW.big);
    // a lamp and a plant on the desk
    plant(g, -380, -196, 0.6, { kind: 'small' });
    shape(g, () => rectP(g, dx0 - 8, dyTop - 8, DW + 16, DH + 16), '#5A3D2A', LW.small);
    // the drawer: open, its inside shows above the front (in perspective) with what is in it
    const out = 1 - shut, fy = dyTop + out * 80 + slam, sc = 1 + out * 0.12, fw = DW * sc, fh = DH * sc;
    const inside = { x: -fw / 2 + 24, y: fy - out * 150, w: fw - 48, h: out * 150 + 20 };
    if (out > 0.01) {
      shape(g, () => polyP(g, [-DW / 2 + 10, dyTop + 4, DW / 2 - 10, dyTop + 4, fw / 2 - 10, fy, -fw / 2 + 10, fy]), '#3E2A1E', LW.small);
      shape(g, () => polyP(g, [-fw / 2 + 10, fy - out * 150, fw / 2 - 10, fy - out * 150, fw / 2 - 10, fy, -fw / 2 + 10, fy]), '#C98A55', LW.small, '#B07446', () => rectP(g, -fw / 2, fy - 30, fw, 30));
      if (typeof o.content === 'function') { g.save(); clipDo(g, () => rectP(g, -fw / 2 - 200, -h, fw + 400, h + fy), () => o.content(g, 0, fy - 20, sc)); g.restore(); }
    }
    shape(g, () => rectP(g, -fw / 2, fy, fw, fh), '#C98A55', LW.big, '#B07446', () => rectP(g, fw / 2 - 40, fy, 40, fh));
    rectP(g, -fw / 2 + 26, fy + 24, fw - 52, fh - 48); paint(g, null, LW.detail);
    shape(g, () => rrP(g, -90 * sc, fy + fh * 0.36, 180 * sc, 30 * sc, 15 * sc), '#E9B949', LW.small, '#C9962F', () => rectP(g, -90 * sc, fy + fh * 0.36 + 18 * sc, 180 * sc, 14 * sc));
    // hasp and padlock
    const lk = clamp((t - 0.6) / 0.2), key = clamp((t - 0.8) / 0.2);
    shape(g, () => rrP(g, 150, fy + 50, 70, 30, 8), '#8E99A4', LW.small);
    shape(g, () => rrP(g, 150, dyTop - 40, 40, 60, 8), '#8E99A4', LW.small);
    if (lk > 0) {
      const drop = (1 - easeOutBack(lk)) * -260, lx = 200, ly = fy + 90 + drop, closed = lk >= 0.9;
      g.save(); g.translate(lx, ly);
      g.beginPath(); g.moveTo(-30, 0); g.lineTo(-30, closed ? -40 : -66); g.arc(0, closed ? -40 : -66, 30, Math.PI, 0); g.lineTo(30, closed ? -6 : -36); g.lineWidth = 16 + 2 * LW.small; g.strokeStyle = INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = '#C9D1D8'; g.stroke();
      shape(g, () => rrP(g, -54, -10, 108, 92, 16), '#E9B949', LW.big, '#C9962F', () => rectP(g, 20, -10, 34, 92));
      ellP(g, 0, 26, 12, 12); paint(g, INK, 0); rectP(g, -4, 26, 8, 26); paint(g, INK, 0);
      if (key < 1) { g.save(); g.translate(0 + key * 60, 38 + key * 30); g.rotate(-key * Math.PI / 2 * (key < 0.5 ? 2 * key : 1)); g.globalAlpha *= 1 - clamp((key - 0.7) / 0.3); shape(g, () => rrP(g, -6, 0, 12, 56, 4), '#F4D58E', LW.small); ellP(g, 0, 74, 22, 22); paint(g, '#F4D58E', LW.small); ellP(g, 0, 74, 8, 8); paint(g, '#C9962F', LW.detail); g.restore(); }
      g.restore();
      if (lk > 0.85 && lk < 1) { const a = 1 - (lk - 0.85) / 0.15; g.save(); g.globalAlpha *= a; for (let i = 0; i < 6; i++) { const b = -Math.PI * 0.1 - i * Math.PI / 6; line(g, lx + Math.cos(b) * 90, ly - 40 + Math.sin(b) * 90, lx + Math.cos(b) * 130, ly - 40 + Math.sin(b) * 130, 8); } g.restore(); }
    }
    const ic = localToCaller(g, M0, inside.x, inside.y);
    return cardDone(g, st, w, h, { inside: { x: ic.x, y: ic.y, w: inside.w * ic.k, h: inside.h * ic.k } });
  };
  // delivery van: side view facing o.facing (1 right, default; -1 left), (x, y) = the road under its middle. EXPRESS on the side (80 px),
  // o.speed 0..1 (speed lines behind, a dust puff, the body bounces), o.time (wheels and bounce), o.door 0..1 (the back door swings open;
  // o.content(g, x, y, s) draws what waves from the opening, in card space, before the door frame). Returns the rect and door {x, y, s}
  // (the middle of the back opening, caller coordinates).
  SETS.van = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 1000, h = 520, f = o.facing === -1 ? -1 : 1, M0 = g.getTransform ? g.getTransform() : null;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 860, 80, 80); if (!st) return null;
    const sp = clamp(o.speed || 0), time = o.time || 0, bob = Math.sin(time * TAU * 3) * 5 * sp, door = clamp(o.door || 0);
    g.save(); g.scale(f, 1);
    if (sp > 0) { g.save(); g.globalAlpha *= sp; g.lineCap = 'round'; const r = rng(7); for (let i = 0; i < 7; i++) { const ly = -380 + i * 52 + r() * 20, len = 140 + r() * 220, ox = ((time * 900 + r() * 400) % 300); line(g, -520 - ox, ly, -520 - ox - len, ly, 10, i % 2 ? INK : '#FFFFFF'); } for (let i = 0; i < 4; i++) { const pr = 30 + i * 18, px = -520 - i * 60 - (time * 300) % 60; ellP(g, px, -40 - i * 6, pr, pr * 0.7); paint(g, 'rgba(230,214,190,0.8)', 3); } g.restore(); }
    softEll(g, 0, 6, (480) * 1.15, (18) * 1.6, 'rgba(40,30,20,0.3)');
    g.save(); g.translate(0, bob);
    // the back door opening (left end of the box) first, so the content sits in it
    const bx0 = -470, by0 = -430, boxW = 640, boxH = 360, opening = { x: bx0 + 6, y: by0 + 40, w: 120, h: boxH - 70 };
    // cargo box and cab
    shape(g, () => rrP(g, bx0, by0, boxW, boxH, 20), '#FFFFFF', LW.big, '#E3E8EC', () => rectP(g, bx0, by0 + boxH - 60, boxW, 60));
    shape(g, () => { g.beginPath(); g.moveTo(bx0 + boxW - 6, by0 + 110); g.lineTo(bx0 + boxW + 170, by0 + 110); g.quadraticCurveTo(bx0 + boxW + 250, by0 + 130, bx0 + boxW + 290, by0 + 230); g.lineTo(bx0 + boxW + 300, by0 + boxH); g.lineTo(bx0 + boxW - 6, by0 + boxH); g.closePath(); }, '#E5534B', LW.big, '#C9433C', () => rectP(g, bx0 + boxW, by0 + boxH - 50, 320, 50));
    shape(g, () => { g.beginPath(); g.moveTo(bx0 + boxW + 150, by0 + 130); g.lineTo(bx0 + boxW + 200, by0 + 130); g.quadraticCurveTo(bx0 + boxW + 240, by0 + 150, bx0 + boxW + 262, by0 + 220); g.lineTo(bx0 + boxW + 150, by0 + 220); g.closePath(); }, '#BFE3F2', LW.small);
    shape(g, () => rectP(g, bx0 + boxW + 20, by0 + 130, 110, 90), '#BFE3F2', LW.small);
    shape(g, () => rrP(g, bx0 + boxW + 280, by0 + boxH - 60, 40, 30, 8), '#FFE9A8', LW.small);
    line(g, bx0 + boxW + 140, by0 + 236, bx0 + boxW + 140, by0 + boxH - 10, LW.detail);
    // EXPRESS with speed stripes (always reads left to right)
    for (let i = 0; i < 3; i++) line(g, bx0 + 150, by0 + 220 + i * 26, bx0 + boxW - 40, by0 + 220 + i * 26, 12, ['#E5534B', '#F4BF54', '#3A8594'][i]);
    g.save(); g.translate(bx0 + boxW / 2 + 50, by0 + 140); g.scale(f, 1); g.transform(1, 0, -0.18, 1, 0, 0); spaced(g, 4); ycText(g, o.text == null ? 'EXPRESS' : String(o.text), 0, 4, 80, 1000, '#E5534B'); spaced(g, 0); g.restore();
    // the back door: a dark opening and the door swinging out toward you (it widens and shows its inside)
    rectP(g, opening.x, opening.y, opening.w, opening.h); paint(g, door > 0 ? '#3A2E2A' : '#E3E8EC', LW.small);
    if (door > 0 && typeof o.content === 'function') { g.save(); g.scale(f, 1); o.content(g, f * (opening.x + opening.w / 2), opening.y + opening.h * 0.55, 1); g.restore(); }
    if (door < 1) { const dw = opening.w * (1 - door); shape(g, () => rectP(g, opening.x + opening.w - dw, opening.y, dw, opening.h), '#F4F6F8', LW.small); }
    if (door > 0) { const dw = 40 + 80 * door; shape(g, () => polyP(g, [opening.x, opening.y - 6, opening.x - dw, opening.y + 20, opening.x - dw, opening.y + opening.h - 20, opening.x, opening.y + opening.h + 6]), '#DDE3E8', LW.small); }
    // wheels
    for (const wx of [bx0 + 130, bx0 + boxW + 170]) { g.save(); g.translate(wx, -40); ellP(g, 0, 0, 62, 62); paint(g, '#3D3F48', LW.big); ellP(g, 0, 0, 30, 30); paint(g, '#C9CED3', LW.small); g.rotate(time * TAU * 2 * (0.3 + sp)); for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); ellP(g, 0, -18, 4, 4); paint(g, '#5E6064', 0); } g.restore(); }
    g.restore(); g.restore();
    const dc = localToCaller(g, M0, f * (opening.x + opening.w / 2), opening.y + opening.h * 0.55 + bob);
    return cardDone(g, st, w, h, { door: { x: dc.x, y: dc.y, s: dc.k } });
  };
  // delivery scooter: side view facing o.facing (1 right), (x, y) = the road under it; a rack behind the seat for a parcel (o.content(g,
  // x, y, s) draws on the rack, in card space, before the strap goes over it), o.box (true: a delivery top box on the rack instead),
  // o.speed, o.time. Returns the rect and rack {x, y, s} (the rack's top middle), seat {x, y, s} (caller coordinates).
  SETS.scooter = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const w = 760, h = 520, f = o.facing === -1 ? -1 : 1, M0 = g.getTransform ? g.getTransform() : null;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 860, 0, 0); if (!st) return null;
    const sp = clamp(o.speed || 0), time = o.time || 0, bob = Math.sin(time * TAU * 4) * 4 * sp;
    g.save(); g.scale(f, 1);
    if (sp > 0) { g.save(); g.globalAlpha *= sp; g.lineCap = 'round'; const r = rng(9); for (let i = 0; i < 5; i++) { const ly = -300 + i * 56 + r() * 16, len = 110 + r() * 160, ox = (time * 800 + r() * 300) % 240; line(g, -380 - ox, ly, -380 - ox - len, ly, 9, i % 2 ? INK : '#FFFFFF'); } g.restore(); }
    softEll(g, 0, 6, (300) * 1.15, (14) * 1.6, 'rgba(40,30,20,0.3)');
    g.save(); g.translate(0, bob);
    const rack = { x: -190, y: -270 }, seat = { x: -40, y: -262 };
    // body: rear panel, floor board, the front shield and the column
    shape(g, () => { g.beginPath(); g.moveTo(-300, -110); g.quadraticCurveTo(-310, -230, -200, -250); g.lineTo(60, -250); g.quadraticCurveTo(80, -170, 40, -120); g.lineTo(-300, -110); g.closePath(); }, '#3A8594', LW.big, '#2F7280', () => rectP(g, -320, -150, 400, 50));
    shape(g, () => rrP(g, -60, -126, 240, 30, 10), '#5E6064', LW.small);
    shape(g, () => { g.beginPath(); g.moveTo(160, -110); g.lineTo(200, -330); g.quadraticCurveTo(240, -350, 260, -320); g.lineTo(250, -110); g.closePath(); }, '#3A8594', LW.big, '#2F7280', () => rectP(g, 226, -360, 40, 260));
    line(g, 230, -330, 250, -420, 14 + 2 * LW.small); line(g, 230, -330, 250, -420, 14, '#8E99A4');
    shape(g, () => rrP(g, 200, -436, 110, 24, 12), '#3D3F48', LW.small);
    shape(g, () => rrP(g, 262, -380, 30, 26, 8), '#FFE9A8', LW.small);
    // the seat and the rack
    shape(g, () => rrP(g, -170, -290, 230, 44, 22), '#3D3F48', LW.big, '#2E3038', () => rectP(g, -170, -264, 230, 20));
    line(g, -250, -250, -250, -220, 10 + 2 * LW.detail); line(g, -250, -250, -250, -220, 10, '#8E99A4');
    shape(g, () => rrP(g, -300, -280, 180, 18, 6), '#8E99A4', LW.small);
    if (o.box) { shape(g, () => rrP(g, -310, -470, 200, 190, 18), '#E5534B', LW.big, '#C9433C', () => rectP(g, -170, -470, 60, 190)); rrP(g, -280, -420, 120, 36, 10); paint(g, '#FFFFFF', LW.detail); }
    else if (typeof o.content === 'function') { g.save(); g.scale(f, 1); o.content(g, f * rack.x, rack.y - 10, 1); g.restore(); line(g, rack.x - 40, rack.y - 6, rack.x - 30, rack.y - 140, 7, '#E5534B'); }
    // wheels
    for (const wx of [-230, 220]) { g.save(); g.translate(wx, -56); ellP(g, 0, 0, 56, 56); paint(g, '#3D3F48', LW.big); ellP(g, 0, 0, 24, 24); paint(g, '#C9CED3', LW.small); g.rotate(time * TAU * 3 * (0.3 + sp)); line(g, -14, 0, 14, 0, 4, '#5E6064'); g.restore(); }
    g.restore(); g.restore();
    const rk = localToCaller(g, M0, f * rack.x, rack.y + bob), se = localToCaller(g, M0, f * seat.x, seat.y + bob);
    return cardDone(g, st, w, h, { rack: { x: rk.x, y: rk.y, s: rk.k }, seat: { x: se.x, y: se.y, s: se.k } });
  };
  // warning sign: a yellow rounded triangle with a big '!', o.time wobbles it, o.label (a plate under it, 64 px; none by default)
  SETS.warningSign = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const label = o.label ? String(o.label) : '', lw2 = label ? ycMeasure(g, label, 64, 1000) + 80 : 0, w = Math.max(640, lw2), h = 580 + (label ? 150 : 0);
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? Math.sin((o.time || 0) * 2.4) * 0.04 : o.rot }), 960, 520, label ? 64 : 0, label ? 64 : 0); if (!st) return null;
    const R = 300, cy = label ? -60 : 30;
    const tri = (r) => { const pts = [0, -1, 0.866, 0.5, -0.866, 0.5].map((v, i) => v * r + (i % 2 ? cy : 0)); g.beginPath(); for (let i = 0; i < 3; i++) { const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[((i + 1) % 3) * 2], by = pts[((i + 1) % 3) * 2 + 1], px = pts[((i + 2) % 3) * 2], py = pts[((i + 2) % 3) * 2 + 1]; if (!i) g.moveTo((px + ax) / 2, (py + ay) / 2); g.arcTo(ax, ay, bx, by, r * 0.16); } g.closePath(); };
    g.save(); g.translate(14, 18); tri(R); g.fillStyle = 'rgba(70,32,16,0.25)'; g.fill(); g.restore();
    tri(R); paint(g, '#2B2B2B', LW.frame);
    tri(R - 34); paint(g, '#F4BF54', 0);
    g.save(); tri(R - 34); g.clip(); polyP(g, [60, cy - 400, 300, cy - 400, 0, cy + 400, -240, cy + 400]); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(); g.restore();
    shape(g, () => { g.beginPath(); g.moveTo(-26, cy - 120); g.lineTo(26, cy - 120); g.lineTo(16, cy + 40); g.lineTo(-16, cy + 40); g.closePath(); }, '#2B2B2B', 0);
    rrP(g, -28, cy - 132, 56, 40, 20); paint(g, '#2B2B2B', 0);
    ellP(g, 0, cy + 92, 28, 28); paint(g, '#2B2B2B', 0);
    if (label) { const ly = cy + R * 0.5 + 100; shape(g, () => rrP(g, -lw2 / 2, ly - 52, lw2, 104, 16), '#2B2B2B', LW.small); ycText(g, label, 0, ly + 4, 64, 1000, '#F4BF54'); }
    return cardDone(g, st, w, h);
  };
  // name sign: a shop sign hung from a bracket on two chains; its name o.text is blank by default; o.tumbleweed 0..1 rolls a tumbleweed
  // across under it (left to right, bouncing, with dust), o.groundY (its floor, card px below the board's middle, 330), o.time sways it.
  SETS.nameSign = function (g, x, y, s, o) {
    o = cardArgs(x, y, s, o); refresh();
    const text = o.text ? String(o.text) : '', bw = Math.max(860, text ? ycMeasure(g, text, 84, 1000) + 160 : 0), bh = 220, w = bw + 300, h = 760;
    const st = cardIn(g, Object.assign({}, o, { rot: o.rot == null ? 0 : o.rot }), 960, 420, text ? 64 : 0, text ? 84 : 0); if (!st) return null;
    const sway = Math.sin((o.time || 0) * 1.6) * 0.025, gy = o.groundY == null ? 330 : o.groundY;
    // the bracket, chains and board
    shape(g, () => rrP(g, -bw / 2 - 60, -bh / 2 - 150, bw + 120, 26, 12), '#5E6064', LW.small);
    g.save(); g.translate(0, -bh / 2 - 137); g.rotate(sway);
    for (const sx of [-1, 1]) { for (let i = 0; i < 5; i++) { ellP(g, sx * (bw / 2 - 60), 12 + i * 24, 8, 13); g.lineWidth = 5; g.strokeStyle = '#5E6064'; g.stroke(); } }
    g.translate(0, 137);
    cardShadow(g, () => rrP(g, -bw / 2, -bh / 2, bw, bh, 22), 12, 16);
    shape(g, () => rrP(g, -bw / 2, -bh / 2, bw, bh, 22), '#C98A55', LW.frame, '#B07446', () => rectP(g, -bw / 2, bh / 2 - 40, bw, 40));
    rrP(g, -bw / 2 + 22, -bh / 2 + 22, bw - 44, bh - 44, 14); paint(g, '#FFF4E3', LW.small);
    for (let i = 0; i < 3; i++) line(g, -bw / 2 + 40, -bh / 2 + 54 + i * 50, bw / 2 - 40, -bh / 2 + 54 + i * 50, 2, 'rgba(201,138,85,0.18)');
    if (text) { spaced(g, 4); ycText(g, text, 2, 6, 84, 1000, '#7A4A2A'); spaced(g, 0); }
    g.restore();
    // the tumbleweed
    const tw = o.tumbleweed == null ? 0 : clamp(o.tumbleweed);
    if (tw > 0 && tw < 1) {
      const tx = lerp(-w / 2 - 200, w / 2 + 200, tw), hop = Math.abs(Math.sin(tw * Math.PI * 4)) * 90, r = 100, ty = gy - r - hop, rot = tw * TAU * 3;
      ellP(g, tx, gy, r * 0.8 * (1 - hop / 200), 10); g.fillStyle = 'rgba(70,40,20,' + (0.25 * (1 - hop / 160)).toFixed(3) + ')'; g.fill();
      for (let i = 0; i < 3; i++) { const px = tx - 90 - i * 50, pr = 20 + i * 10, a = clamp(1 - i * 0.3) * (hop < 20 ? 1 : 0.5); ellP(g, px, gy - pr * 0.6, pr, pr * 0.6); paint(g, 'rgba(226,206,170,' + (0.7 * a).toFixed(3) + ')', 0); }
      g.save(); g.translate(tx, ty); g.rotate(rot);
      const rr = rng(23); g.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const a0 = rr() * TAU, a1 = a0 + 1.4 + rr() * 2, r0 = r * (0.3 + rr() * 0.7), r1 = r * (0.5 + rr() * 0.5); g.beginPath(); g.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); g.quadraticCurveTo(Math.cos((a0 + a1) / 2) * r * 1.1, Math.sin((a0 + a1) / 2) * r * 1.1, Math.cos(a1) * r1, Math.sin(a1) * r1); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = i % 3 ? '#C9A060' : '#A9814A'; g.stroke(); }
      g.restore();
    }
    return cardDone(g, st, w, h);
  };


  // ================================================================ exports
  SETS.W = W; SETS.H = H;
  SETS.ready = ready;
  SETS.font = font; SETS.FONT = FONT_FAMILY;
  SETS.pal = () => (refresh(), C);
  SETS.lw = () => (refresh(), LW);
  SETS.clock = (g, x, y, r, time) => { refresh(); g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; clock(g, x, y, r, time, null); g.restore(); };
  SETS.plant = (g, x, y, s, o) => { refresh(); g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; plant(g, x, y, s, o); g.restore(); };
  SETS.sky = (g, x, y, w, h, kind, seed) => { refresh(); sky(g, x, y, w, h, kind, seed); };
  SETS.clearCache = () => CACHE.clear();
  SETS._util = { mix, dark, mulTo, rgba, rng, rrP, polyP, ellP, shape, paint, camXf };
  global.SETS = SETS;
})(typeof window !== 'undefined' ? window : globalThis);

/* Nunito (latin, variable 200-1000), Copyright 2014 The Nunito Project Authors, SIL Open Font License 1.1 */
(typeof window !== 'undefined' ? window : globalThis).SETS._fontData = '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';
