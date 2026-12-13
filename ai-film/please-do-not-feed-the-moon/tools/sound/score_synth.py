"""The score's synthesized layers (audio/score_plan.json `synth`), deterministic: every random number is seeded from the
layer's id, every time comes from the event clock. Used by tools/sound/score_render.py.

Kinds: bait (the glass tone), line (the bowed-wire harmonic), reel (the clicking pulse), moon (the tidal sub voice),
pressure_sub (infrasonic pressure), bait_wrong (the detuned return), blow_sub (a sub under each blow), eye (the thin
high note), reel_huge (the reel's wrong return). Plus a seeded hall reverb and the Shepard-Risset fall applied to a
Lyria window. Levels: `level_db` / `level` points are the layer's RMS in dBFS while it sounds (before reverb).
"""
import hashlib
import numpy as np
from scipy import signal

SR = 48000


def rng(name):
    return np.random.default_rng(int(hashlib.sha1(name.encode()).hexdigest()[:8], 16))


def db(x): return 10 ** (np.asarray(x, float) / 20)


def smooth(x, ms=30):
    n = max(1, int(ms * SR / 1000))
    k = np.ones(n) / n
    return np.convolve(np.pad(x, (n, n), mode='edge'), k, mode='same')[n:-n]


def curve(points, n, t0, kind='db', ms=30):
    """points [(t_abs, value)] -> per-sample array over [t0, t0 + n / SR), linear between points, held at the ends."""
    ts = np.array([p[0] for p in points]) - t0; vs = np.array([p[1] for p in points], float)
    t = np.arange(n) / SR
    v = np.interp(t, ts, vs)
    return smooth(v, ms) if ms else v


def logpath(points, n, t0):
    """a pitch path in Hz, interpolated in log frequency with smoothstep between points."""
    ts = np.array([p[0] for p in points]) - t0; fs = np.log2(np.array([p[1] for p in points], float))
    t = np.arange(n) / SR; out = np.empty(n)
    idx = np.clip(np.searchsorted(ts, t) - 1, 0, len(ts) - 2)
    a, b = ts[idx], ts[idx + 1]; u = np.clip((t - a) / np.maximum(b - a, 1e-9), 0, 1); u = u * u * (3 - 2 * u)
    out = fs[idx] + (fs[idx + 1] - fs[idx]) * u
    out[t < ts[0]] = fs[0]; out[t > ts[-1]] = fs[-1]
    return 2 ** out


def lpnoise(r, n, fc, order=2):
    sos = signal.butter(order, fc, 'lowpass', fs=SR, output='sos')
    x = signal.sosfilt(sos, r.standard_normal(n + SR))[SR:]
    return x / (np.std(x) + 1e-12)


def bpnoise(r, n, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos')
    x = signal.sosfilt(sos, r.standard_normal(n + SR))[SR:]
    return x / (np.std(x) + 1e-12)


def osc(freq, phase0=0.0):
    return np.sin(phase0 + 2 * np.pi * np.cumsum(freq) / SR)


def set_rms(x, dbfs):
    r = np.sqrt(np.mean(x ** 2)) + 1e-12
    return x * (db(dbfs) / r)


def ramp_edges(x, a_ms=6, b_ms=6):
    n = len(x); a = min(n, int(a_ms * SR / 1000)); b = min(n, int(b_ms * SR / 1000))
    if a: x[:a] *= np.linspace(0, 1, a)[:, None] if x.ndim == 2 else np.linspace(0, 1, a)
    if b: x[n - b:] *= np.linspace(1, 0, b)[:, None] if x.ndim == 2 else np.linspace(1, 0, b)
    return x


def stereo(m, width=0.0, r=None, n_delay_ms=7.0):
    """mono -> stereo; width > 0 adds a decorrelated (delayed, all-passed) copy."""
    if width <= 0: return np.stack([m, m], 1)
    d = int(n_delay_ms * SR / 1000)
    md = np.concatenate([np.zeros(d), m[:-d]])
    return np.stack([m * (1 - width / 2) + md * width / 2, m * (1 - width / 2) - md * width / 2 + md * width * 0.0], 1)


_IR = {}
def hall_ir(rt60=3.2, damp=0.55, pre_ms=25, seed='hall', length=None):
    key = (rt60, damp, pre_ms, seed)
    if key in _IR: return _IR[key]
    r = rng('ir:' + seed); L = int((length or rt60 * 1.3) * SR); t = np.arange(L) / SR
    ir = np.zeros((L, 2))
    bands = [(20, 250, 1.15), (250, 1200, 1.0), (1200, 4000, 1 - 0.4 * damp), (4000, 16000, 1 - 0.75 * damp)]
    for lo, hi, k in bands:
        for c in range(2):
            nz = bpnoise(r, L, lo, min(hi, SR / 2 - 100), order=2)
            ir[:, c] += nz * np.exp(-6.91 * t / (rt60 * k))
    p = int(pre_ms * SR / 1000); ir = np.vstack([np.zeros((p, 2)), ir])
    att = np.minimum(1, np.arange(len(ir)) / (0.012 * SR)); ir *= att[:, None]
    ir /= np.sqrt((ir ** 2).sum(axis=0, keepdims=True))
    _IR[key] = ir
    return ir


def reverb(x, wet=0.35, rt60=3.2, damp=0.55, pre_ms=25, seed='hall'):
    """x stereo (n, 2) -> (n + tail, 2): dry + wet (seeded, frequency-dependent decay)."""
    ir = hall_ir(rt60, damp, pre_ms, seed)
    y = np.zeros((len(x) + len(ir) - 1, 2))
    for c in range(2): y[:, c] = signal.oaconvolve(x[:, c], ir[:, c])
    out = y * wet; out[:len(x)] += x * (1 - wet * 0.5)
    return out


# ---------------------------------------------------------------- the layers

def glass(f, n, r, stretch=1.0, detune_voice_cents=None, wobble_cents=0.0, wobble_hz=0.35):
    """a bowed glass: near-harmonic partials, a breath of friction noise at the fundamental, a tiny slow vibrato."""
    t = np.arange(n) / SR
    vib = 2 ** ((2.2 * np.sin(2 * np.pi * 4.6 * t + r.uniform(0, 6)) * (0.6 + 0.4 * lpnoise(r, n, 0.4)) ) / 1200)
    wob = 2 ** ((wobble_cents * (0.7 * np.sin(2 * np.pi * wobble_hz * t) + 0.3 * lpnoise(r, n, 0.6))) / 1200) if wobble_cents else 1.0
    ff = f * vib * wob
    parts = [(1.0, 1.0), (2.0 * stretch, db(-15)), (3.0 * stretch ** 1.4, db(-27)), (4.02 * stretch ** 1.6, db(-36))]
    x = np.zeros(n)
    for k, a in parts:
        x += a * osc(ff * k, r.uniform(0, 6)) * (1 + 0.04 * lpnoise(r, n, 3))
    if detune_voice_cents is not None:
        x += 0.85 * osc(ff * 2 ** (detune_voice_cents / 1200), r.uniform(0, 6))
        x += 0.12 * osc(ff * 2 * stretch * 2 ** (detune_voice_cents / 1200), r.uniform(0, 6))
    # friction: noise band-passed around the fundamental, its level riding the bow
    fr = bpnoise(r, n, f * 0.92, f * 1.08, order=2) * db(-30) * (0.6 + 0.4 * lpnoise(r, n, 2))
    return x + fr


def swell_env(n, r, period=5.2, depth=0.45, fade_in=3.0):
    """the sea's breath: slow irregular swells, never to zero."""
    t = np.arange(n) / SR
    s = 0.5 - 0.5 * np.cos(2 * np.pi * t / period + r.uniform(0, 6))
    s = 1 - depth + depth * (0.7 * s + 0.3 * (0.5 + 0.5 * lpnoise(r, n, 0.15) / 3))
    s *= np.minimum(1, t / fade_in) ** 1.5
    return np.clip(s, 0, 1.2)


def make_bait(L, E, t_of, n):
    r = rng(L['id']); f = L['freq']; t0 = t_of(L['start'], E)
    x = glass(f, n, r)
    env = swell_env(n, r)
    # the hook: from bend_at the tone is yanked up and dies into the line
    tb = t_of(L['bend_at'], E) - t0; nb = int(tb * SR)
    if 0 < nb < n:
        k = n - nb; u = np.linspace(0, 1, k)
        yank = 2 ** ((70 * u ** 0.6) / 1200)
        x2 = glass(f, k, rng(L['id'] + 'b'))
        ph = 2 * np.pi * np.cumsum(f * yank) / SR
        x[nb:] = np.sin(ph) + db(-15) * np.sin(2 * ph)
        env[nb:] *= np.linspace(1, 0, k) ** 1.5
    m = set_rms(x * env, L['level_db']) if True else x
    return reverb(stereo(m), wet=0.42, rt60=3.6, damp=0.6, seed='bait')


def bow_tone(fpath, n, r, roughness):
    """a bowed wire harmonic: thin partials, stick-slip roughness, rosin hiss; roughness 0..1 per sample."""
    jit = 2 ** ((lpnoise(r, n, 9) * (1.5 + 9 * roughness)) / 1200)
    ff = fpath * jit
    x = np.zeros(n)
    for k, a in [(1, 1.0), (2, 0.30), (3, 0.16), (4, 0.07), (5, 0.04)]:
        x += a * osc(ff * k, r.uniform(0, 6)) * (1 + (0.05 + 0.25 * roughness) * lpnoise(r, n, 25 + 10 * k))
    stick = 1 + (0.08 + 0.35 * roughness) * lpnoise(r, n, 40)          # bow pressure
    hiss = bpnoise(r, n, 2500, 9000) * (0.010 + 0.05 * roughness)
    body = bpnoise(r, n, 600, 1400) * 0.02 * (0.5 + roughness)
    return x * stick + (hiss + body) * stick


def make_line(L, E, t_of, n):
    r = rng(L['id']); t0 = t_of(L['start'], E)
    fp = logpath([(t_of(a, E), f) for a, f in L['path']], n, t0)
    lev = curve([(t_of(a, E), v) for a, v in L['level']], n, t0)
    rough = np.clip((lev - lev.min()) / max(1e-6, lev.max() - lev.min()), 0, 1)
    x = bow_tone(fp, n, r, rough)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-12) * db(lev)
    a = int(0.15 * SR); x[:a] *= np.linspace(0, 1, a) ** 2
    st = np.stack([x, np.concatenate([np.zeros(11), x[:-11]])], 1)        # a hair of width
    return reverb(st, wet=0.30, rt60=2.8, damp=0.5, seed='line')


def click(f, r, dur=0.09, decay=(0.035, 0.022, 0.012), ratios=(1.0, 2.76, 5.4), amps=(1.0, 0.5, 0.25), tick=0.35):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.zeros(n)
    for k, d, a in zip(ratios, decay, amps):
        y += a * np.sin(2 * np.pi * f * k * t * (1 + r.uniform(-0.004, 0.004)) + r.uniform(0, 6)) * np.exp(-t / d)
    tk = r.standard_normal(int(0.0012 * SR)) * np.exp(-np.arange(int(0.0012 * SR)) / (0.0003 * SR))
    tk = signal.sosfilt(signal.butter(2, 2500, 'highpass', fs=SR, output='sos'), tk)
    y[:len(tk)] += tick * tk
    y[:24] *= np.linspace(0, 1, 24)
    return y


def tooth(f, r, size=1.0, pitched_db=-16.0):
    """one ratchet tooth (wood and steel, not a bar): a pawl snap, a dense inharmonic wooden body, the pawl dropping
    back a few ms later, and the motif's pitch faint inside it so the reel is still the reel. size > 1: bigger, lower,
    slower (the reel's return)."""
    dur = 0.09 * size + 0.05; n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for k, fb in enumerate((760, 1190, 1730, 2470, 3380)):
        fb = fb / size * r.uniform(0.93, 1.07); d = (0.016 - 0.0022 * k) * size ** 0.8
        y += (0.85 ** k) * np.sin(2 * np.pi * fb * t + r.uniform(0, 6)) * np.exp(-t / d)
    hp = signal.butter(2, 1800 / size, 'highpass', fs=SR, output='sos')
    for at, g in ((0.0, 1.3), (r.uniform(0.005, 0.009) * size, 0.45)):
        m = int(0.003 * size * SR); nz = r.standard_normal(m) * np.exp(-np.arange(m) / (0.0006 * size * SR))
        a = int(at * SR); y[a:a + m] += g * signal.sosfilt(hp, nz)[:max(0, min(m, n - a))]
    y += db(pitched_db) * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / (0.05 * size))
    y[:24] *= np.linspace(0, 1, 24)
    return y


def click_times(t_len, rate0, rate1, r, jitter=0.0, skip=()):
    """times of a ratchet accelerating from rate0 to rate1 clicks/s over t_len (cell 3+2 by index)."""
    ts, t, i = [], 0.0, 0
    while t < t_len:
        if i not in skip: ts.append((t + (r.uniform(-jitter, jitter) if jitter else 0.0), i))
        rate = rate0 + (rate1 - rate0) * (t / t_len) ** 1.3
        t += 1.0 / rate; i += 1
    return ts


def burst_times(t_len, r, run=(4, 9), rate=(13.0, 19.0), gap=(0.12, 0.55), accel=1.0, slow=1.0):
    """a ratchet giving line in irregular runs: runs of 4-9 clicks at 13-19 per second (each run speeding up),
    separated by uneven gaps; `slow` stretches every interval (the reel's return, slow and huge)."""
    ts, t, i = [], 0.0, 0
    while t < t_len:
        k = int(r.integers(run[0], run[1] + 1)); f0 = r.uniform(*rate) * (1 + 0.5 * (t / t_len) * accel)
        for j in range(k):
            if t >= t_len: break
            ts.append((t, i)); i += 1
            t += slow / (f0 * (1 + 0.08 * j))
        t += slow * r.uniform(*gap) * (1 - 0.6 * (t / t_len) * accel)
    return ts


def make_reel(L, E, t_of, n):
    r = rng(L['id']); T = n / SR
    x = np.zeros((n + SR, 2))
    times = [(float(t), i) for i, t in enumerate(L['times'])] if L.get('times') else \
        burst_times(T, r, run=tuple(L.get('run', (4, 9))), rate=tuple(L.get('rate', (13.0, 19.0))), gap=tuple(L.get('gap', (0.12, 0.55))))
    for t, i in times:
        cell = i % 5; f = L['pitch'][0] if cell < 3 else L['pitch'][1]
        acc = [1.0, 0.62, 0.7, 0.92, 0.6][cell]
        if L.get('timbre', 'ratchet') == 'ratchet': c = tooth(f, r, L.get('size', 1.0), L.get('pitched_db', -16.0)) * acc
        else: c = click(f, r) * acc
        s = int(max(0, t) * SR)
        pan = 0.5 + (0.12 if cell < 3 else -0.12)
        x[s:s + len(c), 0] += c * (1 - pan) * 2 ** 0.5; x[s:s + len(c), 1] += c * pan * 2 ** 0.5
    x = x[:n]
    act = np.abs(x).max(axis=1) > 0
    x = x / (np.sqrt(np.mean(x[act] ** 2)) + 1e-12) * db(L['level_db'] + 6)   # clicks: peak-ish level
    return reverb(x, wet=L.get('wet', 0.25), rt60=L.get('rt60', 1.3), damp=0.4, seed='reel')


def moon_pitch(n, T, r):
    """the moon motif: D1, swell up a minor third to F1, slide back past D to C#1, return; one figure every T s."""
    D, F, Cs = 36.708, 43.654, 34.648
    t = np.arange(n) / SR; u = (t / T) % 1.0
    keys = [(0.0, D), (0.30, D), (0.45, F), (0.58, F), (0.80, Cs), (0.92, Cs), (1.0, D)]
    us = np.array([k[0] for k in keys]); fs = np.log2([k[1] for k in keys])
    i = np.clip(np.searchsorted(us, u) - 1, 0, len(us) - 2)
    w = np.clip((u - us[i]) / (us[i + 1] - us[i]), 0, 1); w = w * w * (3 - 2 * w)
    return 2 ** (fs[i] + (fs[i + 1] - fs[i]) * w)


def make_moon(L, E, t_of, n):
    r = rng(L['id']); t0 = t_of(L['start'], E); tide = L.get('tide_s', 9.0)
    f = moon_pitch(n, 2 * tide, r)
    t = np.arange(n) / SR
    breath = 0.55 + 0.45 * (0.5 - 0.5 * np.cos(2 * np.pi * t / tide + np.pi))   # tidal swell
    rise = np.clip((f - 34.6) / (43.7 - 34.6), 0, 1)                            # brighter when it rises
    xL = np.zeros(n); xR = np.zeros(n)
    for k, a in enumerate(L['harmonics'], start=1):
        g = a * (1 + (0.35 * rise if k > 1 else 0))
        ph = r.uniform(0, 6)
        s = osc(f * k, ph); s2 = osc(f * k * (1 + 0.0012 * k), ph + 0.7)          # a slow beating between the sides
        xL += g * s; xR += g * s2
    growl = 1 + 0.12 * np.sin(2 * np.pi * 10.7 * t) * rise
    lev = curve([(t_of(a, E), v) for a, v in L['level']], n, t0, ms=60)
    m = np.stack([xL, xR], 1) * (breath * growl)[:, None]
    m = m / (np.sqrt(np.mean(m ** 2)) + 1e-12) * db(lev)[:, None]
    a = int(0.4 * SR); m[:a] *= np.linspace(0, 1, a)[:, None]
    if not L.get('hard_end', True):
        b = int(L.get('fade_out_s', 0.5) * SR); m[n - b:] *= np.linspace(1, 0, b)[:, None]
    return reverb(m, wet=0.18, rt60=2.5, damp=0.8, seed='moon')


def make_pressure_sub(L, E, t_of, n):
    r = rng(L['id']); t0 = t_of(L['start'], E); t = np.arange(n) / SR
    lev = curve([(t_of(a, E), v) for a, v in L['level']], n, t0, ms=80)
    g = np.clip((lev - lev.min()) / max(1e-6, lev.max() - lev.min()), 0, 1)
    band = bpnoise(r, n, 26, 44, order=3)
    beat = 1.2 + 2.8 * g                                                         # the throb quickens
    pair = osc(np.full(n, 36.708)) + osc(36.708 + beat)
    x = 0.55 * band + 0.8 * pair
    x = np.tanh(1.6 * x) * 0.8 + 0.2 * x                                         # harmonics into 60-180 Hz
    x = signal.sosfilt(signal.butter(4, 190, 'lowpass', fs=SR, output='sos'), x)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-12) * db(lev)
    a = int(1.0 * SR); x[:a] *= np.linspace(0, 1, a)
    return stereo(x)


def make_bait_wrong(L, E, t_of, n):
    r = rng(L['id']); f = L['freq'] * 2 ** (L['detune_cents'] / 1200); t0 = t_of(L['start'], E)
    x = glass(f, n, r, stretch=1.012, detune_voice_cents=5.0, wobble_cents=11.0, wobble_hz=0.31)
    env = swell_env(n, r, period=4.4, depth=0.5, fade_in=2.2)
    tf = t_of(L['fall_at'], E) - t0; nf = int(tf * SR)
    if 0 < nf < n:                                                               # dragged down into the fall
        k = n - nf; u = np.linspace(0, 1, k)
        fall = 2 ** (-(1.6 * u ** 1.4))
        ph = 2 * np.pi * np.cumsum(f * fall) / SR + 0.0
        y = np.sin(ph) + 0.8 * np.sin(ph * 2 ** (5 / 1200)) + db(-15) * np.sin(2.02 * ph)
        y *= (np.abs(x[:nf]).mean() / (np.abs(y).mean() + 1e-12))
        x[nf:] = y; env[nf:] *= (1 - u) ** 1.2
    t = np.arange(n) / SR
    for gc, gdb, gin in L.get('ghosts', []):                                    # wrong voices creeping in under it
        gy = glass(f * 2 ** (gc / 1200), n, rng(L['id'] + str(gc)), stretch=1.02)
        gy *= db(gdb) * np.clip(t / gin, 0, 1) ** 2
        if 0 < nf < n: gy[nf:] *= np.linspace(1, 0, n - nf) ** 2
        x = x + gy
    m = set_rms(x * env, L['level_db'])
    return reverb(stereo(m), wet=0.45, rt60=3.6, damp=0.6, seed='bait')


def make_blow_sub(f0=55.0, f1=34.648, dur=2.8, r=None):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.18)
    x = osc(f) + 0.35 * osc(2 * f, 0.5)
    env = np.minimum(1, t / 0.008) * np.exp(-t / 0.9)
    return x * env


def make_eye(L, E, t_of, n):
    """the eye's note. timbre 'bow' (default): the line's own bowed harmonic held at the pitch where the line was cut,
    nearly still (roughness low), a slow sag of `sag_cents` over its length; 'sine' is the old pure tone."""
    r = rng(L['id']); t = np.arange(n) / SR
    if L.get('timbre', 'bow') == 'sine':
        f = np.full(n, L['freq'])
        x = osc(f) + db(-30) * osc(2 * f, 1.0) + db(-42) * bpnoise(r, n, L['freq'] * 0.97, L['freq'] * 1.03)
    elif L['timbre'] == 'metal':
        # a bowed steel rod at the eye's pitch: an unsteady fundamental, the rod's inharmonic modes (2.756, 5.404),
        # and the bow's friction as a narrow noise band whose grain follows a stick-slip; nothing in it is still
        sag = L.get('sag_cents', 0.0) * (t / max(t[-1], 1e-6)) ** 2
        jit = L.get('jitter_cents', 5.0) * (0.6 + 0.8 * np.abs(lpnoise(r, n, 0.7)) / 2.5) * lpnoise(r, n, 11.0) / 2.5
        catch = np.cumsum((r.random(n) < L.get('catch_per_s', 0.9) / SR) * r.uniform(-9, 9, n))
        catch = catch - signal.sosfilt(signal.butter(1, 0.4, 'lowpass', fs=SR, output='sos'), catch)
        f = L['freq'] * 2 ** ((sag + jit + catch) / 1200)
        gd = L.get('grain', 1.0)
        grain = np.clip(1 + gd * (0.45 * lpnoise(r, n, 28.0) / 2.5 + 0.25 * lpnoise(r, n, 3.0) / 2.5), 0.15, None)
        x = osc(f, r.uniform(0, 6)) * grain
        if L.get('beat_hz'): x += db(-3) * osc(f + L['beat_hz'], r.uniform(0, 6)) * grain
        x += db(-13) * osc(f * 2.756, r.uniform(0, 6)) * np.clip(1 + 0.6 * lpnoise(r, n, 9.0) / 2.5, 0, None)
        x += db(-24) * osc(f * 5.404, r.uniform(0, 6)) * np.clip(1 + 0.8 * lpnoise(r, n, 13.0) / 2.5, 0, None)
        fr = bpnoise(r, n, L['freq'] * 0.94, L['freq'] * 1.06, order=2); fr /= (np.std(fr) + 1e-12)
        x += db(L.get('friction_db', -14)) * fr * grain
        x += db(-30) * bpnoise(r, n, 5000, 11000) / 0.3 * grain                    # rosin on steel
    else:
        sag = L.get('sag_cents', 0.0) * (t / max(t[-1], 1e-6)) ** 2
        f = L['freq'] * 2 ** (sag / 1200)
        x = bow_tone(f, n, r, np.full(n, L.get('roughness', 0.12)))
        x = signal.sosfilt(signal.butter(2, L['freq'] * 0.8, 'highpass', fs=SR, output='sos'), x)
    x = set_rms(x, L['level_db'])
    a = int(L.get('fade_in_s', 0.02) * SR); x[:a] *= np.linspace(0, 1, a) ** 2
    if L.get('fade_out_s'):
        b = int(L['fade_out_s'] * SR); x[n - b:] *= np.linspace(1, 0, b)
    if L.get('timbre') == 'metal': return reverb(stereo(x), wet=0.35, rt60=3.2, damp=0.35, seed='water')
    return reverb(stereo(x), wet=0.22, rt60=2.2, damp=0.3, seed='eye')


def make_reel_huge(L, E, t_of, n):
    """the reel returns wrong: the ratchet's runs `slow` times slower, every tooth enormous (a wooden tooth scaled
    up, a damped low piano cluster with bolts, a sub thump), the pitch pair swapped and detuned."""
    r = rng(L['id']); T = n / SR; det = 2 ** (L.get('detune_cents', 0) / 1200)
    x = np.zeros((n + 4 * SR, 2))
    for t, i in burst_times(T, r, run=tuple(L.get('run', (3, 6))), rate=(13.0, 19.0), gap=tuple(L.get('gap', (0.10, 0.40))), accel=1.0, slow=L.get('slow', 4.0)):
        if i in set(L.get('skip', [])): continue
        cell = i % 5; f = (L['pitch'][1] if cell < 3 else L['pitch'][0]) * det     # the pair swapped: wrong
        acc = [1.0, 0.7, 0.75, 0.95, 0.7][cell]
        c = tooth(f, r, size=L.get('size', 3.2), pitched_db=-10.0)
        c = c / (np.abs(c).max() + 1e-12)
        p = prepared_piano(f / 4, r, dur=1.2, B=0.004); p = p / (np.abs(p).max() + 1e-12)
        p *= np.exp(-np.arange(len(p)) / (0.35 * SR))                              # damped: a thud, not a chord
        s = make_blow_sub(36.708 * det, 36.708 * det, 0.9)                      # a thump on the moon's pitch, no glide (a glide reads 'sub drop')
        y = np.zeros(max(len(c), len(p), len(s)))
        y[:len(c)] += db(L.get('tooth_db', 0)) * c; y[:len(p)] += db(L.get('piano_db', -6)) * p; y[:len(s)] += db(L.get('sub_db', -4)) * s
        y *= acc
        k = int(max(0, t) * SR); pan = 0.5 + 0.18 * np.sin(i * 1.7)
        x[k:k + len(y), 0] += y * (1 - pan) * 2 ** 0.5; x[k:k + len(y), 1] += y * pan * 2 ** 0.5
    x = x[:n]
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-12) * db(L['level_db'])
    return reverb(x, wet=0.38, rt60=4.5, damp=0.6, seed='reelhuge')


def shepard_fall(x, n_out, r, T_oct=2.6, voices=2, lp=9000):
    """x stereo source (>= n_out * 1.6 samples) -> a Shepard-Risset fall: `voices` copies an octave apart, each read
    with a falling playback rate from 2x to 0.5x (+1 to -1 octave), faded in and out over log pitch; wrapped copies
    restart at a fresh point of the source."""
    x = signal.sosfilt(signal.butter(4, lp, 'lowpass', fs=SR, output='sos'), x, axis=0)
    N = len(x); t = np.arange(n_out) / SR
    out = np.zeros((n_out, 2))
    period = 2 * T_oct                                                           # two octaves of travel per cycle
    for v in range(voices):
        u = ((t / period) + v / voices) % 1.0
        rate = 2 ** (1 - 2 * u)
        w = np.sin(np.pi * u) ** 2
        wrap = np.where(np.diff(u) < 0)[0] + 1
        pos = np.empty(n_out); start = r.uniform(0, max(1, N - 3 * period * SR))
        seg_starts = np.concatenate([[0], wrap]); seg_ends = np.concatenate([wrap, [n_out]])
        for a, b in zip(seg_starts, seg_ends):
            p = start + np.concatenate([[0], np.cumsum(rate[a:b - 1])])
            if p[-1] >= N - 2: p = p - (p[-1] - (N - 3)) if p[-1] - p[0] < N - 3 else p % (N - 3)
            pos[a:b] = p; start = r.uniform(0, max(1, N - 3 * period * SR))
        idx = np.arange(N)
        for c in range(2): out[:, c] += np.interp(pos, idx, x[:, c]) * w
    return out


def make_waterphone(L, E, t_of, n):
    """bowed metal rods over water: a few inharmonic bar tones (modes 1, 2.76, 5.40) that swell under the bow and
    bend slowly up and down as the water moves; a big metal resonator (reverb)."""
    r = rng(L['id']); t0 = t_of(L['start'], E); t = np.arange(n) / SR
    out = np.zeros(n)
    for k, f in enumerate(L['rods']):
        drift = 0.3 * np.sin(2 * np.pi * r.uniform(0.07, 0.2) * t + r.uniform(0, 6)) + 0.7 * lpnoise(r, n, 0.35) / 2.5
        flutter = (2.5 + 6.0 * np.abs(lpnoise(r, n, 0.8)) / 2.5) * lpnoise(r, n, 7.0) / 2.5      # an unsteady bow, never a pitch wheel
        catch = np.cumsum((r.random(n) < 1.4 / SR) * r.uniform(-18, 18, n))                    # the rod catches and jumps a few cents
        catch = catch - signal.sosfilt(signal.butter(1, 0.15, 'lowpass', fs=SR, output='sos'), catch)
        bend = 2 ** ((L.get('bend_cents', 70) * drift + flutter + catch) / 1200)
        ff = f * bend
        tone = osc(ff, r.uniform(0, 6)) + 0.45 * osc(ff * 2.756, r.uniform(0, 6)) + 0.2 * osc(ff * 5.404, r.uniform(0, 6))
        tone *= (1 + 0.3 * lpnoise(r, n, 30))                                   # the bow's grain
        per = r.uniform(2.2, 4.0); ph = r.uniform(0, 1)
        stroke = np.clip(np.sin(np.pi * ((t / per + ph) % 1.0)), 0, 1) ** 2      # bow strokes
        out += tone * stroke * r.uniform(0.6, 1.0)
    lev = curve([(t_of(a, E), v) for a, v in L['level']], n, t0, ms=80)
    out = out / (np.sqrt(np.mean(out ** 2)) + 1e-12) * db(lev)
    a = int(0.8 * SR); out[:a] *= np.linspace(0, 1, a)
    if not L.get('hard_end'):
        b = int(0.8 * SR); out[n - b:] *= np.linspace(1, 0, b)
    if L.get('lp_hz'): out = signal.sosfiltfilt(signal.butter(4, L['lp_hz'], 'lowpass', fs=SR, output='sos'), out)
    st = np.stack([out, np.concatenate([np.zeros(31), out[:-31]])], 1)
    return reverb(st, wet=0.5, rt60=4.0, damp=0.35, seed='water')


def prepared_piano(f0, r, dur=3.0, strings=(1.0, 1.0595, 1.4983), B=0.0025, buzz_amt=1.8):
    """a low piano cluster with bolts between the strings: stiff-string partials, a hard hammer, a metal buzz."""
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for m in strings:
        f = f0 * m
        for k in range(1, 14):
            fk = k * f * np.sqrt(1 + B * k * k)
            if fk > 6000: break
            y += (1.0 / k ** 0.8) * np.sin(2 * np.pi * fk * t + r.uniform(0, 6)) * np.exp(-t * (0.6 + 0.35 * k))
    buzz = bpnoise(r, n, 1500, 4200) * np.clip(y, 0, None) / (np.abs(y).max() + 1e-9) * np.exp(-t / 0.25) * buzz_amt
    ham = r.standard_normal(int(0.004 * SR)) * np.exp(-np.arange(int(0.004 * SR)) / (0.001 * SR))
    y[:len(ham)] += 2.5 * ham
    y += buzz * np.abs(y).max()
    y[:24] *= np.linspace(0, 1, 24)
    return y


MAKERS = {'waterphone': make_waterphone, 'bait': make_bait, 'line': make_line, 'reel': make_reel, 'moon': make_moon, 'pressure_sub': make_pressure_sub,
          'bait_wrong': make_bait_wrong, 'eye': make_eye, 'reel_huge': make_reel_huge}
