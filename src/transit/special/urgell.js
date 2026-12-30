// Urgell, L1, as it stands in April 2026: a floor that looks like a stack of cubes, a vault of corrugated metal like the inside of an aircraft, white stone with pale blue benches.
import { nave, close, vault, boards, cubes, oldHall, RIBBED, DUSK, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js';

const BAY = 5.5;

export function facts(f) { tidy(f, { ceiling: { kind: 'paint', color: '#171717' }, floor: RIBBED }); for (const h of f.halls) h.light = DUSK; }
export const dress = oldHall({ columns: [[.28, .75], [.74, .75]], r: .45, pillar: '#6b6c6c' });

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), stone = mat('panel', '#ecebe6', { joint: '#5a5955', size: [275, 47], gap: .8, gloss: .5 }), pillar = mat('panel', '#f3f2ee', { joint: '#8b8a85', size: [200, 47], gap: .4, gloss: .5 }), ribs = mat('wave', '#6f675c', { size: [21, .75], gloss: .45 }), flat = mat('wave', '#a7a49c', { size: [19, .7], gloss: .5 }), tile = mat('tile', '#e9e8e3', { joint: '#65625b', size: [10, 10], gap: .5, gloss: .7 }), blue = mat('paint', '#8db4d3', { gloss: .6 }), steel = mat('metal', '#8d9091', { gloss: .6 }), edge = mat('stone', '#d9ceb2', { joint: '#a2977b', size: [60, 72], gap: .2, gloss: .6 }), dash = mat('plain', '#4b463d'), amber = mat('glow', '#d9a35c', { glow: .75 }), trough = mat('paint', '#4a443b', { gloss: .3 }), colours = [mat('terrazzo', '#8d2b26', { size: [400, 400], gap: .05, gloss: 1.05 }), mat('terrazzo', '#e6dfcc', { size: [400, 400], gap: .05, gloss: 1.05 }), mat('terrazzo', '#85868a', { size: [400, 400], gap: .05, gloss: 1.05 })], grey = mat('stone', '#8f9194', { joint: '#6b6c6e', size: [40, 40], gap: .15, gloss: 1 }), west = LETTERS.out(S.sheet, "Comte d'Urgell", -1), east = LETTERS.out(S.sheet, 'Villarroel', 1);
  const { half } = P, bays = Math.floor(2 * half / BAY), z = i => -half + (i + .5) * 2 * half / bays, ends = 7.5;
  const { st, R } = nave(K, S, P, cut, {
    h: 5.5, at: 2.35, wire: 4.45, beams: 0, bed: 'ballast', bedColor: '#2a2622', rows: [[-1.05, 2.95, -3.1, .07]], up: .16, amb: [.03, .03, .03], mirror: [[.03, .028, .025], [.22, .22, .21], [.02, .02, .02]],
    roof: vault({ f: ribs, from: 2.55, more: (s, st) => {
      for (let q = -half + 11; q < half - 9; q += 5.6) { s.box(.42, 4.86, q, .82, 4.98, q + 3.6, trough, 'Y'); s.box(.47, 4.85, q + .1, .77, 4.865, q + 3.5, amber, 'Y'); }
      for (const a of st.sides) for (const e of [-1, 1]) { const [p, q] = [st.X(a, .1), st.X(a, a.W)].sort((m, n) => m - n), [m, n] = [e * half, e * (half - ends)].sort((i, j) => i - j); s.ceil(p, m, q, n, 3.32, flat); s.wall(e > 0 ? [q, n] : [p, m], e > 0 ? [p, n] : [q, m], 3.32, 3.46, steel); }
    } }),
    deck: { field: grey, edge, w: .74, lines: [], guide: [2.62, 3.12] },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.95]], p, q, stone); for (let i = 1; i < bays; i++) { const m = -half + i * 2 * half / bays; for (const [p, q] of st.left(a, m - .26, m + .26, a.mod)) st.box(s, a, a.W - .16, a.W, 0, 2.95, p, q, pillar, 'yY'); } },
    band: null, ends: tile, mouth: [{ x: 0, r: 3.2, ys: 1.1, ry: 3.4 }], info: a => ({ z: z(a.d > 0 ? 9 : 6), l: 3.6, deep: .42, top: 2.6, color: '#dcdad2' }), hoses: a => [2, 11].map(i => z(i) + a.d * 1.6), bins: () => [3, 6, 12].map(i => z(i) - 1.9), signs: () => [[-24, west, east], [20, west, east]], screens: () => [-17, 14], signAt: 1.7 });
  for (const a of st.sides) {
    const free = q => !(a.mod || []).some(m => m[0] < q + 1.4 && m[1] > q - 1.4) && !st.gone(a, q - 1.4, q + 1.4), list = Array.from({ length: bays }, (_, i) => i).filter(i => free(z(i)));
    boards(a.R, st, a, list.map(i => [z(i) - 1.3, z(i) + 1.3, i % 4 === 3 ? 'map' : 'name']), { at: [a.W - .2, 2.36], lean: .1, thick: .2 });
    for (const i of list) if (i % 3 !== 1) st.bench(a.R, a, z(i) - 1.25, z(i) + 1.25, { finish: blue, h: .47, deep: .4, thick: .05, legs: 1.2 });
    R.solid(s => { cubes(s, st, a, .74, 2.62, .4, i => colours[i]); cubes(s, st, a, 3.12, a.W - .02, .4, i => colours[i]); for (let q = -half + .1; q < half; q += .17) { const p = [[.44, q], [.58, q + .09], [.58, q + .125], [.44, q + .035]].map(([u, v]) => [st.X(a, u), .002, v]); if (a.d > 0) p.reverse(); s.quad(...p, dash); } });
  }
  await close(st, { inset: .02 });
}
