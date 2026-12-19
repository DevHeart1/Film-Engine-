#!/bin/bash
# grade_still.sh IN.png OUT.png  -- the same grade as the film, for the stills
GRADE="format=gbrp,split[a][b];[b]curves=all='0/0 0.62/0 1/1',gblur=sigma=14[g];[a][g]blend=all_mode=screen:all_opacity=0.45,curves=r='0/0.018 0.5/0.505 1/1':g='0/0.012 0.5/0.495 1/0.985':b='0/0.03 0.5/0.49 1/0.955',vignette=angle=PI/5.5,format=rgb24"
ffmpeg -v error -y -i "$1" -filter_complex "[0:v]scale=1920:1080:flags=lanczos,${GRADE}[v]" -map "[v]" -frames:v 1 "$2"
