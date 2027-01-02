import { clamp } from '../../data.js';
import { H } from '../../land.js';

/** Metres from the kerb to the edge of the parking lane, where a thing of the chase has its nought: x along the kerb, z towards the middle of the road. */
export const LANE = 1.9;
const ROOM = 9, CLEAR = 15, ALONG = 80, ENDS = 14, WALL = 1.6;

/** Finds the street of place p: { x, z, side }; false if there is none near that is long enough. */
export function settle(S, p, rank = 5) { const q = S.nearest(p.x, p.z, 60, rank); if (!q || S.len[q.e] < ENDS * 2 + 2) return false; p.e = q.e; stand(S, p, clamp(q.s, ENDS, S.len[q.e] - ENDS), p.side); return true; }
/** Puts p beside the kerb s metres along its street. side: 1 on the right of it, -1 on the left. nx, nz: towards the middle of the road; wide: metres of road from its nought to the far kerb. */
export function stand(S, p, s, side) { const o = S.at(p.e, s, {}), w = S.w[p.e] / 2 - LANE; Object.assign(p, { s, side, x: o.x - o.dz * side * w, z: o.z + o.dx * side * w, nx: o.dz * side, nz: -o.dx * side, wide: S.w[p.e] - LANE }); }
/** Puts p: { bore: the id of a tunnel, s, side } beside the wall of its open trench. y: how deep the road lies there. */
export function sink(S, p) { const b = S.tunnels?.bores?.find(b => b.id === p.bore); if (!b) return false; const yaw = b.yaw(p.s), dx = Math.sin(yaw), dz = -Math.cos(yaw), [x, z] = b.at(p.s, p.side * (b.half - WALL)); Object.assign(p, { in: b, e: b.edge, x, z, y: b.floor(p.s) - H(x, z), nx: dz * p.side, nz: -dx * p.side, wide: 2 * b.half - WALL - .7 }); return true; }
/** From the frame of p to the street. */
export const world = (p, x, z) => [p.x + p.nx * z + p.nz * x, p.z + p.nz * z - p.nx * x];

/** Once the street is built: moves p along it to where no tree, post or motorcycle is in the way, and the parked cars there make room. half: metres it reaches to either side; back: how far behind its nought it has to be free, below 0. */
export function clearing(S, p, half, back = -.9) {
  const s0 = p.s, first = p.side, count = () => {
    let n = 0; const x = p.x + p.nx * .6, z = p.z + p.nz * .6;
    for (const [px, pz] of S.posts.near(x, z, half + ROOM)) { const dx = px - p.x, dz = pz - p.z, deep = dx * p.nx + dz * p.nz, along = Math.abs(dx * p.nz - dz * p.nx); if (deep > -.9 && deep < 4 && along < half + ROOM) n += deep > -.2 ? 3 : 1; else if (deep > back && deep < 0 && along < half + .4) n += 4; }
    for (const b of S.parking?.boxes.near(x, z, half + 4) || []) if (!b[7] && Math.hypot(b[0] - p.x, b[1] - p.z) < half + 7) n += 4; return n;
  };
  let best = [Infinity, s0, first]; for (const side of [first, -first]) for (let d = 0; d <= ALONG; d += back < -1 ? 2 : 8) for (const s of d ? [s0 + d, s0 - d] : [s0]) { if (s < ENDS || s > S.len[p.e] - ENDS) continue; stand(S, p, s, side); const n = count() * 10 + d * .05 + (side === first ? 0 : 1); if (n < best[0]) best = [n, s, side]; }
  stand(S, p, best[1], best[2]); for (const q of S.parking?.stood?.near(p.x, p.z, half + CLEAR + 3) || []) { const dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx * p.nz - dz * p.nx) < half + CLEAR && Math.abs(dx * p.nx + dz * p.nz) < 3) S.parking.take(q); } p.moved?.();
}
