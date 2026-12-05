#!/usr/bin/env python3
"""Proof shot: the approved treading room (refs/ENV_fullonica_treading_room.jpg), animated in code, no video model.

10 s at 24 fps, 1920x1080. The camera glides into the room and towards the cascade, as if on a slider with a
steadicam: it pushes in, pans right and trucks right, so the bucket and the near basin slide across the room
behind them, with a slight float, motion blur and a shallow focus on the cascade. The painted water runs: the jet
from the spout and the two sheets over the basin lips pour, speeding up as they fall; it boils white where it lands,
throws up spray and sends rings across each basin. Steam drifts over the basins, smoke rises from the brazier,
sunlight and dust come through the roof opening, and the drying cloth sways and drips.

Region coordinates are plate pixels (2688x1520), measured on the plate (the water row by row).

    python3 film/proof_treading_room.py                  render out/proof_treading_room.mp4 (4 processes)
    python3 film/proof_treading_room.py --stills 0 5 10  write stills at those seconds to out/ instead
"""
import os
import sys
import numpy as np
import cv2
from motion import (OUT_H, OUT_W, Churn, ClothSway, Drips, Dust, Layers, Lens, LightShaft, Pool, Rig, Smoke, Spray,
                    Stream, FPS, encoder, lerp, load_depth, load_plate, smooth, to_bytes)
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLATE = f'{ROOT}/refs/ENV_fullonica_treading_room.jpg'
DEPTH = f'{ROOT}/film/depth/ENV_fullonica_treading_room.png'
OUT = f'{ROOT}/out'
DURATION = 10.0

plate = load_plate(PLATE)
H, W = plate.shape[:2]
depth = load_depth(DEPTH, (W, H))

# ---------------------------------------------------------------- the water, as painted
JET = [(2509, 551), (2503, 560), (2499, 570), (2495, 580), (2490, 590), (2486, 600), (2483, 610), (2481, 620),
       (2479, 630), (2477, 640), (2475, 650), (2471, 660), (2468, 670), (2465, 685), (2462, 700), (2459, 715),
       (2456, 729)]
water = [
    # the basins' surfaces first, then the streams over them, then the white water where they land
    Pool(plate, [(2268, 722), (2594, 719), (2598, 744), (2266, 747)], seed=41, drift=(-5.5, 0), shimmer=0.7,
         rings=[(2455, 733, 0.22, 9, 22, 1.2, 70)]),
    Pool(plate, [(2100, 800), (2662, 797), (2664, 836), (2100, 840)], seed=42, drift=(-5.0, 0), shimmer=0.8,
         rings=[(2374, 822, 0.25, 11, 26, 1.4, 90)]),
    Pool(plate, [(1985, 953), (2688, 948), (2688, 1068), (2500, 1050), (2300, 1034), (2100, 1012), (1985, 998)],
         seed=43, drift=(-3.0, 0.5), shimmer=1.1, rings=[(2206, 958, 0.30, 14, 30, 2.0, 140)]),
    Stream(plate, JET, (10, 11), v0=240, accel=1400, seed=51, gain=1.25),
    Stream(plate, [(2374, 751), (2373, 784), (2372, 817)], (34, 33), v0=110, accel=1400, seed=52),
    Stream(plate, [(2219, 844), (2210, 897), (2202, 952)], (46, 31), v0=110, accel=1400, seed=53),
    Churn(plate, (2454, 734), (22, 7), seed=54, amp=1.8, strength=0.18, rate=1.2),
    Churn(plate, (2372, 822), (48, 9), seed=55, amp=2.2),
    Churn(plate, (2205, 958), (55, 11), seed=56, amp=2.6),
    Spray([(2454, 731, 8), (2372, 818, 30), (2205, 953, 35)], rate=14, seed=57, up=(60, 220)),
]

shaft = LightShaft(plate, [(2050, 60), (2688, 40), (2688, 520), (2380, 1000), (1650, 1000), (1760, 480)],
                   direction=(-0.45, 0.9), colour=(1.0, 0.86, 0.62), strength=0.20, seed=11)
effects = water + [
    Smoke(plate, (1950, 260, 2688, 840), colour=(0.93, 0.91, 0.87), strength=0.16, rise=24, seed=21),  # steam
    Smoke(plate, (560, 430, 830, 830), colour=(0.86, 0.85, 0.83), strength=0.38, rise=30, seed=22,
          column=(690, 805, 16, 70)),  # smoke from the brazier
    *[ClothSway(plate, box, top, amp, period, seed) for box, top, amp, period, seed in [
        ((640, 280, 770, 430), 285, 5, 5.1, 31), ((1010, 220, 1170, 490), 225, 7, 4.6, 32),
        ((1180, 100, 1430, 400), 105, 8, 5.6, 33), ((1370, 140, 1580, 510), 150, 8, 4.9, 34),
        ((1666, 330, 1766, 530), 335, 5, 4.3, 35), ((1774, 220, 1910, 460), 225, 6, 5.3, 36),
        ((2114, 324, 2224, 490), 328, 5, 4.7, 37), ((2410, 280, 2490, 560), 290, 6, 4.4, 38)]],
    shaft,
    Dust(plate, shaft, count=260, seed=61),
    Drips([(1100, 488), (1290, 400), (1350, 396), (1480, 505), (1716, 526), (1850, 462)], every=2.2, fall=150, seed=71),
]

# ---------------------------------------------------------------- the camera
# depth slices: back wall and street | room, cascade, amphorae, cloth | baskets, pool | bucket, basin wall | near basin
layers = Layers(plate, depth, cuts=[0.10, 0.23, 0.30, 0.50], band=90)
rig = Rig(layers, samples=3)
lens = Lens(seed=81)
TAU = 2 * np.pi


def ease(t):
    k = np.clip(t / DURATION, 0, 1)
    return lerp(k, smooth(k), 0.7)  # already moving at the cut in and out, settling a little at each end


def pose(t):
    e = ease(t)
    # steadicam float: slow, uneven drift in position, roll and size, never quite repeating
    fx = 3.0 * np.sin(TAU * 0.19 * t + 0.7) + 1.6 * np.sin(TAU * 0.43 * t + 2.1) + 0.5 * np.sin(TAU * 1.07 * t + 4.0)
    fy = 2.2 * np.sin(TAU * 0.23 * t + 1.9) + 1.2 * np.sin(TAU * 0.51 * t + 0.3) + 0.4 * np.sin(TAU * 1.31 * t + 5.2)
    roll = np.radians(0.16 * np.sin(TAU * 0.17 * t + 0.4) + 0.07 * np.sin(TAU * 0.41 * t + 2.5))
    zoom = 1 + 0.003 * np.sin(TAU * 0.13 * t + 1.2)
    return dict(centre=(lerp(1310, 1812, e) + fx, lerp(780, 790, e) + fy), half_w=lerp(1255, 840, e) * zoom,
                shift=(lerp(40, -90, e), lerp(-6, 10, e)), dolly=lerp(0.0, 0.22, e), roll=roll, pivot=0.15)


def frame(i):
    t = i / FPS
    img = plate.copy()
    for fx in effects:
        fx.apply(img, t)
    e = ease(t)
    out = rig.render(img, pose, t, focus=lerp(0.17, 0.15, e), aperture=lerp(7.0, 12.0, e))
    return lens.apply(out, i)


def frame_bytes(i):
    return to_bytes(frame(i))


def _init():
    cv2.setNumThreads(1)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if '--stills' in sys.argv:
        for s in sys.argv[sys.argv.index('--stills') + 1:]:
            i = int(round(float(s) * FPS))
            f = frame(min(i, int(DURATION * FPS) - 1))
            Image.fromarray((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
                f'{OUT}/proof_treading_room_{float(s):04.1f}s.png')
        sys.exit()
    import multiprocessing as mp
    n = int(DURATION * FPS)
    enc = encoder(f'{OUT}/proof_treading_room.mp4')
    # spawn, not fork: OpenCV's thread pool, already running here, hangs in forked children
    with mp.get_context('spawn').Pool(4, initializer=_init) as pool:
        for i, b in enumerate(pool.imap(frame_bytes, range(n), chunksize=2)):
            enc.stdin.write(b)
            if i % 24 == 0:
                print(f'frame {i}/{n}', flush=True)
    enc.stdin.close()
    enc.wait()
    print('wrote', f'{OUT}/proof_treading_room.mp4')
