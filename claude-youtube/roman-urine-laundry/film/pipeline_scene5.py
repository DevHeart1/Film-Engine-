#!/usr/bin/env python3
"""Scene 5, its first ten seconds, made with the animation pipeline (Synfig, OpenToonz, Blender with Grease Pencil)
on Obasi Peace's own narration (take WA0071).

  0.00–4.90  The street, a toy theatre. Her painting of the street is cut into paper flats standing at depth
             (anim/theatre.py) and lit in Blender. "You ask the public": three citizens pop up from the stage floor.
             "Fullers set up collection jars across the city": the fuller walks in from behind the right wing
             (his walk is a Synfig skeleton), and jars pop up, each ringed in Grease Pencil ink as it lands.
  4.90–7.00  The latrine. "and gathered from the public latrines": the latrine painting as a backdrop, the fuller
             close, leaning in to the smell (Synfig), his face timed on an OpenToonz xsheet (smile, sniff, grimace,
             shrug), stink lines drawn and vectorized in OpenToonz rising off the seats.
  7.00–10.2  The map. "turning everyday waste into a steady supply chain": a papyrus map on a table; a Grease Pencil
             line draws the route latrine → jars → fullonica and a paper card pops up as the ink reaches each stop,
             the camera craning over it.

  python3 film/pipeline_scene5.py street-stills     # framing stills of the street shot (quick)
  python3 film/pipeline_scene5.py all               # everything, then out/pipeline_scene5.mp4
"""
import json
import os
import subprocess
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path[:0] = [HERE, ROOT]
import paper as P            # noqa: E402
import rig_fuller as RF      # noqa: E402
import faces_fuller as FF    # noqa: E402
from anim import theatre, toonz, sif   # noqa: E402

OUT = f'{ROOT}/out/pipeline'
PY = os.environ.get('ANIM_PYTHON', '/opt/anim/venv/bin/python')
STAGE = f'{ROOT}/anim/blender_stage.py'
FPS = 24
T_FULLER, T_LATRINE, T_CHAIN, T_END = 2.25, 4.90, 7.00, 10.20
C = f'{ROOT}/out/cache/paper'


# ---------------------------------------------------------------- paper cards as PNG (straight alpha)
def save_card(c, path):
    a = c.rgba[..., 3:4]
    rgb = np.where(a > 1e-4, c.rgba[..., :3] / np.maximum(a, 1e-4), 0)
    out = np.dstack([np.clip(rgb, 0, 1), a])
    cv2.imwrite(path, cv2.cvtColor((out * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGBA2BGRA))
    h, w = out.shape[:2]
    return dict(path=path, w=w, h=h, feet=(float(c.pivot[0]), float(c.pivot[1])))


def cards():
    """The public, the jars and the map's stops, cut as paper cards."""
    d = f'{OUT}/cards'
    os.makedirs(d, exist_ok=True)
    out = {}
    for name, seed in (('citizen', 61), ('woman', 62), ('customer', 63)):
        src = P.cutout(f'{ROOT}/refs/CHAR_{name}.jpg', cache=f'{C}/{name}.png')
        out[name] = save_card(P.card(src, 0.5, 14, seed), f'{d}/{name}.png')
    jar = P.cutout(f'{C}/src_jar.jpg', cache=f'{C}/jar.png', scale=1.0)
    for i in range(3):
        out[f'jar{i}'] = save_card(P.card(jar, 0.5, 10, 50 + i), f'{d}/jar{i}.png')
    return out


def stand(cardinfo, at, u, v, d, height_px, f):
    """A card standing with its feet on painting pixel (u, v), `d` metres from the camera, `height_px` painting
    pixels tall (the card's figure, from its feet to its top). Returns loc and size for an anchor-bottom plane."""
    x, y, z = at(u, v, d)
    h_world = height_px * d / f                                  # figure height
    plane_h = h_world * cardinfo['h'] / cardinfo['feet'][1]      # the card below the feet is its margin
    plane_w = plane_h * cardinfo['w'] / cardinfo['h']
    below = (cardinfo['h'] - cardinfo['feet'][1]) / cardinfo['h'] * plane_h
    dx = (cardinfo['feet'][0] / cardinfo['w'] - 0.5) * plane_w     # feet off the card's centre
    return [x - dx, y, z - below], [plane_w, plane_h]


def ring(at, u, v, d, rx, ry, seed, turns=1.12):
    """An ink ring round painting pixel (u, v), as a hand draws one: a little egg-shaped, the ends overlapping."""
    rng = np.random.default_rng(seed)
    n = 40
    th0 = rng.uniform(0, 2 * np.pi)
    pts = []
    for i in range(n + 1):
        th = th0 + 2 * np.pi * turns * i / n
        k = 1 + 0.06 * np.sin(3 * th + seed) + 0.05 * i / n
        pts.append(at(u + rx * k * np.cos(th), v + ry * k * np.sin(th), d))
    return pts


# ---------------------------------------------------------------- shot 1: the street
STREET_LAYERS = [
    # the wings: the near buildings either side, with their pavements down to the kerb
    dict(name='wing_l', dist=5.0, poly=[(-40, -40), (1112, -40), (1112, 418), (962, 432), (958, 1062), (1106, 1078),
                                        (1112, 1112), (900, 1262), (700, 1392), (478, 1560), (-40, 1560)]),
    dict(name='wing_r', dist=5.0, poly=[(1992, -40), (2728, -40), (2728, 1560), (2262, 1560), (2092, 1302),
                                        (2008, 1198), (1958, 1098), (1990, 1040)]),
    # the ground row: the cobbles in front, cut along the line of the stepping stones
    dict(name='ground', dist=6.2, poly=[(930, 1222), (1120, 1212), (1500, 1218), (1800, 1210), (2030, 1214),
                                        (2280, 1560), (440, 1560)]),
    # the middle flats: the fountain house, the house with the balconies across the street
    dict(name='mid_l', dist=7.5, poly=[(940, -40), (1352, -40), (1350, 560), (1322, 602), (1322, 990),
                                       (1302, 1066), (940, 1076)]),
    dict(name='mid_r', dist=7.5, poly=[(1826, -40), (2010, -40), (2010, 1012), (1950, 1002), (1842, 938),
                                       (1826, 880)]),
]


def street_plan(cd, percent=100, samples=12):
    st = theatre.cut(f'{ROOT}/refs/ENV_street_with_jars.jpg', STREET_LAYERS, f'{OUT}/stage/street',
                     backdrop_dist=10.0, frame_frac=0.82)
    at, f, cam = st['at'], st['f'], st['cam']
    planes = list(st['planes'])
    # the public pop up from the stage floor, standing in the street behind the ground row
    for i, (name, u, h) in enumerate((('citizen', 1240, 330), ('woman', 1490, 315), ('customer', 1735, 325))):
        loc, size = stand(cd[name], at, u, 1196, 6.8, h, f)
        planes.append(dict(name=name, image=cd[name]['path'], loc=loc, size=size, anchor='bottom', emit=0.35,
                           pop=dict(t=0.15 + 0.3 * i, dur=0.4, **{'from': -88}), hide_before=0.15 + 0.3 * i))
    # the fuller walks in from behind the right wing (Synfig frames, a two-step cycle of 40 frames)
    walk = f'{OUT}/rig/walk/frames/walk.0000.png'
    wk = dict(w=1000, h=1300, feet=(500, 1260))
    u0, u1, vf, hh = 2350, 2350 - 296 * (T_LATRINE - T_FULLER), 1396, 560
    loc0, size = stand(wk, at, u0, vf, 5.6, hh * 1300 / 1151 * 1260 / 1300, f)
    loc1, _ = stand(wk, at, u1, vf, 5.6, hh * 1300 / 1151 * 1260 / 1300, f)
    planes.append(dict(name='fuller', image=walk, sequence=40, seq_start=T_FULLER, seq_cycle=True, loc=loc0,
                       size=size, anchor='bottom', emit=0.35, hide_before=T_FULLER - 0.05,
                       keys=[dict(t=T_FULLER, loc=loc0), dict(t=T_LATRINE, loc=loc1)], interp='LINEAR'))
    # the jars pop up on the pavements as he passes, each ringed in ink as it lands
    ink = []
    for i, (u, v, h, t) in enumerate(((640, 1385, 250, 3.25), (1060, 1112, 150, 3.7), (2040, 1072, 140, 4.15))):
        loc, size = stand(cd[f'jar{i}'], at, u, v, 4.8, h, f)
        planes.append(dict(name=f'jar{i}', image=cd[f'jar{i}']['path'], loc=loc, size=size, anchor='bottom',
                           emit=0.35, pop=dict(t=t, dur=0.3, **{'from': -88}), hide_before=t))
        ink.append(dict(points=ring(at, u, v - h * 0.5, 4.7, h * 0.62, h * 0.66, 70 + i), t0=t + 0.22, t1=t + 0.55,
                        radius=0.019))
    look0 = at(1344, 800, 10.0)
    look1 = at(1270, 905, 10.0)
    plan = dict(fps=FPS, seconds=T_LATRINE, res=[1920, 1080], percent=percent, engine='CYCLES', samples=samples,
                world=[1.0, 0.93, 0.84, 0.55],
                lights=[dict(type='AREA', loc=[-3.5, -6.5, 6.0], look=[0.5, 3.0, 0.5], energy=2600, size=6,
                             color=[1.0, 0.9, 0.78])],
                camera=dict(lens=35, keys=[dict(t=0, loc=list(cam), look=look0),
                                           dict(t=T_FULLER, loc=[cam[0] - 0.05, cam[1] + 0.25, cam[2]], look=look0),
                                           dict(t=T_LATRINE, loc=[cam[0] - 0.35, cam[1] + 0.55, cam[2] - 0.05],
                                                look=look1)]),
                planes=planes,
                ink=[dict(name='rings', color=[0.20, 0.10, 0.06], jitter=0.003, on=2, seed=9, strokes=ink)])
    return plan


# ---------------------------------------------------------------- shot 2: the latrine
L_SEC = T_CHAIN - T_LATRINE
FACES = [(0.00, 'smile'), (0.08, 'blink'), (0.17, 'smile'), (0.33, 'sniff'), (0.92, 'grimace'), (1.55, 'shrug')]
SNIFF_BEATS = (0.30, 0.90, 1.50)                 # lean in, recoil, shrug it off (s into the shot)


def face_xsheet():
    """OpenToonz times his face: the five drawings exposed on an xsheet as the narration needs them, rendered by
    tcomposer to one head picture per frame, which the Synfig rig wears on its head bone (an image list)."""
    d = f'{OUT}/toonz/face'
    os.makedirs(d, exist_ok=True)
    faces = FF.build()                                       # out/cache/rig/fuller_faces/face.0001..5.png
    cells = toonz.exposure([(t, FF.NAMES.index(n) + 1) for t, n in FACES], FPS, L_SEC + 1.0 / FPS)
    toonz.xsheet(dict(scene=f'{d}/face.tnz', columns=[dict(name='face', path=faces[0].replace('.0001.', '..'),
                                                           cells=cells)]), camera=(328, 408))
    toonz.render(f'{d}/face.tnz', f'{d}/frames/head.png')
    n = len(cells)
    with open(f'{d}/frames/head.lst', 'w') as fh:
        fh.write(f'FPS {FPS}\n' + ''.join(f'head.{i + 1:04d}.png\n' for i in range(n)))
    return f'{d}/frames/head.lst', cells


def stink_drawings(d, n=6, size=(360, 520), seed=80):
    """Stink lines drawn as a hand draws them, black on white, at the camera's DPI: three wavering strands with a
    curl at the top, each drawing a sixth of a wave further up, so that exposed on twos they climb and boil."""
    from PIL import Image
    os.makedirs(d, exist_ok=True)
    W, H = size
    for k in range(n):
        img = np.ones((H, W, 3), np.float32)
        for j, x0 in enumerate((95, 182, 268)):
            top = 120 + 40 * (j % 2)
            ys = np.linspace(H - 40, top, 28)
            up = (H - 40 - ys) / (H - 40 - top)
            ph = 2 * np.pi * k / n + 1.7 * j
            xs = x0 + (10 + 20 * up) * np.sin(2 * np.pi * up * 1.6 - ph)
            curl = [(xs[-1] + 16 * np.sin(a) * (1 if j != 1 else -1), ys[-1] - 14 + 14 * np.cos(a))
                    for a in np.linspace(0, 1.4 * np.pi, 9)]
            pts = list(zip(xs, ys)) + curl[1:]
            FF.stroke(img, pts, 13.0, seed + 10 * k + j, colour=np.zeros(3, np.float32), alpha=1.0)
        Image.fromarray((img * 255).astype(np.uint8)).save(f'{d}/stink.{k + 1:04d}.png', dpi=(120, 120))
    return f'{d}/stink..png'


def stink_xsheet():
    """The stink lines: drawn, vectorized by OpenToonz into Toonz vector strokes, exposed on twos, rendered."""
    d = f'{OUT}/toonz/stink'
    raw = stink_drawings(f'{d}/drawings')
    cells = [1 + (r // 2) % 6 for r in range(int(round(L_SEC * FPS)))]
    toonz.xsheet(dict(scene=f'{d}/stink.tnz', columns=[dict(
        name='stink', path=raw, cells=cells, pli=f'{d}/stink.pli',
        vectorize=dict(threshold=8, accuracy=9, despeckling=2, maxThickness=40, thicknessCalibration=100))]),
        camera=(360, 520))
    toonz.render(f'{d}/stink.tnz', f'{d}/frames/raw.png')
    # tint the ink a sickly green-brown, keeping its alpha
    col = np.array([0.32, 0.42, 0.12], np.float32)
    # (and a few frames past the end, so that the strands started out of step still have pictures to show)
    for i in range(len(cells) + 8):
        im = cv2.imread(f'{d}/frames/raw.{i % 12 + 1:04d}.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
        a = im[..., 3:4]
        out = np.dstack([np.broadcast_to(col[::-1], im[..., :3].shape), a])
        cv2.imwrite(f'{d}/frames/stink.{i:04d}.png', (out * 255 + 0.5).astype(np.uint8))
    return f'{d}/frames/stink.0000.png', len(cells)


def sniff(head_lst):
    """The fuller close, leaning in to the smell and recoiling (Synfig skeleton), wearing the OpenToonz face."""
    out = f'{OUT}/rig/sniff'
    os.makedirs(out, exist_ok=True)
    r = RF.rig(L_SEC, scale=1.0, size=(1300, 1500), feet_at=(650, 2300), head_file=head_lst, rel=out)
    RF.act_sniff(r, L_SEC, beats=SNIFF_BEATS)
    sif.render(r.save(f'{out}/sniff.sif', name='fuller_sniff'), f'{out}/frames/sniff.png')
    return f'{out}/frames/sniff.0000.png'


LATRINE_LAYERS = [
    dict(name='bench', dist=4.2, poly=[(-40, 830), (560, 768), (1004, 768), (1004, 922), (880, 962), (560, 1112),
                                       (200, 1342), (-40, 1462)]),
    dict(name='jars', dist=4.8, poly=[(1812, 572), (2302, 572), (2402, -40), (2728, -40), (2728, 1560),
                                      (2500, 1560), (2420, 1332), (1838, 1192)]),
]


def latrine_plan(sniff_png, stink_png, n_stink, percent=100, samples=12):
    st = theatre.cut(f'{ROOT}/refs/ENV_public_latrine.jpg', LATRINE_LAYERS, f'{OUT}/stage/latrine',
                     backdrop_dist=8.0, frame_frac=0.82, seed=400)
    at, f, cam = st['at'], st['f'], st['cam']
    planes = list(st['planes'])
    # the stink rising off three seats, the nearest largest, each strand out of step with the others
    for i, (u, v, h, off) in enumerate(((262, 935, 500, 0), (470, 872, 400, 2), (648, 838, 330, 4))):
        x, y, z = at(u, v, 4.15 - 0.01 * i)
        hw = h * (4.15 - 0.01 * i) / f
        planes.append(dict(name=f'stink{i}', image=stink_png, sequence=n_stink, seq_first=off, seq_cycle=True,
                           loc=[x, y, z - 0.03 * hw], size=[hw * 360 / 520, hw], anchor='bottom', emit=1.0,
                           shadow=False))
    # the fuller, close, on the right: the Synfig canvas is 1300 x 1500, 0.9 painting px a canvas px
    d, s = 3.0, 0.82
    x, y, z = at(1790, 250 + 1500 * s / 2, d)
    planes.append(dict(name='fuller', image=sniff_png, sequence=int(round(L_SEC * FPS)) + 1, seq_start=0.0,
                       loc=[x, y, z], size=[1300 * s * d / f, None], anchor='center', emit=0.4))
    look = at(1250, 760, 8.0)
    plan = dict(fps=FPS, seconds=L_SEC, res=[1920, 1080], percent=percent, engine='CYCLES', samples=samples,
                world=[1.0, 0.94, 0.86, 0.55],
                lights=[dict(type='AREA', loc=[-3.0, -5.5, 5.0], look=[0.0, 2.0, 0.8], energy=2200, size=5,
                             color=[1.0, 0.9, 0.78])],
                camera=dict(lens=35, keys=[dict(t=0, loc=list(cam), look=look),
                                           dict(t=L_SEC, loc=[cam[0] + 0.08, cam[1] + 0.32, cam[2]], look=look)]),
                planes=planes)
    return plan


# ---------------------------------------------------------------- shot 3: the map
M_SEC = T_END - T_CHAIN
MAP_W, MAP_H, MAP_M = 2400, 1600, 3.6          # the map picture (px) and its width on the table (m)
SEPIA = np.array([0.36, 0.22, 0.12], np.float32)
ROUTE = [(470, 1020), (560, 930), (700, 900), (820, 820), (960, 760), (1100, 700), (1190, 650),     # latrine → jars
         (1300, 690), (1420, 780), (1540, 830), (1650, 900), (1760, 930), (1880, 985)]             # → fullonica
STOPS = [('latrine', 0, 0.10), ('jars', 6, 1.05), ('fullonica', 12, 2.20)]                         # card, route index, pop


def map_picture(path):
    """Rome on papyrus, drawn by hand in sepia: the walls, the Tiber, the streets, and her name."""
    rng = np.random.default_rng(91)
    c = P.panel(MAP_W - 80, MAP_H - 80, P.PAPYRUS, 210, border=14, papyrus=True)
    a = c.rgba[..., 3]
    img = np.where(a[..., None] > 1e-4, c.rgba[..., :3] / np.maximum(a[..., None], 1e-4), P.PAPYRUS)
    img = cv2.resize(img, (MAP_W, MAP_H), interpolation=cv2.INTER_AREA)
    alpha = cv2.resize(a, (MAP_W, MAP_H), interpolation=cv2.INTER_AREA)
    # the Tiber: a wash of grey-blue between two inked banks
    ys = np.linspace(-40, MAP_H + 40, 40)
    xs = 300 + 90 * np.sin(ys / 260) + 40 * np.sin(ys / 97)
    river = np.zeros((MAP_H, MAP_W), np.uint8)
    poly = np.concatenate([np.stack([xs - 38, ys], 1), np.stack([xs[::-1] + 38, ys[::-1]], 1)])
    cv2.fillPoly(river, [poly.astype(np.int32)], 1)
    wash = cv2.GaussianBlur(river.astype(np.float32), (0, 0), 6)[..., None]
    img = img * (1 - 0.35 * wash) + np.array([0.45, 0.55, 0.60], np.float32) * 0.35 * wash
    for side in (-38, 38):
        FF.stroke(img, list(zip(xs + side, ys)), 3.0, 92 + side, colour=SEPIA, alpha=0.8, taper=False)
    # the walls: an uneven ring with towers
    th = np.linspace(0, 2 * np.pi, 60)
    rx, ry = 860 + 40 * np.sin(3 * th), 560 + 30 * np.cos(4 * th)
    wall = list(zip(1230 + rx * np.cos(th), 830 + ry * np.sin(th)))
    FF.stroke(img, wall, 6.0, 93, colour=SEPIA, alpha=0.75, taper=False)
    for k in range(0, 60, 5):
        x, y = wall[k]
        FF.stroke(img, [(x - 9, y - 9), (x + 9, y - 9), (x + 9, y + 9), (x - 9, y + 9), (x - 9, y - 9)], 3.0,
                  94 + k, colour=SEPIA, alpha=0.7, taper=False)
    # the streets, and blocks of houses hatched between them
    for k in range(9):
        y0 = 380 + 100 * k + rng.uniform(-20, 20)
        FF.stroke(img, [(520, y0), (1200, y0 + rng.uniform(-40, 40)), (1950, y0 + rng.uniform(-30, 30))], 4.0,
                  100 + k, colour=SEPIA, alpha=0.5, taper=False)
    for k in range(10):
        x0 = 560 + 140 * k + rng.uniform(-25, 25)
        FF.stroke(img, [(x0, 330), (x0 + rng.uniform(-40, 40), 830), (x0 + rng.uniform(-30, 30), 1330)], 4.0,
                  120 + k, colour=SEPIA, alpha=0.5, taper=False)
    for k in range(260):
        x, y = rng.uniform(600, 1900), rng.uniform(380, 1300)
        if (x - 1230) ** 2 / 820 ** 2 + (y - 830) ** 2 / 520 ** 2 > 1:
            continue
        for j in range(5):
            FF.stroke(img, [(x + 9 * j, y), (x + 9 * j + 18, y - 20)], 2.6, 300 + 5 * k + j, colour=SEPIA,
                      alpha=0.4, taper=False)
    lab = P.text_rgba([(1060, 120, 'R O M A', P.font(P.FONT_CAPS, 96), P.POMPEII_RED * 0.9, 18)], MAP_W, MAP_H, None)
    img = img * (1 - lab[..., 3:]) + lab[..., :3] * lab[..., 3:]
    out = np.dstack([np.clip(img, 0, 1), alpha])
    cv2.imwrite(path, cv2.cvtColor((out * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGBA2BGRA))
    return path


def vignette(name, painting, box, seed):
    """A little picture card of a place, cut from her painting, with a paper border."""
    im = cv2.cvtColor(cv2.imread(f'{ROOT}/refs/{painting}.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    x0, y0, x1, y1 = box
    rgba = np.dstack([im[y0:y1, x0:x1], np.ones((y1 - y0, x1 - x0), np.float32)])
    return save_card(P.card(rgba, 420 / (x1 - x0), 16, seed), f'{OUT}/cards/{name}.png')


def map_xy(mx, my):
    k = MAP_M / MAP_W
    return [(mx - MAP_W / 2) * k, (MAP_H / 2 - my) * k, 0.0]


def map_plan(cd, percent=100, samples=12):
    os.makedirs(f'{OUT}/cards', exist_ok=True)
    mpath = map_picture(f'{OUT}/cards/map.png')
    cd = dict(cd)
    cd['latrine'] = vignette('latrine', 'ENV_public_latrine', (300, 500, 2200, 1500), 81)
    cd['fullonica'] = vignette('fullonica', 'ENV_fullonica_street_front', (500, 300, 2300, 1350), 82)
    planes = [dict(name='table', image=mpath, loc=[0, 0, 0], size=[MAP_M, None], anchor='center', rot=[-90, 0, 0],
                   emit=0.35, shadow=False)]
    k = MAP_M / MAP_W
    for name, idx, t in STOPS:
        c = cd[name] if name != 'jars' else cd['jar1']
        h = (0.42 if name != 'jars' else 0.30)
        x, y, z = map_xy(*ROUTE[idx])
        w = h * c['w'] / c['h']
        planes.append(dict(name=f'stop_{name}', image=c['path'], loc=[x, y + 0.02, 0.0], size=[w, h],
                           anchor='bottom', emit=0.3, pop=dict(t=t, dur=0.35, **{'from': -88}), hide_before=t))
    # the route, inked as it is travelled: the first leg, then the second
    pts = [map_xy(*p) for p in ROUTE]
    dense = []
    for a, b in zip(pts[:-1], pts[1:]):
        for u in np.linspace(0, 1, 6, endpoint=False):
            dense.append([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.004])
    dense.append([pts[-1][0], pts[-1][1], 0.004])
    half = 6 * 6
    strokes = [dict(points=dense[:half + 1], t0=0.25, t1=1.05, radius=0.011),
               dict(points=dense[half:], t0=1.15, t1=2.20, radius=0.011)]
    # a carrier walks the second leg with a full jar, towards the fullonica (the walk, mirrored, as a game piece)
    keys = []
    for i in range(0, 26):
        t = 1.15 + (2.20 - 1.15) * i / 25
        j = min(int(round(i / 25 * (len(dense) - 1 - half))) + half, len(dense) - 1)
        keys.append(dict(t=t, loc=[dense[j][0], dense[j][1] - 0.05, 0.0]))
    hw = 0.30 * 1300 / 1151
    planes.append(dict(name='carrier', image=f'{OUT}/rig/walk/frames/walk.0000.png', sequence=40, seq_start=1.15,
                       seq_cycle=True, loc=keys[0]['loc'], size=[hw * 1000 / 1300, hw], anchor='bottom', emit=0.3,
                       rot=[0, 0, 0], hide_before=1.15, hide_after=2.30, interp='LINEAR',
                       keys=[dict(k, scale=[-1, 1, 1]) for k in keys]))
    plan = dict(fps=FPS, seconds=M_SEC, res=[1920, 1080], percent=percent, engine='CYCLES', samples=samples,
                world=[0.16, 0.09, 0.05, 0.5],
                lights=[dict(type='AREA', loc=[-2.0, -2.5, 4.0], look=[0.2, 0.3, 0.0], energy=520, size=3,
                             color=[1.0, 0.88, 0.72])],
                camera=dict(lens=35, fstop=5.6,
                            keys=[dict(t=0, loc=[-0.55, -2.9, 2.75], look=[-0.35, 0.05, 0.0], focus=3.9),
                                  dict(t=1.2, loc=[-0.15, -2.6, 2.35], look=[0.0, 0.15, 0.0], focus=3.4),
                                  dict(t=M_SEC, loc=[0.35, -2.3, 2.0], look=[0.3, 0.12, 0.0], focus=3.0)]),
                planes=planes,
                ink=[dict(name='route', color=[0.55, 0.10, 0.07], jitter=0.0015, on=2, seed=12, strokes=strokes)])
    return plan


# ---------------------------------------------------------------- running things
def write(plan, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as fh:
        json.dump(plan, fh, indent=1)
    return path


def blender(plan_path, out_dir, frames=None, stills=None, log=None):
    cmd = [PY, STAGE, plan_path, out_dir]
    if frames:
        cmd += ['--frames', str(frames[0]), str(frames[1])]
    if stills:
        cmd += ['--still'] + [str(s) for s in stills]
    if log:
        os.makedirs(os.path.dirname(log), exist_ok=True)
    with open(log or os.devnull, "w") as fh:
        subprocess.run(cmd, check=True, stdout=fh, stderr=subprocess.STDOUT)


def walk():
    """The fuller's walk on his Synfig skeleton: two steps in 20 frames, rendered once as a 40-frame loop."""
    out = f'{OUT}/rig/walk'
    if os.path.exists(f'{out}/frames/walk.0040.png'):
        return out
    os.makedirs(out, exist_ok=True)
    r = RF.rig(40 / FPS, rel=out)
    RF.act_walk(r, 40 / FPS, period=20 / FPS)
    from anim import sif
    sif.render(r.save(f'{out}/walk.sif', name='fuller_walk'), f'{out}/frames/walk.png')
    return out


SHOTS = [('street', T_LATRINE), ('latrine', L_SEC), ('map', M_SEC)]


def plans(samples=12):
    walk()
    cd = cards()
    lst, _ = face_xsheet()
    sn = sniff(lst)
    sk, n = stink_xsheet()
    return {'street': write(street_plan(cd, samples=samples), f'{OUT}/plans/street.json'),
            'latrine': write(latrine_plan(sn, sk, n, samples=samples), f'{OUT}/plans/latrine.json'),
            'map': write(map_plan(cd, samples=samples), f'{OUT}/plans/map.json')}


def render_all(ps):
    for name, _ in SHOTS:
        blender(ps[name], f'{OUT}/frames/{name}', log=f'{OUT}/frames/{name}.log')


# ---------------------------------------------------------------- sound and the cut
SR = 48000
TAKE = f'{ROOT}/out/cache/scene5_take_WA0071.mp3'     # her file, AUD-20261205-WA0071


def sfx():
    """Paper and ink: cards snapping up, a quill on papyrus, footsteps on stone, a breath of air at the cuts,
    a low bubbling under the latrine."""
    from scipy.signal import butter, sosfilt
    rng = np.random.default_rng(5)
    out = np.zeros(int(T_END * SR) + SR, np.float32)

    def add(t, x, g):
        i = int(t * SR)
        out[i:i + len(x)] += g * x[:max(0, len(out) - i)]

    def env(n, a, d):
        e = np.exp(-np.arange(n) / (d * SR))
        e[:int(a * SR)] *= np.linspace(0, 1, int(a * SR))
        return e

    def band(x, lo, hi):
        return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x).astype(np.float32)

    def pop(f=1.0):
        n = int(0.09 * SR)
        t = np.arange(n) / SR
        return band(rng.standard_normal(n), 900 * f, 5200) * env(n, 0.002, 0.018) + \
            0.6 * np.sin(2 * np.pi * 150 * f * t) * env(n, 0.001, 0.03)

    def quill(d):
        n = int(d * SR)
        x = band(rng.standard_normal(n), 2500, 9000)
        am = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * np.cumsum(rng.uniform(5, 11, n)) / SR))
        return x * am * np.minimum(1, np.minimum(np.arange(n) / 400, (n - np.arange(n)) / 1200))

    def whoosh(d=0.4, lo=300, hi=3000):
        n = int(d * SR)
        return band(rng.standard_normal(n), lo, hi) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2

    def step():
        n = int(0.06 * SR)
        return band(rng.standard_normal(n), 400, 3000) * env(n, 0.002, 0.012)

    for t in (0.15, 0.45, 0.75, 3.25, 3.70, 4.15, T_CHAIN + 0.10, T_CHAIN + 1.05, T_CHAIN + 2.20):
        add(t + 0.06, pop(rng.uniform(0.85, 1.2)), 0.22)
    for t in (3.25, 3.70, 4.15):
        add(t + 0.22, quill(0.33), 0.05)
    for k in np.arange(T_FULLER + 0.1, T_LATRINE, 20 / FPS / 2):
        add(k, step(), 0.05)
    for t in (T_LATRINE, T_CHAIN):
        add(t - 0.22, whoosh(0.45), 0.16)
    add(T_CHAIN + 0.25, quill(0.80), 0.06)
    add(T_CHAIN + 1.15, quill(1.05), 0.06)
    n = int(L_SEC * SR)                                       # the latrine: water bubbling in the channel
    b = band(rng.standard_normal(n), 120, 700) * (0.6 + 0.4 * np.sin(2 * np.pi * np.arange(n) / SR * 3.1)) ** 3
    add(T_LATRINE, b * np.minimum(1, np.minimum(np.arange(n) / 2400, (n - np.arange(n)) / 4800)), 0.10)
    return out[:int(T_END * SR)]


def mix(path):
    import soundfile as sf
    import pyloudnorm as pyln
    wav = f'{OUT}/take_48k.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', TAKE, '-ac', '1', '-ar', str(SR), wav], check=True)
    v, _ = sf.read(wav, dtype='float32')
    voice = np.zeros(int(T_END * SR), np.float32)
    voice[:min(len(v), len(voice))] = v[:len(voice)]
    fade = int(0.25 * SR)                                     # her next sentence starts at 10.15: fade under it
    voice[-fade:] *= np.linspace(1, 0, fade)
    meter = pyln.Meter(SR)
    voice *= 10 ** ((-16.0 - meter.integrated_loudness(voice)) / 20)
    m = voice + sfx()
    m *= 10 ** ((-14.0 - meter.integrated_loudness(np.stack([m, m], 1))) / 20)
    lim = 10 ** (-1.5 / 20)
    m = np.where(np.abs(m) > 0.7 * lim, np.sign(m) * (0.7 * lim + 0.3 * lim * np.tanh((np.abs(m) - 0.7 * lim) /
                                                                                       (0.3 * lim))), m)
    sf.write(path, np.stack([m, m], 1), SR, subtype='PCM_24')
    return meter.integrated_loudness(np.stack([m, m], 1)), 20 * np.log10(np.abs(m).max())


def assemble(out=f'{ROOT}/out/pipeline_scene5.mp4'):
    """The three shots cut together, a fade at the end, her narration with the effects under it."""
    seq = f'{OUT}/cut'
    os.makedirs(seq, exist_ok=True)
    k = 0
    for name, sec in SHOTS:
        n = int(round(sec * FPS))
        for i in range(1, n + 1):
            src = f'{OUT}/frames/{name}/f_{i:04d}.png'
            dst = f'{seq}/{k:04d}.png'
            if os.path.lexists(dst):
                os.remove(dst)
            os.symlink(src, dst)
            k += 1
    lufs, peak = mix(f'{OUT}/mix.wav')
    fade0 = k / FPS - 0.35
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', f'{seq}/%04d.png',
                    '-i', f'{OUT}/mix.wav', '-vf', f'fade=t=out:st={fade0:.3f}:d=0.35,format=yuv420p',
                    '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-c:a', 'aac', '-b:a', '256k',
                    '-shortest', '-movflags', '+faststart', out], check=True)
    print(f'{out}: {k} frames, mix {lufs:.1f} LUFS, peak {peak:.1f} dBFS')
    return out


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd == 'street-stills':
        walk()
        cd = cards()
        p = write(street_plan(cd, percent=50, samples=8), f'{OUT}/plans/street_preview.json')
        blender(p, f'{OUT}/stills/street', stills=[float(x) for x in sys.argv[2:]] or [0.0, 1.2, 3.0, 4.6],
                log=f'{OUT}/stills/street.log')
    elif cmd == 'plans':
        print(plans())
    elif cmd == 'render':
        render_all({n: f'{OUT}/plans/{n}.json' for n, _ in SHOTS})
    elif cmd == 'assemble':
        assemble()
    elif cmd == 'all':
        render_all(plans())
        assemble()
    elif cmd == 'map-stills':
        walk()
        cd = cards()
        p = write(map_plan(cd, percent=50, samples=8), f'{OUT}/plans/map_preview.json')
        blender(p, f'{OUT}/stills/map', stills=[float(x) for x in sys.argv[2:]] or [0.0, 0.8, 1.6, 3.1],
                log=f'{OUT}/stills/map.log')
    elif cmd == 'latrine-stills':
        lst, _ = face_xsheet()
        sn = sniff(lst)
        sk, n = stink_xsheet()
        p = write(latrine_plan(sn, sk, n, percent=50, samples=8), f'{OUT}/plans/latrine_preview.json')
        blender(p, f'{OUT}/stills/latrine', stills=[float(x) for x in sys.argv[2:]] or [0.1, 0.6, 1.2, 1.9],
                log=f'{OUT}/stills/latrine.log')
