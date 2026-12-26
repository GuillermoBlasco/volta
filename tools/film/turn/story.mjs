// The last shot as numbers: where things stand on the table (metres; x right, y up, z towards us; the table top is y = 0) and what the pigeon does when (seconds).
export const FPS = 60, LEN = 4.8;
export const SCENE = { bird: { at: [-.222, -.0012, -.038], yaw: 106, size: .84 }, w: [-.081, .0146, -.002] };
const POSE = { bow: 0, neck: 0, nod: 0, side: 0, reach: 0, tip: 0 };
const peck = { ...POSE, bow: .62, neck: 1.15, nod: -.35, reach: 1 };
/** The second at which the beak meets the key: the cue `peck` in tools/score2.cut.json. */
const PECK = .6;
/** [from (seconds from the peck), seconds it takes, pose]: a jerk, then a rest. A negative bow is a breast held high. */
const MOVES = [
  [-9, .1, { side: -.10, bow: -.12, neck: .22, nod: -.16, tip: .10 }],
  [-.26, .09, { side: .02, bow: -.20, neck: .02, nod: -.34, reach: -.6 }],
  [-.08, .08, peck],
  [.07, .10, { side: .10, bow: .02, neck: .34, nod: .02 }],
  [.34, .10, { side: .50, bow: -.24, neck: -.05, nod: .26, reach: .5 }],
  [.92, .09, { side: .38, bow: -.21, neck: .04, nod: .18, tip: -.20 }],
  [1.62, .11, { side: -.60, bow: -.20, neck: .02, nod: .20, tip: .10 }],
  [2.42, .09, { side: -.70, bow: -.20, neck: 0, nod: .18, tip: -.12 }],
  [3.10, .10, { side: .30, bow: -.22, neck: 0, nod: .20, tip: 0 }],
];
const swing = u => u >= 1 ? 1 : 1 - Math.exp(-5 * u) * Math.cos(4.6 * u) * (1 - u ** 3), strike = u => u * u;
export const bird = { peck, at(t) { t -= PECK; let q = { ...POSE }; for (const [t0, d, to] of MOVES) { const u = (t - t0) / d; if (u <= 0) break; const k = to === peck ? strike(Math.min(1, u)) : swing(Math.min(1.6, u) / 1.6), b = { ...POSE, ...to }; for (const f in q) q[f] += (b[f] - q[f]) * k; } return q; } };
/** The W: how far it is down, how bright it is. */
export const key = t => { t -= PECK; const s = (a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); }; return [s(-.017, 0) - s(.09, .16), t < -1e-6 ? 0 : 1 - .45 * s(.15, .7)]; };
