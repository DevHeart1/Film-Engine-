#!/bin/bash
# assemble.sh FRAMES_DIR OUT_DIR
# Held frames (12 per second, every one a new physical pose) -> 24 fps, each frame held twice,
# upscaled to 1920x1080 (lanczos) if rendered smaller, graded the same way as the stills.
set -e
FR=$1; OUT=$2
HERE=$(cd "$(dirname "$0")" && pwd)
# grade: a soft halation on the practicals (windows, steam, star), warm highlights, lifted blacks, a lens vignette.
# No temporal grain: the director rejected flicker.
GRADE="format=gbrp,split[a][b];[b]curves=all='0/0 0.62/0 1/1',gblur=sigma=14[g];[a][g]blend=all_mode=screen:all_opacity=0.45,curves=r='0/0.018 0.5/0.505 1/1':g='0/0.012 0.5/0.495 1/0.985':b='0/0.03 0.5/0.49 1/0.955',vignette=angle=PI/5.5"
ffmpeg -v error -y -framerate 12 -i "$FR/f%03d.png" -filter_complex "[0:v]fps=24,scale=1920:1080:flags=lanczos,${GRADE},format=yuv420p[v]" -map "[v]" \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 24 -movflags +faststart "$OUT/wide.mp4"
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of csv=p=0 "$OUT/wide.mp4"
