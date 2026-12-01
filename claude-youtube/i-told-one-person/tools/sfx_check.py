"""Check every finished effect in audio/sfx/ (the library and I Told One Person's new ones) with earshot: a forced choice against what it must be and what it could be
mistaken for, plus its z against earshot's own 322 descriptions. One earshot process (tools/ears.py), models load once.

  python3 tools/sfx_check.py [name ...]     -> audio/sfx/check.json  (names: check only those, merged into the file)

Pass rule (sound.md §4): the description beats every alternative and z >= 3, or holds >= 60 % of the choice and twice
the best alternative. A fail is evidence, not a veto: the ear decides (see audio/README.md for the accepted ones).
"""
import json, os, re, subprocess, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EARSHOT_PY = os.environ.get('EARSHOT_PY', '/home/user/leonxlnx/earshot/.venv/bin/python')
CHECKS = {
    'phone_buzz': ('a phone vibrating', ['an electric shaver', 'a bee buzzing', 'a car engine idling', 'a doorbell']),
    'notify': ('a notification chime', ['a doorbell', 'glass breaking', 'a bird chirping', 'a gunshot']),
    'pop': ('a bubble pop', ['a gunshot', 'a door knock', 'a water drop', 'a mouse click']),
    'pop_2': ('a bubble pop', ['a gunshot', 'a door knock', 'a water drop', 'a mouse click']),
    'pop_3': ('a bubble pop', ['a gunshot', 'a door knock', 'a water drop', 'a mouse click']),
    'stamp': ('a heavy thud', ['a kick drum', 'a gunshot', 'glass breaking', 'a bell']),
    'camera_shutter': ('a camera shutter', ['a gunshot', 'a stapler', 'typing on a keyboard', 'a door closing']),
    'typing': ('typing on a phone', ['a clock ticking', 'typing on a keyboard', 'rain', 'footsteps']),
    'send': ('a message sent sound', ['a whoosh', 'a snare hit', 'a laser zap', 'a door closing']),
    'receive': ('a message received chime', ['a doorbell', 'glass breaking', 'a bird chirping', 'a phone ringing']),
    'ding': ('a bell ding', ['a gong', 'glass breaking', 'a phone ringing', 'a car horn']),
    'bulb': ('a magic sparkle chime', ['a doorbell', 'glass breaking', 'a wind chime', 'a phone ringing']),
    'cloud': ('a soft whoosh', ['an explosion', 'a gunshot', 'a cough', 'a door closing']),
    'whoosh': ('a whoosh', ['wind blowing', 'a car passing', 'an explosion', 'a sigh']),
    'whoosh_2': ('a whoosh', ['wind blowing', 'a car passing', 'an explosion', 'a sigh']),
    'footsteps': ('footsteps', ['a door knock', 'a clock ticking', 'a heartbeat', 'clapping']),
    'run': ('a person running', ['a person walking', 'a horse galloping', 'a drum roll', 'clapping']),
    'door': ('a door closing', ['a door knock', 'a gunshot', 'a drum hit', 'footsteps']),
    'wrong': ('an error sound', ['a doorbell', 'a success chime', 'a car horn', 'a dog barking']),
    'clang': ('a metal pan clang', ['a church bell', 'glass breaking', 'a gunshot', 'a door knock']),
    'stomach_drop': ('a descending slide whistle', ['a rising tone', 'a car horn', 'a siren', 'a bird chirping']),
    'wobble': ('a wobbly cartoon sound', ['a car engine', 'a siren', 'a dog growling', 'a phone ringing']),
    'bird': ('a bird chirping', ['a phone ringing', 'a whistle', 'a squeaky door', 'a mouse squeaking']),
    'battery_low': ('a low battery warning beep', ['a doorbell', 'a success chime', 'a car horn', 'a microwave beep']),
    'swell': ('a rising whoosh', ['a falling whoosh', 'an explosion', 'wind blowing', 'a car passing']),
    'rain': ('light rain', ['frying bacon', 'applause', 'a stream of water', 'static noise']),
    'grow': ('a happy ascending chime', ['a descending tone', 'an error sound', 'a doorbell', 'a gong']),
    'click': ('a button click', ['a gunshot', 'a door knock', 'a water drop', 'a bell']),
    'dim': ('a descending blip', ['a rising blip', 'a doorbell', 'a gunshot', 'a bird chirping']),
    'plate_slide': ('something sliding across a table', ['a door closing', 'footsteps', 'paper tearing', 'a whoosh']),
    'pile_topple': ('a stack of papers falling over', ['an explosion', 'applause', 'a door closing', 'rain']),
    'stamp_yes': ('a rubber stamp', ['a gunshot', 'a kick drum', 'a bell', 'a door knock']),
    'card_land_1': ('a playing card slapped on a table', ['a gunshot', 'a hand clap', 'a door knock', 'a whip']),
    'shout_no': ('a cartoon boing', ['an explosion', 'a gunshot', 'a car horn', 'a dog barking']),
    # new for Firstborn
    'baby_cry': ('a baby crying', ['a cat meowing', 'a baby laughing', 'a person screaming', 'a squeaky toy']),
    'baby_cry_2': ('a baby crying', ['a cat meowing', 'a baby laughing', 'a person screaming', 'a squeaky toy']),
    'sneeze': ('a person sneezing', ['a cough', 'a gunshot', 'a dog barking', 'a laugh']),
    'phone_ring': ('a phone ringing', ['an alarm clock', 'a doorbell', 'a bicycle bell', 'a bird chirping']),
    'ka_ching': ('a cash register ka-ching', ['a doorbell', 'a bicycle bell', 'a phone ringing', 'glass breaking']),
    'credit_alert': ('a payment received notification chime', ['a doorbell', 'a phone ringing', 'an error sound', 'a gong']),
    'gavel': ('a wooden gavel tapped on a table', ['a gunshot', 'a door knock', 'a hand clap', 'a drum hit']),
    'gavel_1': ('a wooden gavel tapped on a table', ['a gunshot', 'a door knock', 'a hand clap', 'a drum hit']),
    'coins': ('coins jingling', ['keys jingling', 'glass breaking', 'a bell', 'rain']),
    'party_murmur': ('a crowd of people murmuring softly in a hall', ['people chanting', 'applause', 'rain', 'a crowd cheering', 'wind']),
    'swoon': ('a dreamy descending harp glissando', ['a doorbell', 'a wind chime', 'glass breaking', 'an error sound']),
    'sting_1': ('a short comedic musical sting', ['a doorbell', 'an error sound', 'a phone ringing', 'a success chime']),
    'sting_2': ('a short comedic musical sting', ['a doorbell', 'an error sound', 'a phone ringing', 'a success chime']),
    'siren': ('a toy siren', ['a doorbell', 'a phone ringing', 'a car horn', 'an alarm clock']),
    'page_flip': ('a page turning', ['a whoosh', 'paper tearing', 'footsteps', 'wind blowing']),
    'clap': ('a hand clap', ['a gunshot', 'a door knock', 'a snare hit', 'a book dropped']),
    'applause': ('a small audience applauding', ['rain', 'frying bacon', 'static noise', 'a waterfall']),
    'bank_bell': ('a desk bell ding', ['a doorbell', 'a phone ringing', 'a gong', 'glass breaking']),
    'pot_lid': ('a metal pot lid clanking', ['a church bell', 'glass breaking', 'a gunshot', 'a door knock']),
    'stir': ('a spoon stirring in a pot', ['a clock ticking', 'footsteps', 'typing on a keyboard', 'coins jingling']),
    'thud': ('a book put down on a table', ['a gunshot', 'a kick drum', 'a door knock', 'a hand clap']),
    'clock_tick': ('a clock ticking', ['footsteps', 'a door knock', 'typing on a keyboard', 'a heartbeat']),
    'heartbeat': ('a heartbeat', ['a kick drum', 'footsteps', 'a door knock', 'a clock ticking']),
    'receipt': ('paper tearing', ['a whoosh', 'a zipper', 'a gunshot', 'cloth tearing']),
    'clink': ('a glass clink', ['a bell', 'a phone ringing', 'a doorbell', 'glass breaking']),
    'crunch': ('a crunchy bite of a biscuit', ['footsteps on gravel', 'paper crumpling', 'a gunshot', 'rain']),
    'snore': ('a person snoring', ['a dog growling', 'a pig grunting', 'a car engine', 'a cough']),
    'snore_2': ('a person snoring', ['a dog growling', 'a pig grunting', 'a car engine', 'a cough']),
    'gulp': ('a cartoon gulp swallow', ['a water drop', 'a bubble pop', 'a gunshot', 'a door knock']),
    'water_slosh': ('water sloshing in a bucket', ['rain', 'a toilet flushing', 'footsteps', 'applause']),
    'chatter': ('people chattering quietly', ['wind blowing', 'rain', 'applause', 'people chanting']),
    'moth': ('small wings fluttering', ['a helicopter', 'a fan', 'applause', 'paper rustling']),
    'sniff': ('a person sniffing', ['a sneeze', 'a cough', 'a gasp', 'wind blowing']),
    'huff': ('a person huffing out a breath', ['wind blowing', 'a cough', 'a sneeze', 'a whoosh']),
    'sigh': ('a person sighing', ['wind blowing', 'a cough', 'a person snoring', 'a whoosh']),
    'strain': ('wood creaking under weight', ['a door creaking', 'a cat meowing', 'a violin', 'a squeaky toy']),
    'lid_creak': ('a door creaking', ['a cat meowing', 'a violin', 'a squeaky toy', 'a bird chirping']),
    'chairs': ('a chair dragged across the floor', ['a door creaking', 'an engine', 'a whoosh', 'thunder']),
    'laugh': ('a person laughing', ['a baby crying', 'a dog barking', 'a crowd cheering', 'a person coughing']),
    'baby_hmm': ('a baby', ['a squeaky toy', 'a cat meowing', 'a bird chirping', 'a dog whining']),
    'lab_beep': ('an electronic beep', ['a doorbell', 'a success chime', 'a bird chirping', 'a phone ringing']),
    'door_slam': ('a door slamming shut', ['a gunshot', 'a drum hit', 'a book dropped', 'a hand clap']),
    'door_slam_2': ('a door slamming shut', ['a gunshot', 'a drum hit', 'a book dropped', 'a hand clap']),
    'meter_1': ('a plucked string note', ['a doorbell', 'a phone ringing', 'a gunshot', 'a car horn']),
    'meter_2': ('a plucked string note', ['a doorbell', 'a phone ringing', 'a gunshot', 'a car horn']),
    'meter_3': ('a plucked string note', ['a doorbell', 'a phone ringing', 'a gunshot', 'a car horn']),
    # new for You've Changed
    'ring_pickup': ('a phone ringing once and picked up', ['an alarm clock', 'a doorbell', 'a bicycle bell', 'a bird chirping']),
    'dream_in': ('a dreamy rising harp glissando', ['a doorbell', 'a phone ringing', 'glass breaking', 'an error sound']),
    'dream_waves': ('gentle waves on a beach', ['wind blowing', 'rain', 'a car passing', 'static noise']),
    'dream_pop': ('a bubble popping', ['a gunshot', 'a door knock', 'a water drop', 'a mouse click']),
    'crickets': ('crickets chirping at night', ['wind blowing', 'rain', 'static noise', 'birds singing', 'a phone ringing']),
    'crickets_loop': ('crickets chirping at night', ['wind blowing', 'rain', 'static noise', 'birds singing', 'a phone ringing']),
    'curtains': ('a curtain drawn open', ['a door closing', 'wind blowing', 'a train passing', 'rain', 'a zipper']),
    'stage_1': ('a bell ding', ['a gong', 'glass breaking', 'a phone ringing', 'a car horn']),
    'stage_2': ('a bell ding', ['a gong', 'glass breaking', 'a phone ringing', 'a car horn']),
    'stage_3': ('a bell ding', ['a gong', 'glass breaking', 'a phone ringing', 'a car horn']),
    'stage_4': ('a bell ding', ['a gong', 'glass breaking', 'a phone ringing', 'a car horn']),
    'glitch': ('a digital glitch', ['static noise', 'a gunshot', 'a door knock', 'typing on a keyboard', 'a bird chirping']),
    'feature_chime': ('a new feature notification chime', ['a doorbell', 'glass breaking', 'a phone ringing', 'an error sound']),
    'toggle_on': ('a switch toggled on', ['a gunshot', 'a door knock', 'a bell', 'a bird chirping']),
    'spotlight': ('a big light switch thrown on', ['a gunshot', 'a door closing', 'a drum hit', 'a car door slamming']),
    'found': ('a search result found chime', ['a doorbell', 'glass breaking', 'a phone ringing', 'an error sound']),
    'loading': ('a computer loading, soft repeating blips', ['a clock ticking', 'a bird chirping', 'an alarm', 'a heartbeat', 'typing on a keyboard']),
    'chat_flurry': ('message notification sounds', ['a doorbell', 'a bird chirping', 'a phone ringing', 'glass breaking', 'an alarm', 'a slot machine']),
    'gavel_judge': ('a judge banging a gavel', ['a gunshot', 'a door knock', 'a hand clap', 'a drum hit']),
    'rewind': ('a reverse whoosh', ['an explosion', 'a gunshot', 'a car passing', 'a door closing']),
    'power_down': ('a machine powering down', ['a success chime', 'a slide whistle', 'a bomb falling', 'a car horn', 'an alarm']),
    'slump': ('a sad comic descending sting', ['a doorbell', 'a success chime', 'a phone ringing', 'an error sound']),
    'flip': ('a card flipped over', ['a gunshot', 'a door knock', 'a whoosh', 'a hand clap']),
    'stomp': ('heavy footsteps', ['a gunshot', 'a door knock', 'a drum beat', 'a heartbeat', 'clapping']),
    'frost': ('ice cracking', ['rain', 'frying bacon', 'glass breaking', 'paper crumpling', 'static noise']),
    'sofa_scrape': ('heavy furniture dragged across the floor', ['a door creaking', 'a car engine', 'a whoosh', 'thunder', 'a cow mooing']),
    'fade_shimmer': ('a magical shimmer fading away', ['wind blowing', 'rain', 'static noise', 'glass breaking']),
    'gasp': ('a person gasping in shock', ['a sneeze', 'a cough', 'wind blowing', 'a sigh', 'a whoosh']),
    'paper_tear': ('a sheet of paper torn in two', ['cloth tearing', 'a zipper', 'a whoosh', 'a gunshot', 'velcro']),
    'update_chime': ('a software update complete chime', ['a doorbell', 'glass breaking', 'a phone ringing', 'an error sound']),
    'lock': ('a small padlock clicking shut', ['a gunshot', 'a door knock', 'a bell', 'typing on a keyboard']),
    'zip': ('a zipper being pulled closed', ['a whoosh', 'paper tearing', 'a bird chirping', 'a door creaking', 'a ratchet']),
    'unroll': ('a paper scroll unrolling', ['wind blowing', 'a whoosh', 'paper tearing', 'rain', 'a snake hissing']),
    'crumple': ('paper being crumpled into a ball', ['rain', 'fire crackling', 'footsteps on gravel', 'applause', 'a whoosh']),
    'notif_flood': ('a phone flooded with notifications', ['a doorbell', 'a bird chirping', 'a phone ringing', 'glass breaking', 'an alarm', 'a slot machine']),
    'silent_click': ('a switch toggled off', ['a gunshot', 'a door knock', 'a bell', 'a bird chirping']),
    'sofa_sit': ('someone sinking into a sofa', ['a door creaking', 'a whoosh', 'footsteps', 'a gunshot']),
    'ring_once': ('a phone ringing', ['an alarm clock', 'a doorbell', 'a bicycle bell', 'a bird chirping']),
    'pickup': ('a small switch click', ['a gunshot', 'a door knock', 'a bell', 'a bird chirping']),
    'stomp_1': ('a heavy footstep', ['a gunshot', 'a door knock', 'a drum hit', 'a heartbeat']),
    'yawn': ('a person yawning', ['a cough', 'wind blowing', 'a dog barking', 'a person snoring', 'a whoosh']),
    'drum_roll': ('a snare drum roll', ['rain', 'applause', 'a helicopter', 'a motorbike', 'typing on a keyboard']),
    'throat_clear': ('a person clearing their throat', ['a dog barking', 'a sneeze', 'a gunshot', 'a door knock', 'a laugh']),
    'chalk': ('writing on a board with chalk', ['a zipper', 'paper tearing', 'rain', 'a whoosh', 'a snake hissing']),
    'chalk_stroke': ('a quick stroke of chalk on a board', ['a zipper', 'paper tearing', 'a whoosh', 'a gunshot', 'a door knock']),
    'chalk_x': ('two quick strokes of chalk on a board', ['a zipper', 'paper tearing', 'a whoosh', 'footsteps', 'a door knock']),
    'sad_note': ('a sad note', ['a doorbell', 'a success chime', 'a phone ringing', 'a happy chime']),
    'tiny_cannon': ('a tiny toy cannon firing', ['a gunshot', 'a door knock', 'a water drop', 'a balloon popping']),
    'mobile_ring': ('a mobile phone ringtone ringing', ['a doorbell', 'an alarm clock', 'an old telephone ringing', 'a music box', 'a typewriter', 'a bird chirping', 'a success chime']),
    'mobile_ring_pickup': ('a mobile phone ringtone ringing', ['a doorbell', 'an alarm clock', 'an old telephone ringing', 'a music box', 'a typewriter', 'a bird chirping', 'a success chime']),
    'gavel_bang': ('a single wooden gavel bang', ['a typewriter', 'a door knock', 'a gunshot', 'a drum hit', 'a ratchet', 'a hand clap']),
    'warm_chord': ('a warm strummed harp chord', ['a doorbell', 'an error sound', 'a phone ringing', 'glass breaking']),
    # new for I Told One Person
    'track_ding': ('a pleasant notification ding', ['a doorbell', 'an alarm', 'a phone ringing', 'glass breaking', 'an error sound', 'a gong']),
    'whisper': ('a soft whoosh of breath', ['a snake hissing', 'static noise', 'rain', 'a gunshot', 'a door closing']),
    'vault_clunk': ('a heavy metal vault door slamming shut and locking', ['a gunshot', 'a drum hit', 'an explosion', 'thunder', 'a car door closing']),
    'vault_spin': ('a metal dial spinning fast, clicking', ['a clock ticking', 'a drum roll', 'typing on a keyboard', 'a rattlesnake', 'a helicopter']),
    'paper_flurry': ('papers flying and fluttering', ['applause', 'wind blowing', 'rain', 'fire crackling', 'a bird flapping its wings']),
    'tiptoe': ('a sneaky tiptoeing pizzicato tune', ['a clock ticking', 'a doorbell', 'footsteps', 'an error sound', 'a drum beat']),
    'organ_chord': ('a soft church organ chord', ['a synthesizer pad', 'an accordion', 'a harmonica', 'a choir singing', 'a car horn']),
    'bird_flutter': ('a small bird fluttering its wings and chirping', ['a record scratch', 'a squeaky toy', 'an alarm', 'a whistle', 'a mouse squeaking', 'a phone ringing']),
    'bird_tweet': ('a small bird chirping', ['a record scratch', 'a squeaky toy', 'an alarm', 'a whistle', 'a mouse squeaking', 'a phone ringing']),
    'vault_swing': ('a heavy whoosh of something large passing', ['an explosion', 'wind blowing', 'a car passing', 'thunder', 'a sigh']),
    'vault_slam': ('a heavy metal door slamming shut', ['a gunshot', 'a drum hit', 'an explosion', 'thunder', 'a car door closing']),
    'key_turn': ('a key turned in a lock', ['a gunshot', 'a door knock', 'typing on a keyboard', 'a clock ticking', 'coins jingling']),
    'ice_crack': ('ice cracking', ['rain', 'frying bacon', 'glass breaking', 'paper crumpling', 'static noise']),
    'engine_idle': ('a car engine starting and idling', ['a helicopter', 'a lawn mower', 'thunder', 'a drum roll', 'an airplane']),
    'van_door_slam': ('a car door slammed shut', ['a gunshot', 'a drum hit', 'a door knock', 'an explosion', 'a hand clap']),
    'coin_drop': ('a coin dropped on a table, spinning to rest', ['a bell', 'glass breaking', 'a phone ringing', 'keys jingling', 'a doorbell']),
    'wing_flutter': ('small wings fluttering', ['a record scratch', 'applause', 'paper rustling', 'a helicopter', 'a fan', 'wind blowing']),
    'scooter': ('a small motorbike driving past', ['a helicopter', 'a chainsaw', 'an airplane', 'a drum roll', 'rain']),
    'van_zoom': ('a car zooming away', ['an airplane', 'a helicopter', 'wind blowing', 'an explosion', 'a train passing']),
    'window_open': ('a window being opened', ['a door knock', 'a gunshot', 'footsteps', 'typing on a keyboard', 'a drawer']),
    'door_pop': ('a door being opened', ['a door knock', 'a gunshot', 'footsteps', 'typing on a keyboard', 'a window']),
    'street_open': ('windows and doors opening one after another', ['a door knock', 'footsteps', 'typing on a keyboard', 'gunshots', 'applause']),
    'drawer_lock': ('a drawer shut and locked with a key', ['a gunshot', 'a door knock', 'typing on a keyboard', 'a clock ticking', 'footsteps']),
    'shop_bell': ('a small bell jingling on a shop door', ['a doorbell', 'a phone ringing', 'an alarm', 'glass breaking', 'a gong']),
    'tumbleweed': ('a lonely desert wind howling', ['static noise', 'the sea', 'rain', 'fire crackling', 'a car passing']),
    'mirror_shimmer': ('a magical glassy shimmer', ['a doorbell', 'glass breaking', 'a phone ringing', 'wind blowing', 'an alarm']),
    'clock_spin': ('a fast spinning whoosh, time racing by', ['a drum roll', 'typing on a keyboard', 'rain', 'a helicopter', 'an explosion']),
    'boing': ('a cartoon boing', ['a car horn', 'a dog barking', 'a gunshot', 'a doorbell', 'an error sound']),
    'drawer_open': ('a drawer sliding open', ['a door knock', 'a gunshot', 'footsteps', 'typing on a keyboard', 'a car door']),
    'drawer_close': ('a drawer pushed shut', ['a door knock', 'a gunshot', 'footsteps', 'typing on a keyboard', 'a car door']),
    'toy_horn': ('a small car horn beeping twice', ['a duck quacking', 'a doorbell', 'a phone ringing', 'a trumpet', 'an alarm']),
}


def main():
    import sys
    only = set(sys.argv[1:])
    jobs = [{'key': k, 'op': 'match', 'path': os.path.join(ROOT, 'audio', 'sfx', k + '.flac'), 'query': q, 'alts': a}
            for k, (q, a) in CHECKS.items() if os.path.exists(os.path.join(ROOT, 'audio', 'sfx', k + '.flac')) and (not only or k in only)]
    jf = tempfile.mktemp(suffix='.json'); rf = jf + '.out'; json.dump(jobs, open(jf, 'w'))
    subprocess.run([EARSHOT_PY, os.path.join(ROOT, 'tools', 'ears.py'), jf, rf, '--threads', os.environ.get('EARSHOT_THREADS', '3')], check=True, capture_output=True)
    res = json.load(open(rf)); os.remove(jf); os.remove(rf)
    ck = os.path.join(ROOT, 'audio', 'sfx', 'check.json'); out = json.load(open(ck)) if (only and os.path.exists(ck)) else {}
    for k, r in res.items():
        s = r.get('summary', ''); q, alts = CHECKS[k]
        fc = dict((m.group(1), float(m.group(2).replace('<1', '0.5').replace('>99', '99.5'))) for m in
                  re.finditer(r"'([^']+)' ([<>]?\d+)%", s[s.find('Forced choice'):s.find('It sounds')] if 'Forced choice' in s else ''))
        mine = fc.get(q, 0.0); best_alt = max([v for kk, v in fc.items() if kk != q] or [0.0])
        z = r.get('z') if r.get('z') is not None else float((re.search(r'z ([+-]?\d+\.\d)', s) or [0, 0])[1])
        ok = (mine > best_alt and z >= 3) or (mine >= 60 and mine >= 2 * best_alt)
        out[k] = {'query': q, 'alts': alts, 'verdict': r.get('verdict'), 'z': z, 'forced_choice_pct': mine, 'best_alt_pct': best_alt,
                  'pass': bool(ok), 'summary': s}
        print(f"{k:15s} {'PASS' if ok else 'fail'}  z {z:+.1f}  {mine:5.1f}% vs {best_alt:5.1f}%  ({q})")
    json.dump(out, open(os.path.join(ROOT, 'audio', 'sfx', 'check.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
