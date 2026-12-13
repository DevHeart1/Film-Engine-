"""Render the score stem on a chosen clock, from audio/score_plan.json and the event table. Nothing is placed by hand.

  flock /tmp/pdnftm-heavy.lock python3 tools/sound/score_render.py --clock v3|v4 [--cues-only] [--no-limit]

Events come from audio/events.json, then out/edit/<clock>/clock.json, then the plan's `events_fallback`
(tools/sound/score_common.py). For each Lyria cue: its chosen take is decoded to 48 kHz, retuned to A = 440 and
transposed onto the pitch centre with ffmpeg's rubberband (cached in audio/gen/score/prep/), windowed from the plan's
anchor (a time in the take that lines up with the cue's start, or with its end, so a longer clock takes more of the
take rather than stretching it), normalised to -23 LUFS, levelled, shaped by its event-named gain points, faded and
placed. The synthesized layers come from tools/sound/score_synth.py. The plan's silences are exact digital zeros
(reverb tails included), except for the layers a silence names in `except`. A look-ahead true-peak limiter (-1.5 dBTP
ceiling, the same gain on every stem) keeps the sum clean.

Writes out/sound/score_<clock>.wav and score_low_/score_high_/score_choir_<clock>.wav (48 kHz float stereo, exactly
the clock's `end` long), and out/sound/score_<clock>.json (events used, each layer's span and level, the arc's
short-term loudness against its targets).
"""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score_common import SR, GEN, TAKES, OUT, plan, events, t_of, load, write, lufs, short_term
import score_synth as Y

PREP = os.path.join(GEN, 'prep')


def prepared(take, st, cents):
    """the take at 48 kHz stereo, retuned (|cents| > 3) and transposed by st semitones, cached."""
    c = cents if abs(cents) > 3 else 0.0
    ratio = 2 ** ((st * 100 - c) / 1200)
    f = os.path.join(PREP, f'{take}_{st:+d}st_{-c:+.1f}c.wav')
    if not os.path.exists(f):
        os.makedirs(PREP, exist_ok=True)
        src = os.path.join(TAKES, take + '.mp3')
        af = f'aresample=48000:resampler=soxr' + (f',rubberband=pitch={ratio:.6f}:pitchq=quality:transients=smooth:channels=together' if abs(ratio - 1) > 1e-6 else '')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', af, '-ac', '2', '-ar', str(SR), '-c:a', 'pcm_f32le', f], check=True)
    return load(f)


def shape_curve(points, n, t0, E, ms=40):
    return Y.curve([(t_of(a, E), v) for a, v in points], n, t0, ms=ms)


def fades(x, fi, fo):
    n = len(x); a, b = min(n, int(fi * SR)), min(n, int(fo * SR))
    if a: x[:a] *= (np.linspace(0, 1, a) ** 1.5)[:, None]
    if b: x[n - b:] *= np.linspace(1, 0, b)[:, None]
    return x


def lowpass(x, hz):
    """darken a window (brass brilliance reads heroic): 4th-order low-pass, zero phase."""
    from scipy import signal
    return signal.sosfiltfilt(signal.butter(4, hz, 'lowpass', fs=SR, output='sos'), x, axis=0)


def peaking(x, f0, gain_db, q):
    """an RBJ peaking EQ (cut or boost) at f0, zero phase: e.g. taming 4-6 kHz glare."""
    from scipy import signal
    A = 10 ** (gain_db / 2 / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q)      # half the gain per pass (filtfilt)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.filtfilt(b, a, x, axis=0)


def true_peak(x, os_=4):
    """per-sample true peak (4x oversampled, as BS.1770 meters it) of a stereo signal."""
    from scipy import signal
    up = np.abs(signal.resample_poly(x, os_, 1, axis=0)).max(axis=1)
    m = len(x) * os_; up = np.pad(up[:m], (0, max(0, m - len(up))))
    return up.reshape(len(x), os_).max(axis=1)


def cue_audio(c, E, P):
    ch = P['chosen_takes'][c['family']]
    take = c.get('take', ch['take'])
    if take != ch['take'] and 'transpose_st' not in c: raise SystemExit(f"{c['id']}: take {take} is not the family's chosen take; give transpose_st and tune_cents")
    X = prepared(take, c.get('transpose_st', ch.get('transpose_st', 0)), c.get('tune_cents', ch.get('tune_cents', 0.0)))
    norm = 10 ** ((-23 - lufs(X)) / 20)                 # the take as a whole at -23 LUFS (hits keep their contrast)
    if c.get('kind') == 'hits':
        out = []
        for i, (ev, on) in enumerate(zip(c['at'], c['src_onsets'])):
            a = int(max(0, on - 0.02) * SR); b = a + int(c['hit_len_s'] * SR)
            h = X[a:b].copy() * norm
            st = c['pitch_st'][i]
            if st:                                      # varispeed: lower and slower, heavier
                r = 2 ** (st / 12); idx = np.arange(0, len(h) - 1, r)
                h = np.stack([np.interp(idx, np.arange(len(h)), h[:, k]) for k in (0, 1)], 1)
            if c.get('lowpass_hz'): h = lowpass(h, c['lowpass_hz'])
            h = fades(h, 0.003, c['hit_fade_s'])
            h *= 10 ** ((c['level_db'] + c['hit_db'][i]) / 20)
            out.append((t_of(ev, E) - 0.02, h, f"{c['id']}.{i + 1}"))
        return out
    t0, t1 = t_of(c['start'], E), t_of(c['end'], E); n = int(round((t1 - t0) * SR))
    src_in = c['src_s'] if c['anchor'] == 'start' else c['src_s'] - n / SR
    if src_in < 0: print(f"  {c['id']}: anchor leaves {src_in:.2f} s before the take; starting at 0"); src_in = 0.0
    if c.get('process') == 'shepard_fall':
        need = int(n * 1.9) + 4 * SR
        src = X[int(src_in * SR):int(src_in * SR) + need]
        x = Y.shepard_fall(src, n, Y.rng(c['id']))
        x *= 10 ** ((-23 - lufs(x)) / 20)
    else:
        x = X[int(src_in * SR):int(src_in * SR) + n].copy()
        if len(x) < n: print(f"  {c['id']}: the take ends {(n - len(x)) / SR:.2f} s early"); x = np.vstack([x, np.zeros((n - len(x), 2))])
        x *= 10 ** ((-23 - lufs(x)) / 20)
    if c.get('lowpass_hz'): x = lowpass(x, c['lowpass_hz'])
    for f0, g, q in c.get('eq', []): x = peaking(x, f0, g, q)
    x *= 10 ** (c['level_db'] / 20)
    if c.get('shape'): x *= 10 ** (shape_curve(c['shape'], n, t0, E) / 20)[:, None]
    x = fades(x, c.get('fade_in_s', 0), c.get('fade_out_s', 0))
    Y.ramp_edges(x, 4, 6 if c.get('hard_end') else 4)
    return [(t0, x, c['id'])]


def synth_audio(L, E):
    if L['kind'] == 'prepared_piano':
        out = []
        for i, ev in enumerate(L['at']):
            f0 = L['root_hz'] * 2 ** (L.get('step_st', -1) * i / 12); r = Y.rng(L['id'] + str(i))
            y = Y.prepared_piano(f0, r, L.get('dur_s', 3.0), buzz_amt=L.get('buzz', 1.8))
            y = y / (np.abs(y).max() + 1e-12)
            if L.get('crunch_db') is not None:          # a contrabass bow crunching into the string after the strike
                m = int(L.get('crunch_s', 1.4) * SR); tt = np.arange(m) / SR
                c = Y.bow_tone(np.full(m, 2 * f0), m, r, np.full(m, 1.0)) * np.minimum(1, tt / 0.03) * np.exp(-tt / (0.35 * L.get('crunch_s', 1.4)))
                k0 = int(0.02 * SR); y[k0:k0 + m] += c[:len(y) - k0] / (np.abs(c).max() + 1e-12) * 10 ** (L['crunch_db'] / 20)
            y = y / (np.abs(y).max() + 1e-12) * 10 ** (L['peak_db'][i] / 20)
            out.append((t_of(ev, E) - 0.005, Y.reverb(Y.stereo(y), wet=0.35, rt60=3.0, damp=0.5, seed='piano'), f"{L['id']}.{i + 1}"))
        return out
    if L['kind'] == 'blow_sub':
        out = []
        for i, ev in enumerate(L['at']):
            s = Y.make_blow_sub(55.0 * 2 ** (-i / 12), 34.648 * 2 ** (-i / 12), 2.8)
            s = Y.set_rms(s, L['level_db'][i] + 4)
            out.append((t_of(ev, E) - 0.01, Y.stereo(s), f"{L['id']}.{i + 1}"))
        return out
    t0, t1 = t_of(L['start'], E), t_of(L['end'], E); n = int(round((t1 - t0) * SR))
    x = Y.MAKERS[L['kind']](L, E, t_of, n)
    if L.get('hard_end'): x = x[:n].copy(); Y.ramp_edges(x, 0, 6)
    return [(t0, x, L['id'])]


def gates(P, E, N, layer_ids):
    """per layer id, the gain of the plan's silences (exact zeros) for that layer."""
    base = np.ones(N); per = {}
    def apply(g, s):
        a, b = int(round(t_of(s['from'], E) * SR)), int(round(t_of(s['to'], E) * SR))
        ri, ro = int(s.get('ramp_in_ms', 5) * SR / 1000), int(s.get('ramp_out_ms', 20) * SR / 1000)
        a = min(a, N); b = min(b, N)
        g[max(0, a - ri):a] = np.minimum(g[max(0, a - ri):a], np.linspace(1, 0, a - max(0, a - ri)))
        g[a:b] = 0
        g[b:min(N, b + ro)] = np.minimum(g[b:min(N, b + ro)], np.linspace(0, 1, min(N, b + ro) - b))
    for lid in layer_ids:
        g = None
        for s in P['silences']:
            if lid.split('.')[0] in s.get('except', []): continue
            if g is None: g = base.copy()
            apply(g, s)
        per[lid] = g if g is not None else base
    return per


def limiter(x, ceiling_db=-1.5, look_ms=5, rel_ms=150):
    """the gain (per sample) of a look-ahead true-peak limiter on the stereo sum (ceiling in dBTP)."""
    c = 10 ** (ceiling_db / 20); pk = true_peak(x)
    need = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    la = int(look_ms * SR / 1000)
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, size=2 * la + 1, mode='nearest')
    rel = np.exp(-1 / (rel_ms * SR / 1000)); out = np.empty_like(g); cur = 1.0
    for i in range(len(g)):                       # instant attack (look-ahead covers it), exponential release
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * rel
        out[i] = cur
    return Y.smooth(out, 1.0)


def main():
    a = sys.argv[1:]
    clock = a[a.index('--clock') + 1] if '--clock' in a else 'v3'
    P = json.load(open(a[a.index('--plan') + 1])) if '--plan' in a else plan(); E = events(clock, verbose=True)
    only = set(a[a.index('--only') + 1].split(',')) if '--only' in a else None     # audition: a subset of layers
    N = int(round(E['end'] * SR))
    items = []
    for c in P['cues']:
        if only and c['id'] not in only: continue
        if c['family'] not in P['chosen_takes']: print(f"  {c['id']}: no chosen take for {c['family']}, skipped"); continue
        for t0, x, lid in cue_audio(c, E, P): items.append((t0, x, lid, c['stem']))
    if '--cues-only' not in a:
        for L in P['synth']:
            if only and L['id'] not in only: continue
            for t0, x, lid in synth_audio(L, E): items.append((t0, x, lid, L['stem']))
    G = gates(P, E, N, [i[2] for i in items])
    stems = {k: np.zeros((N, 2)) for k in ('low', 'high', 'choir')}
    report = {'clock': clock, 'end_s': E['end'], 'events': {k: round(v, 3) for k, v in E.items()}, 'layers': []}
    for t0, x, lid, stem in items:
        s = int(round(t0 * SR)); e = min(N, s + len(x))
        if e <= s: continue
        seg = x[:e - s] * G[lid][s:e, None]
        stems[stem][s:e] += seg
        rms = 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12)
        report['layers'].append({'id': lid, 'stem': stem, 'start_s': round(s / SR, 3), 'end_s': round(e / SR, 3), 'rms_dbfs': round(float(rms), 1)})
    total = sum(stems.values())
    pk0 = 20 * np.log10(np.abs(total).max() + 1e-12)
    if '--no-limit' not in a:
        g = limiter(total)
        for k in stems: stems[k] *= g[:, None]
        total = total * g[:, None]
        report['limiter'] = {'input_peak_dbfs': round(float(pk0), 2), 'max_gr_db': round(float(-20 * np.log10(g.min())), 2),
                             'time_over_1db_s': round(float((g < 10 ** (-1 / 20)).sum() / SR), 3)}
    # exact zeros where the plan is silent for every layer (the limiter's smoothing must not leak)
    for s in P['silences']:
        if s.get('except'): continue
        a0, b0 = int(round(t_of(s['from'], E) * SR)), int(round(t_of(s['to'], E) * SR))
        for k in stems: stems[k][a0:b0] = 0
        total[a0:b0] = 0
    if '--out' in a:                                    # audition render: the sum only, to a scratch file
        write(a[a.index('--out') + 1], total); print(f"wrote {a[a.index('--out') + 1]} (layers {sorted({i[2].split('.')[0] for i in items})})"); return
    os.makedirs(OUT, exist_ok=True)
    write(os.path.join(OUT, f'score_{clock}.wav'), total)
    for k, v in stems.items(): write(os.path.join(OUT, f'score_{k}_{clock}.wav'), v)
    # the arc: short-term loudness (3 s) per section against the plan's targets
    S = short_term(total, SR, 1.0, 0.25); arc = []
    for sec in P['arc']:
        ta, tb = t_of(sec['from'], E), t_of(sec['to'], E)
        v = [l for t, l in S if ta + 0.5 <= t <= tb - 0.5 and l > -70]
        arc.append({'n': sec['n'], 'from': sec['from'], 'to': sec['to'], 't': [round(ta, 2), round(tb, 2)],
                    'st_lufs_min_max': [round(min(v), 1), round(max(v), 1)] if v else None, 'target': sec['target_lufs_st']})
    report['arc'] = arc
    report['integrated_lufs'] = round(lufs(total), 2)
    report['sample_peak_dbfs'] = round(float(20 * np.log10(np.abs(total).max() + 1e-12)), 2)
    report['true_peak_dbtp'] = round(float(20 * np.log10(true_peak(total).max() + 1e-12)), 2)
    report['length_s'] = round(len(total) / SR, 4)
    json.dump(report, open(os.path.join(OUT, f'score_{clock}.json'), 'w'), indent=1)
    print(f"score_{clock}.wav: {len(total) / SR:.3f} s, {report['integrated_lufs']} LUFS, peak {report['sample_peak_dbfs']} dBFS, true peak {report['true_peak_dbtp']} dBTP"
          + (f", limiter max GR {report['limiter']['max_gr_db']} dB" if 'limiter' in report else ''))
    for r in arc: print(f"  {r['n']:2d} {r['from']:>15s} -> {r['to']:<15s} {r['t']}  st LUFS {r['st_lufs_min_max']}  target {r['target']}")


if __name__ == '__main__':
    main()
