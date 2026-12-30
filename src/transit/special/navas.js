// Navas, L1, as it stood in June 2019: three platforms, black granite between cream strips, and along the middle one a narrow bench of golden terrazzo, dozens of metres long, with a steel rail on its spine. The red bands hang over the edges and look inwards.
import { nave, close, vault, duct, inward, solid, help, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js'; import { dressing } from './clones/halls.js';

const BENCH = [[-33, -20.5], [-17, -4.5], [4.5, 17], [20.5, 33]];

export function facts(f) { tidy(f, { ceiling: { kind: 'concrete', color: '#a49a87', size: [0, 0] } }); for (const h of f.halls) h.light = { amb: [.06, .058, .053], room: [[.06, .055, .045], [.22, .21, .19], [.05, .05, .045]] }; }
export const dress = dressing({ '*': { more: (k, { x0, x1, Lh, y, hh, gz }, fin) => { const f = fin({ kind: 'tile', color: '#d9d5cb', joint: '#8c877c', size: [15, 15], gloss: .6 }); for (const x of [x0 + (x1 - x0) * .08, x0 + (x1 - x0) * .92]) k.box(x - .28, y, gz - 2.2, x + .28, y + hh, gz - 1.64, f, 'yY'); } } });

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), wall = mat('panel', '#b3b6b2', { joint: '#84878a', size: [60, 40], gap: .35, gloss: .65 }), foot = mat('stone', '#8f8b82', { joint: '#5e5b54', size: [120, 15], gloss: .3 }), granite = mat('granite', '#24262a', { joint: '#3b3d40', size: [60, 60], gap: .15, gloss: 1.25 }), cream = mat('stone', '#d9cfb4', { joint: '#9a9079', size: [60, 74], gap: .25, gloss: .7 }), gold = mat('terrazzo', '#b98d4e', { joint: '#8a6636', size: [240, 200], gap: .2, gloss: .9 }), steel = mat('metal', '#a9acad', { gloss: .75 }), dark = mat('paint', '#2b2926', { gloss: .25 }), pipe = mat('paint', '#4b4843', { gloss: .35 }), shelf = mat('stone', '#c9ae82', { joint: '#8d7650', size: [300, 90], gloss: .5 }), tolosa = LETTERS.out(S.sheet, 'Navas de Tolosa', 0), biscaia = LETTERS.out(S.sheet, 'Biscaia', 0);
  const { st, R } = nave(K, S, P, cut, {
    red: '#a81c0e', h: 5.5, at: 2.35, wire: 4.5, beams: 0, bed: 'ballast', bedColor: '#2a2723', amb: [.04, .039, .036], mirror: [[.06, .058, .052], [.2, .2, .19], [.02, .02, .02]],
    lamps: a => a.wall ? [[-.55, 2.72, -1.5, .06, { w: .07, color: '#2b2926' }]] : [[.62, 3.5, -2.9, .05, { w: .12, color: '#55575a' }], [1.2, 4.3, .5, .3, { bare: true }]],
    roof: vault({ f: mat('concrete', '#aaa498', { size: [0, 0] }), from: 2.7, pow: 2.3, arches: { every: 5, w: .1, deep: .07, f: mat('concrete', '#8b8579', { size: [0, 0] }) }, more: (s, st, y) => {
      for (const x of [-.55, .5]) duct(s, st, x, 4.4, .2, { f: pipe, seam: dark, hang: y }); s.box(-.16, 4.05, -st.half, .16, 4.12, st.half, dark); for (let z = -st.half + 2.5; z < st.half; z += 5) { s.box(-3.6, 3.92, z - .05, 3.6, 4.02, z + .05, dark); for (const x of [-3.4, -1.2, 1.2, 3.4]) s.rod([x, 4.02, z], [x, y(x), z], .025, dark, 6); s.box(-.2, 4.02, z + .8, .2, 4.4, z + 1.3, dark); }
    } }),
    deck: { field: granite, edge: cream, w: .5, lines: [[.2, .03], [.29, .03]], guide: [1.12, 1.68], strip: mat('tile', '#d5cfbf', { joint: '#59554c', size: [40, 11], gap: 1, gloss: .55 }) },
    wall: (s, a, L, st) => { for (const [p, q] of L) { st.skin(s, a, [[a.W, .15], [a.W, 2.7]], p, q, wall); st.skin(s, a, [[a.W - .01, 0], [a.W - .01, .15]], p, q, foot); } for (const z of [-27, -13, 12, 26]) for (const [p, q] of st.left(a, z - 1.3, z + 1.3, a.mod)) st.box(s, a, a.W - .4, a.W, .4, .46, p, q, shelf); },
    band: null, ends: wall, info: a => ({ z: a.d * -5, l: 3.4, deep: .34, top: 2.55, color: '#dcdcd8' }), hoses: a => a.wall ? [a.d * 20] : [], bins: a => a.wall ? [a.d * 32, a.d * -20] : [], posters: a => a.wall ? [[a.d * 19, 1, { w: 1.2, h: 1.7, glow: .55 }]] : [], signs: a => a.wall ? [[-30, null, tolosa], [30, biscaia, null]] : [], screens: a => a.wall ? [] : [-12, 14], signAt: 1.5 });
  for (const a of st.sides) {
    if (a.wall) { for (const z of [-27, -13, 12, 26]) st.sits(a, z - 1.2, z + 1.2, a.W - .22, .46, .8); for (let z = -36; z < 40; z += 12) for (const [p, q] of st.left(a, z, z + 2.4, a.mod)) st.band(R, a, { z0: p, z1: q, at: [a.W - .05, 2.18], h: .3, strip: 0.02, thick: .05, stops: false }); continue; }
    st.band(R, inward(a), { at: [-.42, 2.84], h: .42, strip: .2, thick: .08, lean: -.1 }); R.solid(s => { for (let z = -st.half + 2.5; z < st.half; z += 5) s.rod([st.X(a, .4), 3.4, z], [st.X(a, .4), 3.95, z], .02, dark, 5); });
    for (const [p, q] of BENCH) st.sits(a, p + .4, q - .4, a.W - .18, .47, 1);
  }
  R.solid(s => { for (const [p, q] of BENCH) { const r = .36, y0 = .39, y1 = .47, n = 10, half = e => Array.from({ length: n + 1 }, (_, i) => { const g = Math.PI * i / n; return [e * r * Math.cos(g), (e > 0 ? q - r : p + r) + e * r * Math.sin(g)]; }), rim = [...half(1), ...half(-1)], m = rim.length;
    for (let i = 0; i < m; i++) { const [a, b] = [rim[i], rim[(i + 1) % m]]; s.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], gold); } for (const e of [1, -1]) { const c = half(e), z = e > 0 ? q - r : p + r; for (let i = 1; i < c.length; i++) s.quad([0, y1, z], [0, y1, z], [c[i][0], y1, c[i][1]], [c[i - 1][0], y1, c[i - 1][1]], gold); } s.floor(-r, p + r, r, q - r, y1, gold);
    for (let z = p + .8; z < q; z += 2.6) { s.box(-.1, 0, z - .16, .1, y0, z + .16, foot, 'yY'); s.rod([0, y1, z], [0, .93, z], .02, steel, 8); s.rod([0, y1, z], [0, y1 + .02, z], .06, steel, 10, .06, true); } s.pipe([[0, .95, p + .35], [0, .95, q - .35]], .032, steel, 10); } });
  for (const [p, q] of BENCH) solid(st, -.36, p, .36, q, .95); help(R, st, 0, 1.6); help(R, st, 0, -36.5); await close(st);
}
