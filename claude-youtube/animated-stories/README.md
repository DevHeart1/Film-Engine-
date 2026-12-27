# Animated Stories by Peace Obasi

Animated cartoon history Shorts (1080x1920) for YouTube Shorts, TikTok and Instagram Reels: @SomewhereSomeoneStories.

## Start here
Read `HANDOVER.md`. The working rules are in the skill at `.claude/skills/animated-stories-by-peace-obasi/`.

## Layout
| Path | What it is |
| --- | --- |
| `HANDOVER.md` | Standing rules, status, captions, lessons |
| `scripts/` | Voiceover scripts |
| `audio/` | Voiceovers and music |
| `casts/`, `thumbnails/`, `topics/` | Cast sheets, thumbnail, topic banks |
| `engine-reference/` | The simple base pipeline |
| `engine/web/` | The rebuilt engine: `toon.js` draws the people, `engine.js` the 3D toon world, ink lines, focus blur and cameras, `kit.js` rooms, houses, candles and gifts |
| `engine/web/real.js` | Realistic places: scanned surfaces, real sky and sun, water, plants, fire. Guide: `realistic-environments.md` in the skill |
| `engine/beyond/real-human.js` | Realistic people who walk and talk to a finished voiceover. Guide: `engine/beyond/REAL-PEOPLE.md`. Test clip: `projects/real-talk` |
| `engine/beyond/` | The new character rig on Beyond-Engine. Read its README first |
| `engine/tools/` | `align.py` (word and mouth timing from a voiceover), `render.mjs` (frames), `snap.mjs` (screenshot of a page) |
| `projects/real-places/` | Two worked realistic places with a new-style person |
| `projects/rig-test/`, `projects/rig-sheet/` | Test clip and close-up sheet for the new rig |
| `projects/christmas-trees/`, `projects/xmas/` | Cast, sets and word timing for the two videos in progress |

## Status, 24 December 2026
The old engine was lost when its workspace was wiped; `engine/` is a new one, still in progress.

| Part | Christmas Trees | Xmas |
| --- | --- | --- |
| Word and mouth timing | done | done |
| Cast | drawn | drawn |
| Sets | 14 built, one test still drawn in each | not started |
| Shots (`story.js`) | not started | not started |
| Effects, mix, captions, thumbnail | not started | not started |

Neither video can be rendered until its `story.js` exists. The mix, caption and delivery tools still have to be written.

## Run it
Needs Node 22, Playwright with Chromium, ffmpeg, and Python with `numpy` and `pocketsphinx`. From this folder:

```bash
python3 engine/tools/align.py audio/voiceovers/Xmas.mp3 scripts/xmas.txt projects/xmas/timing.json
node engine/tools/snap.mjs "/engine/web/sheet.html?cast=/projects/xmas/cast.js&cols=5&cw=390&ch=500" out/cast.png 1950 1500
node engine/tools/render.mjs christmas-trees out/stills mids --s 0.5   # once story.js exists
python3 engine/tools/scans.py                                           # once per workspace: fetch the scanned surfaces and skies
node engine/tools/render.mjs real-places out/real "104,300"            # needs the rig files too, see engine/beyond/README.md
```
