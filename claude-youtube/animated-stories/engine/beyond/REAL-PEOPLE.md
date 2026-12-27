# Realistic people who walk and talk

A second look, next to the drawn cast: a person with real skin, hair, teeth and woven clothes, for channels that want that. Test clip: `projects/real-talk`. The drawn cast stays the channel's look until Peace says otherwise.

## Rules
- **Invent the person.** Never model someone who exists, or a character from another channel. Faces come from `cast(n)` in `projects/real-person/story.js` (24 to choose from, frames 10-33).
- The person needs a realistic place (`daylight()` / `indoors()`): a flat drawn set makes the skin look like plastic.
- Look at `projects/real-shapes` (all mouth shapes, close up) before letting anyone new talk.

## Make one talk
1. `node engine/tools/speak.mjs VOICE.mp3 words.json projects/NAME/face.json --to SECONDS --frames N` finds when every speech sound is made and plans jaw, lips, tongue, blinks, brows and small head moves. It only reads the voice. It prints how many sounds the listener agrees with (120 of 130 on the test clip); far fewer means wrong words or wrong times.
2. In `story.js`: `const S = await speech('/projects/NAME/face.json')`, then `h.update(pose, S.play(f))` per frame. `S.loud(f)` is how strongly the voice speaks: add a little of it to chest and hands.
3. `pose.eyes = camera position` keeps the eyes on the viewer while the head moves. `pose.glance` adds degrees.
4. Key the acting on words: hands land just before the word, one idea per gesture. See `K` in `real-talk/story.js`. Add `slow()` sway and breath so nobody stands frozen.
5. `node engine/tools/rigcheck.mjs NAME 150` for the walk. Up to about 5 mm a frame while the foot rolls is not visible.

## Learned the hard way
| Looks wrong | Why, and the fix |
|---|---|
| Face is blank or stern | Smile +.3 and `browA` -.3 as the resting face, not zero |
| m, b, p do not close | The seal must close exactly the gap the other shapes left (`gap` in `visemes.json`), worked out each frame |
| Black hole in the mouth | Do not let the sun's shadow cut through it. Light it softly, darker towards the back |
| Person starts inside a wall or bush | Look at frame 0 to 20 of every walk at full size before the long render |
| Fangs | The upper teeth sit too high; lower them about 1.5 mm while speaking |
| Hair turns into a tight cap when small | Half-transparent hairs all hit the same sub-pixel and never add up. Head hair is drawn whole or not at all, per hair (`thick`) |
| Hair and beard look like a helmet | The edges need to wander a few millimetres (`stray`) |
| Trousers look like tubes | Long folds down the leg, a break over the boot, none that ring the shin |
| Dotted line on cloth | A hard `step()` in the fold pattern. Use `smoothstep` |
| Neck of shirt and waistcoat | Cover it: `dress.scarf` |

## Big words behind the person
Render the person alone as a white shape: `node engine/tools/render.mjs "NAME&matte=1" out/matte "26-193"` (the story calls `h.silhouette()`), and use it as the top layer. `engine/tools/track.mjs` writes where the head is in every frame, so type can follow it. `projects/real-talk/film.py` does all of it with `moving_type.py` from the cines-engine skill (on `main`): words behind him, a line through CHRISTMAS, year drums over his finger, his name on a curve round his head, and the shot playing inside the title before one letter opens into it.
- Leave the top 40% of the frame free for this: people stand low.
- Type behind a person has a soft shadow and no outline. Captions in front keep the outline.

## Time
About 2 s a frame at full size on 4 cores, with the matte rendering alongside: the 13.5 s test took 12 minutes, so a 40 s Short is roughly 40 minutes, plus a few for type and sound.

## Credits
Speech listening and gesture planning: Beyond-Engine `src/speech` (MIT), its acoustic model CC BY 4.0. Body: Google GNM (Apache 2.0). Scans: Poly Haven (CC0). Name the acoustic model's licence wherever the project's credits are listed.
