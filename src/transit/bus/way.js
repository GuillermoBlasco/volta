// The way of one bus line through our streets, unpacked from public/data/transit/ways.json (tools/ways.py says how it is packed). No three.js here.
const RANKS = 8, LEAD = 300, MOUTH = 15;
/** CLEAR: metres from the wall of a ramp to the middle of a bus beside it; EASE: metres over which it moves there; ALONG: cosine of the angle up to which it runs beside a ramp and not across; BY: metres beside the box round a tunnel at which a way still counts as near. */
const CLEAR = 1.9, EASE = 26, ALONG = .7, BY = 14;
export class Way {
  /** o: one entry of ways.json, S: the street graph */
  constructor(o, S) { this.o = o; this.line = o.l; this.op = o.op; this.dir = o.d; this.S = S; let m = 0; this.stops = o.s.map(d => (m += d) / 10); this.led = new Set(); if (S.bores) for (const b of [...new Set(S.bores.values()), ...S.links]) if (b.buses.includes(this.line)) this.under(b); if (S.bores && o.p.some(p => typeof p[1] !== 'string')) this.mend(); }
  /** The pieces in driving order: { n: street * 2 + direction, m: metres where it begins, L } or, where we have no street, { P: [x, z, ...], C: metres at each point, m, L }. */
  get seq() {
    if (this.list) return this.list; const S = this.S, out = this.list = []; let m = 0; const Q = {}, end = (n, last) => { const e = n >> 1, d = n & 1; S.at(e, !!d === last ? S.len[e] : 0, Q); return [Q.x, Q.z]; };
    this.o.p.forEach((p, i) => {
      if (typeof p[1] === 'string') { let n = p[0]; const add = () => { const L = S.len[n >> 1]; out.push({ n, m, L }); m += L; }; add(); for (const c of p[1]) { n = this.exits(n & 1 ? S.b[n >> 1] : S.a[n >> 1])[parseInt(c, 36)]; add(); } return; }
      const P = p.slice(), was = out[out.length - 1], next = this.o.p[i + 1]; if (was?.n !== undefined) P.unshift(...end(was.n, true)); if (typeof next?.[1] === 'string') P.push(...end(next[0], false));
      const C = [0]; for (let k = 2; k < P.length; k += 2) C.push(C[C.length - 1] + Math.hypot(P[k] - P[k - 2], P[k + 1] - P[k - 1])); const L = C[C.length - 1]; out.push({ P, C, m, L }); m += L;
    }); this.long = m; return out;
  }
  /** Leads the way through a tunnel instead of over the hill, if it comes out of its far mouth, or goes in at the near one and on from the street behind the far one: from the street before from which the near one is reached soonest. The bore is noted in `led`. The stops behind it come nearer by as much as the way gets shorter. */
  under(b) {
    const S = this.S, q = this.seq, down = b.down ?? b.main?.down, up = b.up ?? b.main?.up, on = up * 2 + 1, starts = r => r.n & 1 ? S.a[r.n >> 1] : S.b[r.n >> 1], near = q.findIndex((r, i) => r.n >> 1 === down && q[i + 1]?.P); let tail = [], end = q.findIndex((r, i) => i && q[i - 1].P && r.n >> 1 === up);
    if (end < 0 && near >= 0) { end = q.findIndex((r, i) => i > near && i < near + 6 && r.n !== undefined && starts(r) === S.b[up]); tail = [on]; }
    if (b.link) { /* its stop stands at the mouth: the bus halts before the ramp */ const r = q[near]; if (r) this.stops = this.stops.map(s => s > r.m && s < r.m + r.L + MOUTH ? r.m : s); if (end < 0) { end = q.findIndex(r => r.n !== undefined && starts(r) === S.b[up]); tail = [on]; } }
    const lead = new Map([[S.a[down], [down * 2 + 1]]]), queue = [[S.a[down], 0]]; if (end < 0) return;
    for (const [node, far] of queue) for (const e of S.adj[node]) for (const d of [1, 0]) { const from = d ? S.a[e] : S.b[e]; if ((d ? S.b[e] : S.a[e]) !== node || !d && S.one[e] || S.rank[e] > RANKS || lead.has(from) || far + S.len[e] > LEAD) continue; lead.set(from, [e * 2 + d, ...lead.get(node)]); queue.push([from, far + S.len[e]]); }
    let i = -1, to, best = Infinity; const was = q[end].m;
    for (let k = end - 1; k >= 0; k--) { const { n, m, L } = q[k], from = m + L; if (this.stops.some(s => s > from && s < was)) break; const way = n === undefined ? null : n >> 1 === down ? [] : lead.get(n & 1 ? S.b[n >> 1] : S.a[n >> 1]), all = way && way.reduce((s, n) => s + S.len[n >> 1], from); if (way && all < best) { best = all; i = k; to = way; } }
    if (i < 0) return;
    let m = 0; this.list = [...q.slice(0, i + 1), ...[...to, b.edge * 2 + 1, ...tail].map(n => ({ n, L: S.len[n >> 1] })), ...q.slice(end)]; for (const r of this.list) { r.m = m; m += r.L; } this.long = m; for (const t of b.bores ?? [b, b.main]) if (t) this.led.add(t); this.stops = this.stops.map(s => s < was ? s : s + q[end].m - was);
  }
  /** Is there no street for piece r, or only the bottom of a trench? */
  gone(r) { return !!r.P || !!this.S.shut?.has(r.n >> 1) && !this.S.bores.has(r.n >> 1); }
  /** Where the timetable has no street for it, or one that now lies at the bottom of a trench, the bus takes the streets and tunnels that lead there, if they are about as long. */
  mend() {
    const all = [...new Set(this.S.bores.values())], gone = r => this.gone(r), o = {}, over = (a, b) => { for (let m = a; m < b; m += 4) { this.middle(m, o); if (all.some(t => { const f = t.find(o.x, o.z, t.half); return f && f.s > 0 && f.s < t.long; })) return true; } return false; };
    for (let i = 1; i < this.seq.length - 1; i++) { const q = this.seq; if (!gone(q[i])) continue; let j = i; while (j < q.length - 1 && gone(q[j + 1])) j++; if (j < q.length - 1 && over(q[i].m, q[j].m + q[j].L)) j = this.detour(i, j); i = j; }
  }
  /** Puts streets and tunnels in the place of the pieces i to j, and of up to two before and one behind them where those lead nowhere. Returns the last piece that it has looked at. */
  detour(i, j) {
    const S = this.S, q = this.seq, ends = (r, last) => (r.n & 1) === (last ? 1 : 0) ? S.b[r.n >> 1] : S.a[r.n >> 1]; let best = null;
    for (const a of [i - 1, i - 2, i - 3]) for (const b of [j + 1, j + 2]) {
      if (a < 0 || b >= q.length || q[a].P && q[a + 1].P || q[b].P && q[b - 1].P) continue; const from = q[a].m + q[a].L, was = q[b].m - from, skip = i - 1 - a + b - j - 1, most = was * 1.35 + 150; if (this.stops.some(s => s > from && s < q[b].m)) continue;
      const start = q[a].P ? ends(q[a + 1], false) : ends(q[a], true), goal = q[b].P ? ends(q[b - 1], true) : ends(q[b], false), far = new Map([[start, { m: 0, by: null, n: q[a].n ?? -2 }]]), open = [[0, start]];
      while (open.length) { let k = 0; for (let w = 1; w < open.length; w++) if (open[w][0] < open[k][0]) k = w; const [m, v] = open.splice(k, 1)[0]; if (v === goal) break; const at = far.get(v); if (m > at.m) continue; for (const e of [...S.adj[v], ...S.through.get(v) ?? []]) for (const d of [1, 0]) { if ((d ? S.a[e] : S.b[e]) !== v || !d && S.one[e] || S.rank[e] > RANKS || e === at.n >> 1) continue; const w = d ? S.b[e] : S.a[e], l = m + S.len[e]; if (l > most || l >= (far.get(w)?.m ?? Infinity)) continue; far.set(w, { m: l, by: v, n: e * 2 + d }); open.push([l, w]); } }
      const end = far.get(goal); if (!end) continue; const cost = Math.abs(end.m - was) + skip * 60; if (best && best.cost <= cost) continue; const way = []; for (let v = goal; far.get(v).by !== null; v = far.get(v).by) way.unshift(far.get(v).n); best = { cost, a, b, way };
    }
    if (!best) return j; const { a, b, way } = best, was = q[b].m, bores = [q[a].n, ...way, q[b].n].filter(n => n !== undefined).flatMap(n => [S.bores.get(n >> 1), S.twice.get(n >> 1)]).filter(Boolean);
    let m = 0; this.list = [...q.slice(0, a + 1), ...way.map(n => ({ n, L: S.len[n >> 1] })), ...q.slice(b)]; for (const r of this.list) { r.m = m; m += r.L; } this.long = m; const now = this.list[a + 1 + way.length].m; this.stops = this.stops.map(s => s < was ? s : s + now - was);
    if (way.some(n => n >> 1 >= S.n || S.bores.has(n >> 1))) for (let t of bores) for (; t; t = t.main) this.led.add(t); return a + 1 + way.length;
  }
  /** Same order as in tools/ways.py: the letters of a way count along this list. */
  exits(node) { const S = this.S, L = []; for (const e of S.whole?.get(node) ?? S.adj[node]) for (const d of [1, 0]) if ((d ? S.a[e] : S.b[e]) === node && S.rank[e] <= RANKS) L.push(e * 2 + d); return L; }
  /** Which piece metre m lies on. */
  piece(m) { const q = this.seq; let a = 0, b = q.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (q[c].m <= m) a = c; else b = c - 1; } return a; }
  /** Every second metre of piece q that can lie in box [x0, z0, x1, z1] or a little beside it. Most lines go on for many kilometres outside the city, where there is no tunnel. */
  near(q, [x0, z0, x1, z1]) {
    const L = [], { P, C } = q, take = (a, b) => { for (let s = 2 * Math.ceil((a - 1) / 2) + 1; s < b; s += 2) L.push(s); }; if (!P) { take(1, q.L); return L; }
    for (let k = 1; k < C.length; k++) { const [x, z, u, w] = P.slice(k * 2 - 2, k * 2 + 2); if (Math.max(x, u) > x0 - BY && Math.min(x, u) < x1 + BY && Math.max(z, w) > z0 - BY && Math.min(z, w) < z1 + BY) take(Math.max(1, C[k - 1]), C[k]); }
    return L;
  }
  /** Where the street leads into a tunnel that the bus does not take, its ramp lies open in the road: [from, to, metres to the right] by which the bus passes beside it, on the side where no other ramp is. */
  get beside() {
    if (this.past) return this.past; const L = this.past = [], { S, led } = this; if (!S.bores) return L; const all = [...new Set(S.bores.values())], open = (x, z, r) => all.some(b => { const f = b.find(x, z, b.half + r); return f && b.ends.some(([a, c]) => f.s > a && f.s < c); });
    for (const q of this.seq) {
      const gone = this.gone(q), bores = (gone ? all : [S.bores.get(q.n >> 1), S.twice.get(q.n >> 1)]).filter(b => b && !led.has(b)); if (!bores.length) continue;
      for (const b of bores) {
        const wide = b.half + CLEAR, met = this.near(q, b.box).map(s => ({ ...this.middle(q.m + s), m: q.m + s })).flatMap(p => { const f = b.find(p.x, p.z, wide), way = f ? Math.sin(b.yaw(f.s)) * p.dx - Math.cos(b.yaw(f.s)) * p.dz : 0; return Math.abs(way) > ALONG ? [{ p, s: f.s, off: f.off * Math.sign(way) }] : []; }); if (!met.length) continue;
        for (const [a, c] of gone ? b.cuts.map(c => [c.from, c.to]) : b.ends) {
          const run = met.filter(r => r.s >= a && r.s <= c); if (!run.length) continue;
          const [by] = [-1, 1].map(side => { const by = run.map(r => side * wide - r.off).reduce((m, v) => Math.abs(v) > Math.abs(m) ? v : m); return [by, Math.abs(by) + 20 * run.filter(({ p }) => open(p.x - p.dz * by, p.z + p.dx * by, CLEAR - .5)).length]; }).sort((p, r) => p[1] - r[1])[0];
          L.push([run[0].p.m, run.at(-1).p.m, by]);
        }
      }
    }
    return L;
  }
  /** Where the bus drives m metres along its way. */
  at(m, o = {}) {
    this.middle(m, o); let by = 0; for (const [a, b, q] of this.beside) { const t = Math.max(0, 1 - Math.max(a - m, m - b, 0) / EASE), k = q * t * t * (3 - 2 * t); if (Math.abs(k) > Math.abs(by)) by = k; } if (by) { o.x -= o.dz * by; o.z += o.dx * by; } return o;
  }
  /** The point m metres along: the middle of the street, or the line where there is none. */
  middle(m, o = {}) {
    const i = this.piece(m), q = this.seq[i], s = Math.max(0, Math.min(q.L, m - q.m)); o.i = i; o.s = s;
    if (q.P) { let k = 1; while (k < q.C.length - 1 && q.C[k] < s) k++; const P = q.P, x = P[k * 2 - 2], z = P[k * 2 - 1], l = q.C[k] - q.C[k - 1] || 1, dx = (P[k * 2] - x) / l, dz = (P[k * 2 + 1] - z) / l, t = s - q.C[k - 1]; o.x = x + dx * t; o.z = z + dz * t; o.dx = dx; o.dz = dz; return o; }
    const e = q.n >> 1, d = q.n & 1; this.S.at(e, d ? s : q.L - s, o); if (!d) { o.dx = -o.dx; o.dz = -o.dz; } return o;
  }
}
/** The ways of all lines, found by the stops of a timetable's pattern. */
export class Ways {
  constructor(data, S) { if (data.n !== S.n) console.warn('ways.json belongs to another street graph: run tools/ways.py'); this.ok = data.n === S.n; this.all = this.ok ? data.ways.map(o => new Way(o, S)) : []; this.by = new Map(this.all.map(w => [w.op + w.line + '/' + w.o.k, w])); }
  static key(ids) { let h = 2166136261; for (const c of ids.join(',')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); }
  find(op, line, ids) { return this.by.get(op + line + '/' + Ways.key(ids)) || null; }
}
