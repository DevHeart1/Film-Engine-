# Firstborn in an African Home

*Firstborn in an African Home*, by Osita Miles. A 6:50 POV explainer for YouTube, animated entirely in code. It is the second video in the series and keeps the look of *What If You Said No to Everyone for 7 Days?*.

"You" are the firstborn in an African family, and the narrator walks you through the job you never applied for:
- born and hired;
- promoted at six, when a baby arrives;
- the teenage years of report cards and three career choices (the fourth is also doctor);
- the first salary and the family bank;
- managing every wedding's rice at thirty.

Then it turns sincere: the pressure is love said loudly. It ends on one thing you can do, and a call to your elder sibling.

## Watch

**The video:** `out/firstborn_1080p.mp4`.
- 1920×1080, 24 fps, 409.5 s: the 401.5 s narration and an 8 s end screen.
- Video: H.264 at CRF 18, capped at 12 Mbps.
- Audio: AAC 320 kbps stereo at −14 LUFS.
- Renders aren't in git; it was sent to the author.

**To rebuild it:**
1. `python3 tools/vo_edit.py` writes the narration (`out/vo/narration.wav`, the author's take used whole) and its word times (`audio/vo/words.json`, from Whisper; duplicates at window seams are dropped).
2. `node tools/cuesheet.js` places every named sound cue on the clock (`out/cuesheet.json`, 163 cues).
3. `uv run tools/build_mix.py` makes the mix (`out/mix/firstborn_mix.wav`, stems and `report.json`). Use `uv run` because the earshot venv lacks `pyloudnorm`.
4. `node tools/export.js out/firstborn_picture.mp4 --workers 4 --crf 18 --maxrate 12M --no-audio` renders the picture in about 10 minutes.
5. Mux the two: `ffmpeg -i out/firstborn_picture.mp4 -i out/mix/firstborn_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart out/firstborn_1080p.mp4`.

**Other files:**
- **Single frames:** `node tools/frame.js ALL <seconds | w:word> out.png` renders any moment; `out/strip_ALL.jpg` shows the whole film.
- **For upload** (`publish/`):
  - captions in `firstborn.en.srt` and `.vtt` (140 captions, rebuilt by `tools/make_captions.py`);
  - `chapters.txt`;
  - `titles.md`: 8 options, the top 3 paired with thumbnails;
  - `description.md`, with tags and credits;
  - `pinned_comment.md`.
- **Thumbnails** (`thumbs/`, drawn by `src/THUMB_youtube.html?v=a|b|c`), for YouTube's Test & Compare:
  - A, "CARRYING EVERYONE";
  - B, "CAN'T RESIGN";
  - C, "THE FAMILY BANK".

## How it is built

- **The look:** the kits of *What If You Said No* (`design/refs_seven_days/` holds the author's references), extended for this story.
  - **The hero:** unchanged, at the author's request. His younger ages (newborn, six, teenager) are the same design, smaller.
  - **The family:** a new family in the same style, drawn with warmth and dignity (`frames/SHEET_family*.png`): Mum and Dad (and younger versions of them for the early years), a sister and a brother at three ages, three aunties, two uncles, two cousins, and Mrs. Okafor's son.
  - **The sets** (`frames/SET_*.png`): a maternity ward, the family home, a kitchen, a kiosk, a classroom and a graduation stage, a party hall, a bank counter, a courtroom gag, a lab, a podium, a life path, and phone screens for the bank app and calls.
  - **The rigs:** `kit/pov.js` (`POV`) and `kit/sets.js` (`SETS`).
- **The engine:** the Claude Film engine, driven by the narration (`film/engine.js`, `film/FILM.md`).
  - Every shot and sound cue is anchored to a spoken word (`W('hired')`), so a re-timed take re-times the video.
  - There are ten sequences in `film/seq/`, planned beat by beat in `design/SEQUENCES.md`. `film/fb.js` holds the staging they share.
- **The sound:** the author's narration, with five Lyria 3.5 takes transposed into E-flat. Details are in `audio/README.md`.
  - Two comedy beds that alternate by chapter.
  - A party take for the weddings and naming ceremonies.
  - A fingerpicked guitar and kalimba bed for the honest part and the advice.
  - A closing take that lands its last chord on the end screen.
  - 68 cartoon-clean effects, panned to their place on screen.
  - Music ducked about 15 dB under the voice, mastered for YouTube.
- **Reviews:** two independent reviews on a fixed rubric, each followed by a fix round:
  - preview 1 scored 7.3 and failed;
  - preview 3 scored 7.8 and passed;
  - the eight polish fixes from the second review are in the final (`design/REVIEW_preview1.md`, `design/REVIEW_preview3.md`).
- **Made by a team of agents** working in parallel on files each one owned (characters, sets, engine, sound, packaging, thumbnails), coordinated and reviewed by the orchestrator. The decisions settled with the author are in `design/DECISIONS.md`.

## Layout

| Path | What it is |
| --- | --- |
| `design/` | Brief, DECISIONS, SEQUENCES (the beat plan), the two reviews, `refs_seven_days/` (the author's style references) |
| `kit/` | `pov.js` (characters and props), `sets.js` (sets, screens, cards) |
| `film/` | Engine, shared staging (`fb.js`), the ten sequences, player, `FILM.md` |
| `src/`, `frames/` | Character sheets, set tests, the thumbnails page, and their renders |
| `audio/` | Narration and word times (`vo/`), music takes (`score/`), effects (`sfx/`), sound map, README, CREDITS |
| `tools/` | Narration edit, cue sheet, music, effects, mix, export, frames and strips, captions, shoot |
| `publish/` | Captions, chapters, titles, description, pinned comment |
| `thumbs/` | The three thumbnails and their sheet |
| `out/` | Renders and mixes (ignored by git) |

## Credits

- **Writing:** Osita Miles.
- **Narration:** the author's recording, `audio/vo/voice.mp3`. Who voices it is still to be confirmed for the on-screen and description credits.
- **Animation and mix:** Claude.
- **Music:** Lyria 3.5 (SynthID-watermarked).
- **Effects** (sources and licences in `audio/CREDITS.md`):
  - made in code with earshot, from public-domain recordings and CC0 instrument notes;
  - Stable Audio (Stability AI Community Licence);
  - CC0 recordings from *One Too Many*.
- **Font:** Nunito (SIL Open Font Licence).
