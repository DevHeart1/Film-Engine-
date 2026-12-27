# Moving type demo

An 18.7-second vertical demo of the moving-type tools, by Obasi Peace: words that land on the voice, video playing inside a title that opens into the shot, words bent along a wave and an arc, a year that spins and locks. It uses the first lines of the *Animated Stories* voiceover about Jingle Bells. The lesson is `.claude/skills/cines-engine/references/moving-type.md`.

## Rebuild

```sh
pip install numpy scipy opencv-python-headless skia-python uharfbuzz soundfile
cd motion-graphics/moving-type-demo
python3 mix.py out/mix.wav
python3 film.py out/demo.mp4 out/mix.wav      # about 45 s on four cores; ends with the check of every word
python3 film.py --stills out/st 45 122 360    # single frames
```

## What is here

- `film.py`: the five scenes. Times are never typed in; every scene asks the voice.
- `mix.py`: voice, music, effects, master (−9.6 LUFS, true peak −1.8 dBTP after encoding).
- `audio/voice.mp3`: the first 18 s of the recording, copied without re-encoding. `audio/timing.json`: its word times (`word_times.py`).
- `audio/music.mp3`: "Jingle Bells" (James Lord Pierpont, 1857, public domain), arranged in code for the full video and played on the MuseScore General soundfont (MIT).
- `audio/sfx/`: effects made for the full video with earshot, and with ElevenLabs (`shake`, `jog`, `glide`, `crash`).
- `footage/ride.mp4`: the sleigh ride, rendered from the *Animated Stories* engine without its captions.

## Checked

45 of 45 words are on screen on the frame they are spoken, measured in the finished file. earshot: 23 of 23 in range. The voice sits within 4 ms of its place.
