// Av. Carrilet, L1 (platforms of October 2023, halls of 2005): cream terrazzo with dark lines to follow, small white bricks between narrow brown piers, and upright cases of light before the piers. The west hall lies level with one platform.
import { tiled, close, halls as beyond, LETTERS } from './clones/l1.js'; import { finish, tidy } from './clones/hall.js';

const BRICK = { kind: 'tile', color: '#e2ded5', joint: '#aaa59a', size: [15, 7.5], gap: .35, gloss: .7, bond: true }, FLOOR = { kind: 'terrazzo', color: '#b6a382', joint: '#8c7b5f', size: [40, 40], gap: .15, gloss: 1.2 };

export function facts(f) {
  Object.assign(f.parts[0], { high: 4.4 }); tidy(f, { ceiling: { kind: 'paint', color: '#1a1918' }, floor: FLOOR });
  for (const h of f.halls) Object.assign(h, { open: true, light: { amb: [.055, .053, .049], room: [[.02, .02, .02], [.23, .22, .2], [.05, .045, .04]] }, wall: [{ from: 0, to: 3, ...BRICK }] });
}
export const halls = (K, S, below) => beyond(K, S, below);

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), west = LETTERS.out(S.sheet, 'Prat de la Riba', 0), east = LETTERS.out(S.sheet, 'Av. Carrilet', 0);
  const { st } = tiled(K, S, P, cut, { tile: mat(BRICK), foot: mat({ kind: 'stone', color: '#6d5a50', joint: '#4c3e37', size: [120, 16], gloss: .4 }), pier: { f: mat({ kind: 'tile', color: '#5d4238', joint: '#3f2c25', size: [10, 5], gap: .3, gloss: .6, bond: true }), every: 6.9, w: .5, deep: .12 }, shelf: { f: mat({ kind: 'stone', color: '#c6b592', joint: '#9a8a69', size: [300, 90], gap: .15, gloss: .55 }), y: .46, deep: .44, thick: .08 }, ads: [2, 5, 8, 11], ends: mat(BRICK),
    deck: { field: mat(FLOOR), edge: mat({ kind: 'stone', color: '#cfc9ba', joint: '#9f9989', size: [60, 60], gap: .2, gloss: .5 }), w: .42, lines: [], guide: [1.95, 2.4], strip: mat({ kind: 'tile', color: '#a59272', joint: '#3a342b', size: [40, 9], gap: 1, gloss: .7 }) },
    band: { h: .38, strip: .2, lean: .08, out: .2 }, hoses: a => [a.d * -10.3], bins: () => [-17, 24], signs: () => [[-30, west, east], [30, west, east]], screens: () => [-13, 18], signAt: 2 });
  await close(st, { inset: .02 });
}
