# Visuals

## Look (current standard)
- Characters in a 3D toon world with ink outlines and high contrast.
- Rounder heads, normal hair, realistic eyes and mouths, small shadows, slightly thicker arms, human-shaped bodies (slimmer than real; men manlier, women with a figure), real fingers that can point, trousers that show properly.
- New cast per topic with era- and place-accurate clothes and hair. Researched settings.
- Eyes, ears, nose, hands, legs all behave naturally; blinking and eye darts.
- Mouth shapes and gestures match the words. Sitting and picking up follow real physics.
- Hands never break or pass into objects.
- Fast, lively, entertaining, like a film. The story must read with the sound off.

## Realistic places
The people stay cartoon, but the place around them can look real. Method, code and settings: realistic-environments.md. New characters: `claude-youtube/animated-stories/engine/beyond/README.md`.

## Engine blueprint (the first code was lost; the rebuilt engine is in claude-youtube/animated-stories/engine)
- three.js toon world; characters are canvas-drawn flat cards; Playwright + Chromium (swiftshader) renders frame by frame; ffmpeg encodes. Reference: github.com/mromidev/claude-animated-shorts (MIT).
- Per project: script.txt, voice.mp3, story.js (shots), sets.js (worlds), cast drawings, audio.py (cue table), sound/.
- Timing: 16 kHz mono, forced word alignment (pocketsphinx or whisper), loudness envelope, visemes. Picture follows the words.
- Tools to rebuild: render (chunks of ~100 frames, resumable), align, env, visemes, mix, deliver (clean/captions/QA), thumbnail screenshot, clip-through check, freeze/black detection, contact sheet.
- Shots: hook close-up at frame 0, wide reveal, two-shot, insert, reaction, payoff. Gestures eased over about 9 frames; nothing static.
- Captions: burned in, 1-3 bold words, spoken word highlighted yellow.
- With 2 CPU cores render one video at a time (use a lock). Parallel agents help write sets and code, not render; too many at once caused a restart.

## Look check before full render
Stills at each shot's middle and at transitions. Look for: signs or labels cut at the frame edge, lower bodies running off the frame, props over faces, hand poses that read as something else, tiny text, mirrored text, one-colour flash frames, characters through objects.
