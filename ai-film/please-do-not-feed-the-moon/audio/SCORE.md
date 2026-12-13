# Score: "Please Do Not Feed the Moon" (cut v3)

This file is the readable form of `audio/score_plan.json`; that file is the source of truth.

The score is written for cut v3 (`out/edit/PDNFTM_cut_v3.mp4`, 77.167 s). On 13 December the author chose v3 over v4, so there is no v4 render. `score_render.py` still accepts `--clock v4`.

The music is placed from the event table, never by hand. The renderer takes event times from `audio/events.json` (the sound designer's file, which I only read) and falls back to the plan's `events_fallback`. All 45 v3 events are taken from events.json.

## Deliverables

All are 48 kHz float32 stereo, exactly 77.167 s, with true peak at -1.5 dBTP.

| file | what |
|---|---|
| `out/sound/score_v3.wav` | the score, -17.3 LUFS integrated |
| `out/sound/score_low_v3.wav` | sub stem: moon, pressure, blows, haul (P4, B4, P5 windows and the low synth layers) |
| `out/sound/score_high_v3.wav` | high stem: bait, line, reel, strings (D2), waterphone, eye |
| `out/sound/score_choir_v3.wav` | choir stem (C6) |
| `out/sound/score_v3.json` | the render report: every layer's span and RMS, the limiter, the measured arc |
| `out/sound/score_preview_v3.mp4` | cut v3 picture (copied) with the score alone, AAC 256k |

- The three stems sum to the score to within -144 dB.
- One look-ahead true-peak limiter gain is applied to every stem. It works at most 2.2 dB, for 1.1 s in all, at the pressure climax.
- Planned silences are exact digital zeros.

## Re-render

Run from the production folder:

```
flock /tmp/pdnftm-heavy.lock python3 tools/sound/score_render.py --clock v3
```

The render is deterministic: seeded synthesis and cached transpositions in `audio/gen/score/prep/`. It reads the current `audio/events.json`, so a retimed v3 is followed automatically.

Other commands:

- **Rebuild the plan:** `python3 tools/sound/score_make_plan.py`.
- **Listen again:** `flock /tmp/pdnftm-heavy.lock env HF_HUB_OFFLINE=1 EARSHOT_THREADS=3 /root/leonxlnx/earshot/.venv/bin/python tools/sound/score_listen.py --clock v3`.
- **Gemini's ear:** `python3 tools/sound/score_gemini.py out/sound/score_v3.wav --kind stem`.

## Pitch centre and motifs (as made)

The centre is **D**.

- The moon is D1 (36.7 Hz). Its harmonics at 73, 110 and 147 Hz carry it on small speakers.
- The bait is A5 (880 Hz), the fifth.
- The line climbs from A5 to D7 (2349 Hz) and is cut there. The eye's note is that same D7: the line went into the eye.
- The pressure take P4 sits a tritone away, on G#.

The motifs:

- **Moon (impossibly low, tidal).** A sub with harmonics moving D1 → F1 → C#1 → D1 on a slow tide, never resolving. Where it appears:
  - a first faint breath at the bite, stopping dead with the reel lock (the moon is what bit);
  - its full statement under the sliding reflection;
  - rising and unbearable from moon_descends to line_cut, with an infrasonic beating pair under it;
  - under the fall and the blows;
  - quickened under the haul;
  - one last breath under the title.
- **Line (a high bowed harmonic that rises).** A synthesized bowed wire: A5 at the bite, C6 at the lock, A6 at moon_descends, C7 at knife_out, D7 at line_cut. Its grain roughens as the tension grows.
- **Reel (a clicking pulse that returns wrong).** Wooden ratchet teeth in irregular runs of 28-42 a second (a drag screaming as line is taken), stopping dead on the lock. In the haul it returns four times slower and enormous: each tooth scaled up, with a damped bolted-piano cluster two octaves under the D/Eb pair (now swapped and a quarter-tone flat), a sub thump, and one tooth missing.

## The arc as made

Short-term LUFS is measured over 1 s windows lying wholly inside each section. "Dark" is earshot's forced choice of *"dark, tense, menacing, scary horror film music"* against bright/epic-heroic, sad/pretty, happy and calm.

| # | span (s) | what you hear | ST LUFS (target) | earshot |
|---|---|---|---|---|
| 1 | 0–9.92 | the bait alone: a bowed-glass A5, tender, swelling with the sea | -33 to -32 (-36/-31*) | singing bowl; sad 53, calm 28, dark 18, **bright 0** |
| 2 | bite → reel_lock, 9.92–15.17 | the bait is hooked and bends up into the line; ratchet runs; D2's first bars far down; the moon's first breath; everything stops dead on the lock | -31 to -26 (-34/-27) | **dark 96%** |
| 3 | → moon_descends, 15.17–26.17 | the line held, then rising; D2 thickening (low strings arrive); waterphone over the sliding reflection; the moon's tide | -32 to -22 (-32/-23) | **dark 99%**, strong |
| 4 | → line_cut, 26.17–37.62 | P4's screaming brass and string mass rising without release; infrasonic pressure; the line screams to D7; cut one breath before the take's own tutti | -21 to -10 (-24/-11) | **dark 100%**, strong |
| 5 | line_cut → relief+0.6 | digital silence | — | — |
| 6 | relief → shadow_whistle, 40.38–46.79 | false relief: the bait returns 22 cents flat and wavering, wrong voices creeping in under it (a flat semitone, then the tritone) | -38 (-42/-37) | glass harp; sad 59, dark 30, **bright 0** |
| 7 | → rope_drop, 46.79–50.38 | answering the whistle: D2 dragged down forever (a Shepard-Risset fall) and the relief tone pulled into it; the moon returns at look_up | -35 to -22 (-32/-22) | **dark 89%** |
| 8 | → grab_oar, 50.38–58.58 | the cast: four slow blows (B4, low-passed, each a semitone lower), a bolted low piano cluster and a contrabass bow crunch on each, with sub weight; the moon breathing between them | -34 to -13 (-30/-13) | **dark 94%** |
| 9 | → eye_fixes, 58.58–62.33 | C6's wordless choir (no language) and shrieking strings swell; bowed waterphone shrieks above; then cut in one frame to one thin high note | -18 to -11 (-30/-11) | **dark 99%**, strong |
| — | eye_fixes → hook_catch | only the eye's note: D7, the line's bowed harmonic, sagging | — | Gemini: "piercing bowed-metal / violin stinger cutting across the silence" |
| 10 | hook_catch → vanish, 65.67–68.75 | the haul: P5's sound-mass peak on D (cut dead at its loudest); the huge reel winching; the moon quickening | -20 to -13 (-20/-12) | **dark 86%**, strong (z 3.1) |
| 11 | vanish → end, 68.75–77.17 | silence over the empty ocean; under the title the moon takes one breath, rising from D toward F, cut mid-inhale | -37 at the cut (-56/-36) | low rumble; calm 72, **bright 0** |

\* Arc 1's target was planned at -42/-36. It was raised after Gemini heard render 2's opening as silence.

Every cue and every section reads dark, except the three deliberately quiet single-tone moments: the opening, the false relief and the ending. Those read sad or calm and never bright or heroic (bright 0% in all three). The brief asks for "a tender single fragile tone" there, and the relief must first pass for relief.

## The ending (my call)

Silence, then one breath:

1. The score cuts dead as the eye shuts (vanish).
2. The empty ocean, the same sea as the opening, plays with no music at all. The world goes on, and the absence of the bait tone that opened the film is the loss.
3. On the black title (PLEASE DO NOT FEED THE MOON), the moon motif returns alone, impossibly low. It takes one slow breath that rises from D toward F and is cut mid-inhale on the last frame. It has been fed, and it is breathing in again.

There is no sting, no hit and no high note. Render 4 ended on the eye's note and two reel teeth. earshot heard those as an "error buzz" and a "chat message pop", and Gemini as a "music-box ping" cliché.

## Layers

### Lyria windows

Each window is cut from a take, normalised, shaped by event-named dB points, and placed on its events.

| cue | take | span | notes |
|---|---|---|---|
| L1 | D2 | bite-0.4 → moon_descends+1.5 | |
| L2 | P4 | moon_descends-0.5 → line_cut | anchored on the take's peak, hard cut |
| L3 | D2 | shadow_whistle-0.2 → rope_drop+0.6 | Shepard-Risset fall |
| L4 | B4 | four hits | low-passed at 1.5 kHz |
| L5 | C6 | grab_oar-1 → eye_fixes | ends on the take's own cutoff; -5 dB at 5 kHz |
| L6 | P5 | hook_catch → vanish | anchored on the end of the take's peak |

### Synthesis

| layer | what |
|---|---|
| S1 | bait |
| S2 | line |
| S3 | reel |
| S4, S7, S11, S12, S17 | moon |
| S5 | infrasonic pressure |
| S6 | false relief |
| S8 | blow sub weight |
| S9 | eye |
| S10 | huge reel |
| S13, S14 | waterphone |
| S15 | prepared piano and bow crunch |

### Silences

- line_cut → relief+0.6.
- eye_fixes → hook_catch, everything except the eye.
- vanish → title+0.6.

## How it was checked

**Lyria.** 20 of 30 calls were used and none was blocked. Seven prompts were reworded, away from trailer tropes and operatic solos, into concert-music language (C4–C6, P4–P5, B3–B4).

**Takes.** Each take was measured with `score_check.py`: tuning cents, chroma key, transposition, loudness curve and transients. Gemini listened to all 20 (`gemini/take_*.json`), and earshot `rank` ranked them within each family.

**Windows.** Windows were chosen by `find` plus forced choice across takes (`audition_*.json`). The haul was redone after render 3, where earshot heard H1 as 89% bright, "triumphant and heroic". P5's last peak read 99% dark in the audition, against H1's 7%.

**Earshot on the final render** (`listen_v3.json` holds the result; `listen_v3_r*.json` keep the history):

- All six Lyria cues read dark, 77–99%; L6 86%.
- The timeline with cut v3 found no steady beat grid. It measured -17.3 LUFS integrated, true peak -1.5 dBTP and LRA 19.5 LU, with the loudest 3 s at 34.5–37.5 (-11.6 LUFS), just before line_cut. It found the two designed drops (37.65 and 68.80).

**Gemini on the final render** (`gemini/stem_v3_final.json`): scary 8.5/10, bright/heroic 0, sad/pretty 0, no voices or language. Its scariest moment is 61.8 s (eye_fixes is 62.33). "Would you turn the lights on: Yes".

**What listening changed** across renders 3 to final:

| what was heard | change |
|---|---|
| a ticking-clock reel | the reel became a fast wooden drag |
| a music-box reel | tuned bar clicks were replaced by ratchet teeth |
| bright strings at the bite | D2 is held down there and the moon breathes under it |
| a heroic haul | P5 replaced H1 |
| a "library sub-boom" under the blows | the sub weight is 10 dB down; the piano and a bow crunch were added |
| "spaced trailer hits" in the haul | the huge reel became a dense winch, its sub without a glide |
| a "clean digital sine" eye note | it is now a bowed harmonic |
| glare at 4–6 kHz | the choir is EQ'd and the waterphone low-passed |
| an end ping | the ending became the moon's breath |

**Still heard as genre language by Gemini** in the final render:

- the reel "ratchet winding" (the brief's motif);
- the false-relief lull;
- the eye cut as a "screech over a sub boom" stinger, with a little 3–4 kHz harshness at the choir's peak.

## Not checked

- No human has listened to the score.
- The score was not heard against the sound designer's stems (`fx_*_v3`), so masking and clashes are not checked. The sound designer also has a moon layer. Mixing is the mixer's job.
- Gemini's timestamps drift: it has reported 104–118 s for this 77 s file. Its times are used only where they line up with events.
- Gemini barely hears the quiet opening tone; earshot hears it clearly (pitch 881 Hz).
- earshot's music readings of single quiet tones are weak (no match).
- There is no v4 render, by the author's choice.
