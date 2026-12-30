// Torras i Bages, L1, an old end of the line (platform and vault of 2010 and 2025, island and halls of 2005): three tracks under one wide pale vault. Trains use the outer two: one beside the platform at the wall, the other beside an island; the track between them is idle.
import { nave, close, vault, solid, oldHall, LETTERS } from './clones/l1.js'; import { platform as plain } from '../kit/platform.js'; import { tidy } from './clones/hall.js';

const GAP = 3.45, RIM = 1.62, BLOCKS = [-30, -12, 6, 24, 42];

export function facts(f) {
  f.parts[0].sides = [1, -1];
  tidy(f, { ceiling: { kind: 'panel', color: '#8d8a82', joint: '#5f5c56', size: [60, 60], gloss: .15 }, floor: { kind: 'tile', color: '#8a7a62', joint: '#5d5040', size: [20, 10], gloss: .45 } }); for (const h of f.halls) h.light = { amb: [.06, .058, .054], room: [[.08, .075, .065], [.22, .21, .2], [.04, .04, .035]] };
}
export const dress = oldHall();

/** The platforms as they really lie: one at the wall beside the first track, an island between the idle track and the second. */
export function platform(S, part, V, sheet, zone) {
  const P = plain(S, part, V, sheet, zone), [far, near] = P.tracks, idle = near - GAP;
  P.strips.splice(0, P.strips.length, { x0: far + RIM, x1: idle - RIM, wall: 0, rims: [-1, 1] }, { x0: near + RIM, x1: near + RIM + 4, wall: 1, rims: [-1] }); P.tracks = [far, idle, near]; P.X0 = far - RIM - .75; P.X1 = near + RIM + 4; return P;
}

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), tile = mat('tile', '#b4b9c0', { joint: '#83878d', size: [40, 20], gap: .35, gloss: .75, bond: true }), brown = mat('tile', '#8b8880', { joint: '#65625b', size: [20, 10], gap: .4, gloss: .7 }), rim = mat('stone', '#d5d2c8', { joint: '#a3a096', size: [60, 60], gap: .2, gloss: .45 }), strip = mat('tile', '#d8d4c8', { joint: '#6d6a62', size: [40, 9], gap: .8, gloss: .45 }), dark = mat('paint', '#23211f', { gloss: .25 }), white = mat('paint', '#c9c8c2', { gloss: .35 }), shelf = mat('stone', '#cfc6ad', { joint: '#a0977e', size: [240, 90], gap: .15, gloss: .5 }), lamp = mat('glow', '#fffdf0', { glow: 5 }), palomar = LETTERS.out(S.sheet, 'Palomar', 1), pas = LETTERS.out(S.sheet, 'Pg. de Santa Coloma', -1);
  const { half } = P, benches = [-43, -34, -8, 12, 22, 40], { st, R } = nave(K, S, P, cut, {
    h: 6.4, at: 2.38, wire: 4.7, beams: 0, bed: 'slab', bedColor: '#3d3732', amb: [.045, .044, .042], mirror: [[.16, .155, .145], [.18, .18, .18], [.02, .02, .02]],
    lamps: a => a.wall ? [[-.45, 3.0, -1.9, .06, { color: '#3b3d3e' }], [1.5, 3.3, -1.7, .06, { w: .13, color: '#55575a' }]] : a.d > 0 ? [[.5, 3.2, -1.7, .06, { color: '#55575a' }], [2.1, 4.2, 1.1, .3, { bare: true }]] : [[.7, 3.2, -1.5, .06, { color: '#55575a' }]],
    roof: vault({ f: mat('concrete', '#c5c1b7', { size: [0, 0] }), from: 2.6, pow: 2.05, arches: { every: 5.2, w: .12, deep: .08, f: mat('concrete', '#a29d92', { size: [0, 0] }) }, more: (s, st, y) => { for (let z = -half + 3; z < half; z += 6.4) for (const x of [st.sides[0].rim + .5, st.X(st.sides.find(a => a.wall), 1.5)]) { s.rod([x, 3.3, z], [x, y(x), z], .025, dark, 6); s.rod([x - .9, 3.55, z], [x + .9, 3.55, z], .03, dark, 6); } } }),
    deck: { field: brown, edge: rim, w: .6, lines: [], guide: [1.4, 1.86], strip },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.4]], p, q, tile); for (const z of benches) for (const [p, q] of st.left(a, z - 1.5, z + 1.5, a.mod)) st.box(s, a, a.W - .42, a.W, .4, .47, p, q, shelf); },
    across: tile, band: { h: .38, strip: .2, lean: .08, out: .16 }, ends: tile, info: () => ({ z: 2, l: 3.6, deep: .36, top: 2.6, color: '#dcdcd6' }), posters: a => a.wall ? [[-18, 1], [-16.2, 4], [29.5, 2], [31.3, 0]].map(([z, i]) => [z, i, { w: 1.3, h: 1.9, y: .3, glow: .8 }]) : [], hoses: a => a.wall ? [-24, 35] : [], bins: a => a.wall ? [-38.6, 16.8] : [], signs: a => a.wall ? [[-32, pas, palomar], [34, pas, palomar]] : [], screens: a => a.wall || a.d > 0 ? [-14, 20] : [], signAt: 2 });
  const wall = st.sides.find(a => a.wall), isle = st.sides.find(a => !a.wall && a.d > 0), m = isle.rim + isle.W; for (const z of benches) for (const [p, q] of st.left(wall, z - 1.5, z + 1.5, wall.mod)) st.sits(wall, p, q, wall.W - .22, .47, .8);
  st.band(R, isle, { at: [1.3, 2.62], h: .38, strip: .2, thick: .1 }); R.solid(s => { for (let z = -half + 3; z < half; z += 6.4) s.rod([st.X(isle, 1.36), 3.2, z], [st.X(isle, 1.36), st.vault(st.X(isle, 1.36)), z], .02, dark, 5);
    for (const z of BLOCKS) { s.box(m - .38, 0, z - .7, m + .38, 2.15, z + .7, white, 'y'); for (const e of [-1, 1]) for (let y = 1.72; y < 2.08; y += .09) s.box(e > 0 ? m + .38 : m - .4, y, z - .56, e > 0 ? m + .4 : m - .38, y + .045, z + .56, dark); s.rod([m, 2.15, z], [m, 3.7, z], .045, white, 10); for (const e of [-1, 1]) { s.pipe([[m, 3.6, z], [m, 3.85, z + e * .18], [m, 3.95, z + e * .4]], .03, white); s.rod([m, 3.96, z + e * .4], [m, 4.06, z + e * 1.6], .075, lamp, 10, .075, true); } } });
  for (const z of BLOCKS) solid(st, m - .38, z - .7, m + .38, z + .7, 2.2); const track = { ...isle, rim: P.tracks[0] - RIM - .74, d: 1, W: 0 }; for (const [z, i] of [[-34, 2], [-14, 5], [8, 3], [32, 1]]) st.poster(R, { ...track, d: -1 }, z, i, { w: 4.2, h: 2.4, y: -.2, u: 0, glow: .12, deep: .05 });
  await close(st);
}
