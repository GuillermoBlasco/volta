// Poble Sec (1975): a double vault where one looks at a black wall with round peepholes and great posters; behind her upright slabs of rosy marble, underfoot dark stone chips.
import { twin, close, bench, finish, stuff, LETTERS } from './clones/l3.js';
import { dressing } from './clones/halls.js';

export async function stage(K, S, P, cut) {
  const mat = (...a) => finish(S, ...a), marble = mat('stone', '#a6988f', { size: [31, 62], joint: '#7c6e66', gap: .2, gloss: .75 }), chips = mat('terrazzo', '#545a52', { size: [60, 60], joint: '#2b2e29', gap: .1, chip: 2.6, gloss: 1.15 }), edge = mat('stone', '#c9c3b5', { size: [60, 90], joint: '#8f8a7e', gap: .2, gloss: .5 }), wall = mat('concrete', '#121110', { size: [0, 0] }), out = (t, d) => LETTERS.out(S.sheet, t, d);
  const st = twin(K, S, P, cut, { peep: 11, soot: wall, ends: marble, floor: chips, rows: [[.35, 2.96, -2.7], [-.24, 2.86, -1.35]], deck: { field: chips, edge, w: .42, lines: [], guide: [1.3, 1.75], strip: mat('tile', '#c9c1ae', { joint: '#5d5a51', size: [40, 9], gap: .9, gloss: .5 }) },
    wall: (s, a, L, st) => { for (const [z0, z1] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.32]], z0, z1, marble); }, info: a => ({ z: a.d * 4, l: 3.6, deep: .45, top: 2.6, color: '#cfcec8' }), hoses: a => [a.d * -8, a.d * 24], bins: a => [a.d * 9, a.d * -27], signs: () => [[-26, out('Manso', 1), out('Parlament', -1)], [16, out('Manso', 1), out('Parlament', -1)]], screens: () => [-14, 28] });
  for (const a of st.sides) { for (const [z0, z1] of [[-44, -35], [-24, -13], [10.5, 21.5], [31, 42]]) bench(st, a.R, a, z0, z1, { finish: stuff(S, 'slab') }); for (const [i, z] of [-36.5, -25.5, -3.5, 18.5, 29.5, 40.5].entries()) st.poster(a.R, a.far, z, i + (a.d > 0 ? 0 : 2), { w: 3.6, h: 1.95, y: .2, u: 0, glow: .05, deep: .05 }); }
  await close(st);
}
export const dress = dressing({ '*': { beams: { f: { kind: 'paint', color: '#161617', gloss: .3 }, every: 2.2, h: .24, w: .2 } } });
