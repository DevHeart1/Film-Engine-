# Moving type: words that act, on the voice

How to make the words themselves the motion graphics: each word landing as it is spoken, video playing inside a title that then opens into the shot, words bending along a path, numbers that spin and lock. The engine is **Cinetic Studio 3.1** (Leonxlnx, MIT), shipped whole in `scripts/cinetic/`. On top of it sits `scripts/moving_type.py`, which sets it up the way these films work: tall frames, 30 fps, thick outlined letters, yellow on the spoken word, a voice that is never touched. The rules come from Cinetic's own guide and from the *Animated Stories* Shorts.

Worked example, with everything needed to rebuild it: `motion-graphics/moving-type-demo/` (18.7 s, 45 words, every effect below).

Contents: 1 When to use it · 2 Set up · 3 Word times · 4 The pieces · 5 Video inside a word · 6 Words on a path · 7 Each word on the voice · 8 Changes between pictures · 9 What makes it good · 10 Where we differ from Cinetic · 11 Sound · 12 Check it · 13 Mistakes already made

## 1. When to use it

| The moment | Use |
| --- | --- |
| A hook, a title, a year, a name, a punchline: the words are the point | Moving type (this page) |
| Someone acts or something is shown while the voice explains it | The film's own pictures, with `Captions` from here or the captions in `claude-youtube.md` §5 |
| Supers, route bars, data cards, end cards for a client | Graphics pages, `motion-graphics.md` §4. Its rule "no overshoot on type" holds there, not here |

One long stretch of words is tiring. Use moving type for a passage of 2 to 6 seconds, then give the picture back. **Never show the same words twice:** while kinetic type is on, the captions are off (`Captions(off=[(start, end)])`).

## 2. Set up

```sh
pip install numpy scipy opencv-python-headless skia-python uharfbuzz pocketsphinx   # soundfile too, for the demo's mix
```

ffmpeg must be on the path. No browser, no GPU, no network. The typeface is Montserrat ExtraBold (`assets/fonts/`); pass `Film(face='Other.ttf')` for another. It must be a TTF or OTF: a WOFF2 has to be converted first (`fontTools`, `font.flavor = None`).

## 3. Word times

```sh
python3 .claude/skills/cines-engine/scripts/word_times.py voice.mp3 script.txt timing.json
```

This lines the script up with the recording and writes when each word starts and ends. Use it in preference to a transcript's own word times. On the demo's voice, at the places where the sound plainly starts after a pause, it was between 0 and 2 frames early and never late, while a transcription service was 1 to 3 frames late on the same words. A word that is slightly early looks right; a late one looks broken.

- Words missing from its dictionary stop it with a list. Add them to `EXTRA` in the script with their sounds.
- `Voice('timing.json')` also reads a Whisper list of `{word, start, end}`.
- To set a few starts by ear, open `scripts/cinetic/assets/phrasing.html` in a browser, add the recording, and drag the words onto the waveform. **Copy Python** gives the frames (it counts 60 per second). It works offline and sends nothing.
- The voice is read, never changed. No stretching, no cutting to fit a graphic. If a graphic needs more time, it starts earlier.

## 4. The pieces

```python
import sys; sys.path.insert(0, '.claude/skills/cines-engine/scripts')
from moving_type import *

film  = Film()                                   # 1080x1920, 30 fps.  Film((1920, 1080), 24) for a wide film
voice = Voice('motion-graphics/moving-type-demo/audio/timing.json')
hook  = Say(film, voice, 'Ever noticed that Jingle Bells', ['Ever noticed that', 'JINGLE', 'BELLS'], width=700)
caps  = Captions(film, voice, y=1300, off=[(0, voice.at('never'))])

def scene(canvas, t):                            # t in seconds; draw the whole frame every time
    canvas.clear(RED)
    if t < voice.at('never'): hook.draw(canvas, t)
    caps.draw(canvas, t)

film.still(scene, 1.5, 'out/look.jpg')           # look first
film.render(scene, 'out/type.mp4', 4.6)          # audio='mix.wav' to add the sound
report(film.check('out/type.mp4', scene))        # did every word land on its frame?
```

- `Say` places rows of words. With `width=` each row is stretched to the same width, so short rows become the big ones. Make sure the big one is the word that matters: keep "that", "a" and "the" in a row with their neighbours. Every word is whole on its first frame, a little large and low, and settles in about four frames.
- `Ride`, `Window`, `Reel` and `Captions` are below. `ink(canvas, path, colour)` draws any shape in the house look: flat colour, round dark outline, hard drop.
- For your own movement of a word's letters, take `say.words[n]['letters']`, move each with `moved(...)`, and tell the checker where they should be with `film.expect(word, seconds, path)`.
- `film.blur(start, seconds, samples)` adds motion blur to a fast move: 16 samples for a wipe across the frame, 10 for a word landing. Everything else renders once and stays sharp.
- `film.layer(scene, 'type.mov', seconds)` writes the type alone on a transparent ground, to lay over a finished video with ffmpeg's `overlay`. Do not draw a background in that scene, and tag the video under it as bt709 or the yellow shifts.
- It stops you when: words on screen are not what the voice says; a row leaves the part of a phone screen that apps leave free (120 px each side, 270 top, 420 bottom); a number is too wide. Fix the copy or the layout. Do not switch the guard off.

About 45 s to render and check 19 s of tall video on four cores.

## 5. Video inside a word

```python
title = Say(film, voice, 'One Horse Open Sleigh', ['ONE', 'HORSE', 'OPEN', 'SLEIGH'], top=578, width=838)
with ft.clip('ride.mp4', 0, 250, max_mib=2400) as clip:         # frames 0 to 249, unpacked to a temporary file
    window = Window(title, clip, start=title.start, open=voice.end('Sleigh') - .1, seconds=.4, through='SLEIGH',
                    focus=(.49, .635), pin=(.5, .545), zoom=1.3)
    # in the scene, after the page:   full = window.draw(canvas, t)      True once the video fills the frame
```

The video stands still behind the page and the letters are holes in it. At `open` we go through the thickest stroke of one word until that stroke is the whole frame, so the title *becomes* the shot, with no cut. After that, draw with `window.picture(canvas, t)`.

- **Put the subject behind the letters.** `focus` is the point of the video to show, `pin` is where on the frame it goes, `zoom` enlarges it. The first version of the demo had empty sky behind two of its four words and read as plain blue type.
- Thick capitals, few letters, 0.35 or more of the frame's height in total. Thin type shows nothing.
- The page needs to contrast with the video: a pale page for a night scene, a dark one for snow.
- The word must be read before it opens: leave it whole for at least 12 frames.
- `max_mib` guards the disk: a tall 1080 clip takes about 8 MB a frame, 2 GB for 250 frames. Trim to what is shown, or pass `width=720`.
- Other ways in, for when a stroke is wrong: open from the hole of an O (`Placed.opening()`), or let a circle grow out of a letter (Cinetic's `references/tools.md`, "Play footage through type").

## 6. Words on a path

```python
line = Ride(film, voice, 'AN AMERICAN', 112)
line.draw(canvas, t, wave(-400, 1480, 590, 44, 1050, t * .55), distance)        # a wave that moves: the words ride it
line.draw(canvas, t, arch(540, 1690, 1330), distance)                            # an arc over something round
```

Every letter turns with the curve and keeps its spacing; each word drops onto the line as it is spoken. The curve is a list of points and may change every frame. `distance` is where the middle of the line sits along it: animate it and the words travel (the demo throws its four arcs off the screen this way).

- **The path should be a thing in the story:** a stave, a road, the edge of the Earth, a rope, a river. A curve that is only decoration weakens the line.
- Keep it gentle. The tightest bend should be wider than about three letters, or the tops of the letters collide. For a wave, height 44 on a length of 1050 is lively and still readable.
- Two or three words to a line. A long sentence on a curve is a puzzle.
- If the word is printed on the surface rather than standing on it (a flag, a ribbon), use `g.Ribbon` with `g.Flex`: `scripts/cinetic/references/graphic-tools.md`.

## 7. Each word on the voice

`Say`, `Ride`, `Reel` and `Captions` all take their times from the voice. For anything else, ask it:

```python
voice.at('snowbank')              # when it starts, in seconds          voice.at('Not once', after=3.5)   the first one after 3.5 s
voice.end('fifty-seven')          # when it ends                        voice.find('eighteen fifty seven')   every word with its times
```

- **Let the word cause the change.** "Not" lands on CHRISTMAS and knocks its letters into the snow. "Eighteen" stops two drums. "Snowbank" is the crash. Switch the words off in your head: does something still happen? If not, it is only a caption.
- A transition must be *finished* when its first word is spoken. Start it 5 or 6 frames before.
- `Reel(film, '1857', size, y, [t18, t18, t50, t7], start)` spins and locks each digit on its own word. Give it something else that travels with it, like the ruler of years.

## 8. Changes between pictures

From `scripts/cinetic/scripts/fx.py` (tried here on tall frames, about 0.04 s each; all take two finished pictures as arrays):

| Move | Good for |
| --- | --- |
| `fx.Halftone(order, cell=26, spread=.2)` with `fx.matte` | Comic print dots sweeping across; suits the cartoon look |
| `fx.bands(a, b, t, cuts=[...])` | Strips sliding at different speeds; a chart, a shelf, a list |
| `fx.split(a, b, t, axis='y', bend=.3)` | One picture opening along a curved seam to show another |
| `fx.coarse_cut(a, b, t, origin=, cell=)` | Big pixels, for computers, games, "zoom and enhance" |

More, with the reason for each: `scripts/cinetic/references/effects.md`. See them move: `python scripts/cinetic/scripts/fx_preview.py --html moves.html`. One word turning into another (`g.Morph`, `g.Rewrite`, `g.Slot`, `kt.SharedText`): `references/graphic-tools.md` in the same folder.

Pick one that repeats the story's own action. Something should carry across the cut: a colour, a direction, a shape, the place the eye was already looking.

## 9. What makes it good

- **Two clocks.** The background and the objects move fast and all the time. The phrase being read holds still for about 0.9 to 1.6 s. That is how it is lively and still readable.
- **One place to read.** The next words appear near the last ones. If two things move at once, only one of them is text.
- **The first frame is already a picture** (the demo opens on two swinging bells), and something visibly *happens* inside two seconds.
- **Fill the tall frame.** Weight around the middle, nothing empty in the bottom 40 %: ground, snow, a ruler, a crowd.
- **Real weight.** Things that fall speed up, bounce once, small, and stay where they land. Hanging things swing and die down. Neighbours swing a little after each other, or they collide.
- **A change of colour for each thought**, strong flat grounds, dark outlines, so it reads on a small phone in daylight.
- **Sound off.** Watch it silent. The story should survive.
- **Different every time.** The pieces repeat; the idea, the objects, the colours and the layout must not. A new video in the same red with the same bells is a failure.

## 10. Where we differ from Cinetic

Its guide is written for software launch films. Take its method, not its taste. When its files and this page disagree, this page wins.

| Cinetic says | Here |
| --- | --- |
| 1920×1080 at 60 fps | The job's own format: 1080×1920 at 30 for Shorts, 24 for films |
| Regular or medium sans, no heavy poster faces, one small centred line; `kt.title` and `lt.caption` refuse bold type | Heavy outlined type, often stacked and large. `moving_type.py` uses `lt.shape`, which has no such limit |
| No outlines, no bounce | Dark outline and drop; a small landing |
| −14 to −15 LUFS | Shorts by *Animated Stories*: −9.7 LUFS, true peak under −1.3 dBTP. Everything else: `sound.md` §8 |
| Licensed music | The author's music, or generated and written scores |
| The product's own mark in the film | No brand logos unless the brand is the client |

## 11. Sound

The sound rules are in `sound.md`; for type in particular:

- Not every word gets a sound. In the demo about a third do: the ones that *do* something.
- Give the opening of the title and the biggest hit clearly more than the rest, with a low thump under them. The first mix had everything at one level, and earshot said no moment stood out.
- Keep effects off the first consonant of a word that matters: "Jingle" was hard to hear under its own bells until they moved 0.1 s later and 7 dB down.
- `mix.py` in the demo shows the whole chain, with every effect timed from `film.py`'s own clock, so picture and sound cannot drift apart.

## 12. Check it

1. Stills of every busy moment before rendering: `film.still`. Then a strip of consecutive frames across each transition.
2. `report(film.check(movie, scene))` reads the finished file back and measures, for each word, how much of its ink is there on its frame and one frame early. All must say `ok`. It also lists words that were spoken and never drawn.
3. `python scripts/cinetic/scripts/tempo.py movie.mp4 --out pace.json --tail 0.7` names the weakest seconds. Go and look at them. It is a pointer, not a score.
4. `python scripts/cinetic/scripts/review.py movie.mp4 --fps 30 --size 1080x1920 --out proof --max-peak -1.3` checks frame count, colour tags, loudness and peaks, and draws an overview sheet.
5. earshot `critique` on the final file, without `--fast`, before it is sent.
6. On a phone-sized picture, with the sound off.

## 13. Mistakes already made

- **Words late because the page was still arriving.** Three were, in the first cut. Transitions now end on the word, and the checker catches it.
- **Words missing altogether:** "It was" were spoken while the title was still opening. Draw the next words over the end of the move.
- **Letters swinging into each other.** Give the row `tracking=.05` and offset each letter's swing slightly from the last.
- **Dark corners in a shake or a tilt.** A turned picture no longer covers the frame. `cover(film.size, angle, cx, cy)` gives the zoom that does.
- **Stripes instead of blur** in a fast wipe: too few samples.
- **A checker that was fooled** by other things moving behind the word. It now looks for the word's own colour in the word's own shape.
