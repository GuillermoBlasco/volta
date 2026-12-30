// Hostafrancs, L1, as it stands in June 2026: white shells that bulge like the tunnel and flow into a bench, a pale hood over each platform against a black vault, black granite, and passages of white bevelled tiles.
import { nave, close, vault, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js'; import { dressing } from './clones/halls.js';

/** The shell from the floor over the seat up to the band: [metres in front of the wall, height]. */
const SEAT = [[.46, 0], [.5, .1], [.55, .34], [.54, .43], [.48, .46], [.16, .47], [.09, .52]], BACK = [[.09, .52], [.02, .8], [0, 1.15], [.05, 1.6], [.16, 2], [.32, 2.36]], PLAIN = [[.3, 0], [.22, .25], [.09, .52]];
/** The hood: a wing from the lamps over the band out to the rim and back into the dark. [metres from the wall, height] */
const HOOD = [[.5, 3.06], [1.2, 3.2], [1.9, 3.36], [2.5, 3.54], [2.8, 3.7], [2.92, 3.9], [2.84, 4.12], [2.55, 4.3], [1.9, 4.42]];
const GRANITE = { kind: 'granite', color: '#17181a', joint: '#2f3032', size: [90, 60], gap: .15, gloss: 1.5 }, METRO = [{ from: 0, to: .42, kind: 'granite', color: '#9b9891', joint: '#6d6b66', size: [120, 42], gloss: .4 }, { from: .42, to: 2.5, kind: 'tile', color: '#f3f2ed', joint: '#9b9a94', size: [20, 10], gap: .3, gloss: .85 }];

export function facts(f) {
  tidy(f, { ceiling: { kind: 'paint', color: '#1a1a1b' }, floor: GRANITE });
  for (const h of f.halls) { h.light = { amb: [.055, .055, .053], room: [[.03, .03, .03], [.24, .24, .23], [.02, .02, .02]] }; h.wall = METRO.map(w => ({ ...w })); }
  Object.assign(f.halls[0], { ceiling: { kind: 'panel', color: '#d6d3cb', joint: '#8f8d87', gloss: .35, size: [30, 600] }, wall: [{ from: 0, to: 2.2, kind: 'panel', color: '#dedbd3', joint: '#8d8a83', gloss: .5, size: [140, 220] }, { from: 2.2, to: 3, kind: 'panel', color: '#a29e95', joint: '#5d5a54', gloss: .35, size: [60, 90] }] });
}
export const dress = dressing({ '*': { beams: { f: { kind: 'paint', color: '#121212', gloss: .2 }, every: 2.4, h: .1, w: .16 } }, callao: { beams: null } });

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), shell = mat('panel', '#efece3', { joint: '#a5a197', size: [270, 900], gap: .3, gloss: .6 }), hood = mat('panel', '#a9a7a1', { joint: '#6b6a66', size: [120, 900], gap: .4, gloss: .4 }), dark = mat('paint', '#2b2b2e', { gloss: .15 }), plinth = mat('granite', '#9b9891', { joint: '#6d6b66', size: [120, 42], gloss: .4 }), steel = mat('metal', '#a9abab', { gloss: .7 }), west = LETTERS.out(S.sheet, 'Moianès', 1), east = LETTERS.out(S.sheet, 'Consell de Cent', -1);
  const seats = a => (a.d > 0 ? [[-40, -29], [-27.5, -16.5], [-15, -5], [9, 19.5], [21, 30], [31.5, 40]] : [[-40, -31], [-29.5, -19], [-9, 1.5], [3, 14], [15.5, 26], [27.5, 40]]);
  const { st, R } = nave(K, S, P, cut, {
    h: 5.35, at: 2.36, wire: 4.4, beams: 0, bed: 'ballast', bedColor: '#262220', rows: [[-.62, 2.97, -2.3, .12], [-1.72, 3.17, -2.5, .05]], tray: '#8d8c88', trayWide: .1, up: .3, amb: [.032, .031, .03], mirror: [[.05, .05, .048], [.24, .235, .22], [.015, .015, .015]],
    roof: vault({ f: mat('concrete', '#1d1b1a', { size: [0, 0] }), from: 2.5, arches: { every: 2.8, w: .06, deep: .03, f: mat('concrete', '#2c2927', { size: [0, 0] }) }, more: (s, st) => {
      for (const a of st.sides) { st.skin(s, a, HOOD.map(([d, y]) => [a.W - d, y]), -st.half, st.half, hood); for (const z of [-26, -4, 18]) s.box(st.X(a, 1.5) - .15, 3.02, z - .18, st.X(a, 1.5) + .15, 3.2, z + .18, dark); }
    } }),
    deck: { field: mat(GRANITE.kind, GRANITE.color, GRANITE), w: .72, lines: [[.27, .03], [.38, .03]], guide: [1.2, 1.62] },
    wall: (s, a, L, st) => { const up = L => L.map(([d, y]) => [a.W - d, y]); for (const [p, q] of L) st.skin(s, a, up(BACK), p, q, shell);
      const S = seats(a), ends = [-st.half, ...S.flat(), st.half]; for (const [z0, z1] of S) for (const [p, q] of st.left(a, z0, z1, a.mod)) { st.skin(s, a, up(SEAT), p, q, shell); for (const [z, e] of [[p, -1], [q, 1]]) { const c = [st.X(a, a.W), 0, z], k = SEAT.map(([d, y]) => [st.X(a, a.W - d), y, z]); for (let i = 1; i < k.length; i++) { const t = [k[i - 1], k[i]]; s.quad(c, c, ...((e > 0) === (a.d > 0) ? t.reverse() : t), shell); } } }
      for (let i = 0; i < ends.length; i += 2) for (const [p, q] of st.left(a, ends[i], ends[i + 1], a.mod)) st.skin(s, a, up(PLAIN), p, q, shell); },
    band: { h: .36, strip: .2, lean: .14, out: .32 }, ends: dark, mouth: [{ x: 0, r: 2.75, ys: 1.2, ry: 3.3 }], info: a => ({ z: a.d > 0 ? 2 : -14, l: 3.6, deep: .5, top: 2.86, color: '#d9d8d2' }), hoses: a => [a.d > 0 ? -28.2 : 26.8], bins: a => [a.d > 0 ? 20.2 : -30.2, a.d * 40.8], signs: () => [[-25, west, east], [16, west, east]], screens: () => [-18, 6, 27], signAt: 1.45 });
  for (const a of st.sides) for (const [p, q] of seats(a)) for (const [m, n] of st.left(a, p, q, a.mod)) st.sits(a, m, n, a.W - .34, .46, 1);
  R.solid(s => { for (const a of st.sides) for (const e of [-1, 1]) { const z = e * (st.half - .2), x = st.X(a, .28), arc = Array.from({ length: 9 }, (_, i) => [x - .2 * Math.cos(Math.PI * i / 8), .95 + .16 * Math.sin(Math.PI * i / 8), z]); s.pipe([[x - .2, 0, z], ...arc, [x + .2, 0, z]], .024, steel); st.end(s, a, e, plinth, { y0: 0, y1: .42, z: e * (st.half - .01) }); } });
  await close(st, { inset: .06 });
}
