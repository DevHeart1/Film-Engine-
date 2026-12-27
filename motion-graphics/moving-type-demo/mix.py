#!/usr/bin/env python3
"""The demo's sound:  python3 mix.py out/mix.wav     (needs numpy scipy soundfile ffmpeg)

The recording is used as it is, from its first sample; music sits about 9 dB under it and rises in the pauses; every
effect asks the voice or the picture for its moment. Master: -9.7 LUFS for feeds that play loud, true peak under -1.3 dBTP.
"""
import json, os, subprocess, sys, numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfiltfilt
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); import film as F                             # noqa: E402  the same clock as the picture
SR, N, V = 48000, int(F.SECONDS * 48000), F.voice; out = Path(sys.argv[1]).resolve(); out.parent.mkdir(parents=True, exist_ok=True); tmp = str(out.with_suffix('')) + '_'
dB = lambda d: 10 ** (d / 20); level = lambda a: 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9); t = np.arange(N) / SR
filt = lambda x, f, kind='low', order=2: sosfiltfilt(butter(order, np.array(f) / (SR / 2), btype=kind, output='sos'), x, axis=0)
def load(p, ch=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(raw, np.float32).astype(float); return x if ch == 1 else x.reshape(-1, 2)
fit = lambda x: np.concatenate([x, np.zeros((max(0, N - len(x)),) + x.shape[1:])])[:N]

sf.write(tmp + 'v.wav', fit(load(HERE / 'audio/voice.mp3')), SR, subtype='FLOAT')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp + 'v.wav', '-af', 'highpass=f=70,acompressor=threshold=-24dB:ratio=3:attack=6:release=120:knee=6,volume=17.5dB,alimiter=limit=-3.2dB:level=disabled:attack=1.5:release=45', '-ar', str(SR), '-c:a', 'pcm_f32le', tmp + 'v2.wav'], check=True)
v = fit(sf.read(tmp + 'v2.wav')[0]); speech = np.zeros(N, bool); talk = np.zeros(N); last = -9
for _, a, b in V.words: speech[int(a * SR):int(b * SR)] = True; talk[int(max(0, (last if a - last < .42 else a - .1)) * SR):int((b + .04) * SR)] = 1; last = b
VL = level(v[speech]); step = 480; g = []; cur = 0.
for q in talk[::step]: cur += (q - cur) * (.22 if q > cur else .045); g.append(cur)
duck = np.interp(t, np.arange(len(g)) * step / SR, g); carve = lambda x, d: x - filt(x, [850, 4300], 'band') * (d * duck)[:, None]
music = fit(load(HERE / 'audio/music.mp3', 2)); part = np.zeros(N)                                                 # each stretch of the song set against the voice
for a, b, under in ((0, 4.9, -8), (4.9, 12.49, -8.5), (12.49, 17.2, -4.5)):
    q = slice(int(a * SR), min(N, int(b * SR))); x = music[q]; part[q] = dB(VL + under - level(x[np.abs(x).max(1) > np.abs(x).max() * .03]))
music = carve(music * part[:, None] * dB(4 * (1 - duck))[:, None], .66); mid, side = music.mean(1), (music[:, 0] - music[:, 1]) / 2; late = np.concatenate([np.zeros(528), filt(mid, 300, 'high')[:-528]]); side = side * 1.9 + .26 * late  # wide, but the voice stays in the middle
music = np.stack([mid + side, mid - side], 1); music = music - .42 * filt(music, 4500, 'high')

fx, bed, cues = np.zeros((N, 2)), np.zeros((N, 2)), []
def put(name, at, under, pan=0., dur=None, skip=0., fade=.08, low=None, hit=True, x=None):
    x = (load(HERE / f'audio/sfx/{name}.mp3')[int(skip * SR):] if x is None else x).copy()
    if low: x = filt(x, low)
    if dur: x = np.tile(x, int(np.ceil(dur * SR / len(x))))[:int(dur * SR)]
    w = min(len(x), int(fade * SR)); x[-w:] *= np.linspace(1, 0, w); x[:200] *= np.linspace(0, 1, 200); x *= dB(VL + under - level(x[np.abs(x) > np.abs(x).max() * .05]))
    i = int(at * SR) - (int(np.argmax(np.abs(x) > np.abs(x).max() * .4)) if hit and not dur else 0); x = x[max(0, -i):]; i = max(0, i); x = x[:N - i]; bus = bed if dur else fx
    for c, k in ((0, np.cos((pan + 1) * np.pi / 4)), (1, np.sin((pan + 1) * np.pi / 4))): bus[i:i + len(x), c] += x * k * 1.414
    cues.append({'f': round(at * 30), 'kind': 'hit', 'id': name})
put('shake', 0, -13, dur=.9, fade=.3); put('swoosh_in', F.bells.start, -15); put('shake', F.bells.start + .1, -15, dur=1.4, fade=.7); put('pop_pluck', V.at('Bells'), -13); put('pop_soft', V.at('Christmas'), -8)
put('stamp_press', F.hit, -1); [put('pop_soft', F.hit + .5 + .07 * n, -12 - n, -.5 + .33 * n) for n in range(4)]                                       # NOT; then the letters drop into the snow
r = np.random.default_rng(2); tick = r.normal(size=700) * np.exp(-np.arange(700) / 60) + .8 * np.sin(np.arange(700) * .32) * np.exp(-np.arange(700) / 110); spin = np.zeros(int((F.y7 - F.T2) * SR))
for k in np.arange(0, F.y7 - F.T2 - .02, 1 / 16): spin[int(k * SR):int(k * SR) + 700] += tick[:max(0, min(700, len(spin) - int(k * SR)))] * r.uniform(.7, 1)
put('reel', F.T2, -13, dur=len(spin) / SR, x=spin); [put('stamp_press', a, u, p, low=2600) for a, u, p in ((F.y18, -6, -.2), (F.y50, -6, .1), (F.y7, -4, .3))]
put('whoosh_soft', F.T3 - .05, -11, -.2); put('whoosh_soft', F.sp - .06, -12, .2); put('paper_page', F.T4 - .04, -9)
[put('stamp_press', w['on'], -8, low=1500) for w in F.title.words]; [put('pop_pluck', w['on'], -13) for w in F.title.words]; put('whoosh_deep', F.OPEN + .36, -2)
put('jog', F.OPEN + .2, -11, .2, dur=F.bank - F.OPEN - .25, fade=.1); put('glide', F.OPEN + .2, -14, dur=F.bank - F.OPEN - .25, fade=.1); put('horse_neigh', F.OPEN + .75, -12, .5); put('swoosh_in', F.OUT + .05, -12)
put('crash', F.bank, 2); put('shake', F.bank + .55, -14, -.3, dur=.8, fade=.5); put('pop_soft', V.end('snowbank') + .1, -13)
def sub(at, under, dur=.9):
    n = int(dur * SR); k = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(34 + 50 * np.exp(-k * 9)) / SR) * np.exp(-k * 4.2); x[:300] *= np.linspace(0, 1, 300); x *= dB(VL + under - level(x[:n // 3])); i = int(at * SR); x = x[:N - i]; fx[i:i + len(x)] += x[:, None]
for a, u in ((F.hit, -4), (F.y7, -6), (F.OPEN + .3, -1), (F.bank, 0)): sub(a, u, 1.1)
fx = carve(fx, .4) + carve(bed, .62) * dB(-3.5 * duck)[:, None]; mix = np.stack([v, v], 1) + music + fx; sf.write(tmp + 'pre.wav', mix, SR, subtype='FLOAT'); lift, ceil = 0., -2.2
for _ in range(8):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp + 'pre.wav', '-af', f'volume={lift}dB,aresample=192000,alimiter=limit={ceil}dB:level=disabled:attack=2:release=60,aresample={SR}', '-c:a', 'pcm_s24le', str(out)], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out), '-c:a', 'aac', '-b:a', '256k', tmp + 'm.m4a'], check=True); e = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', tmp + 'm.m4a', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('\n')
    I, P = (float([l for l in e if key in l][-1].split()[1]) for key in ('I:', 'Peak:')); print(f'{I} LUFS, true peak {P} dBTP after AAC')
    if abs(I + 9.7) < .15 and P <= -1.3: break
    lift += (-9.7 - I) * 1.15; ceil -= max(0, P + 1.45)
vb, ob = filt(v, [800, 4000], 'band', 4), filt((music + fx).mean(1), [800, 4000], 'band', 4); snr = sorted((float(level(vb[int(a * SR):int(b * SR)]) - level(ob[int(a * SR):int(b * SR)])), w) for w, a, b in V.words)
print(f'music under the voice {VL - level(music[speech].mean(1)):.1f} dB; words clear of everything else by {np.median([s for s, _ in snr]):.1f} dB (median); lowest', [(w, round(s, 1)) for s, w in snr[:4]])
json.dump({'fps': 30, 'events': sorted(cues, key=lambda c: c['f'])}, open(tmp + 'cues.json', 'w')); [os.remove(tmp + n) for n in ('v.wav', 'v2.wav', 'pre.wav', 'm.m4a')]
