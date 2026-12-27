import { Boat, pad } from '../port/boats/boat.js';
import { ship, sternrail } from '../port/boats/ship.js';
import { ensign, rail, edge, aerial } from '../port/boats/outfit.js';

const L = 61, B = 11, W = 0xefefec, F = [3.6, 6.35, 9.1, 11.8, 14.2], BLACK = 0x15171a;
export const meta = {
  id: 'yacht_jubilee', name: 'Jubilee', vessel: 'jubilee',
  about: 'Nine tall black slots in her white bow and a black mast: built at Monnickendam in 2016, she got her new name in June 2026.',
  kind: 'boat', hull: { length: L, beam: B, draught: 3.37, height: 21.74, deck: 1.1, stern: [0, 1, 30.42], cleats: [[-4.72, 1, 28.27], [4.72, 1, 28.27], [-2.12, 8.14, -24.83], [2.12, 8.14, -24.83]], fenders: [[-5.06, 4.57, 22.56], [5.06, 4.57, 22.56], [-5.34, 4.56, 14.73], [5.34, 4.56, 14.73], [-5.49, 5.28, 6.91], [5.49, 5.28, 6.91], [-5.39, 5.53, -0.92], [5.39, 5.53, -0.92], [-4.74, 5.06, -8.75], [4.74, 5.06, -8.75]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 27.8, white: W, hull: { sheer: [[0, 8.5], [.2, 7.75], [.4, 7.2], [.5, 6.9], [.58, 5.6], [.68, 4.6], [.9, 4.35], [.955, 3.2], [1, 1.35]], bow: [[-1, 8], [0, 6.6], [4, 2.9], [8.5, 0]], deck: { widest: .5, entry: 2.3, stern: .86 }, water: { widest: .55, entry: 1.5, stern: .88 }, flare: [[0, 1.6], [.3, 1.25], [.6, .8], [1, 1]] },
    paint: { side: W, boot: [.1, .4], bootHex: BLACK, bottom: 0x2a2f34 }, fore: { t1: .29, drop: .85, gear: 1, staff: .2 }, main: { t0: .56, t1: .9, y: F[0], cap: 'gel', capHex: W }, shoulder: { t0: .89, thick: .7, round: .22 },
    stern: { deckZ: 22.6, deckY: F[0], panel: 4.0, run: 5.1, platform: { y: 1.0, back: L / 2, half: 4.9, thick: .62, hex: W }, stair: 1.25, inner: 4.25, door: [3.8, 2.3], title: 'JUBILEE', port: 'GEORGE TOWN', titleHex: '#2a2e33', letters: { w: 2.5, h: .46, space: '18px' }, stairHex: 0xd9d7cf, band: BLACK, bandHigh: .1, corner: .8 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -6, back: 16, half: 4.1, aft: 3.9, nose: .4, square: 8 }, sill: .35, head: 2.2, start: .38, posts: [.47, .56, .65, .74, .83], hex: W, roof: { front: -8, back: 22.6, half: 5.2, aft: 4.7, nose: .4, square: 8, corner: 4.2, tail: 3 }, thick: .5, soft: .2, coaming: [[0, .6], [.7, .55], [1, .38]], coamingEnd: 1, lean: .22, rails: .7, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -14.6, back: 12, half: 4.6, aft: 3.9, nose: 6, square: 2.3 }, rake: 1.7, sill: .55, head: 2.1, posts: [.12, .24, [.36, .012], .47, .58, .69, .8], post: .006, hex: W, roof: { front: -15.4, back: 18, half: 5.1, aft: 4.4, nose: 7.5, square: 2.2, corner: 3.9, tail: 2.8 }, thick: .55, soft: .22, droop: .4, coaming: [[0, .02], [.36, .2], [.5, .5], [1, .36]], coamingEnd: 1, lean: .22, rails: .7, seat: 1 },
      { floor: F[2], ceil: F[3], walls: { front: -9.4, back: 7.4, half: 3.9, aft: 3.3, nose: 5, square: 2.3 }, rake: 1.7, sill: .55, head: 2.1, posts: [.12, .24, [.36, .012], .5, .64, .78], post: .007, hex: W, roof: { front: -10.4, back: 13.4, half: 4.5, aft: 3.8, nose: 6.5, square: 2.2, corner: 3.4, tail: 2.5 }, thick: .55, soft: .22, droop: .4, coaming: [[0, .02], [.4, .15], [.52, .5], [1, .36]], coamingEnd: 1, lean: .22, rails: .7, seat: 2 },
      { floor: F[3], ceil: F[4], walls: { front: -2.4, back: 4.4, half: 2.5, aft: 2.2, nose: 2.6, square: 2.2, corner: .5 }, rake: 1.0, sill: .5, head: 2.0, posts: [.15, .3, .5, .7], post: .012, hex: W, roof: { front: -4.6, back: 8.6, half: 3.5, aft: 2.9, nose: 4.6, square: 2.2, corner: 2.4, tail: 1.8 }, thick: .42, soft: .18, droop: .35, teak: false },
    ],
    mast: { z: 4.6, y0: 13.9, y1: 20.9, foot: [.75, 1.6], top: [.2, .3], rake: 1.1, hex: BLACK, slot: 'gel', arms: [[16.7, 1.9, [.72], .2, .2], [18.6, 1.2, [], .1, .14]], scanners: [[17.6, -1.3, 2.4, .4], [19.6, -1.0, 1.8, -.4]], whips: [[2.4, 14.2, 6, -1], [-2.4, 14.2, 6, -1]], crown: .36 },
    ports: [{ z0: -13.2, z1: -10.9, n: 3, y: 5.1, w: .5, high: 2.1, round: .08 }, { z0: -9.6, z1: -7.3, n: 3, y: 5.0, w: .5, high: 2.1, round: .08 }, { z0: -6.0, z1: -3.7, n: 3, y: 4.95, w: .5, high: 2.1, round: .08 }, { z0: -14, z1: 16, n: 16, y: 2.0, w: .4, high: .5, groups: 2, round: .4 }],
    windows: [{ z0: -2.6, z1: -1.4, low: 4.5, high: 5.7, round: .5, hex: 0x6a5a40, slot: 'chrome', frame: .06 }], lines: [{ y: t => 2.9 + (1 - t) ** 3 * 3.2, r: [.04, .09], slot: 'gel', hex: W, n: 26 }], anchor: [.075, 2.7, 1.05], fenders: [.45, .58, .7, .82],
  });
  b.add('gel', k.cyl(.05, .08, 6.2, W, b.far ? 4 : 8, 0, h.sheerTrue(.09) + 2.2, h.zAt(.09, 7)), k.box(.9, .05, .05, W, 0, h.sheerTrue(.09) + 4.6, h.zAt(.09, 7))); b.near('pane', () => k.cyl(.95, .95, .04, 0x101316, 24, 0, F[2] + .03, -10.9));
  for (const s of [-1, 1]) { b.add('gel', b.far ? k.box(1.3, .7, 2.2, W, s * 5, F[1] + .9, -5.5) : pad(1.5, .8, 2.5, W, s * 5, F[1] + .5, -5.5, { soft: .26 })); aerial(b, [s * 3.8, F[2], 15], 5, .3); }
  rail(b, edge(h, .012, .27, t => h.sheerTrue(t), .1, 14), { h: .4, gap: 1.6, wires: 0 }); sternrail(b, { front: 17, back: 22.4, half: 3, nose: .1, square: 20, corner: .4 }, 4.0, { from: .4, gap: 1.1, h: .72 }); ensign(b, [0, 4.0, 22.5], { kind: 'red', long: 1.4, staff: 2.6, lean: .3 });
  return b.done();
}
