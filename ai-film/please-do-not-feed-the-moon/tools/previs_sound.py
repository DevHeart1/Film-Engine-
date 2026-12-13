#!/usr/bin/env python3
"""
previs_sound.py: procedural TEMP sound design for the previs (animatic) of
"Please Do Not Feed the Moon" (88 s, wordless, no score).

Everything is synthesised here in numpy/scipy, no samples and no services:
  - sea, wind, rushes and water washes: noise shaped in the STFT domain with slow
    random modulation (gain(f, t) on the film's clock);
  - timber, bucket, reel ratchet, hook and floats: modal resonators (damped partials)
    struck by short noise bursts;
  - creaks, groans and scrapes: stick-slip impulse trains through resonator banks;
  - drops, bloops and gulps: Minnaert bubbles (rising damped sines);
  - breath: formant-shaped noise with a little rasp, never voiced;
  - the impossible sounds (line song, pressure, whistle, rope drone) are built from
    the same physical parts: narrow-band noise around partials, never pure pads.
Almost no reverb (open water has no walls), gentle stereo width.

The cue sheet is in CUES below and in the build() sections (seconds, picture clock).
All sound cuts to exact digital zeros at 80.000 s.

Output (out/ is git-ignored):
  out/previs/previs_sound.wav  48 kHz, stereo, 24-bit, exactly 88.000 s, ~ -20 LUFS,
                               true peak below -1 dBTP; deterministic (seeded)
  out/previs/previs_sound.png  spectrogram, waveform and loudness with the cues marked

Usage: python3 tools/previs_sound.py [--no-png]
Check: ffmpeg -i out/previs/previs_sound.wav -af ebur128=peak=true -f null -
"""
import argparse
import os
import zlib

import numpy as np
from scipy import signal as ss
from scipy.ndimage import minimum_filter1d, uniform_filter1d
import soundfile as sf

SR = 48000
DUR = 88.0
N = int(round(DUR * SR))          # 4,224,000 samples
CUT = 80.0                        # hard cut to digital silence
SEED = 20261212
TARGET_LUFS = -20.0
TP_CEIL_DB = -1.6                 # limiter ceiling (4x oversampled detection)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'out', 'previs')

CUES = [
    (0.8, 'reel clicks'), (4.2, 'bucket'), (6.0, 'swish'), (6.1, 'pay-off'),
    (7.3, 'splash'), (9.0, 'bloop'), (9.6, 'bloop'), (10.2, 'plunge'),
    (10.5, 'fight'), (12.4, 'groan'), (13.5, 'spray'), (14.8, 'groan'),
    (15.2, 'spray'), (16.6, 'groan'), (17.5, 'reel stops'), (18.6, 'tug'),
    (18.8, 'silence'), (20.5, 'line tone'), (24.0, 'rumble'), (34.0, 'pressure'),
    (35.0, 'rattle'), (36.2, 'groan'), (39.0, 'groan'), (41.8, 'groan'),
    (44.0, 'SNAP'), (44.6, 'water falls'), (47.0, 'under the skin'), (49.0, 'false peace'),
    (55.0, 'WHISTLE'), (59.0, 'rush'), (63.2, 'HUGE SPLASH'), (64.1, 'slap'),
    (64.4, 'float'), (64.8, 'slap'), (65.6, 'slap'), (66.0, 'immense line'),
    (70.0, 'eyelid'), (70.4, 'tear'), (71.4, 'LOCK'), (73.0, 'underwater'), (74.6, 'THUNK'), (76.0, 'colossal reel'),
    (80.0, 'CUT'),
]


# ----------------------------------------------------------------------------- basics
def rng(tag):
    return np.random.default_rng([SEED, zlib.crc32(tag.encode())])


def db(x):
    return 10.0 ** (x / 20.0)


def tt(n):
    return np.arange(n) / SR


def _sos(kind, f, order):
    return ss.butter(order, f, btype=kind, fs=SR, output='sos')


def lp(x, f, order=2):
    return ss.sosfilt(_sos('lowpass', f, order), x, axis=-1)


def hp(x, f, order=2):
    return ss.sosfilt(_sos('highpass', f, order), x, axis=-1)


def bp(x, lo, hi, order=2):
    return ss.sosfilt(_sos('bandpass', [lo, min(hi, SR * 0.47)], order), x, axis=-1)


def norm(x, peak=1.0):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


def fade(x, fin=0.002, fout=0.01):
    n = x.shape[-1]
    a, b = min(int(fin * SR), n // 2), min(int(fout * SR), n // 2)
    w = np.ones(n)
    if a > 0:
        w[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    if b > 0:
        w[n - b:] = 0.5 + 0.5 * np.cos(np.pi * np.arange(b) / b)
    return x * w


def auto(t, pts):
    """Piecewise-linear automation in dB on the clock: [(t, dB), ...]; <= -90 dB is 0."""
    ts, ds = zip(*pts)
    d = np.interp(t, ts, ds)
    g = 10.0 ** (d / 20.0)
    return np.where(d <= -90, 0.0, g)


def ramp(t, a, b):
    return np.clip((t - a) / (b - a), 0.0, 1.0)


def slow_mod(t, period, r, n=3):
    """Smooth random modulation in 0..1 (a few incommensurate slow sines)."""
    y = 0.0
    for _ in range(n):
        y = y + np.sin(2 * np.pi * t * r.uniform(0.6, 1.5) / period + r.uniform(0, 2 * np.pi))
    return np.clip(0.5 + 0.6 * y / np.sqrt(n), 0.0, 1.0)


def lpn(n, bw, r, order=2):
    """Band-limited gaussian noise, rms 1, for organic modulation."""
    pad = int(SR * min(1.0, 2.0 / bw))
    x = lp(r.standard_normal(n + pad), bw, order)[pad:]
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-12)


def pan_mono(y, p):
    """Equal-power pan; p scalar or array in [-1, 1]."""
    th = (np.asarray(p) + 1.0) * np.pi / 4.0
    return np.vstack([np.cos(th) * y, np.sin(th) * y])


# STFT-domain shaped noise ------------------------------------------------------------
NPS, HOP = 2048, 512
_CAL = {}


def _istft(Z):
    _, x = ss.istft(Z, fs=SR, window='hann', nperseg=NPS, noverlap=NPS - HOP)
    return x


def snoise(n, gain, r, t0=0.0):
    """n samples of gaussian noise whose spectrum is gain(f[:,None], t[None,:]),
    t being absolute seconds on the film clock. A flat gain of 1 gives rms 1."""
    if 'cal' not in _CAL:
        c = np.random.default_rng(1)
        Z = c.standard_normal((NPS // 2 + 1, 400)) + 1j * c.standard_normal((NPS // 2 + 1, 400))
        _CAL['cal'] = np.sqrt(np.mean(_istft(Z)[NPS:-NPS] ** 2))
    nfr = int(np.ceil(n / HOP)) + 2
    f = np.fft.rfftfreq(NPS, 1.0 / SR)[:, None]
    t = t0 + (np.arange(nfr) * HOP / SR)[None, :]
    g = np.broadcast_to(gain(f, t), (f.shape[0], nfr)).astype(np.float32)
    Z = (r.standard_normal(g.shape, dtype=np.float32)
         + 1j * r.standard_normal(g.shape, dtype=np.float32)) * g
    x = _istft(Z)
    if len(x) < n:
        x = np.pad(x, (0, n - len(x)))
    return x[:n] / _CAL['cal']


def snoise2(n, gain, r, t0=0.0, corr=0.4):
    """Stereo shaped noise with inter-channel correlation `corr` (gentle width)."""
    a, b = snoise(n, gain, r, t0), snoise(n, gain, r, t0)
    th = 0.5 * np.arccos(corr)
    return np.vstack([a * np.cos(th) + b * np.sin(th), a * np.cos(th) - b * np.sin(th)])


def logband(f, fc, oct_w):
    """Gaussian band on a log-frequency axis (fc may vary with time)."""
    return np.exp(-0.5 * (np.log2(np.maximum(f, 1.0) / fc) / oct_w) ** 2)


# ------------------------------------------------------------------------ the mixer
class Bus:
    def __init__(self):
        self.x = np.zeros((2, N))

    def add(self, sig, t0, gain_db=0.0, pan=0.0):
        sig = np.asarray(sig, float)
        if sig.ndim == 1:
            sig = pan_mono(sig, pan)
        i0 = int(round(t0 * SR))
        a, b = max(0, i0), min(N, i0 + sig.shape[1])
        if b > a:
            self.x[:, a:b] += db(gain_db) * sig[:, a - i0:b - i0]


# ----------------------------------------------------------------- sound generators
def modal(freqs, decays, amps, dur):
    t = tt(int(dur * SR))
    y = np.zeros_like(t)
    for f, d, a in zip(freqs, decays, amps):
        if f < SR * 0.45:
            y += a * np.exp(-t / d) * np.sin(2 * np.pi * f * t)
    return y


def strike(ir, exc_ms, r, rough=0.6):
    """Excite a modal impulse response with a short soft burst (a knuckle, a pawl)."""
    L = max(3, int(exc_ms * 1e-3 * SR))
    e = np.hanning(L) * (1.0 + rough * r.standard_normal(L))
    return ss.fftconvolve(ir, e)[:len(ir)]


def bubble(f0, tau, rise=0.5):
    """Minnaert bubble: a damped sine whose pitch rises as it nears the surface."""
    n = int(tau * 7 * SR)
    t = tt(n)
    f = f0 * (1.0 + rise * np.minimum(t / (3 * tau), 1.5))
    env = np.exp(-t / tau) * (1.0 - np.exp(-t / 0.0007))
    return env * np.sin(2 * np.pi * np.cumsum(f) / SR)


def water_drop(r, f0=None):
    """A single drop into still water: tiny tick, then the bright 'plink' bubble."""
    f0 = f0 or r.uniform(900, 2300)
    b = bubble(f0, r.uniform(0.008, 0.02), r.uniform(0.4, 1.0))
    n = len(b) + int(0.01 * SR)
    y = np.zeros(n)
    tick = hp(r.standard_normal(int(0.003 * SR)), 2500) * np.exp(-tt(int(0.003 * SR)) / 0.0006)
    y[:len(tick)] += 0.25 * tick
    d = int(r.uniform(0.002, 0.006) * SR)
    y[d:d + len(b)] += b
    return fade(norm(y), 0.0005, 0.01)


def hull_slap(r, size=1.0):
    """Water against a wooden hull: a soft wash burst and a hollow woody answer."""
    dur = 0.75 * size ** 0.5
    n = int(dur * SR)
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
        i = int(r.uniform(0.04, 0.3) * size * SR)
        m = min(len(b), n - i)
        if m > 0:
            y[i:i + m] += b[:m] * r.uniform(0.06, 0.16)
    return fade(norm(y), 0.001, 0.08)


def ratchet_click(r, scale=1.0):
    """The old fixed-spool reel's anti-reverse ratchet: a pawl on a tiny toothed wheel."""
    dur = 0.06 * scale
    fs = np.array([2870, 4130, 5340, 6920, 8650]) * r.uniform(0.96, 1.04) / scale
    ds = np.array([.014, .010, .008, .006, .004]) * scale
    ir = modal(fs, ds, [1, .8, .7, .5, .35], dur)
    ir += modal(np.array([920, 1480]) * r.uniform(.95, 1.05) / scale,
                np.array([.005, .004]) * scale, [.7, .45], dur)
    return fade(norm(strike(ir, 0.35 * scale, r)), 0.0002, 0.01 * scale)


def big_click(r):
    """The colossal reel: the same ratchet slowed and enormous (iron teeth, timber body)."""
    y = ratchet_click(r, 8.0)
    n = int(0.9 * SR)
    t = tt(n)
    body = strike(modal(np.array([58, 91, 133, 187]) * r.uniform(.95, 1.05),
                        [.35, .26, .2, .14], [1.2, .9, .6, .4], 0.9), 5, r)
    thud = np.sin(2 * np.pi * (44 * t + 10 * (1 - np.exp(-t / 0.05)) * 0.05)) * np.exp(-t / 0.12) \
        * (1 - np.exp(-t / 0.002))
    drag = hp(r.standard_normal(n), 700) * np.exp(-t / 0.025) * 0.25
    out = np.zeros(n)
    out[:len(y)] += 0.9 * y
    out += 0.8 * norm(body) + 0.6 * thud + drag
    return fade(norm(out), 0.0005, 0.1)


def creak(r, dur, rate=(30, 90), modes=(320, 540, 830, 1250, 1900), q=25, wobble=2.5,
          grain=0.15, attack=0.25):
    """Stick-slip friction (timber under load, a rope on a cleat) through wood modes."""
    n = int(dur * SR)
    t = tt(n)
    m = slow_mod(t, dur / wobble, r)
    rate_t = rate[0] + (rate[1] - rate[0]) * m
    exc = np.zeros(n)
    pos = 0.0
    while True:
        i = int(pos * SR)
        if i >= n:
            break
        exc[i] = r.uniform(0.25, 1.0) * (2.5 if r.random() < 0.04 else 1.0)
        pos += r.uniform(0.7, 1.3) / rate_t[i]
    y = np.zeros(n)
    for k, f in enumerate(modes):
        f = f * r.uniform(0.94, 1.06)
        if f >= SR * 0.45:
            continue
        b, a = ss.iirpeak(f, q, fs=SR)
        y += ss.lfilter(b, a, exc) / (k + 1) ** 0.5
    y += grain * bp(exc, modes[0], min(modes[-1] * 2.5, 15000)) * 3
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    env *= np.minimum(1.0, t / (attack * dur + 1e-6)) ** 0.5
    return fade(norm(y * env), 0.005, 0.05)


def groan(r, dur, low=1.0, rate=(12, 35)):
    """A heavy timber or line groan: slower slips, lower modes."""
    modes = np.array([110, 172, 255, 380, 520, 760]) * low
    return creak(r, dur, rate=rate, modes=modes, q=30, wobble=2.0, grain=0.08)


def breath(r, dur, kind='ex', rough=0.25):
    """An old man's breath: formant-shaped noise, never voiced. kind 'ex' or 'in'."""
    n = int(dur * SR)
    t = tt(n)
    w = r.standard_normal(n)
    if kind == 'ex':
        forms = [(540, 0.9, 1.0), (1180, 0.8, 0.7), (2450, 0.7, 0.4), (5200, 1.0, 0.1)]
        env = np.minimum(1.0, t / 0.05) * np.exp(-np.clip(t - 0.05, 0, None) / (dur * 0.33))
    else:
        forms = [(950, 0.8, 0.5), (2100, 0.7, 0.6), (3700, 0.7, 0.5), (6500, 0.8, 0.2)]
        env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    y = np.zeros(n)
    for fc, ow, a in forms:
        y += a * bp(w, fc * 2 ** (-ow / 2), fc * 2 ** (ow / 2))
    y *= 1.0 + rough * lpn(n, 35, r)
    return fade(norm(y * env), 0.01, 0.06)


def drop_kernels(r):
    ks = []
    for fc, tau in [(1300, .007), (2600, .005), (4800, .0035), (8000, .002)]:
        m = int(tau * 8 * SR)
        t = tt(m)
        k = bp(r.standard_normal(m), fc / 1.6, fc * 1.6) * np.exp(-t / tau) * (1 - np.exp(-t / 0.0004))
        ks.append(norm(k))
    return ks


def patter(dens, r, bubbles=0.06, bub_f=(700, 2600), weights=(1, .8, .6, .35)):
    """Rain-like patter of falling water; dens = drops/s per sample (array)."""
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
            out[ch] += ss.fftconvolve(imp, ks[k])[:n]
        for i in hits[r.random(len(hits)) < bubbles]:
            b = bubble(r.uniform(*bub_f), r.uniform(.006, .02), r.uniform(.2, .9)) * r.uniform(.1, .5)
            m = min(len(b), n - i)
            out[ch, i:i + m] += b[:m]
    return out


def splash(r, size=1.0):
    """A splash: a bright broadband burst, a body, a plop, then droplets falling back."""
    dur = 0.4 + 0.7 * size
    n = int(dur * SR)
    t = tt(n)
    e = (1 - np.exp(-t / 0.003)) * np.exp(-t / (0.035 + 0.09 * size))
    eb = (1 - np.exp(-t / 0.008)) * np.exp(-t / (0.05 + 0.12 * size))
    th = 0.5 * np.arccos(0.5)
    a, b = r.standard_normal(n), r.standard_normal(n)
    out = np.zeros((2, n))
    for ch, sgn in enumerate((1, -1)):
        w = a * np.cos(th) + sgn * b * np.sin(th)
        out[ch] = bp(w, 350, 9500) * e + 0.6 * lp(w, 700 / size ** 0.3) * eb
    plop = bubble(r.uniform(280, 520) / size ** 0.4, 0.02 * size ** 0.5, 0.6)
    m = min(len(plop), n)
    out[:, :m] += 0.35 * plop[:m] * np.max(np.abs(out))
    dens = 60 * size * np.exp(-t / (0.25 * size)) * (t > 0.08)
    out += 0.35 * norm(patter(dens, r)) * np.max(np.abs(out))
    return fade(norm(out), 0.0005, 0.08)


# ------------------------------------------------------------------------------ build
def build():
    M = Bus()
    T = tt(N)

    # ---- sea beds on the whole clock (STFT-shaped noise, slow swell) ----------------
    r = rng('swell')
    swell_r = rng('swell-mod')
    s_par = [(swell_r.uniform(0.6, 1.5) / 7.5, swell_r.uniform(0, 2 * np.pi)) for _ in range(3)]

    def swell(t):
        y = sum(np.sin(2 * np.pi * fr * t + ph) for fr, ph in s_par)
        return np.clip(0.5 + 0.6 * y / np.sqrt(3), 0, 1)

    low_pts = [(0, -0.0), (18.8, 0), (19.4, -21), (44.4, -21), (44.7, -9), (48.5, -9),
               (49.5, -5), (55, -7), (59, -12), (63.2, -12), (63.35, 3), (66, -3), (70, -6),
               (80, -6)]
    foam_pts = [(0, 0), (18.8, 0), (19.4, -90), (44.55, -90), (44.6, -30), (44.8, -12),
                (48.5, -18), (49.2, -14), (55, -16), (58, -90), (63.25, -90), (63.3, -20),
                (63.6, -4), (66, -12), (72, -18), (80, -18)]

    def sea_gain(f, t):
        s = swell(t)
        low = 1.0 / (1 + (f / 260.0) ** 2) * (1 - np.exp(-f / 35.0))
        foam = logband(f, 2600, 1.3)
        return (low * auto(t, low_pts) * (0.35 + 0.65 * s)
                + 0.18 * foam * auto(t, foam_pts) * s ** 3)

    sea = snoise2(N, sea_gain, r, corr=0.35)
    M.add(sea * np.minimum(1.0, T / 0.15), 0.0, -25)

    r = rng('wind')
    wpar = rng('wind-mod')
    g_par = [(wpar.uniform(0.6, 1.5) / 4.0, wpar.uniform(0, 2 * np.pi)) for _ in range(3)]
    f_par = [(wpar.uniform(0.6, 1.5) / 9.0, wpar.uniform(0, 2 * np.pi)) for _ in range(2)]

    def wind_gain(f, t):
        gust = np.clip(0.5 + 0.6 * sum(np.sin(2 * np.pi * a * t + p) for a, p in g_par) / np.sqrt(3), 0, 1)
        fc = 420 * 2 ** (1.3 * sum(np.sin(2 * np.pi * a * t + p) for a, p in f_par) / 2)
        return (logband(f, fc, 0.9) + 0.12 * logband(f, 3500, 1.2)) * (0.3 + 0.7 * gust) \
            * auto(t, [(0, 0), (18.8, 0), (19.4, -90), (88, -90)])

    n_w = int(20 * SR)
    M.add(snoise2(n_w, wind_gain, r, corr=0.2) * np.minimum(1.0, tt(n_w) / 0.15), 0.0, -34)

    # ---- 0-20 lapping against the hull (irregular, every 3-5 s) -------------------------
    r = rng('laps')
    t = 1.3
    while t < 17.8:
        M.add(hull_slap(r, r.uniform(0.8, 1.15)), t, r.uniform(-21, -16), r.uniform(-0.6, 0.6))
        t += r.uniform(3.0, 5.0)

    # ---- 0.8-4.5 slow reel clicks (~5-6/s, irregular) ----------------------------------
    r = rng('reel-slow')
    t = 0.8
    while t < 4.5:
        M.add(ratchet_click(r), t, r.uniform(-27, -23), 0.15)
        t += r.uniform(0.7, 1.35) / 5.5

    # ---- 4.2 hollow knock on an empty galvanised bucket --------------------------------
    r = rng('bucket')
    ir = modal(np.array([410, 690, 985, 1352, 1830, 2410, 3150]) * 0.92,
               [.38, .3, .24, .18, .12, .09, .06], [1, .7, .6, .45, .3, .2, .12], 0.9)
    ir += modal([176], [0.06], [1.2], 0.9)               # the hollow air inside
    M.add(fade(norm(strike(ir, 2.5, r, rough=0.3)), 0.0005, 0.1), 4.2, -22, -0.35)

    # ---- 6.0 rod swish, 6.1-7.0 line paying off the spool ------------------------------
    r = rng('swish')
    n = int(0.36 * SR)

    def swish_gain(f, t):
        u = np.clip((t - 6.0) / 0.36, 0, 1)
        fc = 900 + 2600 * np.sin(np.pi * u) ** 1.5
        return logband(f, fc, 0.8) * np.sin(np.pi * u) ** 2

    sw = snoise(n, swish_gain, r, t0=6.0)
    M.add(pan_mono(fade(norm(sw), 0.01, 0.05), np.linspace(-0.5, 0.6, n)), 6.0, -26)
    r = rng('payoff')
    n = int(0.95 * SR)
    t = tt(n)
    rot = 42 * np.exp(-t / 0.7) + 14
    ph = 2 * np.pi * np.cumsum(rot) / SR
    whirr = bp(r.standard_normal(n), 1500, 7000) * (0.25 + (0.5 + 0.5 * np.cos(ph)) ** 6)
    whirr += 0.5 * bp(r.standard_normal(n), 3500, 9000)
    whirr *= np.minimum(1, t / 0.03) * np.exp(-t / 0.6)
    M.add(fade(norm(whirr), 0.005, 0.06), 6.1, -31, 0.3)

    # ---- 7.3 small splash (hook and small float), tiny ripples ------------------------------
    r = rng('small-splash')
    M.add(splash(r, 0.35), 7.3, -17, 0.35)
    for k, tr in enumerate([7.75, 8.3, 8.95, 9.8]):
        n = int(0.35 * SR)
        t = tt(n)
        rip = bp(r.standard_normal(n), 150, 900) * np.sin(np.pi * t / 0.35) ** 2
        M.add(norm(rip), tr, -38 - 2 * k, 0.35)

    # ---- 9.0 / 9.6 two tiny float bloops, 10.2 the plunge ------------------------------
    r = rng('bloops')
    for tb, f0 in [(9.0, 640), (9.6, 560)]:
        y = bubble(f0, 0.035, 0.7)
        y = y + 0.15 * bp(r.standard_normal(len(y)), 400, 3000) * np.exp(-tt(len(y)) / 0.02)
        M.add(fade(norm(y), 0.0005, 0.03), tb, -27, 0.35)
    y = np.zeros(int(0.5 * SR))
    g1 = bubble(230, 0.07, 1.0)
    g2 = bubble(380, 0.04, 0.8)
    y[:len(g1)] += g1
    i = int(0.09 * SR)
    y[i:i + len(g2)] += 0.6 * g2
    wsh = bp(r.standard_normal(len(y)), 200, 2500) * np.exp(-tt(len(y)) / 0.05)
    M.add(fade(norm(y + 0.35 * norm(wsh)), 0.001, 0.08), 10.2, -19, 0.35)

    # ---- 10.5-17.5 the fight -----------------------------------------------------------------
    r = rng('reel-fight')
    t = 10.5
    while t < 17.5:
        u = (t - 10.5) / 7.0
        M.add(ratchet_click(r, r.uniform(0.95, 1.1)), t, -24 + 5 * u + r.uniform(-2, 1), 0.15)
        t += r.uniform(0.8, 1.2) / (8 + 17 * u ** 1.3)
    M.add(ratchet_click(r, 1.35), 17.5, -16, 0.15)              # the reel stops dead
    r = rng('fight-creaks')
    for tg, d in [(12.4, 0.9), (14.8, 1.1), (16.6, 1.0)]:
        M.add(creak(r, d, rate=(35, 110)), tg - 0.15, -19, r.uniform(-0.3, 0.3))
    r = rng('fight-breath')
    t = 10.9
    while t < 17.3:
        u = (t - 10.9) / 6.4
        iv = 1.7 - 0.9 * u
        M.add(breath(r, 0.22 * iv + 0.12, 'in', 0.2), t, -36 + 4 * u, -0.05)
        M.add(breath(r, 0.5 * iv, 'ex', 0.35), t + 0.28 * iv + 0.1, -30 + 5 * u, -0.05)
        t += iv * r.uniform(0.9, 1.1)
    r = rng('spray')
    M.add(splash(r, 1.0), 13.5, -14, 0.45)
    M.add(splash(r, 1.1), 15.2, -13, 0.25)

    # ---- 18.6 one last hard tug: a dull thump and a creak -------------------------------------
    r = rng('tug')
    n = int(0.6 * SR)
    t = tt(n)
    thump = np.sin(2 * np.pi * np.cumsum(62 * np.exp(-t / 0.08) + 40) / SR) * np.exp(-t / 0.09) \
        * (1 - np.exp(-t / 0.002))
    body = strike(modal([84, 131, 212, 318], [.09, .07, .05, .035], [1, .7, .5, .3], 0.6), 4, r)
    M.add(fade(norm(thump + 0.7 * norm(body)), 0.0005, 0.1), 18.6, -13, 0.1)
    M.add(creak(r, 0.45, rate=(50, 120), attack=0.05), 18.66, -20, 0.2)

    # ---- 20-34 the line sings; drops; a distant rumble from 24 ------------------------------
    # line-tension tone: a few high partials (1.2-2.6 kHz) with slow beating, narrow-band
    # noise around each partial (a taut wire, not a pad); tremolo 34-44; collapse at 44.
    r = rng('line-tone')
    a0, a1 = 20.5, 45.3
    i0, n = int(a0 * SR), int((a1 - a0) * SR)
    t = a0 + tt(n)
    f1 = 1210 * 2 ** (0.32 * ramp(t, 20.5, 44.0)) * (1 - 0.38 * ramp(t, 44.0, 45.0) ** 0.6)
    f1 = f1 * (1 + 0.0012 * lpn(n, 0.7, r))
    level = auto(t, [(20.5, -90), (20.51, -60), (27, -44), (34, -37), (40, -33), (43.95, -27),
                     (44.0, -31), (45.2, -90)])
    d = 0.85 * ramp(t, 34, 40) * (1 - ramp(t, 44.0, 44.2))
    trem_ph = 2 * np.pi * np.cumsum(9 + 7 * ramp(t, 34, 44)) / SR
    trem = 1 - d * (0.5 + 0.5 * np.sin(trem_ph + 0.6 * lpn(n, 3, r)))
    tone = np.zeros((2, n))
    parts = [(1.0, 1.0, -0.2), (1.0026, 0.8, 0.25), (1.517, 0.5, 0.3), (1.5205, 0.42, -0.3),
             (1.862, 0.28, 0.1), (2.128, 0.2, -0.15)]
    for ratio, amp, p in parts:
        ph = 2 * np.pi * np.cumsum(f1 * ratio) / SR + r.uniform(0, 2 * np.pi)
        life = 0.75 + 0.25 * lpn(n, 6, r) + 0.3 * lpn(n, 45, r)    # narrow-band shimmer
        tone += pan_mono(amp * np.sin(ph) * life, p)
    rub = bp(r.standard_normal(n), 1100, 3200) * (0.5 + 0.5 * lpn(n, 4, r) ** 2)
    tone += 0.08 * pan_mono(rub, 0.0)
    thrum = bp(r.standard_normal(n), 140, 520) * ramp(t, 34, 42) * (0.5 + 0.5 * np.sin(trem_ph))
    tone += 0.25 * pan_mono(thrum, 0.0)
    M.x[:, i0:i0 + n] += norm(tone) * level * trem * db(-1)

    r = rng('drops')
    t = 20.7
    while t < 37.5:
        M.add(water_drop(r), t, r.uniform(-31, -25) - 4 * ramp(t, 33, 37), r.uniform(-0.7, 0.7))
        if r.random() < 0.5:                                  # a faint reflection off the hull
            M.add(water_drop(rng(f'dropecho{t:.2f}')), t + 0.011, -46, 0.0)
        t += r.uniform(1.0, 3.0)

    # pressure rumble: 25-40 Hz partials plus filtered noise; very slow from 24, strong 34-44
    r = rng('rumble')
    a0, a1 = 23.8, 45.3
    i0, n = int(a0 * SR), int((a1 - a0) * SR)
    t = a0 + tt(n)
    rum = np.zeros(n)
    for f0, amp in [(27.0, 1.0), (33.5, 0.8), (39.0, 0.6), (51.0, 0.3)]:
        f = f0 * (1 + 0.03 * lpn(n, 0.3, r))
        rum += amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.4 + 0.6 * slow_mod(t, 4.0, r))
    rumn = lp(snoise(n, lambda f, tm: 1.0 / (1 + (f / 50.0) ** 4) + 0.2 * logband(f, 90, 0.6),
                     r, t0=a0), 110, 4)
    rum = 0.7 * rum / np.sqrt(np.mean(rum ** 2)) + rumn / np.sqrt(np.mean(rumn ** 2))
    press = bp(r.standard_normal(n), 45, 160, 2) * ramp(t, 34, 43) ** 1.5
    rum += 0.6 * press / np.sqrt(np.mean(press ** 2) + 1e-12)
    rlev = auto(t, [(23.8, -90), (24.0, -72), (34.0, -40), (38.0, -31), (43.95, -21),
                    (44.1, -25), (45.1, -90)])
    M.x[:, i0:i0 + n] += pan_mono(rum * rlev, 0.0) * db(0)

    # ---- 34-44 wood groans, loose tackle rattling -------------------------------------------
    r = rng('groans-34')
    for tg, d in [(36.2, 1.5), (39.0, 1.7), (41.8, 1.6)]:
        M.add(groan(r, d, low=r.uniform(0.85, 1.1)), tg - 0.3, -17, r.uniform(-0.4, 0.4))
    r = rng('rattle')
    t = 35.0
    while t < 43.0:
        u = (t - 35.0) / 8.0
        metal = r.random() < 0.55
        if metal:
            ir = modal(np.array([3300, 5100, 7400]) * r.uniform(0.8, 1.25), [.006, .004, .003],
                       [1, .6, .4], 0.03)
        else:
            ir = modal(np.array([780, 1350, 2300]) * r.uniform(0.8, 1.25), [.01, .007, .005],
                       [1, .7, .4], 0.04)
        M.add(fade(norm(strike(ir, 0.3, r)), 0.0002, 0.005), t,
              r.uniform(-38, -31) + 6 * u, r.uniform(-0.6, 0.6))
        t += r.exponential(1.0 / (5 + 14 * u)) + 0.012

    # ---- 44.0 SNAP: the line is cut ------------------------------------------------------------
    r = rng('snap')
    n = int(0.6 * SR)
    t = tt(n)
    crack = hp(r.standard_normal(n), 1200, 2) * np.exp(-t / 0.0015)
    crack += 0.5 * modal([3150, 5620, 8100], [.004, .003, .002], [1, .7, .5], 0.6)
    crack += 0.4 * bp(r.standard_normal(n), 200, 900) * np.exp(-t / 0.02)
    M.add(fade(norm(crack), 0.0001, 0.05), 44.0, -3, 0.0)
    fz = 2600 * (300 / 2600) ** np.clip(t / 0.4, 0, 1)
    zing = np.sin(2 * np.pi * np.cumsum(fz) / SR) * (0.55 + 0.45 * np.sin(2 * np.pi * 47 * t))
    zing *= (0.6 + 0.4 * lpn(n, 120, r)) * np.exp(-t / 0.16) * (1 - np.exp(-t / 0.002))
    zw = snoise(n, lambda f, tm: logband(f, 2600 * (300 / 2600) ** np.clip((tm - 44.0) / 0.4, 0, 1),
                                         0.5), r, t0=44.0) * np.exp(-t / 0.15)
    zz = norm(zing) + 0.5 * norm(zw)
    M.add(pan_mono(fade(norm(zz), 0.001, 0.1), np.linspace(0.1, -0.7, n)), 44.005, -10)

    # ---- 47.0-48.6 something rolls under the moon's closed skin: a deep, slow, fleshy movement --
    r = rng('under-skin')
    M.add(groan(r, 1.7, low=0.45, rate=(5, 14)), 47.0, -19, 0.0)

    # ---- 44.6-48.5 heavy water falling back, his hard breathing -----------------------------
    r = rng('fallback')
    a0, a1 = 44.6, 48.6
    n = int((a1 - a0) * SR)
    t = a0 + tt(n)
    dens = (340 * np.exp(-(t - 44.6) / 1.3) + 8) * (1 - ramp(t, 48.0, 48.6))
    dens *= np.minimum(1.0, (t - 44.6) / 0.08)
    M.add(patter(dens, r, bubbles=0.08), a0, -11)
    for _ in range(12):
        ts = 44.65 + r.exponential(0.9)
        if ts < 48.2:
            M.add(splash(r, r.uniform(0.6, 1.3)), ts, -17 - 3 * (ts - 44.6), r.uniform(-0.7, 0.7))
    r = rng('hard-breath')
    t = 44.75
    while t < 54.6:
        u = ramp(t, 48.5, 54.6)
        iv = (1.0 + 2.2 * u ** 1.2) * r.uniform(0.93, 1.07)
        st = -24 - 10 * u
        M.add(breath(r, min(0.45, 0.3 * iv) + 0.1, 'in', 0.3), t, st - 5, -0.05)
        M.add(breath(r, 0.5 * iv + 0.1, 'ex', 0.4 - 0.2 * u), t + 0.32 * iv + 0.05, st, -0.05)
        t += iv

    # ---- 49-55 false peace: gentle lapping (no wind), a drip or two ---------------------------
    r = rng('laps-peace')
    for tl in [49.6, 52.8, 55.8]:
        M.add(hull_slap(r, 0.85), tl, -26, r.uniform(-0.5, 0.5))
    r = rng('drips-peace')
    M.add(water_drop(r, 1500), 50.7, -31, -0.4)
    M.add(water_drop(r, 1150), 53.9, -33, 0.3)

    # ---- 55-59 the descending whistle, a rope-like drone under it -----------------------------
    r = rng('whistle')
    a0, a1 = 55.0, 59.5
    i0, n = int(a0 * SR), int((a1 - a0) * SR)
    t = a0 + tt(n)

    def wf(tm):
        return 2400 * (300 / 2400) ** (np.clip((tm - 55.0) / 4.0, 0, 1) ** 1.15)

    fw = wf(t) * (1 + 0.006 * lpn(n, 4, r))
    core = np.sin(2 * np.pi * np.cumsum(fw) / SR) * (0.45 + 0.55 * lpn(n, 90, r))
    air = snoise(n, lambda f, tm: logband(f, wf(tm), 0.16) + 0.12 * logband(f, wf(tm) * 1.4, 0.7),
                 r, t0=a0)
    wh = 0.55 * core / np.sqrt(np.mean(core ** 2)) + air / np.sqrt(np.mean(air ** 2))
    wl = auto(t, [(55.0, -90), (55.01, -50), (57.0, -33), (58.5, -20), (59.0, -16), (59.4, -21), (59.48, -90)])
    M.x[:, i0:i0 + n] += pan_mono(wh * wl, 0.15) * db(-2)

    r = rng('rope')
    a0, a1 = 55.0, 63.4
    i0, n = int(a0 * SR), int((a1 - a0) * SR)
    t = a0 + tt(n)
    f0 = 55.0 * (1 + 0.006 * lpn(n, 0.8, r))
    rope = np.zeros(n)
    for k, amp in enumerate([1, .75, .55, .42, .3, .2, .12], start=1):
        fk = k * f0 * np.sqrt(1 + 0.0009 * k * k)
        rope += amp * np.sin(2 * np.pi * np.cumsum(fk) / SR + r.uniform(0, 6)) \
            * np.clip(0.55 + 0.55 * lpn(n, 7 + 3 * k, r), 0, None)
    grain = creak(r, (a1 - a0), rate=(9, 16), modes=(55, 110, 165, 220, 330), q=40,
                  wobble=4, grain=0.0, attack=0.02)
    rope = rope / np.sqrt(np.mean(rope ** 2)) + 0.6 * grain / np.sqrt(np.mean(grain ** 2))
    rl = auto(t, [(55.0, -90), (55.01, -62), (57.0, -42), (59.0, -30), (62.5, -21), (63.2, -19),
                  (63.38, -90)])
    M.x[:, i0:i0 + n] += pan_mono(rope * rl, 0.0) * db(-4)

    # ---- 59-63.2 a descending rush: a broad, very large wind-rush swelling ------------------
    r = rng('rush')
    a0, a1 = 58.7, 63.4
    i0, n = int(a0 * SR), int((a1 - a0) * SR)
    t = a0 + tt(n)
    gpar = [(r.uniform(0.6, 1.5) / 1.3, r.uniform(0, 6)) for _ in range(3)]

    def rush_gain(f, tm):
        u = np.clip((tm - 59.0) / 4.2, 0, 1)
        fc = 2400 * 0.17 ** u
        gust = 0.7 + 0.3 * np.sin(sum(2 * np.pi * a * tm + p for a, p in gpar))
        return (logband(f, fc, 1.4) + 0.35 * u / (1 + (f / 120) ** 2)) * gust

    rush = snoise2(n, rush_gain, r, t0=a0, corr=0.25)
    rush *= auto(t, [(58.7, -90), (58.71, -40), (59.25, -19), (60.5, -18), (62.6, -14), (63.2, -11),
                      (63.32, -90)])
    M.x[:, i0:i0 + n] += rush * db(-6)

    # ---- 63.2 HUGE splash, long tail, waves on the timber, the giant float settling ----------
    r = rng('huge')
    n = int(2.8 * SR)
    t = tt(n)
    imp = np.sin(2 * np.pi * np.cumsum(72 * np.exp(-t / 0.22) + 22) / SR) * np.exp(-t / 0.5) \
        * (1 - np.exp(-t / 0.004))
    a, b = r.standard_normal(n), r.standard_normal(n)
    big = np.zeros((2, n))
    for ch, sgn in enumerate((1, -1)):
        w = 0.8 * a + 0.6 * sgn * b
        big[ch] = (1.0 * lp(w, 170, 4) * np.exp(-t / 0.9) * (1 - np.exp(-t / 0.02))
                   + 0.7 * bp(w, 250, 9000) * np.exp(-t / 0.33) * (1 - np.exp(-t / 0.004))
                   + 0.8 * bp(w, 110, 1500) * np.exp(-t / 0.7) * (1 - np.exp(-t / 0.01)))
    big = norm(big) + 0.9 * pan_mono(norm(imp), 0.0)
    M.add(fade(norm(big), 0.0003, 0.3), 63.2, -1.5)
    a0, a1 = 63.3, 66.0
    n = int((a1 - a0) * SR)
    t = a0 + tt(n)
    dens = (520 * np.exp(-(t - 63.35) / 0.9) + 25) * (1 - ramp(t, 65.2, 66.0)) * ramp(t, 63.3, 63.5)
    M.add(patter(dens, r, bubbles=0.06, bub_f=(400, 1800)), a0, -8)
    for _ in range(14):
        ts = 63.45 + r.exponential(0.7)
        if ts < 65.4:
            M.add(splash(r, r.uniform(0.9, 1.8)), ts, -13 - 4 * (ts - 63.4), r.uniform(-0.8, 0.8))
    r = rng('big-slaps')
    for ts, g, p in [(64.1, -9, -0.3), (64.8, -10, 0.25), (65.6, -12, -0.1)]:
        M.add(hull_slap(r, r.uniform(1.6, 1.9)), ts, g, p)
    r = rng('float')
    n = int(1.7 * SR)
    t = tt(n)
    exc = lp(r.standard_normal(n), 500) * (np.minimum(1, t / 0.07) * np.exp(-t / 0.3)
                                           + 0.6 * (t > 0.38) * np.exp(-np.clip(t - 0.38, 0, None) / 0.25))
    hollow = ss.fftconvolve(exc, modal([64, 99, 143, 207, 296, 420], [.3, .25, .2, .15, .1, .07],
                                       [1, .8, .6, .45, .3, .2], 1.7))[:n]
    water = bp(r.standard_normal(n), 150, 1800) * np.minimum(1, t / 0.05) * np.exp(-t / 0.35)
    fl = norm(hollow) + 0.45 * norm(water)
    for tb in [0.18, 0.45, 0.7, 1.0]:
        g_ = bubble(r.uniform(130, 260), r.uniform(0.03, 0.06), 0.5)
        i = int(tb * SR)
        fl[i:i + len(g_)] += 0.3 * g_[:n - i]
    M.add(fade(norm(fl), 0.002, 0.2), 64.4, -10, 0.45)

    # ---- 66-70 the immense line's low creak, timber, quiet breath ---------------------------
    r = rng('immense')
    M.add(creak(r, 4.0, rate=(5, 14), modes=(41, 67, 95, 133, 186, 262), q=30, wobble=2,
                grain=0.05), 66.0, -10, 0.1)
    r = rng('creaks-66')
    M.add(creak(r, 1.0, rate=(40, 100)), 66.9, -22, -0.4)
    M.add(creak(r, 0.8, rate=(30, 80), modes=(260, 430, 690, 1020)), 68.7, -23, 0.3)
    r = rng('breath-66')
    for tb, k, d, g in [(66.5, 'ex', 0.9, -33), (68.1, 'in', 0.5, -38), (68.7, 'ex', 1.0, -34),
                        (69.75, 'in', 0.35, -36)]:
        M.add(breath(r, d, k, 0.6), tb, g, -0.05)
    r = rng('laps-66')
    for tl in [66.6, 69.3, 71.9]:
        M.add(hull_slap(r, 1.1), tl, -25, r.uniform(-0.5, 0.5))

    # ---- 70-73 organic movement: an enormous eyelid opening (deep, wet, slow, very low) ------
    r = rng('eyelid')
    a0, dur = 70.0, 3.1
    n = int(dur * SR)
    t = tt(n)
    u = t / dur
    body = lp(r.standard_normal(n), 380, 4)
    lo, hi = bp(body, 60, 140), bp(body, 140, 300)
    body = (1 - u) * lo + u * hi * 0.9 + 0.3 * body
    slip = creak(r, dur, rate=(5, 18), modes=(75, 130, 210, 320), q=5, wobble=3, grain=0.0,
                 attack=0.3)
    wet = bp(r.standard_normal(n), 300, 1400) * np.abs(lp(slip, 40))
    lid = norm(body) * (0.5 + 0.5 * slow_mod(t, 0.9, r)) + 0.8 * norm(slip) + 0.5 * norm(wet)
    for tb in [0.5, 1.3, 1.9, 2.6]:
        g_ = bubble(r.uniform(110, 210), r.uniform(0.05, 0.09), 0.3)
        i = int(tb * SR)
        lid[i:i + len(g_)] += 0.25 * g_[:n - i]
    lid *= np.sin(np.pi * u) ** 0.7
    M.add(pan_mono(fade(norm(lid), 0.2, 0.2), 0.0), a0, -17)

    # ---- 70.4-71.1 the moon's skin tears at each jerk of the lids: wet, fibrous rips ----------
    r = rng('tear')
    for t_r, d_r, g_r in [(70.36, 0.40, -15), (70.82, 0.50, -13), (71.02, 0.55, -15)]:
        n = int(d_r * SR)
        t = tt(n)
        fib = creak(r, d_r, rate=(60, 160), modes=(240, 410, 700, 1150, 1800), q=6, wobble=3,
                    grain=0.7, attack=0.05)
        wet = bp(r.standard_normal(n), 400, 2600) * np.abs(lp(r.standard_normal(n), 25)) * np.exp(-t / (0.4 * d_r))
        M.add(fade(norm(0.8 * norm(fib) + 0.6 * norm(wet)), 0.003, 0.08), t_r, g_r, r.uniform(-0.2, 0.2))

    # ---- 71.42 it finds him: a sub-bass blow as the eye locks on, and a small wet click --------
    r = rng('lock')
    n = int(2.2 * SR)
    t = tt(n)
    f = 28 + 46 * np.exp(-t / 0.09)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.75)
    sub += 0.35 * lp(r.standard_normal(n), 90, 2) * np.exp(-t / 0.5)
    M.add(fade(norm(sub), 0.002, 0.3), 71.40, -8)
    n = int(0.05 * SR)
    click = bp(r.standard_normal(n), 900, 4200) * np.exp(-tt(n) / 0.008)
    M.add(norm(click), 71.40, -20)

    # ---- 73-76 underwater: the hook scrapes wood, THUNK at 74.6, the line tightens -----------
    r = rng('under')
    M.add(creak(r, 1.35, rate=(25, 70), modes=(180, 310, 520, 760, 1100, 1450, 2300), q=12,
                wobble=4, grain=0.3, attack=0.1), 73.15, -9, 0.1)
    n = int(1.4 * SR)
    t = tt(n)
    wood = modal([58, 92, 137, 205, 290], [.25, .2, .15, .11, .08], [1, .8, .6, .45, .3], 1.4)
    iron = modal([233, 411, 597, 862, 1190, 1630], [.6, .5, .4, .3, .25, .2],
                 [.7, .6, .5, .4, .3, .2], 1.4)
    th = np.sin(2 * np.pi * np.cumsum(60 * np.exp(-t / 0.06) + 42) / SR) * np.exp(-t / 0.16)
    thunk = norm(strike(wood, 7, r)) + 0.7 * norm(strike(iron, 3, r)) + 0.9 * th
    M.add(fade(norm(thunk), 0.0005, 0.2), 74.6, -9, 0.05)
    # 74.38: the hook breaks the surface beside the bow (the cut goes up to the waterline here), a cascade off it
    M.add(splash(r, 1.5), 74.38, -11, 0.1)
    M.add(splash(r, 0.8), 74.52, -16, 0.25)
    M.add(groan(r, 1.3, low=0.5, rate=(6, 22)), 74.85, -9, 0.0)
    n = int(3.4 * SR)
    t = tt(n)
    uw = lp(r.standard_normal(n), 220, 3) * (0.6 + 0.4 * lpn(n, 1.5, r))
    M.add(pan_mono(fade(norm(uw), 0.15, 0.15), 0.0), 72.8, -24)
    for tb in [73.3, 73.9, 74.25]:
        M.add(bubble(r.uniform(160, 380), r.uniform(0.03, 0.06), 0.6), tb, -26, r.uniform(-0.5, 0.5))

    # muffle everything under the surface, 73-74.35 (low-pass), crossfading in and out; the catch is heard in the air
    a0, a1 = 72.6, 76.4
    i0, i1 = int(a0 * SR), int(a1 * SR)
    seg = M.x[:, i0:i1]
    muff = lp(lp(seg, 420, 4), 900, 2) * db(4)
    tw = a0 + tt(i1 - i0)
    w = ramp(tw, 72.9, 73.05) * (1 - ramp(tw, 74.30, 74.40))
    M.x[:, i0:i1] = seg * (1 - w) + muff * w

    # ---- 76-80 the colossal reel motif ------------------------------------------------------------
    r = rng('colossal')
    t = 76.0
    while t < 80.0:
        u = (t - 76.0) / 4.0
        M.add(big_click(r), t, -8 + 2 * u + r.uniform(-1, 0.5), r.uniform(-0.15, 0.15))
        t += r.uniform(0.9, 1.1) / (2 + 3 * u ** 1.3)
    r = rng('groans-76')
    M.add(groan(r, 1.9, low=0.6, rate=(8, 26)), 76.25, -13, -0.35)
    M.add(groan(r, 1.9, low=0.75, rate=(10, 30)), 78.3, -13, 0.35)
    r = rng('pour')
    a0, a1 = 76.4, 79.7
    n = int((a1 - a0) * SR)
    t = a0 + tt(n)
    pour = snoise2(n, lambda f, tm: logband(f, 900, 1.6) + 0.4 / (1 + (f / 180) ** 2), r, t0=a0, corr=0.3)
    pour *= 0.6 + 0.4 * slow_mod(t, 0.7, r)
    pour = pour / np.sqrt(np.mean(pour ** 2)) + 0.6 * norm(patter(np.full(n, 160.0), r, 0.05,
                                                                (500, 1800))) * 3
    pour *= auto(t, [(76.4, -90), (76.5, -40), (77.2, -19), (79.0, -18), (79.5, -40), (79.7, -90)])
    M.add(pour, a0, -8)
    r = rng('air-rise')
    a0, a1 = 76.4, 80.0
    n = int((a1 - a0) * SR)
    t = a0 + tt(n)
    air = snoise2(n, lambda f, tm: logband(f, 300 * 10 ** np.clip((tm - 76.5) / 3.5, 0, 1), 1.1),
                  r, t0=a0, corr=0.2)
    air *= auto(t, [(76.4, -90), (76.5, -55), (78.0, -34), (79.5, -20), (80.0, -15)])
    M.add(air, a0, -4)

    # ---- 80.000: all sound cuts to digital silence ------------------------------------------
    M.x[:, int(CUT * SR):] = 0.0
    return M.x


# ---------------------------------------------------------------------- measurement
def k_weight(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return ss.lfilter(b2, a2, ss.lfilter(b1, a1, x, axis=-1), axis=-1)


def block_power(x, blk=0.4, hop=0.1):
    y = k_weight(x)
    cs = np.cumsum(np.pad(y ** 2, ((0, 0), (1, 0))), axis=1)
    B, H = int(blk * SR), int(hop * SR)
    st = np.arange(0, x.shape[1] - B + 1, H)
    return st, ((cs[:, st + B] - cs[:, st]) / B).sum(axis=0)


def integrated_lufs(x):
    _, z = block_power(x)
    lk = -0.691 + 10 * np.log10(z + 1e-30)
    z = z[lk > -70]
    rel = -0.691 + 10 * np.log10(z.mean()) - 10
    z = z[-0.691 + 10 * np.log10(z) > rel]
    return -0.691 + 10 * np.log10(z.mean())


def true_peak_db(x):
    up = ss.resample_poly(x, 4, 1, axis=1)
    return 20 * np.log10(np.max(np.abs(up)) + 1e-30)


def limit(x, ceil_db):
    """Look-ahead peak limiter with 4x oversampled detection (true-peak aware)."""
    c = db(ceil_db)
    up = ss.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(up).max(axis=0)[:4 * x.shape[1]].reshape(-1, 4).max(axis=1)
    g = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    W = int(0.012 * SR)
    g = minimum_filter1d(g, size=2 * W + 1)
    g = uniform_filter1d(g, size=W)
    return x * g


def master(x):
    x = x.copy()
    for _ in range(6):
        x *= db(TARGET_LUFS - integrated_lufs(x))
        x = limit(x, TP_CEIL_DB)
    x[:, int(CUT * SR):] = 0.0
    return x


# --------------------------------------------------------------------------- picture
def plot(x, path):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    m = x.mean(axis=0)
    f, ts, S = ss.spectrogram(m, fs=SR, window='hann', nperseg=4096, noverlap=4096 - 1024)
    SdB = 10 * np.log10(S + 1e-16)
    fl = np.geomspace(20, 20000, 420)
    SdB = SdB[np.clip(np.searchsorted(f, fl), 0, len(f) - 1), :]
    st, z = block_power(x)
    mom = -0.691 + 10 * np.log10(z + 1e-30)
    fig, ax = plt.subplots(3, 1, figsize=(24, 11), sharex=True,
                           gridspec_kw={'height_ratios': [3.2, 1.2, 1.0]})
    vmax = np.percentile(SdB, 99.7)
    ax[0].pcolormesh(ts, fl, SdB, shading='auto', cmap='magma', vmin=vmax - 90, vmax=vmax)
    ax[0].set_yscale('log')
    ax[0].set_ylim(20, 20000)
    ax[0].set_ylabel('Hz')
    ax[0].set_title('Please Do Not Feed the Moon: previs temp sound (procedural), 88.000 s')
    tw = np.arange(x.shape[1]) / SR
    step = 40
    ax[1].plot(tw[::step], x[0, ::step], lw=0.3, color='#4a90d9')
    ax[1].plot(tw[::step], -np.abs(x[1, ::step]), lw=0.3, color='#d98a4a')
    ax[1].set_ylim(-1, 1)
    ax[1].set_ylabel('L / -|R|')
    ax[2].plot((st + 0.2 * SR) / SR, mom, lw=0.8, color='k')
    ax[2].axhline(TARGET_LUFS, color='r', lw=0.6, ls='--')
    ax[2].set_ylim(-70, -5)
    ax[2].set_ylabel('momentary LUFS')
    ax[2].set_xlabel('s')
    ax[2].set_xlim(0, DUR)
    ax[2].set_xticks(np.arange(0, 89, 2))
    for i, (tc, lab) in enumerate(CUES):
        for a in ax:
            a.axvline(tc, color='cyan' if a is ax[0] else '0.5', lw=0.5, alpha=0.7)
        ax[0].text(tc + 0.08, 20000 / (1.7 ** (i % 4)) * 0.85, lab, color='w', fontsize=7,
                   rotation=0, va='top', ha='left')
    fig.tight_layout()
    fig.savefig(path, dpi=100)
    plt.close(fig)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[1])
    ap.add_argument('--no-png', action='store_true')
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    x = master(build())
    assert x.shape == (2, N)
    wav = os.path.join(OUT, 'previs_sound.wav')
    sf.write(wav, x.T, SR, subtype='PCM_24')
    print(f'wrote {wav}: {x.shape[1]} samples, {x.shape[1] / SR:.3f} s')
    print(f'integrated {integrated_lufs(x):.2f} LUFS, true peak {true_peak_db(x):.2f} dBTP (internal)')
    st, z = block_power(x)
    mom = -0.691 + 10 * np.log10(z + 1e-30)
    sec = (st / SR).astype(int)
    row = ['%2d:%5.1f' % (s, mom[sec == s].max()) for s in range(0, 80)]
    for i in range(0, 80, 10):
        print('  '.join(row[i:i + 10]))
    if not args.no_png:
        png = os.path.join(OUT, 'previs_sound.png')
        plot(x, png)
        print(f'wrote {png}')


if __name__ == '__main__':
    main()
