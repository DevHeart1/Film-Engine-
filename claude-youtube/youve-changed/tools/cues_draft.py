"""Write audio/cues_draft.json: You've Changed's beds and cues on the narration clock, drafted from design/SEQUENCES.md
and anchored to spoken words (audio/vo/words.json), so the mix can be built before the Engine's cue sheet exists.
(Firstborn's tool, re-written for this video.)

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
END = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', NARR]))  # 270.6 s
TOTAL = round(END + 8.0, 3)                           # the 8 s end screen: 278.6 s

SEQS = [('Q01', 'You said no'), ('Q02', 'The old you'), ('Q03', 'Stage 1: shock'), ('Q04', 'Stage 2: guilt'),
        ('Q05', 'Stage 3: the committee'), ('Q06', 'Stage 4: the verdict'), ('Q07', 'What it means'), ('Q08', 'The four groups'),
        ('Q09', 'Yes, you changed'), ('Q10', 'Three steps'), ('Q11', 'One boundary'), ('END', 'End screen')]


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
    st = {'Q01': 0.0, 'Q02': at('First, meet', 22.7), 'Q03': at('Stage 1', 64.1), 'Q04': at('Stage two', 74.5),
          'Q05': at('Stage three', 91.3), 'Q06': at('And now, stage four', 104.9), 'Q07': at('So what does', 125.5),
          'Q08': at('Two weeks later', 156.7), 'Q09': at('So yes, you changed', 195.3), 'Q10': at('Now, how do you', 207.2),
          'Q11': at('So, one boundary', 250.8), 'END': round(END, 3)}
    order = [s[0] for s in SEQS]
    seqs = [{'id': sid, 'title': title, 'start': st[sid], 'end': (st[order[k + 1]] if k + 1 < len(order) else TOTAL)}
            for k, (sid, title) in enumerate(SEQS)]
    seq_of = lambda t: [s['id'] for s in seqs if s['start'] <= t + 1e-6][-1]

    # ---- beds: the music under every chapter (the sound map's timeline picks the variation and the stop-downs) ----
    beds = [{'seq': s['id'], 'name': 'music', 't0': s['start'], 't1': s['end'], 'p': {}} for s in seqs]

    # ---- effects: (name, time, x on screen or None, params) ----
    C = []
    def add(name, t, x=None, **p): C.append((name, round(t, 3), x, p))
    # chapter turns: a soft whoosh where no other sound marks the turn (the stages have their meter dings)
    for q in ('Q02', 'Q09', 'Q11'): add('whoosh', st[q] - 0.1)
    for q in ('Q07', 'Q10'): add('whoosh', st[q] - 0.1, gain_db=-4)

    # Q01 you said no
    for ph, nr, x in (('everyone', 3.5, 0.2), ('saying', 4.1, 0.8), ('two words', 4.8, 0.3), ('words', 5.2, 0.7)):
        add('pop', at(ph, nr), x)                                                # the cameos pop in, each with a bubble
    add('flip', at("You've changed", 6.5))                                       # every bubble shows it at once
    add('timer', at('Stay with me', 8.3), 0.7)                                   # a timer
    add('yes_dark', last_word("everybody's yes", 12.6), 0.5)                     # the YES button on his chest goes dark
    add('page_flip', at('really means', 15.5))                                   # the dictionary card
    for k, x in enumerate((0.3, 0.5, 0.7)): add('card_land', at('three steps', 17.3, 0.25 * k), x)   # three step tiles
    add('whoosh_2', at('And stage four', 19.5))                                  # the four-step meter slides in
    add('stage_4', at('four gets everyone', 20.8))                               # stage 4 flashes red

    # Q02 the old you
    add('ring_pickup', last_word('pick up on the first ring', 28.6), 0.6, after_speech=0.6)        # one ring, answered at once
    add('clock_tick', at('Eleven at night', 31.9), 0.75)                         # the bedroom clock at 11:00
    add('dream_in', at('Were you sleeping', 33.5, 0.3), 0.6)                     # asleep, a dream bubble
    add('dream_waves', at('beach', 36.3), 0.62)                                  # the beach in the dream
    add('dream_pop', at('no, no', 38.3), 0.6)                                    # he jolts upright, the dream pops
    add('whoosh_2', at('Great. I have', 40.9))                                   # the split-screen call
    add('door', at('That is how', 44.5), 0.8)                                    # the big problem at his front door
    add('stomp', at('big problem', 45.1), 0.72)                                  # it walks in
    add('thud', at('moving into your house', 46.8, 0.6), 0.6)                    # and unpacks
    add('page_flip', at('months', 50.1)); add('page_flip', at('months', 50.1, 0.35))   # the calendar flipping
    add('counter_tick', at('until', 50.4), 0.65); add('counter_tick', at('request number', 51.2), 0.65)
    add('counter_land', at('17', 52.0), 0.65)                                    # the counter lands on 17
    add('deflate', at('tired', 54.2), 0.5)                                       # he slumps
    add('tick_count', last_word('Seven words', 56.2, 0.45), 0.5, n=7, gap=0.13)  # seven small ticks
    add('sparkle', at("I can't do that", 57.9, -0.15), 0.5)                      # New You: upright, the sweat gone
    add('freeze', at('Sorry', 59.46, 0.5))                                       # everything freezes after "Sorry."
    add('crickets', at('Silence', 61.2, 0.15))                                   # "Silence." ... crickets
    add('curtains', at('show begins', 62.6, -0.1))                               # the theatre curtains open

    # Q03 stage 1: shock
    add('stage_1', last_word('Stage 1', 64.1), after_speech=0.6)                                   # the meter lights 1
    add('gasp', last_word('Shock', 65.06), 0.7, after_speech=0.5)                                  # the asker, jaw dropped
    add('glitch', at('hack', 67.6), 0.35)                                        # a hacker skull over his phone
    add('feature_chime', last_word('seen this feature', 72.6), 0.45, after_speech=0.6)             # the NEW FEATURE pop-up
    add('toggle_on', last_word('seen this feature', 72.6, 0.55), 0.45)           # the No toggle switches on

    # Q04 stage 2: guilt
    add('stage_2', last_word('Stage two', 74.5), after_speech=0.6)
    add('spotlight', at('After everything', 76.3, -0.2), 0.62)                   # a spotlight on the guilt aunty
    add('swoon', at('chai', 78.7), 0.62)                                         # she sways, about to faint
    add('typing', at('search your memory', 82.2), 0.5, n=8)                      # the search bar typing
    add('loading', last_word('search your memory', 82.2, 0.3), 0.5)              # a loading bar
    add('found', at('one lift', 83.7), 0.5)                                      # one result
    add('stamp', last_word('in 2016', 84.3), 0.55, after_speech=0.6)                               # stamped 2016
    add('shrink', at('still feel guilty', 86.8), 0.5)                            # he shrinks anyway
    add('vibes', at('vibes', 89.1), 0.65)                                        # the VIBES meter in the red
    add('tray', at('not evidence', 89.6, 0.3), 0.35)                             # the empty evidence tray

    # Q05 stage 3: the committee
    add('stage_3', last_word('Stage three', 91.3), after_speech=0.6)
    add('chat_flurry', at('group chat', 93.4), 0.5)                              # the family group chat, messages flying
    add('chairs', at('We are just worried', 96.2, -0.3), 0.4)                    # the committee at the table
    for k, x in enumerate((0.3, 0.5, 0.7)): add('glasses', at('counselor', 99.3, 0.2 * k), x)   # glasses on
    add('clipboard', at('counselor', 99.3, 0.7), 0.5)                            # clipboards up
    add('snore', last_word('I sleep', 103.4), 0.5, after_speech=0.8)                               # asleep, peaceful, a soft z

    # Q06 stage 4: the verdict
    add('stage_4', last_word('stage four', 105.5), after_speech=0.6)
    add('whoosh', at('The verdict', 106.6))                                      # the courtroom
    add('gavel', last_word("You've changed", 108.1), 0.5, after_speech=0.6)                        # the gavel
    add('unroll', at('reading your sentence', 110.4), 0.5)                       # a scroll unrolls
    add('freeze', at('But notice something', 112.2))                             # freeze, pull back
    add('rewind', at('Nobody said that', 113.8, -0.2))                           # the flashbacks
    add('coins', at('lending money', 114.8, 0.3), 0.6)                           # Old You handing over money
    add('phone_ring', at('answering calls', 117.3), 0.6)                         # calls at two in the morning
    add('whoosh_2', at('Only when you said no', 119.7, -0.1))                    # back to New You
    add('atm_beep', at('The ATM', 123.24, 0.1), 0.6)                             # the ATM's screen
    add('power_down', last_word('went offline', 123.96), 0.6, after_speech=0.8)                    # OUT OF SERVICE
    add('groan', last_word('went offline', 123.96, 0.75), 0.45)                  # the family queue groans and slumps

    # Q07 what it means
    add('card_land', at('Let me translate', 127.9, 0.3), 0.5)                    # the TRANSLATE card
    for ph, nr in (('means', 130.3), ('means', 135.0), ('Means', 139.3)): add('flip', at(ph, nr), 0.6)   # each bubble flips to its meaning
    add('flip', at('changed the rules', 149.8, 0.4), 0.4)                        # the RULES board changes
    add('memo', last_word('sent no memo', 151.0), 0.7, after_speech=0.6)                           # the MEMO envelope in his outbox

    # Q08 the four groups
    add('page_flip', at('Two weeks later', 156.7))                               # the calendar card
    for k, x in enumerate((0.2, 0.4, 0.6, 0.8)): add('card_land', at('four groups', 159.3, 0.22 * k), x)   # the board's four zones
    add('thumbs_up', last_word('the quick adjusters', 161.7, 0.3), 0.4)          # thumbs up
    add('huff', last_word('the Sulkers', 166.3), 0.6, after_speech=0.6)                            # back turned, arms folded
    add('frost', at('Cold shoulder', 167.3, 0.3), 0.6)                           # frost on his shoulder
    add('notify', at('dramatic status', 168.6, 0.4), 0.5)                        # the status screen
    add('sofa_scrape', last_word('move that sofa', 172.3), 0.6, after_speech=0.6)                  # the sofa carried away
    add('fade_shimmer', at('the disappearers', 174.3), 0.4)                      # the cousin fading out
    add('last_seen', at('It stings', 175.8, -0.2), 0.6)                          # a "last seen" screen
    add('strings', at('attached', 179.1), 0.5)                                   # strings tied to the favours
    add('stamp', last_word('you finally canceled', 184.2), 0.5, after_speech=0.8)                  # SUBSCRIPTION CANCELLED
    add('door_creak', at('the secret group', 187.2), 0.7)                        # the doorway silhouette
    add('message', at('text you privately', 188.8), 0.6)                         # a private message
    add('stamp_yes', last_word('gave somebody permission', 192.9), 0.5, after_speech=0.8)          # PERMISSION GRANTED
    add('sparkle', last_word('gave somebody permission', 192.9, 0.9), 0.7)       # the silhouette steps into the light

    # Q09 yes, you changed
    add('stand_tall', at('So yes, you changed', 195.3, 0.9), 0.5)                # New You standing taller
    add('strain', at('carry everything', 199.0), 0.4)                            # Old You bent under the pile
    add('pile_topple', at('growth looks like', 200.8), 0.4)                      # the pile falls away
    add('gasp', last_word('looks like betrayal', 201.4, 0.3), 0.65)              # the cameos gasp
    add('paper_tear', last_word('the old deal', 203.1), 0.5, after_speech=0.6)                     # THE OLD DEAL torn
    add('update_chime', at('Update installed', 204.1, 0.4), 0.5)                 # UPDATE INSTALLED
    add('lock', last_word('do not restart me', 206.0), 0.6, after_speech=0.6)                      # the restart button locked

    # Q10 three steps
    add('cloud', last_word('starting a war', 209.5), 0.5, after_speech=0.6)                        # the tiny war puffed away
    for k, x in enumerate((0.3, 0.5, 0.7)): add('card_land', at('Three steps', 210.6, 0.3 + 0.25 * k), x)
    for ph, nr in (('One. Start kind', 211.9), ('Two. Say the line', 215.1), ('Three, stop talking', 218.6)): add('whoosh_2', at(ph, nr))
    add('pop', at("I can't do that", 217.0), 0.55)                               # the speech bubble with the line
    add('zip', last_word('stop talking', 219.6), 0.5, after_speech=0.6)                            # he zips his mouth
    add('unroll', at('No essay', 222.1, 0.6), 0.5)                               # the apology scroll unrolls off the frame
    add('crumple', last_word('paragraph apology', 223.8), 0.5, after_speech=0.6)                   # and is crumpled
    add('pop', at('extra sentence', 225.5), 0.4); add('pop', at('invitation', 226.7), 0.6)   # bubbles become INVITATION cards
    add('chairs', last_word('to negotiate', 227.4), 0.7, after_speech=0.6)                         # the asker pulls up a negotiating chair
    add('swell', at('gets louder', 230.2), 0.5)                                  # the volume meter rising
    add('button_mash', at('try it harder', 235.0), 0.65, n=5, gap=0.16)          # pressing the button harder and harder
    add('notif_flood', at('More calls', 236.2), 0.5)                             # calls, guilt and voice notes flood in
    add('loading', at('struggling to load', 242.1), 0.5)                         # the spinner stuck on OLD YOU
    add('cross', last_word('Not your mother', 245.7), 0.4, after_speech=0.6)                       # Mum crossed out
    add('cross', last_word('Not your boss', 246.6), 0.6, after_speech=0.6)                         # the boss crossed out
    add('pop', at('safest no', 248.3), 0.5)                                      # declining a free sample

    # Q11 one boundary
    add('line_draw', at('one boundary', 251.7, 0.3), 0.5)                        # one line on the ground
    add('silent_click', last_word('on silent', 257.16), 0.5, after_speech=0.6)                     # the phone flips to silent
    add('sofa_sit', last_word('on silent', 257.16, 0.75), 0.45)                  # he leans back on the sofa
    add('sigh', last_word('say finally', 258.42), 0.45, after_speech=1.2)                          # a contented sigh
    add('pop', at('what is the funniest', 262.0), 0.6)                           # the comment bubble
    for k in range(3): add('jar', at('I am collecting them', 267.4, 0.35 * k), 0.6)   # comment cards into a jar
    add('pop', at('See you in the next one', 269.5, 0.4), 0.45, gain_db=-2)      # a wave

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
