/* Q08 · SIX MONTHS LATER ("Six months later" to "See you in the next one")
   A calendar flips to month six. Your own little shop, its name on the board; you behind the counter (the counter drawn over you).
   The door swings, the bell rings: your first customer walks in, smiling. You, calm and content, as they pay. Tracking update, the
   same entrance as ever: the card is empty, NOTHING TO TRACK; at the left the drawer from step two, still locked, snoring softly.
   A comment bubble types itself in: a sample answer. "Mine did not even make it to the end of this video": the narrator's own parcel
   tiptoes across the bottom of the frame and out. "See you in the next one": you wave from behind your counter. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('six months'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    six: W('six months'), later: W('later'), you: W('you are standing'), own: W('own little'), shop: W('shop'), your: W('your first customer'), customer: W('customer'), walks: W('walks'),
    calm: W('you are calm'), nobody: W('nobody knew'), until: W('until'), ready: W('ready'), tracking: W('tracking update'), status: W('status'), nothing: W('nothing to track'),
    so: W('so tell me'), comments: W('comments'), what: W('what is the fastest'), fastest: W('fastest'), traveled: W('traveled'), mine: W('mine did not'), end: W('end of'), video: W('video'),
    see: W('see you'), next: W('next one'), nextEnd: Wend('next one'),
  };
  const SIGN = 'THE LITTLE SHOP';
  // your shop (the kit's o.mine), you standing behind the counter at its 'stand' anchor, the counter drawn after you
  function shopWith(c, o, fig, after) {
    const t = c.t; const so = Object.assign({ mine: true, sign: SIGN, t }, o || {}); const r = TOLD.shop(c, so);
    const st = c.anchor('shop', 'stand', [1110, 890, 0.66]);
    const f = TOLD.you(c, Object.assign({ x: st.x, y: st.y, s: st.s || 0.66, face: 1, expr: 'happy', turn: 0.15, look: [0.3, 0] }, fig || {}));
    TOLD.shopFront(c, so); if (after) after(r); return f;
  }

  FILM.seq({
    id: 'Q08', title: 'Six months later', chapter: 'Six months later', from: T.six,
    sound(S) {
      S.bed('music_close', T.six, FILM.Wend('next one'), { mood: 'a satisfied close: warm, unhurried, the sly motif turned sweet; it carries into the end screen' });
      S.cue('calendar_flips', T.six + 0.1, { x: 960 }); S.cue('warm_chord', T.you, { x: 960 });
      S.cue('door', T.your + 0.1, { x: 1500 }); S.cue('shop_bell', T.your + 0.2, { x: 1500 }); S.cue('footsteps', T.customer, { x: 1300, n: 4 });
      S.cue('coins', T.until, { x: 1000 }); S.cue('ka_ching', T.ready + 0.2, { x: 1000 });
      S.cue('track_slide', T.tracking, { x: 1260 }); S.cue('snore', T.status - 0.4, { x: 430 }); S.cue('track_ding', T.nothing, { x: 1260 });
      S.cue('typing', T.so + 0.3, { x: 960 }); S.cue('notify', T.traveled, { x: 1500 });
      S.cue('tiptoe', T.mine, { x: 1300, n: 8 }); S.cue('whoosh', T.video, { x: 100 });
      S.cue('wave', T.see, { x: 960 });
    },
    shots: [
      { at: T.six, name: 'a calendar flips to month six', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'cream'); TOLD.card(c, 'calendar', { x: 960, y: 540, scale: 1.0, from: 1, to: 6, t: seg(t, T.six + 0.1, T.later + 0.6), unit: 'MONTH', k: YC.k(t, T.six - 0.05, 0.3) }); } },
      { at: T.you, name: 'your own little shop, its name on the board; you behind the counter', in: 'cut', push: { from: 1.0, to: 1.08, x: 1000, y: 520 },
        draw(c) { const t = c.t; c.camera({ x: 920, y: 520, zoom: 1.22 }); shopWith(c, {}, { expr: 'happy', turn: 0.1, look: [0, 0], blinks: [T.own + 0.4] }); } },
      { at: T.your, name: 'the door swings, the bell rings: your first customer walks in, smiling', in: 'cut', push: { from: 1.0, to: 1.04, x: 1100, y: 540 },
        draw(c) {
          const t = c.t, door = seg(t, T.your, T.your + 0.4) * (1 - seg(t, T.walks + 0.6, T.walks + 1.0)), ring = seg(t, T.your + 0.15, T.your + 1.4);
          shopWith(c, { door, ring }, { expr: 'happy', turn: 0.5, look: [1, 0] }, r => {
            const en = c.anchor('shop', 'enter', [2100, 985, 0.7]), cu = c.anchor('shop', 'customer', [800, 985, 0.7]);
            const wk = FILM.walk(t, T.your + 0.1, T.walks + 0.9, en.x, 1130, { s: cu.s || 0.7 });
            c.fig('stranger', { x: wk.x, y: cu.y, s: cu.s || 0.7, face: -1, pose: wk.moving ? 'walk' : 'wave', walk: wk.walk, expr: 'happy', turn: 0.4, look: [1, 0] });
          });
        } },
      { at: T.calm, name: 'you, calm and content behind your counter, as your first customer pays', in: 'cut', push: { from: 1.0, to: 1.06, x: 1000, y: 460 },
        draw(c) {
          const t = c.t; c.camera({ x: 990, y: 540, zoom: 1.45 });
          shopWith(c, {}, { expr: t > T.nobody ? 'serene' : 'happy', turn: 0.5, look: [1, 0.05], nod: FILM.nod(t, [T.ready]) * 0.3, blinks: [T.calm + 0.6, T.until + 0.3] }, r => {
            const cu = c.anchor('shop', 'customer', [800, 985, 0.7]);
            TOLD.fig(c, 'stranger', { x: 1130, y: cu.y, s: cu.s || 0.7, face: -1, hold: t > T.until - 0.3 ? 'money_out' : null, expr: 'happy', turn: 0.5, look: [1, -0.1] });
          });
        } },
      { at: T.tracking, name: 'tracking update: the card is empty, NOTHING TO TRACK; the drawer from step two, still locked, snoring softly', in: 'cut', push: { from: 1.0, to: 1.04 },
        draw(c) {
          const t = c.t;
          TOLD.track(c, { empty: true, emptyAt: T.nothing, left(cc) {
            TOLD.card(cc, 'drawer', { x: 340, y: 700, scale: 0.55, t: 1, prop: true });
            const Z = global_zzz(); if (Z) Z(cc.g, 470, 440, t, { s: 1.1 });
          } });
        } },
      { at: T.so, name: 'a comment bubble types itself in: a sample answer', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.05, x: 960, y: 500 },
        draw(c) {
          const t = c.t; YC.ground(c, 'peach');
          GFX.comment(c.g, 960, 470, 1400, 470, { lines: ['Mine reached my aunt', 'in 20 minutes'], k: seg(t, T.so + 0.3, T.traveled), t, heart: seg(t, T.traveled + 0.3, T.traveled + 0.8) });
        } },
      { at: T.mine, name: '"Mine did not even make it to the end of this video": a parcel tiptoes across the bottom of the frame and out', in: 'cut', push: { from: 1.05, to: 1.1, x: 960, y: 470 },
        draw(c) {
          const t = c.t; YC.ground(c, 'peach');
          GFX.comment(c.g, 960, 470, 1400, 470, { lines: ['Mine reached my aunt', 'in 20 minutes'], k: 1, t, heart: 1 });
          const wk = FILM.walk(t, T.mine, T.video + 0.4, 2080, -200, { s: 0.9, stride: 120 });
          TOLD.parcel(c.g, wk.x, 1050, 0.9, { legs: true, tiptoe: true, phase: wk.walk / 2, suitcase: true, expr: 'sneaky', look: [-1, 0], facing: -1, t });
        } },
      { at: T.see, name: '"See you in the next one": you wave from behind your counter', in: 'cut', push: { from: 1.0, to: 1.05, x: 1050, y: 460 },
        draw(c) { const t = c.t; c.camera({ x: 1050, y: 470, zoom: 1.35 }); shopWith(c, {}, { pose: 'wave', expr: 'happy', turn: 0.05, look: [0, 0] }); } },
    ],
  });
  function global_zzz() { return (typeof POV !== 'undefined' && POV && typeof POV.zzz === 'function') ? POV.zzz : null; }
})();
