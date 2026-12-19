# Style samples: the brief every style builder follows

We are making **style samples** so the director (the author of a film studio that animates everything in code) can choose a NEW animation style for her next films and YouTube videos. Every sample draws **the same moment** so the styles can be compared fairly, and each must prove the style can be produced **at film length, deterministically, on this machine** — not a one-off picture. Your sample sits on a board next to eight others: it has to be beautiful, unmistakably *its* style, and authored-looking (never "a filter over a vector drawing").

Root: `claude-film/style-study/` in the repo (a scratch folder while the samples were built; below: ROOT). Work ONLY in `ROOT/code/<your-slug>/` and `ROOT/out/<your-slug>/`. Never edit `ROOT/code/shared/` or another style's folder (copy a shared file into your folder if you need to change it).

## The moment: "First Lights" (6.0 s, 1920×1080, 24 fps)

Dusk on a city rooftop. A young woman (brown skin, short dark curly hair, gold hoop earring, mustard-yellow knitted scarf with a fringe, rust-red jacket, navy trousers, white sneakers) sits on a brick parapet in profile facing right, one knee up, a teal mug on the knee. Behind: a dusk sky (indigo → violet → rose → amber at the horizon), a first star, a two-layer skyline with a water tower, lit windows; to the right a neighbour's roof with a laundry line (a white sheet and a red shirt flapping), a chimney; a potted plant at the left end of the ledge. A breeze from the right moves her scarf tail, hair, the laundry and the plant.

Action (from `ROOT/code/shared/scene.js`, keep these timings so all samples line up):
- 0.0–0.85 rest, breathing; steam curls from the mug. Blink at 0.55.
- 0.85–1.35 she lifts the mug to her lips; 1.4–2.0 she blows (cheeks puff a touch); the steam bends away to the right.
- 1.95–2.45 the mug goes back down to the knee.
- 2.05–4.2 three birds cross the sky left → right; 2.35–2.95 she tilts her head up to watch, a small smile; holds; 4.2–5.1 back to rest. Blink at 4.62.
- Windows switch on, each with a tiny flicker, at 1.2, 2.4 and 3.6 s.

## The shared scene (use it — it is the film's "layout", your renderer is the "look")

- `ROOT/code/shared/lib.js` → `window.LIB`: seeded `rng`, `h2`, `vnoise`, `fbm`, `ease`, `step(t, n)` (hold n frames: on twos = 2), `smooth` (Catmull-Rom), `limb`, `jitter`, `resample`, `inside`, `paper()` texture, `cached()`.
- `ROOT/code/shared/scene.js` → `window.SCENE`: `SCENE.at(t)` returns every shape for time t as polygons in frame pixels: `sky` palette `SCENE.PAL`, `star`, `city.layers[0|1].blocks[].poly` (+ `antenna`), `wins[]` (`x,y,w,h,on 0..1,hero`), `tower`, `laundry` (`line`, `pole`, `chimney`, `chimneyCap`, `cloths[].poly` + `.grid`, `pins`), `ledge` (`top`, `cap`, `wall`, `bricks[]`), `plant` (`pot`, `rim`, `leaves[].poly/vein`), `woman.parts[]` (z-sorted; each has `id`, `mat` (palette key), and one of `poly` | `circle` | `line` | `lines`; `hair` has `blobs` (curls); `mug` has `rim`, `handle`, `centre`; `eye` has `centre`, `open`), `woman.pose` (`wBlow`, `wLook`, `puff`, `blink`, `smile`), `woman.head` (`C`, `r`, `rot`), `steam[]` (`pts`, `width`, `alpha`), `birds[]` (`x, y, s, wing`).
- `SCENE.CAMS.wide` and `SCENE.CAMS.cu` (close-up on her face at t = 2.95, the look-up); `SCENE.applyCam(g, cam)`.
- `ROOT/code/ref/index.html` is a plain-fill reference renderer of it; `ROOT/out/ref/*.png` are its stills. Read it to see how to walk the data.
- You may re-shape, simplify, add or exaggerate geometry where your style demands it (pixel art redraws at low resolution; a 3D style rebuilds the scene in 3D), but keep the **composition, character design, palette intent and action timing** recognisably the same moment.

## Page contract (2D styles)

`ROOT/code/<slug>/index.html` holding `<canvas id="c" width="1920" height="1080">`, loading `../shared/lib.js` and `../shared/scene.js`, defining `window.draw(mode, t)` where mode is `'wide'` (the 6 s shot) or `'cu'` (the close-up still; ignore t and use `SCENE.CAMS.cu.t`), and setting `window.READY = true` once everything (fonts, generated textures) is ready. Render with:

```sh
ROOT/tools/render_canvas.sh <slug> [still_t]   # still_wide.png (at still_t, default 2.9), still_cu.png, wide.mp4 (6 s), contact.jpg, timing.txt
node ROOT/tools/canvas_render.js ROOT/code/<slug>/index.html stills ROOT/out/<slug>/tests wide:1.5 wide:2.9 cu:0   # quick stills while iterating
```
Playwright + Chromium are preinstalled (`require('playwright')`); no GPU — Canvas 2D on the CPU is fast; WebGL only through SwiftShader (slow; avoid unless essential).

## 3D styles (Blender)

Blender 5.3 as a Python module: a venv with the `bpy` wheel from PyPI (`pip install bpy`). Mesa libs for EEVEE/Workbench are installed. Everything is a script (`ROOT/code/<slug>/build.py` builds the scene from nothing; the .blend is an output). No GPU: measure one final frame before rendering a sequence. **Only one Blender render may run at a time on this machine**: wrap every render command in `flock ROOT/.blender.lock <command>`. Render the 6 s shot (stepped styles render only the held frames and duplicate them in ffmpeg), the wide still and the close-up still; encode `out/<slug>/wide.mp4` (H.264, yuv420p, CRF 16, 24 fps, 1920×1080 — if a frame costs too long at 1080p, render 1280×720 and scale with lanczos, and say so), and make `contact.jpg` with `python3 ROOT/tools/contact_sheet.py out/<slug>/wide.mp4 out/<slug>/contact.jpg --n 12`. Write `timing.txt` (seconds per frame, and what one minute of film would cost to render on this machine).

## What the director likes and dislikes (from her own words in past productions)

- She wants it **cinematic** and **moving** — "I don't want this thing to be still pictures"; every frame alive (cloth, steam, light), not one moving part on a frozen picture.
- She **disliked halftone / comic-book illustrated restyles twice** ("It looks so bad"). No halftone dots, no Ben-Day, no comic ink-over-photo look.
- Of line boil on held drawings: **"it's flicking... Not smooth."** Texture and line may live, but must never strobe: lock textures to the objects they belong to, re-draw only drawings that move, and keep any boil gentle and slow (or none).
- She likes hand-made, authored craft; preferred illustrated posters to frame grabs; liked painterly "much better" than flat.
- Already done in this studio (do NOT drift toward these): thick-outline flat vector cartoon, flat pop/editorial vector, flat motion-graphics bands, cut-paper and silhouette/shadow puppets, ink-wash and gouache tableaux, lithograph, embroidery, photocopy zine collage, 2D cel from AI video, photoreal AI live action, halftone comic.

## Rules

- **Deterministic**: draw from `t` only; no `Math.random`, `Date`, `performance.now`. Seed everything (`LIB.rng(seed)`, `LIB.h2`). Rendering frame i twice must give the same pixels.
- **Timing is part of the style**: choose and state the frame rate of each element (characters on ones / twos / threes, camera & light on ones, held drawings) — use `LIB.step(t, n)` to quantise.
- **Performance**: cache static layers (`LIB.cached`, offscreen canvases); measure ms/frame. A style that cannot render a 5-minute film in a reasonable night on 3 workers must say so.
- **Look at your work** before you call it done: render stills, open them (Read the PNG), crop the face and the hands at full size, render the 6 s shot, open `contact.jpg`; check the motion reads (steps, no strobing, no popping), the faces read in the close-up, and the style reads at thumbnail size. Do at least two improvement rounds. Be your own harshest critic: would a professional in this medium believe it was made by someone who knows the craft?
- **No recreation** of a specific film, show, game or character; a genre and its techniques are fine. No text, logos or brand names in the picture.
- Research is welcome (WebSearch via ToolSearch "select:WebSearch", WebFetch; GitHub via `gh api -X GET search/repositories -f q=...`): study how practitioners make the medium, take techniques, never content. Never put any person's or project's name in a query. Do not install anything that needs sudo beyond what is here; `npm i` in your own folder is fine if truly needed (prefer zero dependencies).

## Deliver (your final message, plus files)

Files in `ROOT/out/<slug>/`: `still_wide.png`, `still_cu.png`, `wide.mp4`, `contact.jpg`, `timing.txt`. In `ROOT/code/<slug>/`: the source and a `LOOK.md` (≤ 400 words): the style's name; what makes it read (5–7 rules); frame rates; palette; how it's built (techniques); how a full film would be produced in it (what is reusable, what each new scene costs: e.g. "new character = 1 day of rig", render minutes per film minute); risks and what you would improve with more time.

Final message: 150–250 words: what you built, the techniques, render cost measured, your honest self-score 1–10 on (a) reads as the medium, (b) beauty, (c) motion quality, (d) production-readiness, and the single biggest weakness.
