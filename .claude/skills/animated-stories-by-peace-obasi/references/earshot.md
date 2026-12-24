
# earshot sound check

Claude cannot hear. earshot (github.com/Leonxlnx/earshot, MIT) plus measurements are how it listens, and Peace's own ears decide. Run this on **every video before it goes to Peace**, without waiting to be asked. Peace's production handbook is the cines-engine repo (github.com/mylife-as-miles/cines-engine): `.claude/skills/cines-engine/SKILL.md` and `references/sound.md` (section 1 is tool setup, section 4 is earshot, section 8 is loudness). Re-clone it when you need the detail:

```bash
GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/mylife-as-miles/cines-engine ~/mylife-as-miles/cines-engine
```

## 1. Install (fresh container, about 2 minutes)

```bash
mkdir -p ~/leonxlnx && cd ~/leonxlnx && git clone --depth 1 https://github.com/Leonxlnx/earshot
cd earshot && python3 -m venv .venv
.venv/bin/pip install -q -e ".[measure,images,mcp]"
.venv/bin/earshot doctor
```

This gives `measure` (LUFS, true peak, LRA, noise floor, bands, clipped-sample count), the sound bank and kits. These need no models.

The ear-model commands (`describe`, `match`, `rank`, `find`, `timeline`, `sheet`, `critique`) need torch and transformers, plus two models from Hugging Face (CLAP `laion/larger_clap_general` and the AudioSet tagger `MIT/ast-finetuned-audioset-10-10-0.4593`, about 1.1 GB):

```bash
.venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cpu   # or plain PyPI torch if that host is blocked
.venv/bin/pip install -e ".[all]"
.venv/bin/earshot doctor --fetch
```

If huggingface.co is refused by the network proxy (403), the models cannot load. Say so in one line: Peace can allow `huggingface.co` (and `download.pytorch.org`) under Settings > Capabilities on claude.ai in a web browser. Then carry on with the measurement checks below. Never route around a blocked host.

## 2. Checks, in order

1. **Every stem** (voice, music, SFX): `earshot measure stem.wav`. Any "clipped samples" fails the check. Fix the generator, not the mix. Never `np.clip` audio on save; scale the whole stem down to −1 dBFS peak instead. Clipped synth music under a voice reads as distortion, even at −6 dB.
2. **The mix**: music about 6 dB under the voice (gated RMS), SFX peaks at most 0.7× the voice peak, and no single hit far louder than everything else. Lower that cue rather than letting the limiter duck the whole mix.
3. **The master**: one linear gain plus a lookahead true-peak limiter (4× oversampled, about 5 ms lookahead, about 150 ms release). Encode the AAC and then measure the encoded file, because AAC overshoots peaks by 0.5–1.5 dB. Targets:
   - **Social** (Shorts, TikTok, Reels): about −13 LUFS. The handbook default is −14 LUFS. True peak at most −1 dBTP *after* AAC.
   - The limiter should work over 3 dB less than 0.5% of the time. If it works harder, lower the target instead of pushing.
   - Do not trust ffmpeg `alimiter` alone. It once let a +2.9 dBTP overshoot through. Always re-measure the encoded file.
4. **Final MP4**: `earshot measure film.mp4`. Expect no clipped samples, loudness on target and true peak at most −1 dBTP. With the models loaded, also run `earshot timeline film.mp4 --video film.mp4` and `earshot sheet film.mp4 -o sheet.png`, and read them for anything odd.
5. **Tell Peace** what was measured and what only a person can judge (music taste, whether an effect feels right). Ask Peace to listen once.

## 3. Useful earshot commands (from the handbook)

| Command | Use |
| --- | --- |
| `earshot measure FILE` | LUFS, true peak, LRA, bands, clipped samples (no models) |
| `earshot match FILE "a car door closing" --alts "a gunshot"` | Does a sound read as what it should? |
| `earshot rank "<description>" a.wav b.wav --json` | Pick the best take |
| `earshot describe FILE` | What it sounds like, in words |
| `earshot timeline FILE --video V` / `earshot sheet FILE -o x.png` | Listening transcript or picture of a whole mix |
| `earshot critique FILE --video V` | Scorecard with timestamped fixes |

Each CLI call loads the models (20–40 s). For batches, use the Python API (`from earshot import api`). Pass rule from the handbook: the check beats every alternative and z ≥ 3, or holds at least 60% of the forced choice and twice the best alternative. A fail is evidence, not a veto.