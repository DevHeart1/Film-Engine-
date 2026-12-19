#!/bin/bash
# render_seq.sh OUTDIR W H SAMPLES [FIRST LAST CHUNK]
# Renders the 72 held frames (on twos: k = 0..71, t = k/12 s) in chunks, one Blender at a time
# (the machine is shared: every chunk takes the lock, renders, releases). Resumable: existing frames are skipped.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=$1; W=$2; H=$3; SPP=$4; FIRST=${5:-0}; LAST=${6:-71}; CH=${7:-12}
ROOT=$(cd "$HERE/../.." && pwd)
PY="${BPY_PYTHON:-$ROOT/../venv-bpy/bin/python}"   # BPY_PYTHON: a Python with the bpy wheel
LOCK="$ROOT/.blender.lock"
mkdir -p "$OUT"
for ((a=FIRST; a<=LAST; a+=CH)); do
  b=$((a+CH-1)); [ $b -gt $LAST ] && b=$LAST
  flock "$LOCK" "$PY" "$HERE/build.py" --frames $a $b --res $W $H --samples $SPP --out "$OUT" 2>&1 | grep -E "^frame|^build|Error|Traceback|line [0-9]" || true
done
echo DONE
