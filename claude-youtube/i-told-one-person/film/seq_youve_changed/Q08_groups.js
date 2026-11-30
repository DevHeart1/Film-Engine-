/* Q08 · THE FOUR GROUPS ("Two weeks later" to "So yes, you changed")
   Two weeks crossed off a calendar; a board with four zones (the fourth a secret). 1: the quick adjusters, the coworker and the
   cousin, thumbs up, nodding on "No wahala, respect". 2: the sulker, his back turned, arms folded; frost on his cold shoulder; his
   dramatic status about loyalty; then he and a neighbour carry a sofa away. 3: the disappearer fading out by the door; a "last seen"
   screen; the hero a little sad; the favours on strings, none tied to him; a SUBSCRIPTION card stamped CANCELLED, the hero relieved.
   4: the secret group: a silhouette in a warm doorway gives a small nod; a private message ("I wish I could do that"); the silhouette
   steps into the light, PERMISSION GRANTED. */
(function () {
  'use strict';
  const S0 = FILM.W('two weeks');
  const { W, Wend } = FILM.from(S0);
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    start: S0, later: W('later'), people: W('people sort'), sort: W('sort'), four: W('four groups'), one: W('one', { after: FILM.W('groups') }), quick: W('the quick'), wahala: W('wahala'), respect: W('respect'), respectEnd: Wend('respect'),
    two: W('two', { after: FILM.W('respect') }), sulkers: W('the sulkers'), cold: W('cold'), shoulder: W('shoulder'), dramatic: W('one dramatic'), loyalty: W('loyalty'), andThen: W('and then'), sofa: W('sofa'),
    three: W('three'), disappearers: W('the disappearers'), stings: W('it stings'), liked: W('liked'), butThey: W('but they'), notTo: W('not to'), who: W('who you are'),
    loss: W('that is not a loss'), subscription: W('subscription'), canceled: W('canceled'), andFour: W('and four'), secret: W('the secret'), group: W('group', { after: FILM.W('the secret') }),
    text: W('they text'), wish: W('i wish'), your: W('your one'), permission: W('permission'), end: FILM.W('so yes'),
  };
  T.liked2 = T.liked - 0.3;
  const LABELS = ['QUICK ADJUSTERS', 'SULKERS', 'DISAPPEARERS', 'SECRET GROUP'];
  // the faces that drop into each zone as its group is named (the fourth a silhouette until it is revealed)
  const CHIPS = [['adjuster', 'adjuster2'], ['sulker'], ['disappearer'], ['secret']];
  const board = (c, lit, secret, reveal, chips) => {
    YC.ground(c, 'sand'); const r = YC.card(c, 'groupsBoard', { x: 960, y: 548, scale: 0.92, title: 'FOUR GROUPS', labels: LABELS, lit, secret, reveal: reveal || [1, 1, 1, 1], k: 1 });
    const A = r && r.anchors; if (!A) return;
    CHIPS.forEach((who, i) => { const z = A['zone' + (i + 1)], k = clamp((chips || [])[i] || 0, 0, 1); if (!z || k <= 0) return;
      who.forEach((w, j) => { const x = z.x + (j - (who.length - 1) / 2) * 150, y = z.y - 120 - 60 * (1 - ease.outBack(k, 1.6)); c.g.save(); c.g.globalAlpha *= clamp(k * 3, 0, 1);
        GFX.portrait(c, w, x, y, 68, { expr: i === 0 ? 'happy' : i === 1 ? 'rude' : 'neutral', bg: '#FFF8EC', grey: i === 2 ? 0.6 : 0, fig: i === 3 && secret ? { silhouette: true } : {} }); c.g.restore(); }); });
  };
  const ROOM = { tod: 'day' };

  FILM.seq({
    id: 'Q08', title: 'The four groups', chapter: 'The four groups', from: T.start,
    sound(S) {
      S.bed('music_soft', T.start, T.one, { mood: 'steady, curious' }); S.bed('music', T.one, T.end, { mood: 'the comedy bed, lighter, a little bounce per group' });
      S.cue('pen_cross', T.start + 0.2, { x: 960, n: 14 }); S.cue('board_zones', T.four, { x: 960 }); S.cue('zone_ding', T.one, { x: 560 });
      S.cue('thumbs_up', T.quick + 0.3, { x: 1200 }); S.cue('zone_ding', T.two, { x: 1360 }); S.cue('harrumph', T.sulkers + 0.3, { x: 1250 }); S.cue('frost', T.shoulder, { x: 1180 });
      S.cue('status_post', T.dramatic + 0.1, { x: 960 }); S.cue('sofa_drag', T.andThen + 0.1, { x: 1500 }); S.cue('footsteps', T.andThen + 0.2, { x: 1600, n: 6, gap: 0.4 });
      S.cue('zone_ding', T.three, { x: 560 }); S.cue('fade_shimmer', T.disappearers + 0.2, { x: 1450 }); S.cue('sad_note', T.liked2, { x: 935 });
      S.cue('string_twang', T.butThey + 0.4, { x: 960 }); S.cue('sparkle', T.who, { x: 960 }); S.cue('stamp', T.canceled + 0.05, { x: 1250 }); S.cue('relief_sigh', T.canceled + 0.4, { x: 460 });
      S.cue('zone_reveal', T.andFour + 0.2, { x: 1360 }); S.cue('door_creak', T.secret, { x: 960 }); S.cue('message_in', T.wish - 0.1, { x: 960 }); S.cue('stamp', T.permission + 0.1, { x: 1450 }); S.cue('warm_chord', T.permission + 0.3, { x: 960 });
    },
    shots: [
      { at: T.start, name: 'two weeks crossed off a calendar', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06 },
        draw(c) { const t = c.t; YC.ground(c, 'sand'); YC.card(c, 'calendar', { x: 960, y: 560, scale: 1.05, days: 14 * seg(t, T.start + 0.15, T.people - 0.1), title: 'TWO WEEKS', k: YC.k(t, T.start, 0.4) }); } },
      { at: T.people, name: 'a board with four zones; the fourth a secret (???); zone 1 lights on "One"', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; board(c, t > T.one ? 0 : null, true, [0, 1, 2, 3].map(i => seg(t, T.sort + i * 0.3, T.sort + i * 0.3 + 0.35)), [seg(t, T.one, T.one + 0.4)]); } },
      { at: T.quick, name: 'the quick adjusters: the coworker and the cousin, thumbs up, nodding on "No wahala, respect"', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 1000, y: 520 },
        draw(c) {
          const t = c.t; c.set('office', { clock: '10:15', t });
          YC.hero(c, { x: 420, y: 962, s: 1, face: 1, expr: 'happy', turn: 0.5, look: [1, 0], blinks: [T.quick + 0.8] });
          c.fig('adjuster', { x: 1080, y: 962, s: 1, face: -1, pose: 'thumbs_up', expr: 'happy', turn: 0.5, look: [1, 0], nod: FILM.nod(t, [T.wahala, T.respect]) * 0.7 });
          c.fig('adjuster2', { x: 1430, y: 962, s: 1, face: -1, pose: 'thumbs_up', expr: 'happy', turn: 0.5, look: [1, 0], talk: [W('now', { after: T.quick }), T.respectEnd], nod: FILM.nod(t, [T.wahala + 0.08, T.respect + 0.08]) * 0.7 });
          c.setFront('office', {});
        } },
      { at: T.two, name: 'the board: zone 2 lights', in: 'cut', push: { from: 1.0, to: 1.04 }, draw(c) { const t = c.t; board(c, 1, true, null, [1, seg(t, T.two + 0.2, T.two + 0.6)]); } },
      { at: T.sulkers, name: 'the sulker: his back turned, arms folded; frost on his cold shoulder', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.08, x: 1100, y: 480 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          YC.hero(c, { x: 520, y: 990, s: 1, face: 1, expr: 'neutral', turn: 0.5, look: [1, 0], blinks: [T.sulkers + 0.6] });
          const u = c.fig('sulker', { x: 1240, y: 990, s: 1, face: 1, view: 'back', arms: 'folded', expr: 'rude', nod: 0.05 * Math.sin(t * 2) });
          c.setFront('home', ROOM);
          const hd = ART.head(null, u); YC.frost(c.g, hd.x - 90, hd.y + hd.r * 1.55, 1.1, seg(t, T.shoulder - 0.1, T.shoulder + 0.4), t);
        } },
      { at: T.dramatic, name: 'his dramatic status about loyalty', in: 'cut',
        draw(c) { const t = c.t; YC.phone(c, 'status', { scale: 1, y: YC.phoneY(c), from: 'Uncle', when: 'just now', text: 'Loyalty is rare. Some people forget who was there for them.', highlight: 'Loyalty', color: '#7B5EA7', progress: seg(t, T.dramatic, T.andThen), avatarColor: '#E77944' }); } },
      { at: T.andThen, name: 'he and a neighbour carry a sofa away down the street', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.05, x: 1100, y: 540 },
        draw(c) {
          const t = c.t; c.camera({ x: 1120, y: 600, zoom: 1.2 }); c.set('street', { t }); const w = FILM.walk(t, T.andThen, T.three + 0.3, 1320, 2500, { stride: 150 });   // framed past the tree: no crown behind a head
          YC.hero(c, { x: 720, y: 975, s: 1, face: 1, pose: 'shrug', expr: 'neutral', turn: 0.5, look: [1, 0], blinks: [T.andThen + 0.7] });
          const arms = { armR: { ik: [70, -160], bend: -1, ul: 0.9, hand: 'hold', flip: -1, hrot: 1.1 }, armL: { ik: [40, -150], bend: 1, ul: 0.9, hand: 'flat', flip: -1, hrot: 0.4 }, prop: null };
          c.fig('dad', { x: w.x - 270, y: 975, s: 0.95, face: 1, pose: 'walk', walk: w.walk, override: arms, expr: 'neutral' });
          c.fig('sulker', { x: w.x + 270, y: 975, s: 0.95, face: 1, pose: 'walk', walk: w.walk + 0.5, override: arms, expr: 'rude' });
          YC.sofaProp(c.g, w.x, 975 - 400, 0.95, 0.03 * Math.sin(t * 6));
        } },
      { at: T.three, name: 'the board: zone 3 lights', in: 'cut', push: { from: 1.0, to: 1.04 }, draw(c) { const t = c.t; board(c, 2, true, null, [1, 1, seg(t, T.three + 0.2, T.three + 0.6)]); } },
      { at: T.disappearers, name: 'the disappearer fades out by the door; the hero watches', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 1100, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          YC.hero(c, { x: 520, y: 990, s: 1, face: 1, expr: t > T.disappearers + 0.8 ? 'worried' : 'neutral', turn: 0.5, look: [1, 0], blinks: [T.disappearers + 0.4] });
          c.fig('disappearer', { x: 1250, y: 990, s: 1, face: -1, pose: 'wave', phase: t * 1.2, expr: 'neutral', turn: 0.3, look: [1, 0], alpha: 1 - 0.92 * ease.inOutSine(seg(t, T.disappearers + 0.2, T.stings - 0.1)) });
          c.setFront('home', ROOM);
        } },
      { at: T.stings, name: 'a "last seen" screen: unanswered messages, a cobweb', in: 'cut',
        draw(c) { const t = c.t; YC.phone(c, 'lastSeen', { scale: 1, y: YC.phoneY(c), contact: 'Cousin', lastSeen: 'last seen 13 days ago', avatarColor: '#77CC81', cobweb: true, messages: [{ text: 'You good?', k: 1 }, { text: 'Hello??', k: YC.k(t, T.stings + 0.4, 0.3) }] }); } },
      { at: T.liked2, name: 'the hero on the sofa, a little sad, looking at his phone', in: 'cut', push: { from: 1.04, to: 1.1, x: 935, y: 480 },
        draw(c) { YC.sofa(c, ROOM, { seat_at: 'sofaL', hold: 'phone_front', expr: 'sad', faceOver: { tears: 0 }, look: [0.3, 0.8], blinks: [T.liked + 0.5] }); } },
      { at: T.butThey, name: 'the favours hang on strings up out of the frame; none is tied to him', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 960, y: 560 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'day', veil: 0.35 });
          const items = [{ x: 380, y: 420, draw: (g, x, y) => GFX.banknote(g, x, y, 1.4, 0.1) }, { x: 640, y: 300, draw: (g, x, y) => YC.sofaProp(g, x, y, 0.38, -0.05) }, { x: 1300, y: 300, draw: (g, x, y) => GFX.phoneIcon(g, x, y, 1.0, 0) }, { x: 1560, y: 430, draw: (g, x, y) => YC.car(g, x, y, 1.2) }];
          YC.favourStrings(c.g, items, t);
          const h = YC.hero(c, { x: 960, y: 1010, s: 0.95, face: 1, expr: t > T.who ? 'happy' : 'neutral', turn: 0.1 * Math.sin(t), look: t > T.notTo ? [0, 0] : [0.5, -0.6], blinks: [T.butThey + 0.8] });
          if (t > T.who) GFX.sparkles(c.g, 960, 640, 260, t - T.who, 7, '#FFE38A');
        } },
      { at: T.loss, name: 'a SUBSCRIPTION card stamped CANCELLED; the hero relieved', in: 'cut', push: { from: 1.0, to: 1.06, x: 1000, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          YC.hero(c, { x: 440, y: 990, s: 1, face: 1, expr: t > T.canceled + 0.3 ? 'serene' : 'neutral', turn: 0.45, look: [1, -0.1], dy: t > T.canceled + 0.3 ? 6 * Math.sin((t - T.canceled) * 3) : 0, blinks: [T.loss + 0.5] });
          c.setFront('home', ROOM);
          YC.card(c, 'subscription', { x: 1260, y: 470, scale: 0.9, plan: 'FREE FAVOURS PLAN', price: 'Billed: whenever they need', cancelled: seg(t, T.canceled - 0.1, T.canceled + 0.5), k: YC.k(t, T.subscription - 0.4, 0.4) });
        } },
      { at: T.andFour, name: 'the board: the fourth zone reveals SECRET GROUP', in: 'cut', push: { from: 1.0, to: 1.04 }, draw(c) { const t = c.t; board(c, 3, t < T.andFour + 0.3, null, [1, 1, 1, seg(t, T.andFour + 0.2, T.andFour + 0.6)]); } },
      { at: T.secret, name: 'a silhouette in a warm doorway gives a small nod', in: { type: 'wipe', dir: 'right', color: '#FFD27A' }, push: { from: 1.0, to: 1.08, x: 960, y: 560 },
        draw(c) { const t = c.t; YC.doorway(c, { open: seg(t, T.secret, T.secret + 0.6), figure: { who: 'secret', nod: FILM.nod(t, [T.group + 0.3], 0.6) * 0.8 } }); c.setFront('doorway', {}); } },
      { at: T.text, name: 'a private message: "I wish I could do that."', in: 'cut',
        draw(c) { const t = c.t; YC.phone(c, 'dm', { scale: 1, y: YC.phoneY(c), from: 'Kemi', text: 'I wish I could do that.', k: YC.k(t, T.wish - 0.1, 0.35), messages: [{ who: 'Kemi', text: 'Saw how you said no.', k: YC.k(t, T.text + 0.3, 0.35) }], buzz: t > T.wish - 0.1 && t < T.wish + 0.4 ? 0.6 : 0 }); } },
      { at: T.your, name: 'the silhouette steps into the light: PERMISSION GRANTED', in: { type: 'wipe', dir: 'left', color: '#FFD27A' }, push: { from: 1.0, to: 1.08, x: 960, y: 520 },
        draw(c) {
          const t = c.t, rv = ease.inOutSine(seg(t, T.your + 0.3, T.permission + 0.2));
          YC.doorway(c, { open: 1, reveal: rv, figure: { who: 'secret', expr: 'happy', s: 1 + 0.12 * rv }, figureY: lerp(878, 940, rv) });
          c.setFront('doorway', {});
          YC.card(c, 'permission', { x: 1480, y: 330, scale: 0.85, granted: seg(t, T.permission, T.permission + 0.5), k: t > T.permission - 0.1 ? 1 : 0 });
        } },
    ],
  });
})();
