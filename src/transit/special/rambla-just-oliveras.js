// Rambla Just Oliveras, L1 (platforms of October 2023, hall and stairs of 2005): pilasters of white mosaic step out between fields of small white tiles over a floor of black granite; three ways in meet in one wide dark hall above the platforms.
import { tiled, midway, close, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js'; import { dressing } from './clones/halls.js';

const BRICK = { kind: 'tile', color: '#e4e1d9', joint: '#b1ada3', size: [15, 7.5], gap: .35, gloss: .7, bond: true }, MOSAIC = { kind: 'tile', color: '#e6e3dc', joint: '#6b685f', size: [7, 7], gap: .6, gloss: .65 }, SAND = { kind: 'terrazzo', color: '#a8987a', joint: '#7d7059', size: [120, 120], gap: .1, gloss: 1.1 };

export function facts(f) { f.parts[0].high = 4.5; tidy(f, { ceiling: { kind: 'paint', color: '#121212' }, floor: SAND }); Object.assign(f.halls[0], { open: true, gateAt: .5, wide: 12, light: { amb: [.05, .048, .044], room: [[.02, .02, .02], [.22, .21, .18], [.05, .045, .04]] }, wall: [{ from: 0, to: 3, kind: 'tile', color: '#dcd6c8', joint: '#a39c8c', size: [30, 30], gap: .25, gloss: .55 }] }); }
/** The shutter of the kiosk between the gates and the street. */
export const dress = dressing({ '*': { beams: { f: { kind: 'paint', color: '#0e0e0e', gloss: .2 }, every: 2.6, h: .2, w: .3 }, more: (k, { x0, x1, Lh, y }, fin) => { const roll = fin({ kind: 'ribs', color: '#9b9489', size: [7, 7], gloss: .6 }), sign = fin({ kind: 'paint', color: '#6b1f22', gloss: .5 }), side = fin({ kind: 'metal', color: '#8f9091', gloss: .6 }), m = (x0 + x1) / 2; k.box(m - 1.7, y, -Lh, m + 1.7, y + 2.1, -Lh + .5, side, 'yz'); k.quad([m - 1.6, y + .02, -Lh + .505], [m + 1.6, y + .02, -Lh + .505], [m + 1.6, y + 2.05, -Lh + .505], [m - 1.6, y + 2.05, -Lh + .505], roll, { uv: [[0, 0], [0, 3.2], [2, 3.2], [2, 0]] }); k.box(m - 1.7, y + 2.1, -Lh, m + 1.7, y + 2.5, -Lh + .55, sign, 'z'); } } });

export async function halls(K, S, below) {
  const mat = o => finish(S, o.kind, o.color, o);
  await midway(K, S, below, { z: -10, dir: 1, out: -1, look: { wall: [[0, 9, mat(MOSAIC)]], floor: mat(SAND), roof: mat({ kind: 'paint', color: '#141413', gloss: .15 }), step: '#9a8b6e' } });
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), rambla = LETTERS.out(S.sheet, 'Rambla Just Oliveras', 0), serra = LETTERS.out(S.sheet, 'Av. Can Serra', 0), white = mat({ kind: 'tile', color: '#e6e3dd', joint: '#aaa69c', size: [20, 10], gap: .25, gloss: .6 });
  const { st } = tiled(K, S, P, cut, { h: 4.5, tile: mat(BRICK), pier: { f: mat(MOSAIC), every: 5.9, w: .7, deep: .5 }, shelf: { f: white, y: .46, deep: .4, thick: .06, along: true, solid: true }, ends: mat(BRICK), boxes: '#6c6f70', bedColor: '#4b423a',
    deck: { field: mat({ kind: 'granite', color: '#24262a', joint: '#4a4d52', size: [60, 60], gap: .18, gloss: 1.35 }), edge: mat({ kind: 'stone', color: '#d3c9ae', joint: '#9c9276', size: [60, 90], gap: .25, gloss: .7 }), w: .92, lines: [[.32, .035], [.44, .035], [.88, .03]], guide: [1.62, 2.16], strip: mat({ kind: 'tile', color: '#c9c0a9', joint: '#5a5447', size: [40, 11], gap: .9, gloss: .6 }) },
    band: { h: .38, strip: .2, lean: .06, out: .52 }, ads: [4, 11], hoses: a => [a.d * -15.3], bins: () => [-20.5, 27], signs: () => [[-28, rambla, serra], [31, rambla, serra]], screens: () => [-18, 21], signAt: 2.4 });
  await close(st, { inset: .02 });
}
