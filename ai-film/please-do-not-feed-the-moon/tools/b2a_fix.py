#!/usr/bin/env python3
"""Beat 2, part A: the last 0.87 s cut off, where the boat's stern doubles. Costs no credits.

    python3 tools/b2a_fix.py out/beat2/B2A_t1.mp4 out/beat2/B2A_t1_fix1.mp4

From 29.25 s to the end (30.04 s) the rising boat shows two sterns side by side, a generation fault
(a frame-by-frame crop: one stern at 29.167 s, frame 700; two at 29.25 s, frame 702). The take keeps
frames 0-699 (700 frames, 29.167 s), a frame to spare, and ends on the bow rising under the hook, the boat whole.
The sound fades out over the last 20 ms so the cut to part B does not click. Picture re-encoded once
(libx264 CRF 14 slow, as beat 1's fix); sound AAC 256 kb/s.
"""
import subprocess
import sys

FRAMES = 700    # keep frames 0-699; the stern doubles by frame 702 (29.25 s)
FPS = 24
FADE = 0.020    # seconds of fade at the end


def main(src, dst):
    end = FRAMES / FPS
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src,
        "-map", "0:v", "-map", "0:a",
        "-vf", f"trim=end_frame={FRAMES},setpts=PTS-STARTPTS",
        "-af", f"atrim=end={end:.6f},asetpts=PTS-STARTPTS,afade=t=out:st={end - FADE:.6f}:d={FADE:.3f}",
        "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dst,
    ], check=True)
    print(dst)


if __name__ == "__main__":
    main(*sys.argv[1:3])
