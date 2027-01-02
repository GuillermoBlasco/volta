// The strip between two bores that share one cutting, such as the two directions of a tunnel or a slip road beside its main one: it lies as low as the higher of the two roads, and what grew or stood there in the street stands down there too. No three.js here.

/** Height of its top over the roads: where they reach the street it follows both of them as the pavement does, RISE metres on it is level and lies over the higher one. WIDE: metres between two bores that still share a cutting; SHORT: rows that are not worth a strip; SHALLOW: metres under the street above which no roof can begin. BED, ROOT, APART: height of a strip with palms, how much width one needs, metres from one to the next. THIN: metres between a slip road and its main one that are no more than a wall. */
const KERB = .12, HIGH = .32, RISE = 8, WIDE = 8, SHORT = 4, SHALLOW = 2.5, BED = .85, ROOT = 1.1, APART = 12, THIN = 1.6;
const mix = (a, b, t) => a + (b - a) * t;

export class Median {
  /** b, mate: two bores side by side; kb, km: on which side of each the other one lies, -1 left, 1 right; run: places along both that lie abreast, [{ s, t }] with s rising; mouths: those s among them where both roads reach the street; tips: those where it ends without a roof over both; seams: those where it goes on beside the next bore. At every other end a roof begins. look: how the strip is clad (LOOKS in build.js); high: its height. */
  constructor(b, mate, run, mouths, look, high = HIGH, kb = -1, km = -1, tips = [], seams = []) {
    this.b = b; this.mate = mate; this.look = look; this.kb = kb; this.km = km;
    this.rows = run.map(({ s, t }) => { const flat = Math.min(1, ...mouths.map(m => Math.abs(s - m) / RISE)), up = mix(KERB, high, flat), ya = b.height(s, kb * b.half), yc = mate.height(t, km * mate.half), top = Math.max(ya, yc); return { s, t, up, ta: mix(ya, top, flat) + up, tc: mix(yc, top, flat) + up, a: b.at(s, kb * b.half), c: mate.at(t, km * mate.half), ya, yc }; });
    const ends = [this.rows[0], this.rows.at(-1)]; this.mouths = ends.filter(r => mouths.includes(r.s)); this.tips = ends.filter(r => tips.includes(r.s)); /** Where a roof begins: the row, and 1 if it lies before it and one looks out towards larger s, else -1. */ this.heads = ends.flatMap((r, i) => mouths.includes(r.s) || tips.includes(r.s) || seams.includes(r.s) ? [] : [[r, i ? -1 : 1]]);
  }
  /** What the ground has to leave out, beside the cuttings of the bores themselves. */
  holes() { return this.rows.slice(1).map((r, i) => [this.rows[i].a, this.rows[i].c, r.c, r.a]); }
  /** Which part of bore o it runs along: [from, to]. */
  along(o) { const k = o === this.b ? 's' : 't', [p, q] = [this.rows[0][k], this.rows.at(-1)[k]]; return [Math.min(p, q), Math.max(p, q)]; }
  /** On which side of o it lies: -1 left, 1 right. */
  side(o) { return o === this.b ? this.kb : this.km; }
  /** Places for palms on it, as [x, z]. */
  palms() {
    if (this.b.bare) return []; const out = []; let next = APART / 2; const first = this.rows[0].s, last = this.rows.at(-1).s;
    for (const { s, a, c } of this.rows) { if (s - first < next || last - s < APART / 2 || Math.hypot(a[0] - c[0], a[1] - c[1]) < ROOT) continue; out.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]); next = s - first + APART; } return out;
  }
  /** How far its top lies below the pavement that was there, over the flat town: 0 or less; null beside it. */
  drop(x, z, ground) {
    const f = this.b.find(x, z, 16), out = f && f.off * this.kb - this.b.half; if (!f || out < 0) return null; const R = this.rows; if (f.s < R[0].s || f.s > R.at(-1).s) return null;
    let i = 1; while (i < R.length - 1 && R[i].s < f.s) i++; const p = R[i - 1], q = R[i], k = (f.s - p.s) / (q.s - p.s || 1), wide = mix(Math.hypot(p.a[0] - p.c[0], p.a[1] - p.c[1]), Math.hypot(q.a[0] - q.c[0], q.a[1] - q.c[1]), k), t = out / (wide || 1); if (t > 1) return null;
    return mix(mix(p.ta, p.tc, t), mix(q.ta, q.tc, t), k) - KERB - ground(x, z);
  }
}
/** The strip between two ramps drawn by hand; end: 0 for the ramp down into b, 1 for its ramp up. */
function ramp(b, mate, end) {
  const S = end ? b.steps(b.b, b.long) : b.steps(0, b.a), last = S.length - 1, head = end ? 0 : last, mouth = end ? last : 0, lo = end ? 0 : mate.b, hi = end ? mate.a : mate.long;
  return new Median(b, mate, S.map((s, i) => ({ s, t: i === head ? (end ? mate.a : mate.b) : i === mouth ? (end ? 0 : mate.long) : Math.max(lo, Math.min(hi, mate.find(...b.at(s), 30)?.s ?? lo)) })), [S[mouth]], b.looks[end]);
}
/** The strips between two bores wherever both lie open side by side: the two directions of a ring road, and a slip road beside the main one. */
function shared(b, o) {
  const [x0, z0, x1, z1] = b.box, [u0, w0, u1, w1] = o.box; if (x0 > u1 || u0 > x1 || z0 > w1 || w0 > z1) return []; const out = [], slip = b.main || o.main, seam = (o, s) => o.low[0] !== null && s < .3 || o.low[1] !== null && s > o.long - .3;
  for (const kb of [-1, 1]) for (const { rows } of b.cuts) {
    /** What lies beside b at s: the cutting of o with the place there, and on which side of o b is. */
    const look = s => { const f = o.find(...b.at(s, kb * b.half), o.half + WIDE), turn = f ? Math.cos(b.yaw(s) - o.yaw(f.s)) : 0, km = turn > .8 ? -kb : turn < -.8 && kb < 0 ? -1 : 0, gap = f ? km * f.off - o.half : 0, cut = km && (turn > 0 ? gap > -.05 && gap < THIN : gap > .05 && gap < (slip ? THIN : WIDE)) ? o.cuts.find(c => f.s > c.from - .05 && f.s < c.to + .05) ?? null : null; return { s, cut, km, t: cut && Math.max(cut.from, Math.min(cut.to, f.s)) }; };
    /** The last place from p towards q that still has the cutting of p beside it. */
    const edge = (p, q) => { const { cut } = p; for (let n = 0; n < 14; n++) { const m = look((p.s + q.s) / 2); if (m.cut === cut) p = m; else q = m; } return p; };
    let run = [], last = null; const done = () => { const ends = [run[0], run.at(-1)]; if (run.length > SHORT || run.length > 1 && ends.some(q => seam(b, q.s) || seam(o, q.t))) out.push({ run, kb, km: run[0].km }); run = []; };
    for (const { s } of rows) {
      const now = look(s); if (last && last.cut !== now.cut) { if (last.cut) { const p = edge(last, now); if (p !== last) run.push(p); done(); } if (now.cut) { const q = edge(now, last); if (q !== now) run.push(q); } }
      if (now.cut) run.push(now); last = now;
    }
    if (run.length) done();
  }
  const deep = (o, s) => o.ground(...o.at(s)) - o.floor(s), roof = (o, s) => Math.abs(o.cover(s)) < .6;
  return out.map(({ run, kb, km }) => { const all = [run[0], run.at(-1)], seams = all.filter(({ s, t }) => seam(b, s) || seam(o, t)).map(q => q.s), ends = all.filter(q => !seams.includes(q.s)), mouths = ends.filter(({ s, t }) => Math.min(deep(b, s), deep(o, t)) < SHALLOW && (kb === km || Math.max(deep(b, s), deep(o, t)) < SHALLOW)).map(q => q.s), tips = kb === km && !slip ? [] : ends.filter(({ s, t }) => !mouths.includes(s) && !(roof(b, s) && roof(o, t))).map(q => q.s); return new Median(b, o, run, mouths, kb === km ? 'ring' : 'gore', BED, kb, km, tips, seams); });
}
/** One for each end of every pair of bores drawn by hand, and one wherever two others share a cutting. */
export const mediansOf = bores => bores.flatMap((b, i) => { const mate = bores.find(o => o.id === b.beside); return mate ? [ramp(b, mate, 0), ramp(b, mate, 1)] : b.looks.length ? [] : bores.slice(i + 1).flatMap(o => o.looks.length ? [] : shared(b, o)); });
