# You've Changed

*You've Changed*, by Osita Miles. A 4:39 POV explainer for YouTube, animated entirely in code. It is the third video in the series, after *What If You Said No to Everyone for 7 Days?* and *Firstborn in an African Home*, and keeps their look.

You said no once, politely ("I can't do that this time. Sorry."), and now everyone says the same two words.

The video follows:
- the old you, answering a "small problem" at eleven at night;
- the four stages that follow the no: shock, guilt, the family committee, and the verdict ("You did not change. The ATM went offline.");
- what "you've changed" really means;
- the four groups people sort into;
- "Update installed. Please do not restart me.";
- three steps for saying no without a war;
- one boundary, with your phone finally on silent.

## Watch

**The video:** `out/youve_changed_1080p.mp4`.
- 1920×1080, 24 fps, 278.6 s: the 270.6 s narration and an 8 s end screen.
- Video: H.264 at CRF 18, capped at 12 Mbps.
- Audio: AAC 320 kbps stereo at −14 LUFS.
- Renders aren't in git; it was sent to the author.

**To rebuild it:**
1. `python3 tools/vo_edit.py` writes the narration (`out/vo/narration.wav`, the author's take used whole) and its word times (`audio/vo/words.json`). The word times come from `tools/whisper_words.py`.
2. `node tools/cuesheet.js` places every named sound cue on the clock (`out/cuesheet.json`, 182 cues).
3. `uv run tools/build_mix.py` makes the mix (`out/mix/youve_changed_mix.wav`, stems and `report.json`).
4. `node tools/export.js out/youve_changed_picture.mp4 --workers 4 --crf 18 --maxrate 12M --no-audio` renders the picture in about 8 minutes.
5. Mux the two: `ffmpeg -i out/youve_changed_picture.mp4 -i out/mix/youve_changed_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart out/youve_changed_1080p.mp4`.

**Other files:**
- **Single frames:** `node tools/frame.js ALL <seconds | w:word> out.png` renders any moment; `out/strip_ALL.jpg` shows the whole video.
- **For upload** (`publish/`):
  - captions in `youve_changed.en.srt` and `.vtt` (102 captions, rebuilt by `tools/make_captions.py`);
  - `chapters.txt`;
  - `titles.md`: 8 options, the top 3 paired with thumbnails;
  - `description.md`, with tags and credits;
  - `pinned_comment.md`.
- **Thumbnails** (`thumbs/`, drawn by `src/THUMB_youtube.html?v=a|b|c`): A "THE ATM WENT OFFLINE", B "YOU'VE CHANGED.", C "UPDATE INSTALLED". Run them in YouTube's Test & Compare under title 2.

## How it is built

- **The look:** the series' kits, extended for this story.
  - **Cast:** the author cast the ten roles from the series' own faces on `frames/SHEET_cameos.jpg`.
    - The hero plays Old You (sweat, slouch, phone glow) and New You (calm, upright).
    - The friend from *Seven Days* is the asker.
    - *Firstborn*'s aunties, Mum, uncles and cousins are the cameos.
    - The grown sister is the silhouette in the doorway.
  - **New poses** (`frames/SHEET_youve_changed.png`): sweat, a slouch, folded arms, a hand on the chest, a back view of every character, lying and sitting up in bed, a silhouette and a clean fade, and a set of small acting poses.
  - **New sets** (`frames/SET_youve_*.png`): a bedroom at night, an ATM, a doorway, theatre curtains, a beach dream bubble, seven phone screens and 21 cards.
- **The engine:** the series engine, driven by the narration (`film/engine.js`, `film/FILM.md`).
  - Twelve sequences and 91 shots in `film/seq/`, every shot and sound cue anchored to a spoken word, planned beat by beat in `design/SEQUENCES.md`.
  - `film/yc.js` holds the staging the sequences share.
- **The sound:** the author's narration and four Lyria 3.5 takes in E-flat. Details are in `audio/README.md`.
  - A cheeky bed, a stages bed, a steadier bed for the translation and the three steps, and a closing take.
  - Stop-downs after "Sorry." and "You did not change."
  - The series' effects plus 52 new ones.
  - Music about 15 dB under the voice, impacts about 9 dB under, mastered for YouTube.
- **Reviews:** two independent reviews on a fixed rubric, each followed by a fix round:
  - preview 1 scored 7.4 and failed;
  - preview 2 scored 7.7 and passed;
  - its polish fixes are in the final (`design/REVIEW_preview1.md`, `design/REVIEW_preview2.md`).
- **Made by a team of agents** working in parallel on files each one owned (characters, sets, engine, sound, packaging, thumbnails), coordinated and reviewed by the orchestrator. The decisions settled with the author are in `design/DECISIONS.md`.

## Layout

| Path | What it is |
| --- | --- |
| `design/` | Brief, DECISIONS, SEQUENCES (the beat plan), the two reviews, `refs_seven_days/` (the author's style references) |
| `kit/` | `pov.js` (characters and props), `sets.js` (sets, screens, cards) |
| `film/` | Engine, shared staging (`yc.js`), the twelve sequences, player, `FILM.md`; `seq_firstborn/` is kept for reference |
| `src/`, `frames/` | The cameo casting sheet, character sheets, set tests, the thumbnails page, and their renders |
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
  - CC0 recordings from *One Too Many*;
  - the series library.
- **Font:** Nunito (SIL Open Font Licence).
