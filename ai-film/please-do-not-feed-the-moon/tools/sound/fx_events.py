#!/usr/bin/env python3
"""Writes audio/events.json: every event of audio/BRIEF.md and the shot boundaries, on two clocks.

    python3 tools/sound/fx_events.py

v3: cut v3 (out/edit/PDNFTM_cut_v3.mp4, 1852 frames, 77.167 s). Every time is a frame of the cut,
found by ffmpeg scene detection (select='gt(scene,0.08)') for the cuts and by exact-frame strips
(ffmpeg select=eq(n,k), read frame by frame) plus per-frame measures (motion = mean absolute
difference to the previous frame in a crop; luminance; bright-pixel centroid) for the moments
inside shots. `how` says, for each, what was looked at. Times are frame / 24.

v4: provisional. The BRIEF's table moves the stretches that are kept by whole seconds and replaces
three stretches with MAGI-2 takes (prompts/B3_magi-remake.md):
  M1a  shots 9-10   v3 26.167-35.167 -> v4 26.167-35.167   (9 s)
  M1b  new shot 12  (none)           -> v4 40.375-44.375   (4 s)
  M2a  shots 15-17  v3 50.208-61.125 -> v4 54.208-65.208   (11 s)
  M2b  shots 18-20  v3 61.125-69.125 -> v4 65.208-75.208   (10 s)
An event inside a remade stretch is `provisional`. Where the take already exists (M1a, M1b and M2a
arrived 13 December, 25 fps) its time is read from the take's own frames, on the assumption that
the take is laid from its first frame at the stretch's start with time kept; otherwise it is put
in proportion within its stretch. Outside the remade stretches a v4 time is the v3 time moved by
the table (not provisional, but still the table's until cut v4 is measured).

When cut v4 exists: measure it as v3 was, replace the `v4` entries below by frames of cut v4, set
provisional False, re-run this script, then `python3 tools/sound/fx_build.py --clock v4`.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'audio', 'events.json')
FPS = 24

# v3 frame, kind, how it was found. kind: brief (the BRIEF's names), shot (shot boundaries),
# mark (extra sync points the sound design uses; other agents may ignore them).
V3 = {
    'shot01': (0, 'shot', 'first frame of the film'),
    'shot02': (65, 'shot', 'scene cut 0.191 at 2.708; strip 62-68: the bucket close-up from 65'),
    'shot03': (118, 'shot', 'scene cut 0.207; strip 114-121: the cast from 118 (the water view of the splash cuts in at 147)'),
    'cast_splash': (150, 'brief', 'strip 148-163 cropped: the float meets the water at 150, spray erupts 151-155'),
    'shot04': (183, 'shot', 'scene cut 0.205 at 7.625; strip 180-186: the float close-up from 183'),
    'float_twitch': (229, 'mark', 'strip 226-256: the first ring spreads round the float at 229'),
    'bite': (238, 'brief', 'strip 226-256: the float is pulled half under at 238 and gone at 240'),
    'face_bite': (254, 'mark', 'strip 226-256: cut to his face at 254'),
    'shot05': (278, 'shot', 'scene cut 0.252 at 11.583'),
    'shot06': (336, 'shot', 'scene cut 0.176 at 14.000'),
    'crank_1': (340, 'mark', 'reel crop motion: first crank stroke 340-350 (diff 12-16)'),
    'crank_2': (354, 'mark', 'reel crop motion: second crank stroke 354-360 (diff 14-17)'),
    'reel_lock': (364, 'brief', 'reel crop motion falls from 14-17 to under 2.5 at 364; strip 354-369: the spool at rest from 364'),
    'shot07': (384, 'shot', 'scene cut 0.173 at 16.000'),
    'reflection_slides': (428, 'brief', 'bright-pixel centroid (luma > 150): the reflection leaves x 800 at 428, fastest 437-448 (8-9 px a frame)'),
    'reflection_settles': (470, 'mark', 'bright-pixel centroid settles at x 1040 by 470'),
    'shot08': (501, 'shot', 'scene cut 0.271 at 20.875'),
    'line_rises': (531, 'brief', 'strip 526-549: the float is drawn up through the surface at 531 (the line has hung vertical since 501)'),
    'float_clears': (540, 'mark', 'strip 526-549: the float leaves the water at 540, dripping'),
    'shot09': (628, 'shot', 'scene cut 0.176 at 26.167'),
    'moon_descends': (628, 'brief', 'cut v3 has no descent on screen: the moon is already near on shot 9\'s first frame, so the event is the cut'),
    'rod_bends': (628, 'brief', 'the rod is bent toward the moon from shot 9\'s first frame; motion in the rod crop stays under 0.6 all shot'),
    'shot10': (724, 'shot', 'scene cut 0.102 at 30.167'),
    'sea_heaves': (770, 'mark', 'lower-frame motion rises from 1.0 to 1.6 at 770 and to 4.4 by the cut; luminance falls 51 to 34 as the swell lifts'),
    'shot11': (844, 'shot', 'scene cut 0.319 at 35.167'),
    'knife_out': (870, 'brief', 'strip 862-879: hand at the sheath 866-869, the blade clear at 870'),
    'knife_insert': (879, 'mark', 'scene cut 0.316 at 36.625: the knife insert'),
    'line_cut': (903, 'brief', 'strip 894-912: the blade sweeps across the line at 902-903 (motion blur at 903); the loose end curls away at 904'),
    'thrown_back': (909, 'mark', 'scene cut 0.312 at 37.875: the wide, he is thrown back'),
    'shot12': (969, 'shot', 'absent in cut v3 (removed by the author in tools/fix2.py); zero length at the cut to shot 13'),
    'moon_recedes': (969, 'brief', 'no recede on screen in cut v3 (shot 12 removed): the moon is gone at the cut to shot 13'),
    'relief': (969, 'brief', 'shot 13 begins: him at rest, calm sea (cut v3 part B2A starts at frame 969)'),
    'shot13': (969, 'shot', 'scene cut 0.284 at 40.375; cut v3 json part boundary'),
    'shot14': (1106, 'shot', 'scene cut 0.223 at 46.083'),
    'shadow_whistle': (1123, 'brief', 'face-crop luminance: 54.5 at 1120, 53.3 at 1124, 27.5 by 1146: the shadow starts across his face at 1123'),
    'shadow_full': (1146, 'mark', 'face-crop luminance bottoms out at 27.5 by 1146'),
    'look_up': (1193, 'brief', 'face-crop motion 1.4 -> 2.9 at 1194; strip 1106-1206: his head lifts and mouth opens 1193-1198'),
    'shot15': (1205, 'shot', 'scene cut 0.187 at 50.208'),
    'rope_drop': (1209, 'brief', 'strip 1205-1216 (moon crop): the tackle shows in the seam at 1209 and is out of the disc by 1211'),
    'shot16': (1298, 'shot', 'scene cut 0.111 at 54.083'),
    'hook_splash': (1307, 'brief', 'strip 1303-1312: the hook\'s tip at the surface at 1307, the bend plunges at 1308, spray 1309-1312'),
    'float_lands': (1323, 'brief', 'strip 1319-1330: the float\'s base meets the water at 1323, the splash erupts 1325-1330'),
    'shot17': (1373, 'shot', 'scene cut 0.252 at 57.208'),
    'grab_oar': (1406, 'brief', 'strip 1402-1417: the oar swings into frame at 1406, the gloved hand closes on it at 1408'),
    'shot17b': (1418, 'mark', 'scene cut 0.206 at 59.083: low at the waterline, rowing'),
    'oar_1': (1424, 'mark', 'strip 1418-1466: the blade enters the water at 1424'),
    'oar_2': (1444, 'mark', 'strip 1418-1466: second stroke, blade in at 1444'),
    'oar_3': (1458, 'mark', 'strip 1418-1466: third stroke, blade in at 1458'),
    'shot18': (1467, 'shot', 'scene cut 0.488 at 61.125'),
    'seam_tears': (1470, 'brief', 'seam-crop motion 0.6 -> 1.2 at 1470 and 3.5 at 1471: the seam starts to part; lids open 1479-1487'),
    'strands_snap': (1484, 'mark', 'strip 1484-1507: the wet strands across the opening snap 1484-1488'),
    'eye_open': (1489, 'mark', 'strip 1484-1507: the eye fully open at 1489'),
    'eye_fixes': (1496, 'brief', 'seam-crop motion falls under 2.1 at 1496: after opening, the eye settles and the pupil holds dead still on the lens to 1504'),
    'pull_out': (1505, 'mark', 'motion 5.8 -> 16 from 1505: the camera pulls out to the wide (to 1517)'),
    'shot19': (1540, 'shot', 'scene cut 0.247 at 64.167: underwater, the hook rising'),
    'hook_surfaces': (1568, 'mark', 'strip 1564-1587: cut to the waterline at 1568, the hook bursting up beside the bow'),
    'hook_catch': (1576, 'brief', 'strip 1564-1587: the hook\'s bend swings in and meets the bow\'s gunwale at 1576; the bow starts to tilt 1577-1585'),
    'shot20': (1586, 'shot', 'scene cut 0.197 at 66.083; cut v3 json part B starts at 1586'),
    'haul': (1586, 'brief', 'shot 20\'s first frame: the boat already in the air, hauled toward the eye'),
    'eye_closes': (1646, 'mark', 'strip 1628-1662: the lids start to close over the boat at 1646'),
    'vanish': (1650, 'brief', 'strip 1628-1662: the lids meet over the boat at 1650; motion peaks 1649; the picture darkens to 1658'),
    'shot21': (1659, 'shot', 'scene cut 0.193 at 69.125'),
    'empty_ocean': (1659, 'brief', 'shot 21\'s first frame: the empty ocean'),
    'title': (1780, 'brief', 'scene cut 0.271 at 74.167; cut v3 json title part starts at 1780'),
    'end': (1852, 'brief', 'cut v3 json: 1852 frames, 77.167 s'),
}

# Stretches: (name, v3 start, v3 end, v4 start, v4 end) in frames. Remade ones are provisional.
STRETCHES = [
    ('beat1_head', 0, 628, 0, 628, False),
    ('M1a', 628, 844, 628, 844, True),
    ('shot11', 844, 969, 844, 969, False),
    ('M1b', None, None, 969, 1065, True),
    ('shots13_14', 969, 1205, 1065, 1301, False),
    ('M2a', 1205, 1467, 1301, 1565, True),
    ('M2b', 1467, 1659, 1565, 1805, True),
    ('shot21_title', 1659, 1853, 1805, 1999, False),
]

# Times read from the MAGI-2 takes (25 fps), placed from the stretch start: (take, seconds, note).
TAKE = {
    'moon_descends': ('M1a', 0.25, 'out/magi/M1a_t1.mp4: the moon starts to fall toward the sea at once'),
    'rod_bends': ('M1a', 3.25, 'M1a_t1: the boat comes into frame with the rod bent hard upward'),
    'sea_heaves': ('M1a', 3.5, 'M1a_t1: the swell starts to heave toward the moon'),
    'moon_nearest': ('M1a', 4.75, 'M1a_t1: the moon at its nearest, bottom rim just over the sea'),
    'moon_recedes': ('M1b', 0.6, 'out/magi/M1b_t1.mp4: the moon starts to draw back'),
    'moon_small': ('M1b', 3.1, 'M1b_t1: the moon small and high again, the swell flat'),
    'rope_drop': ('M2a', 4.56, 'out/magi/M2a_t1.mp4: weed and the hook come out of the bottom rim at 4.56 s (frame 114)'),
    'grab_oar': ('M2a', 7.2, 'M2a_t1: the oar already in his hands at 7.44 s; the grab is about 7.2 s (+-0.5)'),
    'hook_splash': ('M2a', 7.72, 'M2a_t1: the hook goes into the sea at 7.68-7.76 s (frames 192-194)'),
    'float_lands': ('M2a', 8.08, 'M2a_t1: the float meets the water at 8.0-8.08 s, the splash erupts 8.16-8.4 s'),
}
EXTRA_V4 = {   # events that exist only in v4
    'moon_nearest': ('mark', 'M1a take: the moon at its nearest'),
    'moon_small': ('mark', 'M1b take: the moon small again, the swell flat'),
}


def stretch_of(f):
    for name, a, b, c, d, prov in STRETCHES:
        if a is not None and a <= f < b:
            return name, a, b, c, d, prov
    return STRETCHES[-1]


def v4_frame(name, f):
    if name in TAKE:
        take, sec, note = TAKE[name]
        st = next(s for s in STRETCHES if s[0] == take)
        return round(st[3] + sec * FPS), True, f'take: {note} (+{sec:.2f} s from the stretch start)'
    if name == 'shot12':
        return 969, False, 'BRIEF table: M1b starts at 40.375'
    if name == 'relief':
        return 1065, False, 'BRIEF table: shot 13 starts at 44.375, after M1b'
    sname, a, b, c, d, prov = stretch_of(f)
    if f == b and sname == 'shot21_title':
        pass
    if prov:
        g = round(c + (f - a) * (d - c) / (b - a))
        return g, True, f'in proportion within {sname} (v3 {a / FPS:.3f}-{b / FPS:.3f} -> v4 {c / FPS:.3f}-{d / FPS:.3f})'
    return f + (c - a), False, f'BRIEF table: {sname} moved by {(c - a) / FPS:+.3f} s'


def main():
    ev = {}
    for name, (f, kind, how) in V3.items():
        g, prov, basis = v4_frame(name, f)
        ev[name] = {'kind': kind, 'v3': round(f / FPS, 4), 'v3_frame': f, 'v4': round(g / FPS, 4), 'v4_frame': g,
                    'provisional': prov, 'how': how, 'v4_basis': basis}
        if name in ('shot12', 'moon_recedes'):
            ev[name]['absent_in_v3'] = True
    for name, (kind, how) in EXTRA_V4.items():
        g, prov, basis = v4_frame(name, None)
        ev[name] = {'kind': kind, 'v3': None, 'v3_frame': None, 'v4': round(g / FPS, 4), 'v4_frame': g,
                    'provisional': True, 'how': how, 'v4_basis': basis}
    order = sorted(ev, key=lambda k: (ev[k]['v4_frame'], ev[k]['v3_frame'] if ev[k]['v3_frame'] is not None else 0))
    doc = {
        'film': 'Please Do Not Feed the Moon',
        'fps': FPS,
        'written_by': 'tools/sound/fx_events.py (the sound effects agent); times in seconds, frame = round(t * 24)',
        'clocks': {
            'v3': {'source': 'out/edit/PDNFTM_cut_v3.mp4', 'frames': 1852, 'seconds': round(1852 / FPS, 4),
                   'measured': True},
            'v4': {'source': 'provisional: audio/BRIEF.md table, with times read from the MAGI-2 takes M1a, M1b, M2a',
                   'frames': 1998, 'seconds': round(1998 / FPS, 4), 'measured': False},
        },
        'stretches': [{'name': n, 'v3': None if a is None else [round(a / FPS, 4), round(b / FPS, 4)],
                       'v4': [round(c / FPS, 4), round(d / FPS, 4)], 'remade_in_v4': p}
                      for n, a, b, c, d, p in STRETCHES],
        'kinds': {'brief': 'event names of audio/BRIEF.md', 'shot': 'shot boundaries shot01-shot21',
                  'mark': 'extra sync points used by the sound effects (fx_plan.json)'},
        'events': {k: ev[k] for k in order},
    }
    with open(OUT, 'w') as fh:
        json.dump(doc, fh, indent=1)
    print(f'{OUT}: {len(ev)} events')
    for k in order:
        e = ev[k]
        v3 = f"{e['v3']:8.3f}" if e['v3'] is not None else '       -'
        print(f"  {k:20s} {e['kind']:5s} v3 {v3}  v4 {e['v4']:8.3f}{'  provisional' if e['provisional'] else ''}")


if __name__ == '__main__':
    main()
