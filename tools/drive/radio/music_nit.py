"""Nit Elèctrica: deep house, two-step and synth-pop."""

import numpy as np

from score2_band import SR, _bow, both, bump, clap, ease, hat, hiss, hp, hz, kick, lp, once, plate, sec, shape, sweep
from score3_band import deep, pad, rubber


@once
def wire(gate=.18):
    t = sec(gate + .06)
    drum = np.sin(2 * np.pi * (178 * t + .92 * (1 - np.exp(-74 * t))))
    noise = shape(hiss(len(t)), both(hp(1050), bump(3100, .87, 4), lp(10900)))
    x = drum * np.exp(-t * 29) + noise * (.39 * np.exp(-22 * t) + .11)
    return np.tanh(x * 1.8) * ease(t / .0005) * (1 - ease((t - gate) / .04))


@once
def open_hat():
    t = sec(.32)
    metal = sum(np.sin(2 * np.pi * f * t) for f in (4162, 5620, 7171, 9004, 11083))
    fizz = shape(hiss(len(t)), both(hp(6100), lp(14500))) + metal * .076
    return fizz * np.exp(-t * 16) * ease(t / .001) * (1 - ease((t - .22) / .09))


@once
def glass(pitch, d):
    t = sec(d + .26)
    phase = 2 * np.pi * hz(pitch) * t
    bell = np.sin(phase + 2.4 * np.sin(phase * 2.003) * np.exp(-t * 15))
    return bell * ease(t / .004) * np.exp(-t * 3.5) * (1 - ease((t - d) / .24))


@once
def neon(pitch, d, edge=2600):
    t = sec(d + .12)
    f = hz(pitch + .09 * np.sin(2 * np.pi * t * 5.3) * ease(t / .38) - .8 * np.exp(-56 * t))
    tone = sum(_bow(f * shift, np.zeros_like(t)) for shift in (.994, 1, 1.006))
    tone = sweep(tone, .94 * f + edge * (.19 + .81 * np.exp(-9 * t)), .82, 0)
    return tone * ease(t / .009) * (1 - ease((t - d) / .11)) * (.65 + .35 * np.exp(-t * 7))


@once
def growl(pitch, d, slide=0):
    t = sec(d + .055)
    f = hz(pitch + slide * np.exp(-t * 24))
    phase = 2 * np.pi * np.cumsum(f) / SR
    saw = _bow(f * 2.01, np.zeros_like(t)) + _bow(f * 1.99, np.zeros_like(t))
    grit = sweep(saw, 155 + 520 * np.exp(-t * 12) + 360 * ease(t / d), 1.5, 0)
    return np.tanh(1.3 * np.sin(phase) + .59 * grit) * ease(t / .004) * (1 - ease((t - d) / .05))


def rising(song, at, beats):
    t = sec(song.beat * beats)
    u = t / t[-1]
    rush = sweep(hiss(len(t)), 310 * 26 ** u, 1.7, 1)
    song.bed('wash', rush * u ** 1.6, at - beats, .097)
    song.put('wash', plate(2.1, .52), at)


def diagonal(song):
    a = [(36, (51, 58, 62, 67)), (32, (51, 55, 60, 63)), (39, (50, 55, 58, 65)), (34, (50, 53, 58, 67))]
    b = [(29, (51, 55, 56, 60)), (31, (50, 53, 58, 62)), a[1], (34, (53, 58, 60, 63))]
    hook = [((.5, 67, .27), (1.25, 70, .29), (1.75, 74, .55), (2.5, 75, .72), (3.5, 74, .34)),
            ((.25, 72, .68), (1.25, 67, .27), (1.75, 63, .93), (3.25, 67, .45)),
            ((.5, 70, .3), (1.25, 74, .29), (1.75, 77, .48), (2.5, 74, .6), (3.5, 70, .28)),
            ((0, 67, .48), (.75, 65, .71), (2.25, 62, .46), (3, 65, .42))]
    song.room, song.pump = 1.86, .79
    song.levels.update(kick=-22, snare=-25, bass=-21.5, hat=-31, pad=-24, keys=-23.5, echo=-22)
    for bar, (root, chord) in enumerate(a * 5 + b * 2 + a * 3):
        at, i = bar * 4, bar % 4
        breakdown = 20 <= bar < 28
        if not breakdown or bar >= 26:
            for k in range(4):
                if not (bar in (11, 19, 27, 35, 39) and k == 3):
                    song.put('kick', deep(.93), at + k)
                    song.put('kick', kick(), at + k, .31)
                if bar >= 2:
                    song.hit('hat', open_hat(), at + k + .5, .76, .2, .002)
                    song.hit('hat', hat(), at + k + .79, .84, -.36, .002)
            if bar >= 4:
                for off in (1, 3):
                    song.hit('snare', clap(), at + off, .95, loose=.002)
                    song.put('snare', wire(.095), at + off, .21)
            pattern = ((.5, 0, .31), (1.29, 0, .15), (1.54, 7, .33), (2.5, 12, .23), (3.5, 0, .36))
            if i % 2:
                pattern = ((.5, 0, .37), (1.5, 0, .24), (2.29, 7, .39), (2.79, 12, .14), (3.54, 7, .29))
            for off, up, length in pattern:
                song.put('bass', rubber(root + up, length * song.beat, .87), at + off)
        if bar >= 8:
            song.put('pad', pad(chord, 3.8 * song.beat, dark=1260 if breakdown else 770, rise=.3), at)
        if bar < 20 or bar >= 24:
            for off in ((0, .79, 1.5, 3.29) if i % 2 == 0 else (.5, 1.79, 2.5)):
                for j, pitch in enumerate(chord):
                    song.put('keys', neon(pitch, .092, 1230 if bar < 4 else 2800), at + off, .73 if off == .79 else 1, j * .33 - .5)
        if 12 <= bar < 20 or 28 <= bar < 36:
            song.melody(at, hook[i], glass, pan=.12, track='echo')
            if bar >= 32:
                song.melody(at, [(t, m - 12, d) for t, m, d in hook[i]], neon, pan=-.14, track='answer')
        elif 4 <= bar < 12 or breakdown or bar >= 36:
            for k, step in enumerate((0, 2, 3, 1, 2, 0, 1, 3)):
                if k % 2 or bar >= 8:
                    song.hit('arp', glass(chord[step] + 12, .17), at + .5 * k, .72 if k % 2 else .48, .53 * (-1) ** k)
        if bar in (11, 27, 35):
            rising(song, at + 4, 6 if bar == 27 else 2)
            for j in range(4):
                song.put('snare', wire(.063), at + 3 + j / 4, .048 * (j + 1))
    song.put('kick', deep(), song.end)
    song.put('pad', pad(a[0][1], .75, rise=.07), song.end)
    song.put('echo', glass(72, .53), song.end)


def rovira(song):
    a = [(35, (54, 59, 61, 62)), (35, (54, 57, 59, 62)), (38, (54, 57, 61, 64)), (33, (52, 57, 61, 64))]
    b = [(31, (55, 59, 62, 66)), (40, (55, 59, 62, 64)), a[0], (30, (54, 58, 61, 64))]
    motif = [((0, 71, .21), (.75, 78, .35), (1.5, 73, .63), (2.75, 74, .19), (3.25, 73, .32)),
             ((.25, 71, .28), (.75, 66, .72), (2.5, 69, .34), (3.25, 71, .51)),
             ((0, 74, .26), (.75, 76, .28), (1.5, 78, .69), (2.75, 81, .22), (3.25, 78, .39)),
             ((.25, 76, .34), (.75, 73, .76), (2.25, 69, .47), (3.25, 73, .42))]
    song.pump, song.room, song.delay, song.feedback = .58, 1.38, .5, .51
    song.levels.update(kick=-20, bass=-19, snare=-22, hat=-30, lead=-22, echo=-24)
    for bar, (root, chord) in enumerate(a * 4 + b * 2 + a * 3 + b + a):
        at, i = bar * 4, bar % 4
        half = bar // 4 in (4, 5, 9)
        kicks = (0, 1.5, 3.29) if half else ((0, .79, 2.5) if i % 2 == 0 else (0, 1.79, 2.29, 3.54))
        if not 16 <= bar < 20:
            for k in kicks:
                song.put('kick', kick(.94), at + k)
                song.put('kick', deep(), at + k, .49)
            for k in ((2,) if half else (1, 3)):
                song.put('snare', wire(), at + k + .016)
                song.put('hands', clap(.6, 1), at + k)
        if bar >= 4 and not 16 <= bar < 19:
            for k in (1.54, 2.79, 3.79) if not half else (1.29, 3.79):
                song.hit('snare', wire(.052), at + k, .18, -.23, .003)
            for k in range(16):
                if k % 4 == 0 or half and k % 2:
                    continue
                song.hit('hat', hat(.6), at + k / 4 + .04 * (k % 2), (.47, 1.5, .72)[k % 4 - 1], .28 if k % 2 else -.2, .002)
            if i == 3:
                song.hit('hat', open_hat(), at + 3.5, .64, .22)
        if bar >= 2 and not 16 <= bar < 18:
            bass = ((0, 0, .52), (.79, 0, .38), (1.5, 12, .27), (2.29, 7, .63), (3.54, 0, .31))
            if i % 2:
                bass = ((.29, 0, .71), (1.79, 7, .29), (2.29, 0, .87), (3.29, 12, .42))
            if half:
                bass = ((0, 0, 1.46), (1.79, 7, .89), (3, 0, .78))
            for off, up, length in bass:
                song.put('bass', growl(root + up, song.beat * length, -7 if up == 12 else 0), at + off)
        if half or bar < 4:
            song.put('pad', pad(chord, 3.85 * song.beat, dark=1700, rise=.14), at)
        if not half and bar // 4 in (1, 2, 3, 6, 7, 10):
            song.melody(at, motif[i], neon, pan=.03)
            if bar // 4 in (2, 7, 10):
                song.melody(at, motif[i][1::2], glass, pan=.43, track='echo')
        else:
            for j, step in enumerate((3, 1, 2, 0, 3)):
                song.put('echo', glass(chord[step] + 12, .11), at + j * .75, .95 - j * .1, -.36)
        if i == 3 and bar not in (15, 23, 39, 43):
            for k in range(6):
                song.put('snare', wire(.06), at + 3.25 + k / 8, .14 + .085 * k)
        if bar in (3, 15, 23, 39):
            rising(song, at + 4, 3.75)
    song.put('bass', growl(35, .63), song.end)
    song.put('echo', glass(71, .63), song.end)
    song.put('kick', deep(), song.end)


@once
def tom(pitch):
    t = sec(.36)
    phase = 2 * np.pi * (hz(pitch) * t + 1.8 * (1 - np.exp(-37 * t)))
    return (.8 * np.sin(phase) + .21 * np.sin(phase * 1.517)) * np.exp(-16 * t) * ease(t / .001)


def tramvia(song):
    a = [(38, (54, 57, 61, 64)), (33, (52, 57, 61, 64)), (37, (52, 56, 59, 64)), (30, (52, 57, 61, 66))]
    b = [(35, (50, 54, 57, 61)), (40, (52, 56, 59, 62)), a[1], (37, (53, 56, 59, 61))]
    hook = [((0, 69, 1.15), (1.5, 73, .4), (2, 76, .85), (3.25, 78, .57)),
            ((0, 76, .47), (.75, 73, 1.67), (3, 71, .34), (3.5, 69, .38)),
            ((0, 68, 1.07), (1.5, 71, .37), (2, 76, 1.19), (3.5, 73, .33)),
            ((0, 69, .81), (1, 68, .47), (1.75, 66, 1.82))]
    reply = [((.5, 66, .35), (1, 69, .32), (1.5, 73, 1.32), (3, 74, .64)),
             ((0, 71, 1.1), (1.5, 68, .7), (2.5, 64, .97)),
             ((.25, 64, .32), (.75, 69, .64), (1.5, 73, .94), (2.75, 76, .92)),
             ((0, 77, 1.41), (1.75, 76, .23), (2, 73, 1.56))]
    song.pump, song.room, song.feedback = .47, 1.74, .41
    song.levels.update(pad=-23.5, bass=-21, kick=-21, echo=-24, snare=-24)
    for bar, (root, chord) in enumerate(a * 3 + b * 2 + a * 3):
        at, i = bar * 4, bar % 4
        song.put('pad', pad(chord, song.beat * 3.94, rise=.17, dark=1420), at)
        if bar >= 2 and not 12 <= bar < 16:
            for offset in ((0, 1.5, 2, 2.75) if i == 3 else (0, 1.5, 2)):
                song.put('kick', deep(.82), at + offset)
            for offset in (1, 3):
                song.put('snare', wire(.265), at + offset)
            for j in range(8):
                song.hit('hat', hat(.58), at + .5 * j, .8 if j % 2 else .6, -.2, .001)
            if i == 3:
                for j, pitch in enumerate([52, 48, 47, 41]):
                    song.put('drums', tom(pitch), at + 3 + j / 4, .9, -.42 + j * .29)
        if bar < 12 or bar >= 16:
            for j, interval in enumerate((0, 12, 0, 7, 0, 12, 7, 12)):
                song.put('bass', rubber(root + interval, .182, .62), at + .5 * j, .81 if j % 2 else 1)
        if bar < 8 or bar >= 20:
            for j, step in enumerate((0, 1, 2, 1, 3, 1, 2, 1, 0, 1, 2, 3, 2, 1, 3, 2)):
                song.put('arp', glass(chord[step] + 12, .079), at + j / 4, .72 if j % 3 else 1, .5 * np.sin(j * .85))
        if 4 <= bar < 12 or 20 <= bar < 28:
            song.melody(at, hook[i], neon)
            if bar // 4 in (2, 6):
                song.melody(at, [(k, m - 12, d) for k, m, d in hook[i]], neon, pan=.28, track='answer')
        elif 12 <= bar < 20:
            song.melody(at, reply[i], glass, pan=-.26, track='echo')
            if bar >= 16:
                song.melody(at, reply[i], neon)
        elif bar >= 28:
            song.melody(at, hook[i][:2], glass, pan=.21, track='echo')
        if bar in (3, 11, 19, 27):
            rising(song, at + 4, 2)
    song.put('pad', pad(a[-1][1], .87, rise=.04), song.end)
    song.put('echo', glass(78, .53), song.end)
    song.put('kick', deep(), song.end)


NIT = [('Diagonal 03:17', 'diagonal', 123, 40, diagonal),
       ('Túnel de la Rovira', 'rovira', 136, 44, rovira),
       ('Últim tramvia', 'tramvia', 106, 32, tramvia)]
