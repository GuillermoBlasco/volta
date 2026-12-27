import { cruiser, flybridge } from '../port/boats/motor.js';
import { sofa, table, stairs, CREAM } from '../port/boats/outfit.js';
import { fin } from '../port/boats/house.js';

const L = 13.06, B = 4.1;
export const meta = {
  id: 'yacht_fly_13', name: 'Flybridge boat, 13 m',
  about: 'Two cabins, two engines and a second wheel on the roof: the family yacht of the motorboat piers.',
  kind: 'boat', tints: ['#f3f3f0', '#f3f3f0', '#8d949a', '#f3f3f0', '#1d2a3a', '#c9cdcf'],
  hull: { length: L, beam: B, draught: 1.05, height: 6.76, deck: 1.1, stern: [0, 0.38, 6.47], cleats: [[-1.8, 1.37, 5.28], [1.8, 1.37, 5.28], [-0.6, 2.07, -5.59], [0.6, 2.07, -5.59]], fenders: [[-1.99, 1.48, 4.24], [1.99, 1.48, 4.24], [-2.06, 1.68, 1.14], [2.06, 1.68, 1.14], [-1.98, 1.92, -1.96], [1.98, 1.92, -1.96]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: 1.15, y: .38, stairs: [1] }, sheer: [[0, 2.12], [.35, 1.88], [.7, 1.58], [1, 1.34]], bow: [[-.5, 2.2], [0, 1.6], [1, .6], [2.12, 0]], aft: [[0, 0], [1.3, -.1]], deckAt: { aft: 1.1, fore: true, break: .74, step: .08 },
    windows: [{ z0: -2.9, z1: -.2, low: [[-2.9, .98], [-.2, .84]], high: 1.24, round: .45, lean: .35 }, { z0: 1.0, z1: 2.0, low: .8, high: 1.12, round: .45, lean: .3 }],
    house: { front: -3.4, back: 2.6, half: 1.62, aftHalf: 1.66, rake: 1.9, y0: 1.45, y1: 2.95, sill: 1.95, sillAft: 1.8, nose: 2.0, posts: [.18, .36, .62], post: .018, tumble: .22, backRake: .1 }, trunk: { front: -5.0, back: -2.4, half: 1.1, y0: 1.7, y1: 2.12, nose: 1.3, pad: [-3.6, 1.6, 1.5], hatches: [[0, -4.6]] }, rail: { to: .6, high: .58 }, fenders: [.45, .65, .85], fenderHex: 0xf0efe9,
    above(b, h, c) {
      flybridge(b, { y: 3.06, thick: .16, front: -1.8, back: 4.5, half: 1.72, aft: 1.62, helm: -.5, helmX: .4, seats: 1.55, open: .84, coaming: [[0, .4], [.34, .55], [.62, .5], [.8, .14], [.92, .1]], top: { y: 4.95, front: -.4, back: 2.8, half: 1.45, fins: [[1.7, 2.3, .6]], roof: false, mast: 2.1, gear: { high: .35, radar: .9, domes: [[-.5, .1, .17]], aerials: [[-.9, .2, 1.8], [.9, .2, 1.8]] } } }, c);
      fin(b, [[2.4, 1.3], [3.2, 1.3], [4.2, 2.95], [2.9, 2.95]], 1.7, { thick: .07, lean: .02, foot: 1.3 }); sofa(b, [-.3, 1.11, 4.75], 2.0, .6, { hex: CREAM, pillows: true }); table(b, [-.3, 1.11, 3.85], 1.0, .65); stairs(b, [1.25, 1.11, 4.3], .5, 1.8, 1.9, { open: true });
    },
  });
}
