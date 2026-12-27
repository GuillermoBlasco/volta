import { Boat, pad } from '../port/boats/boat.js';
import { ship, helipad, sternrail } from '../port/boats/ship.js';
import { fin } from '../port/boats/house.js';
import { ensign, rail, edge, dome, aerial, sunpad } from '../port/boats/outfit.js';

const L = 85.1, B = 14.28, W = 0xf1f1ee, F = [3.9, 6.8, 9.7, 12.6, 15.3];
export const meta = {
  id: 'yacht_meridian_a', name: 'Meridian A', vessel: 'meridian-a',
  about: 'Spain froze this yacht in 2022. First she lay at the shipyard, then she was moved here, to Marina Vela.',
  kind: 'boat', hull: { length: L, beam: B, draught: 3.9, height: 24.73, deck: 1.3, stern: [0, 1.25, 42.47], cleats: [[-6.15, 1.26, 39.35], [6.15, 1.26, 39.35], [-2.27, 7.3, -36], [2.27, 7.3, -36]], fenders: [[-6.54, 4.95, 31.6], [6.54, 4.95, 31.6], [-6.81, 4.87, 22.76], [6.81, 4.87, 22.76], [-7.11, 6.5, 13.92], [7.11, 6.5, 13.92], [-7.12, 6.23, 5.08], [7.12, 6.23, 5.08], [-7.05, 6.32, -3.76], [7.05, 6.32, -3.76], [-6.63, 6.38, -12.6], [6.63, 6.38, -12.6]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 38.6, white: W, hull: { sheer: [[0, 7.35], [.3, 7.15], [.5, 7.0], [.58, 6.0], [.68, 4.9], [.9, 4.75], [.955, 3.6], [1, 1.5]], bow: [[-1, 11], [0, 9], [2.5, 4.6], [5, 1.8], [7.4, 0]], deck: { widest: .5, entry: 2.2, stern: .86 }, water: { widest: .56, entry: 1.55, stern: .86 }, flare: [[0, 1.4], [.3, 1.15], [.6, .75], [1, 1]] },
    paint: { side: W, boot: [.16, .5], bootHex: 0x1b2430, bottom: 0x2a3138 }, fore: { t1: .3, drop: .5, slot: 'gel', hex: 0xe4e2da, gear: 1.2 }, main: { t0: .6, t1: .91, y: F[0], cap: 'gel', capHex: W }, shoulder: { t0: .9, thick: 1.0, round: .32 },
    stern: { deckZ: 32.4, deckY: F[0], panel: 4.3, run: 5.9, platform: { y: 1.25, back: L / 2, half: 6.4, thick: .8, hex: 0x1d2128 }, stair: 1.5, inner: 5.35, door: [4.6, 2.5], title: 'MERIDIAN A', port: 'KINGSTOWN', titleHex: '#4a5056', letters: { w: 3.4, h: .5, space: '14px' }, stairHex: 0xd9d7cf, band: 0xe9e9e4, bandHigh: .1, corner: 1.3 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -8, back: 24.5, half: 5.5, aft: 5.2, nose: .4, square: 8 }, sill: .4, head: 2.3, start: .37, posts: [.45, .53, [.6, .02], .68, [.75, .02], .83], post: .008, hex: W, roof: { front: -9, back: 32, half: 6.75, aft: 6.0, nose: .5, square: 8, corner: 5.2, tail: 4 }, thick: .4, soft: .16, coaming: [[0, .8], [.8, .7], [1, .6]], coamingEnd: 1, rails: .7, railing: { h: 1.0 }, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -19.5, back: 18.5, half: 5.9, aft: 5.0, nose: 7.5, square: 2.4 }, rake: 1.6, sill: .75, head: 2.15, posts: [.06, .13, .2, .27, .34, [.42, .04], .5, .56, [.62, .05], .7, .77, .84], post: .008, hex: W, roof: { front: -20.6, back: 26.5, half: 6.6, aft: 5.6, nose: 9, square: 2.3, corner: 5, tail: 4 }, thick: .42, soft: .18, droop: .3, coaming: [[0, .05], [.34, .2], [.46, .75], [.85, .7], [1, .55]], coamingEnd: 1, rails: .72, railing: { h: 1.0 }, seat: 0 },
      { floor: F[2], ceil: F[3], walls: { front: -17.2, back: 12, half: 5.0, aft: 4.3, nose: 6.5, square: 2.4 }, rake: 2.2, sill: .8, head: 2.1, posts: [.07, .14, .21, .28, .36, [.45, .03], .55, .65, .75, .84], post: .008, hex: W, roof: { front: -17.0, back: 20, half: 5.8, aft: 4.9, nose: 8, square: 2.2, corner: 4.3, tail: 3.4 }, thick: .42, soft: .18, droop: .35, coaming: [[0, .02], [.36, .15], [.48, .7], [1, .55]], coamingEnd: 1, rails: .72, railing: { h: 1.0 }, seat: 2 },
      { floor: F[3], ceil: F[4], walls: { front: -7.4, back: 6.5, half: 3.6, aft: 3.2, nose: 4, square: 2.2, corner: .8 }, rake: 1.4, sill: .6, head: 2.1, posts: [.1, .2, .3, .45, .62, .78], post: .01, hex: W, roof: { front: -8.6, back: 14, half: 4.6, aft: 3.6, nose: 6, square: 2.2, corner: 3, tail: 2.6 }, thick: .4, soft: .18, droop: .3, teak: false },
    ],
    mast: { z: 10.6, y0: 15.0, y1: 23.8, foot: [1.5, 2.5], top: [.26, .34], rake: .9, arms: [[17.2, 2.9, [.85], .2, .24], [19.4, 1.9, [.45], -.1, .16], [21.4, 1.2, [], 0, .12]], scanners: [[18.2, -1.7, 2.8, .4], [20.4, -1.2, 2.0, -.4]], whips: [[3.2, 15.4, 7, -3], [-3.2, 15.4, 7, -3]], crown: .4 },
    ports: [{ z0: -23, z1: 21, n: 21, y: 2.25, w: .5, high: .5, groups: 3 }, { z0: -11, z1: -7, n: 2, y: 4.35, w: 1.7, high: 1.25, round: .12 }, { z0: 4, z1: 8, n: 2, y: 3.4, w: 1.7, high: 1.1, round: .12 }],
    lines: [{ y: t => 2.9 + (1 - t) ** 3 * 2.4, r: [.05, .1], slot: 'gel', hex: W, n: 30 }], anchor: [.08, 3.4, 1.3], fenders: [.45, .56, .67, .78],
  });
  fin(b, [[27, 3.0], [20.5, 4.6], [14, 6.5], [6, 7.3], [-6, 7.35], [-6, 6.75], [4, 6.55], [11, 5.6], [15, 4.3], [17.5, 2.9]], [-6, 0, 6, 11, 16, 21, 24, 27].map(z => [z, h.halfAt(h.tAt(z, 4), Math.min(4.4, h.sheerTrue(h.tAt(z, 4)))) + .02]), { thick: .22, hex: W, soft: .07 });
  // round lounge with a small pool before the bridge, landing mark on the bow
  if (!b.far) { b.add('gel', k.cyl(3.5, 3.7, .95, W, 36, 0, 7.05, -22.2)); b.add('teak', k.cyl(1.9, 1.9, .02, 0x997d5e, 28, 0, 7.54, -22.2)); b.add('gel', k.cyl(1.2, 1.25, .3, W, 24, 0, 7.6, -22.2)); b.add('water', k.cyl(1.05, 1.05, .02, 0x3aa0b5, 24, 0, 7.76, -22.2)); for (let i = 0; i < 11; i++) { const a = Math.PI + (i - 5) * .3; sunpad(b, [Math.sin(a) * 2.7, 7.52, -22.2 + Math.cos(a) * 2.7], .72, 1.4, { turn: a, high: .16, head: true, parts: 1 }); } }
  helipad(b, [0, 6.76, -29.5], 2.6, 0xb9b6ac); for (const s of [-1, 1]) { dome(b, [s * 2.6, F[4], 4.4], .95, { foot: .35 }); aerial(b, [s * 4.2, F[3], 16], 6, .3); b.add('gel', b.far ? k.box(1.5, .9, 2.8, W, s * 6.4, F[2] + .9, -9.6) : pad(1.8, .95, 3.2, W, s * 6.3, F[2] + .45, -9.6, { soft: .3 })); }
  rail(b, edge(h, .012, .3, t => h.sheerTrue(t), .12, 16), { h: .6, gap: 1.6, wires: 1 }); sternrail(b, { front: 26, back: 32.2, half: 3.9, nose: .1, square: 20, corner: .4 }, 4.3, { from: .4, gap: 1.2, h: .7 }); ensign(b, [0, 4.3, 32.3], { kind: 'red', long: 1.7, staff: 3.2, lean: .3 });
  return b.done();
}
