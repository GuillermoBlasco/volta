"""The sound of the waterfront film: the game as its camera hears it, the sea in step with the waves in the picture, calls, a little music. All made by code.

  node tools/port/listen.mjs work/port/waterfront/heard
  uv run --with numpy,scipy,numba,pillow tools/port/waterfront_sound.py work/port/waterfront

Reads the cut from tools/port/waterfront.mjs, the tapes in <folder>/heard and the vendors' calls in tools/port/calls.
Writes <folder>/sound.wav, 48 kHz, 24 bit, and beside it music.wav and place.wav, the two halves of the mix.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from score2_band import R, SR, both, bp, bump, celesta, ease, hall, hat, hiss, hp, lp, ring, shape, sweep
from score3_band import Guitar, choir, pad, rhodes, round_bass, skin, wooden
from score3_desk import Desk, curve, echo, master, save, settle

FOLDER = Path(sys.argv[1])
LEAD = 1.0
OPEN_AIR = hall((70, 110, 30), (1.5, 1.4, 1.1, .5), wall=.5, src=(-6, 16), seed=4, tail=.7)
ROOM = hall((22, 34, 13), (2.2, 2.0, 1.6, .8), seed=3, tail=.9)


def cut():
    """The shots as the film has them, each with the second at which it starts."""
    said = subprocess.run(['node', '--input-type=module', '-e', "const { SHOTS, BEAT } = await import('./tools/port/waterfront.mjs'); console.log(JSON.stringify({ SHOTS, BEAT }))"], cwd=HERE.parent.parent, capture_output=True, text=True, check=True).stdout
    table, at = json.loads(said), 0
    for shot in table['SHOTS']:
        shot['at'] = at
        at += shot['beats']
    return table['SHOTS'], table['BEAT'], at


SHOTS, BEAT, BEATS = cut()
BY = {shot['name']: shot for shot in SHOTS}
DESK = Desk(BEATS, BEAT)
CLOCK, SIZE = DESK.clock, DESK.size
END = BEATS * BEAT


def seconds(d):
    return np.arange(int(d * SR)) / SR


def read(path):
    """A sound file as [left, right] at 48 kHz."""
    if Path(path).suffix == '.flac':
        said = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        return np.frombuffer(said, np.float32).reshape(-1, 2).T.astype(float)
    rate, x = wavfile.read(path)
    x = np.asarray(x, float) / (np.iinfo(x.dtype).max if x.dtype.kind == 'i' else 1)
    x = np.stack([x, x]) if x.ndim == 1 else x.T
    if rate == SR:
        return x
    n = int(x.shape[1] * SR / rate)
    return np.stack([np.interp(np.arange(n) * rate / SR, np.arange(x.shape[1]), c) for c in x])


COOKED = {}


def cooked(name):
    """A sound of the game itself."""
    if name not in COOKED:
        file = FOLDER / 'cooked' / f'{name}.wav'
        if not file.exists():
            subprocess.run(['node', 'tools/port/cooked.mjs', str(file.parent), name], cwd=HERE.parent.parent, check=True)
        COOKED[name] = read(file)
    return COOKED[name]


def looped(name, start, d, rate=1.0):
    """d seconds of a loop of the game, from any second of it."""
    x = cooked(name)
    at = np.mod((start + seconds(d) * rate) * SR, x.shape[1] - 1)
    i = at.astype(int)
    return x[:, i] * (1 - (at - i)) + x[:, i + 1] * (at - i)


def pitched(x, rate):
    n = int(x.shape[1] / rate)
    return np.stack([np.interp(np.arange(n) * rate, np.arange(x.shape[1]), c) for c in x])


def overlap(shot):
    """Seconds by which the sound of this shot begins before its picture and takes over from the last one."""
    return max(.36, shot.get('blend', 0))


def over(shot, soft=0.0):
    """1 while a shot is seen. It rises and falls together with its neighbours, so that their power adds up to one."""
    i = SHOTS.index(shot)
    a, b = shot['at'] * BEAT, (shot['at'] + shot['beats']) * BEAT
    into = overlap(shot) + soft
    out = overlap(SHOTS[i + 1]) + soft if i + 1 < len(SHOTS) else .1
    rise = ease((CLOCK - a + into / 2) / into) if i else np.ones(SIZE)
    fall = 1 - ease((CLOCK - b + out / 2) / out) if i + 1 < len(SHOTS) else np.ones(SIZE)
    return np.sin(rise * np.pi / 2) * np.sin(fall * np.pi / 2)


def lay(track, x, second, gain=1.0, pan=0.0):
    DESK.put(track, x, 0, gain, pan, second)


def tapes(levels):
    """What the ears of the camera heard in the game, each part of each shot at its own loudness in LUFS."""
    for shot in SHOTS:
        for part, lufs in levels.get(shot['name'], {}).items():
            x = read(FOLDER / 'heard' / f"{shot['name']}-{part}.wav")
            if np.sqrt(np.mean(x ** 2)) < 1e-4:
                print(f"{shot['name']}: the game has no {part} here")
                continue
            y, at = np.zeros((2, SIZE)), int((shot['at'] * BEAT - LEAD) * SR)
            x = x[:, max(0, -at):]
            at = max(0, at)
            n = min(x.shape[1], SIZE - at)
            y[:, at:at + n] = x[:, :n]
            DESK.track(part)[:] += settle(y * over(shot), lufs)


OMEGA, SLOW = 2 * np.pi / 6.2, 2.6


def lag(x, z):
    return 1.5 * np.sin(x * .011 + z * .007) + 1.1 * np.sin(x * -.006 + z * .017 + 1.3) + .32 * np.sin(x * .058 + z * .049)


def power(k, x, z):
    return np.clip(.62 + .28 * np.sin(k * 2.399 + .6 * np.sin(k * .7)) + .26 * np.sin(x * .045 + z * .031 + k * 1.9) + .22 * np.sin(x * -.083 + z * .052 + k * 3.7), .14, 1.25)


def breaker(strength, travel):
    """One wave: it draws up, falls over, rolls in for `travel` seconds, runs hissing up the sand and drains away. The fall is one second after the start."""
    d = 1 + travel + 4.6
    t = seconds(d)
    fall, sand = t - 1, t - 1 - travel
    low = shape(hiss(len(t)), both(hp(38), bump(105, .9, 9), lp(240, 1)))
    mid = shape(hiss(len(t)), both(hp(260, 1), bump(620, 1.1, 6), lp(2200, 1)))
    high = shape(hiss(len(t)), both(hp(1700, 1), lp(8200, 1)))
    fizz = shape(hiss(len(t)) * (R.random(len(t)) < .02) * 6, both(hp(2600), lp(9000)))
    rise = np.where(fall < 0, np.clip(1 + fall, 0, 1) ** 3 * .5, 1)
    roll = np.exp(-np.maximum(fall, 0) / (travel * .55))
    wash = ease((sand + .9) / 1.1) * np.exp(-np.maximum(sand - .3, 0) / 1.25)
    drain = ease((sand - .9) / .8) * np.exp(-np.maximum(sand - 1.6, 0) / 1.0)
    crash = ease((fall + .12) / .2) * np.exp(-np.maximum(fall, 0) / .8)
    y = low * (rise * roll * 1.5 + wash * .5) + mid * (crash * 1.2 + roll * .42 * (fall > -.1) + wash * .8) + high * (crash * .5 + wash * 1.0 + roll * .16 * (fall > 0)) + fizz * drain * 1.1
    return y * strength ** 1.2 * (1 - ease((t - d + .8) / .8))


def surf(name, lufs, near=1.0):
    """The breakers of a beach shot, each heard when it is seen: the same sums as src/beach/waves.js at five places along the water's edge."""
    shot = BY[name]
    begin, clock = shot['at'] * BEAT, shot.get('clock', 312)
    y = np.zeros((2, SIZE))
    ex, _, ez = shot['eye'][0]
    tx, _, tz = shot['target'][0]
    ahead = np.array([tx - ex, tz - ez]) / np.hypot(tx - ex, tz - ez)
    for u, side in ((0, 0), (14, .5), (26, .75), (12, -.55), (24, -.8)):
        x, z = np.array([ex, ez]) + ahead * (4 + u * .5) + np.array([-ahead[1], ahead[0]]) * u * np.sign(side)
        first = int(np.floor((OMEGA * (clock - 9) + lag(x, z)) / (2 * np.pi)))
        for k in range(first, first + 5):
            strength = float(power(k, x, z))
            reach = np.sqrt(5.5 + 6.5 * strength + .3) - np.sqrt(.3)
            shore = (2 * np.pi * (k + .5) - lag(x, z)) / OMEGA - SLOW * np.sqrt(.3)
            wave = breaker(strength, SLOW * reach * .62)
            at = begin + shore - clock - SLOW * reach * .62 - 1
            dull = shape(wave, lambda w: 1 / np.sqrt(1 + (w / (9000 * near / (1 + u / 18))) ** 2))
            i, a = int(at * SR), (side + 1) * np.pi / 4
            lo, hi = max(0, i), min(SIZE, i + len(dull))
            if hi > lo:
                part = dull[lo - i:hi - i] / (1 + u / 12)
                y[0, lo:hi] += part * np.cos(a)
                y[1, lo:hi] += part * np.sin(a)
    DESK.track('surf')[:] += settle(y * over(shot), lufs)


def bed(track, x, shot, lufs, soft=0.0):
    """Something that sounds all through a shot."""
    a = shot['at'] * BEAT - LEAD
    y = np.zeros((2, SIZE))
    i = max(0, int(a * SR))
    n = min(x.shape[1], SIZE - i)
    y[:, i:i + n] = x[:, :n]
    DESK.track(track)[:] += settle(y * over(shot, soft), lufs)


def long(shot):
    return shot['seconds'] + LEAD + 1.5


def lapping(d, big=1.0, seed=1):
    """Still water against a hull or a quay: slow slaps under it, and air that is caught and let go again."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    y = np.zeros((2, n))
    t = r.uniform(0, .5)
    while t < d - 1:
        long_, f = r.uniform(.5, 1.1) * big, r.uniform(240, 520) / big
        q = seconds(long_)
        slap = shape(hiss(len(q)), both(hp(120, 1), bump(f, .5, 12), lp(1500, 1))) * np.sin(np.pi * q / long_) ** 2 * r.uniform(.25, 1)
        for _ in range(r.integers(1, 5)):
            at, g = r.uniform(.1, .8) * long_, r.uniform(280, 900) / big
            p = seconds(.07 + .05 * r.random())
            drop = np.sin(2 * np.pi * (g * p + g * 2.2 * p ** 2)) * np.exp(-p * 48) * ease(p / .004) * r.uniform(.1, .5)
            i = int(at * SR)
            m = min(len(drop), len(slap) - i)
            slap[i:i + m] += drop[:m]
        i, a = int(t * SR), (r.uniform(-.8, .8) + 1) * np.pi / 4
        m = min(len(slap), n - i)
        y[0, i:i + m] += slap[:m] * np.cos(a)
        y[1, i:i + m] += slap[:m] * np.sin(a)
        t += r.uniform(.35, 1.1) * big
    return y


def creak(d=.8, pitch=1.0, seed=2):
    """A rope or a gangway that takes the weight of a boat: it sticks and slips."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    x, at = np.zeros(n), 0.0
    while at < d - .02:
        u = at / d
        x[int(at * SR)] = np.sin(np.pi * u) * r.uniform(.6, 1)
        at += 1 / (pitch * (34 + 38 * np.sin(np.pi * u * .9)) * r.uniform(.93, 1.07))
    return shape(x, both(hp(180), bump(430 * pitch, .3, 16), bump(980 * pitch, .3, 11), lp(3200))) * .5


def crickets(d, seed=5, many=14):
    """Field crickets in the planting behind the beach: three or four pulses of one high tone, again and again, each at its own pace and distance."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    y = np.zeros((2, n))
    t = np.arange(n) / SR
    for k in range(many):
        f, pace, start, loud = r.uniform(4000, 5000), r.uniform(1.7, 2.9), r.uniform(0, 1), r.uniform(.5, 1) / (1 + k * .45)
        pulse = np.mod(t * pace + start, 1) / pace / r.uniform(.030, .038)
        count = np.floor(pulse)
        e = np.where(count < 4, np.sin(np.pi * np.clip((pulse - count) / .62, 0, 1)) ** 1.4, 0) * (.6 + .1 * np.minimum(count, 3))
        x = np.sin(2 * np.pi * f * t + 6 * r.random()) * e * loud * (.8 + .2 * np.sin(2 * np.pi * .11 * t + 6 * r.random()))
        a = (r.uniform(-.9, .9) + 1) * np.pi / 4
        y += np.stack([x * np.cos(a), x * np.sin(a)])
    return y + ring(y, OPEN_AIR) * .5


def breeze(d, deep=1.0, seed=7):
    """Wind in the open: its pitch climbs as it grows."""
    r = np.random.default_rng(seed)
    t = seconds(d)
    knots = np.arange(0, d + 1, .55)
    y = []
    for _ in (0, 1):
        gust = np.interp(t, knots, np.convolve(r.uniform(0, 1, len(knots) + 2), (.25, .5, .25), 'valid')[:len(knots)])
        y.append(sweep(hiss(len(t)), 180 + 520 * gust, 1.6, 1) * gust ** 1.5 + shape(hiss(len(t)), both(hp(40), lp(130))) * gust * deep)
    return np.stack(y)


def gull(seed, cries=5, top=1200, long=.34):
    """The long call of a yellow-legged gull: a drawn cry, then a row of short ones, each up fast and down slowly."""
    r = np.random.default_rng(seed)
    y, at = np.zeros(int((cries * (long + .16) + 1.2) * SR)), .02
    for k in range(cries):
        d = long * r.uniform(.85, 1.15) * (1.7 if k == 0 and cries > 3 else 1)
        t = seconds(d)
        u = t / d
        f = top * r.uniform(.95, 1.05) * np.interp(u, (0, .14, .4, 1), (.62, 1, .97, .72)) * (1 + .012 * np.sin(2 * np.pi * 31 * t))
        p = 2 * np.pi * np.cumsum(f) / SR
        x = sum(np.sin(n * p + r.uniform(0, 6)) * g for n, g in zip(range(1, 9), (.55, 1, .9, .6, .4, .25, .15, .1)))
        x = shape(x * (1 + .3 * np.sin(2 * np.pi * 74 * t)), both(hp(500), bump(2500, .5, 10), bump(1500, .4, 5), lp(6500)))
        x = x * ease(u / .06) * (1 - ease((u - .55) / .45)) ** 1.2 + shape(hiss(len(t)), bp(2500, 1.5)) * .12 * np.sin(np.pi * u) ** 2
        i = int(at * SR)
        y[i:i + len(x)] += x[:len(y) - i] * r.uniform(.7, 1)
        at += d + r.uniform(.05, .13)
    return y


def splash(seed):
    r = np.random.default_rng(seed)
    t = seconds(1.3)
    y = shape(hiss(len(t)), both(hp(250), bump(700, .9, 9), lp(3000))) * np.exp(-t * 6) * ease(t / .025) * .8
    for _ in range(26):
        i, p, f = int(r.exponential(.28) * SR), seconds(r.uniform(.03, .08)), r.uniform(380, 1500)
        if i + len(p) < len(y):
            y[i:i + len(p)] += np.sin(2 * np.pi * (f * p + f * 3 * p ** 2)) * np.exp(-p * r.uniform(40, 90)) * ease(p / .003) * r.uniform(.05, .35)
    return y


def tread(seed):
    """A foot in dry sand."""
    t = seconds(.24)
    r = np.random.default_rng(seed)
    grains = shape(hiss(len(t)) * (r.random(len(t)) < .12) * 2.4, both(hp(700, 1), lp(5200, 1)))
    return (grains * .7 + shape(hiss(len(t)), both(hp(90), lp(420))) * .8) * np.sin(np.pi * np.clip(t / .24, 0, 1)) ** 1.5


def called(name, shot, calls_at, far, pan, lufs):
    """A vendor's call as it carries over the sand. far: metres when it begins and when it ends."""
    x = read(HERE / 'calls' / f'{name}.flac')
    x = shape(x, both(hp(190), bump(1500, .9, 3), bump(3000, .7, 5), lp(9000, 1)))
    t = np.linspace(0, 1, x.shape[1])
    x = np.tanh(x / np.abs(x).max() * 1.7) * (6 / np.interp(t, (0, 1), far))
    y = np.zeros((2, SIZE))
    i = int((shot['at'] * BEAT + calls_at) * SR)
    a = (np.interp(t, (0, 1), pan) + 1) * np.pi / 4
    y[:, i:i + x.shape[1]] = np.stack([x[0] * np.cos(a), x[1] * np.sin(a)]) * 1.2
    y += ring(y, OPEN_AIR) * .22
    DESK.track('calls')[:] += settle(y, lufs)


def place():
    """Everything that belongs to the pictures."""
    tapes({
        'open': dict(sea=-34, life=-33, rig=-38), 'arrival': dict(sea=-36, life=-35, town=-36), 'surf': dict(sea=-31, life=-34),
        'towels': dict(sea=-31, life=-35), 'beer': dict(sea=-32, life=-34, town=-42), 'breakers': dict(sea=-31, life=-34),
        'bogatell': dict(sea=-31, life=-36), 'food': dict(sea=-33, life=-33, town=-42), 'flagship': dict(sea=-34, life=-31, rig=-33, town=-38),
        'schooner': dict(sea=-34, life=-31, rig=-28, town=-38), 'palau': dict(sea=-35, life=-30, rig=-34, town=-36),
        'sterns': dict(sea=-31, town=-46), 'goodnight': dict(sea=-28, town=-46),
    })
    surf('surf', -19)
    surf('towels', -25, .5)
    surf('beer', -26, .55)
    surf('breakers', -20)
    surf('bogatell', -24, .5)
    surf('food', -28, .45)
    surf('goodnight', -21, .5)
    surf('arrival', -27, .35)
    surf('open', -33, .3)
    for name, lufs, seed in (('open', -24, 3), ('flagship', -23, 4), ('schooner', -24, 8), ('palau', -26, 9), ('sterns', -23, 11)):
        x = lapping(long(BY[name]), 1.4 if name in ('open', 'sterns') else 1.1, seed)
        bed('lap', settle(x, -23) + settle(looped('river', seed, long(BY[name])), -29), BY[name], lufs)
    for name, lufs, deep in (('open', -33, 1), ('arrival', -26, 2), ('towels', -31, 1), ('bogatell', -29, 1.5), ('schooner', -35, .6), ('goodnight', -37, .6)):
        bed('wind', breeze(long(BY[name]), deep, len(name)), BY[name], lufs)
    for name, lufs, start in (('towels', -29, 1.5), ('beer', -26, 0), ('breakers', -29, 4), ('bogatell', -30, 6), ('food', -26, 3), ('palau', -30, 5)):
        talk = looped('terrace', start, long(BY[name])) + looped('crowd', start + 2, long(BY[name]), 1.12) * .6
        bed('people', shape(talk, both(hp(220, 1), lp(3200, 1))), BY[name], lufs)
    for name, lufs, start in (('open', -40, 2), ('flagship', -33, 5), ('schooner', -26, 0), ('palau', -36, 8), ('sterns', -27, 3)):
        bed('rigging', looped('halyards', start, long(BY[name])), BY[name], lufs)
    bed('night', crickets(long(BY['sterns'])), BY['sterns'], -31, .3)
    bed('night', crickets(long(BY['goodnight']), 9), BY['goodnight'], -32, .3)
    at = lambda name, s: BY[name]['at'] * BEAT + s
    for k, (second, cries, top, gain, pan) in enumerate((
        (1.1, 5, 1180, .085, -.5), (at('open', 4.2), 3, 1350, .05, .6), (at('arrival', .9), 6, 1220, .07, .4), (at('arrival', 3.4), 3, 1050, .045, -.6), (at('surf', 1.5), 4, 1300, .06, -.6),
        (at('towels', 2.0), 3, 1400, .035, .7), (at('breakers', .8), 4, 1150, .05, .5), (at('bogatell', 1.6), 5, 1280, .05, -.4),
        (at('flagship', .9), 6, 1200, .09, -.5), (at('schooner', 2.6), 4, 1100, .075, .5), (at('palau', 1.2), 3, 1320, .05, -.6), (at('sterns', 1.9), 2, 1000, .02, .7))):
        lay('gulls', gull(k + 1, cries, top), second, gain, pan)
    for second, rate, gain, pan in ((at('towels', 1.2), 1.35, .035, -.3), (at('beer', .3), 1.25, .05, .5), (at('breakers', 2.1), 1.5, .05, .6), (at('food', 4.0), 1.1, .05, -.5), (at('palau', 2.2), .95, .04, .4)):
        lay('laughs', pitched(cooked('laugh'), rate), second, gain, pan)
    for i, (second, gain, pan) in enumerate(((at('breakers', .5), .10, -.5), (at('breakers', 1.6), .07, -.2), (at('breakers', 2.8), .09, .3), (at('surf', 2.9), .05, .5))):
        lay('splashes', splash(i), second, gain, pan)
    for name, pace in (('beer', 1.75), ('food', 1.7)):
        for i in range(int(BY[name]['seconds'] * pace)):
            near = i / (BY[name]['seconds'] * pace)
            lay('steps', tread(i), at(name, i / pace + .1), .05 + .10 * near, -.45 if name == 'beer' else .1)
    for i, s in enumerate((.6, 1.75, 2.9, 4.05)):
        lay('steps', pitched(cooked(f'clink{i % 3}'), .8), at('beer', s), .016 + .006 * i, -.45)
    for i, s in enumerate((.4, 1.3, 2.4, 3.1)):
        lay('table', cooked(f'cutlery{i % 2}'), at('palau', s), .045, (-.4, .3, -.1, .5)[i])
    lay('table', cooked('clink1'), at('palau', 1.9), .03, .2)
    for name, s, gain, pan, pitch in (('open', 2.6, .05, -.1, .9), ('schooner', .8, .10, .2, .8), ('schooner', 3.3, .08, .4, .95), ('flagship', 2.0, .05, .4, .75)):
        lay('ropes', creak(.9 / pitch, pitch, int(s * 10)), at(name, s), gain, pan)
    lay('bells', cooked('church'), at('palau', .5), .035, -.6)
    lay('bells', cooked('church'), at('palau', 2.3), .028, -.6)
    called('beer', BY['beer'], BY['beer']['vendors'][0]['calls'][0][0], (10.5, 7), (-.5, -.42), -17.5)
    called('food', BY['food'], BY['food']['vendors'][0]['calls'][0][0], (12, 8), (.05, .12), -17.5)
    for name, lufs in dict(gulls=-28, laughs=-32, splashes=-29, steps=-34, table=-33, ropes=-37, bells=-34).items():
        DESK.track(name)[:] = settle(DESK.track(name), lufs)
    dry = sum(DESK.tracks[k] for k in ('gulls', 'laughs', 'splashes', 'bells', 'table', 'ropes') if k in DESK.tracks)
    DESK.track('air')[:] = ring(dry, OPEN_AIR) * .5
    return sum(DESK.tracks.values())


CHORDS = {
    'D': (38, (54, 57, 61, 64)), 'G': (43, (57, 59, 62, 66)), 'Em': (40, (55, 59, 62, 66)), 'A': (45, (55, 59, 61, 66)),
    'As': (45, (55, 59, 62, 64)), 'Bm': (47, (57, 61, 62, 66)), 'Fm': (42, (57, 61, 64, 69)), 'D9': (38, (54, 61, 64, 69)),
}
SONG = ((0, 'G'), (6, 'As'), (10, 'D'), (14, 'G'), (18, 'Em'), (22, 'A'), (26, 'D'), (30, 'Bm'), (34, 'Em'), (38, 'A'), (42, 'D'), (46, 'G'), (50, 'Fm'), (54, 'Bm'), (58, 'Em'), (61, 'As'), (64, 'D9'), (68, 'Bm'), (72, 'G'), (76, 'As'), (78, 'Em'), (81, 'As'), (84, 'D9'), (88, 'G'), (92, 'D9'))
TUNE = (
    (22, ((0, 73), (.5, 76), (1.5, 78), (2.5, 76))), (26, ((0, 78), (.5, 81), (1.5, 83), (2.5, 81), (3.5, 78))), (38, ((.5, 76), (1.5, 78), (2.5, 81))),
    (42, ((0, 78), (.5, 81), (1.5, 85), (2.5, 83), (3.5, 81))), (46, ((0, 83), (.5, 81), (1.5, 78), (2.5, 74))), (58, ((0, 79), (1.5, 78), (2.5, 74))),
)
SLOW_TUNE = ((64, 78, 1.5), (65.5, 81, 1), (66.5, 85, 1.5), (68, 83, 2), (70.5, 81, 1.5), (72, 78, 2), (74.5, 76, 1.5), (76, 74, 2))


def chord(beat):
    return CHORDS[[name for at, name in SONG if at <= beat + 1e-6][-1]]


def music():
    """Guitar, soft skins and a bass for the day; keys for the evening. One chord is home, and the film ends on it."""
    desk = Desk(BEATS, BEAT)
    guitar = Guitar(desk.seconds)
    swing = .02
    for k, m in enumerate((55, 62, 66, 69, 74, 69, 66, 62, 57, 62, 64, 69)):
        guitar.pluck(k % 6, m, (.5 + k * .75) * BEAT + R.normal(0, .006), .36 + .02 * (k % 3), 1.4)
    for bar in range(10, 64, 4):
        light = .8 if bar >= 58 else 1
        for half in (0, 2):
            root, notes = chord(bar + half)
            guitar.pluck(0 if root < 45 else 1, root + (12 if root < 40 else 0) + (7 if half else 0), (bar + half) * BEAT, .42 * light, .7)
        for eighth in (0, 3, 6) if (bar // 4) % 2 else (1, 3, 6, 7):
            beat = bar + eighth / 2
            if beat < 64:
                guitar.strum(chord(beat)[1], beat * BEAT + (swing if eighth % 2 else 0), (.40 if eighth in (0, 3) else .32) * light, bool(eighth % 2), .45, 4, .014)
    for bar in range(64, 78, 2):
        for k, m in enumerate(chord(bar)[1]):
            guitar.pluck(2 + k % 4, m, (bar + k * .5) * BEAT + R.normal(0, .005), .34, 1.3)
    desk.track('guitar')[:, :guitar.size] = guitar.sound()[:, :desk.size]
    for beat in np.arange(10, 64, 2):
        root = chord(beat)[0]
        desk.put('bass', round_bass(root, .62, .5), beat)
        if beat < 62:
            desk.put('bass', round_bass(root + 7 if root < 43 else root - 5, .3, .38), beat + 1.5, late=swing)
    for bar in range(10, 72, 4):
        soft = .55 if bar >= 58 else 1
        for step, (m, v, kind) in enumerate(((55, .30, 'tip'), (55, .16, 'tip'), (55, .42, 'slap'), (55, .16, 'tip'), (55, .28, 'tip'), (55, .15, 'tip'), (50, .40, 'open'), (50, .46, 'open'))):
            if bar + step / 2 < 72:
                desk.put('skins', skin(m, v * soft * R.uniform(.85, 1.1), kind), bar + step / 2, .8, .25, swing if step % 2 else 0)
        for step in range(8):
            if 14 <= bar + step / 2 < 64:
                desk.put('shaker', hat(.20 if step % 2 else .11), bar + step / 2, soft, -.3, (swing if step % 2 else 0) + R.normal(0, .003))
    for at, notes in TUNE:
        for beat, m in notes:
            desk.put('bars', wooden(m, .5), at + beat, 1, .2, R.normal(0, .004))
    for beat, m, d in SLOW_TUNE:
        desk.put('keys', rhodes(m, d * BEAT, .34), beat, 1, -.1)
    for at, d in ((64, 4), (68, 4), (72, 4), (76, 2), (78, 3), (81, 3), (84, 4), (88, 4), (92, 7)):
        root, notes = chord(at)
        for k, m in enumerate((root + 12, *notes)):
            desk.put('keys', rhodes(m, d * BEAT, .22), at, .9, -.3 + k * .15, k * .018)
    for at, d, v in ((0, 6, .5), (6, 4, .5), (72, 6, .35), (78, 3, .55), (81, 3, .55), (84, 4, .7), (88, 4, .7), (92, 5, .8)):
        root, notes = chord(at)
        desk.put('pad', pad((root, *notes), d * BEAT, v, 760, .9, 1.5), at)
    for k, m in enumerate((74, 78, 81, 85, 90)):
        desk.put('stars', celesta(m, .32), 91.6 + k * .25, .8, -.5 + k * .25)
    levels = dict(guitar=-22, bass=-25, skins=-28, shaker=-35, bars=-25, keys=-25, pad=-27, stars=-31)
    t = {name: settle(x, levels[name]) for name, x in desk.tracks.items()}
    t['bars'] = t['bars'] + echo(t['bars'], BEAT * .75, .32, 3)
    wet = ring(t['guitar'] * .5 + t['skins'] * .4 + t['bars'] * .7 + t['keys'] * .8 + t['pad'] * .6 + t['stars'], ROOM) * .34
    return sum(t.values()) + wet


def mix():
    around, tune = place(), music()
    calls = [(BY[n]['at'] * BEAT + c[0], c[1]) for n in ('beer', 'food') for c in BY[n]['vendors'][0]['calls']]
    duck = np.zeros(SIZE)
    for at, d in calls:
        duck = np.maximum(duck, ease((CLOCK - at + .35) / .35) * (1 - ease((CLOCK - at - d) / .8)))
    day, harbour, evening = (BY[name]['at'] * BEAT for name in ('arrival', 'flagship', 'sterns'))
    tune = tune * 10 ** (-3 * duck / 20) * curve(CLOCK, [(0, -1), (day - .5, -1), (day + 1, -6), (harbour, -6), (harbour + 1, -4.5), (evening, -3.5), (evening + 2, -2.5), (END, -1)])
    fade = ease(CLOCK / .5) * (1 - ease((CLOCK - END + 1.1) / 1.05))
    return around * fade, tune * fade


if __name__ == '__main__':
    around, tune = mix()
    n = int(round(END * SR))
    save(around[:, :n], str(FOLDER / 'place.wav'))
    save(tune[:, :n], str(FOLDER / 'music.wav'))
    found, gain = master((around + tune)[:, :n], str(FOLDER / 'sound.wav'), -15.0, -2.2)
    print('loudness %.1f LUFS, true peak %.1f dB, range %.1f LU' % found)
