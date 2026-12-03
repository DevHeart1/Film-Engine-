/* SEVEN DAYS OF NO · POV kit (global POV) · Claude YouTube
   The author's reference look in Canvas 2D: flat cartoon, an even ink outline (5 px on a full-body figure at 1080p) with round
   caps and joins, flat fills, one flat shadow tone per material, big round bald-ish heads with dot-and-curve faces.

   Figures are rigs. Every part (head, torso, upper/lower arm, hand, thigh/shin, shoe) is drawn on its own from joint angles or
   IK targets, so poses, walk cycles, blinks and lip-sync are numbers:
     POV.figure(g, who, {x, y (feet), scale, facing: 1|-1, pose, phase, expr, look:[x,y], blink, mouth, turn, holding, tint, shadow})
   who: hero | boss | friend | mum | coworker | stranger.   pose: a name in POV.POSES or a pose object (see POSES for the format).
   Body coordinates: origin at the pelvis, y down, scale 1 = 800 px from soles to head top; angles: 0 = straight down,
   + swings toward the facing side. Everything drawn for facing 1 and mirrored for facing -1.
   Deterministic: never Math.random or the clock (POV.rng(seed) for variation). No filters on figures (~0.5 ms each in Chromium).

   More figure opts: face (per-expression overrides, e.g. {brows:{lift:.1}, mouth:{k:'flat'}}), nod (-1..1 features down), marks
   (confused '??', sheet only), light (1|-1: side the light comes from; shade strips go opposite), lw (screen px), override
   ({armR:{ik:[x,y]}, head:{tilt}} merged into the pose), drawProp(g, joints, F) (custom prop in the hand layer), prop:false.
   holding: clipboard | phone (+ mode or phoneMode: ear|front|show|out) | phone_ear | phone_front | phone_show | phone_out | mug | sip
     | laptop | box | peace (takes over only the arms/prop/head, never the legs; works with stand, walk, run, sit, sit_sofa).
   Poses added: run (phase 0..1, stride), peace (V sign beside the head; hand shape 'peace' is also usable in any arm), sit_sofa
     (three-quarter, deep in a sofa; also reached by pose 'sit' with turn >= 0.45 or view 'sofa'; opts seat (px above the floor,
     default 224), thigh (default 150), q (torso three-quarter 0..1)). seatAt: [x, y] or a set anchor {x, y} puts the seat contact
     exactly there (feet on y, default 224 px * scale below it). Expressions added: rude (side-eye, one brow up, tongue out), smug.
   Sitting returns extra anchors: seat (contact point), lap, knee/kneeL/kneeR, feet.
   Returns world anchors {head, headTop, headR, mouth, handL, handR, elbowL, elbowR, pelvis, knee, kneeL, kneeR, feet, seat, lap, scale}.
   Props (world space): POV.phone, phoneFlat, laptop, laptopSide, clipboard, box, mug, notif (kind mail|chat|bell|call|missed),
   chatBubble, bell, buzz, thought (plate icon), plateIcon, bulb (rays, glow, sparkle), clock, flash, shadow.
   In a tinted set (living-room evening) pass the set's tint to figure() so skin and clothes take the same multiply.

   FIRSTBORN additions (all backward compatible; the old ids, poses and props draw pixel-identically; see src/SHEET_family.html):
   who: fb_mum fb_dad fb_sister fb_brother fb_auntie fb_uncle1 fb_uncle2 fb_cousin1 fb_cousin2 fb_okafor_son (alias okafor_son).
     Dot tokens pick an age, an outfit or the school bag: 'hero.newborn' 'hero.kid' 'hero.teen' 'fb_sister.baby|kid|grown'
     'fb_brother.toddler|kid' 'fb_sister.grown.gown' 'fb_dad.labcoat' 'hero.party' 'hero.kid.bag'; or opts.age / opts.outfit / opts.bag.
     Ages: newborn (swaddled bundle: pose 'lie' default, or 'held'; opts fists, rot) | toddler | kid | teen | adult. Outfits: gown, labcoat, party.
   holding: baby (opts.baby = who, babyExpr/babyBlink/babyLook/babyMouth) baby_hero baby_sister baby_brother schoolbag holdall spoon calculator
     bucket bucket_head report report_out paintbrush cup cup_out book books coins akimbo pray wipe_eye.
   poses: cradle gavel (phase 0 raised..1 struck) praise pray akimbo wipe_eye sneeze (phase <0.5 'ah', >=0.5 'choo') clap (phase) swoon (phase)
     catch house house_small (phase given = trudging). POV.swoonPair(g, {x, y, scale, facing, t, mum, dad, tint, shadow}) draws Mum fainting into Dad.
   expr: happy_cry sneeze_pre sneeze faint serene stern sweet proud. Props: spoon calculator receipt bucket glass reportCard paintbrush palette
     schoolbag house sneezeBurst book books holdall coins baby. Anchors add bodyScale (a child's body scale).
   Second pass: fb_auntie2 (tall, slim, long dress, swept-wing headwrap), fb_auntie3 (short, round, wide bow headwrap, cat-eye glasses),
     fb_brother.grown (also .adult), young parents: opts.young: true or 'fb_mum.young' / 'fb_dad.young', the headset: holding 'headset',
     opts.headset or the token '.headset' (the token leaves holding free for another prop). Character keys added: lashes, mole, blush,
     browAdj {lift, arch, thick}, glasses: 'cat', moustacheSmall, young (a variant merged in).
   Third pass (review 1): fb_cousin1 / fb_cousin2 redesigned under the same ids (a stocky man in a cream agbada and kufi; a woman in a lime
     print peplum, mermaid skirt and twisted headwrap); holding 'crayon', pose 'scribble' (crayon on a wall at shoulder height, phase loops
     the hand; anchors.tool = the crayon tip; POV.scribbles(g, x, y, {w, h, t}) draws the marks), holding 'wallet_empty' (phase flies the
     moth; POV.wallet). swoonPair: Dad stands further back and leans away, so his face shows past Mum's headwrap.

   YOU'VE CHANGED additions (all backward compatible; old sheets render pixel-identically; see src/SHEET_youve_changed.html):
   opts.sweat 0..1: 2 to 4 sweat drops on the head, growing with the value; with phase (or opts.sweatPhase) each slides down and goes, staggered.
   opts.arms: an arms-only option over any pose (stand, sit, walk...): 'folded' (forearms crossed, one hand on the other arm) | 'akimbo'.
     It drops the pose's props. Folded arms scale their reach with the torso width, so every cast member's hands meet.
   opts.view 'back' (or opts.turn >= 1): the figure from behind: the back of the head (ears, hair to the nape, headwraps, caps, geles from
     behind), the back of the clothes (the hood, collars, the dashiki's back panel, the sash, apron ties), heels for shoes, no face, no props.
     A forearm crossing in front (arms 'folded', hands on the lap) is hidden and its elbow pokes out. Works with stand, walk, sit (pose 'sit'
     + view 'back' sits facing away, e.g. across a table) and every cast id. Anchors add back: true.
   opts.silhouette: a colour (true = C.silhouette): the whole figure flat in that colour, no inner lines (its shadow stays a shadow);
     opts.silhouetteMix 0..1 blends from full colour to the silhouette (stepping into the light). opts.alpha < 1: fades the figure as one
     layer, no see-through overlaps. Both draw on an offscreen canvas the size of the figure's box (about 1-2 ms more); anchors unchanged.
   opts.dip 0..1: a nod as a head movement (the head drops 16 px * dip); a silhouette uses max(0, nod) when dip is not given. opts.nod alone
     still moves only the features (reads as a small nod in a close shot).
   opts.phoneGlow 0..1: the held phone's screen glows (Old You). opts.fling 0..1 (hand_chest). opts.hands 'head' (lie). opts.side (lie).
   poses: slouch (shoulders down, head pushed forward, knees soft: Old You with sweat and expr 'tired'), arms_folded, hand_chest (a hand flat
     on the chest, the other arm flung up; phase sways toward a faint; fling 0 = a calm hand on the heart), lie (on the back, asleep: head
     toward the facing side, (x, y) = the bed line under the pelvis; hands:'head' for the beach), lie_side (or side: true: curled, hands
     under the cheek), zip_mouth (phase 0..1 pulls a zip across the lips), carry_pile (arms up, a stack resting on the head, phase wobbles it;
     opts.pile(g, x, y, w) draws the stack in the caller's space from its bottom centre (x, y), width w, else POV.pile boxes),
     sit_up_bed (sitting up in bed, legs straight out on the mattress; (x, y) = the hips on the mattress, the Sets bedroom's anchors.sitUp),
     head_scratch (phase scratches), explain (open palm up; phase lifts it), polite_no (hand raised palm out, small smile; phase shakes the head).
   holding: money_out (banknotes held out), apron (somebody else's apron, with a name badge; also outfit 'apron' or the token '.apron'),
     glasses_clipboard (reading glasses on, clipboard held up, pen poised; works seated).
   expr: wounded (the guilt aunty), polite, asleep, deadpan, zipped.   hand shape: pinch.
   Lying anchors add pillow (where the pillow goes under the head), pillowW, chest (a blanket's top edge), bed (the bed line), toes.
   carry_pile with the default pile adds pileTop. Props: POV.zzz(g, x, y, t, {s, dir, n, period, fill}) rising Zs (t in seconds),
   POV.pile(g, x, y, {w, phase}), POV.cash(g, x, y, {a, n, s}), POV.pen. Mouth kind 'sob' (a sorrowful O that still talks; 'wounded' uses it).

   I TOLD ONE PERSON additions (all backward compatible; old sheets render pixel-identically; see src/SHEET_told.html, src/SHEET_heroine.html):
   who: heroine (a woman "you", the hero's counterpart: the same head, face, line, proportions, teal zip hoodie, white trousers and teal
     trainers; her own hair, lashes, small gold studs; every hero pose, holding, expression, the back view, lie, sit_up_bed, sweat, slouch).
     Look variants by dot token or opts.variant: 'heroine.puffs' (two high puffs, the default), 'heroine.twists' (twists in a bun),
     'heroine.wrap' (a mustard headwrap knotted at the side), 'heroine.cream' (the hero's skin tone); ages 'heroine.kid' / '.teen'.
     Any CAST entry may carry variants: {token: partial character}. Character key added: studs (small ear studs).
   POV.parcel(g, x, y, scale, opts) (or (g, x, y, {s, ...})): the secret, a cardboard parcel with a face (You've Changed's SMALL box made
     cute). (x, y) = the ground under it (the box's bottom centre without legs; anchor:'center' = the box's middle). s = 1: the front is
     160 x 134 px. opts: expr neutral | worried | sly | proud | shocked | happy (POV.PARCEL_EXPR; opts.face overrides parts), look [x, y],
     blink, mouth (0..1 talks), facing 1|-1, legs (true | {phase, mode 'walk'|'tiptoe'|'stand'|'sit'}; opts.phase also drives them),
     suitcase (in the back hand), badge (true = PROMOTED on a ribbon across the lower front and a rosette on the top corner, or another
     word; badgeSize = its letters in px at scale 1, default 22: about 44 px at scale 2), label (true = a tracking sticker, or a short
     word on it), wave (true or a phase: a little arm waving), thumb (a little arm thumbing a ride), grow 0..1 (bits stuck on in transit,
     popping in order: bow 0.1, a second box taped on 0.34, a tiny shop roof 0.58 (shopText: its sign), a ring box 0.82), bits (['bow',
     'box','shop','ring'] or {bow: 0..1, ...} instead of grow), open 0..1 (the flaps lift), squash -1..1, rot, shadow, tint, lw.
     Returns canvas-space anchors: center, top, face, mouth, bottom, feet, handL, handR, w, bits.
   POV.bird(g, x, y, scale, {phase (flap), flying, look, facing, blink, expr 'innocent'|'happy'|'surprised', mouth (the beak opens),
     whistle (true or a phase: a note drifts up), hop, shadow, tint}): a small round songbird, "Nobody. A bird." (x, y) = the ground
     under it, standing or flying; s = 1 is about 130 px long. Returns {body, head, beak, eye, feet}.
   POV.ring(g, x, y, s, {box (in an open ring box), sparkle (a phase), a, tint}); (x, y) = the middle of the band.
   Props: POV.numberBoard(g, x, y, {number, text, s}) (a line-up board; reads the right way round mirrored), POV.crate(g, x, y, {contents:
     'produce' | 'none', s}) (a supplier's wooden crate). PROPS.parcel / bird / ring take the props' (g, x, y, opts) form too.
   poses: whisper (the facing-side hand cupped beside the mouth, leaning in; opts.oneFinger: the other hand holds up one finger),
     finger_lips (shh: the index finger upright across the lips; expr 'shh'), thumb_ride (thumbing a ride: the arm out toward the road,
     thumb up, the other hand on the hip; phase bobs the arm; expr 'hopeful').
   holding: whisper, finger_lips, thumb_ride (the arms of those poses over any pose: sit_up_bed + 'whisper' whispers in bed),
     number_board (opts.number, boardText, boardScale: the board at the chest in both hands), parcel (the secret in both arms through
     POV.parcel: opts.parcel = its own options, parcelExpr; opts.heavy true or 0..1: lower, knees giving, leaning back, strained face and
     sweat unless expr is given; works walking too), crate (opts.contents).
   expr: shh, hopeful, innocent ('who, me?': brows up, eyes up and away), gossip (eyes sparkling, a smirk).   hand shape: cup.
   Two in bed: pose 'lie' works for any pair (friend + fb_auntie2 at the bedroom's anchors.lie: the far one drawn first, 90 px toward
     the foot and 150 px higher, under a copy of the duvet shifted (130, -150)); 'sit_up_bed' + holding 'whisper' from behind. SHEET_told, last band.
   POV.FEATURES lists what the kit supports (who, poses, holdings, arms, views, expressions, hands, props, anchors, opts); POV.supports(kind, name). */
(function (global) {
  'use strict';
  const W = 1920, H = 1080, TAU = Math.PI * 2, PI = Math.PI;

  // ================================================================ palette (sampled from design/refs) and line widths
  const C = {
    ink: '#1c1c1c',
    // hero
    skin: '#FCEBCB', skinSh: '#EED8B4', hoodie: '#3A8594', hoodieSh: '#2F7280', hoodieIn: '#28606C',
    white: '#FFFFFF', whiteSh: '#E6E6E6', shoeTeal: '#3A8594', sole: '#FFFFFF',
    // cast
    bossHair: '#A6A6A6', bossHairHi: '#D2D2D2', bossHairSh: '#8E8E8E', bossTrousers: '#7B7C7C', bossTrousersSh: '#696A6A',
    tie: '#3A3A3A', belt: '#2E2E2E', buckle: '#BDBDBD', shoeBlack: '#393939',
    friendTee: '#D14A44', friendTeeSh: '#B63E39', cap: '#3A3A3A', capSh: '#2A2A2A', jeans: '#5D8FAE', jeansSh: '#4E7D9A', jeansCuff: '#6E9DBA',
    mumCardigan: '#EC9547', mumCardiganSh: '#D6833A', mumSkirt: '#7E5C43', mumSkirtSh: '#6B4C36', mumHair: '#755438', mumHairSh: '#5E432C', shoeBrown: '#6E5340',
    cwSkin: '#CBA17C', cwSkinSh: '#B68B67', cwShirt: '#6EA179', cwShirtSh: '#5C8C67', khaki: '#DBC39E', khakiSh: '#C6AD86', lanyard: '#3E6FA6', badge: '#4988BC', shoeDark: '#5E4937',
    strJacket: '#6E5893', strJacketSh: '#5B4880', bucket: '#DAC7A2', bucketSh: '#C2AE87', bucketHi: '#E9DBBE', strJeans: '#6191AF', strJeansSh: '#517E9B', strShoe: '#777093',
    // faces
    mouthIn: '#5E2323', tongue: '#E58A8E', tear: '#8ACDEB', sweat: '#8FD3F0', circles: 'rgba(96,78,96,0.30)',
    // props
    phone: '#3D3F48', phoneScreen: '#BFE3F2', phoneGlow: '#DFF6FF', laptop: '#C1C1C5', laptopSh: '#A3A3A9', clipboard: '#876245', clipboardSh: '#74533A', clip: '#A9ADB2', paper: '#FFFFFF',
    box: '#C9995F', boxSh: '#B0834E', boxTop: '#D8AC74', tape: '#E3C38E', mug: '#FFFFFF', coffee: '#7A4A30', steam: '#B9B2AE',
    bubRed: '#E37F78', bubGreen: '#77CC81', bubBlue: '#7BAFE1', bubYellow: '#F4BF54', badgeRed: '#E5534B', bell: '#F2C04E',
    bulb: '#F7D25A', bulbBase: '#9AA0A6', clockRim: '#A3ADB8', clockFace: '#FDFEFA', steak: '#8E5A3C', herb: '#6FA35A', carrot: '#E98A3C', cutlery: '#C9CED3',
    // sets (sampled from the refs, for the set agent to match)
    officeWallSide: '#FCC374', officeWallSideSh: '#E9A46B', officeWallBack: '#FBEABF', officeWallBackSh: '#F1C6A3', officeFloor: '#FDB569', officeFloorShadow: '#DC9967',
    officeDesk: '#EE8E5C', officeDeskLeg: '#B4C9DC', officeMonitor: '#B6CEE6', officeChair: '#DE875B', officePot: '#B6D0EA', leaf: '#87A26A', leafSh: '#6F8C57',
    windowFrame: '#FBB973', glassTop: '#FDCDB0', glassLow: '#FFE3B5', cloud: '#FEE6CC', cloudBlue: '#C9D3E3',
    livWall: '#C19280', livWallSh: '#B28173', livLampLight: '#EFC995', livFloor: '#B9714B', livFloorShadow: '#9A5E4C', livRug: '#BE917A',
    sofa: '#A9684C', sofaMid: '#915647', sofaSh: '#764540', pillow: '#DA9855', pillowSh: '#BC8157', lampShade: '#FCB953', lampPole: '#9B8981',
    curtain: '#B98E7F', door: '#935A47', doorFrame: '#AE7156', table: '#CD8B5F', tableSh: '#9C6752', livPot: '#8085A7', livLeaf: '#5F7357',
    stBrickBldg: '#B5714A', stBrickWin: '#854C32', stTan: '#BD8249', stOrange: '#F5A454', stSky: '#FCE9A7', stPier: '#C2753E', stRight: '#E77944',
    stDoorFrame: '#C45831', stDoor: '#88553B', stDoorGlass: '#5E9695', stLedgeTop: '#F4D780', stLedgeFace: '#9F9079', stPave: '#FBE689', stPaveLine: '#D9C26E',
    stTree: '#81A73A', stTreeSh: '#6D9233', stTrunk: '#9D6B3B', stPost: '#A9A8A3', stShadow: '#E2BF69',
    // evening multiply for figures in the living room (ref 07: white -> #D2B9C2, skin -> #CEA596)
    tintEvening: '#D2B9C2',
  };
  // px at 1920x1080. figure: silhouettes of a full-body figure (scale 1); detail: pocket, zip, fingers, drawstrings;
  // set: background outlines (the refs draw sets lighter than figures); setDetail: inner set lines.
  const LW = { figure: 4.6, detail: 2.8, set: 3.4, setDetail: 2.3 };
  const INK = C.ink;

  // ================================================================ determinism, colour, geometry
  function hashStr(s) { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rng(seed) { return mulberry32(typeof seed === 'number' ? seed : hashStr(seed)); }
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function h2r(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function r2h(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const x = h2r(a), y = h2r(b); return r2h(lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)); }
  function mul(a, b) { const x = h2r(a), y = h2r(b); return r2h(x[0] * y[0] / 255, x[1] * y[1] / 255, x[2] * y[2] / 255); }
  function rgba(h, a) { const x = h2r(h); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; }
  const sinA = Math.sin, cosA = Math.cos;
  const dir = a => [sinA(a), cosA(a)];                                  // 0 = down, + toward +x
  const along = (p, a, l) => [p[0] + sinA(a) * l, p[1] + cosA(a) * l];
  const angOf = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]);         // inverse of dir
  const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const rot = (p, a) => [p[0] * cosA(a) - p[1] * sinA(a), p[0] * sinA(a) + p[1] * cosA(a)];   // canvas-style rotation

  function P(pts, close) { const p = new Path2D(); for (let i = 0; i < pts.length; i++) i ? p.lineTo(pts[i][0], pts[i][1]) : p.moveTo(pts[i][0], pts[i][1]); if (close !== false) p.closePath(); return p; }
  // smooth curve through points (Catmull-Rom); a point [x, y, 1] is a corner
  function spl(pts, closed, tension) {
    const p = new Path2D(), n = pts.length, k = (tension == null ? 1 : tension) / 6;
    const Q = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
      const c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
      const c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
      p.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
    }
    if (closed) p.closePath();
    return p;
  }
  function ell(x, y, rx, ry, r) { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r || 0, 0, TAU); return p; }
  function circ(x, y, r) { const p = new Path2D(); p.arc(x, y, Math.max(0.1, r), 0, TAU); return p; }
  function rrect(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
  function quadPts(a, c, b, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return o; }
  function fs(g, p, fill, lw) { if (fill) { g.fillStyle = fill; g.fill(p); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(p); } }
  function strokeP(g, p, lw, col) { g.lineWidth = lw; g.strokeStyle = col || INK; g.stroke(p); }
  function polyline(g, pts, lw, col) { strokeP(g, P(pts, false), lw, col); }
  function tubeInk(g, pts, w, lw) { g.lineWidth = w + 2 * lw; g.strokeStyle = INK; g.stroke(P(pts, false)); }
  function tubeFill(g, pts, w, col) { g.lineWidth = w; g.strokeStyle = col; g.stroke(P(pts, false)); }
  function tube(g, pts, w, col, lw) { tubeInk(g, pts, w, lw); tubeFill(g, pts, w, col); }
  // a polyline offset sideways by d (positive = to the left of travel, i.e. -x when travelling +y), trimmed at both ends
  function offsetLine(pts, d, t0, t1) {
    const segs = []; let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = dist(pts[i], pts[i + 1]); segs.push(l); tot += l; }
    const pointAt = s => { let acc = 0; for (let i = 0; i < segs.length; i++) { if (s <= acc + segs[i] || i === segs.length - 1) { const t = clamp((s - acc) / (segs[i] || 1), 0, 1), a = pts[i], b = pts[i + 1], dx = (b[0] - a[0]) / (segs[i] || 1), dy = (b[1] - a[1]) / (segs[i] || 1); return [a[0] + (b[0] - a[0]) * t - dy * d, a[1] + (b[1] - a[1]) * t + dx * d]; } acc += segs[i]; } };
    const out = [], n = 10; for (let i = 0; i <= n; i++) out.push(pointAt(lerp(t0, t1, i / n) * tot)); return out;
  }
  // rectangle band across a limb near its end: from `back` px before point E to `fwd` px past it, half-width hw
  function bandPts(A, E, back, fwd, hw) {
    const a = angOf(A, E), d = dir(a), n = [d[1], -d[0]];
    const p0 = [E[0] - d[0] * back, E[1] - d[1] * back], p1 = [E[0] + d[0] * fwd, E[1] + d[1] * fwd];
    return [[p0[0] + n[0] * hw, p0[1] + n[1] * hw], [p1[0] + n[0] * hw, p1[1] + n[1] * hw], [p1[0] - n[0] * hw, p1[1] - n[1] * hw], [p0[0] - n[0] * hw, p0[1] - n[1] * hw]];
  }
  // 2-bone IK. bend +1 puts the joint clockwise (on screen) of the line from S to T. k scales both bones (foreshortening).
  function ik2(S, T, L1, L2, bend, stretch) {
    const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 1;
    let l1 = L1, l2 = L2;
    if (stretch && d > l1 + l2 - 1) { const k = d / (l1 + l2 - 1); l1 *= k; l2 *= k; }
    const dd = clamp(d, Math.abs(l1 - l2) + 1, l1 + l2 - 1);
    const base = Math.atan2(dy, dx), off = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
    const a = base + (bend >= 0 ? off : -off), E = [S[0] + Math.cos(a) * l1, S[1] + Math.sin(a) * l1];
    const ex = T[0] - E[0], ey = T[1] - E[1], el = Math.hypot(ex, ey) || 1;
    return [E, [E[0] + ex / el * l2, E[1] + ey / el * l2]];
  }

  // ================================================================ stage
  function stage(bg) {
    document.documentElement.style.cssText = 'margin:0;background:' + (bg || '#222');
    document.body.style.cssText = 'margin:0;background:' + (bg || '#222') + ';overflow:hidden';
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.style.cssText = 'display:block;width:100vw;height:56.25vw';
    document.body.appendChild(c);
    const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
    return g;
  }

  // ================================================================ the cast
  const CAST = {
    hero: { skin: C.skin, top: { k: 'hoodie', c: C.hoodie, sh: C.hoodieSh, inner: C.hoodieIn, under: C.white }, bottom: { k: 'trousers', c: C.white, sh: C.whiteSh, cuff: C.white, fly: 1 },
      shoes: { k: 'trainer', c: C.shoeTeal, sole: C.sole, stripes: C.white }, hair: null, brow: INK, h: 1 },
    boss: { skin: C.skin, top: { k: 'shirt', c: C.white, sh: C.whiteSh, cuffC: C.white }, tie: C.tie, belt: C.belt, buckle: C.buckle,
      bottom: { k: 'trousers', c: C.bossTrousers, sh: C.bossTrousersSh, crease: 1, w: 52 }, shoes: { k: 'dress', c: C.shoeBlack, sole: '#262626' },
      hair: { k: 'boss', c: C.bossHair, hi: C.bossHairHi, sh: C.bossHairSh }, brow: '#8E8E8E', browLine: 1, h: 1.01 },
    friend: { skin: C.skin, top: { k: 'tee', c: C.friendTee, sh: C.friendTeeSh }, bottom: { k: 'jeans', c: C.jeans, sh: C.jeansSh, cuff: C.jeansCuff, fly: 1 },
      shoes: { k: 'trainer', c: '#303030', sole: C.white, toe: C.white, laces: C.white }, hair: { k: 'cap', c: C.cap, sh: C.capSh }, brow: INK, h: 1 },
    mum: { skin: C.skin, top: { k: 'cardigan', c: C.mumCardigan, sh: C.mumCardiganSh, under: C.white }, bottom: { k: 'skirt', c: C.mumSkirt, sh: C.mumSkirtSh },
      shoes: { k: 'flat', c: C.shoeBrown }, hair: { k: 'bun', c: C.mumHair, sh: C.mumHairSh }, glasses: 1, brow: '#4A3424', h: 0.965 },
    coworker: { skin: C.cwSkin, top: { k: 'buttonshirt', c: C.cwShirt, sh: C.cwShirtSh }, lanyard: C.lanyard, bottom: { k: 'trousers', c: C.khaki, sh: C.khakiSh },
      shoes: { k: 'dress', c: C.shoeDark, sole: '#3E2F23' }, hair: { k: 'curly', c: '#1A1A1A', hi: '#3C3C3C' }, brow: INK, h: 1.01 },
    stranger: { skin: C.skin, top: { k: 'jacket', c: C.strJacket, sh: C.strJacketSh, under: C.white }, bottom: { k: 'jeans', c: C.strJeans, sh: C.strJeansSh, cuff: '#71A0BD', fly: 1 },
      shoes: { k: 'trainer', c: C.strShoe, sole: C.white, toe: C.white, laces: C.white }, hair: { k: 'bucket', c: C.bucket, sh: C.bucketSh, hi: C.bucketHi }, brow: INK, h: 0.99 },
  };
  // torso geometry per top: shoulder/hem half-widths, hem y, sleeve width, cuff length
  const TOPS = {
    hoodie: { sw: 76, hw: 84, hem: 12, arm: 46, cuff: 20, sleeve: 'long' },
    shirt: { sw: 74, hw: 72, hem: -4, arm: 41, cuff: 15, sleeve: 'long' },
    tee: { sw: 76, hw: 78, hem: 8, arm: 28, sleeveW: 52, sleeve: 'short' },
    cardigan: { sw: 71, hw: 79, hem: -18, arm: 41, cuff: 16, sleeve: 'long' },
    buttonshirt: { sw: 77, hw: 80, hem: 10, arm: 44, cuff: 14, sleeve: 'long' },
    jacket: { sw: 80, hw: 86, hem: 14, arm: 48, cuff: 18, sleeve: 'long' },
  };
  const RIG = { pelvisY: -330, headDy: -370, neckY: -262, R: 100, sh: [72, -200], upper: 118, fore: 110, hipX: 31, hipY: 4, hipXside: 14, thigh: 136, shin: 136, legW: 46, skinLegW: 26 };

  // ================================================================ expressions (as in design/refs/01_expressions.jpg, plus 'guilty' from ref 05)
  // brows: lift / tilt (+ = inner ends up, worried) / arch / thick, in head radii. eyes: r, pupil, lid (upper lid cover 0..1),
  // lidTilt (+ = outer end lower), lower (lower lid), gloss, k:'happy' (closed arcs). mouth: k = smile|frown|grin|o|yawn|grit|scream|wavy|flat.
  const EXPR = {
    neutral: { brows: { lift: 0, tilt: 0, arch: 0.22 }, eyes: { r: 1, pupil: 1 }, mouth: { k: 'smile', w: 0.27, c: 0.09 } },
    happy: { brows: { lift: 0.06, tilt: 0, arch: 0.34 }, eyes: { k: 'happy' }, mouth: { k: 'grin', w: 0.34 }, cheeks: 1 },
    surprised: { brows: { lift: 0.12, tilt: 0.02, arch: 0.34 }, eyes: { r: 1.12, pupil: 0.78 }, mouth: { k: 'o', w: 0.085, h: 0.11 } },
    confused: { browL: { lift: -0.06, tilt: -0.11, arch: 0.04, crease: 1, thick: 1.1 }, browR: { lift: 0.07, tilt: 0, arch: 0.32 }, eyeL: { lid: 0.34, lidTilt: -0.22 }, eyes: { r: 1, pupil: 0.95 }, mouth: { k: 'wavy', w: 0.12 }, look: [-0.15, -0.1] },
    tired: { brows: { lift: 0.02, tilt: 0.11, arch: 0.1 }, eyes: { lid: 0.52, lidTilt: 0.12, lower: 0.12, pupil: 1 }, circles: 1, mouth: { k: 'yawn', w: 0.14, h: 0.18 } },
    angry: { brows: { lift: -0.07, tilt: -0.18, arch: 0.0, thick: 1.4 }, eyes: { lid: 0.3, lidTilt: -0.55, pupil: 1 }, crease: 1, mouth: { k: 'grit', w: 0.19, h: 0.1 } },
    sad: { brows: { lift: 0.02, tilt: 0.14, arch: 0.08 }, eyes: { lid: 0.2, lidTilt: 0.35, pupil: 1.6, gloss: 1, lower: 0.1, pool: 1 }, tears: 1, mouth: { k: 'frown', w: 0.17, c: 0.08 } },
    scared: { brows: { lift: -0.01, tilt: 0.2, arch: 0.05, thick: 1.5 }, eyes: { r: 1.24, pupil: 0.6 }, sweat: 1, worry: 1, mouth: { k: 'scream', w: 0.3, h: 0.2 } },
    firm: { brows: { lift: -0.02, tilt: -0.03, arch: 0.05, thick: 1.1 }, eyes: { lid: 0.2, lidTilt: 0, pupil: 1 }, mouth: { k: 'flat', w: 0.14 } },
    guilty: { brows: { lift: 0.0, tilt: 0.13, arch: 0.06 }, eyes: { lid: 0.42, lidTilt: 0.3, pupil: 1 }, mouth: { k: 'frown', w: 0.13, c: 0.06 }, look: [0.45, 0.75] },
    tired_closed: { brows: { lift: 0.02, tilt: 0.11, arch: 0.1 }, eyes: { lid: 0.62, lidTilt: 0.1, lower: 0.12 }, circles: 1, mouth: { k: 'frown', w: 0.12, c: 0.05 } },
    worried: { brows: { lift: 0.03, tilt: 0.12, arch: 0.08 }, eyes: { r: 1.04, pupil: 0.95 }, mouth: { k: 'flat', w: 0.12 } },
    // cheeky, cartoon-rude: half-lidded side-eye, one brow up, tongue out (rude) or a lopsided smirk (smug)
    flat: null,
    rude: { browL: { lift: 0.1, tilt: 0, arch: 0.34 }, browR: { lift: -0.04, tilt: -0.07, arch: 0.08 }, eyes: { lid: 0.44, lidTilt: -0.05, pupil: 1 }, look: [0.75, -0.2], mouth: { k: 'tongue', w: 0.17 } },
    smug: { browL: { lift: 0.1, tilt: 0, arch: 0.34 }, browR: { lift: -0.04, tilt: -0.07, arch: 0.08 }, eyes: { lid: 0.44, lidTilt: -0.05, pupil: 1 }, look: [0.75, -0.2], mouth: { k: 'smirk', w: 0.17 } },
  };
  EXPR.flat = EXPR.firm;
  function resolveExpr(e, over) {
    const base = typeof e === 'object' && e ? e : (EXPR[e] || EXPR.neutral);
    if (!over) return base;
    const o = Object.assign({}, base);
    for (const k in over) o[k] = (typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k]) ? Object.assign({}, base[k], over[k]) : over[k];
    return o;
  }

  // ================================================================ face (drawn in head space: origin = head centre, R = radius)
  function brow(g, cx, cy, s, b, R, col, line) {
    if (!b) return;
    const bw = 0.205 * R, th = 0.08 * R * (b.thick || 1), lift = (b.lift || 0) * R, tilt = (b.tilt || 0) * R, arch = (b.arch || 0) * R;
    const inner = [cx - s * bw, cy - lift - tilt], outer = [cx + s * bw, cy - lift + tilt * 0.45];
    const ctrl = [cx, cy - lift - arch * 0.65 - tilt * 0.3];
    const pts = quadPts(inner, ctrl, outer, 12), top = [], bot = [];
    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1), a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
      const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const w = th * (0.42 + 0.58 * Math.sin(PI * clamp(t * 0.9 + 0.05, 0, 1))) * 0.5;
      top.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); bot.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    const p = P(top.concat(bot.reverse()));
    g.fillStyle = col; g.fill(p);
    if (line) { g.lineWidth = R * 0.016; g.strokeStyle = INK; g.stroke(p); }
    if (b.crease) polyline(g, quadPts([inner[0] - s * 0.015 * R, inner[1] - 0.05 * R], [inner[0] + s * 0.03 * R, inner[1] - 0.1 * R], [inner[0] + s * 0.02 * R, inner[1] - 0.17 * R], 6), R * 0.022);
  }
  function eye(g, ex, ey, s, e, R, look, blink, skin, white, lw, kx) {
    const er = 0.2 * R * (e.r || 1), ew = er * (kx || 1);
    if (e.k === 'happy') { polyline(g, quadPts([ex - ew * 0.95, ey + er * 0.25], [ex, ey - er * 1.25], [ex + ew * 0.95, ey + er * 0.25], 10), lw * 1.15); return; }
    if (e.k === 'squeeze') { polyline(g, [[ex + s * ew * 0.85, ey - er * 0.75], [ex - s * ew * 0.75, ey], [ex + s * ew * 0.85, ey + er * 0.75]], lw * 1.15); return; }
    if (e.k === 'closed') { polyline(g, quadPts([ex - ew * 0.95, ey], [ex, ey + er * 0.85], [ex + ew * 0.95, ey], 10), lw * 1.1); if (e.lashes) [0.62, 0.95].forEach(t => { const px = ex + s * ew * t, py = ey + er * 0.85 * (1 - t * t) * 0.9; polyline(g, [[px, py], [px + s * er * 0.32, py + er * 0.22]], lw * 0.7); }); return; }
    if (blink >= 0.92) { polyline(g, quadPts([ex - ew * 0.95, ey + er * 0.05], [ex, ey + er * 0.6], [ex + ew * 0.95, ey + er * 0.05], 10), lw * 1.05); return; }
    const pr = 0.084 * R * (e.pupil || 1), lid = Math.max(e.lid || 0, blink || 0), lt = (e.lidTilt || 0) * er;
    const ball = ell(ex, ey, ew, er);
    g.fillStyle = white; g.fill(ball);
    g.save(); g.clip(ball);
    if (e.pool) { g.fillStyle = rgba(C.tear, 0.9); g.fill(ell(ex, ey + er * 0.95, er * 1.1, er * 0.5)); }
    // the pupil can travel to the rim, leaving a clear white on the far side (refs: eyelines read from the white)
    const ll = Math.hypot(look[0], look[1]), lk = ll > 1 ? 1 / ll : 1, mx = Math.max(0, ew - pr * 0.95), my = Math.max(0, er - pr * 1.15);
    const px = ex + look[0] * lk * mx, py = ey + look[1] * lk * my;
    g.fillStyle = INK; g.fill(circ(px, py, pr));
    if (e.gloss) { g.fillStyle = '#FFFFFF'; g.fill(circ(px - pr * 0.36, py - pr * 0.38, pr * 0.3)); g.fill(circ(px + pr * 0.35, py + pr * 0.3, pr * 0.14)); }
    if (lid > 0) {   // upper lid: skin above a (tilted) line
      const y0 = ey - er + 2 * er * lid, a = [ex - s * er * 1.3, y0 - lt], b = [ex + s * er * 1.3, y0 + lt];
      g.fillStyle = skin; g.fill(P([[a[0], ey - er * 2], [b[0], ey - er * 2], b, a]));
      polyline(g, [a, b], lw * 1.05);
    }
    if (e.lower) { const y1 = ey + er - 2 * er * e.lower; g.fillStyle = skin; g.fill(P([[ex - er * 1.3, y1], [ex + er * 1.3, y1], [ex + er * 1.3, ey + er * 2], [ex - er * 1.3, ey + er * 2]])); polyline(g, quadPts([ex - er * 1.2, y1 + er * 0.1], [ex, y1 - er * 0.12], [ex + er * 1.2, y1 + er * 0.1], 6), lw * 0.7); }
    g.restore();
    strokeP(g, ball, lw * 0.95);
  }
  function mouthDraw(g, mx, my, E, R, open, lw, white) {
    let m = E.mouth || { k: 'smile', w: 0.27, c: 0.09 };
    if (m.k === 'sob') {   // a sorrowful O, a little wider at the bottom; talking opens it further
      const w = (m.w || 0.1) * R, h = (m.h || 0.12) * R * (1 + 0.9 * clamp(open || 0, 0, 1)), cy = my + h * 0.2, p = new Path2D();
      p.moveTo(mx - w * 0.8, cy - h * 0.55); p.quadraticCurveTo(mx, cy - h * 1.15, mx + w * 0.8, cy - h * 0.55); p.bezierCurveTo(mx + w * 1.25, cy + h * 0.2, mx + w * 0.8, cy + h, mx, cy + h); p.bezierCurveTo(mx - w * 0.8, cy + h, mx - w * 1.25, cy + h * 0.2, mx - w * 0.8, cy - h * 0.55); p.closePath();
      g.fillStyle = C.mouthIn; g.fill(p); g.save(); g.clip(p); g.fillStyle = C.tongue; g.fill(ell(mx, cy + h * 0.95, w * 0.75, h * 0.5)); g.restore(); strokeP(g, p, lw * 0.85);
      return;
    }
    const openKinds = { grin: 1, o: 1, yawn: 1, scream: 1, grit: 1 };
    if (open > 0.04 && !openKinds[m.k]) {               // talking: an open mouth whose height follows `open`
      const up = m.k === 'smile' ? 1 : m.k === 'frown' ? -1 : 0;
      const w = 0.1 * R + 0.035 * R * open, h = 0.04 * R + 0.15 * R * open, cy = my - 0.02 * R;
      const p = new Path2D(); p.moveTo(mx - w, cy - up * 0.02 * R); p.quadraticCurveTo(mx, cy - h * 0.18 + up * 0.01 * R, mx + w, cy - up * 0.02 * R); p.quadraticCurveTo(mx + w * 0.7, cy + h * 1.15, mx, cy + h * 1.2); p.quadraticCurveTo(mx - w * 0.7, cy + h * 1.15, mx - w, cy - up * 0.02 * R); p.closePath();
      g.fillStyle = C.mouthIn; g.fill(p); g.save(); g.clip(p); g.fillStyle = C.tongue; g.fill(ell(mx + w * 0.1, cy + h * 1.15, w * 0.62, h * 0.5)); g.restore(); strokeP(g, p, lw * 0.85);
      return;
    }
    const w = (m.w || 0.2) * R;
    if (m.k === 'tongue' || m.k === 'smirk') {   // lopsided closed smirk; 'tongue' adds a tongue poking out
      const p = new Path2D(); p.moveTo(mx - w, my + 0.01 * R); p.quadraticCurveTo(mx - w * 0.1, my + 0.06 * R, mx + w, my - 0.06 * R); 
      if (m.k === 'tongue') {
        const tx = mx + w * 0.12, tw = 0.075 * R, ty = my + 0.03 * R, tg = new Path2D();
        tg.moveTo(tx - tw, ty - 0.01 * R); tg.lineTo(tx - tw, ty + 0.07 * R); tg.arc(tx, ty + 0.07 * R, tw, PI, 0, true); tg.lineTo(tx + tw, ty - 0.02 * R); tg.closePath();
        fs(g, tg, C.tongue, lw * 0.8); polyline(g, [[tx, ty + 0.015 * R], [tx, ty + 0.09 * R]], lw * 0.5);
      }
      strokeP(g, p, lw * 0.85); polyline(g, [[mx + w, my - 0.06 * R], [mx + w * 1.12, my - 0.1 * R]], lw * 0.6);
    } else if (m.k === 'smile' || m.k === 'frown') {
      const c = (m.c || 0.08) * R * (m.k === 'smile' ? 1 : -1);
      polyline(g, quadPts([mx - w, my - c * 0.25], [mx, my + c * 1.5], [mx + w, my - c * 0.25], 12), lw * 0.85);
      if (m.k === 'frown') { [-1, 1].forEach(s => polyline(g, [[mx + s * w * 1.0, my - c * 0.25], [mx + s * w * 1.12, my - c * 0.25 + 0.035 * R]], lw * 0.6)); }
    } else if (m.k === 'flat') {
      polyline(g, quadPts([mx - w, my + 0.01 * R], [mx, my - 0.015 * R], [mx + w, my + 0.01 * R], 8), lw * 0.85);
    } else if (m.k === 'wavy') {
      const p = new Path2D(); p.moveTo(mx - w, my + 0.03 * R); p.bezierCurveTo(mx - w * 0.35, my - 0.045 * R, mx + w * 0.2, my + 0.07 * R, mx + w, my - 0.01 * R); strokeP(g, p, lw * 0.85);
    } else if (m.k === 'grin') {
      const p = new Path2D(); p.moveTo(mx - w, my - 0.04 * R); p.quadraticCurveTo(mx, my + 0.05 * R, mx + w, my - 0.04 * R); p.quadraticCurveTo(mx + w * 0.75, my + 0.32 * R, mx, my + 0.33 * R); p.quadraticCurveTo(mx - w * 0.75, my + 0.32 * R, mx - w, my - 0.04 * R); p.closePath();
      g.fillStyle = C.mouthIn; g.fill(p); g.save(); g.clip(p);
      const t = new Path2D(); t.moveTo(mx - w * 1.2, my - 0.2 * R); t.lineTo(mx + w * 1.2, my - 0.2 * R); t.lineTo(mx + w * 1.2, my + 0.06 * R); t.quadraticCurveTo(mx, my + 0.3 * R, mx - w * 1.2, my + 0.06 * R); t.closePath();
      g.fillStyle = white; g.fill(t); polyline(g, quadPts([mx - w, my + 0.06 * R], [mx, my + 0.26 * R], [mx + w, my + 0.06 * R], 10), lw * 0.55); g.restore();
      strokeP(g, p, lw * 0.85);
      [-1, 1].forEach(s => polyline(g, [[mx + s * w * 0.98, my - 0.08 * R], [mx + s * w * 1.1, my - 0.01 * R]], lw * 0.6));
    } else if (m.k === 'o' || m.k === 'yawn') {
      const h = (m.h || 0.12) * R, p = ell(mx, my + h * 0.15, w, h);
      g.fillStyle = C.mouthIn; g.fill(p); g.save(); g.clip(p); g.fillStyle = C.tongue; g.fill(ell(mx + w * 0.1, my + h * 1.0, w * 0.8, h * 0.55)); g.restore(); strokeP(g, p, lw * 0.85);
    } else if (m.k === 'grit') {
      const h = (m.h || 0.1) * R, p = new Path2D();
      p.moveTo(mx - w, my + h * 0.15); p.quadraticCurveTo(mx, my - h * 0.75, mx + w, my + h * 0.15); p.quadraticCurveTo(mx + w * 1.05, my + h * 0.75, mx + w * 0.8, my + h * 0.9); p.quadraticCurveTo(mx, my + h * 0.55, mx - w * 0.8, my + h * 0.9); p.quadraticCurveTo(mx - w * 1.05, my + h * 0.75, mx - w, my + h * 0.15); p.closePath();
      g.fillStyle = white; g.fill(p); g.save(); g.clip(p);
      polyline(g, quadPts([mx - w, my + h * 0.42], [mx, my + h * 0.05], [mx + w, my + h * 0.42], 8), lw * 0.55);
      [-0.55, -0.18, 0.18, 0.55].forEach(t => polyline(g, [[mx + t * w, my - h], [mx + t * w, my + h]], lw * 0.5)); g.restore(); strokeP(g, p, lw * 0.85);
    } else if (m.k === 'scream') {
      const h = (m.h || 0.14) * R, p = new Path2D();
      // ref 01 'scared': a wide open mouth, top lip arched up, the upper teeth showing, the tongue low
      p.moveTo(mx - w, my + h * 0.55); p.quadraticCurveTo(mx, my - h * 0.5, mx + w, my + h * 0.55); p.bezierCurveTo(mx + w * 1.02, my + h * 1.45, mx + w * 0.55, my + h * 1.9, mx, my + h * 1.9); p.bezierCurveTo(mx - w * 0.55, my + h * 1.9, mx - w * 1.02, my + h * 1.45, mx - w, my + h * 0.55); p.closePath();
      g.fillStyle = C.mouthIn; g.fill(p); g.save(); g.clip(p);
      const t = new Path2D(); t.moveTo(mx - w * 1.1, my + h * 0.98); t.quadraticCurveTo(mx, my - h * 0.1, mx + w * 1.1, my + h * 0.98); t.lineTo(mx + w * 1.1, my - h); t.lineTo(mx - w * 1.1, my - h); t.closePath();
      g.fillStyle = white; g.fill(t); g.fillStyle = C.tongue; g.fill(ell(mx, my + h * 1.85, w * 0.58, h * 0.45)); g.restore(); strokeP(g, p, lw * 0.85);
    }
  }
  function drop(g, x, y, r, col, lw, a) {   // a tear or sweat drop, point up
    g.save(); g.translate(x, y); g.rotate(a || 0);
    const p = new Path2D(); p.moveTo(0, -r * 1.9); p.bezierCurveTo(r * 0.5, -r * 0.9, r * 1.05, -r * 0.3, r, r * 0.25); p.arc(0, r * 0.25, r, 0, PI); p.bezierCurveTo(-r * 1.05, -r * 0.3, -r * 0.5, -r * 0.9, 0, -r * 1.9); p.closePath();
    fs(g, p, col, lw); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill(ell(-r * 0.35, -r * 0.05, r * 0.2, r * 0.32, 0.3)); g.restore();
  }
  function questionMark(g, x, y, s, lw) {
    const p = new Path2D(); p.moveTo(x - 0.5 * s, y - 0.5 * s); p.bezierCurveTo(x - 0.5 * s, y - 1.15 * s, x + 0.55 * s, y - 1.15 * s, x + 0.5 * s, y - 0.45 * s); p.bezierCurveTo(x + 0.45 * s, y - 0.05 * s, x, y - 0.05 * s, x, y + 0.35 * s);
    strokeP(g, p, lw); g.fillStyle = INK; g.fill(circ(x, y + 0.8 * s, lw * 0.75));
  }
  // a three-quarter turn: the features slide toward the turn side of the head circle, the far eye narrows, the nose
  // hooks toward the turn side; turn is relative to the facing (+ = toward where the figure faces)
  function faceGeo(R, turn, nod) {
    const t = clamp(turn || 0, -1, 1), at = Math.abs(t), sd = t < 0 ? -1 : 1;
    const fx = t * 0.33 * R, ES = 0.385 * R * (1 - 0.2 * at), eyeY = 0.04 * R + (nod || 0) * 0.1 * R;
    return { t, at, sd, fx, ES, eyeY, kx: s => (at > 0.02 && s !== sd ? 1 - 0.3 * at : 1), ex: s => fx + s * ES,
      noseX: fx + t * 0.12 * R, noseDir: at > 0.12 ? sd : 1, mouthX: fx + t * 0.08 * R, mouthK: 1 - 0.18 * at };
  }
  function normLook(l) { return l == null ? null : typeof l === 'number' ? [l, 0] : Array.isArray(l) ? l : [l.x || 0, l.y || 0]; }
  function brows(g, R, o, F, E, G) {   // drawn after hair and hats, so a fringe or a brim never hides them
    const lw = F.lw;
    [-1, 1].forEach(s => { const b = Object.assign({}, E.brows, s < 0 ? E.browL : E.browR); g.save(); g.translate(G.ex(s), 0); g.scale(G.kx(s), 1); brow(g, s * 0.01 * R, G.eyeY - 0.36 * R, s, b, R, F.browC, F.ch.browLine); g.restore(); });
    if (E.crease) [-1, 1].forEach(s => polyline(g, [[G.fx + s * 0.05 * R, G.eyeY - 0.36 * R], [G.fx + s * 0.035 * R, G.eyeY - 0.24 * R]], lw * 0.55));
    if (E.worry) [-1, 1].forEach(s => { const x = G.fx + s * 0.085 * R, y = G.eyeY - 0.5 * R; polyline(g, quadPts([x - s * 0.04 * R, y + 0.02 * R], [x, y - 0.03 * R], [x + s * 0.035 * R, y + 0.035 * R], 5), lw * 0.5); });
  }
  function face(g, R, o, F, E, G) {
    E = E || resolveExpr(o.expr, o.face); G = G || faceGeo(R, o.turn, o.nod);
    const skin = F.skinC, white = mix('#FFFFFF', F.c('#FFFFFF'), 0.45), lw = F.lw;
    const turn = G.t, fx = G.fx, nod = o.nod || 0, eyeY = G.eyeY, ES = G.ES;
    const look = normLook(o.look) || E.look || [turn * 0.9, 0], blink = o.blink || 0;
    if (E.circles) [-1, 1].forEach(s => { g.fillStyle = C.circles; g.fill(ell(fx + s * ES, eyeY + 0.08 * R, 0.25 * R, 0.2 * R)); });
    [-1, 1].forEach(s => { const e = Object.assign({}, E.eyes, s < 0 ? E.eyeL : E.eyeR); eye(g, fx + s * ES, eyeY, s, e, R, look, blink, skin, white, lw, G.kx(s)); });
    // nose: a small hook, open toward the side the face is turned to
    { const nx = G.noseX + G.noseDir * 0.025 * R, ny = eyeY + 0.25 * R, r = 0.052 * R; g.save(); g.translate(nx, ny); g.scale(G.noseDir, 1); const p = new Path2D(); p.arc(0, 0, r, -PI / 2 - 0.5, PI / 2 - 0.15, true); strokeP(g, p, lw * 0.75); g.restore(); }
    g.save(); g.translate(G.mouthX, 0); g.scale(G.mouthK, 1); mouthDraw(g, 0, eyeY + 0.47 * R + nod * 0.03 * R, E, R, o.mouth || 0, lw / G.mouthK, white); g.restore();
    if (E.cheeks) [-1, 1].forEach(s => { const bx = fx + s * (ES + 0.25 * R), by = eyeY + 0.02 * R; [-1, 0, 1].forEach(k => polyline(g, [[bx, by + k * 0.055 * R], [bx + s * 0.065 * R, by + k * 0.075 * R]], lw * 0.55)); });
    if (E.tears === 2) [-1, 1].forEach(s => {   // tears of joy: a stream from each (closed) eye
      const er = 0.175 * R, x0 = fx + s * (ES + er * 0.55), y0 = eyeY + er * 0.35, p = new Path2D();
      p.moveTo(x0 - s * 0.03 * R, y0); p.bezierCurveTo(x0 - s * 0.035 * R, y0 + 0.12 * R, x0 - s * 0.02 * R, y0 + 0.2 * R, x0 - s * 0.05 * R, y0 + 0.28 * R); if (s > 0) p.arc(x0 - s * 0.005 * R, y0 + 0.29 * R, 0.048 * R, PI, 0, true); else p.arc(x0 - s * 0.005 * R, y0 + 0.29 * R, 0.048 * R, 0, PI, false); p.bezierCurveTo(x0 + s * 0.05 * R, y0 + 0.18 * R, x0 + s * 0.04 * R, y0 + 0.1 * R, x0 + s * 0.04 * R, y0); p.closePath();
      fs(g, p, C.tear, lw * 0.5);
    });
    else if (E.tears) {
      const er = 0.175 * R;
      drop(g, fx - ES + er * 0.7, eyeY + er * 0.95, 0.045 * R, C.tear, lw * 0.5, 0.25);
      const x0 = fx + ES + er * 0.25, y0 = eyeY + er * 0.75, p = new Path2D();
      p.moveTo(x0 - 0.03 * R, y0); p.bezierCurveTo(x0 - 0.035 * R, y0 + 0.12 * R, x0 - 0.02 * R, y0 + 0.2 * R, x0 - 0.05 * R, y0 + 0.28 * R); p.arc(x0 - 0.005 * R, y0 + 0.29 * R, 0.048 * R, PI, 0, true); p.bezierCurveTo(x0 + 0.05 * R, y0 + 0.18 * R, x0 + 0.04 * R, y0 + 0.1 * R, x0 + 0.04 * R, y0); p.closePath();
      fs(g, p, C.tear, lw * 0.5);
    }
    if (E.sweat) [[-0.72, -0.28, -0.3, 0.055], [-0.18, -0.86, 0, 0.045], [0.55, -0.74, 0.2, 0.05], [0.9, -0.12, 0.35, 0.055], [-0.88, 0.22, -0.4, 0.045]].forEach(([x, y, a, r]) => drop(g, x * R, y * R, r * R, C.sweat, lw * 0.5, a));
    if (o.marks && E === EXPR.confused || o.marks === true) { questionMark(g, 0.88 * R, -1.05 * R, 0.17 * R, lw * 0.95); questionMark(g, 1.18 * R, -0.85 * R, 0.14 * R, lw * 0.85); }
  }

  // ================================================================ hair and hats (authored at R = 100, head centre origin)
  function hair(g, ch, F, back) {
    const hr = ch.hair; if (!hr) return;
    if (HAIR2[hr.k]) return HAIR2[hr.k](g, hr, F, back);   // the kinds added for the family (short, side, puffs, braids, headwrap, gele, curl)
    const lw = F.lw, ld = F.ld, c = F.c;
    if (hr.k === 'bun') {
      if (back) { const b = circ(4, -112, 30); fs(g, b, c(hr.c), lw); polyline(g, quadPts([-18, -118], [4, -96], [26, -116], 6), ld); return; }
      const p = spl([[-103, 34], [-108, -18], [-96, -66], [-62, -100], [-4, -112], [58, -102], [96, -68], [108, -18], [104, 34, 1], [90, 34, 1], [90, -8], [78, -44], [46, -64], [14, -70, 1], [-12, -58], [-46, -56], [-76, -40], [-88, -8], [-90, 34, 1]], true, 0.9);
      fs(g, p, c(hr.c), lw);
      g.save(); g.clip(p); g.fillStyle = c(hr.sh); g.fill(spl([[60, -100], [100, -66], [110, 0], [92, 40], [86, -20], [70, -60]], true)); g.restore(); strokeP(g, p, lw);
      [[[14, -70], [-30, -96], [-70, -82]], [[22, -72], [60, -86], [86, -58]], [[-60, -76], [-86, -40], [-94, 10]]].forEach(q => strokeP(g, spl(q, false), ld));
      return;
    }
    if (back) return;
    if (hr.k === 'boss') {
      const p = spl([[-101, 4], [-107, -42], [-94, -84], [-62, -110], [-16, -120], [30, -122], [66, -116], [94, -102], [100, -84], [106, -50], [104, -14], [100, 6, 1], [88, 6, 1], [86, -30], [78, -54], [58, -66], [34, -56], [14, -66], [-16, -62], [-50, -58], [-76, -44], [-88, -14], [-90, 4, 1]], true, 0.9);
      fs(g, p, c(hr.c), lw);
      g.save(); g.clip(p);
      g.fillStyle = c(hr.hi); g.fill(spl([[70, -60], [96, -70], [108, -20], [104, 10], [88, 6], [86, -30]], true)); g.fill(spl([[-70, -56], [-98, -60], [-108, -10], [-104, 10], [-88, 6], [-86, -26]], true));
      g.fillStyle = c(hr.sh); g.fill(spl([[-40, -110], [20, -118], [70, -104], [30, -96], [-10, -92]], true));
      g.restore(); strokeP(g, p, lw);
      [[[-56, -98], [-20, -90], [12, -68]], [[14, -108], [50, -100], [74, -72]], [[56, -116], [86, -96]], [[-86, -62], [-74, -50]]].forEach(q => strokeP(g, spl(q, false), ld));
    } else if (hr.k === 'cap') {
      g.save(); g.translate(0, -9);
      const crown = spl([[-101, -38, 1], [-100, -70], [-74, -108], [0, -124], [74, -108], [100, -70], [101, -38, 1], [0, -56]], true, 0.9);
      fs(g, crown, c(hr.c), lw);
      g.save(); g.clip(crown); g.fillStyle = c(hr.sh); g.fill(spl([[40, -116], [92, -86], [104, -40], [70, -48], [64, -90]], true)); g.restore(); strokeP(g, crown, lw);
      [[[0, -122], [-30, -96], [-52, -56]], [[0, -122], [30, -96], [52, -56]]].forEach(q => strokeP(g, spl(q, false), ld));
      fs(g, circ(0, -124, 7), c(hr.c), ld);
      const brim = new Path2D(); brim.moveTo(-102, -44); brim.quadraticCurveTo(0, -66, 102, -44); brim.quadraticCurveTo(110, -36, 104, -30); brim.quadraticCurveTo(0, -42, -104, -30); brim.quadraticCurveTo(-110, -36, -102, -44); brim.closePath();
      fs(g, brim, c(hr.sh), lw);
      g.restore();
    } else if (hr.k === 'curly') {
      const r = rng('curls'), circles = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, a = PI * (1.0 + 1.0 * t); circles.push([Math.cos(a) * 98, -30 + Math.sin(a) * 98, 23 + r() * 6]); }
      for (let i = 0; i < 7; i++) circles.push([-60 + i * 20, -82 + (i % 2) * 5, 14 + r() * 3]);
      circles.push([0, -92, 50], [-40, -97, 44], [40, -97, 44]);
      g.strokeStyle = INK; g.lineWidth = lw * 2; circles.forEach(q => g.stroke(circ(q[0], q[1], q[2])));
      g.fillStyle = c(hr.c); circles.forEach(q => g.fill(circ(q[0], q[1], q[2])));
      g.strokeStyle = c(hr.hi); g.lineWidth = ld * 0.9;
      circles.slice(0, 13).forEach((q, i) => { if (i % 2) return; const p = new Path2D(); p.arc(q[0] * 0.8, q[1] * 0.8 - 6, q[2] * 0.45, 0.6, 2.6); g.stroke(p); });
    } else if (hr.k === 'bucket') {
      g.save(); g.translate(0, -16);
      const crown = new Path2D(); crown.moveTo(-70, -52); crown.bezierCurveTo(-68, -86, -56, -106, -24, -108); crown.lineTo(24, -108); crown.bezierCurveTo(56, -106, 68, -86, 70, -52); crown.closePath();
      fs(g, crown, c(hr.c), lw);
      g.save(); g.clip(crown); g.fillStyle = c(hr.sh); g.fill(P([[30, -124], [76, -124], [76, -48], [44, -48]])); g.restore(); strokeP(g, crown, lw);
      const brim = new Path2D(); brim.moveTo(-72, -62); brim.quadraticCurveTo(0, -74, 72, -62); brim.quadraticCurveTo(110, -46, 134, -4); brim.quadraticCurveTo(136, 6, 124, 4); brim.quadraticCurveTo(0, -30, -124, 4); brim.quadraticCurveTo(-136, 6, -134, -4); brim.quadraticCurveTo(-110, -46, -72, -62); brim.closePath();
      fs(g, brim, c(hr.hi), lw);
      g.save(); g.clip(brim); g.fillStyle = c(hr.c); g.fill(spl([[-140, 8], [0, -22], [140, 8], [140, 24], [-140, 24]], true)); g.restore(); strokeP(g, brim, lw);
      polyline(g, quadPts([-68, -68], [0, -80], [68, -68], 10), ld);
      g.restore();
    }
  }
  function glasses(g, F, G) {
    const y = G.eyeY, r = 25, lw = F.lw * 0.85, rx = s => r * G.kx(s);
    [-1, 1].forEach(s => { const p = ell(G.ex(s), y, rx(s), r); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(p); strokeP(g, p, lw); const ox = G.ex(s) + s * rx(s); if (s * (s * 97 - ox) > 2) polyline(g, [[ox, y - 4], [s * 97, y - 8]], lw * 0.8); });
    polyline(g, quadPts([G.ex(-1) + rx(-1), y - 2], [G.fx, y - 10], [G.ex(1) - rx(1), y - 2], 6), lw * 0.8);
  }
  function drawHead(g, ch, F, o) {   // head space, R = 100
    let E = resolveExpr(o.expr, o.face); const G = faceGeo(100, o.turn, o.nod);
    if (ch.browAdj || ch.young) E = faceAdjust(E, ch);
    hair(g, ch, F, true);
    fs(g, circ(0, 0, 100), F.skinC, F.lw);
    if (ch.blush) blush(g, ch, F, G);
    if (ch.beard) beardJaw(g, ch, F, G);
    face(g, 100, o, F, E, G);
    if (ch.lashes) lashes(g, F, G, E, o.blink);
    if (ch.mole) { g.fillStyle = F.c('#4A2E22'); g.fill(circ(G.mouthX + 30, G.eyeY + 37, 3.4)); }
    if (ch.beard || ch.moustache) moustache(g, ch.moustache || ch.beard, F, G, !!ch.beard || !!ch.moustacheSmall);
    if (ch.goatee) goatee(g, ch.goatee, F, G);
    hair(g, ch, F, false);
    if (ch.hat) hat(g, ch, F);
    if (ch.earrings) earrings(g, ch.earrings, F);
    if (ch.hoops) hoops(g, ch.hoops, F);
    if (ch.studs) studs(g, ch.studs, F);
    brows(g, 100, o, F, E, G);
    if (ch.glasses === 'cat') catGlasses(g, F, G, ch.glassesC); else if (ch.glasses) glasses(g, F, G);
    if (o.headset) headset(g, F, G);
    if (o.zip != null) zipper(g, F, G, o.zip);
    if (o.sweat > 0) sweatDrops(g, F, G, o.sweat, o.sweatPhase);
  }

  // ================================================================ hands (wrist at origin, fingers toward +y, thumb toward +x)
  // f: [base x, fan angle, length, curl]; t: [base x, base y, angle, length, curl]
  const HANDS = {
    relax: { f: [[10.5, 0.08, 26, 0.38], [3.5, 0.03, 28, 0.44], [-3.6, -0.04, 27, 0.46], [-10.6, -0.1, 23, 0.4]], t: [15, 11, 0.5, 21, 0.25] },
    flat: { f: [[10.5, 0.03, 29, 0.06], [3.5, 0, 31, 0.06], [-3.6, -0.02, 30, 0.06], [-10.6, -0.05, 26, 0.06]], t: [15, 11, 0.3, 21, 0.05] },
    open: { f: [[10.5, 0.36, 29, 0], [3.5, 0.12, 31, 0], [-3.6, -0.12, 30, 0], [-10.6, -0.36, 25, 0]], t: [16, 12, 1.15, 23, -0.05] },
    point: { f: [[10.5, 0.02, 34, 0], [3.5, 0.1, 17, 1.7], [-3.6, 0.1, 16, 1.7], [-10.6, 0.1, 14, 1.6]], t: [14, 13, -0.15, 18, 0.7] },
    fist: { f: [[10.5, 0.1, 17, 1.7], [3.5, 0.1, 18, 1.7], [-3.6, 0.1, 17, 1.7], [-10.6, 0.1, 15, 1.6]], t: [14, 12, -0.2, 17, 0.6] },
    hold: { f: [[10.5, 0.1, 26, 0.95], [3.5, 0.08, 28, 1.0], [-3.6, 0.06, 27, 1.0], [-10.6, 0.04, 23, 0.95]], t: [15, 10, 0.2, 21, -0.35] },
    chin: { f: [[10.5, 0.45, 28, 1.05], [3.5, 0.1, 17, 1.7], [-3.6, 0.1, 16, 1.7], [-10.6, 0.1, 14, 1.6]], t: [15, 10, 1.25, 22, 0.1] },
    thumb: { f: [[10.5, 0.1, 17, 1.7], [3.5, 0.1, 18, 1.7], [-3.6, 0.1, 17, 1.7], [-10.6, 0.1, 15, 1.6]], t: [12, 8, 2.75, 24, 0] },
    clasp: { f: [[10.5, 0.3, 24, 1.1], [3.5, 0.25, 26, 1.1], [-3.6, 0.2, 25, 1.1], [-10.6, 0.15, 22, 1.05]], t: [15, 9, -0.55, 21, 0.2] },
    peace: { f: [[10.5, 0.3, 32, 0], [3.5, -0.16, 33, 0], [-3.6, 0.12, 15, 1.7], [-10.6, 0.12, 13, 1.6]], t: [14, 13, -0.35, 17, 0.75] },
  };
  const FW = 11.8, TW = 12.6, HAND_K = 0.9, handCache = {};   // HAND_K: overall hand size (refs: a hand is ~0.3 of the head)
  function handParts(name) {
    if (handCache[name]) return handCache[name];
    const sh = HANDS[name] || HANDS.relax;
    const fingers = sh.f.map(([bx, fan, L, curl]) => { const B = [bx, 32], a1 = fan + curl * 0.35, a2 = fan + curl * 1.5, M = along(B, a1, L * 0.52); return [B, M, along(M, a2, L * 0.5)]; });
    const [tx, ty, ta, tl, tc] = sh.t, TB = [tx, ty], TM = along(TB, ta, tl * 0.55);
    return (handCache[name] = { fingers, thumb: [TB, TM, along(TM, ta - tc * 1.2, tl * 0.5)] });
  }
  // 'thumb' is drawn upright in body space whatever the forearm does: a fist with the knuckles toward the viewer, the curled
  // fingers stacked on the outer side, the thumb pointing straight up off the top (ref 04). Facing -1 mirrors it, up stays up.
  function drawThumbsUp(F, Wr, a, s) {
    const g = F.g, lw = F.lw * 0.9 * (F.hlk || 1), k = (s || 1) * HAND_K * 1.3, d = dir(a), sx = d[0] >= 0 ? 1 : -1;   // drawn big, as the ref does
    g.save(); g.translate(Wr[0] + d[0] * 15 * k, Wr[1] + d[1] * 15 * k); g.scale(sx * k, k);
    const fist = new Path2D();   // outer (+x) edge scalloped by the four curled fingers
    fist.moveTo(-16, -16); fist.quadraticCurveTo(-21, -15, -21, -6); fist.lineTo(-20, 12); fist.quadraticCurveTo(-19, 21, -9, 21);
    fist.lineTo(10, 21); [[15, 9], [15, -1], [15, -10], [14, -18]].forEach(([x, y], i) => fist.arc(x, y + 0.5, 5.6 - (i === 3 ? 0.6 : 0), PI / 2, -PI / 2, true));
    fist.lineTo(8, -23); fist.quadraticCurveTo(-4, -24, -16, -16); fist.closePath();
    const th = [[-9, -12], [-8, -30], [-5, -40]];
    g.strokeStyle = INK; g.lineWidth = lw * 2 / k; g.stroke(fist);
    g.lineWidth = 12.5 + 2 * lw / k; g.stroke(P(th, false));
    g.fillStyle = F.skinC; g.fill(fist); g.strokeStyle = F.skinC; g.lineWidth = 12.5; g.stroke(P(th, false));
    g.lineWidth = F.ld * 0.8 / k; g.strokeStyle = INK;
    [4.5, -5, -14].forEach(y => g.stroke(P([[17, y], [5, y + 0.5]], false)));          // the gaps between the curled fingers
    g.stroke(P([[-2, -19], [-1, -9], [5, -4]], false));                                    // the thumb's base crease over the index
    g.restore();
  }
  // 'stop': a flat hand held upright at the end of the arm, fingers together and up, thumb to the inner side: a polite no
  function drawStopHand(F, Wr, a, s) {
    const g = F.g, lw = F.lw * 0.9 * (F.hlk || 1), k = (s || 1) * HAND_K * 1.12, d = dir(a), sx = d[0] >= 0 ? 1 : -1;
    g.save(); g.translate(Wr[0] + d[0] * 9 * k, Wr[1] + d[1] * 9 * k); g.scale(sx * k, k);
    const palm = rrect(-15, -34, 33, 38, 10);
    const fingers = [[-8, -30, -8.5, -56], [0, -32, 0.5, -61], [8, -32, 9, -59], [15, -28, 16.5, -50]].map(([x0, y0, x1, y1]) => [[x0, y0], [x1, y1]]);
    const thumb = [[-11, -8], [-20, -20], [-27, -31]];
    g.strokeStyle = INK; g.lineWidth = lw * 2 / k; g.stroke(palm);
    g.lineWidth = 10.5 + 2 * lw / k; fingers.forEach(f => g.stroke(P(f, false))); g.lineWidth = 11.5 + 2 * lw / k; g.stroke(P(thumb, false));
    g.fillStyle = F.skinC; g.fill(palm); g.strokeStyle = F.skinC; g.lineWidth = 10.5; fingers.forEach(f => g.stroke(P(f, false))); g.lineWidth = 11.5; g.stroke(P(thumb, false));
    g.lineWidth = F.ld * 0.8 / k; g.strokeStyle = INK;
    [[-4, -50, -4, -36], [4.5, -52, 4.5, -37], [12, -48, 12, -36]].forEach(([x0, y0, x1, y1]) => g.stroke(P([[x0, y0], [x1, y1]], false)));
    g.stroke(P([[-9, -14], [-6, -24]], false));
    g.restore();
  }
  function drawHand(F, Wr, a, shape, flip, s) {
    if (!shape || shape === 'pocket' || shape === 'none') return;
    if (shape === 'thumb') return drawThumbsUp(F, Wr, a, s);
    if (shape === 'stop') return drawStopHand(F, Wr, a, s);
    if (shape === 'pray') return drawPrayHands(F, Wr, s);
    const g = F.g, pr = handParts(shape), lw = F.lw * 0.9 * (F.hlk || 1);
    const k = (s || 1) * HAND_K;
    g.save(); g.translate(Wr[0], Wr[1]); g.rotate(-a); g.scale((flip || 1) * k, k);
    const palm = ell(0, 21, 19, 21);
    g.strokeStyle = INK; g.lineWidth = lw * 2; g.stroke(palm);
    g.lineWidth = FW + 2 * lw; pr.fingers.forEach(f => g.stroke(P(f, false)));
    g.lineWidth = TW + 2 * lw; g.stroke(P(pr.thumb, false));
    g.fillStyle = F.skinC; g.fill(palm); g.strokeStyle = F.skinC;
    g.lineWidth = FW; pr.fingers.forEach(f => g.stroke(P(f, false)));
    g.lineWidth = TW; g.stroke(P(pr.thumb, false));
    g.lineWidth = F.ld * 0.8; g.strokeStyle = INK;
    for (let i = 0; i < 3; i++) {   // short lines in the gaps, from between the tips back toward the knuckles
      const a = pr.fingers[i], b = pr.fingers[i + 1], tip = [(a[2][0] + b[2][0]) / 2, (a[2][1] + b[2][1]) / 2], mid = [(a[1][0] + b[1][0]) / 2, (a[1][1] + b[1][1]) / 2];
      const L = dist(tip, mid) || 1, k0 = 4 / L, k1 = 0.62;
      g.stroke(P([[lerp(tip[0], mid[0], k0), lerp(tip[1], mid[1], k0)], [lerp(tip[0], mid[0], k1), lerp(tip[1], mid[1], k1)]], false));
    }
    { const t = pr.thumb; g.stroke(P([lerp2(t[0], t[1], 0.35), lerp2(t[1], t[2], 0.3)], false)); }
    g.restore();
  }

  // ================================================================ shoes (ankle at origin, toe toward +x, y down)
  const SHOE = {
    trainer: 'M -20,-6 C -30,4 -33,26 -31,38 L -31,46 Q -31,54 -23,54 L 64,54 Q 78,54 78,40 C 78,24 66,15 50,12 C 36,9 26,4 18,-6 Z',
    dress: 'M -19,-6 C -27,6 -30,28 -29,42 L -29,47 Q -29,52 -24,52 L 64,52 Q 74,52 73,43 C 71,31 60,25 46,21 C 33,17 24,6 17,-6 Z',
    flat: 'M -14,-2 C -20,6 -22,16 -21,22 Q -21,27 -16,27 L 48,27 Q 56,27 55,20 C 53,13 43,10 33,9 C 24,8 18,3 13,-2 Z',
  };
  function drawShoe(F, A, sgn, stance, footA) {
    const g = F.g, sp = F.ch.shoes, k = sp.k || 'trainer', lw = F.lw;
    if (typeof SHOE[k] === 'string') SHOE[k] = new Path2D(SHOE[k]);
    const p = SHOE[k];
    const sk = F.shoeK || 1;
    g.save(); g.translate(A[0], A[1]); g.rotate(sgn * (footA || 0)); g.scale(sgn * (stance === 'front' ? 0.96 : 1) * sk, (stance === 'front' ? 0.94 : 1) * sk);
    fs(g, p, F.c(sp.c), 0);
    g.save(); g.clip(p);
    if (k === 'trainer') {
      if (sp.toe) { g.fillStyle = F.c(sp.toe); g.fill(ell(72, 42, 22, 22)); polyline(g, quadPts([52, 54], [50, 28], [70, 18], 6), F.ld); }
      g.fillStyle = F.c(sp.sole); g.fillRect(-40, 41, 130, 20); polyline(g, [[-40, 41], [90, 41]], F.ld);
      if (sp.stripes) [[2, 13, 15, 33], [14, 12, 27, 31]].forEach(([x0, y0, x1, y1]) => tube(g, [[x0, y0], [x1, y1]], 4.5, F.c(sp.stripes), F.ld * 0.55));
      if (sp.laces) [[18, 2, 30, 8], [27, 9, 38, 13], [36, 13, 46, 16]].forEach(([x0, y0, x1, y1]) => tube(g, [[x0, y0], [x1, y1]], 3.4, F.c(sp.laces), F.ld * 0.45));
    } else if (k === 'dress') { g.fillStyle = F.c(sp.sole || INK); g.fillRect(-40, 45, 130, 12); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(ell(44, 30, 18, 6, -0.3)); }
    g.restore();
    strokeP(g, p, lw / sk);
    g.restore();
  }

  // ================================================================ torsos (torso space: origin = pelvis, rotated by lean)
  function torsoPath(t) {
    const sw = t.sw, hw = t.hw, hem = t.hem, ny = -258, sy = -214, nw = 36, p = new Path2D();
    p.moveTo(-nw, ny); p.bezierCurveTo(-nw - 26, ny + 2, -sw + 1, sy - 6, -sw, sy + 16); p.lineTo(-hw, hem - 10); p.quadraticCurveTo(-hw, hem, -hw + 10, hem);
    p.lineTo(hw - 10, hem); p.quadraticCurveTo(hw, hem, hw, hem - 10); p.lineTo(sw, sy + 16); p.bezierCurveTo(sw - 1, sy - 6, nw + 26, ny + 2, nw, ny); p.closePath();
    return p;
  }
  function neck(F, w, y1) { const g = F.g, p = P([[-w, -300], [-w, y1], [w, y1], [w, -300]]); g.fillStyle = F.skinC; g.fill(p); polyline(g, [[-w, -282], [-w, y1]], F.lw * 0.8); polyline(g, [[w, -282], [w, y1]], F.lw * 0.8); }
  function torsoDetails(F, t) {
    const g = F.g, lw = F.lw, ld = F.ld, c = F.c, ch = F.ch, body = F.torsoP;
    if (t.k === 'hoodie') {
      g.save(); g.clip(body); polyline(g, [[-t.hw - 5, -10], [t.hw + 5, -10]], ld); g.restore();
      const pk = new Path2D(); pk.moveTo(-62, -10); pk.quadraticCurveTo(-58, -52, -40, -66); pk.lineTo(40, -66); pk.quadraticCurveTo(58, -52, 62, -10); strokeP(g, pk, ld);
      polyline(g, [[0, -188], [0, t.hem]], ld);
      // the hood: a thick roll sitting on the shoulders, its U-shaped opening around the neck closing to a V at the zip
      const hood = spl([[-76, -204, 1], [-84, -236], [-68, -264], [-36, -282], [0, -288], [36, -282], [68, -264], [84, -236], [76, -204, 1], [40, -214], [0, -222], [-40, -214]], true, 0.9);
      fs(g, hood, c(t.c), lw);
      const open = spl([[-48, -276], [-47, -240], [-30, -208], [0, -186, 1], [30, -208], [47, -240], [48, -276], [0, -290]], true, 0.85);
      g.save(); g.clip(open);
      g.fillStyle = c(t.inner); g.fillRect(-60, -300, 120, 120);
      const tee = new Path2D(); tee.moveTo(-60, -246); tee.quadraticCurveTo(-30, -250, -24, -252); tee.lineTo(24, -252); tee.quadraticCurveTo(30, -250, 60, -246); tee.lineTo(60, -170); tee.lineTo(-60, -170); tee.closePath();
      g.fillStyle = c(t.under); g.fill(tee); strokeP(g, P([[-60, -246], [-24, -252]], false), ld * 0.8); strokeP(g, P([[60, -246], [24, -252]], false), ld * 0.8);
      g.fillStyle = F.skinC; g.fill(P([[-24, -300], [-24, -252], [24, -252], [24, -300]]));
      const nl = new Path2D(); nl.moveTo(-24, -253); nl.quadraticCurveTo(0, -232, 24, -253); g.fillStyle = F.skinC; g.fill(nl); strokeP(g, nl, lw * 0.8);
      polyline(g, [[-24, -290], [-24, -252]], lw * 0.8); polyline(g, [[24, -290], [24, -252]], lw * 0.8);
      g.restore();
      strokeP(g, open, lw);
      [-1, 1].forEach(s => { const pts = quadPts([s * 22, -206], [s * 24, -166], [s * 23, -120], 6); tube(g, pts, 6.5, c(C.white), ld * 0.8); tube(g, [[s * 23, -126], [s * 23, -112]], 8.5, c(C.white), ld * 0.8); });
    } else if (t.k === 'shirt') {
      neck(F, 18, -246);
      [[[-52, -150], [-44, -100]], [[50, -160], [44, -110]], [[-30, -40], [-20, -16]]].forEach(q => polyline(g, q, ld * 0.75));
      [-1, 1].forEach(s => fs(g, P([[s * 38, -266], [s * 4, -248], [s * 27, -213]]), c(t.c), lw * 0.8));
      fs(g, P([[-11, -252], [11, -252], [8, -228], [-8, -228]]), c(ch.tie), lw * 0.75);
      const blade = P([[-8, -229], [8, -229], [17, -66], [0, -46], [-17, -66]]); fs(g, blade, c(ch.tie), lw * 0.8);
      g.save(); g.clip(blade); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-20, -240, 18, 200); g.restore();
      const belt = new Path2D(); belt.moveTo(-t.hw - 1, -14); belt.quadraticCurveTo(0, -10, t.hw + 1, -14); belt.lineTo(t.hw + 1, 6); belt.quadraticCurveTo(0, 10, -t.hw - 1, 6); belt.closePath();
      fs(g, belt, c(ch.belt), lw * 0.8); fs(g, rrect(-16, -13, 32, 20, 3), c(ch.buckle), lw * 0.6); fs(g, rrect(-8, -7, 16, 8, 2), c(ch.belt), 0);
    } else if (t.k === 'tee') {
      const u = new Path2D(); u.moveTo(-23, -300); u.lineTo(-23, -255); u.quadraticCurveTo(0, -234, 23, -255); u.lineTo(23, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-21, -282], [-21, -254]], lw * 0.8); polyline(g, [[21, -282], [21, -254]], lw * 0.8);
      polyline(g, quadPts([-24, -255], [0, -233], [24, -255], 8), lw * 0.8); polyline(g, quadPts([-36, -257], [0, -224], [36, -257], 8), ld);
      if (t.collar) [-1, 1].forEach(s => fs(g, spl([[s * 3, -236], [s * 26, -256], [s * 42, -244], [s * 34, -224], [s * 12, -224]], true), c(t.collar), lw * 0.75));   // a little round collar
    } else if (t.k === 'cardigan') {
      neck(F, 17, -246);
      const v = new Path2D(); v.moveTo(-30, -256); v.quadraticCurveTo(0, -246, 30, -256); v.quadraticCurveTo(14, -190, 0, -142); v.quadraticCurveTo(-14, -190, -30, -256); v.closePath();
      g.fillStyle = c(t.under); g.fill(v); polyline(g, quadPts([-18, -250], [0, -236], [18, -250], 6), ld);
      polyline(g, quadPts([-30, -256], [-14, -190], [0, -142], 8), lw * 0.8); polyline(g, quadPts([30, -256], [14, -190], [0, -142], 8), lw * 0.8);
      polyline(g, [[0, -142], [0, t.hem]], ld);
      g.save(); g.clip(F.torsoP); polyline(g, [[-t.hw - 5, t.hem - 16], [t.hw + 5, t.hem - 16]], ld); g.restore();
      [-122, -94, -66, -40].forEach(y => fs(g, circ(-1, y, 4.6), c(t.sh), ld * 0.75));
    } else if (t.k === 'buttonshirt' || t.k === 'schoolshirt') {
      const v = new Path2D(); v.moveTo(-19, -300); v.lineTo(-19, -255); v.lineTo(0, -226); v.lineTo(19, -255); v.lineTo(19, -300); v.closePath(); g.fillStyle = F.skinC; g.fill(v);
      polyline(g, [[-19, -282], [-19, -255]], lw * 0.8); polyline(g, [[19, -282], [19, -255]], lw * 0.8);
      polyline(g, [[0, -228], [0, t.hem]], ld);
      [-200, -160, -120, -80, -40].forEach(y => fs(g, circ(5, y, 3.6), c(t.sh), ld * 0.7));
      fs(g, P([[24, -178], [56, -178], [56, -146], [40, -140], [24, -146]]), c(t.c), ld); polyline(g, [[24, -168], [56, -168]], ld * 0.8);
      [-1, 1].forEach(s => fs(g, P([[s * 38, -264], [s * 6, -244], [s * 3, -228], [s * 30, -214]]), c(t.c), lw * 0.8));
      if (ch.lanyard) {
        [[-26, -252], [22, -250]].forEach(q => tube(g, quadPts(q, [q[0] * 0.6, -170], [-4, -132], 8), 5.5, c(ch.lanyard), ld * 0.55));
        fs(g, rrect(-8, -136, 8, 8, 2), c(C.clip), ld * 0.6);
        fs(g, rrect(-19, -128, 30, 40, 3), c(C.white), ld); fs(g, rrect(-13, -120, 18, 15, 2), c(C.badge), ld * 0.6);
        polyline(g, [[-12, -98], [4, -98]], ld * 0.6);
      }
    } else if (t.k === 'jacket') {
      neck(F, 18, -246);
      const strip = new Path2D(); strip.moveTo(-30, -252); strip.quadraticCurveTo(0, -240, 30, -252); strip.quadraticCurveTo(26, -120, 24, t.hem); strip.lineTo(-22, t.hem); strip.quadraticCurveTo(-26, -120, -30, -252); strip.closePath();
      g.fillStyle = c(t.under); g.fill(strip); polyline(g, quadPts([-19, -250], [0, -235], [19, -250], 6), ld);
      polyline(g, quadPts([-30, -252], [-25, -120], [-22, t.hem], 8), lw * 0.85); polyline(g, quadPts([30, -252], [26, -120], [24, t.hem], 8), lw * 0.85);
      g.save(); g.clip(F.torsoP); polyline(g, [[-t.hw - 5, t.hem - 18], [-22, t.hem - 18]], ld); polyline(g, [[24, t.hem - 18], [t.hw + 5, t.hem - 18]], ld); g.restore();
      [-1, 1].forEach(s => polyline(g, [[s * 64, -84], [s * 54, -54]], ld));
      [-1, 1].forEach(s => fs(g, P([[s * 54, -256], [s * 31, -266], [s * 24, -212], [s * 38, -224]]), c(t.c), lw * 0.8));
    } else if (t.k === 'buba') {   // the loose blouse: round neck with a trim band, a sparse print, coral beads if worn
      if (t.motif) { g.save(); g.clip(body); motif(g, c(t.motif), -t.hw - 10, -250, 2 * t.hw + 20, 280, 'dot', 36); g.restore(); }
      const u = new Path2D(); u.moveTo(-26, -300); u.lineTo(-26, -254); u.quadraticCurveTo(0, -228, 26, -254); u.lineTo(26, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-21, -282], [-21, -254]], lw * 0.8); polyline(g, [[21, -282], [21, -254]], lw * 0.8);
      const band = new Path2D(); band.moveTo(-30, -258); band.quadraticCurveTo(0, -222, 30, -258); band.lineTo(46, -258); band.quadraticCurveTo(0, -200, -46, -258); band.closePath();
      fs(g, band, c(t.trim || t.sh), lw * 0.8);
      if (ch.beads) quadPts([-27, -252], [0, -212], [27, -252], 9).forEach(q => fs(g, circ(q[0], q[1] + 4, 6), c(ch.beads), ld * 0.65));
      if (t.sash) {   // the ipele: a length of the wrapper's cloth over one shoulder, across to the hip
        const sp = P([[34, -262], [70, -236], [-t.hw + 4, t.hem - 30], [-t.hw + 4, t.hem - 70]]); g.save(); g.clip(body); fs(g, sp, c(t.sash), lw * 0.8);
        if (t.sashMotif) { g.save(); g.clip(sp); motif(g, c(t.sashMotif), -t.hw, -270, 2 * t.hw, 300, 'dot', 26); g.restore(); strokeP(g, sp, lw * 0.8); }
        g.restore();
      }
      g.save(); g.clip(body); polyline(g, [[-t.hw - 5, t.hem - 16], [t.hw + 5, t.hem - 16]], ld); g.restore();
      [[-48, -130, -56, -44], [52, -120, 60, -36]].forEach(([x0, y0, x1, y1]) => polyline(g, [[x0, y0], [x1, y1]], ld * 0.75));
    } else if (t.k === 'agbada') {   // the wide robe: round neck, a big embroidered panel on the chest
      if (t.motif) { g.save(); g.clip(body); motif(g, c(t.motif), -t.hw - 10, -240, 2 * t.hw + 20, 270, 'ring', 46); g.restore(); }
      const pn = spl([[-56, -262], [0, -252], [56, -262], [60, -190], [34, -128], [0, -112], [-34, -128], [-60, -190]], true);
      fs(g, pn, c(t.c), lw * 0.8); g.save(); g.clip(pn);
      [[-46, -244, 0, -134, 46, -244], [-34, -244, 0, -158, 34, -244]].forEach(([a, b, cx, cy, d, e]) => polyline(g, quadPts([a, b], [cx, cy], [d, e], 10), 3.4, c(t.thread || INK)));
      [-26, 0, 26].forEach(x => { g.fillStyle = c(t.thread || INK); g.fill(circ(x, -142 - Math.abs(x) * 0.6, 4)); }); g.restore();
      const u = new Path2D(); u.moveTo(-23, -300); u.lineTo(-23, -255); u.quadraticCurveTo(0, -236, 23, -255); u.lineTo(23, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-21, -282], [-21, -254]], lw * 0.8); polyline(g, [[21, -282], [21, -254]], lw * 0.8); polyline(g, quadPts([-25, -256], [0, -235], [25, -256], 8), lw * 0.8);
      [-1, 1].forEach(s => polyline(g, quadPts([s * 70, -230], [s * 84, -120], [s * 96, -10], 6), ld));
    } else if (t.k === 'peplum') {   // fitted top, a bold print, the flared peplum below the waist
      if (t.motif) { g.save(); g.clip(body); motif(g, c(t.motif), -t.hw - 10, -250, 2 * t.hw + 20, 260, 'ring', 30); g.restore(); }
      const u = new Path2D(); u.moveTo(-30, -300); u.lineTo(-30, -256); u.quadraticCurveTo(0, -222, 30, -256); u.lineTo(30, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-21, -282], [-21, -254]], lw * 0.8); polyline(g, [[21, -282], [21, -254]], lw * 0.8); polyline(g, quadPts([-32, -258], [0, -220], [32, -258], 8), lw * 0.8);
      const pp = new Path2D(); pp.moveTo(-t.hw + 2, -26); pp.lineTo(t.hw - 2, -26); pp.quadraticCurveTo(t.hw + 16, 4, t.hw + 30, 40);
      for (let i = 0; i < 4; i++) { const x0 = t.hw + 30 - i * (2 * t.hw + 60) / 4, x1 = x0 - (2 * t.hw + 60) / 4; pp.quadraticCurveTo((x0 + x1) / 2, 58, x1, 40); }
      pp.quadraticCurveTo(-t.hw - 16, 4, -t.hw + 2, -26); pp.closePath();
      fs(g, pp, c(t.c), 0); g.save(); g.clip(pp); if (t.motif) motif(g, c(t.motif), -t.hw - 40, -30, 2 * t.hw + 80, 100, 'ring', 30); g.fillStyle = c(t.sh); g.fill(P([[-t.hw - 40, -30], [-t.hw + 10, -30], [-t.hw - 4, 70], [-t.hw - 40, 70]])); g.restore(); strokeP(g, pp, lw);
      [-36, 0, 36].forEach(x => polyline(g, [[x, -20], [x * 1.3, 40]], ld * 0.8));
    } else if (t.k === 'bubu') {   // the long flowing dress: round neck inside an embroidered yoke
      if (t.motif) { g.save(); g.clip(body); motif(g, c(t.motif), -t.hw - 10, -170, 2 * t.hw + 20, 200, 'dot', 40); g.restore(); }
      const yoke = new Path2D(); yoke.moveTo(-50, -262); yoke.quadraticCurveTo(0, -246, 50, -262); yoke.quadraticCurveTo(46, -196, 0, -178); yoke.quadraticCurveTo(-46, -196, -50, -262); yoke.closePath();
      fs(g, yoke, c(t.trim || t.sh), lw * 0.8); g.save(); g.clip(yoke); polyline(g, quadPts([-40, -236], [0, -196], [40, -236], 8), 3, c(t.c)); g.restore();
      const u = new Path2D(); u.moveTo(-24, -300); u.lineTo(-24, -254); u.quadraticCurveTo(0, -230, 24, -254); u.lineTo(24, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-21, -282], [-21, -254]], lw * 0.8); polyline(g, [[21, -282], [21, -254]], lw * 0.8); polyline(g, quadPts([-26, -256], [0, -230], [26, -256], 8), lw * 0.8);
    } else if (t.k === 'kaftan') {   // round neck, a short placket, embroidery in thread
      const u = new Path2D(); u.moveTo(-22, -300); u.lineTo(-22, -255); u.quadraticCurveTo(0, -238, 22, -255); u.lineTo(22, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-20, -282], [-20, -254]], lw * 0.8); polyline(g, [[20, -282], [20, -254]], lw * 0.8);
      if (t.thread) { const th = c(t.thread); tubeFill(g, quadPts([-34, -259], [0, -222], [34, -259], 10), 5, th); [-9, 9].forEach(x => tubeFill(g, [[x, -232], [x, -176]], 4, th)); tubeFill(g, quadPts([-9, -176], [0, -164], [9, -176], 5), 4, th); [-150, -136].forEach(y => { g.fillStyle = th; g.fill(circ(0, y, 3.2)); }); }
      polyline(g, quadPts([-24, -256], [0, -236], [24, -256], 8), lw * 0.8);
      polyline(g, [[0, -238], [0, -186]], ld);
      [[-50, -140, -56, -40], [52, -130, 58, -30]].forEach(([x0, y0, x1, y1]) => polyline(g, [[x0, y0], [x1, y1]], ld * 0.75));
    } else if (t.k === 'gown') {   // graduation gown: a V neck and the stole
      const v = new Path2D(); v.moveTo(-20, -300); v.lineTo(-20, -255); v.lineTo(0, -224); v.lineTo(20, -255); v.lineTo(20, -300); v.closePath(); g.fillStyle = F.skinC; g.fill(v);
      polyline(g, [[-20, -282], [-20, -255]], lw * 0.8); polyline(g, [[20, -282], [20, -255]], lw * 0.8);
      fs(g, P([[-20, -255], [0, -224], [20, -255], [13, -262], [0, -240], [-13, -262]]), c(C.white), lw * 0.7);
      [-1, 1].forEach(s => fs(g, P([[s * 22, -264], [s * 48, -254], [s * 40, t.hem + 8], [s * 16, t.hem + 8], [s * 13, -232]]), c(t.stole || C.gold), lw * 0.75));
      polyline(g, [[0, -224], [0, t.hem]], ld * 0.8);
    } else if (t.k === 'labcoat') {   // open lab coat: lapels, what is worn underneath in the V, a pen in the pocket
      const v = new Path2D(); v.moveTo(-32, -260); v.lineTo(32, -260); v.lineTo(0, -150); v.closePath(); g.fillStyle = c(t.under || C.white); g.fill(v);
      g.fillStyle = F.skinC; g.fill(P([[-20, -300], [-20, -252], [0, -238], [20, -252], [20, -300]]));
      polyline(g, [[-20, -282], [-20, -252]], lw * 0.8); polyline(g, [[20, -282], [20, -252]], lw * 0.8); polyline(g, quadPts([-22, -253], [0, -234], [22, -253], 6), lw * 0.8);
      [-1, 1].forEach(s => fs(g, P([[s * 36, -264], [s * 8, -170], [s * 1, -150], [s * 30, -194], [s * 54, -212], [s * 42, -236]]), c(t.c), lw * 0.8));
      polyline(g, [[0, -150], [0, t.hem]], lw * 0.8);
      [-118, -78, -38].forEach(y => fs(g, circ(12, y, 4), c(t.sh), ld * 0.7));
      fs(g, P([[-64, -168], [-30, -168], [-30, -136], [-64, -136]]), c(t.c), ld); tube(g, [[-40, -184], [-40, -164]], 6, c('#4F7FB0'), ld * 0.6);
    } else if (t.k === 'dashiki') {   // the embroidered V panel at the neck
      const pn = new Path2D(); pn.moveTo(-52, -262); pn.quadraticCurveTo(0, -250, 52, -262); pn.lineTo(42, -228); pn.lineTo(0, -136); pn.lineTo(-42, -228); pn.closePath();
      fs(g, pn, c(t.panel || INK), lw * 0.8);
      if (t.motif) { g.save(); g.clip(pn); [0, 1].forEach(k => polyline(g, [[-46 + k * 9, -244], [0, -150 + k * 22], [46 - k * 9, -244]], 3.2, c(t.motif))); for (let i = -2; i <= 2; i++) { g.fillStyle = c(t.motif); g.fill(circ(i * 15, -232 + Math.abs(i) * 4, 3)); } g.restore(); }
      const u = new Path2D(); u.moveTo(-23, -300); u.lineTo(-23, -255); u.quadraticCurveTo(0, -236, 23, -255); u.lineTo(23, -300); u.closePath(); g.fillStyle = F.skinC; g.fill(u);
      polyline(g, [[-21, -282], [-21, -254]], lw * 0.8); polyline(g, [[21, -282], [21, -254]], lw * 0.8); polyline(g, quadPts([-24, -256], [0, -235], [24, -256], 8), lw * 0.8);
      [-1, 1].forEach(s => fs(g, P([[s * 50, -90], [s * 74, -90], [s * 72, -56], [s * 52, -56]]), c(t.c), ld));
    }
  }
  function sleeveShort(S, E, t) { // tee sleeve polygon over the upper arm
    const a = angOf(S, E), d = dir(a), n = [d[1], -d[0]], M = along(S, a, dist(S, E) * 0.58), w0 = t.sleeveW / 2, w1 = t.sleeveW / 2 + 2;
    const p = new Path2D(); p.moveTo(S[0] + n[0] * w0, S[1] + n[1] * w0); p.lineTo(M[0] + n[0] * w1, M[1] + n[1] * w1); p.lineTo(M[0] - n[0] * w1, M[1] - n[1] * w1); p.lineTo(S[0] - n[0] * w0, S[1] - n[1] * w0);
    p.arc(S[0], S[1], w0, Math.atan2(-n[1], -n[0]), Math.atan2(n[1], n[0])); p.closePath();
    return { p, M };
  }

  // ================================================================ poses
  // A pose: { stance: 'front'|'side', pelvis: [dx, dy] or {seat}, lean, shoulders (raise px), head: {tilt, turn, nod, sink},
  //   armL/armR: {a, e} (upper-arm angle, elbow bend) or {ik: [x, y], bend: ±1}, ul/fl (bone length factors), hand, flip, hrot, hs, z: 'back'
  //   legL/legR: {a, k, foot} or {pts: [hip, knee, ankle]}, z: 'back' }  — all in body space for facing 1.
  const STAND_ARML = { a: -0.1, e: 0.03, hand: 'relax', hs: 1.1 }, STAND_ARMR = { a: 0.1, e: -0.03, hand: 'relax', hs: 1.1 };
  const STAND_LEGS = { legL: { a: -0.02, k: 0 }, legR: { a: 0.02, k: 0 } };
  const POSES = {
    stand: o => Object.assign({ stance: 'front', armL: STAND_ARML, armR: STAND_ARMR }, STAND_LEGS),
    walk: o => {
      const p = o.phase || 0, s = sinA(TAU * p), c = cosA(TAU * p), A = o.stride || 0.4;
      const leg = (a, k) => ({ a, k, foot: 0.45 * k + 0.32 * Math.max(0, -a / A) - 0.14 * Math.max(0, a / A) });
      const aL = -A * s, aR = A * s;
      return { stance: 'side', ground: true, lean: 0.03, head: { turn: 0.3 },
        legL: leg(aL, 0.06 + 0.85 * Math.pow(Math.max(0, -c), 1.5)), legR: Object.assign(leg(aR, 0.06 + 0.85 * Math.pow(Math.max(0, c), 1.5)), { z: 'back' }),
        armR: { a: 0.05 + 0.34 * (0.5 - 0.5 * s), e: 0.12 + 0.3 * (0.5 - 0.5 * s), hand: 'relax', hs: 1.1 }, armL: { a: -0.05 - 0.32 * (0.5 + 0.5 * s), e: 0.1 + 0.12 * (0.5 + 0.5 * s), hand: 'relax', hs: 1.1 } };
    },
    think: o => Object.assign({ stance: 'front', head: { tilt: -0.05 },
      armL: { ik: [-6, -236], bend: 1, ul: 0.62, hand: 'chin', flip: -1, hrot: 0.1 }, armR: { ik: [46, -46], bend: -1, ul: 0.9, hand: 'pocket' } }, STAND_LEGS),
    point: o => Object.assign({ stance: 'front', armL: STAND_ARML, armR: { a: 1.62, e: 0.12, hand: 'point', flip: -1 } }, STAND_LEGS),
    wave: o => Object.assign({ stance: 'front', armL: STAND_ARML, armR: { a: 2.5 + 0.12 * sinA(TAU * (o.phase || 0)), e: 0.5, hand: 'open', flip: 1 } }, STAND_LEGS),
    shrug: o => Object.assign({ stance: 'front', shoulders: 12, head: { tilt: 0.1, sink: 8 },
      armL: { a: -0.16, e: -1.62, fl: 0.62, hand: 'open', flip: -1, hrot: -0.2 }, armR: { a: 0.16, e: 1.62, fl: 0.62, hand: 'open', flip: 1, hrot: 0.2 } }, STAND_LEGS),
    hands_clasped: o => Object.assign({ stance: 'front', head: { tilt: 0.05 },
      armL: { ik: [-6, 22], bend: 1, hand: 'flat', flip: 1, hrot: 0.2 }, armR: { ik: [8, 30], bend: -1, hand: 'clasp', flip: -1, hrot: -0.5 } }, { legL: { a: -0.005, k: 0 }, legR: { a: 0.005, k: 0 } }),
    thumbs_up: o => Object.assign({ stance: 'front', armL: STAND_ARML, armR: { ik: [168, -156], bend: 1, ul: 0.92, fl: 0.82, hand: 'thumb', flip: -1 } }, STAND_LEGS),
    hand_mouth: o => Object.assign({ stance: 'front', armL: { ik: [-2, -268], bend: 1, ul: 0.6, hand: 'flat', flip: -1, hrot: 0.15 }, armR: STAND_ARMR }, STAND_LEGS),
    hold_phone: o => Object.assign({ stance: 'front', armL: STAND_ARML }, STAND_LEGS, phoneArms(o.mode || 'ear')),
    // a run: long strides, a flight phase, arms pumping with bent elbows, leaning in (the reference animatic's 0:26)
    run: o => {
      const p = o.phase || 0, s = sinA(TAU * p), c = cosA(TAU * p), A = o.stride || 0.62;
      const leg = (a, k) => ({ a, k, foot: 0.5 * k + 0.4 * Math.max(0, -a / A) - 0.2 * Math.max(0, a / A) });
      const sw = 0.5 - 0.5 * s;
      return { stance: 'side', ground: true, lift: 16 * Math.max(0, Math.abs(c) - 0.35) / 0.65, lean: 0.13, head: { turn: 0.35, tilt: 0.04 },
        legL: leg(-A * s, 0.3 + 1.35 * Math.pow(Math.max(0, -c), 1.2)), legR: Object.assign(leg(A * s, 0.3 + 1.35 * Math.pow(Math.max(0, c), 1.2)), { z: 'back' }),
        armR: { a: -0.25 + 0.95 * sw, e: 1.55 - 0.25 * sw, fl: 0.92, hand: 'fist', flip: -1, hrot: 0.2 },
        armL: { a: 0.2 - 0.9 * (1 - sw), e: 1.25 + 0.2 * (1 - sw), fl: 0.92, hand: 'fist', flip: 1, hrot: 0.1 } };
    },
    peace: o => Object.assign({ stance: 'front', armL: STAND_ARML, head: { tilt: 0.06 } }, STAND_LEGS, HOLD_ARMS.peace()),
    // the polite no: the near arm out toward the other person at chest height, the flat hand up like a stop sign; default face 'firm'
    no: o => Object.assign({ stance: 'front', armL: STAND_ARML, head: { tilt: -0.03 }, expr: 'firm' }, STAND_LEGS, HOLD_ARMS.no_palm()),
    // seated deep in a sofa, three-quarter: thighs forward along the seat, shins down, feet on the floor (refs 03, 07, 10)
    sit_sofa: o => {
      const seat = o.seat == null ? 224 : o.seat, py = -(seat + 28), floorY = -54 - py, th = o.thigh || 150;
      return { stance: 'side', ground: false, pelvis: { y: py }, seatH: seat, lean: -0.06, sit: 'sofa', torso3q: o.q == null ? 1 : o.q, head: { turn: 0.35 },
        legR: { pts: [[14, -6], [14 + th, -14], [th + 34, floorY]], z: 'back', foot: 0.04 },
        legL: { pts: [[-8, 4], [-8 + th, 2], [th - 4, floorY]], foot: 0 },
        armL: { ik: [96, -12], bend: 1, ul: 0.95, hand: 'flat', flip: -1, hrot: 0.75 },
        armR: { ik: [th + 6, -40], bend: -1, ul: 0.9, hand: 'flat', flip: -1, hrot: 0.5 } };
    },
    hold_laptop: o => Object.assign({ stance: 'front', armL: { ik: [62, -84], bend: 1, fl: 0.75, hand: 'flat', flip: -1, hrot: -0.55 }, armR: { ik: [236, -74], bend: -1, fl: 1, hand: 'hold', flip: -1, hrot: 0.9 },
      prop: { k: 'laptop', at: [150, -122], a: -0.05, s: 1.3, under: 'R' } }, STAND_LEGS),
    hold_clipboard: o => Object.assign({ stance: 'front', head: { nod: 0.4 }, armL: { ik: [-46, -70], bend: 1, fl: 0.5, hand: 'hold', flip: -1, hrot: -1.3 }, armR: { ik: [30, -128], bend: -1, fl: 0.55, hand: 'hold', flip: -1, hrot: 0.2 },
      prop: { k: 'clipboard', at: [-8, -112], a: -0.25, s: 0.95 } }, STAND_LEGS),
    hold_box: o => Object.assign({ stance: 'front', armL: { ik: [-62, -118], bend: 1, fl: 0.6, hand: 'flat', flip: -1, hrot: 0.4 }, armR: { ik: [76, -100], bend: -1, fl: 0.6, hand: 'hold', flip: -1, hrot: 1.2 },
      prop: { k: 'box', at: [10, -150], s: 1 } }, STAND_LEGS),
    sit: o => {
      if (o.view === 'sofa' || (o.view == null && (o.turn || 0) >= 0.45)) return POSES.sit_sofa(o);
      const seat = o.seat == null ? 200 : o.seat, view = o.view || 'side', py = -(seat + 24), floorY = -54 - py;
      const pose = { stance: view === 'side' ? 'side' : 'front', ground: false, pelvis: { y: py }, seatH: seat, lean: -0.03, sit: view };
      if (view === 'side') {
        const kneeY = 6;
        pose.legR = { pts: [[12, -4], [168, kneeY - 6], [184, floorY]], z: 'back', foot: 0 };
        pose.legL = { pts: [[-10, 4], [156, kneeY + 4], [168, floorY]], foot: 0 };
        pose.armL = { ik: [98, -28], bend: 1, ul: 0.9, hand: 'flat', flip: -1, hrot: 0.6 };
        pose.armR = { ik: [130, -40], bend: -1, ul: 0.85, hand: 'flat', flip: -1, hrot: 0.4 };
      } else {
        pose.legL = { pts: [[-34, 4], [-40, 42], [-42, floorY]] }; pose.legR = { pts: [[34, 4], [40, 42], [42, floorY]] };
        pose.armL = { ik: [-40, 8], bend: 1, ul: 0.85, hand: 'flat', flip: 1, hrot: 0.1 }; pose.armR = { ik: [40, 8], bend: -1, ul: 0.85, hand: 'flat', flip: -1, hrot: -0.1 };
      }
      return pose;
    },
  };
  // phone arms by mode: ear (calls), front (reading it), show (held up beside the shoulder), out (held toward someone)
  function phoneArms(mode) {
    if (mode === 'ear') return { head: { tilt: 0.07 }, armR: { hik: [101, 84], bend: 1, ul: 0.85, hand: 'hold', flip: -1, hang: PI - 0.24 }, prop: { k: 'phone', headAt: [108, 14], a: 0.22, s: 0.9, over: true } };   // the phone at the ear, the hand behind and below it: clear of the eye and the brow
    if (mode === 'show') return { armL: { a: -0.14, e: -2.72, hand: 'hold', flip: 1, hrot: 0.1 }, armR: STAND_ARMR, prop: { k: 'phone', hand: 'L', along: 40, off: [-6, 0], a: -0.22, s: 1.05, screen: 1, over: true } };
    if (mode === 'out') return { armR: { ik: [168, -180], bend: 1, ul: 0.95, hand: 'hold', flip: 1, hrot: -0.35 }, prop: { k: 'phone', hand: 'R', along: 40, off: [4, 0], a: 0.28, s: 1, screen: 1 } };
    return { head: { nod: 0.6 }, armR: { ik: [40, -132], bend: -1, fl: 0.62, hand: 'hold', flip: -1, hrot: 0.35 }, prop: { k: 'phone', hand: 'R', along: 54, off: [0, 0], a: -0.1, s: 0.95, screen: 1 } };
  }
  const HOLD_ARMS = {
    peace: () => ({ armR: { a: 2.05, e: 0.85, hand: 'peace', flip: 1, hrot: -0.1, hs: 1.05 } }),   // V sign raised beside the head, palm out
    thumbs_up: () => ({ armR: { ik: [168, -156], bend: 1, ul: 0.92, fl: 0.82, hand: 'thumb', flip: -1 } }),
    no_palm: () => ({ armR: { ik: [184, -146], bend: 1, ul: 1, fl: 0.9, hand: 'stop', flip: -1 } }),
  };
  const armsOnly = p => { const o = {}; ['armL', 'armR', 'prop', 'head'].forEach(k => { if (p[k]) o[k] = p[k]; }); return o; };
  // the arms a held prop takes over (merged after the pose, so `holding` works with walk, run, stand, sit, sit_sofa...)
  const HOLD = {
    clipboard: p => p.stance === 'side'
      ? { armR: { ik: [34, -112], bend: -1, fl: 0.5, hand: 'hold', flip: -1, hrot: 0.3 }, prop: { k: 'clipboard', at: [10, -150], a: -0.32, s: 0.92 } }
      : { armL: { ik: [-50, -106], bend: 1, fl: 0.5, hand: 'hold', flip: -1, hrot: -0.9 }, prop: { k: 'clipboard', at: [-78, -122], a: 0.06, s: 0.92 } },
    phone: (p, o) => p.prop && p.prop.k === 'phone' ? {} : phoneArms((o && (o.phoneMode || (o.pose !== 'hold_phone' && o.mode))) || 'front'),
    phone_ear: p => phoneArms('ear'), phone_front: p => phoneArms('front'), phone_show: p => phoneArms('show'), phone_out: p => phoneArms('out'),
    peace: p => HOLD_ARMS.peace(),
    thumbs_up: p => HOLD_ARMS.thumbs_up(),
    no_palm: p => HOLD_ARMS.no_palm(),
    // the cup held in front of the chest by the near hand, handle toward the hand, the cup itself clear of the fingers (ref 03)
    mug: p => ({ armL: { ik: [-18, -100], bend: 1, fl: 0.58, hand: 'fist', flip: -1, hrot: -0.25, hs: 0.95 }, prop: { k: 'mug', hand: 'L', along: 0, off: [48, -26], s: 1.25, steam: 0.15, handle: -1, over: true } }),
    // raised to the mouth by the far hand, elbow out to the side, forearm up (ref 07)
    sip: p => ({ armR: { ik: [60, -292], bend: 1, ul: 0.2, hand: 'fist', flip: 1, hrot: 0.2, hs: 0.95 }, prop: { k: 'mug', hand: 'R', along: 0, off: [-44, -22], s: 1.2, steam: 0.15, handle: 1, over: true }, head: Object.assign({}, p.head, { tilt: -0.05 }) }),
    laptop: p => armsOnly(POSES.hold_laptop({})),
    box: p => armsOnly(POSES.hold_box({})),
  };

  // ================================================================ props (world space; s = scale, a = rotation)
  const PROPS = {};
  const tc = (o, h) => (o && o.tint ? mul(h, o.tint) : h);   // props take the scene's multiply tint too
  PROPS.phone = function (g, x, y, o) {
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    if (o.glow) { const gr = g.createRadialGradient(0, 0, 10, 0, 0, 90); gr.addColorStop(0, rgba(C.phoneGlow, 0.7 * o.glow)); gr.addColorStop(1, rgba(C.phoneGlow, 0)); g.fillStyle = gr; g.fillRect(-90, -90, 180, 180); }
    const body = rrect(-20, -37, 40, 74, 8); fs(g, body, tc(o, C.phone), lw);
    if (o.screen !== 0) { const sc = rrect(-15, -31, 30, 60, 4); g.fillStyle = o.glow ? mix(C.phoneScreen, '#FFFFFF', 0.35 * o.glow) : C.phoneScreen; g.fill(sc); g.save(); g.clip(sc); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill(P([[-20, 6], [20, -26], [20, -14], [-20, 18]])); g.restore(); strokeP(g, sc, lw * 0.5); }
    g.restore();
  };
  PROPS.phoneFlat = function (g, x, y, o) {   // lying on a table, seen from above at an angle
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.scale(s, s);
    if (o.glow) { g.save(); g.scale(1, 0.42); const gr = g.createRadialGradient(0, -10, 10, 0, -10, 120); gr.addColorStop(0, rgba(C.phoneGlow, 0.5 * o.glow)); gr.addColorStop(1, rgba(C.phoneGlow, 0)); g.fillStyle = gr; g.fill(circ(0, -10, 120)); g.restore(); }
    const q = [[-58, -10], [44, -26], [64, 2], [-38, 18]], th = [[-38, 18], [64, 2], [64, 9], [-38, 25]];
    fs(g, P(th), tc(o, '#2A2B31'), lw); fs(g, spl(q.map(p => [p[0], p[1], 1]), true), tc(o, C.phone), lw);
    const sc = P([[-48, -8], [40, -21], [55, 0], [-33, 13]]); g.fillStyle = o.glow ? mix(C.phoneScreen, '#FFFFFF', 0.4 * o.glow) : C.phoneScreen; g.fill(sc);
    g.save(); g.clip(sc); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill(P([[-20, -20], [0, -24], [-12, 20], [-30, 20]])); g.restore(); strokeP(g, sc, lw * 0.5);
    g.restore();
  };
  PROPS.laptop = function (g, x, y, o) {   // the lid's back toward us, base below it
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.9) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    fs(g, P([[-94, 34], [88, 22], [100, 31], [-82, 45]]), C.laptopSh, lw);
    const lid = new Path2D(); lid.moveTo(-94, 34); lid.lineTo(-81, -56); lid.quadraticCurveTo(-80, -62, -73, -63); lid.lineTo(88, -74); lid.quadraticCurveTo(95, -74, 94, -67); lid.lineTo(88, 22); lid.closePath();
    fs(g, lid, C.laptop, lw); g.save(); g.clip(lid); g.fillStyle = C.laptopSh; g.fill(P([[-96, 36], [90, 24], [90, 14], [-95, 26]])); g.restore(); strokeP(g, lid, lw); g.fillStyle = '#FFFFFF'; g.fill(ell(4, -20, 8, 8.5));
    g.restore();
  };
  PROPS.laptopSide = function (g, x, y, o) {   // on a lap or desk, seen from the side: lid opening away from us
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.9) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    fs(g, P([[-70, 0], [70, -8], [74, 4], [-66, 12]]), C.laptopSh, lw);
    fs(g, P([[-70, 0], [-90, -84], [46, -96], [70, -8]]), C.laptop, lw); g.fillStyle = '#FFFFFF'; g.fill(ell(-10, -46, 8, 9));
    g.restore();
  };
  PROPS.clipboard = function (g, x, y, o) {
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.9) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = rrect(-48, -62, 96, 124, 7); fs(g, b, C.clipboard, 0);
    if (o.front) { fs(g, P([[-40, -50], [40, -50], [40, 54], [-40, 54]]), C.paper, LW.detail / s); for (let i = 0; i < 6; i++) polyline(g, [[-30, -32 + i * 14], [30 - (i % 3) * 10, -32 + i * 14]], 2.2 / s, '#9AA1A8'); }
    else { g.save(); g.clip(b); g.fillStyle = C.clipboardSh; g.fillRect(28, -70, 30, 140); g.restore(); }
    strokeP(g, b, lw);
    fs(g, rrect(-20, -74, 40, 20, 5), C.clip, lw * 0.8); fs(g, circ(0, -76, 5), C.clip, lw * 0.6);
    g.restore();
  };
  PROPS.box = function (g, x, y, o) {   // cardboard box, centre of the front face at x, y
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.9) / s, w = 74, h = 54, dx = 26, dy = 18;
    g.save(); g.translate(x, y); g.scale(s, s);
    fs(g, P([[-w, -h], [w, -h], [w, h], [-w, h]]), C.box, lw);
    fs(g, P([[w, -h], [w + dx, -h - dy], [w + dx, h - dy], [w, h]]), C.boxSh, lw);
    fs(g, P([[-w, -h], [-w + dx, -h - dy], [w + dx, -h - dy], [w, -h]]), C.boxTop, lw);
    polyline(g, [[-w + dx * 0.5, -h - dy * 0.5], [w + dx * 0.5, -h - dy * 0.5]], LW.detail / s);
    fs(g, P([[-10, -h - dy], [12, -h - dy], [-4, -h], [-26, -h]]), C.tape, LW.detail * 0.8 / s);
    fs(g, P([[-26, -h], [-4, -h], [-4, -h + 24], [-10, -h + 30], [-16, -h + 24], [-26, -h + 28]]), C.tape, LW.detail * 0.8 / s);
    g.restore();
  };
  PROPS.mug = function (g, x, y, o) {   // a white cup; x, y = its centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    if (o.steam != null) { const t = o.steam; g.lineCap = 'round'; [-12, 0, 12].forEach((sx, i) => { const p = new Path2D(), ph = TAU * (t + i * 0.37), n = i === 1 ? 10 : 7; p.moveTo(sx, -28); for (let k = 1; k <= n; k++) p.lineTo(sx + sinA(ph + k * 0.8) * 5.5, -28 - k * 6); strokeP(g, p, 3.2 / s, tc(o, C.steam)); }); }
    const hs = o.handle || 1, mugC = tc(o, C.mug), hdl = new Path2D(); if (hs > 0) hdl.arc(24, 2, 11, -PI / 2, PI / 2); else hdl.arc(-24, 2, 11, PI / 2, PI * 1.5); g.lineWidth = 7 + 2 * lw; g.strokeStyle = INK; g.stroke(hdl); g.lineWidth = 7; g.strokeStyle = mugC; g.stroke(hdl);
    const b = new Path2D(); b.moveTo(-26, -18); b.lineTo(26, -18); b.quadraticCurveTo(26, 22, 6, 24); b.lineTo(-6, 24); b.quadraticCurveTo(-26, 22, -26, -18); b.closePath();
    fs(g, b, mugC, lw); g.save(); g.clip(b); g.fillStyle = tc(o, '#E4E1DE'); g.fillRect(-28 * hs, -20, 12 * hs, 50); g.restore(); strokeP(g, b, lw); fs(g, ell(0, -18, 26, 7), mugC, lw); g.fillStyle = tc(o, C.coffee); g.fill(ell(0, -17, 20, 4.5));
    g.restore();
  };
  function bellPath() { const p = new Path2D(); p.moveTo(-14, 10); p.quadraticCurveTo(-11, 6, -11, -2); p.bezierCurveTo(-11, -14, -6, -18, 0, -18); p.bezierCurveTo(6, -18, 11, -14, 11, -2); p.quadraticCurveTo(11, 6, 14, 10); p.closePath(); return p; }
  function icon(g, kind, lw, col) {   // icons at ~40 px, white with ink lines
    col = col || '#FFFFFF';
    if (kind === 'mail') { fs(g, rrect(-17, -12, 34, 24, 3), col, lw); polyline(g, [[-16, -10], [0, 3], [16, -10]], lw); }
    else if (kind === 'chat') { const p = new Path2D(); p.ellipse(0, -2, 16, 12, 0, 0.75 * PI, 0.62 * PI); p.lineTo(-14, 14); p.closePath(); fs(g, p, col, lw); [-6, 0, 6].forEach(x => { g.fillStyle = INK; g.fill(circ(x, -2, 1.9)); }); }
    else if (kind === 'bell') { fs(g, bellPath(), col, lw); fs(g, circ(0, 13, 3.5), col, lw * 0.8); polyline(g, [[0, -18], [0, -21]], lw); }
    else if (kind === 'call' || kind === 'missed') {
      g.save(); g.translate(-3, 1); g.rotate(-2.36);
      const arc = new Path2D(); arc.arc(0, 9, 16, PI * 1.12, PI * 1.88);
      const e1 = rrect(-24, -2, 14, 16, 6), e2 = rrect(10, -2, 14, 16, 6);
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 10 + 2 * lw; g.stroke(arc); g.lineWidth = 2 * lw; g.stroke(e1); g.stroke(e2);
      g.strokeStyle = col; g.lineWidth = 10; g.stroke(arc); g.fillStyle = col; g.fill(e1); g.fill(e2);
      g.restore();
      if (kind === 'missed') { const ar = [[23, -21], [12, -10]], hd = [[12, -18], [12, -10], [20, -10]]; [ar, hd].forEach(q => { strokeP(g, P(q, false), 4 + 2 * lw, INK); }); [ar, hd].forEach(q => strokeP(g, P(q, false), 4, col)); }
    }
  }
  PROPS.notif = function (g, x, y, o) {   // an app notification: coloured rounded square with a tail and a white icon, no words
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s, tail = o.tail == null ? -1 : o.tail;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const p = new Path2D(); p.roundRect(-32, -28, 64, 54, 10);
    const tp = P([[tail * 4, 22], [tail * 16, 22], [tail * 8, 40]]);
    g.lineWidth = lw * 2; g.strokeStyle = INK; g.stroke(p); g.stroke(tp); g.fillStyle = o.bg || C.bubRed; g.fill(p); g.fill(tp);
    icon(g, o.kind || 'mail', LW.detail * 0.8 / s);
    if (o.badge) { fs(g, circ(28, -26, 9), C.badgeRed, lw * 0.8); }
    g.restore();
  };
  PROPS.chatBubble = function (g, x, y, o) {   // the white 'typing' speech bubble from ref 06
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s, tail = o.tail == null ? -1 : o.tail;
    g.save(); g.translate(x, y); g.scale(s, s);
    const p = new Path2D(); p.roundRect(-34, -22, 68, 42, 9); const tp = P([[tail * 2, 18], [tail * 16, 18], [tail * 4, 34]]);
    g.lineWidth = lw * 2; g.strokeStyle = INK; g.stroke(p); g.stroke(tp); g.fillStyle = '#FFFFFF'; g.fill(p); g.fill(tp);
    [-13, 0, 13].forEach(cx => { g.fillStyle = '#7F8C9B'; g.fill(circ(cx, -1, 4.5)); });
    if (o.badge !== false) fs(g, circ(-tail * 32, -22, 8), C.badgeRed, lw * 0.8);
    g.restore();
  };
  PROPS.bell = function (g, x, y, o) {   // a yellow bell, ringing
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s * 1.3, s * 1.3);
    fs(g, bellPath(), C.bell, lw / 1.3); fs(g, circ(0, 13, 4), C.bell, lw / 1.3 * 0.8); polyline(g, [[0, -18], [0, -22]], lw / 1.3);
    if (o.ring !== false) [-1, 1].forEach(sd => { [0, 1].forEach(k => { const p = new Path2D(); p.arc(0, -2, 20 + k * 6, sd > 0 ? -0.55 : PI - 0.55, sd > 0 ? 0.55 : PI + 0.55); strokeP(g, p, LW.detail * 0.75 / s / 1.3); }); });
    g.restore();
  };
  PROPS.buzz = function (g, x, y, o) {   // vibration marks either side of an object (rx: half width)
    o = o || {}; const rx = o.rx || 70, lw = o.lw || LW.detail * 0.9, t = o.t || 0;
    [-1, 1].forEach(sd => [0, 1].forEach(k => { const jx = sinA(TAU * (t * 3 + k * 0.3)) * 3; const p = new Path2D(); p.arc(x + sd * (rx - 30) + jx, y, 30 + k * 10, sd > 0 ? -0.5 : PI - 0.5, sd > 0 ? 0.5 : PI + 0.5); strokeP(g, p, lw); }));
    [[-0.6, 1], [0.7, 1], [-0.85, -0.9], [0.9, -0.8]].forEach(([fx, fy]) => { const cx = x + fx * (rx + 10), cy = y + fy * 22; polyline(g, [[cx - 7, cy - 3], [cx - 2, cy + 3], [cx + 3, cy - 3], [cx + 8, cy + 3]], lw * 0.85); });
  };
  PROPS.thought = function (g, x, y, o) {   // a thought cloud with an icon inside; tail: list of [x, y, r] puffs toward the thinker
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s, w = o.w || 150, h = o.h || 100;
    g.save(); g.translate(x, y); g.scale(s, s);
    const puffs = []; const n = 9; for (let i = 0; i < n; i++) { const a = TAU * i / n + 0.2; puffs.push([Math.cos(a) * w * 0.78, Math.sin(a) * h * 0.72, (i % 2 ? 0.36 : 0.42) * h]); }
    (o.tail || []).forEach(t => fs(g, circ((t[0] - x) / s, (t[1] - y) / s, t[2] / s), '#FFFFFF', lw));
    g.strokeStyle = INK; g.lineWidth = lw * 2; puffs.forEach(q => g.stroke(circ(q[0], q[1], q[2]))); g.stroke(ell(0, 0, w * 0.8, h * 0.75));
    g.fillStyle = '#FFFFFF'; puffs.forEach(q => g.fill(circ(q[0], q[1], q[2]))); g.fill(ell(0, 0, w * 0.8, h * 0.75));
    if (o.icon === 'plate' || !o.icon) PROPS.plateIcon(g, 0, 4, { s: h / 110, lw: lw * 0.8 });
    g.restore();
  };
  PROPS.plateIcon = function (g, x, y, o) {
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.detail) / s;
    g.save(); g.translate(x, y); g.scale(s, s);
    fs(g, circ(0, 0, 40), '#FFFFFF', lw); strokeP(g, circ(0, 0, 30), lw * 0.6, '#B8BEC4');
    fs(g, spl([[-22, -4], [-12, -16], [8, -14], [18, -2], [10, 12], [-14, 12]], true), C.steak, lw); [[-12, -6, 4, -10], [-10, 4, 8, 0]].forEach(([a, b, c, d]) => polyline(g, [[a, b], [c, d]], lw * 0.6, '#6B3F27'));
    fs(g, ell(14, -14, 8, 5, -0.6), C.herb, lw * 0.7); fs(g, ell(20, -6, 7, 4.5, 0.4), C.herb, lw * 0.7);
    [[16, 12], [24, 6], [22, 16]].forEach(([cx, cy]) => fs(g, circ(cx, cy, 4.2), C.carrot, lw * 0.6));
    fs(g, P([[-58, -36], [-56, -2], [-60, 34], [-52, 34], [-54, -2], [-52, -36]]), C.cutlery, lw * 0.8); [-58, -55, -52].forEach(fx => polyline(g, [[fx, -36], [fx, -20]], lw * 0.5));
    const kn = new Path2D(); kn.moveTo(54, -38); kn.quadraticCurveTo(64, -20, 58, 0); kn.lineTo(58, 34); kn.lineTo(52, 34); kn.lineTo(52, -38); kn.closePath(); fs(g, kn, C.cutlery, lw * 0.8);
    g.restore();
  };
  PROPS.bulb = function (g, x, y, o) {   // the idea bulb with rays (and an optional glow and sparkles)
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.scale(s, s);
    if (o.glow) { const gr = g.createRadialGradient(0, -10, 10, 0, -10, 130); gr.addColorStop(0, rgba('#FFF4B8', 0.85 * o.glow)); gr.addColorStop(1, rgba('#FFF4B8', 0)); g.fillStyle = gr; g.fill(circ(0, -10, 130)); }
    if (o.rays !== false) for (let i = 0; i < 9; i++) { const a = -PI + i * PI / 8 - PI * 0.0, r0 = 52, r1 = 70; const dx = Math.cos(a - 0), dy = Math.sin(a); if (dy > 0.3) continue; polyline(g, [[dx * r0, -12 + dy * r0], [dx * r1, -12 + dy * r1]], lw * 0.8); }
    for (let i = 0; i < 2; i++) { const a = PI * (0.18 + 0.64 * i); polyline(g, [[Math.cos(a) * 52, -12 + Math.sin(a) * 30], [Math.cos(a) * 68, -12 + Math.sin(a) * 38]], lw * 0.8); }
    const glass = new Path2D(); glass.arc(0, -14, 34, PI * 0.78, PI * 0.22); glass.quadraticCurveTo(16, 12, 15, 26); glass.lineTo(-15, 26); glass.quadraticCurveTo(-16, 12, -26, 7.5); glass.closePath();
    fs(g, glass, C.bulb, lw);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill(ell(-14, -26, 6, 10, 0.5));
    polyline(g, [[-7, 26], [-7, 2], [-12, -10], [-4, -14], [0, -6], [4, -14], [12, -10], [7, 2], [7, 26]], lw * 0.55);
    fs(g, rrect(-16, 26, 32, 22, 4), C.bulbBase, lw); polyline(g, [[-16, 33], [16, 33]], lw * 0.55); polyline(g, [[-16, 40], [16, 40]], lw * 0.55); fs(g, rrect(-8, 48, 16, 7, 3), '#7C8288', lw * 0.8);
    if (o.sparkle) [[-80, -40, 9], [84, -60, 7], [70, 20, 6], [-64, 30, 6]].forEach(([sx, sy, r]) => { const p = new Path2D(); p.moveTo(sx, sy - r); p.quadraticCurveTo(sx, sy, sx + r, sy); p.quadraticCurveTo(sx, sy, sx, sy + r); p.quadraticCurveTo(sx, sy, sx - r, sy); p.quadraticCurveTo(sx, sy, sx, sy - r); fs(g, p, '#FFF2A8', lw * 0.5); });
    g.restore();
  };
  PROPS.clock = function (g, x, y, o) {   // wall clock; h, m set the hands; numerals as in the ref
    o = o || {}; const r = o.r || 95, lw = o.lw || LW.set, hh = o.h == null ? 5 : o.h, mm = o.m || 0;
    if (o.shadow) { g.fillStyle = o.shadow; g.fill(circ(x + r * 0.07, y + r * 0.1, r)); }
    fs(g, circ(x, y, r), C.clockRim, lw); fs(g, circ(x, y, r * 0.82), C.clockFace, lw * 0.7);
    g.fillStyle = '#2A2A2A'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(r * 0.17)}px "Inter", "Helvetica Neue", Arial, sans-serif`;
    for (let i = 1; i <= 12; i++) { const a = TAU * i / 12; g.fillText(String(i), x + sinA(a) * r * 0.64, y - cosA(a) * r * 0.64 + r * 0.01); }
    const ha = TAU * ((hh % 12) + mm / 60) / 12, ma = TAU * mm / 60;
    g.lineCap = 'round'; polyline(g, [[x, y], [x + sinA(ha) * r * 0.4, y - cosA(ha) * r * 0.4]], r * 0.065); polyline(g, [[x, y], [x + sinA(ma) * r * 0.6, y - cosA(ma) * r * 0.6]], r * 0.042);
    g.fillStyle = INK; g.fill(circ(x, y, r * 0.05));
  };
  PROPS.flash = function (g, x, y, o) {   // a camera-flash star
    o = o || {}; const r = o.r || 50, lw = o.lw || LW.figure * 0.8, p = new Path2D();
    for (let i = 0; i < 16; i++) { const a = TAU * i / 16, rr = i % 2 ? r * 0.45 : r * (i % 4 ? 0.8 : 1); i ? p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : p.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    p.closePath(); fs(g, p, '#FFFFFF', lw);
  };
  PROPS.shadow = function (g, x, y, rx, col) { g.fillStyle = col || 'rgba(140,70,20,0.2)'; g.fill(ell(x, y, rx, rx * 0.14)); };

  function drawProp(F, pr, J) {
    const g = F.g; let at = pr.at;
    if (pr.hand) { const arm = pr.hand === 'L' ? J.armL : J.armR, d = dir(arm.ha), off = pr.off || [0, 0], k = pr.along != null ? pr.along : 30; at = [arm.Wr[0] + d[0] * k + off[0], arm.Wr[1] + d[1] * k + off[1]]; }
    if (pr.headAt && F.headPt) { at = F.headPt(pr.headAt, pr.hface); pr = Object.assign({}, pr, { a: (pr.a || 0) + F.headRot }); }   // tied to the head
    if (!at) return;
    if (pr.k === 'baby') return drawBabyProp(F, pr, at);
    const o = Object.assign({ lw: F.lw * 0.9 }, pr, { s: pr.s || 1, tint: F.tint });
    o.lw = F.lw * 0.9 * (pr.s || 1);
    if (F.phoneGlow && pr.k === 'phone' && o.glow == null) o.glow = F.phoneGlow;
    if (pr.align && pr.hand) o.a = (pr.a || 0) + PI - (pr.hand === 'L' ? J.armL : J.armR).ha;   // a stick prop (bowl/bristles toward -y) along the forearm
    if (pr.tipLen) { const q = rot([0, -pr.tipLen * (pr.s || 1)], o.a || 0), m0 = g.getTransform().transformPoint(new DOMPoint(at[0] + q[0], at[1] + q[1])); F.tool = [m0.x, m0.y]; }
    const fn = PROPS[pr.k]; if (!fn) return;
    const m = g.getTransform();
    if (fn.unmirror && m.a * m.d - m.b * m.c < 0) { g.save(); g.translate(at[0], at[1]); g.scale(-1, 1); fn(g, 0, 0, Object.assign(o, { a: -(o.a || 0) })); g.restore(); }   // keep its print readable when facing -1
    else fn(g, at[0], at[1], o);
  }

  // ================================================================ the figure
  function resolvePose(opts) {
    let pose = opts.pose || 'stand';
    pose = typeof pose === 'function' ? pose(opts) : typeof pose === 'string' ? (POSES[pose] || POSES.stand)(opts) : pose;
    pose = Object.assign({}, pose);
    if (opts.holding && HOLD[opts.holding]) { const h = HOLD[opts.holding](pose, opts); for (const k in h) pose[k] = k === 'head' ? Object.assign({}, pose.head, h.head) : h[k]; }
    if (opts.arms && ARMS[opts.arms]) { const h = ARMS[opts.arms](pose, opts); pose.prop = null; pose.prop2 = null; for (const k in h) pose[k] = k === 'head' ? Object.assign({}, pose.head, h.head) : h[k]; }   // arms only, over any pose
    if (opts.override) for (const k in opts.override) pose[k] = Object.assign({}, pose[k], opts.override[k]);
    return pose;
  }
  // An age draws the same design smaller: the body (everything below the neck) in its own scale kb, the head in kh (bigger
  // relative to the body), the torso a little wider (wk), limbs, hands and shoes a little chunkier. Poses stay authored for the
  // adult: arm targets and props above the shoulders are carried over to the bigger head, props in the hands grow (AG.prop).
  function figure(g, who, opts) {
    opts = opts || {};
    if (!opts._inLayer && ((opts.alpha != null && opts.alpha < 1) || opts.silhouette)) return layered(g, who, opts);   // drawn on its own layer, then composited
    const BW = buildWho(who, opts), AG = BW.AG;
    let ch = BW.ch;
    if (BW.newborn) return newbornFigure(g, ch, opts, BW);
    const back = opts.view === 'back' || (typeof opts.turn === 'number' && opts.turn >= 1);   // seen from behind
    if (back) opts = Object.assign({}, opts, { turn: 0, view: 'front', _back: true });
    const kb = AG ? AG.kb : 1, hr = AG ? AG.kh / AG.kb : 1, WK = (AG ? AG.wk : 1) * (ch.wk || 1), LK = AG ? AG.limb : 1, shoeK = AG ? AG.shoe : 1;
    if (opts.seatAt) {   // sit so the seat contact lands on a set anchor; y (the floor under the feet) defaults to 224 px below it
      const sa = Array.isArray(opts.seatAt) ? opts.seatAt : [opts.seatAt.x, opts.seatAt.y], s0 = (opts.scale || 1) * (ch.h || 1), fy = opts.y != null ? opts.y : sa[1] + 224 * s0;
      opts = Object.assign({}, opts, { x: sa[0], y: fy, seat: (fy - sa[1]) / (s0 * kb), pose: opts.pose || 'sit_sofa' });
    }
    const t = Object.assign({ k: ch.top.k }, TOPS[ch.top.k], ch.top);
    if (LK !== 1) { t.arm *= LK; if (t.sleeveW) t.sleeveW *= LK; }
    let pose = resolvePose(AG ? Object.assign({}, opts, { ankleH: 54 * shoeK }) : opts);
    if (pose.glasses && !ch.glasses) ch = Object.assign({}, ch, { glasses: 1 });
    if (pose.apron && !ch.apron) ch = Object.assign({}, ch, { apron: C.apron });
    const bagKind = pose.bag || BW.bag;
    if (bagKind) pose = Object.assign(pose, bagParts(pose, bagKind, AG));
    if (AG) pose = ageRemap(pose, AG, hr);
    const facing = opts.facing === -1 ? -1 : 1, sc = (opts.scale || 1) * (ch.h || 1);
    const tint = opts.tint || null, cache = {};
    const c = tint ? (h => cache[h] || (cache[h] = mul(h, tint))) : (h => h);
    const F = { g, ch, c, skinC: c(ch.skin), browC: c(ch.brow || INK), tint, opts, M0: g.getTransform(), back, phoneGlow: opts.phoneGlow };
    F.lw = (opts.lw ? opts.lw / sc : LW.figure / (ch.h || 1)) / kb; F.ld = F.lw * LW.detail / LW.figure;
    if (AG) { F.hlk = 1 / AG.hand; F.shoeK = shoeK; }
    const light = (opts.light == null ? 1 : opts.light) * facing;   // screen side the light comes from, in body space
    const B = ch.bottom, isSkirt = B.k === 'skirt', isShorts = B.k === 'shorts', stance = pose.stance || 'front';
    g.save();
    g.translate(opts.x || 0, opts.y || 0); g.scale(sc * facing * kb, sc * kb); g.lineCap = 'round'; g.lineJoin = 'round';
    // ---- skeleton (body space: pelvis origin)
    let pel = [0, RIG.pelvisY - 54 * (shoeK - 1)]; if (pose.pelvis) { if (pose.pelvis.y != null) pel = [pose.pelvis.x || 0, pose.pelvis.y]; else pel = [pel[0] + (pose.pelvis[0] || 0), pel[1] + (pose.pelvis[1] || 0)]; }
    const hipX = (stance === 'side' ? RIG.hipXside : RIG.hipX) * WK, legW = (isSkirt ? RIG.skinLegW : isShorts ? RIG.skinLegW * 1.2 : (B.w || RIG.legW)) * LK, shinL = RIG.shin + (ch.shoes.k === 'flat' ? 26 : 0);
    const legs = {};
    ['L', 'R'].forEach((side, i) => {
      const sp = pose['leg' + side] || { a: 0, k: 0 }, sg = i ? 1 : -1;
      let Hp, K, A;
      if (sp.pts) { [Hp, K, A] = sp.pts; if (AG) { const d = dist(K, A), mx = shinL * 1.02; if (d > mx) A = lerp2(K, A, mx / d); } }   // a child's feet dangle
      else { Hp = [sg * hipX, RIG.hipY]; K = along(Hp, sp.a || 0, RIG.thigh * (sp.fk || 1)); A = along(K, (sp.a || 0) - (sp.k || 0), shinL * (sp.fk || 1)); }
      legs[side] = { H: Hp, K, A, z: sp.z, foot: sp.foot || 0, sg };
    });
    if (pose.ground) { const lowest = Math.max(legs.L.A[1], legs.R.A[1]); pel[1] += (RIG.hipY + RIG.thigh + shinL) - lowest - (pose.lift || 0); }
    // ground shadow (in feet space, before moving to the pelvis)
    if (opts.shadow && pose.ground !== false) {
      const shE = () => ell(pel[0] + (legs.L.A[0] + legs.R.A[0]) / 2 + 12 * (stance === 'side' ? 1 : 0), 0, (stance === 'side' ? 120 + Math.abs(legs.L.A[0] - legs.R.A[0]) * 0.45 : 104) * WK, 15 / Math.sqrt(kb));
      if (opts._shadowTo) shadowOnto(g, opts._shadowTo, opts.shadow, shE());   // a silhouette's shadow stays a shadow
      else { g.fillStyle = opts.shadow; g.fill(shE()); }
    }
    if (pose.lie) { g.translate(pose.lie.dx || 0, -pose.lie.rest); g.rotate(pose.lie.a); }   // lying: the pelvis on the bed line, the body turned flat
    else g.translate(pel[0], pel[1]);
    const lean = pose.lean || 0, hd = pose.head || {}, shR = pose.shoulders || 0, q3 = clamp(pose.torso3q || 0, 0, 1);
    // three-quarter torso: the silhouette narrows a little and shifts toward the facing side, its details (zip, hood, pocket) shift further
    const TX = { dx: q3 * 6, k: (1 - 0.12 * q3) * WK }, DX = { dx: q3 * 16, k: (1 - 0.22 * q3) / (1 - 0.12 * q3) }, headDX = q3 * 18;
    const torsoXf = () => { g.rotate(lean); g.translate(TX.dx, 0); g.scale(TX.k, 1); };
    const T = p => rot([p[0] * TX.k + TX.dx, p[1]], lean);
    // head space (R = 100, the head's centre) -> pelvis space, after the lean, the tilt, the sink and the dip: arm targets (hik) and props
    // (headAt) tied to the head, so a hand at the ear or the mouth stays there whatever the head does. fk: add the face's turn offset.
    let headPtF = null;
    const headPt = (p, fk) => {
      if (!headPtF) {
        const hcy = hr === 1 ? RIG.headDy : RIG.neckY - (8 + 100 * hr), dp = opts.dip != null ? opts.dip : (opts.silhouette ? Math.max(0, opts.nod || 0) : 0);
        let tn = opts.turn != null ? opts.turn : (hd.turn || 0);
        if (opts.lookAt && opts.turn == null) { const tp = normLook(opts.lookAt), hb = rot([headDX, hcy], lean), hx = (opts.x || 0) + facing * sc * kb * (pel[0] + hb[0]); tn = clamp((tp[0] - hx) * facing / (240 * sc), -1, 1) * 0.62; }
        const tl = hd.tilt || 0, oy = hcy - RIG.neckY + (hd.sink || 0) + 16 * dp;
        headPtF = (q, f2) => { const r1 = rot([(q[0] + (f2 ? clamp(tn, -1, 1) * 33 : 0)) * hr, oy + q[1] * hr], tl); return rot([headDX + r1[0], RIG.neckY + r1[1]], lean); };
      }
      return headPtF(p, fk);
    };
    F.headPt = headPt; F.headRot = lean + (hd.tilt || 0);
    const arms = {}, HK = AG ? AG.hand : 1;
    ['L', 'R'].forEach((side, i) => {
      const sp = pose['arm' + side] || (i ? STAND_ARMR : STAND_ARML), sg = i ? 1 : -1;
      const wkA = sp.wk ? WK : 1, S = T([sg * RIG.sh[0], RIG.sh[1] - shR]), L1 = RIG.upper * (sp.ul || 1), L2 = RIG.fore * (sp.fl || 1) * wkA;
      let E, Wr;
      if (sp.hik) [E, Wr] = ik2(S, headPt(sp.hik, sp.hface), L1, L2, sp.bend || 1, false);
      else if (sp.ik) [E, Wr] = ik2(S, wkA !== 1 ? [sp.ik[0] * wkA, sp.ik[1]] : sp.ik, L1, L2, sp.bend || 1, false);
      else { E = along(S, (sp.a || 0) + lean * 0, L1); Wr = along(E, (sp.a || 0) + (sp.e || 0), L2); }
      arms[side] = { S, E, Wr, z: sp.z, hand: sp.hand || 'relax', flip: sp.flip || -sg, hrot: sp.hrot || 0, hs: (sp.hs || 1) * HK, sg, ha: sp.hang != null ? sp.hang - lean - (sp.hik ? (hd.tilt || 0) : 0) : angOf(E, Wr) + (sp.hrot || 0) };   // hang: the hand's angle in the head's frame (PI = fingers up)
    });
    const J = { armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R };
    const front = o => o.z !== 'back';
    // ---- what is carried on the back (school bag, the house, a holdall): behind everything
    if (pose.back && !back) pose.back.forEach(pr => pr.k === 'pile' ? drawPile(F, pr, lean, T) : drawBackProp(F, pr, lean, T));
    // ---- legs
    const legPts = L => [L.H, L.K, along(L.A, angOf(L.K, L.A) + PI, legW / 2)];
    const thighW = pose.sit ? legW * 1.22 : legW;   // seated thighs read as thick as the refs' (foreshortened)
    const legInk = L => { const p = legPts(L); tubeInk(g, p, legW, F.lw); if (thighW !== legW) tubeInk(g, [p[0], p[1]], thighW, F.lw); };
    const legFill = L => { const p = legPts(L); tubeFill(g, p, legW, legC); if (thighW !== legW) tubeFill(g, [p[0], p[1]], thighW, legC); };
    const legC = (isSkirt || isShorts) ? F.skinC : c(B.c);
    const pelvisPath = () => {
      if (isSkirt) return null;
      if (pose.sit === 'side') return ell(0, 4, 70 * WK, 30);
      if (stance === 'side') return rrect(-56 * WK, -20, 112 * WK, 46, 20);
      return P([[-58 * WK, -20], [58 * WK, -20], [59 * WK, 26], [0, 40], [-59 * WK, 26]]);
    };
    const legEnd = L => {
      const a = angOf(L.K, L.A);
      if (isSkirt || isShorts) return;
      if (B.cuff) fs(g, P(bandPts(L.K, L.A, 18, 1, legW / 2 + 2)), c(B.cuff), F.lw * 0.85);
      else { const b = bandPts(L.K, L.A, 10, 0, legW / 2); g.fillStyle = legC; g.fill(P(b)); polyline(g, [b[0], b[1], b[2], b[3]], F.lw); }
    };
    // shorts: a wide fabric tube over the top of the (bare) leg; socks: a band above the shoe
    const shortsPts = L => { const d = dist(L.H, L.K) || 1, u = [(L.K[0] - L.H[0]) / d, (L.K[1] - L.H[1]) / d]; return [[L.H[0] - u[0] * 8, L.H[1] - u[1] * 8], lerp2(L.H, L.K, B.len || 0.8)]; };
    const shortsInk = L => { if (isShorts) tubeInk(g, shortsPts(L), legW * 1.62, F.lw); };
    const shortsFill = L => { if (!isShorts) return; const p = shortsPts(L); tubeFill(g, p, legW * 1.62, c(B.c)); const b = bandPts(p[0], p[1], 4, 0, legW * 0.81); polyline(g, [b[1], b[2]], F.ld); };
    const socks = L => { if (!B.socks) return; const p0 = lerp2(L.K, L.A, 0.5); tube(g, [p0, along(L.A, angOf(L.K, L.A), 4)], legW + 4, c(B.socks), F.lw * 0.85); };
    const shoeFor = back && stance === 'front' ? (L => drawHeel(F, along(L.A, angOf(L.K, L.A), isSkirt ? 0 : 2), L.sg))
      : pose.toesUp ? (L => drawShoe(F, along(L.A, angOf(L.K, L.A), isSkirt ? 0 : 2), -1, stance, L.foot))
      : (L => drawShoe(F, along(L.A, angOf(L.K, L.A), isSkirt ? 0 : 2), stance === 'front' ? L.sg : 1, stance, L.foot));
    ['L', 'R'].forEach(s => { const L = legs[s]; if (L.z === 'back') { shoeFor(L); legInk(L); legFill(L); socks(L); shortsInk(L); shortsFill(L); legEnd(L); } });
    const fl = ['L', 'R'].map(s => legs[s]).filter(front);
    fl.forEach(shoeFor);
    const pp = pelvisPath();
    g.strokeStyle = INK; if (pp) { g.lineWidth = F.lw * 2; g.stroke(pp); } fl.forEach(legInk);
    if (pp) { g.fillStyle = isShorts ? c(B.c) : legC; g.fill(pp); } fl.forEach(legFill);
    fl.forEach(socks);
    if (isShorts) { fl.forEach(shortsInk); if (pp) { g.fillStyle = c(B.c); g.fill(pp); } fl.forEach(shortsFill); }
    if (!isSkirt && !isShorts) {
      fl.forEach(L => { const sh = offsetLine([L.H, L.K, L.A], light * (legW / 2 - 6), 0.12, 0.9); tubeFill(g, sh, 9, c(B.sh)); });
      if (B.crease) fl.forEach(L => polyline(g, offsetLine([L.H, L.K, L.A], 0, 0.3, 0.92), F.ld * 0.7));
      if (B.fly && stance === 'front' && !pose.sit && !back) polyline(g, quadPts([2, -4], [3, 22], [-8, 32], 6), F.ld);
    }
    ['L', 'R'].forEach(s => { if (front(legs[s])) legEnd(legs[s]); });
    const SL = B.len || 214, SF = B.flare || 86;   // skirt length and hem half-width (the last video's Mom: 214, 86)
    if (isSkirt && pose.sit) {   // seated: the skirt drapes from the waist over the thighs to the knees
      const K = pose.skirtK ? lerp2(legs.L.K, legs.L.A, pose.skirtK) : (stance === 'side' ? legs.L : legs.R).K, sk = new Path2D();
      if (stance === 'side') { sk.moveTo(-62, -28); sk.lineTo(54, -28); sk.quadraticCurveTo(K[0] * 0.6, K[1] - 36, K[0] + 12, K[1] - 30); sk.quadraticCurveTo(K[0] + 26, K[1], K[0] + 16, K[1] + 32); sk.quadraticCurveTo(K[0] * 0.5, K[1] + 44, -40, 42); sk.quadraticCurveTo(-66, 20, -62, -28); }
      else { sk.moveTo(-60, -28); sk.lineTo(60, -28); sk.lineTo(80, 60); sk.quadraticCurveTo(0, 72, -80, 60); sk.closePath(); }
      sk.closePath(); fs(g, sk, c(B.c), F.lw); polyline(g, quadPts([10, 10], [K[0] * 0.45, K[1] - 4], [K[0] - 10, K[1] + 4], 6), F.ld);
      if (B.motif) { g.save(); g.clip(sk); motif(g, c(B.motif), -120, -40, 360, 140, 'dots'); g.restore(); strokeP(g, sk, F.lw); }
      if (SL > 230 && !pose.skirtK) sitHang(F, legs, stance, c(B.c), c(B.sh), B.motif ? c(B.motif) : null, SL - 150);
    } else if (isSkirt) {
      const sw = (legs.R.A[0] + legs.L.A[0]) * 0.25, L = SL;
      const sk = new Path2D();
      if (B.mermaid) { sk.moveTo(-60, -28); sk.lineTo(60, -28); sk.bezierCurveTo(66, 60, 46 + sw * 0.5, L * 0.62, 50 + sw * 0.7, L * 0.7); sk.quadraticCurveTo(70 + sw, L * 0.84, 96 + sw, L); sk.quadraticCurveTo(sw, L + 14, -96 + sw, L); sk.quadraticCurveTo(-70 + sw, L * 0.84, -50 + sw * 0.7, L * 0.7); sk.bezierCurveTo(-46 + sw * 0.5, L * 0.62, -66, 60, -60, -28); sk.closePath(); }
      else { sk.moveTo(-60, -28); sk.lineTo(60, -28); sk.quadraticCurveTo(76, 90 * L / 214, SF + sw, L); sk.quadraticCurveTo(sw, L + 12, -SF + sw, L); sk.quadraticCurveTo(-76, 90 * L / 214, -60, -28); sk.closePath(); }
      fs(g, sk, c(B.c), 0); g.save(); g.clip(sk); g.fillStyle = c(B.sh); g.fill(P([[light > 0 ? -90 : 90, -30], [light > 0 ? -50 : 50, -30], [light > 0 ? -60 + sw : 60 + sw, L + 16], [light > 0 ? -100 : 100, L + 16]]));
      if (B.motif) motif(g, c(B.motif), -110, -30, 220, L + 20, B.mermaid ? 'ring' : 'dots', B.mermaid ? 30 : undefined);
      g.restore();
      strokeP(g, sk, F.lw);
      if (B.wrap && back) polyline(g, quadPts([-30, -20], [-34, L * 0.5], [-40 + sw, L + 6], 10), F.ld);   // from behind: the wrapper's back fold
      else if (B.wrap) {   // a wrapper: the overlapping front edge and the tuck at the waist
        polyline(g, quadPts([38, -24], [30, L * 0.5], [22 + sw, L + 6], 10), F.lw * 0.8);
        fs(g, ell(42, -16, 13, 9, 0.5), c(B.c), F.ld); polyline(g, quadPts([40, -10], [50, 14], [44, 36], 5), F.ld);
      } else if (B.mermaid) { polyline(g, quadPts([-44 + sw * 0.6, L * 0.72], [-30 + sw * 0.8, L * 0.86], [-40 + sw, L], 6), F.ld); polyline(g, quadPts([40 + sw * 0.6, L * 0.72], [34 + sw * 0.8, L * 0.86], [46 + sw, L], 6), F.ld); }
      else { polyline(g, quadPts([-20, 60 * L / 214], [-26, 140 * L / 214], [-30, 210 * L / 214], 6), F.ld); polyline(g, quadPts([30, 80 * L / 214], [36, 150 * L / 214], [40, L], 6), F.ld); }
    }
    // ---- arms behind the torso
    const sleeveEnd = A => along(A.Wr, angOf(A.E, A.Wr) + PI, t.arm / 2 + 2);
    const armTube = A => [A.S, A.E, sleeveEnd(A)];
    const drawArm = (A, clipped) => {
      if (back) { if (armHiddenBack(A, t)) return upperArmBack(F, A, t, clipped); A = Object.assign({}, A, { flip: -A.flip }); }   // from behind: a forearm across the front is hidden; a hand shows its back
      if (t.sleeve === 'short') {
        const sv = sleeveShort(A.S, A.E, t);
        tube(g, [sv.M, A.E, along(A.Wr, angOf(A.E, A.Wr) + PI, 2)], t.arm, F.skinC, F.lw);
        if (clipped) { g.save(); g.clip(clipped, 'evenodd'); g.lineWidth = F.lw * 2; g.strokeStyle = INK; g.stroke(sv.p); g.restore(); } else strokeP(g, sv.p, F.lw * 2);
        g.fillStyle = c(t.c); g.fill(sv.p);
        { const b = bandPts(A.S, sv.M, 9, 0, t.sleeveW / 2 + 1); polyline(g, [b[0], b[3]], F.ld); }
      } else {
        const pts = armTube(A);
        if (clipped) { g.save(); g.clip(clipped, 'evenodd'); tubeInk(g, pts, t.arm, F.lw); g.restore(); } else tubeInk(g, pts, t.arm, F.lw);
        tubeFill(g, pts, t.arm, c(t.c));
        if (t.bell) { const b = bandPts(A.E, A.Wr, 30, 1, t.arm / 2 + 1), e = bandPts(A.E, A.Wr, 4, 1, t.arm / 2 + 9); fs(g, P([b[0], e[1], e[2], b[3]]), c(t.c), F.lw * 0.85); polyline(g, [lerp2(b[0], e[1], 0.3), lerp2(b[3], e[2], 0.3)], F.ld * 0.7); }
        else fs(g, P(bandPts(A.E, A.Wr, t.cuff, 1, t.arm / 2 + 1)), c(t.cuffC || t.c), F.lw * 0.85);
      }
      drawHand(F, A.Wr, A.ha, A.hand, A.flip, A.hs);
    };
    ['L', 'R'].forEach(s => { if (arms[s].z === 'back') drawArm(arms[s], null); });
    // ---- torso (union with the front sleeves, so shoulders have no seam)
    const fa = ['L', 'R'].map(s => arms[s]).filter(front);
    F.torsoP = torsoPath(t);
    g.save(); torsoXf(); g.lineWidth = F.lw * 2 / TX.k; g.strokeStyle = INK; g.stroke(F.torsoP); g.restore();
    fa.forEach(A => { if (t.sleeve === 'short') strokeP(g, sleeveShort(A.S, A.E, t).p, F.lw * 2); else tubeInk(g, armTube(A), t.arm, F.lw); });
    g.save(); torsoXf(); g.fillStyle = c(t.c); g.fill(F.torsoP); g.restore();
    fa.forEach(A => { if (t.sleeve === 'short') { g.fillStyle = c(t.c); g.fill(sleeveShort(A.S, A.E, t).p); } else tubeFill(g, armTube(A), t.arm, c(t.c)); });
    // a long garment (kaftan, gown, lab coat) continues below the hem; the front arms are redrawn over it after the head
    if (t.long) drawRobe(F, t, legs, pose, stance, light, torsoXf, TX);
    g.save(); g.rotate(lean);
    g.save(); g.translate(TX.dx, 0); g.scale(TX.k, 1);
    g.save(); g.clip(F.torsoP); g.fillStyle = c(t.sh); g.fill(P([[light > 0 ? -t.hw - 10 : t.hw + 10, -150], [light > 0 ? -t.hw + 16 : t.hw - 16, -150], [light > 0 ? -t.hw + 18 : t.hw - 18, t.hem + 10], [light > 0 ? -t.hw - 10 : t.hw + 10, t.hem + 10]])); g.restore();
    g.save(); g.translate(DX.dx, 0); g.scale(DX.k, 1);
    if (back) torsoBack(F, t); else { torsoDetails(F, t); if (pose.straps) drawStraps(F, t, pose.straps, stance, LK); }
    if (ch.apron) apronDraw(F, t, pose, back);
    g.restore();
    g.restore();
    if (pose.back && back) pose.back.forEach(pr => pr.k === 'pile' ? drawPile(F, pr, lean, T) : drawBackProp(F, pr, lean, T));   // seen from behind, what is carried on the back is in front
    // ---- head (a child's is bigger than its body scale: drawn at hr, sitting on the same neck)
    g.save(); g.translate(headDX, RIG.neckY); g.rotate(hd.tilt || 0);
    const headCY = hr === 1 ? RIG.headDy : RIG.neckY - (8 + 100 * hr);
    const dip = opts.dip != null ? opts.dip : (opts.silhouette ? Math.max(0, opts.nod || 0) : 0);   // a nod as a head movement (it reads in a silhouette)
    g.translate(0, headCY - RIG.neckY + (hd.sink || 0) + 16 * dip); if (hr !== 1) g.scale(hr, hr);
    let turn = opts.turn != null ? opts.turn : (hd.turn || 0), look = normLook(opts.look);
    if (opts.lookAt) {   // a point in the caller's space (same as x, y): turn the face and the eyes toward it
      const tp = normLook(opts.lookAt), hb = rot([headDX, headCY], lean), hx = (opts.x || 0) + facing * sc * kb * (pel[0] + hb[0]), hy = (opts.y || 0) + sc * kb * (pel[1] + hb[1]);
      const dxb = (tp[0] - hx) * facing, dy = tp[1] - hy, dd = Math.hypot(dxb, dy) || 1;
      if (opts.turn == null) turn = clamp(dxb / (240 * sc), -1, 1) * 0.62;
      if (opts.look == null) look = [dxb / dd, dy / dd];
    }
    const lw0 = F.lw, ld0 = F.ld; if (hr !== 1) { F.lw /= hr; F.ld /= hr; }
    const ho = { expr: opts.expr || pose.expr || 'neutral', face: opts.face || pose.face, look, blink: opts.blink, mouth: opts.mouth, turn, nod: opts.nod != null ? opts.nod : (hd.nod || 0), marks: opts.marks, headset: opts.headset || pose.headset || BW.headset };
    const sweat = opts.sweat != null ? opts.sweat : pose.sweat, zip = opts.zip != null ? opts.zip : pose.zip;
    if (sweat > 0) { ho.sweat = Math.min(1, sweat); ho.sweatPhase = opts.sweatPhase != null ? opts.sweatPhase : opts.phase; }
    if (zip != null) ho.zip = zip;
    if (back) drawHeadBack(g, ch, F, ho); else drawHead(g, ch, F, ho);
    F.lw = lw0; F.ld = ld0;
    J.head = g.getTransform();
    g.restore();
    g.restore();   // un-lean
    // ---- held props, then the front arms over them
    const shoulderClip = A => { const cl = new Path2D(); cl.rect(-3000, -3000, 6000, 6000); cl.arc(A.S[0], A.S[1], t.arm * 0.62, 0, TAU); return cl; };
    const allProps = [pose.prop, pose.prop2].filter(Boolean), props = opts.prop === false ? [] : back ? allProps.filter(p => p.backOk) : allProps;
    const under = back ? '' : allProps.map(p => p.under || '').join('');
    fa.forEach(A => { if (under.includes(A.sg < 0 ? 'L' : 'R')) drawArm(A, shoulderClip(A)); });
    props.forEach(pr => { if (!pr.over) drawProp(F, pr, J); });
    if (opts.drawProp) opts.drawProp(g, J, F);
    fa.forEach(A => { if (under.includes(A.sg < 0 ? 'L' : 'R')) drawHand(F, A.Wr, A.ha, A.hand, A.flip, A.hs); else drawArm(A, shoulderClip(A)); });
    props.forEach(pr => { if (pr.over) drawProp(F, pr, J); });
    // ---- world-space anchors for the caller (bubbles, props)
    const M = g.getTransform(), wp = p => { const q = M.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; };
    const hm = J.head, hw = p => { const q = hm.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; };
    const near = stance === 'side' ? legs.L : legs.R, thW = (pose.sit ? legW * 1.22 : legW) / 2;
    const out = { head: hw([0, 0]), headTop: hw([0, -100]), headR: 100 * sc * (AG ? AG.kh : 1), mouth: hw([0, 50]), handL: wp(arms.L.Wr), handR: wp(arms.R.Wr), elbowL: wp(arms.L.E), elbowR: wp(arms.R.E), pelvis: wp([0, 0]), scale: sc, bodyScale: sc * kb,
      knee: wp(near.K), kneeL: wp(legs.L.K), kneeR: wp(legs.R.K), feet: wp([(legs.L.A[0] + legs.R.A[0]) / 2, Math.max(legs.L.A[1], legs.R.A[1]) + 54 * shoeK]),
      seat: pose.sit ? wp([0, pose.seatH != null ? -pel[1] - pose.seatH : RIG.hipY + thW]) : null, lap: pose.sit ? wp([(near.H[0] + near.K[0]) / 2, (near.H[1] + near.K[1]) / 2 - thW]) : null, tool: F.tool || null };
    if (pose.lie) {   // lying: where the pillow goes (under the head), the bed line, the chest (a blanket's top edge), the toes
      const R = dist(out.head, out.headTop), sx = Math.sign(F.M0.a || 1) * facing; out.pillow = [out.head[0] + sx * 0.12 * R, out.head[1] + 0.8 * R]; out.pillowW = 2.7 * R;
      const bp = F.M0.transformPoint(new DOMPoint(opts.x || 0, opts.y || 0)); out.bed = [bp.x, bp.y];
      out.chest = wp(T([0, -206])); out.toes = wp([(legs.L.A[0] + legs.R.A[0]) / 2 + (pose.toesUp ? -60 : 60), Math.max(legs.L.A[1], legs.R.A[1]) + 20]);
    }
    if (back) out.back = true;
    if (F.pileTop) out.pileTop = F.pileTop;
    g.restore();
    return out;
  }

  // ================================================================ FIRSTBORN additions (2026-11): ages, the family, outfits, props, poses.
  // Everything above keeps its meaning: the old ids, poses, expressions and props draw exactly as before.
  Object.assign(C, {
    fbBlack: '#231D1B', fbBlackHi: '#4A403C', fbGrey: '#A7A19B', fbGreyHi: '#CBC6C0', gold: '#E6B54A', goldSh: '#C99A35',
    // skin, in the range of the reference's coworker (#CBA17C)
    fbSkinMum: '#BC8E66', fbSkinDad: '#AD7F59', fbSkinSis: '#C69A74', fbSkinBro: '#C19169', fbSkinAunt: '#AF7D55', fbSkinU1: '#A87852',
    fbSkinU2: '#B88A62', fbSkinC1: '#C79E78', fbSkinC2: '#B98962', fbSkinOk: '#B0815B',
    mumBuba: '#EBA845', mumBubaSh: '#D49233', mumWrap: '#8E3B5E', mumWrapSh: '#77304F',
    dadKaftan: '#4069A0', dadKaftanSh: '#36598A', dadThread: '#E8C35C',
    sisCoral: '#E8776A', sisCoralSh: '#D06357', sisBlanket: '#EE9A8C', sisBlanketSh: '#DC8475',
    broTee: '#F2BE4A', broTeeSh: '#DCA738', broShorts: '#4F7FB0', broShortsSh: '#436D99', broBlanket: '#F3C65E', broBlanketSh: '#DDAE45',
    auntie: '#C2477E', auntieSh: '#A63A6B', auntieHi: '#D86B9A', coral: '#E2553F',
    u1Kaftan: '#8C3D45', u1KaftanSh: '#76323A', u2Dashiki: '#E07B39', u2DashikiSh: '#C96A2D', u2Panel: '#2E2926', u2Trousers: '#5E4636', u2TrousersSh: '#4E3A2C',
    c1Tee: '#7DB356', c1TeeSh: '#6A9C47', c1Jeans: '#56789B', c1JeansSh: '#4A6886', c2Top: '#9B7FC4', c2TopSh: '#8669AF',
    okShorts: '#3C4F7A', okShortsSh: '#33436A',
    gown: '#353A4C', gownSh: '#292D3C', labcoat: '#FFFFFF', labcoatSh: '#E3E6EA',
    bag: '#E06A4E', bagSh: '#C75A41', bagStrap: '#B44F39', wood: '#D9A86C', woodSh: '#BF8C55', bucketBlue: '#4F95C9', bucketBlueSh: '#3F80B2',
    water: '#9FD6EE', waterHi: '#D3EEF8', glass: '#E8F6FB', glassSh: '#CBE6F0', calc: '#4F5866', calcSh: '#424A56', calcKey: '#DADDE2', calcScreen: '#CFE5C8',
    reportPaper: '#FFFDF6', reportBand: '#5E9A55', gradeRed: '#D9463E', houseWall: '#F4D9A8', houseWallSh: '#E4C28C', houseRoof: '#C65A3E', houseRoofSh: '#A84A33',
    houseDoor: '#8B5A3C', holdall: '#5F7FA5', holdallSh: '#4F6D90', bookRed: '#C8574A', bookBlue: '#4F7FB0', bookGreen: '#5E9A55', bookYellow: '#E8B04B',
    paintRed: '#E5534B', paintBlue: '#4F95C9', paintYellow: '#F4BF54', paintGreen: '#6FA35A',
  });
  Object.assign(TOPS, {
    buba: { sw: 74, hw: 88, hem: 16, arm: 50, cuff: 22, sleeve: 'long' },                       // the loose blouse worn with a wrapper
    kaftan: { sw: 77, hw: 80, hem: 12, arm: 47, cuff: 16, sleeve: 'long', long: 172 },          // the tunic to the knee
    gown: { sw: 80, hw: 88, hem: 12, arm: 60, cuff: 0, sleeve: 'long', long: 236, bell: 1 },     // graduation gown, bell sleeves
    labcoat: { sw: 78, hw: 84, hem: 12, arm: 47, cuff: 14, sleeve: 'long', long: 118 },
    dashiki: { sw: 78, hw: 90, hem: 18, arm: 28, sleeveW: 62, sleeve: 'short' },
    schoolshirt: { sw: 76, hw: 78, hem: 8, arm: 28, sleeveW: 52, sleeve: 'short' },
    bubu: { sw: 76, hw: 86, hem: 12, arm: 58, cuff: 0, sleeve: 'long', long: 262, bell: 1 },   // the long flowing dress
  });
  // ---- the family (ids prefixed fb_; the last video's 'mum' stays the last video's Mom)
  Object.assign(CAST, {
    fb_mum: { skin: C.fbSkinMum, top: { k: 'buba', c: C.mumBuba, sh: C.mumBubaSh, trim: C.mumWrap }, bottom: { k: 'skirt', c: C.mumWrap, sh: C.mumWrapSh, len: 266, flare: 76, wrap: 1, motif: C.mumBuba },
      shoes: { k: 'flat', c: '#6E4A36' }, hair: { k: 'headwrap', c: C.mumWrap, sh: C.mumWrapSh, motif: C.mumBuba }, earrings: C.gold, brow: '#2A1E18', h: 0.95, wk: 1.04 },
    fb_dad: { skin: C.fbSkinDad, top: { k: 'kaftan', c: C.dadKaftan, sh: C.dadKaftanSh, thread: C.dadThread }, bottom: { k: 'trousers', c: C.dadKaftan, sh: C.dadKaftanSh },
      shoes: { k: 'dress', c: '#4A3426', sole: '#2E2018' }, hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi, temples: C.fbGrey }, glasses: 1, moustache: C.fbBlack, brow: INK, h: 1.02, wk: 1.06 },
    fb_sister: { skin: C.fbSkinSis, age: 'kid', top: { k: 'tee', c: C.sisCoral, sh: C.sisCoralSh, collar: '#FFFFFF' }, bottom: { k: 'skirt', c: C.sisCoral, sh: C.sisCoralSh, len: 150, flare: 94 },
      shoes: { k: 'flat', c: '#8E4A3A' }, hair: { k: 'puffs', c: C.fbBlack, hi: C.fbBlackHi, ties: C.paintYellow }, brow: INK, h: 1,
      ages: { baby: { kind: 'newborn', blanket: C.sisBlanket, blanketSh: C.sisBlanketSh, hair: { k: 'curl', c: C.fbBlack } }, kid: {},
        grown: { kind: 'adult', h: 0.94, top: { k: 'tee', c: C.sisCoral, sh: C.sisCoralSh }, bottom: { k: 'jeans', c: C.jeans, sh: C.jeansSh, cuff: C.jeansCuff, fly: 1 },
          shoes: { k: 'trainer', c: C.sisCoral, sole: '#FFFFFF', toe: '#FFFFFF', laces: '#FFFFFF' }, hair: { k: 'braids', c: C.fbBlack, hi: C.fbBlackHi, style: 'down' }, earrings: C.gold } } },
    fb_brother: { skin: C.fbSkinBro, age: 'kid', top: { k: 'tee', c: C.broTee, sh: C.broTeeSh }, bottom: { k: 'shorts', c: C.broShorts, sh: C.broShortsSh, len: 0.78 },
      shoes: { k: 'trainer', c: '#E5534B', sole: '#FFFFFF', toe: '#FFFFFF', laces: '#FFFFFF' }, hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi, low: 1 }, brow: INK, h: 1,
      ages: { baby: { kind: 'newborn', blanket: C.broBlanket, blanketSh: C.broBlanketSh, hair: null }, toddler: { kind: 'toddler' }, kid: {} } },
    fb_auntie: { skin: C.fbSkinAunt, top: { k: 'buba', c: C.auntie, sh: C.auntieSh, trim: C.gold }, bottom: { k: 'skirt', c: C.auntie, sh: C.auntieSh, len: 270, flare: 80, wrap: 1, motif: C.gold },
      shoes: { k: 'flat', c: C.goldSh }, hair: { k: 'gele', c: C.auntie, sh: C.auntieSh, hi: C.auntieHi, motif: C.gold }, earrings: C.gold, beads: C.coral, brow: '#2A1E18', h: 0.97, wk: 1.12 },
    fb_uncle1: { skin: C.fbSkinU1, top: { k: 'kaftan', c: C.u1Kaftan, sh: C.u1KaftanSh, thread: C.gold, long: 196 }, bottom: { k: 'trousers', c: C.u1Kaftan, sh: C.u1KaftanSh },
      shoes: { k: 'dress', c: '#3A2A20', sole: '#241A14' }, hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi }, hat: { k: 'fila', c: C.u1Kaftan, sh: C.u1KaftanSh, band: C.gold }, brow: INK, h: 1.04, wk: 1.08 },
    fb_uncle2: { skin: C.fbSkinU2, top: { k: 'dashiki', c: C.u2Dashiki, sh: C.u2DashikiSh, panel: C.u2Panel, motif: C.gold, hw: 98 }, bottom: { k: 'trousers', c: C.u2Trousers, sh: C.u2TrousersSh, w: 50 },
      shoes: { k: 'dress', c: '#3A2A20', sole: '#241A14' }, hair: { k: 'side', c: C.fbGrey, hi: C.fbGreyHi }, beard: C.fbGrey, brow: '#77716B', h: 0.97, wk: 1.14 },
    fb_cousin1: { skin: C.fbSkinC1, top: { k: 'tee', c: C.c1Tee, sh: C.c1TeeSh }, bottom: { k: 'jeans', c: C.c1Jeans, sh: C.c1JeansSh, cuff: '#6A8BAD', fly: 1 },
      shoes: { k: 'trainer', c: '#303030', sole: '#FFFFFF', toe: '#FFFFFF', laces: '#FFFFFF' }, hair: { k: 'short', top: 'high', c: C.fbBlack, hi: C.fbBlackHi }, brow: INK, h: 0.99 },
    fb_cousin2: { skin: C.fbSkinC2, top: { k: 'tee', c: C.c2Top, sh: C.c2TopSh }, bottom: { k: 'skirt', c: C.jeans, sh: C.jeansSh, len: 196, flare: 84 },
      shoes: { k: 'flat', c: '#5A3E5E' }, hair: { k: 'braids', c: C.fbBlack, hi: C.fbBlackHi, style: 'down' }, earrings: C.gold, brow: INK, h: 0.95 },
    fb_okafor_son: { skin: C.fbSkinOk, age: 'kid', top: { k: 'schoolshirt', c: '#FFFFFF', sh: '#E4E4E4' }, bottom: { k: 'shorts', c: C.okShorts, sh: C.okShortsSh, len: 0.86, socks: '#FFFFFF' },
      shoes: { k: 'dress', c: '#2E2E2E', sole: '#1E1E1E' }, hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi, part: 1 }, glasses: 1, brow: INK, h: 1.03 },
  });
  CAST.hero.ages = { newborn: { kind: 'newborn', blanket: C.hoodie, blanketSh: C.hoodieSh }, kid: { kind: 'kid' }, teen: { kind: 'teen' } };
  // ---- ages: proportion kinds. kb body scale, kh head scale, wk torso width, limb/hand/shoe chunkiness, prop (held props), bag (school bag)
  const AGES = {
    adult: null,
    teen: { kb: 0.85, kh: 0.94, wk: 1.03, limb: 1.05, hand: 1.03, shoe: 1.03, prop: 1.06, bag: 1.15 },
    kid: { kb: 0.56, kh: 0.8, wk: 1.14, limb: 1.28, hand: 1.18, shoe: 1.22, prop: 1.3, bag: 1.75 },
    toddler: { kb: 0.42, kh: 0.72, wk: 1.24, limb: 1.45, hand: 1.3, shoe: 1.32, prop: 1.5, bag: 1.9 },
    newborn: { newborn: 1, kh: 0.42 },
  };
  const AGE_KIND = { newborn: 'newborn', baby: 'newborn', infant: 'newborn', toddler: 'toddler', kid: 'kid', child: 'kid', six: 'kid', teen: 'teen', teenager: 'teen', adult: 'adult', grown: 'adult' };
  const AGE_SYN = { newborn: ['newborn', 'baby', 'infant'], toddler: ['toddler'], kid: ['kid', 'child', 'six'], teen: ['teen', 'teenager'], adult: ['adult', 'grown'] };
  // outfits put on over a character, keeping the face, skin, hair and shoes
  const OUTFITS = {
    gown: ch => Object.assign({}, ch, { top: { k: 'gown', c: C.gown, sh: C.gownSh, stole: C.gold }, hat: { k: 'mortar', c: C.gown, sh: C.gownSh, tassel: C.gold },
      hair: ch.hair && ch.hair.k === 'braids' ? Object.assign({}, ch.hair, { style: 'bun' }) : ch.hair }),
    labcoat: ch => Object.assign({}, ch, { top: { k: 'labcoat', c: C.labcoat, sh: C.labcoatSh, under: ch.top.c, underSh: ch.top.sh } }),
    party: ch => Object.assign({}, ch, { top: { k: 'kaftan', c: ch.top.c, sh: ch.top.sh, thread: C.gold }, hat: ch.hat || { k: 'fila', c: ch.top.c, sh: ch.top.sh, band: C.gold } }),
  };
  const WHO_ALIAS = { okafor_son: 'fb_okafor_son', fb_okafor: 'fb_okafor_son', fb_mom: 'fb_mum', fb_aunt: 'fb_auntie' };
  // who: 'hero' | 'fb_mum' | ... optionally with dot tokens for age, outfit and bag: 'hero.kid', 'hero.newborn', 'fb_sister.grown.gown',
  // 'fb_dad.labcoat', 'hero.kid.bag'. opts.age / opts.outfit / opts.bag win over the tokens.
  function buildWho(who, opts) {
    if (typeof who !== 'string') return { ch: who || CAST.hero, AG: null };
    const parts = who.split('.'), base = CAST[WHO_ALIAS[parts[0]] || parts[0]] || CAST.hero;
    let age = null, outfit = null, bag = null, young = false, headset = false; const vars = [];
    parts.slice(1).forEach(tk => { if (AGE_KIND[tk] || (base.ages && base.ages[tk])) age = tk; else if (OUTFITS[tk]) outfit = tk; else if (tk === 'bag' || tk === 'schoolbag') bag = 'school'; else if (tk === 'young') young = true; else if (tk === 'headset') headset = true; else if (base.variants && base.variants[tk]) vars.push(tk); });
    if (opts.variant && base.variants) [].concat(opts.variant).forEach(v => { if (base.variants[v]) vars.push(v); });   // a look variant (the heroine's hair: 'heroine.twists' or opts.variant)
    age = opts.age || age || base.age || 'adult'; outfit = opts.outfit || outfit; bag = opts.bag || bag; young = opts.young != null ? !!opts.young : young;
    let entry = base.ages && base.ages[age], kind = entry && entry.kind;
    if (!entry && base.ages) { const syn = AGE_SYN[AGE_KIND[age]] || []; for (const k of syn) if (base.ages[k]) { entry = base.ages[k]; break; } }
    kind = (entry && entry.kind) || AGE_KIND[age] || 'adult';
    let ch = base;
    if (entry && Object.keys(entry).some(k => k !== 'kind')) { ch = Object.assign({}, base, entry); delete ch.kind; }
    if (vars.length) ch = Object.assign({}, ch, ...vars.map(v => base.variants[v]));
    if (young && base.young) ch = Object.assign({}, ch, base.young, { young: true });   // the parents as they were (the flashback)
    if (outfit && OUTFITS[outfit]) ch = OUTFITS[outfit](ch);
    const AG = AGES[kind] || null;
    return { ch, AG: AG && !AG.newborn ? AG : null, newborn: AG && AG.newborn ? AG : null, age, kind, outfit, bag, young, headset };
  }
  function ageRemap(pose, AG, hr) {   // carry adult-authored targets near the head over to the child's bigger head; grow held props
    const H0 = RIG.headDy, Hk = RIG.neckY - (8 + 100 * hr);
    const map = p => { const w = clamp((-200 - p[1]) / 62, 0, 1); if (!w) return p; return [lerp(p[0], p[0] * hr, w), lerp(p[1], Hk + (p[1] - H0) * hr, w)]; };
    const o = Object.assign({}, pose);
    ['armL', 'armR'].forEach(k => { if (o[k] && o[k].ik) o[k] = Object.assign({}, o[k], { ik: map(o[k].ik) }); });
    ['prop', 'prop2'].forEach(k => {
      const pr = o[k]; if (!pr) return; const q = Object.assign({}, pr);
      if (q.at) q.at = map(q.at); q.s = (q.s || 1) * AG.prop;
      if (q.hand) { if (q.off) q.off = [q.off[0] * AG.prop, q.off[1] * AG.prop]; q.along = (q.along != null ? q.along : 30) * AG.prop; }
      o[k] = q;
    });
    return o;
  }

  // ---- the newborn: the same bald round head and face, the body swaddled in a blanket (the hero's is teal)
  // baby space: head centre at the origin, R = 100, the bundle below it to y = 326
  function bundleDraw(g, ch, o, lw, c) {
    const F = { g, ch, c, lw, ld: lw * LW.detail / LW.figure, skinC: c(ch.skin), browC: c(ch.brow || INK) };
    const raw = ch.blanket || C.hoodie, bc = c(raw), bsh = c(ch.blanketSh || C.hoodieSh), bin = c(mix(raw, '#FFFFFF', 0.42));
    const body = spl([[-94, 76], [-112, 140], [-106, 224], [-82, 290], [-44, 320], [0, 326], [44, 320], [82, 290], [106, 224], [112, 140], [94, 76], [48, 58], [0, 54], [-48, 58]], true);
    fs(g, body, bc, 0);
    const flap = quadPts([114, 104], [6, 168], [-112, 274], 12);
    g.save(); g.clip(body);
    g.fillStyle = bsh; g.fill(P([[74, 40], [140, 40], [140, 390], [58, 390]]));
    tubeFill(g, offsetLine(flap, -8, 0.0, 1.0), 12, bsh);
    g.restore();
    strokeP(g, body, lw);
    polyline(g, flap, lw * 0.8);
    polyline(g, quadPts([-62, 296], [0, 280], [62, 296], 8), F.ld);
    g.save(); if (o.headRot) g.rotate(o.headRot);
    drawHead(g, ch, F, { expr: o.expr || 'neutral', face: o.face, look: normLook(o.look), blink: o.blink, mouth: o.mouth, turn: o.turn || 0, nod: o.nod || 0 });
    g.restore();
    const col = new Path2D(); col.moveTo(-104, 62); col.quadraticCurveTo(0, 112, 104, 62); col.quadraticCurveTo(118, 82, 108, 100); col.quadraticCurveTo(0, 150, -108, 100); col.quadraticCurveTo(-118, 82, -104, 62); col.closePath();
    fs(g, col, bin, lw);
    if (o.fists) [-1, 1].forEach(s => { const fx = s * 48, fy = 82; fs(g, ell(fx, fy, 19, 17), F.skinC, lw * 0.9); [-5, 4].forEach(dx => polyline(g, [[fx + dx, fy - 12], [fx + dx, fy - 3]], F.ld * 0.7)); });
  }
  // a newborn as a figure: pose 'lie' (default: lying, head toward the facing side, (x, y) = where the bundle rests) or 'held' / 'upright'
  // ((x, y) = the bottom of the bundle). opts: scale (1 = a newborn beside a scale-1 adult), facing, expr, blink, look, mouth, rot, fists, tint, shadow.
  function newbornFigure(g, ch, opts, BW) {
    const s = (opts.scale || 1) * (ch.h || 1) * BW.newborn.kh, facing = opts.facing === -1 ? -1 : 1;
    const pose = typeof opts.pose === 'string' ? opts.pose : 'lie', upright = /held|stand|upright|sit|cradle/.test(pose);
    const tint = opts.tint || null, cache = {}, c = tint ? (h => cache[h] || (cache[h] = mul(h, tint))) : (h => h);
    const lw = (opts.lw || LW.figure * 0.85 * (opts.scale || 1)) / s;
    g.save(); g.translate(opts.x || 0, opts.y || 0); g.scale(facing, 1); g.lineCap = 'round'; g.lineJoin = 'round';
    if (opts.shadow) { g.fillStyle = opts.shadow; g.fill(ell(0, 0, (upright ? 90 : 210) * s, 12)); }
    let headRot;
    if (upright) { g.rotate(opts.rot != null ? opts.rot : 0.08); g.scale(s, s); g.translate(0, -326); headRot = 0; }
    else { g.translate(0, -112 * s); g.rotate(PI / 2 + (opts.rot || 0)); g.scale(s, s); g.translate(0, -113); headRot = -(PI / 2 + (opts.rot || 0)) * 0.72; }
    if (opts.headRot != null) headRot = opts.headRot;
    bundleDraw(g, ch, Object.assign({}, opts, { headRot }), lw, c);
    const M = g.getTransform(), wp = p => { const q = M.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; }, wh = p => wp(rot(p, headRot));
    const out = { head: wp([0, 0]), headTop: wh([0, -100]), headR: 100 * s, mouth: wh([0, 50]), handL: wp([-48, 84]), handR: wp([48, 84]), elbowL: wp([-96, 150]), elbowR: wp([96, 150]),
      pelvis: wp([0, 200]), scale: s, bodyScale: s, knee: wp([0, 270]), kneeL: wp([0, 270]), kneeR: wp([0, 270]), feet: [opts.x || 0, opts.y || 0], seat: null, lap: null };
    g.restore();
    return out;
  }
  // the newborn in someone's arms (pose prop k: 'baby'): at = the middle of the bundle, a = its rotation (0 = head up), s = size
  function drawBabyProp(F, pr, at) {
    const g = F.g, bw = buildWho(pr.who || 'hero', { age: 'newborn' }), k = AGES.newborn.kh * (pr.s || 1);
    g.save(); g.translate(at[0], at[1]); g.rotate(pr.a || 0); g.scale(k, k); g.translate(0, -113);
    bundleDraw(g, bw.ch, { expr: pr.expr, blink: pr.blink, look: pr.look, mouth: pr.mouth, headRot: pr.headRot || 0, fists: pr.fists }, F.lw * 0.85 / k, F.c);
    g.restore();
  }
  PROPS.baby = function (g, x, y, o) {   // world space: a newborn bundle centred at x, y; o.who, o.s, o.a, o.expr, o.blink, o.look, o.mouth, o.fists
    o = o || {}; const s = o.s || 1, F = { g, c: o.tint ? (h => mul(h, o.tint)) : (h => h), lw: (o.lw || LW.figure) / s };
    drawBabyProp(F, Object.assign({}, o, { s }), [x, y]);
  };

  // ---- things carried on the back, straps, long garments, prints
  function bagParts(pose, kind, AG) {
    const k = AG ? AG.bag : 1, side = pose.stance === 'side', hold = kind === 'holdall';
    const pr = hold ? { k: 'holdall', at: side ? [-70, -20] : [-96, -24], s: 1.15, torso: false }
      : { k: 'schoolbag', at: side ? [-66 - 34 * k, -146] : [0, -150 + 12 * (k - 1)], s: (side ? 1.0 : 1.08) * k, sx: side ? 0.66 : 1, torso: true };
    return { back: (pose.back || []).concat([pr]), straps: { c: hold ? C.holdallSh : C.bagStrap, side, diag: hold } };
  }
  function drawBackProp(F, pr, lean, T) {   // pr.at in torso space (pr.torso) or pelvis space; pr.torsoAt: a torso point, the prop upright-ish (pr.a) in pelvis space
    const g = F.g, fn = PROPS[pr.k]; if (!fn) return;
    g.save();
    if (pr.torsoAt) { const q = T(pr.torsoAt), off = pr.off || [0, 0]; g.translate(q[0] + off[0], q[1] + off[1]); }
    else { if (pr.torso) g.rotate(lean); g.translate(pr.at[0], pr.at[1]); }
    if (pr.sx) g.scale(pr.sx, 1);
    fn(g, 0, 0, Object.assign({}, pr, { s: pr.s || 1, lw: F.lw * 0.9 * (pr.s || 1), tint: F.tint }));
    g.restore();
  }
  function drawStraps(F, t, st, stance, LK) {   // torso detail space
    const g = F.g, w = 15 * (LK || 1), col = F.c(st.c || C.bagStrap);
    if (st.diag) { tube(g, quadPts([52, -250], [10, -140], [-70, -14], 8), w, col, F.ld); return; }
    if (st.side) { tube(g, quadPts([4, -266], [22, -200], [30, -116], 8), w, col, F.ld); return; }
    [-1, 1].forEach(s => tube(g, quadPts([s * 44, -264], [s * 56, -200], [s * 66, -110], 8), w, col, F.ld));
  }
  function motif(g, col, x0, y0, w, h, kind, step) {   // a sparse print (dots, rings, or the two alternating)
    step = step || 30; g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 2.4;
    for (let j = 0, y = y0; y < y0 + h; y += step * 0.86, j++) for (let i = 0, x = x0 + (j % 2) * step / 2; x < x0 + w; x += step, i++) {
      const k = kind === 'mix' ? ((i + j) % 2 ? 'ring' : 'dot') : kind;
      if (k === 'ring') g.stroke(circ(x, y, 5.2)); else if (k === 'diamond') g.fill(P([[x, y - 6], [x + 5, y], [x, y + 6], [x - 5, y]])); else g.fill(circ(x, y, 3.6));
    }
  }
  function sitHang(F, legs, stance, col, sh, motifC, len) {   // a long skirt or robe falling from the knee toward the floor when seated
    const g = F.g, p = new Path2D();
    if (stance === 'side') { const K = legs.L.K, A = legs.L.A, y1 = Math.min(K[1] + len, A[1] - 2); p.moveTo(K[0] - 44, K[1] + 14); p.lineTo(K[0] + 24, K[1] + 6); p.quadraticCurveTo(K[0] + 34, (K[1] + y1) / 2, K[0] + 38, y1); p.quadraticCurveTo(K[0] - 6, y1 + 6, K[0] - 48, y1); p.closePath(); }
    else { p.moveTo(-82, 56); p.lineTo(82, 56); p.lineTo(88, 56 + len); p.quadraticCurveTo(0, 64 + len, -88, 56 + len); p.closePath(); }
    fs(g, p, col, F.lw);
    if (motifC) { g.save(); g.clip(p); motif(g, motifC, -200, 0, 500, 400, 'dot'); g.restore(); strokeP(g, p, F.lw); }
  }
  function drawRobe(F, t, legs, pose, stance, light, torsoXf, TX) {
    const g = F.g, c = F.c, L = t.long, hw = t.hw;
    if (pose.sit) {
      const K = pose.skirtK ? lerp2(legs.L.K, legs.L.A, pose.skirtK * 0.7) : (pose.sit === 'front' ? legs.R : legs.L).K, sk = new Path2D();
      if (pose.sit === 'front') { sk.moveTo(-hw, -20); sk.lineTo(hw, -20); sk.lineTo(hw + 10, 60); sk.quadraticCurveTo(0, 70, -hw - 10, 60); sk.closePath(); }
      else { sk.moveTo(-hw * 0.8, -20); sk.lineTo(hw * 0.7, -20); sk.quadraticCurveTo(K[0] * 0.6, K[1] - 40, K[0] + 14, K[1] - 32); sk.quadraticCurveTo(K[0] + 28, K[1], K[0] + 18, K[1] + 34); sk.quadraticCurveTo(K[0] * 0.5, K[1] + 46, -40, 44); sk.quadraticCurveTo(-hw * 0.9, 24, -hw * 0.8, -20); sk.closePath(); }
      fs(g, sk, c(t.c), F.lw);
      if (L > 150 && !pose.skirtK) sitHang(F, legs, pose.sit === 'front' ? 'front' : 'side', c(t.c), c(t.sh), null, Math.min(L - 120, 150));
      return;
    }
    const ax = legs.L.A[0], bx = legs.R.A[0], mid = (ax + bx) * 0.25 / TX.k, half = Math.max(hw + 6, Math.abs(ax - bx) / 2 / TX.k + 44);
    g.save(); torsoXf();
    const top = t.hem - 30, path = sd => { const p = new Path2D(); p.moveTo(-hw, top); p.lineTo(-hw, t.hem - 4); p.quadraticCurveTo(-hw - 3, L * 0.45, mid - half, L); p.quadraticCurveTo(mid, L + 10, mid + half, L); p.quadraticCurveTo(hw + 3, L * 0.45, hw, t.hem - 4); p.lineTo(hw, top); if (sd) p.closePath(); return p; };
    const fill = path(true); g.fillStyle = c(t.c); g.fill(fill);
    g.save(); g.clip(fill);
    const sx = light > 0 ? -1 : 1; g.fillStyle = c(t.sh); g.fill(P([[sx * (hw + 30), top], [sx * (hw - 18), top], [mid + sx * (half - 22), L + 20], [mid + sx * (half + 40), L + 20]]));
    if (t.k === 'labcoat') {
      polyline(g, [[0, top], [mid * 0.9, L + 8]], F.lw * 0.8);
      if (!F.back) [-1, 1].forEach(s => { const px = s * hw * 0.52 + mid * 0.4, py = L * 0.3; fs(g, P([[px - 22, py], [px + 22, py], [px + 21, py + 36], [px - 21, py + 36]]), c(t.c), F.ld); });
    } else if (t.k === 'kaftan') {
      [-1, 1].forEach(s => polyline(g, [[mid + s * (half - 6), L - 2], [mid + s * (half - 10), L - 58]], F.ld));
      if (t.thread) tube(g, [[mid - half - 10, L - 12], [mid + half + 10, L - 12]], 4, c(t.thread), 0);
    } else if (t.k === 'agbada') {
      [[-60, 20, -86], [0, 30, 0], [60, 20, 86]].forEach(([x0, y0, x1]) => polyline(g, quadPts([x0, y0], [x0 + (x1 - x0) * 0.4, L * 0.55], [mid + x1, L - 8], 6), F.ld * 0.85));
      if (t.thread) tube(g, [[mid - half - 12, L - 16], [mid + half + 12, L - 16]], 6, c(t.thread), 0);
      if (t.motif) motif(g, c(t.motif), -half - 20 + mid, top + 20, 2 * half + 40, L - top - 40, 'ring', 46);
    } else if (t.k === 'bubu') {
      [[-40, 30, -56], [40, 30, 56]].forEach(([x0, y0, x1]) => polyline(g, quadPts([x0, y0], [x0 + (x1 - x0) * 0.4, L * 0.55], [mid + x1, L - 8], 6), F.ld * 0.85));
      if (t.trim) tube(g, [[mid - half - 12, L - 14], [mid + half + 12, L - 14]], 9, c(t.trim), 0);
      if (t.motif) motif(g, c(t.motif), -half - 20 + mid, top + 20, 2 * half + 40, L - top - 40, 'dot', 40);
    } else if (t.k === 'gown') {
      [[-34, 40, -44], [8, 48, 10], [48, 40, 60]].forEach(([x0, y0, x1]) => polyline(g, quadPts([x0, y0], [x0 + (x1 - x0) * 0.4, L * 0.55], [mid + x1, L - 6], 6), F.ld * 0.85));
      if (!F.back) [-1, 1].forEach(s => fs(g, P([[s * 16, top], [s * 40, top], [s * 40 + mid * 0.3, L * 0.5], [s * 28 + mid * 0.3, L * 0.5 + 12], [s * 16 + mid * 0.3, L * 0.5]]), c(t.stole), F.ld));
    }
    g.restore();
    strokeP(g, path(false), F.lw);
    g.restore();
  }

  // ---- hair, headwraps, hats, facial hair, jewellery (head space, R = 100)
  const HAIR2 = {};
  function hairCap(g, F, hr, outer, line, part) {
    const p = spl(outer.concat(line), true, 0.9);
    fs(g, p, F.c(hr.c), F.lw);
    g.save(); g.clip(p);
    if (hr.temples) { g.fillStyle = F.c(hr.temples); [-1, 1].forEach(s => g.fill(P([[s * 120, -60], [s * 84, -50], [s * 80, 10], [s * 120, 10]]))); }
    if (hr.hi) { g.strokeStyle = F.c(hr.hi); g.lineWidth = F.ld * 0.9; [[[-50, -88], [-22, -98], [6, -98]], [[34, -90], [58, -80]]].forEach(q => g.stroke(spl(q, false))); }
    g.restore(); strokeP(g, p, F.lw);
    if (part) polyline(g, quadPts([-34, -62], [-40, -84], [-46, -104], 5), F.ld);
    return p;
  }
  HAIR2.short = function (g, hr, F, back) {   // close-cropped (low: a lower cut; top 'high': a high-top)
    if (back) return;
    const outer = hr.top === 'high'
      ? [[-100, 4, 1], [-104, -40], [-102, -92], [-92, -128], [-56, -140], [0, -143], [56, -140], [92, -128], [102, -92], [104, -40], [100, 4, 1]]
      : [[-100, 4, 1], [-104, -40], [-92, -82], [-56, -106], [0, -114], [56, -106], [92, -82], [104, -40], [100, 4, 1]];
    const line = hr.low ? [[94, 2, 1], [92, -36], [82, -64], [50, -76], [0, -80], [-50, -76], [-82, -64], [-92, -36], [-94, 2, 1]]
      : [[93, 2, 1], [91, -30], [82, -54], [52, -62], [0, -66], [-52, -62], [-82, -54], [-91, -30], [-93, 2, 1]];
    hairCap(g, F, hr, outer, line, hr.part);
    if (hr.top === 'high') { g.save(); g.strokeStyle = F.c(hr.hi || hr.c); g.lineWidth = F.ld * 0.85; [[-62, -122], [-22, -130], [20, -130], [60, -122]].forEach(([x, y]) => { const q = new Path2D(); q.arc(x, y + 8, 9, PI * 1.1, PI * 1.9); g.stroke(q); }); g.restore(); }
  };
  HAIR2.side = function (g, hr, F, back) {   // bald on top, short at the sides
    if (back) return;
    [-1, 1].forEach(s => { const p = spl([[s * 100, 8, 1], [s * 105, -26], [s * 100, -54], [s * 90, -68], [s * 86, -50], [s * 90, -26], [s * 92, 8, 1]], true, 0.9); fs(g, p, F.c(hr.c), F.lw); });
  };
  function puff(g, F, cx, cy, r, col, hi, seed) {   // a scalloped round puff of hair
    const q = rng(seed), cs = [[cx, cy, r * 0.82]];
    for (let i = 0; i < 11; i++) { const a = TAU * i / 11; cs.push([cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78, r * (0.3 + q() * 0.06)]); }
    g.strokeStyle = INK; g.lineWidth = F.lw * 2; cs.forEach(k => g.stroke(circ(k[0], k[1], k[2])));
    g.fillStyle = col; cs.forEach(k => g.fill(circ(k[0], k[1], k[2])));
    g.strokeStyle = hi; g.lineWidth = F.ld * 0.9; [0.6, 2.2, 3.9].forEach(a => { const p = new Path2D(); p.arc(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35, r * 0.3, a - 0.9, a + 0.6); g.stroke(p); });
  }
  HAIR2.puffs = function (g, hr, F, back) {   // two puffs with bobbles
    if (back) { [-1, 1].forEach(s => puff(g, F, s * 82, -84, 42, F.c(hr.c), F.c(hr.hi || hr.c), 'puff' + s)); return; }
    hairCap(g, F, hr, [[-100, 2, 1], [-104, -40], [-92, -82], [-56, -106], [0, -114], [56, -106], [92, -82], [104, -40], [100, 2, 1]],
      [[93, 0, 1], [90, -32], [80, -56], [50, -64], [0, -66], [-50, -64], [-80, -56], [-90, -32], [-93, 0, 1]]);
    polyline(g, [[0, -66], [0, -112]], F.ld);
    [-1, 1].forEach(s => { fs(g, circ(s * 66, -74, 11), F.c(hr.ties || C.paintYellow), F.lw * 0.8); fs(g, circ(s * 80, -66, 9), F.c(hr.ties || C.paintYellow), F.lw * 0.8); });
  };
  HAIR2.braids = function (g, hr, F, back) {   // box braids: 'down' (falling over the shoulders) or 'bun'
    const col = F.c(hr.c), hi = F.c(hr.hi || hr.c);
    if (back) {
      if (hr.style === 'bun') { const b = circ(0, -120, 38); fs(g, b, col, F.lw); g.save(); g.strokeStyle = hi; g.lineWidth = F.ld * 0.9; [16, 27].forEach(r => { const p = new Path2D(); p.arc(0, -120, r, 0.4, 5.6); g.stroke(p); }); g.restore(); return; }
      const strands = []; [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) strands.push(quadPts([s * (66 + i * 10), -20], [s * (96 + i * 8), 70], [s * (80 + i * 13), 196 - i * 8], 10)); });
      g.strokeStyle = INK; g.lineWidth = 15 + F.lw * 2; strands.forEach(p => g.stroke(P(p, false)));
      g.strokeStyle = col; g.lineWidth = 15; strands.forEach(p => g.stroke(P(p, false)));
      g.strokeStyle = hi; g.lineWidth = F.ld * 0.7; strands.forEach(p => { for (let k = 4; k < p.length - 1; k += 1) { const a = p[k], b = p[k + 1], d = [(b[0] - a[0]), (b[1] - a[1])], l = Math.hypot(d[0], d[1]) || 1; g.stroke(P([[a[0] - d[1] / l * 5, a[1] + d[0] / l * 5 - 4], [a[0] + d[1] / l * 5, a[1] - d[0] / l * 5 + 4]], false)); } });
      return;
    }
    hairCap(g, F, hr, [[-100, 4, 1], [-104, -40], [-92, -84], [-56, -108], [0, -116], [56, -108], [92, -84], [104, -40], [100, 4, 1]],
      [[93, 2, 1], [90, -30], [80, -54], [50, -62], [10, -66], [-50, -62], [-80, -54], [-90, -30], [-93, 2, 1]]);
    g.save(); g.strokeStyle = hi; g.lineWidth = F.ld * 0.85; [[-70, -56], [-36, -63], [0, -66], [36, -63], [70, -56]].forEach(([x, y]) => g.stroke(spl([[x, y], [x * 0.7, (y - 108) / 2], [x * 0.25, -110]], false))); g.restore();
  };
  HAIR2.headwrap = function (g, hr, F, back) {   // Mum's everyday headwrap: a dome over the head, a knot at the front
    if (back) return;
    const p = spl([[-103, -16, 1], [-113, -72], [-98, -130], [-58, -166], [0, -178], [58, -166], [98, -130], [113, -72], [103, -16, 1], [64, -52], [0, -61], [-64, -52]], true, 0.9);
    fs(g, p, F.c(hr.c), 0);
    g.save(); g.clip(p);
    g.fillStyle = F.c(hr.sh); g.fill(spl([[60, -170], [118, -110], [118, 0], [90, -20], [88, -90]], true));
    if (hr.motif) motif(g, F.c(hr.motif), -120, -180, 240, 170, 'dot', 34);
    g.restore(); strokeP(g, p, F.lw);
    [[[-100, -40], [-46, -112], [34, -152]], [[-84, -30], [-6, -90], [88, -120]], [[-34, -56], [40, -82], [104, -76]]].forEach(q => strokeP(g, spl(q, false), F.ld));
    const kn = hr.knot === 'small' ? [ell(22, -162, 19, 11, -0.55), ell(52, -162, 18, 10, 0.5)] : [ell(14, -160, 27, 15, -0.55), ell(58, -160, 25, 14, 0.5)];
    kn.forEach(k => { fs(g, k, F.c(hr.c), F.lw * 0.9); g.save(); g.clip(k); if (hr.motif) motif(g, F.c(hr.motif), -20, -190, 120, 60, 'dot', 26); g.restore(); strokeP(g, k, F.lw * 0.9); });
    fs(g, ell(36, -150, 13, 11), F.c(hr.sh), F.lw * 0.9);
  };
  HAIR2.gele = function (g, hr, F, back) {   // the auntie's big occasion headwrap: a pleated fan above a wrapped band
    if (back) {
      const cx = 14, cy = -92, rx = 186, ry = 176, n = 10, a0 = -PI * 0.93, a1 = -PI * 0.07;
      const pt = (a, k) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
      const outline = new Path2D(); outline.moveTo(cx, cy);
      for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); if (!i) outline.lineTo(...pt(a, 1)); else { const am = lerp(a0, a1, (i - 0.5) / n); const cp = pt(am, 1.07); outline.quadraticCurveTo(cp[0], cp[1], ...pt(a, 1)); } }
      outline.closePath();
      g.lineWidth = F.lw * 2; g.strokeStyle = INK; g.stroke(outline);
      for (let i = 0; i < n; i++) {
        const aa = lerp(a0, a1, i / n), ab = lerp(a0, a1, (i + 1) / n), am = (aa + ab) / 2, w = new Path2D();
        w.moveTo(cx, cy); w.lineTo(...pt(aa, 1)); const cp = pt(am, 1.07); w.quadraticCurveTo(cp[0], cp[1], ...pt(ab, 1)); w.closePath();
        g.fillStyle = F.c(i % 2 ? hr.c : (hr.hi || hr.c)); g.fill(w);
        g.save(); g.clip(w); g.fillStyle = F.c(hr.sh); g.fill(P([[cx, cy], pt(aa + (ab - aa) * 0.62, 1.2), pt(ab, 1.2)])); g.restore();
        if (i) polyline(g, [lerp2([cx, cy], pt(aa, 1), 0.3), pt(aa, 0.995)], F.ld);
      }
      if (hr.motif) { g.save(); g.clip(outline); g.fillStyle = F.c(hr.motif); for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, (i + 0.5) / n); g.fill(circ(...pt(a, 0.86), 4.5)); } g.restore(); }
      return;
    }
    const p = spl([[-104, -16, 1], [-114, -68], [-100, -114], [-54, -138], [0, -144], [56, -138], [100, -114], [114, -68], [104, -16, 1], [64, -52], [0, -61], [-64, -52]], true, 0.9);
    fs(g, p, F.c(hr.c), 0);
    g.save(); g.clip(p); g.fillStyle = F.c(hr.sh); g.fill(spl([[64, -140], [120, -90], [118, 0], [92, -24], [90, -90]], true));
    if (hr.motif) motif(g, F.c(hr.motif), -120, -150, 240, 140, 'dot', 30);
    g.restore(); strokeP(g, p, F.lw);
    [[[-102, -40], [-30, -96], [60, -128]], [[-70, -40], [10, -80], [104, -96]]].forEach(q => strokeP(g, spl(q, false), F.ld));
    fs(g, spl([[-8, -136], [22, -152], [52, -138], [40, -112], [8, -112]], true), F.c(hr.hi || hr.c), F.lw * 0.85);
  };
  HAIR2.curl = function (g, hr, F, back) {   // a baby's single curl
    if (back) return;
    const p = new Path2D(); p.moveTo(-4, -97); p.bezierCurveTo(-24, -132, 28, -146, 22, -116); p.bezierCurveTo(18, -100, -2, -106, 6, -120);
    strokeP(g, p, F.lw * 1.9, INK); strokeP(g, p, F.lw * 0.9, F.c(hr.c));
  };
  function hat(g, ch, F) {
    const h = ch.hat, c = F.c, lw = F.lw, ld = F.ld;
    if (h.k === 'fila') {   // the soft cap, its crown folded over to one side
      const p = spl([[-100, -38, 1], [-101, -86], [-90, -128], [-50, -152], [10, -158], [72, -150], [118, -132], [128, -108, 1], [104, -98], [101, -70], [100, -38, 1], [50, -56], [0, -60], [-50, -56]], true, 0.9);
      fs(g, p, c(h.c), 0);
      g.save(); g.clip(p); g.fillStyle = c(h.sh); g.fill(spl([[30, -160], [130, -140], [130, -96], [96, -90], [70, -130]], true));
      if (h.band) { g.fillStyle = c(h.band); g.fill(spl([[-104, -34, 1], [-104, -50], [0, -72], [104, -50], [104, -34, 1], [0, -56]], true)); polyline(g, quadPts([-104, -50], [0, -94], [104, -50], 10), ld); }
      g.restore(); strokeP(g, p, lw);
      strokeP(g, spl([[18, -156], [70, -128], [104, -98]], false), ld);
    } else if (h.k === 'kufi') {   // a round brimless cap, flat-topped, an embroidered band
      const p = spl([[-100, -36, 1], [-101, -96, 1], [-60, -112], [0, -116], [60, -112], [101, -96, 1], [100, -36, 1], [50, -54], [0, -58], [-50, -54]], true, 0.9);
      fs(g, p, c(h.c), 0); g.save(); g.clip(p); g.fillStyle = c(h.sh); g.fill(P([[60, -130], [120, -130], [120, 0], [70, 0]]));
      if (h.band) { g.fillStyle = c(h.band); for (let i = -4; i <= 4; i++) g.fill(P([[i * 22, -66 - Math.abs(i) * 2], [i * 22 + 8, -76 - Math.abs(i) * 2], [i * 22, -86 - Math.abs(i) * 2], [i * 22 - 8, -76 - Math.abs(i) * 2]])); }
      g.restore(); strokeP(g, p, lw); polyline(g, quadPts([-100, -96], [0, -88], [100, -96], 10), ld);
    } else if (h.k === 'mortar') {   // the graduation cap: skull cap, flat board, tassel
      fs(g, spl([[-99, -28, 1], [-99, -70], [-72, -100], [0, -110], [72, -100], [99, -70], [99, -28, 1], [0, -48]], true, 0.9), c(h.c), lw);
      fs(g, P([[-150, -104], [0, -68], [150, -104], [150, -95], [0, -58], [-150, -95]]), c(h.sh), lw);
      fs(g, P([[-150, -104], [0, -140], [150, -104], [0, -68]]), c(h.c), lw);
      fs(g, circ(0, -104, 7), c(h.c), ld);
      tube(g, [[0, -104], [96, -92], [112, -84]], 4.5, c(h.tassel || C.gold), ld * 0.6); tube(g, [[112, -84], [114, -30]], 4.5, c(h.tassel || C.gold), ld * 0.6);
      fs(g, P([[109, -34], [119, -34], [124, -2], [104, -2]]), c(h.tassel || C.gold), ld * 0.8);
    }
  }
  function beardJaw(g, ch, F, G) {   // a short full beard below the mouth, round the jaw
    const mx = G.mouthX, p = spl([[97, 10, 1], [98, 40], [84, 78], [48, 104], [mx, 114], [-48, 104], [-84, 78], [-98, 40], [-97, 10, 1], [-88, 12, 1], [-82, 44], [-56, 74], [mx, 84], [56, 74], [82, 44], [88, 12, 1]], true, 0.9);
    fs(g, p, F.c(ch.beard), F.lw);
  }
  function moustache(g, col, F, G, small) {
    const mx = G.mouthX, y = G.eyeY + 0.37 * 100 - (small ? 2 : 0), w = (small ? 22 : 27) * G.mouthK, p = new Path2D();
    p.moveTo(mx - 3, y - 6); p.quadraticCurveTo(mx - w * 0.7, y - 9, mx - w, y + 7); p.quadraticCurveTo(mx - w * 0.5, y + 4, mx, y + 2); p.quadraticCurveTo(mx + w * 0.5, y + 4, mx + w, y + 7); p.quadraticCurveTo(mx + w * 0.7, y - 9, mx + 3, y - 6); p.closePath();
    fs(g, p, F.c(col), F.lw * 0.75);
  }
  function earrings(g, col, F) { [-1, 1].forEach(s => { fs(g, circ(s * 99, 30, 6.5), F.c(col), F.lw * 0.6); fs(g, circ(s * 100, 45, 5.5), F.c(col), F.lw * 0.6); }); }

  // ---- second pass (Engine requests): two more aunties, the grown brother, the young parents, the headset
  Object.assign(C, {
    fbSkinAunt2: '#B5845C', fbSkinAunt3: '#C29470',
    auntie2: '#2E8A66', auntie2Sh: '#257256', auntie2Hi: '#43A57E', auntie3: '#7A52A6', auntie3Sh: '#664390', auntie3Hi: '#9673BF',
    blush: '#E2876F', catFrame: '#8E3B4A', headset: '#3D3F48', headsetHi: '#5A5D68', headsetCup: '#4E515C',
  });
  Object.assign(CAST, {
    // tall and slim: the long flowing dress, the swept-wing headwrap, lashes and a beauty spot
    fb_auntie2: { skin: C.fbSkinAunt2, top: { k: 'bubu', c: C.auntie2, sh: C.auntie2Sh, trim: C.gold, motif: C.gold }, bottom: { k: 'trousers', c: C.auntie2, sh: C.auntie2Sh },
      shoes: { k: 'flat', c: '#7A4E2E' }, hair: { k: 'gele2', c: C.auntie2, sh: C.auntie2Sh, hi: C.auntie2Hi, motif: C.gold }, earrings: C.gold, lashes: 1, mole: 1,
      browAdj: { lift: 0.04, arch: 0.12, thick: 0.8 }, brow: '#2A1E18', h: 1.03, wk: 0.94 },
    // short and round: blouse, wrapper and a sash over the shoulder, the wide bow headwrap, cat-eye glasses, round cheeks
    fb_auntie3: { skin: C.fbSkinAunt3, top: { k: 'buba', c: C.auntie3, sh: C.auntie3Sh, trim: C.gold, hw: 100, sash: C.auntie3Hi, sashMotif: C.gold }, bottom: { k: 'skirt', c: C.auntie3, sh: C.auntie3Sh, len: 262, flare: 90, wrap: 1, motif: C.gold },
      shoes: { k: 'flat', c: C.goldSh }, hair: { k: 'gele3', c: C.auntie3, sh: C.auntie3Sh, hi: C.auntie3Hi, motif: C.gold }, earrings: C.gold, glasses: 'cat', glassesC: C.catFrame, blush: C.blush,
      browAdj: { lift: -0.01, arch: -0.04, thick: 1.3 }, brow: '#2A1E18', h: 0.9, wk: 1.24 },
  });
  CAST.fb_brother.ages.grown = { kind: 'adult', h: 0.99, wk: 1.02, top: { k: 'buttonshirt', c: C.broTee, sh: C.broTeeSh }, bottom: { k: 'trousers', c: '#3C4F7A', sh: '#33436A' },
    shoes: { k: 'trainer', c: '#E5534B', sole: '#FFFFFF', toe: '#FFFFFF', laces: '#FFFFFF' }, hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi } };
  CAST.fb_brother.ages.adult = CAST.fb_brother.ages.grown;
  // the parents as they were when the hero was born: a plain headwrap, no grey, a lighter moustache, slimmer; opts.young or '.young'
  CAST.fb_mum.young = { hair: { k: 'headwrap', c: C.mumWrap, sh: C.mumWrapSh, knot: 'small' }, wk: 1.0 };
  CAST.fb_dad.young = { hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi }, moustacheSmall: 1, wk: 1.0 };
  function faceAdjust(E, ch) {
    const o = Object.assign({}, E), a = ch.browAdj;
    if (a) ['brows', 'browL', 'browR'].forEach(k => { if (o[k]) o[k] = Object.assign({}, o[k], { lift: (o[k].lift || 0) + (a.lift || 0), arch: (o[k].arch || 0) + (a.arch || 0), thick: (o[k].thick || 1) * (a.thick || 1) }); });
    if (ch.young && o.eyes && !o.eyes.k) o.eyes = Object.assign({}, o.eyes, { r: (o.eyes.r || 1) * 1.06 });   // a touch rounder, younger
    return o;
  }
  function blush(g, ch, F, G) { g.fillStyle = F.c(mix(ch.skin, ch.blush, 0.38)); [-1, 1].forEach(s => g.fill(ell(G.fx + s * (G.ES + 16), G.eyeY + 26, 15 * G.kx(s), 9))); }
  function lashes(g, F, G, E, blink) {   // two small flicks at the outer corner of each eye
    [-1, 1].forEach(s => { const e = Object.assign({}, E.eyes, s < 0 ? E.eyeL : E.eyeR); if (e.k === 'squeeze') return;
      const er = 20 * (e.r || 1), ew = er * G.kx(s), ex = G.ex(s), shut = e.k || (blink || 0) >= 0.92, y0 = G.eyeY + (shut ? (e.k === 'happy' ? er * 0.2 : er * 0.1) : -er * 0.55), x0 = ex + s * ew * (shut ? 0.95 : 0.78);
      [[0.9, 9], [0.45, 8]].forEach(([a, l]) => polyline(g, [[x0, y0], [x0 + s * Math.cos(a) * l, y0 - Math.sin(a) * l]], F.lw * 0.7)); });
  }
  function catGlasses(g, F, G, col) {   // frames with upswept outer corners
    const y = G.eyeY, lw = F.lw * 0.85, fc = F.c(col || INK);
    [-1, 1].forEach(s => { const ex = G.ex(s), k = G.kx(s), p = spl([[ex - s * 23 * k, y - 13], [ex + s * 6 * k, y - 17], [ex + s * 32 * k, y - 24, 1], [ex + s * 26 * k, y + 8], [ex + s * 4 * k, y + 19], [ex - s * 20 * k, y + 12]], true);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(p); strokeP(g, p, lw * 2.6); strokeP(g, p, lw * 1.1, fc);
      if (s * (s * 97 - (ex + s * 30 * k)) > 2) polyline(g, [[ex + s * 30 * k, y - 18], [s * 97, y - 12]], lw * 0.8); });
    polyline(g, quadPts([G.ex(-1) + 23 * G.kx(-1), y - 8], [G.fx, y - 15], [G.ex(1) - 23 * G.kx(1), y - 8], 6), lw * 0.9);
  }
  function headset(g, F, G) {   // head space: band over the top, ear cups, the mic boom to the mouth
    const c = F.c, band = quadPts([-106, -8], [0, -158], [106, -8], 16);
    strokeP(g, P(band, false), 13 + F.lw * 2); strokeP(g, P(band, false), 13, c(C.headset)); strokeP(g, P(quadPts([-80, -60], [0, -126], [80, -60], 10), false), 3, c(C.headsetHi));
    const side = G.t > 0.15 ? -1 : 1;   // the boom on the side away from a turn
    [-1, 1].forEach(s => { fs(g, rrect(s * 104 - 15, -16, 30, 50, 12), c(C.headsetCup), F.lw); fs(g, rrect(s * 104 - 8, -8, 16, 34, 7), c(C.headsetHi), F.lw * 0.6); });
    const mx = G.mouthX + side * 26, my = G.eyeY + 0.47 * 100, boom = quadPts([side * 98, 22], [side * 80, my + 18], [mx, my + 4], 10);
    strokeP(g, P(boom, false), 5 + F.lw * 2); strokeP(g, P(boom, false), 5, c(C.headset));
    fs(g, rrect(mx - 9, my - 3, 18, 13, 6), c(C.headsetCup), F.lw * 0.7);
  }
  Object.assign(HOLD, { headset: p => ({ headset: true }) });   // worn on the head; the arms are left to the pose
  HAIR2.gele2 = function (g, hr, F, back) {   // a tall swept wing rising off one side, a smaller wing behind the other
    if (back) {
      const wingL = spl([[-30, -130], [-96, -176], [-148, -176], [-160, -146], [-128, -128], [-80, -118]], true);
      const wingR = spl([[-14, -148], [4, -224], [52, -276], [118, -298], [168, -286], [180, -258], [150, -236], [104, -214], [72, -186], [58, -146]], true);
      [wingL, wingR].forEach(w => { fs(g, w, F.c(hr.c), 0); g.save(); g.clip(w); g.fillStyle = F.c(hr.sh); g.fill(spl([[40, -200], [120, -300], [200, -260], [180, -190], [90, -210]], true)); g.fillStyle = F.c(hr.hi || hr.c); g.fill(spl([[0, -180], [40, -250], [80, -270], [60, -220]], true)); if (hr.motif) motif(g, F.c(hr.motif), -170, -300, 370, 200, 'dot', 32); g.restore(); strokeP(g, w, F.lw); });
      [[[10, -164], [44, -236], [116, -280]], [[30, -160], [76, -228], [156, -262]], [[44, -154], [96, -206], [150, -240]], [[-40, -138], [-100, -160], [-140, -158]]].forEach(q => strokeP(g, spl(q, false), F.ld));
      return;
    }
    const p = spl([[-104, -16, 1], [-114, -70], [-100, -124], [-56, -152], [0, -158], [56, -152], [100, -124], [114, -70], [104, -16, 1], [64, -52], [0, -61], [-64, -52]], true, 0.9);
    fs(g, p, F.c(hr.c), 0); g.save(); g.clip(p); g.fillStyle = F.c(hr.sh); g.fill(spl([[64, -150], [120, -96], [118, 0], [92, -24], [90, -96]], true)); if (hr.motif) motif(g, F.c(hr.motif), -120, -160, 240, 150, 'dot', 32); g.restore(); strokeP(g, p, F.lw);
    [[[-104, -40], [-40, -104], [56, -140]], [[-60, -54], [20, -92], [108, -100]]].forEach(q => strokeP(g, spl(q, false), F.ld));
  };
  HAIR2.gele3 = function (g, hr, F, back) {   // wide and low: two big pleated lobes out to the sides, a knot at the front
    if (back) {
      [-1, 1].forEach(s => { const cx = s * 124, cy = -132, lobe = spl([[s * 20, -110], [s * 60, -176], [s * 140, -196], [s * 206, -160], [s * 212, -118], [s * 170, -86], [s * 90, -86]], true);
        fs(g, lobe, F.c(hr.c), 0); g.save(); g.clip(lobe); g.fillStyle = F.c(hr.sh); g.fill(spl([[s * 40, -96], [s * 210, -110], [s * 220, -60], [s * 60, -70]], true)); if (hr.motif) motif(g, F.c(hr.motif), s > 0 ? 20 : -230, -210, 210, 140, 'dot', 30); g.restore(); strokeP(g, lobe, F.lw);
        [0.18, 0.5, 0.82].forEach(t => { const tip = [lerp(s * 140, s * 210, t), lerp(-194, -96, t)]; polyline(g, quadPts([s * 30, -116], [lerp(s * 70, s * 130, t), lerp(-160, -110, t)], tip, 6), F.ld); });
        void cx; void cy; });
      return;
    }
    const p = spl([[-104, -16, 1], [-114, -66], [-100, -110], [-56, -132], [0, -138], [56, -132], [100, -110], [114, -66], [104, -16, 1], [64, -52], [0, -61], [-64, -52]], true, 0.9);
    fs(g, p, F.c(hr.c), 0); g.save(); g.clip(p); g.fillStyle = F.c(hr.sh); g.fill(spl([[64, -136], [120, -90], [118, 0], [92, -24], [90, -90]], true)); if (hr.motif) motif(g, F.c(hr.motif), -120, -150, 240, 140, 'dot', 30); g.restore(); strokeP(g, p, F.lw);
    strokeP(g, spl([[-100, -44], [-20, -98], [80, -116]], false), F.ld);
    fs(g, spl([[-26, -142], [0, -158], [26, -142], [20, -112], [-20, -112]], true), F.c(hr.hi || hr.c), F.lw * 0.85); polyline(g, [[0, -154], [0, -116]], F.ld * 0.8);
  };

  // ---- third pass (review of preview 1): the cousins redesigned, the crayon and the scribble, the empty wallet
  Object.assign(C, {
    c1Agbada: '#EFE3C8', c1AgbadaSh: '#DBCBA6', c1Thread: '#8A5A3C', c1Kufi: '#7A4A32', c1KufiSh: '#633B27',
    c2Print: '#A3C53F', c2PrintSh: '#8AAA32', c2Ink: '#3B3F8C', wallet: '#5B3A27', walletSh: '#472D1E', walletIn: '#6E4730', walletInSh: '#5E3C28', walletStitch: '#D8B183', walletLining: '#7E2C2C', walletLiningHi: '#9A3A38', moth: '#CBBBA0',
  });
  Object.assign(TOPS, {
    agbada: { sw: 94, hw: 114, hem: 16, arm: 70, cuff: 0, sleeve: 'long', long: 212, bell: 1 },     // the wide flowing robe, deep sleeves
    peplum: { sw: 72, hw: 74, hem: 4, arm: 26, sleeveW: 50, sleeve: 'short' },                      // a fitted party top flaring at the waist
  });
  // the cousins, grown and in party clothes: a stocky man in a cream agbada and a kufi, a woman in a lime print peplum and a twisted headwrap
  Object.assign(CAST, {
    fb_cousin1: { skin: C.fbSkinC1, top: { k: 'agbada', c: C.c1Agbada, sh: C.c1AgbadaSh, thread: C.c1Thread, motif: C.c1Thread }, bottom: { k: 'trousers', c: C.c1Agbada, sh: C.c1AgbadaSh, w: 54 },
      shoes: { k: 'dress', c: '#5A3A28', sole: '#3A251A' }, hair: { k: 'short', c: C.fbBlack, hi: C.fbBlackHi }, hat: { k: 'kufi', c: C.c1Kufi, sh: C.c1KufiSh, band: C.gold },
      goatee: C.fbBlack, browAdj: { lift: -0.02, arch: -0.06, thick: 1.35 }, brow: INK, h: 0.98, wk: 1.24 },
    fb_cousin2: { skin: C.fbSkinC2, top: { k: 'peplum', c: C.c2Print, sh: C.c2PrintSh, motif: C.c2Ink }, bottom: { k: 'skirt', c: C.c2Print, sh: C.c2PrintSh, len: 262, mermaid: 1, motif: C.c2Ink },
      shoes: { k: 'flat', c: C.c2Ink }, hair: { k: 'twist', c: C.c2Print, sh: C.c2PrintSh, band: C.c2Ink }, hoops: C.gold, lashes: 1, browAdj: { arch: 0.08, thick: 0.85 }, brow: '#2A1E18', h: 0.97, wk: 0.96 },
  });
  HAIR2.twist = function (g, hr, F, back) {   // a tall twisted headwrap: a high dome wound with bands of a second colour
    if (back) return;
    const p = spl([[-103, -16, 1], [-112, -80], [-104, -150], [-70, -200], [0, -214], [70, -200], [104, -150], [112, -80], [103, -16, 1], [64, -52], [0, -61], [-64, -52]], true, 0.9);
    fs(g, p, F.c(hr.c), 0);
    g.save(); g.clip(p);
    g.fillStyle = F.c(hr.band || INK); [[-140, -60, 70, -190], [-150, 10, 140, -120], [-60, 40, 160, -40]].forEach(([x0, y0, x1, y1]) => { const d = 16; g.fill(P([[x0, y0], [x1, y1], [x1, y1 + d * 2.2], [x0, y0 + d * 2.2]])); });
    g.fillStyle = F.c(hr.sh); g.fill(spl([[70, -210], [124, -140], [120, 0], [94, -24], [92, -120]], true)); g.restore(); strokeP(g, p, F.lw);
    [[-140, -60, 70, -190], [-150, 10, 140, -120], [-60, 40, 160, -40]].forEach(([x0, y0, x1, y1]) => { g.save(); g.clip(p); polyline(g, [[x0, y0], [x1, y1]], F.ld); polyline(g, [[x0, y0 + 35], [x1, y1 + 35]], F.ld); g.restore(); });
    fs(g, spl([[86, -176], [124, -196], [136, -168], [110, -148]], true), F.c(hr.c), F.lw * 0.85);   // the tucked end
  };
  function goatee(g, col, F, G) {
    const mx = G.mouthX, y = G.eyeY + 0.47 * 100, p = spl([[mx - 26, y + 22], [mx, y + 18], [mx + 26, y + 22], [mx + 20, y + 52], [mx, y + 60], [mx - 20, y + 52]], true);
    fs(g, p, F.c(col), F.lw * 0.8); moustache(g, col, F, G, true);
  }
  function hoops(g, col, F) { [-1, 1].forEach(s => { const r = new Path2D(); r.arc(s * 101, 46, 17, 0, TAU); strokeP(g, r, 4.5 + F.lw * 1.6); strokeP(g, r, 4.5, F.c(col)); }); }
  PROPS.crayon = function (g, x, y, o) {   // a wax crayon, tip toward -y; x, y = the grip; o.c its colour
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, col = tc(o, o.c || C.paintRed);
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = P([[-7, 34], [-7, -30], [-4, -44], [0, -50], [4, -44], [7, -30], [7, 34]]); fs(g, b, col, lw);
    g.save(); g.clip(b); g.fillStyle = tc(o, mix(o.c || C.paintRed, '#FFFFFF', 0.55)); g.fillRect(-10, -18, 20, 40); polyline(g, [[-10, -12], [10, -16]], LW.detail * 0.7 / s, col); polyline(g, [[-10, 16], [10, 12]], LW.detail * 0.7 / s, col); g.restore(); strokeP(g, b, lw);
    g.restore();
  };
  // crayon scribbles on a wall: o.w, o.h, o.t (0..1 how much is drawn), o.colors, o.seed
  PROPS.scribbles = function (g, x, y, o) {
    o = o || {}; const w = o.w || 220, h = o.h || 120, t = clamp(o.t == null ? 1 : o.t, 0, 1), cols = o.colors || [C.paintRed, C.paintBlue, C.paintGreen, C.paintYellow], R = rng(o.seed || 'scrib');
    const strokes = cols.map((col, i) => { const pts = [], n = 14, y0 = y - h / 2 + (i + 0.5) * h / cols.length; for (let k = 0; k <= n; k++) pts.push([x - w / 2 + k * w / n + (R() - 0.5) * 10, y0 + (k % 2 ? -1 : 1) * h * (0.16 + R() * 0.12)]); return { col, pts }; });
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    strokes.forEach((sk, i) => { const k0 = i / strokes.length, k1 = (i + 1) / strokes.length, f = clamp((t - k0) / (k1 - k0), 0, 1); if (f <= 0) return; const m = Math.max(2, Math.round(f * sk.pts.length)); strokeP(g, P(sk.pts.slice(0, m), false), o.lw || 7, sk.col); });
    g.restore();
  };
  PROPS.wallet = function (g, x, y, o) {   // an open bifold leather wallet, inside toward us, empty: card slots left, note pocket right; x, y = the fold; o.moth (true or 0..1 flight)
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, ld = LW.detail / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const half = (sd, inset) => { const e = 2 + inset, X = 98 - inset, Y = 56 - inset, r = Math.max(2, 13 - inset), p = new Path2D(); p.moveTo(sd * e, -Y); p.lineTo(sd * (X - r), -Y); p.quadraticCurveTo(sd * X, -Y, sd * X, -Y + r); p.lineTo(sd * X, Y - r); p.quadraticCurveTo(sd * X, Y, sd * (X - r), Y); p.lineTo(sd * e, Y); p.closePath(); return p; };
    const stitch = (p, col) => { g.save(); g.setLineDash([5.5, 4.5]); strokeP(g, p, 2.3 / s, tc(o, col || C.walletStitch)); g.restore(); };
    [-1, 1].forEach(sd => { const h = half(sd, 0); fs(g, h, tc(o, C.wallet), 0); g.save(); g.clip(h); g.fillStyle = tc(o, C.walletSh); g.fillRect(sd > 0 ? 84 : -100, -60, 16, 120); g.restore(); strokeP(g, h, lw); stitch(half(sd, 6)); });
    // left: three card slots, the edges of two cards showing above them
    [[-34, C.bookBlue], [-12, C.paintRed], [10, null]].forEach(([yy, col]) => { if (col) fs(g, rrect(-82, yy - 11, 66, 20, 3), tc(o, col), ld * 0.8); const pk = new Path2D(); pk.moveTo(-88, yy); pk.lineTo(-12, yy); pk.lineTo(-12, 46); pk.lineTo(-88, 46); pk.closePath(); fs(g, pk, tc(o, C.walletIn), 0); polyline(g, [[-88, yy], [-12, yy]], ld * 1.1); g.save(); g.setLineDash([4, 4]); polyline(g, [[-84, yy + 5], [-16, yy + 5]], 1.8 / s, tc(o, C.walletStitch)); g.restore(); });
    // right: the empty note pocket, its striped lining showing in the open mouth
    const mouth = rrect(12, -44, 74, 24, 4); fs(g, mouth, tc(o, C.walletLining), ld * 0.9);
    g.save(); g.clip(mouth); for (let k = -2; k < 9; k++) polyline(g, [[12 + k * 11, -20], [24 + k * 11, -44]], 3 / s, tc(o, C.walletLiningHi)); g.restore(); strokeP(g, mouth, ld * 0.9);
    const np = new Path2D(); np.moveTo(10, -26); np.quadraticCurveTo(49, -18, 88, -26); np.lineTo(88, 46); np.lineTo(10, 46); np.closePath(); fs(g, np, tc(o, C.walletIn), 0); polyline(g, quadPts([10, -26], [49, -18], [88, -26], 8), ld * 1.1);
    g.save(); g.setLineDash([4, 4]); polyline(g, quadPts([14, -20], [49, -12], [84, -20], 8), 1.8 / s, tc(o, C.walletStitch)); g.restore();
    // the fold
    fs(g, P([[-5, -57], [5, -57], [5, 57], [-5, 57]]), tc(o, C.walletSh), lw * 0.8);
    if (o.moth) { const t = o.moth === true ? 0.5 : o.moth, mx = 70 + 70 * t + 14 * Math.sin(t * 9), my = -64 - t * 70, fl = Math.abs(Math.sin(t * 40));
      g.save(); g.translate(mx, my); [-1, 1].forEach(sd => fs(g, ell(sd * 11, 0, 12, 7 + 4 * fl, sd * 0.5), tc(o, C.moth), lw * 0.6)); fs(g, ell(0, 0, 4, 9), tc(o, '#6B5D4C'), 0); g.restore(); }
    g.restore();
  };
  Object.assign(HOLD, {
    crayon: p => ({ armR: { ik: [70, -150], bend: -1, fl: 0.66, hand: 'fist', flip: -1, hrot: -0.2 }, prop: { k: 'crayon', hand: 'R', along: 14, align: true, a: 0.5, s: 1.25, tipLen: 50 } }),
    // both hands hold it open at the chest, the empty inside toward us; phase flies the moth
    wallet_empty: (p, o) => ({ head: Object.assign({}, p.head, { nod: 0.3 }), armL: { ik: [-122, -128], bend: 1, fl: 0.8, hand: 'hold', flip: -1, hrot: -1.2 }, armR: { ik: [122, -128], bend: -1, fl: 0.8, hand: 'hold', flip: 1, hrot: 1.2 },
      prop: { k: 'wallet', at: [0, -146], s: 1.25, under: 'LR', moth: o && o.phase != null ? (o.phase % 1) : true } }),   // arms behind it, the hands on its edges
  });
  // scribbling on the wall in front of him (the facing side): crayon at shoulder height, the hand looping with phase; anchors.tool = the crayon tip
  POSES.scribble = o => {
    const p = o.phase || 0, lx = 18 * Math.cos(TAU * p * 2), ly = 14 * Math.sin(TAU * p * 3);
    return Object.assign({ stance: 'front', expr: 'smug', head: { turn: 0.55, tilt: 0.04 }, armL: { a: -0.12, e: 0.05, hand: 'relax', hs: 1.1 },
      armR: { ik: [282 + lx, -206 + ly], bend: 1, ul: 1, fl: 1, hand: 'fist', flip: 1, hrot: 0 }, prop: { k: 'crayon', hand: 'R', along: 12, align: true, a: 0, s: 1.2, tipLen: 50 } }, STAND_LEGS);
  };

  // ---- expressions added
  Object.assign(EXPR, {
    happy_cry: { brows: { lift: 0.07, tilt: 0.13, arch: 0.18 }, eyes: { k: 'happy' }, mouth: { k: 'grin', w: 0.28 }, tears: 2 },   // tears of joy
    sneeze_pre: { brows: { lift: 0.13, tilt: 0.1, arch: 0.3 }, eyes: { lid: 0.6, lidTilt: -0.1, pupil: 0.9 }, look: [0, -0.85], mouth: { k: 'o', w: 0.1, h: 0.13 } },   // 'ah...'
    sneeze: { brows: { lift: -0.03, tilt: 0.16, arch: 0.05, thick: 1.2 }, eyes: { k: 'squeeze' }, mouth: { k: 'o', w: 0.17, h: 0.15 }, crease: 1 },   // '...choo'
    faint: { brows: { lift: 0.07, tilt: 0.14, arch: 0.1 }, eyes: { k: 'closed', lashes: 1 }, mouth: { k: 'o', w: 0.07, h: 0.08 } },
    serene: { brows: { lift: 0.08, tilt: 0.06, arch: 0.3 }, eyes: { k: 'closed' }, mouth: { k: 'smile', w: 0.25, c: 0.11 } },   // praise, prayer
    stern: { browL: { lift: 0.07, tilt: -0.02, arch: 0.2 }, browR: { lift: -0.05, tilt: -0.09, arch: 0.04, thick: 1.15 }, eyes: { lid: 0.36, lidTilt: -0.12, pupil: 1 }, look: [0.6, 0.05], mouth: { k: 'flat', w: 0.13 } },   // 'the look'
    sweet: { brows: { lift: 0.08, tilt: 0.05, arch: 0.32 }, eyes: { k: 'happy' }, mouth: { k: 'smile', w: 0.22, c: 0.12 }, cheeks: 1 },
    proud: { brows: { lift: 0.06, tilt: 0.09, arch: 0.26 }, eyes: { r: 1, pupil: 1.3, gloss: 1, pool: 1, lower: 0.1 }, mouth: { k: 'smile', w: 0.28, c: 0.12 } },   // moved, eyes wet
  });

  // ---- props added (world space, s = scale, a = rotation; o.tint like the others)
  PROPS.spoon = function (g, x, y, o) {   // the wooden spoon (Mum's gavel), bowl toward -y; x, y = the grip
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const hd = new Path2D(); hd.moveTo(-6.5, 48); hd.quadraticCurveTo(-7, -20, -5, -70); hd.lineTo(5, -70); hd.quadraticCurveTo(7, -20, 6.5, 48); hd.quadraticCurveTo(0, 55, -6.5, 48); hd.closePath();
    fs(g, hd, tc(o, C.wood), lw);
    const bowl = ell(0, -104, 22, 36); fs(g, bowl, tc(o, C.wood), 0); g.save(); g.clip(bowl); g.fillStyle = tc(o, C.woodSh); g.fill(ell(7, -100, 14, 28)); g.restore(); strokeP(g, bowl, lw);
    g.restore();
  };
  PROPS.calculator = function (g, x, y, o) {   // o.text: the display (default '0')
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = rrect(-36, -52, 72, 104, 9); fs(g, b, tc(o, C.calc), 0); g.save(); g.clip(b); g.fillStyle = tc(o, C.calcSh); g.fillRect(22, -60, 20, 120); g.restore(); strokeP(g, b, lw);
    const sc = rrect(-27, -43, 54, 22, 4); fs(g, sc, tc(o, C.calcScreen), lw * 0.6);
    g.fillStyle = '#2E3A2C'; g.font = '700 15px "Inter", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(o.text || '0', 22, -31.5);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) fs(g, rrect(-26 + k * 14, -13 + r * 15, 10, 10, 2.5), tc(o, r === 3 && k === 3 ? '#F0A04B' : C.calcKey), lw * 0.45);
    g.restore();
  };
  PROPS.calculator.unmirror = true;
  PROPS.receipt = function (g, x, y, o) {   // a long till receipt hanging down from x, y (o.len)
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s, L = o.len || 160, w = 23;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const p = new Path2D(); p.moveTo(-w, 0); p.lineTo(w, 0); p.bezierCurveTo(w + 4, L * 0.35, w - 8, L * 0.7, w + 6, L);
    for (let i = 0; i <= 8; i++) p.lineTo(w + 6 - (i / 8) * (2 * w), L + (i % 2 ? 7 : 0));
    p.bezierCurveTo(-w - 8, L * 0.7, -w + 4, L * 0.35, -w, 0); p.closePath();
    fs(g, p, tc(o, '#FFFFFF'), lw);
    g.save(); g.clip(p); for (let i = 0; i < Math.floor(L / 16); i++) { const yy = 14 + i * 16; polyline(g, [[-w + 8, yy], [w - 12 - (i % 3) * 6, yy]], 2.2 / s, '#A4ABB2'); } polyline(g, [[-w + 8, L - 12], [w - 4, L - 12]], 3 / s, '#6D747B'); g.restore();
    g.restore();
  };
  PROPS.bucket = function (g, x, y, o) {   // a plastic bucket of water; x, y = the grip on its handle (o.anchor 'base': the bottom centre)
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s); if (o.anchor === 'base') g.translate(0, -122);
    const col = tc(o, o.c || C.bucketBlue), sh = tc(o, o.sh || C.bucketBlueSh);
    const hdl = new Path2D(); hdl.moveTo(-46, 42); hdl.quadraticCurveTo(-44, -10, 0, -6); hdl.quadraticCurveTo(44, -10, 46, 42); strokeP(g, hdl, 5 + 2 * lw); strokeP(g, hdl, 5, tc(o, '#9AA3AB'));
    const b = new Path2D(); b.moveTo(-50, 42); b.lineTo(50, 42); b.lineTo(38, 122); b.quadraticCurveTo(0, 130, -38, 122); b.closePath();
    fs(g, b, col, 0); g.save(); g.clip(b); g.fillStyle = sh; g.fill(P([[24, 30], [60, 30], [50, 140], [16, 140]])); [62, 98].forEach(yy => polyline(g, [[-60, yy], [60, yy]], LW.detail * 0.7 / s)); g.restore(); strokeP(g, b, lw);
    const rim = ell(0, 42, 51, 11); fs(g, rim, col, lw);
    if (o.water !== false) { const wtr = ell(0, 43, 43, 7.5); fs(g, wtr, tc(o, C.water), lw * 0.5); g.fillStyle = tc(o, C.waterHi); g.fill(ell(-14, 41.5, 12, 2.6)); }
    g.restore();
  };
  PROPS.glass = function (g, x, y, o) {   // a glass of water; x, y = its centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = new Path2D(); b.moveTo(-23, -34); b.lineTo(23, -34); b.lineTo(18, 32); b.quadraticCurveTo(0, 36, -18, 32); b.closePath();
    fs(g, b, tc(o, C.glass), 0);
    g.save(); g.clip(b); g.fillStyle = tc(o, C.water); g.fillRect(-30, -12, 60, 50); g.fillStyle = tc(o, C.waterHi); g.fill(ell(0, -12, 22, 4)); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill(P([[-15, -30], [-9, -30], [-11, 26], [-15, 26]])); g.restore();
    strokeP(g, b, lw); strokeP(g, ell(0, -34, 23, 4.5), lw * 0.7);
    g.restore();
  };
  PROPS.reportCard = function (g, x, y, o) {   // o.grade (default 'A'), o.back: the plain back
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = rrect(-56, -72, 112, 144, 5); fs(g, b, tc(o, C.reportPaper), lw);
    if (!o.back) {
      g.save(); g.clip(b); g.fillStyle = tc(o, C.reportBand); g.fillRect(-60, -76, 120, 30); g.restore(); strokeP(g, b, lw); polyline(g, [[-56, -46], [56, -46]], LW.detail * 0.8 / s);
      fs(g, circ(-36, -60, 8), tc(o, '#FFFFFF'), LW.detail * 0.7 / s); polyline(g, [[-20, -62], [30, -62]], 3 / s, '#FFFFFF');
      for (let i = 0; i < 5; i++) { const yy = -30 + i * 15; polyline(g, [[-44, yy], [6 - (i % 2) * 10, yy]], 2.4 / s, '#A4ABB2'); polyline(g, [[18, yy], [30, yy]], 2.4 / s, '#A4ABB2'); }
      g.fillStyle = tc(o, C.gradeRed); g.font = '800 40px "Inter", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.grade || 'A', 30, 50);
      strokeP(g, ell(30, 50, 22, 20, -0.2), 3 / s, tc(o, C.gradeRed));
    }
    g.restore();
  };
  PROPS.reportCard.unmirror = true;
  PROPS.paintbrush = function (g, x, y, o) {   // bristles toward -y; x, y = the grip; o.paint
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const hd = new Path2D(); hd.moveTo(-5, 62); hd.quadraticCurveTo(-7, 10, -6, -22); hd.lineTo(6, -22); hd.quadraticCurveTo(7, 10, 5, 62); hd.quadraticCurveTo(0, 68, -5, 62); hd.closePath(); fs(g, hd, tc(o, '#C9503F'), lw);
    fs(g, P([[-7, -22], [7, -22], [8, -40], [-8, -40]]), tc(o, '#B9BEC4'), lw);
    const br = new Path2D(); br.moveTo(-8, -40); br.lineTo(8, -40); br.quadraticCurveTo(10, -60, 0, -76); br.quadraticCurveTo(-10, -60, -8, -40); br.closePath(); fs(g, br, tc(o, '#8A6A4A'), 0);
    g.save(); g.clip(br); g.fillStyle = tc(o, o.paint || C.paintBlue); g.fillRect(-12, -80, 24, 22); g.restore(); strokeP(g, br, lw);
    g.restore();
  };
  PROPS.palette = function (g, x, y, o) {   // a painter's palette with dabs of colour; x, y = its centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const p = spl([[-60, -10], [-40, -40], [10, -46], [56, -26], [62, 12], [36, 40], [-6, 42], [-14, 20], [-36, 24], [-58, 14]], true);
    fs(g, p, tc(o, C.wood), 0); g.save(); g.clip(p); g.fillStyle = tc(o, C.woodSh); g.fill(ell(26, 34, 50, 20)); g.restore(); strokeP(g, p, lw);
    fs(g, ell(-34, 8, 9, 7), tc(o, C.woodSh), lw * 0.8);
    [[-30, -22, C.paintRed], [0, -30, C.paintYellow], [30, -18, C.paintBlue], [38, 10, C.paintGreen]].forEach(([dx, dy, col]) => fs(g, spl([[dx - 10, dy], [dx, dy - 8], [dx + 10, dy - 1], [dx + 4, dy + 8], [dx - 7, dy + 6]], true), tc(o, col), lw * 0.6));
    g.restore();
  };
  PROPS.schoolbag = function (g, x, y, o) {   // a backpack seen from the back; x, y = its centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, col = tc(o, o.c || C.bag), sh = tc(o, o.sh || C.bagSh);
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const hdl = new Path2D(); hdl.moveTo(-18, -96); hdl.quadraticCurveTo(0, -126, 18, -96); strokeP(g, hdl, 7 + 2 * lw); strokeP(g, hdl, 7, sh);
    const b = rrect(-76, -100, 152, 196, 34); fs(g, b, col, 0); g.save(); g.clip(b); g.fillStyle = sh; g.fillRect(48, -110, 40, 220); g.restore(); strokeP(g, b, lw);
    const pk = rrect(-52, 6, 104, 74, 16); fs(g, pk, col, lw * 0.9); polyline(g, quadPts([-44, 22], [0, 14], [44, 22], 6), LW.detail / s); fs(g, rrect(30, 16, 8, 16, 3), tc(o, C.paintYellow), LW.detail * 0.7 / s);
    polyline(g, quadPts([-64, -66], [0, -84], [64, -66], 8), LW.detail / s);
    g.restore();
  };
  PROPS.house = function (g, x, y, o) {   // a small house; x, y = the bottom centre of its walls
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.9) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    fs(g, P([[68, -260], [96, -260], [96, -196], [68, -176]]), tc(o, C.houseRoofSh), lw);   // chimney
    const wall = P([[-118, 0], [-118, -150], [118, -150], [118, 0]]); fs(g, wall, tc(o, C.houseWall), 0);
    g.save(); g.clip(wall); g.fillStyle = tc(o, C.houseWallSh); g.fillRect(80, -160, 50, 170); g.restore(); strokeP(g, wall, lw);
    const roof = P([[-144, -140], [0, -258], [144, -140]]); fs(g, roof, tc(o, C.houseRoof), 0); g.save(); g.clip(roof); g.fillStyle = tc(o, C.houseRoofSh); g.fill(P([[0, -258], [150, -136], [70, -136]])); g.restore(); strokeP(g, roof, lw);
    fs(g, rrect(-26, -86, 52, 86, 4), tc(o, C.houseDoor), lw); fs(g, circ(14, -42, 4), tc(o, '#E6B54A'), lw * 0.5);
    [-1, 1].forEach(sd => { const wx = sd * 72; fs(g, rrect(wx - 22, -116, 44, 40, 3), tc(o, C.phoneScreen), lw * 0.85); polyline(g, [[wx, -116], [wx, -76]], LW.detail / s); polyline(g, [[wx - 22, -96], [wx + 22, -96]], LW.detail / s); });
    fs(g, circ(0, -186, 15), tc(o, C.phoneScreen), lw * 0.8);
    g.restore();
  };
  PROPS.sneezeBurst = function (g, x, y, o) {   // the spray of a sneeze from the mouth at x, y toward o.dir (1 = +x)
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s, d = o.dir || 1;
    g.save(); g.translate(x, y); g.scale(s * d, s);
    [[-0.5, 46, 84], [-0.18, 52, 100], [0.14, 50, 96], [0.45, 44, 80]].forEach(([a, r0, r1]) => polyline(g, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]], lw * 0.8));
    [[70, -22, 6], [92, 10, 7.5], [64, 28, 5.5], [108, -12, 5], [84, 42, 5], [116, 24, 4.5]].forEach(([dx, dy, r]) => drop(g, dx, dy, r, C.sweat, lw * 0.5, -1.2 - dy * 0.01));
    const puffs = [[24, -4, 13], [40, -16, 12], [44, 8, 11], [58, -4, 9]]; g.strokeStyle = INK; g.lineWidth = lw * 1.6; puffs.forEach(q => g.stroke(circ(q[0], q[1], q[2]))); g.fillStyle = '#FFFFFF'; puffs.forEach(q => g.fill(circ(q[0], q[1], q[2])));
    g.restore();
  };
  PROPS.book = function (g, x, y, o) {   // a book: o.open (covers seen from the front, held open) or closed; o.c cover colour
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, col = tc(o, o.c || C.bookBlue);
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    if (o.open !== false) { [-1, 1].forEach(sd => fs(g, P([[0, -54], [sd * 78, -60], [sd * 82, 50], [0, 56]]), col, lw)); fs(g, P([[-6, -56], [6, -56], [6, 56], [-6, 56]]), tc(o, mix(o.c || C.bookBlue, '#000000', 0.18)), lw * 0.8); polyline(g, [[-62, -64], [62, -64]], LW.detail * 0.8 / s, '#FFFFFF'); }
    else { fs(g, rrect(-44, -58, 88, 116, 4), col, lw); fs(g, rrect(-44, -58, 14, 116, 3), tc(o, mix(o.c || C.bookBlue, '#000000', 0.18)), lw * 0.8); fs(g, rrect(-18, -36, 48, 16, 2), tc(o, '#FFFFFF'), LW.detail * 0.6 / s); }
    g.restore();
  };
  PROPS.books = function (g, x, y, o) {   // a stack of three books seen from the side; x, y = the stack's centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    [[C.bookGreen, -34, 0.04, 92], [C.bookRed, -6, -0.03, 100], [C.bookYellow, 22, 0.02, 88]].forEach(([col, yy, a, w]) => { g.save(); g.translate(0, yy); g.rotate(a); fs(g, rrect(-w / 2, -13, w, 26, 4), tc(o, col), lw); fs(g, P([[-w / 2 + 8, -8], [w / 2 - 4, -8], [w / 2 - 4, 8], [-w / 2 + 8, 8]]), tc(o, '#FFFDF6'), LW.detail * 0.6 / s); g.restore(); });
    g.restore();
  };
  PROPS.holdall = function (g, x, y, o) {   // a big travel bag (the hospital bag); x, y = its centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, col = tc(o, o.c || C.holdall), sh = tc(o, o.sh || C.holdallSh);
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = rrect(-110, -62, 220, 124, 54); fs(g, b, col, 0); g.save(); g.clip(b); g.fillStyle = sh; g.fillRect(-120, 26, 240, 50); g.restore(); strokeP(g, b, lw);
    polyline(g, quadPts([-80, -50], [0, -64], [80, -50], 8), LW.detail / s); fs(g, rrect(54, -60, 10, 18, 3), tc(o, '#C9CED3'), LW.detail * 0.6 / s);
    [-1, 1].forEach(sd => fs(g, rrect(sd * 98 - 10, -24, 20, 48, 6), sh, lw * 0.8));
    g.restore();
  };
  PROPS.coins = function (g, x, y, o) {   // a few coins on an open palm's height; x, y = the centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.7) / s;
    g.save(); g.translate(x, y); g.scale(s, s);
    [[-16, 4], [10, 6], [-2, -6], [20, -6]].forEach(([dx, dy]) => { fs(g, ell(dx, dy, 13, 6), tc(o, '#C9CED3'), lw); fs(g, ell(dx, dy - 3, 13, 6), tc(o, '#E3E6E9'), lw); });
    g.restore();
  };

  // ---- hand shapes added: 'pray' (both palms pressed together, drawn at the wrist of the arm that carries it)
  function drawPrayHands(F, Wr, s) {
    const g = F.g, lw = F.lw * 0.9 * (F.hlk || 1), k = (s || 1) * HAND_K * 1.1;
    g.save(); g.translate(Wr[0], Wr[1] + 4 * k); g.scale(k, k);
    const p = new Path2D(); p.moveTo(-17, 6); p.quadraticCurveTo(-20, -30, -4, -64); p.quadraticCurveTo(0, -70, 4, -64); p.quadraticCurveTo(20, -30, 17, 6); p.quadraticCurveTo(0, 14, -17, 6); p.closePath();
    fs(g, p, F.skinC, lw * 1.0 / k * 1.1);
    g.lineWidth = F.ld * 0.8 / k; g.strokeStyle = INK; g.stroke(P([[0, -62], [0, 4]], false));
    [-1, 1].forEach(sd => g.stroke(P([[sd * 6, -8], [sd * 13, -22]], false)));
    g.restore();
  }

  // ---- poses and holdings added (adult body space; children get them through ageRemap)
  const HOLD2 = {
    // the baby in the arms: head toward the facing side, in the crook of the near arm; o.baby = who (default the hero), babyExpr/Blink/Look/Mouth
    baby: (p, o) => ({ head: Object.assign({}, p.head, { nod: 0.35, tilt: 0.05 }),
      armR: { ik: [-46, -112], bend: -1, ul: 1, fl: 1, hand: 'flat', flip: -1, hrot: 0.2 },
      armL: { ik: [52, -128], bend: 1, ul: 1, fl: 1, hand: 'flat', flip: 1, hrot: -0.2 },
      prop: { k: 'baby', at: [10, -168], a: PI / 2 - 0.26, headRot: -(PI / 2 - 0.26) * 0.85, s: 1.2, over: true, who: o.baby || 'hero', expr: o.babyExpr, blink: o.babyBlink, look: o.babyLook, mouth: o.babyMouth, fists: o.babyFists } }),
    baby_hero: (p, o) => HOLD2.baby(p, Object.assign({}, o, { baby: 'hero' })),
    baby_sister: (p, o) => HOLD2.baby(p, Object.assign({}, o, { baby: 'fb_sister' })),
    baby_brother: (p, o) => HOLD2.baby(p, Object.assign({}, o, { baby: 'fb_brother' })),
    // the school bag worn on the back; standing, the thumbs hook the straps
    schoolbag: p => Object.assign({ bag: 'school' }, p.stance === 'side' || p.sit ? {} : { armL: { ik: [-64, -186], bend: 1, fl: 0.75, hand: 'fist', flip: 1, hrot: 0.6 }, armR: { ik: [64, -186], bend: -1, fl: 0.75, hand: 'fist', flip: -1, hrot: -0.6 } }),
    holdall: p => ({ bag: 'holdall', armR: { ik: [52, -196], bend: -1, fl: 0.62, hand: 'fist', flip: -1, hrot: 0.5 } }),
    // the wooden spoon raised in front like a sceptre (pose 'gavel' brings it down)
    spoon: p => ({ armR: { ik: [104, -230], bend: 1, ul: 0.92, fl: 0.9, hand: 'fist', flip: 1, hrot: 0 }, prop: { k: 'spoon', hand: 'R', along: 18, align: true, a: 0, s: 1 } }),
    calculator: p => ({ head: Object.assign({}, p.head, { nod: 0.5 }),
      armR: { ik: [42, -136], bend: -1, fl: 0.62, hand: 'hold', flip: -1, hrot: 0.35 }, prop: { k: 'calculator', hand: 'R', along: 48, a: -0.12, s: 0.95, text: '0.00' },
      armL: { ik: [-84, -92], bend: 1, fl: 0.82, hand: 'hold', flip: 1, hrot: -0.2 }, prop2: { k: 'receipt', hand: 'L', along: 16, off: [0, 2], len: 176, s: 1, a: 0.06 } }),
    bucket: p => ({ lean: (p.lean || 0) - 0.04, armR: { a: 0.22, e: -0.03, hand: 'fist', flip: -1, hrot: 0 }, prop: { k: 'bucket', hand: 'R', along: 20, s: 1 } }),
    // balanced on the head, hands on the hips (this rig's arms are too short to reach above the head)
    bucket_head: p => ({ head: Object.assign({}, p.head, { nod: -0.05 }), armL: { ik: [-80, -30], bend: 1, fl: 0.82, hand: 'fist', flip: 1, hrot: -0.9 }, armR: { ik: [80, -30], bend: -1, fl: 0.82, hand: 'fist', flip: -1, hrot: 0.9 },
      prop: { k: 'bucket', at: [0, -470], anchor: 'base', s: 1.05 } }),
    report: p => ({ head: Object.assign({}, p.head, { nod: 0.25 }), armL: { ik: [-70, -150], bend: 1, fl: 0.62, hand: 'hold', flip: -1, hrot: -1.1 }, armR: { ik: [70, -150], bend: -1, fl: 0.62, hand: 'hold', flip: 1, hrot: 1.1 },
      prop: { k: 'reportCard', at: [0, -178], s: 1.28 } }),
    report_out: p => ({ armR: { ik: [176, -176], bend: 1, ul: 0.95, hand: 'hold', flip: 1, hrot: -0.35 }, prop: { k: 'reportCard', hand: 'R', along: 34, off: [18, -34], a: 0.1, s: 0.85 } }),
    paintbrush: p => ({ armR: { ik: [176, -262], bend: 1, ul: 1, hand: 'fist', flip: 1, hrot: 0 }, prop: { k: 'paintbrush', hand: 'R', along: 16, align: true, a: 0.35, s: 1.15 },
      armL: { ik: [-64, -112], bend: 1, fl: 0.64, hand: 'hold', flip: -1, hrot: -1.1 }, prop2: { k: 'palette', at: [-34, -126], a: 0.2, s: 0.9, under: 'L' } }),
    cup: p => ({ armR: { ik: [44, -138], bend: -1, fl: 0.62, hand: 'hold', flip: -1, hrot: 0.35 }, prop: { k: 'glass', hand: 'R', along: 30, off: [2, -10], s: 0.95 } }),
    cup_out: p => ({ armR: { ik: [178, -176], bend: 1, ul: 0.95, hand: 'hold', flip: 1, hrot: -0.4 }, prop: { k: 'glass', hand: 'R', along: 28, off: [6, -12], s: 0.95 } }),
    book: p => ({ head: Object.assign({}, p.head, { nod: 0.55 }), armL: { ik: [-64, -150], bend: 1, fl: 0.6, hand: 'hold', flip: -1, hrot: -1.2 }, armR: { ik: [64, -150], bend: -1, fl: 0.6, hand: 'hold', flip: 1, hrot: 1.2 },
      prop: { k: 'book', at: [0, -168], s: 1, c: C.bookBlue } }),
    books: p => ({ armL: { ik: [-46, -128], bend: 1, fl: 0.7, hand: 'flat', flip: -1, hrot: -0.4 }, armR: { ik: [50, -150], bend: -1, fl: 0.7, hand: 'flat', flip: 1, hrot: 0.4 }, prop: { k: 'books', at: [0, -150], a: -0.06, s: 1.1, under: 'LR' } }),
    coins: p => ({ armR: { ik: [150, -140], bend: 1, fl: 0.9, hand: 'flat', flip: 1, hrot: -1.45 }, prop: { k: 'coins', hand: 'R', along: 22, off: [0, -18], s: 0.9, over: true } }),
    akimbo: p => ({ armL: { ik: [-80, -30], bend: 1, fl: 0.82, hand: 'fist', flip: 1, hrot: -0.9 }, armR: { ik: [80, -30], bend: -1, fl: 0.82, hand: 'fist', flip: -1, hrot: 0.9 } }),
    pray: p => ({ armL: { ik: [-3, -172], bend: 1, fl: 0.95, hand: 'pray' }, armR: { ik: [3, -172], bend: -1, fl: 0.95, hand: 'none' } }),
    wipe_eye: p => ({ armR: { ik: [52, -320], bend: 1, ul: 0.95, hand: 'fist', flip: 1, hrot: 0.25 }, head: Object.assign({}, p.head, { tilt: 0.05 }) }),
  };
  Object.assign(HOLD, HOLD2);
  Object.assign(POSES, {
    cradle: o => Object.assign(POSES.stand(o), HOLD2.baby({ stance: 'front' }, o)),
    // Mum's gavel: phase 0 the spoon raised, 1 struck down
    gavel: o => {
      const k = clamp(o.phase == null ? 0 : o.phase, 0, 1), e = k * k * (3 - 2 * k);
      return Object.assign({ stance: 'front', expr: 'stern', head: { tilt: 0.03 * e, nod: 0.1 + 0.25 * e }, armL: STAND_ARML,
        armR: { a: lerp(2.75, 0.55, e), e: lerp(0.35, -2.12, e), hand: 'fist', flip: 1, hrot: 0 }, prop: { k: 'spoon', hand: 'R', along: 14, align: true, a: -lerp(0, PI / 2, e), s: 1.05 } }, STAND_LEGS);
    },
    praise: o => Object.assign({ stance: 'front', expr: 'serene', head: { nod: -0.32 }, armL: { a: -2.6, e: -0.12, hand: 'open', flip: -1, hrot: 0.1 }, armR: { a: 2.6, e: 0.12, hand: 'open', flip: 1, hrot: -0.1 } }, STAND_LEGS),
    pray: o => Object.assign({ stance: 'front', expr: 'serene', head: { nod: 0.15 } }, STAND_LEGS, HOLD2.pray({})),
    akimbo: o => Object.assign({ stance: 'front', expr: 'stern' }, STAND_LEGS, HOLD2.akimbo({})),   // hands on hips
    wipe_eye: o => Object.assign({ stance: 'front', expr: 'happy_cry', armL: STAND_ARML }, STAND_LEGS, HOLD2.wipe_eye({ head: {} })),
    // a sneeze: phase 0..0.5 'ah' (head back, eyes half shut), 0.5..1 'choo' (head forward, eyes squeezed, the spray)
    sneeze: o => {
      const k = clamp(o.phase == null ? 1 : o.phase, 0, 1), choo = k >= 0.5;
      return Object.assign({ stance: 'front', expr: choo ? 'sneeze' : 'sneeze_pre', shoulders: choo ? 4 : 12, lean: choo ? 0.06 : -0.03,
        head: choo ? { tilt: 0.12, nod: 0.2, turn: 0.4 } : { tilt: -0.08, nod: -0.4 },
        armL: choo ? { ik: [-46, -146], bend: 1, fl: 0.7, hand: 'fist', flip: 1, hrot: 0.3 } : { a: -0.16, e: 0.5, hand: 'relax', hs: 1.1 },
        armR: choo ? { ik: [60, -140], bend: -1, fl: 0.7, hand: 'fist', flip: -1, hrot: -0.3 } : { a: 0.16, e: -0.5, hand: 'relax', hs: 1.1 },
        prop: choo ? { k: 'sneezeBurst', at: [96, -314], s: 1 } : null }, STAND_LEGS);
    },
    clap: o => {
      const k = 0.5 - 0.5 * cosA(TAU * (o.phase || 0)), gap = 4 + 54 * (1 - k);
      return Object.assign({ stance: 'front', expr: 'happy', armL: { ik: [-gap, -170], bend: 1, fl: 0.9, hand: 'stop' }, armR: { ik: [gap, -170], bend: -1, fl: 0.9, hand: 'stop' } }, STAND_LEGS);
    },
    // swoon: phase 0 upright and startled .. 1 fainting back, the back of the hand to the forehead (POV.swoonPair adds the catch)
    swoon: o => {
      const k = clamp(o.phase == null ? 1 : o.phase, 0, 1), e = k * k * (3 - 2 * k);
      return { stance: 'front', ground: true, expr: e > 0.35 ? 'faint' : 'surprised', lean: -0.1 * e, shoulders: 6 * e, head: { tilt: -0.28 * e, nod: -0.15 * e },
        armR: { ik: lerp2([96, 26], [44, -404], e), bend: 1, ul: 1, hand: 'flat', flip: 1, hrot: lerp(0, -0.6, e) },
        armL: { a: lerp(-0.1, -0.62, e), e: lerp(0.03, 0.35, e), hand: 'relax', flip: 1 },
        legL: { a: lerp(-0.02, 0.08, e), k: lerp(0, 0.2, e) }, legR: { a: lerp(0.02, 0.2, e), k: lerp(0, 0.32, e) } };
    },
    catch: o => Object.assign({ stance: 'front', expr: 'scared', lean: 0.1, armL: { ik: [130, -220], bend: 1, hand: 'flat', flip: -1 }, armR: { ik: [160, -250], bend: -1, hand: 'flat', flip: -1 } }, { legL: { a: -0.12, k: 0.08 }, legR: { a: 0.08, k: 0.1 } }),
    // carrying the whole house on his back, bent over; phase given = trudging (a slow walk)
    house: o => housePose(o, 1),
    house_small: o => housePose(o, 0.55),
  });
  function housePose(o, hs) {
    const walking = o.phase != null, big = hs >= 1, lean = big ? 0.78 : 0.42;
    const base = walking ? POSES.walk(Object.assign({}, o, { stride: 0.24 })) : { legL: { a: big ? 0.42 : 0.2, k: big ? 0.72 : 0.36, foot: 0.1 }, legR: { a: big ? 0.2 : 0.06, k: big ? 0.55 : 0.26, foot: 0.06, z: 'back' } };
    return Object.assign({}, base, { stance: 'side', ground: true, lean, head: { tilt: -lean * 0.72, turn: 0.35 }, expr: 'tired', face: { mouth: { k: 'grit', w: 0.17, h: 0.09 }, sweat: big ? 1 : 0, circles: 0 },
      armL: big ? { ik: [86, 58], bend: 1, fl: 0.95, hand: 'flat', flip: -1, hrot: 0.9 } : { ik: [70, -150], bend: -1, fl: 0.7, hand: 'fist', flip: -1, hrot: 0.3 },
      armR: big ? { ik: [54, 64], bend: 1, fl: 0.95, hand: 'flat', flip: -1, hrot: 0.9, z: 'back' } : { ik: [46, -150], bend: -1, fl: 0.7, hand: 'fist', flip: -1, z: 'back' },
      back: [{ k: 'house', torsoAt: [-84, -160], off: big ? [-34, -40] : [-24, -34], a: big ? 0.3 : 0.16, s: 1.08 * hs }] });
  }

  // ---- Mum swoons into Dad's arms: one call draws the pair. t: 0 (upright, startled) .. 1 (fainted back, caught).
  // o: x, y (Mum's feet), scale, facing (the way Mum faces; Dad stands behind her), mum, dad (ids), tint, shadow, blink, dadExpr.
  function swoonPair(g, o) {
    o = o || {};
    const k = clamp(o.t == null ? 1 : o.t, 0, 1), e = k * k * (3 - 2 * k), f = o.facing === -1 ? -1 : 1, s = o.scale || 1;
    const x = o.x == null ? 960 : o.x, y = o.y == null ? 960 : o.y, mumId = o.mum || 'fb_mum', dadId = o.dad || 'fb_dad';
    const mumH = (CAST[mumId] && CAST[mumId].h) || 1, dadH = (CAST[dadId] && CAST[dadId].h) || 1;
    const th = -f * 0.6 * e, dadX = x - f * 300 * s, ms = s * mumH, ds = s * dadH, dLean = -(0.12 * e + 0.16 * Math.sin(PI * e));   // he leans back as she falls, so his face stays clear of her headwrap
    const mumPt = p => { const q = rot([f * p[0] * ms, (p[1] - 330) * ms], th); return [x + q[0], y + q[1]]; };   // Mum's body space -> world
    const toDad = w => [(w[0] - dadX) * f / ds, (w[1] - y) / ds + 330];   // his pelvis space (his lean only tilts the torso; arm targets stay in pelvis space)
    const rest = { R: [92, 27], L: [-92, 27] };
    const tR = lerp2(rest.R, toDad(mumPt([-70, -190])), e), tL = lerp2(rest.L, toDad(mumPt([-70, -60])), e);
    const dadOpts = { x: dadX, y, scale: s, facing: f, pose: po => Object.assign(POSES.stand(po), { lean: dLean }), expr: o.dadExpr || (e > 0.2 ? 'scared' : 'surprised'), look: [0.9, -0.1 + 0.3 * e], tint: o.tint, shadow: o.shadow, blink: o.blink,
      override: { armR: { ik: tR, bend: -1, ul: 1, fl: 1, hand: 'flat', flip: -1, hrot: 0.3 }, armL: { ik: tL, bend: 1, hand: 'flat', flip: -1, hrot: -0.2 }, head: { tilt: 0.1 * e } }, turn: 0.4 };
    const dadOut = figure(g, dadId, dadOpts);
    if (o.shadow) { g.fillStyle = o.shadow; g.fill(ell(x - f * 40 * s * e, y, 100 * s, 15 * s)); }
    g.save(); g.translate(x, y); g.rotate(th);
    const mumOut = figure(g, mumId, { x: 0, y: 0, scale: s, facing: f, pose: 'swoon', phase: e, tint: o.tint, blink: o.blink, mouth: o.mouth });
    g.restore();
    if (e > 0.05) {   // his near hand on her shoulder, over her
      const dch = buildWho(dadId, {}).ch, toB = w => [(w[0] - dadX) * f / ds, (w[1] - y) / ds + 330], Wb = toB(dadOut.handR), Eb = toB(dadOut.elbowR);
      const Fh = { g, c: o.tint ? (h2 => mul(h2, o.tint)) : (h2 => h2), lw: LW.figure / dadH }; Fh.skinC = Fh.c(dch.skin); Fh.ld = Fh.lw * LW.detail / LW.figure;
      g.save(); g.translate(dadX, y); g.scale(f * ds, ds); g.translate(0, -330); g.lineCap = 'round'; g.lineJoin = 'round';
      drawHand(Fh, Wb, angOf(Eb, Wb) + 0.3, 'flat', -1, 1.1); g.restore();
    }
    return { mum: mumOut, dad: dadOut };
  }

  // ================================================================ YOU'VE CHANGED additions (2026-11): sweat, new poses, the back view, lying down,
  // silhouette and fade layers, small acting pieces. Old ids, poses and options draw exactly as before.
  Object.assign(C, {
    apron: '#C95A43', apronSh: '#AE4A36', cash: '#A6D9AE', cashSh: '#6FA97C', cashInk: '#4E8A5E', pen: '#3E6FA6', penCap: '#2F2F35',
    silhouette: '#2B2622', zFill: '#FFFFFF',
  });
  Object.assign(EXPR, {
    wounded: { brows: { lift: 0.15, tilt: 0.27, arch: 0.1, thick: 0.85 }, eyes: { r: 1.1, pupil: 1.3, gloss: 1, pool: 1, lower: 0.08 }, look: [0.05, -0.4], tears: 1, mouth: { k: 'sob', w: 0.1, h: 0.12 } },   // 'after everything I did for you': hurt, eyes brimming, a sorrowful O
    polite: { brows: { lift: 0.06, tilt: 0.07, arch: 0.26 }, eyes: { r: 1, pupil: 1 }, mouth: { k: 'smile', w: 0.2, c: 0.075 } },   // a small apologetic smile
    asleep: { brows: { lift: 0, tilt: 0.03, arch: 0.18 }, eyes: { k: 'closed' }, mouth: { k: 'smile', w: 0.12, c: 0.05 } },
    deadpan: { brows: { lift: -0.03, tilt: 0, arch: 0.03 }, eyes: { lid: 0.5, lidTilt: 0, pupil: 1 }, mouth: { k: 'flat', w: 0.13 } },
    zipped: { brows: { lift: 0.05, tilt: 0.15, arch: 0.08 }, eyes: { r: 1.1, pupil: 0.85 }, worry: 1, mouth: { k: 'flat', w: 0.17 } },   // holding the words in
  });
  HANDS.pinch = { f: [[10.5, 0.55, 25, 1.0], [3.5, 0.1, 17, 1.7], [-3.6, 0.1, 16, 1.7], [-10.6, 0.1, 14, 1.6]], t: [15, 10, 1.05, 22, 0.15] };   // index meets the thumb

  // ---- sweat: 2 to 4 drops on the head growing with v (0..1); phase lets each one slide down and go, staggered (head space, R = 100)
  const SWEAT_AT = [[0.9, -0.34, 0.32], [-0.9, -0.24, -0.32], [1.02, 0.12, 0.42], [-0.02, -0.58, 0.05]];
  function sweatDrops(g, F, G, v, phase, nMax) {
    const n = Math.min(nMax || 4, v < 0.34 ? 2 : v < 0.67 ? 3 : 4), r0 = 6.5 + 5.5 * v;
    for (let i = 0; i < n; i++) {
      const [x, y, a] = SWEAT_AT[i]; let dy = 0, k = 1;
      if (phase != null) { const u = ((phase * 0.5 + 0.35 + i * 0.29) % 1 + 1) % 1; dy = 18 * u * u; k = u < 0.12 ? u / 0.12 * 0.85 : u < 0.86 ? 0.85 + 0.25 * (u - 0.12) / 0.74 : 1.1 * (1 - u) / 0.14; }
      if (k > 0.06) drop(g, x * 100 + G.fx * (Math.abs(x) < 0.5 ? 1 : 0.3), y * 100 + dy, r0 * k, F.c(C.sweat), F.lw * 0.6, a);
    }
  }
  // ---- the zip across the lips (k 0..1 how far it has been pulled, from the screen-left corner)
  function zipper(g, F, G, k) {
    const my = G.eyeY + 47, x0 = G.mouthX - 27 * G.mouthK, x1 = G.mouthX + 27 * G.mouthK, xe = lerp(x0, x1, clamp(k, 0, 1));
    if (xe - x0 < 2) return;
    g.fillStyle = F.skinC; g.fill(P([[x0 - 3, my - 10], [xe, my - 10], [xe, my + 10], [x0 - 3, my + 10]]));
    polyline(g, [[x0, my], [xe, my]], F.lw * 0.75);
    for (let x = x0 + 4, i = 0; x < xe - 2; x += 5.5, i++) polyline(g, [[x, my], [x, my + (i % 2 ? 5 : -5)]], F.ld * 0.7);
    fs(g, rrect(xe - 4.5, my - 3, 9, 15, 3), F.c('#C9CED3'), F.ld * 0.8);
  }

  // ---- the back view: heels, arms, the back of clothes, the back of the head and its hair, wraps and hats
  const HEEL = {
    trainer: 'M -26,-6 C -31,8 -32,28 -31,40 L -31,47 Q -31,55 -23,55 L 23,55 Q 31,55 31,47 L 31,40 C 32,28 31,8 26,-6 Z',
    dress: 'M -24,-6 C -29,8 -30,30 -29,42 L -29,47 Q -29,52 -24,52 L 24,52 Q 29,52 29,47 L 29,42 C 30,30 29,8 24,-6 Z',
    flat: 'M -19,-2 C -23,6 -23,16 -22,22 Q -22,27 -17,27 L 17,27 Q 22,27 22,22 C 23,16 23,6 19,-2 Z',
  };
  function drawHeel(F, A, sg) {   // a shoe seen from behind: the heel and the sole
    const g = F.g, sp = F.ch.shoes, k = HEEL[sp.k] ? sp.k : 'trainer', sk = F.shoeK || 1;
    if (typeof HEEL[k] === 'string') HEEL[k] = new Path2D(HEEL[k]);
    const p = HEEL[k];
    g.save(); g.translate(A[0] + sg * 3, A[1]); g.scale(0.96 * sk, 0.94 * sk);
    fs(g, p, F.c(sp.c), 0);
    g.save(); g.clip(p);
    if (k === 'trainer') { fs(g, rrect(-13, 18, 26, 18, 6), F.c(sp.toe || sp.stripes || sp.sole || '#FFFFFF'), F.ld * 0.8); g.fillStyle = F.c(sp.sole || '#FFFFFF'); g.fillRect(-40, 41, 80, 20); polyline(g, [[-40, 41], [40, 41]], F.ld); }
    else if (k === 'dress') { g.fillStyle = F.c(sp.sole || INK); g.fillRect(-40, 44, 80, 12); }
    g.restore(); strokeP(g, p, F.lw / sk);
    g.restore();
  }
  function armHiddenBack(A, t) {   // the forearm crosses in front of the body: from behind only the upper arm shows
    const hw = (t.hw || 80);
    return Math.abs(A.Wr[0]) < hw - 6 && Math.abs(A.Wr[0]) < Math.abs(A.E[0]) - 8 && A.Wr[1] > -272 && A.Wr[1] < (t.hem || 0) + 24;
  }
  function upperArmBack(F, A, t, clipped) {
    const g = F.g, Eb = [A.E[0] + Math.sign(A.E[0] || 1) * 12, A.E[1] - 4], Eo = along(Eb, angOf(A.S, Eb), 6);
    if (t.sleeve === 'short') {
      const sv = sleeveShort(A.S, A.E, t);
      tube(g, [sv.M, Eo], t.arm, F.skinC, F.lw);
      if (clipped) { g.save(); g.clip(clipped, 'evenodd'); g.lineWidth = F.lw * 2; g.strokeStyle = INK; g.stroke(sv.p); g.restore(); } else strokeP(g, sv.p, F.lw * 2);
      g.fillStyle = F.c(t.c); g.fill(sv.p);
      { const b = bandPts(A.S, sv.M, 9, 0, t.sleeveW / 2 + 1); polyline(g, [b[0], b[3]], F.ld); }
      return;
    }
    const pts = [A.S, Eo];
    if (clipped) { g.save(); g.clip(clipped, 'evenodd'); tubeInk(g, pts, t.arm, F.lw); g.restore(); } else tubeInk(g, pts, t.arm, F.lw);
    tubeFill(g, pts, t.arm, F.c(t.c));
  }
  function backNeck(F, w, y, collar) {   // the nape above a back neckline, which sits higher than the front one
    const g = F.g, u = new Path2D(); u.moveTo(-w, -300); u.lineTo(-w, y); u.quadraticCurveTo(0, y + 7, w, y); u.lineTo(w, -300); u.closePath();
    g.fillStyle = F.skinC; g.fill(u);
    polyline(g, [[-w, -282], [-w, y]], F.lw * 0.8); polyline(g, [[w, -282], [w, y]], F.lw * 0.8);
    if (collar !== false) polyline(g, quadPts([-w - 2, y], [0, y + 9], [w + 2, y], 8), F.lw * 0.8);
  }
  function hemLine(F, t, y) { const g = F.g; g.save(); g.clip(F.torsoP); polyline(g, [[-t.hw - 5, y], [t.hw + 5, y]], F.ld); g.restore(); }
  function collarBand(F, col, w, y0, h) { const p = new Path2D(); p.moveTo(-w, y0); p.quadraticCurveTo(0, y0 + 10, w, y0); p.lineTo(w - 3, y0 + h); p.quadraticCurveTo(0, y0 + h + 11, -w + 3, y0 + h); p.closePath(); fs(F.g, p, col, F.lw * 0.8); return p; }
  function peplumFlare(F, t) {   // shared with the front: the flared peplum below the waist
    const g = F.g, c = F.c, pp = new Path2D(); pp.moveTo(-t.hw + 2, -26); pp.lineTo(t.hw - 2, -26); pp.quadraticCurveTo(t.hw + 16, 4, t.hw + 30, 40);
    for (let i = 0; i < 4; i++) { const x0 = t.hw + 30 - i * (2 * t.hw + 60) / 4, x1 = x0 - (2 * t.hw + 60) / 4; pp.quadraticCurveTo((x0 + x1) / 2, 58, x1, 40); }
    pp.quadraticCurveTo(-t.hw - 16, 4, -t.hw + 2, -26); pp.closePath();
    fs(g, pp, c(t.c), 0); g.save(); g.clip(pp); if (t.motif) motif(g, c(t.motif), -t.hw - 40, -30, 2 * t.hw + 80, 100, 'ring', 30); g.fillStyle = c(t.sh); g.fill(P([[-t.hw - 40, -30], [-t.hw + 10, -30], [-t.hw - 4, 70], [-t.hw - 40, 70]])); g.restore(); strokeP(g, pp, F.lw);
    [-36, 0, 36].forEach(x => polyline(g, [[x, -20], [x * 1.3, 40]], F.ld * 0.8));
  }
  function torsoBack(F, t) {   // torso detail space, seen from behind (the character's left is on screen left)
    const g = F.g, lw = F.lw, ld = F.ld, c = F.c, ch = F.ch, body = F.torsoP, k = t.k;
    const printK = { buba: ['dot', 36], peplum: ['ring', 30], bubu: ['dot', 40], agbada: ['ring', 46] }[k];
    if (t.motif && printK) { g.save(); g.clip(body); motif(g, c(t.motif), -t.hw - 10, -250, 2 * t.hw + 20, 280, printK[0], printK[1]); g.restore(); }
    const wrinkles = () => [[-50, -140, -56, -50], [52, -130, 58, -40]].forEach(([x0, y0, x1, y1]) => polyline(g, [[x0, y0], [x1, y1]], ld * 0.75));
    if (k === 'hoodie') {   // the hood lies on the shoulders, hanging down the back
      backNeck(F, 22, -266, false);
      hemLine(F, t, t.hem - 22);
      const hood = spl([[-74, -206, 1], [-86, -240], [-72, -270], [-40, -286], [0, -291], [40, -286], [72, -270], [86, -240], [74, -206, 1], [60, -178], [32, -160], [0, -154], [-32, -160], [-60, -178]], true, 0.9);
      fs(g, hood, c(t.c), lw);
      g.save(); g.clip(hood); g.fillStyle = c(t.sh); g.fill(spl([[-100, -196], [-40, -182], [40, -182], [100, -196], [100, -130], [-100, -130]], true)); g.restore(); strokeP(g, hood, lw);
      polyline(g, quadPts([0, -288], [1, -220], [0, -156], 6), ld);
      polyline(g, quadPts([-46, -278], [0, -266], [46, -278], 8), ld);
    } else if (k === 'shirt' || k === 'buttonshirt' || k === 'schoolshirt') {
      backNeck(F, k === 'shirt' ? 18 : 19, -262, false);
      if (ch.lanyard) tube(g, quadPts([-30, -266], [0, -256], [30, -266], 6), 5.5, c(ch.lanyard), ld * 0.55);
      collarBand(F, c(t.c), 38, -268, 15);
      polyline(g, quadPts([-72, -212], [0, -198], [72, -212], 8), ld * 0.75);
      polyline(g, [[0, -198], [0, -172]], ld * 0.75);
      wrinkles();
      if (k === 'shirt' && ch.belt) {
        const belt = new Path2D(); belt.moveTo(-t.hw - 1, -14); belt.quadraticCurveTo(0, -10, t.hw + 1, -14); belt.lineTo(t.hw + 1, 6); belt.quadraticCurveTo(0, 10, -t.hw - 1, 6); belt.closePath();
        fs(g, belt, c(ch.belt), lw * 0.8); [-40, 0, 40].forEach(x => fs(g, rrect(x - 4, -16, 8, 24, 2), c(ch.belt), ld * 0.6));
      }
    } else if (k === 'tee') {
      backNeck(F, 22, -264, true); polyline(g, quadPts([-36, -262], [0, -244], [36, -262], 8), ld);
    } else if (k === 'cardigan') {
      backNeck(F, 17, -262, true); polyline(g, quadPts([-30, -262], [0, -242], [30, -262], 8), ld); hemLine(F, t, t.hem - 16);
    } else if (k === 'jacket' || k === 'labcoat') {
      backNeck(F, 18, -264, false); collarBand(F, c(t.c), 44, -272, 22);
      polyline(g, [[0, -238], [0, k === 'labcoat' ? t.hem : t.hem]], ld);
      if (k === 'jacket') hemLine(F, t, t.hem - 18);
      else { fs(g, rrect(-42, -82, 84, 16, 4), c(t.c), lw * 0.7); [-30, 30].forEach(x => fs(g, circ(x, -74, 4), c(t.sh), ld * 0.7)); }
    } else if (k === 'buba') {
      backNeck(F, 24, -264, false);
      const band = new Path2D(); band.moveTo(-30, -266); band.quadraticCurveTo(0, -252, 30, -266); band.lineTo(44, -266); band.quadraticCurveTo(0, -236, -44, -266); band.closePath();
      fs(g, band, c(t.trim || t.sh), lw * 0.8);
      if (ch.beads) quadPts([-27, -262], [0, -248], [27, -262], 7).forEach(q => fs(g, circ(q[0], q[1] - 2, 5.5), c(ch.beads), ld * 0.65));
      if (t.sash) {   // the ipele crosses the back from the same shoulder to the other hip
        const sp = P([[-34, -262], [-70, -236], [t.hw - 4, t.hem - 30], [t.hw - 4, t.hem - 70]]); g.save(); g.clip(body); fs(g, sp, c(t.sash), lw * 0.8);
        if (t.sashMotif) { g.save(); g.clip(sp); motif(g, c(t.sashMotif), -t.hw, -270, 2 * t.hw, 300, 'dot', 26); g.restore(); strokeP(g, sp, lw * 0.8); }
        g.restore();
      }
      hemLine(F, t, t.hem - 16); wrinkles();
    } else if (k === 'agbada') {
      backNeck(F, 23, -264, false); polyline(g, quadPts([-27, -264], [0, -246], [27, -264], 8), 3.4, c(t.thread || INK)); polyline(g, quadPts([-25, -264], [0, -252], [25, -264], 8), lw * 0.8);
      [-1, 1].forEach(s => polyline(g, quadPts([s * 70, -230], [s * 84, -120], [s * 96, -10], 6), ld));
    } else if (k === 'peplum') {
      backNeck(F, 24, -264, true); peplumFlare(F, t);
    } else if (k === 'bubu') {
      backNeck(F, 24, -264, false);
      const yoke = new Path2D(); yoke.moveTo(-46, -266); yoke.quadraticCurveTo(0, -252, 46, -266); yoke.quadraticCurveTo(42, -228, 0, -216); yoke.quadraticCurveTo(-42, -228, -46, -266); yoke.closePath();
      fs(g, yoke, c(t.trim || t.sh), lw * 0.8); polyline(g, quadPts([-26, -262], [0, -250], [26, -262], 6), lw * 0.8);
    } else if (k === 'kaftan') {
      backNeck(F, 22, -264, true); if (t.thread) tubeFill(g, quadPts([-34, -266], [0, -250], [34, -266], 10), 5, c(t.thread));
      polyline(g, quadPts([-24, -264], [0, -255], [24, -264], 8), lw * 0.8); wrinkles();
    } else if (k === 'gown') {
      backNeck(F, 20, -264, false); tube(g, quadPts([-44, -266], [0, -250], [44, -266], 8), 16, c(t.stole || C.gold), ld);
      const hood = P([[-58, -252], [58, -252], [0, -116]]); fs(g, hood, c(t.c), lw * 0.85); g.save(); g.clip(hood); polyline(g, [[-40, -246], [0, -150], [40, -246]], 6, c(t.stole || C.gold)); g.restore(); strokeP(g, hood, lw * 0.85);
    } else if (k === 'dashiki') {   // the back has its own smaller embroidered panel at the neck
      backNeck(F, 23, -264, false);
      const pn = new Path2D(); pn.moveTo(-48, -266); pn.quadraticCurveTo(0, -254, 48, -266); pn.lineTo(38, -238); pn.lineTo(0, -194); pn.lineTo(-38, -238); pn.closePath();
      fs(g, pn, c(t.panel || INK), lw * 0.8);
      if (t.motif) { g.save(); g.clip(pn); [0, 1].forEach(j => polyline(g, [[-42 + j * 9, -252], [0, -206 + j * 16], [42 - j * 9, -252]], 3.2, c(t.motif))); for (let i = -2; i <= 2; i++) { g.fillStyle = c(t.motif); g.fill(circ(i * 13, -244 + Math.abs(i) * 3, 3)); } g.restore(); }
      polyline(g, quadPts([-25, -264], [0, -255], [25, -264], 8), lw * 0.8);
    } else {
      backNeck(F, 20, -262, true); hemLine(F, t, t.hem - 16);
    }
  }
  // hair and headwraps from behind (head space, R = 100, already mirrored): COVER over the back of the head, OVER for what the front view
  // had behind the head (a bun, puffs, the gele's fan, wings and lobes, braids), which is now in front of it
  const NAPE = [[62, 68], [32, 75], [0, 78], [-32, 75], [-62, 68]];
  function backCap(g, F, hr, outer, nape) {
    const p = spl(outer.concat(nape || NAPE), true, 0.9);
    fs(g, p, F.c(hr.c), F.lw);
    g.save(); g.clip(p);
    if (hr.temples) { g.fillStyle = F.c(hr.temples); [-1, 1].forEach(s => g.fill(P([[s * 120, -64], [s * 84, -54], [s * 80, 60], [s * 120, 60]]))); }
    if (hr.hi) { g.strokeStyle = F.c(hr.hi); g.lineWidth = F.ld * 0.9; [[[-46, -84], [-14, -96], [16, -94]], [[34, -62], [58, -44]], [[-58, -14], [-40, 4]]].forEach(q => g.stroke(spl(q, false))); }
    g.restore(); strokeP(g, p, F.lw);
    return p;
  }
  const CAP_LOW = [[-93, 50, 1], [-102, 12], [-104, -26], [-96, -70], [-64, -102], [0, -114], [64, -102], [96, -70], [104, -26], [102, 12], [93, 50, 1]];
  const CAP_HIGH = [[-93, 50, 1], [-102, 12], [-104, -40], [-102, -92], [-92, -128], [-56, -140], [0, -143], [56, -140], [92, -128], [102, -92], [104, -40], [102, 12], [93, 50, 1]];
  function wrapBack(g, F, hr, outer, folds) {   // a headwrap's back: down to the nape, the shade, the print, the folds gathered to the tuck
    const p = spl(outer.concat([[58, 62], [0, 58], [-58, 62]]), true, 0.9);
    fs(g, p, F.c(hr.c), 0);
    g.save(); g.clip(p); g.fillStyle = F.c(hr.sh); g.fill(spl([[60, -190], [126, -110], [124, 40], [88, 20], [86, -90]], true));
    if (hr.motif) motif(g, F.c(hr.motif), -130, -230, 260, 270, 'dot', 32);
    g.restore(); strokeP(g, p, F.lw);
    (folds || [[[-106, 0], [-52, -4], [-4, 6]], [[-92, -104], [-44, -60], [-2, 0]], [[100, -84], [50, -40], [10, 2]], [[26, -150], [22, -80], [8, -4]]]).forEach(q => strokeP(g, spl(q, false), F.ld));
    return p;
  }
  const HAIR_BACK = {
    short: (g, hr, F) => { backCap(g, F, hr, hr.top === 'high' ? CAP_HIGH : CAP_LOW); if (hr.top === 'high') { g.save(); g.strokeStyle = F.c(hr.hi || hr.c); g.lineWidth = F.ld * 0.85; [[-62, -122], [-22, -130], [20, -130], [60, -122]].forEach(([x, y]) => { const q = new Path2D(); q.arc(x, y + 8, 9, PI * 1.1, PI * 1.9); g.stroke(q); }); g.restore(); } },
    side: (g, hr, F) => {   // bald on top, short at the sides: from behind a low fringe hugging the nape, thin up past the ears
      const p = spl([[-100, -40], [-104, -10], [-100, 24], [-90, 52], [-62, 70], [0, 78], [62, 70], [90, 52], [100, 24], [104, -10], [100, -40],
        [93, -34], [90, 8], [70, 42], [34, 60], [0, 64], [-34, 60], [-70, 42], [-90, 8], [-93, -34]], true, 0.9);
      fs(g, p, F.c(hr.c), F.lw);
      if (hr.hi) { g.save(); g.clip(p); g.strokeStyle = F.c(hr.hi); g.lineWidth = F.ld * 0.9; [[[-96, 4], [-90, 22]], [[-40, 66], [-28, 72]], [[26, 68], [40, 72]], [[90, 18], [96, 34]]].forEach(q => g.stroke(P(q, false))); g.restore(); }
    },
    boss: (g, hr, F) => {   // hair on top in front, so a full cover from behind, grey with its lighter streaks
      const p = backCap(g, F, Object.assign({}, hr, { hi: null }), CAP_LOW);
      g.save(); g.clip(p); g.strokeStyle = F.c(hr.hi || hr.c); g.lineWidth = F.ld; [[[-60, -84], [-20, -94], [16, -90]], [[30, -70], [64, -52]], [[-70, -20], [-44, 0]], [[40, 10], [64, 28]]].forEach(q => g.stroke(spl(q, false)));
      g.fillStyle = F.c(hr.sh || hr.c); g.fill(spl([[-110, 40], [0, 58], [110, 40], [110, 90], [-110, 90]], true)); g.restore(); strokeP(g, p, F.lw);
    },
    bun: (g, hr, F) => backCap(g, F, hr, CAP_LOW),
    puffs: (g, hr, F) => backCap(g, F, hr, CAP_LOW),
    braids: (g, hr, F) => backCap(g, F, hr, CAP_LOW),
    curly: (g, hr, F) => {
      const r = rng('curlsBack'), cs = [];
      for (let i = 0; i <= 16; i++) { const a = PI * (0.86 + 1.28 * i / 16); cs.push([Math.cos(a) * 98, -30 + Math.sin(a) * 98, 22 + r() * 6]); }
      [[-82, 34], [-58, 56], [-28, 66], [0, 70], [28, 66], [58, 56], [82, 34]].forEach(([x, y]) => cs.push([x, y, 19 + r() * 4]));
      cs.push([0, -64, 74], [0, 4, 72], [-52, -16, 54], [52, -16, 54]);
      g.strokeStyle = INK; g.lineWidth = F.lw * 2; cs.forEach(q => g.stroke(circ(q[0], q[1], q[2])));
      g.fillStyle = F.c(hr.c); cs.forEach(q => g.fill(circ(q[0], q[1], q[2])));
      g.strokeStyle = F.c(hr.hi || hr.c); g.lineWidth = F.ld * 0.9;
      cs.slice(0, 22).forEach((q, i) => { if (i % 2) return; const p = new Path2D(); p.arc(q[0] * 0.82, q[1] * 0.82 - 4, q[2] * 0.45, 0.6, 2.6); g.stroke(p); });
    },
    cap: (g, hr, F) => {   // the back of a cap: the crown, its seams, the strap opening
      g.save(); g.translate(0, -9);
      const crown = spl([[-101, -26, 1], [-100, -70], [-74, -108], [0, -124], [74, -108], [100, -70], [101, -26, 1], [40, -16], [0, -14], [-40, -16]], true, 0.9);
      fs(g, crown, F.c(hr.c), F.lw);
      g.save(); g.clip(crown); g.fillStyle = F.c(hr.sh); g.fill(spl([[40, -116], [92, -86], [104, -30], [70, -30], [64, -90]], true)); g.restore(); strokeP(g, crown, F.lw);
      [[[0, -122], [-34, -90], [-56, -26]], [[0, -122], [34, -90], [56, -26]]].forEach(q => strokeP(g, spl(q, false), F.ld));
      fs(g, circ(0, -124, 7), F.c(hr.c), F.ld);
      const arch = new Path2D(); arch.moveTo(-24, -15); arch.lineTo(-24, -36); arch.quadraticCurveTo(-24, -56, 0, -56); arch.quadraticCurveTo(24, -56, 24, -36); arch.lineTo(24, -15); arch.closePath();
      fs(g, arch, F.skinC, F.ld); fs(g, rrect(-32, -30, 64, 12, 4), F.c(hr.sh), F.ld * 0.9);
      g.restore();
    },
    bucket: (g, hr, F, ch) => hair(g, ch, F, false),
    headwrap: (g, hr, F) => {
      wrapBack(g, F, hr, [[-90, 64, 1], [-108, 20], [-112, -22], [-113, -72], [-98, -130], [-58, -166], [0, -178], [58, -166], [98, -130], [113, -72], [112, -22], [108, 20], [90, 64, 1]]);
      [ell(-8, 6, 17, 11, -0.4), ell(14, 8, 15, 10, 0.5)].forEach(q => { fs(g, q, F.c(hr.c), F.lw * 0.85); });
    },
    gele: (g, hr, F) => wrapBack(g, F, hr, [[-90, 64, 1], [-110, 20], [-114, -28], [-114, -70], [-100, -116], [-54, -140], [0, -146], [56, -140], [100, -116], [114, -70], [114, -28], [110, 20], [90, 64, 1]], [[[-106, 0], [-50, -6], [-2, 8]], [[104, -10], [50, -12], [6, 6]]]),
    gele2: (g, hr, F) => wrapBack(g, F, hr, [[-90, 64, 1], [-110, 20], [-114, -28], [-114, -72], [-100, -124], [-56, -152], [0, -158], [56, -152], [100, -124], [114, -72], [114, -28], [110, 20], [90, 64, 1]]),
    gele3: (g, hr, F) => wrapBack(g, F, hr, [[-90, 64, 1], [-110, 20], [-114, -28], [-114, -66], [-100, -110], [-56, -132], [0, -138], [56, -132], [100, -110], [114, -66], [114, -28], [110, 20], [90, 64, 1]], [[[-106, 0], [-50, -6], [-2, 8]], [[104, -10], [50, -12], [6, 6]]]),
    twist: (g, hr, F) => {
      const p = spl([[-90, 64, 1], [-108, 20], [-112, -30], [-112, -80], [-104, -150], [-70, -200], [0, -214], [70, -200], [104, -150], [112, -80], [112, -30], [108, 20], [90, 64, 1], [58, 62], [0, 58], [-58, 62]], true, 0.9);
      fs(g, p, F.c(hr.c), 0);
      const bands = [[-150, -40, 80, -180], [-150, 30, 150, -100], [-60, 60, 160, -20]];
      g.save(); g.clip(p); g.fillStyle = F.c(hr.band || INK); bands.forEach(([x0, y0, x1, y1]) => g.fill(P([[x0, y0], [x1, y1], [x1, y1 + 35], [x0, y0 + 35]])));
      g.fillStyle = F.c(hr.sh); g.fill(spl([[70, -210], [124, -140], [124, 40], [94, 20], [92, -120]], true));
      bands.forEach(([x0, y0, x1, y1]) => { polyline(g, [[x0, y0], [x1, y1]], F.ld); polyline(g, [[x0, y0 + 35], [x1, y1 + 35]], F.ld); }); g.restore(); strokeP(g, p, F.lw);
      fs(g, spl([[86, -176], [124, -196], [136, -168], [110, -148]], true), F.c(hr.c), F.lw * 0.85);
    },
  };
  const HAIR_BACK_OVER = {
    bun: (g, hr, F) => { const b = circ(0, -100, 33); fs(g, b, F.c(hr.c), F.lw); g.save(); g.clip(b); g.fillStyle = F.c(hr.sh); g.fill(circ(12, -92, 26)); g.restore(); strokeP(g, b, F.lw); polyline(g, quadPts([-20, -106], [2, -84], [24, -104], 6), F.ld); },
    puffs: (g, hr, F, ch) => hair(g, ch, F, true),
    braids: (g, hr, F, ch) => {
      if (hr.style === 'bun') return hair(g, ch, F, true);
      const col = F.c(hr.c), hi = F.c(hr.hi || hr.c), strands = [];
      for (let i = -4; i <= 4; i++) strands.push(quadPts([i * 19, 24 + Math.abs(i) * 3], [i * 23, 110], [i * 25 + 4, 200 - Math.abs(i) * 7], 10));
      g.strokeStyle = INK; g.lineWidth = 15 + F.lw * 2; strands.forEach(p => g.stroke(P(p, false)));
      g.strokeStyle = col; g.lineWidth = 15; strands.forEach(p => g.stroke(P(p, false)));
      g.strokeStyle = hi; g.lineWidth = F.ld * 0.7; strands.forEach(p => { for (let k = 2; k < p.length - 1; k++) { const a = p[k], b = p[k + 1], l = dist(a, b) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; g.stroke(P([[a[0] - d[1] * 5, a[1] + d[0] * 5 - 4], [a[0] + d[1] * 5, a[1] - d[0] * 5 + 4]], false)); } });
    },
    gele: (g, hr, F, ch) => { hair(g, ch, F, true); fs(g, ell(14, -88, 24, 15), F.c(hr.hi || hr.c), F.lw * 0.85); [-1, 1].forEach(s => fs(g, P([[14 + s * 8, -80], [14 + s * 22, -52], [14 + s * 10, -48]]), F.c(hr.c), F.lw * 0.7)); },
    gele2: (g, hr, F, ch) => hair(g, ch, F, true),
    gele3: (g, hr, F, ch) => { hair(g, ch, F, true); fs(g, ell(0, -112, 22, 16), F.c(hr.hi || hr.c), F.lw * 0.85); },
  };
  function drawHeadBack(g, ch, F, o) {   // head space, R = 100: the back of the head, no face
    g.save(); g.scale(-1, 1);
    const hr = ch.hair, k = hr && hr.k;
    if (ch.beard) [-1, 1].forEach(s => fs(g, ell(s * 88, 50, 9, 19, s * 0.35), F.c(ch.beard), F.lw));   // a beard: a sliver at the jaw edges
    [-1, 1].forEach(s => fs(g, ell(s * 99, 12, 11, 20), F.skinC, F.lw));   // the ears stand out from behind
    fs(g, circ(0, 0, 100), F.skinC, F.lw);
    if (k && HAIR_BACK[k]) HAIR_BACK[k](g, hr, F, ch);
    else if (hr && k !== 'curl') backCap(g, F, hr, CAP_LOW);
    if (ch.hat) hat(g, ch, F);
    if (ch.earrings) earrings(g, ch.earrings, F);
    if (ch.hoops) hoops(g, ch.hoops, F);
    if (ch.studs) studs(g, ch.studs, F);
    if (k && HAIR_BACK_OVER[k]) HAIR_BACK_OVER[k](g, hr, F, ch);
    if (o.headset) { const band = quadPts([-106, -8], [0, -158], [106, -8], 16); strokeP(g, P(band, false), 13 + F.lw * 2); strokeP(g, P(band, false), 13, F.c(C.headset)); [-1, 1].forEach(s => fs(g, rrect(s * 104 - 15, -16, 30, 50, 12), F.c(C.headsetCup), F.lw)); }
    if (o.sweat > 0) sweatDrops(g, F, { fx: 0 }, o.sweat, o.sweatPhase, 3);
    g.restore();
  }

  // ---- the apron (holding 'apron', outfit 'apron' or the token '.apron'): somebody else's, with a name badge that isn't yours
  function apronDraw(F, t, pose, back) {   // torso detail space
    const g = F.g, col = F.c(F.ch.apron), sh = F.c(F.ch.apronSh || C.apronSh), lw = F.lw, ld = F.ld, hw = t.hw, hemY = pose.sit ? 34 : 112;
    if (back) {
      tube(g, quadPts([-34, -264], [0, -254], [34, -264], 6), 8, col, ld);
      tube(g, [[-hw - 2, -98], [hw + 2, -98]], 10, col, ld);
      [-1, 1].forEach(s => tube(g, [[s * 4, -94], [s * 16, -50 + s * 4]], 9, col, ld));
      [-1, 1].forEach(s => fs(g, ell(s * 17, -101, 17, 10, s * 0.35), col, ld));
      fs(g, rrect(-8, -110, 16, 18, 5), sh, ld);
      return;
    }
    [-1, 1].forEach(s => tube(g, [[s * 29, -224], [s * 31, -264]], 8, col, ld));
    const p = P([[-36, -230], [36, -230], [44, -102], [hw - 2, -102], [hw + 6, hemY], [-hw - 6, hemY], [-hw + 2, -102], [-44, -102]]);
    fs(g, p, col, 0); g.save(); g.clip(p); g.fillStyle = sh; g.fill(P([[-hw - 20, -240], [-hw + 22, -240], [-hw + 10, hemY + 10], [-hw - 20, hemY + 10]])); g.restore(); strokeP(g, p, lw);
    fs(g, P([[-hw + 1, -108], [hw - 1, -108], [hw - 1, -94], [-hw + 1, -94]]), col, ld);
    fs(g, ell(hw + 6, -100, 12, 8, 0.4), col, ld); tube(g, [[hw + 4, -96], [hw + 12, -66]], 7, col, ld);
    if (!pose.sit) { const pk = rrect(-44, -30, 88, 50, 6); fs(g, pk, col, ld); polyline(g, [[0, -30], [0, 20]], ld * 0.9); }
    fs(g, rrect(4, -212, 32, 18, 3), F.c('#FFFFFF'), ld * 0.85); g.fillStyle = F.c(C.badgeRed); g.fillRect(5.5, -210.5, 29, 5); polyline(g, [[10, -199], [28, -199]], 2.2, '#8C939A');
  }

  // ---- layers: opts.alpha < 1 fades the figure as one layer (no see-through overlaps); opts.silhouette paints it flat in that colour
  // (opts.silhouetteMix 0..1 blends from the full colours to the silhouette). Drawn on an offscreen canvas the size of the figure's box.
  const LAYERS = []; let layerDepth = 0;
  function layerCanvas(w, h) {
    let cv = LAYERS[layerDepth];
    if (!cv) { const W0 = Math.max(64, w), H0 = Math.max(64, h); cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W0, H0) : Object.assign(document.createElement('canvas'), { width: W0, height: H0 }); LAYERS[layerDepth] = cv; }
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    return cv;
  }
  function shadowOnto(lg, S, col, path) { const M = lg.getTransform(), g = S.g; g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e + S.dx, M.f + S.dy); g.globalAlpha *= S.alpha; g.fillStyle = col; g.fill(path); g.restore(); }
  function layered(g, who, opts) {
    const a = opts.alpha == null ? 1 : clamp(+opts.alpha || 0, 0, 1), sil = opts.silhouette === true ? C.silhouette : opts.silhouette, mixK = opts.silhouetteMix == null ? 1 : clamp(opts.silhouetteMix, 0, 1);
    const M = g.getTransform(), cw = g.canvas.width, chh = g.canvas.height, bw0 = buildWho(who, opts), s0 = (opts.scale || 1) * ((bw0.ch && bw0.ch.h) || 1);
    let x = opts.x || 0, y = opts.y || 0;
    if (opts.seatAt) { const sa = Array.isArray(opts.seatAt) ? opts.seatAt : [opts.seatAt.x, opts.seatAt.y]; x = sa[0]; y = opts.y != null ? opts.y : sa[1] + 224 * s0; }
    const pz = typeof opts.pose === 'string' ? opts.pose : '', sc = s0 * 1.1;
    const box = bw0.newborn ? [-400, -500, 400, 120] : /^lie/.test(pz) ? [-760, -780, 760, 160] : (pz === 'carry_pile' || opts.pile) ? [-600, -1950, 600, 130] : [-640, -1280, 640, 130];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].forEach(([bx, by]) => { const q = M.transformPoint(new DOMPoint(x + bx * sc, y + by * sc)); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(cw, Math.ceil(x1) + 2); y1 = Math.min(chh, Math.ceil(y1) + 2);
    const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0), cv = layerCanvas(bw, bh), lg = cv.getContext('2d');
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalAlpha = 1; lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, bw, bh);
    lg.setTransform(M.a, M.b, M.c, M.d, M.e - x0, M.f - y0); lg.lineCap = 'round'; lg.lineJoin = 'round';
    const inner = Object.assign({}, opts, { _inLayer: true });
    if (sil && opts.shadow) inner._shadowTo = { g, dx: x0, dy: y0, alpha: a };
    let out; layerDepth++;
    try { out = figure(lg, who, inner); } finally { layerDepth--; }
    if (sil && mixK > 0) { lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-atop'; lg.globalAlpha = mixK; lg.fillStyle = sil; lg.fillRect(0, 0, bw, bh); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; }
    if (a > 0 && x1 > x0 && y1 > y0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= a; g.drawImage(cv, 0, 0, bw, bh, x0, y0, bw, bh); g.restore(); }
    for (const k in out) { const v = out[k]; if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'number') out[k] = [v[0] + x0, v[1] + y0]; }   // measured on the layer: back to the canvas
    return out;
  }

  // ---- the pile carried above the head (pose 'carry_pile'): opts.pile(g, x, y, w) draws it in the caller's space, (x, y) its bottom centre
  // on the head, w its width; without it, POV.pile (a stack of boxes). It wobbles with phase. Anchors add pileTop when the default pile is used.
  function drawPile(F, pr, lean, T) {
    const g = F.g, at = T(pr.at), M = g.getTransform(), iM = F.M0.inverse();
    const toW = p => iM.transformPoint(M.transformPoint(new DOMPoint(p[0], p[1])));
    const c0 = toW(at), ca = toW([at[0] - pr.w / 2, at[1]]), cb = toW([at[0] + pr.w / 2, at[1]]), ww = Math.hypot(cb.x - ca.x, cb.y - ca.y);
    g.save(); g.setTransform(F.M0); g.translate(c0.x, c0.y); g.rotate((pr.wob || 0) * Math.sign(cb.x - ca.x || 1)); g.translate(-c0.x, -c0.y);
    let top;
    if (typeof F.opts.pile === 'function') F.opts.pile(g, c0.x, c0.y, ww);
    else { top = PROPS.pile(g, c0.x, c0.y, { w: ww, tint: F.tint, phase: F.opts.phase }); const q = g.getTransform().transformPoint(new DOMPoint(c0.x, top)); F.pileTop = [q.x, q.y]; }
    g.restore();
  }
  PROPS.pile = function (g, x, y, o) {   // a teetering stack of boxes; x, y = its bottom centre, o.w its width; returns the y of its top
    o = o || {}; const w = o.w || 230, s = w / 230, lw = (o.lw || LW.figure * 0.85 * s) / s, ph = o.phase || 0, ld = LW.detail * s / s;
    g.save(); g.translate(x, y); g.scale(s, s);
    const boxes = [[0, 230, 84, 0], [10, 196, 70, 0.035], [-12, 214, 78, -0.03], [8, 172, 66, 0.03], [-6, 128, 58, -0.04]];
    let yy = 0;
    boxes.forEach(([dx, bw, bh, a], i) => {
      const sw = Math.sin(TAU * ph + i * 0.7) * 0.012 * i, hw = bw / 2, d = 14;
      g.save(); g.translate(dx, yy); g.rotate(a + sw);
      const front = P([[-hw, -bh], [hw - d, -bh], [hw - d, 0], [-hw, 0]]), top = P([[-hw, -bh], [-hw + d, -bh - d * 0.8], [hw, -bh - d * 0.8], [hw - d, -bh]]), side = P([[hw - d, -bh], [hw, -bh - d * 0.8], [hw, -d * 0.8], [hw - d, 0]]);
      fs(g, front, tc(o, C.box), lw); fs(g, side, tc(o, C.boxSh), lw); fs(g, top, tc(o, C.boxTop), lw);
      fs(g, P([[-14, -bh], [8, -bh], [8, -bh + 24], [-14, -bh + 24]]), tc(o, C.tape), ld * 0.8);
      if (i % 2) polyline(g, [[-hw + 14, -bh * 0.45], [-hw + 44, -bh * 0.45]], ld, tc(o, C.boxSh));
      g.restore(); yy -= bh + d * 0.4;
    });
    g.restore();
    return y + yy * s;
  };
  PROPS.cash = function (g, x, y, o) {   // a fan of banknotes held by one end; x, y = the grip, o.a its angle, o.n how many (no currency marks)
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s, n = o.n || 3, ld = LW.detail / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i - (n - 1) / 2) * 0.24);
      const b = rrect(-27, -112, 54, 118, 5); fs(g, b, tc(o, C.cash), lw);
      strokeP(g, rrect(-20, -104, 40, 102, 3), ld * 0.8, tc(o, C.cashSh)); strokeP(g, ell(0, -54, 11, 17), ld * 0.9, tc(o, C.cashInk));
      [[-12, -92], [12, -16]].forEach(([cx, cy]) => { g.fillStyle = tc(o, C.cashSh); g.fill(circ(cx, cy, 4.5)); });
      g.restore();
    }
    g.restore();
  };
  PROPS.pen = function (g, x, y, o) {   // a ballpoint, tip toward -y; x, y = the grip
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.8) / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    fs(g, P([[-5, 30], [-5, -34], [0, -46], [5, -34], [5, 30]]), tc(o, C.pen), lw); fs(g, rrect(-5.5, 14, 11, 18, 3), tc(o, C.penCap), lw * 0.8);
    g.restore();
  };
  // a sleeper's Zs, rising and drifting from x, y and fading; t in seconds loops them (period o.period, default 2.4 s); o.s size, o.dir (1 = drift right)
  function zzz(g, x, y, t, o) {
    o = o || {}; const s = o.s || 1, n = o.n || 3, per = o.period || 2.4, dir = o.dir || 1, lw = o.lw || LW.figure * 0.75 * s, fill = o.fill || C.zFill;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const k = t == null ? (i + 0.5) / n : (((t / per + i / n) % 1) + 1) % 1, al = t == null ? 1 : k < 0.15 ? k / 0.15 : k > 0.72 ? Math.max(0, (1 - k) / 0.28) : 1;
      if (al <= 0) continue;
      const zx = x + dir * (k * 120 + Math.sin(k * 7 + i * 2) * 8) * s, zy = y - k * 210 * s, h = (11 + 17 * k) * s, w = h * 0.86, th = Math.max(3.5 * s, h * 0.27);
      const p = new Path2D(); p.moveTo(-w, -h); p.lineTo(w, -h); p.lineTo(w, -h + th); p.lineTo(-w + th * 2.2, h - th); p.lineTo(w, h - th); p.lineTo(w, h); p.lineTo(-w, h); p.lineTo(-w, h - th); p.lineTo(w - th * 2.2, -h + th); p.lineTo(-w, -h + th); p.closePath();
      g.save(); g.globalAlpha *= al; g.translate(zx, zy); g.rotate(-0.18 * dir); fs(g, p, fill, lw); g.restore();
    }
    g.restore();
  }

  // ---- arms only, over any pose (opts.arms): 'folded' (forearms crossed, one hand on the other arm, the other tucked under), 'akimbo'
  const ARMS = {
    folded: () => ({ armL: { ik: [35, -132], bend: 1, ul: 0.78, fl: 1.25, hand: 'none', wk: 1 }, armR: { ik: [-31, -153], bend: -1, ul: 0.78, fl: 1.24, hand: 'hold', flip: 1, hrot: 0.5, wk: 1 } }),
    akimbo: p => HOLD2.akimbo(p),
  };
  Object.assign(HOLD, {
    // handing over banknotes, arm out
    money_out: p => ({ armR: { ik: [176, -176], bend: 1, ul: 0.95, hand: 'hold', flip: 1, hrot: -0.35 }, prop: { k: 'cash', hand: 'R', along: 26, off: [8, -6], a: 0.28, s: 1 } }),
    // wearing somebody else's apron; the arms are left to the pose
    apron: p => ({ apron: true }),
    // the counsellor: reading glasses on, a clipboard held up at the chest, a pen poised
    glasses_clipboard: p => ({ glasses: true, head: Object.assign({}, p.head, { nod: 0.3 }),
      armL: { ik: [-60, -118], bend: 1, fl: 0.62, hand: 'hold', flip: -1, hrot: -1.0 }, armR: { ik: [28, -172], bend: -1, fl: 0.7, hand: 'fist', flip: -1, hrot: 0.5 },
      prop: { k: 'clipboard', at: [-26, -150], a: 0.1, s: 0.95, front: true, under: 'L' }, prop2: { k: 'pen', hand: 'R', along: 10, align: true, a: 0.3, s: 1 } }),
  });
  OUTFITS.apron = ch => Object.assign({}, ch, { apron: C.apron });
  function liePose(o, side) {   // body space before the turn; the figure is laid flat with the head toward the facing side
    if (side) {   // on the side, facing us, knees drawn up a little, hands under the cheek
      return { stance: 'side', ground: false, lie: { a: PI / 2, rest: 96 }, expr: 'asleep', head: { tilt: -1.42, turn: 0.15 },
        legL: { a: 0.64, k: 0.64, foot: 0.9 }, legR: { a: 0.54, k: 0.5, foot: 0.9, z: 'back' },
        armL: { ik: [-118, -262], bend: 1, ul: 0.95, fl: 0.9, hand: 'flat', flip: 1, hrot: 0.3 }, armR: { ik: [-96, -238], bend: -1, ul: 0.95, fl: 0.9, hand: 'flat', flip: -1, hrot: -0.2, z: 'back' } };
    }
    const behind = o.hands === 'head';   // hands behind the head (the beach)
    return { stance: 'side', ground: false, lie: { a: PI / 2, rest: 100 }, toesUp: true, expr: behind ? 'serene' : 'asleep', head: { tilt: -1.2, turn: 0.1 },
      legL: { a: 0.11, k: -0.24, foot: 0 }, legR: { a: 0.15, k: -0.16, foot: 0, z: 'back' },
      armL: behind ? { ik: [-96, -318], bend: -1, hand: 'none', z: 'back' } : { ik: [-14, -100], bend: 1, fl: 0.95, hand: 'flat', flip: 1, hrot: -0.6 },
      armR: behind ? { ik: [-60, -330], bend: 1, hand: 'none', z: 'back' } : { ik: [22, -76], bend: -1, fl: 0.95, hand: 'flat', flip: -1, hrot: 0.6 } };
  }
  Object.assign(POSES, {
    // Old You: shoulders down, head pushed forward (sunk, the features low), knees soft and a little in, arms limp
    slouch: o => ({ stance: 'front', ground: true, shoulders: -14, head: { sink: 24, nod: 0.45, tilt: 0.06 },
      armL: { a: -0.0, e: 0.1, hand: 'relax', hs: 1.1 }, armR: { a: 0.0, e: -0.1, hand: 'relax', hs: 1.1 },
      legL: { a: 0.07, k: 0.15, fk: 0.955 }, legR: { a: -0.07, k: -0.15, fk: 0.955 } }),
    arms_folded: o => Object.assign({ stance: 'front' }, STAND_LEGS, ARMS.folded()),
    // the guilt aunty: a hand flat on the chest, the other arm flung up; phase sways her toward a faint; opts.fling 0..1 (0: the other arm down, a calm hand on the heart)
    hand_chest: o => {
      const fl = o.fling == null ? 1 : clamp(o.fling, 0, 1), sw = o.phase == null ? 0 : sinA(TAU * o.phase);
      return Object.assign({ stance: 'front', expr: fl > 0.5 ? 'wounded' : 'sweet', lean: (-0.03 + 0.07 * sw) * fl, head: { tilt: (-0.12 + 0.07 * sw) * fl, nod: -0.15 * fl },
        armR: { ik: [18, -150], bend: -1, ul: 1, fl: 1, hand: 'open', flip: -1, hrot: -0.15, hs: 1.12 },
        armL: { a: lerp(-0.1, -2.08, fl) - 0.1 * sw * fl, e: lerp(0.03, -0.5, fl), hand: fl > 0.3 ? 'open' : 'relax', flip: 1, hrot: -0.2 * fl, hs: 1.1 } },
      { legL: { a: -0.02 - 0.04 * fl, k: -0.1 * fl }, legR: { a: 0.02, k: 0 } });
    },
    lie: o => liePose(o, o.side || o.on === 'side'),
    lie_side: o => liePose(o, true),
    // fingers zipping the lips shut: phase 0 at the screen-left corner .. 1 zipped
    zip_mouth: o => {
      const k = clamp(o.phase == null ? 1 : o.phase, 0, 1), x = lerp(-27, 27, k);
      return Object.assign({ stance: 'front', expr: 'zipped', zip: k, head: { tilt: 0.02 },
        armL: STAND_ARML, armR: { ik: [x + 6, -287], bend: -1, ul: 0.62, fl: 0.9, hand: 'pinch', flip: 1, hrot: 0 } }, STAND_LEGS);
    },
    // arms up holding a tall stack that rests on the head; knees giving a little; phase wobbles the stack
    carry_pile: o => {
      const ph = o.phase || 0, wob = 0.035 * sinA(TAU * ph);
      return { stance: 'front', ground: true, expr: 'tired', sweat: 0.6, shoulders: 10, head: { sink: 16, nod: 0.25 }, lean: wob * 0.4,
        armL: { ik: [-122, -466], bend: -1, ul: 1.1, fl: 1.1, hand: 'flat', flip: 1, hrot: 0.25, z: 'back' }, armR: { ik: [122, -466], bend: 1, ul: 1.1, fl: 1.1, hand: 'flat', flip: -1, hrot: -0.25, z: 'back' },
        legL: { a: -0.07, k: -0.14, fk: 0.97 }, legR: { a: 0.07, k: 0.14, fk: 0.97 },
        back: [{ k: 'pile', at: [0, -470 + 16], w: 236, wob }] };
    },
    // confused: scratching the side of the head, elbow out; phase scratches
    head_scratch: o => {
      const ph = o.phase || 0, j = 6 * sinA(TAU * ph * 2);
      return Object.assign({ stance: 'front', expr: 'confused', head: { tilt: 0.08 }, armL: STAND_ARML,
        armR: { ik: [116 + j * 0.4, -404 + j], bend: 1, ul: 1, fl: 1, hand: 'relax', flip: 1, hrot: 0.9 } }, STAND_LEGS);
    },
    // explaining gently: an open palm up and forward; phase lifts it a little
    explain: o => {
      const b = 6 * sinA(TAU * (o.phase || 0));
      return Object.assign({ stance: 'front', expr: 'neutral', head: { tilt: 0.05 }, armL: STAND_ARML,
        armR: { ik: [178, -148 - b], bend: 1, ul: 0.95, fl: 0.95, hand: 'open', flip: 1, hrot: -1.25 } }, STAND_LEGS);
    },
    // sitting up in bed: torso upright, legs straight out along the mattress toward the facing side, toes up. (x, y) = where the hips meet
    // the mattress (the Sets kit's bedroom anchors.sitUp; bedroomFront with o.sitUp covers the lap and legs); or seatAt / seat like 'sit'.
    sit_up_bed: o => {
      const seat = o.seat || 0, py = -(seat + 30);
      return { stance: 'side', ground: false, pelvis: { y: py }, seatH: seat, sit: 'side', skirtK: 0.92, lean: -0.03, expr: 'surprised', head: { turn: 0.3 },
        legR: { pts: [[12, -6], [146, -4], [278, -2]], z: 'back', foot: -1.0 }, legL: { pts: [[-8, 2], [132, 6], [266, 8]], foot: -1.0 },
        armL: { ik: [112, -22], bend: 1, ul: 0.95, hand: 'flat', flip: -1, hrot: 0.5 }, armR: { ik: [-34, 14], bend: -1, ul: 1, hand: 'flat', flip: -1, hrot: -0.4, z: 'back' } };
    },
    // a polite no: the hand raised beside the shoulder, palm out, a small smile; phase shakes the head gently
    polite_no: o => Object.assign({ stance: 'front', expr: 'polite', head: { tilt: -0.03, turn: o.phase == null ? 0 : 0.22 * sinA(TAU * o.phase) }, armL: STAND_ARML,
      armR: { ik: [104, -196], bend: 1, ul: 0.95, fl: 0.85, hand: 'stop', flip: -1 } }, STAND_LEGS),
  });

  // ================================================================ I TOLD ONE PERSON additions (2026-11): the secret (a parcel with a face), the bird,
  // the ring, whisper / shh / line-up / hitchhiking, the parcel and the crate carried, and 'heroine' (a woman "you", the hero's counterpart).
  // Old ids, poses, options and props draw exactly as before.
  Object.assign(C, {
    parcelLeg: '#7A5C43', parcelShoe: '#3D3F48', parcelIn: '#7E5638', parcelBlush: '#E58E73',
    suitcase: '#7B5EA7', suitcaseSh: '#664D8C', suitcaseBand: '#F4BF54', rosette: '#3E78C4', rosetteSh: '#2F62A6', ribbon: '#E5534B', ribbonSh: '#C0423B',
    awningW: '#FFF8EC', ringBox: '#8E3B5E', ringBoxSh: '#74304C', ringBoxIn: '#F3DDE6', gem: '#DDF5FF', gemSh: '#9FD3EE', labelPaper: '#FFFDF6', stamp: '#C0364A',
    board: '#2F3138', boardSh: '#25272D', bird: '#7FB3D5', birdSh: '#6497C2', birdBelly: '#F6E7C8', beak: '#F2B134', beakSh: '#D99A22',
    crateGap: '#6E4529', fruitOrange: '#F29A3A', fruitRed: '#E5534B', leafGreen: '#6FA35A',
    herSkin: '#BD8A63', herHair: '#2A201C', herHairHi: '#5A4A42', herWrap: '#EFAE3C', herWrapSh: '#D6952B', herWrapHi: '#F8CB6A', herWrapDot: '#FFF6E2',
  });
  const easeBack = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
  const mirrored = g => { const m = g.getTransform(); return m.a * m.d - m.b * m.c < 0; };
  // text that stays readable when the drawing is mirrored (a label, a badge, a number board)
  function readText(g, s, x, y, size, col, weight, maxW) {
    g.save(); g.translate(x, y); if (mirrored(g)) g.scale(-1, 1);
    g.font = `${weight || 900} ${size}px "Inter", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(s).width; if (maxW && w > maxW) g.scale(maxW / w, 1);
    g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
  }

  // ---- the secret: a cardboard parcel with a face (You've Changed's SMALL problem box made small, cute and sly)
  // parcel space: origin at the bottom centre of the front face, y up negative; s = 1: the front is 160 x 134, the top and the side
  // in oblique (30, -22). The face: two ink bean eyes with a glint (lids for sly), the kit's brows and mouths.
  const PCL = { w: 80, h: 134, dx: 30, dy: -22, r: 11, eyeY: -78, eyeX: 31, R: 80 };
  const PARCEL_EXPR = {
    neutral: { eyes: 'bean', brows: { lift: 0, tilt: 0, arch: 0.26 }, mouth: { k: 'smile', w: 0.24, c: 0.1 }, blush: 0.55 },
    worried: { eyes: 'bean', er: 1.08, look: [0, -0.25], brows: { lift: 0.07, tilt: 0.22, arch: 0.05 }, mouth: { k: 'wavy', w: 0.17 }, sweat: 1, blush: 0 },
    sly: { eyes: 'bean', lid: 0.5, lidTilt: -0.22, look: [0.8, 0.15], browL: { lift: 0.13, tilt: 0, arch: 0.36 }, browR: { lift: -0.03, tilt: -0.12, arch: 0.06 }, mouth: { k: 'smirk', w: 0.21 }, blush: 0.45 },
    proud: { eyes: 'closed', brows: { lift: 0.13, tilt: -0.03, arch: 0.32 }, mouth: { k: 'smile', w: 0.3, c: 0.15 }, blush: 0.95, chin: 1 },
    shocked: { eyes: 'white', er: 1.22, brows: { lift: 0.24, tilt: 0.06, arch: 0.36 }, mouth: { k: 'o', w: 0.13, h: 0.17 }, blush: 0 },
    happy: { eyes: 'happy', brows: { lift: 0.08, tilt: 0, arch: 0.34 }, mouth: { k: 'grin', w: 0.3 }, blush: 1 },
  };
  // the bits stuck on in transit, in the order they arrive as grow goes 0 -> 1 (each pops in over 0.12)
  const PARCEL_BITS = [['bow', 0.1], ['box', 0.34], ['shop', 0.58], ['ring', 0.82]];
  function parcelBits(o) {
    const out = {}, gr = o.grow == null ? 0 : clamp(+o.grow || 0, 0, 1);
    PARCEL_BITS.forEach(([k, t0]) => { out[k] = clamp((gr - t0) / 0.12, 0, 1); });
    if (o.bits) { if (Array.isArray(o.bits)) o.bits.forEach(k => { out[k] = 1; }); else Object.assign(out, o.bits); }
    return out;
  }
  function parcelEye(g, x, y, sd, E, R, look, blink, lidC, lw) {
    const er = 0.19 * R * (E.er || 1), ew = er * 0.74, k = E.eyes;
    if (k === 'happy') { polyline(g, quadPts([x - ew * 1.25, y + er * 0.35], [x, y - er * 1.15], [x + ew * 1.25, y + er * 0.35], 10), lw * 1.25); return; }
    if (k === 'closed' || blink >= 0.92) { polyline(g, quadPts([x - ew * 1.25, y - er * 0.05], [x, y + er * 0.75], [x + ew * 1.25, y - er * 0.05], 10), lw * 1.2); return; }
    const L = look || [0, 0], lid = Math.max(E.lid || 0, blink || 0);
    let b;
    if (k === 'white') { b = ell(x, y, ew * 1.2, er); g.fillStyle = '#FFFFFF'; g.fill(b); g.fillStyle = INK; g.fill(circ(x + L[0] * ew * 0.5, y + L[1] * er * 0.45, er * 0.3)); }
    else {
      const px = x + L[0] * ew * 0.32, py = y + L[1] * er * 0.22; b = ell(px, py, ew, er);
      g.fillStyle = INK; g.fill(b); g.fillStyle = '#FFFFFF'; g.fill(circ(px - ew * 0.3, py - er * 0.42, er * 0.27)); g.fill(circ(px + ew * 0.34, py + er * 0.36, er * 0.11));
    }
    const y0 = y - er + 2 * er * lid, lt = (E.lidTilt || 0) * er, a = [x - sd * ew * 1.5, y0 - lt], c2 = [x + sd * ew * 1.5, y0 + lt];
    if (lid > 0.02) { g.fillStyle = lidC; g.fill(P([[a[0], y - er * 2.4], [c2[0], y - er * 2.4], c2, a])); }
    if (k === 'white') { g.save(); if (lid > 0.02) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c2[0], c2[1]); g.lineTo(c2[0], y + er * 2); g.lineTo(a[0], y + er * 2); g.closePath(); g.clip(); } strokeP(g, b, lw * 0.95); g.restore(); }
    if (lid > 0.02) polyline(g, [lerp2(a, c2, 0.1), lerp2(a, c2, 0.9)], lw * 1.15);
  }
  let SHOE_P = null;
  function parcelShoe(g, A, a, col, lw) {
    if (!SHOE_P) SHOE_P = new Path2D('M -8,-6 C -12,0 -12,8 -11,11 Q -11,14 -7,14 L 17,14 Q 24,14 23,8 C 22,3 16,0 9,-1 C 5,-2 3,-4 2,-6 Z');
    g.save(); g.translate(A[0], A[1]); g.rotate(a); fs(g, SHOE_P, col, 0);
    g.save(); g.clip(SHOE_P); g.fillStyle = '#FFFFFF'; g.fillRect(-14, 9.5, 40, 6); g.restore(); strokeP(g, SHOE_P, lw * 0.85); g.restore();
  }
  function suitcaseDraw(g, x, y, c, lw, ld) {   // hanging from its handle at x, y
    g.save(); g.translate(x, y);
    const hd = new Path2D(); hd.moveTo(-11, 12); hd.lineTo(-11, 2); hd.quadraticCurveTo(-11, -3, -6, -3); hd.lineTo(6, -3); hd.quadraticCurveTo(11, -3, 11, 2); hd.lineTo(11, 12);
    strokeP(g, hd, 5 + 2 * lw); strokeP(g, hd, 5, c('#4A4C55'));
    const b = rrect(-32, 10, 64, 46, 8); fs(g, b, c(C.suitcase), 0); g.save(); g.clip(b); g.fillStyle = c(C.suitcaseSh); g.fillRect(18, 6, 20, 56); g.restore(); strokeP(g, b, lw);
    [-16, 14].forEach(sx => { tube(g, [[sx, 11], [sx, 55]], 6, c(C.suitcaseBand), ld * 0.7); });
    fs(g, circ(-1, 34, 6), c('#FFFFFF'), ld * 0.8);
    g.restore();
  }
  // the badge: the word on a ribbon across the lower front (size = its letters in px at scale 1; the ribbon grows to fit), and a
  // rosette pinned on the top corner (a pleated ring, a gold heart with a star, two tails)
  function badgeDraw(g, hw, bh, c, lw, ld, txt, size) {
    g.save(); g.font = `900 ${size}px "Inter", "Helvetica Neue", Arial, sans-serif`; const tw = g.measureText(txt).width; g.restore();
    const bw = Math.max(70, tw + size * 0.9), rh = size * 1.32, cy = -rh / 2 - 3, nt = size * 0.5;
    [-1, 1].forEach(sd => { const xe = sd * bw / 2; fs(g, P([[xe - sd * 6, cy - rh * 0.34], [xe + sd * nt * 1.5, cy - rh * 0.34], [xe + sd * nt * 0.85, cy + rh * 0.16], [xe + sd * nt * 1.5, cy + rh * 0.66], [xe - sd * 6, cy + rh * 0.66]]), c(C.ribbonSh), ld); });
    fs(g, rrect(-bw / 2, cy - rh / 2, bw, rh, 3), c(C.ribbon), ld * 1.1);
    readText(g, txt, 0, cy + size * 0.04, size, '#FFFFFF', 900);
    const k = clamp(size / 22, 0.8, 1.6);
    g.save(); g.translate(hw - 8, -bh + 26); g.scale(k, k);
    [-1, 1].forEach(sd => fs(g, P([[sd * 4, 6], [sd * 16, 6], [sd * 20, 46], [sd * 12, 40], [sd * 6, 48]]), c(sd < 0 ? C.rosette : C.rosetteSh), ld / k));
    const ring = new Path2D(); for (let i = 0; i <= 28; i++) { const a = TAU * i / 28, r = i % 2 ? 19 : 23; i ? ring.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ring.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ring.closePath();
    fs(g, ring, c(C.rosette), ld * 1.1 / k); fs(g, circ(0, 0, 13), c(C.gold), ld / k);
    const st = new Path2D(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + PI * i / 5, r = i % 2 ? 3.4 : 8; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath();
    fs(g, st, c('#FFFFFF'), ld * 0.6 / k);
    g.restore();
  }
  function trackLabel(g, x, y, a, txt, c, lw, ld) {   // a tracking sticker: a red strip, a short code or word, a barcode
    g.save(); g.translate(x, y); g.rotate(a);
    const w = txt ? Math.max(58, 12 + txt.length * 9) : 56, h = txt ? 40 : 30, b = rrect(-w / 2, -h / 2, w, h, 4);
    fs(g, b, c(C.labelPaper), 0); g.save(); g.clip(b); g.fillStyle = c(C.stamp); g.fillRect(-w / 2, -h / 2, w, 6); g.restore(); strokeP(g, b, ld * 1.1);
    if (txt) readText(g, txt, 0, -h / 2 + 15, 12, INK, 900, w - 8);
    const bars = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2], y0 = txt ? 3 : -6, y1 = h / 2 - 5; let bx = -w / 2 + 8; const step = (w - 16) / 22;
    bars.forEach((k, i) => { if (bx > w / 2 - 8) return; g.fillStyle = INK; g.fillRect(bx, y0, k * 1.3, y1 - y0); bx += step * (k > 1 ? 2 : 1.6) + 0.4 * (i % 3); });
    g.restore();
  }
  function miniBox(g, cx, by, w, h, c, lw, ld) {   // a small box (the one taped on), bottom centre at cx, by
    const d = [16, -12], top = P([[cx - w / 2 + 2, by - h], [cx - w / 2 + 2 + d[0], by - h + d[1]], [cx + w / 2 + d[0], by - h + d[1]], [cx + w / 2, by - h]]), side = P([[cx + w / 2, by - h], [cx + w / 2 + d[0], by - h + d[1]], [cx + w / 2 + d[0], by + d[1]], [cx + w / 2, by]]);
    fs(g, side, c(C.boxSh), lw); fs(g, top, c(C.boxTop), lw); fs(g, rrect(cx - w / 2, by - h, w, h, 6), c(C.box), lw);
    fs(g, P([[cx - 7, by - h], [cx + 7, by - h], [cx + 7, by - h + 14], [cx - 7, by - h + 14]]), c(C.tape), ld * 0.8);
  }
  function bowDraw(g, x, y, c, lw, ld) {   // a ribbon bow sitting on a lid
    g.save(); g.translate(x, y);
    [[-1, -0.35], [1, 0.35]].forEach(([sd, a]) => fs(g, P([[0, 0], [sd * 12, 10], [sd * 20, 26], [sd * 8, 22]]), c(C.ribbonSh), ld));
    [-1, 1].forEach(sd => { const l = new Path2D(); l.moveTo(0, -2); l.bezierCurveTo(sd * 10, -24, sd * 34, -22, sd * 30, -6); l.bezierCurveTo(sd * 26, 4, sd * 10, 2, 0, -2); l.closePath(); fs(g, l, c(C.ribbon), lw * 0.85); polyline(g, quadPts([sd * 6, -4], [sd * 16, -12], [sd * 24, -9], 5), ld * 0.7); });
    fs(g, ell(0, -2, 8, 7), c(C.ribbonSh), lw * 0.85);
    g.restore();
  }
  function awningDraw(g, hw, bh, dx, dy, c, lw, ld, txt) {   // the tiny shop roof: a striped awning along the lid's front edge
    const y0 = -bh - 16, y1 = -bh + 12, x0 = -hw - 10, x1 = hw + dx * 0.55 + 6, n = 6, bw = (x1 - x0) / n;
    const top = P([[-hw + 6, y0], [hw + dx * 0.5, y0], [x1, y1], [x0, y1]]);
    if (txt) {   // a little sign board standing on the lid behind it
      const sb = rrect(-36 + dx * 0.4, y0 - 28, 72, 26, 4); fs(g, sb, c(C.labelPaper), lw * 0.85); readText(g, txt, dx * 0.4, y0 - 15, 15, c(C.stamp), 900, 64);
    }
    g.save(); g.clip(top); for (let i = 0; i < n + 1; i++) { g.fillStyle = c(i % 2 ? C.awningW : C.ribbon); g.fillRect(x0 + i * bw - 4, y0 - 2, bw + 1, y1 - y0 + 4); } g.restore();
    strokeP(g, top, lw);
    g.save(); for (let i = 0; i < n; i++) { const p = new Path2D(); p.arc(x0 + bw * (i + 0.5), y1, bw / 2, 0, PI); p.closePath(); g.fillStyle = c(i % 2 ? C.awningW : C.ribbon); g.fill(p); } g.restore();
    for (let i = 0; i < n; i++) { const p = new Path2D(); p.arc(x0 + bw * (i + 0.5), y1, bw / 2, 0, PI); strokeP(g, p, lw * 0.9); }
  }
  // POV.parcel(g, x, y, scale, opts) (or (g, x, y, opts) with opts.s): (x, y) = the ground point under it (the box's bottom centre
  // without legs; the middle of the box with opts.anchor 'center'). opts: expr (PARCEL_EXPR), look [x, y], blink, mouth (0..1 talks),
  // facing 1|-1, legs (true | {phase, mode: 'walk'|'tiptoe'|'stand'|'sit'}; opts.phase also drives them), suitcase, badge (true or the
  // ribbon's word, default PROMOTED; badgeSize: its letters in px at scale 1, default 22), grow 0..1 (bow, then a second box taped on, a tiny shop roof, a ring box; opts.bits overrides:
  // ['bow','box','shop','ring'] or {bow: 0..1, ...}), shopText (the shop roof's sign), label (true or a short word: the tracking sticker),
  // wave (true or a phase: a little arm waving), thumb (a little arm thumbing a ride), open 0..1 (the flaps lift), squash -1..1, rot,
  // shadow (true or a colour), tint, lw. Returns anchors (canvas space): center, top, face, mouth, bottom, feet, handL, handR, w.
  function parcel(g, x, y, s, o) {
    if (s != null && typeof s === 'object') { o = s; s = o.s; }
    o = o || {}; s = s || 1;
    const f = o.facing === -1 ? -1 : 1, tint = o.tint, c = h => (tint ? mul(h, tint) : h);
    const lw = o.lw != null ? o.lw / s : LW.figure, ld = lw * LW.detail / LW.figure;
    const E = Object.assign({}, PARCEL_EXPR[o.expr] || PARCEL_EXPR.neutral, o.face || null);
    const hw = PCL.w, bh = PCL.h, dx = PCL.dx, dy = PCL.dy;
    const legs = o.legs ? (o.legs === true ? {} : o.legs) : null;
    const mode = legs ? (legs.mode || (legs.tiptoe ? 'tiptoe' : (legs.phase != null || o.phase != null) ? 'walk' : 'stand')) : null;
    const ph = legs && legs.phase != null ? legs.phase : (o.phase || 0);
    let lift = 0, bob = 0, rotB = (o.rot || 0) + (E.chin ? -0.03 : 0);
    if (mode === 'walk') { lift = 60; bob = 5 * Math.abs(sinA(TAU * ph)); rotB += 0.035 * sinA(TAU * ph); }
    else if (mode === 'tiptoe') { lift = 50; bob = 10 * Math.abs(sinA(TAU * ph)); rotB += 0.11 + 0.03 * sinA(TAU * ph); }
    else if (mode === 'stand') lift = 64 + (E.chin ? 4 : 0);
    if (o.anchor === 'center') lift = -(bh / 2 - dy / 2);
    const sq = clamp(o.squash || 0, -1, 1);
    g.save(); g.translate(x, y); g.scale(s * f, s); g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.shadow && mode !== 'sit' && o.anchor !== 'center') { g.fillStyle = o.shadow === true ? 'rgba(80,40,20,0.18)' : o.shadow; g.fill(ell(dx * 0.4, 0, 104 - bob * 1.5, 13)); }
    const B = new DOMMatrix().translate(0, -lift - bob).rotate(rotB * 180 / PI).scale(1 + 0.12 * sq, 1 - 0.12 * sq);
    const bp = p => { const q = B.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; };
    const legC = c(C.parcelLeg), mF = { g, lw, ld, skinC: legC };
    // ---- legs (behind the box): two little legs with knees and shoes
    if (legs) {
      [-1, 1].forEach(sd => {
        const H0 = bp([sd * 34, -4]); let A, fa = 0;
        if (mode === 'sit') { A = [H0[0] + 40, H0[1] + 40]; fa = 0.1; }
        else {
          const q = ph + (sd > 0 ? 0.5 : 0), sw = sinA(TAU * q), cw = cosA(TAU * q);
          const S = mode === 'walk' ? 24 : mode === 'tiptoe' ? 20 : 0, Hl = mode === 'walk' ? 16 : mode === 'tiptoe' ? 30 : 0;
          A = [sd * 30 + (mode === 'stand' ? 0 : -S * cw) + (mode === 'tiptoe' ? 8 : 0), -12 - Hl * Math.max(0, sw)];
          fa = mode === 'tiptoe' ? 0.5 + 0.3 * Math.max(0, sw) : mode === 'walk' ? 0.28 * Math.max(0, sw) - 0.12 * Math.max(0, -sw) * Math.max(0, -cw) : 0;
        }
        const K = ik2(H0, A, 28, 28, -1, true)[0];
        tube(g, [H0, K, A], 12, legC, lw);
        parcelShoe(g, A, fa, c(C.parcelShoe), lw);
      });
    }
    g.save(); g.translate(0, -lift - bob); g.rotate(rotB); g.scale(1 + 0.12 * sq, 1 - 0.12 * sq);
    const bits = parcelBits(o), pop = (k, px, py, fn) => { if (k <= 0) return; const e = easeBack(k); g.save(); g.translate(px, py); g.scale(e, e); g.translate(-px, -py); fn(); g.restore(); };
    const op = clamp(o.open || 0, 0, 1);
    // ---- the box: the side and the lid in oblique, then the front over them
    const top = P([[-hw + 3, -bh], [-hw + 3 + dx, -bh + dy], [hw + dx - 1, -bh + dy], [hw - 1, -bh]]);
    const side = P([[hw - 1, -bh + 2], [hw + dx - 1, -bh + dy + 2], [hw + dx, dy + 3], [hw, -3]]);
    fs(g, side, c(C.boxSh), lw);
    if (op > 0.01) {
      fs(g, top, c(C.parcelIn), lw);
      const th = op * PI * 0.62, L = hw - 4;
      [[-1, [-hw + 3, -bh], [-hw + 3 + dx, -bh + dy]], [1, [hw - 1, -bh], [hw - 1 + dx, -bh + dy]]].forEach(([sd, p1, p2]) => {
        const v = [-sd * L * cosA(th), -L * sinA(th)];
        fs(g, P([p1, p2, [p2[0] + v[0], p2[1] + v[1]], [p1[0] + v[0], p1[1] + v[1]]]), c(sd > 0 ? C.boxSh : C.boxTop), lw);
      });
    } else {
      fs(g, top, c(C.boxTop), lw);
      fs(g, P([[-13, -bh], [13, -bh], [13 + dx, -bh + dy], [-13 + dx, -bh + dy]]), c(C.tape), ld * 0.8);
    }
    const front = rrect(-hw, -bh, 2 * hw, bh, PCL.r);
    fs(g, front, c(C.box), lw);
    fs(g, P([[-13, -bh], [13, -bh], [13, -bh + 24], [0, -bh + 30], [-13, -bh + 24]]), c(C.tape), ld * 0.8);
    // ---- the bits added in transit
    pop(bits.box, hw + 30, -2, () => { g.save(); g.translate(hw + 34, -2); g.rotate(0.07); miniBox(g, 0, 0, 62, 50, c, lw, ld); g.restore();
      [[hw - 6, -40, hw + 16, -46], [hw - 4, -18, hw + 14, -12]].forEach(([x0, y0, x1, y1]) => tube(g, [[x0, y0], [x1, y1]], 9, c(C.tape), ld * 0.6)); });
    pop(bits.bow, -46 + dx * 0.5, -bh + dy * 0.5, () => bowDraw(g, -46 + dx * 0.5, -bh + dy * 0.5, c, lw, ld));
    pop(bits.ring, hw - 6 + dx * 0.5, -bh + dy * 0.5, () => ring(g, hw - 4 + dx * 0.45, -bh + dy * 0.5 - 22, 0.62, { box: true, lw: lw * 0.85, tint, sparkle: ph }));
    // ---- the tracking sticker and the rosette (on the lower corners of the front; with both, the sticker moves onto the side)
    const badgeTxt = o.badge ? (typeof o.badge === 'string' ? o.badge : 'PROMOTED') : null, lblTxt = typeof o.label === 'string' ? o.label : null;
    if (o.label) { if (o.badge) { g.save(); g.translate(hw + dx * 0.5, -58 + dy * 0.5); g.transform(1, dy / dx, 0, 1, 0, 0); g.scale(0.46, 1); trackLabel(g, 0, 0, 0, null, c, lw, ld); g.restore(); } else trackLabel(g, -hw + 40, -24, -0.05, lblTxt, c, lw, ld); }
    // ---- the face
    const R = PCL.R, ey = PCL.eyeY, look = normLook(o.look) || E.look || [0, 0], lidC = c(C.box);
    if (E.blush > 0) { g.fillStyle = c(mix(C.box, C.parcelBlush, 0.55 * E.blush)); [-1, 1].forEach(sd => g.fill(ell(sd * 54, ey + 26, 11, 6.5))); }
    [-1, 1].forEach(sd => parcelEye(g, sd * PCL.eyeX, ey, sd, Object.assign({}, E, sd < 0 ? E.eyeL : E.eyeR), R, look, o.blink || 0, lidC, lw));
    [-1, 1].forEach(sd => { const b = Object.assign({}, E.brows, sd < 0 ? E.browL : E.browR); brow(g, sd * PCL.eyeX + sd * 0.01 * R, ey - 0.36 * R, sd, b, R, c(INK)); });
    mouthDraw(g, 0, ey + 0.42 * R, { mouth: E.mouth }, R, o.mouth || 0, lw, '#FFFFFF');
    if (E.sweat) { drop(g, -hw + 12, -bh + 26, 7, c(C.sweat), lw * 0.55, -0.3); drop(g, hw - 10, -bh + 40, 5.5, c(C.sweat), lw * 0.55, 0.35); }
    if (badgeTxt) badgeDraw(g, hw, bh, c, lw, ld, badgeTxt, o.badgeSize || 22);
    pop(bits.shop, 0, -bh, () => awningDraw(g, hw, bh, dx, dy, c, lw, ld, o.shopText));
    // ---- the little arms: the back one (left) carries the suitcase, the front one (right) waves or thumbs a ride
    const out = {};
    const arm = (sd, kind) => {
      const S = sd < 0 ? [-hw + 5, -60] : [hw + dx * 0.5, -60 + dy * 0.5]; let Wr, ha = 0, hand = 'fist', hs = 0.6, flip = sd;
      if (kind === 'suitcase') { Wr = [S[0] + sd * 22, S[1] + 42]; ha = 0.05 * sd; }
      else if (kind === 'thumb') { Wr = [S[0] + sd * 56, S[1] - 10]; hand = 'thumb'; ha = sd * PI / 2; hs = 0.62; }
      else { const wv = sinA(TAU * ((typeof o.wave === 'number' ? o.wave : ph) * 2)); Wr = [S[0] + sd * (30 + 6 * wv), S[1] - 50]; hand = 'open'; ha = PI - sd * (0.32 + 0.3 * wv); flip = -sd; }
      const El = ik2(S, Wr, 27, 27, sd > 0 ? 1 : -1, true)[0];
      if (kind === 'suitcase') suitcaseDraw(g, Wr[0] + sd * 2, Wr[1] + 10, c, lw, ld);
      tube(g, [S, El, Wr], 10, legC, lw);
      mF.hlk = hand === 'thumb' ? 1 : 1 / (hs * HAND_K); drawHand(mF, Wr, ha, hand, flip, hs);
      out[sd < 0 ? 'handL' : 'handR'] = Wr;
    };
    if (o.suitcase) arm(-1, 'suitcase');
    if (o.thumb) arm(1, 'thumb'); else if (o.wave != null && o.wave !== false) arm(1, 'wave');
    const M = g.getTransform(), wp = p => { const q = M.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; };
    const res = { center: wp([dx * 0.25, -bh / 2]), top: wp([dx * 0.5, -bh + dy * 0.5]), face: wp([0, ey]), mouth: wp([0, ey + 0.42 * R]), bottom: wp([0, 0]),
      handL: out.handL ? wp(out.handL) : null, handR: out.handR ? wp(out.handR) : null, w: (2 * hw + dx) * s, bits };
    g.restore();
    const M0 = g.getTransform(), q0 = M0.transformPoint(new DOMPoint(0, 0)); res.feet = [q0.x, q0.y];
    g.restore();
    return res;
  }

  // ---- the bird: a small round songbird. POV.bird(g, x, y, scale, {phase, flying, look, facing, blink, expr: 'innocent'|'happy'|
  // 'surprised', mouth (opens the beak), whistle (true or a phase: a little note drifts up), hop, shadow, tint}). (x, y) = the ground point
  // under it, standing or flying (it flies about 22 px higher at scale 1). s = 1: about 130 px long. Returns {body, head, beak, eye, feet}.
  function bird(g, x, y, s, o) {
    if (s != null && typeof s === 'object') { o = s; s = o.s; }
    o = o || {}; s = s || 1;
    const f = o.facing === -1 ? -1 : 1, c = h => (o.tint ? mul(h, o.tint) : h), lw = o.lw != null ? o.lw / s : LW.figure * 0.85, ld = lw * LW.detail / LW.figure;
    const ph = o.phase || 0, fly = !!o.flying, flap = sinA(TAU * ph), ex = o.expr || 'innocent';
    const by = fly ? -72 - 7 * flap : -50 - (o.hop ? 16 * Math.abs(sinA(PI * ph)) : 0), hx = 24, hy = by - 30;
    g.save(); g.translate(x, y); g.scale(s * f, s); g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.shadow) { g.fillStyle = o.shadow === true ? 'rgba(80,40,20,0.16)' : o.shadow; g.fill(ell(4, 0, fly ? 28 : 36, 6)); }
    const wingSpread = (k, col) => {   // a spread wing pointing up from the shoulder (k: length)
      const p = spl([[-8, 4], [-20, -22], [-30, -50 * k], [-20, -56 * k], [-12, -46 * k], [-4, -54 * k], [4, -44 * k], [10, -46 * k], [12, -20], [8, 6]], true, 0.8);
      fs(g, p, c(col), lw); polyline(g, quadPts([-14, -30 * k], [-6, -20], [0, -2], 5), ld * 0.8);
    };
    const sh = [-6, by - 10], wa = lerp(-0.4, -2.55, 0.5 - 0.5 * flap), wk = 0.62 + 0.38 * Math.abs(flap);
    if (fly) { g.save(); g.translate(sh[0] + 6, sh[1] - 2); g.rotate(wa + 0.35); g.scale(1, wk * 0.9); wingSpread(1, mix(C.birdSh, INK, 0.18)); g.restore(); }
    // legs: standing, thin with three toes; flying, tucked back
    const legC = c(C.beakSh);
    if (!fly) [-7, 11].forEach(lx => { tube(g, [[lx, by + 26], [lx - 1, -4]], 3.6, legC, lw * 0.7); [[-11, 0], [0, 1], [10, -1]].forEach(([tx, ty]) => tube(g, [[lx - 1, -3], [lx - 1 + tx, ty]], 3.2, legC, lw * 0.6)); });
    else [-4, 8].forEach(lx => tube(g, [[lx, by + 28], [lx - 14, by + 38]], 3.6, legC, lw * 0.7));
    // the tail
    fs(g, spl([[-30, by - 2], [-60, by - 24], [-72, by - 20], [-62, by - 8], [-72, by + 2], [-60, by + 8], [-30, by + 12]], true, 0.9), c(C.birdSh), lw);
    // body and head as one round shape
    const body = ell(0, by, 40, 35), head = circ(hx, hy, 26);
    g.lineWidth = lw * 2; g.strokeStyle = INK; g.stroke(body); g.stroke(head);
    g.fillStyle = c(C.bird); g.fill(body); g.fill(head);
    g.save(); g.clip(body); g.fillStyle = c(C.birdBelly); g.fill(ell(16, by + 16, 28, 22)); g.restore();
    if (!fly) {   // the folded wing along the side
      const w = spl([[-2, by - 14], [-26, by - 16], [-46, by - 2], [-50, by + 12], [-30, by + 18], [-6, by + 10]], true, 0.9);
      fs(g, w, c(C.birdSh), lw); [[-36, by + 2, -22, by + 8], [-30, by - 6, -14, by + 0]].forEach(([a1, b1, a2, b2]) => polyline(g, [[a1, b1], [a2, b2]], ld * 0.8));
    } else { g.save(); g.translate(sh[0], sh[1]); g.rotate(wa); g.scale(1, wk); wingSpread(1, C.birdSh); g.restore(); }
    // the beak: closed, or open with o.mouth
    const bxp = hx + 23, op = clamp(o.mouth || 0, 0, 1);
    if (op > 0.05) { fs(g, P([[bxp, hy - 5], [bxp + 17, hy - 2 - 4 * op], [bxp, hy + 2]]), c(C.beak), lw * 0.8); fs(g, P([[bxp, hy + 2], [bxp + 14, hy + 6 + 6 * op], [bxp, hy + 8]]), c(C.beakSh), lw * 0.8); }
    else { fs(g, P([[bxp - 1, hy - 6], [bxp + 17, hy + 1], [bxp - 1, hy + 8]]), c(C.beak), lw * 0.8); polyline(g, [[bxp + 1, hy + 1], [bxp + 12, hy + 1]], ld * 0.7); }
    // the eye: wide and innocent, glancing up and away; a raised brow; a blush
    const exx = hx + 9, eyy = hy - 4, lk = normLook(o.look) || (ex === 'innocent' ? [0.35, -0.65] : [0.6, 0]);
    if (ex === 'happy') polyline(g, quadPts([exx - 8, eyy + 3], [exx, eyy - 9], [exx + 8, eyy + 3], 8), lw * 1.05);
    else if ((o.blink || 0) >= 0.92) polyline(g, quadPts([exx - 8, eyy], [exx, eyy + 6], [exx + 8, eyy], 8), lw * 1.05);
    else {
      const er = ex === 'surprised' ? 11 : 9.5, pr = ex === 'surprised' ? 3.6 : 4.8, e = circ(exx, eyy, er), ll = Math.hypot(lk[0], lk[1]) || 1, kk = Math.min(1, 1 / ll);
      fs(g, e, '#FFFFFF', 0); const px = exx + lk[0] * kk * (er - pr - 1), py = eyy + lk[1] * kk * (er - pr - 1);
      g.fillStyle = INK; g.fill(circ(px, py, pr)); g.fillStyle = '#FFFFFF'; g.fill(circ(px - 1.6, py - 1.8, 1.5)); strokeP(g, e, lw * 0.8);
    }
    polyline(g, quadPts([exx - 8, eyy - (ex === 'surprised' ? 19 : 15)], [exx + 1, eyy - (ex === 'surprised' ? 25 : 20)], [exx + 9, eyy - (ex === 'surprised' ? 18 : 15)], 6), lw * 0.75);
    g.fillStyle = c(mix(C.bird, '#E58E73', 0.6)); g.fill(ell(hx + 4, hy + 12, 6.5, 3.8));
    if (o.whistle) {   // a little note drifting up from the beak
      const k = o.whistle === true ? 0.4 : ((o.whistle % 1) + 1) % 1, al = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
      g.save(); g.globalAlpha *= al; g.translate(bxp + 22 + 14 * k, hy - 18 - 46 * k); g.rotate(0.15 * sinA(TAU * k));
      fs(g, ell(0, 0, 6.5, 5, -0.4), INK, 0); polyline(g, [[5.5, -2], [5.5, -24]], lw * 0.8); fs(g, P([[5.5, -24], [14, -18], [12, -13], [5.5, -17]]), INK, 0);
      g.restore();
    }
    const M = g.getTransform(), wp = p => { const q = M.transformPoint(new DOMPoint(p[0], p[1])); return [q.x, q.y]; };
    const res = { body: wp([0, by]), head: wp([hx, hy]), beak: wp([bxp + 17, hy + 1]), eye: wp([exx, eyy]), feet: wp([0, 0]) };
    g.restore();
    return res;
  }

  // ---- the ring: POV.ring(g, x, y, s, {box (in an open ring box), sparkle (a phase), a, tint}); (x, y) = the middle of the band
  function ring(g, x, y, s, o) {
    if (s != null && typeof s === 'object') { o = s; s = o.s; }
    o = o || {}; s = s || 1;
    const c = h => (o.tint ? mul(h, o.tint) : h), lw = o.lw != null ? o.lw / s : LW.figure * 0.85, ld = lw * LW.detail / LW.figure;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.box) {   // the lid open behind, lined; the ring stands in the slot of the cushion
      const lid = P([[-44, 10], [-40, -40], [40, -40], [44, 10]]); fs(g, lid, c(C.ringBox), lw); fs(g, P([[-36, 6], [-33, -32], [33, -32], [36, 6]]), c(C.ringBoxIn), ld);
    }
    const band = new Path2D(); band.addPath(ell(0, 0, 24, 22)); band.addPath(ell(0, 1, 16.5, 14.5));
    g.fillStyle = c(C.gold); g.fill(band, 'evenodd');
    g.save(); g.clip(band, 'evenodd'); g.fillStyle = c(C.goldSh); g.fill(ell(9, 8, 22, 20)); g.fillStyle = c(C.gold); g.fill(ell(4, 3, 21, 19)); g.restore();
    strokeP(g, ell(0, 0, 24, 22), lw); strokeP(g, ell(0, 1, 16.5, 14.5), lw * 0.85);
    polyline(g, quadPts([-19, -6], [-16, -15], [-8, -19], 5), ld * 1.2, '#FFF6D6');
    fs(g, P([[-8, -20], [8, -20], [6, -27], [-6, -27]]), c(C.gold), ld);
    const gem = P([[-13, -30], [-8, -40], [8, -40], [13, -30], [0, -18]]); fs(g, gem, c(C.gem), lw * 0.9);
    g.save(); g.clip(gem); g.fillStyle = c(C.gemSh); g.fill(P([[0, -18], [4, -30], [13, -30]])); g.restore(); strokeP(g, gem, lw * 0.9);
    [[[-13, -30], [13, -30]], [[-8, -40], [-4, -30], [0, -18]], [[8, -40], [4, -30], [0, -18]]].forEach(q => polyline(g, q, ld * 0.75));
    if (o.box) { const base = rrect(-46, 8, 92, 40, 8); fs(g, base, c(C.ringBox), 0); g.save(); g.clip(base); g.fillStyle = c(C.ringBoxSh); g.fillRect(28, 4, 24, 50); g.restore(); strokeP(g, base, lw); polyline(g, quadPts([-30, 14], [0, 20], [30, 14], 6), ld); }
    const sp = o.sparkle == null ? 0.25 : o.sparkle, k = 0.75 + 0.35 * sinA(TAU * sp), st = new Path2D(), sx = 22, sy = -46, r = 10 * k;
    st.moveTo(sx, sy - r); st.quadraticCurveTo(sx, sy, sx + r, sy); st.quadraticCurveTo(sx, sy, sx, sy + r); st.quadraticCurveTo(sx, sy, sx - r, sy); st.quadraticCurveTo(sx, sy, sx, sy - r); st.closePath();
    fs(g, st, c('#FFF6C2'), ld * 0.8);
    g.restore();
  }
  PROPS.parcel = parcel; PROPS.bird = bird; PROPS.ring = ring;

  // ---- props for the line-up and the supplier
  PROPS.numberBoard = function (g, x, y, o) {   // a police line-up board: o.number (big, white), o.text (an optional small line above it); x, y = its centre
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, ld = LW.detail / s;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    const b = rrect(-88, -58, 176, 116, 9); fs(g, b, tc(o, C.board), 0); g.save(); g.clip(b); g.fillStyle = tc(o, C.boardSh); g.fillRect(64, -64, 30, 130); g.restore(); strokeP(g, b, lw);
    strokeP(g, rrect(-78, -48, 156, 96, 5), ld, tc(o, '#D9DCE0'));
    const n = String(o.number == null ? 1 : o.number);
    if (o.text) { readText(g, String(o.text), 0, -32, 17, tc(o, '#D9DCE0'), 800, 140); readText(g, n, 0, 12, 74, '#FFFFFF', 900, 140); }
    else readText(g, n, 0, 4, 96, '#FFFFFF', 900, 140);
    g.restore();
  };
  PROPS.numberBoard.unmirror = true;
  PROPS.crate = function (g, x, y, o) {   // a supplier's wooden crate with a little depth; x, y = the middle of its front; o.contents 'produce' (default) | 'none'
    o = o || {}; const s = o.s || 1, lw = (o.lw || LW.figure * 0.85) / s, ld = LW.detail / s, w = 94, h = 58, dx = 24, dy = -16;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(s, s);
    fs(g, P([[w, -h], [w + dx, -h + dy], [w + dx, h + dy], [w, h]]), tc(o, C.woodSh), lw);
    fs(g, P([[-w, -h], [-w + dx, -h + dy], [w + dx, -h + dy], [w, -h]]), tc(o, C.crateGap), lw);
    if (o.contents !== 'none') {   // oranges, tomatoes and greens piled above the rim
      [[-60, -66, 18, C.fruitOrange], [-28, -72, 19, C.fruitRed], [8, -70, 18, C.fruitOrange], [44, -68, 19, C.fruitRed], [76, -72, 16, C.fruitOrange], [-44, -54, 17, C.fruitRed], [26, -56, 18, C.fruitOrange], [62, -54, 16, C.fruitRed]].forEach(([fx, fy, r, col]) => {
        fs(g, circ(fx, fy, r), tc(o, col), lw * 0.85); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fill(ell(fx - r * 0.35, fy - r * 0.38, r * 0.24, r * 0.16, -0.5)); });
      [[-12, -86, -0.5], [56, -86, 0.4]].forEach(([lx, ly, a]) => fs(g, ell(lx, ly, 15, 7, a), tc(o, C.leafGreen), ld));
    }
    const fr = P([[-w, -h], [w, -h], [w, h], [-w, h]]); fs(g, fr, tc(o, C.crateGap), lw);
    [0, 1, 2].forEach(i => { const sy = -h + 4 + i * (2 * h - 8) / 3; fs(g, rrect(-w + 2, sy, 2 * w - 4, (2 * h - 8) / 3 - 7, 3), tc(o, C.wood), ld); polyline(g, [[-w + 26, sy + 9], [-w + 60, sy + 9]], ld * 0.7, tc(o, C.woodSh)); });
    [-1, 1].forEach(sd => { fs(g, rrect(sd > 0 ? w - 20 : -w, -h, 20, 2 * h, 3), tc(o, C.woodSh), ld); [-h + 12, h - 12].forEach(ny => { g.fillStyle = INK; g.fill(circ(sd * (w - 10), ny, 2.6)); }); });
    strokeP(g, fr, lw);
    g.restore();
  };

  // ---- hands, expressions, poses and holdings
  HANDS.cup = { f: [[10.5, 0.14, 28, 0.32], [3.5, 0.08, 30, 0.36], [-3.6, 0.03, 29, 0.36], [-10.6, -0.02, 25, 0.32]], t: [15, 11, 0.55, 21, 0.25] };   // curled, as round the mouth
  Object.assign(EXPR, {
    shh: { brows: { lift: 0.09, tilt: 0.04, arch: 0.3 }, eyes: { r: 1.08, pupil: 0.92 }, mouth: { k: 'o', w: 0.06, h: 0.06 } },   // behind the finger
    hopeful: { brows: { lift: 0.1, tilt: 0.06, arch: 0.32 }, eyes: { r: 1.04, pupil: 1 }, mouth: { k: 'smile', w: 0.26, c: 0.11 } },
    innocent: { brows: { lift: 0.13, tilt: 0.08, arch: 0.3 }, eyes: { r: 1.04, pupil: 0.95 }, look: [0.45, -0.75], mouth: { k: 'smile', w: 0.13, c: 0.045 } },   // 'who, me?'
    gossip: { brows: { lift: 0.13, tilt: -0.02, arch: 0.38 }, eyes: { r: 1.12, pupil: 1.45, gloss: 1 }, mouth: { k: 'smirk', w: 0.19 } },   // eyes sparkling before they speak
  });
  const HOLD3 = {
    // the facing-side hand cupped beside the mouth, leaning in; o.oneFinger: the other hand holds up one finger
    whisper: (p, o) => Object.assign({ head: Object.assign({}, p.head, { tilt: 0.13, turn: 0.55 }), lean: Math.max(p.lean || 0, 0.06),
      armR: { hik: [60, 98], hface: true, bend: 1, ul: 0.9, fl: 0.86, hand: 'cup', flip: 1, hang: PI + 0.12, hs: 1.0 } },   // beside the mouth, the fingertips below the nose
      o && o.oneFinger ? { armL: { ik: [-128, -236], bend: -1, ul: 0.85, fl: 0.8, hand: 'point', flip: -1, hrot: 0 } } : {}),
    // shh: the index finger upright across the lips
    finger_lips: p => ({ head: Object.assign({}, p.head, { tilt: -0.02 }), armR: { ik: [-8, -253], bend: -1, ul: 0.62, fl: 0.92, hand: 'point', flip: 1, hrot: -0.45 } }),   // the fingertip on the middle of the lips
    // the arm out toward the road, thumb up; the other hand on the hip
    thumb_ride: (p, o) => ({ head: Object.assign({}, p.head, { turn: 0.55, tilt: 0.05 }), armR: { a: 1.42 + 0.05 * sinA(TAU * ((o && o.phase) || 0)), e: 0.2, hand: 'thumb', flip: -1 },
      armL: { ik: [-84, -32], bend: 1, fl: 0.82, hand: 'fist', flip: 1, hrot: -0.9 } }),
    // the line-up board held at the chest by both hands, the number readable (o.number, o.boardText, o.boardScale)
    number_board: (p, o) => { o = o || {}; const k = o.boardScale || 1.25;
      return { head: Object.assign({}, p.head, { nod: 0.08 }), armL: { ik: [-92 * k / 1.25, -112], bend: 1, fl: 0.72, hand: 'hold', flip: -1, hrot: -1.25 }, armR: { ik: [92 * k / 1.25, -112], bend: -1, fl: 0.72, hand: 'hold', flip: 1, hrot: 1.25 },
        prop: { k: 'numberBoard', at: [0, -150], s: k, number: o.number == null ? 1 : o.number, text: o.boardText, under: 'LR' } }; },
    // the secret in both arms (POV.parcel). o.parcel: the parcel's own options (expr, grow, badge, label, look...), o.parcelExpr;
    // o.heavy (true or 0..1): lower, the knees give, leaning back, a strained face and sweat (unless expr is given)
    parcel: (p, o) => {
      o = o || {}; const hv = o.heavy ? (o.heavy === true ? 1 : clamp(+o.heavy || 0, 0, 1)) : 0, side = p.stance === 'side';
      const po = Object.assign({ expr: o.parcelExpr || (hv > 0.5 ? 'sly' : 'neutral'), look: hv > 0.5 ? [-0.6, -0.6] : [0, -0.2] }, o.parcel || null);
      const s0 = po.s || (1.2 + 0.15 * hv);
      const h = side
        ? { armL: { ik: [96, -100 + 26 * hv], bend: -1, fl: 0.9, hand: 'flat', flip: -1, hrot: 0.9 }, armR: { ik: [150, -112 + 26 * hv], bend: -1, fl: 0.9, hand: 'flat', flip: -1, hrot: 0.7, z: 'back' },
          prop: Object.assign({ k: 'parcel', at: [118, -156 + 32 * hv], anchor: 'center', under: 'L' }, po, { s: s0 }) }
        : { armL: { ik: [-86 * s0, -100 + 40 * hv], bend: 1, fl: 0.86, hand: 'flat', flip: -1, hrot: -0.95 }, armR: { ik: [86 * s0, -100 + 40 * hv], bend: -1, fl: 0.86, hand: 'flat', flip: 1, hrot: 0.95 },
          prop: Object.assign({ k: 'parcel', at: [0, -168 + 46 * hv], anchor: 'center', under: 'LR' }, po, { s: s0 }) };
      h.head = Object.assign({}, p.head, { nod: 0.3 + 0.12 * hv });
      if (hv) {
        h.lean = (p.lean || 0) - 0.05 * hv; h.shoulders = (p.shoulders || 0) - 6 * hv; h.sweat = 0.55 * hv;
        if (!o.expr) { h.expr = 'tired'; h.face = { mouth: { k: 'grit', w: 0.17, h: 0.09 }, circles: 0 }; }
        if (!side && !p.sit && !p.lie) { h.ground = true; h.legL = { a: -0.17 * hv, k: -0.34 * hv }; h.legR = { a: 0.17 * hv, k: 0.34 * hv }; }
      }
      return h;
    },
    // a supplier's wooden crate in both arms (o.contents 'none' empties it)
    crate: (p, o) => ({ head: Object.assign({}, p.head, { nod: 0.15 }), armL: { ik: [-118, -96], bend: 1, fl: 0.9, hand: 'flat', flip: -1, hrot: -0.95 }, armR: { ik: [118, -96], bend: -1, fl: 0.9, hand: 'flat', flip: 1, hrot: 0.95 },
      prop: { k: 'crate', at: [0, -136], s: 1.22, under: 'LR', contents: o && o.contents } }),
  };
  Object.assign(HOLD, HOLD3);
  Object.assign(POSES, {
    whisper: o => Object.assign({ stance: 'front', expr: 'smug', armL: STAND_ARML }, STAND_LEGS, HOLD3.whisper({ head: {} }, o)),
    finger_lips: o => Object.assign({ stance: 'front', expr: 'shh', armL: STAND_ARML }, STAND_LEGS, HOLD3.finger_lips({ head: {} }, o)),
    thumb_ride: o => Object.assign({ stance: 'front', expr: 'hopeful', lean: -0.02 }, { legL: { a: -0.07, k: 0 }, legR: { a: 0.1, k: 0.1 } }, HOLD3.thumb_ride({ head: {} }, o)),
  });

  // ---- 'heroine': a woman "you", the hero's counterpart: the same round head, face, line, proportions and clothes (teal zip hoodie, white
  // trousers, teal trainers), her own hair, lashes and small gold studs. Hair variants: 'heroine.puffs' (default), 'heroine.twists',
  // 'heroine.wrap' (or opts.variant); 'heroine.cream' gives her the hero's skin tone instead.
  function studs(g, col, F) { [-1, 1].forEach(s => fs(g, circ(s * 100, 34, 6), F.c(col), F.lw * 0.6)); }
  function twistBun(g, F, hr, cx, cy, r) {   // a round bun of twists, the band at its base
    const col = F.c(hr.c), hi = F.c(hr.hi || hr.c), b = circ(cx, cy, r);
    fs(g, b, col, F.lw);
    g.save(); g.clip(b); g.strokeStyle = hi; g.lineWidth = F.ld * 0.9;
    for (let i = 0; i < 7; i++) { const a = TAU * i / 7 + 0.3, p = new Path2D(); p.arc(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.5, a + 1.2, a + 2.6); g.stroke(p); }
    g.restore(); strokeP(g, b, F.lw);
  }
  HAIR2.highpuffs = function (g, hr, F, back) {   // two short natural puffs high on the crown, each tied with a teal band
    if (back) { [-1, 1].forEach(sd => puff(g, F, sd * 60, -112, 42, F.c(hr.c), F.c(hr.hi || hr.c), 'hpuff' + sd)); return; }
    hairCap(g, F, hr, [[-100, 4, 1], [-104, -40], [-93, -84], [-58, -108], [0, -117], [58, -108], [93, -84], [104, -40], [100, 4, 1]],
      [[93, 2, 1], [91, -30], [82, -56], [52, -66], [0, -70], [-52, -66], [-82, -56], [-91, -30], [-93, 2, 1]]);
    polyline(g, quadPts([0, -71], [-3, -94], [0, -116], 5), F.ld);
    [-1, 1].forEach(sd => { g.save(); g.translate(sd * 44, -104); g.rotate(sd * 0.62); fs(g, rrect(-15, -5.5, 30, 11, 5.5), F.c(hr.ties || C.hoodie), F.lw * 0.8); g.restore(); });
  };
  HAIR2.twistbun = function (g, hr, F, back) {   // neat two-strand twists swept up into a bun on the crown
    if (back) { twistBun(g, F, hr, 0, -130, 46); return; }
    const p = hairCap(g, F, Object.assign({}, hr, { hi: null }), [[-100, 4, 1], [-104, -40], [-93, -84], [-58, -108], [0, -117], [58, -108], [93, -84], [104, -40], [100, 4, 1]],
      [[93, 2, 1], [91, -30], [82, -56], [52, -66], [0, -70], [-52, -66], [-82, -56], [-91, -30], [-93, 2, 1]]);
    g.save(); g.clip(p); g.strokeStyle = F.c(hr.hi || hr.c); g.lineWidth = F.ld * 0.8;
    [[-88, -36], [-72, -58], [-46, -66], [-16, -70], [16, -70], [46, -66], [72, -58], [88, -36]].forEach(([x0, y0]) => {   // each twist: a run of little slanted ticks up to the crown
      const pts = quadPts([x0, y0], [x0 * 0.75, (y0 - 118) / 2], [x0 * 0.22, -116], 9);
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b2 = pts[i + 1], d = [b2[0] - a[0], b2[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / l, d[0] / l];
        g.beginPath(); g.moveTo(a[0] - n[0] * 4.5, a[1] - n[1] * 4.5); g.lineTo(b2[0] + n[0] * 4.5, b2[1] + n[1] * 4.5); g.stroke(); }
    });
    g.restore();
    g.save(); g.translate(0, -114); fs(g, rrect(-24, -6, 48, 12, 6), F.c(hr.ties || C.hoodie), F.lw * 0.8); g.restore();
  };
  const WRAPK = [[-103, -14, 1], [-112, -66], [-100, -114], [-62, -142], [0, -152], [62, -142], [100, -114], [112, -66], [103, -14, 1], [64, -50], [0, -58], [-64, -50]];
  function wrapKnot(g, F, hr) {   // the knot on the upper side: two loops and a tucked end
    const kx = -64, ky = -128;
    [[ell(kx - 28, ky - 16, 31, 17, -0.7)], [ell(kx + 12, ky - 32, 29, 16, -1.95)]].forEach(([q]) => { fs(g, q, F.c(hr.c), F.lw * 0.9); g.save(); g.clip(q); g.fillStyle = F.c(hr.sh); g.fill(ell(kx - 4, ky - 6, 18, 30)); if (hr.motif) motif(g, F.c(hr.motif), kx - 60, ky - 60, 110, 70, 'dot', 22); g.restore(); strokeP(g, q, F.lw * 0.9); });
    fs(g, ell(kx - 5, ky - 8, 16, 13, -0.4), F.c(hr.hi || hr.c), F.lw * 0.9); polyline(g, [[kx - 13, ky - 2], [kx + 3, ky - 14]], F.ld * 0.8);
  }
  HAIR2.wrapknot = function (g, hr, F, back) {   // a smooth headwrap, a sparse print, knotted on the upper side; a little hair at the temples
    if (back) return;
    if (hr.hair) [-1, 1].forEach(sd => fs(g, spl([[sd * 100, 6, 1], [sd * 104, -24], [sd * 98, -40], [sd * 88, -30], [sd * 92, 6, 1]], true, 0.9), F.c(hr.hair), F.lw * 0.8));
    const p = spl(WRAPK, true, 0.9);
    fs(g, p, F.c(hr.c), 0);
    g.save(); g.clip(p); g.fillStyle = F.c(hr.sh); g.fill(spl([[62, -146], [118, -96], [118, 0], [92, -22], [90, -92]], true)); if (hr.motif) motif(g, F.c(hr.motif), -120, -160, 240, 150, 'dot', 30); g.restore();
    strokeP(g, p, F.lw);
    [[[-100, -36], [-36, -96], [52, -132]], [[-56, -52], [24, -88], [106, -96]]].forEach(q => strokeP(g, spl(q, false), F.ld));
    wrapKnot(g, F, hr);
  };
  Object.assign(HAIR_BACK, {
    highpuffs: (g, hr, F) => backCap(g, F, hr, CAP_LOW),
    twistbun: (g, hr, F) => { const p = backCap(g, F, Object.assign({}, hr, { hi: null }), CAP_LOW); g.save(); g.clip(p); g.strokeStyle = F.c(hr.hi || hr.c); g.lineWidth = F.ld * 0.8;
      [-80, -48, -16, 16, 48, 80].forEach(x0 => { const pts = quadPts([x0, 64], [x0 * 0.9, -20], [x0 * 0.25, -110], 10); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / l, d[0] / l]; g.beginPath(); g.moveTo(a[0] - n[0] * 4.5, a[1] - n[1] * 4.5); g.lineTo(b[0] + n[0] * 4.5, b[1] + n[1] * 4.5); g.stroke(); } });
      g.restore(); },
    wrapknot: (g, hr, F) => wrapBack(g, F, hr, [[-90, 64, 1], [-108, 20], [-112, -22], [-112, -66], [-100, -114], [-62, -142], [0, -152], [62, -142], [100, -114], [112, -66], [112, -22], [108, 20], [90, 64, 1]]),
  });
  Object.assign(HAIR_BACK_OVER, {
    highpuffs: (g, hr, F, ch) => hair(g, ch, F, true),
    twistbun: (g, hr, F, ch) => { hair(g, ch, F, true); g.save(); g.translate(0, -88); fs(g, rrect(-24, -6, 48, 12, 6), F.c(hr.ties || C.hoodie), F.lw * 0.8); g.restore(); },
    wrapknot: (g, hr, F) => wrapKnot(g, F, hr),
  });
  const HER_HAIR = {
    puffs: { k: 'highpuffs', c: C.herHair, hi: C.herHairHi, ties: C.hoodie },
    twists: { k: 'twistbun', c: C.herHair, hi: C.herHairHi, ties: C.hoodie },
    wrap: { k: 'wrapknot', c: C.herWrap, sh: C.herWrapSh, hi: C.herWrapHi, motif: C.herWrapDot, hair: C.herHair },
  };
  CAST.heroine = { skin: C.herSkin, top: CAST.hero.top, bottom: CAST.hero.bottom, shoes: CAST.hero.shoes, hair: HER_HAIR.puffs, brow: '#2A1E18',
    lashes: 1, studs: C.gold, browAdj: { lift: 0.02, arch: 0.06, thick: 0.85 }, h: 1, wk: 0.97,   // the hero's height: the sets' anchors fit her as they fit him
    ages: { kid: { kind: 'kid' }, teen: { kind: 'teen' } },
    variants: { puffs: { hair: HER_HAIR.puffs }, twists: { hair: HER_HAIR.twists }, wrap: { hair: HER_HAIR.wrap }, cream: { skin: C.skin } } };

  // ================================================================ export
  const POV = global.POV || {};
  Object.assign(POV, { W, H, C, LW, INK, rng, hashStr, lerp, clamp, mix, mul, rgba, P, spl, ell, circ, rrect, fs, polyline, tube, stage,
    CAST, TOPS, RIG, EXPR, POSES, HOLD, HANDS, PROPS, figure, drawHand, drawShoe, face, resolveExpr,
    AGES, OUTFITS, buildWho, swoonPair, baby: PROPS.baby, motif, zzz, ARMS, PARCEL_EXPR, PARCEL_BITS });
  Object.assign(POV, PROPS);   // POV.phone, POV.clock, POV.notif, ... for convenience
  // what this kit supports, for callers to check directly: POV.FEATURES.poses.includes('lie'), or POV.supports('holding', 'apron')
  POV.FEATURES = {
    who: Object.keys(CAST), aliases: Object.keys(WHO_ALIAS), ages: Object.keys(AGE_KIND), outfits: Object.keys(OUTFITS),
    poses: Object.keys(POSES), holdings: Object.keys(HOLD), arms: Object.keys(ARMS), views: ['side', 'front', 'sofa', 'back'],
    expressions: Object.keys(EXPR), hands: Object.keys(HANDS).concat(['thumb', 'stop', 'pray', 'pocket', 'none']), phoneModes: ['ear', 'front', 'show', 'out'],
    props: Object.keys(PROPS), anchors: ['head', 'headTop', 'headR', 'mouth', 'handL', 'handR', 'elbowL', 'elbowR', 'pelvis', 'knee', 'kneeL', 'kneeR', 'feet', 'seat', 'lap', 'tool',
      'scale', 'bodyScale', 'pillow', 'pillowW', 'chest', 'bed', 'toes', 'pileTop', 'back'],
    opts: ['x', 'y', 'scale', 'facing', 'pose', 'phase', 'expr', 'face', 'look', 'lookAt', 'blink', 'mouth', 'turn', 'nod', 'marks', 'light', 'lw', 'override', 'drawProp', 'prop',
      'holding', 'mode', 'phoneMode', 'tint', 'shadow', 'stride', 'seat', 'seatAt', 'thigh', 'q', 'view', 'age', 'outfit', 'bag', 'young', 'headset', 'baby', 'babyExpr', 'babyBlink',
      'babyLook', 'babyMouth', 'babyFists', 'fists', 'rot', 'headRot',
      'sweat', 'sweatPhase', 'arms', 'silhouette', 'silhouetteMix', 'alpha', 'dip', 'phoneGlow', 'fling', 'hands', 'side', 'pile', 'zip',
      'variant', 'number', 'boardText', 'boardScale', 'heavy', 'parcel', 'parcelExpr', 'oneFinger', 'contents'],
    variants: { heroine: Object.keys(CAST.heroine.variants) },
    parcelExpr: Object.keys(PARCEL_EXPR), parcelBits: PARCEL_BITS.map(b => b[0]),
    parcelOpts: ['expr', 'look', 'blink', 'mouth', 'facing', 'legs', 'phase', 'suitcase', 'badge', 'badgeSize', 'grow', 'bits', 'shopText', 'label', 'wave', 'thumb', 'open', 'squash', 'rot', 'shadow', 'tint', 'lw', 'anchor', 'face'],
    birdOpts: ['phase', 'flying', 'look', 'facing', 'blink', 'expr', 'mouth', 'whistle', 'hop', 'shadow', 'tint', 'lw'],
  };
  const FEAT_KEY = { pose: 'poses', holding: 'holdings', hold: 'holdings', arms: 'arms', view: 'views', expr: 'expressions', hand: 'hands', who: 'who', outfit: 'outfits', age: 'ages', prop: 'props', opt: 'opts', anchor: 'anchors' };
  POV.supports = (kind, name) => { const l = POV.FEATURES[FEAT_KEY[kind] || kind]; return !!(l && l.includes(name)); };
  global.POV = POV;
})(typeof window !== 'undefined' ? window : globalThis);
