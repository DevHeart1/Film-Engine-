# Soft Pastel on Dark Paper

**Rules**
1. The paper is the darkest value. Shadows are bare paper. Gaps show tooth, never what is behind.
2. Pigment sits on the tooth. Light pressure catches peaks; heavy pressure fills valleys.
3. Strokes follow form. Side-of-stick blocks follow each shape, tip strokes feather across them, the sky gets long horizontal sweeps.
4. Values go dark to light. Warm afterglow rims lit edges, cool lilac skylight touches top edges, and highlights go last and heavier.
5. Blending is local. Sky, glows and skin are finger-rubbed. Face and neck get fine, low-contrast strokes that wrap the form, plus a warm rim. The profile, edges and mug outline stay crisp.
6. The eye: an iris wedge that turns up for the look, a sclera sliver and a catchlight. Blinks close it fully. Steam is 2–3 feathered warm-white wisps.
7. Visible hand: construction lines, unfinished bricks, dust.

**Frame rates.** Figure, cloths, plant and steam are on twos. Birds, star and window blooms are on ones. Sky, city and ledge are drawn once per camera.

**Palette.** Paper #262a39. Sky #252a62 → #c66883 → #fcdea6. Jacket #ad4c2c, scarf #d99c28, denim #323f6c, mug #2c8a85, skin #86543a with a #ffc08a rim.

**How it's built**
- **Strokes.** Stamps are laid along paths, blurred or smeared, then each pixel is thresholded against a tileable tooth height map by pressure.
- **Locking.** Tooth is sampled at each part's rest coordinates. Strokes live in part space: rigid, limb, warp or cloth grid.
- **Holds.** Rigid or breathing parts reuse their rest drawing, moved by an affine transform. Held poses reuse a drawing from a quarter-second anchor. Only bending parts are redrawn live, so there is no grain fizz on holds.
- **Close-ups.** Marks are sized in screen pixels: a close-up is a fresh drawing.

**Production.** The engine, recipes, rigs and caching carry over. A new character is about 1 day (pastel box, part recipes, face). Measured: 386 ms/frame including PNG, about 9 render-minutes per film-minute on one worker. A 5-minute film takes about 15 minutes on 3 workers.

**Risks and improvements**
- Bending limbs are redrawn while they move. A mesh-warp of the rest drawing would fix it.
- One hatch recipe is used everywhere. Per-material stroke vocabularies would add authorship.
- Depends on Chromium's canvas blur; filter layers must be clipped to each pass or cost triples.
