#!/usr/bin/env python3
"""The cover: the generated key art with the title, the byline and the watermark laid on in code.

    python3 tools/cover.py out/cover/cover_art_t1.png              # -> out/cover/PDNFTM_cover.png and .jpg

The art (prompts/COVER_and_post.md, Nano Banana 3, 16:9) carries no text. On it, at 1920x1080:
  - the title, PLEASE DO NOT FEED THE MOON, in the film's title-card serif (Liberation Serif, as
    tools/title.py), spaced capitals (0.3 em), centred, near the bottom over the dark sea, with a soft
    dark band under it (a vertical gradient, no box) so it reads on any sea;
  - the byline "a film by Obasi Peace" under it, smaller, in the same serif;
  - the RUN:TIME Hackathon badge top right, as tools/watermark.py places it on the film.
Out: a PNG and a JPG (quality 92, under 5 MB, for X).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from watermark import badge, LOGO  # noqa: E402

SERIF = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
TITLE = 'PLEASE DO NOT FEED THE MOON'
BYLINE = 'a film by Obasi Peace'
W, H = 1920, 1080


def spaced(draw, text, font, cx, y, track, fill):
    adv = [font.getlength(c) for c in text]
    total = sum(adv) + track * (len(text) - 1)
    x = cx - total / 2
    for c, a in zip(text, adv):
        draw.text((x, y), c, font=font, fill=fill, anchor='ls')
        x += a + track


def main():
    src = sys.argv[1]
    art = Image.open(src).convert('RGB')
    s = max(W / art.width, H / art.height)
    art = art.resize((round(art.width * s), round(art.height * s)), Image.LANCZOS)
    l, t = (art.width - W) // 2, (art.height - H) // 2
    im = art.crop((l, t, l + W, t + H))

    a = np.asarray(im).astype(np.float32)                   # darken the bottom for the title
    y = np.linspace(0, 1, H)[:, None, None]
    shade = np.clip((y - 0.70) / 0.30, 0, 1) ** 1.5 * 0.70
    im = Image.fromarray((a * (1 - shade)).clip(0, 255).astype(np.uint8))

    d = ImageDraw.Draw(im)
    tf = ImageFont.truetype(SERIF, 62)
    bf = ImageFont.truetype(SERIF, 30)
    spaced(d, TITLE, tf, W / 2, 978, 0.3 * 62, (236, 236, 232))
    spaced(d, BYLINE, bf, W / 2, 1030, 0.08 * 30, (190, 190, 186))

    b, bx, by = badge(LOGO, W)
    im = im.convert('RGBA')
    im.alpha_composite(b, (bx, by))
    im = im.convert('RGB')
    out = os.path.join(ROOT, 'out/cover/PDNFTM_cover')
    im.save(out + '.png')
    im.save(out + '.jpg', quality=92)
    print(out + '.png', out + '.jpg', os.path.getsize(out + '.jpg') // 1024, 'KiB')


if __name__ == '__main__':
    main()
