import { P2, svg, shape, line, dot, dark, light, mix, torso, skirt, pleats, hairCap, curls, plume, softDot, INK, lerp } from '/engine/web/toon.js';

const HOLLY = '#1f6b3a';
// ------------------------------------------------ small shared pieces
const stacheThick = col => (c, x, y) => shape(c, P2(q => { q.moveTo(x, y - 7); q.bezierCurveTo(x + 18, y - 15, x + 44, y - 4, x + 47, y + 17); q.quadraticCurveTo(x + 26, y + 15, x, y + 6); q.quadraticCurveTo(x - 26, y + 15, x - 47, y + 17); q.bezierCurveTo(x - 44, y - 4, x - 18, y - 15, x, y - 7); }), col, { lw: 3.5, sh: 0, inside: () => { for (const s of [-1, 1]) for (let i = 1; i < 5; i++) line(c, [[x + s * i * 7, y - 6], [x + s * (i * 9 + 4), y + 12]], dark(col, .4), 2.4, .5); } });
const sideburn = (c, col, y1 = 62) => { for (const s of [-1, 1]) shape(c, P2(q => { q.moveTo(s * 118, -20); q.quadraticCurveTo(s * 119, y1 - 10, s * 92, y1 + 8); q.quadraticCurveTo(s * 88, 20, s * 97, -20); q.closePath(); }), col, { lw: 4, sh: 0 }); };
const sash = (c, B, col = '#2f7fd6') => { c.save(); c.clip(torso(B, { hem: -395, neck: 'v', drop: 30 })); const p = P2(q => { q.moveTo(-98, -720); q.lineTo(-58, -720); q.lineTo(104, -470); q.lineTo(104, -410); q.closePath(); }); shape(c, p, col, { lw: 4, sh: .1, inside: () => line(c, [[-80, -716], [104, -446]], light(col, .5), 4, .6) }); c.restore(); };
const star = (c, x, y, r) => { const p = P2(q => { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? .45 : 1; q[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); } q.closePath(); }); shape(c, p, '#eef2f7', { lw: 3, sh: 0 }); dot(c, x, y, r * .32, '#2f7fd6', 2); };
const buttons = (c, xs, y0, y1, n, col = '#e7b93c', r = 6) => { for (const x of xs) for (let i = 0; i < n; i++) dot(c, x, lerp(y0, y1, i / (n - 1 || 1)), r, col, 2.6); };
const shirtFront = (c, col = '#fbf7ee', w = 34, bottom = -560) => shape(c, P2(q => { q.moveTo(-w, -712); q.lineTo(0, bottom); q.lineTo(w, -712); q.quadraticCurveTo(0, -700, -w, -712); }), col, { lw: 4, sh: .08 });
const lapels = (c, col, w = 40, y = -545) => { for (const s of [-1, 1]) shape(c, P2(q => { q.moveTo(s * 30, -716); q.lineTo(s * (w + 24), -690); q.lineTo(s * (w + 10), -640); q.lineTo(s * (w + 22), -630); q.lineTo(s * 3, y); q.lineTo(s * 20, -640); q.closePath(); }), col, { lw: 4, sh: .12 }); };

const NAVY = '#1e2a55';
export const CAST = {
  marco: {
    m: 1.86, face: { skin: '#e2a878', iris: '#5a3a22', brow: { col: '#35211a', w: 12, l: 32 }, jaw: 1.05, stubble: '#4a2e22', nose: 1.15, rx: 116, ry: 128 },
    body: { sh: 112, wa: 88, hi: 90, armW: 50 }, legs: { col: '#2f62b0', w: 70, shoe: '#7a4a26', bootTop: 1 },
    sleeve: { col: '#d3202a', w: 50, cuff: '#a8141d', pattern: c => { c.save(); c.globalAlpha = .55; for (let y = -900; y < -150; y += 38) { c.fillStyle = '#2a0b10'; c.fillRect(-400, y, 800, 13); } for (let x = -400; x < 400; x += 38) c.fillRect(x, -950, 13, 800); c.restore(); } },
    outfit(c, { B }) {
      shape(c, torso(B, { hem: -385, neck: 'round', drop: 26 }), '#d3202a', { inside: () => { c.globalAlpha = .55; c.fillStyle = '#2a0b10'; for (let y = -716; y < -370; y += 38) c.fillRect(-200, y, 400, 13); for (let x = -190; x < 200; x += 38) c.fillRect(x, -730, 13, 400); c.globalAlpha = 1; } });
      line(c, [[0, -680], [2, -388]], INK, 4); buttons(c, [10], -640, -420, 4, '#f4e6c8', 6);
      for (const s of [-1, 1]) shape(c, P2(q => { q.moveTo(0, -676); q.lineTo(s * 40, -716); q.lineTo(s * 62, -694); q.lineTo(s * 30, -648); q.closePath(); }), '#d3202a', { lw: 4, sh: .1 });
    },
    hair(c, { S }) { hairCap(c, S, '#35211a', [[80, -52], [0, -66], [-80, -52]], { side: 26 }); },
    hat(c) { shape(c, P2(q => { q.moveTo(-122, -52); q.bezierCurveTo(-128, -160, -60, -176, 0, -176); q.bezierCurveTo(60, -176, 128, -160, 122, -52); q.closePath(); }), '#7d8794', { inside: () => { for (let i = -5; i <= 5; i++) line(c, [[i * 12, -176], [i * 24, -52]], '#454c5a', 4, .45); } }); shape(c, P2(q => q.roundRect(-128, -86, 256, 42, 16)), '#8f9aa8', { inside: () => { for (let i = -10; i <= 10; i++) line(c, [[i * 12.5, -86], [i * 12.5, -44]], '#454c5a', 4, .5); } }); },
  },
  ivy: {
    m: 1.12, face: { skin: '#8d5a3a', iris: '#4a2c18', brow: { col: '#1d1217', w: 8 }, lash: 1, jaw: .92, feat: 1.12, eyeY: 8, noseY: 46, mouthY: 78, blush: '#e0574c' },
    body: { sh: 78, wa: 66, hi: 72, armW: 40, body: .84, headS: 1.36, neck: 26 }, legs: { col: '#8d5fd3', w: 60, shoe: '#f4f0fa' },
    sleeve: { col: '#9468dc', w: 42, cuff: '#7447bd' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -385, drop: 22 }), '#9468dc', { inside: () => { for (let i = 0; i < 26; i++) { const x = ((i * 47) % 170) - 85, y = -690 + ((i * 71) % 300); star5(c, x, y, 9, '#ffe27a'); } } }); },
    hairBack(c, { P }) { const w = P.sway * 26; shape(c, P2(q => { q.moveTo(70, -110); q.bezierCurveTo(150 + w, -150, 196 + w, -60, 172 + w * 1.6, 40); q.quadraticCurveTo(160 + w, 62, 146 + w, 34); q.bezierCurveTo(150, -30, 122, -60, 70, -70); q.closePath(); }), '#1d1217', { sh: .1, inside: () => { line(c, [[110, -110], [168 + w, -60], [160 + w, 40]], '#5a4a60', 5, .5); } }); },
    hair(c, { S }) { hairCap(c, S, '#1d1217', [[70, -62], [0, -92], [-70, -62]], { side: 18 }); shape(c, P2(q => q.ellipse(92, -98, 15, 22, .7, 0, 7)), '#ffcf3f', { lw: 4 }); },
  },
  kaspar: {
    m: 1.84, face: { skin: '#eab58d', iris: '#3c7fae', brow: { col: '#4b2c18', w: 13, l: 33 }, jaw: 1, nose: 1.15, age: .5, rx: 114,
      beard(c, tx) { shape(c, P2(q => { q.moveTo(-116, 4); q.bezierCurveTo(-126, 110, -84, 178, 0, 184); q.bezierCurveTo(84, 178, 126, 110, 116, 4); q.bezierCurveTo(100, 44, 74, 54, tx + 40, 52); q.quadraticCurveTo(tx, 42, tx - 40, 52); q.bezierCurveTo(-74, 54, -100, 44, -116, 4); }), '#6b3f20', { sh: .3, inside: () => { for (let i = -9; i <= 9; i++) line(c, [[i * 11, 40 + Math.abs(i) * -2], [i * 13, 110], [i * 9, 190]], i % 2 ? '#3d210f' : '#9c6233', 3.6, .55); } }); },
      stache: stacheThick('#6b3f20'), mouthY: 82 },
    body: { sh: 116, wa: 98, hi: 104, armW: 56 }, legs: { col: '#3a2a4a', w: 60, stock: '#d9cdb6', shoe: '#2b2028' },
    sleeve: { col: '#2c2140', w: 58, cuff: '#8a5a30', cuffL: 24, cuffW: 62 },
    outfit(c, { B }) {
      shape(c, torso(B, { hem: -390, neck: 'round', drop: 24 }), '#b7232c', { inside: () => { for (let i = -3; i <= 3; i++) line(c, [[i * 20, -700], [i * 22, -390]], '#5e0c16', 4, .5); } });
      for (const s of [-1, 1]) shape(c, P2(q => { q.moveTo(s * 40, -716); q.quadraticCurveTo(s * 120, -712, s * 122, -668); q.quadraticCurveTo(s * 100, -500, s * 142, -200); q.quadraticCurveTo(s * 90, -186, s * 48, -200); q.quadraticCurveTo(s * 40, -500, s * 34, -690); q.closePath(); }), '#2c2140', { x0: s * 80 - 70, x1: s * 80 + 70, inside: () => { for (const k of [70, 96, 118]) line(c, [[s * k * .9, -640], [s * k * .85, -450], [s * k, -190]], '#120a20', 5, .5); } });
      for (const s of [-1, 1]) shape(c, P2(q => { q.moveTo(s * 34, -724); q.quadraticCurveTo(s * 118, -730, s * 116, -690); q.quadraticCurveTo(s * 84, -650, s * 74, -560); q.lineTo(s * 72, -204); q.lineTo(s * 40, -200); q.quadraticCurveTo(s * 36, -500, s * 30, -680); q.closePath(); }), '#8a5a30', { lw: 4.5, sh: .15, inside: () => { for (let y = -720; y < -200; y += 17) line(c, [[s * (40 + (y * 7) % 22), y], [s * (52 + (y * 5) % 24), y + 11]], '#4d2d12', 4, .5); } });
    },
    hair(c, { S }) { hairCap(c, S, '#6b3f20', [[96, -40], [0, -80], [-96, -40]], { side: 40 }); },
    hat(c) { shape(c, P2(q => q.ellipse(0, -128, 96, 46, 0, 0, 7)), '#1f1a26'); shape(c, P2(q => { q.moveTo(-164, -92); q.bezierCurveTo(-140, -138, 140, -146, 166, -96); q.bezierCurveTo(130, -70, -120, -62, -164, -92); }), '#2a2433', { inside: () => { line(c, [[-120, -104], [0, -124], [120, -110]], '#6c6480', 6, .5); } }); },
  },
  ursula: {
    m: 1.7, face: { skin: '#f3c6a5', iris: '#4a86b8', brow: { col: '#7a4c22', w: 7, arch: 4 }, lash: 1, lips: '#c8443f', jaw: .86 },
    body: { sh: 90, wa: 62, hi: 80 }, sleeve: { col: '#c81f2c', w: 44, cuff: '#fbf3e2', cuffL: 14, puff: 34, puffCol: '#c81f2c' },
    outfit(c, { B, P }) {
      shape(c, skirt(B, { top: -500, w: 176, sway: P.sway }), '#b01926', { x0: -170, x1: 170, inside: () => pleats(c, { top: -500, w: 176, n: 9, sway: P.sway }) });
      shape(c, torso(B, { hem: -486, neck: 'wide' }), '#c81f2c');
      shape(c, P2(q => { q.moveTo(-60, -500); q.quadraticCurveTo(-96, -200, -104 + P.sway * 40, -34); q.quadraticCurveTo(P.sway * 40, -20, 104 + P.sway * 40, -34); q.quadraticCurveTo(96, -200, 60, -500); q.closePath(); }), '#fbf3e2', { x0: -100, x1: 100, inside: () => { for (let i = -3; i <= 3; i++) line(c, [[i * 15, -490], [i * 26 + P.sway * 40, -30]], '#b8a68c', 3.5, .55); } });
      shape(c, P2(q => { q.moveTo(-40, -716); q.quadraticCurveTo(-106, -704, -100, -660); q.quadraticCurveTo(-50, -604, 0, -606); q.quadraticCurveTo(50, -604, 100, -660); q.quadraticCurveTo(106, -704, 40, -716); q.quadraticCurveTo(0, -690, -40, -716); }), '#241c2b', { lw: 4.5, inside: () => {} });
      for (let i = -4; i <= 4; i++) dot(c, i * 14, -640 + 16 - i * i * 1.6, 5.5, '#e7b93c', 2.2);
    },
    hair(c, { S }) { hairCap(c, S, '#b98238', [[78, -54], [0, -88], [-78, -54]], { side: 10 }); },
    hat(c) { shape(c, P2(q => { q.moveTo(-126, 60); q.bezierCurveTo(-160, -60, -140, -196, 0, -198); q.bezierCurveTo(140, -196, 160, -60, 126, 60); q.quadraticCurveTo(108, 40, 104, -20); q.bezierCurveTo(90, -110, -90, -110, -104, -20); q.quadraticCurveTo(-108, 40, -126, 60); }), '#fdf8ec', { x0: -150, x1: 150, inside: () => { for (const k of [1, .86, .72]) line(c, `M${-130 * k} 30 C${-140 * k} ${-190 * k} ${140 * k} ${-190 * k} ${130 * k} 30`, '#b9ad98', 3.4, .5); } }); line(c, 'M-100 -28 C-86 -108 86 -108 100 -28', '#e3a51f', 9); },
  },
  anna: {
    m: 1.18, face: { skin: '#f6cdae', iris: '#3f87c4', brow: { col: '#a8762f', w: 7 }, freckles: '#c4703c', jaw: .95, feat: 1.1, eyeY: 6, mouthY: 78 },
    body: { sh: 76, wa: 62, hi: 72, body: .86, headS: 1.32, armW: 38, neck: 26 }, sleeve: { col: '#f7ecd6', w: 40, cuff: '#e6d6b4' }, legs: { col: '#f7ecd6', w: 44, shoe: '#6b4226' }, skirtOver: 1,
    outfit(c, { B, P }) { shape(c, skirt(B, { top: -520, w: 128, hem: -80, sway: P.sway }), '#2479a8', { x0: -130, x1: 130, inside: () => pleats(c, { top: -520, hem: -80, w: 128, n: 7, sway: P.sway }) }); shape(c, torso(B, { hem: -505, neck: 'wide' }), '#2479a8'); line(c, [[-58, -512], [0, -502], [58, -512]], '#e7b93c', 8); },
    hairBack(c, { P }) { const w = P.sway * 60; for (let i = 0; i < 9; i++) { const u = i / 8; for (const s of [-1, 1]) shape(c, P2(q => q.ellipse(116 + u * 10 + w * u * u + s * 8, 26 + i * 25, 17 - u * 4, 12, s * .6, 0, 7)), '#e8b450', { lw: 4, x0: 90, x1: 150 }); } shape(c, P2(q => q.roundRect(112 + w, 250, 32, 15, 5)), '#d3202a', { lw: 4 }); shape(c, svg(`M${116 + w} 264 l24 0 l-4 34 l-16 0 z`), '#e8b450', { lw: 4 }); },
    hair(c, { S }) { hairCap(c, S, '#e8b450', [[86, -40], [40, -76, 70, -70], [0, -84], [-40, -76], [-86, -40, -70, -70]], { side: 24 }); },
    hat(c) { line(c, 'M-110 -50 C-90 -150 90 -150 110 -50', INK, 34); line(c, 'M-110 -50 C-90 -150 90 -150 110 -50', '#d3202a', 24); for (let i = 0; i < 9; i++) { const u = i / 8, x = -110 * (1 - u) ** 3 - 270 * u * (1 - u) ** 2 + 270 * u * u * (1 - u) + 110 * u ** 3, y = -50 * (1 - u) ** 3 - 450 * u * (1 - u) ** 2 - 450 * u * u * (1 - u) - 50 * u ** 3; dot(c, x, y, 6, '#fff', 0); } },
  },
  neighbour1: { // a Frenchman, about 1550
    m: 1.76, face: { skin: '#efc09b', iris: '#5a3a22', brow: { col: '#1f1418', w: 9, arch: 6 }, jaw: .7, stache: (c, x, y) => { for (const s of [-1, 1]) line(c, [[x, y + 4], [x + s * 26, y - 2], [x + s * 48, y - 20]], '#1f1418', 8); }, beard: (c, tx) => shape(c, P2(q => { q.moveTo(tx - 16, 102); q.lineTo(tx + 16, 102); q.lineTo(tx, 152); q.closePath(); }), '#1f1418', { lw: 3 }) },
    sleeve: { col: '#3a57a8', w: 46, cuff: '#fff', lace: '#fff' }, legs: { col: '#3a57a8', w: 60, stock: '#f4efe2', shoe: '#2b2028' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -390 }), '#3a57a8', { inside: () => { for (let i = -4; i <= 4; i++) line(c, [[i * 20, -700], [i * 20, -390]], '#e7b93c', 5, .8); } }); for (let i = -3; i <= 3; i++) dot(c, i * 17, -706 + (3 - Math.abs(i)) * 5, 13, '#fff', 3.4); },
    hair(c, { S }) { hairCap(c, S, '#1f1418', [[88, -40], [0, -72], [-88, -40]], { side: 34 }); },
    hat(c) { shape(c, P2(q => { q.moveTo(-134, -84); q.bezierCurveTo(-130, -176, 120, -184, 140, -92); q.quadraticCurveTo(0, -60, -134, -84); }), '#7a1f4e'); plume(c, 60, -130, 130, .7, '#fff', .9, 22); },
  },
  neighbour2: { // an Englishman
    m: 1.8, face: { skin: '#f3c4a8', iris: '#5c8a5a', brow: { col: '#a34a1c', w: 12 }, jaw: 1.05, nose: 1.2, age: .5, blush: '#e8402f', stache: stacheThick('#b5561f') },
    body: { sh: 112, wa: 100, hi: 104 }, sleeve: { col: '#3b6b46', w: 52, cuff: '#caa46a' }, legs: { col: '#5a4632', w: 62, shoe: '#2b2028' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -380 }), '#3b6b46'); buttons(c, [0], -660, -420, 5, '#caa46a', 7); shape(c, P2(q => { q.moveTo(-70, -712); q.quadraticCurveTo(0, -650, 70, -712); q.lineTo(56, -738); q.quadraticCurveTo(0, -700, -56, -738); q.closePath(); }), '#fff', { lw: 4 }); },
    hair(c, { S }) { hairCap(c, S, '#b5561f', [[88, -46], [0, -70], [-88, -46]], { side: 44 }); sideburn(c, '#b5561f'); },
    hat(c) { shape(c, P2(q => q.roundRect(-94, -196, 188, 100, [40, 40, 6, 6])), '#4b3a2a'); shape(c, P2(q => q.ellipse(0, -92, 150, 26, 0, 0, 7)), '#5a4632'); },
  },
  charlotte: {
    m: 1.68, face: { skin: '#efbb98', iris: '#4a3326', brow: { col: '#6b5a52', w: 6, arch: 5 }, lash: 1, lips: '#b93a48', jaw: 1.02, age: .7, shadow: '#8a5a72' },
    body: { sh: 90, wa: 68, hi: 88 }, sleeve: { col: '#6d6a8c', w: 42, cuff: '#fff', cuffL: 10, lace: '#fff' }, earring: '#f3f3fb',
    outfit(c, { B, P }) {
      shape(c, skirt(B, { top: -560, w: 172, sway: P.sway }), '#7d7a9e', { x0: -170, x1: 170, inside: () => { for (let y = -540; y < 0; y += 44) for (let x = -180; x < 180; x += 40) dot(c, x + (y / 44 % 2) * 20, y, 4.5, '#aeabc8'); pleats(c, { top: -560, w: 172, n: 7, sway: P.sway }); } });
      shape(c, torso(B, { hem: -556, neck: 'v', drop: 36 }), '#6d6a8c'); shape(c, P2(q => { q.moveTo(-40, -712); q.quadraticCurveTo(-52, -660, 0, -618); q.quadraticCurveTo(52, -660, 40, -712); q.quadraticCurveTo(0, -690, -40, -712); }), '#fdf8ec', { lw: 4, sh: .1 });
      shape(c, P2(q => q.roundRect(-72, -588, 144, 24, 6)), '#f0a9b8', { lw: 4 }); for (const s of [-1, 1]) shape(c, svg(`M44 -612 q${s * 26} -22 ${s * 30} 0 q${-s * 4} 20 ${-s * 30} 0`), '#f0819a', { lw: 3 }); dot(c, 44, -606, 12, '#2c4fa0', 3.4, 15);
    },
    hairBack(c) { curls(c, [[-112, -28], [-122, 14], [-112, 52, .9], [112, -28], [122, 14], [112, 52, .9]], 27, '#cfc8c4'); },
    hair(c, { S }) { hairCap(c, S, '#d8d2ce', [[70, -58], [0, -72], [-70, -58]], { side: 0 }); },
    hat(c, { P }) { plume(c, 26, -196, 150, .55 + P.sway * .3, '#fffdf5', .9, 28); plume(c, -8, -198, 128, -.02 + P.sway * .4, '#fffdf5', 1, 26); shape(c, P2(q => { q.moveTo(-128, -58); q.bezierCurveTo(-164, -160, -80, -214, 6, -212); q.bezierCurveTo(100, -210, 160, -150, 128, -58); q.quadraticCurveTo(0, -100, -128, -58); }), '#fdf6e6', { x0: -150, x1: 150, inside: () => { for (let i = 0; i < 6; i++) line(c, [[-140, -80 - i * 20], [0, -128 - i * 17], [140, -80 - i * 20]], '#b9ad98', 3.6, .5); } }); line(c, 'M-122 -66 Q0 -122 122 -66', INK, 24); line(c, 'M-122 -66 Q0 -122 122 -66', '#c9cfe0', 15); dot(c, 12, -96, 15, '#3f8fe0', 4, 20); },
  },
  youngCharlotte: {
    m: 1.62, face: { skin: '#f3c7a8', iris: '#4a3326', brow: { col: '#5a4038', w: 6, arch: 4 }, lash: 1, lips: '#d05662', jaw: .9 },
    body: { sh: 86, wa: 54, hi: 84 }, sleeve: { col: '#e9edf6', w: 40, cuff: '#fff', lace: '#fff' }, earring: '#fff',
    outfit(c, { B, P }) { shape(c, skirt(B, { top: -520, w: 214, sway: P.sway }), '#e3e8f4', { x0: -210, x1: 210, inside: () => { pleats(c, { top: -520, w: 214, n: 9, sway: P.sway, a: .18 }); for (let i = 0; i < 6; i++) line(c, [[-220, -70 - i * 4], [0, -46 - i * 4], [220, -70 - i * 4]], '#c9a24a', 2, .5); for (let x = -180; x <= 180; x += 45) dot(c, x + P.sway * 36, -110 + Math.abs(x) * -.04, 9, '#e7b93c', 2); } }); shape(c, torso(B, { hem: -506, neck: 'wide' }), '#e9edf6', { inside: () => { for (const s of [-1, 1]) line(c, [[s * 50, -690], [s * 8, -512]], '#c9a24a', 6); } }); for (const y of [-640, -596, -554]) for (const s of [-1, 1]) shape(c, svg(`M0 ${y} q${s * 30} -20 ${s * 30} 2 q${-s * 4} 16 ${-s * 30} -2`), '#7fb2e8', { lw: 3 }); },
    cape(c, { P }) { shape(c, P2(q => { q.moveTo(-80, -690); q.quadraticCurveTo(-190, -300, -236 + P.sway * 40, 4); q.lineTo(236 + P.sway * 40, 4); q.quadraticCurveTo(190, -300, 80, -690); q.closePath(); }), '#6a3aa0', { x0: -230, x1: 230, inside: () => pleats(c, { top: -660, w: 230, n: 8, hem: 0 }) }); },
    hairBack(c) { curls(c, [[-108, 40], [-112, 84, .9], [108, 40], [112, 84, .9]], 24, '#d9d2cc'); },
    hair(c, { S }) { hairCap(c, S, '#ddd6d0', [[80, -46], [0, -86], [-80, -46]], { lift: 46, side: 18 }); },
    hat(c) { crown(c, 0, -166, .8, '#cf2f4a'); },
  },
  george: {
    m: 1.82, face: { skin: '#f3bd9c', iris: '#4a86b8', brow: { col: '#c9bfb4', w: 11 }, jaw: 1.08, nose: 1.15, age: .5, blush: '#ee4f48' },
    body: { sh: 106, wa: 92, hi: 92, armW: 46 }, legs: { col: '#f7f0e0', w: 60, stock: '#fff', shoe: '#2b2028', buckle: '#e7b93c' },
    sleeve: { col: NAVY, w: 46, cuff: '#c3202e', cuffL: 24, cuffW: 52 },
    outfit(c, { B }) { shape(c, torso(B, { hem: -372, flare: 14, neck: 'v', drop: 40 }), NAVY); shape(c, P2(q => { q.moveTo(-34, -712); q.lineTo(-44, -420); q.lineTo(0, -392); q.lineTo(44, -420); q.lineTo(34, -712); q.closePath(); }), '#fbf3e2', { lw: 4 }); buttons(c, [0], -600, -430, 5); buttons(c, [-58, 58], -640, -440, 5); shape(c, P2(q => { q.moveTo(-30, -716); q.quadraticCurveTo(-34, -640, 0, -616); q.quadraticCurveTo(34, -640, 30, -716); q.closePath(); }), '#fff', { lw: 4 }); sash(c, B); star(c, 66, -590, 24); shape(c, P2(q => q.roundRect(-66, -728, 132, 26, 10)), '#c3202e', { lw: 4.5 }); },
    hair(c, { S }) { hairCap(c, S, '#f0ece6', [[88, -44], [0, -72], [-88, -44]], { side: 6, lift: 22 }); },
    hairBack(c) { shape(c, P2(q => q.ellipse(0, 96, 36, 50, 0, 0, 7)), '#f0ece6'); curls(c, [[-116, 6], [-118, 44], [116, 6], [118, 44]], 25, '#e6e1da'); },
  },
  sophia: kid({ skin: '#f7cdb1', iris: '#6b4a2c', hair: '#8a4a28', curl: 1, lash: 1, dress: '#f3ede2', sash: '#ec7f9f', shoe: '#ec7f9f' }),
  edward: {
    m: 1.16, face: { skin: '#a86c44', iris: '#3a2216', brow: { col: '#1d1217', w: 8 }, jaw: .95, feat: 1.1, eyeY: 6, mouthY: 78 },
    body: { sh: 78, wa: 66, hi: 72, body: .86, headS: 1.32, armW: 40, neck: 26 }, sleeve: { col: '#c79a50', w: 42, cuff: '#fff' }, legs: { col: '#c79a50', w: 54, shoe: '#2b2028' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -385 }), '#c79a50', { inside: () => {} }); buttons(c, [-22, 22], -640, -440, 5, '#f3d27a', 6); for (let i = -4; i <= 4; i++) dot(c, i * 17, -702 + (4 - Math.abs(i)) * 5, 14, '#fff', 3.4); },
    hair(c, { S }) { hairCap(c, S, '#1d1217', [[92, -30], [60, -54], [20, -44], [-20, -56], [-60, -44], [-92, -30]], { side: 26 }); },
  },
  harcourt: {
    m: 1.7, face: { skin: '#f6cfb4', iris: '#5c7a4a', brow: { col: '#1f1418', w: 7, arch: 6 }, lash: 1, lips: '#c23848', jaw: .84 },
    body: { sh: 84, wa: 60, hi: 80 }, sleeve: { bare: 1, w: 36, puff: 36, puffCol: '#efd668', glove: '#fffaf0' },
    outfit(c, { B, P }) { shape(c, skirt(B, { top: -590, w: 158, sway: P.sway }), '#efd668', { x0: -160, x1: 160, inside: () => pleats(c, { top: -590, w: 158, n: 8, sway: P.sway }) }); shape(c, torso(B, { hem: -584, neck: 'wide' }), '#f3de7e', { inside: () => { for (const s of [-1, 1]) line(c, [[s * 58, -690], [s * 34, -640], [s * 28, -590]], '#a8892c', 4, .5); } }); shape(c, P2(q => q.roundRect(-68, -606, 136, 20, 5)), HOLLY, { lw: 4 }); for (let i = -4; i <= 4; i++) dot(c, i * 9.5, -716 + (16 - i * i) * 1.5, 5.4, '#fff', 2.2); },
    hair(c, { S }) { hairCap(c, S, '#1f1418', [[84, -34], [40, -70], [0, -56], [-40, -70], [-84, -34]], { side: 32 }); curls(c, [[-104, 22, .8], [-102, 48, .7], [104, 22, .8], [102, 48, .7]], 20, '#1f1418', 4); },
    hat(c, { P }) { for (const [x, a] of [[-26, -.45], [24, .4], [0, 0]]) plume(c, x, -138, 118, a + P.sway * .3, '#fffdf5', a < 0 ? -.8 : .8, 21); line(c, 'M-104 -76 Q0 -160 104 -76', INK, 24); line(c, 'M-104 -76 Q0 -160 104 -76', HOLLY, 15); },
  },
  footman: {
    m: 1.8, face: { skin: '#e8b28a', iris: '#4a3a2a', brow: { col: '#5a4a42', w: 9 }, jaw: .9 }, legs: { col: '#f0e6cc', w: 58, stock: '#fff', shoe: '#2b2028', buckle: '#e7b93c' },
    sleeve: { col: '#a01c2c', w: 44, cuff: '#e7b93c' }, outfit(c, { B }) { shape(c, torso(B, { hem: -366, flare: 12 }), '#a01c2c'); shape(c, P2(q => q.rect(-26, -690, 52, 290)), '#e7c55a', { lw: 4 }); buttons(c, [0], -640, -430, 5, '#fff', 5); shape(c, P2(q => { q.moveTo(-26, -716); q.lineTo(0, -620); q.lineTo(26, -716); q.closePath(); }), '#fff', { lw: 4 }); },
    hair(c, { S }) { hairCap(c, S, '#efeae2', [[84, -46], [0, -74], [-84, -46]], { side: 0, lift: 18 }); }, hairBack(c) { curls(c, [[-114, 10], [114, 10]], 26, '#e6e1da'); },
  },
  victoria: {
    m: 1.6, face: { skin: '#f7ccb0', iris: '#4a90cc', brow: { col: '#6b4630', w: 7, arch: 3 }, lash: 1, lips: '#cf5460', jaw: .98 },
    body: { sh: 86, wa: 56, hi: 84 }, sleeve: { bare: 1, w: 37, puff: 38, puffCol: '#fbf3e6' }, earring: '#fff',
    outfit(c, { B, P }) { shape(c, skirt(B, { top: -506, w: 226, sway: P.sway }), '#fbf0de', { x0: -220, x1: 220, inside: () => { pleats(c, { top: -506, w: 226, n: 10, sway: P.sway }); for (const y of [-190, -110, -40]) for (let x = -240; x < 240; x += 26) dot(c, x + P.sway * 30, y + 10 * Math.cos(x / 130), 15, '#fffaf0', 2.4, 11); } }); shape(c, torso(B, { hem: -490, neck: 'wide' }), '#fbf0de', { inside: () => { for (const s of [-1, 1]) line(c, [[s * 40, -660], [s * 10, -494]], '#b8a68c', 4, .5); } }); for (let i = -4; i <= 4; i++) dot(c, i * 20, -672 + (16 - i * i) * 1.4, 17, '#fffdf6', 3, 13); if (!P.noSash) sash(c, { ...B, sh: 82 }); dot(c, 0, -690, 9, '#3f8fe0', 3, 11); },
    hair(c, { S }) { hairCap(c, S, '#6b4028', [[96, 6], [56, -52, 86, -46], [0, -104], [-56, -52], [-96, 6, -86, -46]], { side: 36 }); for (const s of [-1, 1]) curls(c, [[s * 108, 24, 1], [s * 108, 40, .6]], 23, '#6b4028', 4); },
    hat(c) { crown(c, 0, -122, .84, '#c3202e'); },
  },
  albert: {
    m: 1.8, face: { skin: '#f0bf9b', iris: '#4a86b8', brow: { col: '#33201a', w: 11 }, jaw: .96, stache: stacheThick('#33201a') },
    body: { sh: 104, wa: 78, hi: 82 }, legs: { col: '#211a2b', w: 58, shoe: '#120d16' }, sleeve: { col: '#241c30', w: 46, cuff: '#fff', cuffL: 9 },
    outfit(c, { B, P }) { shape(c, torso(B, { hem: -372, neck: 'v', drop: 60 }), '#241c30'); shape(c, P2(q => { q.moveTo(-40, -712); q.lineTo(-28, -520); q.lineTo(0, -498); q.lineTo(28, -520); q.lineTo(40, -712); q.closePath(); }), '#fff', { lw: 4 }); buttons(c, [0], -640, -540, 3, '#e7b93c', 5); lapels(c, '#33283f', 44, -500); if (!P.noSash) { sash(c, B); star(c, 64, -590, 22); } shape(c, P2(q => { q.moveTo(-44, -716); q.lineTo(0, -700); q.lineTo(44, -716); q.lineTo(40, -676); q.lineTo(0, -694); q.lineTo(-40, -676); q.closePath(); }), '#fff', { lw: 3.6 }); },
    hair(c, { S }) { hairCap(c, S, '#33201a', [[98, -34], [50, -86, 84, -80], [-10, -70], [-98, -34, -80, -78]], { side: 20 }); sideburn(c, '#33201a', 58); },
  },
  vicky: { ...kid({ skin: '#f7ccb0', iris: '#4a90cc', hair: '#8f5a30', long: 1, lash: 1, dress: '#fbf3e6', sash: '#e9c46a', shoe: '#2b2028' }) },
  bertie: {
    m: 1.1, face: { skin: '#f7ccb0', iris: '#4a90cc', brow: { col: '#a9793a', w: 7 }, jaw: .98, feat: 1.1, eyeY: 6, mouthY: 78 },
    body: { sh: 78, wa: 68, hi: 74, body: .86, headS: 1.32, armW: 40, neck: 26 }, sleeve: { col: '#fbf7ee', w: 42, cuff: NAVY }, legs: { col: '#fbf7ee', w: 58, shoe: '#1b1420' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -385, neck: 'v' }), '#fbf7ee'); for (const s of [-1, 1]) shape(c, P2(q => { q.moveTo(0, -600); q.lineTo(s * 34, -716); q.lineTo(s * 84, -700); q.lineTo(s * 80, -640); q.closePath(); }), NAVY, { lw: 4, inside: () => line(c, [[s * 8, -616], [s * 74, -650]], '#fff', 4) }); shape(c, svg('M0 -606 l-16 40 l16 -10 l16 10 z'), '#2b2028', { lw: 3 }); },
    hair(c, { S }) { hairCap(c, S, '#dda851', [[94, -34], [30, -74, 74, -74], [-94, -30, -40, -84]], { side: 24 }); },
  },
  silas: {
    m: 1.76, face: { skin: '#f3c6a4', iris: '#5c8a5a', brow: { col: '#a8461a', w: 11 }, jaw: .98, freckles: '#c06a38', nose: 1.1, glasses: (c, x, y) => { for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 45, y + 4, 36, 0, 7); c.fillStyle = 'rgba(210,235,255,.22)'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#a9812c'; c.stroke(); line(c, [[x + s * 45 - 18, y - 10], [x + s * 45 - 8, y - 20]], '#fff', 5, .8); line(c, [[x + s * 80, y], [s * 112, y - 8]], '#a9812c', 5); } line(c, [[x - 10, y], [x, y - 7], [x + 10, y]], '#a9812c', 6); } },
    body: { sh: 98, wa: 78, hi: 82 }, sleeve: { col: '#fbf7ee', w: 46, cuff: '#e6dcc6', pattern: c => { } }, legs: { col: '#6b5038', w: 60, shoe: '#2b2028' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -390 }), '#fbf7ee'); shape(c, P2(q => { q.moveTo(-88, -694); q.lineTo(-76, -390); q.lineTo(76, -390); q.lineTo(88, -694); q.lineTo(38, -712); q.lineTo(0, -560); q.lineTo(-38, -712); q.closePath(); }), '#45506b', { lw: 4.5 }); buttons(c, [0], -530, -420, 3); shape(c, svg('M0 -690 l-34 -16 l4 34 z M0 -690 l34 -16 l-4 34 z M0 -690 l-12 70 l12 14 l12 -14 z'), '#a01c2c', { lw: 3.6 }); },
    hairBack(c) { curls(c, [[-112, -60], [-124, -22], [-116, 18], [112, -60], [124, -22], [116, 18]], 31, '#cf5f1e'); },
    hair(c, { S }) { hairCap(c, S, '#cf5f1e', [[92, -52], [0, -84], [-92, -52]], { side: -30, lift: 14 }); curls(c, [[-96, -92], [-66, -124], [-26, -140], [18, -142], [60, -126], [94, -94], [-46, -96, .9], [0, -106, .9], [44, -98, .9]], 28, '#dd6a24'); },
  },
  poor: {
    m: 1.72, face: { skin: '#eab792', iris: '#5a6a7a', brow: { col: '#5a4630', w: 11 }, jaw: .9, stubble: '#5a4630', age: .6 }, body: { sh: 92, wa: 74, hi: 78 },
    sleeve: { col: '#7a6a58', w: 46, cuff: '#5a4a3c' }, legs: { col: '#4d4438', w: 58, shoe: '#2b2028' },
    outfit(c, { B }) { shape(c, torso(B, { hem: -372, flare: 6 }), '#7a6a58', { inside: () => { c.fillStyle = '#94765a'; c.fillRect(20, -520, 46, 50); line(c, [[20, -520], [66, -520], [66, -470]], '#f0e6cc', 3, .7); } }); line(c, [[0, -690], [0, -374]], INK, 4); shape(c, P2(q => { q.moveTo(-60, -716); q.quadraticCurveTo(0, -650, 60, -716); q.lineTo(66, -690); q.quadraticCurveTo(0, -616, -66, -690); q.closePath(); }), '#a8432f', { lw: 4 }); },
    hair(c, { S }) { hairCap(c, S, '#5a4630', [[92, -40], [0, -64], [-92, -40]], { side: 36 }); },
    hat(c) { shape(c, P2(q => { q.moveTo(-124, -66); q.bezierCurveTo(-140, -160, 110, -186, 124, -76); q.closePath(); }), '#5c5348'); shape(c, P2(q => { q.moveTo(-10, -84); q.quadraticCurveTo(120, -106, 158, -56); q.quadraticCurveTo(60, -64, -10, -64); q.closePath(); }), '#4a4238'); },
  },
};
function star5(c, x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? .45 : 1; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); } c.closePath(); c.fillStyle = col; c.fill(); }
export function crown(c, x, y, k, cap) {
  c.save(); c.translate(x, y); c.scale(k, k);
  shape(c, P2(q => { q.moveTo(-54, -14); q.bezierCurveTo(-74, -84, -26, -96, 0, -84); q.bezierCurveTo(26, -96, 74, -84, 54, -14); q.closePath(); }), cap, { lw: 5 });
  for (const s of [-1, 1]) line(c, `M${s * 54} -14 C${s * 78} -84 ${s * 26} -104 0 -86`, '#e7b93c', 9); line(c, [[0, -14], [0, -86]], '#e7b93c', 9);
  shape(c, P2(q => { q.moveTo(-62, 8); q.lineTo(-62, -30); q.lineTo(-44, -14); q.lineTo(-30, -36); q.lineTo(-15, -14); q.lineTo(0, -38); q.lineTo(15, -14); q.lineTo(30, -36); q.lineTo(44, -14); q.lineTo(62, -30); q.lineTo(62, 8); q.quadraticCurveTo(0, 22, -62, 8); }), '#f2c94c', { lw: 5, sh: .3, x0: -60, x1: 60 });
  for (const [i, k2] of [[-40, '#3f8fe0'], [-14, '#d3202a'], [14, '#2f9e5a'], [40, '#d3202a']]) dot(c, i, 2, 6, k2, 2.4);
  shape(c, svg('M-6 -88 l0 -10 l-10 0 l0 -11 l10 0 l0 -10 l12 0 l0 10 l10 0 l0 11 l-10 0 l0 10 z'), '#f2c94c', { lw: 3.4 }); c.restore();
}
function kid({ skin, iris, hair, curl, long, lash, dress, sash: sc, shoe }) {
  return {
    m: 1.12, face: { skin, iris, brow: { col: dark(hair, .2), w: 7 }, lash, jaw: .95, feat: 1.1, eyeY: 6, mouthY: 78, lips: lash ? '#d86a70' : undefined },
    body: { sh: 74, wa: 60, hi: 70, body: .86, headS: 1.32, armW: 36, neck: 26 }, sleeve: { bare: 1, w: 34, puff: 34, puffCol: dress }, legs: { col: '#fff', w: 42, shoe }, skirtOver: 1,
    outfit(c, { B, P }) { shape(c, skirt(B, { top: -540, w: 132, hem: -96, sway: P.sway }), dress, { x0: -130, x1: 130, inside: () => { pleats(c, { top: -540, hem: -96, w: 132, n: 8, sway: P.sway }); } }); shape(c, torso(B, { hem: -530, neck: 'wide' }), dress); shape(c, P2(q => q.roundRect(-66, -556, 132, 24, 6)), sc, { lw: 4 }); for (const s of [-1, 1]) shape(c, svg(`M30 -545 q${s * 34} -24 ${s * 34} 4 q${-s * 4} 20 ${-s * 34} -4`), sc, { lw: 3.4 }); },
    hairBack(c, { P }) { if (long) shape(c, P2(q => { const w = P.sway * 40; q.moveTo(-112, -50); q.bezierCurveTo(-150, 60, -146 + w, 150, -124 + w, 214); q.quadraticCurveTo(0, 190, 124 + w, 214); q.bezierCurveTo(146 + w, 150, 150, 60, 112, -50); q.closePath(); }), hair, { inside: () => { for (let i = -5; i <= 5; i++) line(c, [[i * 20, -20], [i * 25, 100], [i * 22 + P.sway * 40, 214]], i % 2 ? dark(hair, .35) : light(hair, .3), 4, .5); } }); if (curl) curls(c, [[-108, -30], [-116, 12], [-104, 50], [108, -30], [116, 12], [104, 50]], 28, hair); },
    hair(c, { S }) { hairCap(c, S, hair, long ? [[94, -20], [46, -72, 86, -64], [0, -102], [-46, -72], [-94, -20, -86, -64]] : [[88, -48], [0, -80], [-88, -48]], { side: long ? 40 : -10 }); if (curl) curls(c, [[-84, -84], [-52, -112], [-12, -124], [30, -120], [68, -100], [94, -66]], 25, hair); },
  };
}
// People for crowds: same drawing, different clothes, hair and skin.
const SK = ['#f3c6a4', '#8d5a3a', '#e2a878', '#f7ccb0', '#a86c44', '#f0bf9b'], HR = ['#33201a', '#8a4a28', '#cf8f3e', '#1d1217', '#8d8a90', '#a8461a'], CO = ['#2f6f8f', '#8f2f3f', '#4a6b3a', '#5a3f7a', '#a86a2a', '#34405f', '#b0483a'];
export function crowd(i) {
  const k = 'x' + i; if (CAST[k]) return k; const sk = SK[i % 6], hr = HR[(i * 5 + 1) % 6], co = CO[(i * 3) % 7], co2 = CO[(i * 3 + 2) % 7], f = i % 2;
  const base = { m: 1.62 + ((i * 7) % 5) * .05 + (f ? 0 : .1), face: { skin: sk, iris: ['#4a86b8', '#4a2c18', '#5c8a5a'][i % 3], brow: { col: dark(hr, .15), w: f ? 7 : 11 }, lash: f, lips: f ? '#c8505a' : undefined, jaw: .85 + (i % 3) * .1, stache: !f && i % 4 === 0 ? stacheThick(hr) : undefined } };
  if (f) Object.assign(base, { body: { sh: 86, wa: 58, hi: 82 }, sleeve: { col: co, w: 42, cuff: '#fff' }, outfit(c, { B, P }) { shape(c, skirt(B, { top: -506, w: 200, sway: P.sway }), co, { x0: -200, x1: 200, inside: () => pleats(c, { top: -506, w: 200, n: 9, sway: P.sway }) }); shape(c, torso(B, { hem: -490 }), co); shape(c, P2(q => { q.moveTo(-90, -690); q.quadraticCurveTo(0, -560, 90, -690); q.lineTo(40, -714); q.quadraticCurveTo(0, -680, -40, -714); q.closePath(); }), co2, { lw: 4, inside: () => { for (let j = -8; j < 9; j++) line(c, [[j * 12, -720], [j * 12 + 20, -560]], light(co2, .4), 3, .5); } }); }, hair(c, { S }) { hairCap(c, S, hr, [[94, -10], [0, -96, 60, -60], [-94, -10, -60, -60]], { side: 40 }); }, hat(c) { shape(c, P2(q => { q.moveTo(-128, 30); q.bezierCurveTo(-160, -120, -80, -186, 0, -186); q.bezierCurveTo(80, -186, 160, -120, 128, 30); q.quadraticCurveTo(116, -60, 60, -104); q.quadraticCurveTo(0, -128, -60, -104); q.quadraticCurveTo(-116, -60, -128, 30); }), co2, { x0: -140, x1: 140 }); dot(c, 86, -120, 16, '#fff3c4', 4); } });
  else Object.assign(base, { body: { sh: 102, wa: 80, hi: 84 }, legs: { col: dark(co2, .4), w: 58, shoe: '#1b1420' }, sleeve: { col: co, w: 46, cuff: '#fff', cuffL: 9 }, outfit(c, { B }) { shape(c, torso(B, { hem: -350, flare: 12, neck: 'v' }), co); shirtFront(c, '#fff', 34, -560); lapels(c, dark(co, .2), 40, -540); shape(c, svg('M0 -690 l-30 -16 l4 34 z M0 -690 l30 -16 l-4 34 z'), co2, { lw: 3.6 }); buttons(c, [0], -520, -410, 3); }, hair(c, { S }) { hairCap(c, S, hr, [[92, -40], [0, -66], [-92, -40]], { side: 36 }); }, hat: i % 3 === 1 ? undefined : c => { shape(c, P2(q => { q.moveTo(-88, -90); q.lineTo(-96, -236); q.quadraticCurveTo(0, -254, 96, -236); q.lineTo(88, -90); q.closePath(); }), '#2a2433', { inside: () => { c.fillStyle = co2; c.fillRect(-120, -124, 240, 30); } }); shape(c, P2(q => q.ellipse(0, -90, 140, 24, 0, 0, 7)), '#2a2433'); } });
  CAST[k] = base; return k;
}
export { star5, kid };
