import { project } from '../city.js';
import { BORES, LINKS } from './bores.js';
import { Bore, related } from './bore.js';

const NEAR = 3;
/** Makes one road of the street before the bore, the bore itself (street e, new and beyond S.n, so that nothing that counts the streets of the map finds it) and the street behind it. Their lines are those of the bore, for its corners are rounder than the map's. */
function join(S, b, down, up, e) {
  const out = b.forks.some(f => f.leaves), into = b.forks.some(f => !f.leaves); b.edge = e; b.down = down; b.up = up;
  const from = S.b[down], to = S.a[up], s0 = b.find(S.nodes[from * 2], S.nodes[from * 2 + 1]).s, s1 = b.find(S.nodes[to * 2], S.nodes[to * 2 + 1]).s, flat = (a, c) => b.steps(a, c).flatMap(s => b.at(s, b.lead(s))), P = S.pts, of = P.of.bind(P), own = S.lines ??= new Map(), first = b.before.flat(), last = b.after.flat();
  if (!S.bores) { S.bores = new Map(); S.through = new Map(); P.of = i => own.get(i) || of(i); }
  own.set(e, flat(s0, s1)); /* the street that a slip road shares with the main bore is that one's */ if (!out) own.set(down, [...first.slice(0, -2), ...flat(0, s0)]); if (!into) own.set(up, [...flat(s1, b.long), ...last.slice(2)]);
  S.a[e] = from; S.b[e] = to; S.one[e] = b.both ? 0 : 1; S.w[e] = 2 * b.drive; for (const k of ['name', 'rank', 'speed']) S[k][e] = S[k][down];
  for (const i of [down, e, up]) { const p = own.get(i); let m = 0; for (let k = 2; k < p.length; k += 2) m += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]); S.len[i] = m; if (!S.bores.has(i)) S.bores.set(i, b); }
  for (const v of [from, to]) S.through.set(v, [...S.through.get(v) || [], e]);
}

/** The way of a bus from slip road A, which runs into a main bore, to slip road B, which leaves the same one: a street e of its own, from before the one to behind the other. Nothing is built for it. */
function link(S, A, B, buses, e) {
  const M = A.main, place = (b, v) => b.find(S.nodes[v * 2], S.nodes[v * 2 + 1]).s, from = S.a[A.edge], to = S.b[B.edge], mid = M.at((M.find(...A.at(A.forks.at(-1).nose), 60).s + M.find(...B.at(B.forks[0].nose), 60).s) / 2), line = (b, p, q) => b.steps(p, q).flatMap(s => b.at(s, b.lead(s)));
  const p = [...line(A, place(A, from), A.find(...mid, 60).s), ...line(B, B.find(...mid, 60).s + 2, place(B, to))]; let m = 0; for (let k = 2; k < p.length; k += 2) m += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]);
  S.lines.set(e, p); S.len[e] = m; S.a[e] = from; S.b[e] = to; for (const k of ['one', 'w', 'name', 'rank', 'speed']) S[k][e] = S[k][A.edge]; S.bores.set(e, A); S.links.push({ down: A.down, up: B.up, edge: e, buses, link: true });
}

/** Does street e, which begins on the ramp up of b beside the main one, stay on its road until the ramp has ended? Then both share the ramp. */
function beside(S, b, e) { for (let s = 0; s < S.len[e]; s += 2) { const q = S.at(e, s, {}), f = b.find(q.x, q.z, 30); if (!f || f.s > b.long) return true; if (Math.abs(f.off) > b.drive - 1.1) return false; } return false; }

/** Does street e run in the line of b from end to end? */
function along(S, b, e) { let s = -Infinity; for (const k of [.02, .25, .5, .75, .98]) { const q = S.at(e, S.len[e] * k, {}), f = b.find(q.x, q.z, 2.5); if (!f || f.s < s || f.s < 0 || f.s > b.long) return false; s = f.s; } return true; }

/** Puts the bores into the street network: each hangs between the street that ends at its mouth and the one that begins behind it. S: streets with n, a, b, one, nodes and pts. -> { bores, shut: the streets that lead only into them }. A bore whose streets are not on the map is left out. */
export function findBores(S, ground) {
  const bores = [], shut = new Set(), node = v => [S.nodes[v * 2], S.nodes[v * 2 + 1]], line = e => { const p = S.pts.of(e), L = []; for (let k = 0; k < p.length; k += 2) L.push([p[k], p[k + 1]]); return L; };
  for (const o of BORES) {
    const way = o.way.map(([lon, lat]) => project(lat, lon)), by = (ends, [x, z]) => { let best = -1, bd = NEAR; for (let e = 0; e < S.n; e++) { if (!S.one[e] !== !!o.both) continue; const [u, w] = node(ends[e]), d = Math.hypot(u - x, w - z); if (d < bd) { bd = d; best = e; } } return best; }, of = id => id ? bores.find(b => b.id === id) : null, from = of(o.from), into = of(o.into); if (from === undefined || into === undefined) continue; const down = from ? from.down : by(S.b, way[0]), up = into ? into.up : by(S.a, way.at(-1));
    if (down < 0 || up < 0) { console.warn('tunnel: no street leads to ' + o.id); continue; }
    shut.add(down); shut.add(up); const b = new Bore({ ...o, sky: o.sky?.map(g => ({ ...g, from: project(g.from[1], g.from[0]), to: project(g.to[1], g.to[0]) })) }, line(down), way, line(up), ground, from, into); bores.push(b); join(S, b, down, up, S.n + bores.length - 1);
  }
  for (const b of bores) b.kin = bores.filter(o => related(b, o));
  S.links = []; for (const o of LINKS) { const [A, B] = [o.into, o.from].map(id => bores.find(b => b.id === id)); if (A && B) link(S, A, B, o.buses, S.n + bores.length + S.links.length); }
  for (const b of bores) for (const e of S.adj[S.a[b.up]]) if (!S.bores.has(e) && S.a[e] === S.a[b.up] && beside(S, b, e)) { S.bores.set(e, b); shut.add(e); }
  /* a stub of a street that hung only on a mouth goes nowhere now, and nobody turns into it from the ramp */ for (const v of S.through?.keys() ?? []) S.adj[v] = S.adj[v].filter(e => S.bores.has(e) || !shut.add(e));
  /* what the map has of the same road between two roofs is the bore now */ for (const b of bores) if (b.sky.length) for (let e = 0; e < S.n; e++) if (!S.bores.has(e) && S.name[e] === S.name[b.down] && along(S, b, e)) { shut.add(e); for (const v of [S.a[e], S.b[e]]) S.adj[v] = S.adj[v].filter(q => q !== e); }
  return { bores, shut };
}
