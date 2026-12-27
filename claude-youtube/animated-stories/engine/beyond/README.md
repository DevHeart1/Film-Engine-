# Character rig (Beyond-Engine)

New characters stand on the body and skeleton from [Beyond-Engine](https://github.com/mylife-as-miles/Beyond-Engine): Google's free GNM Body (Apache 2.0), 64 control joints with full fingers, 24 twist helpers, 383 face controls. Nothing from that repo or the body files is stored here.

## Set up a fresh workspace
1. Attach the Beyond-Engine repo to the session (read only) and have it at `beyond-engine`, right next to this repo's folder. Built and tested against commit `d759aa4`.
2. In that folder: `npm ci --ignore-scripts`, then `node scripts/gnm/prepare-body.mjs ../google-gnm-v4 --download` (about 150 MB, checked by its own script).
3. Other places work too: set `BEYOND_ENGINE_DIR` and `BEYOND_ENGINE_GNM_BODY_DIR` (the `assets` folder).

Never commit the body files, and never push to Beyond-Engine.

## Files
| File | What it does |
|---|---|
| `human.js` | `new Human(await loadModel(), SPEC)`: cartoon proportions, painted face, clothes, hair, posing. `walk()` for planted steps. `HAND` for hand shapes |
| `real-human.js` | The same skeleton with real skin, hair and clothes: `new RealHuman(model, SPEC)`. Guide: [REAL-PEOPLE.md](REAL-PEOPLE.md) |
| `../tools/rigcheck.mjs` | Measures foot slide, bone stretch, shoes sinking. Run it on every new walk |
| `../tools/framecheck.mjs` | Measures how close hands, head and feet come to the edge of the picture |
| `/projects/rig-test` | The test clip, with the skeleton in a corner. Its `poseAt` shows how to layer small business (waving, knee pats, a tapping foot, bouncing) over the keyed poses, so nobody ever sits still |
| `/projects/rig-sheet` | Close-up sheet: 12 faces, 8 hands, 4 body views. Look at this before animating anyone |

## The look
It matches the drawn cast sheets in `casts/`: a big, nearly round head about as wide as the chest, flat skin, pink cheeks, the nose and mouth drawn as lines, hair as one mass with strokes on it, and a thick dark line round the whole person.
- `style.ball`, `square`, `jaw`, `round`: head size, how boxy, how narrow the jaw, how completely the skull is wrapped onto the ball. Vary these per person so faces differ.
- `style.mouth`: how far (metres) the whole mouth slides down from the nose. .02 suits this head. Without it the skin between nose and mouth folds, which crowds the mouth and cuts the cheeks.
- `wear.hair`: `edge` is the hairline as [degrees round from the nose, height]. Keep it close around the ear. The hair rounds up fast at the front and thins out slowly behind the ear and at the nape. `thick` the volume, `curls` the scalloped edge with drawn curls (0 for a smooth cap), `light` the stroke colour.
- `lips` only when they should show. Leave it out for a plain drawn mouth.
- Lines: the outline shell sits slightly behind the face (`back`) and bare head skin is marked `quiet`, so creases never draw stray marks. The ear keeps its own outline.
- Always check a new character on `projects/rig-sheet` frames 24-31, which turn the head all the way round. One three-quarter view hides faults.
- Real nose, lip and socket shading makes a face look realistic. Keep it off (`flat: 1`).

## In realistic places
A set made with `daylight()` or `indoors()` from `engine/web/real.js` lights the person by itself: ground shadow, shade from roofs and trees, warm light from a fire. Drawn colours, face and outline stay as on the cast sheet, and the face goes into shadow as one piece. Example: `/projects/real-places`. Guide: `realistic-environments.md` in the channel skill in Film-Engine-.

## Making a character
`SPEC` in `projects/rig-test/story.js` is the example. `id` sets the body, `style` the cartoon proportions, `wear` the clothes and hair.
- Man: `body_001` about -2, `body_004` about -1, shoulders `skel_*_arm` +.14. Positive `body_001` gives a bust and wider hips. `body_000` adds weight.
- Clothes are cut from the body's own surface, so they bend with it. A new garment is a cut line and a thickness (`wear.jumper` is the pattern).

## Posing
- `La` / `Ra`: where the hand goes, measured from the shoulder (out, up, forward). `palm`, `dir`, `pole`: which way the palm, fingers and elbow point.
- `footL` / `footR`: a spot on the floor. The leg solves itself; the hips drop before a leg would stretch.
- `Lknee` / `Rknee` = 1 rests a hand on the knee.
- `smile`, `brow`, `browA`, `lid`, `lidL`, `lidR`, `look` for the face. Talking comes from the voice timing.

## Sound
- `projects/rig-test/mix.py` is the pattern: the voice keeps its timing, effects are placed by frame number and land where nobody is speaking, and the level is measured after AAC (about -9.7 LUFS, true peak at most -1.3 dBTP).
- Effects and the listening check come from earshot (https://github.com/Leonxlnx/earshot). Install it outside this repo. `earshot make` creates a sound, `earshot timeline film.mp4 --cues cues.json` reports what is heard and whether it lands with the picture.
- If the catalogue has no close match, make a few takes with ElevenLabs sound effects (`eleven_text_to_sound_v3`, 8 credits for about 1.5 s), cut out single hits and keep the ones `earshot rank` scores best. If nothing fits, leave the sound out. A door creak on a stool sounds wrong.
