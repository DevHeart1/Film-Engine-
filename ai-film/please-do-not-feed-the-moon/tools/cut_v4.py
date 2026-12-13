#!/usr/bin/env python3
"""Cut v4: splice the MAGI-2 takes (prompts/B3_magi-remake.md) into the film. Costs no credits.

    python3 tools/cut_v4.py                  # pieces, then edit/assemble.py -> out/edit/PDNFTM_cut_v4.mp4
    python3 tools/cut_v4.py --pieces-only    # just the pieces in out/edit/v4/
    python3 tools/cut_v4.py --clock          # print the v4 clock (each piece's start and end) and stop

The pieces are cut frame-exactly from the cut v3 parts (tools/fix2.py's files) and the MAGI takes, and
written to out/edit/v4/ (H.264 CRF 8 and 24-bit PCM, so the one real encode is edit/assemble.py's). Then
edit/assemble.py joins them with hard cuts, adds the title and masters the sound, as for cut v3.

THE ORDER (frame numbers are each source's own):
  1. beat 1 0-627            shots 1-8, the cast to the float rising into the moon (v3 0-26.167 s)
  2. M1a 1-225               the moon comes down, enormous, over a heaving sea; he braces (shots 9-10)
  3. beat 1 879-908          the knife close-up: the knife comes in, cuts the line, the line flies
  4. M1b 0-105               the huge moon behind him draws back and shrinks; the camera pulls out to the
                             film's opening wide on a calm sea
  5. part A 0-235            shots 13-14: at rest, then the shadow and his face looking up
  6. M2a 1-281               the moon casts: the rope, the hook and the float come out of its bottom rim
  7. M2b 1-end               the eye opens; the hook takes the bow; the boat is hauled up
  8. part B 73-193           shot 21, the empty ocean
  then the title (out/edit/title.mp4).

WHY THIS ORDER, NOT THE PLAN'S. B3 put M1b after all of shot 11 (beat 1 to its last frame, 968), starting
on that frame. MAGI-2 did not start M1b on it: its first frame has him in the stern with the moon still
enormous behind him (beat 1's own last frames have the moon back high and small). Beat 1's frames
841-878 and 909-968 show the moon high and ordinary, so between M1a's enormous moon and M1b's they would
make it jump small and big again. Only the knife close-up (879-908) has no moon in it, so it alone is kept
between the two takes: the moon is enormous when he cuts the line and goes back when he has.

FIRST FRAMES. M1a, M2a and M2b start on the film's frame before them (measured: mean difference 2.5 and
2.6 of 255 for M1a and M2a), so their frame 0 is dropped, not shown twice.

RATE AND SIZE. The MAGI takes are 1920x1080 at 25 fps. They are conformed, not converted: every frame is
kept and played at 24 fps, 4 % slower (no dropped frames, no judder), and scaled to 1280x720 with Lanczos.
Their own sound is slowed with it (atempo 0.96, pitch kept) and resampled to 48 kHz. MAGI tags no colour;
its pictures are taken as BT.709, as their first frames match the film's to within 2.6 of 255.

SOUND. This cut carries the parts' own sound as a guide: beat 1's pieces +4 dB (as cut v3 had it), the
others as they are. The horror soundtrack (audio/BRIEF.md) replaces it once it is mixed.
"""
import argparse
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 24
SR = 48000
V4 = 'out/edit/v4'

# name, source, first frame, last frame (inclusive; None = to the end), source fps, gain dB, label
PIECES = [
    ('p1_beat1_shots01-08', 'out/beat1/B1_t1_fix2.mp4', 0, 627, 24, 4.0, 'shots 1-8'),
    ('p2_M1a', 'out/magi/M1a_t1.mp4', 1, 225, 25, 0.0, 'M1a: the moon comes down (shots 9-10)'),
    ('p3_beat1_knife', 'out/beat1/B1_t1_fix2.mp4', 879, 908, 24, 4.0, 'the knife cuts the line (shot 11)'),
    ('p4_M1b', 'out/magi/M1b_t1.mp4', 0, 105, 25, 0.0, 'M1b: the moon goes back (new shot 12)'),
    ('p5_partA_shots13-14', 'out/beat2/B2A_t1_fix2.mp4', 0, 235, 24, 0.0, 'shots 13-14'),
    ('p6_M2a', 'out/magi/M2a_t1.mp4', 1, 281, 25, 0.0, 'M2a: the moon casts (shots 15-17)'),
    ('p7_M2b', 'out/magi/M2b_t1.mp4', 1, None, 25, 0.0, 'M2b: the eye, the catch (shots 18-20)'),
    ('p8_partB_shot21', 'out/beat2/B2B_t1_fix2.mp4', 73, 193, 24, 0.0, 'shot 21, the empty ocean'),
]
TITLE = 'out/edit/title.mp4'


def P(p):
    return os.path.join(ROOT, p)


def frames_of(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries',
                        'stream=nb_read_packets', '-of', 'csv=p=0', P(path)], capture_output=True, text=True, check=True)
    return int(r.stdout.strip())


def span(piece):
    name, src, a, b, fps, gain, label = piece
    if b is None:
        b = frames_of(src) - 1
    return a, b


def clock():
    rows, t = [], 0
    for pc in PIECES:
        a, b = span(pc)
        n = b - a + 1
        rows.append({'piece': pc[0], 'label': pc[6], 'source': pc[1], 'frames': [a, b], 'start_frame': t,
                     'start': round(t / FPS, 3), 'end': round((t + n) / FPS, 3)})
        t += n
    n = frames_of(TITLE)
    rows.append({'piece': 'title', 'label': 'title', 'source': TITLE, 'frames': [0, n - 1], 'start_frame': t,
                 'start': round(t / FPS, 3), 'end': round((t + n) / FPS, 3)})
    return rows


def make_piece(pc):
    name, src, a, b, fps, gain, label = pc
    a, b = span(pc)
    n = b - a + 1
    out = P(f'{V4}/{name}.mov')
    vf = [f"select='between(n,{a},{b})'", f'setpts=N/({FPS}*TB)']
    af = [f'atrim=start={a / fps:.6f}:end={(b + 1) / fps:.6f}', 'asetpts=PTS-STARTPTS']
    if fps != FPS:                           # conform: every frame kept, played at 24 fps
        vf += ['scale=1280:720:flags=lanczos']
        af += [f'atempo={FPS / fps:.6f}']
    vf += ['setsar=1', 'format=yuv420p']
    af += [f'aresample={SR}:resampler=soxr', f'volume={gain}dB']
    cmd = ['ffmpeg', '-v', 'error', '-y', '-i', P(src), '-filter_complex',
           f'[0:v]{",".join(vf)}[v];[0:a]{",".join(af)}[a]', '-map', '[v]', '-map', '[a]',
           '-frames:v', str(n), '-r', str(FPS), '-c:v', 'libx264', '-crf', '8', '-preset', 'medium',
           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
           '-c:a', 'pcm_s24le', '-ar', str(SR), '-ac', '2', '-t', f'{n / FPS:.6f}', out]
    subprocess.run(cmd, check=True)
    got = frames_of(os.path.relpath(out, ROOT))
    if got != n:
        raise SystemExit(f'{name}: {got} frames, expected {n}')
    print(f'{name:24s} {src} {a}-{b} -> {n} frames ({n / FPS:.3f} s)')
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--pieces-only', action='store_true')
    ap.add_argument('--clock', action='store_true')
    ap.add_argument('--out', default=P('out/edit/PDNFTM_cut_v4.mp4'))
    a = ap.parse_args()
    missing = [pc[1] for pc in PIECES if not os.path.exists(P(pc[1]))]
    if missing:
        raise SystemExit('missing: ' + ', '.join(missing))
    rows = clock()
    if a.clock:
        for r in rows:
            print(f"{r['start']:8.3f} {r['end']:8.3f}  {r['label']}  ({r['source']} {r['frames'][0]}-{r['frames'][1]})")
        return
    os.makedirs(P(V4), exist_ok=True)
    outs = [make_piece(pc) for pc in PIECES]
    with open(P(f'{V4}/clock.json'), 'w') as f:
        json.dump({'fps': FPS, 'pieces': rows}, f, indent=2)
    if a.pieces_only:
        return
    subprocess.run([sys.executable, '-B', P('edit/assemble.py'), '--beat1', outs[0], '--beat2', *outs[1:],
                    '--title', P(TITLE), '--out', a.out], check=True)


if __name__ == '__main__':
    main()
