"""A second ear: ask Gemini to listen to an audio file and answer in JSON.

  python3 tools/sound/score_gemini.py FILE --kind take|cue|stem [--start S --end E] [--out result.json]

The audio (mono MP3, 64 kbps, cut to --start/--end if given) goes inline in a request to
  POST https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent
written by Python to a file and sent with curl --data-binary @file, header `x-goog-api-key: dummy` (the proxy injects
the key; no key in code, files or output). The prompts are neutral: they describe the listening job only, never the
film or anyone's name. An opinion from a general model, not a measurement: its times are approximate.
"""
import base64, json, os, subprocess, sys, tempfile, time

MODEL = os.environ.get('SCORE_GEMINI_MODEL', 'gemini-3.8-flash')
URL = f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent'

COMMON = ('Listen carefully to this instrumental music. Be honest and specific; do not flatter. Answer with one JSON object '
          'only, no prose around it. Times are seconds from the start of this audio.')
PROMPTS = {
 'take': COMMON + ' Keys: "mood_words" (5-8 words), "scary_0_10", "tense_0_10", "bright_or_heroic_0_10", "sad_or_pretty_0_10", '
         '"instruments" (list), "voices" {"present": bool, "any_words_or_syllables_that_sound_like_language": bool, "details": str}, '
         '"drums_or_percussion": bool, "tonal_centre_guess": str, "sections" (list of {"start_s","end_s","description","intensity_0_10"}), '
         '"loudest_climax_s": number, "quietest_stretch": {"start_s","end_s"}, "cheap_or_generic_moments": str, "overall": str.',
 'cue': COMMON + ' This is a short piece of underscore for a horror film. Keys: "mood_words" (5-8 words), "scary_0_10", "tense_0_10", '
        '"bright_or_heroic_0_10", "sad_or_pretty_0_10", "what_you_hear" (str), "voices" {"present": bool, "any_words_or_syllables_that_sound_like_language": bool}, '
        '"sounds_cheap_or_synthetic" (str), "verdict" (one sentence: would this frighten an audience in a dark room?).',
 'stem': COMMON + ' This is the complete music track of a short wordless horror film (about a minute and a quarter), heard alone '
         'without dialogue or sound effects. Keys: "timeline" (list of {"start_s","end_s","what_you_hear","emotion","intensity_0_10"}, '
         'one entry per distinct passage, in order), "silences" (list of {"start_s","end_s"} where there is no music at all), '
         '"scariest_moment_s", "scary_0_10", "bright_or_heroic_0_10", "sad_or_pretty_0_10", "voices" {"present": bool, '
         '"any_words_or_syllables_that_sound_like_language": bool, "details": str}, "sounds_cheap_or_synthetic" (list of {"time_s","what"}), '
         '"generic_trailer_cliches" (list of {"time_s","what"}), "arc" (str: does it build, release, surprise?), '
         '"would_you_turn_the_lights_on" (str: honest answer and why), "fixes" (list of {"time_s","fix"}).'}


def main():
    a = sys.argv[1:]
    f = a[0]; kind = a[a.index('--kind') + 1] if '--kind' in a else 'take'
    out = a[a.index('--out') + 1] if '--out' in a else None
    cut = []
    if '--start' in a: cut += ['-ss', a[a.index('--start') + 1]]
    if '--end' in a: cut += ['-to', a[a.index('--end') + 1]]
    with tempfile.TemporaryDirectory() as d:
        mp3 = os.path.join(d, 'a.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *cut, '-i', f, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', mp3], check=True)
        body = {'contents': [{'role': 'user', 'parts': [
                    {'inline_data': {'mime_type': 'audio/mpeg', 'data': base64.b64encode(open(mp3, 'rb').read()).decode()}},
                    {'text': PROMPTS[kind]}]}],
                'generationConfig': {'temperature': 0.2, 'responseMimeType': 'application/json'}}
        req = os.path.join(d, 'req.json'); json.dump(body, open(req, 'w'))
        resp_f = os.path.join(d, 'resp.json')
        for wait in (0, 10, 30):
            time.sleep(wait)
            r = subprocess.run(['curl', '-sS', '-m', '300', '-o', resp_f, '-w', '%{http_code}', '-X', 'POST', URL,
                                '-H', 'Content-Type: application/json', '-H', 'x-goog-api-key: dummy', '--data-binary', '@' + req],
                               capture_output=True, text=True)
            code = r.stdout.strip()[-3:]
            if r.returncode == 0 and code == '200': break
            print(f'gemini: curl {r.returncode} HTTP {code}', open(resp_f).read()[:300] if os.path.exists(resp_f) else r.stderr[:200], file=sys.stderr)
        else:
            sys.exit(1)
        resp = json.load(open(resp_f))
    txt = ''.join(p.get('text', '') for c in resp.get('candidates', []) for p in c.get('content', {}).get('parts', []))
    try:
        res = json.loads(txt[txt.find('{'):txt.rfind('}') + 1])
    except Exception:
        res = {'raw': txt}
    res['_model'] = resp.get('modelVersion', MODEL); res['_file'] = os.path.relpath(f); res['_kind'] = kind
    if '--start' in a: res['_start'] = float(a[a.index('--start') + 1])
    if '--end' in a: res['_end'] = float(a[a.index('--end') + 1])
    s = json.dumps(res, indent=1)
    if out:
        os.makedirs(os.path.dirname(out) or '.', exist_ok=True); open(out, 'w').write(s)
    print(s)


if __name__ == '__main__':
    main()
