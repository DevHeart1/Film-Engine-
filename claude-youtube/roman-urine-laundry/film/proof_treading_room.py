#!/usr/bin/env python3
"""Proof shot: the approved treading room (refs/ENV_fullonica_treading_room.jpg), animated in code, no video model.

8 s at 24 fps, 1920x1080. A slow push towards the basins, drifting right so the near basin and floor slide against the
far wall; sunlight shafts and dust from the roof opening; water pouring from the spout and over the basin edges; the
water shimmering; steam over the basins; smoke from the brazier under the wicker frame; the drying cloth swaying on
its lines and dripping. Region coordinates are plate pixels (2688x1520).

    python3 film/proof_treading_room.py                 render out/proof_treading_room.mp4
    python3 film/proof_treading_room.py --stills 0 4 8  write stills at those seconds to out/ instead
"""
import os
import sys
import numpy as np
from motion import (Camera, ClothSway, Drips, Dust, LightShaft, Smoke, WaterFall, WaterSurface, FPS, encoder,
                    lerp, load_depth, load_plate, smooth, to_bytes)
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLATE = f'{ROOT}/refs/ENV_fullonica_treading_room.jpg'
DEPTH = f'{ROOT}/film/depth/ENV_fullonica_treading_room.png'
OUT = f'{ROOT}/out'
DURATION = 8.0

plate = load_plate(PLATE)
H, W = plate.shape[:2]
depth = load_depth(DEPTH, (W, H))

shaft = LightShaft(plate, [(2050, 60), (2688, 40), (2688, 520), (2380, 1000), (1650, 1000), (1760, 480)],
                   direction=(-0.45, 0.9), colour=(1.0, 0.86, 0.62), strength=0.20, seed=11)
effects = [
    Smoke(plate, (1950, 260, 2688, 840), colour=(0.93, 0.91, 0.87), strength=0.16, rise=22, seed=21),  # steam over the basins
    Smoke(plate, (560, 430, 830, 830), colour=(0.86, 0.85, 0.83), strength=0.38, rise=30, seed=22,
          column=(690, 805, 16, 70)),  # smoke from the brazier
    *[ClothSway(plate, box, top, amp, period, seed) for box, top, amp, period, seed in [
        ((640, 280, 770, 430), 285, 5, 5.1, 31), ((1010, 220, 1170, 490), 225, 7, 4.6, 32),
        ((1180, 100, 1430, 400), 105, 8, 5.6, 33), ((1370, 140, 1580, 510), 150, 8, 4.9, 34),
        ((1666, 330, 1766, 530), 335, 5, 4.3, 35), ((1774, 220, 1910, 460), 225, 6, 5.3, 36),
        ((2114, 324, 2224, 490), 328, 5, 4.7, 37), ((2410, 280, 2490, 560), 290, 6, 4.4, 38)]],
    WaterSurface(plate, [(2140, 722), (2620, 718), (2620, 762), (2140, 766)], amp=1.5, seed=41),
    WaterSurface(plate, [(2030, 808), (2640, 806), (2640, 842), (2030, 846)], amp=1.5, seed=42),
    WaterSurface(plate, [(1975, 940), (2680, 935), (2680, 1060), (1975, 1050)], amp=2.2, seed=43),
    WaterFall(plate, [(2530, 555), (2515, 585), (2495, 640), (2478, 690), (2466, 728)], width=16, speed=260, seed=51),
    WaterFall(plate, [(2368, 748), (2366, 780), (2364, 812)], width=34, speed=200, seed=52),
    WaterFall(plate, [(2215, 838), (2212, 890), (2208, 948)], width=56, speed=220, seed=53),
    shaft,
    Dust(plate, shaft, count=260, seed=61),
    Drips([(1100, 488), (1290, 400), (1350, 396), (1480, 505), (1716, 526), (1850, 462)], every=2.2, fall=150, seed=71),
]
camera = Camera(depth, focus=0.33)


def frame(t):
    img = plate.copy()
    for e in effects:
        e.apply(img, t)
    k = t / DURATION
    e = lerp(k, smooth(k), 0.5)  # moving from the first frame to the last, easing a little at each end
    return camera.render(img,
                         centre=(lerp(1344, 1470, e), lerp(760, 730, e)),
                         half_w=lerp(1300, 1150, e),
                         shift=(lerp(30, -30, e), 0.0),
                         dolly=lerp(0.0, 0.10, e))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if '--stills' in sys.argv:
        for s in sys.argv[sys.argv.index('--stills') + 1:]:
            f = frame(float(s))
            Image.fromarray((np.clip(f, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/proof_treading_room_{float(s):04.1f}s.jpg', quality=90)
        sys.exit()
    enc = encoder(f'{OUT}/proof_treading_room.mp4')
    n = int(DURATION * FPS)
    for i in range(n):
        enc.stdin.write(to_bytes(frame(i / FPS)))
        if i % 24 == 0:
            print(f'frame {i}/{n}', flush=True)
    enc.stdin.close()
    enc.wait()
    print('wrote', f'{OUT}/proof_treading_room.mp4')
