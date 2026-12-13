#!/usr/bin/env python3
"""Please Do Not Feed the Moon: assemble the cut from its parts and master its sound.

    python3 edit/assemble.py                         # the defaults below; beat 2 a placeholder until it exists
    python3 edit/assemble.py --beat1 out/beat1/B1_t1_fix1.mp4 \\
        --beat2 out/beat2/B2A_t1.mp4 out/beat2/B2B_t1.mp4 --title out/edit/title.mp4 --out out/edit/PDNFTM_cut_v2.mp4
    python3 edit/assemble.py --placeholder           # beat 2 as a placeholder even if its files exist

Paths are relative to the current folder; the defaults are absolute, inside the production folder.

THE CUT. Three parts joined end to end with hard cuts (design/SHOTS.md has no transitions; the previs cuts
hard into the title at 85 s):

  1. beat 1, shots 01-11  (default out/beat1/B1_t1_fix1.mp4, 1024 frames, 42.667 s)
  2. beat 2, shots 12-21: one file or several, in order, hard cut to each other (prompts/B2_second-beat.md
     plans part A, shots 12-19, 30 s at 720p, and part B, shots 20-21, 9 s at 480p). Without --beat2:
     out/beat2/B2_t1.mp4 if it exists, else out/beat2/B2A_t1.mp4 and B2B_t1.mp4 if both exist. If none
     is found, or with --placeholder, a placeholder: black for --placeholder-seconds (36), a small grey
     "BEAT 2 — not yet generated" in the middle, and digital silence.
  3. the title, shot 22   (default out/edit/title.mp4, 3 s; made by tools/title.py if missing). Its
     picture only: its sound is taken as silence, as SHOTS.md 22 has it.

Each part is conformed without touching a part that already fits: retimed to 24 fps (frames dropped or
repeated, with a warning) only if it is not 24 fps; scaled to 1280x720 (Lanczos, with a warning; padded
only if its shape is more than 1 % from 16:9, so 854x480 is scaled, not padded) only if it is not that size; frame-exact (its own frame count, padded by repeating its last
frame if the decoder gives fewer). Beat 1's picture is passed through as it is; it is re-encoded once.

THE SOUND. Each part's track is decoded to 48 kHz stereo float (soxr if it must be resampled; mono is
copied to both sides), placed on the picture's clock (its start offset kept, cut or padded with silence to
exactly its frames), given its --beatN-gain (0 dB unless asked), and the parts are joined with a 4 ms
half-cosine fade on each side of each join (--declick-ms; only at the joins, to stop clicks). Nothing else
is done inside a part: no EQ, no compression, no per-moment levels.

THE MASTER. The handbook's target for YouTube, social and the web (references/sound.md, section 8):
-14 LUFS integrated, true peak at most -1 dBTP, measured on the delivered file (AAC overshoots). The
platforms that matter for an online short turn louder programmes down to about -14, so -14 is as loud as it
is worth being. One gain for the whole programme, so the beats keep their balance with each other and
inside themselves; if the peaks would pass the ceiling, a gentle true-peak limiter (4x oversampled,
linked stereo, 5 ms lookahead with a Hann-shaped attack, 150 ms release; the earshot skill's settings).
"Gentle" is checked, not assumed: the limiter may lower no 400 ms window's momentary loudness by more
than --max-drop (1.0 LU) below plain gain, and may take more than 3 dB for at most --max-over-3db
(0.5 %) of the sounding time (the earshot rule). If the target needs more than that, the gain is lowered
to the most the guard allows, the target is NOT reached, and the script says so and by how much, rather
than squash the film: the remedy is in the mix (raise the quiet sound against the hits), or --max-drop and
--max-over-3db if the author prefers loudness to dynamics. (Beat 1 as it stands, test cut v1: -24.9 LUFS.
Pushed to -14, the limiter would take up to 16 dB, over 3 dB for 9 % of the time, and pull its loudest
moments, the cast, the bite and the line snapping, down by up to 10 LU.) The limiter works before the AAC encode to a ceiling 0.5 dB under --ceiling; the
encoded file is measured and, if its true peak is over --ceiling, the ceiling is lowered and the sound
encoded again (up to four times).

OUTPUT. --out (default out/edit/PDNFTM_cut_v1.mp4): 1280x720, 24 fps, H.264 High yuv420p, BT.709 tags
(tv range; beat 1 arrives tagged with the sRGB transfer, its pixels are not changed), CRF 14 preset slow,
AAC 256 kb/s 48 kHz stereo, +faststart. A JSON report beside it (same name, .json): every part with its
frames, start, loudness and true peak; the master's gain, limiter work and whether the target was met;
the delivered file's ffprobe facts, its loudness by ffmpeg's ebur128 (an independent measure), and the
A/V alignment of its decoded sound against the master (0 samples expected).

CHECKS (the run fails if one fails): the frame count is the sum of the parts' and the video lasts exactly
frames/24 s; the sound lasts as long as the picture, at most 1 ms shorter or one AAC frame (21.3 ms) longer;
1280x720, 24 fps, yuv420p, H.264 High, AAC 48 kHz stereo; true peak at most --ceiling; the decoded sound
lines up with the master. Not reaching the loudness target is a warning, not a failure.

Deterministic: same parts and options, same ffmpeg, the same file. Needs ffmpeg/ffprobe, numpy, scipy,
Pillow; tools/title.py for a missing title.
"""
import argparse
import json
import math
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.io import wavfile
from scipy.ndimage import minimum_filter1d
from scipy.signal import fftconvolve, lfilter, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.normpath(os.path.join(HERE, '..'))
FPS, W, H, SR = 24, 1280, 720, 48000
SPF = SR // FPS  # 2000 samples a frame
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'  # the previs band's font
PLACEHOLDER_LABEL = 'BEAT 2 — not yet generated'
AAC_FRAME = 1024 / SR

WARNINGS = []


def warn(msg):
    WARNINGS.append(msg)
    print(f'WARNING: {msg}', file=sys.stderr)


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f'command failed ({r.returncode}): {" ".join(args)}\n{r.stderr.strip()[-3000:]}')
    return r


def rel(p):
    """A path as it reads from the production folder, or absolute if it is outside it."""
    try:
        r = os.path.relpath(p, PROD)
    except ValueError:
        return p
    return p if r.startswith('..') else r


# ------------------------------------------------------------------ probing
def probe(path):
    out = run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries',
               'stream=index,codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,'
               'nb_read_packets,duration,start_time,sample_rate,channels,bit_rate,sample_aspect_ratio,'
               'color_space,color_primaries,color_transfer,color_range:format=duration',
               '-of', 'json', path]).stdout
    j = json.loads(out)
    v = next((s for s in j.get('streams', []) if s.get('codec_type') == 'video'), None)
    a = next((s for s in j.get('streams', []) if s.get('codec_type') == 'audio'), None)
    return v, a, float(j.get('format', {}).get('duration', 'nan'))


def ratio(s):
    n, d = (s or '0/1').split('/')
    return float(n) / float(d or 1)


def fnum(x, default=0.0):
    try:
        return float(x)
    except (TypeError, ValueError):
        return default


# ------------------------------------------------------------------ loudness (ITU-R BS.1770-4, at 48 kHz)
KB1, KA1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
KB2, KA2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]


def kpower(x):
    """K-weighted power per sample, summed over the two channels."""
    z = lfilter(KB2, KA2, lfilter(KB1, KA1, x, axis=0), axis=0)
    return (z * z).sum(axis=1)


def block_power(p, win_s, hop_s=0.1):
    w, h = int(round(win_s * SR)), int(round(hop_s * SR))
    if len(p) < w:
        return np.zeros(0)
    c = np.concatenate([[0.0], np.cumsum(p)])
    s = np.arange(0, len(p) - w + 1, h)
    return (c[s + w] - c[s]) / w


def lufs(ms):
    return -0.691 + 10 * np.log10(np.maximum(ms, 1e-30))


def integrated(x):
    ms = block_power(kpower(x), 0.4)
    ms = ms[lufs(ms) > -70]
    if not len(ms):
        return -math.inf
    ms = ms[lufs(ms) > lufs(ms.mean()) - 10]
    return float(lufs(ms.mean()))


def true_peak_db(x, os_=4):
    if not len(x) or not np.any(x):
        return -math.inf
    return float(20 * np.log10(np.abs(resample_poly(x, os_, 1, axis=0)).max()))


# ------------------------------------------------------------------ the limiter
def limiter_gain(x, ceiling_db, lookahead_ms=5.0, release_ms=150.0, os_=4):
    """Gain per sample (<= 1) that holds the 4x oversampled peak of x at or under ceiling_db.
    Required gain -> minimum over the next L samples (lookahead) -> instant attack, exponential release
    -> Hann-weighted causal average over L samples, so the gain is down before each peak arrives."""
    n = len(x)
    ceil = 10 ** (ceiling_db / 20)
    a = np.abs(resample_poly(x, os_, 1, axis=0)).max(axis=1)
    pk = a[: n * os_]
    if len(pk) < n * os_:
        pk = np.concatenate([pk, np.zeros(n * os_ - len(pk))])
    pk = pk.reshape(n, os_).max(axis=1)
    pk = np.maximum(pk, np.concatenate([[0.0], pk[:-1]]))  # the oversampled points on both sides of a sample
    greq = np.minimum(1.0, ceil / np.maximum(pk, 1e-12))
    L = max(2, 2 * int(round(lookahead_ms * SR / 2000)))  # even
    gmin = minimum_filter1d(greq, size=L + 1, origin=-(L // 2), mode='nearest')  # min over [i, i+L]
    q = math.exp(-1.0 / (release_ms / 1000 * SR))
    r = np.ones(n)
    idx = np.flatnonzero(gmin < 1.0)
    if len(idx):
        vals = np.empty(len(idx))
        pi, pv = None, 1.0
        for j, (i, g) in enumerate(zip(idx.tolist(), gmin[idx].tolist())):
            v = 1.0 if pi is None else 1.0 - (1.0 - pv) * q ** (i - pi)
            if g < v:
                v = g
            vals[j] = v
            pi, pv = i, v
        pos = np.searchsorted(idx, np.arange(n), side='right') - 1
        has = pos >= 0
        s = np.flatnonzero(has)
        r[has] = 1.0 - (1.0 - vals[pos[has]]) * q ** (s - idx[pos[has]])  # the release between active samples
    w = np.hanning(L + 2)[1:-1]
    w /= w.sum()
    g = fftconvolve(np.concatenate([np.ones(L), r]), w)[L:L + n]
    return np.minimum(g, 1.0)


def master(x, target, pre_ceiling, max_drop, lookahead_ms, release_ms, max_over3=0.005):
    """One gain for the programme, plus the limiter if needed and allowed. Returns (y, facts)."""
    I0, TP0 = integrated(x), true_peak_db(x)
    f = {'in_lufs': I0, 'in_true_peak_dbtp': TP0, 'target_lufs': target, 'pre_encode_ceiling_dbtp': pre_ceiling,
         'max_drop_lu': max_drop, 'max_time_over_3db': max_over3, 'lookahead_ms': lookahead_ms,
         'release_ms': release_ms}
    if not math.isfinite(I0):
        warn('the programme is silent: no master gain')
        f.update(gain_db=0.0, limiter=False, out_lufs=I0, out_true_peak_dbtp=TP0, target_met=False)
        return x.copy(), f
    f['peak_to_loudness_db'] = TP0 - I0
    g_want, g_plain = target - I0, pre_ceiling - TP0
    if g_want <= g_plain:  # plain gain reaches the target under the ceiling
        y = x * 10 ** (g_want / 20)
        f.update(gain_db=g_want, limiter=False, out_lufs=integrated(y), out_true_peak_dbtp=true_peak_db(y),
                 target_met=True, how='plain gain')
        return y, f

    base = block_power(kpower(x), 0.4)
    live = base > 1e-12
    sounding = np.any(x != 0, axis=1)
    n_sounding = max(1, int(sounding.sum()))

    cache = {}

    def limited(G):
        y0 = x * 10 ** (G / 20)
        g = limiter_gain(y0, pre_ceiling, lookahead_ms, release_ms)
        return y0 * g[:, None], g

    def evaluate(G):  # the figures only; the chosen output is made again at the end
        key = round(G, 4)
        if key in cache:
            return cache[key]
        y, g = limited(G)
        m = block_power(kpower(y), 0.4)
        drop = (lufs(base[live]) + G - lufs(m[live])) if live.any() else np.zeros(1)
        gr = -20 * np.log10(g)
        e = {'G': G, 'I': integrated(y), 'drop': float(drop.max()), 'gr_max': float(gr.max()),
             'gr1': float((gr[sounding] > 1).sum() / n_sounding), 'gr3': float((gr[sounding] > 3).sum() / n_sounding)}
        e['gentle'] = e['drop'] <= max_drop + 1e-9 and e['gr3'] <= max_over3
        cache[key] = e
        return e

    # the smallest gain that reaches the target through the limiter
    lo, hi = g_want, g_want + 1.0
    while evaluate(hi)['I'] < target - 0.05 and hi < g_want + 24:
        lo, hi = hi, hi + 2.0
    for _ in range(9):
        mid = (lo + hi) / 2
        if evaluate(mid)['I'] >= target - 0.05:
            hi = mid
        else:
            lo = mid
    best = evaluate(hi)
    met = best['I'] >= target - 0.05
    if not best['gentle']:
        # the most gain the guard allows; at g_plain the limiter has nothing to do
        lo, hi = g_plain, best['G']
        for _ in range(10):
            mid = (lo + hi) / 2
            if evaluate(mid)['gentle']:
                lo = mid
            else:
                hi = mid
        best = evaluate(lo)
        met = best['I'] >= target - 0.05
    y, _ = limited(best['G'])
    f.update(gain_db=best['G'], limiter=best['gr_max'] > 0.01, limiter_max_gr_db=best['gr_max'],
             limiter_time_over_1db=best['gr1'], limiter_time_over_3db=best['gr3'],
             max_momentary_drop_lu=best['drop'], out_lufs=best['I'], out_true_peak_dbtp=true_peak_db(y),
             target_met=met, how='gain and the gentle limiter' if best['gr_max'] > 0.01 else 'plain gain')
    if not met:
        f['shortfall_lu'] = target - best['I']
        f['gain_target_needs_db'] = g_want
    return y, f


# ------------------------------------------------------------------ parts
def placeholder_png(path, seconds):
    img = Image.new('RGB', (W, H), (0, 0, 0))
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype(SANS, 18) if os.path.exists(SANS) else ImageFont.load_default()
    d.text((W / 2, H / 2), PLACEHOLDER_LABEL, font=font, fill=(110, 110, 110), anchor='mm')
    img.save(path)


def describe_file_part(name, path, gain_db):
    v, a, fdur = probe(path)
    if v is None:
        raise SystemExit(f'{name}: no video stream in {path}')
    fps = ratio(v.get('avg_frame_rate')) or ratio(v.get('r_frame_rate'))
    pk = int(v.get('nb_read_packets') or 0)
    vdur = fnum(v.get('duration'), fdur)
    if abs(fps - FPS) > 1e-3:
        frames = int(round(vdur * FPS))
        warn(f'{name} is {fps:.3f} fps: retimed to {FPS} fps by dropping or repeating frames ({frames} frames)')
    else:
        frames = pk
    w, h = int(v['width']), int(v['height'])
    if (w, h) != (W, H):
        msg = f'{name} is {w}x{h}: scaled to {W}x{H} with Lanczos'
        if abs(w / h / (W / H) - 1) > 0.01:
            msg += ', padded with black (not 16:9)'
        warn(msg)
    if a is None:
        warn(f'{name} has no sound: silence in its place')
    return {'name': name, 'kind': 'file', 'path': path, 'frames': frames, 'width': w, 'height': h, 'fps': fps,
            'pix_fmt': v.get('pix_fmt'), 'video_start': fnum(v.get('start_time')),
            'colour': '/'.join(str(v.get(k)) for k in ('color_space', 'color_primaries', 'color_transfer', 'color_range')),
            'audio': None if a is None else {'codec': a.get('codec_name'), 'sample_rate': int(a.get('sample_rate', 0)),
                                             'channels': int(a.get('channels', 0)), 'start': fnum(a.get('start_time')),
                                             'duration': fnum(a.get('duration'))},
            'gain_db': gain_db}


def part_video_filter(i, p):
    n = p['frames']
    if p['kind'] == 'png':
        chain = [f'setpts=N/({FPS}*TB)', 'scale=out_color_matrix=bt709:out_range=tv', 'setsar=1', 'format=yuv420p']
    else:
        chain = []
        if abs(p['fps'] - FPS) > 1e-3:
            chain.append(f'fps={FPS}')
        chain.append(f'setpts=N/({FPS}*TB)')
        if (p['width'], p['height']) != (W, H):
            if abs(p['width'] / p['height'] / (W / H) - 1) <= 0.01:  # 16:9 to within 1 % (854x480): scale
                chain.append(f'scale={W}:{H}:flags=lanczos')
            else:
                chain.append(f'scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=decrease,'
                             f'pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=black')
        chain += ['setsar=1', 'format=yuv420p']
    chain += [f'tpad=stop={n}:stop_mode=clone', f'trim=end_frame={n}', f'setpts=N/({FPS}*TB)']
    return f'[{i}:v]{",".join(chain)}[v{i}]'


def part_audio(p, tmp, k):
    """The part's sound as float64 (frames * 2000, 2), on its picture's clock."""
    n = p['frames'] * SPF
    if p['kind'] != 'file' or p['audio'] is None or p.get('silent'):
        return np.zeros((n, 2))
    wav = os.path.join(tmp, f'part{k}.wav')
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', p['path'], '-map', '0:a:0', '-vn']
    if p['audio']['sample_rate'] != SR:
        cmd += ['-af', f'aresample={SR}:resampler=soxr']
    if p['audio']['channels'] > 2:
        cmd += ['-ac', '2']
        warn(f'{p["name"]}: {p["audio"]["channels"]} channels downmixed to stereo by ffmpeg')
    run(cmd + ['-c:a', 'pcm_f32le', wav])
    sr, a = wavfile.read(wav)
    os.remove(wav)
    a = a.astype(np.float64)
    if a.ndim == 1:
        a = a[:, None]
    if a.shape[1] == 1:
        a = np.repeat(a, 2, axis=1)
    off = int(round((p['audio']['start'] - p['video_start']) * SR))  # sound that starts late or early
    if off > 0:
        a = np.concatenate([np.zeros((off, 2)), a])
    elif off < 0:
        a = a[-off:]
    if abs(off) > SR // 1000:
        warn(f'{p["name"]}: sound starts {off / SR * 1000:+.1f} ms from the picture; kept on the picture\'s clock')
    if len(a) < n - SR // 100:
        warn(f'{p["name"]}: sound is {(n - len(a)) / SR:.3f} s shorter than the picture: padded with silence')
    a = a[:n] if len(a) >= n else np.concatenate([a, np.zeros((n - len(a), 2))])
    return a * 10 ** (p['gain_db'] / 20)


def declick(parts_audio, ms):
    """A half-cosine fade of ms on each side of each join (not at the film's start or end)."""
    k = int(round(ms * SR / 1000))
    if k < 1:
        return
    ramp = np.sin(np.linspace(0, np.pi / 2, k, endpoint=False) + np.pi / (4 * k)) ** 2
    for left, right in zip(parts_audio, parts_audio[1:]):
        left[-k:] *= ramp[::-1, None]
        right[:k] *= ramp[:, None]


# ------------------------------------------------------------------ measuring the delivered file
def ebur128(path):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-map', '0:a:0',
                          '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    summ = err[err.rfind('Summary:'):]
    def val(tag):
        for line in summ.splitlines():
            s = line.strip()
            if s.startswith(tag):
                return float(s.split()[1])
        return float('nan')
    return {'integrated_lufs': val('I:'), 'lra_lu': val('LRA:'), 'true_peak_dbtp': val('Peak:')}


def decoded_lag(path, ref, tmp):
    """Lag in samples of the delivered file's decoded sound against the master (0 = aligned)."""
    wav = os.path.join(tmp, 'delivered.wav')
    run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-map', '0:a:0', '-c:a', 'pcm_f32le', wav])
    _, d = wavfile.read(wav)
    d = d.astype(np.float64).mean(axis=1)
    r = ref.mean(axis=1)
    c = np.concatenate([[0.0], np.cumsum(r * r)])
    e = c[SR // 2:] - c[:-(SR // 2)] if len(r) > SR // 2 else np.zeros(0)  # energy of each half second
    if not len(e) or e.max() <= 0:
        return None, len(d)
    s0 = int(np.argmax(e))  # the loudest half second
    seg = r[s0:s0 + SR // 2]
    best, lag = -1.0, None
    for L in range(-2048, 2049):
        if s0 + L < 0 or s0 + L + len(seg) > len(d):
            continue
        c = float(np.dot(seg, d[s0 + L:s0 + L + len(seg)]))
        if c > best:
            best, lag = c, L
    return lag, len(d)


def clean(o):
    """JSON-safe: numpy numbers to Python, infinities and NaN to None."""
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [clean(v) for v in o]
    if isinstance(o, (np.bool_, bool)):
        return bool(o)
    if isinstance(o, (np.integer, int)):
        return int(o)
    if isinstance(o, (np.floating, float)):
        return float(o) if math.isfinite(o) else None
    return o


# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--beat1', default=os.path.join(PROD, 'out/beat1/B1_t1_fix1.mp4'))
    ap.add_argument('--beat2', nargs='+', default=None, metavar='CLIP',
                    help='beat 2, one or more clips in order (default: see above)')
    ap.add_argument('--title', default=os.path.join(PROD, 'out/edit/title.mp4'))
    ap.add_argument('--out', default=os.path.join(PROD, 'out/edit/PDNFTM_cut_v1.mp4'))
    ap.add_argument('--report', default=None, help='JSON report (default: --out with .json)')
    ap.add_argument('--placeholder', action='store_true', help='use the beat 2 placeholder even if its files exist')
    ap.add_argument('--placeholder-seconds', type=float, default=36.0)
    ap.add_argument('--remake-title', action='store_true', help='render the title with tools/title.py first')
    ap.add_argument('--beat1-gain', type=float, default=0.0, help='dB on all of beat 1 before the master (default 0)')
    ap.add_argument('--beat2-gain', type=float, default=0.0, help='dB on all of beat 2 before the master (default 0)')
    ap.add_argument('--target-lufs', type=float, default=-14.0)
    ap.add_argument('--ceiling', type=float, default=-1.0, help='true peak of the delivered file, dBTP')
    ap.add_argument('--max-drop', type=float, default=1.0,
                    help='most the limiter may lower any 400 ms window below plain gain, LU')
    ap.add_argument('--max-over-3db', type=float, default=0.5,
                    help='most of the sounding time the limiter may take over 3 dB, percent (earshot rule)')
    ap.add_argument('--lookahead-ms', type=float, default=5.0)
    ap.add_argument('--release-ms', type=float, default=150.0)
    ap.add_argument('--declick-ms', type=float, default=4.0)
    ap.add_argument('--crf', type=int, default=14)
    ap.add_argument('--preset', default='slow')
    ap.add_argument('--keep-temp', action='store_true')
    a = ap.parse_args()

    out = os.path.abspath(a.out)
    report_path = os.path.abspath(a.report or os.path.splitext(out)[0] + '.json')
    out_dir = os.path.dirname(out)
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(out_dir, '.assemble_tmp')
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)

    # ---- the parts
    if not os.path.exists(a.beat1):
        raise SystemExit(f'beat 1 not found: {a.beat1}')
    parts = [describe_file_part('beat 1', os.path.abspath(a.beat1), a.beat1_gain)]
    if a.beat2:
        beat2 = [os.path.abspath(c) for c in a.beat2]
        missing = [c for c in beat2 if not os.path.exists(c)]
        if missing and not a.placeholder:
            raise SystemExit(f'beat 2 not found: {", ".join(missing)}')
    else:
        d = os.path.join(PROD, 'out/beat2')
        one, two = [os.path.join(d, 'B2_t1.mp4')], [os.path.join(d, 'B2A_t1.mp4'), os.path.join(d, 'B2B_t1.mp4')]
        beat2 = next((c for c in (one, two) if all(os.path.exists(f) for f in c)), None)
    if a.placeholder or not beat2:
        if not a.placeholder:
            warn(f'beat 2 not found (out/beat2/B2_t1.mp4, or B2A_t1.mp4 and B2B_t1.mp4): '
                 f'a {a.placeholder_seconds:g} s placeholder in its place')
        png = os.path.join(tmp, 'placeholder.png')
        placeholder_png(png, a.placeholder_seconds)
        parts.append({'name': 'beat 2 (placeholder)', 'kind': 'png', 'path': png, 'label': PLACEHOLDER_LABEL,
                      'frames': int(round(a.placeholder_seconds * FPS)), 'width': W, 'height': H, 'fps': FPS,
                      'audio': None, 'gain_db': 0.0})
    else:
        for k, c in enumerate(beat2):
            name = 'beat 2' if len(beat2) == 1 else f'beat 2 part {"ABCDEFGH"[k] if k < 8 else k + 1}'
            parts.append(describe_file_part(name, c, a.beat2_gain))
    title = os.path.abspath(a.title)
    if a.remake_title or not os.path.exists(title):
        print(f'title:   rendering {rel(title)} with tools/title.py')
        r = subprocess.run([sys.executable, '-B', os.path.join(PROD, 'tools/title.py'), '--out', title])
        if r.returncode != 0:
            raise SystemExit('tools/title.py failed')
    tp = describe_file_part('title', title, 0.0)
    tp['silent'] = True
    parts.append(tp)

    start = 0
    for p in parts:
        p['start_frame'] = start
        start += p['frames']
        print(f'part:    {p["name"]:<22} {rel(p["path"]) if p["kind"] == "file" else "black, " + repr(p["label"])} · '
              f'{p["width"]}x{p["height"]} {p["fps"]:.3f} fps · {p["frames"]} frames ({p["frames"] / FPS:.3f} s) · '
              f'from {p["start_frame"] / FPS:.3f} s')
    total = start
    dur = total / FPS
    print(f'cut:     {total} frames, {dur:.3f} s, hard cuts')

    # ---- the picture
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-stats', '-y']
    for p in parts:
        if p['kind'] == 'png':
            cmd += ['-loop', '1', '-framerate', str(FPS), '-t', f'{p["frames"] / FPS:.6f}', '-i', p['path']]
        else:
            cmd += ['-i', p['path']]
    fg = [part_video_filter(i, p) for i, p in enumerate(parts)]
    fg.append(''.join(f'[v{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=1:a=0[v]')
    video_tmp = os.path.join(tmp, 'picture.mp4')
    cmd += ['-filter_complex', ';'.join(fg), '-map', '[v]', '-an',
            '-c:v', 'libx264', '-profile:v', 'high', '-preset', a.preset, '-crf', str(a.crf), '-pix_fmt', 'yuv420p',
            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
            '-r', str(FPS), '-frames:v', str(total), video_tmp]
    print('picture: encoding ...', flush=True)
    if subprocess.run(cmd).returncode != 0:
        raise SystemExit('ffmpeg failed on the picture')

    # ---- the sound
    tracks = [part_audio(p, tmp, k) for k, p in enumerate(parts)]
    for p, t in zip(parts, tracks):
        p['lufs'] = integrated(t)
        p['true_peak_dbtp'] = true_peak_db(t)
        print(f'sound:   {p["name"]:<22} {p["lufs"]:7.2f} LUFS · true peak {p["true_peak_dbtp"]:6.2f} dBTP'
              + (f' · gain {p["gain_db"]:+.2f} dB' if p['gain_db'] else ''))
    declick(tracks, a.declick_ms)
    prog = np.concatenate(tracks)
    assert len(prog) == total * SPF

    # ---- master, encode, measure; lower the pre-encode ceiling if the AAC overshoots
    pre = a.ceiling - 0.5
    for attempt in range(1, 5):
        y, mf = master(prog, a.target_lufs, pre, a.max_drop, a.lookahead_ms, a.release_ms, a.max_over_3db / 100)
        wav = os.path.join(tmp, 'master.wav')
        wavfile.write(wav, SR, y.astype(np.float32))
        run(['ffmpeg', '-v', 'error', '-y', '-i', video_tmp, '-i', wav, '-map', '0:v:0', '-map', '1:a:0',
             '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', str(SR), '-ac', '2',
             '-movflags', '+faststart', out])
        eb = ebur128(out)
        print(f'master:  try {attempt}: gain {mf["gain_db"]:+.2f} dB ({mf["how"]}) · {mf["out_lufs"]:.2f} LUFS · '
              f'true peak {mf["out_true_peak_dbtp"]:.2f} dBTP before AAC, {eb["true_peak_dbtp"]:.2f} after')
        if eb['true_peak_dbtp'] <= a.ceiling + 1e-9:
            break
        pre -= (eb['true_peak_dbtp'] - a.ceiling) + 0.1
    if mf.get('limiter'):
        print(f'limiter: most {mf["limiter_max_gr_db"]:.2f} dB · over 1 dB {mf["limiter_time_over_1db"]:.2%} '
              f'and over 3 dB {mf["limiter_time_over_3db"]:.2%} of the sounding time · '
              f'largest drop of a 400 ms window {mf["max_momentary_drop_lu"]:.2f} LU (guard {a.max_drop} LU)')
    if not mf['target_met'] and math.isfinite(mf['in_lufs']):
        warn(f'loudness target not reached: {mf["out_lufs"]:.1f} LUFS, {mf["shortfall_lu"]:.1f} LU under '
             f'{a.target_lufs:g}. The programme\'s peaks stand {mf["peak_to_loudness_db"]:.1f} dB over its loudness; '
             f'{a.target_lufs:g} LUFS under a {a.ceiling:g} dBTP ceiling leaves room for '
             f'{a.ceiling - a.target_lufs:.0f}. Reaching it needs {mf["gain_target_needs_db"]:+.1f} dB, which '
             f'would make the limiter lower the loudest moments by more than {a.max_drop:g} LU, or take over 3 dB '
             f'for more than {a.max_over_3db:g} % of the time. The remedy is in the mix (raise the quiet sound '
             f'against the hits); --max-drop and --max-over-3db push harder instead.')

    # ---- checks on the delivered file
    v, au, fdur = probe(out)
    n = int(v.get('nb_read_packets') or 0)
    vd, ad = fnum(v.get('duration'), float('nan')), fnum(au.get('duration'), float('nan')) if au else float('nan')
    lag, dec_len = decoded_lag(out, y, tmp)
    checks = {
        'frames': n == total,
        'video_duration': abs(vd - dur) < 5e-4,
        'audio_length': au is not None and -1e-3 <= ad - dur <= AAC_FRAME + 1e-3,
        'format': (int(v['width']), int(v['height'])) == (W, H) and abs(ratio(v.get('r_frame_rate')) - FPS) < 1e-6
        and v.get('pix_fmt') == 'yuv420p' and v.get('codec_name') == 'h264' and v.get('profile') == 'High'
        and au is not None and au.get('codec_name') == 'aac' and int(au.get('sample_rate', 0)) == SR
        and int(au.get('channels', 0)) == 2,
        'true_peak': eb['true_peak_dbtp'] <= a.ceiling + 1e-9,
        'av_alignment': lag == 0 or (lag is None and not np.any(y)),
    }
    print(f'out:     {rel(out)} · {v["width"]}x{v["height"]} {v.get("pix_fmt")} {v.get("profile")} · '
          f'{ratio(v.get("r_frame_rate")):.0f} fps · {n} frames · video {vd:.3f} s · audio {ad:.3f} s · '
          f'{os.path.getsize(out) / 1048576:.1f} MiB')
    print(f'loudness (ffmpeg ebur128): {eb["integrated_lufs"]:.1f} LUFS · LRA {eb["lra_lu"]:.1f} LU · '
          f'true peak {eb["true_peak_dbtp"]:.1f} dBTP · decoded sound {lag} samples off the master')

    rep = {
        'out': out, 'frames': total, 'seconds': dur, 'fps': FPS, 'size': [W, H], 'cuts': 'hard',
        'parts': [dict(p, path=rel(p['path']) if p['kind'] == 'file' else 'generated') for p in parts],
        'master': mf,
        'delivered': {'video': {k: v.get(k) for k in ('codec_name', 'profile', 'width', 'height', 'pix_fmt',
                                                      'r_frame_rate', 'duration', 'color_space', 'color_primaries',
                                                      'color_transfer', 'color_range')} | {'frames': n},
                      'audio': {k: au.get(k) for k in ('codec_name', 'sample_rate', 'channels', 'bit_rate', 'duration')},
                      'ebur128': eb, 'decoded_lag_samples': lag, 'bytes': os.path.getsize(out)},
        'checks': checks, 'warnings': WARNINGS,
    }
    with open(report_path, 'w', encoding='utf-8') as fh:
        json.dump(clean(rep), fh, indent=2, ensure_ascii=False)
    print(f'report:  {rel(report_path)}')
    if not a.keep_temp:
        shutil.rmtree(tmp, ignore_errors=True)
    bad = [k for k, ok in checks.items() if not ok]
    if bad:
        raise SystemExit(f'check failed: {", ".join(bad)}')
    print('checks:  all passed' + (f' · {len(WARNINGS)} warning(s)' if WARNINGS else ''))


if __name__ == '__main__':
    main()
