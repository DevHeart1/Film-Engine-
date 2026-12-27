"""A small band in code: write a tune as notes, play it on sampled instruments.

  S = Score(); s = S.section('race', 13.53, 211); s.play(TRUMPET, 72, beat, beats, vel); audio = S.render(folder)

Times are video seconds. Every section keeps its own tempo, so a tune can land exactly on a cut.
render() gives {section: (start second, stereo array at 48 kHz)}; needs `fluidsynth` and `musescore-general-soundfont` (apt).
"""
import subprocess, os, numpy as np, mido, soundfile as sf
SR = 48000
FONT = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
SLOT = 16  # seconds each section gets while rendering


class Section:
    def __init__(s, name, t0, bpm): s.name, s.t0, s.bpm, s.ev, s.ch, s.rng = name, t0, bpm, [], {}, np.random.default_rng(sum(map(ord, name)))
    def at(s, beat): return beat * 60 / s.bpm
    def play(s, prog, pitch, beat, beats, vel=90, pan=64, gate=.94, loose=.007, vol=100):
        """One note or a chord. prog is a General MIDI number, or 'kit' / 'brush' / 'orch' for drums. Beats may be negative: a pick-up."""
        key = (prog, pan, vol); drum = isinstance(prog, str)
        if key not in s.ch: s.ch[key] = 9 if drum else [c for c in range(16) if c != 9][len([k for k in s.ch if not isinstance(k[0], str)])]
        for n in (pitch if isinstance(pitch, (list, tuple)) else [pitch]):
            a = s.at(beat) + float(np.clip(s.rng.normal(0, loose), -.016, .016)); b = a + max(.05, s.at(beats) * gate); v = int(np.clip(vel + s.rng.normal(0, 3.5), 8, 127)); s.ev += [(a, 1, n, v, s.ch[key]), (b, 0, n, 0, s.ch[key])]
    def line(s, prog, bars, beat=0, up=0, vel=90, accent=8, **k):
        """bars: [[(pitch, beats) ...] ...]. Leans on beat one of each bar."""
        for bar in bars:
            q = 0
            for p, d in bar:
                if p is not None: s.play(prog, p + up, beat + q, d, vel + (accent if q == 0 else 0 if q % 1 == 0 else -6), **k)
                q += d
            beat += q
        return beat


class Score:
    def __init__(s): s.sec = {}
    def section(s, name, t0, bpm): s.sec[name] = Section(name, t0, bpm); return s.sec[name]
    def render(s, folder, gain=.55):
        ev = []; KIT = {'kit': 0, 'brush': 40, 'orch': 48}
        for i, x in enumerate(s.sec.values()):
            o = i * SLOT + 1.5
            for (prog, pan, vol), c in x.ch.items(): ev += [(o - 1.4, 0, mido.Message('program_change', program=KIT.get(prog, prog), channel=c)), (o - 1.4, 1, mido.Message('control_change', control=10, value=pan, channel=c)), (o - 1.4, 1, mido.Message('control_change', control=7, value=vol, channel=c))]
            ev += [(o + t, 3 if on else 2, mido.Message('note_on' if on else 'note_off', note=n, velocity=v, channel=c)) for t, on, n, v, c in x.ev]
        ev.sort(key=lambda e: e[:2]); m = mido.MidiFile(ticks_per_beat=500); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); p = 0
        for a, _, msg in ev: k = round(a * 1000); msg.time = k - p; p = k; t.append(msg)
        t.append(mido.MetaMessage('end_of_track', time=4000)); mid, wav = os.path.join(folder, 'score.mid'), os.path.join(folder, 'score.wav'); m.save(mid)
        subprocess.run(['fluidsynth', '-ni', '-g', str(gain), '-R', '0', '-C', '0', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', wav, FONT, mid], check=True, capture_output=True); x, r = sf.read(wav, dtype='float32'); assert r == SR
        out = {}
        for i, q in enumerate(s.sec.values()): a = int((i * SLOT + 1.0) * SR); out[q.name] = (q.t0 - .5, x[a:a + int((SLOT - .6) * SR)])
        return out


def room(x, secs=1.2, wet=.2, bright=5000, pre=.012, seed=3):
    """Reverb from shaped noise. x: stereo."""
    from scipy.signal import fftconvolve, butter, sosfilt
    n = int(secs * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed).normal(size=(n, 2)); r *= np.exp(-6.9 * t / secs)[:, None]; r = sosfilt(butter(1, [180, bright], 'band', fs=SR, output='sos'), r, axis=0); r /= np.sqrt((r ** 2).sum(0)); p = int(pre * SR)
    y = np.zeros((len(x) + n + p, 2)); y[:len(x)] += x; y[p:p + len(x) + n - 1] += wet * np.stack([fftconvolve(x[:, c], r[:, c]) for c in (0, 1)], 1); return y
