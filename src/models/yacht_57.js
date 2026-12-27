import { Boat, pad } from '../port/boats/boat.js';
import { ship, sternrail } from '../port/boats/ship.js';
import { fin } from '../port/boats/house.js';
import { ensign, rail, edge, aerial, dome } from '../port/boats/outfit.js';

const L = 57.7, B = 10.3, W = 0xf3f2ee, F = [3.3, 6.1, 8.9, 11.6, 13.9];
export const meta = {
  id: 'yacht_57', name: 'Four-deck yacht, 58 m',
  about: 'Thirteen people work on board so that twelve may rest: on a large yacht the crew is always the bigger half.',
  kind: 'boat', tints: ['#f4f3ef', '#141f34', '#f4f3ef', '#51585f', '#f4f3ef', '#15191f'],
  hull: { length: L, beam: B, draught: 3.35, height: 18.8, deck: 1.1, stern: [0, 1.08, 28.83], cleats: [[-4.43, 1.05, 26.2], [4.43, 1.05, 26.2], [-1.95, 7.07, -23.58], [1.95, 7.07, -23.58]], fenders: [[-4.78, 4.26, 20.96], [4.78, 4.26, 20.96], [-5.01, 4.25, 13.62], [5.01, 4.25, 13.62], [-5.15, 4.71, 6.28], [5.15, 4.71, 6.28], [-5.04, 4.91, -1.06], [5.04, 4.91, -1.06], [-4.66, 5.14, -8.4], [4.66, 5.14, -8.4]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 26.2, white: W, hull: { sheer: [[0, 7.3], [.25, 6.7], [.46, 6.3], [.56, 5.2], [.66, 4.3], [.9, 4.05], [.955, 3.0], [1, 1.35]], bow: [[-1, 7], [0, 5.4], [3, 2.3], [7.3, 0]], deck: { widest: .5, entry: 2.25, stern: .87 }, water: { widest: .56, entry: 1.5, stern: .9 }, flare: [[0, 1.5], [.3, 1.2], [.65, .8], [1, 1]] },
    paint: { slot: 'hull', side: 0xffffff, boot: [.12, .36], bootHex: 0x1a2028, bottom: 0x2a3138 }, fore: { t1: .29, drop: .85, gear: 1, staff: 2.2 }, main: { t0: .57, t1: .9, y: F[0], cap: 'timber' }, shoulder: { t0: .885, thick: .65, round: .2 },
    stern: { deckZ: 21.4, deckY: F[0], panel: 3.7, run: 4.7, platform: { y: 1.1, back: L / 2, half: 4.6, thick: .65 }, stair: 1.25, inner: 4.0, door: [4.2, 2.2], stairHex: 0xdedcd4, title: 'HORIZÓ', port: 'VALLETTA', titleHex: '#9aa1a6', letters: { w: 2.4, h: .44, space: '18px' }, titleY: .78, bandHigh: .1, corner: .9 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -7, back: 15.4, half: 4.1, aft: 3.9, nose: .4, square: 8 }, sill: .4, head: 2.2, start: .37, posts: [.45, .53, .61, .69, .77, .85], post: .006, hex: W, roof: { front: -8, back: 21.8, half: 4.9, aft: 4.5, nose: .4, square: 8, corner: 3.6, tail: 2.6 }, thick: .44, soft: .18, coaming: [[0, .75], [.7, .75], [.88, .32], [1, .28]], coamingEnd: 1, lean: .16, rails: .72, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -14.4, back: 11.4, half: 4.4, aft: 3.8, nose: 5.6, square: 2.5 }, rake: 1.9, sill: .65, head: 2.1, posts: [.09, .18, .27, .36, .47, .57, .67, .77, .86], post: .006, hex: W, roof: { front: -14.2, back: 17.2, half: 4.75, aft: 4.1, nose: 6.6, square: 2.3, corner: 3.3, tail: 2.4 }, thick: .46, soft: .2, droop: .3, coaming: [[0, .04], [.36, .25], [.5, .65], [.75, .6], [.9, .28], [1, .26]], coamingEnd: 1, lean: .16, rails: .7, seat: 1 },
      { floor: F[2], ceil: F[3], walls: { front: -9.6, back: 7, half: 3.7, aft: 3.2, nose: 4.6, square: 2.4 }, rake: 1.7, sill: .6, head: 2.05, posts: [.1, .2, .3, .42, .55, .68, .8], post: .007, hex: W, roof: { front: -9.6, back: 12.6, half: 4.15, aft: 3.5, nose: 5.6, square: 2.2, corner: 2.9, tail: 2.1 }, thick: .46, soft: .2, droop: .3, coaming: [[0, .04], [.38, .2], [.52, .55], [.9, .26], [1, .24]], coamingEnd: 1, lean: .16, rails: .7, screen: { to: .36, high: .35, rake: .9 }, seat: 2 },
    ],
    mast: { z: 3.6, y0: F[4] - .3, y1: 18.6, foot: [.9, 1.7], top: [.18, .28], rake: 1.1, arms: [[15.6, 2.2, [.72], .1, .22], [17.2, 1.3, [.36], 0, .13]], scanners: [[16.5, -1.3, 2.5, .4], [18.0, -1.0, 1.8, -.4]], whips: [[3.2, 11.8, 6, 0], [-3.2, 11.8, 6, 0]] },
    ports: [{ z0: -15, z1: 13, n: 16, y: 2.15, w: .46, high: .46, groups: 2 }], windows: [{ z0: -15.5, z1: -11.6, low: 4.35, high: 5.15, round: .15, lean: .2 }, { z0: -10.8, z1: -7.2, low: 4.2, high: 5.05, round: .15, lean: .2 }, { z0: -6.4, z1: -3.2, low: 4.1, high: 4.9, round: .15, lean: .2 }], lines: [{ y: t => 3.1 + (1 - t) ** 3 * 2.4, r: [.05, .11], slot: 'hull', hex: 0xffffff, n: 26 }], anchor: [.07, 2.8, 1], fenders: [.45, .58, .7, .82],
  });
  fin(b, [[-4.4, F[3]], [-1.4, 12.8], [1.4, 13.75], [6.2, 13.9], [8, 13.1], [10, F[3]], [8, F[3]], [6.6, 12.7], [4.8, 13.1], [2, 12.9], [-.6, F[3]]], 2.9, { thick: .45, hex: W, lean: .3, foot: F[3], soft: .14 }); b.add('gel', b.far ? k.box(4.6, .45, 6.4, W, 0, 13.7, 3.8) : pad(5.0, .5, 6.8, W, 0, 13.45, 3.8, { soft: .22 })); for (const s of [-1, 1]) { dome(b, [s * 1.7, 13.9, 1.9], .6, { foot: .2 }); aerial(b, [s * 3.7, F[2], 15], 5, .3); b.add('gel', b.far ? k.box(1.2, .8, 2.2, W, s * 4.7, F[1] + .9, -7.4) : pad(1.4, .8, 2.4, W, s * 4.7, F[1] + .5, -7.4, { soft: .26 })); }
  rail(b, edge(h, .012, .27, t => h.sheerTrue(t), .1, 12), { h: .4, gap: 1.6, wires: 1 }); sternrail(b, { front: 16, back: 21.2, half: 2.9, nose: .1, square: 20, corner: .3 }, 3.7, { from: .4, gap: 1.2, h: .72 }); ensign(b, [0, 3.7, 21.5], { kind: 'malta', long: 1.5, staff: 2.7, lean: .3 });
  return b.done();
}
