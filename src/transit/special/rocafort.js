// Rocafort, L1, as it stands in June 2026: white bent panels between black tiled piers, a floor of black domed tiles like wet stones, and two silver ducts as thick as barrels under a grey vault.
import { nave, close, vault, duct, fields, oldHall, RIBBED, DUSK, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js';

const BLACK = ['tile', '#1d1d1d', { joint: '#5d5c58', size: [20, 20], gap: .5, gloss: .85 }], DOMED = ['tile', '#1b1b1c', { joint: '#a3a097', size: [20, 20], gap: .55, gloss: 1.35 }];
/** The panels follow the vault: [metres in front of the wall, height]. */
const BEND = [[.02, .45], [.03, .9], [.08, 1.35], [.17, 1.8], [.3, 2.2], [.38, 2.4]];

export function facts(f) {
  tidy(f, { ceiling: { kind: 'paint', color: '#161616' }, floor: RIBBED }); for (const h of f.halls) h.light = DUSK;
}
export const dress = oldHall({ columns: [[.3, .78], [.72, .78]] });

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), black = mat(...BLACK), white = mat('panel', '#f0efeb', { joint: '#1a1a1a', size: [900, 98], gap: .6, gloss: .6 }), rib = mat('paint', '#161616', { gloss: .4 }), cream = mat('stone', '#d8cfb9', { joint: '#8d8571', size: [20, 20], gap: .3, gloss: .7 }), silver = mat('metal', '#a3a6a7', { gloss: .7 }), seam = mat('metal', '#6e7172', { gloss: .6 }), grille = mat('paint', '#77797a', { gloss: .4 }), out = LETTERS.out(S.sheet, 'Rocafort', -1), other = LETTERS.out(S.sheet, 'Calàbria', 1);
  const skirt = a => BEND.map(([d, y]) => [a.W - d, y]);
  const { st, R } = nave(K, S, P, cut, {
    h: 5.7, at: 2.42, wire: 4.55, beams: 0, bed: 'ballast', bedColor: '#2b2622', rows: [[-1.15, 2.98, -3.1, .07]], up: .32, amb: [.03, .03, .03], mirror: [[.05, .05, .048], [.2, .2, .19], [.02, .02, .02]],
    roof: vault({ f: mat('concrete', '#8d8a85', { size: [0, 0] }), from: 2.6, arches: { every: 3.4, w: .05, deep: .02, f: mat('concrete', '#73706b', { size: [0, 0] }) }, more: (s, st, y) => { for (const a of st.sides) duct(s, st, st.X(a, 1.25), 3.95, .45, { f: silver, seam, grille, hang: y }); } }),
    deck: { field: mat(...DOMED), edge: cream, w: .62, lines: [[.4, .07]], guide: null }, fields: () => Array.from({ length: 14 }, (_, i) => [-41 + i * 6.2, -40.8 + i * 6.2, .62, P.strips[0].x1 - P.strips[0].x0 - .5, cream]),
    wall: (s, a, L, st) => {
      for (const [p, q] of L) st.box(s, a, a.W - .5, a.W, 0, .45, p, q, black, 'y');
      fields(st, a, { wide: 9.1, pier: .75, off: a.d > 0 ? 3 : 6, post: (p, q) => st.box(s, a, a.W - .44, a.W, .45, 2.42, p, q, black, 'yY'), put: (p, q) => { const n = Math.max(1, Math.round((q - p) / 1.3)), w = (q - p) / n; for (let i = 0; i < n; i++) { st.skin(s, a, skirt(a), p + i * w + .03, p + (i + 1) * w - .03, white); st.skin(s, a, BEND.map(([d, y]) => [a.W - d - .012, y]), p + (i + 1) * w - .035, p + (i + 1) * w + .035, rib); } } });
    },
    mouth: [{ x: 0, r: 3.25, ys: 1.2, ry: 3.55 }], band: { h: .36, strip: .18, lean: .1, out: .4 }, ends: black, info: a => ({ z: a.d * 6, l: 3.6, deep: .52, top: 2.78, color: '#dcdcd8' }), posters: a => [[a.d > 0 ? 33 : -34, a.d > 0 ? 0 : 3, { w: 1.15, h: 1.7, u: a.W - .46, glow: .7 }]], hoses: a => [a.d * -27], bins: a => [a.d * 24, a.d * -12], signs: () => [[-26, out, other], [22, out, other]], screens: () => [-15, 17], signAt: 1.9 });
  for (const a of st.sides) { st.sits(a, -40, -8, a.W - .3, .45, 1.1); st.sits(a, 10, 40, a.W - .3, .45, 1.1); }
  R.solid(s => { for (const a of st.sides) for (const e of [-1, 1]) { const lo = Math.min(st.X(a, .02), st.X(a, .5)), z = e * (st.half - .14); for (const x of [lo + .08, lo + .4]) s.pipe([[x, 0, z], [x, .95, z]], .022, silver); s.pipe([[lo + .08, .95, z], [lo + .24, 1.06, z], [lo + .4, .95, z]], .022, silver); } });
  await close(st, { inset: .02 });
}
