#!/usr/bin/env python3
"""Renders the sound effects stems of Please Do Not Feed the Moon for cut v3, from audio/fx_plan.json
and audio/events.json.

    flock /tmp/pdnftm-heavy.lock python3 tools/sound/fx_build.py            # stems + preview
    python3 tools/sound/fx_build.py --only line_snap eye_thump --no-preview  # re-make some layers

Writes out/sound/fx_{atmos,fx,moon,body}_v3.wav (48 kHz float32 stereo, exactly 1852 frames = 77.1667 s),
out/sound/fx_build_v3.json (where every layer landed, its peak, the stems' peaks and loudness) and
out/sound/fx_preview_v3.mp4 (the four stems summed, unbalanced, on cut v3's picture).

A layer's source is made (or read from cache) by fx_make.render_layer; here it is filtered to its band,
set to its peak level, shaped by its automation and fades, pulled down inside the silences it does
not play through, and added to its group's stem. Deterministic: every random number is seeded by
the layer id.
"""
import argparse
import json
import os
import subprocess
import sys
import time

import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fx_lib as L  # noqa: E402
import fx_make as M  # noqa: E402
from fx_lib import SR, ns  # noqa: E402

ROOT = M.ROOT
OUTD = os.path.join(ROOT, 'out', 'sound')
VIDEO = {'v3': os.path.join(ROOT, 'out', 'edit', 'PDNFTM_cut_v3.mp4')}
GROUPS = ('atmos', 'fx', 'moon', 'body')


def gain_curve(ck, t_abs, pts):
    """[[event, offset, dB], ...] -> linear gain at the absolute times t_abs (held outside the points)"""
    if not pts:
        return None
    ts = np.array([ck.t(e, o) for e, o, _ in pts])
    ds = np.array([d for _, _, d in pts], float)
    k = np.argsort(ts, kind='stable')
    return 10.0 ** (np.interp(t_abs, ts[k], ds[k]) / 20.0)


def silence_mask(ck, sil, n_total):
    """0..1 over the film: 1 inside the silence, ramped at its edges"""
    a = ck.t(sil['span'][0], sil.get('offset', 0.0))
    b = ck.t(sil['span'][1], sil.get('end_offset', 0.0))
    r0, r1 = sil.get('ramp', [0.005, 0.05])
    t = np.arange(n_total) / SR
    up = np.clip((t - a) / max(r0, 1e-4) + 1.0, 0, 1) if r0 > 0 else (t >= a).astype(float)
    down = np.clip((b - t) / max(r1, 1e-4) + 1.0, 0, 1) if r1 > 0 else (t <= b).astype(float)
    m = np.minimum(up, down)
    m[t < a - r0] = 0
    m[t > b + r1] = 0
    return m


def place(ck, lay, n_total, masks, force=False):
    res = M.render_layer(ck, lay, force)
    if res is None:
        return None
    x, hit, t0, dur = res
    x = np.array(x, float)
    start = t0 - (hit or 0.0) if 'event' in lay else t0
    band = lay.get('band') or [None, None]
    if band[0]:
        x = L.hp(x, band[0], 2)
    if band[1]:
        x = L.lp(x, band[1], 2)
    x = L.norm(x) * L.db(lay['level_db'])
    i0 = int(round(start * SR))
    n = x.shape[1]
    t_abs = (i0 + np.arange(n)) / SR
    g = gain_curve(ck, t_abs, lay.get('auto'))
    if g is not None:
        x = x * g[None, :]
    fi, fo = lay.get('fade', [0.005, 0.05])
    x = L.fade(x, fi, fo)
    a, b = max(0, i0), min(n_total, i0 + n)
    if b <= a:
        return None
    seg = x[:, a - i0:b - i0]
    for sid, m in masks.items():
        if sid in lay.get('through', []):
            continue
        mm = m[0][a:b]
        if mm.any():
            seg = seg * (1.0 - mm * (1.0 - L.db(m[1])))[None, :]
    return a, b, seg, start, dur


def lufs(x):
    """integrated loudness (ITU-R BS.1770 K-weighting, 400 ms blocks, -70 / -10 gates)"""
    from scipy import signal as ss
    # K-weighting at 48 kHz: the BS.1770 shelf and high-pass
    b_sh = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a_sh = [1.0, -1.69065929318241, 0.73248077421585]
    b_hp = [1.0, -2.0, 1.0]
    a_hp = [1.0, -1.99004745483398, 0.99007225036621]
    y = ss.lfilter(b_hp, a_hp, ss.lfilter(b_sh, a_sh, x, axis=-1), axis=-1)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    pw = []
    for i in range(0, y.shape[-1] - blk + 1, hop):
        pw.append(np.sum(np.mean(y[:, i:i + blk] ** 2, axis=-1)))
    pw = np.array(pw)
    if not len(pw):
        return -120.0
    l = -0.691 + 10 * np.log10(pw + 1e-20)
    pw = pw[l > -70]
    if not len(pw):
        return -120.0
    rel = -0.691 + 10 * np.log10(np.mean(pw)) - 10
    pw2 = pw[(-0.691 + 10 * np.log10(pw)) > rel]
    return float(-0.691 + 10 * np.log10(np.mean(pw2))) if len(pw2) else -120.0


def dbfs(v):
    return round(20 * np.log10(v + 1e-12), 2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--clock', default='v3', choices=['v3'])
    ap.add_argument('--only', nargs='*', help='re-make these layers (others from cache)')
    ap.add_argument('--force', action='store_true', help='re-make every layer')
    ap.add_argument('--no-preview', action='store_true')
    a = ap.parse_args()
    t_start = time.time()
    plan = json.load(open(M.PLAN))
    ck = M.Clock(a.clock)
    n_total = int(round(ck.dur * 24)) * (SR // 24)
    masks = {s['id']: (silence_mask(ck, s, n_total), s['depth_db']) for s in plan['silences']}
    stems = {g: np.zeros((2, n_total)) for g in GROUPS}
    report = {'clock': a.clock, 'samples': n_total, 'seconds': n_total / SR, 'layers': [], 'stems': {}}
    for lay in plan['layers']:
        force = a.force or (a.only is not None and lay['id'] in a.only)
        r = place(ck, lay, n_total, masks, force)
        if r is None:
            print(f"  {lay['id']:22s} off")
            continue
        i0, i1, seg, start, dur = r
        stems[lay['group']][:, i0:i1] += seg
        pk = dbfs(L.peak(seg))
        report['layers'].append({'id': lay['id'], 'group': lay['group'], 'start': round(start, 4),
                                 'end': round(i1 / SR, 4), 'peak_dbfs': pk})
        print(f"  {lay['id']:22s} {lay['group']:5s} {start:7.3f}-{i1 / SR:7.3f}  peak {pk:6.1f} dBFS")
    os.makedirs(OUTD, exist_ok=True)
    total = np.zeros((2, n_total))
    for g in GROUPS:
        x = stems[g].astype(np.float32)
        total += stems[g]
        path = os.path.join(OUTD, f'fx_{g}_{a.clock}.wav')
        sf.write(path, x.T, SR, subtype='FLOAT')
        report['stems'][g] = {'path': os.path.relpath(path, ROOT), 'peak_dbfs': dbfs(L.peak(x)),
                              'lufs': round(lufs(stems[g]), 2)}
        print(f"  stem {g:5s}: peak {report['stems'][g]['peak_dbfs']:6.2f} dBFS, {report['stems'][g]['lufs']:6.2f} LUFS")
    report['sum'] = {'peak_dbfs': dbfs(L.peak(total)), 'lufs': round(lufs(total), 2)}
    print(f"  sum of stems: peak {report['sum']['peak_dbfs']} dBFS, {report['sum']['lufs']} LUFS")
    if not a.no_preview:
        pv = total.copy()
        pk = L.peak(pv)
        trim = min(1.0, L.db(-1.0) / pk) if pk > 0 else 1.0
        pv *= trim
        report['preview'] = {'trim_db': dbfs(trim), 'note': 'the four stems summed unbalanced, trimmed only to keep '
                                                         'the peak at -1 dBFS'}
        wav = os.path.join(OUTD, f'fx_preview_{a.clock}.wav')
        sf.write(wav, pv.T.astype(np.float32), SR, subtype='FLOAT')
        mp4 = os.path.join(OUTD, f'fx_preview_{a.clock}.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', VIDEO[a.clock], '-i', wav, '-map', '0:v:0', '-map',
                        '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags',
                        '+faststart', mp4], check=True)
        os.remove(wav)
        print(f'  preview: {mp4} (trim {dbfs(trim)} dB)')
    report['seconds_to_build'] = round(time.time() - t_start, 1)
    json.dump(report, open(os.path.join(OUTD, f'fx_build_{a.clock}.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
