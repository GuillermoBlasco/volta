import { SIZE } from './bore.js';

/** PAVED: metres of pavement and parapet between a street and the opening beside it; SLAB: how thick the edge of the street is that juts out; FAR: metres to either side in which streets are looked for; ALIKE: cosine of the angle up to which a street runs along and not across; EVEN: rows over which the edge is drawn straight. */
const PAVED = 1.3, FAR = 20, ALIKE = .8, EVEN = 4;
export const SLAB = .9;
/** A piece of road that hangs on nothing at either end, such as what the map shows of a lower level through an opening. */
export const stray = (S, e) => S.adj[S.a[e]].length < 2 && S.adj[S.b[e]].length < 2;

/** Narrows the openings of bore b to what the streets beside it leave. In the city the service roads of the ring roads jut out over the sunken road; here the same happens wherever a street of the map lies nearer than the wall below it and the road is deep enough to pass underneath. shut: streets that no longer count. */
export function overhang(S, b, shut) {
  const wall = b.half + SIZE.wall;
  for (const { rows } of b.cuts) {
    for (const q of rows) {
      q.r = wall; q.l = -wall; const [x, z] = b.at(q.s), yaw = b.yaw(q.s), dx = Math.sin(yaw), dz = -Math.cos(yaw); if (b.ground(x, z) - b.floor(q.s) < SIZE.clear + SLAB) continue;
      for (const i of S.grid.near(x, z, FAR)) {
        const [e, x1, z1, x2, z2] = S.segs[i]; if (e >= S.n || S.rank[e] > 7 || shut.has(e) || stray(S, e)) continue;
        const u = x2 - x1, w = z2 - z1, along = (u * dx + w * dz) / Math.hypot(u, w); if (Math.abs(along) < ALIKE) continue;
        const p = (x1 - x) * dx + (z1 - z) * dz, t = -p / (u * dx + w * dz); if (t < 0 || t > 1) continue;
        const off = -(x1 + u * t - x) * dz + (z1 + w * t - z) * dx, room = Math.abs(off) - S.w[e] / 2 - PAVED; if (off > 0) q.r = Math.min(q.r, room); else q.l = Math.max(q.l, -room);
      }
    }
    for (const k of ['l', 'r']) {
      const sign = k === 'r' ? 1 : -1, least = rows.map((_, i) => Math.min(...rows.slice(Math.max(0, i - EVEN), i + EVEN + 1).map(q => q[k] * sign)));
      rows.forEach((q, i) => { const near = least.slice(Math.max(0, i - EVEN), i + EVEN + 1); q[k] = sign * near.reduce((a, v) => a + v, 0) / near.length; });
    }
  }
}
