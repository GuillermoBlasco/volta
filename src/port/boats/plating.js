import { mirror } from '../../kit.js';
import { mix, sheet } from './lines.js';

/**
 * A flat wall between its lower corners `a`, `c` and its upper ones `d`, `e` (left and right as seen from outside), with openings let into it.
 * openings: [{ u: [from, to], v: [from, to], slot, hex, frame, frameHex, lean }] in shares of the wall; they stand as framed panes a hand's breadth of paint before it.
 */
export function wall(b, [a, c, d, e], { slot = 'gel', hex = 0xf0efea, openings = [], twice = false } = {}) {
  const add = (s, g) => b.add(s, twice ? mirror(g) : g), p = (u, v) => a.map((q, k) => mix(mix(q, c[k], u), mix(d[k], e[k], u), v));
  add(slot, sheet([[a, c], [d, e]], hex));
  const s = c.map((q, k) => q - a[k]), t = d.map((q, k) => q - a[k]), n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], l = Math.hypot(...n) || 1, wide = Math.hypot(...s), high = Math.hypot(...t), out = (q, w) => q.map((k, i) => k + n[i] / l * w);
  for (const { u: [u0, u1], v: [v0, v1], slot: own = 'pane', hex: tint = 0x12181d, frame = .05, frameHex = 0x9aa0a3, lean = 0 } of openings) {
    const cut = Math.min(.3 * (u1 - u0), .07 / wide), ring = grow => { const f = grow / wide, g = grow / high, U0 = u0 - f, U1 = u1 + f, V0 = v0 - g, V1 = v1 + g, y = cut * wide / high; return [[U0 + cut, V0], [U1 - cut, V0], [U1, V0 + y], [U1, V1 - y], [U1 - cut, V1], [U0 + cut, V1], [U0, V1 - y], [U0, V0 + y], [U0 + cut, V0]].map(([x, y1]) => p(x + lean * (y1 - V0), y1)); };
    const inner = ring(0), middle = p((u0 + u1) / 2 + lean * (v1 - v0) / 2, (v0 + v1) / 2), lift = b.far ? .05 : .012;
    if (frame && !b.far) add('gel', sheet([inner.map(q => out(q, .03)), ring(frame).map(q => out(q, .025)), ring(frame).map(q => out(q, -.01))], frameHex, true));
    add(own, sheet([inner.map(q => out(q, lift)), inner.map(() => out(middle, lift))], tint));
  }
  return p;
}

/**
 * The topsides painted in bands that lean along the hull: `edges` [z at the height `low`, z at the height `high`] from forward aft, `colours` one more than edges. Heights run from `foot` to the sheer.
 */
export function banded(b, h, { foot, low, high, edges, colours, slot = 'gel', rows = b.far ? 3 : 10, step = b.far ? 4 : .9 }) {
  const lines = [null, ...edges, null], z = (e, y) => mix(e[0], e[1], (y - low) / (high - low));
  colours.forEach((hex, i) => {
    const from = lines[i], to = lines[i + 1], a = from ? z(from, 2) : h.zAt(0, 2), c = to ? z(to, 2) : h.zAt(1, 2), inside = h.stations.map(t => h.zAt(t, 2)).filter(q => q > a + .12 && q < c - .12), n = Math.max(1, Math.ceil((c - a) / step));
    const marks = from && to && c - a < 3 ? Array.from({ length: n + 1 }, (_, k) => k / n) : [0, ...inside.map(q => (q - a) / (c - a)), 1], grid = [];
    for (let j = 0; j <= rows; j++) grid.push(marks.map(u => { let y = foot; for (let k = 0; k < 4; k++) { const A = from ? z(from, y) : h.zAt(0, y), C = to ? z(to, y) : h.zAt(1, y), t = u === 0 && !from ? 0 : u === 1 && !to ? 1 : h.tAt(mix(A, C, u), y); y = mix(foot, h.sheer(t), j / rows); } const A = from ? z(from, y) : h.zAt(0, y), C = to ? z(to, y) : h.zAt(1, y); return h.at(u === 0 && !from ? 0 : u === 1 && !to ? 1 : h.tAt(mix(A, C, u), y), y); }));
    b.add(slot, mirror(sheet(grid, hex, true)));
  });
}
