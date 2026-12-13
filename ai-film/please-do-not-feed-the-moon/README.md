# Please Do Not Feed the Moon

*Please Do Not Feed the Moon*, a film by Obasi Peace. A wordless cosmic-horror short of 88 seconds, native 16:9 at 24 fps, all at night: an unlucky fisherman casts into the reflection of a full moon, disturbing an ancient celestial presence that learns how to fish for him. Made with video generation models in the AI Film studio.

**Status (13 December 2026): the picture is cut v3, the author's choice; the horror soundtrack is being made for it.** Beat 1 and beat 2 were generated (Happy Wan), fixed for free after three independent reviews (cut v3), and the moon's approach in beat 1 and the eye and rope shots in beat 2 were remade with MAGI-2 at the author's word (`prompts/B3_magi-remake.md`). Cut v4 carries the parts' own sound as a guide; a new soundtrack (`audio/BRIEF.md`) replaces it.

## Watch

With the watermark (the author's Higgsfield RUN:TIME Hackathon badge, top right): `out/edit/PDNFTM_cut_v3_wm.mp4`, made by `python3 tools/watermark.py out/edit/PDNFTM_cut_v3.mp4 out/edit/PDNFTM_cut_v3_wm.mp4`. The watermark goes on last, after the sound.

The cut, v4: `out/edit/PDNFTM_cut_v4.mp4` (1280 × 720, 24 fps, 81.167 s, guide sound), with its report `PDNFTM_cut_v4.json` and contact sheet `PDNFTM_cut_v4_sheet.jpg`. Built by `python3 tools/cut_v4.py`, which cuts the pieces from the fixed parts (`tools/fix2.py`) and the MAGI takes (`out/magi/`) and joins them with `edit/assemble.py`. The clock is in `prompts/B3_magi-remake.md`. Earlier cuts: v1 (beat 1 alone), v2 (both beats), v3 (the free review fixes).

The previs, v6: `out/previs/previs_v6.mp4` (clean, 1280 × 720, 24 fps, 88.000 s, with the temp sound) and `out/previs/previs_v6_annotated.mp4` (the same with a band naming each shot, its time, size, lens and action). v1 went to the author first; v2 has the fixes from an independent review; v3 moved the bow crossbeam; v4 makes the whole moon the eye, a cosmic horror, as the author asked, with the iris in look C (lunar grey) until she picks from `out/previs/BOARD_moon_eye.jpg` (`index.html?iris=0` emerald, `1` grey with an emerald ring, `2` grey; see `design/DECISIONS.md`); v5 puts the moon where the bible's p.06 puts it, coming toward the boat in each encounter with every line running into it, and has the fixes two independent reviewers agreed on; v6 has the fixes a third round agreed on (see `design/DECISIONS.md`). Renders are not committed; rebuild them with the commands below.

The previs is a moving storyboard, not the film: the fisherman and the props are simple stand-in models, there to show where everything is, how the camera sees it and how the moonlight falls. The look of the film is set by the references and the prompts.

## How it is built

The author's Screenplay & Visual Bible V2.0 (`design/source/`) is the source. From it:

- `design/BIBLE.md`: palette, the night light plan (the moon is the only light), camera (ARRI ALEXA 35) and lenses (Zeiss Master Primes), composition rules, the look string and Influences line every prompt ends with, the locks.
- `design/REFERENCES_STILLSLAB.md`: the films studied on StillsLab and which frames each shot learns from. Study only; never attached to a generation, never committed.
- `design/REFERENCE_PLAN.md`: the 15 reference images (the fisherman, the boat and tackle, the two floats, the hook, the knife, the moon closed and open, five ocean plates), what each must show and the order to make them.
- `prompts/refs/`: one prompt per reference, from the author's templates, v1 for her go.
- `design/SHOTS.md`: the 22 shots with their lenses, references, plates and studied frames.
- `design/DECISIONS.md`: what was settled, and what is still open.

### The previs (`tools/previs/`)

A three.js scene rendered frame by frame in headless Chromium, deterministic (time is a parameter; every random number is seeded), so any frame can be made again on its own:

- `timeline.js`: the film's clock: the moon's size and light, the fold and the eye, clouds, the swell, the boat's motion and the fisherman's poses, as functions of time.
- `world.js`: where every object is at time t: the floats, hooks and lines, the colossal tackle's descent and catch, the lift, the spray and drips.
- `shots.js`: the 32 cuts of the 22 shots (inserts split out), each a camera with the lens of `design/SHOTS.md` (vertical field of view from a Super 35 16:9 gate).
- `glsl.js`, `main.js`: the night sky and the moon (its fold, its eye), the sea (waves, moon path, reflections, Snell's window underwater), the moonlight with soft shadows, bloom, grain and vignette.
- `props.js`, `man.js`: the boat with its dressing, the rod and reel, the two floats, the hook, the knife; the fisherman in his overalls and fleece, with his poses. `stubs.js` stands in if either is missing. `test/props/` and `test/man/` draw their model sheets.
- `render.js`: renders stills or the video with several browser workers in parallel; `assemble.py`: the title card, the sound, and the annotated version; `cuts.json` (from `export_cuts.mjs`): the shot list the band reads.
- `../previs_sound.py`: the temp sound, synthesised in code (sea, wind, wood, reel, line, the pressure and the whistle; no samples, no services), cut to digital silence at 01:20.

```
cd tools/previs && npm install            # three.js and Playwright
python3 ../previs_sound.py                # out/previs/previs_sound.wav
node render.js stills --times 1.5,47.7,71 --out ../../out/previs/stills/
node render.js video --from 0 --to 88 --fps 24 --w 1280 --h 720 --workers 3 --out ../../out/previs/picture.mp4
python3 assemble.py --picture ../../out/previs/picture.mp4 --sound ../../out/previs/previs_sound.wav \
    --out ../../out/previs/previs_v6.mp4 --annotated ../../out/previs/previs_v6_annotated.mp4
```

The full render takes about five minutes with three workers on a GPU-less machine (SwiftShader).

The way of working is the cines-engine handbook's AI Film workflow (`.claude/skills/cines-engine/references/ai-film.md`): references first, one candidate each, shown and approved before anything else; then free previs and the auteur prompts; then one take at a time. Sound is built in our own pipeline: ocean ambience, line harmonics, pressure tones, the whistle, and the cut to silence at 01:20.

## Layout

| Path | What it is |
| --- | --- |
| `design/source/` | The author's screenplay and visual bible (PDF) |
| `design/BIBLE.md` | Look, light, camera, lenses, composition, locks |
| `design/REFERENCES_STILLSLAB.md` | Film references and studied frames |
| `design/REFERENCE_PLAN.md` | The reference set and its facts |
| `design/SHOTS.md` | The shot table |
| `design/DECISIONS.md` | Decisions and open questions |
| `prompts/refs/` | Reference image prompts (characters, props, moon, environments) |
| `prompts/` | Shot prompts, one file per shot or generation, with every take |
| `refs/` | Approved reference images, once made |
| `tools/previs/` | The previs: scene, shots, models, renderer, assembler |
| `tools/previs_sound.py` | The previs's temp sound |
| `audio/`, `edit/`, `tools/` | Sound, the cut, and the code that builds them |

## Credits

Written and directed by Obasi Peace. Film references studied on StillsLab (frames not kept). The previs is built with three.js (MIT) and rendered with Playwright and Chromium; its sound is synthesised in code. Models, voices, music and sounds for the film to be listed as they are used.
