// Glòries, L1, as it stands since 2012 (photographs to 2024): three platforms under one wide dark vault with thin ribs, everything below it white. A red spine with four lines of light hangs over the middle one.
import { nave, close, vault, duct, solid, vendor, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js'; import { dressing } from './clones/halls.js';

const PALE = { kind: 'stone', color: '#b9b5a8', joint: '#77736a', size: [60, 60], gap: .25, gloss: 1.15 }, PANEL = ['panel', '#e6e4dd', { joint: '#55534e', size: [142, 98], gap: .7, gloss: .5 }];

export function facts(f) { tidy(f, { ceiling: { kind: 'paint', color: '#131313' }, floor: PALE }); for (const h of f.halls) h.light = { amb: [.075, .075, .073], room: [[.03, .03, .03], [.26, .26, .25], [.08, .08, .078]] }; }
/** Square lamps in rows under the black ceiling. */
export const dress = dressing({ '*': { more: (k, { x0, x1, Lh, y, hh }, fin) => { const lamp = fin({ kind: 'glow', color: '#fffdf4', glow: 5 }), box = fin({ kind: 'paint', color: '#8f9190', gloss: .4 }); for (let x = x0 + 1; x < x1 - .5; x += 1.9) for (let z = -1.1; z > -Lh + .4; z -= 1.7) { k.box(x - .3, y + hh - .3, z - .3, x + .3, y + hh - .22, z + .3, box, 'Y'); k.box(x - .26, y + hh - .305, z - .26, x + .26, y + hh - .3, z + .26, lamp, 'Y'); } } } });

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), panel = mat(...PANEL), ledge = mat('stone', '#e9e7e0', { joint: '#b9b6ad', size: [300, 90], gap: .15, gloss: .5 }), pale = mat(PALE.kind, PALE.color, PALE), grey = mat('tile', '#6f6d68', { joint: '#2c2b29', size: [40, 9], gap: .9, gloss: .5 }), steel = mat('metal', '#8d9091', { gloss: .6 }), dull = mat('metal', '#5f6262', { gloss: .5 }), beam = mat('paint', '#8f918f', { gloss: .4 }), black = mat('paint', '#141414', { gloss: .3 }), rib = mat('concrete', '#24221f', { size: [0, 0] }), sud = LETTERS.out(S.sheet, 'Av. Meridiana', -1), nord = LETTERS.out(S.sheet, 'Pl. de les Glòries', 1);
  const ledges = [[-40, -26], [-20, -9], [6, 18], [24, 39]];
  const { st, R } = nave(K, S, P, cut, {
    h: 5.9, at: 2.32, wire: 4.6, beams: 0, bed: 'ballast', bedColor: '#2a2723', amb: [.036, .035, .034], mirror: [[.03, .03, .03], [.25, .25, .24], [.06, .06, .058]],
    lamps: a => a.wall ? [[-.5, 2.98, -2.3, .07, { color: '#9b9d9c' }]] : [[1.1, 3.05, -1.9, .06, { w: .13, color: '#9b9d9c' }], [2.0, 3.3, -1.0, .05, { color: '#9b9d9c' }]], up: null,
    roof: vault({ f: mat('concrete', '#6e6a63', { size: [0, 0] }), from: 2.7, pow: 2.3, arches: { every: 4.4, w: .16, deep: .12, f: rib }, more: (s, st, y) => {
      for (const x of [-1.3, 1.3]) duct(s, st, x, 4.75, .3, { f: dull, seam: steel, hang: y }); for (const a of st.sides) if (a.wall) s.rod([st.X(a, .1), 3.5, -st.half], [st.X(a, .1), 3.5, st.half], .035, black, 6);
      s.box(-.2, 3.74, -st.half + .4, .2, 3.92, st.half - .4, beam); for (let z = -st.half + 2.2; z < st.half; z += 4.4) { s.box(-1.9, 3.92, z - .05, 1.9, 4.02, z + .05, black); for (const x of [-1.75, 1.75]) s.rod([x, 4.02, z], [x, y(x), z], .03, black, 6); }
    } }),
    deck: { field: pale, edge: mat('stone', '#b4b0a3', { joint: '#77736a', size: [60, 60], gap: .25, gloss: .9 }), w: .62, lines: [[.26, .035], [.36, .035], [.6, .03]], guide: [1.2, 1.62], strip: grey }, under: { face: mat('concrete', '#1b1a18', { size: [0, 0] }) },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.32]], p, q, panel); for (const [z0, z1] of ledges) for (const [p, q] of st.left(a, z0, z1, a.mod)) st.box(s, a, a.W - .5, a.W, .26, .46, p, q, ledge); },
    band: { h: .36, strip: .18, lean: .06, out: .14 }, ends: panel, info: a => ({ z: a.d * 1.5, l: 4.2, deep: .34, top: 2.6, color: '#dfddd6' }), posters: a => a.wall ? [[a.d * -23, 2, { w: 2.5, h: 1.5, y: .62, glow: .6 }], [a.d * 21, 5, { w: 2.5, h: 1.5, y: .62, glow: .6 }]] : [], hoses: a => a.wall ? [a.d * 41.5] : [], bins: a => a.wall ? [-7.4, 20] : [], signs: a => a.wall ? [[-28, sud, nord], [27, sud, nord]] : [], screens: a => a.wall ? [] : [-16, 18], signAt: 1.7 });
  for (const a of st.sides) {
    if (a.wall) { for (const [z0, z1] of ledges) for (const [p, q] of st.left(a, z0, z1, a.mod)) st.sits(a, p, q, a.W - .3, .46, 1); continue; }
    st.band(R, a, { at: [a.W - .16, 2.76], h: .36, strip: .18, thick: .12, z0: -st.half + 5, z1: st.half - 5 });
    for (const z of [-31, -9, 10, 31]) st.sits(a, z - 1.2, z + 1.2, a.W - .25, .46, .8);
  }
  R.solid(s => { for (const z of [-31, -9, 10, 31]) { s.box(-.55, .3, z - 1.35, .55, .47, z + 1.35, ledge); s.box(-.4, 0, z - .45, .4, .3, z + .45, ledge, 'yY'); } }); for (const z of [-31, -9, 10, 31]) solid(st, -.55, z - 1.35, .55, z + 1.35, .47);
  vendor(R, st, 0, -21); vendor(R, st, 0, 21.5, -1); await close(st);
}
