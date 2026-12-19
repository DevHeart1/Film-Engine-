#!/usr/bin/env python3
"""Style board: every style's wide still and close-up, labelled, on one sheet.

    python3 make_board.py out/board/BOARD_styles.jpg slug1 slug2 ...   (order = board order)

Reads out/<slug>/still_wide.png and still_cu.png, and the title from styles.json.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = json.load(open(os.path.join(ROOT, 'tools', 'styles.json')))
F = '/usr/share/fonts/opentype/inter/'
title_f = ImageFont.truetype(F + 'Inter-SemiBold.otf', 34)
sub_f = ImageFont.truetype(F + 'Inter-Regular.otf', 21)
head_f = ImageFont.truetype(F + 'Inter-Bold.otf', 54)
num_f = ImageFont.truetype(F + 'Inter-Bold.otf', 34)

out, slugs = sys.argv[1], sys.argv[2:]
CW, CH = 800, 450          # wide still cell
UW = 360                   # close-up cell width (cropped centre of the cu still)
PAD, CAP = 28, 96
COLS = 2
card_w, card_h = CW + UW + 12, CH + CAP
rows = (len(slugs) + COLS - 1) // COLS
W = PAD + COLS * (card_w + PAD)
H = 150 + rows * (card_h + PAD) + PAD
board = Image.new('RGB', (W, H), (18, 17, 22))
d = ImageDraw.Draw(board)
d.text((PAD, 40), 'First Lights — the same moment in each style', font=head_f, fill=(240, 232, 220))
d.text((PAD + 4, 108), 'Left: the wide shot at its key moment. Right: the close-up at t = 2.95 s. All made in code on this machine.', font=sub_f, fill=(170, 162, 175))
for i, s in enumerate(slugs):
    r, c = divmod(i, COLS)
    x, y = PAD + c * (card_w + PAD), 150 + r * (card_h + PAD)
    m = META.get(s, {'title': s, 'line': ''})
    try:
        wide = Image.open(os.path.join(ROOT, 'out', s, 'still_wide.png')).convert('RGB').resize((CW, CH), Image.LANCZOS)
        cu = Image.open(os.path.join(ROOT, 'out', s, 'still_cu.png')).convert('RGB')
        k = CH / cu.height; cu = cu.resize((round(cu.width * k), CH), Image.LANCZOS)
        cx = cu.width // 2 - UW // 2 - int(cu.width * 0.06)  # her face sits a little left of centre
        cu = cu.crop((max(0, cx), 0, max(0, cx) + UW, CH))
    except FileNotFoundError:
        wide = Image.new('RGB', (CW, CH), (40, 38, 46)); cu = Image.new('RGB', (UW, CH), (40, 38, 46))
    board.paste(wide, (x, y)); board.paste(cu, (x + CW + 12, y))
    d.text((x, y + CH + 14), f'{i + 1}', font=num_f, fill=(244, 166, 106))
    d.text((x + 46, y + CH + 14), m['title'], font=title_f, fill=(240, 232, 220))
    d.text((x + 46, y + CH + 58), m['line'], font=sub_f, fill=(170, 162, 175))
board.save(out, quality=90)
print(out, board.size)
