# 1930s Rubber-Hose Cartoon: "First Lights"

**Rules**
1. **Hose limbs, leading-lady face.** Tube limbs without joints, bare round hands, big sneakers. A round cranium with a real profile facing right: a small nose in the line, natural lips, almond eyes with lids, lashes and small pie-cut irises. Skin is a warm mid grey with a soft jaw shadow. No white eye-discs, ball nose, mouth mask or gloves.
2. **The world dances on a 12-beat** (120 bpm, the bar-sheet tempo). The shot is 12 beats. Buildings squash and sway, the tower bounces, and the chimney, plant, laundry and her toe keep time.
3. **Ink, then paint.** Brush ink is heavier on the shadow side and tapers at open ends. Hair is solid black. Cels are flat opaque greys.
4. **Painted world behind cels.** The background is graphite stumped on toothy paper under a grey wash. It is world-locked and baked once.
5. **Cartoon physics.** Moves get anticipation, smears, multiples and overshoot. Her neck stretches like rubber, and the blinds snap up like eyelids.
6. **A quiet silver print.** Grain is fine and single-pixel. A held region changes by about 0.7/255 per frame in the video, and under 1.5 on lossless frames. Plus breathing, specks, one hair, one scratch, weave under 0.6 px and an iris-out.

**Frame rates.** Acting and world cycles are on twos. The lift, the mug-down and the head pop are on ones. Birds travel on ones, with wings on twos. The print runs on ones. The camera is locked.

**Palette.** B&W silver print on values 0–10: skin 4.5 (shadow 5.5), jacket 6.3, scarf 1.3, trousers 9, hair 10. Two-strip can't carry the mustard scarf or the dusk.

**Production.** Reusable: ink and cel library, BG baker, beat engine, strip-bend dancer, print pass. Costs:
- New character: 1–2 days of rig.
- New background: half a day.
- New acting shot: half a day of keys.
- Render: about 0.35 s a frame with PNG encode, so 8–9 min per film minute on one worker.

**Risks and improvements**
- The constant bounce on twos may feel busy. Beat strength is one setting.
- Motion is parametric. Hand-keyed drawings would add life.
- The sky is flatter than a real painted pan.
- It needs a period score.
