import { Level } from './level.mjs';
import { circle, hash, oblong } from './kit.mjs';
import { FONT, SHAFT, lobby, rail, shelves, word } from './storeys.mjs';
import { COLUMNS, DEEP, LIFTS, STAIRS, TIP, endAt } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  Z0 = 6.2,
  X1 = 74;

export function club() {
  const L = new Level(4),
    S = L.solid,
    y = L.y,
    inner = [
      [23.5, Z0],
      [X1, Z0],
      [X1, DEEP],
      [23.5, DEEP],
    ],
    terrace = [
      [23.5, 0],
      [TIP, 0],
      [endAt(DEEP), DEEP],
      [X1, DEEP],
      [X1, Z0],
      [23.5, Z0],
    ],
    hole = SHAFT,
    red = { x0: 60.6, z0: 18.6, x1: 69.6, z1: DEEP };
  S.slab(inner, y, 'oakfloor', { color: '#8f6540', holes: [hole, oblong(red.x0, red.z0, red.x1, DEEP - 0.01)] });
  S.slab(oblong(red.x0, red.z0, red.x1, DEEP - 0.01), y, 'redcarpet');
  S.slab(inner, L.top, 'spray', { up: false });
  L.tread(23.5, Z0, X1, DEEP, y, 'wood');
  L.tread(23.5, 0, TIP, Z0, y, 'wood', 9);
  L.tread(X1, Z0, TIP, DEEP, y, 'wood', 9);

  const wide = [
    [27.4, 29.6],
    [44.6, 46.8],
    [65, 67.2],
  ];
  let at = 23.5;
  for (const [a, b] of [...wide, [X1, X1]]) {
    if (a - at > 0.2) L.facade([at, Z0], [a, Z0], { shut: () => false });
    if (b > a) {
      S.box(a, y + 2.35, Z0, b, L.top, Z0 + 0.1, 'white');
      L.leaf([a + 0.05, Z0 - 0.05], -PI / 2, 1, y, y + 2.3);
      L.leaf([b - 0.05, Z0 - 0.05], -PI / 2, 1, y, y + 2.3);
    }
    at = b;
  }
  S.wall([X1, Z0 - 0.02], [23.5, Z0 - 0.02], L.top - 0.3, L.top + 0.5, 'white', { color: '#d9d3c6' });
  L.facade([X1, DEEP], [23.5, DEEP]);
  L.facade([23.5, DEEP], [23.5, Z0], { shut: () => false });
  L.screen([X1, Z0], [X1, DEEP], { holes: [{ from: 5, to: 6.6, leaf: 1 }], bars: 1.7 });

  const [h0, h1, h2, h3] = hole;
  for (const [a, b] of [
    [h0, h1],
    [h1, h2],
    [h2, h3],
    [h3, h0],
  ]) {
    S.wall(a, b, y - 0.62, L.top, 'slats', { color: '#c08d5c' });
    L.wall(b, a, { finish: 'darkslats', thick: 0.3, solid: true });
  }
  S.slab(hole, L.top - 0.02, 'white', { up: false });
  for (const x of [51.4, 54.45, 57.4])
    for (const z of [7.6, 10]) L.lamps.push({ kind: 'spot', x, y: L.top - 0.15, z, r: 0.05, power: 2.6, reach: 8, color: [1, 0.86, 0.66] });
  L.sign(word('<norrsken>', 78, '#ffd9a0', "letter-spacing='1'"), 54.45, y + 0.55, 6.47, 0, 4.2, 0.84, { glow: true, fine: 200 });
  lobby(L, '4');
  L.core(STAIRS, 'darkslats');
  for (const c of COLUMNS)
    if (!(c.x > 49 && c.x < 60 && c.z > 6 && c.z < 11.9) && c.z > Z0 && c.x < X1) {
      S.at(c.x, 0, c.z, 0, q =>
        q.lathe(
          [
            [c.r, y],
            [c.r, L.top],
          ],
          'white',
          { sides: 24, color: '#e5dccb' }
        )
      );
      L.pillar(c.x, c.z, c.r);
    }

  const bx0 = 39.4,
    bx1 = 46.8,
    bz0 = 13.2,
    bz1 = 16.6,
    turn = k => [[bx1, bz1 + k], [bx0 + 1.5, bz1 + k], ...circle(bx0 + 1.5, (bz0 + bz1) / 2, 1.5 + k, 16, PI / 2, PI * 1.5, (bz1 - bz0) / 2 + k), [bx1, bz0 - k]],
    ringed = turn(0);
  S.band(ringed, y, y + 1.05, 'bluetile');
  S.slab([...turn(0.12), ...turn(-0.5).reverse()], y + 1.11, 'marble', { color: '#ded3c0' });
  S.slab([...turn(0.12), ...turn(-0.5).reverse()], y + 1.05, 'marble', { up: false, color: '#ded3c0' });
  S.band(turn(0.12), y + 1.05, y + 1.11, 'marble', { color: '#ded3c0', lit: false });
  S.band(turn(-0.5).reverse(), y, y + 1.05, 'wood', { color: '#5f3f29' });
  S.band(turn(0.02), y, y + 0.09, 'brass');
  L.fences(ringed, y, y + 1.15, true);
  S.box(bx1, y, bz0 - 0.1, bx1 + 0.45, L.top, bz1 + 0.1, 'wood', { color: '#6b452b' });
  L.block(bx1 + 0.22, (bz0 + bz1) / 2, 0.24, (bz1 - bz0) / 2 + 0.1, y, L.top);
  for (let r = 0; r < 3; r++) {
    const h = y + 1.1 + r * 0.52;
    S.box(bx1 - 0.3, h, bz0 + 0.2, bx1, h + 0.03, bz1 - 0.2, 'wood', { color: '#8a5a36', lit: false });
    S.box(bx1 - 0.03, h + 0.06, bz0 + 0.2, bx1 - 0.005, h + 0.46, bz1 - 0.2, 'glow', { color: '#d98a3c', lit: false });
    bottles(L, bx1 - 0.16, h + 0.03, bz0 + 0.35, bz1 - 0.3, r);
  }
  for (let i = 0; i < 5; i++) L.lamps.push({ kind: 'ball', x: bx1 - 0.5, y: y + 2, z: bz0 + 0.5 + i * 0.6, r: 0.1, power: 1.1, color: [1, 0.62, 0.3] });
  for (const z of [bz0 + 0.3, bz1 - 0.3])
    (S.box(bx0 + 1, L.top - 0.75, z - 0.16, bx1, L.top - 0.71, z + 0.16, 'wood', { color: '#8a5a36', lit: false }),
      S.box(bx0 + 1, L.top - 0.36, z - 0.16, bx1, L.top - 0.32, z + 0.16, 'wood', { color: '#8a5a36', lit: false }));
  for (const z of [bz0 + 0.3, bz1 - 0.3])
    for (let x = bx0 + 1; x <= bx1; x += 1.45) for (const k of [-0.14, 0.14]) S.rod([x, L.top - 0.75, z + k], [x, L.top, z + k], 0.012, 'black', { sides: 5 });
  for (const z of [bz0 + 0.3, bz1 - 0.3]) {
    bottles(L, null, L.top - 0.71, bx0 + 1.2, bx1 - 0.2, 7, z);
  }
  for (let i = 0; i < 6; i++) {
    L.put('stool', bx0 + 1.8 + i * 0.82, bz1 + 0.5, 0);
    L.put('stool', bx0 + 1.8 + i * 0.82, bz0 - 0.5, PI);
  }
  L.put('stool', bx0 - 0.5, 14.9, PI / 2);
  L.put('espresso', bx1 - 1.2, bz0 + 0.22, 0, { h: 1.11, scale: 0.85 });
  L.put('till', bx0 + 2.2, bz1 - 0.22, 0, { h: 1.11 });
  L.marks.bar = [44, 14.9];

  L.put('clubtable', 42.8, 20.2);
  S.slab(circle(42.8, 20.2, 2.9, 40, 0, PI * 2, 2.1), y + 0.012, 'rug', { color: '#8f8a80' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.39;
    L.put('clubchair', 42.8 + Math.cos(a) * 1.95, 20.2 + Math.sin(a) * 1.25, a - PI / 2);
  }
  for (const [dx, dz, h] of [
    [-1, 0, 2.05],
    [-0.55, 0.25, 2.4],
    [-0.1, -0.2, 2.15],
    [0.35, 0.15, 2.5],
    [0.8, -0.1, 2.1],
    [1.1, 0.3, 2.42],
    [0.1, 0.42, 2.62],
  ]) {
    L.put('amber', 42.8 + dx, 20.2 + dz, 0, { h });
    L.lamps.push({ kind: 'ball', x: 42.8 + dx, y: y + h, z: 20.2 + dz, r: 0.15, power: 0.95, color: [1, 0.56, 0.24] });
  }
  for (let i = 0; i < 5; i++) {
    const x = 31.2 + i * 2.7 + (i > 1 ? 1.6 : 0);
    if (x > 48.6) continue;
    L.put('lowtable', x, 7.6, 0, { scale: [0.75, 2.05, 0.9] });
    for (const s of [-1, 1]) L.put('clubchair', x + s * 0.82, 7.6, (-s * PI) / 2);
  }
  for (let i = 0; i < 4; i++) {
    const x = 37.6 + i * 3;
    L.put('lowtable', x, 25.4, 0, { scale: [0.75, 2.05, 0.9] });
    for (const s of [-1, 1]) L.put('clubchair', x + s * 0.82, 25.4, (-s * PI) / 2);
    L.put('sagedome', x, 25.4, 0, { h: 2.1 });
    L.lamps.push({ kind: 'spot', x, y: y + 2.1, z: 25.4, r: 0.07, power: 1.8, color: [1, 0.8, 0.52] });
  }

  L.wall([36.2, 16.6], [36.2, DEEP], { finish: 'wood', color: '#6b452b', back: 'wood', holes: [{ from: 5.4, to: 7.6, y1: y + 2.6, trim: 'wood', trimcolor: OAK }] });
  shelves(L, [32.5, 25.6], [32.5, 16.5], y, y + 2.8, { seed: 11 });
  dine(L, red);
  speakeasy(L);
  living(L);
  roof(L, wide);
  for (let x = 25; x < X1; x += 2.6)
    for (const z of [8.6, 12.6, 17.4, 22.6]) {
      if (x > 48.8 && x < 60 && z < 12) continue;
      if (x > 27.4 && x < 36.6 && z < 11.2) continue;
      if (x > 27.6 && x < 32.3 && z > 16) continue;
      if (x > red.x0 && x < red.x1 && z > 18) continue;
      if (x > 39 && x < 47.4 && z > 12 && z < 17.6) continue;
      L.downlight(x, z, 0.8, 0.09);
    }
  return L;
}
/** A row of bottles along z (or along x at depth z). */
function bottles(L, x, y, a, b, seed, z) {
  const T = ['#2f4a35', '#6b3a1c', '#c9b27a', '#3a2a22', '#8fa3a0', '#7a1f1c'];
  for (let i = 0; i * 0.11 < b - a; i++) {
    const t = a + i * 0.11,
      k = hash(i, seed),
      h = 0.22 + 0.1 * k;
    if (k < 0.12) continue;
    L.solid.at(x ?? t, y, x === null ? z : t, 0, q =>
      q.lathe(
        [
          [0.032, 0],
          [0.034, h * 0.6],
          [0.013, h * 0.78],
          [0.013, h],
        ],
        'gloss',
        { color: T[Math.floor(k * 6)], sides: 7 }
      )
    );
  }
}

/** Cream sofas on soft rugs in the corner over the city. */
function living(L) {
  const S = L.solid,
    y = L.y;
  S.slab(oblong(24.1, 18.2, 27.3, 25.6), y + 0.012, 'rug', { color: '#b9a78a' });
  L.put('leathersofa', 25.4, 12.6, 0);
  L.put('woodchair', 24.6, 9.2, PI * 0.8);
  L.put('woodchair', 26.4, 8.8, PI * 1.15);
  L.put('lowround', 25.5, 10.8);
  L.put('sideboard', 27.1, 14.6, PI);
  L.put('tablelamp', 26.6, 14.6, 0, { h: 0.78 });
  L.put('ficus', 24.2, 7);
  L.put('sofa', 24.8, 21.9, PI / 2);
  L.put('sofa', 34.4, 24.9, 0);
  L.put('lowtable', 34.5, 23.2);
  L.put('woodchair', 33.7, 21.7, PI - 0.3);
  L.put('woodchair', 35.3, 21.6, PI + 0.3);
  L.put('lady', 26.6, 19.4, PI + 0.9);
  L.put('lowround', 26.4, 22);
  L.put('lady', 26.7, 24.4, -0.9);
  L.put('dracaena', 33, 26.6);
  S.slab(oblong(32.9, 21, 35.9, 25.9), y + 0.012, 'rug', { color: '#a9663f' });
  L.lamps.push({ kind: 'ball', x: 26.6, y: y + 1, z: 14.6, r: 0.1, power: 1.2, color: [1, 0.72, 0.42] });
}
/** The private dining room: red carpet, black frames, one lamp of paper. */
function dine(L, r) {
  const y = L.y,
    x = (r.x0 + r.x1) / 2,
    z = 23;
  L.room({ ...r, door: ['n', 0.2], glass: 'nwe' }, { skip: ['s'], frame: '#1f1e1d', wide: 1.3 });
  L.put('clubtable', x, z, 0, { scale: [1.15, 1, 1.1] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + 0.3;
    L.put('clubchair', x + Math.cos(a) * 2.2, z + Math.sin(a) * 1.4, a - PI / 2);
  }
  for (const s of [-1, 1]) {
    L.put('cone', x + s * 0.75, z, 0, { h: 1.95, scale: 0.85 });
    L.lamps.push({ kind: 'area', x: x + s * 0.75, y: y + 1.95, z, w: 0.8, d: 0.8, power: 2.4, color: [1, 0.74, 0.42] });
  }
  L.put('ficus', r.x0 + 0.7, 26.4);
  L.put('dracaena', r.x1 - 0.7, 26.4);
  L.put('sideboard', x, r.z0 + 0.5, PI);
  L.put('tablelamp', x + 0.5, r.z0 + 0.5, 0, { h: 0.78 });
  L.sign(word('Dining room', 50, '#fff0cf'), r.x0 + 3.6, y + 2.6, r.z0 - 0.06, PI, 1.8, 0.3, { glow: true });
}
/** The speakeasy: a dark oval table, amber shelves, a curved sofa by the window. */
function speakeasy(L) {
  const S = L.solid,
    y = L.y,
    x0 = 61,
    x1 = 73.6,
    z1 = 15.6;
  L.wall([x0, z1], [x0, Z0 + 0.1], { finish: 'wood', color: '#7c5133', back: 'darkslats' });
  L.wall([x1, z1], [x0, z1], { finish: 'wood', color: '#7c5133', back: 'darkslats', holes: [{ from: 9.6, to: 11, y1: y + 2.4, trim: 'wood', trimcolor: '#4b2f1c' }] });
  S.slab(oblong(x0 + 0.1, Z0 + 0.1, x1, z1 - 0.1), y + 0.012, 'carpet', { color: '#a5764f' });
  for (let i = 0; i < 4; i++) {
    const z = 7.9 + i * 1.75;
    S.box(x0 + 0.06, y + 0.9, z - 0.7, x0 + 0.4, y + 2.5, z + 0.7, 'wood', { color: '#4b2f1c', skip: 'X' });
    S.quad([x0 + 0.1, y + 0.94, z + 0.66], [x0 + 0.1, y + 0.94, z - 0.66], [x0 + 0.1, y + 2.46, z - 0.66], [x0 + 0.1, y + 2.46, z + 0.66], 'glow', {
      color: '#e08a36',
      lit: false,
    });
    for (const h of [0.95, 1.45, 1.95]) {
      S.box(x0 + 0.1, y + h, z - 0.66, x0 + 0.4, y + h + 0.025, z + 0.66, 'wood', { color: '#8a5a36', lit: false });
      bottles(L, x0 + 0.26, y + h + 0.025, z - 0.55, z + 0.6, i * 5 + h * 9);
    }
    L.lamps.push({ kind: 'ball', x: x0 + 0.8, y: y + 1.7, z, r: 0.2, power: 1.3, color: [1, 0.58, 0.26] });
  }
  L.block(x0 + 0.22, 10.5, 0.2, 3.6, y, L.top);
  L.put('clubtable', 65.2, 11.2, PI / 2, { scale: [0.95, 1, 0.95] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.39;
    L.put('woodchair', 65.2 + Math.cos(a) * 1.35, 11.2 + Math.sin(a) * 2, a - PI / 2, { scale: 0.92 });
  }
  S.disc(65.2, y + 2.3, 11.2, 0.75, 0.26, 'gloss', { color: '#17120f', sides: 40 });
  S.disc(65.2, y + 2.045, 11.2, 0.6, 0.03, 'glow', { color: '#ff8a4a', sides: 40 });
  S.rod([65.2, y + 2.3, 11.2], [65.2, L.top, 11.2], 0.012, 'black');
  L.lamps.push({ kind: 'area', x: 65.2, y: y + 1.98, z: 11.2, w: 1, d: 1, power: 3.4, color: [1, 0.6, 0.32] });
  L.put('curvesofa', 70.4, 9, PI, { scale: 0.95 });
  L.block(70.4, 8.7, 1.6, 0.5, y, y + 0.75);
  L.put('lowround', 70.4, 10.7);
  L.put('lady', 71.9, 11.9, -0.5);
  L.put('lady', 69.3, 12.2, 0.4);
  L.put('philo', 73, 7);
  L.sign(word('Speakeasy', 54, '#ffd9a0'), 66.6, y + 2.65, z1 + 0.09, 0, 1.7, 0.32, { glow: true });
}

/** The terrace: boards, a pergola with strings of bulbs, green sofas, red chairs, the beach over the glass. */
function roof(L, wide) {
  const S = L.solid,
    y = L.y,
    end = endAt(DEEP);
  S.slab(
    [
      [23.5, 1.7],
      [endAt(1.7), 1.7],
      [endAt(Z0), Z0],
      [23.5, Z0],
    ],
    y,
    'deck',
    { turn: true }
  );
  S.slab(
    [
      [23.5, 0],
      [TIP, 0],
      [endAt(1.7), 1.7],
      [23.5, 1.7],
    ],
    y,
    'paving',
    { color: '#cfc4b4' }
  );
  S.slab(
    [
      [X1, Z0],
      [endAt(Z0), Z0],
      [end, DEEP],
      [X1, DEEP],
    ],
    y,
    'deck',
    { turn: true }
  );
  for (const [a, b] of [
    [
      [23.5, 0.12],
      [TIP - 0.3, 0.12],
    ],
    [
      [TIP - 0.3, 0.12],
      [end - 0.1, DEEP - 0.1],
    ],
    [
      [end, DEEP - 0.1],
      [X1, DEEP - 0.1],
    ],
  ])
    rail(L, a, b, y, { h: 1.12, finish: 'steel', color: '#b9bcbc' });
  L.wall([23.5, Z0], [23.5, 0.1], { finish: 'paint', back: 'white', y1: y + 2.6 });
  L.sign(word('<norrsken>', 80, '#8d5a3c', "letter-spacing='1'"), 35, y + 0.58, 0.16, 0, 4.4, 0.86, { fine: 180 });
  const pergola = (x0, x1, z0, z1, h = 2.75) => {
    for (let x = x0; x <= x1 + 0.1; x += (x1 - x0) / Math.round((x1 - x0) / 4)) {
      for (const z of [z0, z1])
        if (z > Z0 - 0.5 && z < Z0 + 0.5 && x < X1) continue;
        else {
          S.box(x - 0.08, y, z - 0.08, x + 0.08, y + h, z + 0.08, 'wood', { color: '#7d4a2c', lit: false });
          L.block(x, z, 0.09, 0.09, y, y + h);
        }
      S.box(x - 0.07, y + h, z0 - 0.3, x + 0.07, y + h + 0.2, z1 + 0.2, 'wood', { color: '#7d4a2c', lit: false });
    }
    for (const z of [z0, z1]) S.box(x0 - 0.3, y + h - 0.2, z - 0.06, x1 + 0.3, y + h, z + 0.06, 'wood', { color: '#7d4a2c', lit: false });
  };
  pergola(26, 72, 1.95, Z0 - 0.15);
  for (let i = 0; i < 23; i++) {
    const x = 26 + i * 2;
    if (i % 5 === 4) continue;
    for (const [a, b] of [[x, x + 1.96]]) {
      S.quad([a, y + 2.96, Z0], [b, y + 2.96, Z0], [b, y + 2.96, 1.8], [a, y + 2.96, 1.8], 'fabric', { color: '#e6d9c2', lit: false });
      S.quad([a, y + 2.955, 1.8], [b, y + 2.955, 1.8], [b, y + 2.955, Z0], [a, y + 2.955, Z0], 'fabric', { color: '#e6d9c2', lit: false });
    }
  }
  pergola(77, 91, 6.4, 13.4, 2.8);
  const bulbs = (a, b, n) => {
    let was = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        p = [a[0] + (b[0] - a[0]) * t, y + 2.68 - Math.sin(t * PI) * 0.28, a[1] + (b[1] - a[1]) * t];
      if (was) S.rod(was, p, 0.004, 'black', { sides: 3 });
      was = p;
      if (i % 2) {
        L.put('bulb', p[0], p[2], 0, { h: p[1] - y - 0.12 });
        L.lamps.push({ kind: 'ball', x: p[0], y: p[1] - 0.14, z: p[2], r: 0.05, power: 0.42, reach: 5, color: [1, 0.72, 0.4] });
      }
    }
  };
  for (let i = 0; i < 11; i++) bulbs([26 + i * 4.18, 2.1 + (i % 2) * 3.6], [30.18 + i * 4.18, 5.7 - (i % 2) * 3.6], 8);
  for (let i = 0; i < 4; i++) bulbs([77, 7 + i * 1.9], [90.6 - i, 7.6 + i * 1.8], 18);
  const doors = x => wide.some(([a, b]) => x > a - 0.8 && x < b + 0.8);
  for (let i = 0; i < 8; i++) {
    const x = 33 + i * 4.6;
    if (i % 2) {
      L.put('mosaictable', x, 3.7, 0, { scale: [1.7, 1, 1.1] });
      for (const s of [-1, 1]) for (const k of [-0.42, 0.42]) L.put(i % 4 === 1 ? 'wicker' : 'redchair', x + k, 3.7 + s * 0.72, s > 0 ? 0 : PI);
    } else {
      L.put('roofsofa', x, 2.7, 0);
      L.put('lowtable', x, 4, 0, { scale: [0.9, 1, 0.8] });
      if (!doors(x)) L.put('roofsofa', x, 5.25, PI, { scale: [0.9, 1, 0.9] });
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = 78 + (i % 4) * 3.4,
      z = 7.9 + Math.floor(i / 4) * 3.6;
    if (x > endAt(z) - 1.6) continue;
    L.put('mosaictable', x, z, 0.2, { scale: 1.1 });
    L.around('redchair', x, z, 0.78, 4, 0.4 + i);
  }
  for (const [x, z] of [
    [76.4, 18],
    [79.4, 21.8],
    [76.4, 25],
  ]) {
    L.put('mosaictable', x, z);
    L.around('wicker', x, z, 0.85, 3, x);
  }
  for (let i = 0; i < 12; i++) L.put('olive', 25 + i * 4.2, 0.62, i, { scale: 1 + 0.2 * hash(i, 3) });
  for (let i = 0; i < 7; i++) L.put(i % 2 ? 'olive' : 'dracaena', X1 + 0.7, 13.6 + i * 1.9, i, { scale: 1.1 });
  L.marks.terrace = [48, 1.4];
  return L;
}
