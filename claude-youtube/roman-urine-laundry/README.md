# Why Ancient Romans Washed Their Clothes in Human Urine

*Why Ancient Romans Washed Their Clothes in Human Urine*, by Obasi Peace. A narrative history video for YouTube, about 7:13 long, in the cinematic illustrated history style of her channel.

Rome's laundry workers, the fullones, trod other people's clothes clean in tubs of stale urine. A city supplied it through pots left in the streets and its public latrines. Then Emperor Vespasian taxed it, held the first coins under his son's nose and said, "Yet it comes from urine."

The video follows:
- a modern dry cleaner with a secret ingredient;
- Rome's clothing problem, and the fullones who solved it;
- inside a fullonica, where the laundry is trodden in tubs (the workshops survive at Pompeii);
- why it works: urea breaks down into ammonia, helped by alkalis and fuller's earth;
- Rome's strangest supply chain;
- Vespasian's tax on urine and Titus's objection;
- the coin moment and *Pecunia non olet*, down to the vespasiennes of Paris;
- how the clothes stopped smelling: rinsing, brushing, sulphur bleaching;
- one question for the viewer.

## Status

In pre-production on the branch `roman-urine-laundry`.

| Done | To do |
| --- | --- |
| Script locked (`design/script.md`), after a fact-check (`design/FACT_CHECK.md`) | Choose the voice and record the narration |
| Storyboard: Obasi Peace's own (`design/storyboard.pdf`) | Obasi Peace reads and approves the revised screenplay and shot list |
| Screenplay and shot list rewritten to follow it: 62 shots (`design/screenplay.txt`, `design/SEQUENCES.md`) | |
| Look set: cinematic illustrated history (`design/look.md`), from her art direction and reference pictures | Obasi Peace's verdict on the key frames (`keys/`) |
| Reference images approved (`refs/`, prompts in `prompts/refs/`): six characters with their sheets, eleven places, four props | |
| Proof shot, no video model: the treading room animated in code (`film/proof_treading_room.py`), 10 s, 0 credits; second version after her notes (a real camera's movement, the water redone where it is painted), approved by Obasi Peace on 5 December 2026 as the standard for every shot | |
| Key frames for the priority shots (`keys/`): 22 painted frames from `refs/`, with the pose pairs for in-betweening and the two match cuts, 46 of the 60 credits she allowed (5 December); the real photograph for 3.4 chosen, CC BY 3.0 | |
| Sound plan and pronunciations (`audio/README.md`) | Her yes on the hardest movements, generated and reused (`design/MOVEMENTS.md`): proposed, 100 credits at most |
| In-betweens in code (`film/tween.py`), tested on the pose pairs | Animation (pose to pose, with in-betweens), edit, score, mix |
| 360° shot of her panorama of the fullonica, no video model, 0 credits (`film/pano_360.py`, 42 s) | Her verdict on the 360° shot |
| A new format proposed from her direction (5 December): paper-cut people in the painted places, her 360° room, and visual-novel screens for the characters (`design/FORMAT.md`), with a 25 s test of Scene 5 on her take, 0 credits (`film/proof_format.py`) | Her verdict on the format and the answers to its questions (`design/FORMAT.md`) |
| An animation pipeline of open-source programs (6 December, her request): a custom MCP server, command line and JavaScript client driving Synfig (skeleton rigs), OpenToonz (expressions timed on an xsheet, vectorized drawings) and Blender (toy-theatre stages, Grease Pencil ink, Cycles) (`anim/`), with the first 10 s of Scene 5 made through it on her take, 0 credits (`film/pipeline_scene5.py`) | Her verdict on the pipeline test |
| Titles, thumbnail ideas, chapters and description drafted (`publish/`) | Thumbnails, captions, master |

What is still open is listed in `design/DECISIONS.md`.

## Watch

Nothing is rendered yet. The video will be built into `out/`, which is kept out of git, and sent to the author.

## How it is built

- **Script:** Obasi Peace's, locked on 3 December (`design/script.md`). Her draft (`design/script_original.md`) was checked against the ancient sources, and three fixes went into the final version:
  - Suetonius describes a tax on urine, not on "public conveniences";
  - the urine was collected by fullers' street pots and from latrines, not by a city-run system;
  - Suetonius says "money", not gold coins.
- **Picture:** Obasi Peace's storyboard (`design/storyboard.pdf`), planned shot by shot in `design/SEQUENCES.md`, in the look `design/look.md`. The order of work is hers:
  - reference sheets for the characters and places;
  - the key frames, priority shots first;
  - animation in code from those stills, with no video model: layers moving for depth, camera moves, environmental movement and painted key poses;
  - the edit.

  It has one real photograph: Pompeii's surviving treading tubs.
- **Sound:** narration as the clock, a cinematic score and the sound cues in her storyboard, mixed to −14 LUFS (`audio/README.md`).

## Layout

| Path | What it is |
| --- | --- |
| `design/brief.md` | The brief: what, for whom, length, deliverables |
| `design/DECISIONS.md` | What the author has settled, and what is still open |
| `design/script_original.md` | The author's draft, as submitted |
| `design/script.md` | The locked narration |
| `design/storyboard.pdf` | Obasi Peace's storyboard and visual production guide: the master for the picture |
| `design/screenplay.txt` | The screenplay: sluglines, action, sound cues and the narrator's lines, word for word from the script |
| `design/FACT_CHECK.md` | Every change with its reason, claims checked, claims to avoid, bonus facts, sources |
| `design/SEQUENCES.md` | Nine scenes, 62 shots in her numbering: the narration cue, time, picture and on-screen text, plus the threads and priority shots |
| `design/KEYFRAMES.md` | The key frames for the priority shots: one per pose, with references, what code animates, and the price |
| `design/FORMAT.md` | The proposed format (paper theatre, 360 rooms, visual novel): her direction, the treatment scene by scene, critiques, paper cut-out references and the Scene 5 test |
| `design/MOVEMENTS.md` | The hardest movements, to be generated as short clips from the key frames and reused: the shortlist and the price |
| `design/look.md` | The look: her art direction, her reference pictures, prompt blocks, motion, reference sheets, honesty notes |
| `refs/` | The 27 approved reference images (characters, character sheets, places, props) and the photograph for 3.4 with its licence, indexed with their job ids in `refs/README.md` |
| `keys/` | The 22 key frames, indexed with their job ids in `keys/README.md` |
| `prompts/refs/` | The prompt behind every reference image, with its model, settings, job ids and verdicts; `round1.json` and `round2.json` are the requests as sent |
| `prompts/keys/` | The prompt behind every key frame, with its references, job ids and verdicts; `batch1.json` and `batch2.json` are the requests as sent |
| `audio/README.md` | Voice direction, pronunciation, music, effects, mix targets |
| `audio/narration_elevenlabs.md` | The locked script marked up for ElevenLabs (v3/v4): tags, pauses, IPA, how to generate it scene by scene |
| `publish/` | Titles and thumbnail pairs, chapters, description |
| `tools/refs.py` | Writes the reference-design prompts and requests, one round at a time |
| `tools/keys.py` | Writes the key-frame prompts and requests, one batch at a time |
| `tools/plan.py` | Writes the screenplay and the shot list from one shot list, and checks the narration against the script |
| `film/motion.py` | The motion library, frame by frame from a painted still: depth layers with the hidden background filled in, a camera with parallax, motion blur and depth of field, a lens finish, and effects (the painted water carried along its course, rings, white water and spray, cloth, light shafts, steam and smoke, dust, drips) |
| `film/tween.py` | In-betweens between two key poses by optical flow |
| `film/depth/` | Depth maps of the plates, made by `tools/depth.py` |
| `film/pano_360.py` | The 360° shot: a camera turning a full circle in her panorama of the fullonica, with the water, light, smoke and cloth moving; renders `out/pano_fullonica_360.mp4` |
| `film/paper.py` | Paper theatre: characters cut out of their casting images, paper cards with a scissor-cut border, cast shadows, jointed puppets with brass pins, and the visual-novel pieces in papyrus and red paper |
| `film/proof_format.py` | The format test, Scene 5 on her take: renders `out/proof_format_scene5.mp4` |
| `film/rig_fuller.py` | The fuller cut into seamless paper parts on a Synfig skeleton (hips, torso, head, arm, jar, two legs), with his walk and sniff |
| `film/faces_fuller.py` | His five expressions (smile, blink, sniff, grimace, shrug), drawn over his painted head by warps, painted lids and inked creases, for OpenToonz to time |
| `film/pipeline_scene5.py` | The pipeline test, the first 10 s of Scene 5 on her take: the street as a toy theatre, the latrine close-up, the route on a papyrus map; renders `out/pipeline_scene5.mp4` |
| `anim/` | The animation MCP server and its tools (Synfig, OpenToonz, Blender), the command line, the Node client and the install steps (`anim/README.md`); registered for Claude Code in the repository's `.mcp.json` as `anim-studio` |
| `film/proof_treading_room.py` | The proof shot: renders `out/proof_treading_room.mp4` (`out/` is not kept in git) |
| `tools/upscale.py` | Upscales a still 4x with Real-ESRGAN, run here on the CPU (no credits) |
| `tools/depth.py` | Makes a depth map (1540x868) with Depth Anything V2 Small, run in the Higgsfield sandbox |
| `thumbs/` | Empty until the thumbnails are made |

## Credits

- **Script:** Obasi Peace.
- **Storyboard and art direction:** Obasi Peace.
- **Fact-check, screenplay, shot plan and packaging:** Claude.
- **Historical sources:** Suetonius (*Life of Vespasian* 16, 23), Cassius Dio (*Roman History* 65(66).14), Martial (*Epigrams* 6.93) and Pliny the Elder (*Natural History* 35). Modern sources are in `design/FACT_CHECK.md`.
- **Voices, music, sounds, fonts and images:** to be credited, with their licences, as they are made or chosen.
