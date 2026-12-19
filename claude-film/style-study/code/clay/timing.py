#!/usr/bin/env python3
"""timing.py FRAMES_LOG [STILL_LOG...] -> prints render-time stats used for out/clay/timing.txt.
Parses the 'build N.Ns', 'frame K N.Ns' and 'render NAME N.Ns' lines that build.py prints."""
import re, sys, statistics

frames, builds, stills = [], [], []
for path in sys.argv[1:]:
    for line in open(path):
        m = re.match(r'frame (\d+) ([\d.]+)s', line)
        if m:
            frames.append(float(m.group(2)))
        m = re.match(r'build ([\d.]+)s', line)
        if m:
            builds.append(float(m.group(1)))
        m = re.match(r'render (\w+) ([\d.]+)s', line)
        if m:
            stills.append((m.group(1), float(m.group(2))))
if frames:
    print('frames %d  mean %.1fs  median %.1fs  min %.1fs  max %.1fs' % (
        len(frames), statistics.mean(frames), statistics.median(frames), min(frames), max(frames)))
if builds:
    print('builds %d  mean %.1fs' % (len(builds), statistics.mean(builds)))
for n, s in stills:
    print('still %s %.1fs' % (n, s))
