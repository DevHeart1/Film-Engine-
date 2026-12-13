# Sound brief: the horror soundtrack (13 December)

**The author's request (13 December, spoken, lightly cleaned up):**
- "give it to another group of agents to work on the sound... that horrific vibe... check how we made sound and score [in One Too Many] and also [The Forest on the Wall]."
- "use even the sound effects and other parts that will work, and use earshot to hear it. So it should be very terrifying... you could feel the horror."
- "when the judges are watching it, they should turn on their lights. They shouldn't be able to watch it in the dark because of how... horrifying the sound would be."

**The bible's sound rules are dropped.** The author, 13 December: "Drop the rules pls".

The bible (`design/BIBLE.md` §Sound) had asked for:
- no conventional score;
- natural ocean, then line harmonics and pressure tones, then a descending whistle, then the hook's splash and a reel motif;
- all sound cut for five seconds of silent ocean and a silent title.

None of that binds any more. What is still true:
- **No dialogue or narration.** The film stays wordless; a choir may sing, but no words.
- **Anything that terrifies may be used:** a real horror score (strings, low brass, choir, prepared piano, braams, hits, risers), sound running over the empty ocean and the title, or silence where silence is scarier.
- The old arc is still a good skeleton to build on, not a rule.

**The score is a real horror score.**
- Grammar, never imitation: no quoting or recreating any existing film's score or motif (for example, no two-note shark ostinato).
- Make the film's own motifs. Suggestions:
  - a "moon" motif, impossibly low, slow and tidal;
  - a "line" motif, a high bowed-wire harmonic that rises with tension;
  - a "reel" motif, a clicking pulse that returns wrong at the end.

## What makes it terrifying (the target)

- **Dynamics, not loudness.** Long quiet stretches that make the listener lean in, then pressure that builds until it hurts, then cut to silence.
- **Infrasonic dread.**
  - Pressure lives at 25–45 Hz, with harmonics at 60–180 Hz so laptops and phones still feel it.
  - It swells as the moon comes near, and breathes like something enormous.
- **Wrong natural sounds.**
  - The sea slows down or breathes in time with the moon.
  - Wood groans like a body.
  - The line sings, a bowed-wire harmonic rising as it tightens.
  - The moon has a "voice": impossibly low, slow, tidal, like a whale call pitched down several octaves, felt more than heard.
- **The descending whistle** (shot 14, the shadow crossing): a Shepard–Risset glissando that falls forever.
- **The eye opening:**
  - Wet, organic tearing.
  - Crust cracking like ice.
  - A long held inhale of the whole world.
  - Then the pupil fixing on him: one deep, close, physical thump, and silence around it.
- **The haul:** timber under impossible stress, water pouring, the reel motif returning wrong (slowed, detuned, huge).
- **His breath, close and dry**, carries the human fear. It must not sound like a cheap jump-scare.
- **Silence.** Every scare needs the quiet before it.

> **13 December: the target is cut v3 only.** The author prefers cut v3 to cut v4. Build everything on the v3 column below, `out/edit/PDNFTM_cut_v3.mp4`; the v4 column is no longer used.

## The clock

**Cut v3** is the current film: `out/edit/PDNFTM_cut_v3.mp4`, 77.167 s, 1280×720, 24 fps. Build and test on it.

**Cut v4** is coming. MAGI-2 is remaking two stretches (`prompts/B3_magi-remake.md`), so everything must be **re-timeable from a table of events**, never placed by hand.

| Section | Cut v3 (s) | Cut v4, provisional (s) | What happens |
| --- | --- | --- | --- |
| Shots 1–8 | 0–26.167 | 0–26.167 | Calm sea, the cast, the bite, the struggle, the reel locks, the reflection slides, the line and float rise into the sky |
| Shots 9–10 | 26.167–35.167 | 26.167–35.167 (M1a) | v4: the moon comes down to him, enormous, its bottom rim just above the sea; the sea heaves up; the rod bends |
| Shot 11 | 35.167–40.375 | 35.167–40.375 | Struggle; the knife (insert 36.625–37.875); he cuts the line |
| (new) | — | 40.375–44.375 (M1b) | v4: the moon draws back up to a small, ordinary moon; the swell falls flat (false relief) |
| Shot 13 | 40.375–46.083 | 44.375–50.083 | False relief; breathing |
| Shot 14 | 46.083–50.208 | 50.083–54.208 | A shadow crosses his face; the whistle; he looks up |
| Shots 15–17 | 50.208–61.125 | 54.208–65.208 (M2a) | v4: the closed moon near; the immense rope drops from its bottom rim on a long cast; the hook hits the sea first; the giant float lands beside the boat; he grabs the oar |
| Shots 18–20 | 61.125–69.125 | 65.208–75.208 (M2b) | v4: the seam tears open into one vast eye; it looks away, then fixes on him; the hook takes the bow; the boat is hauled up into the sky |
| Shot 21 | 69.125–74.167 | 75.208–80.25 | Empty ocean, matching shot 1: he is gone. Silence, or whatever is scariest |
| Title | 74.167–77.167 | 80.25–83.25 | Black, white title |

**Event names** (every agent uses these keys):
- `cast_splash`, `bite`, `reel_lock`, `reflection_slides`, `line_rises`
- `moon_descends`, `rod_bends`, `knife_out`, `line_cut`, `moon_recedes`
- `relief`, `shadow_whistle`, `look_up`
- `rope_drop`, `hook_splash`, `float_lands`, `grab_oar`
- `seam_tears`, `eye_fixes`, `hook_catch`, `haul`, `vanish`
- `empty_ocean`, `title`, `end`

Shot boundaries are events too: `shot01` … `shot21`. In cut v4 the remade stretches have no measured times until the takes arrive. Give each event in them a provisional v4 time, in proportion within its stretch, and mark it `"provisional": true`.

More detail is in `design/SHOTS.md`. Exact moments (the splash, the bite, the line cut, the hook's splash, the eye's first opening, the catch) must be measured from frames, with `.claude/skills/cines-engine/scripts/contact_sheet.py` or an ffmpeg frame select, and recorded in `audio/events.json`.

## Tools (no keys in code or logs)

- **earshot**: `/root/leonxlnx/earshot/.venv/bin/earshot`. Its skill is at `/root/leonxlnx/earshot/skills/earshot/SKILL.md`.
  - `make`/`sounds`/`recipe` make sound effects from words, offline.
  - `describe`/`match`/`rank`/`find` listen.
  - `timeline`/`sheet`/`measure` check whole mixes.
  - Use the Python API for batches: each command-line call loads models for 20–40 s.
- **Gemini** listening and **Lyria 3.5** score:
  - Host: `https://generativelanguage.googleapis.com/v1beta/...`, header `x-goog-api-key: dummy`. The proxy injects the real key.
  - Lyria is `POST v1beta/interactions` with `{"model": "lyria-3.5", "input": prompt}`; its quirks are listed in `.claude/skills/cines-engine/references/sound.md` §7.
  - Write request JSON from Python and send with `--data-binary @file`.
  - Describe sounds neutrally, with no names or project details.
- **Synthesis in code**: numpy/scipy, our own HPSS (`tools/b1_sound2.py`, `tools/fix2.py`), ffmpeg filters.
- **The takes' own generated sound** is a usable source layer. It is in `out/beat1/*.mp4` and `out/beat2/*.mp4`; strip any music with HPSS.
- **Not available**: no ElevenLabs key in this environment; Stable Audio (audio.cpp) is not built.
- **Higgsfield**: spend no Higgsfield credits; they are kept for the picture.
- **Lyria costs** about USD 0.08 a call. Up to 30 calls are fine for the score.

## How the earlier films did it (read these)

- `.claude/skills/cines-engine/references/sound.md`: the house method.
- `claude-film/one-too-many/audio/`: `SCORE.md`, `score_plan.json`, `cues.json`, `LISTEN.md`, `README.md`.
- `claude-film/long-distance/audio/score_plan.json`: the takes method, for a sparse score cut from one chosen take.
- *The Forest on the Wall*: `git show origin/the-forest-on-the-wall:ai-film/the-forest-on-the-wall/design/DECISIONS.md` and its README.

## Shared rules for every agent

- **The machine** has 15 GB RAM and 4 cores. Wrap every heavy command in `flock /tmp/pdnftm-heavy.lock <command>`: earshot, renders, long ffmpeg jobs, big numpy work. Another agent and the director are working at the same time.
- **Paths:**
  - Write only your own paths (below).
  - Never touch `edit/`, `tools/fix2.py`, `tools/b1_sound2.py`, `out/edit/`, `out/magi/`, `prompts/`, `design/`.
  - Do not run git. The director commits.
  - Generated audio goes under `audio/gen/` or `out/sound/`. Code, plans and documents go in `tools/sound/` and `audio/`.
- **Format:** 48 kHz, 32-bit float WAV or FLAC, stereo.
- **The cue table:** every sound is placed from a table that names its event, so moving to cut v4 means changing times in `audio/events.json` only.
- **Credits:** record every source with its licence in your own credits file. Earshot's coded sounds, our synthesis, Lyria (with SynthID) and the takes' own sound are all fine.
- **Honesty:** report what you actually listened to (earshot, Gemini) and what you could not check.
