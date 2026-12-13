"""Listen to and measure every Lyria take before it is chosen.

  flock /tmp/pdnftm-heavy.lock <earshot venv>/bin/python tools/sound/score_check.py [--only D1,D2] [--no-listen]
      -> audio/gen/score/check.json

Per take:
- earshot `measure` (no models): LUFS, true peak, LRA, key, tempo, onsets, brightness;
- tuning against A = 440 (librosa.estimate_tuning with 36 bins per octave; a bin is 1200/36 cents, not 100);
- the tonal centre from a CQT chroma profile (Krumhansl-Schmuckler), and the smallest transposition onto D (or G#);
- the loudness shape (short-term LUFS every 0.5 s), its peak time, the first and last 10 s;
- the percussive share (HPSS energy ratio) and the strongest transients (for the blows);
- earshot `describe`, `match` against the family's query and alternatives, and `rank` within each family, when earshot's
  listening models load; when they do not (not cached, and the download host refused), the reason is recorded.
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score_common import plan, GEN, TAKES, lufs, short_term
import librosa

NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def key_of(chroma):
    best = (-9, None)
    for i in range(12):
        for name, prof in (('major', MAJ), ('minor', MIN)):
            c = np.corrcoef(np.roll(prof, i), chroma)[0, 1]
            if c > best[0]: best = (c, (i, name))
    return best[1][0], best[1][1], float(best[0])


def shift_to(root, targets=(2, 8)):
    """smallest semitone shift (-6..+5) that puts `root` on one of the targets (D = 2, G# = 8)."""
    best = None
    for tg in targets:
        s = ((tg - root + 6) % 12) - 6
        if best is None or abs(s) < abs(best[0]): best = (s, NOTES[tg])
    return best


def main():
    a = sys.argv[1:]
    only = set(a[a.index('--only') + 1].split(',')) if '--only' in a else None
    P = plan(); fams = P['families']
    cf = os.path.join(GEN, 'check.json'); out = json.load(open(cf)) if os.path.exists(cf) else {}
    from earshot import api
    listen_ok, listen_err = '--no-listen' not in a, None
    for t in P['takes']:
        tid = t['id']
        if only and tid not in only: continue
        f = os.path.join(TAKES, tid + '.mp3')
        if not os.path.exists(f): continue
        y2, sr = librosa.load(f, sr=48000, mono=False); y2 = np.atleast_2d(y2).T
        y = y2.mean(axis=1)
        r = {'file': os.path.relpath(f, os.path.dirname(GEN)), 'family': t['family'], 'dur_s': round(len(y) / sr, 2)}
        m = api.measure(f, music=True)
        r['measure'] = {k: m.get(k) for k in ('lufs', 'true_peak_dbtp', 'lra_lu', 'short_term_max_lufs', 'key', 'tempo', 'onsets_per_s',
                                              'brightness_hz', 'centroid_hz', 'harmonic_ratio', 'bands_db')}
        y22 = librosa.resample(y, orig_sr=sr, target_sr=22050)
        tun = float(librosa.estimate_tuning(y=y22, sr=22050, bins_per_octave=36)) * 1200 / 36
        r['tune_cents'] = round(tun, 1)
        ch = librosa.feature.chroma_cqt(y=y22, sr=22050, tuning=tun / 100).mean(axis=1)
        root, mode, corr = key_of(ch)
        st, tg = shift_to(root)
        r['centre'] = {'root': NOTES[root], 'mode': mode, 'corr': round(corr, 2), 'chroma': [round(float(v), 3) for v in ch / ch.max()],
                       'transpose_st': st, 'onto': tg}
        S = short_term(y2, sr, win=3.0, hop=0.5)
        r['loudness'] = {'integrated': round(lufs(y2, sr), 1), 'st_peak_s': max(S, key=lambda s: s[1])[0], 'st_peak': round(max(s[1] for s in S), 1),
                         'st_curve': [[round(s[0], 1), round(s[1], 1)] for s in S]}
        H, Pc = librosa.decompose.hpss(librosa.stft(y22, n_fft=2048, hop_length=512))
        eh, ep = float((np.abs(H) ** 2).sum()), float((np.abs(Pc) ** 2).sum())
        r['percussive_share'] = round(ep / (eh + ep), 3)
        on = librosa.onset.onset_strength(y=y22, sr=22050, hop_length=512)
        pk = librosa.util.peak_pick(on, pre_max=20, post_max=20, pre_avg=40, post_avg=40, delta=on.std() * 1.5, wait=40)
        r['transients'] = sorted([[round(float(p * 512 / 22050), 2), round(float(on[p]), 2)] for p in pk], key=lambda x: -x[1])[:12]
        if listen_ok:
            try:
                d = api.describe(f); fq = fams[t['family']]
                mt = api.match(f, fq['query'], alts=fq['alts'])
                r['earshot'] = {'describe': d.get('summary', '')[:900], 'match': mt.get('summary', '')[:600], 'z': mt.get('z')}
            except Exception as e:
                listen_ok, listen_err = False, f'{type(e).__name__}: {str(e)[:300]}'
        if not listen_ok: r['earshot'] = {'unavailable': listen_err or 'skipped (--no-listen)'}
        out[tid] = r
        print(f"{tid:3s} {t['family']:8s} {r['dur_s']:5.1f}s {r['loudness']['integrated']:6.1f} LUFS  peak@{r['loudness']['st_peak_s']:5.1f}s "
              f"tune {tun:+5.1f}c  centre {NOTES[root]} {mode} ({corr:.2f}) -> {st:+d} st onto {tg}  perc {r['percussive_share']:.2f}  "
              f"measure key {r['measure']['key']}", flush=True)
        json.dump(out, open(cf, 'w'), indent=1)
    if listen_ok and '--no-listen' not in a:
        try:
            ranks = {}
            for fam, fq in fams.items():
                fs = [os.path.join(TAKES, t['id'] + '.mp3') for t in P['takes'] if t['family'] == fam and os.path.exists(os.path.join(TAKES, t['id'] + '.mp3'))]
                if len(fs) > 1: ranks[fam] = api.rank(fs, fq['query']).get('summary', '')[:600]
            out['_rank'] = ranks
        except Exception as e:
            out['_rank'] = {'unavailable': str(e)[:300]}
    else:
        out['_earshot_listening'] = listen_err or 'skipped'
    json.dump(out, open(cf, 'w'), indent=1)
    if listen_err: print('earshot listening unavailable:', listen_err[:200])


if __name__ == '__main__':
    main()
