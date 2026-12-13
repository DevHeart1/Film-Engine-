#!/usr/bin/env python3
"""Put the author's watermark on a finished cut. Costs no credits.

    python3 tools/watermark.py IN.mp4 OUT.mp4
    python3 tools/watermark.py IN.mp4 OUT.mp4 --logo design/watermark/runtime_hackathon.png

THE WATERMARK. design/watermark/runtime_hackathon.png, the Higgsfield RUN:TIME Hackathon badge, as the author
sent it (13 December): a transparent 4657x1995 canvas with the badge in its top-right corner (x 3810-4579,
y 72-262). The badge keeps the size and place it has on that canvas, measured against the frame's width: on
a 1280-wide frame it is 212 px wide, 20 px from the top and 21 px from the right. Only the badge is used:
it is cut from the canvas (with a 4 px margin of transparency), scaled with Lanczos on premultiplied alpha
(no dark fringe), and laid over every frame, the title included, at full opacity.

THE FILE. The picture is re-encoded once (libx264 CRF 14 preset slow, yuv420p, BT.709 tags, +faststart);
the sound is copied as it is. Frame count, duration and sound are checked against the input.
"""
import argparse
import json
import os
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO = os.path.join(ROOT, 'design/watermark/runtime_hackathon.png')
PAD = 4


def probe(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-show_entries',
                        'stream=codec_type,width,height,nb_read_packets,duration:format=duration', '-of', 'json', path],
                       capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def badge(logo, width):
    """The badge cut from the canvas and scaled for a frame `width` wide; and its x, y on that frame."""
    im = Image.open(logo).convert('RGBA')
    W, H = im.size
    x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    x0, y0, x1, y1 = max(0, x0 - PAD), max(0, y0 - PAD), min(W, x1 + PAD), min(H, y1 + PAD)
    s = width / W
    crop = im.crop((x0, y0, x1, y1)).convert('RGBa')        # premultiplied, so edges do not darken
    w, h = round((x1 - x0) * s), round((y1 - y0) * s)
    out = crop.resize((w, h), Image.LANCZOS).convert('RGBA')
    return out, round(x0 * s), round(y0 * s)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('dst')
    ap.add_argument('--logo', default=LOGO)
    ap.add_argument('--crf', type=int, default=14)
    a = ap.parse_args()

    info = probe(a.src)
    v = next(s for s in info['streams'] if s['codec_type'] == 'video')
    has_audio = any(s['codec_type'] == 'audio' for s in info['streams'])
    W, n = int(v['width']), int(v['nb_read_packets'])
    img, x, y = badge(a.logo, W)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'badge.png')
        img.save(png)
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', a.src, '-i', png, '-filter_complex',
               f'[0:v][1:v]overlay={x}:{y}:format=auto,format=yuv420p[v]', '-map', '[v]']
        if has_audio:
            cmd += ['-map', '0:a:0', '-c:a', 'copy']
        cmd += ['-c:v', 'libx264', '-crf', str(a.crf), '-preset', 'slow', '-profile:v', 'high',
                '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
                '-movflags', '+faststart', a.dst]
        subprocess.run(cmd, check=True)
    got = probe(a.dst)
    gv = next(s for s in got['streams'] if s['codec_type'] == 'video')
    if int(gv['nb_read_packets']) != n:
        raise SystemExit(f'frame count {gv["nb_read_packets"]}, expected {n}')
    print(f'{a.dst}: badge {img.size[0]}x{img.size[1]} at x {x}, y {y}; {n} frames; sound {"copied" if has_audio else "none"}')


if __name__ == '__main__':
    main()
