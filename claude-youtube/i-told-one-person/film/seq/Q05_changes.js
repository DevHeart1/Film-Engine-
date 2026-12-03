/* Q05 · THE SECRET CHANGES ("Destination everywhere" to "So who is the villain here?")
   The map: from the church pin, arrows shoot out everywhere. A warning sign swings in. Back on the map the parcel walks the route,
   and at every pin something sticks to it (a bow, a second box, a shop roof, a ring). Your phone rings: Mum. The split call: Mum,
   sweet and probing, "My dear, I heard something"; you, "Mom, who told you?"; "Nobody. A bird.": a bird flutters across her panel,
   innocent. Tracking update #4: OUT FOR DELIVERY, the parcel on a delivery scooter. Mum in her kitchen, the parcel on her counter:
   "quit your job" a tick, "bought a shop" a shop pops out of the parcel, "marrying the supplier" a ring and then the supplier himself
   with his crate. You, holding a tiny note: QUIT JOB. The map again, bedroom to church, the pieces landing. Tracking update #5:
   DELIVERED, a red CONTENTS CHANGED stamp. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('destination'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    dest: W('destination'), everywhere: W('everywhere'), now: W('now here is'), part: W('part'), nobody: W('nobody warns'), warns: W('warns'),
    the: W('the secret changes'), changes: W('changes'), travels: W('travels'), travelsEnd: Wend('travels'), your: W('your phone rings'), rings: W('rings'), mother: W('mother'),
    my: W('my dear'), heard: W('heard something'), is: W('is it true'), trueEnd: Wend('is it true'), mom: W('mom'), toldEnd: Wend('who told you'),
    tracking: W('tracking update'), out: W('out for delivery'), mother2: W('your mother continues'), iheard: W('i heard you quit'), quit: W('quit'), bought: W('bought'), shop: W('shop'),
    marrying: W('marrying'), supplier: W('supplier'), supplierEnd: Wend('supplier'), wanted: W('you wanted'), plan: W('plan'), planEnd: Wend('plan'), somewhere: W('somewhere'),
    bedroom: W('bedroom'), church: W('church'), husband: W('husband'), delivered: W('delivered'), contents: W('contents'), end: FILM.W('so who is the villain'),
  };
  T.nobody2 = W('nobody', { after: T.mom }); T.bird = W('bird', { after: T.mom }); T.birdEnd = Wend('bird', { after: T.mom }); T.a = W('a bird');
  T.shop2 = W('shop', { after: T.somewhere }); T.tracking2 = W('tracking update', { after: T.husband }); T.changed = W('changed', { after: T.contents });
  // the parcel's pieces as the story adds them (the kit's grow 0..1: bow 0.1, box 0.34, shop 0.58, ring 0.82)
  const GROW = { bow: 0.22, box: 0.46, shop: 0.7, ring: 0.95 };
  const mumOnPhone = (cc, o) => TOLD.fig(cc, 'mum', Object.assign({ x: 760, y: 985, s: 1, hold: 'phone_ear', expr: 'sweet' }, TOLD.CALL_L, o || {}));
  const youOnPhone = (cc, o) => TOLD.you(cc, Object.assign({ x: 820, y: 990, s: 1, hold: 'phone_ear', expr: 'worried' }, TOLD.CALL_R, o || {}));

  FILM.seq({
    id: 'Q05', title: 'The secret changes', chapter: 'The secret changes', from: T.dest,
    sound(S) {
      S.bed('music', T.dest, T.wanted, { mood: 'the sly bed with a wobble: things going sideways' });
      S.bed('music', T.wanted, T.end, { mood: 'the sly bed, a beat of deadpan under the note, then a build to the stamp' });
      S.cue('whoosh', T.dest + 0.15, { x: 1450 }); S.cue('arrows_scatter', T.everywhere, { x: 1450 });
      S.cue('sign_swing', T.now + 0.05, { x: 960 }); S.cue('alarm_soft', T.warns, { x: 960 });
      S.cue('footsteps', T.the, { x: 700, n: 8 }); [1, 2, 3, 4].forEach(i => S.cue('grow', T.the + (T.travelsEnd + 0.8 - T.the) * (i + 0.15) / 5, { x: 600 + i * 260 }));
      S.cue('mobile_ring', T.your, { x: 960 }); S.cue('pickup', T.my - 0.2, { x: 960 });
      S.cue('flutter', T.a, { x: 700 }); S.cue('bird', T.a + 0.9, { x: 620 });
      S.cue('track_slide', T.tracking, { x: 1260 }); S.cue('scooter', T.out - 0.45, { x: 200 }); S.cue('track_ding', T.out, { x: 1260 });
      S.cue('box_open', T.quit - 0.3, { x: 1200 }); S.cue('tick', T.quit, { x: 1200 }); S.cue('pop', T.shop, { x: 1200 }); S.cue('ring_sparkle', T.marrying + 0.1, { x: 1200 }); S.cue('boing', T.supplier + 0.1, { x: 1200 });
      S.cue('paper', T.wanted + 0.1, { x: 1100 });
      S.cue('grow', T.bedroom + 0.3, { x: 900 }); S.cue('grow', T.church + 0.3, { x: 1300 }); S.cue('pop', T.shop2, { x: 1300 }); S.cue('ring_sparkle', T.husband, { x: 1300 });
      S.cue('track_slide', T.tracking2, { x: 1260 }); S.cue('track_ding', T.delivered, { x: 1260 }); S.cue('stamp', T.changed + 0.05, { x: 1280 });
    },
    shots: [
      { at: T.dest, name: 'the map: from the church pin, arrows shoot out everywhere', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 1300, y: 640 },
        draw(c) {
          const t = c.t, m = TOLD.map(c, { t: 1, route: 1, arrows: seg(t, T.dest + 0.1, T.everywhere + 1.1), hl: 4, time: t });
          const p = m.pins[4]; TOLD.parcel(c.g, p.x + 100, p.y + 10, 0.6 * m.zoom, { expr: 'happy', wave: (t * 1.6) % 1, grow: 0, t });
        } },
      { at: T.now, name: 'a warning sign swings in: the part nobody warns you about', in: 'cut', push: { from: 1.0, to: 1.06 },
        draw(c) {
          const t = c.t; YC.ground(c, 'sand'); const dy = FILM.slide(t, T.now, -900, 0.55, 'outBack');
          TOLD.card(c, 'warningSign', { x: 960, y: 480 + dy, scale: 1.05, swing: 1, k: 1 });
        } },
      { at: T.the, name: 'the map: the parcel walks the route and at every pin something sticks to it', in: 'cut',
        draw(c) {
          const t = c.t, k = 4 * seg(t, T.the + 0.1, T.travelsEnd + 0.8), q = TOLD.mapAt(k);
          const m = TOLD.map(c, { t: 1, route: 1, hl: Math.round(k), time: t, cam: { x: q.x, y: q.y - 80, zoom: 1.45 } }), p = m.walk(k);
          const gr = k < 0.95 ? 0 : k < 1.95 ? GROW.bow : k < 2.95 ? GROW.box : k < 3.95 ? GROW.shop : GROW.ring;
          TOLD.parcel(c.g, p.x, p.y + 10, 0.6 * m.zoom, { legs: true, phase: k * 4, expr: k > 2.95 ? 'worried' : 'happy', grow: gr, look: [1, 0], t });
        } },
      { at: T.your, name: 'your phone rings: Mum', in: 'cut',
        draw(c) {
          const t = c.t; c.impact(T.rings, 0.6, 6);
          STAGE.phone(c, { mode: 'call', contact: 'Mum', status: 'incoming call', avatarColor: '#E2A33B', y: YC.phoneY(c), time: '7:12', t });
        } },
      { at: T.my, name: 'the split call: Mum, sweet and probing, "My dear, I heard something. Is it true?"; you, worried', in: 'cut',
        draw(c) {
          const t = c.t;
          TOLD.call(c, (cc, r) => { STAGE.fit(cc, r, { x: 760, y: 560, zoom: 1.35 }); cc.set('mumKitchen', { t }); mumOnPhone(cc, { talk: [T.my, T.trueEnd], nod: FILM.nod(t, [T.heard, T.is]) * 0.4 }); },
            (cc, r) => { STAGE.fit(cc, r, { x: 820, y: 560, zoom: 1.35 }); cc.set('home', { tod: 'evening', t }); youOnPhone(cc, { expr: t > T.is ? 'scared' : 'worried' }); },
            { k: seg(t, T.my - 0.25, T.my + 0.35) });
        } },
      { at: T.mom, name: 'closer: "Mom, who told you?" "Nobody. A bird.": a bird flutters across her panel; Mum, innocent', in: 'cut',
        draw(c) {
          const t = c.t;
          TOLD.call(c, (cc, r) => { STAGE.fit(cc, r, { x: 760, y: 470, zoom: 1.68 }); cc.set('mumKitchen', { t }); const inn = t > T.nobody2 - 0.1;
            mumOnPhone(cc, { talk: [T.nobody2, T.birdEnd], expr: inn ? 'innocent' : 'sweet', look: t > T.a + 0.4 ? [-0.7, -0.7] : inn ? [0.5, -0.8] : [-1, 0] });
            // the bird: in from the right on "bird", fluttering down onto her window sill beside her, then sitting there, innocent
            const u = seg(t, T.a - 0.05, T.a + 0.85, 'outCubic'); if (u > 0) { const landed = u >= 1;
              TOLD.bird(cc.g, lerp(1060, 950, u), lerp(190, 345, u) - (landed ? Math.max(0, Math.sin((t - T.a - 0.85) * 9)) * 8 : Math.sin(u * Math.PI * 4) * 14), 1.0, { flying: !landed, phase: t * 6, face: -1, expr: 'innocent', look: [1, 0.2], whistle: landed ? (t * 1.2) % 1 : false }); } },
            (cc, r) => { STAGE.fit(cc, r, { x: 820, y: 470, zoom: 1.68 }); cc.set('home', { tod: 'evening', t }); youOnPhone(cc, { talk: [T.mom, T.toldEnd], expr: t > T.bird ? 'deadpan' : 'worried' }); });
        } },
      { at: T.tracking, name: 'tracking update #4: OUT FOR DELIVERY; the parcel rides a delivery scooter', in: 'cut', push: { from: 1.0, to: 1.04 },
        draw(c) {
          const t = c.t;
          TOLD.track(c, { lit: 4, litAt: T.out, left(cc) {
            // the scooter drives in from the left on "out" and pulls up in the left third, clear of the card
            const sx = lerp(-320, 330, seg(t, T.out - 0.45, T.out + 0.35, 'outCubic'));
            TOLD.card(cc, 'scooter', { x: sx, y: 985, scale: 0.85, facing: 1, speed: 1 - seg(t, T.out + 0.2, T.out + 0.6) * 0.8, time: t, content: (g, x, y, s) => TOLD.parcel(g, x, y, 0.95 * s, { expr: 'happy', grow: GROW.box, t }) });
          } });
        } },
      { at: T.mother2, name: 'Mum on the phone, the parcel on her counter: on each clause one thing comes out of it, big and centred, the last one moving aside: a tick, a shop, a ring, the supplier with his crate', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 1150, y: 520 },
        draw(c) {
          const t = c.t, g = c.g; c.camera({ x: 1080, y: 520, zoom: 1.12 }); c.set('mumKitchen', { t });
          TOLD.fig(c, 'mum', { x: 430, y: 985, s: 1, face: 1, hold: 'phone_ear', expr: 'happy', turn: 0.4, look: [1, -0.1], talk: [T.iheard, T.supplierEnd], nod: FILM.nod(t, [T.quit, T.shop, T.supplier]) * 0.5 });
          const px = 1200, py = 650, open = seg(t, T.quit - 0.3, T.quit);
          // each piece: out of the box to centre stage (big) on its word, then aside (smaller) when the next arrives
          const SLOTS = { centre: [1200, 175, 1], left: [880, 150, 0.55], right: [1540, 150, 0.6], far: [1550, 380, 0.55] };
          const place = (t0, t1, aside) => { const kin = seg(t, t0 - 0.1, t0 + 0.4, 'outBack'), kout = t1 == null ? 0 : seg(t, t1 - 0.1, t1 + 0.35, 'inOutCubic'); if (kin <= 0) return null;
            const c0 = SLOTS.centre, a = SLOTS[aside]; return { x: lerp(lerp(px, c0[0], kin), a[0], kout), y: lerp(lerp(py - 80, c0[1], kin), a[1], kout), s: lerp(lerp(0.3, c0[2], kin), a[2], kout) }; };
          const tk = place(T.quit, T.shop, 'left'), sh = place(T.shop, T.marrying, 'right'), rg = place(T.marrying, T.supplier, 'far');
          if (tk) GFX.at(g, tk.x, tk.y, { s: tk.s }, q => { q.beginPath(); q.arc(0, 0, 110, 0, Math.PI * 2); GFX.inked(q, '#5FAF6E', 7); q.lineCap = 'round'; q.lineJoin = 'round'; q.lineWidth = 26; q.strokeStyle = '#FFFFFF'; q.beginPath(); q.moveTo(-50, 0); q.lineTo(-12, 40); q.lineTo(54, -40); q.stroke(); });
          if (sh) TOLD.shopIcon(g, sh.x, sh.y + 150 * sh.s, 1.05 * sh.s, { sign: '' });
          if (rg) TOLD.ring(g, rg.x, rg.y + 40 * rg.s, 1.5 * rg.s, { t, box: true });
          // the supplier rises out of the open parcel with his crate, a proper size (clipped at the box's top, he stands inside it)
          const su = seg(t, T.supplier - 0.1, T.supplier + 0.5, 'outBack');
          if (su > 0) { g.save(); g.beginPath(); g.rect(0, -2000, 3840, py - 205 + 2000); g.clip(); TOLD.fig(c, 'cousin', { x: px, y: py + 800 - 590 * su, s: 0.95, face: -1, hold: 'crate', expr: 'happy', turn: 0.35, look: [1, 0] }); g.restore(); }
          TOLD.parcel(g, px, py, 1.9, { expr: t > T.supplier ? 'shocked' : t > T.shop ? 'worried' : 'happy', open, look: [-1, -0.4], t });
        } },
      { at: T.wanted, name: 'you, holding a tiny note: QUIT JOB ("that was the whole plan")', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 460 },
        draw(c) {
          const t = c.t; c.camera({ x: 760, y: 560, zoom: 1.3 }); c.set('home', { tod: 'evening', t });
          const shrug = t > T.plan - 0.2 && t < T.planEnd + 0.6;
          const f = TOLD.you(c, { x: 640, y: 1000, s: 1, face: 1, pose: shrug ? 'shrug' : 'explain', expr: shrug ? 'deadpan' : 'flat', turn: 0.15, look: [0.2, 0.1], blinks: [T.wanted + 1.0, T.planEnd + 0.3] });
          const hand = ART.hand('you', f), st = FILM.pop(t, T.wanted + 0.1, 0.35);
          // the note rests on your palm; on the shrug it stays hanging in the air where it was
          const nx = hand.x + 30, ny = hand.y - 95; if (!shrug) T._note = [nx, ny]; const np = shrug && T._note ? T._note : [nx, ny];
          GFX.at(c.g, np[0], np[1], st, q => TOLD.note(q, 0, 0, 0.7, 'QUIT JOB', -0.08 + 0.03 * Math.sin(t * 2)));
        } },
      { at: T.somewhere, name: 'the map again: bedroom to church, the parcel picking up a shop and then a husband on the way', in: { type: 'wipe', dir: 'left' },
        draw(c) {
          const t = c.t, k = lerp(2, 4, seg(t, T.bedroom - 0.1, T.church + 0.6));
          const m = TOLD.map(c, { t: 1, route: 1, hl: t > T.church ? 4 : t > T.bedroom ? 2 : null, time: t, cam: { x: lerp(1000, 1300, seg(t, T.somewhere, T.husband + 0.8)), y: 600, zoom: 1.4 } }), p = m.walk(k);
          const gr = t > T.husband ? GROW.ring : t > T.shop2 - 0.05 ? GROW.shop : GROW.box;
          TOLD.parcel(c.g, p.x, p.y + 10, 0.85 * m.zoom, { legs: true, phase: k * 4, expr: t > T.husband ? 'shocked' : 'worried', grow: gr, look: [1, -0.2], t });
        } },
      { at: T.tracking2, name: 'tracking update #5: DELIVERED, a red CONTENTS CHANGED stamp; the parcel with all its pieces', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) {
          const t = c.t; if (t > T.changed + 0.05) c.impact(T.changed + 0.05, 0.3, 10);
          TOLD.track(c, { lit: 5, litAt: T.delivered, stamp: 'CONTENTS\nCHANGED', stampAt: T.changed, left(cc) { TOLD.parcel(cc.g, 330, 940, 1.9, { expr: t > T.changed ? 'shocked' : 'proud', grow: 1, badge: 'PROMOTED', badgeSize: 26, t }); } });
        } },
    ],
  });
})();
