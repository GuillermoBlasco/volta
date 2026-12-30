// What the stations of L1 share: vaults over the tracks, fat air ducts, wall fields between piers, and halls for the stations beyond the edge of the street map.
import { hall } from '../../kit/halls.js'; import { breath } from '../../kit/shape.js'; import { usual, close, dice, LETTERS } from './usual.js'; import { dressing } from './halls.js'; import { drinks } from './signs.js';

const RED = '#d42a1a';
/** usual() for a station of L1: its band is orange red (`red` for another shade, where lamps hang close to it); `mouth` says how the tunnel opens at both ends ([{ x, r, ys, ry }], see Stage.mouth); `lamps(a)` gives each side its own rows of tubes [[u or -(metres from the wall), y, power, warm, { w, color, bare, z: [from, to] }], ...] in place of `rows`, at most ten in all. */
export function nave(K, S, P, cut, o) {
  const made = usual(K, S, { ...P, V: { ...P.V, line: { ...P.V.line, color: o.red ?? RED } } }, cut, o.lamps ? { ...o, tray: null } : o), { st, R } = made;
  if (o.mouth) { const draw = st.mouth.bind(st); st.mouth = (s, e, x0, x1, y1, f) => draw(s, e, x0, x1, y1, f, o.mouth.map(h => ({ ...h }))); }
  if (o.lamps) {
    const { half } = st, rows = st.sides.flatMap(a => o.lamps(a).map(([u, ...rest]) => [st.X(a, u < 0 ? a.W + u : u), ...rest]));
    const reach = look => look?.z ?? [-half + .3, half - .3];
    R.light.tubes = rows.map(([x, y, p, warm = .06, look]) => { const [z0, z1] = reach(look); return [x, st.y + y, z1, x, st.y + y, z0, p, warm]; });
    R.solid(s => { for (const [x, y, , , look = {}] of rows) if (!look.bare) st.tray(s, x, y, ...reach(look), { w: .1, color: '#4b4d4d', hang: x => st.vault?.(x) ?? st.H, ...look }); });
  }
  return made;
}

/** The side of an island seen from its middle: what is set on it at [-u, y] stands u metres in from the rim and faces the people on the island. */
export const inward = a => ({ ...a, d: -a.d });
/** Nobody walks through what stands on an island between x0 and x1, z0 and z1, h metres high. */
export function solid(st, x0, z0, x1, z1, h = 1) { const F = st.S.floors, c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; F.in(st.zone); for (let i = 0; i < 4; i++) F.fence(st.way, c[i], c[(i + 1) % 4], st.y, st.y + h); }
/** A machine that sells drinks, in the middle of an island, its front towards +z or -z (e). */
export function vendor(R, st, x, z, e = 1) {
  const body = st.mat('paint', '#85888a', { gloss: .6 }), r = drinks(st.S.sheet), w = .46, d = .4, u = e > 0 ? [r[0], r[2]] : [r[2], r[0]];
  R.solid(s => s.box(x - w, .03, z - d, x + w, 1.95, z + d, body, 'y')); R.pic(s => { const Z = z + e * (d + .004), q = [[x - w, .06, Z], [x + w, .06, Z], [x + w, 1.93, Z], [x - w, 1.93, Z]], uv = [[u[0], r[1]], [u[1], r[1]], [u[1], r[3]], [u[0], r[3]]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), 0, { k: .6, uv: e > 0 ? uv : [uv[1], uv[0], uv[3], uv[2]] }); });
  solid(st, x - w, z - d, x + w, z + d, 2);
}

/** Halls that still have the white gates of the eighties: `dress` of the station's file. columns: where round grey pillars stand, [[u, v], ...]. */
export const oldHall = ({ columns = [], r = .42, pillar = '#3c3d3f' } = {}) => dressing({ '*': {
  beams: { f: { kind: 'paint', color: '#151515', gloss: .2 }, every: 2.1, h: .1, w: .3 }, ...(columns.length && { columns: { f: { kind: 'paint', color: pillar, gloss: .35 }, r, at: columns } }),
  more: (k, { row: [g0, n, pitch], gz, y }, fin) => { const white = fin({ kind: 'paint', color: '#d9d9d3', gloss: .5 }), foot = fin({ kind: 'paint', color: '#59646b', gloss: .4 }); for (let j = 0; j <= n; j++) { const x = g0 + j * pitch; k.box(x - .15, y + .16, gz - .86, x + .15, y + 1.105, gz + .86, white, 'y'); k.box(x - .152, y, gz - .862, x + .152, y + .16, gz + .862, foot, 'y'); } } } });
/** Small ribbed tiles, the floor of those halls. */
export const RIBBED = { kind: 'tile', color: '#4e4c49', joint: '#2a2927', size: [7, 7], gap: .7, gloss: .55 };
/** Light of a hall under a black ceiling. */
export const DUSK = { amb: [.05, .05, .048], room: [[.02, .02, .02], [.2, .2, .19], [.04, .04, .04]] };

/** Height of a vault from x0 to x1: `from` at its feet, `top` at its crown; pow 2 is an ellipse, more is flatter. */
export const crown = (x0, x1, from, top, pow = 2) => x => from + (top - from) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2))), pow)), 1 / pow);
const across = (x0, x1, y, n, down = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = (x0 + x1) / 2 + ((x1 - x0) / 2 - down) * Math.cos(Math.PI * i / n); return [x, y(x) - down]; });

/** A roof for usual(): one vault from wall to wall. arches: { every, w, deep, f }, thin ribs under it; more(s, st, y) adds what hangs there, y(x) is the height of the vault. */
export const vault = ({ f, from = 2.7, pow = 2, n = 28, arches = null, more = null }) => (s, st, sides, x0, x1) => {
  const { half } = st, y = st.vault = crown(x0, x1, from, st.H, pow);
  st.skin(s, null, across(x0, x1, y, n), -half, half, f);
  if (arches) for (let z = -half + arches.every / 2; z < half; z += arches.every) rib(s, st, across(x0, x1, y, n, arches.deep), across(x0, x1, y, n), z, arches.w / 2, arches.f);
  more?.(s, st, y);
};
function rib(s, st, inner, outer, z, w, f) {
  st.skin(s, null, inner, z - w, z + w, f);
  for (let i = 1; i < inner.length; i++) for (const e of [-1, 1]) { const q = [[...inner[i - 1], z + e * w], [...inner[i], z + e * w], [...outer[i], z + e * w], [...outer[i - 1], z + e * w]]; s.quad(...(e < 0 ? q : q.reverse()), f); }
}

/** A round air duct along the platforms, in pieces with a seam at every joint and a grille under each other one. */
export function duct(s, st, x, y, r, { f, seam, grille = null, piece = 2.6, z0 = -st.half, z1 = st.half, hang = null }) {
  s.rod([x, y, z0], [x, y, z1], r, f, 20);
  for (let z = z0 + piece, i = 0; z < z1; z += piece, i++) {
    s.rod([x, y, z - .04], [x, y, z + .04], r + .014, seam, 20, r + .014, true);
    if (grille && i % 2) s.box(x - .24, y - r - .1, z + .7, x + .24, y - r + .03, z + 1.7, grille);
    if (hang) s.rod([x, y + r, z], [x, hang(x), z], .012, seam, 5);
  }
}

/** The yellow column for help that stands free on an island. */
export function help(R, st, x, z) {
  const yellow = st.mat('paint', '#f0c400', { gloss: .55 }), black = st.mat('paint', '#131313', { gloss: .55 }), r = LETTERS.sos(st.S.sheet);
  R.solid(s => { s.rod([x, 0, z], [x, .5, z], .13, black, 16); s.rod([x, .5, z], [x, 2.2, z], .13, yellow, 16); s.box(x - .07, 1, z + .1, x + .07, 1.55, z + .16, black); s.box(x - .3, 2.2, z - .13, x + .3, 2.52, z + .13, yellow); });
  R.pic(s => { for (const e of [-1, 1]) { const Z = z + e * .134, q = [[x - .27, 2.23, Z], [x + .27, 2.23, Z], [x + .27, 2.49, Z], [x - .27, 2.49, Z]], uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), 0, { k: .7, uv }); } });
  solid(st, x - .15, z - .15, x + .15, z + .15, 2.2);
}

/** Splits the free pieces of a wall into fields of about `wide` metres with piers `pier` wide between them: put(z0, z1) draws a field, post(z0, z1) a pier. */
export function fields(st, a, { wide, pier, off = 0, also = [], put, post }) {
  const step = wide + pier;
  for (const [p, q] of st.left(a, -st.half, st.half, [...(a.mod || []), ...also])) {
    for (let z = -st.half + off - step; z < q; z += step) {
      const cut = (m, n, draw) => { const lo = Math.max(p, m), hi = Math.min(q, n); if (hi - lo > .02) draw?.(lo, hi); };
      cut(z, z + wide, put); cut(z + wide, z + step, post);
    }
  }
}

/** The name band in boards with gaps between them, as the stations of the eighties have it: at [u, y] of its lower edge, [[z0, z1, 'name' | 'map'], ...]. */
export function boards(R, st, a, list, { at, h = .34, strip = .2, lean = 0, thick = .06 }) {
  const stops = LETTERS.stops(st.S.sheet, st.line, a.stops, st.name), back = st.mat('paint', '#101112', { gloss: .4 }), [u, y] = at, top = [u - lean, y + h + strip];
  for (const [z0, z1, kind] of list) {
    if (kind === 'name') { st.band(R, a, { z0, z1, at, h, strip, lean, thick, stops: false }); continue; }
    R.solid(s => st.box(s, a, u - lean, u + thick, y, y + h + strip, z0, z1, back)); R.pic(s => st.pic(s, a, stops, z0 + .05, z1 - .05, [u - lean - .006, y + .02], [top[0] - .006, top[1] - .02], .3));
  }
}

/** A floor of cubes seen from the corner: three diamonds each, side metres long, between u0 and u1 of one side; k(colour 0..2) gives the finish. */
export function cubes(s, st, a, u0, u1, side, k) {
  const c = side * Math.sqrt(3) / 2, dx = 2 * c, dz = 1.5 * side, x = u => st.X(a, u), rows = Math.ceil(2 * st.half / dz) + 1;
  const put = (pts, f) => { let P = pts; for (const [v, sign] of [[u0, 1], [u1, -1]]) { const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], d = (p[0] - v) * sign, e = (q[0] - v) * sign; if (d >= 0) Q.push(p); if (d * e < 0) Q.push([p[0] + (q[0] - p[0]) * d / (d - e), p[1] + (q[1] - p[1]) * d / (d - e)]); }); P = Q; if (P.length < 3) return; }
    P = P.map(([u, z]) => [x(u), .0015, Math.max(-st.half, Math.min(st.half, z))]); if (a.d < 0) P.reverse(); for (let i = 2; i < P.length; i += 2) s.quad(P[0], P[i - 1], P[i], P[i + 1] || P[i], f); };
  for (let j = 0; j <= rows; j++) for (let i = 0, u = u0 - dx + (j % 2) * c; u < u1 + dx; u += dx, i++) { const z = -st.half + j * dz, p = [[0, -side], [c, -side / 2], [c, side / 2], [0, side], [-c, side / 2], [-c, -side / 2]].map(([m, n]) => [u + m, z + n]), o = [u, z]; put([o, p[1], p[0], p[5]], k(0)); put([o, p[3], p[2], p[1]], k(1)); put([o, p[5], p[4], p[3]], k(2)); }
}

/** Halls of a station beyond the street map, from the facts alone: at which end (`end` 1 or -1) they lie, how deep under the ground, and no door to the street. */
export async function halls(K, S, below) {
  const P = S.parts[0], ground = P.y + (P.part.depth || 8); S.plans = []; S.links ||= []; S.street = [];
  for (const [i, h] of (S.facts.halls || []).entries()) {
    const e = h.end ?? (i % 2 ? 1 : -1), [x, z] = P.way.out(0, e * (P.half + 20)), plan = { ...h, P, e, x, z, top: ground, D: [] };
    S.plans.push(plan); const R = await hall(S, plan, i, below); if (R) S.rooms.set(h.id, R); await breath();
  }
}

export { close, dice, LETTERS };
