#!/usr/bin/env python3
"""flicker.py video [x0 y0 x1 y1]: mean abs change between consecutive frames inside a region that should be still
(default: the brick wall bottom-right) and over the whole frame. Static regions should read ~0-1; >3 means visible shimmer."""
import sys, subprocess, numpy as np
v = sys.argv[1]; box = list(map(int, sys.argv[2:6])) if len(sys.argv) > 5 else [1300, 900, 1900, 1070]
W, H = 960, 540
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
x0, y0, x1, y1 = [b // 2 for b in box]
d_reg = np.abs(np.diff(f[:, y0:y1, x0:x1], axis=0)).mean(axis=(1, 2))
d_all = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
print(f'{v.split("/")[-2]:12s} frames={len(f)} still-region change: mean {d_reg.mean():.2f} max {d_reg.max():.2f} | whole frame: mean {d_all.mean():.2f} max {d_all.max():.2f}')
