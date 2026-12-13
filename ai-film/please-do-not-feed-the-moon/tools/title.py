#!/usr/bin/env python3
"""Please Do Not Feed the Moon: the title card (shot 22) as a video.

    python3 tools/title.py                                   # out/edit/title.mp4 and out/edit/title.png
    python3 tools/title.py --out out/edit/title.mp4 --seconds 3 --check-previs

Shot 22 (design/SHOTS.md, 85-88 s): black, white title, silence. The look is the approved previs's, drawn
by the same code with the same numbers (tools/previs/assemble.py, make_title_card):

  - "PLEASE DO NOT FEED THE MOON" in white Liberation Serif Regular, capitals about 4 % of the frame
    height (29 px font at 720), letter-spaced 0.3 em, centred, the capitals centred on the frame's middle;
  - under it "Film by Obasi Peace" (design/DECISIONS.md, "Credit"; the previs had "a film by Obasi Peace"),
    0.56 of the title's size, grey 165 (so --check-previs now fails on the byline, by design);
  - drawn 4x larger and reduced with Lanczos, so the letters sit at sub-pixel positions and stay smooth;
  - on black, cut in hard and held to the end, no fades (the previs has none; --fade-in/--fade-out exist
    if the author asks for them).

The font is the system's Liberation Serif (Debian/Ubuntu package fonts-liberation, SIL Open Font
License 1.1), the file the previs uses: /usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf.
Its SHA-256 is printed, so a render elsewhere can be checked against this one.

Output: 1280x720 (or --w/--h), 24 fps, exactly round(seconds * fps) frames, H.264 High yuv420p BT.709
(tv range), CRF 8 tuned for a still image, with a silent stereo AAC track (48 kHz) so the file stands on
its own; edit/assemble.py uses its picture and treats it as silence. Deterministic: same font, same Pillow
and the same ffmpeg give the same frames. Also writes the card as a PNG (--png) for review at full size.

--check-previs draws the card with the previs's own function too and fails unless the two are identical
pixel for pixel. After encoding, the frames are counted with ffprobe and one decoded frame is compared
with the PNG (largest error on the luma plane, in 8-bit steps; at CRF 8 about 3, on glyph edges).
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.normpath(os.path.join(HERE, '..'))
SERIF = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
TITLE = 'PLEASE DO NOT FEED THE MOON'
BYLINE = 'Film by Obasi Peace'   # the author, 13 December: "the title is Film by Obasi Peace"
SIZE_FRAC = 0.04      # title font size, fraction of frame height (previs --title-size)
TRACKING_EM = 0.3     # extra letter spacing, em (previs --tracking)
BYLINE_SCALE = 0.56   # byline size relative to the title's
BYLINE_GREY = 165     # byline grey, 0-255
BYLINE_GAP = 2.7      # byline baseline below the title's, in title cap heights
SUPERSAMPLE = 4


def run(args):
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f'command failed ({r.returncode}): {" ".join(args)}\n{r.stderr.strip()}')
    return r.stdout


def draw_card(W, H, title=TITLE, byline=BYLINE, font_path=SERIF):
    """The card as an 8-bit grey image (0 black, 255 white). Same steps as the previs's make_title_card."""
    ss = SUPERSAMPLE
    px = max(8, round(SIZE_FRAC * H)) * ss
    font = ImageFont.truetype(font_path, px)
    track = TRACKING_EM * px
    adv = [font.getlength(c) for c in title]
    width = sum(adv) + track * (len(title) - 1)
    if width > 0.8 * W * ss:
        print(f'WARNING: title is {width / ss / W:.0%} of the frame width', file=sys.stderr)
    cap = font.getbbox('H')
    cap_h = cap[3] - cap[1]
    img = Image.new('L', (W * ss, H * ss), 0)
    d = ImageDraw.Draw(img)
    x = (W * ss - width) / 2
    baseline = H * ss / 2 + cap_h / 2  # the capitals centred on the frame's centre
    for c, a in zip(title, adv):
        d.text((x, baseline), c, font=font, fill=255, anchor='ls')
        x += a + track
    if byline:
        bf = ImageFont.truetype(font_path, round(px * BYLINE_SCALE))
        bw = bf.getlength(byline)
        d.text(((W * ss - bw) / 2, baseline + cap_h * BYLINE_GAP), byline, font=bf, fill=BYLINE_GREY, anchor='ls')
    img = img.resize((W, H), Image.LANCZOS)
    return img, width / ss, cap_h / ss


def check_previs(card, W, H, tmp_png):
    """Draw with the previs's own function and compare pixel for pixel."""
    sys.path.insert(0, os.path.join(HERE, 'previs'))
    dont_write = sys.dont_write_bytecode
    sys.dont_write_bytecode = True  # leave tools/previs/ as it is
    try:
        import assemble as previs_assemble  # tools/previs/assemble.py
    finally:
        sys.path.pop(0)
        sys.dont_write_bytecode = dont_write
    if (previs_assemble.TITLE, previs_assemble.BYLINE, previs_assemble.SERIF) != (TITLE, BYLINE, SERIF):
        raise SystemExit('previs title, byline or font differ from this script\'s')
    previs_assemble.make_title_card(tmp_png, W, H, SIZE_FRAC, TRACKING_EM)
    ref = np.asarray(Image.open(tmp_png).convert('L'), dtype=np.int16)
    os.remove(tmp_png)
    diff = int(np.abs(ref - np.asarray(card, dtype=np.int16)).max())
    if diff:
        raise SystemExit(f'the card differs from the previs\'s by up to {diff} levels')
    print('previs:  identical to tools/previs/assemble.py make_title_card, pixel for pixel')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out', default=os.path.join(PROD, 'out/edit/title.mp4'))
    ap.add_argument('--png', default=None, help='also write the card here (default: next to --out, .png)')
    ap.add_argument('--seconds', type=float, default=3.0, help='length (SHOTS.md 22: 85-88 s)')
    ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--w', type=int, default=1280)
    ap.add_argument('--h', type=int, default=720)
    ap.add_argument('--fade-in', type=float, default=0.0, help='seconds from black; the previs has none')
    ap.add_argument('--fade-out', type=float, default=0.0, help='seconds to black; the previs has none')
    ap.add_argument('--crf', type=int, default=8)
    ap.add_argument('--check-previs', action='store_true', help='fail unless identical to the previs\'s card')
    a = ap.parse_args()

    if not os.path.exists(SERIF):
        raise SystemExit(f'font not found: {SERIF} (Debian/Ubuntu: apt install fonts-liberation)')
    with open(SERIF, 'rb') as fh:
        font_sha = hashlib.sha256(fh.read()).hexdigest()
    frames = round(a.seconds * a.fps)
    out = os.path.abspath(a.out)
    png = os.path.abspath(a.png or os.path.splitext(out)[0] + '.png')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    os.makedirs(os.path.dirname(png), exist_ok=True)

    card, tw, cap = draw_card(a.w, a.h)
    Image.merge('RGB', (card, card, card)).save(png)
    print(f'card:    "{TITLE}" / "{BYLINE}" · {a.w}x{a.h} · title {tw:.0f} px wide ({tw / a.w:.0%}) · '
          f'capitals {cap:.0f} px · {png}')
    print(f'font:    {SERIF} · sha256 {font_sha}')
    if a.check_previs:
        check_previs(card, a.w, a.h, png + '.previs.png')

    vf = [f'setpts=N/({a.fps}*TB)', 'scale=out_color_matrix=bt709:out_range=tv', 'format=yuv420p']
    if a.fade_in > 0:
        vf.append(f'fade=t=in:st=0:d={a.fade_in}')
    if a.fade_out > 0:
        vf.append(f'fade=t=out:st={frames / a.fps - a.fade_out:.6f}:d={a.fade_out}')
    vf.append(f'trim=end_frame={frames}')
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
         '-loop', '1', '-framerate', str(a.fps), '-i', png,
         '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
         '-filter_complex', f'[0:v]{",".join(vf)}[v];[1:a]atrim=end_sample={round(frames / a.fps * 48000)}[a]',
         '-map', '[v]', '-map', '[a]',
         '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-tune', 'stillimage', '-crf', str(a.crf),
         '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
         '-color_range', 'tv', '-r', str(a.fps), '-frames:v', str(frames),
         '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', out])

    # checks: frame count and length, and one decoded frame against the card
    j = json.loads(run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries',
                        'stream=width,height,r_frame_rate,nb_read_packets,duration', '-of', 'json', out]))
    v = j['streams'][0]
    n, dur = int(v['nb_read_packets']), float(v['duration'])
    mid = frames // 2
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', out, '-vf', f'select=eq(n\\,{mid})', '-frames:v', '1',
                          '-pix_fmt', 'yuv420p', '-f', 'rawvideo', '-'], capture_output=True).stdout
    dec = np.frombuffer(raw, np.uint8)[:a.w * a.h].reshape(a.h, a.w).astype(np.int16)  # the Y plane, tv range
    want = np.asarray(card, dtype=np.float64)
    want = np.round(16 + want * 219 / 255)  # full-range grey to tv-range luma
    err = int(np.abs(dec - want).max())
    ok = n == frames and abs(dur - frames / a.fps) < 5e-4 and (v['width'], v['height']) == (a.w, a.h)
    print(f'{"OK  " if ok else "FAIL"} {out}: {v["width"]}x{v["height"]} · {v["r_frame_rate"]} fps · {n} frames · '
          f'{dur:.3f} s · frame {mid} differs from the card by at most {err} luma steps')
    if not ok:
        raise SystemExit('check failed')


if __name__ == '__main__':
    main()
