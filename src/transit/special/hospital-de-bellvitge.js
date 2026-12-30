// Hospital de Bellvitge, L1 (platforms of September 2016, hall of 2005): the end of the line, warm and dark. Pilasters of red-brown marble, white tiles and a white ledge along the whole wall, brown terrazzo; past the platforms the tunnel opens into the sidings.
import { tiled, close, halls as beyond, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js';

const TILE = { kind: 'tile', color: '#e2e1dc', joint: '#a9a7a0', size: [60, 30], gap: .3, gloss: .65 }, FLOOR = { kind: 'terrazzo', color: '#46362f', joint: '#33261f', size: [40, 40], gap: .15, gloss: 1.35 };

export function facts(f) {
  f.parts[0].high = 4.4; tidy(f, { ceiling: { kind: 'panel', color: '#5a564e', joint: '#34312c', gloss: .15, size: [60, 60] }, floor: { ...FLOOR, color: '#5d473a' } });
  Object.assign(f.halls[0], { open: true, gateAt: .4, light: { amb: [.06, .057, .052], room: [[.06, .055, .05], [.22, .21, .18], [.05, .04, .035]] }, wall: [{ from: 0, to: 3, kind: 'panel', color: '#d3ccbd', joint: '#8f8879', gloss: .5, size: [120, 120] }] });
}
export const halls = (K, S, below) => beyond(K, S, below);

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), white = mat({ kind: 'tile', color: '#e6e4de', joint: '#b9b6ae', size: [60, 25], gap: .25, gloss: .6 }), out = LETTERS.out(S.sheet, 'Residència sanitària', -1), back = LETTERS.out(S.sheet, 'Residència sanitària', 1);
  const { st } = tiled(K, S, P, cut, { tile: mat(TILE), pier: { f: mat({ kind: 'marble', color: '#99573b', joint: '#ad6c4e', size: [70, 120], gloss: .85 }), every: 7.4, w: .72, deep: .5 }, shelf: { f: white, y: .46, deep: .48, thick: .06, along: true, solid: true }, ends: mat(TILE), boxes: '#454648',
    deck: { field: mat(FLOOR), edge: mat({ kind: 'stone', color: '#c3bdae', joint: '#8f897a', size: [60, 60], gap: .2, gloss: .55 }), w: .42, lines: [], guide: [1.75, 2.3], strip: mat({ kind: 'tile', color: '#d6d2c5', joint: '#5a554a', size: [40, 11], gap: .9, gloss: .55 }) }, mouth: [{ x: 0, r: 4.1, ys: 3.1, ry: .9 }],
    band: { h: .4, strip: .16, lean: .05, out: .52 }, info: a => ({ z: a.d * 6, l: 3.4, deep: .5, top: 2.62, color: '#dcdbd5' }), hoses: a => [a.d * -21.5], bins: () => [-24.4, 20.4], signs: () => [[-28, out, back], [24, out, back]], screens: () => [-14, 16], signAt: 2.2 });
  const rubber = mat({ kind: 'tactile', color: '#5c5f63', size: [4, 4], gloss: .3 }), red = mat({ kind: 'paint', color: '#b5322a', gloss: .4 }), pale = mat({ kind: 'paint', color: '#d9d8d2', gloss: .4 });
  st.R.solid(s => { for (const a of st.sides) for (const z of [a.d * -33]) { st.skin(s, a, [[.42, .004], [1.55, .004]], z - 5, z + 5, rubber); for (let i = 0; i < 7; i++) st.skin(s, a, [[.02, .004], [.42, .004]], z - 2.1 + i * .6, z - 1.5 + i * .6, i % 2 ? pale : red); } });
  await close(st, { inset: .02 });
}
