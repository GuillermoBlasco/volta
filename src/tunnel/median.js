// The strip between the two bores of a tunnel whose ramps share one cutting: it lies as low as the two roads beside it, and what grew or stood there in the street stands down there too. No three.js here.

/** Height of its top over the roads: at the mouth it follows both of them as the pavement does, RISE metres on it is level and lies over the higher one. */
const KERB = .12, HIGH = .32, RISE = 8;
const mix = (a, b, t) => a + (b - a) * t;

export class Median {
  /** b, mate: two bores in opposite directions, each on the left of the other; end: 0 for the ramp down into b, 1 for its ramp up. */
  constructor(b, mate, end) {
    this.b = b; this.mate = mate; this.end = end; this.look = b.looks[end]; const S = end ? b.steps(b.b, b.long) : b.steps(0, b.a), last = S.length - 1, head = end ? 0 : last, mouth = end ? last : 0;
    this.rows = S.map((s, i) => { const lo = end ? 0 : mate.b, hi = end ? mate.a : mate.long, t = i === head ? (end ? mate.a : mate.b) : i === mouth ? (end ? 0 : mate.long) : Math.max(lo, Math.min(hi, mate.find(...b.at(s), 30)?.s ?? lo)), flat = Math.min(1, Math.abs(s - S[mouth]) / RISE), up = mix(KERB, HIGH, flat), ya = b.height(s, -b.half), yc = mate.height(t, -mate.half), high = Math.max(ya, yc); return { s, t, up, ta: mix(ya, high, flat) + up, tc: mix(yc, high, flat) + up, a: b.at(s, -b.half), c: mate.at(t, -mate.half), ya, yc }; });
    this.head = this.rows[head]; this.mouth = this.rows[mouth];
  }
  /** What the ground has to leave out, beside the cuttings of the bores themselves. */
  holes() { const L = this.rows.map(r => [this.b.at(r.s, -this.b.half), this.mate.at(r.t, -this.mate.half)]); return L.slice(1).map((r, i) => [L[i][0], L[i][1], r[1], r[0]]); }
  /** How far its top lies below the pavement that was there, over the flat town: 0 or less; null beside it. */
  drop(x, z, ground) {
    const f = this.b.find(x, z, 16); if (!f || f.off > -this.b.half) return null; const R = this.rows; if (f.s < R[0].s || f.s > R.at(-1).s) return null;
    let i = 1; while (i < R.length - 1 && R[i].s < f.s) i++; const p = R[i - 1], q = R[i], k = (f.s - p.s) / (q.s - p.s || 1), wide = mix(Math.hypot(p.a[0] - p.c[0], p.a[1] - p.c[1]), Math.hypot(q.a[0] - q.c[0], q.a[1] - q.c[1]), k), t = (-f.off - this.b.half) / (wide || 1); if (t > 1) return null;
    return mix(mix(p.ta, p.tc, t), mix(q.ta, q.tc, t), k) - KERB - ground(x, z);
  }
}
/** One for each end of every pair of bores in the list. */
export const mediansOf = bores => bores.flatMap(b => { const mate = bores.find(o => o.id === b.beside); return mate ? [new Median(b, mate, 0), new Median(b, mate, 1)] : []; });
