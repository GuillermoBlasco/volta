"""The sound of the film of the races: what the game made of each take, in step with it, the music, and winds, knocks and signals where the cut asks for them.

    node tools/drive/races/film.mjs join <size>                                                      says where each take begins
    node tools/drive/races/film.mjs cook                                                             the few sounds of the game that are used by themselves
    uv run --with numpy,scipy,numba,pillow tools/drive/races/sound.py <size>    writes work/races/<size>/sound.wav at -14 LUFS, and each part beside it
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(ROOT / 'tools'), str(HERE)]
from music import boom
from score2_band import R, SR, both, bump, db, ease, hiss, hp, lp, sec, shape, sweep
from score3_desk import master, save, settle, window

WORK = ROOT / 'work/races'
PICTURE = SR // 60
MIX = dict(hook1=(1, 4), hook2=(4, 5), hit=(1, 4), map=(0, 0), grid=(0, 10), hub=(3, 8), lamps=(3, 8), go=(1, 4), chase1=(0, 5), turn=(1, 5), drone=(3, 8), seat=(1, 5), bonnet=(0, 5), round=(1, 6), slowx=(0, 6), boost=(0, 5), finish=(0, 5), water=(2, 10))
FAR = ('hook2', 'drone', 'water')
HARD = 2.2


def stereo(x):
    return x if x.ndim == 2 else np.stack([x, x])


def panned(x, side):
    return stereo(x) * np.array([[np.sqrt(1 - side)], [np.sqrt(1 + side)]])


def read(name):
    """One of the game's own sounds."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(WORK / 'cooked' / f'{name}.wav'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)


def passing(x, warm, rows):
    """A car as somebody beside the road hears it: louder, brighter and higher as it comes, and across from ear to ear."""
    n = x.shape[1]
    at, k = np.arange(n) / PICTURE - warm, np.arange(len(rows))
    eye = np.array([r['eye'] for r in rows])
    turn = np.array([r['turn'] for r in rows])
    dx, dz = np.array([r['x'] for r in rows]) - eye[:, 0], np.array([r['z'] for r in rows]) - eye[:, 2]
    far = np.interp(at, k, [r['d'] for r in rows])
    side = np.interp(at, k, np.clip((dx * np.cos(turn) - dz * np.sin(turn)) / np.maximum(np.hypot(dx, dz), .5), -.9, .9))
    late = np.stack([np.interp(np.arange(n) - far / 343 * SR, np.arange(n), c) for c in x])
    dull = np.stack([sweep(c, 900 + 15000 * np.exp(-far / 30), .7, 0) for c in late])
    middle = dull.mean(0)
    return (.35 * dull + .65 * np.stack([middle * np.sqrt(1 - side), middle * np.sqrt(1 + side)])) * 6 / (6 + np.maximum(0, far - 3))


def street(town, signals):
    """Everything but the cars. Once the echo of the metro is up (src/transit/echo.js) the town goes through the bus of the signals too, and must not be counted twice."""
    power = (town ** 2).sum()
    if power < 1e-6 or (town * signals).sum() / power > .7:
        return signals
    return town + signals


def whoosh(d, v=.7, low=300, high=4200):
    """Air pushed aside: up and away again, from one ear to the other."""
    t = sec(d)
    u = t / d
    e = np.sin(np.pi * u ** .8) ** 2
    y = np.stack([sweep(hiss(len(t)), low * (high / low) ** e, .8, 1) for _ in (0, 1)])
    return y * e * v * np.stack([np.sqrt(1.8 - 1.6 * u), np.sqrt(.2 + 1.6 * u)]) * .5


def crunch():
    """Sheet metal: a low blow, a crackle of folds, glass that falls."""
    t = sec(.9)
    low = np.tanh(2.4 * np.sin(2 * np.pi * (62 * t + 1.6 * (1 - np.exp(-30 * t)))) * np.exp(-t * 11)) * .6
    fold = np.zeros(len(t))
    for q in R.exponential(.055, 46):
        i = int(q * SR)
        if i < len(t) - 3000:
            k = np.arange(3000) / SR
            fold[i:i + 3000] += np.sin(2 * np.pi * R.uniform(380, 3400) * k) * np.exp(-k * R.uniform(90, 260)) * R.uniform(.2, 1)
    tear = shape(hiss(len(t)), both(hp(500), bump(2300, 1, 6), lp(9000))) * np.exp(-t * 13) * .5
    return (low + shape(fold, both(hp(250), lp(7000))) * .16 + tear + shape(fold, hp(2500)) * .4) * ease(t / .001)


def rev(idle, run, d, top, v):
    """Somebody on the grid plays with the pedal."""
    t = sec(d)
    up = ease(t / .16) * np.exp(-np.maximum(t - .20, 0) * 4.2)
    y = np.zeros((2, len(t)))
    for x, gain, share in ((idle, 1 - .7 * up, 1.0), (run, up, .62)):
        n = x.shape[1]
        y += np.stack([np.interp(np.cumsum((1 + (top - 1) * up) * share) % n, np.arange(n), c, period=n) for c in x]) * gain
    return y * ease(t / .05) * ease((d - t) / .12) * (.45 + .55 * up) * v


def light(hertz, seconds, v):
    """The start lights, as src/drive/race/index.js has them sound: a square wave that dies away."""
    t = sec(seconds + .05)
    x = sum(np.sin(2 * np.pi * hertz * k * t) / k for k in range(1, 14, 2))
    return x * np.minimum(t / .004, 1) * 10 ** (-3 * np.maximum(t - .004, 0) / seconds) * v


def tick(v):
    """A finger on a button."""
    t = sec(.05)
    return (np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 180) + shape(hiss(len(t)), both(hp(1500), lp(8000))) * np.exp(-t * 500)) * v * .5


def follow(x, slow=.35):
    """How loud a track is from moment to moment, 0 to 1."""
    block = SR // 100
    e = np.sqrt((x[:, :x.shape[1] // block * block].reshape(2, -1, block) ** 2).mean((0, 2)))
    out, held, k = np.zeros(len(e)), 0, np.exp(-block / SR / slow)
    for i, v in enumerate(e):
        out[i] = held = max(v, held * k)
    return np.interp(np.arange(x.shape[1]), np.arange(len(out)) * block, out / (np.percentile(out, 95) + 1e-9)).clip(0, 1)


class Film:
    """The tracks of one cut. Places are beats, 24 pictures each. MIX: decibels for the car and for the street in each shot. FAR: the shots whose camera stands or flies away from the car."""

    def __init__(self, size):
        self.takes = WORK / size
        cut = json.loads((self.takes / 'cut.json').read_text())
        self.shots, self.n = cut['shots'], cut['end'] * PICTURE
        self.clock = np.arange(self.n) / SR
        self.at = {s['id']: s['at'] for s in self.shots}
        self.tracks = {k: np.zeros((2, self.n)) for k in ('car', 'town', 'effects', 'bed')}

    def place(self, track, x, sample, gain=1.0):
        i, x = int(round(sample)), stereo(x)
        if i < 0:
            x, i = x[:, -i:], 0
        k = min(x.shape[1], self.n - i)
        if k > 0:
            self.tracks[track][:, i:i + k] += x[:, :k] * gain

    def put(self, x, beat, gain=1.0, late=0.0, track='effects'):
        self.place(track, x, beat * 24 * PICTURE + late * SR, gain)

    def between(self, a, b, rise, fall):
        return window(self.clock, a * .4, b * .4, rise, fall)

    def game(self):
        """The takes, each a breath longer than its picture."""
        for s in self.shots:
            sound = np.fromfile(self.takes / s['id'] / 'sound.f32', np.float32).reshape(-1, 8).T.astype(float)
            log = json.loads((self.takes / s['id'] / 'log.json').read_text())
            warm, rows = log['warm'], log['rows']
            first = (warm + s['from']) * PICTURE
            last = first + s['frames'] * PICTURE
            before, after = min(first, int(.012 * SR)), min(sound.shape[1] - last, int(.22 * SR))
            fade = np.concatenate([ease(np.linspace(0, 1, before)), np.ones(last - first), ease(np.linspace(1, 0, after)) ** 1.5])
            car = passing(sound[2:4], warm, rows) if s['id'] in FAR else sound[2:4]
            for track, x, gain in (('car', car, MIX[s['id']][0]), ('town', street(sound[4:6], sound[6:8]), MIX[s['id']][1])):
                self.place(track, x[:, first - before:last + after] * fade, s['start'] * PICTURE - before, db(gain))
            for i, r in enumerate(rows[s['from']:s['from'] + s['frames']]):
                for blow, _ in r['blows']:
                    if blow > HARD:
                        self.place('effects', crunch(), (s['start'] + i) * PICTURE, min(1, blow / 12))

    def cuts(self):
        """Winds that lead into the cuts, the grid and its lights, the hand on the map."""
        for b in (self.at['hook2'], self.at['hit']):
            self.put(whoosh(.34, .55), b, late=-.2)
        self.put(whoosh(.7, .9, 200, 5200), self.at['map'], late=-.42)
        self.put(boom(.8), self.at['map'], .8)
        self.put(tick(.6), self.at['map'], late=2.1)
        self.put(tick(.8), self.at['map'], late=4.4)
        self.put(whoosh(.8, .9, 200, 6000), self.at['grid'], late=-.42)
        self.put(boom(.7), self.at['grid'], .7)
        idle, run = read('petrol'), read('petrolRun')
        for b, d, top, v, side in ((20.1, 1.1, 2.6, .8, -.5), (22.2, .8, 3.0, .7, .4), (23.6, 1.0, 2.3, .8, -.3), (25.1, .8, 3.1, .7, .6), (26.4, .9, 2.7, .8, -.6), (28.1, .7, 2.9, .75, .5), (29.3, .7, 3.2, .8, -.4), (30.4, .8, 3.5, .95, .3)):
            self.put(panned(rev(idle, run, d, top, v), side), b, 1.5)
        for b in (24.5, 27, 29.5):
            self.put(light(523, .16, .55), b)
        self.put(light(1047, .7, .6), 32)
        for name in ('chase1', 'seat', 'bonnet', 'boost'):
            self.put(whoosh(.36, .5), self.at[name], late=-.2)
        for name in ('drone', 'round', 'finish'):
            self.put(whoosh(.5, .6, 260, 3600), self.at[name], late=-.26)
        self.put(whoosh(1.1, .8, 180, 2600), self.at['slowx'], late=.2)
        self.put(whoosh(.9, .9, 200, 6500), self.at['water'], late=-.4)

    def beds(self):
        """People at the grid; the sea and its gulls behind the last card."""
        for name, a, b, rise, gain in (('crowd', 20, 32, .25, .30), ('waves', 105.5, 118, .5, .40)):
            x, n = read(name), int((b - a) * 24 * PICTURE)
            self.put(np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * window(np.arange(n) / SR, rise, n / SR - rise, rise, rise), a, gain, track='bed')
        for k, (b, gain, side) in enumerate(((107.2, .14, -.4), (109.6, .10, .2), (112.6, .13, .5))):
            self.put(panned(read(f'gull{k}'), side), b, gain, track='bed')

    def mix(self):
        self.game()
        self.cuts()
        self.beds()
        slow, calm = self.between(72.8, 78.9, .15, .25), self.between(72, 78.5, .1, .4)
        car = settle(shape(self.tracks['car'], both(hp(45, 1), bump(170, .9, 1.5), bump(2600, 1.2, 2))), -18.5)
        car = car * (1 - slow) + shape(car, lp(420, 1)) * slow * db(-2)
        music = np.load(WORK / 'music.npy').astype(float)[:, :self.n]
        music = settle(music, -17) * db(-3.2 * follow(car) * (1 - calm) + 3 * ease((self.clock - 105.5 * .4) / .6))
        fade = ease(self.clock / .004) * ease((self.clock[-1] - self.clock) / .5)
        parts = dict(car=car, town=settle(self.tracks['town'], -29), effects=settle(self.tracks['effects'], -20), bed=self.tracks['bed'], music=music)
        return {k: v * fade for k, v in parts.items()}


if __name__ == '__main__':
    film = Film(sys.argv[1])
    parts = film.mix()
    found, gain = master(sum(parts.values()), str(film.takes / 'sound.wav'), -14.0, -2.0)
    print('LUFS, true peak, range:', found)
    for name, x in parts.items():
        save(np.clip(x * gain, -1, 1), str(film.takes / f'sound-{name}.wav'))
