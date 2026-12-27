import { Boat, pad } from '../port/boats/boat.js';
import { ship, sternrail } from '../port/boats/ship.js';
import { fin, slab } from '../port/boats/house.js';
import { ensign, rail, edge, aerial, sunpad, sofa } from '../port/boats/outfit.js';

const L = 49, B = 8.8, W = 0xe9e9e6, F = [2.7, 5.3, 7.85, 10.0], DARK = 0x1a1d20;
export const meta = {
  id: 'yacht_49', name: 'Sports superyacht, 49 m',
  about: 'A straight stem, black glass from end to end and an aluminium hull: she is built to make twenty-five knots.',
  kind: 'boat', tints: ['#4b535a', '#eceae5', '#20262c', '#8d9498', '#2a3a4e', '#eceae5'],
  hull: { length: L, beam: B, draught: 2.4, height: 13.5, deck: 1, stern: [0, 0.95, 24.42], cleats: [[-3.86, 0.95, 21.47], [3.86, 0.95, 21.47], [-1.29, 5.34, -21.07], [1.29, 5.34, -21.07]], fenders: [[-4.22, 3.37, 17.12], [4.22, 3.37, 17.12], [-4.36, 3.51, 8.96], [4.36, 3.51, 8.96], [-4.36, 4.16, 0.81], [4.36, 4.16, 0.81], [-3.95, 4.21, -7.35], [3.95, 4.21, -7.35]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 21.6, white: W, hull: { sheer: [[0, 5.4], [.3, 5.15], [.52, 4.95], [.62, 3.6], [.88, 3.3], [.95, 2.3], [1, 1.15]], bow: [[-1, 1.4], [0, .8], [2, .25], [5.4, 0]], deck: { widest: .5, entry: 2.1, stern: .92 }, water: { widest: .6, entry: 1.4, stern: .93 }, flare: [[0, 1.15], [.35, .95], [.7, .8]], knuckle: { y: [[0, 3.6], [.5, 2.6], [1, 1.6]], out: .06 }, stations: 48 },
    paint: { slot: 'hull', side: 0xffffff, boot: [.1, .3], bootHex: DARK, bottom: 0x23282d }, fore: { t1: .3, drop: .7, gear: .8, staff: 1.4 }, main: { t0: .6, t1: .88, y: F[0], cap: 'gel', capHex: W }, shoulder: { t0: .885, thick: .4, round: .1 },
    stern: { deckZ: 17.4, deckY: F[0], panel: 3.0, run: 3.4, platform: { y: .95, back: L / 2, half: 4.0, thick: .55 }, stair: 1.05, inner: 3.6, door: [4.2, 1.7], stairHex: 0xdedcd4, title: 'NÀUTILA', port: 'VALLETTA', titleHex: '#c9cfd3', letters: { w: 2.0, h: .34, space: '18px' }, titleY: .82, band: null, corner: .5 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -10, back: 12.4, half: 3.6, aft: 3.5, nose: .4, square: 8 }, sill: .12, head: 2.2, start: .34, posts: [.45, .56, .67, .78], post: .004, hex: W, roof: { front: -10, back: 18.2, half: 4.2, aft: 3.9, nose: .4, square: 8, corner: .9, tail: .7 }, thick: .28, soft: .08, coaming: [[0, .5], [.55, .75], [.7, .2], [1, .14]], coamingEnd: 1, lean: .16, rails: .7, railing: { glass: true }, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -13.6, back: 8.4, half: 3.6, aft: 3.3, nose: 5.6, square: 2.3 }, rake: 3.0, sill: .4, head: 2.15, posts: [.18, .36, .52, .68, .82], post: .005, hex: W, roof: { front: -11.6, back: 14.2, half: 4.0, aft: 3.5, nose: 6, square: 2.1, corner: .9, tail: .7 }, thick: .28, soft: .08, droop: .3, coaming: [[0, .04], [.34, .3], [.55, .5], [.7, .18], [1, .14]], coamingEnd: 1, lean: .2, rails: .64, railing: { glass: true }, screen: { to: .36, high: .45, rake: 1.1 }, seat: 2 },
    ],
    mast: { z: 5.2, y0: F[3] - .05, y1: 13.2, foot: [.36, 1.2], top: [.14, .4], rake: 1.4, hex: DARK, arms: [[11.5, 1.5, [.55], .1, .16], [12.8, .8, [], 0, .08]], scanners: [[12.2, -1, 2.0, .4]], whips: [[2.7, 8, 5.5, 0], [-2.7, 8, 5.5, 0]] },
    windows: [{ z0: -17.2, z1: -7.4, low: [[-17.2, 3.95], [-7.4, 3.2]], high: [[-17.2, 4.15], [-7.4, 4.25]], round: .4, lean: .6 }, { z0: -6.6, z1: -1.4, low: 1.75, high: 2.45, round: .1, lean: .4 }, { z0: 0, z1: 5.2, low: 1.7, high: 2.4, round: .1, lean: .4 }, { z0: 8, z1: 10.6, low: 1.55, high: 2.1, round: .15, lean: .3 }], anchor: [.05, 2.8, .7], fenders: [.45, .6, .75],
  });
  slab(b, { front: -2.4, back: 8.8, half: 2.8, aft: 2.5, nose: 2.4, square: 2.5, corner: .4 }, F[3], { thick: .18, soft: .07, hex: W, droop: .15, lights: 1.5 }); fin(b, [[4.4, F[2]], [7.4, F[2]], [8.4, 9.88], [6.4, 9.88]], 3.1, { thick: .16, hex: W, lean: .18, foot: F[2] }); fin(b, [[-3.4, F[2] + .3], [-2.9, F[2] + .3], [-1.4, 9.88], [-1.8, 9.88]], 3.0, { thick: .1, hex: DARK, lean: .16, foot: F[2] }); fin(b, [[12.6, 2.9], [14.4, 2.9], [17.4, 5.05], [13.8, 5.05]], 4.0, { thick: .14, hex: W }); fin(b, [[8.6, 5.4], [10, 5.4], [13, 7.6], [10, 7.6]], 3.72, { thick: .12, hex: W });
  if (!b.far) { b.add('gel', pad(2.6, .7, 2.6, W, 0, F[2] + .02, -4.8, { soft: .12 })); b.add('water', k.box(2, .02, 2, 0x3aa0b5, 0, F[2] + .73, -4.8)); b.add('gel', pad(2.6, 1.0, .8, W, 0, F[2], 3.2, { soft: .08 })); sunpad(b, [0, 4.5, -17], 3, 2.4, { high: .4 }); sofa(b, [0, 4.5, -15], 3.2, .85, { turn: Math.PI }); }
  for (const s of [-1, 1]) aerial(b, [s * 2.9, F[2] + .1, 2], 5, .3); rail(b, edge(h, .012, .28, t => h.sheerTrue(t), .1, 12), { h: .32, gap: 1.6, wires: 0 }); sternrail(b, { front: 12, back: 17.2, half: 2.5, nose: .1, square: 20, corner: .3 }, F[0] + .05, { from: .4, gap: 1.2, h: .95 }); ensign(b, [0, 3.0, 17.5], { kind: 'malta', long: 1.3, staff: 2.3, lean: .3 });
  return b.done();
}
