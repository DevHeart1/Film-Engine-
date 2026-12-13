"""Shared helpers for the score tools: paths, the event clock, audio I/O, loudness.

Every time in the score comes from a named event (audio/BRIEF.md's keys). `events(clock)` reads audio/events.json when
it exists (the sound designer's measured table; the mixer reconciles), else the composer's own measured fallback in
audio/score_plan.json (`events_fallback`). A time spec in the plan is an event name with an optional offset
("line_cut", "bite+0.30", "title-0.50") or "lerp(a,b,f)" for a point a fraction f of the way from event a to event b.
"""
import json, os, re, subprocess
import numpy as np

SR = 48000
TOOLS = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.dirname(os.path.dirname(TOOLS))
AUDIO = os.path.join(PROD, 'audio')
GEN = os.path.join(AUDIO, 'gen', 'score')
TAKES = os.path.join(GEN, 'takes')
OUT = os.path.join(PROD, 'out', 'sound')
PLAN_F = os.path.join(AUDIO, 'score_plan.json')
EVENTS_F = os.path.join(AUDIO, 'events.json')
VIDEO = {'v3': os.path.join(PROD, 'out', 'edit', 'PDNFTM_cut_v3.mp4'),
         'v4': os.path.join(PROD, 'out', 'edit', 'PDNFTM_cut_v4.mp4')}


def plan():
    return json.load(open(PLAN_F))


def _flatten(d):
    """events.json may be shaped several ways; return {name: seconds} for one clock's dict or list."""
    out = {}
    if isinstance(d, dict):
        for k, v in d.items():
            if isinstance(v, (int, float)): out[k] = float(v)
            elif isinstance(v, dict):
                for kk in ('t', 'time', 's', 'sec', 'seconds', 'at'):
                    if isinstance(v.get(kk), (int, float)): out[k] = float(v[kk]); break
    elif isinstance(d, list):
        for e in d:
            if not isinstance(e, dict): continue
            name = e.get('name') or e.get('event') or e.get('id') or e.get('key')
            for kk in ('t', 'time', 's', 'sec', 'seconds', 'at'):
                if name and isinstance(e.get(kk), (int, float)): out[name] = float(e[kk]); break
    return out


def events_from_file(clock, end_expected=None):
    """the sound designer's table (audio/events.json, {"events": {name: {clock: t, ...}}, "clocks": {...}}) for one
    clock, or {} with the reason. A clock whose length disagrees with the expected end (a stale provisional column) is
    ignored whole."""
    if not os.path.exists(EVENTS_F): return {}, 'no audio/events.json'
    try: E = json.load(open(EVENTS_F))
    except Exception as e: return {}, f'audio/events.json unreadable: {e}'
    ck = (E.get('clocks') or {}).get(clock, {}) if isinstance(E, dict) else {}
    secs = ck.get('seconds') if isinstance(ck, dict) else None
    if end_expected is not None and isinstance(secs, (int, float)) and abs(secs - end_expected) > 0.05:
        return {}, f'audio/events.json {clock} is {secs:.3f} s long, not {end_expected:.3f} s: a stale clock, ignored'
    ev = E.get('events') if isinstance(E, dict) else None
    out = {}
    if isinstance(ev, dict):
        for name, v in ev.items():
            if isinstance(v, dict) and isinstance(v.get(clock), (int, float)) and not isinstance(v.get(clock), bool): out[name] = float(v[clock])
            elif isinstance(v, (int, float)) and clock == 'v3': out[name] = float(v)
    elif isinstance(ev, list):
        for e in ev:
            if isinstance(e, dict):
                nm = e.get('name') or e.get('event') or e.get('id')
                if nm and isinstance(e.get(clock), (int, float)): out[nm] = float(e[clock])
    return out, (f'audio/events.json {clock}' if out else f'audio/events.json has no {clock} times')


def events_from_clock_json(clock):
    """the editor's clock for a cut (out/edit/<clock>/clock.json), tolerant of its shape, or {}."""
    f = os.path.join(PROD, 'out', 'edit', clock, 'clock.json')
    if not os.path.exists(f): return {}
    try: C = json.load(open(f))
    except Exception: return {}
    out = {}
    for key in ('events', 'clock', 'times'):
        if key in C: out.update(_flatten(C[key]))
    if not out: out = _flatten(C)
    return out


def events(clock, verbose=False):
    """the clock's events: audio/events.json first, then out/edit/<clock>/clock.json, then the plan's fallback."""
    P = plan()
    fb = {k: float(v) for k, v in P['events_fallback'][clock].items() if not k.startswith('_')}
    E = dict(fb); used = []; src = {}
    ef, why = events_from_file(clock, fb.get('end'))
    for name, ext in (('out/edit/%s/clock.json' % clock, events_from_clock_json(clock)), ('audio/events.json', ef)):
        for k, v in ext.items():
            if k in fb and isinstance(v, float):
                E[k] = v; used.append(k); src[k] = name
    used = sorted(set(used))
    if verbose:
        names = sorted(set(src.values()))
        if not ef: print(f'  ({why})')
        print(f"clock {clock}: {len(used)} of {len(fb)} events from {', '.join(names) if names else '-'}; the rest from score_plan.json events_fallback")
        moved = [(k, fb[k], ext[k]) for k in used if abs(fb[k] - ext[k]) > 0.02]
        for k, a, b in moved: print(f'  {k:18s} composer {a:7.3f}  events.json {b:7.3f}  ({b - a:+.3f})')
    return E


def t_of(spec, E):
    """'bite', 'bite+0.3', 'title-0.5', 'lerp(rope_drop,hook_splash,0.5)', or a number."""
    if isinstance(spec, (int, float)): return float(spec)
    s = spec.replace(' ', '')
    m = re.fullmatch(r'lerp\((\w+),(\w+),([\d.]+)\)([+-][\d.]+)?', s)
    if m:
        a, b = E[m.group(1)], E[m.group(2)]
        return a + (b - a) * float(m.group(3)) + (float(m.group(4)) if m.group(4) else 0.0)
    m = re.fullmatch(r'(\w+)([+-][\d.]+)?', s)
    if not m or m.group(1) not in E: raise KeyError(f'unknown time spec {spec!r}')
    return E[m.group(1)] + (float(m.group(2)) if m.group(2) else 0.0)


def load(path, sr=SR, ch=2):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64).reshape(-1, ch)


def write(path, x, sr=SR):
    import soundfile as sf
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    sf.write(path, np.asarray(x, np.float32), sr, subtype='FLOAT')


# ---- BS.1770 loudness (K-weighting, gated) without pyloudnorm ----
def _kweight(x, sr=SR):
    from scipy import signal
    # stage 1: high shelf (+4 dB above ~1.5 kHz), stage 2: RLB high-pass (~38 Hz), per ITU-R BS.1770-4 at any rate
    f0, G, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416
    a0 = 1 + K / Q + K * K
    b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]
    a1 = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    f0, Q = 38.13547087602444, 0.5003270373238773
    K = np.tan(np.pi * f0 / sr)
    a2 = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]
    b2 = [1, -2, 1]
    y = signal.lfilter(b1, a1, x, axis=0)
    return signal.lfilter(b2, a2, y, axis=0)


def lufs(x, sr=SR):
    """integrated loudness (BS.1770-4, 400 ms blocks, 75 % overlap, -70 / -10 gates)."""
    x = np.atleast_2d(x.T).T if x.ndim == 1 else x
    if len(x) < int(0.4 * sr): return -70.0
    y = _kweight(x, sr) ** 2
    n, h = int(0.4 * sr), int(0.1 * sr)
    cs = np.vstack([np.zeros((1, y.shape[1])), np.cumsum(y, axis=0)])
    starts = np.arange(0, len(y) - n + 1, h)
    z = ((cs[starts + n] - cs[starts]) / n).sum(axis=1)
    l = -0.691 + 10 * np.log10(z + 1e-20)
    z1 = z[l > -70]
    if not len(z1): return -70.0
    g = -0.691 + 10 * np.log10(z1.mean()) - 10
    z2 = z[(l > -70) & (l > g)]
    return float(-0.691 + 10 * np.log10(z2.mean())) if len(z2) else -70.0


def short_term(x, sr=SR, win=3.0, hop=0.5):
    """[(t_center, LUFS_short_term)] ungated."""
    y = (_kweight(x, sr) ** 2).sum(axis=1)
    cs = np.concatenate([[0], np.cumsum(y)]); n = int(win * sr); out = []
    for s in range(0, max(1, len(y) - n + 1), int(hop * sr)):
        e = min(len(y), s + n)
        out.append(((s + e) / 2 / sr, float(-0.691 + 10 * np.log10((cs[e] - cs[s]) / max(1, e - s) + 1e-20))))
    return out
