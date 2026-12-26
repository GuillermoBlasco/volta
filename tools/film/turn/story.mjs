// The last shot as numbers: where things stand on the table (metres; x right, y up, z towards us; the table top is y = 0) and what the pigeon does when (seconds). Near the keyboard she types PLAY, one key on each note; then we see her from afar, beside the laptop.
import cut from '../../score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'turn'), sec = beats => beats * cut.beat;
export const FPS = 60, LEN = sec(me.beats), TAPS = me.taps.map(sec), PLAY = sec(me.cues.play);
const POSE = { bow: 0, neck: 0, nod: 0, side: 0, reach: 0, tip: 0, x: 0, y: 0, z: 0, yaw: 0 };
export const SCENE = { size: .84, keys: [[.0699, .0146, -.002], [.0556, .0146, .017], [-.0965, .0146, .017], [-.0062, .0146, -.002]] /* P, L, A, Y as keys() in cafe.py lays them */ };
const afar = { ...POSE, x: -.222, y: -.0012, z: -.038, yaw: 106 }, rest = { ...POSE, y: .0133 };
/** For each key: how she stands and strikes, her feet out of the picture; bird.mjs moves the beak on to the key. */
export const strikes = [{ x: -.082, z: .004, yaw: 93 }, { x: -.082, z: .004, yaw: 97 }, { x: -.240, y: -.0012, z: .026, yaw: 86 }, { x: -.176, y: -.0012, z: .026, yaw: 81, bow: .78, reach: 1.6 }].map(p => ({ ...rest, bow: .66, neck: .95, nod: .34, reach: 1, ...p }));
/** The beak over a key, ready or just after the stroke. */
const over = (k, more = {}) => { const q = { ...strikes[k] }; q.bow -= .13; q.neck -= .20; q.nod += .06; q.reach -= .5; for (const f in more) q[f] += more[f]; return q; };
/** Two views of the keyboard: P and L, then A and Y; the cut lies between the notes. */
const CUT = TAPS[1] + .15;
export const view = t => t < CUT - 1e-6 ? 1 : t < PLAY - 1e-6 ? 2 : 0;
/** [from (seconds), seconds it takes, pose, a stroke?]: a jerk, then a rest. */
const stroke = (k, back = {}) => [[TAPS[k] - .075, .075, strikes[k], 1], [TAPS[k] + .035, .085, over(k, back)]], typing = [[], [[-9, .1, over(0, { bow: .02, side: .10, tip: .26 })], [TAPS[0] - .28, .10, over(0)], ...stroke(0), [TAPS[0] + .30, .10, over(1, { tip: -.16 })], ...stroke(1)], [[-9, .1, over(2)], ...stroke(2), [TAPS[2] + .06, .15, over(3)], ...stroke(3, { bow: -.02 }), [TAPS[3] + .33, .10, over(3, { bow: -.08, neck: -.10, side: .30, tip: .16 })]]];
/** From afar, seconds from .3 before the game starts. A negative bow is a breast held high. */
const proud = [
  [-9, .1, { side: .10, bow: .02, neck: .34, nod: .02 }],
  [.34, .10, { side: .50, bow: -.24, neck: -.05, nod: .26, reach: .5 }],
  [.92, .09, { side: .38, bow: -.21, neck: .04, nod: .18, tip: -.20 }],
  [1.62, .11, { side: -.60, bow: -.20, neck: .02, nod: .20, tip: .10 }],
  [2.42, .09, { side: -.70, bow: -.20, neck: 0, nod: .18, tip: -.12 }],
  [3.10, .10, { side: .30, bow: -.22, neck: 0, nod: .20, tip: 0 }],
].map(([t, d, to]) => [t + PLAY - .3, d, { ...afar, ...to }]);
const swing = u => u >= 1 ? 1 : 1 - Math.exp(-5 * u) * Math.cos(4.6 * u) * (1 - u ** 3), strike = u => u * u;
export const bird = t => { const v = view(t), q = { ...(v ? rest : afar) }; for (const [t0, d, to, hit] of v ? typing[v] : proud) { const u = (t - t0) / d; if (u <= 0) break; const k = hit ? strike(Math.min(1, u)) : swing(Math.min(1.6, u) / 1.6); for (const f in q) q[f] += (to[f] - q[f]) * k; } return q; };
/** P, L, A, Y: how far each is down, how bright it is. They stay lit. */
export const keys = t => TAPS.map(tap => { const s = (a, b) => { const u = Math.min(1, Math.max(0, (t - tap - a) / (b - a))); return u * u * (3 - 2 * u); }; return [s(-.017, 0) - s(.05, .11), t < tap - 1e-6 ? 0 : 1 - .40 * s(.08, .28)]; });
