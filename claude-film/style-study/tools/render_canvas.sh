#!/usr/bin/env bash
# render_canvas.sh <slug> [still_t]   -> out/<slug>/{wide.mp4, still_wide.png, still_cu.png, contact.jpg, timing.txt}
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
S=$1; T=${2:-2.9}; O=$ROOT/out/$S; mkdir -p $O
cd $ROOT
node tools/canvas_render.js code/$S/index.html stills $O wide:$T cu:0
mv -f $O/wide_$T.png $O/still_wide.png; mv -f $O/cu_0.png $O/still_cu.png
start=$(date +%s.%N)
node tools/canvas_render.js code/$S/index.html seq wide 0 6 $O/wide.mp4
end=$(date +%s.%N)
python3 - "$start" "$end" > $O/timing.txt <<'PY'
import sys; s=float(sys.argv[2])-float(sys.argv[1]); print(f"144 frames in {s:.1f} s = {s/144*1000:.0f} ms/frame (incl. PNG encode); 1 min of film = {s/144*1440/60:.1f} min on one worker")
PY
cat $O/timing.txt
python3 tools/contact_sheet.py $O/wide.mp4 $O/contact.jpg --n 12 --cols 4 --width 480
