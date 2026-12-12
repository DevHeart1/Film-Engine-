#!/usr/bin/env python3
"""Please Do Not Feed the Moon: assemble the previs.

    python3 assemble.py --picture ../../out/previs/picture.mp4 --sound ../../out/previs/previs_sound.wav \
        --out ../../out/previs/previs_v1.mp4 --annotated ../../out/previs/previs_v1_annotated.mp4

Clean version: the rendered picture, the title card over 85.0-88.0 s (black, "PLEASE DO NOT FEED THE MOON"
in white Liberation Serif, letter-spaced, about 4 % of frame height, and under it "a film by Obasi Peace", smaller and grey), muxed with the sound
(a silent track and a warning when the WAV is missing). H.264 High CRF 17 yuv420p BT.709, AAC 256 k 48 kHz,
+faststart, exactly 88.000 s and 2112 frames (checked with ffprobe).

Annotated version: the same picture with an 80 px black band under it (1280x800), showing for the current
cut "SHOT 07 · 0:20–0:25 · TOP · lens" and the action (DejaVu Sans, from cuts.json), and
"PREVIS — not final picture or sound" at the band's right. Band frames are drawn per frame, so a cut's
band changes on the first frame whose time is >= t0.
"""
import argparse
import json
import math
import os
import shutil
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.normpath(os.path.join(HERE, '..', '..'))
SERIF = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
TITLE = 'PLEASE DO NOT FEED THE MOON'
BYLINE = 'a film by Obasi Peace'  # the handbook's credit, under the title, smaller and dimmer
PREVIS_LABEL = 'PREVIS — not final picture or sound'


def warn(msg):
    print(f'WARNING: {msg}', file=sys.stderr)


def run(args, **kw):
    r = subprocess.run(args, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        raise SystemExit(f'command failed ({r.returncode}): {" ".join(args)}\n{r.stderr.strip()}')
    return r.stdout


def probe(path):
    """Streams and format of a media file, with the video packet count."""
    out = run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries',
               'stream=index,codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_read_packets,'
               'duration,sample_rate,channels,bit_rate,color_space,color_primaries,color_transfer,color_range'
               ':format=duration', '-of', 'json', path])
    j = json.loads(out)
    v = next((s for s in j.get('streams', []) if s.get('codec_type') == 'video'), None)
    a = next((s for s in j.get('streams', []) if s.get('codec_type') == 'audio'), None)
    return v, a, float(j.get('format', {}).get('duration', 'nan'))


def fps_of(stream):
    n, d = stream.get('r_frame_rate', '0/1').split('/')
    return float(n) / float(d or 1)


# ------------------------------------------------------------------ the title card
def make_title_card(path, W, H, size_frac, tracking_em):
    """Opaque black card, the title in white, centred, letter by letter with wide tracking.
    Drawn 4x larger and reduced, so the letters sit at sub-pixel positions and stay smooth."""
    ss = 4
    px = max(8, round(size_frac * H)) * ss
    font = ImageFont.truetype(SERIF, px)
    track = tracking_em * px
    adv = [font.getlength(c) for c in TITLE]
    width = sum(adv) + track * (len(TITLE) - 1)
    if width > 0.8 * W * ss:
        warn(f'title is {width / ss / W:.0%} of the frame width; consider a smaller --title-size or --tracking')
    cap = font.getbbox('H')
    cap_h = cap[3] - cap[1]
    img = Image.new('L', (W * ss, H * ss), 0)
    d = ImageDraw.Draw(img)
    x = (W * ss - width) / 2
    baseline = H * ss / 2 + cap_h / 2  # the capitals centred on the frame's centre
    for c, a in zip(TITLE, adv):
        d.text((x, baseline), c, font=font, fill=255, anchor='ls')
        x += a + track
    bf = ImageFont.truetype(SERIF, round(px * 0.42))
    bw = bf.getlength(BYLINE)
    d.text(((W * ss - bw) / 2, baseline + cap_h * 2.4), BYLINE, font=bf, fill=165, anchor='ls')
    img = img.resize((W, H), Image.LANCZOS)
    Image.merge('RGB', (img, img, img)).save(path)
    return width / ss, cap_h / ss


# ------------------------------------------------------------------ the annotation band
def clock(t):
    m, s = divmod(t, 60)
    if abs(s - round(s)) < 1e-6:
        return f'{int(m)}:{int(round(s)):02d}'
    return f'{int(m)}:{s:04.1f}'


def band_lines(c):
    parts = [f'SHOT {c["shot"]}', f'{clock(c["t0"])}–{clock(c["t1"])}']
    for k in ('frame', 'lens'):
        v = str(c.get(k, '') or '').strip()
        if v and v not in ('—', '-'):
            parts.append(v)
    return ' · '.join(parts), str(c.get('action', '') or '')


def fit_text(d, text, font_path, size, min_size, max_w):
    """Largest font size from size down to min_size that fits max_w; ellipsised at min_size if needed."""
    for s in range(size, min_size - 1, -1):
        f = ImageFont.truetype(font_path, s)
        if d.textlength(text, font=f) <= max_w:
            return text, f
    f = ImageFont.truetype(font_path, min_size)
    while text and d.textlength(text + '…', font=f) > max_w:
        text = text[:-1]
    return text + '…', f


def make_band(path, W, B, cut):
    k = B / 80.0
    img = Image.new('RGB', (W, B), (0, 0, 0))
    d = ImageDraw.Draw(img)
    margin = round(24 * k)
    lab_font = ImageFont.truetype(SANS, max(9, round(13 * k)))
    lab_w = d.textlength(PREVIS_LABEL, font=lab_font)
    d.text((W - margin, B / 2), PREVIS_LABEL, font=lab_font, fill=(140, 140, 140), anchor='rm')
    if cut is None:
        img.save(path)
        return
    l1, l2 = band_lines(cut)
    max_w = W - 2 * margin - lab_w - round(32 * k)
    l1, f1 = fit_text(d, l1, SANS, round(18 * k), max(9, round(13 * k)), max_w)
    l2, f2 = fit_text(d, l2, SANS, round(15 * k), max(8, round(11 * k)), max_w)
    d.text((margin, round(32 * k)), l1, font=f1, fill=(228, 228, 228), anchor='ls')  # baselines
    d.text((margin, round(58 * k)), l2, font=f2, fill=(170, 170, 170), anchor='ls')
    img.save(path)


def load_cuts(path):
    with open(path, encoding='utf-8') as fh:
        cuts = json.load(fh)
    cuts = sorted(cuts, key=lambda c: float(c['t0']))
    for c in cuts:
        c['t0'], c['t1'] = float(c['t0']), float(c['t1'])
        if c['t1'] <= c['t0']:
            raise SystemExit(f'cuts.json: shot {c.get("shot")} ends before it starts')
    for a, b in zip(cuts, cuts[1:]):
        if b['t0'] < a['t1'] - 1e-6:
            warn(f'cuts.json: {a["shot"]} ({a["t0"]}–{a["t1"]}) overlaps {b["shot"]} ({b["t0"]}–{b["t1"]})')
        elif b['t0'] > a['t1'] + 1e-6:
            warn(f'cuts.json: gap between {a["shot"]} and {b["shot"]}')
    return cuts


def build_band_sequence(tmp, W, B, cuts, fps, frames):
    """One PNG per cut (and one for 'no cut'), then a symlinked frame sequence band_00000.png ... so every
    frame shows the cut whose [t0, t1) holds its time."""
    os.makedirs(os.path.join(tmp, 'band'), exist_ok=True)
    uniq = {}
    for i, c in enumerate(cuts):
        p = os.path.join(tmp, f'cut_{i:03d}.png')
        make_band(p, W, B, c)
        uniq[i] = p
    none = os.path.join(tmp, 'cut_none.png')
    make_band(none, W, B, None)
    for n in range(frames):
        t = n / fps + 1e-9
        c_i = next((i for i, c in enumerate(cuts) if c['t0'] <= t < c['t1']), None)
        os.symlink(uniq[c_i] if c_i is not None else none, os.path.join(tmp, 'band', f'band_{n:05d}.png'))
    return os.path.join(tmp, 'band', 'band_%05d.png')


# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--picture', default=os.path.join(PROD, 'out/previs/picture.mp4'))
    ap.add_argument('--sound', default=os.path.join(PROD, 'out/previs/previs_sound.wav'))
    ap.add_argument('--out', default=os.path.join(PROD, 'out/previs/previs_v1.mp4'))
    ap.add_argument('--annotated', default=None, help='also write the annotated version here (1280x800)')
    ap.add_argument('--cuts', default=os.path.join(HERE, 'cuts.json'))
    ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--duration', type=float, default=88.0)
    ap.add_argument('--title-start', type=float, default=85.0)
    ap.add_argument('--title-end', type=float, default=88.0)
    ap.add_argument('--title-size', type=float, default=0.04, help='font size as a fraction of frame height')
    ap.add_argument('--tracking', type=float, default=0.3, help='extra letter spacing, in em')
    ap.add_argument('--crf', type=int, default=17)
    ap.add_argument('--preset', default='slow')
    ap.add_argument('--keep-temp', action='store_true')
    a = ap.parse_args()

    fps = a.fps
    frames = round(a.duration * fps)
    samples = round(a.duration * 48000)
    if not os.path.exists(a.picture):
        raise SystemExit(f'picture not found: {a.picture}')
    v, _, pdur = probe(a.picture)
    if v is None:
        raise SystemExit(f'no video stream in {a.picture}')
    W, H = int(v['width']), int(v['height'])
    pn = int(v.get('nb_read_packets', 0))
    pfps = fps_of(v)
    print(f'picture: {a.picture} · {W}x{H} · {pn} frames · {pfps:.3f} fps · {pdur:.3f} s')
    if abs(pfps - fps) > 1e-3:
        warn(f'picture is {pfps:.3f} fps; its frames are retimed to {fps} fps one for one')
    if pn != frames:
        warn(f'picture has {pn} frames, not {frames}: ' +
             ('padded with black' if pn < frames else 'trimmed') + f' to {frames}')

    sound = a.sound if a.sound and os.path.exists(a.sound) else None
    if sound:
        _, sa, sdur = probe(sound)
        if sa is None:
            raise SystemExit(f'no audio stream in {sound}')
        print(f'sound:   {sound} · {sa.get("sample_rate")} Hz · {sa.get("channels")} ch · {sdur:.3f} s')
        if abs(sdur - a.duration) > 1.0 / fps:
            warn(f'sound is {sdur:.3f} s, not {a.duration:.3f} s: ' + ('padded with silence' if sdur < a.duration else 'trimmed'))
    else:
        warn(f'no sound at {a.sound}: the master gets a silent track')

    out_dir = os.path.dirname(os.path.abspath(a.out))
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(out_dir, '.assemble_tmp')
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)

    title_png = os.path.join(tmp, 'title.png')
    tw, cap = make_title_card(title_png, W, H, a.title_size, a.tracking)
    print(f'title:   "{TITLE}" · {tw:.0f} px wide ({tw / W:.0%}) · capitals {cap:.0f} px · {a.title_start:.1f}–{a.title_end:.1f} s')

    # inputs: 0 picture, 1 title card, 2 sound (or silence), 3 band sequence
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-stats', '-y',
           '-i', a.picture,
           '-loop', '1', '-framerate', str(fps), '-t', f'{a.duration:.6f}', '-i', title_png]
    if sound:
        cmd += ['-i', sound]
    else:
        cmd += ['-f', 'lavfi', '-t', f'{a.duration:.6f}', '-i', 'anullsrc=r=48000:cl=stereo']
    B = 0
    if a.annotated:
        cuts = load_cuts(a.cuts)
        B = round(H / 9)  # 80 px at 720
        seq = build_band_sequence(tmp, W, B, cuts, fps, frames)
        cmd += ['-framerate', str(fps), '-i', seq]
        print(f'band:    {len(cuts)} cuts from {a.cuts} · {W}x{B} under the picture')

    fg = [
        f'[0:v]setpts=N/({fps}*TB),tpad=stop={frames}:stop_mode=add:color=black,trim=end_frame={frames},'
        f'setpts=N/({fps}*TB),format=yuv420p[pic]',
        f'[1:v]setpts=N/({fps}*TB),format=yuv420p[tc]',
        f"[pic][tc]overlay=0:0:enable='between(t,{a.title_start},{a.title_end})':eof_action=pass,"
        f'trim=end_frame={frames}' + (',split=2[clean][c2]' if a.annotated else '[clean]'),
        f'[2:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,'
        f'apad=whole_len={samples},atrim=end_sample={samples},asetpts=N/SR/TB' + (',asplit=2[a1][a2]' if a.annotated else '[a1]'),
    ]
    if a.annotated:
        fg.append(f'[3:v]setpts=N/({fps}*TB),trim=end_frame={frames},format=yuv420p[band]')
        fg.append('[c2][band]vstack=inputs=2[ann]')
    venc = ['-c:v', 'libx264', '-profile:v', 'high', '-preset', a.preset, '-crf', str(a.crf), '-pix_fmt', 'yuv420p',
            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
            '-r', str(fps), '-frames:v', str(frames)]
    aenc = ['-c:a', 'aac', '-b:a', '256k', '-ar', '48000']
    cmd += ['-filter_complex', ';'.join(fg),
            '-map', '[clean]', '-map', '[a1]', *venc, *aenc, '-movflags', '+faststart', a.out]
    if a.annotated:
        os.makedirs(os.path.dirname(os.path.abspath(a.annotated)), exist_ok=True)
        cmd += ['-map', '[ann]', '-map', '[a2]', *venc, *aenc, '-movflags', '+faststart', a.annotated]
    print('encoding ...', flush=True)
    r = subprocess.run(cmd)
    if r.returncode != 0:
        raise SystemExit(f'ffmpeg failed ({r.returncode})')
    if not a.keep_temp:
        shutil.rmtree(tmp, ignore_errors=True)

    ok = True
    for path, want_h in ((a.out, H), (a.annotated, H + B)):
        if not path:
            continue
        vv, aa, fd = probe(path)
        n = int(vv.get('nb_read_packets', 0))
        vd = float(vv.get('duration', 'nan'))
        ad = float(aa.get('duration', 'nan')) if aa else float('nan')
        good = (n == frames and abs(vd - a.duration) < 5e-4 and abs(fd - a.duration) < 5e-4
                and int(vv['height']) == want_h and int(vv['width']) == W and aa is not None)
        ok &= good
        print(f'{"OK  " if good else "FAIL"} {path}\n'
              f'     video {vv["codec_name"]} {vv.get("profile")} {vv["width"]}x{vv["height"]} {vv.get("pix_fmt")} '
              f'{vv.get("color_space")}/{vv.get("color_primaries")}/{vv.get("color_transfer")}/{vv.get("color_range")} '
              f'{fps_of(vv):.3f} fps · {n} frames · {vd:.3f} s\n'
              f'     audio {aa["codec_name"] if aa else "none"} {aa.get("sample_rate") if aa else ""} Hz '
              f'{aa.get("channels") if aa else ""} ch {round(int(aa.get("bit_rate", 0)) / 1000) if aa else 0} kb/s · {ad:.3f} s\n'
              f'     file  {fd:.3f} s · {os.path.getsize(path) / 1048576:.1f} MiB')
    if not ok:
        raise SystemExit('check failed: frames or duration are not exact')


if __name__ == '__main__':
    main()
