"""Render the car radio with uv run --with numpy,scipy,numba,pillow tools/drive/radio/music.py."""

import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'public/data/radio/music'
sys.path.insert(0, str(ROOT / 'tools'))

from score2_band import DONE, OPEN, R, SR, both, bp, brass, bump, ease, hall, hiss, hp, hz, lp, once, ring, sec, shape
from score3_band import rhodes
from score3_desk import Desk, echo, master, settle


@once
def flute(pitch, seconds):
    t = sec(seconds + .09)
    vibrato = .13 * np.sin(33 * t) * ease((t - .12) / .32)
    f = hz(pitch + vibrato - .55 * np.exp(-t * 44) - .18 * ease((t - seconds) / .09))
    phase = 2 * np.pi * np.cumsum(f) / SR
    air = shape(hiss(len(t)), bp(2700, 1.2))
    wave = np.sin(phase) + (.21 + .16 * np.exp(-t * 6)) * np.sin(2 * phase) + .105 * np.sin(3 * phase)
    breath = (.90 + .1 * np.sin(33 * t)) * wave + air * (.085 + .48 * np.exp(-t * 36))
    return breath * ease(t / .025) * (1 - ease((t - seconds) / .085))


@once
def shaker():
    t = sec(.115)
    sand = shape(hiss(len(t)), both(hp(3900), lp(11500)))
    return sand * ease(t / .022) * np.exp(-t * 40) * (1 - ease((t - .09) / .02))


LEVELS = {
    'kick': (-22, 0), 'bass': (-21, 0), 'snare': (-24, .12), 'hat': (-33, .08),
    'hands': (-27, .16), 'drums': (-28, .12), 'wash': (-30, .20),
    'guitar': (-22, .15), 'keys': (-25, .18), 'pad': (-28, .12), 'arp': (-28, .12),
    'lead': (-21, .22), 'answer': (-25, .20), 'echo': (-27, .22),
}


class Song(Desk):
    def __init__(self, tempo, bars):
        super().__init__(4 * bars, 60 / tempo)
        self.end = 4 * bars
        self.delay = .75
        self.feedback = .33
        self.pump = 0
        self.room = 1.1
        self.levels = {}

    def hit(self, track, sound, at, gain=1, pan=0, loose=.005):
        self.put(track, sound, at, gain * R.uniform(.91, 1.06), pan, R.normal(0, loose))

    def keys(self, at, chord, beats, gain=1, pan=0):
        for i, pitch in enumerate(chord):
            self.hit('keys', rhodes(pitch, beats * self.beat, .6), at + i * .009, gain, pan + .12 * (i - 1))

    def melody(self, at, notes, voice, gain=1, pan=0, track='lead'):
        """Play (offset in beats, MIDI note, length in beats) triples with a two-argument instrument."""
        for offset, pitch, beats in notes:
            self.hit(track, voice(pitch, beats * self.beat), at + offset, gain, pan)

    def flute(self, at, notes, gain=1, pan=0, track='lead'):
        self.melody(at, notes, flute, gain, pan, track)

    def horn(self, at, notes, gain=1, pan=0, track='lead', tone=OPEN):
        line = [(offset, pitch, beats, R.uniform(.68, .87)) for offset, pitch, beats in notes]
        self.hit(track, shape(brass(line, self.beat, edge=.79), tone), at, gain, pan)

    def sand(self, at, accents, swing=0, pan=.42):
        for i, accent in enumerate(accents):
            if accent:
                self.hit('hat', shaker(), at + i * 4 / len(accents) + swing * (i % 2), accent, pan)

    def mix(self):
        """Render through the release of the final downbeat. Consume the stems as they are mixed."""
        n = round((self.end * self.beat + 2.0) * 10) * (SR // 10)
        mix = np.zeros((2, n))
        room = np.zeros_like(mix)
        if self.pump:
            envelope = np.max(np.abs(self.tracks['kick'][:, :n]).reshape(2, -1, 240), axis=(0, 2))
            for i in range(1, len(envelope)):
                envelope[i] = max(envelope[i], envelope[i - 1] * .96)
            duck = np.interp(np.arange(n), np.arange(len(envelope)) * 240, envelope / envelope.max())
        while self.tracks:
            name, dry = self.tracks.popitem()
            level, send = LEVELS[name]
            x = settle(dry[:, :n], self.levels.get(name, level))
            if name == 'echo':
                x += echo(x, self.delay * self.beat, self.feedback)
            if self.pump and name in ('bass', 'pad', 'keys', 'arp', 'echo'):
                x *= 1 - duck * self.pump
            mix += x
            room += x * send
        times = np.array([1.1, 1, .84, .55]) * self.room
        reflections = hall((13, 9, 6), times, seed=88)
        mix += shape(ring(room, reflections), both(hp(220), lp(8000)))
        mix = shape(mix, both(hp(29), bump(320, .9, -1.3), bump(8500, 1.2, 1.5)))
        mix[:, :240] *= ease(np.arange(240) / 240)
        mix[:, -SR:] *= ease(np.arange(SR) / SR)[::-1]
        return mix


def render(name, title, slug, tempo, bars, arrange):
    DONE.clear()
    R.bit_generator.state = np.random.default_rng(int.from_bytes(slug.encode(), 'little')).bit_generator.state
    song = Song(tempo, bars)
    arrange(song)
    mix = song.mix()
    OUT.mkdir(parents=True, exist_ok=True)
    destination = OUT / f'{slug}.mp3'
    with TemporaryDirectory() as tmp:
        wav = str(Path(tmp) / 'master.wav')
        master(mix, wav, lufs=-15.6, top=-2.4)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '112k',
                        '-metadata', f'title={title}', '-metadata', f'album={name}', destination], check=True)
    seconds = mix.shape[1] / SR
    print(f'{name} — {title} ({seconds:.1f} s)', flush=True)
    return dict(file=f'music/{destination.name}', title=title, seconds=seconds)


def main():
    from music_brisa import BRISA
    from music_nit import NIT
    from music_moll import MOLL

    stations = []
    for name, fm, theme, songs in [('Ràdio Brisa', 88.5, 'Rumba catalana', BRISA),
                                   ('Nit Elèctrica', 96.2, 'House & electro', NIT),
                                   ('Moll Vell', 104.7, 'Jazz & dub', MOLL)]:
        tracks = [render(name, *song) for song in songs]
        stations.append(dict(name=name, fm=fm, theme=theme, tracks=tracks))
    (OUT / 'index.json').write_text(json.dumps(stations, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
