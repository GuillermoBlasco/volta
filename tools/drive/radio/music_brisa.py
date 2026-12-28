"""Ràdio Brisa: ventilador, fingerstyle and a Sunday dance."""

from score2_band import R, clap, kick, plate, tap
from score3_band import Guitar, box, round_bass, skin, wooden


def rhythm(song, guitar, at, chord, pattern):
    """One character per sixteenth: full or light downstroke, upstroke, or a hand on the strings."""
    for i, stroke in enumerate(pattern.replace(' ', '')):
        t = (at + i / 4) * song.beat + R.normal(0, .003)
        if stroke == 'x':
            guitar.cover(t, .51)
        elif stroke != '.':
            guitar.strum(chord, t, {'D': .82, 'd': .52, 'u': .61}[stroke], up=stroke == 'u', ring=.68)


def fingers(song, guitar, at, chord, order):
    for i, string in enumerate(order):
        pitch = chord[string]
        guitar.pluck(string % len(chord), pitch, (at + i / 2) * song.beat + R.normal(0, .004), .68 if i % 3 == 0 else .52)


def hands(song, at, accents, low=False):
    for offset, strength in accents:
        song.hit('hands', clap(.7, low), at + offset, strength, -.26, .009)


def congas(song, at, hits):
    for offset, note, touch in hits:
        song.hit('drums', skin(note, .66, touch), at + offset, .76 if touch == 'tip' else 1, .32)


def rajoles(song):
    a = [(33, (45, 52, 57, 61, 66)), (30, (42, 49, 52, 57, 61, 66)),
         (35, (47, 54, 57, 62, 66)), (40, (40, 50, 56, 59, 66))]
    b = [(38, (50, 57, 61, 66)), (37, (49, 56, 59, 64, 68)), *a[2:]]
    call = [((.5, 76, .64), (1.25, 73, .22), (1.5, 71, .4), (2, 69, .8), (3.25, 73, .18), (3.5, 76, .3)),
            ((0, 78, .65), (.75, 76, .18), (1, 73, .3), (1.5, 69, 1.15), (3, 68, .25), (3.5, 69, .38)),
            ((0, 71, .31), (.75, 74, .44), (1.5, 78, .56), (2.25, 76, .2), (2.5, 74, .33), (3, 73, .7)),
            ((.25, 71, .2), (.5, 68, .31), (1, 66, .29), (1.5, 64, 1.12), (3.5, 68, .31))]
    turn = [((0, 69, .49), (.75, 73, .3), (1.5, 78, 1.23), (3, 76, .39)),
            ((.25, 73, .2), (.5, 71, .38), (1, 68, .18), (1.5, 64, 1.52)),
            ((0, 66, .61), (.75, 69, .45), (1.5, 71, .34), (2.5, 74, .71), (3.5, 73, .27)),
            ((0, 71, .47), (.75, 68, .26), (1.5, 71, .46), (2.5, 76, 1.18))]
    left, right = Guitar(song.seconds), Guitar(song.seconds, 108, 72)
    solo = Guitar(song.seconds, 106, 52)
    form = a * 3 + b * 2 + a * 3 + b
    for bar, (root, chord) in enumerate(form):
        at, i = bar * 4, bar % 4
        quiet = bar < 2 or 20 <= bar < 24
        if quiet:
            fingers(song, left, at, chord, (0, 2, 3, -1, 1, 2, -1, 3))
            right.strum(chord[-4:], at * song.beat, .67, spread=.057)
            if bar < 2:
                for offset, pitch, length in call[i][:4]:
                    solo.pluck(5, pitch, (at + offset) * song.beat, .74, .55 + length)
        else:
            rhythm(song, left, at, chord, 'D..u x.u. .uDu x.u.' if bar % 2 else 'D.u. x.ud .uD. x..u')
            for beat in (0, 2.5):
                song.hit('kick', box(.85), at + beat, loose=.002)
            hands(song, at, [(1, 1), (3, .92), (3.75, .48)] if i == 3 else [(1, 1), (3, .95)])
            next_root = form[(bar + 1) % len(form)][0]
            for beat, pitch, length in [(0, root, .72), (1.5, root + 7, .41), (2.5, root, .55), (3.5, next_root, .38)]:
                song.hit('bass', round_bass(pitch, length * song.beat), at + beat)
            congas(song, at, [(.75, 51, 'tip'), (1.75, 57, 'slap'), (2.25, 51, 'tip'), (3.5, 53, 'open')])
        if bar >= 2:
            song.sand(at, (.58, .92, .42, .78, .52, 1, .4, .77))
        if 4 <= bar < 20 or bar >= 24:
            if bar in (4, 12, 24, 32):
                song.hit('wash', plate(1.7, .5), at)
            phrasing = turn[i] if bar in range(12, 20) or bar >= 32 else call[i]
            if bar // 4 in (1, 4, 7):
                for offset, pitch, length in phrasing:
                    solo.pluck(5, pitch, (at + offset) * song.beat, .87, min(1.25, .48 + length))
            else:
                song.horn(at, phrasing, pan=.12)
                rhythm(song, right, at, chord, '..u. ..u. .u.d ..u.')
            if bar >= 28 or 12 <= bar < 16:
                song.keys(at + 1.5, chord[-3:], .32, pan=.2)
                song.keys(at + 2.75, chord[-3:], .47, pan=.2)
        elif bar in (21, 22, 23):
            song.horn(at, call[i][-2:], .71, .26)
    left.strum(a[0][1], song.end * song.beat, .91, spread=.052)
    right.strum((57, 61, 66, 69), song.end * song.beat, .9, spread=.042)
    song.put('guitar', left.sound(), 0, pan=-.44)
    song.put('guitar', right.sound(), 0, 1.08, .44)
    song.put('answer', solo.sound(), 0, pan=.21)
    song.levels['answer'] = -21.5
    song.horn(song.end, [(0, 69, 1.3)])
    song.put('bass', round_bass(33, 1.1), song.end)
    song.put('kick', box(), song.end)


def raval(song):
    e = (40, (40, 47, 50, 56, 59, 64))
    dm = (38, (50, 57, 62, 65))
    a = [e, (41, (41, 48, 53, 57, 60, 64)), dm, e]
    b = [(33, (45, 52, 57, 60, 64)), (31, (43, 50, 55, 59, 64)), dm, e]
    phrase = [((.5, 71, 1.1), (1.75, 72, .19), (2, 71, .42), (2.5, 68, .28), (3, 64, .75)),
              ((0, 65, .56), (.75, 69, .4), (1.5, 72, 1.48), (3.25, 71, .25), (3.5, 69, .4)),
              ((0, 74, .61), (.75, 72, .23), (1, 69, .32), (1.5, 65, .88), (3, 62, .7)),
              ((.5, 65, .22), (.75, 64, .25), (1, 62, .42), (1.5, 64, 1.7))]
    high = [((0, 76, 1.12), (1.5, 72, .24), (1.75, 71, .23), (2, 69, .78), (3.5, 72, .38)),
            ((0, 71, 1.62), (2.5, 67, .55), (3.25, 64, .52)),
            ((0, 65, .46), (.75, 69, .51), (1.5, 74, .75), (2.5, 76, .38), (3, 77, .77)),
            ((0, 76, 1.2), (1.5, 71, .46), (2, 68, .32), (2.5, 71, 1.13))]
    guitar, second = Guitar(song.seconds, 93, 14), Guitar(song.seconds, 114, 82)
    song.room = 1.55
    song.levels.update(lead=-23, guitar=-20, hands=-29, hat=-31, echo=-23)
    for bar, (root, chord) in enumerate(a * 2 + b * 2 + a + b + a):
        at, i = 4 * bar, bar % 4
        fingers(song, guitar, at, chord, (0, 2, -1, 1, -2, 2, 1, -1) if i % 2 else (0, -2, 2, -1, 1, -2, -1, 2))
        if bar < 4 or 16 <= bar < 20:
            for k, note in enumerate(chord[-3:]):
                second.pluck(3 + k, note + 12, (at + 2.5 + k / 4) * song.beat, .55)
        else:
            rhythm(song, second, at, chord, '..u. .uD. ..xu ..d.' if i != 3 else 'D... ..D. ..x. ..u.')
            for offset, note, length in [(0, root, 1.2), (1.5, root - 5, .82), (3, root, .67)]:
                song.hit('bass', round_bass(note, length * song.beat), at + offset)
            song.hit('kick', box(), at)
            song.hit('kick', box(), at + 2.75, .62)
            congas(song, at, [(.5, 53, 'tip'), (1.25, 55, 'open'), (2, 50, 'slap'), (2.5, 55, 'tip'), (3.5, 48, 'open')])
            hands(song, at, [(.75, .45), (2, 1), (3.5, .58)], True)
        if bar >= 2:
            song.sand(at, (1, .46, .74, .5, .88, .33, .71, .43), .024)
        if bar // 4 in (1, 2, 3, 5, 6):
            theme = phrase if bar // 4 in (1, 6) else high
            if 12 <= bar < 16:
                song.melody(at, theme[i], lambda m, d: wooden(m, .66), pan=.14, track='echo')
            else:
                song.flute(at, theme[i], pan=.13)
            if bar >= 20 or 8 <= bar < 12:
                song.keys(at + .33, chord[-3:], 2.2, pan=-.23)
    guitar.strum(e[1], song.end * song.beat, .84, spread=.085)
    second.strum((56, 59, 64, 68), song.end * song.beat, .57, spread=.065)
    song.put('guitar', guitar.sound(), 0, pan=-.36)
    song.put('guitar', second.sound(), 0, .83, .42)
    song.put('bass', round_bass(40, 1.1), song.end)


def vermut(song):
    a = [(31, (43, 50, 55, 59, 64)), (35, (47, 51, 57, 59, 66)),
         (40, (40, 47, 52, 55, 59, 64)), (38, (50, 57, 60, 66))]
    b = [(36, (48, 52, 57, 60, 67)), a[0], (33, (45, 52, 55, 61, 64)), a[3]]
    riff = [(71, 76, 74, 67, 69, 71), (71, 75, 78, 69, 66, 63), (64, 67, 71, 76, 74, 71), (69, 72, 74, 69, 66, 69)]
    horns = [((0, 72, .38), (.75, 76, .37), (1.5, 79, .84), (3, 76, .6)),
             ((.5, 74, .34), (1, 71, 1.4), (3, 67, .58)),
             ((.5, 69, .35), (1, 73, .4), (1.5, 76, .68), (2.5, 79, .32), (3, 76, .71)),
             ((0, 74, .27), (.75, 72, .3), (1.5, 69, .44), (2.5, 66, .43), (3.5, 69, .36))]
    guitar = Guitar(song.seconds, 102, 9)
    song.levels.update(answer=-22, hands=-26, keys=-23)
    for bar, (root, chord) in enumerate(a * 3 + b * 2 + a * 2 + b * 2 + a):
        at, i = 4 * bar, bar % 4
        bridge = bar // 4 in (3, 4, 7, 8)
        rhythm(song, guitar, at, chord, 'D..u .uD. x.u. D.xu' if not bridge else 'D.u. .uD. .uD. ..xu')
        if bar >= 4 and not 20 <= bar < 24:
            for offset, pitch in [(0, root), (.75, root + 12), (1.5, root + 7), (2.75, root), (3.5, root + 7)]:
                song.hit('bass', round_bass(pitch, .21, .78), at + offset)
            for offset in (0, 1.5, 2.75):
                song.hit('kick', kick(), at + offset, loose=.002)
            song.hit('snare', tap(), at + 1)
            song.hit('snare', tap(), at + 3)
            song.sand(at, (.45, .92, .51, .87, .35, 1, .38, .94))
        hands(song, at, [(0, 1), (1.5, .84), (3, 1)] if i % 2 else [(.5, .44), (1, 1), (2, .75), (3.5, .65)])
        if i == 3:
            congas(song, at, [(2 + j * .25, pitch, 'open') for j, pitch in enumerate((58, 60, 58, 55, 53, 55, 50))])
        if bar >= 8:
            for offset in (.5, 1.75, 2.5, 3.5):
                song.keys(at + offset, chord[-3:], .24, .69 if offset == 1.75 else 1, -.21)
        if bridge:
            song.horn(at, horns[i], pan=.13)
            if bar // 4 in (4, 8):
                song.horn(at, [(t, m - 12, d) for t, m, d in horns[i]], .65, -.19, 'answer')
        elif bar < 20 or bar >= 24:
            for j, pitch in enumerate(riff[i]):
                offset = (0, .5, 1.25, 1.75, 2.5, 3)[j] if bar < 8 else (.25, .75, 1.5, 2.5, 3, 3.5)[j]
                song.hit('answer', wooden(pitch, .65), at + offset, 1 if j % 3 == 0 else .81, .34)
    guitar.strum(a[0][1], song.end * song.beat, .91, spread=.04)
    song.put('guitar', guitar.sound(), 0, pan=-.31)
    song.put('bass', round_bass(31, .87), song.end)
    song.horn(song.end, [(0, 67, .54), (.75, 71, .29), (1.5, 67, .95)])
    song.put('kick', kick(), song.end)
    song.put('hands', clap(), song.end + 1.5)


BRISA = [('Rajoles de Gràcia', 'rajoles', 112, 36, rajoles),
         ('Aire del Raval', 'raval', 98, 28, raval),
         ('Vermut de diumenge', 'vermut', 128, 40, vermut)]
