# Stop-Motion Claymation — `clay`

A plasticine puppet on a tabletop set, shot frame by frame; all built by `build.py` (Blender 5.3, Cycles CPU).

## Rules
1. **Everything is plasticine or craft material**: matte clay with a soft oily sheen, gentle subsurface, mottled pigment, dust, thumb dents with fingerprint ridges, tool drags, pressed seams; stronger on coat, jeans and cap so it reads in the wide.
2. **Sculpted from lumps**: head = smooth union of blobs; limbs = clay snakes; hair = ~130 rolled coils; scarf = flattened knitted strip hanging down her back, ending in eight rolled-clay threads.
3. **A miniature set**: brush-painted backdrop, forced-perspective card skyline, clay flats with lit tracing-paper windows, starched cloth laundry on thread, clay-brick parapet.
4. **Tabletop optics**: 54 mm at 0.9 m, f/4.5 (close-up 100 mm, f/5.6); sharp stills, no motion blur.
5. **Practical lighting**: warm low key, cool fill ~1/10, warm rim on the profile, windows as practicals; set lights linked to the skyline only.
6. **Stop-motion tricks**: steam is teased cotton wool, birds are clay on rig wires (painted out) with replacement wings; bead eyes with a large painted iris; lids and mouths are swapped replacement pieces.
7. **Every held frame is a new physical pose**: sub-millimetre re-posing jitter, re-settled clay surface on handled pieces only (never the set), key light ±0.4 %. No grain, no flicker.

## Frame rates
All animation on **twos** (12 poses/s, each held twice at 24 fps). Camera locked.

## Palette
Brown skin `#8d5a3b`, near-black curls, mustard `#e0a32a`, rust `#b5512f`, navy `#2f3a5e`, teal `#2f8f8a`; painted indigo → violet → rose → amber sky; window light `#ffd27a`. AgX Punchy + ffmpeg grade (halation on practicals, warm highlights, vignette).

## Producing a film
Reusable: SDF sculpt, clay-snake/lathe builders, clay shader group, light rig, render/assemble scripts, posing data path (JS scene → JSON). New character ≈ 1 day (blob sculpt, replacement mouths/lids, snake limbs); new set 1–2 days; each shot mostly posing data. Render: 720 held frames per film minute. Measured (shared 4-core CPU): **36.5 s/frame at 1280×720/32 spp → 7.3 h per film minute** (≈440 render-min); native 1080p ≈145 s → ≈29 h. This sequence was rendered at 720p and upscaled to 1080p (lanczos); stills are native 1080p.

## Risks / improvements
CPU cost is the limit. Hands are mitten-simple; the mouth set is too small for dialogue; scarf and cloth are posed procedurally, not simulated. Next: replacement-mouth library, limb armature.
