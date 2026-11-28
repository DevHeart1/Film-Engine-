/* Q08 · ONE THING YOU CAN DO ("So here is something" to "So that is your whole life")
   The hero with the house on his back; "Pick one thing you carry": he sets it down, its roof lifts, and out come one bill, one
   phone call, one decision (a signpost), each on its word, and they land on him. "Say it out loud to the family": the family at
   the dining table, the hero standing, speaking. "This is now shared": a plan board; "not as a fight" (a boxing glove, crossed
   out), "as a plan" (a tick). "Give it a name": the bill gets its name; "give it a person": a sticky note with the sister's face.
   "how many people were waiting to be asked": the siblings and cousins throw their hands up. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('so here is something'));
  const { seg, pop, ease, lerp, punch, span } = FILM;
  const T = {
    start: W('so here is something'), month: W('this month'), pick: W('pick one thing'), carry: W('you carry'),
    bill: W('one bill'), phone: W('one phone call'), decision: W('one decision'), lands: W('lands'),
    say: W('say it out loud'), sayLine: span('say', 'family', FILM.W('say it out loud')), shared: W('this is now shared'), fight: W('fight'), plan: W('plan'),
    name: W('give it a name'), nameW: W('name'), person: W('person'), surprised: W('you would be surprised'), waiting: W('waiting'), asked: W('asked'),
    end: FILM.W('so that is your whole life'),
  };
  const DIN = { view: 'dining', tod: 'day' };
  const ITEMS = () => [[T.bill, 'bill'], [T.phone, 'phone'], [T.decision, 'decision']];
  function item(g, kind, x, y, s, t) {
    if (kind === 'bill') GFX.bill(g, x, y, 1.12 * s, { title: 'LIGHT BILL', amount: 18000, color: '#F5A454' });
    else if (kind === 'phone') GFX.phoneIcon(g, x, y, 1.5 * s, Math.sin(t * 20));
    else GFX.signPost(g, x, y + 160 * s, 1.6 * s);
  }
  // the plan board on its easel: o.k (in), the fight glove crossed (fightK), the plan tick (planK), the bill's name (nameK), the person (personK)
  // the plan board on its easel (760 x 540): the bill (its name lands on "give it a name"), "not a fight" (a glove, crossed out), "a plan"
  // (a tick); o.clearK fades the glove and the tick before the person's sticky note lands (personK, personT): the sister's face on it
  function planBoard(c, x, y, o) {
    const g = c.g, t = c.t; g.save(); g.translate(x, y);
    g.lineWidth = 12; g.strokeStyle = '#1c1c1c'; g.lineCap = 'round'; [[-230, 400], [230, 400], [0, 440]].forEach(([dx, dy]) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(dx, dy); g.stroke(); });
    GFX.card(g, 0, -70, 760, 540, { fill: '#FFFDF7', band: '#3A8594', bandH: 96, r: 26 });
    GFX.text(g, 'THE PLAN', 0, -290, { size: 62, weight: 900, color: '#FFFFFF', letter: 4 });
    GFX.bill(g, -150, -40, 0.86, { title: o.nameK > 0.5 ? 'LIGHT BILL' : 'A BILL', amount: 18000, color: '#F5A454', rot: -0.04 });
    const keep = 1 - (o.clearK || 0);
    if (o.fightK > 0 && keep > 0) { g.save(); g.globalAlpha *= keep; g.translate(240, -150); g.beginPath(); g.ellipse(0, 0, 54, 46, 0, 0, Math.PI * 2); GFX.inked(g, '#E5534B', 5); GFX.rr(g, -38, 32, 76, 42, 10); GFX.inked(g, '#FFFFFF', 4); GFX.cross(g, 0, 10, 150, seg(o.fightK, 0.3, 1)); g.restore(); }
    if (o.planK > 0 && keep > 0) { g.save(); g.globalAlpha *= keep; g.translate(240, 40); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 24; g.strokeStyle = '#5FAF6E'; const u = o.planK; g.beginPath(); g.moveTo(-54, 0); g.lineTo(-54 + 44 * Math.min(1, u * 2), 44 * Math.min(1, u * 2)); if (u > 0.5) g.lineTo(-10 + 100 * (u - 0.5) * 2, 44 - 120 * (u - 0.5) * 2); g.stroke(); g.restore(); }
    g.restore();
    if (o.personK > 0) {
      const st = FILM.pop(t, o.personT, 0.3);
      GFX.at(g, x + 200, y - 30, st, q => GFX.sticky(q, 0, 0, 1.25, { rot: 0.07, text: 'SISTER', draw: q2 => {
        q2.save(); q2.beginPath(); q2.arc(0, -24, 72, 0, Math.PI * 2); q2.fillStyle = '#FFF6E6'; q2.fill(); q2.clip();
        const s = 0.62; c.fig('sister', { age: 'grown', x: 0, y: -24 + 700 * s * 0.94 + 6, s, pose: 'stand', expr: 'happy', shadow: false, tag: false, breath: false }); q2.restore();
        q2.beginPath(); q2.arc(0, -24, 72, 0, Math.PI * 2); q2.lineWidth = 4; q2.strokeStyle = '#1c1c1c'; q2.stroke(); } }));
    }
  }

  FILM.seq({
    id: 'Q08', title: 'One thing you can do', chapter: 'One thing you can do', from: T.start,
    sound(S) {
      S.bed('music', T.start, T.end, { mood: 'gentle, hopeful, a little lift at "a plan"' });
      S.cue('set_down', T.pick + 0.6, { x: 1200 }); S.cue('lid_creak', T.carry + 0.2, { x: 1200 });
      S.cue('pop', T.bill, { x: 1000 }); S.cue('pop', T.phone, { x: 1200 }); S.cue('pop', T.decision, { x: 1400 }); S.cue('thud', T.lands + 0.1, { x: 800 });
      S.cue('chairs', T.say + 0.2, { x: 960 }); S.cue('marker', T.shared + 0.3, { x: 1400 }); S.cue('cross', T.fight + 0.2, { x: 1570 }); S.cue('tick', T.plan, { x: 1570 });
      S.cue('sticky', T.person, { x: 1490 }); S.cue('cheer_small', T.waiting, { x: 960 });
    },
    shots: [
      { at: T.start, name: 'the hero with the house on his back, under the weight', in: 'cut', push: { from: 1, to: 1.05, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.set('plain', {}); const KHo = !!(POV && POV.POSES && POV.POSES.house);
          if (!KHo) GFX.house(c.g, 930, 1020 - 600 + 30, 1.05, { rot: -0.04 });
          c.fig('hero', { x: 1000, y: 1020, s: 1.05, face: 1, pose: KHo ? 'house' : 'load', expr: 'tired', turn: 0.1, look: [0, 0], dy: KHo ? 0 : 30 });
          STAGE.chapterCard(c, T.start + 0.2, T.start + 2.0, 'ONE THING YOU CAN DO', { x: 1450, y: 860, scale: 0.5 });
        } },
      { at: T.pick, name: '"Pick one thing you carry": he sets the house down; the roof lifts', in: 'cut', push: { from: 1, to: 1.05, x: 1000, y: 560 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c); const k = ease.inOutCubic(seg(t, T.pick, T.pick + 0.9)), lid = seg(t, T.carry, T.carry + 0.6, 'outBack');
          const hx = lerp(960, 660, k), hy = lerp(1020 - 570, 1000, k), hs = lerp(1.05, 0.95, k);
          c.g.save(); c.g.translate(hx + 210 * k, hy); if (POV && POV.PROPS && POV.PROPS.house && k >= 1) POV.PROPS.house(c.g, 0, 0, { s: hs * 1.6 }); else GFX.house(c.g, 0, 0, hs, { rot: -0.04 * (1 - k) }); c.g.restore();
          if (lid > 0) { c.g.save(); c.g.translate(hx + 210 * k, hy - 240 * hs); c.g.rotate(-0.5 * lid); c.g.translate(0, -60 * lid); c.g.beginPath(); c.g.moveTo(-210 * hs, 0); c.g.lineTo(0, -160 * hs); c.g.lineTo(210 * hs, 0); c.g.closePath(); GFX.inked(c.g, '#C9645E', 6); c.g.restore(); }
          c.fig('hero', { x: lerp(960, 560, k), y: 1020, s: 1.05, face: 1, pose: k < 1 ? 'load' : 'point', expr: k < 1 ? 'tired' : 'happy', turn: 0.4, look: [1, 0.3] });
        } },
      { at: T.bill, name: 'one bill, one phone call, one decision rise out of the house, then land on him', in: 'cut', push: { from: 1.05, to: 1.1, x: 960, y: 520 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c); const hx = 870, hy = 1000; if (POV && POV.PROPS && POV.PROPS.house) POV.PROPS.house(c.g, hx, hy, { s: 0.95 * 1.6 }); else GFX.house(c.g, hx, hy, 0.95, {});
          const land = ease.inCubic(seg(t, T.lands - 0.1, T.lands + 0.3));
          const h = c.fig('hero', { x: 560, y: 1020, s: 1.05, face: 1, pose: land > 0.9 ? 'carry' : 'point', expr: land > 0.9 ? 'surprised' : 'neutral', turn: 0.4, look: [1, -0.6], dy: land > 0.95 ? 12 : 0 });
          const hd = ART.head('hero', h);
          ITEMS().forEach(([t0, kind], i) => { const st = pop(t, t0, 0.36); if (!st.on) return; const x0 = [1120, 1600, 1480][i], y0 = [300, 290, 650][i] + Math.sin(t * 2 + i) * 10; const x = lerp(x0, hd.x + (i - 1) * 120, land), y = lerp(y0, hd.y + hd.r * 2.2, land);
            GFX.at(c.g, x, y, { sx: st.sx * (1 - 0.4 * land), sy: st.sy * (1 - 0.4 * land), a: st.a }, q => item(q, kind, 0, 0, 1, t)); });
          if (land > 0.95) c.impact(T.lands + 0.3, 0.2, 6);
        } },
      { at: T.say, name: '"Say it out loud to the family": the family at the dining table, the hero standing, speaking', in: { type: 'wipe', dir: 'right' }, push: { from: 1, to: 1.05, x: 960, y: 560 },
        draw(c) {
          const t = c.t; c.set('home', DIN); const seats = ['seat1', 'seat2', 'seat3', 'seatL'], who = [['mum'], ['dad'], ['sister'], ['brother']];
          who.forEach(([w], i) => { const a = c.anchor('home', seats[i], [640 + i * 320, 691]); c.fig(w, { age: w === 'sister' || w === 'brother' ? 'grown' : undefined, x: a.x, seatAt: { x: a.x, y: a.y }, s: a.s || 0.92, face: a.facing || 1, pose: 'sit', view: a.facing ? 'side' : 'front', expr: 'neutral', turn: 0.6, look: [1, -0.1] }); });
          c.setFront('home', DIN);
          const st = c.anchor('home', 'standR', [1720, 985]);
          c.fig('hero', { x: st.x - 40, y: st.y, s: st.s || 1.02, face: -1, pose: 'point', expr: 'neutral', talk: T.sayLine, turn: 0.4, look: [1, 0] });
        } },
      { at: T.shared, name: '"This is now shared": the plan board; not a fight (crossed out), a plan (a tick)', in: 'cut', push: { from: 1, to: 1.05, x: 1100, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', DIN); const seats = ['seat1', 'seat2', 'seat3'], who = ['mum', 'dad', 'sister'];
          who.forEach((w, i) => { const a = c.anchor('home', seats[i], [640 + i * 320, 691]), dx = [-330, -320, -310][i]; c.fig(w, { age: w === 'sister' ? 'grown' : undefined, x: a.x + dx, seatAt: { x: a.x + dx, y: a.y }, s: a.s || 0.92, face: 1, pose: 'sit', view: 'front', expr: t > T.plan ? 'happy' : 'neutral', look: [0.9, -0.1], turn: w === 'sister' ? 0.6 : 0.4 }); });
          c.setFront('home', DIN);
          const k = ease.outBack(seg(t, T.shared, T.shared + 0.45)); c.g.save(); c.g.translate(1450, 600); c.g.scale(k, k); c.g.translate(-1450, -600);
          planBoard(c, 1450, 600, { fightK: seg(t, T.fight - 0.2, T.fight + 0.5), planK: seg(t, T.plan, T.plan + 0.5) }); c.g.restore();
        } },
      { at: T.name, name: '"Give it a name and give it a person": the bill gets its name, a sticky note with the sister\'s face', in: 'cut', push: { from: 1.05, to: 1.15, x: 1300, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', DIN);
          const nd = 0.35 * FILM.nod(t, [T.person + 0.25, T.person + 0.65]);
          c.fig('sister', { age: 'grown', x: 330, y: 990, s: 0.98, face: 1, pose: 'hands_clasped', expr: t > T.person ? 'happy' : 'neutral', turn: 0.6, look: [1, -0.2], nod: nd });
          planBoard(c, 1240, 620, { fightK: 1, planK: 1, clearK: seg(t, T.name, T.name + 0.4), nameK: seg(t, T.nameW, T.nameW + 0.2), personK: t > T.person ? 1 : 0, personT: T.person });
          c.fig('hero', { x: 640, y: 990, s: 1.02, face: 1, pose: 'point', expr: 'happy', turn: 0.5, look: [1, -0.2] });
        } },
      { at: T.surprised, name: '"waiting to be asked": siblings and cousins throw their hands up', in: 'cut', push: { from: 1, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day' });
          [['sister', 420], ['brother', 720], ['cousin', 1200], ['cousin2', 1500]].forEach(([w, x], i) => { const up = t > T.waiting - 0.2 + i * 0.15; c.fig(w, { age: w === 'sister' || w === 'brother' ? 'grown' : undefined, x, y: 990, s: 1, face: x < 960 ? 1 : -1, pose: up ? 'handup' : 'stand', expr: up ? 'happy' : 'surprised', turn: 0.5, look: [1, 0], dy: up ? -Math.abs(Math.sin(t * 7 + i)) * 14 : 0 }); });
          c.fig('hero', { x: 960, y: 1000, s: 1.02, face: 1, pose: 'stand', expr: t > T.waiting ? 'surprised' : 'neutral', turn: 0.3, look: [Math.sin(t * 1.5), 0] });
        } },
    ],
  });
})();
