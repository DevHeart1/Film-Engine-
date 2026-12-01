/* Q06 · WHO IS THE VILLAIN? ("So who is the villain here?" to "So here is how to stop it")
   A line-up wall: the friend, the spouse, the sister, the pastor's wife and Mum, each holding a number (a camera flash). "Nobody?":
   each shrugs, innocent. A slow pan along the five, a halo popping over each in turn ("Nobody lied"). "Everyone just told one
   person": the five in a row, each turning to whisper to the next, the parcel hopping along above them. "Every person believes they
   are the last stop": each beside a little LAST STOP sign, quite sure. The street of houses: shutters and doors pop open one by one,
   neighbours peeking out. The plot twist: a van marked EXPRESS, the parcel standing in its back doors; the doors shut and it zooms off,
   the parcel waving from the back. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('so who is the villain'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    so: W('so who'), villain: W('villain'), here: W('here'), look: W('look at it'), lied: W('nobody lied'), said: W('nobody said'), spread: W('spread'), spreadEnd: Wend('spread this'),
    everyone: W('everyone just told'), person: W('one person'), and: W('and that is the trick'), trick: W('trick'), every: W('every person'), believes: W('believes'), last: W('last stop'), stopEnd: Wend('last stop'),
    but: W('but one person'), tells: W('tells'), five: W('five stops'), later: W('later'), whole: W('the whole street'), street: W('street'), knows: W('knows'), business: W('business'), businessEnd: Wend('business'),
    plot: W('and the plot'), twist: W('twist'), your: W('your secret did'), leak: W('leak'), it: W('it was shipped'), shipped: W('shipped'), express: W('express'), end: FILM.W('so here is how'),
  };
  T.nobody = W('nobody', { after: T.here });
  // the five who passed it on, left to right, in the order they told
  const FIVE = ['friend', 'auntie2', 'cousin2', 'auntie', 'mum'];
  const XS = [330, 645, 960, 1275, 1590];
  const ground = (c, col, floor) => { YC.ground(c, col); const g = c.g; g.fillStyle = floor; g.fillRect(0, 900, 1920, 180); g.beginPath(); g.moveTo(0, 900); g.lineTo(1920, 900); g.lineWidth = 4; g.strokeStyle = '#1c1c1c'; g.stroke(); };
  const lineup = (c, o) => {
    const t = c.t, L = TOLD.card(c, 'lineup', { numbers: false, n: 5 }), an = (L && L.anchors) || {};
    return FIVE.map((who, i) => { const sl = an['slot' + (i + 1)]; return TOLD.fig(c, who, Object.assign({ x: sl ? sl.x : XS[i], y: sl ? sl.y : 1000, s: sl ? sl.s * 0.85 : 0.68, face: 1, hold: 'number_board', number: i + 1, expr: 'neutral', turn: 0, look: [0, 0], blinks: [T.so + 0.4 + i * 0.3] }, o ? o(i) : {})); });
  };
  // the van's back opening in card space (the kit's: 120 x 290, the content point 55% of the way down): draw inside it only
  const inDoor = (g, x, y, fn) => { g.save(); g.beginPath(); g.rect(x - 280, y - 0.55 * 290, 340, 290); g.clip(); fn(); g.restore(); };   // the opening, and the open air behind the van to its left (to lean out into)
  const NEIGHBOURS = ['fb_dad', 'fb_sister.grown', 'boss', 'fb_okafor_son', 'fb_brother.grown', 'coworker', 'fb_uncle2', 'fb_auntie3', 'stranger', 'fb_cousin1'];

  FILM.seq({
    id: 'Q06', title: 'Who is the villain?', chapter: 'Who is the villain?', from: T.so,
    sound(S) {
      S.bed('music', T.so, T.but, { mood: 'a mock-detective sting into the sly bed, then gentle and innocent for the halos' });
      S.bed('music', T.but, T.end, { mood: 'the sly bed building: the whole street, then a cheeky drum roll and a zip-off' });
      S.cue('camera_shutter', T.so + 0.05, { x: 960 }); S.cue('sting_1', T.villain, { x: 960 });
      FIVE.forEach((w, i) => S.cue('shrug', T.nobody + i * 0.12, { x: XS[i] }));
      FIVE.forEach((w, i) => S.cue('halo_ting', T.lied + 0.2 + i * 0.6, { x: XS[i] }));
      [0, 1, 2, 3].forEach(i => { const d = (T.trick + 0.6 - T.everyone) / 4; S.cue('whisper', T.everyone + i * d, { x: 960 }); S.cue('hop', T.everyone + (i + 0.7) * d, { x: 1100 }); });
      FIVE.forEach((w, i) => S.cue('sign_pop', T.every + 0.1 + i * 0.5, { x: XS[i] + 120 }));
      S.cue('window_open', T.tells, { x: 600, n: 12, spread: T.businessEnd - T.tells }); S.cue('chatter', T.whole, { x: 960 });
      S.cue('drum_roll', T.plot, { x: 960 }); S.cue('engine_idle', T.plot, { x: 1100 }); S.cue('hop', T.twist + 0.3, { x: 700 }); S.cue('wave', T.leak - 0.1, { x: 660 }); S.cue('van_door_slam', T.shipped + 0.14, { x: 700 }); S.cue('van_zoom', T.express, { x: 1400 });
    },
    shots: [
      { at: T.so, name: 'a line-up wall: the friend, the spouse, the sister, the pastor\'s wife and Mum, each holding a number; a camera flash', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 960, y: 540 },
        draw(c) { const t = c.t; c.flash(FILM.flash(t, T.so + 0.05, 0.4) * 0.7); lineup(c, i => ({ expr: t > T.villain ? 'neutral' : 'surprised' })); } },
      { at: T.nobody, name: '"Nobody? Look at it.": each one shrugs, innocent', in: 'cut', push: { from: 1.08, to: 1.14, x: 960, y: 520 },
        draw(c) {
          const t = c.t; lineup(c, i => { const k = t > T.nobody + i * 0.12; return k ? { hold: null, pose: 'shrug', expr: 'innocent', look: [0.4 * (i % 2 ? 1 : -1), -0.7] } : {}; });
        } },
      { at: T.lied, name: 'a slow pan along the five, a halo popping over each in turn ("Nobody lied")', in: 'cut',
        draw(c) {
          const t = c.t, u = seg(t, T.lied, T.spreadEnd + 0.4, 'inOutSine'); c.camera({ x: lerp(420, 1500, u), y: 520, zoom: 1.7 });
          const figs = lineup(c, i => ({ expr: 'happy', blinks: [T.lied + 0.4 + i * 0.6] }));
          figs.forEach((f, i) => { const hd = ART.head(null, f); TOLD.halo(c.g, hd.x, hd.y - hd.r - 34, hd.r * 0.75, seg(t, T.lied + 0.2 + i * 0.6, T.lied + 0.55 + i * 0.6)); });
        } },
      { at: T.everyone, name: '"Everyone just told one person": along the street, each turns and whispers to the next; the parcel hops from one to the next', in: { type: 'wipe', dir: 'left' },
        draw(c) {
          // five in a row on the pavement of the street of houses, big; the camera follows the pair whispering now
          const t = c.t, u = 4 * seg(t, T.everyone, T.trick + 0.6), k = Math.min(3, Math.floor(u)), f = u - Math.floor(u);
          const X = [300, 640, 980, 1320, 1660], mid = lerp((X[Math.min(3, Math.floor(u))] + X[Math.min(4, Math.floor(u) + 1)]) / 2, (X[Math.min(4, Math.floor(u) + 1)] + X[Math.min(4, Math.floor(u) + 2)]) / 2, ease.inOutCubic(seg(f, 0.75, 1)));
          c.camera({ x: mid, y: 620, zoom: 1.32 }); TOLD.street(c, { windows: 0, t }); TOLD.streetFront(c, { windows: 0, t });
          const figs = FIVE.map((who, i) => { const tell = i === k && u < 4 && f < 0.8, hear = i === k + 1 && u < 4;
            return TOLD.fig(c, who, { x: X[i], y: 1000, s: 0.78, face: hear ? -1 : 1, pose: tell ? 'whisper' : 'stand', expr: hear ? (f > 0.35 ? 'surprised' : 'neutral') : tell ? 'smug' : i <= k ? 'happy' : 'neutral',
              turn: tell ? 0.6 : hear ? 0.6 : 0.15, look: tell || hear ? [1, 0] : [0.3, 0], dx: tell ? 34 : hear ? 8 : 0 }); });
          // the parcel hops from the teller to the listener at the end of each whisper
          const a = figs[Math.min(4, Math.floor(u))], b = figs[Math.min(4, Math.floor(u) + 1)];
          if (a && a.A && b && b.A) { const ha = ART.head(null, a), hb = ART.head(null, b), h = ease.inOutSine(seg(f, 0.65, 1)); const x = lerp(ha.x + ha.r * 0.9, hb.x - hb.r * 0.9, h), y = lerp(ha.y, hb.y, h) + ha.r * 2.5 - Math.sin(h * Math.PI) * 90;   // handed along at shoulder height
            TOLD.parcel(c.g, x, y, 0.6, { expr: 'happy', grow: 0.46, t }); }
        } },
      { at: T.every, name: '"Every person believes they are the last stop": each stands beside a little LAST STOP sign, quite sure', in: 'cut', push: { from: 1.02, to: 1.08, x: 960, y: 540 },
        draw(c) {
          // a slow pan along the five, each at their own LAST STOP sign (too wide for one frame: the row scrolls past)
          const t = c.t; ground(c, 'sky', '#D9C9A6'); const pan = lerp(0, 1100, seg(t, T.every, T.but, 'inOutSine')), g = c.g;
          g.save(); g.translate(-pan, 0);
          FIVE.forEach((who, i) => { const x = 330 + i * 600, k = seg(t, T.every + 0.1 + i * 0.5, T.every + 0.45 + i * 0.5);
            TOLD.card(c, 'busStop', { x: x - 100, y: 985, scale: 0.8, text: 'LAST STOP', k, time: t + i });
            TOLD.fig(c, who, { x: x + 170, y: 995, s: 0.72, face: 1, pose: t > T.believes + i * 0.3 ? 'arms_folded' : 'stand', expr: t > T.last ? 'proud' : 'neutral', turn: 0.2, look: [0.6, -0.2], nod: t > T.last ? 0.12 : 0 }); });
          g.restore();
        } },
      { at: T.but, name: 'the street of houses: shutters and doors pop open one by one, neighbours peeking out', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 500 },
        draw(c) {
          const t = c.t, g = c.g, op = seg(t, T.tells - 0.2, T.businessEnd, 'inOutSine');
          const r = TOLD.street(c, { windows: op, t });
          let n = 0; for (const key of Object.keys(r.anchors || {}).filter(k => /^(win|door)\d/.test(k))) {
            const a = r.anchors[key]; if (!a || !a.clip || !(a.k > 0.05)) { n++; continue; } const who = NEIGHBOURS[n++ % NEIGHBOURS.length];
            g.save(); g.beginPath(); g.rect(a.clip.x, a.clip.y, a.clip.w, a.clip.h); g.clip();
            c.fig(who, { x: a.x, y: a.y + (1 - a.k) * 60 * a.s, s: a.s, face: a.x < 960 ? 1 : -1, expr: n % 3 ? 'surprised' : 'smug', turn: 0.4, look: [1, 0.1], shadow: false, blinks: [t + 10] });
            g.restore();
          }
          TOLD.streetFront(c, { windows: op, t });
        } },
      { at: T.plot, name: 'the plot twist: the EXPRESS van idling at the kerb, door open; the parcel hops in, then leans out of the door and waves ("did not leak")', in: 'cut', push: { from: 1.0, to: 1.3, x: 700, y: 720, d: 2.2 },
        draw(c) {
          const t = c.t; TOLD.street(c, { windows: 1, t }); TOLD.streetFront(c, { windows: 1, t });
          c.reset(); const vx = 1100, vy = 1010, s = 1.0, door = { x: vx - 404 * s, y: vy - 230 * s };
          // the hop: across the pavement and up into the back opening, landing by "twist"
          const hop = seg(t, T.plot + 0.1, T.twist + 0.5), inside = hop >= 1, lean = seg(t, T.your + 0.3, T.leak - 0.1, 'outBack');
          TOLD.card(c, 'van', { x: vx, y: vy, scale: s, facing: 1, door: 1, speed: 0.12, time: t, content: inside ? (g, x, y, sc) => inDoor(g, x, y, () => {
            g.save(); g.translate(x - 30 * lean, y + 130); g.rotate(-0.28 * lean); TOLD.parcel(g, 0, 0, 0.8, { expr: lean > 0.5 ? 'happy' : 'proud', grow: 1, wave: lean > 0.5 ? (t * 2.2) % 1 : false, t }); g.restore(); }) : null });
          if (!inside) { const wk = FILM.walk(t, T.plot + 0.1, T.plot + 0.1 + (T.twist + 0.5 - T.plot - 0.1) * 0.65, 260, door.x - 120, {}), up = seg(hop, 0.65, 1, 'outCubic');
            TOLD.parcel(c.g, lerp(wk.x, door.x, up), lerp(1000, door.y + 100, up) - Math.sin(up * Math.PI) * 120, 0.8, { legs: true, phase: wk.walk / 2, expr: 'happy', grow: 1, t }); }
        } },
      { at: T.it, name: '"It was shipped. Express.": the door slams with a thud, and on "Express" the van zooms off', in: 'cut',
        draw(c) {
          const t = c.t; TOLD.street(c, { windows: 1, t }); TOLD.streetFront(c, { windows: 1, t });
          const slam = seg(t, T.shipped, T.shipped + 0.14, 'inCubic'); if (t > T.shipped + 0.14) c.impact(T.shipped + 0.14, 0.3, 10);
          c.reset(); const go = seg(t, T.express - 0.05, T.express + 0.9, 'inCubic'), vx = 1100 + go * 1700, vy = 1010, s = 1.0;
          TOLD.card(c, 'van', { x: vx, y: vy, scale: s, facing: 1, door: 1 - slam, speed: go > 0 ? 1 : 0.12, time: t, content: slam < 1 ? (g, x, y, sc) => inDoor(g, x, y, () => TOLD.parcel(g, x, y + 130, 0.8, { expr: 'happy', grow: 1, wave: (t * 2.2) % 1, t })) : null });
        } },
    ],
  });
})();
