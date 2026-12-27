#!/usr/bin/env python3
"""Does a recording really play this tune? Slides the tune over the recording's pitch classes in every key and speed.

  python3 engine/tools/melody.py AUDIO [AUDIO ...]

Prints, for each part of Jingle Bells, the best match and how far it stands above scrambled versions of the same notes (z). z over 4 is a clear yes.
"""
import sys, subprocess, numpy as np
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
P = lambda s: [(N[t[0]] % 12, float(t[1:])) for t in s.split()]
TUNE = {
    'chorus': P('E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1 F1 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2'),
    'hook': P('E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4'),  # "jingle bells, jingle bells, jingle all the way"
    'verse': P('G1 E1 D1 C1 G3 G.5 G.5 G1 E1 D1 C1 A4 A1 F1 E1 D1 B4 G1 G1 F1 D1 E4'),
}
def chroma(path, sr=11025, hop=1024, n=4096):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    x = np.concatenate([x, np.zeros(sr, np.float32)])  # so that short clips still fit
    w = np.hanning(n); F = np.array([np.abs(np.fft.rfft(x[i:i + n] * w)) for i in range(0, max(1, len(x) - n), hop)]); f = np.fft.rfftfreq(n, 1 / sr); k = (f > 240) & (f < 2300)
    pc = np.round(12 * np.log2(f[k] / 440) + 69).astype(int) % 12; C = np.zeros((len(F), 12))
    for i in range(12): C[:, i] = (F[:, k][:, pc == i] ** 1.0).sum(1)
    C = np.log1p(20 * C / (C.max() + 1e-9)); C -= C.mean(1, keepdims=True); return C / (np.linalg.norm(C, axis=1, keepdims=True) + 1e-6), sr / hop
def score(C, fps, notes, bpms=np.arange(80, 262, 4)):
    best = (-1, 0, 0, 0)
    for bpm in bpms:
        seq = np.concatenate([[p] * max(1, int(round(d * 60 / bpm * fps * 8))) for p, d in notes])[::8]; L = len(seq)
        if L > len(C): continue
        for key in range(12):
            idx = (seq + key) % 12; M = C[:, idx]; c = np.concatenate([[0], np.zeros(0)]); s = np.array([M[t:t + L][np.arange(min(L, len(C) - t)), np.arange(min(L, len(C) - t))].mean() for t in range(0, len(C) - L + 1, 2)]); i = int(s.argmax())
            if s[i] > best[0]: best = (float(s[i]), i * 2 / fps, int(bpm), key)
    return best
if __name__ == '__main__':
    rng = np.random.default_rng(1); names = 'C C# D Eb E F F# G Ab A Bb B'.split()
    for path in sys.argv[1:]:
        C, fps = chroma(path); print(path.split('/')[-1], f'{len(C) / fps:.1f} s')
        for part, notes in TUNE.items():
            b = score(C, fps, notes)
            if b[0] < 0: print('  ', part, ': longer than the recording'); continue
            near = [b[2] - 8, b[2], b[2] + 8]; null = [score(C, fps, [notes[i] for i in rng.permutation(len(notes))], near)[0] for _ in range(14)]; z = (b[0] - np.mean(null)) / (np.std(null) + 1e-6)
            print(f'   {part}: match {b[0]:.2f} at {b[1]:.1f} s, {b[2]} bpm, key {names[b[3]]}, z {z:.1f}', '<- clearly this tune' if z > 4 else '')
