/* Q03 · THE BEDROOM ("That night" to "The spouse calls her sister")
   The bedroom at night: the spouse sits up in bed with her phone, your friend on the edge of the bed; "five little words": five ticks
   pop and fill. Closer: he leans in and whispers, "Just so you know, don't repeat it", the parcel on the duvet between them; her
   eyes go wide, then smug. "That is how every secret leaves the building": the parcel tiptoes off the bed and out of the door with a
   little suitcase. In the hallway it stops; on "promoted" a PROMOTED rosette pins on and it stands proud. Tracking update #2. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('that night'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    night: W('that night'), friendIs: W('your friend is'), bedroom: W('bedroom'), spouse: W('spouse'), say: W('they say'), five: W('five'), little: W('little'), words: W('words'), wordsEnd: Wend('words'),
    just: W('just so you know'), know: W('know'), dont: W("don't"), repeat: W('repeat'), repeatEnd: Wend('repeat it'),
    just2: W('just so you know', 2), that: W('that is how'), every: W('every secret'), leaves: W('leaves'), building: W('building'),
    escape: W('escape'), promoted: W('promoted'), promotedEnd: Wend('promoted'), tracking: W('tracking update'), transit: W('transit'), bedroom2: W('bedroom', 2), t1040: W('1040'), end: FILM.W('the spouse calls'),
  };
  const NIGHT = { tod: 'night', lamp: true, two: true, clock: false };
  const SHIFT1 = -60, SHIFT2 = -40;   // toward the headboard
  // the couple in bed (the kit's o.two): the spouse at lie2 (behind and above, drawn first), your friend at lie, both awake, the duvet
  // over both from the chest down (bedroomFront with two); clipped at the mattress so nothing shows below the bed
  function couple(c, so, o) {
    o = o || {}; const g = c.g, t = c.t; c.set('bedroom', Object.assign({ t }, so));
    const a2 = c.anchor('bedroom', 'lie2', [960, 640, 0.86]), a1 = c.anchor('bedroom', 'lie', [880, 672, 0.9]);
    g.save(); g.beginPath(); g.rect(-2000, -2000, 6000, a1.y + 40 + 2000); g.clip();
    // both heads well up the pillows, so the duvet's hem crosses their chests, never their faces
    const sp = c.fig('auntie2', Object.assign({ x: a2.x + SHIFT2, y: a2.y, s: a2.s || 0.86, face: -1, pose: 'lie', expr: 'neutral', shadow: false }, o.spouse || {}));
    const fr = c.fig('friend', Object.assign({ x: a1.x + SHIFT1, y: a1.y, s: a1.s || 0.9, face: -1, pose: 'lie', expr: 'happy', shadow: false }, o.friend || {}));
    g.restore();
    if (o.under) o.under(c, a1, a2);
    c.setFront('bedroom', Object.assign({}, so, { duvet: 1 }));
    if (o.parcel) o.parcel(c, a1, a2);
    return { sp, fr, a1, a2 };
  }
  // a cupped hand beside a mouth (the friend's skin), k 0..1 rising into place
  function cuppedHand(g, x, y, s, k) {
    g.save(); g.translate(x, y + (1 - k) * 60 * s); g.rotate(-0.5); g.scale(s, s); g.globalAlpha *= Math.min(1, k * 3);
    g.beginPath(); g.ellipse(0, 0, 30, 40, 0, 0, Math.PI * 2); g.fillStyle = '#FCEBCB'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1c1c1c'; g.stroke();
    for (const yy of [-14, 0, 14]) { g.beginPath(); g.moveTo(8, yy); g.lineTo(28, yy - 4); g.lineWidth = 3; g.stroke(); }
    g.beginPath(); g.moveTo(-26, 30); g.lineTo(-40, 90); g.lineWidth = 34; g.strokeStyle = '#1c1c1c'; g.stroke(); g.lineWidth = 24; g.strokeStyle = '#D14A44'; g.stroke();
    g.restore();
  }
  // the whisper: small arcs from one mouth toward the other head
  function whisperArcs(g, from, to, t, k) {
    if (k <= 0 || !from || !to) return; const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
    g.save(); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = ((t * 1.6) + i / 3) % 1; g.globalAlpha = (1 - u) * k; g.beginPath(); g.arc(from[0] + Math.cos(a) * (40 + u * 90), from[1] + Math.sin(a) * (40 + u * 90), 22 + u * 22, a - 0.7, a + 0.7); g.lineWidth = 7; g.strokeStyle = '#1c1c1c'; g.stroke(); } g.restore();
  }

  FILM.seq({
    id: 'Q03', title: 'The bedroom', chapter: 'The bedroom', from: T.night,
    sound(S) {
      S.bed('music', T.night, T.end, { mood: 'the sly bed thinned out for night: muted pizzicato, a soft clock-like tick' });
      S.bed('crickets_loop', T.night, T.escape, { level: -26 });
      [0, 1, 2, 3, 4].forEach(i => S.cue('tick', T.little + i * 0.2, { x: 720 + i * 120 }));
      S.cue('whisper', T.just + 0.05, { x: 980 }); S.cue('gasp', T.repeat, { x: 760 });
      S.cue('tiptoe', T.that, { x: 1100, n: 8 }); S.cue('door', T.building, { x: 1700 });
      S.cue('badge_pin', T.promoted + 0.1, { x: 900 }); S.cue('fanfare_small', T.promotedEnd, { x: 960 });
      S.cue('track_slide', T.tracking, { x: 1260 }); S.cue('track_ding', T.bedroom2, { x: 1260 });
    },
    shots: [
      { at: T.night, name: 'the bedroom at night: the spouse sits up in bed with her phone, your friend on the bed\'s edge; "five little words": five ticks', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.07, x: 900, y: 560 },
        draw(c) {
          const t = c.t; c.camera({ x: 920, y: 520, zoom: 1.12 });
          const turned = t > T.say - 0.2;
          couple(c, NIGHT, { spouse: { expr: turned ? 'happy' : 'neutral', look: turned ? [0.3, 0.6] : [0, -0.4], blinks: [T.night + 1.1] }, friend: { expr: 'happy', look: turned ? [-0.2, -0.8] : [0, -0.3], talk: [T.say, T.wordsEnd] } });
          c.reset(); TOLD.ticks(c.g, 1380, 150, 0.8, 5, 5 * seg(t, T.little, T.wordsEnd + 0.1), seg(t, T.five - 0.05, T.five + 0.35));
        } },
      { at: T.just, name: 'closer: he leans in and whispers "Just so you know, don\'t repeat it", the parcel on the duvet between them; her eyes go wide', in: 'cut', push: { from: 1.0, to: 1.08, x: 860, y: 460 },
        draw(c) {
          const t = c.t; c.camera({ x: 760, y: 480, zoom: 1.6 });
          const wide = t > T.dont, smug = t > T.repeatEnd + 0.2;
          const r = couple(c, NIGHT, {
            spouse: { expr: smug ? 'smug' : wide ? 'surprised' : 'neutral', look: [-0.5, 0.9], dx: -18 * seg(t, T.just + 0.2, T.just + 0.6), dy: 14 * seg(t, T.just + 0.2, T.just + 0.6), faceOver: wide && !smug ? { eyes: { r: 1.2, pupil: 0.7 } } : null },
            friend: { expr: 'sweet', look: [0.7, -0.9], talk: [T.just, T.repeatEnd], dx: 10 },
            parcel(cc, a1) { TOLD.parcel(cc.g, a1.x + 190, a1.y - 40, 1.0, { expr: 'sneaky', look: [-0.8, -0.5], t }); },
          });
          const hf = ART.head(null, r.fr), hs = ART.head(null, r.sp), wk = seg(t, T.just - 0.1, T.just + 0.15) * (1 - seg(t, T.repeatEnd + 0.1, T.repeatEnd + 0.4));
          if (wk > 0) cuppedHand(c.g, hf.x + hf.r * 0.62, hf.y + hf.r * 0.22, hf.r / 100, wk);
          whisperArcs(c.g, [hf.x + hf.r * 0.5, hf.y - hf.r * 0.3], [hs.x, hs.y], t, seg(t, T.just, T.just + 0.2) * (1 - seg(t, T.repeatEnd, T.repeatEnd + 0.3)));
        } },
      { at: T.just2, name: '"that is how every secret leaves the building": the parcel tiptoes off the bed and out of the door with a little suitcase', in: 'cut', push: { from: 1.0, to: 1.05, x: 1200, y: 600 },
        draw(c) {
          const t = c.t, door0 = c.anchor('bedroom', 'door', [1705, 905, 0.92]), wk0 = FILM.walk(t, T.that, T.building + 0.2, 1000, door0.x - 30, {});
          c.camera({ x: lerp(1000, door0.x - 200, seg(t, T.that, T.building + 0.2, 'inOutSine')), y: lerp(600, 680, seg(t, T.just2, T.building)), zoom: lerp(1.15, 1.55, seg(t, T.just2 + 0.3, T.building, 'inOutSine')) });
          const door = c.anchor('bedroom', 'door', [1705, 905, 0.92]);
          const hop = seg(t, T.just2 + 0.2, T.that + 0.2), wk = FILM.walk(t, T.that, T.building + 0.2, 1000, door.x - 30, { s: 0.6, stride: 130 });
          couple(c, NIGHT, { spouse: { expr: 'smug', look: [0.6, -0.4] }, friend: { expr: 'asleep', blink: 1 } });
          const gone = seg(t, T.building + 0.1, T.building + 0.5);
          // off the bed's foot onto the floor, then the tiptoe walk to the door, slipping out
          if (gone < 1) { const x = t < T.that ? lerp(930, 1000, hop) : wk.x, y = t < T.that ? lerp(640, 975, ease.inQuad(hop)) - Math.sin(hop * Math.PI) * 80 : 975;   // off the bed, then the tiptoe to the door
            c.g.save(); c.g.globalAlpha = 1 - gone; TOLD.parcel(c.g, x, y, 1.25, { legs: true, tiptoe: true, phase: wk.walk / 2, suitcase: true, expr: 'sneaky', look: [1, 0], t }); c.g.restore(); }
        } },
      { at: T.escape, name: 'the hallway: the parcel stops; on "promoted" a PROMOTED rosette pins on and it stands proud', in: { type: 'wipe', dir: 'right' }, push: { from: 1.02, to: 1.1, x: 960, y: 560 },
        draw(c) {
          const t = c.t; YC.ground(c, 'lilac'); const g = c.g; g.fillStyle = '#A894C4'; g.fillRect(0, 860, 1920, 220); g.beginPath(); g.moveTo(0, 860); g.lineTo(1920, 860); g.lineWidth = 4; g.strokeStyle = '#1c1c1c'; g.stroke();
          const pk = seg(t, T.promoted + 0.05, T.promoted + 0.4), proud = t > T.promoted + 0.2, stretch = 1 + 0.06 * ease.outBack(seg(t, T.promoted + 0.2, T.promotedEnd + 0.2), 2);
          g.save(); g.translate(960, 950); g.scale(1, stretch); g.translate(-960, -950);
          TOLD.parcel(g, 960, 980, 3.4, { legs: true, suitcase: true, expr: proud ? 'proud' : 'neutral', look: [0.4, 0], badge: pk > 0.3 ? 'PROMOTED' : false, squash: pk > 0 && pk < 1 ? -0.3 * Math.sin(pk * Math.PI) : 0, t });
          if (pk > 0 && pk < 1) { c.flash(0.25 * (1 - pk)); GFX.sparkles(g, 1180, 760, 120 * pk + 40, t, 6, '#FFFFFF'); }
          g.restore();
          if (proud) GFX.sparkles(g, 960, 420, 340, t, 8, '#FFE38A');
        } },
      { at: T.tracking, name: 'tracking update #2: BEDROOM, 10:40 PM; the parcel at the left, suitcase in hand, rosette on', in: 'cut', push: { from: 1.0, to: 1.04 },
        draw(c) {
          const t = c.t;
          TOLD.track(c, { lit: 2, litAt: T.bedroom2, left(cc) { TOLD.parcel(cc.g, 340, 960, 2.0, { legs: true, suitcase: true, badge: 'PROMOTED', badgeSize: 26, expr: 'proud', look: [0.6, 0], t, phase: 0 }); } });
        } },
    ],
  });
})();
