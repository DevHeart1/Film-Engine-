#!/usr/bin/env python3
"""Fix 2: the free fixes agreed after the independent reviews of cut v2. Costs no credits.

    python3 tools/fix2.py            # all three parts
    python3 tools/fix2.py b2a        # one part: beat1, b2a or b2b

Three reviewers looked at cut v2 independently: picture and story, frame-by-frame faults, and sound.
This script makes the post fixes they agreed on (or that one found and the others did not dispute),
part by part, from the parts' own files, so edit/assemble.py can join them as before. Frame numbers
below are each part's own (24 fps); "cut" times are cut v2's.

Each part is rebuilt from kept frame ranges (a hard cut at every removed range), with an optional
crop-and-zoom on a range, an optional scale and sharpen, and optional sound replacements. Sound:
decoded to 48 kHz float, cut at the same frames (2000 samples a frame) with a 10 ms raised-cosine
crossfade across each internal cut, made from the samples on both sides, so the length stays exact.
Picture re-encoded once: libx264 CRF 14 slow yuv420p; sound AAC 256 kb/s.

Beat 1 (from out/beat1/B1_t1_fix1.mp4):
  - 118-123 removed: in the cast, the float passes through his head and shoulder (cut 4.917 s); at
    123 it still shows, faint, at the left edge. Shot 03 now starts at 124, the float out of frame.
  - 390-414 removed: the reel insert, shot 06, holds 3 s with nothing moving; now 2 s.
  - 875-898 removed: he laughs, eyes squeezed shut, at the head of shot 11 (cut 36.458 s); the plan
    has him never grinning. The shot now starts on his strained brace.
Sound, from the sound review (cut v2 failed it: 3.2 of 5):
  - beat 1: tools/b1_sound2.py's track replaces fix 1's (the music stripped out of the take's own
    sound instead of fix 1's bed, which read as a synth pad); three transients -5 dB over 100 ms
    (6.61, 10.30, 39.97 s); edit/assemble.py then raises beat 1 by 4 dB (it was 8 LU under beat 2).
  - part A: four transients -5 dB (12.91, 13.81, 17.18, 24.50 s in the take) and three sustained
    peaks -3 dB (17.53-18.93, 25.83-26.73, 27.83-29.17 s); under the eye (23.9-27.1 s) the steady
    tonal part, heard as a brass "braam" swell, -12 dB by harmonic/percussive separation.
  - part B: a 196 Hz tone and its octave -10 dB (Q 20) under shot 20; part A's own sound after its
    last kept frame (29.17-29.77 s of the take) runs on under part B's start, fading out over 0.6 s,
    so the creaking does not stop dead at the cut.
Part A (from out/beat2/B2A_t1.mp4, the untrimmed take):
  - 0-71 removed, all of shot 12, at the author's word (13 December: "CUT out 00:42 to 00:45... its
    not needed", cut v2's 42.667-45.667 s). Its wide showed his small float bursting out of the sea on a
    line still tied to his rod, so the moon took it twice; its moon close-up showed the float sinking
    into the seam, which she found weird, "as if he just swallowed it... It should just disappear".
    Part A now opens on shot 13, him at rest, straight after beat 1's last frame.
  - 620-625 removed: during the eye's pull-out the lids close and reopen (a morph, read as a reset);
    the zoom carries on with the eye open.
  - 677-681 removed: a blurred morph from underwater to the surface (a ghost of the boat).
  - 682-699 cropped to x 0-960, y 90-630 and scaled to 1280x720: frames out the giant float hanging
    on a second line with a small extra hook beside the giant hook; the boat, the man, the hook and
    the knot stay.
  - 700- removed, as in fix 1: the boat's stern doubles.
Part B (from out/beat2/B2B_t1_fix1.mp4, shot 21 already silent):
  - 0-22 removed: the boat's doubled stern carries on into the first 0.96 s; one stern from 23.
  - scaled from 854x480 to 1280x720 (Lanczos) and lightly sharpened (unsharp 5:5:0.5), as it was
    visibly softer than part A at the cut.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import istft, sosfiltfilt, stft

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 24
SR = 48000
SPF = SR // FPS          # samples a frame
XF = 0.010               # seconds each side of an internal cut

PARTS = {
    "beat1": dict(
        src="out/beat1/B1_t1_fix1.mp4", dst="out/beat1/B1_t1_fix2.mp4",
        drop=[(118, 124), (390, 415), (875, 899)],
        audio="out/beat1/B1_t1_sound2.f32",           # tools/b1_sound2.py: the music stripped out
        aops=[("gain", t - 0.04, t + 0.06, -5.0, 0.02) for t in (6.61, 10.30, 39.97)],
    ),
    "b2a": dict(
        src="out/beat2/B2A_t1.mp4", dst="out/beat2/B2A_t1_fix2.mp4",
        drop=[(0, 72), (620, 626), (677, 682), (700, None)],
        crop=[(682, 700, (0, 90, 960, 630))],
        aops=[("gain", t - 0.04, t + 0.06, -5.0, 0.02) for t in (12.913, 13.813, 17.183, 24.503)]
        + [("gain", t0, t1, -3.0, 0.08) for t0, t1 in ((17.533, 18.933), (25.833, 26.733), (27.833, 29.167))]
        + [("hpss", 23.9, 27.1, -12.0, 0.15)],
    ),
    "b2b": dict(
        src="out/beat2/B2B_t1_fix1.mp4", dst="out/beat2/B2B_t1_fix2.mp4",
        drop=[(0, 23)],
        post="scale=1280:720:flags=lanczos,unsharp=5:5:0.5:5:5:0.0",
        aops=[("eq", 0.958, 4.0, [(196, -10, 20), (392, -10, 20)], 0.1),
              ("overlay", "out/beat2/B2A_t1.mp4", 29.1667, 29.7667, 0.9583)],
    ),
}


def frame_count(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
                          "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout
    return int(out.strip())


def keep_ranges(n, drop):
    """Frame ranges [a, b) kept, from the frames [0, n) less the dropped ranges."""
    drop = sorted((a, n if b is None else b) for a, b in drop)
    keep, at = [], 0
    for a, b in drop:
        if a > at:
            keep.append((at, a))
        at = max(at, b)
    if at < n:
        keep.append((at, n))
    return keep


def split_for_crops(keep, crops):
    """Split kept ranges at crop boundaries; each piece carries its crop box or None."""
    out = []
    for a, b in keep:
        cuts = {a, b}
        for ca, cb, _ in crops:
            cuts.update(x for x in (ca, cb) if a < x < b)
        edges = sorted(cuts)
        for x, y in zip(edges, edges[1:]):
            box = next((bx for ca, cb, bx in crops if ca <= x and y <= cb), None)
            out.append((x, y, box))
    return out


def decode_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "2", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def peaking(f0, db, q):
    """RBJ peaking-EQ biquad as one second-order section."""
    A = 10 ** (db / 40)
    w0 = 2 * np.pi * f0 / SR
    al = np.sin(w0) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w0), 1 - al * A])
    a = np.array([1 + al / A, -2 * np.cos(w0), 1 - al / A])
    return np.hstack([b / a[0], a / a[0]])[None, :]


def window(n, t0, t1, rr):
    """0..1 over the samples: 1 inside [t0, t1], raised-cosine ramps of rr seconds outside it."""
    w = np.zeros(n)
    m = int(round(rr * SR))
    i0, i1 = max(0, int(round(t0 * SR))), min(n, int(round(t1 * SR)))
    w[i0:i1] = 1.0
    r = 0.5 - 0.5 * np.cos(np.pi * (np.arange(m) + 0.5) / m) if m else np.zeros(0)
    lo = max(0, i0 - m)
    w[lo:i0] = r[m - (i0 - lo):]
    hi = min(n, i1 + m)
    w[i1:hi] = r[::-1][:hi - i1]
    return w


def tonal_down(x, db):
    """Harmonic/percussive separation (as tools/b1_sound2.py): the steady tonal part turned down by db."""
    out = np.zeros_like(x)
    g = 10 ** (db / 20)
    for c in range(x.shape[1]):
        _, _, Z = stft(x[:, c], SR, window="hann", nperseg=4096, noverlap=3072)
        S = np.abs(Z)
        H = median_filter(S, size=(1, 31))
        P = median_filter(S, size=(17, 1))
        mp = P ** 2 / (H ** 2 + P ** 2 + 1e-12)
        _, y = istft(Z * (mp + g * (1 - mp)), SR, window="hann", nperseg=4096, noverlap=3072)
        out[:, c] = y[:len(x)]
    return out


def apply_ops(a, ops):
    """Sound fixes in the source's own time, before the cuts: gains, EQ, an overlay."""
    a = a.astype(np.float64)
    for op in ops:
        if op[0] == "gain":                    # ("gain", t0, t1, dB, ramp)
            _, t0, t1, db, rr = op
            a *= (10 ** (db * window(len(a), t0, t1, rr) / 20))[:, None]
        elif op[0] == "eq":                    # ("eq", t0, t1, [(Hz, dB, Q), ...], ramp); zero phase
            _, t0, t1, bands, rr = op
            y = a.copy()
            for f0, db, q in bands:
                y = sosfiltfilt(peaking(f0, db / 2, q), y, axis=0)   # two passes: half the gain each
            w = window(len(a), t0, t1, rr)[:, None]
            a = a * (1 - w) + y * w
        elif op[0] == "hpss":                  # ("hpss", t0, t1, dB on the tonal part, ramp)
            _, t0, t1, db, rr = op
            i0, i1 = max(0, int((t0 - rr - 0.5) * SR)), min(len(a), int((t1 + rr + 0.5) * SR))
            y = a.copy()
            y[i0:i1] = tonal_down(a[i0:i1], db)
            w = window(len(a), t0, t1, rr)[:, None]
            a = a * (1 - w) + y * w
        elif op[0] == "overlay":               # ("overlay", path, from, to, at): faded out cos^2
            _, path, s0, s1, at = op
            o = decode_audio(os.path.join(ROOT, path))[int(round(s0 * SR)):int(round(s1 * SR))]
            o = o * (np.cos(0.5 * np.pi * (np.arange(len(o)) + 0.5) / len(o)) ** 2)[:, None]
            k = int(round(at * SR))
            a[k:k + len(o)] += o[:len(a) - k]
    return a


def cut_audio(a, keep, n_frames):
    need = n_frames * SPF
    if len(a) < need:
        a = np.vstack([a, np.zeros((need - len(a), 2), np.float32)])
    h = int(round(XF * SR))
    t = (np.arange(2 * h) + 0.5) / (2 * h)
    fin = (0.5 - 0.5 * np.cos(np.pi * t))[:, None].astype(np.float32)
    pieces = []
    for i, (fa, fb) in enumerate(keep):
        s, e = fa * SPF, fb * SPF
        lo = s + (h if i > 0 else 0)
        hi = e - (h if i < len(keep) - 1 else 0)
        if i > 0:                           # crossfade from the previous piece's end into this start
            pe = keep[i - 1][1] * SPF
            left = a[pe - h:pe + h]
            right = a[s - h:s + h]
            pieces.append(left * (1 - fin) + right * fin)
        pieces.append(a[lo:hi])
    return np.vstack(pieces)


def build(name):
    p = PARTS[name]
    src, dst = os.path.join(ROOT, p["src"]), os.path.join(ROOT, p["dst"])
    n = frame_count(src)
    keep = keep_ranges(n, p.get("drop", []))
    pieces = split_for_crops(keep, p.get("crop", []))
    total = sum(b - a for a, b in keep)

    chains, labels = [], []
    for i, (a, b, box) in enumerate(pieces):
        f = f"[0:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS"
        if box:
            x0, y0, x1, y1 = box
            f += f",crop={x1 - x0}:{y1 - y0}:{x0}:{y0},scale=1280:720:flags=lanczos"
        chains.append(f + f",setsar=1[v{i}]")
        labels.append(f"[v{i}]")
    graph = ";".join(chains) + ";" + "".join(labels) + f"concat=n={len(pieces)}:v=1:a=0"
    if p.get("post"):
        graph += "," + p["post"]
    graph += ",setsar=1[v]"

    if p.get("audio"):
        a = np.fromfile(os.path.join(ROOT, p["audio"]), dtype=np.float32).reshape(-1, 2)
    else:
        a = decode_audio(src)
    audio = cut_audio(apply_ops(a, p.get("aops", [])), keep, n)
    assert len(audio) == total * SPF, (len(audio), total * SPF)
    peak = float(np.max(np.abs(audio)))
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "a.f32")
        audio.astype(np.float32).tofile(wav)
        subprocess.run([
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src,
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", wav,
            "-filter_complex", graph, "-map", "[v]", "-map", "1:a",
            "-r", str(FPS), "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dst,
        ], check=True)
    got = frame_count(dst)
    print(f"{name}: {n} -> {got} frames ({got / FPS:.3f} s), kept {keep}, sample peak {peak:.3f} -> {p['dst']}")
    assert got == total, (got, total)


if __name__ == "__main__":
    for name in (sys.argv[1:] or list(PARTS)):
        build(name)
