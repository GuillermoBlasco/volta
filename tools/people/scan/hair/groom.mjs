import { add, sub, dot, cross, size, unit, mix, flat, clamp, smooth, lerp, dice, spin, wander, Lattice, surface } from './space.mjs';
import { scalp, beard, brow, angle } from './places.mjs';
import { TILES } from './picture.mjs';

const DOWN = [0, -1, 0];
/** One person ready for hair. points: cm, y up, z to the front, eyes at the height and depth of the average head; triangles: the skin of the head; cloth: triangles of body and clothes; home(i): place of a point on the average head; painted(at, shares): how much hair the skin picture shows there, or nothing. */
export function ground({ points, triangles, cloth = [], home, painted, flow, sure, tone, brow: browPainted }) {
  const skin = surface(points, triangles), all = cloth.length ? surface(points, [...triangles, ...cloth]) : skin, lo = [-22, -34, -20], hi = [22, 20, 16];
  const far = new Lattice(lo, hi, .6).fill(p => { const h = all.nearest(p); return h.far * Math.sign(dot(sub(p, h.p), h.n) || 1); }), soft = Object.assign(Object.create(Lattice.prototype), far, { v: Float32Array.from(far.v) }).blur(3);
  return { points, triangles, skin, home, painted, flow, sure, tone, brow: browPainted, far, soft, out: p => unit(soft.slope(p, .9)) };
}

export const SPOTS = []; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5 - i; j++) SPOTS.push([i / 5, j / 5, 1 - (i + j) / 5]);
/** Roots spread evenly over the skin where `density(place)` says, about `gap` cm apart. */
export function roots(G, density, gap, seed, masked = false) {
  const r = dice(seed), T = G.triangles, sum = [], list = []; let area = 0;
  for (let t = 0; t < T.length; t += 3) { const at = [T[t], T[t + 1], T[t + 2]], H = at.map(G.home), top = Math.max(...SPOTS.map(s => density(H.reduce((q, h, k) => add(q, h, s[k]), [0, 0, 0])) * (masked ? G.painted(t / 3, s) : 1))); if (top < .02) continue; const [a, b, c] = at.map(G.skin.corner); area += size(cross(sub(b, a), sub(c, a))) / 2 * Math.max(top, .15); sum.push(area); list.push([at, t / 3]); }
  const cells = new Map(), key = p => p.map(x => Math.floor(x / gap)), out = [], tries = Math.min(4e5, area / (gap * gap) * 14); if (!list.length) return out;
  for (let i = 0; i < tries; i++) {
    const x = r() * area; let a = 0, b = sum.length - 1; while (a < b) { const m = a + b >> 1; if (sum[m] < x) a = m + 1; else b = m; } let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const [at, t] = list[a], s = [1 - u - v, u, v], sum3 = f => at.reduce((o, i, k) => add(o, f(i), s[k]), [0, 0, 0]), c = sum3(G.home), k = density(c) * (masked ? G.painted(t, s) : 1); if (k < .03 || r() > k * 1.25) continue;
    const p = sum3(G.skin.corner), q = key(p), room = gap / Math.sqrt(clamp(k, .2)); let free = true; for (let d = 0; d < 125 && free; d++) { const near = cells.get(`${q[0] + d % 5 - 2},${q[1] + (d / 5 | 0) % 5 - 2},${q[2] + (d / 25 | 0) - 2}`); if (near) for (const e of near) if (size(sub(e, p)) < room) { free = false; break; } } if (!free) continue;
    const name = q.join(); (cells.get(name) ?? cells.set(name, []).get(name)).push(p); out.push({ p, n: unit(sum3(G.skin.normal)), c, k, at, s, t, dice: [r(), r(), r(), r()] });
  }
  return out;
}

/** A row of roots on both sides of the parting, so that it is one clean line. */
function partingRoots(G, o, density, seed) { const r = dice(seed), out = []; for (let z = 9.2; z > (o.hang ? -3.4 : -5.5); z -= .3) for (const s of [-1, 1]) { const x = o.part + s * (.03 + .1 * r()) + .12 * Math.sin(z * .9), h = G.skin.nearest([x, 13.5, z]); const c = h.at.reduce((q, i, k) => add(q, G.home(i), h.s[k]), [0, 0, 0]), k = o.follow ? Math.max(G.painted(h.t, h.s), scalp(o.line)(c)) : density(c); if (k < .3 || h.p[1] < 9) continue; out.push({ p: h.p, n: h.n, c, k: Math.max(k, .7), at: h.at, s: h.s, t: h.t, dice: [.75 + .25 * r(), r(), r(), r()], first: true }); } return out; }

const side = (p, part) => Math.sign(p[0] - part) || 1;
/** Ways hair can be combed; each gives a direction at a point of the head. p: here, g: the root, o: the style. */
export const WAYS = {
  parted: (p, g, o) => { const s = side(g.p, o.part), crown = smooth(-3.5, -7, g.c[2]), up = smooth(6, 12, p[1]); return [s * (1 - crown * .97) * (.35 + up), -.75, -(o.back ?? .5) * up - crown * .2 - .12]; },
  swept: (p, g, o) => { const s = side(g.p, o.part), crown = smooth(-4, -7, g.c[2]), top = smooth(6.5, 9.5, g.c[1]); const to = s === (o.part > 0 ? -1 : 1) ? 1 : -1; const high = smooth(7.5, 10.5, p[1]) * top, over = [to * (1 - crown) + s * crown * .3, .1 - crown, .35 * (1 - crown) * (o.forward ?? 1) - crown * .4], down = [Math.sign(p[0]) * .1, -1, -.3]; return mix(down, over, high); },
  back: (p, g, o) => { const a = angle(g.c); return [p[0] * -.02, (g.c[1] < 7.5 && a < 100 ? .22 : -.06 * smooth(40, 95, a)) - .95 * smooth(-1, -7, p[2]), -1]; },
  crop: (p, g) => { const w = sub(g.c, [0.8, 12.5, -5]); return [w[0] * .5, -Math.max(0, 13 - g.c[1]) * .5 - .6, w[2] * .55]; },
  tied: (p, g, o) => sub(o.knot, p),
  free: (p, g) => [g.n[0], g.n[1] * .4 - .3, g.n[2]]
};

/** Grows one hair from its root: it follows the comb while it lies on the head, rises to its layer, then falls and slides over neck, shoulders and cloth. */
function grow(G, g, o, long, noise) {
  const step = .5, path = [g.p], way = WAYS[o.way], n = Math.max(3, Math.ceil(long / step)), stiff = o.stiff ?? .5, h0 = .12, layer = (.55 + .75 * g.dice[0]) * (o.hang ? lerp(.45, 1, smooth(.4, 1, g.k)) : 1); let p = g.p, d = unit(mix(g.n, unit(flat(way(p, g, o), g.n)), o.lay ?? .55)), front = null, over = 0; if (o.follow && G.painted(g.t, g.s) > .3) { let q = G.flow(g.t, g.s); if (dot(q, way(p, g, o)) < 0) q = q.map(x => -x); if (dot(q, unit(way(p, g, o))) > .3) d = unit(mix(d, q, .7)); }
  for (let i = 1; i <= n; i++) {
    const s = i * step, N = G.out(p), far = G.far.at(p), want = h0 + o.lift * layer * (1 - Math.exp(-s / (o.reach ?? 4))), low = smooth(o.fall ?? 3, (o.fall ?? 3) - 6, p[1]); let w = unit(way(p, g, o)); if (o.follow) { const h = G.skin.nearest(p), on = h.far < 2.5 && G.painted(h.t, h.s) > .35; if (!on) { over += step; if (over > (p[1] > 6 && p[2] > 3 ? o.brink ?? .5 : o.beyond ?? 1.6) * (.4 + g.dice[2])) break; } if (h.far < 2.5 && G.painted(h.t, h.s) > .4) { let q = G.flow(h.t, h.s); if (dot(q, i < 3 ? w : d) < 0) q = q.map(x => -x); w = unit(mix(w, q, o.follow * smooth(.12, .45, G.sure(h.t, h.s)) * (dot(q, w) > .25 ? 1 : .35))); } }
    let f = mix(w, DOWN, o.hang ? low : (o.sag ?? .15) * smooth(.4, 2.5, far) + (o.weight || 0) * clamp(s / 8));
    if (o.hang && p[1] < -3) { front ??= o.front ? o.front(g, p) : g.c[1] > 8.6 && g.c[2] > -1.5; const k = smooth(-3, -9, p[1]), goal = front ? 6.8 : -7.4; f = add(f, [clamp((Math.sign(p[0]) * (front ? 6.6 : 5) - p[0]) * .06, -.3, .3) * k, 0, clamp((goal - p[2]) * .12, -.55, .55) * k]); }
    f = add(f, [noise(p[0] * .22, p[1] * .16, p[2] * .22), 0, noise(p[2] * .22 + 9, p[1] * .16, p[0] * .22)], (o.mess || 0) * .35); f = add(f, [g.dice[1] - .5, g.dice[2] - .5, g.dice[3] - .5], (o.stray || 0));
    const along = dot(f, N), hold = o.hang ? 1 - low * .85 : 1; f = add(f, N, -along * (along < 0 ? smooth(want + 1.6, want, far) : hold * .8)); f = add(f, N, far < want ? clamp((want - far) * .9, 0, 1.2) : -clamp((far - want) * .35, 0, .6) * hold);
    d = unit(mix(d, unit(f), stiff)); p = add(p, d, step); const deep = G.far.at(p), least = Math.min(.15 + s * .1, .28 + (g.dice[0]) * .5 * o.lift); if (deep < least) p = add(p, G.out(p), least - deep); path.push(p); if (o.stop?.(p, g, s)) break;
  }
  return path;
}

const length = path => { let l = 0; for (let i = 1; i < path.length; i++) l += size(sub(path[i], path[i - 1])); return l; };
/** The same path in k even pieces. */
export function even(path, k) { const total = length(path), out = [path[0]]; let l = 0, j = 1; for (let i = 1; i < path.length && j < k; i++) { const s = size(sub(path[i], path[i - 1])); while (j < k && l + s >= total * j / k - 1e-9) { out.push(mix(path[i - 1], path[i], s ? (total * j / k - l) / s : 1)); j++; } l += s; } out.push(path.at(-1)); while (out.length <= k) out.push(path.at(-1)); return out; }

const relax = (path, times) => { for (let n = 0; n < times; n++) path = path.map((p, i) => i && i < path.length - 1 ? mix(p, mix(path[i - 1], path[i + 1], .5), .5) : p); return path; };
/** The same path in k pieces, shorter ones where it bends. */
export function fit(path, k) { const cost = [0]; for (let i = 1; i < path.length; i++) { const a = unit(sub(path[i], path[i - 1])), b = i + 1 < path.length ? unit(sub(path[i + 1], path[i])) : a; cost.push(cost[i - 1] + size(sub(path[i], path[i - 1])) * .35 + Math.acos(clamp(dot(a, b), -1, 1)) * 4); } const out = [path[0]]; let j = 1; for (let i = 1; i < path.length && j < k; i++) while (j < k && cost[i] >= cost.at(-1) * j / k) { const w = (cost.at(-1) * j / k - cost[i - 1]) / (cost[i] - cost[i - 1] || 1); out.push(mix(path[i - 1], path[i], clamp(w))); j++; } while (out.length < k) out.push(path.at(-1)); out.push(path.at(-1)); return out; }

/** Hair of the head as cards. Every card: points in cm, side at each point, width, tile, colour share. */
export function head(G, o, seed) {
  const r = dice(seed + 7), noise = wander(seed), grown = o.follow ? () => 1 : scalp(o.line), all = [...roots(G, grown, o.gap, seed, !!o.follow).filter(g => !o.follow || g.n[1] > -.35 && !(o.part !== undefined && g.c[1] > 9 && g.c[2] > -5.5 && Math.abs(g.p[0] - o.part) < .45)), ...(o.part !== undefined ? partingRoots(G, o, o.follow ? () => 1 : grown, seed + 2) : [])], cards = [], pieces = o.pieces ?? 8, K = Math.max(28, pieces);
  const paths = all.map(g => { const top = smooth(7.5, 10.5, g.c[1]), rear = smooth(95, 140, angle(g.c)) * (1 - top), l = (o.long.top * top + (1 - top) * lerp(o.long.side, o.long.back, rear)) * (1 + (o.uneven ?? .15) * (g.dice[3] * 2 - 1.3)) * lerp(o.edge ?? .55, 1, smooth(.15, .95, g.k)); return relax(grow(G, g, o, l, noise), o.smoothing ?? 4); });
  const heads = roots(G, grown, o.lock ?? 1.9, seed + 3, !!o.follow).map(g => { let best = 0, d = 1e9; all.forEach((a, i) => { const e = size(sub(a.p, g.p)); if (e < d) { d = e; best = i; } }); return { i: best, a: r() * 6.28, b: r() }; });
  all.forEach((g, i) => {
    if (o.follow && length(paths[i]) < 2.2) return;
    let near = heads[0], d = 1e9; for (const h of heads) { const e = size(sub(all[h.i].p, g.p)) * (1 + .5 * g.dice[2]); if (e < d) { d = e; near = h; } }
    let path = even(paths[i], K); const lead = even(paths[near.i], K), total = length(path), off = sub(g.p, all[near.i].p);
    if (o.clump) path = path.map((p, j) => { const t = j / K, w = o.clump * smooth(.1, 1, t); return mix(p, add(lead[j], off, .35 * (1 - t * .5)), w); });
    if (o.wave) path = path.map((p, j) => { const t = j / K, s = t * total, N = G.out(p), dir = unit(sub(path[Math.min(K, j + 1)], path[Math.max(0, j - 1)])), b = unit(cross(dir, N)), a = o.wave * smooth(.12, .8, t) * (.7 + .6 * near.b), f = s / (o.waveLong ?? 9) * 6.283 + near.a; return add(add(p, b, a * Math.sin(f)), N, a * .55 * Math.cos(f) + a * .4); });
    if (o.curl) { const many = pieces, base = even(paths[i], many); path = base.map((p, j) => { const t = j / many, s = t * total, dir = unit(sub(base[Math.min(many, j + 1)], base[Math.max(0, j - 1)])), N = G.out(p), b = unit(cross(dir, N)), a = o.curl * smooth(0, .22, t) * (.75 + .5 * near.b), f = s / (o.turn ?? 2.2) * 6.283 + g.dice[1] * 1.6 + near.a; return add(add(p, b, a * Math.sin(f)), unit(cross(b, dir)), a * Math.cos(f) + a); }); }
    path = path.map((p, j) => { if (!j) return p; const far = G.far.at(p), least = Math.min(.12 + j * .1, .3 + .35 * g.dice[0] * o.lift); return far < least ? add(p, G.out(p), least - far) : p; });
    const edge = g.k < .6; path = o.curl ? path : fit(relax(path, 6), g.dice[0] < .42 ? Math.ceil(pieces * .6) : pieces); const roll = (g.dice[1] - .5) * (o.roll ?? .5), inner = g.dice[0] < .42 && !edge, tile = g.first ? 'dense' : o.tiles ? o.tiles[Math.floor(r() * o.tiles.length)] : edge ? 'edge' : inner ? (r() < .5 ? 'dense' : 'dense2') : ['dense2', 'lock', 'lock', 'fine'][Math.floor(r() * 4)];
    cards.push(card(G, path, { width: o.width * (edge ? .6 : inner ? 1.15 : .8 + .4 * r()), tile, roll, seed: near.b * .55 + r() * .45, twist: (r() - .5) * (o.twist ?? .4), ribbon: !!o.curl, taper: o.taper, turn: o.turnTo ?? .25, light: g.first ? 1 : 0 }));
    if (o.hang && g.c[2] > 1 && g.k < .97 && !g.first) for (let q = 0; q < 2; q++) { const a = (r() - .3) * .9, f = r() * 6.3, many = 11; cards.push(card(G, fit(path.map((p, j) => { const t = j / (path.length - 1), N = G.out(p), d = unit(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)])); return add(add(p, unit(cross(d, N)), a * smooth(0, .3, t) + .28 * smooth(.05, .5, t) * Math.sin(t * 7 + f)), N, .1 + .15 * r() * 0 + .1 * q); }), many), { width: o.width * (q ? .8 : .55), tile: q ? 'stray' : 'edge', roll: 0, seed: r(), turn: .7 })); }
  });
  const wild = o.wild ?? 0; if (wild) for (const g of roots(G, grown, o.gap * 2.2, seed + 9, !!o.follow).filter(g => g.c[1] > 4).slice(0, wild)) { const l = (g.c[1] > 9 ? o.long.top : o.long.side) * (.5 + .5 * g.dice[3]), path = even(grow(G, g, { ...o, lift: o.lift * 1.35 + .35, mess: (o.mess || 0) + .35, stray: .12 }, l, noise), K); cards.push(card(G, fit(relax(path, 6), pieces), { width: o.width * .7, tile: 'stray', roll: 0, seed: r(), twist: 0, turn: .8 })); }
  const baby = o.baby ?? 0; if (baby) for (const g of roots(G, c => angle(c) < 75 && c[1] > 7 ? 1 : 0, o.babyGap ?? .36, seed + 21, true).filter(g => { const k = G.painted(g.t, g.s); return k > .12 && k < .85; }).slice(0, baby)) { const path = even(grow(G, g, { ...o, lift: .12, stray: .3, hang: false, sag: 0, reach: 1, lay: .8 }, .9 + 2.2 * g.dice[2], noise), 3); cards.push(card(G, path, { width: .5, tile: r() < .5 ? 'spread' : 'few', roll: 0, seed: r(), twist: 0, turn: .7, light: .25 })); }
  return cards;
}

/** Colours of the picture under the root and under the tip. */
export const tones = (G, path) => [0, path.length - 1].map(i => { const h = G.skin.nearest(path[i]); return G.tone && h.far < 3 && G.painted?.(h.t, h.s) > .5 ? G.tone(h.t, h.s) : null; });
export function card(G, path, { width, tile, roll = 0, seed = 0, twist = 0, ribbon = false, taper, turn = 0, light = 0, sides }) {
  const n = path.length, own = path.map((p, i) => { const d = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])), N = G.out(p); if (sides) return sides[i]; if (ribbon) { const a = unit(sub(path[Math.min(n - 1, i + 2)], path[Math.max(0, i - 2)])); return unit(flat(cross(d, unit(add(cross(a, d), N, .2))), d)); } return unit(spin(unit(cross(d, N)), d, roll + twist * i / n)); });
  for (let i = 1; i < n; i++) if (dot(own[i], own[i - 1]) < 0) own[i] = own[i].map(x => -x);
  const wide = taper || (t => (.62 + .38 * smooth(0, .25, t)) * (1 - .3 * smooth(.6, 1, t))); return { path, sides: own, widths: path.map((_, i) => width * wide(i / (n - 1))), tile, seed, turn, light };
}

/** Hair gathered in a tail or a knot behind the tie. */
export function gathered(G, o, seed) {
  const r = dice(seed + 31), out = [], K = 9, back = unit(o.aim || [0, .15, -1]), s1 = unit(cross(back, [0, 1, 0])), s2 = cross(s1, back), noise = wander(seed + 1);
  if (o.tail) for (let i = 0; i < (o.many ?? 110); i++) { const a = r() * 6.283, q = Math.sqrt(r()), fat = o.fat ?? 1.7, dir = add(add([0, 0, 0], s1, Math.cos(a)), s2, Math.sin(a)); let p = add(o.knot, dir, q * .55), d = unit(add(back, dir, .5 * q)); const path = [p], long = o.tail * (.72 + .28 * r()), steps = Math.ceil(long / .6); for (let k = 1; k <= steps; k++) { const t = k / steps, mid = path.length; d = unit(add(mix(d, DOWN, .13), [noise(a, k * .1, i) * .05, 0, 0])); p = add(p, d, .6); const N = G.out(p), far = G.far.at(p), least = .5 + fat * .6 * (1 + q * Math.sin(a)); if (far < least) p = add(p, N, (least - far) * .7); if (mid === 4) d = unit(add(d, dir, -.25 * q)); path.push(add(p, [0, 0, 0], t)); } out.push(card(G, even(path, K), { width: 1.15, tile: q < .6 ? 'dense' : ['dense2', 'lock', 'fine'][i % 3], roll: (r() - .5) * 2, seed: r(), turn: .45 })); }
  if (o.bun) for (let i = 0; i < (o.many ?? 130); i++) { const R = o.bun, big = R * .62, tube = R * .46, u0 = r() * 6.283, v0 = r() * 6.283, arc = 2.2 + 1.8 * r(), layer = .8 + .22 * r(), mid = add(o.knot, back, R * .55), path = [], sides = []; for (let k = 0; k <= K; k++) { const u = u0 + arc * k / K, v = v0 + 1.5 * k / K, e = add(add([0, 0, 0], s1, Math.cos(u)), s2, Math.sin(u)), w = add(e.map(x => x * Math.cos(v)), back, Math.sin(v)); path.push(add(add(mid, e, big), w, tube * layer)); sides.push(unit(cross(w, add(s1.map(x => -x * Math.sin(u)), s2, Math.cos(u))))); } out.push(card(G, path, { width: 1.0, tile: ['dense', 'dense2', 'lock'][i % 3], seed: r(), sides, turn: 0 })); }
  if (!o.bun) for (let i = 0; i < 14; i++) { const path = [], sides = []; for (let k = 0; k <= 5; k++) { const u = i / 14 * 6.283 + k * .22, e = add(add([0, 0, 0], s1, Math.cos(u)), s2, Math.sin(u)); path.push(add(add(o.knot, e, .62), back, .1 + (i % 3) * .18)); sides.push(back); } out.push(card(G, path, { width: .5, tile: 'dense', seed: .1, sides })); }
  return out;
}

/** Short hair on the face. Each card knows the skin it stands on, so it can follow every movement. */
export function face(G, o, seed) {
  const r = dice(seed + 51), noise = wander(seed + 5), out = [], stand = g => ({ at: g.at, s: g.s }), tipOn = p => { const h = G.skin.nearest(p); return { at: h.at, s: h.s }; };
  if (o.beard) {
    const b = o.beard, grown = beard(b), all = roots(G, grown, b.gap, seed + 60);
    const way = g => { const x = g.c[0], y = g.c[1], s = Math.sign(x) || 1, a = Math.abs(x); if (y > -3.3 && a < 3.6 && g.c[2] > 9) return [s * (.35 + .5 * smooth(.2, 2.4, a)), -1, .1]; if (y < -7.4) return [s * .1, -.35, .6]; if (a < 3 && y < -3.3) return [s * .12, -1, .15]; return [s * .05, -1, -.28 * smooth(3, 6, a) + .1]; };
    for (const g of all) {
      const c = g.c, lipHair = c[1] > -3.3 && Math.abs(c[0]) < 3.6 && c[2] > 8, chin = smooth(3.6, 1.8, Math.abs(c[0])) * smooth(-3.8, -5.6, c[1]), burn = smooth(-1, 2.4, c[1]) * (lipHair ? 0 : 1), long = b.long * (lipHair ? b.lip ?? .75 : 1 + ((b.chin ?? 1.3) - 1) * chin) * lerp(1, b.sides ?? .7, burn) * lerp(.4, 1, smooth(.1, .8, g.k)) * (.65 + .6 * g.dice[3]);
      let d = unit(add(unit(flat(add(way(g), [noise(...c.map(x => x * .8)), noise(...c.map(x => x * .8 + 7)), noise(...c.map(x => x * .8 + 3))], .3 + .3 * (b.mess || 0)), g.n)), g.n, b.out ?? .5)), p = add(g.p, g.n, -.02); const path = [p], K = b.pieces ?? 3, curl = (b.curl || 0) * (g.dice[1] - .5) * 2;
      for (let k = 1; k <= K; k++) { d = unit(add(spin(d, g.n, curl / K), DOWN, (b.sag ?? .12) * k)); d = unit(add(d, g.n, -.16 * (b.out ?? .5))); p = add(p, d, long / K); const h = G.skin.nearest(p), up = dot(sub(p, h.p), h.n), least = Math.min(.05 + .05 * k, .12 + long * .1 * g.dice[0]); if (up < least) p = add(h.p, h.n, least); path.push(p); }
      const thin = g.k < .5; out.push({ ...card(G, path, { width: (b.width ?? .3) * (thin ? .75 : 1), tile: thin ? (r() < .5 ? 'spread' : 'few') : ['tuft', 'tuft2', 'tuft2', 'spread'][Math.floor(r() * 4)], seed: r(), turn: .85, sides: null }), kind: 'beard', root: stand(g), tip: lipHair ? stand(g) : tipOn(p) });
    }
  }
  if (o.brows) {
    const b = o.brows, zone = c => { const x = Math.abs(c[0]); return x > .9 && x < 6.4 && c[1] > 4.7 && c[1] < 7.4 && c[2] > 6 ? 1 : 0; }, own = G.painted; G.painted = G.brow; const all = roots(G, zone, b.gap ?? .13, seed + 70, true); G.painted = own; const line = [0, 1, 2, 3, 4, 5, 6].map(k => { const L = all.filter(g => Math.abs(Math.abs(g.c[0]) - k) < .8); return L.length ? L.reduce((q, g) => q + g.c[1], 0) / L.length : 5.6; }), midOf = x => { const i = Math.min(5, Math.floor(x)); return lerp(line[i], line[i + 1], x - i); };
    for (const g of all) { const x = Math.abs(g.c[0]), q = { along: clamp((x - 1.2) / 4.6), across: clamp((g.c[1] - midOf(x)) / .4, -1, 1) }; if (Math.abs(g.c[1] - midOf(x)) > .8) continue; const s = Math.sign(g.c[0]), rise = lerp(1.9, .26, smooth(0, .3, q.along)) - q.across * .55 * smooth(.1, .5, q.along) - .45 * smooth(.55, 1, q.along), long = (b.long2 ?? .75) * lerp(.7, 1, smooth(0, .3, q.along)) * lerp(1, .62, smooth(.6, 1, q.along)) * (.7 + .5 * g.dice[3]); let d = unit(add(unit(flat([s, rise + (g.dice[1] - .5) * .5, 0], g.n)), g.n, .22)), p = g.p; const path = [p], K = 2; for (let k = 1; k <= K; k++) { d = unit(add(add(d, [s * .33, -.15, 0]), g.n, -.12)); p = add(p, d, long / K); const h = G.skin.nearest(p), least = .035 + .02 * k; if (dot(sub(p, h.p), h.n) < least) p = add(h.p, h.n, least); path.push(p); } out.push({ ...card(G, path, { width: .17, tile: r() < .7 ? 'brow' : 'two', seed: r(), turn: 1, taper: () => 1 }), kind: 'brow', root: stand(g), tip: tipOn(p) }); }
  }
  return out;
}

/** Shade and direction of the light inside the mass of hair: every point learns how much hair lies over it and where the open air is. */
export function shade(G, cards, { reach = 4, thick = 1 } = {}) {
  const mass = new Lattice(G.far.lo, [22, 20, 16], .5); for (const c of cards) for (let i = 0; i < c.path.length - 1; i++) { const l = size(sub(c.path[i + 1], c.path[i])), n = Math.max(1, Math.ceil(l / .4)), full = { stray: .12, edge: .35, fine: .5, lock: .7, few: .2, spread: .4 }[c.tile] ?? 1; for (let k = 0; k < n; k++) for (const w of [-.33, 0, .33]) mass.splat(add(mix(c.path[i], c.path[i + 1], (k + .5) / n), c.sides[i], w * c.widths[i]), l / n * c.widths[i] * full / 3 / .125); } mass.blur(1);
  const cloud = Object.assign(Object.create(Lattice.prototype), mass, { v: Float32Array.from(mass.v) }).blur(4), dirs = []; for (let i = 0; i < 18; i++) { const y = 1 - 2 * (i + .5) / 18, a = i * 2.39996, q = Math.sqrt(1 - y * y); dirs.push([q * Math.cos(a), y, q * Math.sin(a)]); }
  for (const c of cards) { c.open = []; c.outs = []; c.path.forEach(p => { let sum = 0, all = 0, bent = [0, 0, 0]; const N = G.out(p); for (const d of dirs) { const w = .35 + .65 * Math.max(0, dot(d, N) * .6 + .4) + .2 * d[1]; let t = 0; for (let s = .5; s <= reach; s += .7) { const q = add(p, d, s); if (G.far.at(q) < -.1) { t += 3; break; } t += mass.at(q) * .7 * .55 * thick; } const o = Math.exp(-t); sum += o * w; all += w; bent = add(bent, d, o); } c.open.push(clamp(sum / all * 1.55)); const s = cloud.slope(p, .8).map(x => -x), k = size(s); c.outs.push(unit(add(add(N, s, 1.2 / Math.max(k, .05)), bent, .12))); }); }
  return cards;
}

/** Coloured skin under hair, brows and beard: every point of skin with how dense each grows there. */
export function bed(G, o) {
  const density = [o.scalp === false ? () => 0 : scalp(o.line), o.beard ? beard(o.beard) : () => 0, o.brows ? c => brow(c, o.brows)?.k || 0 : () => 0], ids = new Map(), points = [], tri = [], own = new Map(), give = i => { if (!own.has(i)) own.set(i, density.map(f => f(G.home(i)))); return own.get(i); };
  for (let t = 0; t < G.triangles.length; t += 3) { const at = [0, 1, 2].map(k => G.triangles[t + k]); if (Math.max(...at.flatMap(give)) < .02) continue; for (const i of at) { if (!ids.has(i)) { ids.set(i, points.length); points.push({ i, p: add(G.skin.corner(i), G.skin.normal(i), .015), n: G.skin.normal(i), k: give(i), c: G.home(i) }); } tri.push(ids.get(i)); } }
  return { points, tri };
}
export { TILES };
