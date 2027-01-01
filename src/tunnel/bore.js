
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
const lengthOf = l => l.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0);
/** The line without its first a and last b metres. */
function trim(line, a, b) {
  const cut = (l, m) => { l = l.map(q => [...q]); while (m > 0 && l.length > 2) { const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]); if (d > m) break; m -= d; l.shift(); } const d = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) || 1, k = Math.min(1, Math.max(0, m) / d); l[0] = [l[0][0] + (l[1][0] - l[0][0]) * k, l[0][1] + (l[1][1] - l[0][1]) * k]; return l; };
  return cut(cut(line, a).reverse(), b).reverse();
}
export class Bore {
  /** o: an entry of BORES; down, way, up: lines [[x, z], ...] of the street before it, of itself and of the street behind it, in the direction of traffic; ground(x, z): the height of the land. main: the bore that a slip road leaves (o.from) or runs into (o.into). Its line runs on through that one to its mouth, but only what lies outside it is built; down or up is then empty. */
  constructor(o, down, way, up, ground, main = null) {
    this.id = o.id; this.name = o.name; this.looks = o.looks || []; this.lining = o.lining; this.beside = o.beside; this.half = o.half ?? SIZE.half; this.kerb = o.kerb ?? 0; this.drive = this.half - this.kerb; this.level = [o.level ?? SIZE.level].flat(); this.lanes = o.lanes ?? 2; this.both = !!o.both; this.taper = o.taper ?? TAPER; this.lamps = o.lamps; this.buses = o.buses || []; this.ground = ground; this.main = main; this.net = main || this; this.kin = [this]; this.gaps = []; this.leaves = !!main && !!o.from; const start = o.start ?? 0, stop = o.stop ?? 0; if (main) { const run = this.#beside(way); if (o.from) down = run; else up = run; }
    const all = [...down, ...way, ...up], long = lengthOf(all); this.before = trim(all, 0, long - start); this.after = trim(all, long - stop, 0); const E = even(trim(all, start, stop), SIZE.step); this.p = E.p; this.step = E.step; this.long = E.long; const n = this.p.length;
    this.a = main && o.from ? main.a : lengthOf(down) - start + o.early; this.b = main && o.into ? this.long - main.long + main.b : this.long - (lengthOf(up) - stop) - o.late;
    if (o.aside) { const P = this.p.map((q, i) => { const s = i * this.step, k = o.aside[0] * soft(s / SWAY) * soft((this.a + FADE - s) / FADE) + o.aside[1] * soft((this.long - s) / SWAY) * soft((s - this.b + FADE) / FADE), a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * k, q[1] + (b[0] - a[0]) / l * k]; }); this.p = P; }
    this.d = this.p.map((q, i) => { const a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    if (main) this.#fork(); this.road = this.#lay(o);
    const box = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0 - 6, z0 - 6, x1 + 6, z1 + 6]; };
    this.box = box(this.p); this.own = main ? box(this.p.filter((_, i) => this.leaves ? i * this.step > this.rim - this.step : i * this.step < this.rim + this.step)) : this.box; /* own: round what is built of it */
  }
  /** The line of a slip road where it shares the main bore. */
  #beside(way) {
    const M = this.main, q = M.find(...(this.leaves ? way[0] : way.at(-1)), 30), out = []; this.side = Math.sign(q.off); const lane = this.side * Math.max(0, M.half - this.half - .05); this.aside = this.side * M.drive / 2 - lane;
    for (let s = this.leaves ? 0 : M.long; this.leaves ? s < q.s - 2 : s > q.s + 2; s += this.leaves ? 4 : -4) { const t = clamp(1 - Math.abs(q.s - s) / this.taper, 0, 1); out.push(M.at(s, lane + (q.off - lane) * t * t * (3 - 2 * t))); }
    return this.leaves ? out : out.reverse();
  }
  /** Finds where its outer and its inner wall part from the main bore (rim, nose), and opens the wall of that one between them. */
  #fork() {
    const M = this.main, dir = this.leaves ? 1 : -1, end = this.leaves ? this.long : 0, past = (s, k) => { const f = M.find(...this.at(s, k * this.half), 60); return !f || f.off * this.side > M.half; };
    const leave = k => { let s = this.leaves ? 0 : this.long; while (!(past(s, k) && past(s + 10 * dir, k)) && (end - s) * dir > 0) s += dir; /* for good, and not only in a bend */ let a = s - dir, b = s; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (past(m, k)) b = m; else a = m; } return b; };
    this.rim = leave(this.side); this.nose = leave(-this.side); const on = (s, k) => M.find(...this.at(s, k * this.half), 60).s, [a, b] = [on(this.rim, this.side), on(this.nose, -this.side)].sort((p, q) => p - q);
    M.gaps.push({ k: this.side, a, b }); for (const [k, s] of [[this.side, this.rim], [-this.side, this.nose]]) this.gaps.push(this.leaves ? { k, a: -Infinity, b: s } : { k, a: s, b: Infinity }); M.kin.push(this); this.kin = M.kin;
  }
  /** How far it still belongs to the main bore there: 1 before the fork, 0 a little behind it. */
  joined(s) { return this.main ? clamp(1 - (this.leaves ? s - this.nose : this.nose - s) / BLEND, 0, 1) : 0; }
  /** How far beside its line one drives: in the main bore in the middle of the lane there. */
  lead(s) { return this.main ? this.aside * clamp((this.leaves ? this.rim - s : s - this.rim) / 20, 0, 1) : 0; }
  /** Its own part under the roof: [from, to]. */
  get built() { return [this.main && this.leaves ? this.rim : this.a, this.main && !this.leaves ? this.rim : this.b]; }
  /** Its ramps. A slip road has one. */
  get ends() { return [[0, this.a], [this.b, this.long]].filter((_, i) => !this.main || i === (this.leaves ? 1 : 0)); }
  /** From where to where across it its road is its own: beside the fork the rest is that of the main bore. */
  span(s, half = this.half) {
    const M = this.main; if (!M || (this.leaves ? s >= this.nose : s <= this.nose)) return [-half, half]; const f = k => { const q = M.find(...this.at(s, k * half), 60); return q.off * this.side - M.half; }, i = f(-this.side), o = f(this.side), t = clamp(-i / (o - i || 1), 0, 1), off = -this.side * half * (1 - 2 * t);
    return this.side > 0 ? [off, half] : [-half, off];
  }
  /** Pieces of S, a list of places along it, where the wall on side k stands; with open: where it does not. */
  runs(k, S, open = false) {
    const cuts = this.gaps.filter(g => g.k === k).sort((p, q) => p.a - q.a), first = S[0], last = S.at(-1), out = [], put = (a, b) => { a = Math.max(a, first); b = Math.min(b, last); if (b - a > .01) out.push([a, ...S.filter(s => s > a + .01 && s < b - .01), b]); }; let at = -Infinity;
    for (const g of cuts) { if (open) put(g.a, g.b); else put(at, g.a); at = g.b; } if (!open) put(at, Infinity); return out;
  }
  #lay(o) {
    const M = this.main, n = this.p.length, out = 8, land = Array.from({ length: n + 2 * out }, (_, i) => this.ground(...this.along((i - out) * this.step))), edge = M ? out + (this.leaves ? Math.ceil : Math.floor)(this.nose / this.step) : 0, first = M && this.leaves ? edge : out + Math.round(this.level[0] / this.step), last = M && !this.leaves ? edge : n - 1 + out - Math.round((this.level[1] ?? SIZE.level) / this.step), shared = h => { if (M) for (let i = this.leaves ? 0 : last; i <= (this.leaves ? first : h.length - 1); i++) h[i] = M.floor(clamp(M.find(...this.along((i - out) * this.step), 60)?.s ?? (this.leaves ? 0 : M.long), 0, M.long)); return h; }, top = land.map((_, i) => { const s = (i - out) * this.step; if (s < this.a - this.step || s > this.b + this.step) return Infinity; const [x, z] = this.along(s), deep = Math.min(Infinity, ...(o.under || []).map(u => Math.hypot(x - u.x, z - u.z) < u.wide ? u.low : Infinity)); return Math.min(deep, ...[-1, -.5, 0, .5, 1].map(k => this.ground(...this.at(s, k * (this.half + SIZE.wall))))) - SIZE.clear - SIZE.lid - SIZE.spare; });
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
  height(s, off) { const j = this.joined(s), y = j < 1 ? this.#own(s, off) : 0; if (!j) return y; const f = this.main.find(...this.at(s, off), 60); return y + (this.main.height(f.s, f.off) - y) * j; }
  #own(s, off) { const e = Math.min(s, this.long - s) / 6; if (e >= 1) return this.floor(s); const k = 1 - Math.max(0, e), u = clamp(s, 0, this.long); return this.floor(s) + (this.ground(...this.at(u, off)) - this.floor(s)) * k * k * (3 - 2 * k); }
  slope(s, r = 1.4) { return (this.floor(s + r) - this.floor(s - r)) / (2 * r); }
  /** From the road to the top of the slab over it. */
  get headroom() { return SIZE.clear + SIZE.lid; }
  roofed(s) { return s > this.a && s < this.b; }
  /** All s where something is built: the steps of the line from a to b, with a and b themselves. */
  steps(a, b) { const L = [a]; for (let i = Math.ceil(a / this.step + .01); i * this.step < b - .01; i++) L.push(i * this.step); L.push(b); return L; }
  /** The open cuttings as four-cornered pieces of the map, edge to edge: [[x, z] x 4]. */
  holes(off = this.half + SIZE.wall) { return this.ends.flatMap(([a, b]) => { const L = this.steps(a, b); return L.slice(1).map((s, i) => [this.at(L[i], -off), this.at(L[i], off), this.at(s, off), this.at(s, -off)]); }); }
  /** Its side walls for whatever drives in it, as [x, z, x, z]. */
  walls(off) { return [-1, 1].flatMap(k => this.runs(k, this.steps(0, this.long)).flatMap(L => L.slice(1).map((s, i) => [...this.at(L[i], k * off), ...this.at(s, k * off)]))); }
  /** Both side walls as [x, z, x, z], from a to b, off metres from the middle. */
  sides(off, a = 0, b = this.long) { const L = this.steps(a, b); return [-off, off].flatMap(k => L.slice(1).map((s, i) => [...this.at(L[i], k), ...this.at(s, k)])); }
}
