import { circle, hash, oblong } from './kit.mjs';
import { word } from './storeys.mjs';
const PI = Math.PI,
  DUCT = { color: '#dcd3c2' };

/** Lockers of pale wood with a number and a small dark lock on each door, along a wall from x0 to x1 that is seen from smaller z. */
export function paleLockers(L, x0, x1, z, { y0 = L.y + 0.08, high = 2.3, rows = 6, wide = 0.42, first = 1 } = {}) {
  const S = L.solid,
    n = Math.round((x1 - x0) / wide),
    w = (x1 - x0) / n,
    h = high / rows;
  S.wall([x1, z], [x0, z], L.y, y0 + high + 0.06, 'black', { color: '#4a3b2b' });
  for (let i = 0; i < n; i++)
    for (let r = 0; r < rows; r++) {
      const a = x0 + i * w + 0.005,
        b = y0 + r * h + 0.005,
        tone = 0.92 + 0.16 * hash(i + first, r),
        c = [190, 163, 126].map(v => Math.min(255, Math.round(v * tone)));
      S.quad([a + w - 0.01, b, z - 0.02], [a, b, z - 0.02], [a, b + h - 0.01, z - 0.02], [a + w - 0.01, b + h - 0.01, z - 0.02], 'wood', { color: `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`, lit: true });
      S.box(a + 0.05, b + h / 2 - 0.012, z - 0.034, a + 0.13, b + h / 2 + 0.018, z - 0.02, 'black', { skip: 'Z', lit: false, color: '#26323a' });
    }
}
/** Rails of black metal under the ceiling with dark lamps on them. */
function rails(L, x0, x1, z, step, power) {
  const S = L.solid,
    y = L.top - 0.16;
  S.box(x0, y, z - 0.018, x1, y + 0.03, z + 0.018, 'black', { lit: false });
  for (let x = x0 + 1; x < x1; x += 2.6) S.rod([x, y + 0.03, z], [x, L.top, z], 0.006, 'black', { sides: 4 });
  for (let x = x0 + step / 2; x < x1; x += step) {
    L.put('spotdark', x, z, 0, { h: y - L.y });
    L.lamps.push({ kind: 'spot', x, y: y - 0.24, z, r: 0.03, power, color: [1, 0.89, 0.72] });
  }
}

/** The gym by the beach windows. Y: its rectangle. */
export function gym(L, Y) {
  const S = L.solid,
    y = L.y,
    back = Y.z1 - 0.1,
    gate = [44, 46],
    slat = { color: '#a9784a' };
  S.slab(oblong(Y.x0, 0.02, Y.x1, Y.z1), y, 'gymfloor');
  for (let x = Y.x0 + 2; x < Y.x1; x += 2) S.box(x - 0.004, y + 0.0005, 0.1, x + 0.004, y + 0.0015, back, 'black', { color: '#9b8362', skip: 'yxXzZ', lit: false });
  S.slab(oblong(Y.x0, 0.02, Y.x1, Y.z1), L.top - 0.004, 'spray', { up: false, color: '#f4efe5' });
  L.wall([Y.x0, back], [Y.x1, back], { finish: 'slats', ...slat, back: 'slats', backcolor: slat.color, holes: [{ from: gate[0] - Y.x0, to: gate[1] - Y.x0, y1: y + 2.45, trim: 'wood', trimcolor: '#b98450' }] });
  for (const [a, b, first] of [
    [Y.x0 + 0.1, gate[0] - 0.2, 1],
    [gate[1] + 0.2, Y.x1 - 0.1, 80],
  ]) {
    paleLockers(L, a, b, back - 0.07, { first });
    S.box(a, y + 2.46, back - 0.28, b, y + 2.52, back, 'wood', slat);
    S.box(a, y + 2.44, back - 0.24, b, y + 2.455, back - 0.21, 'glow', { color: '#ffd9a0', lit: false });
    for (let x = a + 0.4; x < b; x += 0.9) L.lamps.push({ kind: 'spot', x, y: y + 2.42, z: back - 0.28, r: 0.05, power: 0.75, color: [1, 0.8, 0.52] });
  }
  L.wall([Y.x1, back], [Y.x1, 0.1], { finish: 'slats', ...slat, back: 'paint', backcolor: '#e4dccd' });
  S.wall([Y.x0 + 0.06, back], [Y.x0 + 0.06, 0.1], y, L.top, 'paint', { color: '#e4dccd' });
  mirror(L, Y.x1 - 0.075, 5.2, 8.6);
  S.box(Y.x0, y, 0.06, Y.x1, y + 0.9, 0.12, 'slats', { color: '#6f4c30', skip: 'yz' });

  for (const x of [48.45, 52.05]) {
    L.put('halfrack', x, 10.35, 0);
    L.put('platform', x, 8.82, 0);
  }
  L.put('adjbench', 52.05, 8.7, 0, { h: 0.05 });
  L.put('smith', 39.98, 10.5, 0);
  L.put('adjbench', 39.98, 10.1, 0);
  L.put('cabletower', 39.35, 7, PI / 2);
  L.put('cablerow', 42.6, 10.2, 0);
  L.put('legpress', 53.2, 3.2, 0);
  L.put('cablerow', 51.4, 3, PI);
  for (const x of [46.5, 47.7, 48.9]) L.put('curvetread', x, 1.55, 0);
  for (const x of [44.3, 45.4]) L.put('airbike', x, 1.5, 0);
  for (const x of [39.95, 42.35]) L.put('handweights', x, 0.62, PI);
  for (const [x, z, a] of [
    [39.6, 2.6, 0.06],
    [41.2, 2.7, -0.05],
    [42.9, 2.6, 0.04],
    [41.7, 5.4, PI / 2 + 0.05],
    [49.6, 5.7, 0.5],
    [46.9, 9.9, 0.08],
    [50.25, 9.1, -0.04],
  ])
    L.put('adjbench', x, z, a);
  L.put('platetree', 50.25, 10.9, 0.3);
  L.put('platetree', 41.35, 7.9, 1.2);
  L.put('medballs', 54.2, 10.4, PI / 2);
  for (let i = 0; i < 6; i++) L.put('kettlebell', 54.2, 4.3 + i * 0.26, 0, { scale: 0.85 + 0.09 * i });
  for (const [x, z] of [
    [46.2, 4.6],
    [47.8, 4.4],
  ])
    L.put('mat', x, z, PI / 2);
  L.put('gymball', 53.9, 7.2, 0, { scale: 1.7, h: 0 });
  small(L);
  L.marks.treadmill = [47.7, 1.55];
  L.marks.bench = [42.9, 2.6];

  const u = L.top - 0.42;
  S.rod([Y.x0 + 3.4, u, 3.6], [Y.x1 - 0.4, u, 3.6], 0.3, 'paint', { ...DUCT, sides: 22 });
  for (let x = Y.x0 + 4.4; x < Y.x1 - 0.6; x += 1.25) S.rod([x, u, 3.6], [x + 0.03, u, 3.6], 0.306, 'paint', { color: '#cbc1ae', sides: 22 });
  S.box(Y.x0 + 0.1, u - 0.24, 3, Y.x0 + 3.4, u + 0.3, 4.25, 'paint', { ...DUCT });
  S.rod([Y.x0 + 6, u + 0.06, 3.7], [Y.x0 + 6, u + 0.06, 9.6], 0.2, 'paint', { ...DUCT, sides: 18 });
  S.box(Y.x0 + 5.6, u - 0.12, 9.3, Y.x0 + 6.4, u + 0.2, 10.2, 'paint', DUCT);
  for (const [z, k] of [
    [2, 1.9],
    [5.5, 1.7],
    [7.6, 1.9],
    [9.6, 1.9],
  ])
    rails(L, Y.x0 + 0.6, Y.x1 - 0.5, z, k, 2.3);
  for (const z of [2.6, 9.9]) S.at(Y.x1 - 0.06, y + 1.75, z, -PI / 2, q => q.disc(0, 0, 0.03, 0.09, 0.05, 'glow', { color: '#ffdfae', sides: 20 }));
}
/** What people leave behind: a towel over a bench, bottles, a bowl of chalk, a jacket on a hook. */
function small(L) {
  const S = L.solid,
    y = L.y;
  for (const [x, z, h, a] of [
    [42.9, 2.2, 0.5, 0.2],
    [39.6, 2.95, 0.5, -0.3],
    [53.2, 4.2, 0.72, 0],
  ])
    S.at(x, y + h, z, a, q => {
      q.cushion(0, -0.02, 0, 0.36, 0.03, 0.5, 'fabric', { color: '#efeae0', r: 0.014, puff: 0.2, fine: 4 });
    });
  for (const [x, z, h, c] of [
    [48.05, 7.75, 0.05, '#23292d'],
    [47.35, 2.6, 0, '#b8482f'],
    [41.9, 5.9, 0, '#3b6f86'],
    [52.4, 2.2, 0, '#e2ded4'],
    [44.9, 2.3, 0, '#58714a'],
  ])
    S.at(x, y + h, z, 0, q => q.lathe([[0.034, 0], [0.036, 0.16], [0.02, 0.19], [0.02, 0.22], [1e-6, 0.225]], 'gloss', { color: c, sides: 14 }));
  S.at(46.75, y, 8, 0, q => {
    q.lathe([[0.16, 0], [0.12, 0.05], [0.05, 0.1], [0.05, 0.62], [0.2, 0.72], [0.2, 0.75], [0.17, 0.75], [1e-6, 0.71]], 'black', { sides: 22 });
    q.disc(0, 0.735, 0, 0.165, 0.01, 'paint', { color: '#f3f1ec', sides: 20 });
  });
  L.pillar(46.75, 8, 0.2, y, y + 0.75);
  for (const [px, pz, c] of [
    [54.42, 3.2, '#39485c'],
    [54.42, 3.65, '#7a3b34'],
  ]) {
    S.rod([px, y + 1.72, pz], [px - 0.09, y + 1.75, pz], 0.012, 'black', { sides: 6 });
    S.at(px - 0.1, y + 0.98, pz, 0, q => q.cushion(0, 0, 0, 0.12, 0.76, 0.4, 'fabric', { color: c, r: 0.05, fine: 4 }));
  }
}
/** A tall mirror with round corners in a white frame, light behind it; it hangs on a wall seen from smaller x. */
function mirror(L, x, z0, z1) {
  const S = L.solid,
    y0 = L.y + 0.28,
    y1 = L.y + 2.35,
    r = 0.24,
    ring = k => {
      const P = [];
      for (const [cz, cy, a] of [
        [z1 - r, y1 - r, 0],
        [z0 + r, y1 - r, PI / 2],
        [z0 + r, y0 + r, PI],
        [z1 - r, y0 + r, PI * 1.5],
      ])
        for (let i = 0; i <= 6; i++) P.push([cz + Math.cos(a + (i / 6) * (PI / 2)) * (r + k), cy + Math.sin(a + (i / 6) * (PI / 2)) * (r + k)]);
      return P;
    },
    face = (R, dx, finish, o) => {
      const c = [(z0 + z1) / 2, (y0 + y1) / 2];
      R.forEach((p, i) => {
        const q = R[(i + 1) % R.length];
        S.quad([x - dx, c[1], c[0]], [x - dx, p[1], p[0]], [x - dx, q[1], q[0]], [x - dx, c[1], c[0] - 0.001], finish, { lit: false, ...o });
      });
    };
  face(ring(0.06), 0.02, 'glow', { color: '#fff0d8' });
  face(ring(0.03), 0.05, 'white', { color: '#eeece6' });
  face(ring(0), 0.056, 'mirror', {});
  for (let i = 0; i < 4; i++) for (const z of [z0 - 0.1, z1 + 0.1]) L.lamps.push({ kind: 'ball', x: x - 0.12, y: y0 + 0.3 + i * 0.5, z, r: 0.05, power: 0.5, reach: 5, color: [1, 0.86, 0.64] });
}

/** Flow Cycle: walls like broken rock lit from above, thirty bikes in rows before a low stage. C: its rectangle. */
export function cycle(L, C) {
  const S = L.solid,
    y = L.y,
    rock = { color: '#a39a90' },
    x = C.x1 - 1.5,
    z = (C.z0 + C.z1) / 2;
  S.slab(oblong(C.x0, 0.02, C.x1, C.z1), y, 'gymrubber', { color: '#34393b' });
  S.slab(oblong(C.x0, 0.02, C.x1, C.z1), L.top - 0.004, 'spatile', { up: false, color: '#23201f' });
  L.wall([C.x0, C.z1], [C.x0, 0.1], { finish: 'rock', ...rock, back: 'paint', backcolor: '#e9e4da' });
  L.wall([C.x1, C.z1], [C.x0, C.z1], { finish: 'rock', ...rock, back: 'slats', backcolor: '#b98f62', holes: [{ from: 1.2, to: 2.4, trim: 'wood', trimcolor: '#7a4626' }] });
  L.wall([C.x1, 0.1], [C.x1, C.z1], { finish: 'rock', ...rock });
  L.wall([C.x0, 0.17], [C.x1, 0.17], { finish: 'rock', ...rock, back: 'dark' });
  S.disc(x, y + 0.24, z, 1.6, 0.24, 'black', { sides: 44, color: '#1b1c1e' });
  const rim = circle(x, z, 1.62, 44);
  rim.forEach((p, i) => S.rod([p[0], y + 0.03, p[1]], [rim[(i + 1) % 44][0], y + 0.03, rim[(i + 1) % 44][1]], 0.014, 'glow', { color: '#3f6cff', sides: 5 }));
  L.pillar(x, z, 1.55, y, y + 0.24);
  L.put('cyclebike', x, z, -PI / 2, { h: 0.24 });
  for (let i = 0; i < 10; i++) L.lamps.push({ kind: 'ball', x: x + Math.cos((i / 10) * PI * 2) * 1.75, y: y + 0.1, z: z + Math.sin((i / 10) * PI * 2) * 1.75, r: 0.05, power: 0.55, reach: 4, color: [0.1, 0.24, 1] });
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) * (0.42 - r * 0.045),
        d = 3 + r * 1.42,
        [px, pz] = [x - Math.cos(a) * d, z + Math.sin(a) * d];
      if (pz > 0.75 && pz < C.z1 - 0.7 && px > C.x0 + 0.7) L.put('cyclebike', px, pz, PI / 2 - a);
    }
  for (const pz of [2.1, C.z1 - 1.9]) {
    S.box(C.x1 - 0.2, y + 1.45, pz - 0.75, C.x1 - 0.1, y + 2.35, pz + 0.75, 'black', { color: '#0f1011' });
    S.quad([C.x1 - 0.203, y + 1.48, pz - 0.72], [C.x1 - 0.203, y + 1.48, pz + 0.72], [C.x1 - 0.203, y + 2.32, pz + 0.72], [C.x1 - 0.203, y + 2.32, pz - 0.72], 'glow', { color: '#1c2a38', lit: false });
  }
  const down = (px, pz, color) => {
    S.disc(px, L.top - 0.02, pz, 0.05, 0.03, 'glow', { color: color[0] > color[2] ? '#ff7a5a' : '#6f9bff' });
    L.lamps.push({ kind: 'spot', x: px, y: L.top - 0.08, z: pz, r: 0.05, power: 2.6, color });
  };
  const red = [1, 0.13, 0.09];
  for (let px = C.x0 + 0.7; px < C.x1 - 0.3; px += 0.95) for (const pz of [0.42, C.z1 - 0.32]) down(px, pz, red);
  for (let pz = 1.2; pz < C.z1 - 0.6; pz += 0.95) for (const px of [C.x0 + 0.34, C.x1 - 0.34]) down(px, pz, red);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) L.lamps.push({ kind: 'beam', x: C.x0 + 2 + i * 2.3, y: L.top - 0.1, z: 2 + j * 2.5, r: 0.05, power: 2.6, color: [0.12, 0.82, 0.76] });
  L.sign(word('Flow Cycle', 56, '#fff0cf'), C.x1 - 3.7, y + 2.55, C.z1 + 0.09, 0, 1.6, 0.34, { glow: true });
  L.marks.cycle = [x - 3, z];
}
