"""DSP for the sound effects of Please Do Not Feed the Moon: numpy/scipy only, every random number seeded.

Signals are float64, mono (n,) or stereo (2, n), 48 kHz. Generators in fx_make.py build on these.
Some of the physical models (modal resonators, Minnaert bubbles, stick-slip creaks, the shaped-noise
sea) are adapted from tools/previs_sound.py (the previs's temp sound, same production).
"""
import zlib

import numpy as np
from scipy import signal as ss

SR = 48000
SEED = 20261213


# ----------------------------------------------------------------------------- basics
def rng(tag, seed=SEED):
    return np.random.default_rng([seed, zlib.crc32(tag.encode())])


def db(x):
    return 10.0 ** (np.asarray(x, float) / 20.0)


def tt(n):
    return np.arange(n) / SR


def ns(sec):
    return max(1, int(round(sec * SR)))


def _sos(kind, f, order):
    return ss.butter(order, f, btype=kind, fs=SR, output='sos')


def lp(x, f, order=2):
    return ss.sosfilt(_sos('lowpass', min(f, SR * 0.45), order), x, axis=-1)


def hp(x, f, order=2):
    return ss.sosfilt(_sos('highpass', f, order), x, axis=-1)


def bp(x, lo, hi, order=2):
    return ss.sosfilt(_sos('bandpass', [lo, min(hi, SR * 0.45)], order), x, axis=-1)


def lp0(x, f, order=2):
    """zero-phase low-pass"""
    return ss.sosfiltfilt(_sos('lowpass', min(f, SR * 0.45), order), x, axis=-1)


def hp0(x, f, order=2):
    return ss.sosfiltfilt(_sos('highpass', f, order), x, axis=-1)


def peak(x):
    return float(np.max(np.abs(x))) if np.size(x) else 0.0


def norm(x, pk=1.0):
    m = peak(x)
    return x * (pk / m) if m > 0 else x


def rms(x):
    return float(np.sqrt(np.mean(np.square(x)))) if np.size(x) else 0.0


def fade(x, fin=0.002, fout=0.01):
    n = x.shape[-1]
    a, b = min(ns(fin), n // 2), min(ns(fout), n // 2)
    w = np.ones(n)
    if fin > 0 and a > 0:
        w[:a] = 0.5 - 0.5 * np.cos(np.pi * (np.arange(a) + 0.5) / a)
    if fout > 0 and b > 0:
        w[n - b:] = 0.5 + 0.5 * np.cos(np.pi * (np.arange(b) + 0.5) / b)
    return x * w


def pad_to(x, n):
    if x.shape[-1] >= n:
        return x[..., :n]
    pw = [(0, 0)] * (x.ndim - 1) + [(0, n - x.shape[-1])]
    return np.pad(x, pw)


def stereo(x, pan=0.0):
    """mono -> stereo with an equal-power pan (scalar or array in [-1, 1]); stereo passes through"""
    x = np.asarray(x, float)
    if x.ndim == 2:
        return x
    th = (np.asarray(pan, float) + 1.0) * np.pi / 4.0
    return np.vstack([np.cos(th) * x, np.sin(th) * x]) * np.sqrt(2)   # centre: unity in each side


def widen(x, r, amount=0.4, ms=12.0):
    """mono -> stereo with gentle decorrelation (a short random all-pass-ish delay on one side)"""
    x = np.asarray(x, float)
    if x.ndim == 2:
        return x
    d = ns(ms / 1000.0 * r.uniform(0.6, 1.0))
    y = np.concatenate([np.zeros(d), x[:-d]]) if d < len(x) else x
    side = amount * (y - x) * 0.5
    return np.vstack([x + side, x - side])


def auto(t, pts):
    """piecewise-linear automation in dB over times t: pts [(t, dB), ...]; <= -90 dB is silence"""
    ts, ds = zip(*sorted(pts))
    d = np.interp(t, ts, ds)
    return np.where(d <= -90, 0.0, 10.0 ** (d / 20.0))


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def lpn(n, bw, r, order=2):
    """band-limited gaussian noise, rms 1 (organic modulation)"""
    pad = ns(min(1.0, 2.0 / bw))
    x = lp(r.standard_normal(n + pad), bw, order)[pad:]
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-12)


def slow_mod(n, period, r, k=3):
    """smooth random modulation in 0..1 from a few incommensurate slow sines"""
    t = tt(n)
    y = 0.0
    for _ in range(k):
        y = y + np.sin(2 * np.pi * t * r.uniform(0.6, 1.5) / period + r.uniform(0, 2 * np.pi))
    return np.clip(0.5 + 0.6 * y / np.sqrt(k), 0.0, 1.0)


def phase_from_freq(f):
    """phase (radians) of an oscillator whose frequency (Hz, array) moves"""
    return 2 * np.pi * np.cumsum(f) / SR


def softclip(x, drive=1.0):
    return np.tanh(drive * x) / np.tanh(drive)


# ------------------------------------------------------------------------- resampling
def resample(x, factor):
    """change the playback speed by `factor` (<1 slower and lower, as a tape). Polyphase, anti-aliased."""
    from fractions import Fraction
    fr = Fraction(1.0 / factor).limit_denominator(64)
    up, down = fr.numerator, fr.denominator
    return ss.resample_poly(x, up, down, axis=-1)


def pitch_down(x, semitones):
    """tape-style: lower by `semitones` and longer in proportion"""
    return resample(x, 2 ** (-semitones / 12.0))


# ----------------------------------------------------------------------- shaped noise
NPS, HOP = 2048, 512
_CAL = {}


def _istft(Z):
    _, x = ss.istft(Z, fs=SR, window='hann', nperseg=NPS, noverlap=NPS - HOP)
    return x


def snoise(n, gain, r):
    """n samples of gaussian noise with spectrum gain(f[:, None], t[None, :]) (t seconds from the start).
    A flat gain of 1 gives rms 1."""
    if 'cal' not in _CAL:
        c = np.random.default_rng(1)
        Z = c.standard_normal((NPS // 2 + 1, 400)) + 1j * c.standard_normal((NPS // 2 + 1, 400))
        _CAL['cal'] = np.sqrt(np.mean(_istft(Z)[NPS:-NPS] ** 2))
    nfr = int(np.ceil(n / HOP)) + 2
    f = np.fft.rfftfreq(NPS, 1.0 / SR)[:, None]
    t = (np.arange(nfr) * HOP / SR)[None, :]
    g = np.broadcast_to(gain(f, t), (f.shape[0], nfr)).astype(np.float32)
    Z = (r.standard_normal(g.shape, dtype=np.float32) + 1j * r.standard_normal(g.shape, dtype=np.float32)) * g
    x = _istft(Z)
    return pad_to(x, n) / _CAL['cal']


def snoise2(n, gain, r, corr=0.4):
    a, b = snoise(n, gain, r), snoise(n, gain, r)
    th = 0.5 * np.arccos(corr)
    return np.vstack([a * np.cos(th) + b * np.sin(th), a * np.cos(th) - b * np.sin(th)])


def logband(f, fc, oct_w):
    return np.exp(-0.5 * (np.log2(np.maximum(f, 1.0) / fc) / oct_w) ** 2)


def pink_tilt(f, f0=200.0):
    return 1.0 / np.sqrt(np.maximum(f, 20.0) / f0)


# ---------------------------------------------------------------- physical sources
def modal(freqs, decays, amps, dur):
    t = tt(ns(dur))
    y = np.zeros_like(t)
    for f, d, a in zip(freqs, decays, amps):
        if 0 < f < SR * 0.45:
            y += a * np.exp(-t / d) * np.sin(2 * np.pi * f * t)
    return y


def strike(ir, exc_ms, r, rough=0.6):
    L = max(3, ns(exc_ms * 1e-3))
    e = np.hanning(L) * (1.0 + rough * r.standard_normal(L))
    return ss.fftconvolve(ir, e)[:len(ir)]


def bubble(f0, tau, rise=0.5):
    """Minnaert bubble: a damped sine whose pitch rises as it nears the surface"""
    n = ns(tau * 7)
    t = tt(n)
    f = f0 * (1.0 + rise * np.minimum(t / (3 * tau), 1.5))
    env = np.exp(-t / tau) * (1.0 - np.exp(-t / 0.0007))
    return env * np.sin(phase_from_freq(f))


def drop_kernels(r):
    ks = []
    for fc, tau in [(1300, .007), (2600, .005), (4800, .0035), (8000, .002)]:
        m = ns(tau * 8)
        t = tt(m)
        k = bp(r.standard_normal(m), fc / 1.6, fc * 1.6) * np.exp(-t / tau) * (1 - np.exp(-t / 0.0004))
        ks.append(norm(k))
    return ks


def patter(dens, r, bubbles=0.06, bub_f=(700, 2600), weights=(1, .8, .6, .35)):
    """falling water: dens = drops a second at each sample (array). Stereo."""
    n = len(dens)
    out = np.zeros((2, n))
    ks = drop_kernels(r)
    for ch in range(2):
        hits = np.nonzero(r.random(n) < dens / SR)[0]
        amps = np.minimum(r.lognormal(-0.3, 0.7, len(hits)), 4.0)
        kind = r.integers(0, 4, len(hits))
        for k in range(4):
            imp = np.zeros(n)
            sel = kind == k
            imp[hits[sel]] = amps[sel] * weights[k]
            out[ch] += ss.oaconvolve(imp, ks[k])[:n]
        for i in hits[r.random(len(hits)) < bubbles]:
            b = bubble(r.uniform(*bub_f), r.uniform(.006, .02), r.uniform(.2, .9)) * r.uniform(.1, .5)
            m = min(len(b), n - i)
            out[ch, i:i + m] += b[:m]
    return out


def hull_slap(r, size=1.0):
    """water against a wooden hull: a wash burst and a hollow woody answer (mono)"""
    dur = 0.75 * size ** 0.5
    n = ns(dur)
    t = tt(n)
    e = (1 - np.exp(-t / 0.006)) * np.exp(-t / (0.05 * size))
    d2 = r.uniform(0.05, 0.12) * size
    t2 = np.clip(t - d2, 0, None)
    e += 0.5 * (t > d2) * (1 - np.exp(-t2 / 0.01)) * np.exp(-t2 / (0.06 * size))
    water = bp(r.standard_normal(n), 180 / size, 2600) * e
    fs = np.array([92, 141, 207, 298, 433, 611]) * r.uniform(0.9, 1.1) / size ** 0.35
    ds = np.array([.10, .08, .06, .045, .03, .02]) * size ** 0.3
    ir = modal(fs, ds, [1, .8, .6, .45, .3, .2], dur)
    hull = ss.fftconvolve(lp(water, 700), ir)[:n]
    y = 0.75 * norm(water) + 0.9 * norm(hull)
    for _ in range(r.integers(1, 4)):
        b = bubble(r.uniform(260, 800) / size ** 0.3, r.uniform(0.01, 0.03), r.uniform(0.2, 0.8))
        i = ns(r.uniform(0.04, 0.3) * size)
        m = min(len(b), n - i)
        if m > 0:
            y[i:i + m] += b[:m] * r.uniform(0.06, 0.16)
    return fade(norm(y), 0.001, 0.08)


def ratchet_click(r, scale=1.0):
    """a reel's anti-reverse pawl on a small toothed wheel (mono)"""
    dur = 0.06 * scale
    fs = np.array([2870, 4130, 5340, 6920, 8650]) * r.uniform(0.96, 1.04) / scale
    ds = np.array([.014, .010, .008, .006, .004]) * scale
    ir = modal(fs, ds, [1, .8, .7, .5, .35], dur)
    ir += modal(np.array([920, 1480]) * r.uniform(.95, 1.05) / scale, np.array([.005, .004]) * scale, [.7, .45], dur)
    return fade(norm(strike(ir, 0.35 * scale, r)), 0.0002, 0.01 * scale)


def creak(r, dur, rate=(30, 90), modes=(320, 540, 830, 1250, 1900), q=25, wobble=2.5, grain=0.15,
          attack=0.25, env=True):
    """stick-slip friction (timber under load, a rope on a cleat) through wood modes (mono)"""
    n = ns(dur)
    t = tt(n)
    m = slow_mod(n, max(dur / wobble, 0.05), r)
    if isinstance(rate, (tuple, list)):
        rate_t = rate[0] + (rate[1] - rate[0]) * m
    else:
        rate_t = np.broadcast_to(np.asarray(rate, float), (n,))
    exc = np.zeros(n)
    pos = 0.0
    while True:
        i = int(pos * SR)
        if i >= n:
            break
        exc[i] = r.uniform(0.25, 1.0) * (2.5 if r.random() < 0.04 else 1.0)
        pos += r.uniform(0.7, 1.3) / max(rate_t[i], 1.0)
    y = np.zeros(n)
    for k, f in enumerate(modes):
        f = f * r.uniform(0.94, 1.06)
        if f >= SR * 0.45:
            continue
        b, a = ss.iirpeak(f, q, fs=SR)
        y += ss.lfilter(b, a, exc) / (k + 1) ** 0.5
    y += grain * bp(exc, modes[0], min(modes[-1] * 2.5, 15000)) * 3
    if env:
        e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
        e *= np.minimum(1.0, t / (attack * dur + 1e-6)) ** 0.5
        y = y * e
    return fade(norm(y), 0.005, 0.05)


def breath(r, dur, kind='ex', rough=0.25, bright=1.0):
    """an unvoiced breath: formant-shaped noise. kind 'ex' (out) or 'in' (mono)"""
    n = ns(dur)
    t = tt(n)
    w = r.standard_normal(n)
    if kind == 'ex':
        forms = [(540, 0.9, 1.0), (1180, 0.8, 0.7), (2450, 0.7, 0.4), (5200, 1.0, 0.12 * bright)]
        e = np.minimum(1.0, t / 0.05) * np.exp(-np.clip(t - 0.05, 0, None) / (dur * 0.33))
    else:
        forms = [(950, 0.8, 0.5), (2100, 0.7, 0.6), (3700, 0.7, 0.5 * bright), (6500, 0.8, 0.2 * bright)]
        e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    y = np.zeros(n)
    for fc, ow, a in forms:
        y += a * bp(w, fc * 2 ** (-ow / 2), fc * 2 ** (ow / 2))
    y *= 1.0 + rough * lpn(n, 35, r)
    return fade(norm(y * e), 0.01, 0.06)


# ----------------------------------------------------------------------------- space
def ir_space(r, rt60, dur=None, bright=0.5, predelay=0.0, early=6):
    """a synthetic stereo impulse response: decorrelated noise with a frequency-dependent decay
    (highs die faster), a few early reflections. rt60 seconds; bright 0..1."""
    dur = dur or rt60 * 1.2
    n = ns(dur)
    t = tt(n)
    out = np.zeros((2, n))
    bands = [(20, 250, 1.25), (250, 1000, 1.0), (1000, 4000, 0.55 + 0.35 * bright), (4000, 16000, 0.25 + 0.4 * bright)]
    for ch in range(2):
        w = r.standard_normal(n)
        acc = np.zeros(n)
        for lo, hi, k in bands:
            acc += bp(w, lo, hi) * np.exp(-6.91 * t / (rt60 * k))
        acc *= 1 - np.exp(-t / 0.004)
        for _ in range(early):
            i = ns(r.uniform(0.008, 0.07))
            if i < n:
                acc[i] += r.uniform(-1, 1) * 2.5 * np.std(acc[:ns(0.1)])
        out[ch] = acc
    d = ns(predelay)
    if d:
        out = np.pad(out, ((0, 0), (d, 0)))[:, :n]
    return out / (np.sqrt(np.sum(out ** 2) / 2) + 1e-12)


def convolve(x, ir, wet=0.5, dry=1.0):
    """x mono or stereo, ir stereo; returns stereo of len(x) + len(ir) - 1"""
    x = np.asarray(x, float)
    xs = np.vstack([x, x]) if x.ndim == 1 else x
    y = np.vstack([ss.oaconvolve(xs[c], ir[c]) for c in range(2)])
    d = np.zeros_like(y)
    d[:, :xs.shape[1]] = xs
    return dry * d + wet * y


# ----------------------------------------------------------------- impossible sounds
def shepard_risset(dur, r, rate_oct_s=-0.22, f_lo=110.0, n_oct=7, center=1600.0, width_oct=1.25,
                   center_end=None, breathy=0.35):
    """A Shepard-Risset glissando: partials an octave apart glide together (falling for a negative
    rate) under a fixed bell-shaped spectral envelope, so each fades in at the top and out at the
    bottom and the whole never lands. A whistle: each partial is a sine plus a narrow band of breath
    around it. `center` may move to `center_end` (the source passing over). Mono."""
    n = ns(dur)
    t = tt(n)
    cen = center * (center_end / center) ** (t / dur) if center_end else np.full(n, center)
    y = np.zeros(n)
    for k in range(n_oct):
        pos = (k + rate_oct_s * t) % n_oct                    # octave position 0..n_oct
        f = f_lo * 2.0 ** pos
        a = np.exp(-0.5 * (np.log2(f / cen) / width_oct) ** 2)
        # a partial wraps from bottom to top once in a while: its amplitude there is ~0, so no click
        ph = phase_from_freq(f + 0.003 * f * lpn(n, 3, r))
        tone = np.sin(ph)
        nb = lpn(n, 40, r)                                     # breath around the partial (AM noise)
        y += a * (tone * (1 - breathy) + breathy * tone * nb)
    return y / (peak(y) + 1e-12)


def bowed_wire(dur, f0, r, inharm=0.0004, n_part=24, rosin=0.25, vib=0.004, bright=1.0):
    """a bowed steel wire: a stretched harmonic series (stiff string) driven by a stick-slip bow, f0 an
    array (Hz) or scalar. Mono."""
    n = ns(dur)
    f0 = np.broadcast_to(np.asarray(f0, float), (n,)) * (1 + vib * lpn(n, 5, r))
    y = np.zeros(n)
    for k in range(1, n_part + 1):
        fk = f0 * k * np.sqrt(1 + inharm * k * k)
        if np.min(fk) >= SR * 0.45:
            break
        a = (1.0 / k ** (1.1 - 0.35 * bright)) * (1 + 0.5 * lpn(n, 2 + k * 0.3, r)) * (fk < SR * 0.45)
        y += a * np.sin(phase_from_freq(fk) + r.uniform(0, 2 * np.pi))
    noise = bp(r.standard_normal(n), 1500, 9000) * (0.5 + 0.5 * np.abs(lpn(n, 60, r)))
    y = y / (peak(y) + 1e-12) + rosin * noise / (peak(noise) + 1e-12)
    return y


def sub_voice(dur, f0, r, harm=(1, 2, 3, 4, 5, 6), amps=(1, .7, .45, .3, .2, .12), wobble=0.02, drive=1.6):
    """the moon's pressure: a slow sub fundamental (array or scalar Hz) with soft-saturated
    harmonics at 2-6x, each partial gently detuned and breathing. Mono."""
    n = ns(dur)
    f0 = np.broadcast_to(np.asarray(f0, float), (n,))
    y = np.zeros(n)
    for h, a in zip(harm, amps):
        fk = f0 * h * (1 + wobble * 0.15 * lpn(n, 0.3, r))
        y += a * (1 + 0.35 * lpn(n, 0.25, r)) * np.sin(phase_from_freq(fk) + r.uniform(0, 2 * np.pi))
    y = softclip(y / (peak(y) + 1e-12), drive)
    return y


def dispersive_chirps(dur, r, n_events=8, f_hi=7000.0, f_lo=300.0, chirp=0.09, rate_pow=1.0):
    """ice cracking under tension: each crack is a click whose energy arrives as a fast falling
    chirp (high frequencies first, as in long sheets of lake or river ice). Mono."""
    n = ns(dur)
    y = np.zeros(n)
    times = np.sort(r.uniform(0, 1, n_events) ** rate_pow) * dur * 0.85
    for t0 in times:
        L = ns(chirp * r.uniform(0.6, 1.6))
        tl = tt(L)
        f = f_hi * (f_lo / f_hi) ** (tl / (L / SR))
        c = np.sin(phase_from_freq(f)) * np.exp(-tl / (L / SR * 0.45)) * r.uniform(0.3, 1.0)
        i = ns(t0)
        m = min(L, n - i)
        if m > 0:
            y[i:i + m] += c[:m]
            k = min(ns(0.004), n - i)
            y[i:i + k] += 0.8 * r.standard_normal(k) * np.exp(-tt(k) / 0.0008)
    return y


def granular(src, dur, r, density=40.0, grain=(0.02, 0.09), pitch=(0.9, 1.1), pos=None):
    """scatter windowed grains of a mono source over dur seconds. pos(i) -> 0..1 read position."""
    n = ns(dur)
    y = np.zeros(n)
    count = int(density * dur)
    starts = np.sort(r.uniform(0, dur, count))
    for s in starts:
        g = r.uniform(*grain)
        p = r.uniform(*pitch)
        L = ns(g * p)
        rp = (pos(s / dur) if pos else r.uniform(0, 1)) * max(0, len(src) - L - 1)
        a = int(rp)
        seg = src[a:a + L]
        if len(seg) < 8:
            continue
        seg = ss.resample(seg, max(8, int(len(seg) / p)))
        seg = seg * np.hanning(len(seg))
        i = ns(s)
        m = min(len(seg), n - i)
        if m > 0:
            y[i:i + m] += seg[:m] * r.uniform(0.4, 1.0)
    return y
