import { usual, close, LETTERS, plaster, frames, duct, cables, piers, green, beam, crest } from './clones/l5.js'; import { dressing } from './clones/halls.js';

const LILAC = { kind: 'tile', color: '#a9aab0', joint: '#75767c', size: [20, 20], gap: .35, gloss: .95 }, GRID = { kind: 'tile', color: '#6f6350', joint: '#3d362c', size: [10, 10], gap: .6, gloss: .8 };
export function facts(f) { for (const h of f.halls) Object.assign(h, { ceiling: { kind: 'concrete', color: '#b5ab99', size: [0, 0] }, floor: GRID, wall: [{ from: 0, to: 3, ...LILAC, color: '#b3acbd' }] }); }
export const dress = dressing({ '*': { beams: { f: { kind: 'concrete', color: '#bdb3a1', size: [0, 0] }, every: 4.2, h: .26, w: .36 } } });

export async function stage(K, S, P, cut) {
  const sheet = S.sheet, { half } = P, mat = (kind, color, o) => S.finishes.add({ kind, color, ...o }), tile = S.finishes.add(LILAC), grid = S.finishes.add(GRID), edge = mat('stone', '#d9d5c9', { joint: '#a9a497', size: [100, 60], gap: .2, gloss: .35 }), slab = mat('stone', '#b8894f', { size: [240, 90], joint: '#7d5a30', gap: .2, gloss: .8 }), guide = mat('tile', '#cfc5a6', { joint: '#6d6450', size: [40, 10], gap: .9, gloss: .4 }), out = [LETTERS.out(sheet, 'Matanzas', 0), LETTERS.out(sheet, 'Francesc Tàrrega', 0)];
  const { st } = usual(K, S, P, cut, { h: 5.6, wire: 3.7, at: 2.24, up: .95, trayWide: .2, tray: '#9a9fa1', beams: 0, amb: [.026, .026, .025], mirror: [[.05, .048, .044], [.2, .2, .2], [.03, .03, .03]], bed: 'slab', bedColor: '#5b5853', deck: { field: grid, edge, strip: guide, w: .42, lines: [], guide: [1.75, 2.15] }, roof: plaster(),
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.26]], p, q, tile); }, ends: tile, band: { h: .36, strip: .2, lean: .06, out: .26 },
    info: a => ({ z: a.d * 9, l: 4.4, deep: .5, top: 2.7, color: '#d8d6cd' }), hoses: a => [a.d * -27], bins: a => [a.d * 13.6, a.d * -20], signs: () => [[-28, ...out], [27, ...out]], screens: () => [-12, 17] });
  for (const a of st.sides) { piers(a.R, st, a, [-38, -26.5, -15, -4, 16, 27.5, 38].map(z => [z * a.d, 1.1]), { tile, bench: { finish: slab, h: .47, deep: .56, thick: .08 }, skip: [a.d * 13.6, a.d * -20].map(z => [z - .5, z + .5]) }); green(a.R, st, a, a.d * 12.2); crest(a.R, st, a);
    a.R.solid(s => { beam(s, st, a); duct(s, st, a, { u: 2.3, y: 4.2, r: .46 }); cables(s, st, a, { u: a.W - .7, y: 3.5 }); cables(s, st, a, { u: 1.35, y: 3.75, w: .42, h: .2, color: '#3a3d40' }); }); a.R.solid(s => frames(s, st, a)); }
  await close(st, { inset: .06 });
}
