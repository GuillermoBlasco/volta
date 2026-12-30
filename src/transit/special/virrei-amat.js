import { usual, close, LETTERS, plaster, frames, duct, cables, piers, green, beam, crest } from './clones/l5.js'; import { tidy } from './clones/hall.js'; import { DIM, dressing } from './clones/halls.js';

const PALE = { kind: 'tile', color: '#8f969a', joint: '#5c6266', size: [20, 20], gap: .35, gloss: .95 }, DARK = { kind: 'stone', color: '#26282b', joint: '#121314', size: [60, 40], gap: .25, gloss: 1.55 }, GRID = { kind: 'tile', color: '#6f6350', joint: '#3d362c', size: [10, 10], gap: .6, gloss: .8 };
export function facts(f) {
  const [nou, vell] = f.halls; Object.assign(nou, { wide: 14, light: { ...DIM, amb: [.09, .09, .09] }, floor: DARK, ceiling: { kind: 'concrete', color: '#c4c4c0', size: [0, 0] }, wall: [{ from: 0, to: 2.5, kind: 'panel', color: '#8a8d8f', joint: '#4c4f51', size: [90, 60], gloss: .55 }, { from: 2.5, to: 3, kind: 'paint', color: '#c4c4c0', gloss: .2 }] });
  Object.assign(vell, { floor: GRID, ceiling: { kind: 'concrete', color: '#b5ab99', size: [0, 0] }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#b9b8c4', joint: '#85848d', size: [20, 20], gloss: .85 }] }); tidy(f, { ceiling: { kind: 'paint', color: '#1f2022' } });
}
export const dress = dressing({ 'fabra-i-puig': { beams: { f: { kind: 'concrete', color: '#cbcbc6', size: [0, 0] }, every: 3.4, h: .3, w: .4 }, columns: { f: { kind: 'concrete', color: '#a9aba9', size: [0, 0] }, r: .42, at: [[.3, .75], [.75, .8]] } } });

export async function stage(K, S, P, cut) {
  const sheet = S.sheet, { half } = P, mat = (kind, color, o) => S.finishes.add({ kind, color, ...o }), tile = S.finishes.add(PALE), floor = S.finishes.add(DARK), edge = mat('stone', '#d6cfbd', { joint: '#8f897b', size: [60, 90], gap: .3, gloss: .6 }), seat = mat('stone', '#393b3e', { size: [240, 90], joint: '#191a1b', gap: .2, gloss: .9 }), out = [LETTERS.out(sheet, 'Pl. Virrei Amat', 0), LETTERS.out(sheet, 'Felip II', 0)];
  const { st } = usual(K, S, P, cut, { h: 5.6, wire: 3.7, at: 2.24, up: 1.1, trayWide: .2, tray: '#9a9fa1', beams: 0, amb: [.028, .028, .027], mirror: [[.06, .058, .054], [.2, .2, .2], [.02, .02, .02]], bed: 'slab', bedColor: '#5b5853', deck: { field: floor, edge, w: .92, lines: [[.26, .03], [.38, .03], [.8, .03]], guide: [1.62, 2.12] }, roof: plaster({ color: '#aaa598', wide: .07 }),
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.26]], p, q, tile); }, ends: tile, band: { h: .36, strip: .2, lean: .06, out: .26 },
    info: a => ({ z: a.d * 7, l: 4.6, deep: .5, top: 2.7, color: '#dad8d0' }), hoses: a => [a.d * -24], bins: a => [a.d * 11.5, a.d * -18], signs: () => [[-26, ...out], [25, ...out]], screens: () => [-10, 18] });
  for (const a of st.sides) { piers(a.R, st, a, [-37, -25, -13, 17, 29, 39].map(z => [z * a.d, 1.0]), { tile, bench: { finish: seat, h: .46, deep: .5, thick: .1, foot: seat }, skip: [a.d * 11.5, a.d * -18].map(z => [z - .5, z + .5]) }); green(a.R, st, a, a.d * 10.2); crest(a.R, st, a);
    a.R.solid(s => { beam(s, st, a); duct(s, st, a, { u: 2.2, y: 4.1, r: .48 }); cables(s, st, a, { u: a.W - .6, y: 3.5 }); cables(s, st, a, { u: 1.3, y: 3.72, w: .36, h: .14, color: '#3a3d40' }); }); a.R.solid(s => frames(s, st, a, { every: 4 })); }
  await close(st, { inset: .06 });
}
