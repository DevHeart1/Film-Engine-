/* Q04 · THE SISTER AND THE CHURCH ("The spouse calls her sister" to "Destination everywhere")
   A split call: the spouse, sitting up in bed with her phone; her sister picks up in her kitchen. Closer: "I am only telling you
   because you are my sister": the sister gasps, a hand to her mouth. The church hall from the back: the prayer group in the rows,
   the sister hurrying up the aisle to join them. Sunday: the pastor's wife at the front, arms raised, "Let us remember one of our
   daughters", the group with heads bowed. The reverse shot: the group facing us, eyes shut, praying harder. You on your sofa at home,
   puzzled, as a warm beam of prayer finds you through the window. Tracking update #3: DEPARTED; the parcel waves goodbye. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('the spouse calls'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    spouse: W('the spouse calls'), calls: W('calls'), i: W('i am only telling'), telling: W('telling'), because: W('because'), my: W('my sister'), knockout: W('knockout'), knockoutEnd: Wend('knockout'),
    her: W('her sister is'), prayer: W('prayer'), group: W('group'), on: W('on sunday'), sunday: W('sunday'), after: W('after service'), pastors: W("pastor's"), let: W('let us'), remember: W('remember'),
    daughters: W('daughters'), daughtersEnd: Wend('daughters'), she: W('she is leaving'), leaving: W('leaving'), pray: W('pray for her'), prayEnd: Wend('pray for her'),
    you: W('you are not even'), there: W('there'), being: W('being prayed'), prayed: W('prayed'), tracking: W('tracking update'), departed: W('departed'), church: W('church'), fellowship: W('fellowship'), end: FILM.W('destination'),
  };
  T.sister2 = T.my + 0.18;
  const GROUP = ['auntie3', 'uncle2', 'coworker'];
  // the spouse sitting up in bed on the phone (the bedroom at night), and the sister in her kitchen, for the call's two panels
  function spousePanel(cc, r, t, o) {
    STAGE.fit(cc, r, { x: 760, y: o.zoom ? 470 : 500, zoom: o.zoom || 1.45 }); cc.set('bedroom', { tod: 'night', lamp: true, clockX: 1480, t });
    const up = cc.anchor('bedroom', 'sitUp', [720, 676, 0.9]); const g = cc.g;
    g.save(); g.beginPath(); g.rect(-2000, -2000, 6000, up.y + 34 + 2000); g.clip();
    cc.fig('auntie2', Object.assign({ x: up.x, y: up.y, s: up.s || 0.9, face: 1, pose: 'sit_up_bed', hold: 'phone_ear', shadow: false, expr: 'smug', turn: 0.5, look: [1, 0] }, o.fig || {}));
    g.restore(); cc.setFront('bedroom', { tod: 'night', lamp: true, clockX: 1480, sitUp: true, duvet: 0.55 });
  }
  function sisterPanel(cc, r, t, o) {
    STAGE.fit(cc, r, { x: 760, y: o.zoom ? 480 : 520, zoom: o.zoom || 1.3 }); cc.set('kitchen', { t });
    TOLD.fig(cc, 'cousin2', Object.assign({ x: 760, y: 985, s: 1 }, TOLD.CALL_R, o.fig || {}));
  }

  FILM.seq({
    id: 'Q04', title: 'The sister and the church', chapter: 'The sister and the church', from: T.spouse,
    sound(S) {
      S.bed('music', T.spouse, T.her, { mood: 'the sly bed, a little faster: the news is moving' });
      S.bed('church_hum', T.her, T.you, { mood: 'a soft organ pad and a murmur of the hall under the bed', level: -22 });
      S.bed('music', T.you, T.end, { mood: 'the sly bed back, a warm swell under the beam' });
      S.cue('phone_ring', T.calls, { x: 1440 }); S.cue('pickup', T.calls + 0.9, { x: 1440 }); S.cue('gasp', T.sister2 + 0.1, { x: 1440 });
      S.cue('footsteps', T.her + 0.1, { x: 960, n: 5 }); S.cue('chairs', T.group, { x: 960 });
      S.cue('hands_raise', T.let - 0.1, { x: 900 }); S.cue('hands_raise', T.pray + 0.05, { x: 960 }); S.cue('amen_murmur', T.pray + 0.3, { x: 960 });
      S.cue('beam', T.being - 0.1, { x: 420 }); S.cue('warm_chord', T.prayed, { x: 820 });
      S.cue('track_slide', T.tracking, { x: 1260 }); S.cue('track_ding', T.departed, { x: 1260 });
    },
    shots: [
      { at: T.spouse, name: 'split call: the spouse sitting up in bed, phone to her ear; her sister picks up in her kitchen', in: 'cut',
        draw(c) {
          const t = c.t, up = t > T.calls + 0.9;
          TOLD.call(c, (cc, r) => spousePanel(cc, r, t, {}),
            (cc, r) => sisterPanel(cc, r, t, { fig: up ? { hold: 'phone_ear', expr: 'happy' } : { hold: 'phone_front', face: -1, turn: 0, look: [0, 0.7], nod: 0.3, expr: 'neutral' } }),
            { k: seg(t, T.spouse - 0.25, T.spouse + 0.35) });
        } },
      { at: T.i, name: 'closer: "I am only telling you because you are my sister": the sister gasps, a hand to her mouth', in: 'cut',
        draw(c) {
          const t = c.t, gasp = t > T.sister2;
          TOLD.call(c, (cc, r) => spousePanel(cc, r, t, { zoom: 1.72, fig: { talk: [T.i, T.knockoutEnd], expr: 'sweet', nod: FILM.nod(t, [T.because, T.knockout]) * 0.4 } }),
            (cc, r) => sisterPanel(cc, r, t, { zoom: 1.65, fig: gasp ? { pose: 'hand_mouth', expr: 'surprised', face: -1, turn: 0.2, look: [0.6, 0] } : { hold: 'phone_ear', expr: 'happy' } }));
        } },
      { at: T.her, name: 'the church hall from the back: the prayer group in the rows; the sister hurries up the aisle to join them', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 960, y: 560 },
        draw(c) {
          const t = c.t, r = TOLD.church(c, { view: 'hall', t }), rows = TOLD.rows(r);
          rows[1].slice(0, 3).forEach((p, i) => c.fig(GROUP[i], { x: p.x, y: p.y, s: p.s, face: 1, view: 'back', pose: 'stand' }));
          c.setFront('church', { view: 'hall', rows: [1, 2] });
          const a = rows.aisle, wk = FILM.walk(t, T.her, T.group + 0.5, 0, 1, {});
          const x = lerp(a.x, rows[1][3] ? rows[1][3].x : a.x, wk.u), y = lerp(a.y, rows[1][3] ? rows[1][3].y : a.y, wk.u), s = lerp(a.s, rows[1][3] ? rows[1][3].s : a.s, wk.u);
          c.fig('cousin2', { x, y, s, face: x < a.x ? -1 : 1, view: 'back', pose: wk.moving ? 'walk' : 'stand', walk: (t - T.her) * 2.2 });
        } },
      { at: T.on, name: 'Sunday: the pastor\'s wife at the front, facing us, arms raised, "Let us remember one of our daughters"; the group in the rows, heads bowed, none in front of her', in: 'cut',
        draw(c) {
          // the camera lands on her by "the pastor's wife says"
          const t = c.t, u = ease.inOutCubic(seg(t, T.on, T.pastors + 0.3)), cam = { zoom: lerp(1.45, 1.75, u), x: lerp(960, 900, u), y: lerp(470, 430, u) };
          const r = TOLD.church(c, { view: 'front', t, cam, glow: seg(t, T.let, T.daughtersEnd) * 0.6 }), rows = TOLD.rows(r), fr = rows.front;
          c.fig('auntie', { x: fr.x, y: fr.y, s: fr.s, face: 1, pose: t > T.let - 0.15 ? 'praise' : 'stand', expr: 'serene', talk: [T.let, T.daughtersEnd], blinks: [T.on + 0.8] });
          // the group in row 1, in the seats furthest from her (nobody's head over hers), then the chair backs far to near
          const seats = rows[0].filter(p => Math.abs(p.x - fr.x) > 240 && p.x > 120 && p.x < 1800).sort((p, q) => Math.abs(p.x - fr.x) - Math.abs(q.x - fr.x)).slice(0, 4).sort((p, q) => p.x - q.x);
          [...GROUP, 'cousin2'].forEach((who, i) => { const p = seats[i]; if (p) c.fig(who, { x: p.x, y: p.y, s: p.s, face: 1, view: 'back', pose: 'pray', nod: 0.3 }); });
          c.setFront('church', { view: 'front', cam, rows: 1 }); c.setFront('church', { view: 'front', cam, rows: [2, 3] });
        } },
      { at: T.she, name: 'the reverse shot: the group facing us, eyes shut, hands together ("She is leaving her job")', in: 'cut', push: { from: 1.02, to: 1.08, x: 960, y: 560 },
        draw(c) {
          const t = c.t, r = TOLD.church(c, { view: 'group', t, glow: 0.4 }), rows = TOLD.rows(r);
          const seats = rows[0]; ['cousin2', ...GROUP].forEach((who, i) => { const p = seats[i + 1] || seats[i]; if (!p) return;
            c.fig(who, { x: p.x, y: p.y, s: p.s, face: i % 2 ? -1 : 1, pose: 'pray', expr: 'serene', nod: 0.25 + 0.08 * Math.sin(t * 3 + i), blink: 1, noBlink: true }); });
          c.setFront('church', { view: 'group' });
        } },
      { at: T.pray, name: '"Pray for her": closer, the group praying harder, hands lifted, eyes squeezed shut', in: 'cut', push: { from: 1.25, to: 1.35, x: 960, y: 700 },
        draw(c) {
          const t = c.t, r = TOLD.church(c, { view: 'group', t, glow: 0.4 + 0.5 * seg(t, T.pray, T.prayEnd) }), rows = TOLD.rows(r);
          const seats = rows[0]; ['cousin2', ...GROUP].forEach((who, i) => { const p = seats[i + 1] || seats[i]; if (!p) return; const lift = t > T.pray + 0.08 * i;
            c.fig(who, { x: p.x, y: p.y, s: p.s, face: i % 2 ? -1 : 1, pose: lift ? 'praise' : 'pray', expr: 'serene', faceOver: { brows: { lift: 0.14, tilt: 0.24 }, eyes: { lid: 1 } }, tremble: 2.5, nod: 0.3 + 0.2 * Math.sin(t * 8 + i), blink: 1, noBlink: true }); });
          c.setFront('church', { view: 'group' });
        } },
      { at: T.you, name: 'you on your sofa at home, puzzled, as a warm beam of prayer finds you through the window', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.05, x: 900, y: 480 },
        draw(c) {
          // the series' sofa sit, framed from the knees up (YC.sofa's own camera); the beam comes in from the window at the left edge and
          // lands on your chest, its light kept off your face
          const t = c.t, bk = seg(t, T.being - 0.3, T.prayed + 0.3);
          const f = YC.sofa(c, { tod: 'day', t }, { seat_at: 'sofaL', cam: { x: 940, y: 560, zoom: 1.45 }, expr: bk > 0.5 ? 'confused' : 'neutral', turn: bk > 0.2 ? -0.35 : 0.1, look: bk > 0.2 ? [-1, -0.3] : [0.2, 0.3], hold: 'mug', blinks: [T.there + 0.2, T.prayed + 0.5], nod: bk > 0.5 ? -0.15 : 0 }, 'you');
          const w = c.anchor('home', 'window', [285, 318]), hd = ART.head('you', f);
          TOLD.beam(c.g, w.x + 60, w.y + 60, hd.x - hd.r * 0.3, hd.y + hd.r * 2.4, 170, 210, bk, t);
        } },
      { at: T.tracking, name: 'tracking update #3: DEPARTED; the parcel waves goodbye, suitcase in hand', in: 'cut', push: { from: 1.0, to: 1.04 },
        draw(c) {
          const t = c.t;
          TOLD.track(c, { lit: 3, litAt: T.departed, left(cc) { TOLD.parcel(cc.g, 340, 960, 2.0, { legs: true, suitcase: true, badge: 'PROMOTED', badgeSize: 26, wave: (t * 1.6) % 1, expr: 'happy', t, facing: 1 }); } });
        } },
    ],
  });
})();
