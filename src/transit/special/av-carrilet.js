// Av. Carrilet, L1 (platforms of October 2023, halls of 2005): cream terrazzo with dark lines to follow, small white bricks between narrow brown piers, and upright cases of light before the piers. The west hall begins at the seam in the floor of the hall of FGC, gates first.
import { tiled, close, halls as beyond, LETTERS } from './clones/l1.js'; import { finish, tidy, passage, backing, Way } from './clones/hall.js'; import { Line, hang } from './clones/l8.js'; import { signs } from '../kit/signs.js'; import { T } from '../timetable.js'; import { handOver } from './clones/x.js'; import { neighbour, seat } from './clones/interchange.js'; import { FGC8, seam, threshold, outlook } from './lhospitalet-av-carrilet.js';

const BRICK = { kind: 'tile', color: '#e2ded5', joint: '#aaa59a', size: [15, 7.5], gap: .35, gloss: .7, bond: true }, FLOOR = { kind: 'terrazzo', color: '#b6a382', joint: '#8c7b5f', size: [40, 40], gap: .15, gloss: 1.2 };
/** Large white tiles, as finish() takes them. */
export const BIG = ['tile', '#dedad0', { joint: '#a9a498', size: [40, 40], gap: .3, gloss: .6 }];
/** What its platforms are measured by, for the station that builds its west hall too. */
export const L1 = ['av-carrilet', { line: 'L1', layout: 'side', shape: 'box', platform: [4, 4], length: 96 }];
/** The west hall, along the platforms: far wall, foot of the well, where the floor covers it, its head, middle of the gates; how high it is, how wide the well, and how deep the way under the tracks lies below the platforms. */
const FAR = 80, FOOT = 85.1, LID = 88.8, HEAD = 95.2, GATES = 98.65, HIGH = 3, WELL = 2.42, UNDER = 3.12, LANES = 4, RAMP = { x: 5.9, half: 1.4 }, WEST = { x: -5.64, half: 1.2, turn: 83, up: 80.4 };

export const sheet = 4096; // height of the drawn sheet: what the lettering of both halls needs
export function facts(f) {
  Object.assign(f.parts[0], { high: 4.4 }); tidy(f, { ceiling: { kind: 'paint', color: '#1a1918' }, floor: FLOOR });
  for (const h of f.halls) Object.assign(h, { open: true, light: { amb: [.055, .053, .049], room: [[.02, .02, .02], [.23, .22, .2], [.05, .045, .04]] }, wall: [{ from: 0, to: 3, ...BRICK }] });
}

/** The west hall and the ramp from it to the platform of track 1. P: the platforms, line: the seam (lhospitalet-av-carrilet.js), zones: { hall, ramp, well }. */
export async function vestibule(K, S, P, line, zones) {
  const rise = line.y - P.y, [[W, za], [E, zb]] = line.ends.map(p => seat(P.way, 100, p)), X = E - WELL, D = rise + UNDER, st = new Line(K, S, P, [], { tile: '#c3bf7a' }).raised(rise), F = S.floors, L = T.lines.find(l => l.id === 'L1'), m = o => finish(S, o.kind, o.color, o);
  const brown = st.mat('terrazzo', '#a58a63', { size: [40, 40], joint: '#7d6849', gap: .2, gloss: .9 }), black = st.mat('paint', '#171615', { gloss: .2 }), brick = m(BRICK), mosaic = st.mat('tile', '#e3e0d8', { joint: '#8d897f', size: [5, 5], gap: .5, gloss: .7 }), big = st.mat(...BIG), foot = st.mat('stone', '#6d5a50', { joint: '#4c3e37', size: [120, 16], gloss: .4 }), red = st.mat('paint', '#b3141f', { gloss: .5 }), grey = st.mat('paint', '#cfccc2', { gloss: .35 }), dark = st.f('dark'), [r0, r1] = [RAMP.x - RAMP.half, RAMP.x + RAMP.half], rows = [W + 1.2, E - 1.45];
  const R = st.room({ zone: zones.hall, x0: W, x1: E, z0: FAR, z1: za, h: HIGH, amb: [.06, .058, .053], room: [[.02, .02, .02], [.26, .25, .22], [.07, .055, .04]], tubes: rows.map(x => [x, HIGH - .22, FAR + .3, zb - .3, 1.5, .08]) });
  R.solid(s => { s.quad([W, 0, za], [E, 0, zb], [E, 0, HEAD], [W, 0, HEAD], brown); s.floor(W, LID, X, HEAD, 0, brown); s.floor(W, FAR, E, LID, 0, brown); s.quad([W, HIGH, HEAD], [E, HIGH, HEAD], [E, HIGH, zb], [W, HIGH, za], black); s.ceil(W, FAR, E, HEAD, HIGH, black); s.wall([E, zb], [W, za], 2.6, HIGH, black);
    st.side(s, W, 1, GATES + .3, za, 0, 2.6, st.tiles); st.side(s, W, 1, GATES + .3, za, 2.6, HIGH, black); st.side(s, W, 1, FAR, GATES + .3, .16, 2.7, brick); st.side(s, W, 1, FAR, GATES + .3, 0, .16, foot); st.side(s, W, 1, FAR, GATES + .3, 2.7, HIGH, black);
    st.side(s, E, -1, HEAD + .1, zb, 0, 2.8, big); s.box(E - .1, 0, HEAD - .7, E, 2.8, HEAD + .1, mosaic, 'yX'); st.side(s, E, -1, LID, HEAD - .7, 0, 2.8, mosaic); st.side(s, E, -1, FAR, LID, 0, 2.8, mosaic); st.side(s, E, -1, FAR, zb, 2.8, HIGH, black);
    st.across(s, FAR, 1, W, r0, 0, 2.7, mosaic); st.across(s, FAR, 1, r1, E, 0, 2.7, mosaic); st.across(s, FAR, 1, r0, r1, 2.4, 2.7, mosaic); st.across(s, FAR, 1, W, E, 2.7, HIGH, black);
    for (const x of rows) st.tray(s, x, HIGH - .22, FAR + .3, zb - .3, { w: .1, color: '#3a3834', hang: () => HIGH }); s.floor(E - 1.7, GATES - 2.0, E - .4, GATES - 1.4, .003, red);
    for (const [z, y] of [[GATES - 2.6, 2.2], [FAR + 3, 2.2]]) { s.box(E - .36, y, z - .45, E - .04, y + .66, z + .45, grey); s.rod([E - .372, y + .33, z - .1], [E - .36, y + .33, z - .1], .26, black, 20, .26, true); s.box(E - .4, y - .08, z - .4, E, y, z - .34, dark); s.box(E - .4, y - .08, z + .34, E, y, z + .4, dark); }
    s.box(E - .24, 1.3, GATES - 1.75, E, 2.1, GATES - 1.3, red); s.box(E - .245, 1.36, GATES - 1.69, E - .24, 1.94, GATES - 1.36, black); s.box(E - .1, .2, GATES + .2, E, 1.35, GATES + .75, red); for (const y of [.35, .85]) s.box(E - .104, y, GATES + .3, E - .1, y + .36, GATES + .65, grey); });
  const board = S.sheet.put('l1gates', 640, 130, (g, w, h) => { g.fillStyle = '#0c0d0b'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fe04a'; g.font = '600 40px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LÍNIA 1', w / 2, 38, w - 30); g.fillText('HOSP. DE BELLVITGE - FONDO', w / 2, 92, w - 30); }), below = plate(S, L, 'Hospital de Bellvitge', Math.PI / 2), ahead = plate(S, L, 'Fondo', -Math.PI / 2);
  st.sign(R, W + 2.5, 2.25, GATES - 1.6, board, null, 1.75, .36, () => HIGH);
  R.pic(s => { hang(s, below, E - .012, 1.25, HEAD - 2.4, 1.9, .58, -Math.PI / 2, .25); hang(s, ahead, (r0 + r1) / 2, 2.43, FAR + .012, 1.2, .26, 0, .3); hang(s, signs.art(S.sheet, 2), W + .012, .7, GATES + 1.25, 1.1, 1.62, Math.PI / 2, .6); for (const [z, i] of [[93, 1], [88.4, 4]]) hang(s, signs.art(S.sheet, i), W + .06, .55, z, 1.15, 1.7, Math.PI / 2, .7); hang(s, signs.line(S.sheet, L, T.tracks[P.V.A.i].stops.map(q => q.stop.name), 'Av. Carrilet'), E - .012, 1.3, 84.2, 2.6, .25, -Math.PI / 2, .3); });
  R.solid(s => { for (const z of [93, 88.4]) s.box(W, .45, z - .65, W + .05, 2.35, z + .65, dark, 'x'); });
  await st.gates(R, W + .18 + LANES * .92, GATES, Math.PI, LANES, { lo: E - W - .18 - LANES * .92, zone: zones.hall, line: 'L1' });
  st.parapet(R, [[X - .06, HEAD - .1], [X - .06, LID + .02], [E, LID + .02]], 0, { kind: 'bars', zone: zones.hall });
  const Q = st.room({ zone: zones.well, x0: X, x1: E, z0: FOOT, z1: HEAD, h: HIGH, floor: -D, amb: [.1, .097, .09], room: [[.03, .03, .03], [.24, .23, .2], [.05, .045, .04]] }); Q.light.tubes = [[E - 1.45, st.y + HIGH - .2, HEAD, E - 1.45, st.y + HIGH - .2, LID, 2.2, .08], [(X + E) / 2, st.y - .5, LID, (X + E) / 2, st.y + 2.3 - D, FOOT, 1.1, .08]];
  const steps = st.flight(Q, { x: [X, E], foot: FOOT, head: HEAD, y0: -D, y1: 0, rest: 1.4, zone: zones.well });
  Q.solid(s => { st.side(s, X, 1, LID, HEAD, -D, 0, mosaic); st.side(s, E, -1, LID, HEAD, -D, 0, mosaic); st.side(s, X, 1, FOOT, LID, -D, -.35, mosaic); st.side(s, E, -1, FOOT, LID, -D, -.35, mosaic); st.across(s, LID, 1, X, E, -.35, 0, mosaic); s.quad([X, 2.4 - D, FOOT], [E, 2.4 - D, FOOT], [E, -.35, LID], [X, -.35, LID], black); for (const x of [X + .09, E - .09]) st.hand(s, [[x, .95, HEAD + .2], [x, .95, HEAD], [x, steps.y(steps.m) + .95, steps.at(steps.m) + 1.4], [x, steps.y(steps.m) + .95, steps.at(steps.m)], [x, .95 - D, FOOT]]); });
  F.in(zones.well); F.lay(P.way, X, HEAD + .5, E, HEAD - .05, line.y, line.y, { top: 2.6 }); for (const x of [X, E]) F.fence(P.way, [x, HEAD], [x, FOOT], st.y - D - .2, st.y + 2);
  F.in(zones.hall); st.tread([[W, HEAD, E, zb], [W, LID, X - .06, HEAD], [W, FAR, E, LID]], 0, zones.hall, 2.6); st.shut([[W, za], [W, FAR], [r0, FAR]], 0, zones.hall); st.shut([[r1, FAR], [E, FAR], [E, zb]], 0, zones.hall); await st.done();
  await ramp(K, S, P, rise, zones.ramp, { brown, black, brick, foot, dark });
}

/** The plate of 2005 that says where a way leads: red above, grey below, an arrow turned by a. */
const plate = (S, L, to, a) => S.sheet.put('l1plate' + to, 620, 190, (g, w, h) => { g.fillStyle = '#c4202b'; g.fillRect(0, 0, w, 70); g.fillStyle = '#8d9194'; g.fillRect(0, 70, w, h - 70); g.fillStyle = '#fff'; g.font = '600 40px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(`Línia 1  ${to}`, 22, 37, w - 110); g.save(); g.translate(w - 44, 36); g.rotate(a); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(-22, 0); g.lineTo(20, 0); g.moveTo(4, -15); g.lineTo(20, 0); g.lineTo(4, 15); g.stroke(); g.restore(); g.strokeStyle = L.color; g.lineWidth = 9; g.beginPath(); g.moveTo(40, 140); g.bezierCurveTo(200, 90, 380, 180, w - 40, 112); g.stroke(); });

/** From the hall down to the platform of track 1, as wide as that platform allows: level for a metre and a half at both ends, a gentle slope between. */
async function ramp(K, S, P, rise, zone, { brown, black, brick, foot, dark }) {
  const { x, half } = RAMP, F = S.floors, st = new Line(K, S, P, [], {}), z = [P.half, P.half + 1.5, FAR - 1.5, FAR], h = [0, 0, rise, rise], y = q => rise * Math.max(0, Math.min(1, (q - z[1]) / (z[2] - z[1]))), [a, b] = [x - half, x + half], high = 2.4, R = st.room({ zone, x0: a, x1: b, z0: z[0], z1: z[3], h: rise + high, amb: [.06, .058, .053], room: [[.02, .02, .02], [.25, .24, .21], [.06, .05, .04]] });
  R.light.tubes = [[x, st.y + high - .12, z[0], x, st.y + rise + high - .12, z[3], 1.35, .08]];
  R.solid(s => { for (let i = 1; i < 4; i++) { const [p, q, u, v] = [z[i - 1], z[i], h[i - 1], h[i]], band = (lo, hi, f) => { s.quad([a, v + lo, q], [a, u + lo, p], [a, u + hi, p], [a, v + hi, q], f, { uv: [[-q, lo], [-p, lo], [-p, hi], [-q, hi]] }); s.quad([b, u + lo, p], [b, v + lo, q], [b, v + hi, q], [b, u + hi, p], f, { uv: [[p, lo], [q, lo], [q, hi], [p, hi]] }); }; s.quad([a, v, q], [b, v, q], [b, u, p], [a, u, p], brown); s.quad([a, u + high, p], [b, u + high, p], [b, v + high, q], [a, v + high, q], black); band(0, .16, foot); band(.16, 2.2, brick); band(2.2, high, black); }
    for (let q = z[0] + .6; q + 1.5 < z[3]; q += 1.62) { const m = st.mat('glow', '#fffdf6', { glow: 6.5 }), [u, v] = [y(q), y(q + 1.5)]; s.quad([x - .1, u + high - .1, q], [x + .1, u + high - .1, q], [x + .1, v + high - .1, q + 1.5], [x - .1, v + high - .1, q + 1.5], dark); s.quad([x - .035, u + high - .115, q], [x + .035, u + high - .115, q], [x + .035, v + high - .115, q + 1.5], [x - .035, v + high - .115, q + 1.5], m); }
    for (let q = z[0] + 5; q < z[3] - 2; q += 6.4) s.box(b - .07, y(q) + .42, q - .65, b, y(q) + 2.02, q + .65, dark, 'X'); });
  R.pic(s => { let i = 0; for (let q = z[0] + 5; q < z[3] - 2; q += 6.4) hang(s, signs.art(S.sheet, i++ % 6), b - .075, y(q) + .47, q, 1.15, 1.5, -Math.PI / 2, .7); });
  F.in(zone); for (let i = 1; i < 4; i++) F.lay(P.way, a, z[i] + (i === 3 ? 0 : .02), b, z[i - 1] - (i === 1 ? .1 : .02), P.y + h[i], P.y + h[i - 1], { top: 2.3 }); for (const e of [a, b]) F.fence(P.way, [e, z[0]], [e, z[3]], P.y - .2, P.y + rise + 3); await st.done();
}

/** The west hall behind the seam, the ramp to track 1, the way under the tracks to track 2, and the hall of FGC as one sees it from here; at the other end the kit's own hall. */
export async function halls(K, S, below) {
  const P = S.parts[0], F = S.floors, fgc = await neighbour(S, ...FGC8), line = seam(fgc), other = handOver(S, below, { next: FGC8[0], zone: 'h1', gone: p => line.beyond(p) < -.25 }), [hall, slope, well] = ['h1', 'h1s0', 'h1s1'];
  await beyond(K, S, below, S.facts.halls.filter(h => h.id === 'est')); await vestibule(K, S, P, line, { hall, ramp: slope, well });
  threshold(K, S, fgc, hall, -1.6, () => !below.need || !!other()); await outlook(K, S, fgc, 'hv'); for (const [a, b] of [[P.zone, slope], [slope, hall], [hall, well], [well, P.zone], [hall, 'hw'], ['hw', 'hv']]) F.link(a, b);
  const { x, half, turn, up } = WEST, E = seat(P.way, 100, line.ends[1])[0], c = E - WELL / 2, at = (x, z) => P.way.out(x, z), way = Way.round([at(c, FOOT), at(c, turn), at(x, turn), at(x, P.half)], 2), last = way.s1 - (up - P.half), run = UNDER / .55, look = { roof: finish(S, 'paint', '#171615', { gloss: .2 }), floor: finish(S, FLOOR.kind, FLOOR.color, FLOOR), wall: [[0, .16, finish(S, 'stone', '#6d5a50', { joint: '#4c3e37', size: [120, 16], gloss: .4 })], [.16, 9, finish(S, BRICK.kind, BRICK.color, BRICK)]] };
  passage(S, way, { ...look, y: P.y - UNDER, segs: [[last, 0], [run, UNDER]], w: half, zone: well, h: 2.4, esc: true });
  P.holes.push({ end: 1, x0: RAMP.x - RAMP.half, x1: RAMP.x + RAMP.half }, { end: 1, x0: x - half, x1: x + half }); const out = x => new Way([at(x, P.half), at(x, FAR - 6)]); backing(S, P, out(RAMP.x), RAMP.half + .03, P.y, [[1.5, 0], [24, .8 * (line.y - P.y)]]); backing(S, P, out(x), -half - .03, P.y, [[24, 0]]); F.in(null);
  const W = L => L.map(([x, z, y]) => { const [px, pz] = at(x, z); return S.world(px, y, pz); }), low = P.y - UNDER, gate = seat(P.way, 100, line.ends[0])[0] + .18 + 1.5 * .92, under = []; for (let s = 0; s < way.s1; s += 1.5) { const [px, pz] = way.out(s > last - 1 && s < last + run + 1 ? .52 - half : 0, -s); /* on the steps, not into the rail of the moving stairs */ under.push(S.world(px, low + UNDER * Math.max(0, Math.min(1, (s - last) / run)), pz)); }
  const inn = W([[gate, GATES - 1.6, line.y]]), east = W([[RAMP.x, FAR + 1, line.y], [RAMP.x, FAR - 1.5, line.y], [RAMP.x, P.half + 1.5, P.y], [5.6, P.half - 2, P.y], [5.6, 20, P.y]]), west = [...W([[c, HEAD + 1, line.y], [c, HEAD, line.y], [c, FOOT + .3, low]]), ...under, ...W([[x, P.half - 2.5, P.y], [x, 20, P.y]])], [ox, oz] = line.out(-1.2);
  S.routes2 = [...S.routes2 || [], { kit: 1, zones: [hall, slope, P.zone], y0: line.y, pts: [...inn, ...east] }, { kit: 1, zones: [hall, well, P.zone], y0: line.y, pts: [...inn, ...west] }];
  S.beyond = [[1, east], [-1, west]].map(([side, L]) => ({ from: P.zone, side, to: FGC8[0], paid: false, pts: [...L.slice().reverse(), ...inn, ...W([[gate, GATES + 1.6, line.y]]), S.world(ox, line.y, oz)] })); S.tour = [...west.slice().reverse(), ...inn, ...east];
}

export async function stage(K, S, P, cut) {
  const mat = o => finish(S, o.kind, o.color, o), west = LETTERS.out(S.sheet, 'Av. Carrilet', 0), east = LETTERS.out(S.sheet, 'Prat de la Riba', 0);
  const { st } = tiled(K, S, P, cut, { tile: mat(BRICK), foot: mat({ kind: 'stone', color: '#6d5a50', joint: '#4c3e37', size: [120, 16], gloss: .4 }), pier: { f: mat({ kind: 'tile', color: '#5d4238', joint: '#3f2c25', size: [10, 5], gap: .3, gloss: .6, bond: true }), every: 6.9, w: .5, deep: .12 }, shelf: { f: mat({ kind: 'stone', color: '#c6b592', joint: '#9a8a69', size: [300, 90], gap: .15, gloss: .55 }), y: .46, deep: .44, thick: .08 }, ads: [2, 5, 8, 11], ends: mat(BRICK),
    deck: { field: mat(FLOOR), edge: mat({ kind: 'stone', color: '#cfc9ba', joint: '#9f9989', size: [60, 60], gap: .2, gloss: .5 }), w: .42, lines: [], guide: [1.95, 2.4], strip: mat({ kind: 'tile', color: '#a59272', joint: '#3a342b', size: [40, 9], gap: 1, gloss: .7 }) },
    band: { h: .38, strip: .2, lean: .08, out: .2 }, hoses: a => [a.d * -10.3], bins: () => [-17, 24], signs: () => [[-30, west, east], [30, west, east]], screens: () => [-13, 18], signAt: 2 });
  await close(st, { inset: .02 });
}
