// The way of one bus line through our streets, unpacked from public/data/transit/ways.json (tools/ways.py says how it is packed). No three.js here.
const RANKS = 8, LEAD = 300, MOUTH = 15;
export class Way {
  /** o: one entry of ways.json, S: the street graph */
  constructor(o, S) { this.o = o; this.line = o.l; this.op = o.op; this.dir = o.d; this.S = S; let m = 0; this.stops = o.s.map(d => (m += d) / 10); if (S.bores) for (const b of [...new Set(S.bores.values()), ...S.links]) if (b.buses.includes(this.line)) this.under(b); }
  /** The pieces in driving order: { n: street * 2 + direction, m: metres where it begins, L } or, where we have no street, { P: [x, z, ...], C: metres at each point, m, L }. */
  get seq() {
    if (this.list) return this.list; const S = this.S, out = this.list = []; let m = 0; const Q = {}, end = (n, last) => { const e = n >> 1, d = n & 1; S.at(e, !!d === last ? S.len[e] : 0, Q); return [Q.x, Q.z]; };
    this.o.p.forEach((p, i) => {
      if (typeof p[1] === 'string') { let n = p[0]; const add = () => { const L = S.len[n >> 1]; out.push({ n, m, L }); m += L; }; add(); for (const c of p[1]) { n = this.exits(n & 1 ? S.b[n >> 1] : S.a[n >> 1])[parseInt(c, 36)]; add(); } return; }
      const P = p.slice(), was = out[out.length - 1], next = this.o.p[i + 1]; if (was?.n !== undefined) P.unshift(...end(was.n, true)); if (typeof next?.[1] === 'string') P.push(...end(next[0], false));
      const C = [0]; for (let k = 2; k < P.length; k += 2) C.push(C[C.length - 1] + Math.hypot(P[k] - P[k - 2], P[k + 1] - P[k - 1])); const L = C[C.length - 1]; out.push({ P, C, m, L }); m += L;
    }); this.long = m; return out;
  }
  /** Leads the way through a tunnel instead of over the hill, if it comes out of its far mouth, or goes in at the near one and on from the street behind the far one: from the street before from which the near one is reached soonest. The stops behind it come nearer by as much as the way gets shorter. */
  under(b) {
    const S = this.S, q = this.seq, on = b.up * 2 + 1, starts = r => r.n & 1 ? S.a[r.n >> 1] : S.b[r.n >> 1], near = q.findIndex((r, i) => r.n >> 1 === b.down && q[i + 1]?.P); let tail = [], end = q.findIndex((r, i) => i && q[i - 1].P && r.n >> 1 === b.up);
    if (end < 0 && near >= 0) { end = q.findIndex((r, i) => i > near && i < near + 6 && r.n !== undefined && starts(r) === S.b[b.up]); tail = [on]; }
    if (b.link) { /* its stop stands at the mouth: the bus halts before the ramp */ const r = q[near]; if (r) this.stops = this.stops.map(s => s > r.m && s < r.m + r.L + MOUTH ? r.m : s); if (end < 0) { end = q.findIndex(r => r.n !== undefined && starts(r) === S.b[b.up]); tail = [on]; } }
    const lead = new Map([[S.a[b.down], [b.down * 2 + 1]]]), queue = [[S.a[b.down], 0]]; if (end < 0) return;
    for (const [node, far] of queue) for (const e of S.adj[node]) for (const d of [1, 0]) { const from = d ? S.a[e] : S.b[e]; if ((d ? S.b[e] : S.a[e]) !== node || !d && S.one[e] || S.rank[e] > RANKS || lead.has(from) || far + S.len[e] > LEAD) continue; lead.set(from, [e * 2 + d, ...lead.get(node)]); queue.push([from, far + S.len[e]]); }
    let i = -1, to, best = Infinity; const was = q[end].m;
    for (let k = end - 1; k >= 0; k--) { const { n, m, L } = q[k], from = m + L; if (this.stops.some(s => s > from && s < was)) break; const way = n === undefined ? null : n >> 1 === b.down ? [] : lead.get(n & 1 ? S.b[n >> 1] : S.a[n >> 1]), all = way && way.reduce((s, n) => s + S.len[n >> 1], from); if (way && all < best) { best = all; i = k; to = way; } }
    if (i < 0) return;
    let m = 0; this.list = [...q.slice(0, i + 1), ...[...to, b.edge * 2 + 1, ...tail].map(n => ({ n, L: S.len[n >> 1] })), ...q.slice(end)]; for (const r of this.list) { r.m = m; m += r.L; } this.long = m; this.stops = this.stops.map(s => s < was ? s : s + q[end].m - was);
  }
  /** Same order as in tools/ways.py: the letters of a way count along this list. */
  exits(node) { const S = this.S, L = []; for (const e of S.adj[node]) for (const d of [1, 0]) if ((d ? S.a[e] : S.b[e]) === node && S.rank[e] <= RANKS) L.push(e * 2 + d); return L; }
  /** Which piece metre m lies on. */
  piece(m) { const q = this.seq; let a = 0, b = q.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (q[c].m <= m) a = c; else b = c - 1; } return a; }
  /** The point m metres along: the middle of the street, or the line where there is none. */
  at(m, o = {}) {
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
