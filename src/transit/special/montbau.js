// Montbau (1985): red-brown broken marble, dark flat panels over the platforms, long benches the colour of wood; from the side of the ring road one climbs to the hall instead of going down.
import { nave, canopy, central, close, bench, free, finish, stuff, LETTERS, thing, lineBoard, bound } from './clones/l3.js';
const STONE = ['terrazzo', '#5f443b', { size: [90, 60], joint: '#3b241e', gap: .15, chip: 5, gloss: .9 }], DARK = ['stone', '#3a3431', { size: [60, 60], joint: '#292422', gap: .15, gloss: 1.3 }];

export async function halls(K, S) {
  const mat = (...a) => finish(S, ...a), stone = mat(...STONE), floor = mat('stone', '#46413d', { size: [60, 60], joint: '#332f2c', gap: .15, gloss: 1.15 }), cream = mat('tile', '#c9bd9b', { size: [30, 30], joint: '#968b6c', gap: .3, gloss: .5 }), roof = mat('paint', '#9d947d', { gloss: .2 });
  await central(K, S, { at: 2, y: 7.2, out: 1, gates: 9, look: { wall: [[0, 9, stone]], floor, roof, step: '#8d8577', riser: '#4d463f' }, down: { wall: [[0, 9, stone]], floor: mat(...DARK), roof: stuff(S, 'black'), step: '#8d8577', riser: '#4d463f' },
    streets: [{ id: 'E.33402', on: 4.5, via: [[-6.2, 17.2]], to: ['far', -4.5] }, { id: 'E.1033402', via: [[-27.1, 12.6]], to: ['left', 10.6] }, { id: 'E.33403', climb: 2.2, after: 6.4, on: 12.5, to: ['right', 10.6], w: 1.5 }],
    dress(hall, { gx, g0, end, U, cx, Z }) {
      const y = hall.y, z0 = Z(-g0), pipe = hall.mat('paint', '#8d8674', { gloss: .3 }); hall.solid(s => { s.box(gx[0] + 3.4, y, z0, gx[1] - 3.4, y + hall.h, z0 + .02, cream, 'yYz'); for (const x of [-.5, .12]) s.rod([cx + x * U, y + hall.h - .06, z0], [cx + x * U, y + hall.h - .06, Z(end)], .025, pipe, 6); });
      for (const d of [-1, 1]) hall.put(lineBoard(S, bound(K, S, d), d), cx + d * 1.15, .55, z0 + .02, 2.1, 1.86, 0, .3, '#0c0d0e');
      hall.machines(cx - U, Z(g0 + 1.9), Math.PI / 2, 4); thing(hall, 'office', cx + U, Z(g0 + 2.4), -Math.PI / 2); thing(hall, 'info', cx + U, Z(g0 + 4.6), -Math.PI / 2); thing(hall, 'plan', cx + 1, Z(end), Math.PI); thing(hall, 'advert', cx + 3.6, Z(end), Math.PI, 3); thing(hall, 'bin', cx - 1.6, Z(end), Math.PI); thing(hall, 'advert', cx - 3.6, z0, 0, 1); thing(hall, 'advert', cx + 3.6, z0, 0, 4);
    } });
}
export async function stage(K, S, P, cut) {
  const mat = (...a) => finish(S, ...a), stone = mat(...STONE), dark = mat(...DARK), panel = mat('panel', '#33343a', { size: [420, 90], joint: '#17181a', gap: 1, gloss: .3 }), wood = mat('stone', '#b7935f', { size: [250, 90], joint: '#7a6040', gap: .2, gloss: .6 }), edge = mat('stone', '#c9c3b5', { size: [60, 90], joint: '#8f8a7e', gap: .2, gloss: .5 }), out = (t, d) => LETTERS.out(S.sheet, t, d), A = 'Residència Sanitària';
  const st = nave(K, S, P, cut, { h: 4.4, bed: 'slab', bedColor: '#3a332d', ends: stone, floor: dark, portal: stone, mirror: [[.03, .03, .032], [.14, .09, .07], [.03, .03, .03]], deck: { field: dark, edge, w: .5, lines: [], guide: [1.72, 2.16], strip: stuff(S, 'pale') },
    wall: (s, a, L, st) => { for (const [z0, z1] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.32]], z0, z1, stone); }, info: a => ({ z: a.d > 0 ? -6 : 9, l: 4, deep: .5, top: 2.7, color: '#d3d2cc' }), hoses: a => [a.d > 0 ? -21 : 14], bins: a => [a.d > 0 ? 24.5 : -21, 5], posters: a => (a.d > 0 ? [[-1.5, 1], [.2, 4]] : [[4.2, 2], [2.4, 5]]).map(([z, i]) => [z, i, { w: 1.2, h: 1.74, glow: .7, deep: .24 }]), signs: () => [[-24, out(A, 1), out(A, -1)], [-4, out(A, 0), out(A, 0)], [27, out(A, -1), out(A, 1)]], screens: () => [-12, 13] });
  canopy(st, panel, { u: .8, low: 2.96, high: 3.86, every: 3 }); for (const a of st.sides) for (const [z0, z1] of [[-43, -34], [-32, -22.5], [25.6, 34], [36, 43.5]]) if (free(cut, a, z0, z1)) bench(st, a.R, a, z0, z1, { finish: wood, deep: .42 });
  await close(st);
}
