# Research notes: animation styles x AI consistency (2026-12-19)
- WebFetch blocked (ENOTFOUND) for thumbnailpeak.com, clipspeed.ai, dev.to, anijam.ai -> rely on WebSearch summaries; skip Agent Reach (network).
- Repo context: prior work = POV cartoon explainers (teal hoodie hero), silhouette (380 mentions), cel-shade, anime.
## A) trends
- Handmade textures (paper/clay) favoured vs glossy AI look (hatchstudios 2026 trends)
- Paper diorama + pastel 2D "most forgiving" in AI; uneven paper edge reads as craft (clipspeed 2026)
- Clay fables breakout Oct 2026: clay strawberry house 2.9M views, 1388x outlier (thumbnailpeak Oct 2026)
- Stick-figure explainers fastest growing faceless format 2026 (anijam Dec 2026)
## B) AI consistency
- Still-first workflow: lock character still per shot, 1 action + 1 camera move per 5-8s (dev.to turbogen, 2026)
- Kling 4.0 named elements up to 7 @Element1.. ; two-character interaction still blurs identity mid-2026 (Higgsfield per review)
- OpusClip "17 viral AI video styles 2026": claymation top entry ("top-three converter for new AI users"), Ghibli-style, talking objects, collectible figurine POV, anime hybrids, lo-fi loops, miniature diorama.
- Seedance 2.5: up to 30 image refs (some say 50 tags incl video/audio); jacket drifted studded leather -> bomber across shots; Kapwing: 2.0 sometimes better stylized, 2.5 safer when subject must survive style change; mixing style words -> drift; two style refs w/ different colour temp fight; refuses realistic human face refs.
- Kling 4.5: up to 45s one take w/ sound; style in FIRST line e.g. "2D hand-drawn TV anime, clean ink line art, flat cel shading" else glossy movie lighting; Higgsfield guide "flat color fills, no gradients, no 3D, hatching for shadows, paper grain"; timed beats per shot = real cuts.
- Drift to photorealism fix: explicit negative block + fixed style anchor + dual-style frame test (invideo FAQ). "anime"/"cartoon" pulls flat 2D.
- Watercolour storybook: MJ (--sref) -> Kling i2v ~10s, max 2 characters/scene, subtle motion prompts (medium creator post).
- Rubber hose: Pexote Jack: Ohio! built MJ + ComfyUI + Veo, with a 3D model turned back into clean 2D (thedaringcreatives).
- Pixel art: Seedance 2.5 test 27% of 64x64 grid changed in 1s; fixes: small palette, locked camera, 3-5s, still as base, single upscaler; nearest-neighbour downscale post. (domer.io, ciyo.ai)
- vidIQ search tools cost 5 credits/call & need user yes -> not used (subagent can't get approval).
- Veo 3.1: up to 3 ref images (character/object/scene/style) "ingredients"; first+last frame interpolation; cannot combine first frame + refs in one request (Scenario help); Veo 3.1 Fast no style refs; Lite no refs. 8s clips (refs need duration 8 per vidIQ tool schema).
- MiniMax H3 (Hailuo 3.0) launched 2026-07-31: 15s, native stereo audio, up to 2K; up to 9 img + 3 video + 3 audio refs; origami boat geometry collapsed in motion (review). weights on HF reportedly.
- Nano Banana Pro > Nano Banana 2 for character sheet fidelity; up to 14 refs claim; new sheet when costume/prop changes.
- Stop-motion cadence: do it in post (hold each frame x2 on 24fps timeline), add 1-2px boil/displacement + paper grain, supersample first; video models render too smooth. FLUX 3.1 Video prompt phrases "stop motion on twos", "subtle stop-motion stutter at 12fps".
- Wan 2.2 LoRA: strength 0.6-0.8; use low-noise expert LoRA; HappyWan 1.0 weights not official per ecosystem page -> beware fakes.
- Higgsfield: Soul 2.0 refs -> Cinema Studio 4.0; Soul ID tuned photoreal; Soul Cartoon used for Kok Boru (SIGGRAPH 2026, 15 min, 12 people 2 weeks; hand-drawn designs + painted textures condition AI) ; Higgsfield has "paper-collage" app.
## C) making-of
- Spider-Verse: mostly on twos; Miles on twos vs veterans on ones (character trait via frame rate); "fluid scale"; sequel built pipeline layer to reconcile stepped anim w/ sim (SIGGRAPH/ACM 2023); dedicated inking team (beforesandafters 2023)
- Arcane/Fortiche: hand-painted textures painted onto 3D models instead of physical shaders; 2D matte paintings projected onto simple geo (redsharknews)
- Wild Robot: "draw the bush in 3D" (Doodle tool, strokes/splatters) not realistic+filter ("would look like an Instagram filter" - Budsberg); Photoshop layers of painterly touches; Tyrus Wong Bambi washes; lineage Bad Guys / Puss in Boots Last Wish (beforesandafters 2025-01-10)
- Aardman Vengeance Most Fowl (2024): hand-sculpted plasticine replacement mouths; 3D-printed molds; silicone Gromit for wides; Dragonframe (beforesandafters 2025-01-17, ASC)
- Wolfwalkers: linocut/woodblock looks; linework printed pale magenta; animators as "comic book inkers"; backgrounds markers/charcoal/pencil + watercolour paper
- Klaus: 2D normal-map-like volumetric lighting tracked across drawn lines (SPA)
## A) channel scale
- Kurzgesagt 25.8M subs (AIR Dec 2026), TED-Ed 23.0M; Alan Becker ~32-34.6M; stickman: Mack & Axen created spring 2026 >60K in months; Ink Explainer top ~19M views early-human daily life; same topic 429K vs 19M -> execution
- YouTube inauthentic content (renamed 2025-07-15): risk is sameness (same painted style, hook, voice, arc), not AI per se; non-realistic animation doesn't need AI disclosure.
- AI still-image channels monetized 31.9% (52/163) vs photo docs 50% (vendor sample)
## B) more
- Claymation music-video workflow (note.com EMCIFY): lock "clay material texture" + fixed preserve phrase in every prompt; split tools by job (Kling + Seedance)
- Kling Elements: 2-4 ref images (front + angles) or 3-8s clean clip; Kling 4.0 accepts 3-view sheets; up to 7 elements @Element1
- Seedance: @Image1 persistent tag + fixed "Character Block" pasted verbatim (synonyms tokenize differently); 2.5 best with 1-8 subjects
- Needle felt: macro, shallow DOF bokeh, fibres catching light, slow stop-motion head tilt, slow camera drift; negatives "no text, no morphing faces, no extra fingers, no camera shake, no style change"
- 2D failures: clean lines+flat colour = nowhere to hide flicker -> lines crawl, frame boils (Seedance 2.0 guide atlascloud); hand/limb melt -> simple hand poses, hide gestures in cuts; intentional boil change every few frames not every frame
- Blur absorbs AI inconsistencies (flick.art) -> soft-focus looks tolerate motion
- Kling = best default for stylized/clay/anime; Seedance 2.5 for ref-heavy long consistency; Veo weakest stylized (blog consensus)
- Midjourney video V1 (2025-06-18) i2v only; sref --sv; MJ v8.x + sref + fixed seed -> Seedance 2.5 pipeline (Aug 2026 third party)
- Sumi-e: end every prompt line with same style phrase else drift to generic; slow minimal motion 5s; name a light source so paper texture doesn't flatten grey; character lineup card for stroke/ink tone (revid, essoaishow MiniMax H3)
- Woodcut: relief-print linework, strict 2-colour palette, shading by carved line density not gradients; locked camera + "no new details" (flick.art)
- Reiniger silhouette vs Gilliam collage (wiki cutout animation)
- UPA: @my_style first frame "1950s UPA cartoon-modern, flat geometric shapes, coral mustard turquoise"; snappy pose-to-pose, no motion blur, flat shapes slide/rotate (seedance25.cc / i2v.ai / morphic)
- Higgsfield sega_cut "8 styles not slop": image prompt w/ style block (GPT Image 2.6) + animation prompt w/ locked camera; negatives "camera shake, camera move, zoom, frozen pose, barely moving character, slow motion, photoreal look, extra hands, extra arms, duplicated limbs, text, logos"
- Vox-style collage: aged paper grain, fold lines, halftone; Kapwing: each element = rigid paper piece with visible cut thickness; minimal motion; Calliope: white keyline + offset red stroke, one red accent/scene; don't halftone real faces
- Fern: 4M subs in ~2 yrs, Blender 3D docs (sigmastory Apr 2026); low-poly story channels exist (Low Poly Shorts, polystories) small
## Primary: MiniMax-AI/minimax-h3 repo skills (last commit 2026-10-28) read from a local clone (not kept)
- papercraft-stop-motion-explainer: Style DNA (layered cardboard w/ visible thickness, fibres folds seams, brads/pull-tabs/sliders/rotating discs, physical drop shadows, 4-7 depth planes, macro miniature photography, 2.5D parallax); motion = small stepped moves, tiny pauses, slight rebounds, hinged gestures; 5s i2v: slow push-in/pan/parallax; avoid smooth CG, plastic, 360 orbit, liquid morph; transitions page flip, pop-up unfold, pull-tab, circular paper mask; negatives list (smooth plastic 3D, glossy CG, flat vector, oil paint strokes, realistic skin pores, overly smooth edges, high-speed orbit, melting)
- paper-collage-explainer: "flat bold color field, black-and-white halftone photographic cut-outs, selective colored cardstock accents, warm cream keylines, soft paper shadows, fine uncoated-paper grain, clean refined hand-torn edges"; motion = assemble piece by piece: appear -> slide/pop -> light bounce -> press flat -> pause -> lock; still = final frame; no camera move/zoom/morph/new objects/text. paper not over-aged/brown.
- handdrawn-live: crayon/chalk/pastel rough glowing line, slight jitter, frame-by-frame redraw feel, contact w/ real hands 0-3s, one entity morphing, handheld camera half-beat late; 15s 16:9; no 3DCG, plush, uniform vector lines, smooth neon.
- 3d-animation-short: Pixar-inspired C4D+Octane default; character cards 16:9 labelled with do-not-change traits; scene cards w/o characters; 6-col shot table with "Reference Anchors (spatial + identity)" & continuity handoff; drift ladder: quote anchors -> shorten <=6s -> switch model (Seedance 2.0) -> ask
- h3-prompt-writing: modes T2VA/I2VA/FL2VA/L2VA/Ref2VA; fields integrated_multimodal_description, overall_soundscape, non_diegetic_music; labels <Picture 1>; 4-15s; concrete not "cinematic".
- Kling 4.0 announced 2026-09-28, Oct 2026: 30s, Omni Reference up to 15 elements, keyframes up to 10 control points (technode 2026-10-16, kling.ai blog). Kling 4.5 Preview: 3-45s, text/first/last frame (vidIQ schema: no ingredients).
- Seedance 2.5: announced 2026-06-23 (one source) / stable Jul 2026; native 30s single pass; up to 50 ref inputs (30 images); Runway API 1080p from Aug 15.
- Runway Gen-4.5 Dec 2025, ~10s, refs; no new own model since.
- Sora: app shut 2026-04-26, API discontinued 2026-09-24 -> not relevant.
- Biggest AI shorts: "toon stories" top Short ~700M views; PS1-style/3D AI shorts vendor claims ~95B views across styles; flat cartoon Claude-made channel 224K subs, 12M/7.5M shorts; Wemaxa "Clay Town Sticks" AI clay series.
- Wolfwalkers staging: "storybook or comic book" -> abandon traditional staging for unusual compositions, mix tight 2-shots with unusual wides (beforesandafters 2020-12-16)
- TMNT Mutant Mayhem: "draw like you're 15", 2D line layer on CG, animated on 2s (kidscreen, beforesandafters 2023-09-07). Memoir of a Snail (2024): no CGI in front of camera, fingerprints/rubs kept (rogerebert).
- Higgsfield Soul 2.0 realistic; recommends Nano Banana Pro for stylized; Soul ID needs 20 photos. Nano Banana 2 = Gemini 3.1 Flash Image (2026-02-26); Pro = Gemini 3 Pro Image (Nov 2025).
- PS1 low-poly AI shorts: creators pulling millions; low-fi constraints read intentional (jamescannella); captions yellow w/ black outline.
- Ghibli AI backlash Mar-Apr 2025 -> saturated/"cringe" quickly; avoid named-studio styles.
- Memory (feedback_continue_from_end_frame): user wants each part to start on prior last frame; HappyWan start_image cannot combine with image refs. Similar trade-off Veo 3.1 (first frame XOR refs), vidIQ ingredients not with start/end frames.
## Ranking drafted in final report.
