// Sant Andreu, L1, as it stands since 2010 (photographs of January 2011 and April 2019): a high pale vault left empty, with patches of coloured light, and under it a black ship of polished steel, 80 m long, that floats on three leaning blocks over the middle platform.
import { nave, close, vault, crown, inward, solid, vendor, LETTERS } from './clones/l1.js'; import { signs } from '../kit/signs.js'; import { tidy } from './clones/hall.js'; import { dressing } from './clones/halls.js';

const FLOOR = { kind: 'granite', color: '#737472', joint: '#4a4b49', size: [60, 40], gap: .2, gloss: 1.2 }, SHIP = 39.5, LEGS = [-25, 0, 25], LONG = 3, BENCHES = [-34, -12.5, 12.5, 34], LEDGES = [[-43, -8], [9, 43]];
/** The coloured lamps on the vault: [z, x, colour]. */
const SPOTS = [-38, -29, -20, -11, -2, 7, 16, 25, 34].flatMap((z, i) => [[z, i % 2 ? 1.6 : -1.9, i % 3], [z + 2.6, i % 2 ? -3.2 : 3.4, (i + 1) % 3]]);

const TINTS = [[.55, 1.1, 3.4], [1.5, .75, 3], [3, .7, .6]];
export const sheet = 4096;

export function facts(f) { tidy(f, { ceiling: { kind: 'paint', color: '#1a1a1b' }, floor: FLOOR }); for (const h of f.halls) h.light = { amb: [.06, .06, .06], room: [[.04, .04, .04], [.24, .24, .24], [.04, .04, .04]] }; }
export const dress = dressing({ '*': {} });

export async function stage(K, S, P, cut) {
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), white = mat('concrete', '#c9c6be', { size: [0, 0] }), rib = mat('concrete', '#a9a69e', { size: [0, 0] }), grey = mat('panel', '#8d8f8b', { joint: '#6b6d6a', size: [240, 240], gap: .4, gloss: .55 }), hull = mat('metal', '#26282b', { gloss: .95 }), dark = mat('paint', '#0f1011', { gloss: .55 }), stone = mat('stone', '#bdbeb9', { joint: '#a0a19d', size: [310, 100], gap: .1, gloss: .5 }), block = mat('panel', '#3b3d3f', { joint: '#1d1e1f', size: [150, 160], gap: .4, gloss: .5 }), foot = mat('glow', '#5b86ff', { glow: 2.2 }), lines = mat('tile', '#7d7d79', { joint: '#2b2b2a', size: [40, 8], gap: 1.1, gloss: .7 }), orfila = LETTERS.out(S.sheet, "Pl. d'Orfila", -1), torras = LETTERS.out(S.sheet, 'Joan Torras', 1);
  const { st, R } = nave(K, S, P, cut, {
    h: 6.7, at: 2.4, wire: 4.9, beams: 0, bed: 'ballast', bedColor: '#2a2724', amb: [.038, .038, .037], mirror: [[.2, .2, .19], [.18, .18, .175], [.02, .02, .02]],
    lamps: a => a.wall ? [[-.42, 3.0, -2.1, .07, { color: '#4a4c4e' }]] : [[1.02, 3.24, -2.4, .06, { w: .06, color: '#1b1c1d', z: [-SHIP + 8.2, SHIP - 8.2] }], [.7, 4.3, .7, .3, { bare: true }]],
    roof: (s, st, sides, x0, x1) => {
      const y = st.vault = crown(x0, x1, 2.9, st.H, 2.15), n = 28, line = (down = 0) => Array.from({ length: n + 1 }, (_, i) => { const x = (x0 + x1) / 2 + ((x1 - x0) / 2 - down) * Math.cos(Math.PI * i / n); return [x, y(x) - down]; });
      for (let z = -st.half, i = 0; z < st.half - .01; z += 4.75, i++) { st.skin(s, null, line(), z, Math.min(st.half, z + 4.75), white); st.skin(s, null, line(.05), z - .06, z + .06, rib); }
      for (const [z, x, c] of SPOTS) glimmer(s, y, x, z, TINTS[c], white);
      ship(s, st, { hull, dark, block, foot });
    },
    deck: { field: mat(FLOOR.kind, FLOOR.color, FLOOR), edge: mat('stone', '#b4b2a9', { joint: '#86847b', size: [60, 72], gap: .2, gloss: .8 }), w: .66, lines: [[.22, .03], [.32, .03], [.44, .03], [.64, .025]], guide: [1.25, 1.66], strip: lines },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.4]], p, q, grey); for (const [z0, z1] of LEDGES) for (const [p, q] of st.left(a, z0, z1, a.mod)) { st.skin(s, a, [[a.W - .16, 0], [a.W - .2, .16], [a.W - .5, .36], [a.W - .5, .46], [a.W, .46]], p, q, stone); } },
    band: { h: .36, strip: .2, lean: .12, out: .14 }, ends: grey, info: a => ({ z: a.d * 4, l: 3.6, deep: .3, top: 2.62, color: '#d4d5d1' }), posters: a => a.wall ? [[-22.6, 2], [-20.9, 5], [20.6, 0], [22.3, 3]].map(([z, i]) => [z, i, { w: 1.2, h: 1.75, y: .4, glow: .8 }]) : [], hoses: a => a.wall ? [-36, 26] : [], bins: a => a.wall ? [-10.5, 34.5] : [], signs: a => a.wall ? [[-32, orfila, torras], [32, orfila, torras]] : [], screens: a => a.wall ? [-6, 18] : [], signAt: 1.4 });
  for (const a of st.sides) { if (a.wall) { for (const [z0, z1] of LEDGES) for (const [p, q] of st.left(a, z0, z1, a.mod)) st.sits(a, p, q, a.W - .26, .46, 1.1); continue; }
    st.band(R, inward(a), { at: [-.9, 2.86], h: .34, strip: .2, thick: .05, lean: -.12, z0: -SHIP + 7, z1: SHIP - 7 }); for (const z of BENCHES) st.sits(a, z - 1.1, z + 1.1, a.W - .22, .46, .8); }
  R.solid(s => { for (const z of BENCHES) folded(s, z, stone); for (const e of [-1, 1]) { const z = e * (SHIP - 3.4); s.box(-1.5, 2.6, Math.min(z, z + e * .1), 1.5, 2.94, Math.max(z, z + e * .1), dark); } });
  for (const e of [-1, 1]) for (const x of [-.74, .74]) { const a = st.sides.find(a => !a.wall && a.rim * x > 0), to = signs.way(S.sheet, st.line, a.to, S.facts.name); st.sign(R, x, 2.63, e * (SHIP - 3.25), e > 0 ? to : null, e < 0 ? to : null, 1.4, .24); }
  for (const z of BENCHES) solid(st, -.4, z - 1.5, .4, z + 1.5, .46); for (const z of LEGS) solid(st, -.55, z - LONG, .55, z + LONG, 3); vendor(R, st, 0, LEGS[0] - LONG - .45, -1); vendor(R, st, 0, LEGS[2] + LONG + .45); await close(st, { inset: .02 });
}

/** A patch of coloured light on the vault y(x): full colour in its middle, none at its rim. */
function glimmer(s, y, x, z, tint, f) {
  const n = 18, put = (X, Z) => { const slope = (y(X + .05) - y(X - .05)) / .1, l = Math.hypot(1, slope); return s.point([X, y(X) - .06, Z], [slope / l, -1 / l, 0], Z, X, f, 1); }; let middle; s.dye(tint, () => { middle = put(x, z); });
  const rim = Array.from({ length: n }, (_, i) => { const g = Math.PI * 2 * i / n; return put(x + 1.1 * Math.cos(g), z + 1.9 * Math.sin(g)); }); rim.forEach((p, i) => s.i.push(middle, p, rim[(i + 1) % n]));
}
/** The hull: a flat belly at both ends, open between them so that the lamps and the red band show, sides that lean out, a pointed bow and stern, three blocks whose ends lean out, with a line of blue light at the foot. */
function ship(s, st, { hull, dark, block, foot }) {
  const keel = 1.95, deck = 2.9, low = 2.78, top = 3.86, open = SHIP - 8, side = (e, z0, z1, k0 = 1, k1 = 1) => { const q = [[e * keel * k0, low, z0], [e * keel * k1, low, z1], [e * deck * k1, top, z1], [e * deck * k0, top, z0]]; s.quad(...(e > 0 ? [q[1], q[0], q[3], q[2]] : q), hull); };
  for (const e of [-1, 1]) for (let z = -SHIP + 5; z < SHIP - 5 - .01; z += 4.9166) side(e, z, z + 4.9166);
  for (const e of [-1, 1]) { const a = e * (SHIP - 5), b = e * SHIP; for (const d of [-1, 1]) e > 0 ? side(d, a, b, 1, .34) : side(d, b, a, .34, 1); const n = [[-keel * .34, low, b], [keel * .34, low, b], [deck * .34, top, b], [-deck * .34, top, b]]; s.quad(...(e > 0 ? n : [n[1], n[0], n[3], n[2]]), hull);
    const belly = [[-keel, low, a], [keel, low, a], [keel * .34, low, b], [-keel * .34, low, b]]; s.quad(...(e > 0 ? belly : [belly[1], belly[0], belly[3], belly[2]]), hull); s.ceil(-keel, Math.min(a, e * open), keel, Math.max(a, e * open), low, hull); const lip = [[-keel, low, e * open], [keel, low, e * open], [keel, 3.42, e * open], [-keel, 3.42, e * open]]; s.quad(...(e < 0 ? lip : [lip[1], lip[0], lip[3], lip[2]]), dark); }
  s.ceil(-keel, -open, keel, open, 3.42, hull); for (const e of [-1, 1]) s.box(Math.min(e * keel, e * (keel - .07)), low, -open, Math.max(e * keel, e * (keel - .07)), 3.42, open, dark, 'Y');
  for (const z of LEGS) for (const e of [-1, 1]) { const w = .55, lean = .7, h = 3.42, side = [[e * w, .07, z - LONG], [e * w, .07, z + LONG], [e * w, h, z + LONG + lean], [e * w, h, z - LONG - lean]], end = [[-w, .07, z + e * LONG], [w, .07, z + e * LONG], [w, h, z + e * (LONG + lean)], [-w, h, z + e * (LONG + lean)]]; s.quad(...(e > 0 ? [side[1], side[0], side[3], side[2]] : side), block); s.quad(...(e > 0 ? end : [end[1], end[0], end[3], end[2]]), dark); s.box(e > 0 ? w - .05 : -w, .01, z - LONG, e > 0 ? w : -w + .05, .07, z + LONG, foot, 'yY'); }
}
/** A bench of pale stone, folded: its ends lean out to the seat. */
function folded(s, z, f) { const w = .4, h = .46, l = 1.5, k = 1.1, b = .26; s.floor(-w, z - l, w, z + l, h, f); for (const e of [-1, 1]) { const q = [[e * b, 0, z - k], [e * b, 0, z + k], [e * w, h, z + l], [e * w, h, z - l]]; s.quad(...(e > 0 ? [q[1], q[0], q[3], q[2]] : q), f); const r = [[-b, 0, z + e * k], [b, 0, z + e * k], [w, h, z + e * l], [-w, h, z + e * l]]; s.quad(...(e > 0 ? r : [r[1], r[0], r[3], r[2]]), f); } }
