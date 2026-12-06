#!/usr/bin/env python3
"""The fuller's expressions: drawings of his head for OpenToonz to time on an xsheet.

Each drawing is his painted head with the face changed by hand-made means, not generation: the painting is pushed
about with soft warps (brows down and in, cheeks up, mouth corners down) and eyelids and creases are painted and
inked over it, the ink drawn as a hand would draw it (tapered, a little unsteady). Every drawing keeps the head's
silhouette, so the paper card round it is the same in all of them.

  1 smile    the casting picture
  2 blink    eyes shut, relaxed
  3 sniff    eyes narrowed, nose wrinkled, brows drawn in: he has caught the smell
  4 grimace  eyes screwed shut, brows knotted, mouth pulled down: it is the latrine
  5 shrug    brows up, the smile back: business as usual

  python3 film/faces_fuller.py      → out/cache/rig/fuller_faces/face.0001.png … face.0005.png (+ a contact sheet)
"""
import os
import sys
import numpy as np
import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path[:0] = [HERE, ROOT]
import paper as P            # noqa: E402
import rig_fuller as RF      # noqa: E402

OUT = f'{ROOT}/out/cache/rig/fuller_faces'
NAMES = ['smile', 'blink', 'sniff', 'grimace', 'shrug']
EYES = [((790, 153), 22, 6.5), ((870, 151), 20, 6.0)]     # centre, half-width, half-height (source px)
BROWS = [((787, 133), 28), ((877, 129), 28)]
MOUTH = {'l': (802, 229), 'r': (872, 226), 'c': (838, 228)}
INK = np.array([0.20, 0.11, 0.07], np.float32)


def warp(img, moves):
    """Push the picture about: each move (cx, cy, dx, dy, sigma) carries what is near (cx, cy) by (dx, dy),
    fading with a Gaussian of width sigma. Backward mapped, which is exact enough for moves of a few pixels."""
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    mx, my = xx.copy(), yy.copy()
    for cx, cy, dx, dy, s in moves:
        g = np.exp(-((xx - cx - dx) ** 2 + (yy - cy - dy) ** 2) / (2 * s * s))
        mx -= dx * g
        my -= dy * g
    return cv2.remap(img, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def stroke(img, pts, width, seed, colour=INK, alpha=0.85, taper=True):
    """An ink line through pts, drawn as a hand draws: a spline through the points, a slight tremor, thickest in
    the middle, at 4x and brought down for a soft edge."""
    rng = np.random.default_rng(seed)
    pts = np.asarray(pts, np.float32)
    t = np.linspace(0, 1, len(pts))
    tt = np.linspace(0, 1, 60)
    xs = np.interp(tt, t, pts[:, 0])
    ys = np.interp(tt, t, pts[:, 1])
    k = np.ones(9) / 9
    xs = np.convolve(np.pad(xs, 4, mode='edge'), k, 'valid')
    ys = np.convolve(np.pad(ys, 4, mode='edge'), k, 'valid')
    xs += np.cumsum(rng.normal(0, 0.06, len(xs)))
    ys += np.cumsum(rng.normal(0, 0.06, len(ys)))
    S = 4
    h, w = img.shape[:2]
    x0, y0 = int(max(xs.min() - 12, 0)), int(max(ys.min() - 12, 0))
    x1, y1 = int(min(xs.max() + 12, w)), int(min(ys.max() + 12, h))
    m = np.zeros(((y1 - y0) * S, (x1 - x0) * S), np.uint8)
    for i in range(len(xs) - 1):
        f = np.sin(np.pi * (i + 0.5) / (len(xs) - 1)) if taper else 1.0
        r = max(1, int(round(width * S * (0.35 + 0.65 * f) / 2)))
        p = (int((xs[i] - x0) * S), int((ys[i] - y0) * S))
        q = (int((xs[i + 1] - x0) * S), int((ys[i + 1] - y0) * S))
        cv2.line(m, p, q, 255, 2 * r, cv2.LINE_AA)
    a = cv2.resize(m, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 * alpha
    reg = img[y0:y1, x0:x1]
    reg[:] = reg * (1 - a[..., None]) + colour * a[..., None]
    return img


def lid(img, eye, close, seed, lash=True, curve=1.0):
    """Close an eye by `close` (0 open, 1 shut): the almond above the lid's new edge is filled from the skin round
    it (inpainting, so the skin's own colour and light carry over), shaded a little toward the lashes, and the
    edge inked as a lash line, with the lid's fold drawn faintly above a shut eye."""
    (cx, cy), hw, hh = eye
    W, H = hw + 3, hh + 2.5
    u = np.linspace(-1, 1, 41)
    shape = np.power(np.clip(1 - u ** 2, 0, 1), 0.75)
    upper = cy - H * shape
    lower = cy + H * shape
    edge = upper + close * (lower - upper) + curve * 1.8 * close * (1 - u ** 2)
    xs = cx + W * u
    poly = np.concatenate([np.stack([xs, upper - 1.5], 1), np.stack([xs[::-1], edge[::-1] + 1.0], 1)])
    x0, y0 = int(cx - W - 14), int(cy - H - 14)
    x1, y1 = int(cx + W + 14), int(cy + H + 14)
    reg = img[y0:y1, x0:x1]
    m = np.zeros(reg.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round((poly - [x0, y0]) * 4).astype(np.int32)], 255, cv2.LINE_AA, shift=2)
    m8 = (m > 60).astype(np.uint8) * 255
    u8 = np.clip(reg * 255, 0, 255).astype(np.uint8)
    filled = cv2.inpaint(u8, cv2.dilate(m8, np.ones((3, 3), np.uint8)), 6, cv2.INPAINT_TELEA).astype(np.float32) / 255
    yy = np.arange(reg.shape[0], dtype=np.float32)[:, None] + y0
    shade = 1 - 0.12 * np.clip((yy - (cy - H)) / (2 * H), 0, 1)
    filled = filled * shade[..., None]
    a = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 0.8)[..., None]
    reg[:] = reg * (1 - a) + filled * a
    if lash:
        stroke(img, np.stack([xs[2:-2], edge[2:-2]], 1), 2.4, seed)
        if close > 0.9:
            stroke(img, np.stack([xs[6:-6], upper[6:-6] - 2.5], 1), 1.3, seed + 7, alpha=0.35)
    return img


def crease(img, pts, seed, width=1.6, alpha=0.55):
    return stroke(img, pts, width, seed, colour=INK * 1.4, alpha=alpha)


def faces(src_rgb):
    """The five drawings, each the whole source picture (only the face differs)."""
    base = src_rgb.copy()
    out = {'smile': base.copy()}

    b = base.copy()
    for i, e in enumerate(EYES):
        lid(b, e, 1.0, 10 + i)
    out['blink'] = b

    s = warp(base, [(787, 133, 2, 5, 10), (877, 129, -2, 5, 10),          # brows down and in
                    (790, 162, 0, -3, 9), (870, 160, 0, -3, 9),            # cheeks up
                    (840, 198, 0, -2, 8)])                                 # nostrils lift
    for i, e in enumerate(EYES):
        lid(s, e, 0.45, 20 + i, curve=0.4)
    for j, (x, y) in enumerate([(833, 150), (840, 146), (847, 150)]):     # wrinkles across the bridge
        crease(s, [(x - 6, y), (x, y - 2), (x + 6, y)], 30 + j)
    crease(s, [(828, 120), (832, 128), (831, 137)], 34, alpha=0.45)          # the frown line
    crease(s, [(850, 120), (846, 128), (847, 137)], 35, alpha=0.45)
    out['sniff'] = s

    g = warp(base, [(787, 133, 4, 8, 11), (877, 129, -4, 8, 11),
                    (790, 162, 0, -5, 10), (870, 160, 0, -5, 10),
                    (802, 229, -4, 11, 8), (872, 226, 4, 11, 8),            # mouth corners down
                    (838, 223, 0, -4, 8), (838, 236, 0, -3, 7),             # upper lip up, lower lip pushed up
                    (840, 196, 0, -3, 9)])                                 # nose wrinkled up
    for i, e in enumerate(EYES):
        lid(g, e, 1.0, 40 + i, curve=-0.6)
    for j, (x, y) in enumerate([(831, 149), (839, 144), (847, 149)]):
        crease(g, [(x - 7, y), (x, y - 3), (x + 7, y)], 50 + j, alpha=0.6)
    crease(g, [(826, 116), (831, 127), (830, 138)], 54, alpha=0.55)
    crease(g, [(852, 116), (847, 127), (848, 138)], 55, alpha=0.55)
    for j, (x, y, sgn) in enumerate([(763, 152, -1), (897, 150, 1)]):     # crow's feet, screwed tight
        for k, dy in enumerate((-6, 0, 6)):
            crease(g, [(x, y + dy * 0.5), (x + sgn * 9, y + dy)], 60 + 3 * j + k, width=1.4, alpha=0.5)
    crease(g, [(798, 236), (803, 232), (810, 231)], 66, alpha=0.5)          # the pulled corners
    crease(g, [(876, 233), (871, 230), (864, 229)], 67, alpha=0.5)
    out['grimace'] = g

    r = warp(base, [(787, 133, 0, -5, 11), (877, 129, 0, -5, 11),          # brows up
                    (802, 229, -1, -2, 6), (872, 226, 1, -2, 6)])           # the smile a touch wider
    out['shrug'] = r
    return out


def build(out=OUT):
    os.makedirs(out, exist_ok=True)
    src = P.cutout(f'{ROOT}/refs/CHAR_fuller.jpg', cache=f'{ROOT}/out/cache/paper/fuller.png')
    drawn = faces(np.ascontiguousarray(src[..., :3]))
    tmp = f'{out}/_parts'
    paths = []
    for i, n in enumerate(NAMES, 1):
        RF.build_parts(tmp, head_rgb=drawn[n], only=['head'])
        p = f'{out}/face.{i:04d}.png'
        os.replace(f'{tmp}/head.png', p)
        paths.append(p)
    sheet = [cv2.imread(p, cv2.IMREAD_UNCHANGED) for p in paths]
    sheet = [((s[..., :3].astype(np.float32) * (s[..., 3:] / 255.0)) + 90 * (1 - s[..., 3:] / 255.0)).astype(np.uint8)
             for s in sheet]
    crop = [s[60:300, 40:300] for s in sheet]
    cv2.imwrite(f'{out}/faces_sheet.jpg', cv2.resize(np.hstack(crop), None, fx=1.5, fy=1.5))
    return paths


if __name__ == '__main__':
    print(build())
