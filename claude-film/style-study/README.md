# Style study: new looks for the next film

A study by Obasi Peace's studio, made with Claude, to find an animation style the studio has not used before. The same six-second moment is made in nine styles, each built for real (not mocked up), so the author can choose by watching rather than by reading descriptions. **Status: waiting for the author's pick.** Nothing here is a production yet; the chosen style becomes one.

## The moment

"First Lights": dusk on a city rooftop. A young woman in a rust jacket and mustard scarf sits on the parapet with a mug. She blows on it, the steam bends away, three windows across the street switch on one by one, birds cross, and she looks up at the lights. Six seconds at 24 fps, 1920×1080: one wide shot, plus a close-up still at 2.95 s. The layout, timings and poses are shared by every sample (`code/shared/scene.js`), so only the style changes. The brief every builder worked to is `design/STYLE_BRIEF.md`.

The moment was chosen to test what a film needs: a readable face and a small piece of acting, cloth and hair in wind, steam, light changing over time, a deep background, birds on a path, and held areas that must stay still.

## What the studio had already done

The new styles had to differ from these, gathered from both repositories' productions: flat outlined POV cartoon (*Beyond the Ordinary*); pop editorial (*Brain Dose*); flat motion graphics (*Renée*); cut paper and silhouette / shadow puppet (*One Too Many*, *Long Distance*, *The Forest on the Wall* and others); graphic realism through glass (*Autopilot*); zine photocopy; embroidery; painterly, illuminated-manuscript, ink-wash and gouache (*Crownfall*, the Roman video); lithograph night ink (the Paris looks); 2D cel from video models; photoreal AI films; Blender noir statues. Halftone comic was tried twice and rejected ("It looks so bad"), and line boil on held drawings was rejected as flicker ("it's flicking... Not smooth"). Those two judgements set two hard rules for every sample here: no halftone, and nothing that should be still may shimmer.

## How the samples were made

1. **Research**, in three strands, all in `research/`:
   - `code_techniques.md`: 23 styles and how each is made in code on this CPU-only machine, with render times measured here (Canvas 2D, three.js, Blender 5.3 EEVEE/Cycles/Workbench, Freestyle, Line Art), and the open-source tools and papers behind each.
   - `trends_and_ai_notes.md`: what is working on YouTube and in animated shorts in 2026, how studios made their looks (*Spider-Verse*, *Arcane*, *The Wild Robot*, *Wolfwalkers*, *Klaus*, Aardman), and how well each style holds together in today's video models (Kling 4.x, Seedance 2.5, MiniMax H3, Veo 3.1), with the consistency techniques that work.
   - The catalogue of past looks above.
2. **One shared scene.** A plain reference render (`code/ref/`) fixed the composition and timing first.
3. **Nine builds in parallel**, each by its own builder working only from the brief, so no style borrowed another's code.
4. **Checks before anything was sent.** For every sample: the wide still, the close-up and a 12-frame contact sheet were looked at; held regions were measured for flicker (`tools/flicker.py`, mean frame-to-frame change in the brick wall, where 0 means perfectly still); re-rendering a frame had to reproduce it exactly. Four samples were sent back once:
   - the **woodblock** read as a textured vector drawing;
   - the **watercolour** sky read as sponge texture and the figure as a flat fill;
   - the **rubber-hose** face drifted towards the period's minstrel-era design vocabulary (white eye-discs and a black bulb nose on very dark skin) and was redrawn on the era's "leading lady" model, and its film grain shimmered;
   - the **pastel** eye read as closed during the look-up and its steam was too faint.
5. **An independent review.** A separate reviewer judged the samples from the pictures alone and scored them (see "Choosing"). Then everything it found broken was fixed and re-rendered:
   - **Scarf tail.** In six styles the tail read as a third arm reaching back, with its fringe as fingers. In the shared scene it now hangs down her back from the wrap, short and flat with fine fringe. The pixel version ends on a striped knitted border; at 480 px, single-pixel fringe read as fingers.
   - **Stray coat flap.** The top of the near sleeve poked out over the scarf as a stray flap of coat in four close-ups. The scarf wrap now lies over the sleeve.
   - **Rubber-hose city.** The skyline squashed and bent on every beat, which reads as the flicker the author rejected. The city now holds still. The dance stays in the character, the scarf, the chimney and a gentler plant.
   - **Pixel-art look-up.** At 480 px her head barely moved. The look-up now tilts further.
   - **Woodblock face and paper.** Grain lines across her skin looked like scratches in the close-up, and long paper fibres locked to the frame looked like scratches the figure slid under. Skin now prints from a smooth block, and the fibres are short and faint.
   - **Claymation.** During the look-up her eye turned into a blank white ball. The iris now stays turned to camera. The birds no longer hang on visible lines, and the scarf tail no longer reads as an arm.

No paid generation was used. The Gemini image key had run out of prepaid credit, so there are no AI-made style frames; every sample is made in code.

## The nine styles

Render cost is for this 4-core machine, in render minutes per minute of film on one worker, including writing the frames. Flicker is the mean change in the still brick wall, on a 0–255 scale.

| # | Style | Made with | Render cost | Flicker | Builder's scores (medium / beauty / motion / ready) |
| --- | --- | --- | --- | --- | --- |
| 1 | HD Pixel Art | Canvas 2D, 480×270 indexed buffer ×4, light pass on top | 3.5–7 min | 0.00 | 8 / 7 / 7 / 8 |
| 2 | Sand on a Light Table | Canvas 2D, sand-density field developed as light through grains | 8–14 min | 0.00 | 8 / 7.5 / 7 / 8 |
| 3 | Paint on Glass | Canvas 2D, strokes carrying colour and thickness, lit from behind | ~12 min | 0.00 | 7 / 7.5 / 7 / 7 |
| 4 | 1930s Rubber-Hose | Canvas 2D, ink-and-cel library, beat engine, silver-print pass | ~8 min | 0.70 (fine grain, by design) | 8 / 7 / 7 / 7 |
| 5 | Watercolour Storybook | Canvas 2D, Beer–Lambert glazes on paper | ~14 min | 0.00 | 8 / 8 / 7 / 7 |
| 6 | Woodblock Print in Motion | Canvas 2D, key block plus eight colour blocks printed per frame | ~9 min | 0.00 | 8 / 8 / 7 / 8 |
| 7 | Soft Pastel on Dark Paper | Canvas 2D, stamped strokes thresholded against paper tooth | ~9 min | 0.00 | 7 / 8 / 7 / 7 |
| 8 | Cel-Shaded 3D | Blender 5.3, EEVEE toon shading, inverted-hull ink, painted cards | ~1.9 h | 0.50 (slow camera push, not flicker) | 8 / 7 / 6 / 7 |
| 9 | Stop-Motion Claymation | Blender 5.3, Cycles on CPU, 720p upscaled | ~7.3 h (≈29 h at native 1080p) | 0.01 | 7 / 7 / 6 / 6 |

Each style's own notes, rules, frame rates, palette and risks are in `code/<style>/LOOK.md`.

### 1. HD Pixel Art
A modern pixel-art cutscene: one 480×270 pixel grid, a 48-colour palette with violet shadows and amber light, hand-style sprite timing on twos, and smooth bloom and window glow laid over crisp pixels (the "HD-2D" idea: pixel sprites, cinematic light). **Strength:** the cheapest to render by far, very stable, and a strong identity. **Risk:** in the wide shot her face is about 15 pixels tall, so expression rests on head pose (the look-up tilts further than in the other styles for this reason) and a film would lean on close-ups. The close-up keeps the same 4-pixel pixel on screen as the wide, with more pixels on her face, as pixel-art cutscenes do; body and cloth are drawn from shapes and can go lumpy in new poses without hand-pixelled hero drawings. **AI route:** weak. Video models break the pixel grid (one test changed 27% of a 64×64 grid in a second); keep it in code.

### 2. Sand on a Light Table
Backlit sand on glass, the medium of live sand animation: thick sand is dark umber, thin sand glows amber, and the windows and star are fingertip holes. Everything is drawn as sand thickness, never colour. **Strength:** unlike anything the studio has made, warm and hand-made, and scene-to-scene transitions can be the sand itself sweeping from one picture into the next. **Risk:** one warm colour family for a whole film; mid-tones can get busy in big flat areas. **AI route:** possible but unproven; code is safer.

### 3. Paint on Glass
Slow-drying oil pushed around on a lit glass plate (the tradition of paint-on-glass shorts): every stroke follows the form, thin paint glows and thick paint goes deep, and it moves on ones so the paint flows. **Strength:** the most painterly and emotional; light comes through the picture. **Risk:** close up it can read as fine digital painting rather than paint on glass; the brick wall smears into a dark band (fixable). Camera moves need larger painted plates. **AI route:** good. Painterly styles tolerate model drift, and soft looks hide inconsistency.

### 4. 1930s Rubber-Hose
A black-and-white early cartoon: tube limbs, a character who moves to a 120 bpm beat (curls jiggle, the scarf ripples, the chimney puffs, blinds snap up like eyelids, the plant rocks), smears on fast moves, a pencil-rubbed background behind cels, fine silver-print grain and an iris-out. She is drawn on the era's "leading lady" model. **Strength:** instantly recognisable, full of personality, and it suits comedy and music. **Risk:** the period carries racist caricature conventions, so every character design needs the care this one got; the period's city that dances on every beat was turned off here (`CITY_DANCE` in `rh.js`), because on twos it read as jitter; it is still an outlined cartoon, close to the studio's earlier work; it wants a period score. **AI route:** medium-low; models drift towards modern cartoon styles.

### 5. Watercolour Storybook
Transparent glazes on cold-press paper: a smooth wet-in-wet sky, wet edges, a sepia pencil line slightly off the washes, and bare paper kept for every light. Windows switch on as a warm glaze spreading outward. **Strength:** gentle, warm, and readable to every audience; it suits stories for children and families and quiet drama. **Risk:** shapes are still built from polygons with straight edges (hand-drawn silhouettes would lift it); the slowest of the 2D samples to render. **AI route:** good. Make the stills first (style frames), then animate each with image-to-video in short clips.

### 6. Woodblock Print in Motion
Every frame is printed: a carved key block on every shape, eight flat inks, visible wood grain, colour blocks slightly out of register, white-line carving in the hair and the brick mortar, and a sky that fades from one ink to the next, on cream paper. Windows light as a vermilion block, then ochre. **Strength:** distinctive and authored; strong graphic composition; cheap to render. **Risk:** every frame is the same impression (a slow drift in inking per shot would add life); the computer-made wood grain can look decorative in the sky; skin needs its own smooth block, or grain lines on a face read as scratches. **AI route:** medium-low; the models soften carved line work.

### 7. Soft Pastel on Dark Paper
Chalk pastel on dark paper: the paper is the darkest value, strokes catch its tooth and follow the form, the sky is finger-blended, and warm and cool edge strokes light the figure. Her eye turns up to the lights. **Strength:** rich colour on dark ground, made for dusk and night; visibly hand-made without boil. **Risk:** limbs that bend are redrawn as they move, so their grain changes slightly mid-move (a mesh-warp would fix it). **AI route:** good. Handmade chalk and crayon looks are among the most forgiving in current models.

### 8. Cel-Shaded 3D
A real 3D scene in Blender shaded to look hand-drawn, in the line of *Guilty Gear Xrd* and *Spider-Verse*: two or three hard tones with tinted shadows, a warm rim light from the horizon, ink outlines from an inverted hull, a drawn face that swaps between key drawings, and painted background cards. She moves on twos while the camera pushes in slowly on ones. **Strength:** the only sample with a real camera: pushes, dollies and new angles come almost free once a set exists, and it is the most "finished series" looking of the nine. **Risk:** each new viewing angle of a character needs its own face drawings and normal edits; it is the closest of the nine to the studio's earlier anime-cel work, and it costs about 1.9 hours of render per film minute here (a GPU would cut that sharply). **AI route:** good. Anime and cel looks are the strongest stylised mode in Kling; a 3D-rendered character sheet makes an excellent reference.

### 9. Stop-Motion Claymation
A plasticine puppet on a tabletop set, rendered in Blender Cycles: rolled-coil hair, fingerprints and thumb dents, a brush-painted backdrop with a card skyline and tracing-paper windows, cotton-wool steam, a shallow tabletop focus, and every held frame a slightly different physical pose. **Strength:** the most tactile and "real" of the nine, and the style with the most momentum in 2026 (clay shorts are among the fastest-growing animated formats). **Risk:** render cost: about 7 hours per film minute at 720p (upscaled), 29 hours at native 1080p, so a CPU-only machine suits a 1–2 minute piece, not a long film; in the wide shot the clay reads a little clean; hands are simple; the scarf fringe is only about 20 px tall in the wide, and while she blows it can look like a small claw (shorter or fewer threads would fix it). The first render's scarf tail read as a third arm and its eye went blank white in the look-up; both were fixed after the review. **AI route:** the strongest of all nine. Claymation is the style video models hold best (Kling 4.x in particular), so a hybrid works: sculpt and render the character sheet and key stills here, then animate shots with image-to-video, each clip starting on the previous one's last frame.

## Also considered, not sampled

From the research, these could also be made here and are new to the studio, but were left out of this round: mid-century UPA limited animation (flat geometric, Mary Blair colour), risograph two- and three-ink print, Kentridge charcoal (erase and redraw on one sheet), stained glass, sumi-e (close to *Crownfall*'s ink-wash), 1-bit dithered (*Return of the Obra Dinn*), ligne claire, blueprint explainer, one continuous line, needle-felt, PS1 low-poly, and papercraft diorama (done twice in 2D already; only new as true 3D with real shadows). Halftone comic was ruled out by the author's earlier verdict.

## Choosing

An independent reviewer judged the first versions of the samples from the pictures alone: boards, stills, contact sheets and single frames, with no descriptions. It scored each sample out of 10 for how well it reads as its medium, beauty, motion, the face, and freshness against the studio's past films. It also listed what was broken, and those faults were then fixed (see "How the samples were made"). The scores below are for the versions before the fixes, so the claymation face, the rubber-hose motion and the woodblock face would now score higher.

| Style | Medium | Beauty | Motion | Face | Freshness | Reviewer's verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Stop-Motion Claymation | 7 | 9 | 7 | 4 | 9 | First pick: the freshest and the most film-like, and every fault can be fixed |
| Sand on a Light Table | 9 | 9 | 7 | 7 | 7 | Second: unique and beautiful, with sand transitions built in |
| Woodblock Print in Motion | 7 | 8 | 7 | 5 | 7 | Third: a distinct printmaking identity |
| HD Pixel Art | 9 | 7 | 6 | 6 | 7 | |
| Watercolour Storybook | 8 | 8 | 7 | 7 | 4 | Close to the painterly and outlined films |
| Soft Pastel on Dark Paper | 6 | 8 | 7 | 7 | 5 | The medium is only half there; it drifts towards gouache |
| Cel-Shaded 3D | 5 | 8 | 9 | 9 | 4 | Safe fallback: the best acting, but it reads as 2D |
| 1930s Rubber-Hose | 8 | 6 | 4 | 7 | 3 | Don't offer as it was: the city jumped on every beat, and it is still an outlined cartoon |
| Paint on Glass | 5 | 7 | 7 | 7 | 3 | Don't offer: it reads as digital painting and would repeat the gouache films |

The brief asked for a look the studio has never used, so freshness counts most. The recommendation matches the reviewer's top three:

1. **Stop-Motion Claymation: the freshest and the most cinematic.** It suits a short of one to three minutes made entirely here: rendering takes about 7 hours per film minute on this machine, so a 3-minute film takes about a day. A longer film would be made as a hybrid. The puppet, the set and key stills are rendered here, then the shots are animated with image-to-video, each clip starting on the last frame of the one before. That route costs video-model credits, which would be quoted before any are spent.
2. **Woodblock Print in Motion: the best choice made entirely in code.** It has a printmaking identity no past film has, it renders in about 9 minutes per film minute, and every frame can be reproduced exactly. It suits a film of any length with no AI and no credits.
3. **Sand on a Light Table: the most beautiful light.** Scene changes come free, because one picture can sweep into the next as sand. It suits a poetic or wordless film. A film would need bigger faces and a tint that changes from scene to scene, because it has one warm colour family and sits closest to the silhouette films.

Of the rest, HD Pixel Art is the cheapest and steadiest, but its faces need close-ups. Cel-Shaded 3D has the best acting and a real camera, but it reads as a 2D outlined cartoon. Watercolour and pastel are lovely, but they sit close to the painterly films. Rubber-hose and paint on glass are not recommended.

## Rebuild

Renders are not committed (`out/` is ignored); everything here rebuilds them.

- 2D samples (Chromium and Playwright, as in the studio's other Canvas films): `tools/render_canvas.sh <style>` writes `out/<style>/still_wide.png`, `still_cu.png`, `wide.mp4`, `contact.jpg` and `timing.txt`. Each page keeps the studio's contract: `<canvas id="c" width=1920 height=1080>`, `window.draw(mode, t)` with mode `wide` or `cu`, and `window.READY`.
- Blender samples (Blender 5.3 as the `bpy` wheel from PyPI; EEVEE runs headless on Mesa, faster with lavapipe Vulkan): `code/toon3d/render.sh` runs paint, build, render and post; `node code/clay/dump_scene.js > code/clay/scene_data.json` writes the scene data the claymation build reads (not committed: it is regenerated from `code/shared/`), then `code/clay/render_seq.sh` and `code/clay/assemble.sh` render and assemble it, and `grade_still.sh` grades the stills. Set `BPY_PYTHON` to a Python with the `bpy` wheel if it is not in `../venv-bpy`. Both Blender samples read the shared scene through their `dump_scene.js`.
- `tools/flicker.py out/<style>/wide.mp4` measures the held region; `tools/card.py <style>` makes the per-style card; `tools/make_board.py out/board/BOARD_styles.jpg <styles…>` makes the board.

## Layout

| Path | What it is |
| --- | --- |
| `code/shared/` | `scene.js`, the shared moment (layout, timings, poses, palette), and `lib.js`, seeded noise and drawing helpers. No `Math.random` and no clocks: every frame is a function of time. |
| `code/ref/` | The plain reference render that fixed the composition. |
| `code/<style>/` | Each sample's source and `LOOK.md`. |
| `design/STYLE_BRIEF.md` | The brief all nine builders worked to. |
| `design/DECISIONS.md` | What has been settled. |
| `research/` | The research notes, with sources. |
| `tools/` | Render, check, card and board scripts. |

## Credits

By Obasi Peace. Samples and research made with Claude. Outside techniques and papers are credited where they are used, in `research/` and each `LOOK.md`; no outside code is vendored.
