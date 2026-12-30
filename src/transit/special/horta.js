import { usual, close, LETTERS, plaster, dice, onto, climbs, sheets, faces, overRim, obelisks, islandBenches, helpPosts } from './clones/l5.js'; import { tidy } from './clones/hall.js'; import { DIM } from './clones/halls.js'; 

const GRID = { kind: 'tile', color: '#6f6350', joint: '#3d362c', size: [10, 10], gap: .6, gloss: .8 }, SLATE = { kind: 'stone', color: '#303336', joint: '#17191a', size: [60, 60], gap: .2, gloss: 1.5 }, sheet = color => ({ kind: 'panel', color, joint: '#3e4246', size: [400, 400], gap: .3, gloss: .7 }), QUILT = ['#8b8f92', '#8b8f92', '#a5a8a8', '#747a7f', '#dfe0dc', '#33459a', '#33459a', '#2c3c86'];
export function facts(f) {
  const [eivissa, lisboa] = f.halls; Object.assign(eivissa, { rise: 4.5, wide: 9, ceiling: { kind: 'concrete', color: '#8f8778', size: [0, 0] }, floor: GRID, wall: [{ from: 0, to: 3, kind: 'tile', color: '#a9a5b4', joint: '#74717c', size: [20, 20], gloss: .85 }] });
  Object.assign(lisboa, { wide: 11, light: DIM, ceiling: { kind: 'concrete', color: '#141415', size: [0, 0] }, floor: SLATE, wall: [{ from: 0, to: 3, kind: 'panel', color: '#8b8f92', joint: '#4a4e52', size: [110, 300], gloss: .7 }] }); tidy(f, { ceiling: { kind: 'paint', color: '#1f2022' } });
}

/** Upright strips of blue, grey and white boards, each with a slanting edge to the next one above it. */
function quilt(S, put, length, height, seed, foot = () => 0) {
  const r = dice(seed), F = QUILT.map(c => S.finishes.add(sheet(c))), g = .008; let was = -1;
  for (let u = 0; u < length - .05;) { let v = Math.min(length, u + .7 + r() * .55); if (length - v < .45) v = length; let a = 0, b = 0; while (a < height || b < height) { const h = .7 + r() * 1.5, t = (r() - .5) * 1.1, A = Math.min(height, a + h + t / 2), B = Math.min(height, b + h - t / 2), last = Math.min(A, B) > height - .35, p = last ? height : A, q = last ? height : B; let c; do c = Math.floor(r() * QUILT.length); while (QUILT[c] === QUILT[was]); was = c; put([[u + g, foot(u) + a + g], [v - g, foot(v) + b + g], [v - g, foot(v) + q - g], [u + g, foot(u) + p - g]], F[c]); a = p; b = q; if (last) break; } u = v; }
}
export function add(K, S) {
  const h = faces(S, 'lisboa'); let seed = 3; if (h) onto(K, S, h.zone, s => s.along(h.R.way, () => { for (const f of h.faces) quilt(S, sheets(s, f.place), f.length, h.R.hh, seed++); }));
  for (const c of climbs(K, S, 'lisboa')) onto(K, S, c.zone, s => s.along(c.way, () => { for (const d of [-1, 1]) quilt(S, sheets(s, d < 0 ? (u, y) => [-c.w + .012, y, -u] : (u, y) => [c.w - .012, y, u - c.len]), c.len, 2.36, seed++, d < 0 ? c.y : u => c.y(c.len - u)); }));
}

export async function stage(K, S, P, cut) {
  const pics = S.sheet, { half } = P, mat = (kind, color, o) => S.finishes.add({ kind, color, ...o }), grid = S.finishes.add(GRID), edge = mat('stone', '#d9d5c9', { joint: '#a9a497', size: [100, 60], gap: .2, gloss: .35 }), guide = mat('tile', '#cfc5a6', { joint: '#6d6450', size: [40, 10], gap: .9, gloss: .4 }), board = mat('panel', '#666c74', { joint: '#33383d', size: [200, 400], gap: .5, gloss: .5 }), stripe = mat('paint', '#141f49', { gloss: .5 }), out = [LETTERS.out(pics, 'Lisboa', 0), LETTERS.out(pics, 'Pl. Eivissa', 0)];
  const { st, R } = usual(K, S, P, cut, { h: 5.8, wire: 3.7, up: .75, trayWide: .15, tray: '#9a9fa1', rows: [[.42, 3.02, -2.6]], beams: 0, amb: [.024, .024, .023], mirror: [[.06, .058, .054], [.12, .13, .15], [.03, .03, .03]], bed: 'slab', bedColor: '#5b5853', deck: { field: grid, edge, strip: guide, w: .4, lines: [], guide: [1.55, 2.0] }, ends: S.finishes.add({ kind: 'tile', color: '#a9a5b4', joint: '#74717c', size: [20, 20], gloss: .85 }), roof: plaster({ spring: 2.35, crown: 5.6, wide: .06 }), signs: () => [[-27, ...out], [27, ...out]], signAt: 2.3, screens: () => [-14, 15] });
  for (const a of st.sides) {
    const w = { rim: a.d > 0 ? st.xr : st.xl, d: a.d, W: 0 }; R.solid(s => { for (const [y0, y1, f] of [[-1.34, .86, board], [.86, 1.3, stripe], [1.3, 2.42, board]]) st.skin(s, w, [[-.02, y0], [-.02, y1]], -half, half, f); st.box(s, w, -.09, .02, 2.42, 2.48, -half, half, st.mat('paint', '#8c9194', { gloss: .4 })); }); overRim(R, st, a);
  }
  R.solid(s => { const f = st.mat('paint', '#54595c', { gloss: .35 }), tray = st.mat('paint', '#2c2f31', { gloss: .3 }), top = st.vault.top, x0 = st.X(st.sides[1], .3), x1 = st.X(st.sides[0], .3), r = dice(5), plate = st.mat('paint', '#d3d2cc', { gloss: .4 });
    for (let z = -half + 2.2; z < half; z += 4.4) { s.box(Math.min(x0, x1), 3.24, z - .05, Math.max(x0, x1), 3.34, z + .05, f); for (const x of [-2.6, 0, 2.6]) s.rod([x, 3.34, z], [x, top(x) + .02, z], .02, st.dark, 5); const u = (r() - .5) * 4; s.box(u - .32, 3.16, z - .07, u + .32, 3.24, z + .07, plate); }
    for (const [x, y, w, h] of [[-.9, 3.6, .4, .14], [1.0, 3.75, .5, .18], [2.4, 3.95, .3, .1]]) s.box(x - w / 2, y, -half, x + w / 2, y + h, half, tray); });
  obelisks(R, st, 0, [-32, -14, 4, 22, 37]); islandBenches(R, st, 0, [-26, -20, -8, -2.5, 10, 16, 29]); helpPosts(R, st, 0, [-17.5, 13]);
  await close(st);
}
