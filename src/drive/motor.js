import { clamp, damp } from '../data.js';

const CABIN = .55;

/** What the car sounds like: the whine of the motor that climbs with the speed, tyres, wind, blows and the horn. All of it comes from the sounds the game cooks anyway. */
export class Motor {
  constructor(sound) { this.sound = sound; this.on = false; this.pull = 0; this.like = null; }
  start() { this.on = true; this.sound.one('gear', .12, { rate: .7 }); }
  stop() { this.on = false; const m = this.sound.m; m?.set('motorwhine', 0); m?.set('scrub', 0); }
  /** The ears of the game hear a bike; this hands them one that rolls like the car. drive: set by whoever steers it. */
  ears(car, bike, revs) {
    const like = this.like ??= Object.create(bike, Object.fromEntries(['v', 'skid', 'effort', 'crank', 'brake', 'air', 'stand', 'jolt'].map(k => [k, { value: 0, writable: true }])));
    like.v = Math.min(car.speed * .34, 16); this.hum(car, revs); return like;
  }
  /** revs: how far the pedal is down while the car is held at a start. */
  hum(car, revs = 0) {
    const m = this.sound.m; if (!m || !this.on) return; const v = Math.abs(car.v) + revs * 7, pull = Math.max(revs * .7, clamp(Math.abs(car.push2) / 8, 0, 1)), k = this.inside ? CABIN : 1; this.pull = damp(this.pull, pull, 10, 1 / 30);
    m.set('motorwhine', (.045 + .15 * this.pull) * clamp(.25 + v / 6, 0, 1) * k, .42 + v * .046, 1600 + v * 190 * k, m.bike);
    m.set('scrub', clamp(Math.max(car.slip * 1.7, car.scrub * 1.1, 0), 0, 1) * .42 * k, .86 + v * .006, 3800, m.bike);
  }
  crash(blow, wall) { const g = clamp(blow / 14, .06, .9); this.sound.one(blow > 2.5 ? 'crash' : 'knock', g, { rate: wall ? .72 : .85, send: .3 }); if (blow > 5) this.sound.one('knock', g * .8, { rate: .5 }); }
  horn() { const m = this.sound.m; m?.shot('toot-small', { gain: .5, bus: m.bike, send: .4 }); }
}
