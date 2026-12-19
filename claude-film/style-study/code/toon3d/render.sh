#!/usr/bin/env bash
# toon3d: full pipeline. Every Blender run is wrapped in the shared lock (one render on the machine at a time).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
PY="${BPY_PYTHON:-$ROOT/../venv-bpy/bin/python}"; LOCK="$ROOT/.blender.lock"   # BPY_PYTHON: a Python with the bpy wheel
OUT="$ROOT/out/toon3d"; B="$OUT/build"
cd "$HERE"
step="${1:-all}"
if [[ $step == all || $step == prep ]]; then
  node dump_scene.js "$B/scene.json"              # scene timings/poses from the shared scene (deterministic)
  python3 paint.py                                 # painted background cards (seeded)
fi
if [[ $step == all || $step == render ]]; then
  # characters on twos: render the 72 held frames (even frames); chunks so the lock is shared fairly
  for ch in 0-46 48-94 96-142; do
    flock "$LOCK" "$PY" build.py -- --frames held:$ch --samples 4 --out "$B/raw" 2>&1 | grep RENDERED | tee -a "$B/render_log.txt"
  done
  flock "$LOCK" "$PY" build.py -- --frames wide:2.9 --samples 8 --out "$B/raw" 2>&1 | grep RENDERED | tee -a "$B/render_log.txt"
  flock "$LOCK" "$PY" build.py -- --frames cu --samples 8 --out "$B/raw" 2>&1 | grep RENDERED | tee -a "$B/render_log.txt"
fi
if [[ $step == all || $step == post ]]; then
  python3 post.py                                  # bloom, silhouette ink, lights + star + push-in on ones, grade
  ffmpeg -y -loglevel error -framerate 24 -i "$B/post/f%04d.png" -c:v libx264 -crf 16 -pix_fmt yuv420p -preset slow \
    -movflags +faststart "$OUT/wide.mp4"
  python3 "$ROOT/tools/contact_sheet.py" "$OUT/wide.mp4" "$OUT/contact.jpg" --n 12
fi
if [[ $step == all || $step == post || $step == timing ]]; then
  python3 - "$B/render_log.txt" "$OUT/timing.txt" <<'PY'
import re, sys, statistics as st
rows = [l for l in open(sys.argv[1]) if l.startswith('RENDERED')]
held = [float(re.search(r'in ([\d.]+)s', l).group(1)) for l in rows if l.split()[1].startswith('f')]
other = {l.split()[1]: float(re.search(r'in ([\d.]+)s', l).group(1)) for l in rows if not l.split()[1].startswith('f')}
first = held[0] if held else 0
body = held[1:] if len(held) > 1 else held
m = st.mean(body); med = st.median(body)
txt = f"""toon3d timing (4-core CPU, Mesa software EEVEE, no GPU)
wide: 2048x1152 overscan render, 4 TAA samples, cropped/resampled to 1920x1080 in post
held frames rendered: {len(held)} (characters on twos; each held frame shown twice)
seconds per held frame: mean {m:.1f}, median {med:.1f}, min {min(body):.1f}, max {max(body):.1f} (first frame of the run: {first:.1f})
stills (8 samples): {', '.join(f'{k} {v:.1f}s' for k, v in other.items())}
scene build + shader compile per Blender run: ~20 s (excluded above; one run renders many frames)
post (outer ink, bloom, lights, star, push-in, grade): ~1 s per held frame (two output frames)
this 6 s shot: {len(held)} x {m:.1f} s = {len(held) * m / 60:.1f} min render + ~1.2 min post
one minute of film (1440 frames on screen = 720 held frames): {720 * m / 3600:.2f} h render + ~0.2 h post = ~{720 * m / 3600 + 0.2:.1f} h on this machine
(rendering on ones would double it: ~{1440 * m / 3600:.1f} h per film minute)
"""
open(sys.argv[2], 'w').write(txt); print(txt)
PY
fi
