# I Told One Person

*I Told One Person*, by Osita Miles. A 3:35 POV explainer for YouTube, animated entirely in code. It is the fourth video in the series, after *Seven Days of No*, *Firstborn in an African Home* and *You've Changed*, and keeps their look.

You told only one person, your best friend, that you're thinking of quitting your job to start something of your own. By six that evening your uncle asks how the business is going.

The video tracks the secret like a parcel, with a face and a recurring TRACKING UPDATE card:
- accepted by a friend who swears "I am a vault";
- promoted in the friend's bedroom;
- passed to the spouse's sister;
- prayed over by a church group;
- delivered to your mother, with the contents changed in transit: a shop, and a husband.

Then nobody is the villain, since everyone just told one person, and there are three steps to stop it. Six months later you're at your own little shop, and the card reads NOTHING TO TRACK.

## Watch

**The video:** `out/i_told_one_person_1080p.mp4`.
- 1920×1080, 24 fps, 214.5 s: the 206.5 s narration and an 8 s end screen.
- Video: H.264 at CRF 18, capped at 12 Mbps.
- Audio: AAC 320 kbps stereo at −14 LUFS.
- Renders aren't in git; it was sent to the author.

**To rebuild it:**
1. `python3 tools/vo_edit.py` writes the narration (`out/vo/narration.wav`, the author's take used whole) and its word times (`audio/vo/words.json`). The word times come from `tools/whisper_words.py`.
2. `node tools/cuesheet.js` places every named sound cue on the clock (`out/cuesheet.json`, 161 cues).
3. `uv run tools/build_mix.py` makes the mix (`out/mix/told_mix.wav`, stems and `report.json`).
4. `node tools/export.js out/told_picture.mp4 --workers 4 --crf 18 --maxrate 12M --no-audio` renders the picture in about 7 minutes.
5. Mux the two: `ffmpeg -i out/told_picture.mp4 -i out/mix/told_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart out/i_told_one_person_1080p.mp4`.

**Other files:**
- **Single frames:** `node tools/frame.js ALL <seconds | w:word> out.png` renders any moment; `out/strip_ALL.jpg` shows the whole video.
- **For upload** (`publish/`):
  - captions in `i_told_one_person.en.srt` and `.vtt` (79 captions, rebuilt by `tools/make_captions.py`, with each correction and its evidence noted in the tool);
  - `chapters.txt`;
  - `titles.md`: 8 options, the top 3 paired with thumbnails;
  - `description.md`, with tags and credits;
  - `pinned_comment.md`.
- **Thumbnails** (`thumbs/`, drawn by `src/THUMB_youtube.html?v=a|b|c`): A "I AM A VAULT", B "CONTENTS CHANGED", C "SHIPPED. EXPRESS.". Run them in YouTube's Test & Compare under title 1.

## How it is built

- **The look:** the series' kits, extended for this story.
  - **"You":** the narration makes "you" a woman, so the author chose `heroine`. She is the hero's counterpart, with the same face, line and teal hoodie, and two puffs (`frames/SHEET_heroine.png`).
  - **Cast:** the cameos were cast from the series' faces on `frames/SHEET_cameos.jpg`.
  - **New characters and poses** (`frames/SHEET_told.png`): the secret as a parcel with a face (it walks and tiptoes, carries a suitcase, wears a PROMOTED ribbon, and grows a shop roof and a ring box in transit), a bird, whisper and shh poses, line-up number boards, and a crate.
  - **New sets** (`frames/SET_told_*.png`): a bathroom mirror, a church hall with a reverse view, a street whose windows pop open, your own little shop, a map route, and a bedroom for two.
  - **New cards:** the tracking card, the vault door, the line-up wall, LAST STOP, a newspaper, scales, a drawer, the EXPRESS van and a scooter.
- **The engine:** the series engine, driven by the narration (`film/engine.js`, `film/FILM.md`).
  - Nine sequences in `film/seq/`, every shot and sound cue anchored to a spoken word, planned beat by beat in `design/SEQUENCES.md`.
  - `film/told.js` holds the staging they share.
  - "You" is one switch, `ART.YOU` in `film/art.js`.
- **The sound:** the author's narration and five Lyria 3.5 takes in E-flat (sly for the journey, steadier for the steps, a warm close in the shop). Details are in `audio/README.md`.
  - The series' effects plus new ones, including the tracking ding at every stop.
  - Music about 15 dB under the voice, mastered for YouTube under −1.5 dBTP after encoding.
- **Reviews:** two independent reviews on a fixed rubric, each followed by a fix round:
  - preview 1 scored 7.55 and passed narrowly;
  - preview 2 scored 7.7 and passed, with nothing under 7;
  - its polish fixes are in the final (`design/REVIEW_preview1.md`, `design/REVIEW_preview2.md`).
- **Made by a team of agents** working in parallel on files each one owned (characters, sets, engine, sound, packaging, thumbnails), coordinated and reviewed by the orchestrator. The decisions settled with the author are in `design/DECISIONS.md`.

## Layout

| Path | What it is |
| --- | --- |
| `design/` | Brief, DECISIONS, SEQUENCES (the beat plan), the two reviews, `refs_seven_days/` (the author's style references) |
| `kit/` | `pov.js` (characters and props), `sets.js` (sets, screens, cards) |
| `film/` | Engine, shared staging (`told.js`), the nine sequences, player, `FILM.md`; `seq_youve_changed/` is kept for reference |
| `src/`, `frames/` | The casting and heroine sheets, character sheets, set tests, the thumbnails page, and their renders |
| `audio/` | Narration and word times (`vo/`), music takes (`score/`), effects (`sfx/`), sound map, README, CREDITS |
| `tools/` | Narration and word times, cue sheet, music, effects, mix, export, frames and strips, captions, shoot |
| `publish/` | Captions, chapters, titles, description, pinned comment |
| `thumbs/` | The three thumbnails and their sheet |
| `out/` | Renders and mixes (ignored by git) |

## Credits

- **Writing:** Osita Miles.
- **Narration:** the author's recording, `audio/vo/voice.mp3`. Who voices it is still to be confirmed for the credits.
- **Animation and mix:** Claude.
- **Music:** Lyria 3.5 (SynthID-watermarked).
- **Effects** (sources and licences in `audio/CREDITS.md`):
  - made in code with earshot, from public-domain recordings and CC0 instrument notes;
  - the series library.
- **Font:** Nunito (SIL Open Font Licence).
