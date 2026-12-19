# Stylised animation in code on a CPU-only box: research

## What I measured on this machine (Dec 2026, 4 cores, no GPU)
I installed Blender **5.3.1 as the `bpy` wheel from PyPI** into a scratch venv (download.blender.org is blocked here; PyPI is not). Test scene: Suzanne (subsurf 2), 6 cubes, sun light, 1920×1080. Steady-state times, not counting the first frame:
- **Workbench**: 1.3 s/frame. **Grease Pencil Line Art + Workbench**: 1.8 s. **Compositor Kuwahara (anisotropic, CPU device)** on top of Workbench: 2.6 s. **Freestyle** works headless on Workbench and on Cycles. It adds about 2.5 s on Cycles, but took 11–17 s on Workbench with the dense mesh, so its cost follows the edge count.
- **EEVEE runs headless.** Blender 5.3 tries Vulkan, falls back to Mesa GL, and also runs on **lavapipe Vulkan** with `VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json`. At 16 samples with soft shadows it takes 18 s/frame on GL and **13 s on lavapipe**. At **1 sample with shadows and raytracing off it takes about 1.0 s/frame**, which is enough for toon work.
- **Cycles CPU**, 16 spp + denoise: 13 s/frame even on this trivial scene.
- **three.js r187 in Playwright Chromium**: 24 toon objects + inverted-hull outlines + a 2048 shadow map take **150–165 ms/frame** on both SwiftShader and lavapipe. A full-screen post pass is expensive: HalftonePass adds about 1.5 s/frame, and a radius-5 Kuwahara adds 1.1 s on lavapipe or 1.6 s on SwiftShader.
- From the repo handbook, Canvas 2D films run at about 3.4 fps per worker at 1080p.
- Rule of thumb: a 5-min film is 7,200 frames, or 3,600 drawings on twos. At 1 s a frame that is 2 h. At 13 s it is 13–26 h.
- Probe scripts: `bt/test_npr.py`, `tj/bench.html`, `tj/bench.js` in the session scratchpad (not kept).

## Rules that apply to every style
- **Step the motion, not the camera.** Hold characters on twos or threes (`floor(t*12)/12`) and keep the camera, light and particles on ones. Spider-Verse was mostly on twos, mixing 1s, 2s and 3s ([fxguide](https://www.fxguide.com/?p=244678)). Guilty Gear Xrd animated from keys only, with no interpolation ([Motomura GDC PDF](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf)).
- **Seeded boil.** Re-seed hand jitter every 2–3 frames, never every frame ([PremiumBeat](https://www.premiumbeat.com/blog/how-to-create-line-boil-animations)).
- **Shower-door effect.** Texture fixed to the screen slides over moving objects; texture fixed to the object loses the flat look. Choose one per layer on purpose ([Bénard et al. STAR](https://diglib.eg.org/handle/10.1111/v30i8pp2367-2386)).
- **Stateful media** (charcoal erasure, sand, chalk) make frame *i* depend on frame *i−1*. Render each shot sequentially, or checkpoint the canvas at every shot start. That breaks the current random-access `renderAt(t)` with parallel workers.
- **Cache expensive marks** (watercolour blooms, hatching fields, dry-brush fills) per drawing, and transform them. Regenerating them each frame is slow, and it flickers.
- **No GPU-only paths.** Malt needs OpenGL 4.5 and a dedicated GPU ([bnpr/Malt](https://github.com/bnpr/Malt), MIT). Goo Engine forks are the same. Physically simulated watercolour, sand or felt fibres are out at 1080p×5 min. The faked versions below are in.

## The styles

**1. Papercraft diorama (multiplane, real cast shadows)**
- **Reads as:** card layers showing a white cut-edge core; a shadow that grows softer as the gap between layers grows; fibre grain; slightly rough edges; one key light; stepped motion with parallax between planes. 2D recipe: an offset white edge layer, plus a blurred duplicate under it as the shadow ([MakeUseOf](https://www.makeuseof.com/procreate-how-to-create-paper-cut-out-effect/), [Bokettori](https://bokettori.substack.com/p/paper-cut-effect-with-paper-tales)). Blender Studio's papercraft devlog notes the style "works from one camera angle" ([devlog](https://studio.blender.org/blog/devlog-papercraft-woods/)).
- **Make it with:** Canvas (the studio's existing kit), or Blender planes + Solidify 1–2 mm, a paper bump map and translucency for backlit layers, rendered in Cycles.
- **CPU:** Canvas easy; Blender Cycles medium-hard (13 s+/frame).
- **Pitfalls:** *already done twice in 2D* (Autopilot look A "White Heat", Long Distance look B "Grain and Gloss"). It only counts as new as true 3D with real shadows. The same drop shadow on every layer looks fake; vector-clean edges look cheap.

**2. Shadow puppet silhouette**
- **Reads as:** solid black profiles; separately cut limbs on wire hinges (Reiniger used black card plus thin lead, [BFI](https://www.bfi.org.uk/news-opinion/sight-sound-magazine/archives/lotte-reiniger-scissors-make-films-cut-out-animation-process-description-1936)); filigree cut-outs, because the silhouette carries all the detail; backlit glass multiplane ([Wikipedia](https://en.wikipedia.org/wiki/Lotte_Reiniger)); gradient skies. The *Three Brothers* sequence used sepia, a grainy paper texture over and behind the figures, and one continuous camera flow ([AWN](https://www.awn.com/animationworld/shadow-play-potters-tale-three-brothers)).
- **Make it with:** Canvas/SVG `Path2D` rigs with pivots; even-odd holes for lace; cached gradient skies; glow; paper grain.
- **CPU:** easy.
- **Pitfalls:** turning figures to 3/4 view (keep them in profile); joints with no overlap; detail inside the black; banding in gradients (add dither).

**3. Watercolour storybook**
- **Reads as:** wet-edge darkening, granulation, bleeding, hand tremor, paper distortion ([Montesdeoca et al., NPAR 2017](https://diglib.eg.org/handle/10.2312/npar2017a02)); transparent glazes; the paper's white used as highlight.
- **Make it with:** Tyler Hobbs' method: recursive Gaussian midpoint deformation of polygons, 30–100 near-transparent layers, colours interleaved, a texture mask per layer ([essay](https://tylerxhobbs.com/essays/2017/a-generative-approach-to-simulating-watercolor-paints)). **p5.brush** (MIT; `wash`, `fillBleed`, `fillTexture`, hatch, [repo](https://github.com/acamposuribe/p5.brush)). Edge darkening by running Sobel on the region alpha ([Lei & Chang](https://www.cs.nthu.edu.tw/~chunfa/pcm2004.pdf)). For 3D: three.js + Kuwahara + paper grain ([Susurrus, Codrops](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/)).
- **CPU:** medium. Bloom shapes must be baked once per drawing.
- **Pitfalls:** regenerating the blobs every frame (they crawl); muddy over-mixing; uniform alpha; Kuwahara over CG reading as a filter.

**4. Gouache / painterly 2.5D**
- **Reads as:** opaque colour masses; strokes that follow form; lighting designed per shot from colour keys. *Klaus* layered light and shadow onto 2D drawings for volume ([befores & afters](https://beforesandafters.com/2019/11/14/heres-what-made-the-2d-animation-in-klaus-look-3d/)). *Arcane* projected paint onto simple 3D and used shaky freehand lines ([80.lv](https://80.lv/articles/arcane-artists-show-how-they-combine-traditional-art-3d-for-backgrounds)).
- **Make it with:** paint textures in code, camera-project them onto low-poly sets, render in EEVEE, then the Blender compositor's anisotropic Kuwahara (verified on CPU, [manual](https://docs.blender.org/manual/en/dev/compositing/types/creative/kuwahara.html)). In three.js, use anisotropic Kuwahara ([Heckel](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders)) with a Sobel direction field so strokes follow shapes, run at ¾ resolution ([What the Rain Saw](https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/)).
- **CPU:** medium (1–3 s/frame).
- **Pitfalls:** a Kuwahara blanket reads as Photoshop's "oil paint" filter; strokes shimmer in motion; lighting left flat.

**5. Sumi-e ink wash**
- **Reads as:** one ink from pale wash to black; pressure-tapered strokes; dry brush, where ink lands only on the paper's raised fibres ([Curtis 1997](https://www.cs.princeton.edu/courses/archive/fall00/cs597b/papers/curtis97.pdf)); ink diffusing into the paper ([Iwate suibokuga paper](https://iwate-u.repo.nii.ac.jp/record/10208/files/jsas-v3n4p224-234.pdf)); large negative space; a red seal.
- **Make it with:** **perfect-freehand** (MIT, [repo](https://github.com/steveruizok/perfect-freehand)) for the stroke shape; a thresholded fibre-noise mask that grows toward the end of each stroke; a displaced low-alpha bleed halo; stroke-by-stroke reveals as the motion.
- **CPU:** easy.
- **Pitfalls:** uniform vector lines; Gaussian blur standing in for bleed; filling the frame; animating everything.

**6. Woodcut / linocut / engraving**
- **Reads as:** carved white-on-black marks. *Wolfwalkers* drew the white spaces and inverted them, and stripped the colour to black and red ([CGW](https://cgw.com/Publications/CGW/2021/Jan-Feb-March-2021/Between-Two-Worlds.aspx), [VFX Voice](https://vfxvoice.com/?p=13131410)). Lines follow form and swell with tone (tonal art maps + curvature directions, [Praun 2001](https://gfx.cs.princeton.edu/proj/hatching/hatching.pdf)). Two or three inks; uneven inking; slight misregistration; flat staging.
- **Make it with:** Canvas flow-field lines whose width is a function of tone; tapered gouge wedges; threshold + noise for ink texture. In 3D: **pencil-lines** (MIT, [repo](https://github.com/mayacoda/pencil-lines)) or Blender Freestyle.
- **CPU:** easy-medium.
- **Pitfalls:** hatching fixed to the screen or regenerated every frame (it crawls); greys instead of lines; edges too clean.

**7. Risograph / screenprint**
- **Reads as:** 2–4 spot or fluorescent inks multiplying into third colours; misregistration of about 1–3 px; stochastic grain; a different halftone angle per drum (15°, 75°, 0°, 45°) ([Shutterstock](https://www.shutterstock.com/blog/photoshop-tutorial-mimic-risograph-effect), [riso effect tool](https://madegooddesigns.com/tools/risograph-effect/)).
- **Make it with:** one greyscale offscreen layer per ink → blue-noise or error-diffusion dither → colourise → multiply with a per-layer drift. **p5.riso** ([repo](https://github.com/antiboredom/p5.riso); custom licence, so check before reuse; p5 1.x only).
- **CPU:** easy. A JS dither at 1080p should cost tens of ms per layer (estimate, not measured).
- **Pitfalls:** RGB gradients; too many inks; identical grain on every ink; dither re-seeded every frame (TV static), so hold it on twos.

**8. Charcoal / pencil "boiling line" (Kentridge)**
- **Reads as:** one sheet, erased and redrawn; erased states stay as a "smoky wake"; two frames per change ([SFMOMA](https://www.sfmoma.org/william-kentridge-transformation-with-animation/), [RA](https://royalacademy.org.uk/article/ra-magazine-william-kentridge)).
- **Make it with:** a canvas that is never cleared. Each change erases with low-alpha `destination-out` smudges, then draws the new state. Strokes are jittered multi-line marks with a grain mask (**rough.js**, MIT, [repo](https://github.com/rough-stuff/rough)). In Blender, the GP Noise modifier has a Steps mode ([manual](https://docs.blender.org/manual/de/dev/grease_pencil/modifiers/deform/noise.html)), but older reports said steps were ignored in render ([T67939](https://developer.blender.org/T67939)), so test it.
- **CPU:** easy, but renders sequentially.
- **Pitfalls:** boil on every frame; erasures that clean too well; a flat grey value range.

**9. Chalk pastel / chalkboard**
- **Reads as:** broken strokes that skip where the tooth dips (a "dry threshold"); grain anchored to the board; hard pastel shows the grain; erasing wears the tooth ([Corel Painter](https://product.corel.com/help/Painter/540111155/Corel-Painter-en/Corel-Painter-brushes-chalk-pastel-crayons.html), [brush docs](https://bakatako.com/docs/brushes)); a dust haze.
- **Make it with:** a stamp brush along the path, thresholded against a *fixed* board texture; the Kentridge-style persistent canvas for the erase history.
- **CPU:** easy.
- **Pitfalls:** clean, saturated strokes; texture that moves with the stroke; no erase history.

**10. Claymation**
- **Reads as:** on twos with constant interpolation; 0.2 mm / 0.2° boil even in holds; key light flicker ±1–2% and practicals ±10%; roughness 0.5–0.7, SSS 0.03–0.15, stretched-Voronoi thumbprint bump, ±10% value mottling, lumpy silhouettes; 50 mm at f/3–5 on a tabletop scale; warm key, cool fill at 1/10, rim, bokeh from practicals ([claymation skill look guide](https://github.com/angrypenguinpng/blender-claymation-skill), MIT). Another project uses SDF clay meshed by marching cubes; its draft is 960×540 at 6 spp, about 2.4 s a drawing *on a GPU* ([clayvoyant](https://github.com/xIBBAx/clayvoyant), MIT). For replacement animation: [Stop-motion-OBJ](https://github.com/neverhood311/Stop-motion-OBJ) (GPL).
- **CPU:** hard. Cycles took 13 s here on a trivial scene; real sets will likely be 30–60 s (my estimate, not measured). A 5-min film on twos would then be roughly 30–60 h. It is workable for a 1–2 min piece, or at 720p with an upscale.
- **Pitfalls:** smooth 24 fps tweening; plastic sheen; no DOF; perfect symmetry; holds with no boil.

**11. Felt / wool / cardboard**
- **Reads as:** fuzzy rim-lit silhouettes, stitches, matte surfaces; cardboard shows corrugated cut edges, tape and marker. 3D fuzz means shell texturing ([80.lv](https://80.lv/articles/classic-video-games-trick-for-rendering-grass-fur/)).
- **Make it with:** Canvas: a noisy fibre fringe on edges, a fine fill noise, dashed stitched seams. Blender: shells or hair curves.
- **CPU:** 2D medium; 3D hair in Cycles is hard.
- **Pitfalls:** fibres that boil (pin them to the object); a uniform fringe.

**12. Toon-shaded 3D with ink outlines, on twos**
- **Reads as:** a binary lit/unlit split with hand-shaped shadows; edited normals; inverted-hull outlines plus inner lines drawn into the texture ([ASW Academy](https://docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng)); characters on twos while the camera runs on ones.
- **Make it with:** three.js `MeshToonMaterial` with a nearest-filtered `gradientMap` and an inverted backface hull (MIT, [three.js](https://github.com/mrdoob/three.js)). Blender: EEVEE Shader-to-RGB → Constant ColorRamp. This is **EEVEE-only, not Cycles** ([manual](https://docs.blender.org/manual/en/5.1/render/eevee/limitations/nodes_support.html)). For lines, use Line Art.
- **CPU:** easy (measured 0.15 s/frame in three.js, about 1 s in EEVEE).
- **Pitfalls:** blotchy face shadows from default normals; lines of uniform width; floaty interpolation; stepping the camera; aliasing at 1 sample (render at 2× and downscale).

**13. Low-poly / isometric miniature (tilt-shift)**
- **Reads as:** a high angle; a sharp band with blur above and below; boosted saturation and contrast; hard shadows ([Wikipedia](https://en.wikipedia.com/wiki/Diorama_effect)); orthographic camera; facets.
- **Make it with:** three.js orthographic camera + flat toon materials + the tilt-shift or Bokeh examples; Blender Workbench or EEVEE + compositor Defocus.
- **CPU:** easy (blur at half resolution).
- **Pitfalls:** it reads as generic stock low-poly; blur keyed to screen height instead of depth; an eye-level camera.

**14. Pixel art (HD-2D or 16-bit)**
- **Reads as:** one pixel grid; a limited palette; integer nearest-neighbour scaling. HD-2D sets 2D sprites in 3D sets with tilt-shift DOF and dynamic camera ([Wikipedia](https://en.wikipedia.org/wiki/HD-2D)). Square Enix found that all-pixel scenes "felt fake" ([Unreal interview](https://www.unrealengine.com/spotlights/octopath-traveler-s-hd-2d-art-style-and-story-make-for-a-jrpg-dream-come-true)).
- **Make it with:** three.js `RenderPixelatedPass` (depth and normal edge highlights, [docs/source](https://syntax-scribe.github.io/sample-three.js/examples/jsm/postprocessing/RenderPixelatedPass)); render at 480×270 and scale ×4 nearest; ordered dither; snap the camera to the texel grid.
- **CPU:** easy.
- **Pitfalls:** mixels; rotated sprites; sub-pixel shimmer; H.264 chroma smearing pixel edges (upscale before encoding, use a low CRF).

**15. 1950s mid-century limited animation (UPA / Blair)**
- **Reads as:** flat colours and geometric characters; limited movement; modernist, Bauhaus and Saul Bass staging ([Fiveable](https://fiveable.me/history-of-animation/unit-4/rise-upa-modernist-animation-aesthetics/study-guide/OnBnVyCg12HPHXYT)); dry-brush texture and neighbouring shades of one hue ([Cartoon Research](https://cartoonresearch.com/index.php/thoughts-on-mary-blair/), [My Modern Met](https://mymodernmet.com/mary-blair-animator-disney/)).
- **Make it with:** Canvas/SVG paths; colour fills offset off-register from the line; cached dry-brush fills (p5.brush); holds, mouth and eye swaps, 2–3-drawing cycles on twos or threes; long pans across the backgrounds.
- **CPU:** easy.
- **Pitfalls:** drifting into corporate flat-vector; smooth tweens; gradients.

**16. 1930s rubber hose (as a genre)**
- **Reads as:** boneless arcing limbs, pie eyes, gloves, everything bouncing in time to the music ([Wikipedia](https://en.wikipedia.org/wiki/Rubber_hose_animation)); Cuphead was hand-inked *on ones* ([Inverse](https://www.inverse.com/article/36647-xbox-one-cuphead-animation)); B&W with dust and scratches ([Adobe](https://www.adobe.com/uk/creativecloud/animation/discover/rubber-hose-animation.html)).
- **Make it with:** Canvas Bézier tubes of constant width; squash and stretch; sine cycles locked to the BPM; post grain, ±1 px gate weave, ±3% flicker, scratches.
- **CPU:** easy.
- **Pitfalls:** vector-perfect ink; dead secondary motion; copying Mickey or Cuphead designs (IP).

**17. Comic-book mixed media**
- **Reads as:** dots and hatching in place of gradients; misregistration in place of DOF ([fxguide](https://www.fxguide.com/?p=244678)); a CMYK separator ([Foundry](https://foundry.com/insights/film-tv/across-the-spider-verse-nuke-mari-katana)); restraint on faces, because big dots "compete with the emotion" ([Nerdist](https://nerdist.com/article/into-the-spider-verse-animation-vfx-fixing-whats-broken/)); motion lines.
- **Make it with:** the toon base (12) + `HalftonePass` ([docs](https://threejs.org/docs/pages/HalftonePass.html)). It cost +1.5 s/frame full-screen, so apply it only through a shadow mask at half resolution, or draw Canvas pattern fills per region.
- **CPU:** medium.
- **Pitfalls:** dots of one size everywhere; moiré after encoding; using chromatic aberration as if it were misregistration.

**18. Sand animation / light table**
- **Reads as:** monochrome transmitted light (thicker sand is darker); grain at the edges; continuous metamorphosis with no cuts ([Wikipedia](https://en.wikipedia.org/wiki/Sand_animation)).
- **Make it with:** a Float32 height field at 480×270; brush kernels that push and remove sand; brightness = exp(−k·h) + full-res grain; morphs by smearing toward the target fields. Stateful, so render sequentially.
- **CPU:** medium.
- **Pitfalls:** crossfades instead of pushes; it reads as a noise filter.

**19. Stained glass / mosaic**
- **Reads as:** saturated translucent cells; lead came of even width; backlight; coloured light thrown on the floor; painted grisaille detail.
- **Make it with:** **d3-delaunay** Voronoi (ISC, [repo](https://github.com/d3/d3-delaunay)); a reference shader ([Godot, MIT](https://godotshaders.com/shader/procedural-stained-glass-shader/)). Animate the light and swap panels; never let the cells swim.
- **CPU:** easy.
- **Pitfalls:** swimming Voronoi reads as a filter; random cells instead of designed leading. It suits a sequence better than a whole film.

**20. Single continuous line (La Linea)**
- **Reads as:** one unbroken line making ground and character on a flat colour field; the character reacts to gaps in the line. It was drawn in white grease pencil on cels ([Wikipedia](https://en.wikipedia.org/wiki/La_Linea_(TV_series))).
- **Make it with:** **flubber** morphing (MIT, [repo](https://github.com/veltman/flubber)) or arc-length resampling; draw-on by dash offset; TSP continuous-line art ([TSP-Art](https://github.com/kalyaninagaraj/TSP-Art), MIT); perfect-freehand for width.
- **CPU:** easy.
- **Pitfalls:** point-order tangles during morphs; copying the Linea character (IP).

**21. Blueprint / technical explainer**
- **Reads as:** a Prussian-blue ground; white lines in a clear weight hierarchy; a grid; orthographic views; dimension lines and callouts; construction that draws itself on; exploded views.
- **Make it with:** SVG/Canvas; Blender Freestyle for exact hidden-line art from 3D (verified on CPU).
- **CPU:** easy.
- **Pitfalls:** hairlines that vanish in H.264 (use ≥2 px); it slides into "corporate explainer".

**Added — 22. 1-bit dither (Obra Dinn)**
- **Reads as:** two colours. Bayer dither for objects and blue noise for environments; the pattern is mapped to a sphere around the camera, so it does not crawl when the camera moves ([PlayStation Blog](https://blog.playstation.com/archive/2019/10/17/lucas-pope-on-return-of-the-obra-dinns-art-style), [Alan Zucconi](https://www.alanzucconi.com/?p=10365)).
- **Make it with:** a three.js threshold pass against a blue-noise texture (cheap); the original dither code is in [WernessDithering](https://github.com/akavel/WernessDithering) (no licence).
- **CPU:** easy.
- **Pitfalls:** screen-space crawl; H.264 destroying the pattern (render 960×540 → ×2 nearest, high bitrate).

**Added — 23. Ligne claire / Moebius**
- **Reads as:** uniform black contours, flat colours, shadows as shapes, sparse hatching.
- **Make it with:** Sobel on depth + normals, wobbled lines, hatched shadows ([Heckel](https://blog.maximeheckel.com/posts/moebius-style-post-processing)); [moebius-core](https://github.com/Checkpoint-Forge/moebius-core) (MIT, new and unproven).
- **CPU:** medium (one full-screen pass).
- **Pitfalls:** edges detected at different thicknesses at different depths.

Dropped as a full-film style: none. The physically simulated versions of watercolour, sand and felt are dropped. The faked versions above hold up.

## Ranked top 10 (striking × reliably executable here)
1. **Shadow puppet**: Canvas-cheap and iconic. Profile-only figures sharply cut the character-animation burden.
2. **Woodcut/linocut, 2 inks**: distinctive and authored-looking, built from cached line fields; very different from the studio's past looks.
3. **Risograph**: a striking palette from cheap per-layer dither; hides the CG; pairs with flat shapes.
4. **Kentridge charcoal**: the most hand-made feel per line of code. The one cost is sequential rendering.
5. **Toon 3D on twos (three.js)**: measured 0.15 s/frame; gives real camera moves and depth that 2D can't. Procedural character rigs are the risk.
6. **UPA mid-century limited animation**: limited animation is *the style*, so fewer drawings is correct.
7. **Sumi-e**: perfect-freehand + dry-brush masks; negative space makes frames cheap.
8. **Comic-book mixed media** on the toon base: very striking. Halftone must be masked to keep it cheap.
9. **Pixel art HD-2D**: renders at 1/16 of the pixels; dynamic light makes it modern.
10. **Claymation (Blender Cycles)**: the most "real" look, but 30–60 h for 5 min; best for a short.

Alternates: watercolour storybook (baking required), 1-bit dither, 3D papercraft.
