"""Moll Vell: a small jazz room, a dub session and a bossa by the sea."""

import numpy as np

from score2_band import HORN, both, bump, ease, hp, hz, kick, lp, modal, once, plate, sec, swish, tap, upright
from score3_band import Guitar, deep, rhodes, round_bass, skin


@once
def vibes(pitch, d):
    t = sec(d + .43)
    tines = modal(hz(pitch), ((1, 1, 3.2), (4.013, .17, .81), (9.13, .065, .32)), d + .43, .23, 2350)
    return tines * (.85 + .15 * np.cos(29 * t)) * (1 - ease((t - d) / .42))


def cafe(song):
    a = [((41, 44, 43, 42), (51, 56, 60, 67)), ((34, 38, 41, 40), (50, 56, 60, 67)),
         ((39, 43, 46, 37), (50, 55, 58, 65)), ((36, 39, 43, 40), (51, 55, 58, 62))]
    b = [((32, 36, 39, 38), (55, 60, 63, 70)), ((37, 41, 44, 38), (53, 59, 63, 68)),
         ((39, 38, 36, 35), (55, 58, 62, 65)), ((36, 40, 43, 40), (52, 58, 61, 67))]
    verse = [((.65, 67, .27), (1, 68, 1.24), (2.65, 72, .29), (3, 75, .68)),
             ((0, 74, .44), (.66, 72, .28), (1, 68, .47), (1.66, 65, 1.27)),
             ((.66, 62, .29), (1, 63, .37), (1.65, 67, .24), (2, 70, .31), (2.65, 74, 1.04)),
             ((.66, 72, .31), (1, 67, 1.72), (3.66, 64, .29))]
    bridge = [((0, 63, .38), (.66, 67, .29), (1, 70, .44), (1.66, 72, 1.47)),
              ((0, 71, .42), (.66, 68, .25), (1, 65, 1.4), (3, 63, .69)),
              ((.66, 62, .25), (1, 65, .34), (1.66, 70, .26), (2, 74, 1.34)),
              ((0, 73, .42), (.66, 70, .29), (1, 67, .47), (1.66, 64, 1.63))]
    mute = both(hp(250), bump(1420, .66, 4), lp(5100))
    ride = plate(.64, .33, low=2400)
    song.room = .89
    song.levels.update(lead=-22, answer=-22, bass=-21.5, kick=-27, keys=-23, snare=-30, hat=-30)
    for bar, (walk, chord) in enumerate(a * 3 + b * 2 + a * 2):
        at, i = bar * 4, bar % 4
        if bar == 27:
            walk, chord = a[1]
        solo = 12 <= bar < 16
        for k, pitch in enumerate(walk):
            if bar >= 4 and not solo:
                song.hit('bass', upright(pitch, song.beat * .82), at + k)
            elif k % 2 == 0:
                song.hit('bass', upright(pitch, song.beat * 1.41), at + k)
            if solo:
                continue
            song.hit('hat', ride, at + k, .65 if k % 2 == 0 else .97, .35)
            if k % 2:
                song.hit('hat', ride, at + k + .66, .53, .35)
                song.hit('snare', tap(), at + k + .022, 1, -.28)
            elif bar >= 4:
                song.hit('kick', kick(), at + k)
        for off, length in ([(.66, .39), (2, 1.12)] if i % 2 else [(0, 1.18), (1.66, .32), (3.66, .23)]):
            song.keys(at + off, chord, length, .49 if solo else 1, -.36)
        if bar // 4 in (1, 4, 5):
            song.horn(at, bridge[i] if 16 <= bar < 20 else verse[i], pan=.12, tone=mute)
        elif bar < 4 or 12 <= bar < 16:
            song.melody(at, bridge[i] if bar >= 12 else verse[i], rhodes, pan=.12, track='answer')
        else:
            line = verse[i] if bar < 24 else [(0, chord[-1], .61), (1.66, chord[-2], .33), (2.66, chord[-3], .94)]
            song.melody(at, line, vibes, pan=.22, track='echo')
        if bar % 4 == 3:
            song.hit('wash', swish(.6), at + 3, pan=-.36)
            for k in (2.65, 3, 3.66):
                song.hit('snare', tap(), at + k, .55, -.26)
    song.keys(song.end, (51, 55, 60, 65, 70), 1.5)
    song.put('bass', upright(39, 1.34), song.end)
    song.horn(song.end, [(0, 67, 1.2)], tone=mute)
    song.put('hat', ride, song.end)


@once
def organ(pitch, d):
    t = sec(d + .08)
    phase = 2 * np.pi * hz(pitch) * t + .055 * np.sin(33 * t)
    x = np.sin(phase) + .43 * np.sin(phase * 2) + .29 * np.sin(phase * 3) + .086 * np.sin(phase * 6)
    return x * ease(t / .003) * (1 - ease((t - d) / .072)) * (1 + .2 * np.cos(34 * t))


@once
def dub_bass(pitch, d):
    t = sec(d + .08)
    phase = 2 * np.pi * hz(pitch) * t + .14 * (1 - np.exp(-48 * t))
    x = np.sin(phase) + (.36 + .24 * np.exp(-11 * t)) * np.sin(phase * 2) + .15 * np.sin(phase * 3)
    return np.tanh(x * 1.18) * np.exp(-t * .76) * ease(t / .007) * (1 - ease((t - d) / .07))


def boira(song):
    a = [(54, 57, 61, 64), (52, 57, 61, 66), (54, 57, 59, 62), (53, 56, 59, 61)]
    b = [(54, 57, 61, 62), (52, 56, 59, 64), a[0], a[1]]
    figure = [((.5, 30, 1), (1.75, 37, .27), (2.5, 42, .53), (3.25, 40, .49)),
              ((0, 37, .47), (.75, 33, .38), (1.5, 30, 1.28), (3.5, 33, .33)),
              ((.5, 35, .43), (1.25, 42, .51), (2.5, 38, .44), (3.25, 35, .43)),
              ((0, 37, 1.07), (1.5, 41, .4), (2.75, 37, .38), (3.5, 32, .34))]
    turn = [((0, 38, .6), (1, 33, .31), (1.5, 38, .97), (3, 42, .4)),
            ((0, 40, .61), (1.5, 35, .6), (2.75, 32, .3), (3.25, 35, .45)), *figure[:2]]
    melody = [((0, 61, .32), (.75, 64, .37), (1.5, 66, 1.38)),
              ((.75, 69, .23), (1, 66, .72), (2.5, 64, .34), (3, 61, .48)),
              ((.5, 62, .39), (1.25, 61, .26), (1.75, 59, 1.17)),
              ((0, 56, .63), (1, 53, .52), (2.5, 56, .24), (3, 61, .58))]
    rim = modal(399, ((1, 1, .05), (2.84, .75, .081), (4.52, .31, .038)), .12, .94, 2100)
    song.room, song.delay, song.feedback = 2.25, .75, .58
    song.levels.update(bass=-20.5, snare=-27, kick=-23, keys=-24, echo=-23, lead=-22, hat=-30, arp=-26)
    for bar, chord in enumerate(a * 2 + b + a + b + a):
        at, i = bar * 4, bar % 4
        lift = 8 <= bar < 12 or 16 <= bar < 20
        if bar not in (0, 12, 13):
            song.melody(at, turn[i] if lift else figure[i], dub_bass, track='bass')
        if bar not in (12, 13, 14):
            song.hit('kick', deep(), at + 2.01)
            song.hit('snare', rim, at + 2.025, pan=.16)
            if bar % 2:
                song.hit('snare', rim, at + 3.55, .4, .27)
            song.sand(at, (.85, .45, .68, .42, .85, .52, .73, .43), .034, -.33)
        for k in range(4):
            if 12 <= bar < 16 and k > 0:
                break
            if k % 2 and not lift:
                song.keys(at + k + .52, chord, .13, pan=-.42)
            channel = 'echo' if (k == 3 and i % 2 or 12 <= bar < 16) else 'arp'
            for pitch in chord:
                song.hit(channel, organ(pitch, .092), at + k + .52, pan=.37)
        if bar // 4 in (1, 5):
            song.horn(at, melody[i], pan=-.11, tone=HORN)
        elif 12 <= bar < 16:
            song.horn(at, melody[i][-2:], .58, -.32, tone=HORN)
            song.keys(at + 1.53, chord, .23, .86, -.34)
        if lift:
            call = [(0, chord[2], .6), (1.5, chord[0], .32), (2.25, chord[1], .43)]
            song.horn(at, call, pan=-.2, tone=HORN)
            song.horn(at, [(t, p + 12, d) for t, p, d in call], pan=.26, track='answer')
        if i == 3 or bar in (12, 14):
            for k, pitch in enumerate((55, 52, 48)):
                song.hit('drums', skin(pitch), at + 2.75 + .5 * k, .85, k * .44 - .5)
    song.put('bass', dub_bass(30, 1), song.end)
    song.put('kick', deep(), song.end)
    song.keys(song.end, a[0], 1)
    song.horn(song.end, [(0, 54, .82)], tone=HORN)


def vidre(song):
    a = [(38, (53, 60, 64, 69)), (31, (53, 59, 64, 69)), (36, (52, 59, 62, 67)), (33, (55, 61, 65, 69))]
    b = [(31, (53, 58, 62, 69)), (36, (52, 58, 62, 69)), (41, (52, 57, 60, 67)), (33, (55, 61, 64, 70))]
    theme = [((0, 76, .59), (.75, 77, .23), (1, 76, .22), (1.5, 72, .53), (2.25, 69, 1.28)),
             ((.5, 71, .34), (1, 74, .38), (1.5, 76, 1.19), (3.25, 74, .49)),
             ((0, 71, .66), (.75, 69, .22), (1, 67, .28), (1.5, 64, .85), (3, 67, .42)),
             ((.25, 69, .29), (.75, 73, .35), (1.5, 77, .61), (2.5, 76, .72))]
    reply = [((.5, 70, .34), (1, 74, 1.22), (2.5, 77, .32), (3, 81, .59)),
             ((0, 79, .64), (1, 76, .37), (1.5, 74, 1.12), (3, 70, .55)),
             ((0, 69, .46), (.75, 72, .68), (1.5, 76, .38), (2.5, 79, .68)),
             ((0, 76, .54), (1, 73, .24), (1.5, 70, .33), (2.5, 69, .97))]
    guitar = Guitar(song.seconds, 104, 7)
    song.room, song.feedback = 1.46, .42
    song.levels.update(guitar=-24, lead=-23, echo=-23, kick=-23, snare=-26, hat=-32)
    for bar, (root, chord) in enumerate(a * 2 + b * 2 + a * 2):
        at, i = bar * 4, bar % 4
        for off in ((0, .75, 1.5, 2.5, 3.25) if i % 2 == 0 else (.5, 1.25, 2, 3)):
            guitar.strum(chord, (at + off) * song.beat, .63, spread=.011, ring=.41)
        if bar not in (8, 9):
            for off, pitch in [(0, root), (1.5, root + 7), (2.5, root), (3.5, root + 12)]:
                song.hit('bass', round_bass(pitch, .53 if off == 0 else .23, .62), at + off)
            for off in (0, 1.75, 2.5):
                song.hit('kick', kick(), at + off, .59 if off == 1.75 else 1)
            song.hit('snare', tap(), at + 2.034)
            song.hit('snare', tap(), at + 3.79, .31)
        if bar >= 2:
            song.sand(at, (.77, .33, .5, .28, .81, .27, .61, .34) * 2, .043)
            song.hit('drums', skin(57, .51, 'tip'), at + .8, pan=.23)
            song.hit('drums', skin(53, .59), at + 2.78, pan=.23)
        song.keys(at + .13, chord, 1.02, pan=.3)
        song.keys(at + 2.55, chord, .75, pan=.3)
        phrase = reply[i] if 8 <= bar < 16 else theme[i]
        if bar // 4 in (1, 3, 4):
            song.flute(at, phrase)
        elif bar >= 4:
            song.melody(at, phrase, vibes, pan=-.13, track='echo')
        else:
            song.melody(at, phrase[-2:], vibes, pan=-.13, track='echo')
    guitar.strum(a[0][1], song.end * song.beat, .8, spread=.026)
    song.put('guitar', guitar.sound(), 0, pan=-.41)
    song.keys(song.end, a[0][1], 1.5)
    song.put('bass', round_bass(38, .94), song.end)
    song.put('echo', vibes(74, .66), song.end)


MOLL = [('Cafè del Born', 'cafe', 91, 28, cafe),
        ('Boira al port', 'boira', 78, 24, boira),
        ('Vidre de mar', 'vidre', 84, 24, vidre)]
