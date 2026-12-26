import { Level } from './level.mjs';
import { circle, hash, oblong, within } from './kit.mjs';
import { BRIDGE, COLUMNS, DEEP, ESCAPE, FIRMS, FLOORS, LIFTS, STAIRS, TIP, endAt, level } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  WEST = 23.5,
  END = [endAt(DEEP), DEEP];
export const FONT = "font-family='Archivo, Helvetica Neue, Arial, sans-serif'";
export const word = (t, size = 60, fill = '#f4ead8', o = '') =>
  `<text x='50%' y='54%' text-anchor='middle' dominant-baseline='middle' font-size='${size}' font-weight='600' fill='${fill}' ${FONT} ${o}>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
/** The outline of a round-ended room: straight on three sides, a bow towards the city. */
export const bow = (b, k = 0, n = 26) => [
  [b.x0 - k, b.z0 - k],
  ...circle((b.x0 + b.x1) / 2, b.z1, (b.x1 - b.x0) / 2 + k, n, PI, 0, b.end - b.z1 + k),
  [b.x1 + k, b.z0 - k],
];
/** Where the steps of the Town Hall climb through the club floor. */
export const SHAFT = [
  [FLOORS[3].hall.x0 + 0.1, 6.4],
  [FLOORS[3].hall.x1 - 0.1, 6.4],
  [FLOORS[3].hall.x1 - 0.1, 11.45],
  [FLOORS[3].hall.x0 + 0.1, 11.45],
];
const curve = (b, k = 0, n = 26) => circle((b.x0 + b.x1) / 2, b.z1, (b.x1 - b.x0) / 2 + k, n, PI, 0, b.end - b.z1 + k);

/** Floor, ceiling and skin; holes: what is open in the floor, open: what is open in the ceiling. */
export function shell(L, { holes = [], open = [], wood = [] }) {
  const S = L.solid,
    out = [[WEST, 0], [TIP, 0], END, [WEST, DEEP]],
    B = BRIDGE;
  S.slab(out, L.y, 'carpet', { holes: [...holes, ...wood] });
  for (const w of wood) if (!holes.includes(w)) S.slab(w, L.y, 'oakfloor');
  S.slab(out, L.top, 'ceiling', { up: false, holes: open });
  S.slab(oblong(4.6, B.z0, WEST, B.z1), L.y, 'carpet');
  S.slab(oblong(4.6, B.z0, WEST, B.z1), L.top, 'ceiling', { up: false });
  L.facade([WEST, 0], [TIP, 0]);
  if (L.id !== 3) L.facade([TIP, 0], END);
  L.facade(END, [WEST, DEEP]);
  L.facade([WEST, DEEP], [WEST, B.z1], { shut: i => i > 6 });
  L.facade([WEST, B.z0], [WEST, 0], { shut: () => false });
  L.tread(WEST, 0, TIP, DEEP);
  L.tread(17.9, B.z0, WEST, B.z1);
  for (const c of COLUMNS) {
    const dark = L.id === 3 || hash(c.x * 10, c.z) > 0.7;
    S.at(c.x, 0, c.z, 0, q =>
      q.lathe(
        [
          [c.r, L.y],
          [c.r, L.top],
        ],
        dark ? 'dark' : 'white',
        { sides: 24 }
      )
    );
    L.pillar(c.x, c.z, c.r);
  }

  for (const x of [33.1, 41.6, 67.2, 75.7, 84.1]) {
    const z1 = Math.min(DEEP, (TIP - x) / 0.729 - 0.3);
    S.box(x - 0.26, L.top - 0.3, 0.05, x + 0.26, L.top, z1, 'ceiling', { skip: 'Y' });
  }
  for (const [z, r] of [
    [12.3, 0.16],
    [15.4, 0.05],
    [15.6, 0.05],
    [3.9, 0.05],
    [21.6, 0.05],
  ])
    S.rod([27, L.top - 0.42 + r, z], [endAt(z) - 1, L.top - 0.42 + r, z], r, 'ceiling', { sides: r > 0.1 ? 14 : 7 });
}

/** The end of the bridge between the two courts, with its bar. low: only a glass rail towards the courts, as over the hall. */
function bridge(L) {
  const B = BRIDGE,
    low = L.id === 1,
    S = L.solid;
  L.wall([18, B.z1], [18, B.z0], { finish: 'slats' });
  for (const [z, a, b] of [
    [B.z0, 18.05, WEST],
    [B.z1, WEST, 18.05],
  ])
    low ? rail(L, [a, z], [b, z]) : L.facade([a, z], [b, z], { shut: () => false });
  S.box(19.4, L.y + 1.02, B.z0 + 0.12, 22.6, L.y + 1.07, B.z0 + 0.58, 'wood', { color: OAK });
  for (const x of [19.5, 22.5]) S.box(x - 0.03, L.y, B.z0 + 0.15, x + 0.03, L.y + 1.02, B.z0 + 0.55, 'black');
  L.block(21, B.z0 + 0.35, 1.6, 0.24, L.y, L.y + 1.07);
  for (let i = 0; i < 4; i++) L.put('stool', 20.1 + i * 0.62, B.z0 + 0.92, 0);
  for (let i = 0; i < 3; i++) L.downlight(19 + i * 1.9, 13.5, 0.8, 0.12);
}
/** A glass rail with a handrail of oak. */
export function rail(L, a, b, y = L.y, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(l / 1.5)),
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l,
    h = o.h || 1.05;
  L.glass.quad([a[0], y + 0.04, a[1]], [b[0], y + 0.04, b[1]], [b[0], y + h - 0.06, b[1]], [a[0], y + h - 0.06, a[1]], 'gloss', { color: '#e8f4ee' });
  for (let i = 0; i <= n; i++)
    L.solid.rod([a[0] + (ux * l * i) / n, y, a[1] + (uz * l * i) / n], [a[0] + (ux * l * i) / n, y + h, a[1] + (uz * l * i) / n], 0.016, 'white', { color: '#e6e4de' });
  L.solid.rod([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.032, o.finish || 'wood', { color: o.color || '#a8723f', sides: 10 });
  return L.fence(a, b, y, y + h + 0.1);
}

/** Three lifts in a dark timber front, the staircase beside them, and where one is. */
export function lobby(L, name = String(L.id)) {
  const S = L.solid,
    x0 = 27.8,
    x1 = 36.35,
    z = LIFTS[0].door,
    holes = LIFTS.map(l => ({ from: l.x - 0.58 - x0, to: l.x + 0.58 - x0, y1: L.y + 2.2, trim: 'steel' }));
  L.wall([x1, z], [x0, z], {
    holes: holes.map(h => ({ ...h, from: x1 - x0 - h.to, to: x1 - x0 - h.from })),
    finish: 'paint',
    back: 'darkslats',
    thick: 0.16,
    solid: false,
  });
  L.wall([x0, z], [x0, 8.5], { back: 'paint' });
  L.wall([x1, 8.5], [x1, z], { back: 'paint' });
  let at = x0;
  for (const h of holes) {
    L.fence([at, z], [x0 + h.from, z]);
    L.fence([x0 + h.from, z], [x0 + h.to, z], L.y, L.top, { lift: LIFTS[holes.indexOf(h)].id });
    at = x0 + h.to;
  }
  L.fence([at, z], [x1, z]);
  for (const l of LIFTS) {
    const a = l.x - l.w / 2,
      b = l.x + l.w / 2,
      c = l.z - l.d / 2,
      y1 = L.y + 2.7;
    S.wall([a, z - 0.09], [a, c], L.y, y1, 'dark', { lit: false });
    S.wall([a, c], [b, c], L.y, y1, 'dark', { lit: false });
    S.wall([b, c], [b, z - 0.09], L.y, y1, 'dark', { lit: false });
    S.slab(
      [
        [a, c],
        [b, c],
        [b, z - 0.09],
        [a, z - 0.09],
      ],
      y1,
      'dark',
      { up: false, lit: false }
    );
    S.box(l.x + 0.74, L.y + 1.02, z + 0.08, l.x + 0.86, L.y + 1.24, z + 0.1, 'steel', { lit: false });
    S.box(l.x - 0.16, L.y + 2.32, z + 0.08, l.x + 0.16, L.y + 2.46, z + 0.1, 'gloss', { lit: false });
    L.sign(word(name, 70, '#8fd0ff'), l.x, L.y + 2.39, z + 0.103, 0, 0.3, 0.13, { glow: true, fine: 400 });
  }
  return L;
}
function staircase(L) {
  const b = STAIRS;
  L.core(b, 'paint');
  const x = 30.6;
  for (const s of [0, 1]) L.solid.box(x - 0.84 + s * 0.85, L.y, b.z0 - 0.05, x + s * 0.85, L.y + 2.15, b.z0, 'dark', { color: '#5b5f5d', lit: false });
  L.sign(word('Stairs', 62, '#f1e9da'), x, L.y + 2.32, b.z0 - 0.03, PI, 0.5, 0.16, { fine: 320 });
  for (const s of [-1, 1]) L.solid.box(x + s * 0.1 - 0.012, L.y + 0.95, b.z0 - 0.11, x + s * 0.1 + 0.012, L.y + 1.25, b.z0 - 0.05, 'steel', { lit: false });
}

/** Where a lamp under the ceiling may hang: the open floor. */
function lights(L, F, shut) {
  const boxes = [...F.rooms, ...F.cores, ...F.boxes, ...F.booths, STAIRS, { x0: 27.8, x1: 36.4, z0: 8.4, z1: 11 }, { x0: 0, x1: 23.4, z0: 0, z1: 30 }];
  for (let x = 24.8; x < 100; x += 2.35)
    for (let z = 1.5; z < 27; z += 2.35)
      if (
        x < endAt(z) - 1 &&
        !boxes.some(b => x > b.x0 - 0.25 && x < b.x1 + 0.25 && z > b.z0 - 0.25 && z < b.z1 + 0.25) &&
        ![F.wash.ring, ESCAPE, ...shut].some(r => within(r, x, z))
      ) {
        L.put('spot', x, z, 0, { h: L.high - 0.02 });
        L.lamps.push({ kind: 'spot', x, y: L.top - 0.24, z, r: 0.03, power: 0.85, color: [1, 0.85, 0.66] });
      }
}

const cushions = (L, r) => {
  const x = (r.x0 + r.x1) / 2,
    z = (r.z0 + r.z1) / 2;
  L.solid.slab(circle(x, z, 1.05, 30), L.y + 0.012, 'rug', { color: '#b8a58a' });
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.6;
    L.solid.disc(x + Math.sin(a) * 0.62, L.y + 0.13, z + Math.cos(a) * 0.62, 0.27, 0.12, 'fabric', { color: ['#8a4b34', '#c2a679', '#5f6b52', '#a7937b'][i] });
  }
  L.put('snake', r.x1 - 0.35, r.z1 - 0.4);
  L.solid.ball(x, L.y + 0.3, r.z0 + 0.4, 0.16, 'glow', { color: '#ffcf8e' });
  L.lamps.push({ kind: 'ball', x, y: L.y + 0.3, z: r.z0 + 0.4, r: 0.16, power: 1.1, color: [1, 0.7, 0.4] });
};
/** Shelves of oak against a wall from a to b (seen from the right hand). */
export function shelves(L, a, b, y0, y1, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    yaw = Math.atan2(b[1] - a[1], b[0] - a[0]),
    n = Math.max(1, Math.round(l / 0.95)),
    rows = Math.max(2, Math.round((y1 - y0) / 0.4)),
    D = 0.32;
  L.solid.at(a[0], 0, a[1], yaw, q => {
    q.box(0, y0, 0, l, y1, 0.02, 'wood', { color: OAK });
    for (let i = 0; i <= n; i++) q.box((l * i) / n - 0.015, y0, 0.02, (l * i) / n + 0.015, y1, D, 'wood', { color: OAK, lit: false });
    for (let j = 0; j <= rows; j++) q.box(0, y0 + ((y1 - y0) * j) / rows - 0.015, 0.02, l, y0 + ((y1 - y0) * j) / rows + 0.015, D, 'wood', { color: OAK, lit: false });
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        const k = hash(i * 7 + (o.seed || 0), j),
          x = (l * i) / n + 0.04,
          y = y0 + ((y1 - y0) * j) / rows + 0.015,
          w = l / n - 0.08;
        if (k < 0.62) q.box(x, y, 0.1, x + w * (0.45 + k * 0.85), y + 0.25, 0.27, 'books', { lit: false });
        else if (k < 0.78)
          q.at(x + w * 0.5, y, 0.18, 0, v =>
            v.lathe(
              [
                [0.05, 0],
                [0.085, 0.08],
                [0.04, 0.2],
                [0.045, 0.24],
              ],
              'ceramic',
              { color: ['#e8e0d0', '#a75a3c', '#46515a'][i % 3], sides: 14 }
            )
          );
      }
  });
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return L.fences(
    [
      [0, 0],
      [l, 0],
      [l, D],
      [0, D],
    ].map(([p, r]) => [a[0] + p * c - r * s, a[1] + p * s + r * c]),
    y0,
    y1
  );
}

/** Everything of one work floor that the plan lists. */
function fit(L, F) {
  for (const c of F.cores) L.core(c);
  for (const d of F.desks) L.desks(d);
  for (const b of F.booths) L.booth(b);
  for (const b of F.boxes) b.kind === 'core' ? L.core(b, 'slats') : L.row(b);
  for (const r of F.rooms) {
    const skip = [r.z0 < 0.15 && 'n', r.z1 > DEEP - 0.4 && 's', r.x0 < WEST + 0.5 && 'w'].filter(Boolean),
      kind = r.kind;
    L.room(r, { skip, finish: kind === 'library' ? 'paint' : kind === 'haven' ? 'cement' : 'paint', color: kind === 'haven' ? '#a89176' : undefined });
    if (kind === 'meet') L.meeting(r);
    if (kind === 'haven') cushions(L, r);
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0;
    if (/office|library|forum/.test(kind)) {
      const nx = Math.max(1, Math.round(w / 2.6)),
        nz = Math.max(1, Math.round(d / 2.6));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.downlight(r.x0 + ((i + 0.5) * w) / nx, r.z0 + ((j + 0.5) * d) / nz, 1.1, 0.2);
    }
    const s = r.door[0],
      k = r.door[1],
      at = { n: [r.x0 + k * w, r.z0 - 0.07, 0], s: [r.x0 + k * w, r.z1 + 0.07, PI], w: [r.x0 - 0.07, r.z0 + k * d, PI / 2], e: [r.x1 + 0.07, r.z0 + k * d, -PI / 2] }[s],
      off = k > 0.5 ? -0.95 : 0.95,
      firm = FIRMS.find(q => q.level === L.id && q.room === r.name),
      text = firm?.name || r.name;
    if (r.table !== 'duo')
      L.sign(
        word(text, text.length > 12 ? 40 : 52, '#3a3128'),
        at[0] + (s === 'n' || s === 's' ? off : 0),
        L.y + 1.62,
        at[1] + (s === 'e' || s === 'w' ? off : 0),
        at[2] + PI,
        firm ? 1.1 : 0.62,
        firm ? 0.28 : 0.16,
        { fine: 300, color: '#efe6d3' }
      );
  }
  for (const s of F.spots) {
    if (s.kind === 'round') {
      L.put('oaktable', s.x, s.z);
      L.around(s.seats > 4 ? 'armchair' : 'hallchair', s.x, s.z, s.seats > 4 ? 1.15 : 0.85, s.seats, 0.4);
    } else if (s.kind === 'long') {
      L.put('oaklong', s.x, s.z);
      for (let i = 0; i < 5; i++) for (const k of [-1, 1]) L.put('salmonchair', s.x + (i - 2) * 0.48, s.z + k * 0.74, k > 0 ? 0 : PI);
    } else if (s.kind === 'low') {
      L.put('lowround', s.x, s.z);
    } else L.put(s.kind, s.x, s.z, s.yaw + PI);
  }
  L.core({ x0: ESCAPE[0][0] + 0.05, z0: ESCAPE[0][1] + 0.4, x1: ESCAPE[3][0], z1: ESCAPE[4][1] }, 'paint');
  const W = F.wash.ring,
    D = F.wash.door;
  W.forEach((p, i) => {
    const q = W[(i + 1) % W.length];
    if (Math.abs(q[1] - DEEP) < 0.4 && Math.abs(p[1] - DEEP) < 0.4) return;
    if (p[0] > endAt(p[1]) - 0.9 && q[0] > endAt(q[1]) - 0.9) return;
    L.wall(p, q, { finish: 'stonetile', back: 'paint' });
  });
  L.solid.box(D[0][0] - 0.1, L.y, D[0][1], D[0][0] - 0.05, L.y + 2.1, D[1][1], 'wood', { color: OAK, lit: false });
  L.sign(word('WC', 62, '#3a3128'), D[0][0] - 0.07, L.y + 1.6, D[1][1] + 0.35, PI / 2, 0.3, 0.16, { color: '#efe6d3' });
  const green = [
      [38, 14.2, 'ficus'],
      [48.2, 1.2, 'ficus'],
      [46.6, 16.4, 'dracaena'],
      [47.4, 24.6, 'philo'],
      [60.6, 16.9, 'ficus'],
      [60.4, 7.6, 'dracaena'],
      [66.6, 15.7, 'ficus'],
      [67.9, 1.1, 'philo'],
      [76.6, 1.2, 'dracaena'],
      [84.9, 1.1, 'ficus'],
      [93.2, 2.3, 'ficus'],
      [73.2, 15.9, 'dracaena'],
      [80.3, 13.2, 'philo'],
      [24.2, 11.2, 'ficus'],
    ],
    solid = [...F.rooms, ...F.booths, ...F.boxes, ...F.cores];
  for (const [x, z, k] of green) if (!solid.some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) L.put(k, x, z, x);
}
/** A counter with cupboards of oak and a coffee machine; its back to the right hand of whoever walks from a to b. */
export function kitchen(L, a, b, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    yaw = Math.atan2(b[1] - a[1], b[0] - a[0]),
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    P = (x, z) => [a[0] + x * c - z * s, a[1] + x * s + z * c],
    n = Math.max(1, Math.round(l / 0.6));
  L.solid.at(a[0], L.y, a[1], yaw, q => {
    q.box(0, 0.08, 0, l, 0.88, 0.6, 'wood', { color: '#b97f4c' });
    q.box(0, 0, 0.05, l, 0.08, 0.55, 'black');
    q.box(-0.01, 0.88, 0, l + 0.01, 0.92, 0.63, 'marble', { color: '#cfc7b8' });
    for (let i = 1; i < n; i++) q.box((l * i) / n - 0.004, 0.1, 0.6, (l * i) / n + 0.004, 0.86, 0.603, 'black', { lit: false });
    q.quad([0, 0.92, 0.01], [l, 0.92, 0.01], [l, 1.45, 0.01], [0, 1.45, 0.01], 'terracotta', { color: '#b98a6c' });
    if (o.shelf !== false) {
      q.box(0, 1.5, 0, l, 1.53, 0.3, 'wood', { color: OAK });
      q.box(0, 1.92, 0, l, 1.95, 0.3, 'wood', { color: OAK });
      q.box(0.02, 1.47, 0.24, l - 0.02, 1.495, 0.27, 'glow', { color: '#ffdca6', lit: false });
    }
  });
  if (o.shelf !== false) {
    for (let i = 0; i < l / 0.5 - 1; i++) {
      const [x, z] = P(0.4 + i * 0.5, 0.15);
      L.put('cups', x, z, yaw, { h: i % 2 ? 1.53 : 1.95, scale: 0.7 });
    }
    const m = P(l / 2, 0.25);
    L.lamps.push({ kind: 'area', x: m[0], y: L.y + 1.45, z: m[1], w: Math.abs(c) * l * 0.8 + 0.1, d: Math.abs(s) * l * 0.8 + 0.1, power: 1.6, color: [1, 0.8, 0.54] });
  }
  const e = P(l * 0.3, 0.32),
    g = P(l * 0.3 + 0.75, 0.32);
  L.put('espresso', e[0], e[1], yaw + PI, { h: 0.92, scale: 0.8 });
  L.put('grinder', g[0], g[1], yaw + PI, { h: 0.92 });
  const m = P(l / 2, 0.3);
  return L.block(m[0], m[1], l / 2, 0.33, L.y, L.y + 0.95, yaw);
}

export function first() {
  const L = new Level(1),
    F = FLOORS[1],
    O = F.orbit,
    up = FLOORS[2].void,
    ring = bow(O);
  shell(L, { wood: [ring], open: [hollow(up)] });
  bridge(L);
  lobby(L);
  staircase(L);
  fit(L, F);
  lights(L, F, [bow(up)]);

  const k = O.kitchen,
    s = O.store,
    c = O.collect;
  for (const b of [s, c]) {
    L.solid.box(b.x0, L.y, b.z0, b.x1, L.y + 2.25, b.z1, 'slats', { color: '#c08d5c' });
    L.fences(oblong(b.x0, b.z0, b.x1, b.z1), L.y, L.y + 2.25);
  }
  L.sign(word('Collection point', 46, '#f6ead4'), c.x1 + 0.012, L.y + 1.7, (c.z0 + c.z1) / 2, -PI / 2, 1.5, 0.3, { glow: true });
  L.wall([k.x1, k.z1], [k.x1, k.z0], { finish: 'slats', color: '#c08d5c' });
  L.wall([k.x0, k.z0], [k.x1, k.z0], { finish: 'slats', color: '#c08d5c' });
  L.wall([k.x1, k.z1], [k.x0, k.z1], { finish: 'slats', back: 'slats', color: '#c08d5c' });
  kitchen(L, [k.x1 - 0.08, k.z0 + 0.2], [k.x1 - 0.08, k.z1 - 0.2]);
  for (const [i, t] of O.tables.entries()) {
    L.put('oaktable', t.x, t.z);
    L.around(['loopchair', 'salmonchair', 'bluechair'][i % 3], t.x, t.z, 0.84, 4, 0.7);
    if (t.z > 4) {
      L.put('dome', t.x, t.z, 0, { h: 2.35 });
      L.lamps.push({ kind: 'spot', x: t.x, y: L.y + 2.36, z: t.z, r: 0.07, power: 1.8, color: [1, 0.8, 0.55] });
    }
  }
  L.put('oaklong', O.long.x, O.long.z, PI / 2, { scale: [1.32, 1, 1] });
  for (let i = 0; i < 4; i++)
    for (const e of [-1, 1]) L.put(i % 2 ? 'salmonchair' : 'loopchair', O.long.x + e * 0.74, O.long.z + (i - 1.5) * 0.72, e > 0 ? -PI / 2 : PI / 2);
  for (const e of [-1, 1]) {
    L.put('dome', O.long.x, O.long.z + e * 0.9, 0, { h: 2.35 });
    L.lamps.push({ kind: 'spot', x: O.long.x, y: L.y + 2.36, z: O.long.z + e * 0.9, r: 0.07, power: 1.8, color: [1, 0.8, 0.55] });
  }
  L.solid.box(O.bar.x0, L.y + 1.02, 0.16, O.bar.x1, L.y + 1.07, 0.62, 'wood', { color: OAK });
  L.block((O.bar.x0 + O.bar.x1) / 2, 0.4, (O.bar.x1 - O.bar.x0) / 2, 0.24, L.y, L.y + 1.07);
  for (let i = 0; i < 8; i++) L.put('stool', O.bar.x0 + 0.45 + i * 0.74, 0.98, 0);
  flight(L, O.stair, level(2).y);
  const m = (O.x0 + O.x1) / 2;
  L.put('greensofa', m, 13.35, 0);
  L.put('lady', m - 1.9, 13.7, PI / 2 + 0.3);
  L.put('lady', m + 1.9, 13.7, -PI / 2 - 0.3);
  L.put('ficus', m - 3.1, 13);
  L.put('ficus', m + 3.1, 13);
  L.put('sideboard', O.x0 + 0.4, 10.6, PI / 2);
  L.put('tablelamp', O.x0 + 0.4, 10.2, 0, { h: 0.78 });
  for (const x of [O.x0 + 0.4, O.x1 - 0.4]) for (let i = 0; i < 2; i++) L.put('trough', x, 7.4 + i * 0.5, 0);
  const e = F.rooms.find(r => r.name === 'Earthshot');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) L.put('clubchair', e.x0 + 2.3 + i * 0.94, e.z0 + 1.35 + j * 0.6 + (j > 5 ? 0.95 : 0), PI / 2);
  L.solid.box(e.x1 - 0.2, L.y + 0.9, e.z0 + 3.2, e.x1 - 0.12, L.y + 2.6, e.z0 + 6.4, 'black');
  L.solid.quad(
    [e.x1 - 0.203, L.y + 0.95, e.z0 + 3.25],
    [e.x1 - 0.203, L.y + 0.95, e.z0 + 6.35],
    [e.x1 - 0.203, L.y + 2.55, e.z0 + 6.35],
    [e.x1 - 0.203, L.y + 2.55, e.z0 + 3.25],
    'glow',
    { color: '#33505e', lit: false }
  );
  return L;
}
/** The opening in the second floor over the Orbit; its corner where the stairs arrive stays closed. */
const hollow = v => {
  const R = bow(v),
    x = v.x1 - 2.1;
  return [[v.x0, v.z0], ...R.slice(1).filter(p => p[0] < x), [x, 12.75], [x, 10.75], [v.x1, 10.75], [v.x1, v.z0]];
};
/** The white steel flight with oak treads and glass on both sides. */
function flight(L, b, y1) {
  const n = 22,
    run = b.x1 - b.x0,
    w = b.z1 - b.z0,
    z = (b.z0 + b.z1) / 2,
    S = L.solid,
    y = i => L.y + ((y1 - L.y) * i) / n,
    x = i => b.x0 + (run * i) / n;
  for (let i = 0; i < n; i++) S.box(x(i) - 0.02, y(i + 1) - 0.05, b.z0 + 0.08, x(i + 1) + 0.02, y(i + 1), b.z1 - 0.08, 'wood', { color: '#c8a273', lit: false });
  for (const q of [b.z0 + 0.04, b.z1 - 0.04]) {
    S.quad([x(0), L.y, q + 0.03], [x(n), y1 - 0.32, q + 0.03], [x(n), y1 + 0.04, q + 0.03], [x(0), L.y + 0.36, q + 0.03], 'white', { lit: false });
    S.quad([x(n), y1 - 0.32, q - 0.03], [x(0), L.y, q - 0.03], [x(0), L.y + 0.36, q - 0.03], [x(n), y1 + 0.04, q - 0.03], 'white', { lit: false });
    S.quad([x(0), L.y + 0.36, q + 0.03], [x(n), y1 + 0.04, q + 0.03], [x(n), y1 + 0.04, q - 0.03], [x(0), L.y + 0.36, q - 0.03], 'white', { lit: false });
    L.glass.quad([x(0), L.y + 0.38, q], [x(n), y1 + 0.06, q], [x(n), y1 + 1.02, q], [x(0), L.y + 1.3, q], 'gloss', { color: '#e8f4ee' });
    S.rod([x(0), L.y + 1.3, q], [x(n), y1 + 1.02, q], 0.028, 'wood', { color: '#a8723f' });
    for (let i = 0; i < 6; i++) L.fence([b.x0 + (run * i) / 6, q], [b.x0 + (run * (i + 1)) / 6, q], L.y, L.y + 1.1 + ((y1 - L.y) * (i + 1)) / 6);
  }
  L.steps([b.x0, z], [b.x1, z], w - 0.16, L.y, y1);
  L.fence([b.x0 + 3.2, b.z0], [b.x0 + 3.2, b.z1], L.y, L.y + 1.2, { under: true });
}

export function second() {
  const L = new Level(2),
    F = FLOORS[2],
    v = F.void,
    H = hollow(v);
  shell(L, { holes: [H] });
  bridge(L);
  lobby(L);
  staircase(L);
  fit(L, F);
  lights(L, F, []);
  L.voids = [H];

  const O = FLOORS[1].orbit.stair,
    lo = level(1).y + 3.3;
  for (let i = 0; i < H.length; i++) {
    const a = H[i],
      b = H[(i + 1) % H.length],
      gap = a[0] > O.x1 - 0.6 && b[0] > O.x1 - 0.6 && Math.abs(a[0] - b[0]) < 0.1 && Math.max(a[1], b[1]) > O.z1 && Math.min(a[1], b[1]) < O.z0;
    if (gap) {
      L.solid.wall(b, a, lo, L.y, 'slats');
      continue;
    }
    L.solid.wall(b, a, lo, L.y + 1.06, 'slats');
    L.solid.wall(a, b, L.y, L.y + 1.06, 'slats');
    L.fence(a, b, L.y, L.y + 1.2);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.solid.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), q =>
      q.box(-l / 2 - 0.03, L.y + 1.06, -0.07, l / 2 + 0.03, L.y + 1.1, 0.07, 'wood', { color: '#a8723f', lit: false })
    );
  }
  L.put('greensofa', 51.5, 2.2, 0);
  L.put('lady', 53.6, 3.2, -PI / 2);
  L.put('lowtable', 51.5, 3.5);
  L.put('oaktable', 56.6, 2.4);
  L.around('hallchair', 56.6, 2.4, 0.86, 4, 0.3);
  L.put('ficus', 58.6, 3.8);
  L.put('ficus', 49.4, 3.7);

  for (const f of FIRMS.filter(q => q.level === 2)) {
    L.sign(word(f.name, 58, '#fff3df'), f.at.x, L.y + 2.62, 0.55, 0, 2.5, 0.5, { glow: true, fine: 200 });
    L.solid.box(f.at.x - 1.3, L.y + 2.34, 0.5, f.at.x + 1.3, L.y + 2.9, 0.54, 'wood', { color: '#6b4a31', lit: false });
    for (const s of [-1, 1]) L.solid.rod([f.at.x + s * 1.1, L.y + 2.9, 0.52], [f.at.x + s * 1.1, L.top, 0.52], 0.006, 'black', { sides: 4 });
  }
  return L;
}

export function third() {
  const L = new Level(3),
    F = FLOORS[3],
    T = F.hall,
    ring = bow(T),
    up = SHAFT,
    S = L.solid;
  shell(L, { wood: [ring], open: [up] });
  bridge(L);
  lobby(L);
  staircase(L);
  fit(L, F);
  lights(L, F, [ring]);

  for (const t of T.tables) {
    L.put('oaktable', t.x, t.z);
    L.around('bluechair', t.x, t.z, 0.84, 4, 0.78);
  }
  const n = T.rows,
    d = (T.to - T.from) / n,
    h = 0.36,
    X0 = T.x0 + 0.15,
    X1 = T.x1 - 0.15,
    A = T.aisle;
  for (let i = 0; i < n; i++) {
    const z0 = T.from + i * d,
      y = L.y + (i + 1) * h;
    for (const [a, b] of [
      [X0, A.x0],
      [A.x1, X1],
    ]) {
      S.quad([b, y - h, z0], [a, y - h, z0], [a, y, z0], [b, y, z0], 'carpet', { color: '#c9bba3' });
      S.quad([a, y, z0 + d], [b, y, z0 + d], [b, y, z0], [a, y, z0], 'carpet', { color: '#c9bba3' });
      L.tread(a, z0, b, z0 + d, y, 'rubber');
      for (let k = 0; k < 6; k++) L.seats.push({ x: a + 0.45 + (k * (b - a - 0.9)) / 5, z: z0 + d * 0.5, y, yaw: 0, name: 'step', high: h });
    }
    for (const k of [0, 1]) {
      const y1 = y - h + ((k + 1) * h) / 2,
        z = z0 + (k * d) / 2;
      S.quad([A.x1, y1 - h / 2, z], [A.x0, y1 - h / 2, z], [A.x0, y1, z], [A.x1, y1, z], 'carpet', { color: '#c9bba3', lit: false });
      S.quad([A.x0, y1, z + d / 2], [A.x1, y1, z + d / 2], [A.x1, y1, z], [A.x0, y1, z], 'carpet', { color: '#b9a98f', lit: false });
    }
  }
  L.steps([(A.x0 + A.x1) / 2, T.from], [(A.x0 + A.x1) / 2, T.to], A.x1 - A.x0, L.y, L.y + n * h, 'rubber');
  const high = L.y + n * h,
    back = T.to + 0.02,
    roof = level(4).y + level(4).high;
  for (const [x, out] of [
    [X0, -1],
    [X1, 1],
  ]) {
    const P = [
      [T.from, L.y],
      ...Array.from({ length: n }, (_, i) => [
        [T.from + i * d, L.y + (i + 1) * h],
        [T.from + (i + 1) * d, L.y + (i + 1) * h],
      ]).flat(),
      [T.to, L.y],
    ];
    for (let i = 0; i < n; i++) {
      const z0 = T.from + i * d,
        y = L.y + (i + 1) * h;
      out > 0 ? S.wall([x, z0 + d], [x, z0], L.y, y, 'slats') : S.wall([x, z0], [x, z0 + d], L.y, y, 'slats');
      L.fence([x, z0], [x, z0 + d], L.y, y + 1);
    }
    S.pipe(
      P.filter((_, i) => i % 2 === 1).map(([z, y]) => [x, y + 0.95, z]),
      0.025,
      'wood',
      { color: '#a8723f' }
    );
  }
  S.wall([X1, back], [X0, back], high, roof, 'slats', { color: '#c08d5c' });
  L.fence([X0, back], [X1, back], L.y, roof);
  S.box(A.x0 - 0.3, high + 1.5, back - 0.06, A.x1 + 0.3, high + 2.1, back - 0.01, 'gloss', { color: '#2b3a42', lit: false });

  const C = curve(T, 0, 30),
    gap = i => (i >= 5 && i < 8) || (i >= 22 && i < 25);
  let run = [];
  const wall = R => {
    if (R.length < 2) return;
    S.band(R, L.y, L.top, 'white');
    S.band(R.map(([x, z]) => [x + ((T.x0 + T.x1) / 2 - x) * 0.025, z - (z - T.z1) * 0.035]).reverse(), L.y, L.top, 'wood', { color: '#b97f4c' });
    L.fences(R, L.y, L.top, true);
  };
  C.forEach((p, i) => {
    run.push(p);
    if (gap(i)) {
      wall(run);
      S.band([p, C[i + 1]], L.y + 2.25, L.top, 'white', { lit: false });
      S.band([C[i + 1], p], L.y + 2.25, L.top, 'wood', { color: '#b97f4c', lit: false });
      run = [C[i + 1]];
      run = [];
    }
  });
  wall(run);
  S.wall([X0, back + 0.06], [X1, back + 0.06], L.y, L.top, 'terracotta', { color: '#b98a6c' });
  kitchen(L, [T.x0 + 1.6, back + 0.08], [T.x1 - 1.6, back + 0.08]);
  const B = F.bar;
  S.box(B.x0, L.y + 1.02, 0.16, B.x1, L.y + 1.07, 0.6, 'wood', { color: OAK });
  L.block((B.x0 + B.x1) / 2, 0.38, (B.x1 - B.x0) / 2, 0.24, L.y, L.y + 1.07);
  for (let i = 0; i < 9; i++) L.put('stool', B.x0 + 0.5 + i * 0.74, 0.96, 0);
  S.box(T.x1 - 1.9, L.y + 1.0, 0.5, T.x1 - 0.3, L.y + 1.95, 0.56, 'black');
  S.quad([T.x1 - 0.33, L.y + 1.03, 0.565], [T.x1 - 0.33, L.y + 1.92, 0.565], [T.x1 - 1.87, L.y + 1.92, 0.565], [T.x1 - 1.87, L.y + 1.03, 0.565], 'glow', {
    color: '#3c5a6c',
    lit: false,
  });
  for (const x of [T.x0 + 1.7, (T.x0 + T.x1) / 2, T.x1 - 1.7])
    for (const z of [1.4, 3.8]) {
      L.put('dome', x, z, 0, { h: 2.5 });
      L.lamps.push({ kind: 'spot', x, y: L.y + 2.5, z, r: 0.07, power: 1.9, color: [1, 0.8, 0.55] });
    }

  const R = F.rooms.find(r => r.name === 'Bluestar Library');
  shelves(L, [R.x1 - 0.06, R.z0 + 4.2], [R.x1 - 0.06, R.z1 - 0.4], L.y, L.y + 2.6, { seed: 3 });
  L.sign(word('Bluestar Library', 50, '#3a3128'), R.x0 + 4.2, L.y + 2.5, R.z0 - 0.02, PI, 2.2, 0.4, { color: '#efe6d3' });
  const Q = F.corner.ring;
  L.wall(Q[6], Q[0], { finish: 'paint', holes: [] });
  L.screen(Q[0], Q[1], { holes: [{ from: 0.3, to: 1.25, leaf: 1 }] });
  L.screen(Q[1], Q[2], {});
  L.facade(Q[2], END);
  const P = F.balcony;
  L.screen(P[3], P[0], { holes: [{ from: 0.5, to: 1.5, leaf: 1 }] });
  rail(L, P[1], P[2], L.y, { finish: 'steel', color: '#c8cac8' });
  for (const [x, z, a] of [
    [95.2, 1.1, 0.6],
    [96.6, 1.1, -0.5],
    [94.6, 3.1, 2.4],
    [96.1, 3, -2.2],
  ])
    L.put('wicker', x, z, a + PI);
  L.put('mosaictable', 95.9, 2.1);
  return L;
}
