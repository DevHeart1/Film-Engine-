/* Q07 · THREE STEPS ("So here is how to stop it" to "Six months later")
   You raise a calm palm ("stop it") and three step cards pop in. Step 1, RESULTS, NOT PLANS: a little PLAN scroll at a bus stop,
   thumbing a ride; you proudly holding a newspaper with your shop's opening on the front. Step 2, the TONIGHT TEST: the street at night,
   every window lighting up; you put the parcel in a drawer, which shuts and locks with a click ("Keep it"). Step 3, CHOOSE CAREFULLY:
   balanced scales, nothing to gain, nothing to lose; your friend's "I am a vault" too fast, the vault door swinging open by itself,
   papers flying. "This stops with you": you, a calm open hand, to a listener; close on her face: her eyes sparkle with gossip
   before her mouth moves. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('so here is how'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    so: W('so here is how'), stop: W('stop it'), three: W('three steps'), steps: W('steps'), one: W('1'), tell: W('tell results'), plans: W('plans'),
    a: W('a plan is'), gossip: W('gossip'), waiting: W('waiting'), ride: W('ride'), result: W('a result'), news: W('news'), share: W('share'),
    two: W('2'), before: W('before you speak'), ask: W('ask yourself'), would: W('would i be okay'), reached: W('reached'), everyone: W('everyone by tonight'), tonight: W('tonight'), tonightEnd: Wend('tonight'),
    if: W('if the answer'), know: W('know what'), keep: W('keep it'), keepEnd: Wend('keep it'), three2: W('3'), really: W('really must'), someone: W('someone'), choose: W('choose'),
    gain: W('gain'), lose: W('lose'), careful: W('be careful'), too: W('too fast'), fast: W('fast'), fastEnd: Wend('too fast'),
    say: W('say it plainly'), plainly: W('plainly'), this: W('this stops'), stopsEnd: Wend('this stops with you'), then: W('then watch'), face: W('their face'), truth: W('truth'), mouth: W('mouth'), doesEnd: Wend('mouth does'), end: FILM.W('six months'),
  };
  T.no = W('no', { after: T.if }); T.vaultSay = W('i am a vault', { after: T.careful }); T.vaultSayEnd = Wend('vault', { after: T.careful });
  T.face2 = W('face', { after: T.face + 0.5 });
  const ICONS = ['news', 'moon', 'scales'];
  const STEP = (c, n, title, x, y, sc, k, o) => YC.card(c, 'stepCard', Object.assign({ x, y, scale: sc, n, title, k, icon: ICONS[n - 1] }, o || {}));
  const TITLES = ['RESULTS, NOT PLANS', 'THE TONIGHT TEST', 'CHOOSE CAREFULLY'];
  const LISTENER = 'fb_sister.grown';   // a face from outside the chain
  const veil = (c, a) => { const g = c.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,246,230,${a})`; g.fillRect(0, 0, 1920, 1080); g.restore(); };

  FILM.seq({
    id: 'Q07', title: 'Three steps', chapter: 'Three steps', from: T.so,
    sound(S) {
      S.bed('music_steady', T.so, T.end, { mood: 'steadier and kind: a light guitar and kalimba bed, a soft pulse; the sly motif only for the vault' });
      S.cue('hand_up', T.stop, { x: 420 }); S.cue('tile', T.three, { x: 900 }); S.cue('tile', T.three + 0.25, { x: 1250 }); S.cue('tile', T.steps + 0.2, { x: 1600 });
      S.cue('card_slide', T.one - 0.1, { x: 1150 }); S.cue('scooter_pass', T.ride - 0.2, { x: 960 }); S.cue('page_flip', T.result + 0.05, { x: 960 }); S.cue('ding', T.share, { x: 960 });
      S.cue('card_slide', T.two - 0.1, { x: 1150 }); S.cue('lights_on', T.reached, { x: 960, n: 10, spread: T.tonightEnd - T.reached });
      S.cue('drawer_set', T.keep - 0.25, { x: 1300 }); S.cue('drawer_close', T.keep + 0.05, { x: 1350 }); S.cue('lock', T.keepEnd + 0.15, { x: 1350 }); S.cue('key_turn', T.keepEnd + 0.45, { x: 1350 });
      S.cue('card_slide', T.three2 - 0.1, { x: 960 }); S.cue('scales_creak', T.choose + 0.2, { x: 960 }); S.cue('coin_drop', T.gain + 0.05, { x: 600 }); S.cue('coin_drop', T.lose + 0.05, { x: 1320 }); S.cue('ding', T.lose + 0.9, { x: 960 });
      S.cue('vault_spin', T.too - 0.05, { x: 1200 }); S.cue('vault_open', T.fast, { x: 1200 }); S.cue('papers', T.fast + 0.1, { x: 1200 });
      S.cue('warm_chord', T.this, { x: 760 }); S.cue('sparkle', T.truth, { x: 1000 }); S.cue('gulp', T.mouth, { x: 1000 });
    },
    shots: [
      { at: T.so, name: 'you raise a calm palm: "So here is how to stop it"', in: { type: 'wipe', dir: 'right' }, push: { from: 1.02, to: 1.1, x: 960, y: 460 },
        draw(c) {
          const t = c.t; c.camera({ x: 760, y: 540, zoom: 1.3 }); c.set('home', { tod: 'day', t });
          TOLD.you(c, { x: 700, y: 1004, s: 1, face: 1, pose: t > T.stop - 0.1 ? 'no' : 'stand', expr: 'neutral', turn: 0.1, look: [0.2, 0], blinks: [T.so + 0.5], nod: FILM.nod(t, [T.stop]) * 0.3 });
        } },
      { at: T.three - 0.15, name: 'three step cards pop in across the frame', in: 'cut', push: { from: 1.0, to: 1.04 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day', t }); c.setFront('home', { tod: 'day' }); veil(c, 0.32);
          [T.three, T.three + 0.3, T.steps + 0.25].forEach((t0, i) => STEP(c, i + 1, TITLES[i], 390 + i * 570, 540 + 10 * Math.sin(t * 2 + i), 0.62, YC.k(t, t0 - 0.05, 0.4)));
        } },
      { at: T.one, name: 'step 1: RESULTS, NOT PLANS, by the bus stop', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 900, y: 540 },
        draw(c) {
          const t = c.t; c.set('street', { t }); TOLD.card(c, 'busStop', { x: 620, y: 975, scale: 1.0, text: 'BUS STOP', time: t });
          TOLD.you(c, { x: 360, y: 975, s: 0.95, face: 1, pose: t > T.plans - 0.1 ? 'polite_no' : 'explain', expr: 'happy', turn: 0.35, look: [1, -0.1], blinks: [T.tell + 0.6] });
          STEP(c, 1, TITLES[0], 1290, 520, 0.9, YC.k(t, T.one - 0.05, 0.4), { lit: 1 });
        } },
      { at: T.a, name: '"A plan is gossip waiting for a ride": a little PLAN scroll at a bus stop, thumbing a ride', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.08, x: 900, y: 600 },
        draw(c) {
          const t = c.t; c.set('street', { t });
          TOLD.card(c, 'busStop', { x: 620, y: 975, scale: 1.0, text: 'BUS STOP', time: t });
          TOLD.planScroll(c.g, 920, 975, 1.25, { t, face: 1 });
          // a scooter whooshes past on "ride" without stopping
          const u = seg(t, T.ride - 0.45, T.ride + 0.45); if (u > 0 && u < 1) TOLD.card(c, 'scooter', { x: lerp(2300, -400, u), y: 1060, scale: 0.85, facing: -1, speed: 1, time: t });
        } },
      { at: T.result, name: '"A result is news": you proudly holding a newspaper with your shop\'s opening on the front', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 500 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 540, zoom: 1.12 }); c.set('home', { tod: 'day', t });
          TOLD.you(c, { x: 620, y: 1000, s: 1, face: 1, pose: 'explain', expr: 'proud', turn: 0.3, look: [0.7, -0.1], nod: FILM.nod(t, [T.news, T.share]) * 0.3, blinks: [T.result + 1.2] });
          const lift = FILM.slide(t, T.result, 500, 0.5, 'outBack');
          TOLD.card(c, 'newspaper', { x: 1260, y: 560 + lift, scale: 0.85, rot: 0.04 + 0.01 * Math.sin(t * 2), headline: 'NEW SHOP OPENS' });
        } },
      { at: T.two, name: 'step 2: THE TONIGHT TEST, on the street at night, the windows still dark', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 900, y: 560 },
        draw(c) {
          const t = c.t; TOLD.street(c, { tod: 'night', lit: 0, windows: 0, t }); TOLD.streetFront(c, { tod: 'night', lit: 0, windows: 0, t });
          TOLD.you(c, { x: 360, y: 1000, s: 0.9, face: 1, pose: t > T.ask ? 'think' : 'stand', expr: 'neutral', turn: 0.35, look: t > T.ask ? [0.6, -0.8] : [1, -0.2], blinks: [T.before + 0.5], tint: '#C9C4E4' });
          STEP(c, 2, TITLES[1], 1290, 520, 0.9, YC.k(t, T.two - 0.05, 0.4), { lit: 1 });
        } },
      { at: T.would, name: '"would I be okay if this reached everyone by tonight?": the street at night, every window lighting up', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 480 },
        draw(c) { const t = c.t, lit = seg(t, T.reached - 0.2, T.tonightEnd + 0.2); TOLD.street(c, { tod: 'night', lit, windows: 0, t }); TOLD.streetFront(c, { tod: 'night', lit, windows: 0, t }); } },
      { at: T.if, name: '"Keep it": you set the parcel down in the drawer with your hand, push it shut, and the padlock clicks', in: 'cut', push: { from: 1.0, to: 1.06, x: 1050, y: 560 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'evening', t });
          // the drawer first (she stands in front of its left end and reaches in); its inside rect tells her hand where to go
          const place = seg(t, T.know - 0.1, T.keep - 0.2, 'inOutSine'), inside = place >= 1;
          const dt = 0.55 * seg(t, T.keep - 0.1, T.keep + 0.2) + 0.45 * seg(t, T.keepEnd, T.keepEnd + 0.55);
          const D = TOLD.card(c, 'drawer', { x: 1360, y: 650, scale: 0.75, t: dt, content: inside ? (g, x, y, sc) => TOLD.parcel(g, x, y, 0.85 * (sc || 1), { expr: 'worried', look: [0, -0.8], t }) : null }) || {};
          const ins = D.inside || { x: 1180, y: 560, w: 360, h: 110 }, rx = D.x != null ? D.x : 1100;
          const x = rx - 120, y = 1010, s = 0.95, pel = y - 330 * s;
          // her right hand: from holding the parcel at the chest, down into the drawer, then onto its front to push it shut
          const into = [ins.x + ins.w * 0.35, ins.y + ins.h * 0.45], front = [ins.x + ins.w * 0.3, ins.y + ins.h + 70];
          const tgt = inside ? [lerp(into[0], front[0], seg(t, T.keep - 0.2, T.keep)), lerp(into[1], front[1], seg(t, T.keep - 0.2, T.keep))] : into;
          const ik = [(tgt[0] - x) / s, (tgt[1] - pel) / s], k = place;
          const reach = { armR: { ik: [lerp(90, ik[0], k), lerp(-210, ik[1], k)], bend: 1, ul: 1, fl: 1, hand: inside ? 'flat' : 'hold', flip: -1, hrot: inside ? -1.2 : 1.1 } };
          const holding = place <= 0;
          const f = TOLD.you(c, { x, y, s, face: 1, hold: holding ? 'parcel' : null, pose: 'stand', override: holding ? null : reach, parcel: { expr: 'worried', look: [1, 0] }, expr: t > T.keep ? 'happy' : t > T.know ? 'neutral' : 'worried', turn: 0.45, look: [1, 0.5], nod: t > T.keepEnd ? 0.12 : 0, blinks: [T.if + 0.5] });
          // the parcel in her hand while she lowers it in
          if (!holding && !inside) { const hd = ART.hand('you', f); TOLD.parcel(c.g, hd.x, hd.y + 70, 0.85, { expr: 'shocked', look: [0, 1], t }); }
        } },
      { at: T.three2, name: 'step 3: CHOOSE CAREFULLY, in the living room, the listener waiting at the right', in: 'cut', push: { from: 1.0, to: 1.05, x: 960, y: 540 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day', t }); c.setFront('home', { tod: 'day' });
          TOLD.fig(c, LISTENER, { x: 1600, y: 1000, s: 0.95, face: -1, expr: 'happy', turn: 0.5, look: [1, 0], nod: FILM.nod(t, [T.someone]) * 0.4, blinks: [T.three2 + 0.8] });
          TOLD.you(c, { x: 330, y: 1004, s: 0.95, face: 1, pose: t > T.really ? 'explain' : 'stand', expr: 'neutral', turn: 0.5, look: [1, 0], blinks: [T.really + 0.4] });
          STEP(c, 3, TITLES[2], 960, 520, 0.82, YC.k(t, T.three2 - 0.05, 0.4), { lit: 1 });
        } },
      { at: T.choose, name: '"nothing to gain and nothing to lose": balanced scales at zero', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 960, y: 500 },
        draw(c) {
          // the scales never still: unsettled with a coin in each pan; on "gain" the left coin flips off and the beam tips right; on
          // "lose" the right coin flips off and the beam swings back and settles level (the dial at zero)
          const t = c.t, g = c.g; c.set('home', { tod: 'day', t }); c.setFront('home', { tod: 'day' }); veil(c, 0.5);
          const tipR = 0.6 * ease.outBack(seg(t, T.gain + 0.05, T.gain + 0.45), 1.4), lose = t - T.lose - 0.05;
          const tilt = t < T.gain ? 0.3 * Math.sin((t - T.choose) * 4.5) : lose < 0 ? tipR : 0.6 * Math.exp(-lose * 2.4) * Math.cos(lose * 9);
          const k = YC.k(t, T.choose - 0.05, 0.4), CX = 960, CY = 560, S = 0.95;
          TOLD.card(c, 'scales', { x: CX, y: CY, scale: S, tilt, time: t, k });
          if (k >= 1) { const a = clamp(tilt, -1, 1) * 0.22, pan = sd => ({ x: CX + S * Math.cos(a) * sd * 380, y: CY + S * (-270 + Math.sin(a) * sd * 380 + 250) - 14 });
            [[-1, T.gain], [1, T.lose]].forEach(([sd, t0]) => { const p = pan(sd), u = t - t0; if (u < 0) GFX.coin(g, p.x, p.y, 1.1);
              else if (u < 1.2) { g.save(); g.translate(p.x + sd * 260 * u, p.y - 300 * u + 900 * u * u); g.rotate(u * 9 * sd); GFX.coin(g, 0, 0, 1.1); g.restore(); } }); }
        } },
      { at: T.careful, name: 'your friend\'s "I am a vault", too fast: the vault door swings open by itself, papers flying', in: 'cut', push: { from: 1.0, to: 1.08, x: 900, y: 500 },
        draw(c) {
          const t = c.t; YC.ground(c, 'lilac');
          TOLD.card(c, 'vault', { x: 1200, y: 500, scale: 1.0, t: 1, spin: seg(t, T.too - 0.15, T.fast + 1.3), time: t });
          c.fig('friend', { x: 600, y: 1050, s: 1.06, face: 1, pose: 'hand_chest', fling: 0, expr: t > T.fast + 0.2 ? 'surprised' : 'proud', turn: t > T.fast + 0.2 ? 0.7 : 0.1, look: t > T.fast + 0.2 ? [1, 0] : [0, 0], talk: [T.vaultSay, T.vaultSayEnd] });
        } },
      { at: T.say, name: '"Say it plainly. This stops with you.": you, a calm open hand, to a listener', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 540, zoom: 1.3 }); c.set('home', { tod: 'day', t });
          TOLD.fig(c, LISTENER, { x: 1240, y: 1000, s: 1, face: -1, expr: 'neutral', turn: 0.6, look: [1, 0], nod: FILM.nod(t, [T.stopsEnd + 0.1]) * 0.5 });
          c.setFront('home', { tod: 'day' });
          TOLD.you(c, { x: 720, y: 1004, s: 1, face: 1, pose: t > T.this - 0.1 ? 'explain' : 'stand', expr: 'neutral', turn: 0.6, look: [1, 0], talk: [T.say, T.stopsEnd], blinks: [T.plainly + 0.3] });
        } },
      { at: T.then, name: '"Then watch their face": close on the listener: she nods, her eyes light up with gossip and her lips press shut, then her mouth pops open', in: 'cut', push: { from: 1.0, to: 1.1, x: 1100, y: 420 },
        draw(c) {
          const t = c.t; c.camera({ x: 1190, y: 440, zoom: 2.0 }); c.set('home', { tod: 'day', t });
          const sp = seg(t, T.truth - 0.3, T.truth + 0.1), held = t > T.truth - 0.3 && t < T.mouth, burst = t > T.mouth;
          const f = TOLD.fig(c, LISTENER, { x: 1240, y: 1000, s: 1, face: -1, expr: sp > 0.3 ? 'gossip' : t > T.face2 ? 'surprised' : 'neutral', turn: 0.35, look: [1, 0],
            mouth: burst ? 0.55 + 0.35 * Math.max(0, Math.sin((t - T.mouth) * 16)) : 0, faceOver: held ? { mouth: { k: 'flat', w: 0.12 } } : null, nod: FILM.nod(t, [T.then + 0.3, T.face2]) * 0.3, blinks: [T.then + 0.6] });
          const hd = ART.head(null, f); TOLD.sparkleEyes(c.g, hd, -1, sp, t);
        } },
    ],
  });
})();
