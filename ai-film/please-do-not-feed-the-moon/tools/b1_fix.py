#!/usr/bin/env python3
"""Beat 1, take 1: the fixes that cost no credits.

    python3 tools/b1_fix.py out/beat1/B1_t1.mp4 out/beat1/B1_t1_fix1.mp4

What it does, and why (prompts/B1_first-beat.md, Takes):
  1. Shot 5 ends at 14.25 s instead of 16.625 s. From about 14.5 s he grins
     broadly while he fights the rod, against the performance arc (effort,
     not joy). Frames 342-398 go; the cut lands on shot 6's own cut.
  2. 19.67-39.40 s (shots 7-10 and the first half-second of shot 11): the
     generated sound plays string-like music there, and the film has no
     music. A first try that kept the original below 120 Hz under a drone
     with harmonics was heard as an engine and still carried low strings,
     so the whole stretch is now made here, nothing of the original kept.
     A second try with a pure 41 Hz tone and a sine whine was heard as a
     machine. Now it is noise only, shaped like weather: the hush as the
     sea goes flat at the cut to the top shot, a deep rumble (25-80 Hz)
     with a little body above it that breathes irregularly and grows
     (from a third of its full level, so the hush never reads as a dropout),
     wind singing in the taut line from shot 8 (a narrow band of noise near
     1.3 kHz), and a little air. It decays over 1.5 s under the start of
     shot 11 instead of stopping. A placeholder until the film's sound is
     designed; its level is set by BED_LUFS.
  3. Lowered by plain gain until the true peak is under -1 dBTP (about
     -1.7 dB). Nothing is compressed; the final mix sets the real level.
Everything else is the take as generated. Deterministic: the noise is seeded.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
FPS = 24
CUT_FROM, CUT_TO = 342, 399          # frames removed from shot 5: [342, 399)
BED_IN, BED_OUT = 19.6667, 39.40     # seconds in the original take (frame 472 on)
BED_LUFS = -27.0                     # integrated loudness of the bed
BED_TAIL = 1.5                       # seconds the bed decays under shot 11
XF_IN, XF_OUT = 0.020, 0.180         # crossfades into and out of the bed
XF_CUT = 0.030                       # crossfade at the shot 5 trim


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)


def loudness(path):
    """Integrated loudness (LUFS) of a wav, measured by ffmpeg."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
                          "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    line = [l for l in err.splitlines() if l.strip().startswith("I:")][-1]
    return float(line.split()[1])


def lowpass(x, hz, order=4):
    return sosfilt(butter(order, hz, "low", fs=SR, output="sos"), x, axis=0)


def bandpass(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x, axis=0)


def make_bed(n, n_body, rng):
    """n samples; the bed grows over the first n_body, the rest is its tail."""
    t = np.arange(n) / SR
    T = n_body / SR
    ramp = np.clip(t / T, 0, 1)

    def slow(hz, depth):                       # irregular slow movement, 1 +- depth
        x = lowpass(rng.standard_normal(n), hz, order=2)
        return 1 + depth * x / (np.abs(x).max() + 1e-9)

    def band(lo, hi, order=2):
        x = bandpass(rng.standard_normal((n, 2)), lo, hi, order)
        return x / (np.abs(x).max() + 1e-9)

    # pressure: deep rumble that breathes and grows, plus a little body above it
    rumble = band(25, 80) * ((0.3 + 0.7 * ramp ** 1.3) * slow(0.12, 0.3))[:, None]
    body = band(80, 220) * (0.35 * ramp ** 2 * slow(0.2, 0.4))[:, None]
    # the line singing: wind through a taut wire, a narrow band of noise, from shot 8
    sing = band(1290, 1335, order=3) * (np.clip((t - 5.3) / (T - 5.3), 0, 1) ** 1.5
                                        * slow(0.4, 0.5))[:, None]
    air = band(2000, 8000) * np.clip(t / 2.0, 0, 1)[:, None]
    return rumble * 0.6 + body * 0.25 + sing * 0.05 + air * 0.012


def main(src, dst):
    src, dst = Path(src), Path(dst)
    rng = np.random.default_rng(88)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        run("ffmpeg", "-y", "-i", str(src), "-vn", "-ac", "2", "-ar", str(SR),
            "-c:a", "pcm_f32le", str(tmp / "orig.wav"))
        _, a = wavfile.read(tmp / "orig.wav")
        a = a.astype(np.float64)

        # 2. the bed over shots 7-10, decaying under the start of shot 11
        i0, i1 = int(round(BED_IN * SR)), int(round(BED_OUT * SR))
        nb, nt = i1 - i0, int(BED_TAIL * SR)
        bed = make_bed(nb + nt, nb, rng)
        wavfile.write(tmp / "bed.wav", SR, bed[:nb].astype(np.float32))
        bed *= 10 ** ((BED_LUFS - loudness(tmp / "bed.wav")) / 20)
        g_orig = np.zeros(nb + nt)
        nin, nout = int(XF_IN * SR), int(XF_OUT * SR)
        g_orig[:nin] = np.cos(np.linspace(0, np.pi / 2, nin)) ** 2
        g_orig[nb - nout:nb] = np.sin(np.linspace(0, np.pi / 2, nout)) ** 2
        g_orig[nb:] = 1
        g_bed = np.ones(nb + nt)
        g_bed[:nin] = 1 - g_orig[:nin]
        g_bed[nb:] = np.cos(np.linspace(0, np.pi / 2, nt)) ** 2
        a[i0:i1 + nt] = a[i0:i1 + nt] * g_orig[:, None] + bed * g_bed[:, None]

        # 1. the shot 5 trim, with a short crossfade on the sound
        c0, c1 = CUT_FROM * SR // FPS, CUT_TO * SR // FPS
        nx = int(XF_CUT * SR)
        fade = np.linspace(0, 1, nx)[:, None]
        joint = a[c0 - nx:c0] * (1 - fade) + a[c1 - nx:c1] * fade
        a = np.concatenate([a[:c0 - nx], joint, a[c1:]])
        wavfile.write(tmp / "fixed.wav", SR, a.astype(np.float32))

        # 3. true peak to -1 dBTP by plain gain (nothing compressed or limited)
        err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(tmp / "fixed.wav"),
                              "-af", "ebur128=peak=true", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        tp = float([l for l in err.splitlines() if l.strip().startswith("Peak:")][-1].split()[1])
        ln = f"volume={min(0.0, -1.1 - tp):.2f}dB"

        vf = (f"[0:v]trim=start_frame=0:end_frame={CUT_FROM},setpts=PTS-STARTPTS[v1];"
              f"[0:v]trim=start_frame={CUT_TO},setpts=PTS-STARTPTS[v2];"
              f"[v1][v2]concat=n=2:v=1:a=0[v];[1:a]{ln},aresample={SR}[a]")
        run("ffmpeg", "-y", "-i", str(src), "-i", str(tmp / "fixed.wav"),
            "-filter_complex", vf, "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p",
            "-r", str(FPS), "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart",
            str(dst))
    print(dst)


if __name__ == "__main__":
    main(*sys.argv[1:3])
