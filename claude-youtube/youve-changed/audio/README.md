# Sound: You've Changed

The soundtrack has three parts, mixed for YouTube:

- **The voice:** the author's narration, `out/vo/narration.wav` (270.6 s).
- **The music:** the series' warm, playful bed with a light Afro-pop touch, cheeky for the four stages and the four groups; a gentler, steadier bed for "What it means", "Yes, you changed" and the three steps; two comic stop-downs; and a closing take that ends on its own chord on the end screen.
- **The effects:** cartoon-clean, the library from the last two videos plus 55 new ones.

The video runs 278.6 s; the last 8 s are an end screen with music only. Every sound is named on the narration clock and placed from data, never by hand.

## Build

```
EP=/home/user/leonxlnx/earshot/.venv/bin/python
python3 tools/lyria.py                 # music takes (Lyria 3.5; 4 of 8 requests used)
$EP tools/score_check.py               # listen to the takes: tuning, key, tempo, shape, earshot -> audio/score/check.json
$EP tools/synth_sfx.py --new           # only You've Changed's new effects -> audio/sfx/*.flac, merged into audio/sfx/plan.json
                                       # (without --new it re-renders the whole library)
python3 tools/sfx_check.py             # earshot on every effect -> audio/sfx/check.json
python3 tools/cues_draft.py            # audio/cues_draft.json (used only when out/cuesheet.json is missing)
uv run tools/build_mix.py              # -> out/mix/youve_changed_mix.wav, out/mix/stems/{voice,music,fx}.flac, out/mix/report.json
python3 tools/listen_mix.py            # earshot on the beds, the story's windows and the key effects -> out/mix/listen.json
```

- **`build_mix.py`** needs `pyloudnorm`, which the earshot venv does not have, so run it with `uv run`. It reads the Engine's `out/cuesheet.json`, or `audio/cues_draft.json` until that exists; `--sheet PATH` forces either one. Any cue or bed name the sound map does not know is printed as `MISSING` and recorded in `report.json`. A mix takes about 1.7 minutes and 3.5 GB of RAM.
- **New in `build_mix.py`:** a timeline segment's `gain_db` inside one bed (a softer passage) is eased in over 1 s; a cue's own `p.after_speech` overrides the map's.
- **Memory:** do not run a mix, a render and an earshot batch at the same time (15 GB of RAM, no swap).

Mux over the picture with `-c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart`.

## Files

| Path | What it is |
|---|---|
| `score_plan.json` | The four Lyria takes (prompts, what each came back as) and the four beds (take, transposition, windows, loop, levels, why). |
| `score/T1-T4.mp3`, `score/*.json`, `score/check.json`, `score/requests.json` | The takes, their sidecars, the listening check and the request ledger. |
| `sound_map.json` | Cue names to sounds, levels and classes; the music timeline; the mix settings; aliases for the Engine's names. |
| `sfx/*.flac`, `sfx/plan.json`, `sfx/check.json` | The 141 finished effects (48 kHz mono, 24-bit, peak −1 dBFS), with the source and earshot verdict for each. |
| `cues_draft.json` | The draft cue sheet (134 cues), written before the Engine's cue sheet existed. |
| `*_firstborn.*` | The last video's sound README, credits and sound map, kept for reference. |

## Music

The register is the series' warm, playful Afro-pop: a bright clean highlife guitar, kalimba and marimba, a round bass, a shaker and a soft talking drum, no drum kit and no vocals. The steady bed is a fingerpicked guitar and kalimba over a soft, even shaker.

Lyria returned the takes in C major, F major, A minor and C-sharp major, ignoring the E-flat major it was asked for. Every bed is moved into **E-flat major**, the series' key centre:

- E-flat needs at most 3 semitones for any take. D major would also have needed at most 3, but every tonal effect in the library is already in E-flat.
- The shifts use rubberband at its quality setting, which keeps the tempo. Each take's measured tuning (−0.7 to +3.0 cents, measured with the ×1200/36 fix) is removed too.
- Each bed's windows are chosen so a downbeat lands on the turn where the bed enters.

| Bed | Take | Shift | Where |
|---|---|---|---|
| `main_a` | T1 (C major, 103 BPM) | +3 semitones | From the start, so its soft intro grows under "You said no once, politely"; then the four groups (Q08) from 58.76 s in the take, its downbeat on "Two weeks later" |
| `main_b` | T2 (F major, 103 BPM) | −2 | The four stages (Q03–Q06), from a downbeat on "Stage 1", out of the Engine's drum roll |
| `steady` | T3 (A minor / C major, about 81 BPM) | +3 | What it means (Q07) from its quiet start; then "Yes, you changed" and the three steps (Q09–Q10). Its fuller section arrives under "When you carry everything", and its own wind-down eases under "Start small" |
| `end` | T4 (C-sharp major, 99 BPM) | +2 | One boundary (Q11) into the end screen. Its final chord (57.75 s in the take) lands at 273.6 s and dies away by 278.6 s |

- **Two comic stop-downs:**
  - The music stops dead after "Sorry." (59.9 s). "Silence." follows in dead air (spoken 60.75–61.3 s; Whisper's word time, 61.2 s, runs late), then the crickets. On "Now the show begins" the curtains open and the drum roll leads the stages bed back in on "Stage 1" (64.1 s); the Engine's cue sheet has no music bed between them either.
  - It stops again after "You did not change." (122.7 s). "The ATM went offline." plays in silence: the ATM beeps, powers down, and the queue's sad pizzicato falls. The steady bed fades in over 1.5 s on "So what does".
- **Softer passages, eased over 1 s:** −5 dB for "Yes, lately, I sleep" (the Engine's lullaby-soft `music_soft`), and −3 dB from "One fair note. Not everyone is a villain." (SEQUENCES.md).
- **The freeze:** the cue sheet's silence also mutes the bed for the freeze on "But notice something" (112.2–113.7 s).
- **The timeline is anchored to spoken phrases**, not to the Engine's bed names. The Engine's `music`, `music_soft`, `music_memory` and `music_closing` beds all map to it, and the music plays wherever they are. Where the timeline and the Engine's moods differ, the Engine's `music_soft` under the translations' first half (Q07) is the steady bed here, as the brief asked. The Engine's `music_memory` flashback stays in the stages bed.
- **earshot finds no singing in any take:** every take is over 99 % its description, and its AudioSet tags are Music, Vibraphone, Marimba and Guitar.

## Effects

Each effect is levelled from its loudest 100 ms relative to the narration. `report.json` gives each one as heard: its loudest 400 ms against the voice's 3 s loudness around it.

| Class | As heard re the voice | Count | What |
|---|---|---|---|
| Impacts and gag hits | Median **−9.3 dB** (−15.7 to −7.8) | 12 | The stamps, the gavel, the ATM going offline, the dream popping, THE OLD DEAL torn, the zipped mouth, the pile crash, the swoon, the stings |
| Story effects | Median **−14.4 dB** (−18.4 to −9.7) | 88 | Everything else on screen that makes a sound |
| Pops, whooshes, card lands, clicks | Median **−22.5 dB** (−28.7 to −19.5) | 80 | — |

- **Nudged, not lowered:** five impacts that fell on a stressed syllable moved by 0.03–0.12 s (`mix.impact_nudge_s`). They are the dramatic sting, the 2016 stamp, the gavel (to 108.40 s, the onset of "changed"), the pile crash and the paper tear.
- **The effects are in tune:** the tonal ones (the stage dings, the found and feature chimes, the update chime, the harp dream, the sad note, the warm chord, the pizzicato slump) are in E-flat major.

### New sounds (`tools/synth_sfx.py`, `youve_changed`)

| Sound | What it is |
|---|---|
| `mobile_ring`, `pickup`, `mobile_ring_pickup` | One ring and the first-ring pickup: a synthesised ringtone burst (a B-flat5/D6 trill over the phone's vibration, 0.5 s, cut off as it is answered; 72 % 'a mobile phone ringtone', 99.5 % over the voice) and a switch click. It replaced `ring_once` (earshot's landline ring), which the review of preview 2 heard as a doorbell |
| `dream_in`, `dream_waves`, `dream_pop` | The dream bubble: a harp glissando up, the beach, a balloon pop when he jolts awake |
| `crickets` | "Silence." (earshot night/crickets, 2 s) |
| `curtains`, `drum_roll` | "Now the show begins" |
| `stage_1-4` | The stage meter: glockenspiel dings climbing E-flat6, G6, B-flat6; stage 4 rings twice on E-flat7 |
| `glitch`, `feature_chime`, `toggle_on` | The hack, the NEW FEATURE pop-up, the No toggle |
| `spotlight`, `found`, `loading` | The aunty's spotlight; the memory search's one result; the loading bar |
| `chat_flurry`, `throat_clear` | The group chat; the committee's "ahem" |
| `gavel_bang`, `rewind`, `power_down`, `slump` | The verdict: one solid wooden bang with a short room tail (>99 % 'a single wooden gavel bang'), struck on "changed". It replaced `gavel_judge`, whose four blows the review heard as a typewriter. Then the flashback; the YES button and the ATM going dark; the queue's sad pizzicato |
| `flip`, `chalk`, `chalk_stroke`, `chalk_x` | The translation flips and cards; the RULES board; the chalk crosses on Mum and the boss, now story effects (about 14–16 dB under the voice, peaks 14 dB under its peak) in the pauses after "mother." and "boss." (review of preview 2, fix 7) |
| `stomp`, `stomp_1-4`, `yawn` | The big problem's heavy steps; Old You tired |
| `frost`, `sofa_scrape`, `fade_shimmer`, `sad_note`, `warm_chord` | The cold shoulder, the sofa carried off, the disappearer, "It stings", PERMISSION GRANTED |
| `gasp`, `paper_tear`, `update_chime`, `lock` | The cameos' gasp; THE OLD DEAL; UPDATE INSTALLED; the locked restart button |
| `tiny_cannon`, `zip`, `unroll`, `crumple`, `notif_flood` | The tiny war; the zipped mouth; the apology scroll unrolling and crumpled; calls, guilt and voice notes flooding in |
| `silent_click`, `sofa_sit` | The phone flipped to silent; leaning back on the sofa |

Some ideas from the brief came from the library instead:

| Idea | Library sound |
|---|---|
| The ATM beep | `lab_beep` |
| The soft door creak | `lid_creak` |
| The stamps | `stamp`, `stamp_yes` |
| The contented sigh | `sigh` |
| The search typing | `typing` |

**Variants that lost** to earshot, and were replaced:

| Variant | Read as |
|---|---|
| Melodic ringtone phrases (glass pluck, FM bell, square lead, mallet synth) | >99 % a success chime |
| earshot's landline phone ring (the old `ring_once`) | A doorbell (review of preview 2) |
| `gavel_judge`: two gavel/strike takes, each already two blows | A typewriter (review of preview 2); a slapstick or a book slam with the body read as a drum hit |
| A quicker chalk cross to fit the 0.3 s gaps | Paper tearing: the full cross plays in the pause instead |
| One Too Many's gasp | A sigh |
| Three pitched sighs as the queue's groan | A dog growling or an engine |
| A soft crowd boo as the groan | Chanting or cheering |
| earshot's power-down arpeggios | A success chime |
| A countdown beep for the ATM | A success chime |
| A synthesised falling whine | 64–91 % a machine powering down, but earshot's downlifter read 99 % |
| Low glockenspiel and vibraphone stage dings | A gong |
| A low pizzicato under stage 4 | A gong |
| A harp or celesta tail on the dream pop | A doorbell |
| A marimba "found" | A doorbell |
| A vibraphone update chime | A doorbell |
| Chat flurries with whooshes or glass notes | A slot machine or an alarm |
| Flood mixes heavy on glass notes | A slot machine |
| A tick-based spinner | A clock |
| A two-note mute chime on the silent switch | A doorbell |
| earshot's zipper/pull | A ratchet |
| earshot's paper/tear | Velcro |
| earshot's chair-drawer and lighter chair scrapes | A cow mooing |
| Single heavy footsteps | A drum hit |
| earshot's secret/reveal for the fourth group | A success chime: the cheeky `sting_2` plays instead |
| earshot's hands/rub for the head scratch | Static: the scratch is a tiny pop |

**Accepted fails** (`sfx/check.json`; the ear decides):

| Sound | earshot |
|---|---|
| `stage_1` | 60 % "a bell ding" against 38 % "a gong" (it wins, but not by twice) |
| `stomp_1` | A drum hit on its own; in a row (`stomp`, the Engine's `big_footsteps`) it reads 64 % heavy footsteps |
| `yawn`, `sigh`, `huff` | Breaths, which earshot hears as a whoosh |
| `unroll`, `loading`, `dream_pop`, `notif_flood` | Pass the forced choice (71 %, 97 %, 98 %, 72 %) with a low z (1.2–1.8): rare descriptions |
| The library's old fails | As in `README_firstborn.md`: `run`, `bird`, `rain`, `stamp_yes`, `card_land_1`, `siren`, `page_flip`, `gulp`, `chatter`, `sniff`, `strain`, `baby_hmm` |

### The Engine's cue sheet

- **The names:** 182 cues of 128 names, all mapped (aliases in `sound_map.json`). Nothing prints `MISSING`.
- **180 of 182 cues play:**
  - The fourth `meter_lamp`, on "four", is muted on purpose, because the Engine's `alarm` 0.2 s later plays the red stage-4 ding.
  - One `button_jab`, 60 ms after the one before it, merges with it.
- **Close cues:** same-name cues now need only 120 ms between them, so all seven ticks of "Seven words" and all three pairs of glasses play.
- **Variants:**
  - The `bubble_pop` on "no, no" is the dream popping, an impact.
  - The stamp on "permission" is the YES stamp.
- **Mouth sounds** (the yawn, the "ahem", the snore, the gasps, the huff, the sighs) are soft, and the sighs and gasps move into the narration's pauses. The tea sip is the cup's clink, not a slurp. The cousin's "hmm" nod, the head scratch and the blinks are tiny pops 26 dB under the voice, because the narrator voices everyone.

## The mix (`out/mix/report.json`, on the Engine's final cue sheet, after the review of preview 2)

| Measure | Value |
|---|---|
| Integrated loudness | **−14.0 LUFS** |
| True peak | **−1.5 dBTP** (sample peak −1.5 dBFS); after an AAC 256 kbps encode, −14.0 LUFS and −1.4 dBTP |
| Loudness range | 4.6 LU |
| Voice | High-pass at 70 Hz, a gentle 2:1 compressor (at most 4.9 dB); −14.0 LUFS in the mix |
| Master | +2.0 dB of gain; the true-peak limiter does at most 2.3 dB, on the loudest syllables; the stems take the same gain curve, so they sum to the mix |
| Music under the voice | Median **15.0 dB under** (3 s windows inside speech; p95 12.2). By bed: main_a 14.7, main_b 14.3, steady 15.7, end 15.3 |
| End screen | Music at −17.9 LUFS (about 4 LU under the speech); the final chord dies away by 278.6 s |
| Stereo, mono | The voice is centred and the music stays stereo. Effects are panned by their cue's x, at most ±0.3. Mix L/R correlation 0.99 (lowest 400 ms window +0.15). The mono downmix is −14.01 LUFS against −14.0, with no cancellation |

**earshot on the mix** (`out/mix/listen.json`):

- **The voice:** every story window and the three busiest 8 s windows (57.5, 92.5 and 234.5 s) read 92–99 % "a person talking over soft background music". "Loud sound effects drowning out a voice" is under 1 % everywhere. "Music drowning out a voice" is 1–5 %, and 8 % in the ATM stop-down, where the steady bed fades in.
- **Every bed** reads as its description: 97–99.5 %, no singing.
- **The end screen** reads 94 % "warm, playful music ending on a final chord".
- **The key effects over the voice** (the effect against plain talking):

  | Effect | Read |
  |---|---|
  | The mobile ring | 99.5 % |
  | The crickets | 99.5 % |
  | The YES-button and ATM power-downs | 99.5–100 % |
  | The silent switch | 72 % |
  | The second chalk cross | 68 % |
  | The queue's sad pizzicato | 41 % |
  | The zip, the paper tear, the first chalk cross and the 2016 stamp | 10–14 % |
  | The gavel, the dream pop, the other stamps and the sigh | Under 10 % |

  Over continuous speech, earshot does not pick out short impacts, though they sit about 9 dB under the voice as heard, as in Firstborn. The ear decides.

## For a human ear

1. **The key moves.** T1 and T3 go up 3 semitones, T2 down 2. Listen for rubberband's softening on the guitar transients, and for the crossfades at 156.7, 195.3 and 250.8 s.
2. **The two stop-downs.** In the first, the beat of dead air after "Sorry.", "Silence.", the crickets, then the curtains, the drum roll and the bed back on "Stage 1". In the second, "The ATM went offline." in silence, with the power-down and the queue's pizzicato.
3. **The softer passages:** "Yes, lately, I sleep" (−5 dB) and "One fair note" (−3 dB).
4. **The impacts over speech** that earshot cannot pick out:
   - the dream pop on "no, no";
   - the stamps on 2016, CANCELLED and PERMISSION;
   - the gavel, now one bang on "changed" (on its own it reads >99 % a gavel bang);
   - the zip;
   - the chalk crosses on "Not your mother. Not your boss."
5. **The density.** The Engine's sheet plays 180 effects in 4:39, about one every 1.5 s, mostly pops 20 dB or more under the voice. Impacts sit about 9 dB under the voice, story effects about 14. Muting a name in `sound_map.json` (`null`) or lowering a class changes them without touching the picture.
6. **The mouth sounds** (the yawn, the "ahem", the snore, the gasps, the sighs) under the narrator.
7. **The ring and the gavel**, both replaced after the review of preview 2: is the ring unmistakably a mobile, and the gavel one solid bang?
