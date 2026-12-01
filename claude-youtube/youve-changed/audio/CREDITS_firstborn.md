# Sound credits: Firstborn in an African Home

## Voice

- The narration is the author's own recording (`audio/vo/voice.mp3`), used whole.

## Music

- The five music takes (`audio/score/T1-T5.mp3`) were generated with **Lyria 3.5** (Google Gemini API, `lyria-3.5`).
  - The prompts are in `audio/score_plan.json`.
  - The takes carry Google's SynthID watermark.
- They were made for this video, then windowed, moved into E-flat major with rubberband (tempo kept) and mixed here.

## Effects

All the effects are in `audio/sfx/`. `audio/sfx/plan.json` gives the source, the licence and how each was made.

### Made for this video, or for Seven Days of No (no licence needed)

Synthesised in `tools/synth_sfx.py`: `gulp`, `lab_beep`, `phone_buzz`, `notify`, `pop`, `pop_2`, `pop_3`, `send`, `receive`, `ding`, `bulb`, `cloud`, `whoosh`, `whoosh_2`, `wrong`, `clang`, `stomach_drop`, `wobble`, `bird`, `battery_low`, `swell`, `rain`, `grow`, `click`, `dim`, `shout_no`, `phone_ring`, `siren`.

### earshot renders

- **The tool:** `earshot make` (github.com/Leonxlnx/earshot, v1.0.0, MIT code), deterministic by seed (11).
- **The licence:** earshot's README says its renders "belong to whoever rendered it: free for any use, commercial too, without credit".
- **The sources:** its learned sounds come from recordings in the public domain, credited here anyway.

| Effect | earshot design | Source recordings (CC0 1.0) |
|---|---|---|
| `baby_cry`, `baby_cry_2` | `baby/cry` | "01 baby crying hard.wav" by PickleJones, https://freesound.org/people/PickleJones/sounds/151085/; "baby crying loud" by organicmanpl, https://freesound.org/people/organicmanpl/sounds/436915/ |
| `sneeze` | `sneeze/person` | "Woman sneezing", BigSoundBank, https://bigsoundbank.com/woman-sneezing-s3439.html |
| `ka_ching` | `cash_register/open` | "Cash Register Purchase" by Zott820, https://freesound.org/people/Zott820/sounds/209578/; "old cash register open and close with a bing" by clubmydia+, https://freesound.org/people/clubmydia+/sounds/584168/ |
| `gavel`, `gavel_1` | `knock/hollow` | "Wood Knock" by Mrguff, https://freesound.org/people/Mrguff/sounds/369710 |
| `coins` | `coins/floor` | "Coins #1", BigSoundBank, https://bigsoundbank.com/coins-1-s0193.html |
| `party_murmur` | `cafe/busy` | "Restaurant" by Joseph Sardin, BigSoundBank, https://bigsoundbank.com/restaurant-s0624.html |
| `page_flip` | `page/turn` | "Pages that Turn #9", "#5" and "#6", BigSoundBank, https://bigsoundbank.com/pages-that-turn-9-s2216.html (and s2212, s2213) |
| `clap` | `clap/hands` | "Solo Clap" by OwlStorm, https://freesound.org/people/OwlStorm/sounds/151219/ |
| `applause` | `applause/audience` | "Applause concert bar #5", "#4" and "#3", BigSoundBank, https://bigsoundbank.com/applause-concert-bar-5-s2483.html (and s2482, s2481) |
| `pot_lid` | `pot_lid/set` | "Aluminum lid 20 cm", BigSoundBank, https://bigsoundbank.com/couvercle-en-aluminium-20cm-sample-s0379.html |
| `stir` | `spoon/stir` | "Spoon into a Mug of Coffee", BigSoundBank, https://bigsoundbank.com/spoon-into-a-mug-of-coffee-s0410.html |
| `thud` | `book/place` | "rpg-audio/bookPlace1" and "bookPlace2" by Kenney, https://kenney.nl/assets/rpg-audio |
| `bank_bell` | `bell/desk` | Made in code by earshot (`earshot/sounds/object.py`); no recording |
| `crunch`, `snore`, `snore_2`, `water_slosh`, `chatter`, `moth`, `sniff`, `huff`, `sigh`, `strain`, `lid_creak`, `laugh`, `baby_hmm`, `door_slam`, `door_slam_2` | `apple/bite`, `snore/person`, `splash/plunge`, `cafe/busy`, `wings/flap`, `gasp/breath`, `blow/puff`, `sigh/person`, `floor/creak`, `door/creak`, `laugh/person`, `baby/cry`, `door/slam` | Public-domain recordings credited per design in earshot's `earshot/data/resyn/CREDITS.md` and `earshot/data/textures/CREDITS.md` (cafe/busy: "Restaurant" by Joseph Sardin, BigSoundBank) |

**Played on earshot's instrument notes** (single notes recorded by their authors and dedicated CC0; each note is credited in earshot's `earshot/data/notes/CREDITS.md`):

- `credit_alert` on marimba: Versilian Studios, VCSL (github.com/sgossner/VCSL).
- `swoon` on harp: VCSL, concert harp.
- `sting_1`, `sting_2` and `meter_1-3` on pizzicato: Versilian Studios / Sam Gossner, Ivy Audio / Simon Dalzell, VSCO-2 Community Edition (github.com/sgossner/VSCO-2-CE).

### One Too Many's committed recordings

These are in `claude-film/one-too-many/audio/sfx/`. All are CC0, found on Freesound or BigSoundBank.

| Effect | Recording |
|---|---|
| `stamp` | "Stamp.wav" by abstraktgeneriert, https://freesound.org/people/abstraktgeneriert/sounds/213003/ |
| `stamp_yes` | "Stamp" by kermite607, https://freesound.org/people/kermite607/sounds/362624/ |
| `footsteps`, `step_1-3` | "WoodType_1_Footstep_MensDressShoe_.wav" by monte32, https://freesound.org/people/monte32/sounds/405115/ |
| `step_4` | "Wood Floor Classic Shoe Footstep 1_10" by Joao_Janz, https://freesound.org/people/Joao_Janz/sounds/504020/ |
| `card_land_1-3` | "Cards Sounds" by uEffects, https://freesound.org/people/uEffects/sounds/208790/ |
| `clock_tick` | "Clock_Tick_Tock_Loop.wav" by michael_grinnell, https://freesound.org/people/michael_grinnell/sounds/464402/ |
| `heartbeat` | "heartbeat-80bpm.wav" by loudernoises, https://freesound.org/people/loudernoises/sounds/332820/ |
| `receipt` | "Sharp and quick teabag paper envelope rip 1" by FOSSarts, https://freesound.org/people/FOSSarts/sounds/740171/ |
| `clink` | "Glass Clink2.m4a" by RoyalRose, https://freesound.org/people/RoyalRose/sounds/560297/ |
| `chairs` | "Chair Scrape mp3" by ME_Studios_Official, https://freesound.org/people/ME_Studios_Official/sounds/656682/ |

### Stable Audio 3.0 Small SFX

- **The effects:** `door`, `run`, `typing`, `camera_shutter`, `plate_slide`, `pile_topple`.
- **How they were made:** generated locally (q8_0 GGUF via audio.cpp) for Seven Days of No and kept as committed FLAC.
- **The licence:** the Stability AI Community License (free under USD 1M annual revenue).

### The tools that listened

The listening checks use earshot's models, each under its own licence: CLAP (`laion/larger_clap_general`, Apache-2.0) and AST (`MIT/ast-finetuned-audioset-10-10-0.4593`, BSD-3-Clause).
