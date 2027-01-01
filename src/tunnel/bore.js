
/** A slip road keeps to the lane beside it, and for TAPER metres before it leaves the main bore it moves over and makes that one wider; BLEND: so far behind the fork both roads still lie at one height. */
const TAPER = 60, BLEND = 10;
/** A ramp that is moved aside (o.aside) is so within SWAY metres of the street, and back on its line FADE metres under the roof. */
const SWAY = 20, FADE = 50;
export const SIZE = { half: 3.3, wall: .3, clear: 4.1, lid: .45, spare: .2, level: 4, round: 6, rail: .95, step: 2 };
/** Half the painted band between the two directions of a bore for both. */
export const BAND = .5;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Points [x, z] a step apart along a line whose corners are cut twice. */
function even(line, step) {
  let p = line.filter((q, i) => !i || Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) > .5);
  for (let n = 0; n < 3; n++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i], m = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; return [m(.25), m(.75)]; }), p.at(-1)];
  const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const long = far.at(-1), n = Math.round(long / step), out = []; for (let i = 0, k = 0; i <= n; i++) { const s = long * i / n; while (k < p.length - 2 && far[k + 1] < s) k++; const t = (s - far[k]) / (far[k + 1] - far[k] || 1); out.push([p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t]); }
  return { p: out, step: long / n, long };
}
const box = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0 - 6, z0 - 6, x1 + 6, z1 + 6]; };
/** So many points of the line lie in one of a bore's `boxes`. */
const PIECE = 12;
const lengthOf = l => l.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0);
/** The line without its first a and last b metres. */
function trim(line, a, b) {
  const cut = (l, m) => { l = l.map(q => [...q]); while (m > 0 && l.length > 2) { const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]); if (d > m) break; m -= d; l.shift(); } const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) || 1, k = Math.min(1, Math.max(0, m) / d); l[0] = [l[0][0] + (l[1][0] - l[0][0]) * k, l[0][1] + (l[1][1] - l[0][1]) * k]; return l; };
  return cut(cut(line, a).reverse(), b).reverse();
}
/** Can things in the two meet? They can in a bore and its slip roads, and in two slip roads of one bore. */
export const related = (a, b) => !!a && !!b && a.roots.some(r => b.roots.includes(r));
export class Bore {
  /** o: an entry of BORES; down, way, up: lines [[x, z], ...] of the street before it, of itself and of the street behind it, in the direction of traffic; ground(x, z): the height of the land. from, into: the bores that a slip road leaves and runs into (o.from, o.into), if any. Its line runs on through those to their mouths, but only what lies outside them is built; down or up is then empty. */
  constructor(o, down, way, up, ground, from = null, into = null) {
    this.id = o.id; this.name = o.name; this.looks = o.looks || []; this.lining = o.lining; this.beside = o.beside; this.half = o.half ?? SIZE.half; this.kerb = o.kerb ?? 0; this.drive = this.half - this.kerb; this.level = [o.level ?? SIZE.level].flat(); this.lanes = o.lanes ?? 2; this.both = !!o.both; const taper = [o.taper ?? TAPER].flat(); this.lamps = o.lamps; this.buses = o.buses || []; this.ground = ground; this.gaps = []; const start = o.start ?? 0, stop = o.stop ?? 0;
    /* where it parts from another bore, M: first the one it leaves, then the one it runs into */ this.forks = [from && { M: from, leaves: true, taper: taper[0] }, into && { M: into, leaves: false, taper: taper.at(-1) }].filter(Boolean); this.main = from || into; this.roots = [this, ...this.forks.map(f => f.M)]; this.kin = [this]; if (from) down = this.#beside(way, this.forks[0]); if (into) up = this.#beside(way, this.forks.at(-1));
    const all = [...down, ...way, ...up], long = lengthOf(all); this.before = trim(all, 0, long - start); this.after = trim(all, long - stop, 0); const E = even(trim(all, start, stop), SIZE.step); this.p = E.p; this.step = E.step; this.long = E.long; const n = this.p.length;
    this.a = from ? from.a : lengthOf(down) - start + o.early; this.b = into ? this.long - into.long + into.b : this.long - (lengthOf(up) - stop) - o.late;
    if (o.aside) { const P = this.p.map((q, i) => { const s = i * this.step, k = o.aside[0] * soft(s / SWAY) * soft((this.a + FADE - s) / FADE) + o.aside[1] * soft((this.long - s) / SWAY) * soft((s - this.b + FADE) / FADE), a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * k, q[1] + (b[0] - a[0]) / l * k]; }); this.p = P; }
    this.d = this.p.map((q, i) => { const a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    for (const f of this.forks) this.#fork(f);
    this.box = box(this.p); /* where it has no roof, from south to north on its way: a and b as for the bore itself */ this.sky = (o.sky || []).map(g => ({ ...g, a: this.find(...g.from, 40).s, b: this.find(...g.to, 40).s })); this.road = this.#lay(o);
    this.own = box(this.p.filter((_, i) => this.forks.every(f => f.leaves ? i * this.step > f.rim - this.step : i * this.step < f.rim + this.step))); /* own: round what is built of it */
  }
  /** The line of a slip road where it shares the main bore. */
  #beside(way, f) {
    const { M, leaves, taper } = f, q = M.find(...(leaves ? way[0] : way.at(-1)), 30), out = []; f.side = Math.sign(q.off); const spare = M.half - this.half, lane = f.side * (spare - (spare < .05 ? .15 : .05)); /* as wide as the other one, its wall would touch that one's all along */ f.aside = f.side * M.drive * (1 - 1 / M.lanes) - lane;
    for (let s = leaves ? 0 : M.long; leaves ? s < q.s - 2 : s > q.s + 2; s += leaves ? 4 : -4) { const t = clamp(1 - Math.abs(q.s - s) / taper, 0, 1); out.push(M.at(s, lane + (q.off - lane) * t * t * (3 - 2 * t))); }
    return leaves ? out : out.reverse();
  }
  /** Finds where its outer and its inner wall part from the main bore (rim, nose), and opens the wall of that one between them. */
  #fork(f) {
    const { M, leaves, side } = f, dir = leaves ? 1 : -1, end = leaves ? this.long : 0, past = (s, k) => { const q = M.find(...this.at(s, k * this.half), 60); return !q || q.off * side > M.half; };
    const leave = k => { let s = leaves ? 0 : this.long; while (!(past(s, k) && past(s + 10 * dir, k)) && (end - s) * dir > 0) s += dir; /* for good, and not only in a bend */ let a = s - dir, b = s; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (past(m, k)) b = m; else a = m; } return b; };
    f.rim = leave(side); f.nose = leave(-side); const on = (s, k) => { const [x, z] = this.at(s, k * this.half); let m = M.find(x, z, 60).s; for (let i = 0; i < 4; i++) { const [u, w] = M.at(m, side * M.half), y = M.yaw(m); m += (x - u) * Math.sin(y) - (z - w) * Math.cos(y); } return m; }, /* where its wall comes nearest: in a bend that is not quite straight across */ [a, b] = [on(f.rim, side), on(f.nose, -side)].sort((p, q) => p - q);
    M.gaps.push({ k: side, a, b, fork: true }); for (const [k, s] of [[side, f.rim], [-side, f.nose]]) this.gaps.push(leaves ? { k, a: -Infinity, b: s } : { k, a: s, b: Infinity });
  }
  /** How far it still belongs to the main bore there: 1 before the fork, 0 a little behind it. */
  joined(s) { return Math.max(0, ...this.forks.map(f => this.#near(f, s))); }
  #near(f, s) { return clamp(1 - (f.leaves ? s - f.nose : f.nose - s) / BLEND, 0, 1); }
  /** How far beside its line one drives: in the main bore in the middle of the lane there. */
  lead(s) { return this.forks.reduce((m, f) => m + f.aside * clamp((f.leaves ? f.rim - s : s - f.rim) / 20, 0, 1), 0); }
  /** Its own part under the roof: [from, to]. */
  get built() { return [this.forks.find(f => f.leaves)?.rim ?? this.a, this.forks.find(f => !f.leaves)?.rim ?? this.b]; }
  /** Its ramps. A slip road has one, and none if it has a fork at both ends. */
  get ends() { return [[0, this.a], [this.b, this.long]].filter((_, i) => !this.forks.some(f => f.leaves === !i)); }
  /** From where to where across it its road is its own: beside the fork the rest is that of the main bore. */
  span(s, half = this.half) {
    const at = this.forks.find(f => f.leaves ? s < f.nose : s > f.nose); if (!at) return [-half, half]; const { M, side } = at, f = k => { const q = M.find(...this.at(s, k * half), 60); return q.off * side - M.half; }, i = f(-side), o = f(side), t = clamp(-i / (o - i || 1), 0, 1), off = -side * half * (1 - 2 * t);
    return side > 0 ? [off, half] : [-half, off];
  }
  /** Pieces of S, a list of places along it, where the wall on side k stands; with open: where it does not; gaps: only those count. */
  runs(k, S, open = false, gaps = this.gaps) {
    const cuts = gaps.filter(g => g.k === k).sort((p, q) => p.a - q.a), first = S[0], last = S.at(-1), out = [], put = (a, b) => { a = Math.max(a, first); b = Math.min(b, last); if (b - a > .01) out.push([a, ...S.filter(s => s > a + .01 && s < b - .01), b]); }; let at = -Infinity;
    for (const g of cuts) { if (open) put(g.a, g.b); else put(at, g.a); at = g.b; } if (!open) put(at, Infinity); return out;
  }
  #lay(o) {
    const from = this.forks.find(f => f.leaves), into = this.forks.find(f => !f.leaves), n = this.p.length, out = 8, land = Array.from({ length: n + 2 * out }, (_, i) => this.ground(...this.along((i - out) * this.step))), first = from ? out + Math.ceil(from.nose / this.step) : out + Math.round(this.level[0] / this.step), last = into ? out + Math.floor(into.nose / this.step) : n - 1 + out - Math.round((this.level[1] ?? SIZE.level) / this.step), shared = h => { for (const { M, leaves } of this.forks) for (let i = leaves ? 0 : last; i <= (leaves ? first : h.length - 1); i++) h[i] = M.floor(clamp(M.find(...this.along((i - out) * this.step), 60)?.s ?? (leaves ? 0 : M.long), 0, M.long)); return h; }, top = land.map((_, i) => { const s = (i - out) * this.step; if (s < this.a - this.step || s > this.b + this.step || this.sky.some(g => s > g.a + this.step && s < g.b - this.step)) return Infinity; const [x, z] = this.along(s), deep = Math.min(Infinity, ...(o.under || []).map(u => Math.hypot(x - u.x, z - u.z) < u.wide ? u.low : Infinity)); return Math.min(deep, ...[-1, -.5, 0, .5, 1].map(k => this.ground(...this.at(s, k * (this.half + SIZE.wall))))) - SIZE.clear - SIZE.lid - SIZE.spare; });
    let h = shared(land.slice());
    const supports = [first];
    for (let i = first + 1; i <= last; i++) {
      if (i !== last && !Number.isFinite(top[i])) continue;
      if (i !== last) h[i] = top[i];
      while (supports.length > 1) {
        const a = supports.at(-2), b = supports.at(-1);
        if ((h[b] - h[a]) * (i - b) < (h[i] - h[b]) * (b - a)) break;
        supports.pop();
      }
      supports.push(i);
    }
    for (let k = 1; k < supports.length; k++) {
      const a = supports[k - 1], b = supports[k], slope = (h[b] - h[a]) / (b - a);
      for (let i = a + 1; i < b; i++) h[i] = h[a] + slope * (i - a);
    }
    for (let r = 0; r < SIZE.round; r++) h = h.map((v, i, a) => i && i < a.length - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v);
    return shared(h).slice(out, out + n);
  }
  /** As at(), but straight on beyond both ends. */
  along(s) { const e = s < 0 ? 0 : s > this.long ? this.long : s, [x, z] = this.at(e), [dx, dz] = this.d[e === this.long ? this.d.length - 1 : 0]; return [x + dx * (s - e), z + dz * (s - e)]; }
  /** The place s metres along and off metres to the right. */
  at(s, off = 0) { const u = clamp(s / this.step, 0, this.p.length - 1), i = Math.min(this.p.length - 2, Math.floor(u)), t = u - i, m = k => this.p[i][k] + (this.p[i + 1][k] - this.p[i][k]) * t, dx = this.d[i][0] + (this.d[i + 1][0] - this.d[i][0]) * t, dz = this.d[i][1] + (this.d[i + 1][1] - this.d[i][1]) * t; return [m(0) - dz * off, m(1) + dx * off]; }
  /** Its bearing there, as a yaw. */
  yaw(s) { const [dx, dz] = this.d[clamp(Math.round(s / this.step), 0, this.d.length - 1)]; return Math.atan2(dx, -dz); }
  /** Where x, z lies: { s, off }, or null if that is not on or near the line. s runs on before 0 and past the end. */
  find(x, z, reach = this.half + 2) {
    const [x0, z0, x1, z1] = this.box; if (x < x0 - 12 || z < z0 - 12 || x > x1 + 12 || z > z1 + 12) return null; let s = 0, cross = 0, len2 = 1, bd = Infinity; const P = this.p, n = P.length;
    for (let i = 0; i < n - 1; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = dx * dx + dz * dz; let t = ((x - ax) * dx + (z - az) * dz) / L; if (i) t = Math.max(0, t); if (i < n - 2) t = Math.min(1, t); const ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; s = (i + t) * this.step; cross = dx * ez - dz * ex; len2 = L; } }
    const off = cross / Math.sqrt(len2); return Math.abs(off) <= reach ? { s, off } : null;
  }
  /** Height of the road s metres along. */
  floor(s) { const u = clamp(s / this.step, 0, this.road.length - 1), i = Math.min(this.road.length - 2, Math.floor(u)); return this.road[i] + (this.road[i + 1] - this.road[i]) * (u - i); }
  /** The same off metres to the right: level, but at both ends as the street lies there. */
  height(s, off) { const j = this.joined(s), y = j < 1 ? this.#own(s, off) : 0; if (!j) return y; const { M } = this.forks.find(f => this.#near(f, s) === j), f = M.find(...this.at(s, off), 60); return y + (M.height(f.s, f.off) - y) * j; }
  #own(s, off) { const e = Math.min(s, this.long - s) / 6; if (e >= 1) return this.floor(s); const k = 1 - Math.max(0, e), u = clamp(s, 0, this.long); return this.floor(s) + (this.ground(...this.at(u, off)) - this.floor(s)) * k * k * (3 - 2 * k); }
  slope(s, r = 1.4) { return (this.floor(s + r) - this.floor(s - r)) / (2 * r); }
  /** From the road to the top of the slab over it. */
  get headroom() { return SIZE.clear + SIZE.lid; }
  #covers; #boxes;
  /** Boxes round short pieces of it, half its width to each side: a long one that runs aslant has half the town in its `box`. */
  get boxes() { return this.#boxes ||= Array.from({ length: Math.ceil((this.p.length - 1) / PIECE) }, (_, i) => { const [x0, z0, x1, z1] = box(this.p.slice(i * PIECE, (i + 1) * PIECE + 1)), r = this.half + .1; return [x0 - r, z0 - r, x1 + r, z1 + r]; }); }
  roofed(s) { return s > this.a && s < this.b && !this.sky.some(g => s >= g.a && s <= g.b); }
  /** Its roofs as [from, to], with what belongs to another bore at a fork. */
  get covers() { if (this.#covers) return this.#covers; const L = [this.a, ...this.sky.flatMap(g => [g.a, g.b]), this.b]; return this.#covers = L.flatMap((s, i) => i % 2 ? [] : [[s, L[i + 1]]]); }
  /** The same, its own part only. */
  get roofs() { const [p, q] = this.built; return this.covers.map(([a, b]) => [Math.max(a, p), Math.min(b, q)]).filter(([a, b]) => b > a); }
  /** The roof over s, or the nearest one. */
  cover(s) { const L = this.covers, far = ([a, b]) => Math.max(a - s, s - b, 0); return L.reduce((m, c) => far(c) < far(m) ? c : m); }
  /** All that is open to the sky: its ramps, and where it has no roof (sky). */
  get cuts() { return [...this.ends.map(([a, b]) => ({ a, b, look: this.looks[a ? 1 : 0] })), ...this.sky.map(g => ({ a: g.a, b: g.b, look: g.look, sky: g }))]; }
  /** How far beside its line a cutting reaches on side k: to the outside of the wall, or up the steps of a bank (sky.bank metres wide, over ease metres at either end). */
  bank(s, k) { const g = k > 0 && this.sky.find(g => g.bank && s > g.a && s < g.b); return g ? g.bank * soft((s - g.a - g.ease[0]) / 20) * soft((g.b - g.ease[1] - s) / 20) : 0; }
  reach(s, k) { return k * (this.half + SIZE.wall + this.bank(s, k)); }
  /** All s where something is built: the steps of the line from a to b, with a and b themselves. */
  steps(a, b) { const L = [a]; for (let i = Math.ceil(a / this.step + .01); i * this.step < b - .01; i++) L.push(i * this.step); L.push(b); return L; }
  /** The open cuttings as four-cornered pieces of the map, edge to edge: [[x, z] x 4]. */
  holes() { return this.cuts.flatMap(({ a, b }) => this.#strips(this.steps(a, b))); }
  /** The same for all of it that lies lower than y. */
  below(y) { return this.#strips(this.steps(0, this.long)).filter((_, i) => this.floor((i + .5) * this.step) < y); }
  #strips(L) { const P = (s, k) => this.at(s, this.reach(s, k)); return L.slice(1).map((s, i) => [P(L[i], -1), P(L[i], 1), P(s, 1), P(s, -1)]); }
  /** Its side walls for whatever drives in it, as [x, z, x, z]. */
  walls(off) { return [-1, 1].flatMap(k => this.runs(k, this.steps(0, this.long)).flatMap(L => L.slice(1).map((s, i) => [...this.at(L[i], k * off), ...this.at(s, k * off)]))); }
  /** Both edges of a cutting as [x, z, x, z], from a to b. */
  sides(a, b) { const L = this.steps(a, b); return [-1, 1].flatMap(k => L.slice(1).map((s, i) => [...this.at(L[i], this.reach(L[i], k)), ...this.at(s, this.reach(s, k))])); }
}
