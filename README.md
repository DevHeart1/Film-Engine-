# Film Engine

Films, trailers and videos made with Claude, by Obasi Peace. Every production lives in its own folder inside one of six studios, with its own README, its design decisions, its tools and its sound, and is made on its own branch.

| Studio | Folder | What it makes |
| --- | --- | --- |
| **Claude Film** | `claude-film/` | Short films animated entirely in code (HTML canvas, a JS film engine, frame capture), with voiced narration, a score and a full sound mix: *One Too Many*, *Autopilot*. |
| **Claude Game** | `claude-game/` | Trailers, openings, credits, skies and in-engine films for games made with Claude: the Crownfall intro, prologue, arena skies and credits, and the House Ealdholt opening shot inside the game's own village. |
| **Claude YouTube** | `claude-youtube/` | Videos made for YouTube in the Claude Film way: long-form cuts, Shorts and vertical reframes, chapters, captions, thumbnails. |
| **Motion Graphics** | `motion-graphics/` | Product launches, ads and explainers: graphics layers (supers, captions, data cards, end cards) designed in code and composited over footage. |
| **AI Film** | `ai-film/` | Films made with video generation models (Seedance and others): the whole workflow, from treatment and shot list to prompts, generations, selects, edit and sound. |
| **Claude Blender** | `claude-blender/` | Animation made by Claude driving Blender (Python scenes, cameras, lights, renders). |

## Working here

- **`main` holds the engine and finished work:** the studios, the handbook and every production that has been signed off. Nothing is made directly on `main`.
- **One branch per production**, named after its slug and branched from `main` (`git checkout -b <slug> origin/main`). The production stays on its branch until it is complete. Then it merges into `main`, and the studio skill is updated with what it taught.
- **One folder per production:** `<studio>/<slug>/`, started with `python3 .claude/skills/cines-engine/scripts/new_production.py <studio> <slug> "<Title>"`. It holds:
  - a `README.md`: what it is, how to watch it, how it is built, its layout and credits;
  - the design documents (`design/brief.md` and `design/DECISIONS.md`, which records what the author settled);
  - `tools/`, `audio/` and an ignored `out/` for renders.
- **The handbook** in `.claude/skills/cines-engine/` is the production handbook. It covers:
  - how each studio works, from brief to delivery;
  - what earlier productions learned;
  - the shared sound pipeline (Stable Audio, earshot, voices, score, mix).

  Claude Code loads it whenever a video job comes up here.
- Renders, generated audio and other large outputs stay out of git (`out/`, `audio/gen/`). Private game assets and client footage are never committed.

## In production

Productions in progress live on their own branches until they are signed off, then merge into `main` and leave this list.

| Branch | Studio | Production | Status |
| --- | --- | --- | --- |
| [`roman-urine-laundry`](https://github.com/DevHeart1/Film-Engine-/tree/roman-urine-laundry/claude-youtube/roman-urine-laundry) | Claude YouTube | *Why Ancient Romans Washed Their Clothes in Human Urine* | Script locked; her storyboard and look set; voice to choose |
| [`the-forest-on-the-wall`](https://github.com/DevHeart1/Film-Engine-/tree/the-forest-on-the-wall/ai-film/the-forest-on-the-wall) | AI Film | *The Forest on the Wall* | Shot 1, G2 and G3a taken; G3b, G3c and G4 written |

Each production's README credits its sounds, voices and fonts.
