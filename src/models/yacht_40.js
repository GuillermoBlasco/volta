import { Boat, pad } from '../port/boats/boat.js';
import { ship, sternrail } from '../port/boats/ship.js';
import { fin, slab } from '../port/boats/house.js';
import { ensign, rail, edge, aerial, sunpad, sofa } from '../port/boats/outfit.js';

const L = 40.8, B = 8.5, W = 0xf2f1ec, F = [2.5, 5.15, 7.75, 10.0];
export const meta = {
  id: 'yacht_40', name: 'Tri-deck yacht, 41 m',
  about: 'The bulwarks beside the bathing deck fold down into terraces over the water when she lies at anchor.',
  kind: 'boat', tints: ['#f3f3f0', '#1d2a3a', '#f3f3f0', '#7c858b', '#f3f3f0', '#1b2027'],
  hull: { length: L, beam: B, draught: 2.14, height: 13, deck: 1, stern: [0, 0.95, 20.32], cleats: [[-3.77, 0.96, 17.48], [3.77, 0.96, 17.48], [-1.54, 5.07, -16.76], [1.54, 5.07, -16.76]], fenders: [[-4.07, 3.15, 13.92], [4.07, 3.15, 13.92], [-4.22, 3.43, 7.3], [4.22, 3.43, 7.3], [-4.21, 3.74, 0.67], [4.21, 3.74, 0.67], [-3.89, 3.73, -5.95], [3.89, 3.73, -5.95]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 17.6, hull: { sheer: [[0, 5.2], [.25, 4.85], [.5, 4.5], [.6, 3.5], [.86, 3.25], [.93, 2.3], [1, 1.15]], bow: [[-1, 4.6], [0, 3.6], [2, 1.5], [5.2, 0]], deck: { widest: .48, entry: 2.4, stern: .93 }, water: { widest: .58, entry: 1.5, stern: .93 }, flare: [[0, 1.5], [.35, 1.1], [.7, .8]], stations: 46 },
    paint: { slot: 'hull', side: 0xffffff, boot: [.1, .28], bootHex: 0x1d2329, bottom: 0x2a3138 }, fore: { t1: .3, drop: .6, slot: 'gel', gear: .75, staff: 1.5 }, main: { t0: .58, t1: .82, y: F[0], cap: 'gel', capHex: W }, shoulder: { t0: .84, thick: .3, round: .1 },
    stern: { deckZ: 12.4, deckY: F[0], panel: 2.7, run: 3.6, platform: { y: .95, back: L / 2, half: 3.95, thick: .55, taper: .97 }, stair: 1.0, inner: 3.55, stairHex: 0xe4e2db, title: 'AURÈLIA', port: 'BARCELONA', titleHex: '#7d858b', letters: { w: 1.9, h: .34, space: '16px' }, titleY: .7, bandHigh: .1, corner: .6 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -7, back: 8.6, half: 3.5, aft: 3.4, nose: .4, square: 8 }, sill: .2, head: 2.15, start: .36, posts: [.46, .56, .66, .77], roof: { front: -8, back: 13.6, half: 4.1, aft: 3.8, nose: .4, square: 8, corner: 1.6, tail: 1.1 }, thick: .34, soft: .14, coaming: [[0, .6], [.6, .7], [.8, .25], [1, .2]], coamingEnd: 1, rails: .74, railing: { glass: true }, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -10.8, back: 5.6, half: 3.5, aft: 3.2, nose: 4.4, square: 2.5 }, rake: 1.6, sill: .5, head: 2.1, posts: [.12, .24, .36, .48, .6, .72, .83], post: .008, roof: { front: -10.6, back: 10.4, half: 3.95, aft: 3.4, nose: 5.4, square: 2.3, corner: 1.6, tail: 1.2 }, thick: .34, soft: .15, droop: .2, coaming: [[0, .1], [.34, .5], [.6, .6], [.8, .22], [1, .2]], coamingEnd: 1, rails: .7, railing: { glass: true }, screen: { to: .36, high: .4, rake: .8 }, seat: 2 },
    ],
    mast: { z: 3.2, y0: F[3] - .1, y1: 12.7, foot: [.45, .9], top: [.16, .24], rake: .5, arms: [[11.2, 1.6, [.5], .1, .16], [12.2, .9, [], 0, .1]], scanners: [[11.9, -.9, 1.9, .4]], whips: [[2.4, 8, 5, 0], [-2.4, 8, 5, 0]] },
    windows: [{ z0: -13.6, z1: -9.6, low: [[-13.6, 3.3], [-9.6, 2.9]], high: 3.95, round: .2, lean: .3 }, { z0: -9.0, z1: -4.4, low: 1.5, high: 2.35, round: .1, lean: .2 }, { z0: -2.8, z1: 1.8, low: 1.45, high: 2.3, round: .1, lean: .2 }, { z0: 3.4, z1: 5.8, low: 1.45, high: 2.1, round: .15, lean: .2 }], anchor: [.06, 2.7, .7], fenders: [.45, .6, .75],
  });
  slab(b, { front: -2.6, back: 6.4, half: 2.9, aft: 2.6, nose: 2, square: 2.8, corner: .7 }, F[3], { thick: .2, soft: .09, hex: W, camber: .06, lights: 1.4 }); fin(b, [[2.6, F[2]], [4.4, F[2]], [5.2, 9.85], [3.8, 9.85]], 3.2, { thick: .2, lean: .2, foot: F[2], soft: .05 }); fin(b, [[-2.6, F[2] + .5], [-2.0, F[2] + .5], [-1.2, 9.85], [-1.7, 9.85]], 3.1, { thick: .12, lean: .18, foot: F[2] }); fin(b, [[9.4, 2.7], [11.6, 2.7], [13.0, 4.9], [10.2, 4.9]], 3.9, { thick: .16 });
  if (!b.far) { b.add('gel', k.cyl(1.2, 1.3, .7, W, 24, 0, F[2] + .37, -3.6)); b.add('water', k.cyl(1, 1, .02, 0x3aa0b5, 24, 0, F[2] + .74, -3.6)); b.add('gel', pad(2.4, 1.0, .8, W, 0, F[2], 2.4, { soft: .08 })); sunpad(b, [0, 4.35, -13.4], 3, 2.2, { high: .4 }); sofa(b, [0, 4.35, -11.6], 3.2, .8, { turn: Math.PI }); for (const s of [-1, 1]) sunpad(b, [s * 1.6, .97, 18.2], 1.4, 2, { high: .22 }); }
  for (const s of [-1, 1]) aerial(b, [s * 2.8, F[2] + .1, 1], 4.5, .3); rail(b, edge(h, .012, .28, t => h.sheerTrue(t), .1, 12), { h: .5, gap: 1.4, wires: 1 }); sternrail(b, { front: 8, back: 12.2, half: 2.5, nose: .1, square: 20, corner: .3 }, F[0] + .1, { from: .4, gap: 1.2, h: .9 }); ensign(b, [0, 2.7, 12.5], { kind: 'spain', long: 1.2, staff: 2.2, lean: .3 });
  return b.done();
}
