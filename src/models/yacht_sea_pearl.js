import { Boat, pad } from '../port/boats/boat.js';
import { ship, sternrail, bollard } from '../port/boats/ship.js';
import { fin, slab } from '../port/boats/house.js';
import { ensign, rail, edge, dome, aerial, name, stairs, strip } from '../port/boats/outfit.js';

const L = 82.48, B = 12.4, W = 0xf3f3f1, F = [4.9, 7.7, 10.5, 13.3, 15.8], BLACK = 0x101214;
export const meta = {
  id: 'yacht_sea_pearl', name: 'Sea Pearl', vessel: 'sea-pearl',
  about: 'One thin black line runs along her white side, dips, and climbs to the deck above, like a stroke of the pen.',
  kind: 'boat', hull: { length: L, beam: B, draught: 3.45, height: 26.52, deck: 1, stern: [0, 0.95, 41.17], cleats: [[-5.09, 0.98, 38.8], [5.09, 0.98, 38.8], [-2.04, 8.89, -34.8], [2.04, 8.89, -34.8]], fenders: [[-5.55, 5.99, 31.2], [5.55, 5.99, 31.2], [-5.93, 6.36, 20.38], [5.93, 6.36, 20.38], [-6.15, 6.78, 9.56], [6.15, 6.78, 9.56], [-6.2, 7.41, -1.26], [6.2, 7.41, -1.26], [-6.1, 7.38, -12.08], [6.1, 7.38, -12.08]] },
};
export function build(k, detail) {
  const line = [[0, 8.35], [.3, 7.35], [.52, 6.5], [.62, 6.35], [.7, 7.0], [.76, 7.75], [1, 7.8]], b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 38.8, white: W, hull: { sheer: [[0, 9.2], [.25, 8.25], [.5, 7.4], [.7, 6.5], [.92, 5.95], [1, 5.5]], bow: [[-1, 11], [0, 9], [3, 4.8], [6, 1.9], [9.2, 0]], aft: [[0, 0], [1.2, 0], [5.6, -1.5]], deck: { widest: .5, entry: 2.25, stern: .84 }, water: { widest: .55, entry: 1.5, stern: .88 }, flare: [[0, 1.55], [.3, 1.2], [.6, .7], [1, .6]] },
    paint: { side: W, boot: [.12, .42], bootHex: 0x23262a, bottom: 0x32373c, transom: .25 }, fore: { t1: .26, drop: .75, slot: 'gel', hex: 0xe4e2da, gear: 1.2 }, main: { t0: .68, t1: 1, y: F[0], cap: 'gel', capHex: W },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -10, back: 23, half: 4.7, aft: 4.6, nose: .4, square: 8 }, sill: .4, head: 2.2, start: .4, posts: [.5, .6, .7, .8], hex: W, roof: { front: -20, back: 32.5, half: 6.1, aft: 5.4, nose: 9, square: 2.2, corner: 4.8, tail: 4 }, thick: .7, soft: .32, coaming: [[0, .1], [.36, .5], [.8, .6], [1, .45]], coamingEnd: 1, rails: .74, railing: { h: 1.0 }, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -21, back: 17.5, half: 5.4, aft: 4.5, nose: 8, square: 2.3 }, rake: 1.5, bands: [{ from: [[0, F[1] + .75], [.34, F[1] + .8], [.62, F[1] + 1.25]], to: [[0, F[1] + 2.0], [.62, F[1] + 2.0]], start: 0, end: .62 }, ], hex: W, roof: { front: -22, back: 25.5, half: 5.95, aft: 5.1, nose: 9.5, square: 2.3, corner: 4.6, tail: 3.7 }, thick: .8, soft: .36, droop: .35, coaming: [[0, .02], [.4, .2], [.52, .6], [1, .45]], coamingEnd: 1, rails: .73, railing: { h: 1.0 }, seat: 3 },
      { floor: F[2], ceil: F[3], walls: { front: -14, back: 10.5, half: 4.6, aft: 3.9, nose: 6.5, square: 2.3 }, rake: 1.7, bands: [{ from: [[0, F[2] + .8], [.34, F[2] + .85], [.66, F[2] + 1.3]], to: F[2] + 2.0, start: 0, end: .66 }], hex: W, roof: { front: -14.8, back: 19, half: 5.2, aft: 4.3, nose: 8, square: 2.2, corner: 3.9, tail: 3 }, thick: .8, soft: .36, droop: .35, coaming: [[0, .02], [.42, .1], [.55, .55], [1, .4]], coamingEnd: 1, rails: .72, railing: { h: 1.0 }, seat: 0 },
    ],
    mast: { z: 6.5, y0: 13.2, y1: 25.6, foot: [1.9, 3.4], top: [.4, .55], rake: 3.6, arms: [[22.4, 2.4, [1.0], .2, .26], [18.4, 2.6, [.7], .2, .26], [24.4, 1.1, [], 0, .12]], scanners: [[19.8, -2.2, 2.8, .4], [23.6, -1.6, 2.0, -.4]], whips: [[3.6, 13.6, 8, -5], [-3.6, 13.6, 8, -5]], crown: .4 },
    ports: [{ z0: -22, z1: 11, n: 13, y: 4.75, w: 1.05, high: .95, round: .14 }, { z0: -20, z1: 23, n: 16, y: 2.4, w: .46, high: .46 }, { z0: 16.6, z1: 19.8, n: 5, y: 4.0, w: .42, high: 1.9, round: .12 }],
    lines: [{ y: t => curveOf(line, t), r: [.035, .3], slot: 'gel', hex: BLACK, t1: .73, n: b.far ? 12 : 44 }], anchor: [.06, 3.1, 1.2], fenders: [.4, .52, .64, .76],
  });
  // the black line climbs from the hull to the bulwark of the deck above and runs on to the stern
  const run = b.far ? 4 : 18; for (const s of [-1, 1]) b.add('gel', k.skin([0, .42].map(d => Array.from({ length: run + 1 }, (_, i) => { const z = 17.5 + i / run * 13, y = 7.15 + .85 * Math.sin(Math.min(1, i / run * 2.2) * Math.PI / 2); return [s * (6.14 - Math.max(0, z - 26) ** 2 * .035 - Math.max(0, 17.5 - z)), y + d * .7, z]; })), BLACK)); fin(b, [[12, 6.6], [17.5, 6.5], [21, 7.7], [16, 7.7]], 5.98, { thick: .16, hex: W, soft: .05 });
  fin(b, [[-4, F[3] - .1], [1.4, 14.7], [6, 15.4], [10.4, 15.2], [13.6, 14.2], [16.4, F[3] - .1]], 2.9, { thick: 1.2, hex: W, lean: .35, foot: F[3], soft: .35 }); b.add('gel', b.far ? k.box(4.8, .5, 7, W, 0, 15.1, 6.4) : pad(5, .8, 8, W, 0, 14.6, 6.4, { soft: .36 })); for (const s of [-1, 1]) dome(b, [s * 1.7, 15.3, 3.4], .8, { foot: .3 });
  // closed stern: broad door, name, platform on the water
  const face = y => h.zAt(1, y) + .25; if (!b.far) { const q = (x, y) => [x, y, face(y) - .25 * (x / 5.2) ** 2 + .02]; for (const p of [[[-4.2, 1.15], [-4.2, 4.3]], [[4.2, 1.15], [4.2, 4.3]], [[-4.2, 4.3], [0, 4.3]], [[0, 4.3], [4.2, 4.3]]]) b.add('gel', k.rod(q(...p[0]), q(...p[1]), .022, BLACK, .022, 4)); for (const x of [-4.7, 4.7]) b.add('chrome', k.put(k.torus(.16, .035, 0xd3d7da), { at: q(x, 4.7), rot: [-.3, 0, 0] })); }
  b.add('gel', k.box(10.1, .16, .06, BLACK, 0, 5.12, face(5.12) + .0)); name(b, [0, 3.0, face(3.0) + .06], 'SEA PEARL', { w: 3.4, h: .85, tilt: -.33, sub: 'GEORGE TOWN', colour: '#3a3f44', space: '12px' });
  slab(b, { front: 38.2, back: L / 2, half: 5.0, aft: 4.8, nose: .05, square: 30, corner: .5 }, .95, { thick: .6, soft: .07, hex: 0x3a3e42, top: { margin: .12 } }); strip(b, [[-4.4, .5, L / 2 + .02], [4.4, .5, L / 2 + .02]], .02, 0x8fd8e6, false); for (const s of [-1, 1]) { bollard(b, [s * 4.5, .96, 40.4], .8); stairs(b, [s * 4.45, .95, 40.3], .8, 1.6, 2.2, { hex: W }); }
  for (const s of [-1, 1]) { b.add('gel', b.far ? k.box(1.4, .8, 2.6, W, s * 5.9, F[1] + .9, -9) : pad(1.6, .9, 3, W, s * 5.9, F[1] + .45, -9, { soft: .3 })); aerial(b, [s * 4.6, F[2], 22], 6, .3); }
  rail(b, edge(h, .012, .24, t => h.sheerTrue(t), .12, 14), { h: .45, gap: 1.8, wires: 0 }); sternrail(b, { front: 28, back: 36.6, half: 5.0, nose: .1, square: 20, corner: 1 }, 5.95, { from: .5, gap: 1.4, h: .45 }); ensign(b, [0, 5.4, 36.9], { kind: 'red', long: 1.7, staff: 3.2, lean: .3 });
  return b.done();
  function curveOf(points, t) { let i = 0; while (i < points.length - 2 && t > points[i + 1][0]) i++; const [a, p] = points[i], [c, q] = points[i + 1], u = Math.max(0, Math.min(1, (t - a) / (c - a))); return p + (q - p) * u * u * (3 - 2 * u); }
}
