import { cruiser, flybridge } from '../port/boats/motor.js';
import { sofa, table, stairs, CREAM } from '../port/boats/outfit.js';
import { fin } from '../port/boats/house.js';

const L = 18.25, B = 5.05;
export const meta = {
  id: 'yacht_fly_18', name: 'Flybridge yacht, 18 m',
  about: 'A flybridge is a second steering place on the roof: the skipper sees over the bow, the guests lie in the sun.',
  kind: 'boat', tints: ['#f4f4f1', '#f4f4f1', '#f4f4f1', '#c9cdd1', '#152138', '#8d9399'],
  hull: { length: L, beam: B, draught: 1.46, height: 7.93, deck: 1.32, stern: [2, 1.36, 7.45], cleats: [[-2.25, 1.65, 7.24], [2.25, 1.65, 7.24], [-0.61, 2.56, -8.1], [0.61, 2.56, -8.1]], fenders: [[-2.43, 1.77, 5.92], [2.43, 1.77, 5.92], [-2.53, 1.99, 1.56], [2.53, 1.99, 1.56], [-2.39, 2.26, -2.8], [2.39, 2.26, -2.8]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: 1.7, y: .42 },
    sheer: [[0, 2.62], [.3, 2.3], [.6, 1.98], [.86, 1.78], [1, 1.62]], bow: [[-.5, 3.2], [0, 2.35], [1.2, .95], [2.62, 0]], aft: [[0, 0], [1.6, -.18]],
    deckAt: { aft: 1.32, fore: true, break: .74, step: .1 },
    windows: [{ z0: -3.4, z1: 1.6, low: [[-3.4, 1.0], [1.6, .84]], high: [[-3.4, 1.42], [1.6, 1.36]], round: .5, lean: .5 }, { z0: -5.6, z1: -4.1, low: 1.12, high: 1.5, round: .5, lean: .5 }, { z0: 2.6, z1: 3.5, low: .9, high: 1.3, round: .5, lean: .5 }],
    house: { front: -4.7, back: 3.6, half: 2.02, aftHalf: 2.08, rake: 2.5, y0: 1.7, y1: 3.5, sill: 2.35, sillAft: 2.05, nose: 2.6, posts: [.34, .6], post: .02, tumble: .26, backRake: .2 },
    trunk: { front: -7.0, back: -3.4, half: 1.35, y0: 2.0, y1: 2.62, nose: 1.6, pad: [-5.0, 1.9, 1.9], hatches: [[0, -6.35]] },
    rail: { to: .6 }, name: 'MESTRAL',
    above(b, h, c) {
      flybridge(b, { y: 3.62, front: -2.7, back: 6.5, half: 2.18, aft: 2.05, helm: -.9, seats: 2.0, lounge: false, top: { y: 5.72, front: -.6, back: 4.6, half: 1.85, fins: [[3.0, 3.9, .9]], roof: true, mast: 3.6 } }, c);
      fin(b, [[3.3, 1.5], [4.5, 1.5], [6.2, 3.5], [4.6, 3.5]], 2.16, { thick: .08, lean: .03, foot: 1.5 });
      sofa(b, [0, 1.33, 6.65], 2.9, .75, { hex: CREAM, pillows: true }); table(b, [0, 1.33, 5.55], 1.5, .8);
      stairs(b, [1.55, 1.33, 6.2], .6, 2.3, 2.25, { open: true });
    },
  });
}
