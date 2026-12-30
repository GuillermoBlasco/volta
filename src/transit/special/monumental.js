// Monumental, L2: two platforms that never meet, each in a tunnel of its own: a smooth cream vault of metal over the platform that folds down at the rim and hides its lamps there, slabs of pale limestone and one bench along the whole wall; the wall across the track is purple as high as one reaches and grey above.
import { gallery, early, close } from './clones/l2.js'; import { tidy } from './clones/hall.js'; import { dressing, DIM } from './clones/halls.js';

export function facts(f) { tidy(f, { ceiling: { kind: 'concrete', color: '#40392f', size: [0, 0] }, floor: { kind: 'terrazzo', color: '#77777a', size: [60, 60], joint: '#4a4b4d', gloss: .8 } }); for (const h of f.halls) h.wall = [{ from: 0, to: 3, kind: 'stone', color: '#b5ab9a', size: [60, 40], joint: '#4d473d', gloss: .5 }]; for (const h of f.halls) h.light = { ...DIM, amb: [.08, .078, .072] }; }
const raw = { kind: 'concrete', color: '#4a4238', size: [0, 0] };
export const dress = dressing({ '*': { beams: { f: raw, every: 3.1, h: .42, w: .5 }, columns: { f: { kind: 'concrete', color: '#8b8272', size: [0, 0] }, r: .34, at: [[.3, .3], [.7, .62]] } } });

export async function stage(K, S, P, cut) {
  const { half } = P, { mat, lime, mirror } = early(S), purple = mat('concrete', '#43103f', { size: [500, 250] }), grey = mat('concrete', '#4a4842', { size: [500, 250] });
  const { st } = gallery(K, S, P, cut, { street: 'Marina', across: [[-1.34, 2.3, purple], [2.3, 4.12, grey]],
    wall: (s, a, L, st) => { for (const [p, q] of L) for (const [m, n, steel] of [[p, Math.min(q, 27)], [Math.max(p, 27), q, 1]]) if (n > m) st.skin(s, a, steel ? [[a.W + .05, 0], [a.W - .03, 2.32]] : [[a.W, 0], [a.W, 2.32]], m, n, steel ? mirror : lime); },
    info: a => ({ z: a.d * 4, l: 3.2, deep: .5, top: 2.75, color: '#d9d8d2' }), benches: a => { const c = a.d * 4; return [[-half + 1, c - 1.8], [c + 1.8, half - 1]].flatMap(([p, q]) => { const n = Math.ceil((q - p) / 9); return Array.from({ length: n }, (_, i) => [p + (q - p) * i / n + .01, p + (q - p) * (i + 1) / n - .01]); }); } });
  for (const a of st.sides) st.hose(a.R, a, a.d * -20, { y: 1.1 }); await close(st);
}
