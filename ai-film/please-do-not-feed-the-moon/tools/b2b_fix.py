#!/usr/bin/env python3
"""Beat 2, part B: shot 21 made silent, as the plan asks. Costs no credits.

    python3 tools/b2b_fix.py out/beat2/B2B_t1.mp4 out/beat2/B2B_t1_fix1.mp4

Shot 21 (the empty sea, from the cut at 4.0 s) is "absolute silence" in
SHOTS.md and in the prompt. The generated sound runs on under it: a sea bed
and what a listening check called a soft synth pad, fading from about -24 to
-40 LUFS momentary. Here the sound fades out over the last 20 ms before the
cut, so the cut does not click, and is silent from 4.0 s to the end. The
picture is copied untouched (480p; edit/assemble.py scales it to 720p).
"""
import subprocess
import sys

CUT = 4.0      # seconds: the hard cut from shot 20 to shot 21 (scene detection: 4.0)
FADE = 0.020   # seconds of fade before the cut


def main(src, dst):
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src,
        "-map", "0:v", "-map", "0:a", "-c:v", "copy",
        "-af", f"afade=t=out:st={CUT - FADE:.3f}:d={FADE:.3f}",
        "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dst,
    ], check=True)
    print(dst)


if __name__ == "__main__":
    main(*sys.argv[1:3])
