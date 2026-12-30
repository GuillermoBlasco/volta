// Marina, L1, as it stands since 2003 (photographs of 2013 and 2018): two dark curved naves with one track each, and between them a wall of grey-green panels with four openings, in each a black box that says where the trains go.
import { nave, close, crown, solid, LETTERS } from './clones/l1.js'; import { tidy } from './clones/hall.js'; import { STEEL } from '../kit/surface.js'; import { hang, SANS } from '../kit/signs.js';

const GREEN = { kind: 'panel', color: '#93a49c', joint: '#5d6b66', size: [240, 62], gap: .4, gloss: .7 }, THICK = .72, GATES = [-20, -4, 12, 28], WIDE = 2.4, LOBBY = 8.5;

/** Line, direction and a big arrow, white on black: right 1, left -1 as one reads it. */
const signpost = (sheet, to, dir) => sheet.put('l1-post' + dir, 256, 512, (g, w, h) => { g.fillStyle = '#0e0f11'; g.fillRect(0, 0, w, h); g.fillStyle = '#d42a1a'; g.fillRect(44, 40, 168, 168); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 104px ${SANS}`; g.fillText('L1', 128, 130); g.font = `600 27px ${SANS}`; to.replace(' de ', '\nde ').split('\n').forEach((t, i) => g.fillText(t, 128, 250 + i * 32)); g.strokeStyle = '#fff'; g.lineWidth = 20; g.translate(128, 400); g.scale(dir, 1); g.beginPath(); g.moveTo(-62, 0); g.lineTo(54, 0); g.moveTo(12, -46); g.lineTo(58, 0); g.lineTo(12, 46); g.stroke(); });

export function facts(f) {
  tidy(f, { ceiling: { kind: 'paint', color: '#c9c5bc' }, floor: { kind: 'stone', color: '#8d8c87', joint: '#66655f', size: [60, 40], gloss: 1.1 } });
  for (const h of f.halls) { h.light = { amb: [.07, .068, .064], room: [[.16, .155, .145], [.22, .23, .22], [.05, .05, .05]] }; h.wall = [{ from: 0, to: 3, ...GREEN }]; }
}

export async function stage(K, S, P, cut) {
  const lobby = cut.find(c => c.end)?.end ?? -1, wallEnd = lobby * (P.half - LOBBY), [a0, a1] = [P.strips[0].x0, P.strips[0].x1];
  P.strips.splice(0, 1, { x0: a0, x1: -THICK, wall: 1, rims: [-1] }, { x0: THICK, x1: a1, wall: -1, rims: [1] });
  for (const side of [1, -1]) { for (const z of GATES) cut.push({ side, z0: z - WIDE, z1: z + WIDE }); cut.push({ side, z0: Math.min(wallEnd, lobby * P.half), z1: Math.max(wallEnd, lobby * P.half), lobby: true }); }
  const mat = (k, c, o) => S.finishes.add({ kind: k, color: c, ...o }), green = mat(GREEN.kind, GREEN.color, GREEN), soot = mat('concrete', '#211f1e', { size: [0, 0] }), floor = mat('stone', '#8f8d87', { joint: '#716f69', size: [240, 180], gap: .15, gloss: 1.15 }), ledge = mat('stone', '#d3cfc4', { joint: '#a9a59a', size: [240, 90], gap: .15, gloss: .55 }), strip = mat('tile', '#5f5d58', { joint: '#8d8a83', size: [40, 9], gap: .9, gloss: .4 }), black = mat('paint', '#121314', { gloss: .5 }), steel = S.finishes.add({ ...STEEL, size: [130, 120] }), tin = mat('paint', '#2d2e30', { gloss: .35 }), out = LETTERS.out(S.sheet, 'Marina', lobby < 0 ? -1 : 1);
  const { half } = P, { st, R } = nave(K, S, P, cut, {
    h: 4.7, at: 2.35, wire: 3.95, beams: 0, bed: 'ballast', bedColor: '#23201d', across: soot, black: soot, amb: [.03, .03, .03], mirror: [[.02, .02, .02], [.17, .18, .17], [.02, .02, .02]],
    lamps: () => [[-.42, 2.98, -1.9, .06, { color: '#3b3d3e' }], [.42, 3.05, -2.0, .06, { w: .13, color: '#6b6d6e' }]],
    roof: (s, st, sides, x0, x1) => { const y = st.vault = x => { const [p, q] = x < 0 ? [x0, -THICK] : [THICK, x1]; return crown(p, q, 2.6, st.H, 2.4)(x); };
      for (const [p, q] of [[x0, -THICK], [THICK, x1]]) st.skin(s, null, Array.from({ length: 21 }, (_, i) => { const x = (p + q) / 2 + (q - p) / 2 * Math.cos(Math.PI * i / 20); return [x, crown(p, q, 2.6, st.H, 2.4)(x)]; }), -half, half, soot);
      for (const a of st.sides) for (let z = -half + 1.6; z < half - 1; z += 2.7) { const [m, n] = [st.X(a, .75), st.X(a, 2.6)].sort((i, j) => i - j); s.box(m, 3.42, z, n, 3.5, z + 2.1, tin); s.box(m - .1, 3.36, z + 2.3, n + .1, 3.42, z + 2.36, black); if (Math.round(z) % 3 === 0) s.box(st.X(a, .95) - .2, 3.02, z + .3, st.X(a, .95) + .2, 3.34, z + .7, black); } },
    deck: { field: floor, edge: mat('stone', '#c4bfb2', { joint: '#8d897d', size: [120, 74], gap: .2, gloss: .8 }), w: .74, lines: [[.26, .035], [.37, .035], [.7, .025]], guide: [1.5, 1.92], strip },
    wall: (s, a, L, st) => { for (const [p, q] of L) st.skin(s, a, [[a.W, 0], [a.W, 2.36]], p, q, green); for (const z of [-34, -12, 4, 20, 36]) for (const [p, q] of st.left(a, z - 2.6, z + 2.6, a.mod)) { st.box(s, a, a.W - .46, a.W, .4, .47, p, q, ledge); for (const v of [p + .5, q - .5]) st.box(s, a, a.W - .38, a.W, .28, .4, v - .03, v + .03, tin); } },
    band: { h: .36, strip: .2, lean: .08, out: .14 }, ends: green, hoses: a => [a.d > 0 ? -8 : 8], bins: a => [a.d > 0 ? 7.4 : -15.6], signs: () => [[-28, out, out], [20, out, out]], screens: () => [-12, 34], signAt: 1.4 });
  st.cut = cut.filter(c => !c.lobby); for (const a of st.sides) st.ports(R, a, THICK, green, { h: 2.36, floor, soffit: black }); st.cut = cut;
  {
    const [z0, z1] = [wallEnd, lobby * half].sort((p, q) => p - q), F = S.floors, face = wallEnd + lobby * .06; F.in(st.zone); F.lay(st.way, -THICK - .02, z1, THICK + .02, z0, st.y, st.y, { top: 3, sound: 'stone' }); F.fence(st.way, [-THICK, wallEnd], [THICK, wallEnd], st.y - .2, st.y + 3);
    R.solid(s => { s.floor(-THICK, z0, THICK, z1, 0, floor); s.ceil(-THICK, z0, THICK, z1, 2.95, tin); s.box(-THICK - .04, 0, Math.min(wallEnd, face), THICK + .04, .95, Math.max(wallEnd, face), steel); s.box(-THICK - .04, .95, Math.min(wallEnd, face), THICK + .04, 2.95, Math.max(wallEnd, face), black); });
    const go = [-1, 1].map(d => signpost(S.sheet, st.sides.find(a => a.rim * d > 0).to, d * lobby)); R.pic(s => { for (const [i, d] of [-1, 1].entries()) hang(s, go[i], d * .36, 1.05, face + lobby * .004, .64, 1.28, lobby > 0 ? 0 : Math.PI, .35); });
  }
  for (const a of st.sides) { for (const z of [-34, -12, 4, 20, 36]) for (const [p, q] of st.left(a, z - 2.6, z + 2.6)) st.sits(a, p, q, a.W - .24, .47, .9); for (const [z, i] of [[-30, 5], [-8, 1], [14, 3], [31, 0]]) st.poster(R, { ...a, d: -a.d, rim: st.X(a, -2 * st.rim - .75), W: 0 }, z + a.d * 3, i, { w: 3.1, h: 2.2, y: -.1, u: 0, glow: .34, deep: .05 }); }
  const to = st.sides.map(a => LETTERS.line(S.sheet, st.line, a.to, a.stops, st.name)), w = .62, d = .6;
  R.solid(s => { for (const z of GATES) { s.box(-d, 0, z - w, d, 2.36, z + w, black, 'yY'); s.box(-d - .01, .05, z - w - .01, d + .01, .95, z + w + .01, steel, 'yY'); } });
  R.pic(s => { for (const z of GATES) for (const e of [-1, 1]) { const Z = z + e * (w + .012); for (const [i, x] of [[0, -.3], [1, .3]]) { const r = to[i], q = [[x - .27, 1.02, Z], [x + .27, 1.02, Z], [x + .27, 2.2, Z], [x - .27, 2.2, Z]], uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), 0, { k: .3, uv }); } } });
  for (const z of GATES) solid(st, -d, z - w, d, z + w, 2.4); await close(st);
}
