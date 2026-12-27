import { cruiser, flybridge } from '../port/boats/motor.js';
import { sofa, table, stairs, CREAM } from '../port/boats/outfit.js';
import { fin } from '../port/boats/house.js';

const L = 23.64, B = 5.75;
export const meta = {
  id: 'yacht_fly_24', name: 'Flybridge yacht, 24 m',
  about: 'Below twenty-four metres of hull a yacht counts as a pleasure boat, above it as a ship: many builders stop just before.',
  kind: 'boat', tints: ['#f3f3f0', '#f3f3f0', '#aeb4b9', '#27333f', '#f3f3f0', '#5e666d'],
  hull: { length: L, beam: B, draught: 1.77, height: 8.66, deck: 1.6, stern: [2.25, 1.64, 9.85], cleats: [[-2.57, 1.98, 9.62], [2.57, 1.98, 9.62], [-0.69, 3.13, -10.49], [0.69, 3.13, -10.49]], fenders: [[-2.77, 2.13, 7.84], [2.77, 2.13, 7.84], [-2.85, 2.31, 4.01], [2.85, 2.31, 4.01], [-2.89, 2.55, 0.19], [2.89, 2.55, 0.19], [-2.72, 2.79, -3.64], [2.72, 2.79, -3.64]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: 2.0, y: .5 }, sheer: [[0, 3.2], [.3, 2.85], [.62, 2.4], [.86, 2.15], [1, 1.95]], bow: [[-.5, 3.4], [0, 2.4], [1.5, .9], [3.2, 0]], aft: [[0, 0], [1.95, -.2]], deckAt: { aft: 1.6, fore: true, break: .76, step: .12 },
    windows: [{ z0: -4.4, z1: -1.0, low: .95, high: [[-4.4, 1.75], [-1, 1.68]], round: .12, lean: .35 }, { z0: -.5, z1: 2.6, low: .92, high: 1.66, round: .12, lean: .35 }, { z0: -7.6, z1: -5.6, low: [[-7.6, 1.3], [-5.6, 1.15]], high: 1.75, round: .3, lean: .4 }, { z0: 4.0, z1: 5.2, low: .95, high: 1.4, round: .3, lean: .3 }],
    house: { front: -6.6, back: 4.6, half: 2.35, aftHalf: 2.4, rake: 2.5, y0: 2.0, y1: 4.15, sill: 2.72, sillAft: 2.25, nose: 2.9, posts: [.17, .34, .5, .72], post: .014, tumble: .24, backRake: .1 }, trunk: { front: -9.3, back: -5.2, half: 1.7, y0: 2.5, y1: 3.05, nose: 1.8, pad: [-7.3, 2.6, 1.9], hatches: [[0, -8.7]] }, rail: { to: .62, high: .7 }, fenders: [.4, .55, .7, .85], fenderHex: 0xf0efe9,
    above(b, h, c) {
      flybridge(b, { y: 4.3, front: -4.6, back: 8.3, half: 2.55, aft: 2.45, helm: -2.3, seats: 1.6, lounge: true, open: .84, coaming: [[0, .5], [.34, .72], [.62, .72], [.8, .3], [.92, .16]], top: { y: 6.45, front: -2.0, back: 4.8, half: 2.15, fins: [[2.6, 3.4, 1.1], [-1.9, -1.0, .35]], roof: true, mast: 3.6, gear: { radar: 1.6, domes: [[-.95, .1, .34], [.95, .1, .34]] } } }, c);
      fin(b, [[4.3, 1.8], [5.7, 1.8], [7.4, 4.1], [5.2, 4.1]], 2.5, { thick: .09, lean: .03, foot: 1.8 }); sofa(b, [0, 1.61, 8.95], 3.5, .8, { hex: CREAM, pillows: true }); table(b, [0, 1.61, 7.7], 2.0, .95); stairs(b, [1.85, 1.61, 8.2], .65, 2.7, 2.65, { open: true });
    },
  });
}
