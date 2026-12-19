#!/usr/bin/env python3
"""card.py slug -> out/board/<n>_<slug>.jpg : wide still and close-up side by side, titled."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = sys.argv[1]; m = json.load(open(os.path.join(ROOT, 'tools', 'styles.json')))[s]
F = '/usr/share/fonts/opentype/inter/'
w = Image.open(f'{ROOT}/out/{s}/still_wide.png').convert('RGB').resize((1280, 720), Image.LANCZOS)
c = Image.open(f'{ROOT}/out/{s}/still_cu.png').convert('RGB').resize((1280, 720), Image.LANCZOS)
im = Image.new('RGB', (2560 + 24, 720 + 110), (18, 17, 22)); im.paste(w, (0, 110)); im.paste(c, (1304, 110))
d = ImageDraw.Draw(im)
d.text((24, 18), m['title'], font=ImageFont.truetype(F + 'Inter-Bold.otf', 46), fill=(240, 232, 220))
d.text((26, 72), m['line'] + '   ·   left: the wide shot   ·   right: the close-up', font=ImageFont.truetype(F + 'Inter-Regular.otf', 24), fill=(170, 162, 175))
os.makedirs(f'{ROOT}/out/board', exist_ok=True)
out = f'{ROOT}/out/board/card_{s}.jpg'; im.save(out, quality=90); print(out)
