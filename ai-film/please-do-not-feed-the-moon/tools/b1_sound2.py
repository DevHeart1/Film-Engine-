#!/usr/bin/env python3
"""Beat 1's sound, version 2: the music stripped out of the generated sound itself. Costs no credits.

    python3 tools/b1_sound2.py out/beat1/B1_t1.mp4 out/beat1/B1_t1_sound2.f32

Writes raw 48 kHz stereo float32 (f32le) on beat 1 fix 1's clock (frames [342, 399) of the take
removed, 1024 frames), for tools/fix2.py to use in place of fix 1's sound.

Why: fix 1 (tools/b1_fix.py) replaced 19.67-39.40 s of the take, where the generated sound carried
strings and a swell, with a bed made in code. The sound review of cut v2 found that the bed reads as
a synth pad (four listens out of four: "synthesizer pad", "sci-fi", "an electronic tone"), is fully
decorrelated where everything else is near-mono, and has no water, wood or rope events for 19.7 s
under shots 7-10. The reviewer tested a better source: the take's own sound with its tonal part
taken out by harmonic/percussive separation. Listened to, the residual had "no music... natural
(sloshing, splashing, creaking of hull and rigging)".

How:
  1. The take's sound, 48 kHz stereo.
  2. Harmonic/percussive separation over 19.67-39.40 s (0.5 s margin each side for the STFT's
     edges): STFT 4096 Hann, hop 1024; harmonic = median over 31 frames in time (0.66 s), percussive
     = median over 17 bins in frequency (about 200 Hz); soft mask P^2/(H^2+P^2), per channel. The
     residual (the percussive/noisy part) replaces the take's sound there, with 50 ms raised-cosine
     crossfades at both ends (the two differ only by the tonal part, so the joins are seamless).
  3. The residual's last 5 s (34.40-39.40 s in the take) sound "phasey, metallic gurgling" in the
     separation: over them it blends, by a 1 s ramp, into the same residual low-passed at 2 kHz
     (4th-order Butterworth, zero phase), then back to full band in the 50 ms crossfade at 39.40.
  4. The hush after the float goes down: -6 dB over 19.67-23.37 s (cut v2 17.29-21.0 s), 0.5 s ramps.
  5. Frames [342, 399) removed, as in fix 1, with a 30 ms crossfade.
No level normalising here: edit/assemble.py sets the programme's levels.
"""
import subprocess
import sys

import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import butter, istft, sosfiltfilt, stft

SR = 48000
SPF = SR // 24
CUT_FROM, CUT_TO = 342, 399        # frames removed in fix 1 (shot 5's grin)
T0, T1 = 19.6667, 39.40            # the stretch whose generated sound had music (take time)
PAD = 0.5                          # seconds of margin for the separation
XF = 0.050                         # crossfade into and out of the residual
LP_FROM, LP_RAMP, LP_HZ = 34.40, 1.0, 2000.0
HUSH = (19.6667, 23.375, -6.0, 0.5)
XF_CUT = 0.030


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "2", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def residual(x):
    out = np.zeros_like(x)
    for c in range(x.shape[1]):
        _, _, Z = stft(x[:, c], SR, window="hann", nperseg=4096, noverlap=3072)
        S = np.abs(Z)
        H = median_filter(S, size=(1, 31))
        P = median_filter(S, size=(17, 1))
        mask = P ** 2 / (H ** 2 + P ** 2 + 1e-12)
        _, y = istft(Z * mask, SR, window="hann", nperseg=4096, noverlap=3072)
        out[:, c] = y[:len(x)]
    return out


def ramp(n):
    t = (np.arange(n) + 0.5) / n
    return 0.5 - 0.5 * np.cos(np.pi * t)


def main(src, dst):
    a = decode(src)
    n_take = len(a)
    i0, i1 = int(round((T0 - PAD) * SR)), int(round((T1 + PAD) * SR))
    r = residual(a[i0:i1])

    # 3. blend the last 5 s toward a 2 kHz low-pass of the residual
    lp = sosfiltfilt(butter(4, LP_HZ, fs=SR, output="sos"), r, axis=0)
    w = np.zeros(len(r))
    k0, k1 = int(round((LP_FROM - (T0 - PAD)) * SR)), int(round((LP_FROM + LP_RAMP - (T0 - PAD)) * SR))
    w[k0:k1] = ramp(k1 - k0)
    w[k1:] = 1.0
    r = r * (1 - w)[:, None] + lp * w[:, None]

    # 2. splice the residual in with crossfades at both ends
    env = np.zeros(n_take)
    s0, s1 = int(round(T0 * SR)), int(round(T1 * SR))
    h = int(round(XF * SR))
    env[s0 - h:s0 + h] = ramp(2 * h)
    env[s0 + h:s1 - h] = 1.0
    env[s1 - h:s1 + h] = 1 - ramp(2 * h)
    full_r = np.zeros_like(a)
    full_r[i0:i1] = r
    b = a * (1 - env)[:, None] + full_r * env[:, None]

    # 4. the hush
    t0, t1, db, rr = HUSH
    g = np.zeros(n_take)
    j0, j1, m = int(round(t0 * SR)), int(round(t1 * SR)), int(round(rr * SR))
    g[j0:j1] = db
    g[j0:j0 + m] = db * ramp(m)
    g[j1 - m:j1] = db * (1 - ramp(m))
    b *= (10 ** (g / 20))[:, None]

    # 5. remove frames [342, 399), as fix 1, with a crossfade
    e, s = CUT_FROM * SPF, CUT_TO * SPF
    hc = int(round(XF_CUT * SR / 2))
    f = ramp(2 * hc)[:, None]
    out = np.vstack([b[:e - hc], b[e - hc:e + hc] * (1 - f) + b[s - hc:s + hc] * f, b[s + hc:]])
    out = out[:1024 * SPF]
    if len(out) < 1024 * SPF:
        out = np.vstack([out, np.zeros((1024 * SPF - len(out), 2))])
    out.astype(np.float32).tofile(dst)
    print(f"{dst}: {len(out) / SR:.3f} s, peak {np.max(np.abs(out)):.3f}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
