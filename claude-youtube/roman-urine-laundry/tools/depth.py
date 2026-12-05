#!/usr/bin/env python3
"""Depth map of a painted still, for the 2.5D motion in film/motion.py.

Runs Depth Anything V2 Small (Apache-2.0), ONNX export from huggingface.co/onnx-community/depth-anything-v2-small,
on the CPU. This container cannot reach huggingface.co, so it is run in the Higgsfield sandbox, which can:

    mkdir -p ~/depth && cd ~/depth
    curl -fsSL -o model.onnx https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx
    curl -fsSL -o plate.png <the image's Higgsfield result URL>
    python3 depth.py plate.png <name>          # writes <name>.png (16-bit) and <name>_preview.jpg

and the 16-bit PNG comes back through a Higgsfield file upload (media_upload, a zip). Maps live in film/depth/,
named after the image in refs/ (film/depth/ENV_fullonica_treading_room.png).

The output is relative inverse depth, normalised to 0..1: 1 is the nearest point, 0 the farthest.
"""
import sys
import numpy as np
import onnxruntime as ort
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
H, W = 868, 1540  # multiples of 14 (the model's patch size), close to 16:9; sharp enough for clean layer edges
x = np.asarray(im.resize((W, H), Image.BICUBIC), dtype=np.float32) / 255.0
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = x.transpose(2, 0, 1)[None].astype(np.float32)
s = ort.InferenceSession('model.onnx', providers=['CPUExecutionProvider'])
d = s.run(None, {s.get_inputs()[0].name: x})[0][0]
d = (d - d.min()) / (d.max() - d.min())
Image.fromarray((d * 65535).astype(np.uint16)).save(out + '.png')
Image.fromarray((d * 255).astype(np.uint8)).resize((518, 292)).save(out + '_preview.jpg', quality=80)
print(src, im.size, '->', d.shape, out)
