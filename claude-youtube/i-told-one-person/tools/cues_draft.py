"""Write audio/cues_draft.json: I Told One Person's beds and cues on the narration clock, drafted from design/SEQUENCES.md
and anchored to spoken words (audio/vo/words.json), so the mix can be built before the Engine's cue sheet exists.
(You've Changed's tool, re-written for this video; the cue names follow the ones the Engine's film/seq/*.js use, so one
sound map serves both.)

  python3 tools/cues_draft.py          -> audio/cues_draft.json (the same shape as out/cuesheet.json)

The shape is the engine's cue-sheet dump (tools/cuesheet.js): {total, seqs:[{id,title,start,end}], beds:[{seq,name,t0,t1,p}],
cues:[{seq,name,t,x,word,p}], silences:[{seq,t0,t1}], ducks:[{seq,t0,t1,level}]}, in global seconds; x is the source across
the frame (0 left, 0.5 centre, 1 right). tools/build_mix.py reads out/cuesheet.json when it exists and this draft
otherwise. Every time below is a phrase looked up in words.json near the time SEQUENCES.md gives (so a re-timed take
re-times the draft), plus an offset in seconds. Whisper's word starts are good and its word ends run late, so the story's
sounds that land in a pause carry p.after_speech (build_mix.py moves them to the narration's own pause after the word). The
music's variations and stop-downs are the sound map's timeline, not this file: here the music is one bed per chapter.
"""
import json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(ROOT, 'audio', 'vo', 'words.json')))['words']
NORM = [re.sub(r"[^a-z0-9']", '', w['w'].lower()) for w in W]
NARR = os.path.join(ROOT, 'out', 'vo', 'narration.wav')
END = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', NARR]))  # 206.5 s
TOTAL = round(END + 8.0, 1)                           # the 8 s end screen: 214.5 s

SEQS = [('Q01', 'Just one person'), ('Q02', 'How a secret travels'), ('Q03', 'The bedroom'), ('Q04', 'The sister and the church'),
        ('Q05', 'The secret changes'), ('Q06', 'Who is the villain?'), ('Q07', 'Three steps'), ('Q08', 'Six months later'),
        ('END', 'End screen')]


def hit(phrase, near):
    p = [re.sub(r"[^a-z0-9']", '', x.lower()) for x in phrase.split()]
    hits = [i for i in range(len(W) - len(p) + 1) if NORM[i:i + len(p)] == p]
    if not hits: raise SystemExit(f'phrase not found: {phrase!r}')
    i = min(hits, key=lambda i: abs(W[i]['t0'] - near))
    if abs(W[i]['t0'] - near) > 4: raise SystemExit(f'{phrase!r} is at {W[i]["t0"]}, not near {near}')
    return i, len(p)


def at(phrase, near, off=0.0):
    """t0 of the first word of `phrase` (words.json, punctuation ignored), the occurrence nearest `near`, plus off"""
    i, _ = hit(phrase, near); return round(W[i]['t0'] + off, 3)


def last_word(phrase, near, off=0.0):
    """t0 of the last word of `phrase` plus off"""
    i, n = hit(phrase, near); return round(W[i + n - 1]['t0'] + off, 3)


def main():
    st = {'Q01': 0.0, 'Q02': at('Let me show you', 13.4), 'Q03': at('That night', 38.28), 'Q04': at('The spouse calls', 56.78),
          'Q05': at('Destination', 79.52), 'Q06': at('So who is the villain', 118.2), 'Q07': at('So here is how', 144.36),
          'Q08': at('Six months later', 184.54), 'END': round(END, 3)}
    order = [s[0] for s in SEQS]
    seqs = [{'id': sid, 'title': title, 'start': st[sid], 'end': (st[order[k + 1]] if k + 1 < len(order) else TOTAL)}
            for k, (sid, title) in enumerate(SEQS)]
    seq_of = lambda t: [s['id'] for s in seqs if s['start'] <= t + 1e-6][-1]

    # ---- beds: the music under every chapter (the sound map's timeline picks the variation and the stop-downs) ----
    music_name = {'Q07': 'music_steady', 'Q08': 'music_close', 'END': 'music_close'}
    beds = [{'seq': s['id'], 'name': music_name.get(s['id'], 'music'), 't0': s['start'], 't1': s['end'], 'p': {}} for s in seqs]
    beds.append({'seq': 'Q03', 'name': 'crickets_loop', 't0': st['Q03'], 't1': at('It does not escape', 50.0), 'p': {}})   # the bedroom at night

    # ---- effects: (name, time, x on screen or None, params) ----
    C = []
    def add(name, t, x=None, **p): C.append((name, round(t, 3), x, p))

    # Q01 just one person
    add('whisper', at('told', 0.2, 0.05), 0.42)                                 # you whisper to the friend
    add('pop', at('just one', 2.1), 0.4)                                        # one finger up
    add('clock_tick', at('nine', 3.38), 0.5)                                    # the wall clock at 9:00
    add('clock_spin', at('six', 5.06), 0.5)                                     # its hands race to 6:00
    add('door', at('your uncle', 6.58, -0.2), 0.78)                             # the uncle comes in
    add('thumbs_up', at('ask', 7.44), 0.76)                                     # beaming, a thumbs-up
    add('frost', at('business going', 9.2, 0.1), 0.43)                         # you freeze
    add('sign_drop', at('business yet', 11.92), 0.5)                            # a sign with an empty name
    add('tumbleweed', last_word('business yet', 11.92), 0.78, after_speech=0.8) # a tumbleweed, in the stop-down

    # Q02 how a secret travels
    add('unroll', at('Let me show', 13.4, 0.05), 0.5)                           # the map unrolls
    add('pen_route', at('secret travels', 14.48), 0.5)                          # the dotted route
    for k, x in enumerate((0.32, 0.48, 0.62, 0.75, 0.86)): add('pop', at('travels', 14.78, -0.1 + 0.28 * k), x)   # five pins
    add('dream_in', at('start something', 17.88, -0.1), 0.43)                   # a thought bubble with a little shop
    add('peek', at('Nobody knows', 19.34, 0.1), 0.33)                           # the bathroom mirror
    add('shh', last_word('told your mirror', 21.58, 0.05), 0.69)                # the reflection's finger to its lips
    add('strain', at('heavy', 23.48), 0.5)                                      # the parcel, heavy in your arms
    add('thud', at('heavy', 23.48, 0.25), 0.5)
    add('phone_ring', at('call your best friend', 24.24), 0.75)                 # the split-screen call
    add('pickup', last_word('best friend', 24.76, 0.15), 0.75)
    add('vault_shut', last_word('I am a vault', 32.56), 0.5, after_speech=0.9)  # the vault door swings shut
    add('track_slide', at('Tracking update', 33.96), 0.66)                      # the tracking card
    add('track_ding', at('accepted', 34.9), 0.66)                               # stop 1: ACCEPTED
    add('catch', at('accepted', 34.9, 0.45), 0.22)                              # the parcel into the friend's hands
    add('stamp', at('100%', 36.5, 0.05), 0.83)                                  # the 100% seal

    # Q03 the bedroom
    for k in range(5): add('tick', at('little words', 41.62, 0.2 * k), 0.38 + 0.06 * k)   # five little words
    add('whisper', at('Just so you know', 43.28, 0.05), 0.51)                   # the friend whispers
    add('gasp', at('repeat', 44.84), 0.4, after_speech=0.5)                     # the spouse
    add('tiptoe', at('that is how every secret', 47.62), 0.57)                  # the parcel tiptoes out with a suitcase
    add('door', at('building', 49.2), 0.88)                                     # out of the bedroom door
    add('badge_pin', last_word('it is promoted', 51.26, 0.1), 0.47)             # PROMOTED, pinned
    add('fanfare_small', last_word('it is promoted', 51.26, 0.5), 0.5)          # the parcel stands proud
    add('track_slide', at('Tracking update', 52.82), 0.66)
    add('track_ding', at('bedroom', 54.52), 0.66)                               # stop 2: BEDROOM, 10:40 PM

    # Q04 the sister and the church
    add('phone_ring', at('calls her sister', 57.18), 0.75)                      # the call split
    add('pickup', last_word('calls her sister', 57.68, 0.4), 0.75)
    add('gasp', last_word('you are my sister', 60.62, 0.1), 0.75, after_speech=0.5)   # a hand to her mouth
    add('footsteps', at('Her sister is', 63.02, 0.1), 0.5, n=5)                 # into the church hall
    add('chairs', at('prayer group', 64.08), 0.5)                               # folding chairs
    add('hands_raise', at('Let us remember', 68.08, -0.1), 0.5)                 # the pastor's wife, arms raised
    add('amen_murmur', at('Pray for her', 71.38, 0.2), 0.5)                     # the group praying harder
    add('beam', at('being prayed', 74.54, -0.1), 0.22)                          # the glow of prayer finds you on the sofa
    add('warm_chord', at('prayed for', 74.72), 0.43)
    add('track_slide', at('Tracking update departed', 76.26), 0.66)
    add('track_ding', at('departed', 76.6), 0.66)                               # stop 3: DEPARTED

    # Q05 the secret changes
    add('arrows_scatter', at('Destination', 79.52), 0.75)                       # arrows going everywhere
    add('sign_swing', at('Now here is', 81.52, 0.05), 0.5)                      # a warning sign
    add('alarm_soft', at('warns', 82.78), 0.5)
    add('footsteps', at('The secret changes', 84.06), 0.36, n=8)                # the parcel walks the route
    for k, x in enumerate((0.45, 0.58, 0.72, 0.85)): add('grow', at('changes', 84.58, 0.18 + 0.61 * k), x)   # a bow, a second box, extra parts
    add('mobile_ring', at('Your phone rings', 87.22), 0.5)                      # Mum calling
    add('pickup', at('My dear', 89.58, -0.2), 0.5)
    add('bird', at('A bird', 95.4, 0.05), 0.37, after_speech=0.8)               # the bird flutters across, in the stop-down
    add('track_slide', at('Tracking update out', 96.74), 0.66)
    add('scooter', at('Tracking update out', 96.74, 0.3), 0.22)                 # the parcel on a delivery scooter
    add('track_ding', at('out for delivery', 97.16), 0.66)                      # stop 4: OUT FOR DELIVERY
    add('tick', at('quit your job', 100.94), 0.52)
    add('box_open', at('bought a shop', 102.52, -0.15), 0.68)                   # a shop pops out of the parcel
    add('pop', at('shop', 102.82), 0.6)
    add('ring_sparkle', at('marrying', 104.5, 0.1), 0.76)                       # a wedding ring
    add('boing', last_word('marrying the supplier', 105.02, 0.1), 0.68)         # the supplier with his crate
    add('paper', at('You wanted', 106.18, 0.1), 0.57)                           # a tiny note: QUIT JOB
    add('grow', at('bedroom and the church', 110.22, 0.3), 0.47)                # each stop adding its piece
    add('grow', at('church you got', 110.88, 0.3), 0.68)
    add('pop', at('a shop and a husband', 111.56, 0.16), 0.68)
    add('ring_sparkle', at('husband', 112.36), 0.68)
    add('track_slide', at('Tracking update delivered', 113.78), 0.66)
    add('track_ding', at('delivered', 114.14), 0.66)                            # stop 5: DELIVERED
    add('stamp', at('changed in transit', 116.0, 0.05), 0.67)                   # CONTENTS CHANGED

    # Q06 who is the villain?
    add('camera_shutter', at('So who is', 118.2, 0.05), 0.5)                    # the line-up wall
    add('sting_1', at('villain', 119.16), 0.5)
    for k, x in enumerate((0.17, 0.34, 0.5, 0.66, 0.83)): add('shrug', at('Nobody? Look', 120.38, 0.12 * k), x)   # each one shrugs
    for k, x in enumerate((0.17, 0.34, 0.5, 0.66, 0.83)): add('halo_ting', at('Nobody lied', 122.16, 0.2 + 0.6 * k), x)   # innocent
    for k, x in enumerate((0.25, 0.41, 0.58, 0.74)): add('whisper', at('Everyone just told', 125.64, 0.98 * k), x)   # the chain of whispers
    for k, x in enumerate((0.23, 0.4, 0.56, 0.73, 0.89)): add('pop', at('Every person believes', 129.78, 0.1 + 0.22 * k), x)   # LAST STOP signs
    add('window_open', at('tells one person', 133.94), 0.31, n=12, spread=3.9)  # windows and doors popping open along the street
    add('chatter', at('the whole street', 136.46), 0.5)                         # neighbours peeking
    add('drum_roll', at('And the plot twist', 138.48), 0.5)
    add('van_doors', at('shipped', 142.2), 0.47)
    add('van_zoom', at('Express', 143.18), 0.73)                                # the EXPRESS van zooms off (the music stops on the word)

    # Q07 three steps
    add('hand_up', at('stop it', 145.44), 0.22)
    for k, x in enumerate((0.47, 0.65, 0.83)): add('tile', at('Three steps', 146.4, 0.13 * k), x)   # three step cards
    for ph, nr in (('1. Tell', 147.68), ('2. Before', 156.82), ('3. If', 166.22)): add('card_slide', at(ph, nr, -0.1), 0.6)
    add('car_pass', at('ride', 152.68, -0.4), 0.68)                             # the PLAN scroll thumbing a ride
    add('page_flip', at('A result', 153.48, 0.05), 0.5)                         # the newspaper
    add('ding', last_word('yours to share', 155.8), 0.5, after_speech=0.6)
    add('lights_on', at('reached everyone', 160.72), 0.5, n=10, spread=1.44)    # every window lit
    add('drawer_open', at('the answer is no', 162.86, 0.06), 0.65)
    add('drawer_close', at('Keep it', 165.42, 0.15), 0.65)                      # the parcel locked in a drawer
    add('lock', at('Keep it', 165.42, 0.34), 0.65)
    add('scales_creak', at('choose a person', 169.24, 0.2), 0.5)                # balanced scales at zero
    add('ding', at('from it', 171.92, 0.04), 0.5)
    add('vault_spin', at('too fast', 175.26, -0.05), 0.63)                      # the vault door spinning open far too easily
    add('vault_open', at('fast', 175.68), 0.63)
    add('papers', at('fast', 175.68, 0.1), 0.63)                                # papers flying
    add('warm_chord', at('This stops with you', 178.12), 0.4)
    add('sparkle', at('truth', 182.4), 0.52)                                    # the listener's eyes sparkle
    add('gulp', at('mouth', 183.22), 0.52)

    # Q08 six months later
    add('calendar_flips', at('Six months', 184.54, 0.1), 0.5)
    add('warm_chord', at('you are standing', 185.74), 0.5)
    add('door', at('first customer', 188.4, -0.04), 0.78)                       # the shop door
    add('shop_bell', at('first customer', 188.4, 0.06), 0.78)
    add('footsteps', at('customer walks', 188.68), 0.68, n=4)
    add('coins', at('until you were', 192.0), 0.52)
    add('ka_ching', last_word('you were ready', 192.88, 0.2), 0.52, after_speech=0.6)
    add('track_slide', at('Tracking update. Status', 194.38), 0.66)
    add('snore', at('Status', 195.58, -0.4), 0.22)                              # the parcel asleep: nothing to do
    add('track_ding', at('Nothing to track', 196.18), 0.66)                     # NOTHING TO TRACK
    add('typing', at('tell me in the comments', 197.9, 0.1), 0.5)               # a comment bubble
    add('notify', at('traveled', 201.42), 0.78)
    add('tiptoe', at('Mine did not', 202.56), 0.68)                             # the parcel sneaks out of frame
    add('whoosh', at('video', 204.14), 0.05)
    add('wave', at('See you in', 205.22), 0.5)
    add('wave', round(END + 1.6, 3), 0.17)                                      # the end screen

    cues = []
    for n, t, x, p in sorted(C, key=lambda c: c[1]):
        k = min(range(len(W)), key=lambda i: abs(W[i]['t0'] - t))
        cues.append({'t': t, 'name': n, 'seq': seq_of(t), 'x': x, 'word': W[k]['w'], 'word_t': W[k]['t0'], 'p': p})
    sheet = {'about': 'audio/cues_draft.json, written by tools/cues_draft.py from design/SEQUENCES.md until the Engine writes out/cuesheet.json',
             'total': TOTAL, 'narration_end': W[-1]['t1'], 'seqs': seqs, 'beds': beds, 'cues': cues, 'silences': [], 'ducks': []}
    json.dump(sheet, open(os.path.join(ROOT, 'audio', 'cues_draft.json'), 'w'), indent=1)
    close = [(a['name'], a['t'], b['name'], b['t']) for a, b in zip(cues, cues[1:]) if b['t'] - a['t'] < 0.15]
    names = {}
    for c in cues: names[c['name']] = names.get(c['name'], 0) + 1
    print(f"{TOTAL} s, {len(seqs)} seqs, {len(beds)} beds, {len(cues)} cues -> audio/cues_draft.json")
    print('cues: ' + ' '.join(f'{k}({v})' for k, v in sorted(names.items())))
    if close: print('closer than 150 ms:', close)


if __name__ == '__main__':
    main()
