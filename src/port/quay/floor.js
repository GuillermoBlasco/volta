import { Grid } from '../../grid.js';
import { DECK, GANGWAYS, PONTOONS, QUAY, WALK } from './plan.js';

/** A level or evenly sloping strip: from a to b, width, height at both ends. */
export function strip(a, b, width, y0, y1 = y0) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / length,
    uz = (b[1] - a[1]) / length,
    at = (u, v) => [a[0] + ux * u - uz * v, a[1] + uz * u + ux * v],
    w = width / 2;
  return { a, b, ux, uz, length, w, y0, y1, corners: [at(0, -w), at(length, -w), at(length, w), at(0, w)], at };
}

/** The part of a segment, as [from, to] between 0 and 1, that lies inside a strip widened by slack metres; null where none does. */
function within(q, x0, z0, x1, z1, slack) {
  let from = 0,
    to = 1;
  const local = (x, z) => [(x - q.a[0]) * q.ux + (z - q.a[1]) * q.uz, -(x - q.a[0]) * q.uz + (z - q.a[1]) * q.ux],
    [u0, v0] = local(x0, z0),
    [u1, v1] = local(x1, z1);
  for (const [p, d, low, high] of [
    [u0, u1 - u0, -slack, q.length + slack],
    [v0, v1 - v0, -q.w - slack, q.w + slack],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (p < low || p > high) return null;
      continue;
    }
    const [s, t] = d > 0 ? [(low - p) / d, (high - p) / d] : [(high - p) / d, (low - p) / d];
    from = Math.max(from, s);
    to = Math.min(to, t);
  }
  return to - from > 1e-6 ? [from, to] : null;
}
/** What is left of a segment outside all strips, as [x, z, x, z] each. */
export function outside(x0, z0, x1, z1, strips, slack = 0.02) {
  let left = [[0, 1]];
  for (const q of strips) {
    const cut = within(q, x0, z0, x1, z1, slack);
    if (!cut) continue;
    left = left.flatMap(([s, t]) => [[s, Math.min(t, cut[0])], [Math.max(s, cut[1]), t]].filter(([p, r]) => r - p > 1e-6));
  }
  const at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
  return left.map(([s, t]) => [...at(s), ...at(t)]);
}

export const gangways = GANGWAYS.map(g => ({ ...strip(g.from, g.to, g.width, QUAY, g.y), gate: g.gate, marina: g.marina }));
export const pontoons = PONTOONS.filter(p => p.kind !== 'quay').map(p => ({ ...strip(p.line[0], p.line[1], p.width, DECK[p.kind]), kind: p.kind, marina: p.marina, id: p.id }));
const middle = along => {
  const d = [WALK.to[0] - WALK.from[0], WALK.to[1] - WALK.from[1]],
    l = Math.hypot(...d),
    side = WALK.width / 2;
  return [WALK.from[0] + (d[0] / l) * along + (-d[1] / l) * -side, WALK.from[1] + (d[1] / l) * along + (d[0] / l) * -side];
};
const LONG = Math.hypot(WALK.to[0] - WALK.from[0], WALK.to[1] - WALK.from[1]);
/** The raised walk: first its ramp, then the level part. */
export const walk = [strip(middle(0), middle(WALK.rise), WALK.width, QUAY, WALK.top), strip(middle(WALK.rise), middle(LONG), WALK.width, WALK.top)];

/** Where the fishing piers meet their quay the water's edge has no wall. */
const roots = pontoons.filter(q => q.kind === 'pier' && q.marina === 'pescadors').map(q => strip(q.at(q.length - 1.5, 0), q.at(q.length + 1.5, 0), q.w * 2, q.y0));
export const doorways = [...gangways, ...roots];

/** Everything one can stand on that the map does not know. A gangway counts before the pontoon under it. */
const FLOORS = [...gangways, ...pontoons, ...walk].map((q, rank) => Object.assign(q, { rank })),
  BOX = [600, 700, 1720, 2640];

/** Teaches the streets that one may go down the gangways and along pontoons and the raised walk. */
export class Floor {
  constructor(streets) {
    this.grid = new Grid(16);
    for (const q of FLOORS) {
      const X = q.corners.map(p => p[0]),
        Z = q.corners.map(p => p[1]);
      this.grid.add(q, Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z));
    }
    const wall = streets.wall,
      surface = streets.surface.bind(streets),
      height = streets.height.bind(streets);
    streets.surface = (x, z) => (this.at(x, z) === null ? surface(x, z) : 1);
    streets.height = (x, z) => this.at(x, z) ?? height(x, z);
    streets.wall = (a, b, c, d, loose) => {
      const doors = this.doors(a, b, c, d);
      if (!doors) return wall(a, b, c, d, loose);
      for (const piece of outside(a, b, c, d, doors)) wall(...piece, loose);
    };
    this.wall = wall;
  }
  /** Height of the deck at a place, or null where there is none. */
  at(x, z) {
    if (x < BOX[0] || z < BOX[1] || x > BOX[2] || z > BOX[3]) return null;
    const c = this.grid.cell(x, z);
    if (!c) return null;
    let best = null,
      rank = 1e9;
    for (const q of c) {
      const u = (x - q.a[0]) * q.ux + (z - q.a[1]) * q.uz,
        v = -(x - q.a[0]) * q.uz + (z - q.a[1]) * q.ux;
      if (u < 0 || u > q.length || Math.abs(v) > q.w) continue;
      if (q.rank < rank) {
        rank = q.rank;
        best = q.y0 + ((q.y1 - q.y0) * u) / q.length;
      }
    }
    return best;
  }
  doors(a, b, c, d) {
    const x0 = Math.min(a, c) - 1,
      x1 = Math.max(a, c) + 1,
      z0 = Math.min(b, d) - 1,
      z1 = Math.max(b, d) + 1;
    if (x1 < BOX[0] || z1 < BOX[1] || x0 > BOX[2] || z0 > BOX[3]) return null;
    const near = doorways.filter(q => q.corners.some(p => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1) || within(q, a, b, c, d, 0));
    return near.length ? near : null;
  }
}
