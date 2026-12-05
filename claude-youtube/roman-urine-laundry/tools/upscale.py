#!/usr/bin/env python3
"""Upscale a still 4x with Real-ESRGAN x4plus (BSD-3-Clause), on the CPU through ncnn, in overlapping tiles.

No video model and no credits: the network runs here. Its weights are the ncnn files from Real-ESRGAN's release
(realesrgan-ncnn-vulkan-20220424-ubuntu.zip, models/realesrgan-x4plus.param and .bin), unpacked into /opt/esrgan/models;
only the weights are used, through the ncnn Python package (pip install ncnn). About 3.5 s per 128 px tile on 4 cores.

    python3 tools/upscale.py refs/ENV_fullonica_360.png out/cache/ENV_fullonica_360_x4.png
"""
import os
import sys
import time
import numpy as np
import ncnn
from PIL import Image

MODEL = '/opt/esrgan/models/realesrgan-x4plus'
T, O = 128, 12  # tile and overlap, input pixels


def upscale(src, dst):
    net = ncnn.Net()
    net.opt.use_vulkan_compute = False
    net.opt.num_threads = os.cpu_count()
    net.load_param(MODEL + '.param')
    net.load_model(MODEL + '.bin')
    img = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255.0
    H, W, _ = img.shape
    out = np.zeros((H * 4, W * 4, 3), np.float32)
    wsum = np.zeros((H * 4, W * 4, 1), np.float32)
    tiles = [(y, x) for y in range(0, H, T) for x in range(0, W, T)]
    t0 = time.time()
    for k, (y, x) in enumerate(tiles):
        y0, x0, y1, x1 = max(y - O, 0), max(x - O, 0), min(y + T + O, H), min(x + T + O, W)
        ex = net.create_extractor()
        ex.input('data', ncnn.Mat(np.ascontiguousarray(img[y0:y1, x0:x1].transpose(2, 0, 1))))
        _, o = ex.extract('output')
        o = np.array(o).transpose(1, 2, 0)
        # each tile is trusted least at its edges: weight it up from them over the overlap
        h, w = o.shape[:2]
        wy = np.minimum(np.minimum(np.arange(h), np.arange(h)[::-1]) + 1, 4 * O).astype(np.float32)
        wx = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1]) + 1, 4 * O).astype(np.float32)
        wgt = (wy[:, None] * wx[None, :])[..., None]
        out[y0 * 4:y1 * 4, x0 * 4:x1 * 4] += o * wgt
        wsum[y0 * 4:y1 * 4, x0 * 4:x1 * 4] += wgt
        if k % 20 == 0:
            print(f'{k + 1}/{len(tiles)} tiles, {time.time() - t0:.0f} s', flush=True)
    out = np.clip(out / np.maximum(wsum, 1e-6), 0, 1)
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(dst)
    print(f'wrote {dst} ({W * 4}x{H * 4}) in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    upscale(sys.argv[1], sys.argv[2])
