# Please Do Not Feed the Moon

*Please Do Not Feed the Moon*, a film by Obasi Peace. A wordless cosmic-horror short of 88 seconds, native 16:9 at 24 fps, all at night: an unlucky fisherman casts into the reflection of a full moon, disturbing an ancient celestial presence that learns how to fish for him. Made with video generation models in the AI Film studio.

**Status (12 December 2026): preparation.** The look, camera, lenses, film references and the full reference set are written and waiting for the author's approval. Nothing has been generated.

## Watch

Nothing to watch yet.

## How it is built

The author's Screenplay & Visual Bible V2.0 (`design/source/`) is the source. From it:

- `design/BIBLE.md`: palette, the night light plan (the moon is the only light), camera (ARRI ALEXA 35) and lenses (Zeiss Master Primes, proposed), composition rules, the look string and Influences line every prompt ends with, the locks.
- `design/REFERENCES_STILLSLAB.md`: the films studied on StillsLab and which frames each shot learns from. Study only; never attached to a generation, never committed.
- `design/REFERENCE_PLAN.md`: the 15 reference images (the fisherman, the boat and tackle, the two floats, the hook, the knife, the moon closed and open, five ocean plates), what each must show and the order to make them.
- `prompts/refs/`: one prompt per reference, from the author's templates, v1 for her go.
- `design/SHOTS.md`: the 22 shots with their lenses, references, plates and studied frames.
- `design/DECISIONS.md`: what was settled, and what is still open.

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
| `audio/`, `edit/`, `tools/` | Sound, the cut, and the code that builds them |

## Credits

Written and directed by Obasi Peace. Film references studied on StillsLab (frames not kept). Models, voices, music and sounds to be listed as they are used.
