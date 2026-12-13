# Score credits: sources and licences

The score (`out/sound/score_v3.wav` and its stems `score_low_v3.wav`, `score_high_v3.wav`, `score_choir_v3.wav`) is built from two kinds of material only:

1. **Music generated with Google Lyria 3.5** through the Gemini API (`v1beta/interactions`, model `lyria-3.5`), on 13 December 2026.
2. **Sound synthesized by this production's own code**, `tools/sound/score_synth.py` and `tools/sound/score_render.py`, with numpy and scipy. These are original, deterministic and seeded, and use no samples.

No library music, sample packs, stock audio or recordings from any other source are used. No existing film score is quoted. There is no voice, speech or lyric: the choir in C6 sings no words, which Gemini confirmed for that take.

## Lyria 3.5 (generated music, SynthID watermark)

Every Lyria output carries Google's **SynthID** audio watermark. The watermark is in the takes and survives into the score wherever a take is used.

- **Terms:** the output is used under the Gemini API terms of service and Google's generative AI prohibited-use policy.
- **Prompts:** neutral and instrumental. They contain no names, no project details and no references to existing works.
- **Calls:** 20 of the 30 allowed. None was blocked and none failed. The requests are logged in `audio/gen/score/lyria_log.json`.
- **Files:** each take's prompt is kept beside it in `audio/gen/score/takes/<id>.json`.

| take | family | used in the score | where |
|---|---|---|---|
| D2 | dread (string orchestra) | yes | L1, bite → moon_descends; L3, the Shepard–Risset fall after the shadow's whistle |
| P4 | pressure (low brass and string sound mass) | yes | L2, moon_descends → line_cut |
| B4 | blows (slow orchestral strokes) | yes | L4, the four blows of the cast (rope_drop, hook_splash, float_lands, grab_oar) |
| C6 | choir (wordless, avant-garde choral) | yes | L5, grab_oar → eye_fixes |
| P5 | pressure (second sound-mass take) | yes | L6, the haul, hook_catch → vanish |
| D1, D3 | dread | no | rejected: D1 has a ticking clock, D3 a music box |
| P1, P2, P3 | pressure | no | rejected: trailer braams and ticking, or a tragic minor chord |
| B1, B2, B3 | blows | no | rejected: not isolated strokes, or trailer hits |
| C1, C2, C3, C5 | choir | no | rejected: operatic soprano solos, read as sad or pretty |
| C4 | choir | no | rejected: voices only, opens with panting |
| H1, H2 | haul | no | H1 was used in renders 1–6, but earshot heard the haul as 89% bright/heroic. H2 has a ticking clock. |

The takes are transposed and retuned with ffmpeg's `rubberband` filter, then windowed, faded, shaped and, where noted, low-passed or EQ'd. Only `score_render.py` processes them; the processed cache is `audio/gen/score/prep/`. The Shepard–Risset fall (L3) is a variable-rate resampling of a D2 window made by `score_synth.shepard_fall`.

## Synthesized layers (this production's code)

All synthesized layers are this production's own work.

- **S1** bait: bowed glass, A5.
- **S6** false relief: the bait detuned, with wrong ghost voices.
- **S2** line: a bowed-wire harmonic, A5 to D7.
- **S9** the eye's note: D7.
- **S3** reel: ratchet teeth.
- **S10** the huge reel's return: a scaled tooth, a damped bolted-piano cluster and a sub thump.
- **S4, S7, S11, S12, S17** the moon: a sub with harmonics on a tide.
- **S5** infrasonic pressure.
- **S8** sub weight under the blows.
- **S13, S14** waterphone: bowed rods over water.
- **S15** prepared piano with a contrabass bow crunch.

The reverbs are seeded noise impulse responses made in code.

## Listening tools (no audio taken from them)

- **Google Gemini** (`gemini-3.8-flash`, `generateContent`) listened to the takes, cues and full stem and returned written judgements. Its replies are in `audio/gen/score/gemini/`. It produced no audio.
- **earshot** (local install; its models came from the shared cache and were not downloaded again) was used to describe, match, find, rank and time the audio. Its results are in `audio/gen/score/listen_v3.json`, `timeline_v3.json`, `audition_*.json` and `check.json`. It produced no audio.

No Higgsfield credits were spent.
