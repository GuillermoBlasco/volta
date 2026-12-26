import { Level } from './level.mjs';
import { circle, hash, oblong } from './kit.mjs';
import { FONT, lobby, word } from './storeys.mjs';
import { COLUMNS, DEEP, GROUND, LIFTS, TIP, endAt } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  G = GROUND.studio,
  X = G.x0,
  FAR = 84;
const logo = (sub, fill = '#fff') =>
  `<text x='50%' y='58' text-anchor='middle' font-size='62' fill='${fill}' ${FONT}><tspan font-weight='300'>inner </tspan><tspan font-weight='700'>Flow</tspan></text><text x='50%' y='92' text-anchor='middle' font-size='22' font-weight='400' letter-spacing='3' fill='${fill}' ${FONT}>${sub}</text>`;
/** A round room from outside and inside, with a doorway. at: where the doorway is, radians (0 is +x, a quarter turn the city). */
function round(L, x, z, r, at, wide, out, inner, o = {}) {
  const g = wide / r / 2,
    line = (k, n = 48) => circle(x, z, r + k, n, at + g, at + PI * 2 - g),
    y1 = o.y1 ?? L.top;
  L.solid.band(line(0), L.y, y1, inner, o.in);
  L.solid.band(line(0.14).reverse(), L.y, y1, out, o.out);
  L.fences(line(0.07, 26), L.y, y1, true);
  const a = [line(0)[0], line(0.14)[0]],
    b = [line(0).at(-1), line(0.14).at(-1)];
  L.solid.wall(a[0], a[1], L.y, y1, 'wood', { color: OAK, lit: false });
  L.solid.wall(b[1], b[0], L.y, y1, 'wood', { color: OAK, lit: false });
  L.solid.wall(b[0], a[0], L.y + 2.25, y1, inner, { ...o.in, lit: false });
  L.solid.wall(a[1], b[1], L.y + 2.25, y1, out, { ...o.out, lit: false });
}
/** Rows of small lit openings in a wall of oak lattice, as round the Shala. */
function lattice(L, x, z, r, at, wide) {
  const n = Math.round((2 * PI * r) / 0.36),
    g = wide / r / 2 + 0.05;
  for (let i = 0; i < n; i++) {
    const a = at + g + ((2 * PI - 2 * g) * (i + 0.5)) / n;
    L.solid.at(x + Math.cos(a) * (r - 0.02), 0, z + Math.sin(a) * (r - 0.02), a - PI / 2, q => {
      for (let j = 0; j < 9; j++)
        q.box(-0.1, L.y + 0.5 + j * 0.24 + (i % 2) * 0.12, -0.012, 0.1, L.y + 0.545 + j * 0.24 + (i % 2) * 0.12, 0.004, 'glow', { color: '#ffb766', lit: false });
    });
  }
}

export function studio(L) {
  const S = L.solid,
    out = [
      [X, 0],
      [TIP, 0],
      [endAt(DEEP), DEEP],
      [X, DEEP],
    ],
    Y = G.gym,
    C = G.cycle,
    H = G.shala,
    Z = G.zendo,
    D = G.desk,
    stairs = G.stairs,
    hole = oblong(stairs.x0, stairs.z0, stairs.x1, stairs.z1);
  S.slab(out, 0, 'oakfloor', {
    color: '#8f6a48',
    holes: [hole, circle(H.x, H.z, H.r, 48), circle(Z.x, Z.z, Z.r, 40), oblong(Y.x0, 0.02, Y.x1, Y.z1), oblong(C.x0, 0.02, C.x1, C.z1)],
  });
  S.slab(oblong(Y.x0, 0.02, Y.x1, Y.z1), 0, 'carpet', { color: '#cdbb9c' });
  S.slab(circle(H.x, H.z, H.r, 48), 0, 'oakfloor', { color: '#a9753f' });
  S.slab(circle(Z.x, Z.z, Z.r, 40), 0, 'carpet', { color: '#c3ae90' });
  S.slab(oblong(C.x0, 0.02, C.x1, C.z1), 0, 'rubber');
  S.slab(out, L.top, 'ceiling', { up: false, color: '#d8d0c2' });
  for (const [a, b, c, d] of [
    [X, 0, stairs.x0, DEEP],
    [stairs.x0, 0, stairs.x1, stairs.z0],
    [stairs.x1, 0, FAR, DEEP],
    [stairs.x0, stairs.z1, stairs.x1, DEEP],
  ])
    L.tread(a, b, c, d, 0, 'wood', 3.5);
  L.facade([X, 0], [FAR, 0], { shut: i => i % 7 === 6, sill: 0.9 });
  L.facade([FAR, DEEP], [X, DEEP], { shut: i => i % 3 !== 1 });
  L.wall([FAR, 0], [FAR, DEEP], { finish: 'paint' });
  for (const c of COLUMNS)
    if (c.x > X && c.x < FAR && Math.hypot(c.x - Z.x, c.z - Z.z) > 1) {
      S.at(c.x, 0, c.z, 0, q =>
        q.lathe(
          [
            [c.r, 0],
            [c.r, L.top],
          ],
          'white',
          { sides: 24 }
        )
      );
      L.pillar(c.x, c.z, c.r);
    }

  L.screen([X, 10.9], [X, 16.3], { holes: [{ from: 1.9, to: 3.3, leaf: 1 }] });
  L.wall([X, 0], [X, 10.9], { finish: 'paint' });
  L.wall([X, 16.3], [X, DEEP], { finish: 'paint' });
  L.sign(logo('STUDIO', '#fff0cf'), X - 0.06, 2.75, 13.6, PI / 2, 1.9, 0.62, { glow: true, fine: 240 });
  S.box(D.x - 0.4, 0, D.z - 1.7, D.x + 0.4, 1.04, D.z + 1.7, 'marble', { color: '#f3efe6' });
  S.box(D.x - 0.43, 0.05, D.z - 1.2, D.x - 0.4, 0.98, D.z + 1.2, 'slats', { color: '#b98f62' });
  S.box(D.x - 0.46, 0.02, D.z - 1.7, D.x - 0.4, 0.06, D.z + 1.7, 'glow', { color: '#ffd9a0', lit: false });
  L.block(D.x, D.z, 0.42, 1.7, 0, 1.05);
  L.put('monitor', D.x + 0.1, D.z - 0.6, -PI / 2, { h: 1.04 });
  L.put('philo', D.x, D.z + 1.3, 1, { h: 1.04, scale: 0.6, free: true });
  L.marks.studio = [D.x + 0.95, D.z];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2,
      b = ((i + 1) / 28) * PI * 2;
    S.rod([D.x + Math.cos(a) * 0.55, 2.35, D.z + Math.sin(a) * 1.35], [D.x + Math.cos(b) * 0.55, 2.35, D.z + Math.sin(b) * 1.35], 0.028, 'glow', {
      color: '#ffe9c8',
      sides: 6,
    });
  }
  L.lamps.push({ kind: 'area', x: D.x, y: 2.3, z: D.z, w: 0.9, d: 2.4, power: 3, color: [1, 0.88, 0.7] });
  S.box(D.x + 2.1, 0, D.z - 1.9, D.x + 2.2, L.top, D.z + 1.9, 'white', { color: '#e9ece8' });
  L.fence([D.x + 2.15, D.z - 1.9], [D.x + 2.15, D.z + 1.9]);
  L.sign(logo('STUDIO', '#3c4a47'), D.x + 2.09, 2.05, D.z, PI / 2, 2.3, 0.8, { fine: 240 });
  S.box(X + 0.2, 0, 17.2, X + 0.9, 2.05, 18, 'gloss', { color: '#dfe5e6' });
  S.quad([X + 0.91, 0.2, 17.95], [X + 0.91, 0.2, 17.25], [X + 0.91, 1.9, 17.25], [X + 0.91, 1.9, 17.95], 'glow', { color: '#a9d2dc', lit: false });
  L.block(X + 0.55, 17.6, 0.36, 0.42, 0, 2);
  L.put('curvesofa', 41.6, 24.8, 0, { scale: 0.9 });
  L.block(41.6, 25, 1.5, 0.5, 0, 0.8);
  L.put('lowround', 41.6, 23.4);
  L.put('ficus', 39.2, 25.9);
  L.put('dracaena', 45.4, 25.8);
  L.put('ficus', 45.9, 18.3);
  L.put('towels', D.x + 0.1, D.z + 0.7, 0, { h: 1.04 });

  L.wall([Y.x0, Y.z1 - 0.1], [Y.x1, Y.z1 - 0.1], { finish: 'paint', back: 'slats', holes: [{ from: 5.4, to: 7.4, y1: 2.5, trim: 'wood', trimcolor: OAK }] });
  L.wall([Y.x1, Y.z1 - 0.1], [Y.x1, 0.1], { finish: 'slats', back: 'paint' });
  for (const x of [40.2, 43.4]) {
    S.box(x - 1.25, 0, 8.3, x + 1.25, 0.03, 11.6, 'wood', { color: '#cf9a58' });
    for (const s of [-1, 1]) S.box(x + s * 1.6 - 0.35, 0, 8.3, x + s * 1.6 + 0.35, 0.035, 11.6, 'rubber');
    L.put('rack', x, 10.7, 0);
    L.put('bench', x, 9.4, 0);
  }
  L.put('cable', 51.2, 11.3, 0);
  for (let i = 0; i < 3; i++) L.put('dumbbells', 41 + i * 2.5, 0.75, PI);
  for (let i = 0; i < 3; i++) L.put('bench', 41 + i * 2.5, 2.4, (i - 1) * 0.2);
  for (let i = 0; i < 5; i++) L.put('treadmill', 48.8 + i * 1.12, 1.5, 0);
  for (let i = 0; i < 6; i++) L.put('kettlebell', 53.9, 5.2 + i * 0.4, 0);
  for (let i = 0; i < 4; i++) L.put('gymball', 53.9, 8.2 + i * 0.45, 0);
  for (let i = 0; i < 4; i++) L.put('mat', 46.6 + i * 1.3, 6.3, 0);
  L.put('bench', 45.6, 4.3, PI / 2);
  L.put('spinbike', 47.2, 9.6, 0.3);
  L.put('spinbike', 48.4, 9.6, 0.3);
  L.marks.treadmill = [49.92, 1.55];
  L.marks.bench = [43.5, 2.4];
  S.quad([Y.x1 - 0.07, 0.25, 3], [Y.x1 - 0.07, 0.25, 11], [Y.x1 - 0.07, 2.4, 11], [Y.x1 - 0.07, 2.4, 3], 'gloss', { color: '#8d979a', lit: false });
  for (const z of [2.2, 5.4, 8.6]) L.rail([Y.x0 + 0.6, z], [Y.x1 - 0.6, z], 1.7, 1.15);

  round(L, H.x, H.z, H.r, PI * 0.62, 1.7, 'slats', 'slats', { in: { color: '#a9713c' }, out: { color: '#b98450' } });
  lattice(L, H.x, H.z, H.r, PI * 0.62, 1.7);
  S.slab(circle(H.x, H.z, H.r - 0.5, 48), L.top - 0.3, 'paint', { up: false, color: '#c5a57e' });
  S.band(circle(H.x, H.z, H.r - 0.5, 48).concat([[H.x + H.r - 0.5, H.z]]), L.top - 0.3, L.top, 'glow', { color: '#ffbe74', lit: false });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2;
    L.lamps.push({
      kind: 'area',
      x: H.x + Math.cos(a) * (H.r - 0.24),
      y: L.top - 0.18,
      z: H.z + Math.sin(a) * (H.r - 0.24),
      w: 0.3,
      d: 0.3,
      power: 1.5,
      color: [1, 0.68, 0.36],
    });
  }
  for (let i = 0; i < 9; i++) {
    const a = -PI * 0.9 + i * PI * 0.225;
    L.put('mat', H.x + Math.cos(a) * 4.4, H.z + Math.sin(a) * 4.4, a + PI / 2);
  }
  L.put('mat', H.x + 0.3, H.z + 1.6, PI * 0.62);
  L.marks.shala = [H.x, H.z];
  L.sign(word('The Shala', 56, '#fff0cf'), H.x + Math.cos(PI * 0.62) * (H.r + 0.2) + 1.35, 2.55, H.z + Math.sin(PI * 0.62) * (H.r + 0.2) - 0.1, 0, 1.5, 0.34, {
    glow: true,
  });

  L.wall([C.x0, C.z1], [C.x0, 0.1], { finish: 'spray', color: '#e8ecf2', back: 'paint', backcolor: '#e9e4da' });
  L.wall([C.x1, C.z1], [C.x0, C.z1], {
    finish: 'spray',
    color: '#e8ecf2',
    back: 'slats',
    backcolor: '#b98f62',
    holes: [{ from: 1.2, to: 2.4, trim: 'wood', trimcolor: OAK }],
  });
  L.wall([C.x1, 0.1], [C.x1, C.z1], { finish: 'spray', color: '#e8ecf2' });
  S.wall([C.x0 + 0.06, 0.12], [C.x1 - 0.06, 0.12], 0, L.top, 'spray', { color: '#e8ecf2' });
  S.disc(C.x1 - 1.6, 0.2, 4.6, 1.3, 0.2, 'black', { sides: 36 });
  L.pillar(C.x1 - 1.6, 4.6, 1.3, 0, 0.2);
  L.put('spinbike', C.x1 - 1.6, 4.6, -PI / 2, { h: 0.2 });
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) * (0.36 - r * 0.035),
        d = 3 + r * 1.55,
        x = C.x1 - 1.6 - Math.cos(a) * d,
        z = 4.6 + Math.sin(a) * d;
      if (z > 0.9 && z < C.z1 - 0.7 && x > C.x0 + 0.7) L.put('spinbike', x, z, PI / 2 - a);
    }
  for (let i = 0; i < 9; i++)
    for (const z of [0.5, C.z1 - 0.4]) {
      const x = C.x0 + 0.8 + i * 1.25;
      S.disc(x, L.top - 0.02, z, 0.06, 0.03, 'glow', { color: '#6f9bff' });
      L.lamps.push({ kind: 'spot', x, y: L.top - 0.08, z, r: 0.05, power: 2.1, color: [0.16, 0.34, 1] });
    }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) L.lamps.push({ kind: 'area', x: C.x0 + 2 + i * 2.6, y: L.top - 0.1, z: 3 + j * 3.4, w: 0.6, d: 0.6, power: 1.4, color: [0.12, 0.26, 1] });
  L.sign(word('Flow Cycle', 56, '#fff0cf'), C.x1 - 3.7, 2.55, C.z1 + 0.09, 0, 1.6, 0.34, { glow: true });
  L.marks.cycle = [C.x1 - 1.6 - 3, 4.6];

  round(L, Z.x, Z.z, Z.r, -PI / 2 - 0.3, 1.3, 'paint', 'fabric', { in: { color: '#b9a992' }, out: { color: '#d8cdb9' } });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2;
    if (Math.abs(((a + PI / 2 + 0.3 + PI) % (2 * PI)) - PI) > 0.25)
      S.rod(
        [Z.x + Math.cos(a) * (Z.r - 0.01), 0.1, Z.z + Math.sin(a) * (Z.r - 0.01)],
        [Z.x + Math.cos(a) * (Z.r - 0.01), 2.6, Z.z + Math.sin(a) * (Z.r - 0.01)],
        0.012,
        'fabric',
        { color: '#8f806b', sides: 5 }
      );
  }
  S.disc(Z.x - 0.3, L.top - 0.02, Z.z - 0.3, 1.15, 0.06, 'glow', { color: '#fff3dc', sides: 44 });
  L.lamps.push({ kind: 'area', x: Z.x - 0.3, y: L.top - 0.12, z: Z.z - 0.3, w: 1.8, d: 1.8, power: 5.5, color: [1, 0.9, 0.74] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.4;
    S.disc(Z.x + Math.cos(a) * 2, 0.13, Z.z + Math.sin(a) * 2, 0.28, 0.12, 'fabric', { color: i % 2 ? '#8a7a64' : '#a4563c' });
    L.seats.push({ x: Z.x + Math.cos(a) * 2, z: Z.z + Math.sin(a) * 2, y: 0.14, yaw: a - PI / 2, name: 'cushion' });
  }
  L.sign(word('Zendō', 56, '#fff0cf'), Z.x + 0.4, 2.55, Z.z - Z.r - 0.22, PI, 1.1, 0.34, { glow: true });

  const n = 24,
    y1 = -4.3,
    run = stairs.z1 - stairs.z0;
  for (let i = 0; i < n; i++) {
    const a = stairs.z0 + (run * i) / n,
      y = (y1 * i) / n,
      h = y1 / n;
    S.quad([stairs.x0, y + h, a + run / n], [stairs.x1, y + h, a + run / n], [stairs.x1, y + h, a], [stairs.x0, y + h, a], 'cement', { color: '#857a6c' });
    S.quad([stairs.x0, y + h, a], [stairs.x1, y + h, a], [stairs.x1, y, a], [stairs.x0, y, a], 'cement', { color: '#6f655a', lit: false });
    if (i % 3 === 1) S.box(stairs.x0 + 0.02, y + h + 0.22, a, stairs.x0 + 0.05, y + h + 0.26, a + 0.16, 'glow', { color: '#ffc885', lit: false });
  }
  S.wall([stairs.x0, stairs.z1], [stairs.x0, stairs.z0], y1, 0, 'cement');
  S.wall([stairs.x1, stairs.z0], [stairs.x1, stairs.z1], y1, 0, 'cement');
  L.steps([(stairs.x0 + stairs.x1) / 2, stairs.z0], [(stairs.x0 + stairs.x1) / 2, stairs.z1], stairs.x1 - stairs.x0, 0, y1, 'stone', { steps: n });
  L.fence([stairs.x0, stairs.z0], [stairs.x0, stairs.z1], y1, 1.1);
  L.fence([stairs.x1, stairs.z0], [stairs.x1, stairs.z1], y1, 1.1);
  L.fence([stairs.x0, stairs.z1], [stairs.x1, stairs.z1], -1.9, 1.1);
  L.fence([stairs.x0, stairs.z0], [stairs.x1, stairs.z0], y1, -2.4);
  S.wall([stairs.x0, stairs.z0], [stairs.x1, stairs.z0], y1, 0, 'cement');
  for (const [a, b] of [
    [
      [stairs.x0, stairs.z0],
      [stairs.x0, stairs.z1],
    ],
    [
      [stairs.x0, stairs.z1],
      [stairs.x1, stairs.z1],
    ],
    [
      [stairs.x1, stairs.z1],
      [stairs.x1, stairs.z0],
    ],
  ]) {
    L.glass.wall(a, b, 0.05, 1, 'gloss', { color: '#e8f4ee' });
    S.rod([a[0], 1.05, a[1]], [b[0], 1.05, b[1]], 0.03, 'wood', { color: '#a8723f' });
  }
  for (let i = 0; i < 4; i++) L.lamps.push({ kind: 'spot', x: stairs.x0 + 1.3, y: 2.9, z: stairs.z0 + 1 + i * 1.7, r: 0.05, power: 1.6, color: [1, 0.78, 0.5] });
  L.sign(word('Functional Spa  ↓', 54, '#fff0cf'), (stairs.x0 + stairs.x1) / 2, 2.5, stairs.z0 - 0.1, PI, 2.4, 0.34, { glow: true });
  for (let i = 0; i < 8; i++) L.put('locker', 52.9, 17.2 + i * 0.82, -PI / 2, { scale: [1.02, 1, 1] });
  L.core({ x0: 64.2, z0: 18.4, x1: FAR, z1: DEEP }, 'slats', { color: '#b98f62' });
  L.sign(word('Bio Lab', 56, '#fff0cf'), 68, 2.3, 18.38, PI, 1.2, 0.34, { glow: true });
  for (const x of [66, 71, 76]) S.box(x, 0, 18.33, x + 1, 2.15, 18.4, 'wood', { color: '#8d6844', lit: false });
  for (const [x, z, k] of [
    [63.4, 26.2, 'ficus'],
    [71, 16.9, 'dracaena'],
    [80.6, 16.6, 'ficus'],
    [83, 10.4, 'ficus'],
    [70.6, 1.2, 'dracaena'],
  ])
    L.put(k, x, z, x);
  L.put('greensofa', 76.4, 16.9, 0);
  L.put('lowround', 76.4, 15.3);
  for (let x = 40; x < FAR - 1; x += 2.5)
    for (const z of [13.6, 16, 18.4, 21.4, 24.6])
      if (
        Math.hypot(x - H.x, z - H.z) > H.r + 0.3 &&
        Math.hypot(x - Z.x, z - Z.z) > Z.r + 0.3 &&
        !(x > 63.6 && z > 17.6) &&
        !(x > stairs.x0 - 0.3 && x < stairs.x1 + 0.3 && z > stairs.z0 - 0.3)
      )
        L.downlight(x, z, 1, 0.13);
  return L;
}

/** The spa: dark plaster, lines of warm light, water. */
export function spa() {
  const L = new Level(-1),
    S = L.solid,
    y = L.y,
    A = [27.4, 1, 72, 26.6],
    P1 = [
      [45.2, 3.2],
      [55.4, 3.2],
      [55.4, 9.4],
      [51.4, 11],
      [45.2, 11],
    ],
    P2 = [
      [60.2, 11.6],
      [66.4, 9.2],
      [66.4, 15.2],
      [60.2, 15.2],
    ],
    COLD = oblong(45.2, 13.2, 47.4, 15.2),
    W = -0.16,
    wall = '#6d6357',
    st = GROUND.studio.stairs,
    pools = [P1, P2, COLD];
  L.airs = [0.3, 1.2, 2.2, 3];
  S.slab(oblong(...A), y, 'stonetile', { holes: pools });
  S.slab(oblong(...A), L.top, 'cement', { up: false, color: '#5c5349', holes: [oblong(st.x0, st.z0, st.x1, st.z1), oblong(61.4, 12, 64.6, 14)] });
  L.tread(A[0], A[1], A[2], A[3], y, 'stone');
  const E = [
    [A[0], A[1]],
    [A[2], A[1]],
    [A[2], A[3]],
    [A[0], A[3]],
  ];
  E.forEach((p, i) => {
    const q = E[(i + 1) % 4];
    S.wall(p, q, y, L.top, 'cement', { color: wall });
    L.fence(p, q);
  });
  lobby(L, '-1');
  L.core({ x0: 27.4, z0: 1, x1: 27.8, z1: 10.9 }, 'cement', { color: wall });
  L.core({ x0: 27.8, z0: 1, x1: 36.35, z1: 8.4 }, 'cement', { color: wall });
  for (const c of COLUMNS)
    if (c.x > 41 && c.x < 72 && c.z > 1 && c.z < 26) {
      S.at(c.x, 0, c.z, 0, q =>
        q.lathe(
          [
            [c.r + 0.1, y - 1.3],
            [c.r + 0.1, L.top],
          ],
          'cement',
          { color: '#5a5148', sides: 28 }
        )
      );
      L.pillar(c.x, c.z, c.r + 0.1, y - 1.3);
    }

  const pool = (R, deep, color, step) => {
    const n = R.length,
      rev = R.slice().reverse();
    S.slab(R, y - deep, 'mosaic', { color: '#8fa9a4' });
    for (let i = 0; i < n; i++) {
      const p = rev[i],
        q = rev[(i + 1) % n];
      S.wall(q, p, y - deep, y, 'mosaic', { color: '#7f9791' });
    }
    L.glass.slab(R, y + W, 'water', { color, lit: false });
    const xs = R.map(p => p[0]),
      zs = R.map(p => p[1]);
    L.floors.push({ kind: 'basin', ring: R, deep, step, y });
    for (let i = 0; i < n; i++) {
      const p = R[i],
        q = R[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let k = 0; k < l / 1.4 - 0.3; k++) {
        const t = (k + 0.5) / Math.max(1, Math.floor(l / 1.4));
        if (t > 1) continue;
        const x = p[0] + (q[0] - p[0]) * t,
          z = p[1] + (q[1] - p[1]) * t,
          cx = xs.reduce((a, b) => a + b) / n,
          cz = zs.reduce((a, b) => a + b) / n,
          d = Math.hypot(cx - x, cz - z);
        L.lamps.push({ kind: 'ball', x: x + ((cx - x) / d) * 0.2, y: y - 0.35, z: z + ((cz - z) / d) * 0.2, r: 0.08, power: 0.75, reach: 5, color: [0.62, 0.92, 0.95] });
      }
    }
  };
  pool(P1, 1.25, '#6fb3b4', 'w');
  pool(P2, 1.2, '#5fb59c', 's');
  pool(COLD, 1.2, '#7fb4cf', 'n');
  for (let i = 0; i < 5; i++) S.box(45.2, y - 0.25 * (i + 1) - 0.02, 5.2, 45.2 + 0.32 * (i + 1), y - 0.25 * i - 0.25, 7.4, 'mosaic', { color: '#9fb3ad', lit: false });
  for (const z of [5.1, 7.5])
    S.pipe(
      [
        [45, y, z],
        [45, y + 0.9, z],
        [47.2, y - 0.2, z],
        [47.2, y - 1.1, z],
      ],
      0.025,
      'brass',
      { color: '#6b5a45', sides: 8 }
    );

  const glow = (a, b, h, up = 1, power = 1.5) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l,
      yaw = Math.atan2(uz, ux);
    S.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw, q => {
      q.box(-l / 2, h - 0.06, 0, l / 2, h, 0.22, 'cement', { color: '#4e463d', lit: false });
      q.box(-l / 2, h, 0.02, l / 2, h + 0.025, 0.05, 'glow', { color: '#ffc98a', lit: false });
    });
    for (let i = 0; i < l; i += 0.9)
      L.lamps.push({
        kind: 'ball',
        x: a[0] + ux * (i + 0.4) - uz * 0.16,
        y: h + 0.12 * up,
        z: a[1] + uz * (i + 0.4) + ux * 0.16,
        r: 0.05,
        power,
        reach: 6,
        color: [1, 0.68, 0.38],
      });
  };
  glow([37, 1], [58, 1], y + 1.15);
  L.wall([58, 1.05], [58, 9.2], { finish: 'cement', color: wall });
  glow([57.9, 1.1], [57.9, 9], y + 1.15);
  S.box(37, y, 1, 58, y + 0.5, 2, 'cement', { color: '#7a6f61' });
  L.block(47.5, 1.5, 10.5, 0.5, y, y + 0.5);
  for (let i = 0; i < 10; i++) L.seats.push({ x: 39 + i * 1.9, z: 1.75, y: y + 0.5, yaw: PI, name: 'bench' });
  for (let i = 0; i < 4; i++) L.put('lounger', 39.3 + i * 1.35, 13.2, 0);
  for (let i = 0; i < 3; i++) L.put('lounger', 50.6 + i * 1.5, 13.9, 0);
  L.put('towels', 44.1, 1.5, 0, { h: 0.5 });
  L.put('towels', 53, 1.5, 0, { h: 0.5 });

  L.wall([58, 9.2], [58, 11], { finish: 'cement', color: wall });
  L.wall([67, 15.8], [67, 1.05], { finish: 'cement', color: '#4f5f5a', back: 'cement', backcolor: wall });
  L.wall([59.4, 15.8], [67, 15.8], { finish: 'cement', color: wall, back: 'cement', backcolor: '#4f5f5a' });
  for (const [a, b] of [
    [
      [61.4, 14],
      [61.4, 12],
    ],
    [
      [61.4, 12],
      [64.6, 12],
    ],
    [
      [64.6, 12],
      [64.6, 14],
    ],
    [
      [64.6, 14],
      [61.4, 14],
    ],
  ])
    S.wall(b, a, L.top, L.top + 0.6, 'white', { lit: false });
  S.slab(oblong(61.4, 12, 64.6, 14), L.top + 0.6, 'glow', { up: false, color: '#bfe3df', lit: false });
  L.lamps.push({ kind: 'area', x: 63, y: L.top + 0.5, z: 13, w: 3, d: 1.8, power: 9, reach: 9, color: [0.72, 0.95, 0.92] });

  const cabin = (x0, z0, x1, z1, door, finish, color, tint, power, o = {}) => {
    const r = { x0, z0, x1, z1, door: ['s', door], glass: 's' };
    L.room(r, { finish, color, back: 'cement', backcolor: wall, skip: ['s'], wide: 0.9 });
    L.screen([x1, z1], [x0, z1], { bars: 9, holes: [{ from: (1 - door) * (x1 - x0) - 0.45, to: (1 - door) * (x1 - x0) + 0.45, y1: y + 2.1, leaf: 1 }], y1: y + 2.4 });
    S.wall([x1, z1], [x0, z1], y + 2.4, L.top, finish, { color, lit: false });
    S.wall([x0, z1 + 0.02], [x1, z1 + 0.02], y + 2.4, L.top, 'cement', { color: wall, lit: false });
    S.slab(oblong(x0, z0, x1, z1), y + 2.4, finish, { up: false, color });
    for (const [k, h] of [
      [0, 0.9],
      [0.62, 0.45],
    ]) {
      S.box(x0 + 0.05, y + h - 0.08, z0 + k, x1 - 0.05, y + h, z0 + k + 0.6, finish === 'mosaic' ? 'mosaic' : 'deck', {
        color: finish === 'mosaic' ? '#4d4a43' : '#b98456',
      });
      S.box(x0 + 0.05, y + h - 0.4, z0 + k + 0.52, x1 - 0.05, y + h - 0.375, z0 + k + 0.55, 'glow', { color: o.line || '#ffb072', lit: false });
      for (let i = 0; i < (x1 - x0) / 0.9; i++)
        L.lamps.push({ kind: 'ball', x: x0 + 0.5 + i * 0.9, y: y + h - 0.33, z: z0 + k + 0.68, r: 0.05, power, reach: 5, color: tint });
      L.block((x0 + x1) / 2, z0 + k + 0.3, (x1 - x0) / 2, 0.3, y, y + h);
    }
    for (let i = 0; i < 4; i++) L.seats.push({ x: x0 + 0.7 + (i * (x1 - x0 - 1.4)) / 3, z: z0 + 0.95, y: y + 0.45, yaw: PI, name: 'bench' });
    L.lamps.push({ kind: 'area', x: (x0 + x1) / 2, y: y + 2.3, z: (z0 + z1) / 2, w: 1, d: 0.5, power: power * 2, color: tint });
    L.sign(word(o.name, 54, '#ffe2b8'), x0 + (x1 - x0) * (door > 0.5 ? 0.25 : 0.75), y + 2.62, z1 + 0.05, 0, 1.6, 0.3, { glow: true });
  };
  cabin(37.4, 18.6, 41.2, 22.4, 0.3, 'slats', '#a35b32', [1, 0.12, 0.1], 1.5, { name: 'Infrared', line: '#ff5a3c' });
  cabin(41.6, 18.6, 45.4, 22.4, 0.7, 'slats', '#b27c4c', [1, 0.66, 0.34], 1.2, { name: 'Sauna' });
  L.put('stones', 44.8, 21.2, 0);
  cabin(52, 18.6, 56.4, 22.4, 0.5, 'mosaic', '#4a463e', [1, 0.9, 0.78], 0.9, { name: 'Steam' });
  cabin(57, 18.6, 60.8, 22.4, 0.5, 'cement', '#4f6a78', [0.42, 0.6, 1], 1.1, { name: 'Float' });
  for (const [a, b] of [
    [37.4, st.x0],
    [st.x1, 60.8],
  ])
    S.box(a, y, 18.45, b, L.top, 18.6, 'cement', { color: wall, skip: 'yY' });
  L.fence([37.4, 18.5], [st.x0, 18.5]);
  L.fence([st.x1, 18.5], [60.8, 18.5]);
  L.core({ x0: 61.4, z0: 17, x1: 72, z1: 26.6 }, 'cement', { color: wall });
  L.sign(word('Changing rooms', 50, '#ffe2b8'), 65, y + 2.4, 16.98, PI, 2, 0.3, { glow: true });
  for (const x of [63.4, 65.6]) S.box(x, y, 16.94, x + 0.95, y + 2.1, 17, 'wood', { color: '#6b4a31', lit: false });

  L.sign(logo('FUNCTIONAL SPA', '#ffe2b8'), 33, y + 2.2, 26.52, PI, 3.4, 1, { glow: true, fine: 220 });
  S.box(28, y, 25.8, 36.6, y + 0.86, 26.55, 'cement', { color: '#7a6f61' });
  L.block(32.3, 26.2, 4.3, 0.4, y, y + 0.9);
  for (let i = 0; i < 3; i++) {
    const x = 29.4 + i * 2.7;
    S.disc(x, y + 0.98, 26.15, 0.24, 0.12, 'gloss', { color: '#2f2b27' });
    S.at(x, y + 1.7, 26.56, 0, q => {
      const c = circle(0, 0, 0.36, 28);
      c.forEach((p, k) => {
        const r = c[(k + 1) % 28];
        q.quad([0, 0, -0.02], [r[0], r[1], -0.02], [p[0], p[1], -0.02], [0, 0, -0.02], 'steel', { color: '#9b9a94', lit: false });
      });
    });
    L.lamps.push({ kind: 'ball', x, y: y + 2.2, z: 26.1, r: 0.06, power: 1, color: [1, 0.7, 0.42] });
  }
  for (const [x, z, k] of [
    [37, 24.6, 'dracaena'],
    [28.4, 17.4, 'ficus'],
    [36.8, 12.2, 'snake'],
    [59, 16.6, 'dracaena'],
    [43.8, 16.8, 'snake'],
  ])
    L.put(k, x, z, x);
  for (let i = 0; i < 6; i++) L.put('pouf', 30 + i * 1.1, 20 + (i % 2) * 0.8, 0);
  for (let x = 29; x < 60; x += 2.7) for (const z of [12.6, 17, 24.4]) if (!(x > st.x0 - 0.4 && x < st.x1 + 0.4 && z > 18)) L.downlight(x, z, 0.62, 0.07);
  L.marks.spa = [33, 13.4];
  L.marks.pool = [46.2, 6.3];
  return L;
}
