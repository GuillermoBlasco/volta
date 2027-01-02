/** REACH: metres of street that they comb at most; START, SPREAD: metres round the last place at first, and so many more every second; BEHIND: how much farther a street counts that leads back; THERE: metres from a crossing that count as having looked there; PATIENCE: seconds for one goal; APART: metres between the goals of two cars. */
const REACH = 520, START = 90, SPREAD = 9, BEHIND = .7, THERE = 16, PATIENCE = 14, APART = 90, RANK = 5;
/** What a car sees while it searches: so far to either side of its bonnet, as a cosine and in radians; and metres at which it sees all round. */
export const CONE = { cos: .5, half: Math.PI / 3, close: 15 };

/** Is x, z in front of body b, or right beside it? */
export const inCone = (b, x, z) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); return d < CONE.close || (dx * b.fx + dz * b.fz) / d > CONE.cos; };

/** They have lost the car: from where they saw it last they comb the streets outward, crossing by crossing, first the way it went. */
export class Search {
  /** from: { x, z, yaw }: where it was seen last, and where it was going. */
  constructor(S, from) {
    this.S = S; this.t = 0; this.goals = new Map(); this.list = []; const q = S.nearest(from.x, from.z, 80, RANK); if (!q) return; const D = new Map(), Q = [], fx = Math.sin(from.yaw), fz = -Math.cos(from.yaw);
    for (const [v, d] of [[S.a[q.e], q.s], [S.b[q.e], S.len[q.e] - q.s]]) { D.set(v, d); Q.push(v); }
    for (const v of Q) for (const e of S.adj[v]) { if (S.rank[e] > RANK) continue; const w = S.a[e] === v ? S.b[e] : S.a[e], d = D.get(v) + S.len[e]; if (d < REACH && d < (D.get(w) ?? Infinity)) { D.set(w, d); Q.push(w); } }
    for (const [v, d] of D) { const x = S.nodes[v * 2], z = S.nodes[v * 2 + 1], l = Math.hypot(x - from.x, z - from.z) || 1, on = ((x - from.x) * fx + (z - from.z) * fz) / l; this.list.push({ x, z, far: d * (1 + BEHIND * (1 - on) / 2), vx: 0, vz: 0, speed: 0 }); } this.list.sort((a, b) => a.far - b.far);
  }
  step(dt) { this.t += dt; }
  /** Where car u looks next: { x, z, ... }, or null if there is nothing left. */
  goal(u) {
    let g = this.goals.get(u); if (g && !g.done && Math.hypot(g.x - u.x, g.z - u.z) > THERE && this.t - g.since < PATIENCE) return g; if (g) g.done = true;
    const out = START + this.t * SPREAD, others = [...this.goals].filter(([o]) => o !== u && !o.dead).map(([, o]) => o); let best = null, least = Infinity;
    for (const q of this.list) { if (q.far > out && best) break; if (q.done) continue; let cost = q.far * .5 + Math.hypot(q.x - u.x, q.z - u.z); for (const o of others) if (Math.hypot(o.x - q.x, o.z - q.z) < APART) cost += 130; if (cost < least) { least = cost; best = q; } }
    if (!best) { for (const q of this.list) q.done = false; this.goals.delete(u); return null; } best.since = this.t; this.goals.set(u, best); return best;
  }
}
