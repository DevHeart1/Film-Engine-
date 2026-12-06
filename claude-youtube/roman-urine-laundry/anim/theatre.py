"""Cut a painting into the flats of a toy theatre, for the Blender stage.

A painting becomes a set of paper flats standing at different depths: the wings nearest, then the middle flats,
a ground row, and the backdrop at the back. Each flat is the painting cut along a hand-drawn polygon with scissors
(faceted edges, a darker rim where the cut paper shows its edge) and printed on paper (grain). The backdrop is the
whole painting with everything the nearer flats cover painted in from round it, so that when the camera moves and
the flats slide past each other, what opens up behind them is painted, not empty.

The flats are sized and placed so that from the reference camera they line up into the painting exactly; any other
camera position shows the parallax of a real model stage. Pure pans and tilts from the reference position keep the
alignment (they have no parallax), so the camera may look anywhere from there.

    from anim import theatre
    stage = theatre.cut('refs/ENV_street.jpg', [
        {'name': 'wing_l', 'dist': 5.0, 'poly': [(0, 0), (985, 0), (985, 1060), (480, 1520), (0, 1520)]},
        ...], 'out/cache/stage/street', backdrop_dist=10.0)
    plan['planes'] += stage['planes']
    stage['at'](u, v, dist)  ->  the world point (x, y, z) at painting pixel (u, v), `dist` metres from the camera

Coordinates: the camera sits at `cam` (default (0, -6, 1.5)) looking along +y; a painting pixel (u, v) at distance
d lies at x = (u - cx) * d / f, z = cam_z - (v - cy) * d / f, where f is the focal length in painting pixels.
"""
from __future__ import annotations

import json
import os

import cv2
import numpy as np

SENSOR = 36.0          # Blender's default sensor width (mm), fitted horizontally for a landscape frame


def _grain(h, w, seed, strength=0.035):
    rng = np.random.default_rng(seed)
    n = rng.standard_normal((h // 2 + 1, w // 2 + 1)).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), 1.2)
    n = cv2.resize(n, (w, h), interpolation=cv2.INTER_LINEAR)
    return 1 + strength * n / (n.std() + 1e-6)


def _scissor(mask, seed, facet=6.0, jitter=2.5):
    """A mask cut with scissors: its outline simplified to straight facets, each corner nudged by a hand."""
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    rng = np.random.default_rng(seed)
    S = 4
    acc = np.zeros((mask.shape[0] * S, mask.shape[1] * S), np.uint8)
    for c in cs:
        p = cv2.approxPolyDP(c, facet, True).astype(np.float32)
        p += rng.uniform(-jitter, jitter, p.shape).astype(np.float32)
        cv2.fillPoly(acc, [np.round(p * S).astype(np.int32)], 255, lineType=cv2.LINE_8)
    return cv2.resize(acc, (mask.shape[1], mask.shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def _poly_mask(shape, polys):
    """Polygons in painting pixels (they may run past the edges) to a mask."""
    m = np.zeros(shape, np.uint8)
    if polys and isinstance(polys[0][0], (int, float)):
        polys = [polys]
    for p in polys:
        cv2.fillPoly(m, [np.round(np.asarray(p, np.float32) * 4).astype(np.int32)], 1, cv2.LINE_8, shift=2)
    return m


def _fill_behind(img, mask, scale=0.25, radius=6):
    """Paint in the masked part of img from round it: inpainting at a quarter size, softened, brought back up."""
    h, w = mask.shape
    sw, sh = int(w * scale), int(h * scale)
    small = cv2.resize(img, (sw, sh), interpolation=cv2.INTER_AREA)
    ms = (cv2.resize(mask.astype(np.float32), (sw, sh), interpolation=cv2.INTER_AREA) > 0.01).astype(np.uint8) * 255
    u8 = np.clip(small * 255, 0, 255).astype(np.uint8)
    filled = cv2.inpaint(u8, ms, radius, cv2.INPAINT_TELEA).astype(np.float32) / 255
    filled = cv2.GaussianBlur(filled, (0, 0), 2.5)
    big = cv2.resize(filled, (w, h), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 3)[..., None]
    return img * (1 - a) + big * a


def _mirror_fill(img, own, region):
    """Fill `region` with `own`'s picture mirrored across the edge between them: each pixel takes the colour of the
    point as far inside the edge as it is outside, so texture and light carry on instead of blurring."""
    dist, lab = cv2.distanceTransformWithLabels((1 - own).astype(np.uint8), cv2.DIST_L2, 5,
                                                labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(own == 0)          # labels number the zero pixels of the source in raster order
    zy, zx = np.nonzero((1 - own) == 0)
    ry, rx = np.nonzero(region)
    k = lab[ry, rx] - 1
    py, px = zy[k], zx[k]
    qy = np.clip(2 * py - ry, 0, own.shape[0] - 1)
    qx = np.clip(2 * px - rx, 0, own.shape[1] - 1)
    inside = own[qy, qx] > 0
    out = img.copy()
    out[ry, rx] = np.where(inside[:, None], img[qy, qx], img[py, px])
    return out


def _save_rgba(path, rgb, a):
    out = np.dstack([np.clip(rgb, 0, 1), np.clip(a, 0, 1)])
    cv2.imwrite(path, cv2.cvtColor((out * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGBA2BGRA))


def cut(painting, layers, out_dir, backdrop_dist=10.0, frame_frac=0.82, cam=(0.0, -6.0, 1.5), centre=None,
        emit=0.55, seed=300, rim=0.28, mirror=False, reach=140):
    """Cut `painting` into flats. layers: [{'name', 'dist', 'poly' (or a list of polys), 'emit'?, 'shadow'?}],
    nearest or farthest first, any order. frame_frac: the share of the painting's width the reference camera
    sees with a 35 mm lens; reach: how far (painting pixels) each flat goes on behind the flats in front of it.
    Returns {'planes': [...plane specs...], 'f': focal px, 'at': fn, 'cam': cam,
    'lens': 35}; also writes stage.json beside the PNGs."""
    os.makedirs(out_dir, exist_ok=True)
    im = cv2.cvtColor(cv2.imread(painting), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    if mirror:
        im = np.ascontiguousarray(im[:, ::-1])
    H, W = im.shape[:2]
    cx, cy = centre or (W / 2, H / 2)
    lens = 35.0
    f = frame_frac * W * lens / SENSOR
    cam = tuple(cam)

    def at(u, v, d):
        return [cam[0] + (u - cx) * d / f, cam[1] + d, cam[2] - (v - cy) * d / f]

    def place(name, path, d, **kw):
        # a plane d metres in front of the camera, the painting's size at that distance, centred like the painting
        x, y, z = at(W / 2, H / 2, d)
        return dict(name=name, image=os.path.abspath(path), loc=[x, y, z], size=[W * d / f, H * d / f],
                    anchor='center', **kw)

    planes, union = [], np.zeros((H, W), np.uint8)
    order = sorted(layers, key=lambda L: L['dist'])
    masks = [_poly_mask((H, W), L['poly']) for L in order]
    seen = {}
    for i, (L, m) in enumerate(zip(order, masks)):
        # flats at the same depth go one behind the other by a hair: coplanar cut-outs hide each other in a renderer
        d = L['dist'] + 0.004 * seen.get(L['dist'], 0)
        seen[L['dist']] = seen.get(L['dist'], 0) + 1
        nearer = np.zeros((H, W), np.uint8)
        for L2, m2 in zip(order, masks):
            if L2['dist'] < L['dist']:
                nearer |= m2
        a = _scissor(m, seed + i)
        inner = cv2.erode((a > 0.5).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=3).astype(np.float32)
        rgb = im.copy()
        # the flat goes on behind the flats in front of it: that strip, which the camera's movement can show,
        # is painted in from round it, so that it does not repeat what the nearer flat shows
        ext = cv2.dilate(m, np.ones((2 * reach + 1, 2 * reach + 1), np.uint8)) & nearer & (1 - m)
        if ext.any():
            rgb = _mirror_fill(im, m, ext)
            a = np.maximum(a, cv2.GaussianBlur(ext.astype(np.float32), (0, 0), 1.0) * (nearer > 0))
        union |= m
        rgb = rgb * _grain(H, W, seed + 50 + i)[..., None]
        rgb = rgb * (1 - rim * np.clip(a - cv2.GaussianBlur(inner, (0, 0), 1.0), 0, 1) * (1 - nearer))[..., None]
        p = f'{out_dir}/{L["name"]}.png'
        _save_rgba(p, rgb, a)
        planes.append(place(L['name'], p, d, emit=L.get('emit', emit), shadow=L.get('shadow', True)))
    back = _fill_behind(im, cv2.dilate(union, np.ones((9, 9), np.uint8)))
    back = back * _grain(H, W, seed + 99)[..., None]
    p = f'{out_dir}/backdrop.png'
    _save_rgba(p, back, np.ones((H, W), np.float32))
    planes.append(place('backdrop', p, backdrop_dist, emit=emit, shadow=False))
    info = dict(painting=os.path.abspath(painting), size=[W, H], f=f, cam=list(cam), lens=lens, centre=[cx, cy],
                planes=planes)
    with open(f'{out_dir}/stage.json', 'w') as fh:
        json.dump(info, fh, indent=1)
    info['at'] = at
    return info
