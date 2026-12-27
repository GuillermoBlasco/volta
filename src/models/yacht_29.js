import { cruiser, flybridge } from '../port/boats/motor.js';
import { sofa, table, stairs, CREAM } from '../port/boats/outfit.js';
import { fin } from '../port/boats/house.js';

const L = 29, B = 6.76;
export const meta = {
  id: 'yacht_29', name: 'Luxury yacht, 29 m',
  about: 'One side deck is higher than the other on some yachts of this size: that wins ten square metres of saloon.',
  kind: 'boat', tints: ['#6f777d', '#f3f3f0', '#2b3238', '#f3f3f0', '#b8bcbd', '#172136'],
  hull: { length: L, beam: B, draught: 1.95, height: 10.71, deck: 1.9, stern: [2.7, 1.94, 12.25], cleats: [[-3.04, 2.43, 12], [3.04, 2.43, 12], [-0.81, 3.92, -12.88], [0.81, 3.92, -12.88]], fenders: [[-3.25, 2.61, 9.76], [3.25, 2.61, 9.76], [-3.35, 2.71, 5.01], [3.35, 2.71, 5.01], [-3.39, 3.23, 0.27], [3.39, 3.23, 0.27], [-3.19, 3.47, -4.48], [3.19, 3.47, -4.48]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: 2.3, y: .6 }, sheer: [[0, 4.0], [.3, 3.6], [.58, 3.15], [.66, 2.75], [.88, 2.6], [1, 2.4]], bow: [[-.6, 3.0], [0, 2.0], [2, .6], [4, 0]], aft: [[0, 0], [2.4, -.2]], deckAt: { aft: 1.9, fore: true, break: .74, step: .25 }, knuckle: { y: [[0, 3.0], [.6, 2.3], [1, 1.7]], out: .05 }, sprays: [.5],
    windows: [{ z0: -7.6, z1: -4.6, low: 1.2, high: 2.05, round: .08, lean: .2 }, { z0: -4.2, z1: -1.2, low: 1.15, high: 2.05, round: .08, lean: .2 }, { z0: .6, z1: 3.6, low: 1.1, high: 2.0, round: .08, lean: .2 }, { z0: 4.0, z1: 6.2, low: 1.1, high: 1.95, round: .08, lean: .2 }],
    house: { front: -8.2, back: 6.2, half: 2.85, aftHalf: 2.9, rake: 2.2, y0: 2.85, y1: 5.0, sill: 3.4, sillAft: 3.0, nose: 3.2, posts: [.12, .24, .36, .5, .64, .78], post: .01, tumble: .18, backRake: .1 }, trunk: { front: -10.9, back: -6.6, half: 1.8, y0: 3.0, y1: 3.75, nose: 2.4, pad: [-9.0, 3.0, 2.1], hatches: [[0, -10.2]] }, rail: { to: .6, high: .8 }, fenders: [.4, .54, .68, .82],
    above(b, h, c) {
      flybridge(b, { y: 5.2, thick: .28, front: -6.4, back: 10.6, half: 3.1, aft: 3.0, helm: -3.4, seats: 1.6, lounge: true, open: .82, coaming: [[0, .55], [.34, .85], [.62, .85], [.78, .3], [.92, .2]], railFrom: .6, top: { y: 7.5, front: -3.6, back: 6.2, half: 2.6, fins: [[4.0, 5.0, 1.2], [-3.6, -2.4, .4]], roof: true, mast: 4.6, gear: { high: .9, radar: 1.9, domes: [[-1.15, .1, .44], [1.15, .1, .44]], aerials: [[-1.6, .3, 3.2], [1.6, .3, 3.2]] } } }, c);
      fin(b, [[5.6, 2.2], [6.9, 2.2], [8.6, 4.95], [6.4, 4.95]], 3.0, { thick: .1, lean: .02, foot: 2.2 }); sofa(b, [0, 1.92, 11.2], 4.0, .9, { hex: CREAM, pillows: true }); table(b, [0, 1.92, 9.4], 2.6, 1.1); for (const s of [-1, 1]) sofa(b, [s * 2.3, 1.92, 9.2], 1.8, .7, { turn: -s * Math.PI / 2, hex: CREAM }); stairs(b, [2.35, 1.92, 9.9], .7, 3.2, 3.2, { open: true });
      if (!b.far) for (const s of [-1, 1]) b.add('gel', k.cyl(.06, .06, 3, 0xf2f1ec, 8, s * 2.75, 3.5, 10.0));
    },
  });
}
