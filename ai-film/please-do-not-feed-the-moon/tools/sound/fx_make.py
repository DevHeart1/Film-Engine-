#!/usr/bin/env python3
"""Makes every sound of the effects plan into audio/gen/fx/, on a chosen clock.

    python3 tools/sound/fx_make.py --clock v3          # every layer of audio/fx_plan.json for cut v3
    python3 tools/sound/fx_make.py --clock v4 --only moon_pressure

Three kinds of source, all deterministic:
  1. earshot's offline sound maker (no models): new takes of public-domain recordings, by id and seed
     (`earshot make --sound ID --seed N`), rendered once into audio/gen/fx/earshot/ by the earshot venv.
  2. the takes' own sound (out/beat1, out/beat2 fix 2 parts, on cut v3's clock), cleaned by
     harmonic/percussive separation so no music or tonal pad survives, into audio/gen/fx/takes/.
  3. our synthesis (tools/sound/fx_lib.py): noise sculpting, modal resonators, stick-slip, bubbles,
     bowed wire, Shepard-Risset glissando, synthetic large-space impulse responses, resampling.

Each plan layer names a generator below (`make.gen`) and its parameters. A generator gets the
clock (event times), the layer's start t0 and length dur (spans change length between clocks),
and a seeded random generator (seed = the layer id), and returns stereo audio and, for one-shots,
`hit`: the seconds into the sound where its key moment is (fx_build aligns it to the event).
Every layer's source is written to audio/gen/fx/<clock>/<layer id>.wav (float32), peak 0 dBFS.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy import signal as ss

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fx_lib as L  # noqa: E402
from fx_lib import SR, ns, tt  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = os.path.join(ROOT, 'audio', 'gen', 'fx')
PLAN = os.path.join(ROOT, 'audio', 'fx_plan.json')
EVENTS = os.path.join(ROOT, 'audio', 'events.json')
EARSHOT_PY = os.environ.get('EARSHOT_PY', '/root/leonxlnx/earshot/.venv/bin/python')

# --------------------------------------------------------------------------- the clock
class Clock:
    def __init__(self, name):
        doc = json.load(open(EVENTS))
        self.name = name
        self.dur = doc['clocks'][name]['seconds']
        self.ev = {k: v[name] for k, v in doc['events'].items() if v.get(name) is not None}

    def t(self, ref, off=0.0):
        """an event name, or [name, offset], or a number -> seconds on this clock"""
        if isinstance(ref, (list, tuple)):
            ref, off2 = ref
            off += off2
        if isinstance(ref, (int, float)):
            return float(ref) + off
        return self.ev[ref] + off

    def has(self, name):
        return name in self.ev


# ---------------------------------------------------------------- earshot assets (no models)
EARSHOT = {
    # name: (design id, seed, extra make() kwargs)
    'wind_open': ('wind/open', 0, {'dur': 20}),
    'underwater': ('underwater/deep', 0, {'dur': 20}),
    'splash_big0': ('splash/big', 0, {}),
    'splash_big1': ('splash/big', 1, {}),
    'splash_plunge': ('splash/plunge', 0, {}),
    'splash_small': ('splash/small', 1, {}),
    'heart': ('heart/beat', 0, {}),
    'gasp0': ('gasp/breath', 0, {}),
    'gasp1': ('gasp/breath', 1, {}),
    'pant': ('breath/pant', 0, {}),
    'sigh': ('sigh/person', 0, {}),
    'ice0': ('ice/crack', 0, {}),
    'ice1': ('ice/crack', 1, {}),
    'crate': ('break/crate', 0, {}),
    'cloth_tear': ('cloth/tear', 0, {}),
    'mud0': ('step/mud', 0, {}),
    'mud1': ('step/mud', 1, {}),
    'crunch': ('apple/bite', 0, {}),
    'cow': ('cow/moo', 0, {}),
    'elephant': ('elephant/trumpet', 0, {}),
    'bear': ('bear/growl', 0, {}),
    'wolf': ('wolf/howl', 0, {}),
    'whoosh_long': ('whoosh/long', 0, {}),
    'whoosh_deep': ('whoosh/deep', 0, {}),
    'leather': ('leather/grab', 0, {}),
    'gurgle': ('drain/gurgle', 0, {}),
    'bubbles': ('bubble/rise', 0, {}),
    'door_creak': ('door/creak', 0, {}),
    'wood_hit': ('hit/wood', 0, {}),
    'thunder_roll': ('thunder/roll', 0, {}),
    # chosen by earshot rank among candidates (audio/gen/fx/cand/rank.json)
    'waves_sand1': ('waves/sand', 1, {'dur': 30}),
    'waves_rocks': ('waves/rocks', 0, {'dur': 30}),
    'waves_pebbles': ('waves/pebbles', 0, {'dur': 30}),
    'ratchet1': ('ratchet/wrench', 1, {}),
    'ratchet0': ('ratchet/wrench', 0, {}),
    'freewheel0': ('bicycle/freewheel', 0, {}),
    'clip_snap': ('clip/snap', 0, {}),
    'twigs0': ('twigs/snap', 0, {}),
    'twigs1': ('twigs/snap', 1, {}),
    'velcro0': ('velcro/rip', 0, {}),
    'velcro1': ('velcro/rip', 1, {}),
    'zip_tie': ('zip_tie/pull', 0, {}),
    'puddle1': ('step/puddle', 1, {}),
    'envelope_tear': ('envelope/tear', 0, {}),
    'paper_rip': ('paper/rip', 0, {}),
    'crate1': ('break/crate', 1, {}),
    'pot_clang': ('pot/clang', 0, {}),
    'tree_fall': ('tree/fall', 0, {}),
    'door_creak2': ('door/creak', 2, {}),
    'swing_creak': ('swing/creak', 0, {}),
    'shower': ('shower/run', 0, {'dur': 8}),
    'hose': ('hose/spray', 0, {}),
    'pant1': ('breath/pant', 1, {}),
    'pant2': ('breath/pant', 2, {}),
    'gasp2': ('gasp/breath', 2, {}),
    'gasp3': ('gasp/breath', 3, {}),
    'gong_swell': ('swell/gong', 0, {}),
    'whoosh_rope': ('whoosh/rope', 0, {}),
    'wind_gale': ('wind/gale', 0, {'dur': 12}),
    'suck_in': ('suck/in', 0, {}),
    # the line snap, second design (the first read as 'reverse cymbal / swish')
    'whip_crack0': ('whip/crack', 0, {}),
    'whip_crack1': ('whip/crack', 1, {}),
    'bow_shot0': ('bow/shot', 0, {}),
    'bow_shot1': ('bow/shot', 1, {}),
    'crossbow0': ('crossbow/shot', 0, {}),
    'whip_swish0': ('whip/swish', 0, {}),
}


def earshot_assets(names=None):
    """render the earshot designs not yet on disk, in one earshot process; returns {name: info}"""
    d = os.path.join(GEN, 'earshot')
    os.makedirs(d, exist_ok=True)
    info_path = os.path.join(d, 'assets.json')
    info = json.load(open(info_path)) if os.path.exists(info_path) else {}
    want = [k for k in (names or EARSHOT) if not os.path.exists(os.path.join(d, k + '.wav'))]
    if want:
        job = {k: [EARSHOT[k][0], EARSHOT[k][1], EARSHOT[k][2], os.path.join(d, k + '.wav')] for k in want}
        code = (
            'import json,sys\nfrom earshot import api\n'
            'job=json.loads(sys.argv[1]);out={}\n'
            'for k,(sid,seed,kw,path) in job.items():\n'
            '    r=api.make(sid,path,sound=sid,seed=seed,**kw)\n'
            '    t=(r.get("takes") or [{}])[0]\n'
            '    out[k]={"design":sid,"seed":seed,"summary":r["summary"].split(chr(10))[0],'
            '"peak_s":t.get("peak_s"),"onset_s":t.get("onset_s"),"dur_s":t.get("dur_s"),'
            '"member":t.get("member"),"checks":t.get("checks")}\n'
            'print(json.dumps(out))\n')
        res = subprocess.run([EARSHOT_PY, '-c', code, json.dumps(job)], capture_output=True, text=True)
        if res.returncode:
            raise RuntimeError(res.stderr[-2000:])
        info.update(json.loads(res.stdout.strip().splitlines()[-1]))
        json.dump(info, open(info_path, 'w'), indent=1)
    return info


def es(name, mono=True):
    """an earshot asset as float64 at 48 kHz"""
    path = os.path.join(GEN, 'earshot', name + '.wav')
    if not os.path.exists(path):
        earshot_assets([name])
    x, sr = sf.read(path, always_2d=True)
    x = x.T.astype(float)
    if sr != SR:
        x = ss.resample_poly(x, SR, sr, axis=-1)
    return x.mean(0) if mono else (x if x.shape[0] == 2 else np.vstack([x[0], x[0]]))


# ------------------------------------------------------------------- the takes' own sound
TAKE_PARTS = {   # cut v3's three picture parts with sound (tools/fix2.py PARTS: their dst files)
    'beat1': ('out/beat1/B1_t1_fix2.mp4', 0.0),       # on cut v3 from 0.000 (gain +4 dB in the cut)
    'b2a': ('out/beat2/B2A_t1_fix2.mp4', 40.375),     # from 40.375
    'b2b': ('out/beat2/B2B_t1_fix2.mp4', 66.0833),    # from 66.083
}


def residual(x):
    """harmonic/percussive separation as tools/fix2.py and b1_sound2.py: keep the percussive/noisy
    part (soft mask P^2/(H^2+P^2), STFT 4096 Hann hop 1024, medians 31 frames x 17 bins)"""
    from scipy.ndimage import median_filter
    out = np.zeros_like(x)
    for c in range(x.shape[0]):
        _, _, Z = ss.stft(x[c], SR, window='hann', nperseg=4096, noverlap=3072)
        S = np.abs(Z)
        H = median_filter(S, size=(1, 31))
        P = median_filter(S, size=(17, 1))
        m = P ** 2 / (H ** 2 + P ** 2 + 1e-12)
        _, y = ss.istft(Z * m, SR, window='hann', nperseg=4096, noverlap=3072)
        out[c] = L.pad_to(y, x.shape[1])
    return out


def take_clean(part):
    """the part's own sound, HPSS-cleaned, cached in audio/gen/fx/takes/<part>.wav (part-local time)"""
    d = os.path.join(GEN, 'takes')
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, part + '.wav')
    if not os.path.exists(path):
        src = os.path.join(ROOT, TAKE_PARTS[part][0])
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)
        y = residual(x)
        sf.write(path, y.T.astype(np.float32), SR, subtype='FLOAT')
    x, _ = sf.read(path, always_2d=True)
    return x.T


# ------------------------------------------------------------------------ shared shapes
def moon_breath(ck, t_abs, start='reflection_slides'):
    """0..1, the moon's slow breathing: period 10 s, 8 s once the moon is near; inhale 40 % of a cycle"""
    t0 = ck.t(start)
    near = ck.t('moon_descends')
    per = np.where(t_abs < near, 10.0, 8.0)
    ph = np.cumsum(1.0 / per) / SR + (t_abs[0] - t0) / 10.0
    ph = ph % 1.0
    up = np.clip(ph / 0.4, 0, 1)
    down = np.clip((ph - 0.4) / 0.6, 0, 1)
    return np.where(ph < 0.4, L.smoothstep(up), 1 - L.smoothstep(down))


def rel_pts(ck, t0, pts):
    """[[event, offset, value], ...] -> (times relative to t0, values)"""
    ts = np.array([ck.t(e, o) - t0 for e, o, _ in pts])
    vs = np.array([v for _, _, v in pts], float)
    k = np.argsort(ts, kind='stable')
    return ts[k], vs[k]


def curve(ck, t0, n, pts, default):
    if not pts:
        return np.full(n, float(default))
    ts, vs = rel_pts(ck, t0, pts)
    return np.interp(tt(n), ts, vs)


# ======================================================================== ATMOS generators
def swell(ck, t0, n, period, tag):
    """the swell's phase (cycles), its 0..1 height and period (s): the period follows an event curve;
    the phase is seeded by `tag` so the sea and the hull slaps it drives share one swell"""
    per = curve(ck, t0, n, period, 5.5)
    r = L.rng('swell/' + tag)
    ph = np.cumsum(1.0 / per) / SR + r.uniform(0, 1)
    sw = 0.5 + 0.5 * np.sin(2 * np.pi * ph)
    sw = sw * (0.75 + 0.25 * L.slow_mod(n, 13.0, r))
    return ph, sw, per


def loop_bed(x, n, r, xf=2.0):
    """a stereo bed looped to n samples from a seeded offset, with equal-power crossfades"""
    x = x if x.ndim == 2 else np.vstack([x, x])
    m = x.shape[1]
    k = ns(xf)
    out = np.zeros((2, n))
    pos = 0
    off = int(r.uniform(0, max(1, m - k - 1)))
    first = True
    while pos < n:
        seg = x[:, off:].copy() if first else x.copy()
        first = False
        L_ = seg.shape[1]
        if pos > 0:
            w = np.sin(0.5 * np.pi * (np.arange(min(k, L_)) + 0.5) / k)
            seg[:, :len(w)] *= w
            j = min(len(w), n - pos)
            out[:, pos:pos + j] *= np.cos(0.5 * np.pi * (np.arange(j) + 0.5) / k)[None, :]
        j = min(L_, n - pos)
        out[:, pos:pos + j] += seg[:, :j]
        pos += L_ - k
    return out


def stft_shape(x, gain_fr):
    """apply a per-frame spectral gain (bins x frames, frames on fx_lib.HOP) to stereo x"""
    from scipy import signal as ss_
    n = x.shape[1]
    out = np.zeros_like(x)
    for c in range(2):
        _, _, Z = ss_.stft(x[c], SR, window='hann', nperseg=L.NPS, noverlap=L.NPS - L.HOP, boundary=None,
                           padded=True)
        g = gain_fr(Z.shape[1])
        Z = Z * g
        _, y = ss_.istft(Z, SR, window='hann', nperseg=L.NPS, noverlap=L.NPS - L.HOP, boundary=None)
        out[c] = L.pad_to(y, n)
    return out


def g_sea(ck, r, dur, t0, period=None, wash_lp=None, breath=0.0, density=3.0, far=0.5, swell_tag='open',
          chop=0.0, wash_fc=420.0, beds=(('waves_sand1', 1.0), ('waves_rocks', 0.55)), slow=None, synth=0.3):
    """the sea round the boat: earshot's new takes of public-domain sea recordings (waves on sand and on
    rocks) as the body, a little shaped-noise wash on a seeded swell under it, small water. Event curves
    [[event, offset, value], ...] drive: `slow` (0..1: the beds give way to copies slowed to 0.8x, heavier and
    lower), `wash_lp` (a moving low-pass, Hz) and `breath` (0..1: the level follows the moon's slow
    breathing instead of the sea's own)."""
    n = ns(dur)
    t = tt(n)
    sl = curve(ck, t0, n, slow, 0.0) if slow else None
    bed = np.zeros((2, n))
    for name, g in beds:
        x = es(name, mono=False)
        a = loop_bed(x, n, r)
        if sl is not None and sl.max() > 0:
            b = loop_bed(L.resample(x, 0.8), n, r)
            bed += g * (a * np.cos(0.5 * np.pi * sl)[None, :] + b * np.sin(0.5 * np.pi * sl)[None, :])
        else:
            bed += g * a
    ph, sw, per = swell(ck, t0, n, period, swell_tag)
    lpc = curve(ck, t0, n, wash_lp, 2600.0)
    br = curve(ck, t0, n, breath, 0.0) if isinstance(breath, list) else np.full(n, float(breath))
    mb = moon_breath(ck, t0 + t)
    amp_real = (1 - br) + br * (0.05 + 0.95 * mb ** 1.6)
    amp_syn = (0.35 + 0.65 * sw ** 1.6) * (1 - br) + br * (0.05 + 0.95 * mb ** 1.6)
    hop = L.HOP / SR
    f = np.fft.rfftfreq(L.NPS, 1.0 / SR)[:, None]

    def gain_fr(nfr):
        tf = np.arange(nfr) * hop
        lp_fr = np.interp(tf, t, lpc)[None, :]
        am = np.interp(tf, t, amp_real)[None, :]
        return am / (1 + (f / lp_fr) ** 4)

    bed = stft_shape(L.hp(bed, 25), gain_fr)
    nfr = int(np.ceil(n / L.HOP)) + 2
    tf = np.arange(nfr) * hop
    lp_fr = np.interp(tf, t, lpc)[None, :]
    am_fr = np.interp(tf, t, amp_syn)[None, :]
    gain = lambda f_, _: (L.logband(f_, wash_fc, 1.5) + 0.35 * L.logband(f_, 1600, 1.0)) * L.pink_tilt(f_, 300) \
        / (1 + (f_ / lp_fr) ** 4) * am_fr
    wash = L.snoise2(n, gain, r, corr=0.35)
    gfar = lambda f_, tf_: L.logband(f_, 140, 1.2) * (0.6 + 0.4 * np.sin(2 * np.pi * tf_ / 17.0))
    farx = L.snoise2(n, gfar, r, corr=0.6) * far
    syn = 0.8 * wash + farx
    syn += 0.05 * L.patter(density * (0.3 + sw) * (1 - 0.8 * br), r, bubbles=0.25, bub_f=(350, 1400))
    if chop:
        gch = lambda f_, _: L.logband(f_, 900, 1.3)
        syn += L.snoise2(n, gch, r) * (0.5 + 0.5 * np.clip(L.lpn(n, 3, r), -1, 1)) * chop
    return L.norm(L.norm(bed) + synth * L.norm(syn))


def g_hull(ck, r, dur, t0, period=None, breath=0.0, size=0.6, swell_tag='open', wash_lp=None):
    """water lapping the timber: a hollow slap at each crest of the swell (the same swell as the sea
    with the same swell_tag) and a smaller answer on the way down; fewer as the sea breathes"""
    n = ns(dur)
    ph, sw, per = swell(ck, t0, n, period, swell_tag)
    lpc = curve(ck, t0, n, wash_lp, 2600.0)
    br = curve(ck, t0, n, breath, 0.0) if isinstance(breath, list) else np.full(n, float(breath))
    out = np.zeros((2, n))
    cross = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
    for i in cross:
        for frac, sz, g in ((0.12, size, 1.0), (0.55, size * 0.7, 0.45)):
            j = i + ns(frac * per[i] + r.uniform(-0.3, 0.3))
            if j >= n or j < 0:
                continue
            s = L.hull_slap(r, sz * r.uniform(0.8, 1.2))
            s = L.lp(s, float(min(lpc[j] * 1.4, 9000)))
            m = min(len(s), n - j)
            out[:, j:j + m] += L.stereo(s[:m] * g * r.uniform(0.5, 1.0) * (1 - 0.7 * br[j]), r.uniform(-0.35, 0.1))
    return L.norm(out)


def g_reuse(ck, r, dur, t0, layer, src_from=0.0):
    """another layer's sound again, from src_from seconds into it (the same sea, note for note)"""
    x, _ = sf.read(os.path.join(GEN, ck.name, layer + '.wav'), always_2d=True)
    return L.norm(L.pad_to(x.T[:, ns(src_from):], ns(dur)))


def g_wind(ck, r, dur, t0, src='wind_open', lp_hz=1800.0, hp_hz=120.0, gust=0.4):
    """wind: earshot's take of a real recording of wind over open land, looped with seeded
    equal-power crossfades, softened and gusting"""
    w = es(src, mono=False)
    n = ns(dur)
    out = np.zeros((2, n))
    xf = ns(1.5)
    pos = 0
    while pos < n:
        a = int(r.uniform(0, max(1, w.shape[1] - ns(6))))
        seg = w[:, a:a + ns(8)]
        seg = seg.copy()
        m = min(seg.shape[1], n - pos)
        if pos > 0:
            fi = np.sin(0.5 * np.pi * (np.arange(min(xf, m)) + 0.5) / xf)
            seg[:, :len(fi)] *= fi
            out[:, pos:pos + len(fi)] *= np.cos(0.5 * np.pi * (np.arange(len(fi)) + 0.5) / xf)[None, :] ** 1 \
                if pos + len(fi) <= n else 1
        out[:, pos:pos + m] += seg[:, :m]
        pos += seg.shape[1] - xf
    out = L.lp(L.hp(out, hp_hz), lp_hz)
    out *= (1 - gust + gust * L.slow_mod(n, 7.0, r))[None, :]
    return L.norm(out)


def g_air(ck, r, dur, t0):
    """the night's air: a barely-there noise floor so nothing is digitally dead"""
    n = ns(dur)
    x = np.vstack([L.lp(L.hp(r.standard_normal(n), 60), 900) for _ in range(2)])
    return L.norm(x)


def g_take(ck, r, dur, t0, part='beat1', src_from=0.0, lp_hz=None, hp_hz=40.0):
    """the take's own sound, HPSS-cleaned, from part-local src_from for dur seconds"""
    x = take_clean(part)
    a = ns(src_from)
    y = L.pad_to(x[:, a:], ns(dur))
    y = L.hp(y, hp_hz)
    if lp_hz:
        y = L.lp(y, lp_hz)
    return L.norm(y)


def g_sea_inhale(ck, r, dur, t0, top=2400.0):
    """the sea pulled back like an inhale: water drawn up the swell (a wash played backward, rising
    in band and level), ending in a held hush"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    fc = 160 * (top / 160) ** (x ** 1.3)
    hop = L.HOP / SR
    nfr = int(np.ceil(n / L.HOP)) + 2
    fcf = np.interp(np.arange(nfr) * hop, t, fc)
    g = lambda f, tf: L.logband(f, fcf[None, :], 1.4) * L.pink_tilt(f, 400)
    y = L.snoise2(n, g, r, corr=0.3)
    # drops and trickles running backward (rising) as the water is pulled
    dens = 25 * x ** 2
    p = L.patter(dens[::-1], r, bubbles=0.3)[:, ::-1]
    y = y + 0.12 * p
    env = (x ** 2.2) * (1 - L.smoothstep((x - 0.96) / 0.04))
    return L.norm(y * env[None, :])


# ========================================================================= MOON generators
def g_pressure(ck, r, dur, t0, f0=None, rumble=1.4, breath_depth=0.5, harm_amps=(1, .8, .55, .4, .28, .18),
               drive=1.8, quake=1.4, wobble=0.5):
    """the moon's presence: sub pressure (25-45 Hz) with inharmonic partials up to ~200 Hz (they rub, so it
    is a pressure, not a chord), a noise rumble and earshot's new take of a public-domain thunder roll lowered
    an octave and smeared into a texture; breathing with the moon. The partials above 60 Hz are what a laptop
    or phone can still play, so the pressure reads there. Each partial drifts on its own (wobble 0.5, about
    +-7 %) and the noise and thunder sit as loud as the tones: with steady partials earshot heard an
    'ambient synth pad' (AudioSet Music 0.18); drifting and rougher it reads as rumble only (Music gone)."""
    n = ns(dur)
    t = tt(n)
    f = curve(ck, t0, n, f0, 31.0)
    y = L.sub_voice(dur, f, r, harm=(1, 2.03, 3.07, 4.13, 5.3, 6.55), amps=harm_amps, wobble=wobble, drive=drive)
    mb = moon_breath(ck, t0 + t)
    breathe = 1 - breath_depth + breath_depth * (0.25 + 0.75 * mb)
    g = lambda ff, tf: L.logband(ff, 34, 0.8) + 0.5 * L.logband(ff, 90, 0.7)
    rum = L.snoise(n, g, r)
    th = L.pitch_down(L.norm(es('thunder_roll')), 12)
    qk = L.granular(th, dur, r, density=6, grain=(1.0, 2.5), pitch=(0.9, 1.1))
    qk = L.lp(L.hp(qk, 20), 260)
    z = L.norm(y) + rumble * L.norm(rum) + quake * L.norm(qk)
    z = L.hp(z * breathe, 18, 4)
    s = np.vstack([z, z]) + 0.2 * L.widen(L.bp(z, 70, 400), r, 0.8, 9)
    return L.norm(s)


def g_moon_call(ck, r, dur, t0, src='cow', semis=-31.0, lp_hz=420.0, sub=0.7, rt60=7.0, start=0.0, length=None):
    """the moon's voice: a real animal call (earshot's take of a public-domain recording) slowed and
    lowered by `semis` semitones like tape, so it is felt more than heard; a sub follows its envelope
    an octave under; then a vast synthetic space"""
    x = es(src)
    if length:
        x = x[ns(start):ns(start + length)]
    y = L.pitch_down(L.hp(x, 60), -semis)
    y = L.lp(L.hp(y, 16, 4), lp_hz, 4)
    env = np.sqrt(L.lp0(y ** 2, 4.0).clip(0))
    env = env / (L.peak(env) + 1e-12)
    m = len(y)
    s = np.sin(L.phase_from_freq(22.0 + 3.0 * L.lpn(m, 0.4, r))) * env
    y = L.norm(y) + sub * s
    ir = L.ir_space(r, rt60, bright=0.15, predelay=0.04)
    out = L.convolve(L.fade(y, 0.05, 0.5), ir, wet=0.55, dry=0.75)
    out = L.pad_to(out, ns(dur)) if dur else out
    return L.norm(L.fade(out, 0.01, 1.0))


def g_withdraw(ck, r, dur, t0, f_from=33.0, f_to=17.0):
    """the moon withdrawing: its pressure swells once and slides down and away, an exhale"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    f = f_from * (f_to / f_from) ** (x ** 0.8)
    y = L.sub_voice(dur, f, r, harm=(1, 2.03, 3.07, 4.13, 5.3, 6.55), wobble=0.4, drive=1.5)
    env = L.smoothstep(x / 0.15) * (1 - x) ** 1.6
    hop = L.HOP / SR
    nfr = int(np.ceil(n / L.HOP)) + 2
    fc = np.interp(np.arange(nfr) * hop, t, 600 * (50 / 600) ** x)
    g = lambda ff, tf: L.logband(ff, fc[None, :], 1.2)
    ex = L.snoise2(n, g, r, corr=0.5)
    s = np.vstack([y, y]) * env + 0.35 * L.norm(ex) * env
    return L.norm(s)


def g_whistle(ck, r, dur, t0, peak_at='shadow_full', rate=-0.24, c0=2600.0, c1=700.0, pan=(-0.7, 0.8)):
    """the descending whistle that never lands: a Shepard-Risset glissando falling forever, its
    spectral centre sliding down as the thing passes over, panned across, loudest on the shadow"""
    n = ns(dur)
    t = tt(n)
    y = L.shepard_risset(dur, r, rate_oct_s=rate, f_lo=55.0, n_oct=8, center=c0, center_end=c1, width_oct=1.1,
                         breathy=0.4)
    tp = ck.t(peak_at) - t0
    env = np.where(t < tp, L.smoothstep(t / max(tp, 0.1)) ** 1.5,
                   np.exp(-(t - tp) / max(dur - tp, 0.5) * 2.2))
    y = y * env
    p = np.interp(t, [0, dur], pan)
    s = L.stereo(y, p)
    ir = L.ir_space(r, 2.8, bright=0.6)
    out = L.convolve(s, ir, wet=0.35, dry=1.0)[:, :n]
    return L.norm(L.fade(out, 0.05, 0.3))


def g_inhale(ck, r, dur, t0):
    """the world's long held inhale before the eye: air and sea drawn in, rising, the pressure lifting
    a little in pitch, cut dead at the end"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    sea = g_sea_inhale(ck, r, dur, t0, top=3200.0)
    hop = L.HOP / SR
    nfr = int(np.ceil(n / L.HOP)) + 2
    fc = np.interp(np.arange(nfr) * hop, t, 300 * (2200 / 300) ** x)
    g = lambda ff, tf: L.logband(ff, fc[None, :], 0.7) + 0.4 * L.logband(ff, 2.5 * fc[None, :], 0.5)
    air = L.snoise2(n, g, r, corr=0.2)
    f = 27 + 9 * x ** 2
    sub = L.sub_voice(dur, f, r, harm=(1, 2.03, 3.07, 4.13, 5.3, 6.55), wobble=0.4, drive=1.4)
    env = x ** 1.8
    y = 0.6 * sea + 0.5 * L.norm(air) * env + 0.6 * np.vstack([sub, sub]) * env
    return L.norm(y)


def g_haul_pressure(ck, r, dur, t0, f_from=26.0, f_to=38.0):
    """the haul: the pressure at full strength, rising in pitch as the line is wound in"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    f = f_from * (f_to / f_from) ** x
    # inharmonic and drifting: with whole-number harmonics and drive 2.2 earshot heard 'rock music with
    # electric guitars, deep sub bass' under the haul
    y = L.sub_voice(dur, f, r, harm=(1, 2.03, 3.07, 4.13, 5.3, 6.55), wobble=0.4, amps=(1, .9, .7, .5, .35, .25), drive=1.8)
    g = lambda ff, tf: L.logband(ff, 40, 0.9)
    rum = L.snoise(n, g, r)
    s = L.norm(y) + 0.5 * L.norm(rum)
    s = np.vstack([s, s]) + 0.2 * L.widen(L.bp(s, 80, 300), r, 0.8)
    return L.norm(s * L.smoothstep(x / 0.08)[None, :])


# =========================================================================== FX generators
def g_clicks(ck, r, dur, t0, times=(0.0,), scale=1.0, lp_hz=12000.0, gains=None):
    """the reel's ratchet: one click at each relative time"""
    n = ns(dur)
    y = np.zeros(n)
    for k, tc in enumerate(times):
        c = L.ratchet_click(r, scale * r.uniform(0.95, 1.05)) * (gains[k] if gains else r.uniform(0.6, 1.0))
        i = ns(tc)
        m = min(len(c), n - i)
        if m > 0:
            y[i:i + m] += c[:m]
    return L.norm(L.stereo(L.lp(y, lp_hz), 0.1)), 0.0


def g_crank(ck, r, dur, t0, rate=24.0, scale=1.0, src='ratchet1', real=1.0):
    """cranking the reel: earshot's new take of a public-domain ratchet recording (ratchet/wrench), the
    stretch of it as long as the stroke, over a click train at the crank's rate and the gear's whirr"""
    n = ns(dur)
    x = es(src)
    env = np.sqrt(L.lp0(x ** 2, 20).clip(0))
    on = int(np.argmax(env > 0.2 * env.max()))
    seg = L.pad_to(x[on:], n)
    y = np.zeros(n)
    tc = 0.0
    while tc < dur:
        c = L.ratchet_click(r, scale * r.uniform(0.9, 1.1)) * r.uniform(0.5, 1.0)
        i = ns(tc)
        m = min(len(c), n - i)
        y[i:i + m] += c[:m]
        tc += r.uniform(0.85, 1.15) / rate
    wh = L.bp(r.standard_normal(n), 600, 2400) * 0.06
    e = np.sin(np.pi * np.clip(tt(n) / dur, 0, 1)) ** 0.4
    z = real * L.norm(seg) + 0.15 * L.norm(y + wh)
    return L.norm(L.stereo(L.fade(z * e, 0.003, 0.03), 0.15)), 0.0


def g_reel_lock(ck, r, dur, t0):
    """the reel locks: the last hard clicks of earshot's real ratchet (the pawl slamming home), a dull thunk
    of the reel body, the rod taking the load in a short creak"""
    n = ns(max(dur, 0.8))
    y = np.zeros(n)
    x = es('ratchet0')
    pk = int(np.argmax(np.abs(x)))
    c = L.fade(x[max(0, pk - ns(0.12)):pk + ns(0.12)], 0.002, 0.05)
    y[:len(c)] += L.norm(c)
    th = L.lp(r.standard_normal(ns(0.12)), 700) * np.exp(-tt(ns(0.12)) / 0.025)
    j = ns(0.12)
    y[j:j + len(th)] += 0.35 * L.norm(th)
    g = L.creak(r, 0.6, rate=(14, 30), modes=(110, 172, 255, 380, 520))
    j = ns(0.15)
    y[j:j + len(g)] += 0.3 * g[:n - j]
    return L.norm(L.stereo(y, 0.1)), 0.12


def g_cast(ck, r, dur, t0, swish_at=0.25):
    """the cast: the rod's tip cuts the air, the line pays off the spool"""
    n = ns(dur)
    t = tt(n)
    y = np.zeros((2, n))
    L_ = ns(0.35)
    tl = tt(L_)
    fc = 900 * (3800 / 900) ** (tl / 0.35)
    sw = np.zeros(L_)
    w = r.standard_normal(L_)
    for k in range(0, L_, 256):
        seg = w[k:k + 256]
        sw[k:k + 256] = L.bp(seg, fc[k] * 0.6, fc[k] * 1.6, 1) if len(seg) > 16 else 0
    sw *= np.sin(np.pi * tl / 0.35) ** 2
    i = ns(swish_at)
    y[:, i:i + L_] += L.stereo(L.norm(sw), np.linspace(-0.3, 0.4, L_))[:, :n - i]
    # pay-out: the line peeling off the spool, a fast soft flutter that slows
    m = n - i - ns(0.15)
    if m > 0:
        tm = tt(m)
        rate = 420 * np.exp(-tm / 0.6) + 40
        ph = L.phase_from_freq(rate)
        flut = (0.5 + 0.5 * np.sin(ph)) ** 3 * L.bp(r.standard_normal(m), 2000, 8000)
        flut *= np.exp(-tm / 0.5) * (1 - np.exp(-tm / 0.02))
        y[:, i + ns(0.15):] += 0.35 * L.stereo(L.norm(flut), 0.3)
    return L.norm(y), swish_at + 0.17


def g_small_splash(ck, r, dur, t0, src='splash_plunge', plop=0.4, size=0.5):
    """one small splash: the float into the reflection (earshot's real plunge, with a plop)"""
    x = es(src)
    x = L.hp(x, 120)
    hit = int(np.argmax(np.abs(x)))
    pre = ns(0.01)
    x = x[max(0, hit - pre):]
    from fx_lib import bubble
    b = bubble(r.uniform(420, 560), 0.025, 0.6)
    y = L.norm(x)
    y[:len(b)] += plop * b[:len(y)]
    syn = L.norm(splash(r, size).mean(0))
    m = min(len(y), len(syn))
    y[:m] += 0.4 * syn[:m]
    return L.norm(L.widen(L.fade(y, 0.001, 0.15), r, 0.3)), 0.01


def splash(r, size=1.0):
    """synthesized splash (stereo): a bright burst, a body, a plop, droplets falling back"""
    dur = 0.4 + 0.7 * size
    n = ns(dur)
    t = tt(n)
    e = (1 - np.exp(-t / 0.003)) * np.exp(-t / (0.035 + 0.09 * size))
    eb = (1 - np.exp(-t / 0.008)) * np.exp(-t / (0.05 + 0.12 * size))
    th = 0.5 * np.arccos(0.5)
    a, b = r.standard_normal(n), r.standard_normal(n)
    out = np.zeros((2, n))
    for ch, sgn in enumerate((1, -1)):
        w = a * np.cos(th) + sgn * b * np.sin(th)
        out[ch] = L.bp(w, 350, 9500) * e + 0.6 * L.lp(w, 700 / size ** 0.3) * eb
    plop = L.bubble(r.uniform(280, 520) / size ** 0.4, 0.02 * size ** 0.5, 0.6)
    m = min(len(plop), n)
    out[:, :m] += 0.35 * plop[:m] * L.peak(out)
    dens = 60 * size * np.exp(-t / (0.25 * size)) * (t > 0.08)
    out += 0.35 * L.norm(L.patter(dens, r)) * L.peak(out)
    return L.fade(L.norm(out), 0.0005, 0.08)


def g_bite(ck, r, dur, t0, twitch_at=None):
    """the bite: a tiny plip as the float twitches, then the float pulled under, a low gulp"""
    n = ns(dur)
    y = np.zeros(n)
    if twitch_at is not None:
        d = L.bubble(r.uniform(900, 1200), 0.012, 0.6)
        i = ns(twitch_at)
        y[i:i + len(d)] += 0.35 * d[:n - i]
    hit = ns(dur - 0.9) if twitch_at is not None else 0
    g = L.bubble(185, 0.06, 0.9)
    y[hit:hit + len(g)] += g[:n - hit]
    for k in range(5):
        b = L.bubble(r.uniform(300, 900), r.uniform(0.01, 0.025), r.uniform(0.3, 0.9))
        j = hit + ns(r.uniform(0.03, 0.4))
        m = min(len(b), n - j)
        if m > 0:
            y[j:j + m] += r.uniform(0.15, 0.4) * b[:m]
    sp = splash(r, 0.25).mean(0)
    m = min(len(sp), n - hit)
    y[hit:hit + m] += 0.5 * sp[:m]
    return L.norm(L.widen(y, r, 0.3)), hit / SR


def g_drag(ck, r, dur, t0, bursts=((0.0, 0.45),), rate=(260, 520), speed=1.3, real=1.0):
    """the reel's drag giving line: earshot's new take of a public-domain bicycle freewheel (the same
    pawl-on-teeth buzz), sped up, in bursts, over a synthesized fast ratchet"""
    n = ns(dur)
    y = np.zeros(n)
    fw = es('freewheel0')
    fw = L.resample(fw[int(np.argmax(np.abs(fw) > 0.1 * np.abs(fw).max())):], speed)
    for b0, bl in bursts:
        m = ns(bl)
        tm = tt(m)
        rr = rate[0] + (rate[1] - rate[0]) * np.sin(np.pi * np.clip(tm / bl, 0, 1))
        rr = rr * (1 + 0.15 * L.lpn(m, 12, r))
        ph = np.cumsum(rr) / SR
        exc = np.zeros(m)
        idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
        exc[idx] = r.uniform(0.5, 1.0, len(idx))
        ir = L.modal([2870, 4130, 5340, 6920], [.01, .008, .006, .004], [1, .8, .6, .4], 0.03)
        z = L.norm(ss.oaconvolve(exc, ir)[:m])
        a = int(r.uniform(0, max(1, len(fw) - m - 1)))
        real_seg = L.pad_to(fw[a:a + m], m)
        z = 0.45 * z + real * L.norm(real_seg)
        z *= np.sin(np.pi * np.clip(tm / bl, 0, 1)) ** 0.6
        i = ns(b0)
        k = min(m, n - i)
        y[i:i + k] += z[:k]
    return L.norm(L.stereo(y, 0.2)), 0.0


def g_creak(ck, r, dur, t0, low=1.0, rate=(14, 40), q=30, attack=0.3):
    """wood under load groaning like a body: slow stick-slip through low timber modes"""
    modes = np.array([110, 172, 255, 380, 520, 760]) * low
    y = L.creak(r, dur, rate=rate, modes=tuple(modes), q=q, wobble=2.0, grain=0.08, attack=attack)
    return L.norm(L.widen(y, r, 0.35)), 0.0


def g_line_song(ck, r, dur, t0, f0=None, rosin=0.3, creaks=(), gong=1.0):
    """the line singing as it tightens: three bowed steel strands a few cents apart (stiff, inharmonic
    partials on a rough stick-slip bow, so they beat and grind rather than glide like a tone), their pitch
    stepping up with the tension; over earshot's new take of a public-domain bowed-gong swell (real bowed
    metal) granulated along the span and lifted as the tension rises; rod creaks at the named events"""
    n = ns(dur)
    t = tt(n)
    f = curve(ck, t0, n, f0, 500.0)
    steps = np.round(np.log2(f / f[0]) * 24) / 24          # the tension rises in small jumps (quarter-tones)
    jitter = 1 + 0.004 * L.lpn(n, 9, r)
    fq = f[0] * 2 ** L.lp0(steps, 6.0) * jitter
    y = np.zeros(n)
    for k, (mult, g) in enumerate(((1.0, 1.0), (1.009, 0.8), (0.994, 0.6))):
        w = L.bowed_wire(dur, fq * mult, r, rosin=rosin, inharm=0.003, n_part=14, bright=0.8)
        stick = 0.55 + 0.45 * np.abs(L.lpn(n, 70, r))                 # the bow grabbing and slipping
        y += g * L.norm(w) * stick
    y = L.norm(L.hp(y, 300, 2))
    gs = es('gong_swell')
    gr = L.granular(L.norm(L.hp(gs, 200)), dur, r, density=36, grain=(0.12, 0.35),
                    pitch=(1.6, 2.4), pos=lambda u: 0.25 + 0.5 * u)
    rise = (t / dur) ** 1.2
    gr = L.norm(L.hp(gr, 300)) * (0.5 + 0.5 * rise)
    y = 0.6 * y + gong * gr
    for ev, off, ln in creaks:
        tc = ck.t(ev, off) - t0
        if 0 <= tc < dur:
            c = L.creak(r, ln, rate=(25, 70), modes=(320, 540, 830, 1250, 1900), q=25)
            i = ns(tc)
            m = min(len(c), n - i)
            y[i:i + m] += 0.5 * c[:m]
    return L.norm(L.widen(y, r, 0.35, 6)), 0.0


def g_drips_up(ck, r, dur, t0, dens0=18.0):
    """drips falling off the rising float, played backward: the drops seem to fall upward"""
    n = ns(dur)
    t = tt(n)
    dens = dens0 * np.exp(-t / (dur * 0.45))
    p = L.patter(dens, r, bubbles=0.15)
    p = p[:, ::-1]
    p = L.hp(p, 500)
    return L.norm(p * L.smoothstep(t / 0.3)[None, ::-1][:, ::-1]), 0.0


def g_float_lift(ck, r, dur, t0):
    """the float drawn up through the surface: a suck and gulp, water running off it"""
    n = ns(dur)
    y = np.zeros((2, n))
    g = L.bubble(240, 0.05, -0.4)
    y[:, :len(g)] += L.stereo(g, 0)[:, :n]
    tt_ = tt(n)
    dens = 40 * np.exp(-tt_ / 0.5) * (tt_ > 0.15)
    y += 0.6 * L.norm(L.patter(dens, r, bubbles=0.2))
    return L.norm(y), 0.0


def g_knife(ck, r, dur, t0):
    """the knife drawn: leather gives (earshot's real leather grab), the blade rings faintly"""
    x = L.norm(es('leather'))[:ns(0.6)]
    n = ns(dur)
    y = np.zeros(n)
    y[:len(x)] += 0.8 * x[:n]
    ring = L.strike(L.modal([3150, 5320, 7930, 9800], [.35, .25, .15, .1], [1, .6, .4, .2], 0.8), 0.15, r)
    j = ns(0.12)
    y[j:j + len(ring)] += 0.18 * L.norm(ring)[:n - j]
    sw = L.bp(r.standard_normal(ns(0.18)), 2500, 9000) * np.hanning(ns(0.18))
    j = ns(0.05)
    y[j:j + len(sw)] += 0.25 * L.norm(sw)[:n - j]
    return L.norm(L.stereo(y, 0.25)), 0.08


def g_snap(ck, r, dur, t0):
    """the line cut: a hard thin snap (earshot's new takes of public-domain snaps: a spring clip and a dry
    twig, high-passed to the crack), the wire's last ring, the free end whipping away up (earshot's rope
    whoosh, high-passed)"""
    n = ns(dur)
    y = np.zeros((2, n))
    for name, g, hpz in (('clip_snap', 1.0, 900), ('twigs0', 0.9, 1200)):
        x = es(name)
        pk = int(np.argmax(np.abs(x)))
        x = L.hp(x[max(0, pk - ns(0.003)):pk + ns(0.2)], hpz, 4)
        x = L.fade(x, 0.0005, 0.06)
        y[:, :len(x)] += g * L.stereo(L.norm(x), 0.1)[:, :n]
    ring = L.modal([2840, 4460, 6170, 8320, 10900], [.12, .09, .06, .04, .02], [1, .8, .6, .4, .25], 0.5)
    ring = L.strike(ring, 0.08, r, 0.2)
    y[:, :len(ring)] += 0.15 * L.stereo(L.norm(ring), 0.15)[:, :n]
    wr = L.hp(es('whoosh_rope'), 1500)
    j = ns(0.03)
    m = min(len(wr), n - j)
    y[:, j:j + m] += 0.1 * L.stereo(L.norm(wr)[:m], np.linspace(0.1, 0.8, m))
    return L.norm(y), ns(0.003) / SR


def g_big_whoosh(ck, r, dur, t0, peak_frac=0.8, low=45.0, high=900.0):
    """air displaced by something huge falling: a deep swelling whoosh that bends downward as it nears,
    peaking near the end, with rope fibres hissing and creaking as the line pays out"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    env = np.where(x < peak_frac, (x / peak_frac) ** 2.2, np.exp(-(x - peak_frac) / (1 - peak_frac) * 1.5))
    fc = high * (low / high) ** np.clip(x, 0, 1)
    hop = L.HOP / SR
    nfr = int(np.ceil(n / L.HOP)) + 2
    fcf = np.interp(np.arange(nfr) * hop, t, fc)
    g = lambda ff, tf: L.logband(ff, np.maximum(fcf[None, :] * 2.5, 120), 1.6) * L.pink_tilt(ff, 100)
    air = L.snoise2(n, g, r, corr=0.5)
    wl = es('whoosh_long')
    wl = L.pitch_down(wl, 12)
    wl = L.pad_to(L.norm(wl), n)
    sub = np.sin(L.phase_from_freq(38 - 10 * x)) * env
    rope = L.creak(r, dur, rate=(60, 160), modes=(240, 410, 690, 1100), q=12, wobble=4, grain=0.3, env=False)
    rope = L.hp(rope, 200) * (0.2 + 0.8 * env)
    y = L.norm(air) * env[None, :] + 0.5 * np.vstack([wl, wl]) * env[None, :] + 0.5 * np.vstack([sub, sub]) \
        + 0.2 * L.widen(rope, r, 0.5)
    return L.norm(y), peak_frac * dur


def g_colossal_splash(ck, r, dur, t0, pitch1=12, pitch2=19):
    """a colossal, deep, heavy splash: earshot's new takes of public-domain big splashes lowered an octave
    and more (slower, bigger), a synthesized splash the size of a house, a short sub thud under the impact,
    and the water falling back for seconds"""
    n = ns(dur)
    a = L.pitch_down(es('splash_big0'), pitch1)
    b = L.pitch_down(es('splash_big1'), pitch2)
    c = L.pitch_down(es('splash_plunge'), 14)
    pre = ns(0.06)
    y = np.zeros((2, n + ns(1)))

    def put(sig, at, g, pan=0.0):
        sig = L.stereo(sig, pan) if sig.ndim == 1 else sig
        i = ns(at)
        m = min(sig.shape[1], y.shape[1] - i)
        y[:, i:i + m] += g * sig[:, :m]

    for s, g, pan in ((a, 0.9, -0.15), (b, 0.75, 0.15), (c, 0.5, 0.0)):
        h = int(np.argmax(np.abs(s)))
        put(L.norm(s[max(0, h - pre):]), 0.0, g, pan)
    put(L.norm(splash(r, 3.5)), pre / SR * 0.5, 0.55)
    tb = tt(ns(0.5))
    boom = np.sin(L.phase_from_freq(40 * (1 + 0.15 * np.exp(-tb / 0.08)))) * np.exp(-tb / 0.16) \
        * (1 - np.exp(-tb / 0.006))
    boom = boom + 0.6 * L.lp(r.standard_normal(len(tb)), 120) * np.exp(-tb / 0.12)
    put(L.norm(boom), pre / SR, 0.35)
    tf = tt(ns(dur))
    dens = 90 * np.exp(-tf / 1.2) * (tf > 0.4)
    put(L.lp(L.norm(L.patter(dens, r, bubbles=0.2)), 6000), 0.0, 0.4)
    y = y[:, :n]
    y = L.hp(y, 22, 2)
    return L.norm(y), pre / SR


def g_float_impact(ck, r, dur, t0):
    """the giant iron float lands: a hollow knock of a rusted sphere (a short, inharmonic, noisy body, so it
    is a struck hull, not a note), a second huge splash"""
    n = ns(dur)
    y = np.zeros((2, n))
    ir = L.modal([51, 87, 143, 211, 318, 457], [.45, .35, .28, .2, .14, .1], [1, .8, .6, .45, .3, .2], 1.2)
    body = L.strike(ir, 12.0, r, 0.9)
    body = L.norm(body) + 0.5 * L.norm(L.lp(r.standard_normal(len(body)), 400) * np.exp(-tt(len(body)) / 0.15))
    y[:, :len(body)] += 0.35 * L.stereo(L.norm(body), 0.2)[:, :n]
    sp = splash(r, 2.8)
    y[:, :sp.shape[1]] += 0.8 * sp[:, :n]
    for name, semis, g, pan in (('splash_big1', 9, 0.8, 0.25), ('splash_big0', 6, 0.6, -0.2)):
        a = L.pitch_down(es(name), semis)
        h = int(np.argmax(np.abs(a)))
        a = L.norm(a[max(0, h - ns(0.04)):])
        m = min(len(a), n)
        y[:, :m] += g * L.stereo(a[:m], pan)
    return L.norm(L.hp(y, 25)), 0.04


def g_hull_waves(ck, r, dur, t0, at=(0.0, 0.65, 1.3), sizes=(1.6, 1.3, 1.0)):
    """the landing's wave reaches the boat: heavy slaps against the hull, the boat groans as it rocks"""
    n = ns(dur)
    y = np.zeros((2, n))
    for a, s in zip(at, sizes):
        h = L.hull_slap(r, s)
        i = ns(a)
        m = min(len(h), n - i)
        y[:, i:i + m] += L.stereo(h[:m] * (s / sizes[0]), r.uniform(-0.4, -0.1))
    c = L.creak(r, min(2.0, dur * 0.8), rate=(12, 30), modes=(110, 172, 255, 380, 520), q=30)
    j = ns(0.15)
    m = min(len(c), n - j)
    y[:, j:j + m] += 0.4 * L.stereo(c[:m], -0.2)
    return L.norm(y), 0.0


def g_oar_grab(ck, r, dur, t0):
    """he grabs the oar: wood knocks the gunwale, the oarlock clunks (earshot's real wood hit)"""
    n = ns(dur)
    y = np.zeros(n)
    k = L.norm(es('wood_hit'))
    k = k[:min(len(k), n)]
    y[:len(k)] += 0.8 * k
    lock = L.strike(L.modal([410, 980, 1720], [.05, .03, .02], [1, .6, .3], 0.2), 1.0, r)
    j = ns(0.09)
    y[j:j + len(lock)] += 0.5 * L.norm(lock)[:n - j]
    return L.norm(L.stereo(y, -0.25)), 0.0


def g_oar_stroke(ck, r, dur, t0):
    """an oar blade dipping and pulling through the water"""
    n = ns(dur)
    t = tt(n)
    y = np.zeros((2, n))
    d = splash(r, 0.35)
    y[:, :d.shape[1]] += 0.6 * d[:, :n]
    g = lambda f, tf: L.logband(f, 700, 1.3)
    sw = L.snoise2(n, g, r) * (np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5)[None, :]
    y += 0.5 * L.norm(sw)
    for _ in range(4):
        b = L.bubble(r.uniform(350, 900), r.uniform(0.01, 0.03), 0.6)
        j = ns(r.uniform(0.1, dur * 0.7))
        m = min(len(b), n - j)
        if m > 0:
            y[:, j:j + m] += L.stereo(0.2 * b[:m], -0.3)
    return L.norm(y), 0.0


def g_tear(ck, r, dur, t0):
    """the seam tearing open: wet organic tearing (earshot's new takes of public-domain tearing and wet
    sounds: an envelope tear, a velcro rip, a foot in a puddle, a paper rip, lowered 3-7 semitones) with the
    crust cracking like river ice (falling dispersive chirps and earshot's ice crack, lowered)"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    y = np.zeros((2, n))
    for name, semis, at, g, pan in (('envelope_tear', 5, 0.0, 1.0, -0.2), ('velcro1', 6, 0.12, 0.8, 0.25),
                                    ('paper_rip', 3, 0.35, 0.6, -0.35), ('puddle1', 7, 0.05, 0.7, 0.0),
                                    ('velcro0', 4, 0.5, 0.6, 0.3)):
        s = es(name)
        on = int(np.argmax(np.abs(s) > 0.15 * np.abs(s).max()))
        s = L.pitch_down(L.norm(s[on:]), semis)
        i = ns(at * dur)
        m = min(len(s), n - i)
        if m > 0:
            y[:, i:i + m] += g * L.stereo(s[:m], pan)
    rough = 0.5 + 0.5 * np.abs(L.lpn(n, 35, r))
    rip = L.bp(r.standard_normal(n), 120, 1800) * rough * L.smoothstep(x / 0.2)
    y += 0.2 * L.widen(L.norm(rip), r, 0.6)
    ice = 0.35 * L.norm(L.dispersive_chirps(dur, r, n_events=5, f_hi=6000, f_lo=300, chirp=0.1, rate_pow=0.8))
    for name, semis, at in (('ice0', 5, 0.02), ('ice1', 4, 0.3)):
        ic = L.pitch_down(L.norm(es(name)), semis)
        j = ns(at * dur)
        m = min(len(ic), n - j)
        if m > 0:
            ice[j:j + m] += 0.8 * ic[:m]
    y = L.norm(y) + 0.55 * L.widen(L.norm(ice), r, 0.8, 4)
    return L.norm(L.hp(y, 40)), 0.0


def g_strands(ck, r, dur, t0, at=(0.0, 0.05, 0.11, 0.17), sizes=(1.0, 0.8, 1.1, 0.7)):
    """wet strands snapping across the opening: pieces of earshot's new takes of a velcro rip, a zip tie
    pulled and a twig snap, lowered, each with a wet low tail"""
    n = ns(dur)
    y = np.zeros((2, n))
    srcs = ['velcro0', 'zip_tie', 'twigs1', 'velcro1']
    for k, (a, s) in enumerate(zip(at, sizes)):
        x = es(srcs[k % len(srcs)])
        pk = int(np.argmax(np.abs(x)))
        x = x[max(0, pk - ns(0.004)):pk + ns(0.16)]
        x = L.pitch_down(L.norm(L.fade(x, 0.001, 0.04)), 3 + 2 * r.random())
        wet = L.lp(r.standard_normal(ns(0.15)), 900) * np.exp(-tt(ns(0.15)) / 0.03)
        sig = np.zeros(ns(0.4))
        sig[:min(len(x), len(sig))] += x[:len(sig)]
        sig[ns(0.005):ns(0.005) + len(wet)] += 0.5 * L.norm(wet)
        i = ns(a)
        m = min(len(sig), n - i)
        y[:, i:i + m] += L.stereo(sig[:m] * s, r.uniform(-0.6, 0.6))
    return L.norm(y), ns(0.004) / SR


def g_thump(ck, r, dur, t0):
    """the eye fixes on him: one deep, close, physical thump, like a single heartbeat felt in the chest:
    earshot's new take of a public-domain heartbeat (its loudest beat), lowered 3 semitones, over a muffled
    body (low noise) and a 44 Hz pressure that swells and sinks (no fast pitch drop: not a drum); dry"""
    n = ns(dur)
    t = tt(n)
    h = es('heart')
    env = np.sqrt(L.lp0(h ** 2, 30).clip(0))
    pk = int(np.argmax(env))
    on = pk - int(np.argmax((env[max(0, pk - ns(0.2)):pk] > 0.2 * env[pk])))
    on = max(0, pk - ns(0.04))
    beat = L.pitch_down(L.norm(h[on:on + ns(0.35)]), 3)
    beat = L.fade(beat, 0.003, 0.1)
    sub = np.sin(2 * np.pi * 44 * t * (1 - 0.06 * t)) * np.exp(-t / 0.4) * (1 - np.exp(-t / 0.045))
    mud = L.lp(r.standard_normal(n), 180) * np.exp(-t / 0.09) * (1 - np.exp(-t / 0.012))
    wet = L.pitch_down(L.norm(es('mud1')), 9)
    wet = L.lp(L.fade(wet[:ns(0.5)], 0.01, 0.2), 900)
    y = np.zeros(n)
    y[:len(beat)] += 1.0 * beat[:n]
    y[:len(wet)] += 0.35 * L.norm(wet)[:n]
    y += 0.5 * L.norm(sub) + 0.4 * L.norm(mud)
    y = L.hp(y, 20, 2)
    return L.norm(np.vstack([y, y])), 0.04


def g_underwater(ck, r, dur, t0):
    """under the sea: the rush of water (earshot's real underwater take), streams of bubbles off the
    rising hook, and a slow iron groan"""
    n = ns(dur)
    t = tt(n)
    u = es('underwater', mono=False)
    u = L.pad_to(u[:, ns(r.uniform(0, 4)):], n)
    u = L.lp(u, 1800)
    dens = 30 + 50 * (t / dur)
    bub = np.zeros((2, n))
    for ch in range(2):
        hits = np.nonzero(r.random(n) < dens / SR)[0]
        for i in hits:
            b = L.bubble(r.uniform(250, 1400), r.uniform(0.008, 0.03), r.uniform(0.4, 1.2))
            m = min(len(b), n - i)
            bub[ch, i:i + m] += b[:m] * r.uniform(0.05, 0.3)
    groan = L.creak(r, dur, rate=(8, 20), modes=(70, 113, 171, 260), q=40, wobble=1.5, grain=0.02)
    y = L.norm(u) + 0.5 * L.lp(L.norm(bub), 2500) + 0.45 * np.vstack([groan, groan])
    return L.norm(y * L.smoothstep(t / 0.3)[None, :]), 0.0


def g_surface_burst(ck, r, dur, t0):
    """the hook breaks the surface beside the bow: water erupting and pouring off iron"""
    n = ns(dur)
    t = tt(n)
    y = np.zeros((2, n))
    sp = splash(r, 2.2)
    y[:, :sp.shape[1]] += sp[:, :n]
    dens = 120 * np.exp(-t / 0.7)
    y += 0.5 * L.norm(L.patter(dens, r, bubbles=0.15))
    return L.norm(y), 0.0


def g_catch(ck, r, dur, t0):
    """the hook bites the bow: earshot's new takes of public-domain sounds (a wooden crate smashed, lowered
    4 semitones; an iron pot clanging, lowered 7; the crack of a falling tree) with a sub knock"""
    n = ns(dur)
    y = np.zeros((2, n))
    for name, semis, g, pan, cut in (('crate1', 4, 1.0, 0.2, None), ('pot_clang', 7, 0.7, 0.3, None),
                                     ('tree_fall', 2, 0.5, -0.1, 1.2)):
        x = es(name)
        pk = int(np.argmax(np.abs(x)))
        x = x[max(0, pk - ns(0.02)):]
        if cut:
            x = L.fade(x[:ns(cut)], 0.001, 0.3)
        x = L.pitch_down(L.norm(x), semis)
        m = min(len(x), n)
        y[:, :m] += g * L.stereo(x[:m], pan)
    tb = tt(ns(0.8))
    sub = np.sin(L.phase_from_freq(48 * (1 + 0.4 * np.exp(-tb / 0.04)))) * np.exp(-tb / 0.25)
    j = ns(0.02)
    y[:, j:j + len(sub)] += 0.7 * L.stereo(sub, 0)[:, :n - j]
    return L.norm(y), 0.02


def g_timber_scream(ck, r, dur, t0):
    """timber screaming under impossible load: earshot's new takes of a public-domain door creak and a rope
    swing creak, laid end over end and rising (each one less lowered than the last: a groan climbing to a
    squeal), over synthesized stick-slip through bow and plank modes, with cracks of a falling tree"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    out = np.zeros((2, n))
    seq = [('door_creak2', 8, -0.3), ('swing_creak', 6, 0.3), ('door_creak2', 4, -0.1), ('swing_creak', 3, 0.2),
           ('door_creak2', 1, 0.0)]
    step = dur / len(seq)
    for k, (name, semis, pan) in enumerate(seq):
        s = es(name)
        on = int(np.argmax(np.abs(s) > 0.1 * np.abs(s).max()))
        s = L.pitch_down(L.norm(s[on:]), semis)
        s = L.fade(s[:ns(step * 1.8)], 0.08, 0.4)
        i = ns(k * step * r.uniform(0.9, 1.0))
        m = min(len(s), n - i)
        if m > 0:
            out[:, i:i + m] += (0.7 + 0.3 * k / len(seq)) * L.stereo(s[:m], pan)
    rate = 25 + 260 * x ** 1.5
    syn = L.creak(r, dur, rate=rate, modes=(180, 290, 470, 760, 1220, 1900), q=28, grain=0.12, env=False)
    low = L.creak(r, dur, rate=(10, 22), modes=(80, 125, 190, 280), q=35, wobble=1.5, env=False)
    z = L.norm(out) + 0.25 * L.widen(L.norm(syn), r, 0.5) + 0.3 * L.stereo(L.norm(low))
    tf = es('tree_fall')
    pk = int(np.argmax(np.abs(tf)))
    for _ in range(3):
        a = pk + ns(r.uniform(0.2, 3.0))
        k = L.fade(tf[a:a + ns(0.25)], 0.002, 0.1)
        i = ns(r.uniform(0.3, dur - 0.3))
        m = min(len(k), n - i)
        z[:, i:i + m] += 0.35 * L.stereo(L.norm(k)[:m], r.uniform(-0.5, 0.5))
    env = L.smoothstep(x / 0.1)
    return L.norm(z * env[None, :]), 0.0


def g_pour(ck, r, dur, t0):
    """water pouring off the hull as the boat is hauled up: earshot's new takes of public-domain running
    water (a shower, a hose) with falling drops, thinning as the boat rises"""
    n = ns(dur)
    t = tt(n)
    x = t / dur
    a = loop_bed(es('shower', mono=False), n, r)
    b = loop_bed(es('hose', mono=False), n, r)
    p = L.patter(200 * (1 - 0.6 * x), r, bubbles=0.05)
    y = L.norm(a) + 0.6 * L.norm(b) + 0.35 * L.norm(p)
    y = L.lp(L.hp(y, 120), 7000)
    return L.norm(y * L.smoothstep(x / 0.05)[None, :] * (1 - 0.5 * x)[None, :]), 0.0


def g_big_reel(ck, r, dur, t0, times=(0.0,), space=5.0, lp_hz=5000.0, wet=0.6):
    """the reel's click returning huge and slow: one click of the real ratchet (earshot's ratchet/wrench)
    slowed and lowered 19 semitones, on a timber body, in a vast space"""
    n = ns(dur)
    y = np.zeros(n)
    for tc in times:
        c = big_click(r)
        i = ns(tc)
        m = min(len(c), n - i)
        if m > 0:
            y[i:i + m] += c[:m] * r.uniform(0.8, 1.0)
    y = L.lp(y, lp_hz)
    ir = L.ir_space(r, space, bright=0.25, predelay=0.03)
    out = L.convolve(y, ir, wet=wet, dry=1.0)[:, :n]
    return L.norm(out), 0.0


def big_click(r):
    x = es('ratchet1')
    pk = int(np.argmax(np.abs(x)))
    c = L.fade(x[max(0, pk - ns(0.003)):pk + ns(0.07)], 0.0005, 0.03)
    c = L.pitch_down(L.norm(c), 19)
    n = ns(0.9)
    t = tt(n)
    body = L.strike(L.modal(np.array([58, 91, 133, 187]) * r.uniform(.95, 1.05), [.35, .26, .2, .14],
                            [1.2, .9, .6, .4], 0.9), 5, r)
    thud = np.sin(2 * np.pi * 44 * t) * np.exp(-t / 0.12) * (1 - np.exp(-t / 0.002))
    out = np.zeros(n)
    out[:min(len(c), n)] += c[:n]
    out += 0.6 * L.norm(body) + 0.5 * thud
    return L.fade(L.norm(out), 0.0005, 0.1)


def g_lid_close(ck, r, dur, t0):
    """the eye closing over him: a vast wet lid sliding shut, a soft heavy wet slap (lowered mud)"""
    n = ns(dur)
    y = np.zeros((2, n))
    m1 = L.pitch_down(L.norm(es('mud1')), 12)
    h = int(np.argmax(np.abs(m1)))
    m1 = m1[max(0, h - ns(0.25)):]
    m = min(len(m1), n)
    y[:, :m] += L.stereo(m1[:m], 0)
    tb = tt(ns(0.9))
    sub = np.sin(L.phase_from_freq(36 + 0 * tb)) * np.exp(-tb / 0.3) * (1 - np.exp(-tb / 0.01))
    j = ns(0.25)
    y[:, j:j + len(sub)] += 0.6 * L.stereo(sub, 0)[:, :n - j]
    return L.norm(L.lp(y, 3000)), 0.25


# ========================================================================== BODY generators
def g_breaths(ck, r, dur, t0, seq=(), src=None):
    """his breath, unvoiced and close: a sequence [[t_rel, kind, len, gain, rough], ...]
    (kind 'in' or 'ex'), optionally over an earshot recording (src) placed at 0"""
    n = ns(dur)
    y = np.zeros(n)
    for item in seq:
        tr, kind, ln, g = item[:4]
        rough = item[4] if len(item) > 4 else 0.25
        b = L.breath(r, ln, kind, rough=rough)
        b = L.lp(b, 7000)
        i = ns(tr)
        m = min(len(b), n - i)
        if m > 0 and i >= 0:
            y[i:i + m] += g * b[:m]
    if src:
        for name, at, g, st, ln in src:
            x = L.norm(es(name))
            x = x[ns(st):ns(st + ln)] if ln else x[ns(st):]
            x = L.fade(x, 0.02, 0.1)
            i = ns(at)
            m = min(len(x), n - i)
            if m > 0:
                y[i:i + m] += g * x[:m]
    y = L.hp(y, 90)
    return L.norm(L.stereo(y, -0.05)), 0.0


def g_clip(ck, r, dur, t0, src=()):
    """earshot recordings placed in a short clip: src [[asset, at s, gain, from s, length s (0 = all)], ...]"""
    return g_breaths(ck, r, dur, t0, seq=(), src=src)


def g_heart(ck, r, dur, t0, bpm=None, dub=0.55):
    """his heartbeat, felt more than heard: earshot's new take of a public-domain heartbeat (one lub-dub),
    placed at each beat of a rate that follows the scene, over a soft low thud; no two beats alike"""
    n = ns(dur)
    rate = curve(ck, t0, n, bpm, 60.0)
    h = es('heart')
    env = np.sqrt(L.lp0(h ** 2, 30).clip(0))
    pk = int(np.argmax(env))
    beat = L.norm(L.fade(h[max(0, pk - ns(0.05)):pk + ns(0.42)], 0.003, 0.08))
    y = np.zeros(n)
    ph = np.cumsum(rate / 60.0) / SR
    beats = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
    for b in beats:
        per = 60.0 / rate[b]
        bb = beat[:ns(min(0.47, per * 0.95))]
        bb = L.resample(bb, r.uniform(0.97, 1.03)) * r.uniform(0.8, 1.0)
        m = min(len(bb), n - b)
        y[b:b + m] += bb[:m]
        tm = tt(ns(0.3))
        th = np.sin(L.phase_from_freq(np.full(len(tm), 46.0))) * np.exp(-tm / 0.07) * (1 - np.exp(-tm / 0.01))
        m = min(len(th), n - b)
        y[b:b + m] += 0.2 * th[:m]   # was 0.35: with it the beat read as a kick-drum pattern
    return L.norm(np.vstack([y, y])), 0.0


def g_breath_run(ck, r, dur, t0, rate=None, rough=None, gain=None, ex_ratio=1.4, bright=1.0, src=None):
    """his breathing over a span: in/out breaths whose rate (breaths a second), roughness and level
    follow event curves; frightened breathing is fast, shallow and ragged"""
    n = ns(dur)
    rt = curve(ck, t0, n, rate, 0.3)
    rg = curve(ck, t0, n, rough, 0.3)
    gn = curve(ck, t0, n, gain, 1.0)
    y = np.zeros(n)
    tc = r.uniform(0, 0.2)
    while tc < dur:
        i = ns(tc)
        if i >= n:
            break
        cyc = 1.0 / max(rt[i], 0.05) * r.uniform(0.85, 1.15)
        lin = cyc / (1 + ex_ratio) * r.uniform(0.85, 1.05)
        lex = cyc - lin
        b1 = L.breath(r, max(lin * 0.92, 0.12), 'in', rough=rg[i], bright=bright)
        b2 = L.breath(r, max(lex * 0.9, 0.15), 'ex', rough=rg[i], bright=bright)
        for b, j, g in ((b1, i, 0.65), (b2, i + ns(lin), 1.0)):
            m = min(len(b), n - j)
            if m > 0:
                y[j:j + m] += g * b[:m] * gn[min(j, n - 1)] * r.uniform(0.8, 1.0)
        tc += cyc
    y = L.lp(L.hp(y, 110), 7500)
    if src:   # real breath recordings under the made ones: [[asset, at, gain, from, length]]
        y = L.norm(y)
        for name, at, g, st, ln in src:
            x = L.norm(es(name))
            x = x[ns(st):ns(st + ln)] if ln else x[ns(st):]
            x = L.fade(x, 0.05, 0.3)
            i = ns(at)
            m = min(len(x), n - i)
            if m > 0:
                y[i:i + m] += g * L.hp(x[:m], 90)
    return L.norm(L.stereo(y, -0.05)), 0.0


def g_bucket(ck, r, dur, t0):
    """the float lifted out of the bait bucket: water running off it back into the pail, a slosh,
    the tin bucket's handle knocking once"""
    n = ns(dur)
    t = tt(n)
    dens = 260 * np.exp(-t / 0.18) + 30 * np.exp(-t / 0.6)
    p = L.patter(dens * (t > 0.02), r, bubbles=0.3, bub_f=(500, 1600))
    tin = L.strike(L.modal([1730, 2890, 4420, 6010], [.12, .09, .06, .04], [1, .7, .5, .3], 0.5), 0.6, r)
    sl = L.lp(r.standard_normal(ns(0.35)), 1200) * np.hanning(ns(0.35))
    y = 0.8 * L.norm(p)
    y[:, :len(sl)] += 0.4 * L.stereo(L.norm(sl), 0.0)[:, :n]
    j = ns(0.42)
    y[:, j:j + len(tin)] += 0.22 * L.stereo(L.norm(tin), 0.3)[:, :n - j]
    return L.norm(y), 0.0


GENS = {k[2:]: v for k, v in globals().items() if k.startswith('g_') and callable(v)}


# ------------------------------------------------------------------------- render a layer
def layer_times(ck, lay):
    """-> (start s, length s) on the clock, before alignment, or None if the layer is off on it"""
    if lay.get('clocks') and ck.name not in lay['clocks']:
        return None
    if 'span' in lay:
        a = ck.t(lay['span'][0], lay.get('offset', 0.0))
        b = ck.t(lay['span'][1], lay.get('end_offset', 0.0))
        if lay.get('min_len') and b - a < lay['min_len']:
            b = a + lay['min_len']
        return a, max(0.05, b - a)
    t = ck.t(lay['event'], lay.get('offset', 0.0))
    return t, float(lay.get('len', 2.0))


def render_layer(ck, lay, force=False):
    """make one layer's source on this clock; cache in audio/gen/fx/<clock>/<id>.wav (+ .json)"""
    tm = layer_times(ck, lay)
    if tm is None:
        return None
    t0, dur = tm
    d = os.path.join(GEN, ck.name)
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, lay['id'] + '.wav')
    meta_path = path[:-4] + '.json'
    key = json.dumps({'make': lay['make'], 't0': round(t0, 4), 'dur': round(dur, 4),
                      'ev': {k: ck.ev[k] for k in sorted(ck.ev)}}, sort_keys=True)
    if not force and os.path.exists(path) and os.path.exists(meta_path):
        meta = json.load(open(meta_path))
        if meta.get('key') == key:
            x, _ = sf.read(path, always_2d=True)
            return x.T, meta['hit'], t0, dur
    p = dict(lay['make'])
    gen = GENS[p.pop('gen')]
    res = gen(ck, L.rng(lay['id']), dur, t0, **p)
    x, hit = (res if isinstance(res, tuple) else (res, None))
    x = L.stereo(x) if x.ndim == 1 else x
    x = L.norm(x)
    sf.write(path, x.T.astype(np.float32), SR, subtype='FLOAT')
    json.dump({'id': lay['id'], 'key': key, 'hit': hit, 't0': t0, 'dur': dur, 'len_s': x.shape[1] / SR}, open(meta_path, 'w'))
    return x, hit, t0, dur


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--clock', default='v3', choices=['v3', 'v4'])
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    plan = json.load(open(PLAN))
    earshot_assets()
    for part in TAKE_PARTS:
        take_clean(part)
    ck = Clock(a.clock)
    for lay in plan['layers']:
        if a.only and lay['id'] not in a.only:
            continue
        res = render_layer(ck, lay, a.force)
        if res is None:
            print(f"  {lay['id']:28s} off on {a.clock}")
        else:
            x, hit, t0, dur = res
            print(f"  {lay['id']:28s} {lay['make']['gen']:16s} t0 {t0:7.3f}  {x.shape[1] / SR:6.2f} s")


if __name__ == '__main__':
    main()
