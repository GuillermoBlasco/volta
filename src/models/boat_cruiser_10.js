import { cruiser, mast } from '../port/boats/motor.js';
import { sofa, table, sunpad, wheel, helmseat, CREAM } from '../port/boats/outfit.js';
import { slab } from '../port/boats/house.js';

const L = 9.95, B = 3.35;
export const meta = {
  id: 'boat_cruiser_10', name: 'Sport cruiser, 10 m',
  about: 'From the pier to the coves of the Garraf in half an hour: a bed below, a sun bed above, and a roof against the August sun.',
  kind: 'boat', tints: ['#f3f3f0', '#1d2733', '#f3f3f0', '#7c858b', '#f3f3f0', '#6d1f22'],
  hull: { length: L, beam: B, draught: 0.9, height: 3.92, deck: 0.85, stern: [0, 0.34, 4.91], cleats: [[-1.35, 0.85, 3.78], [1.35, 0.85, 3.78], [-0.5, 1.65, -4.13], [0.5, 1.65, -4.13]], fenders: [[-1.62, 1.21, 3.12], [1.62, 1.21, 3.12], [-1.65, 1.58, -1.43], [1.65, 1.58, -1.43]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: 1.0, y: .34, stairs: [1] }, sheer: [[0, 1.68], [.35, 1.56], [.7, 1.34], [1, 1.1]], bow: [[-.5, 2.2], [0, 1.6], [.8, .7], [1.68, 0]], aft: [[0, 0], [1.1, -.25]], deckAt: { aft: .85, fore: true, break: .55, step: .07 },
    windows: [{ z0: -2.7, z1: -.4, low: [[-2.7, .9], [-.4, .74]], high: [[-2.7, 1.08], [-.4, 1.02]], round: .7, lean: .35 }], house: { front: -2.9, back: .9, half: 1.3, aftHalf: 1.32, rake: 2.0, y0: 1.2, y1: 2.35, sill: 1.6, sillAft: 1.55, nose: 1.7, posts: [.36], post: .02, tumble: .24, backRake: .3 },
    trunk: { front: -4.0, back: -1.9, half: .85, y0: 1.35, y1: 1.66, nose: 1.1, pad: [-2.95, 1.35, 1.4], hatches: [] }, rail: { to: .46, high: .42 }, fenders: [.5, .78], fenderHex: 0x1d2733,
    above(b, h, { white }) {
      slab(b, { front: -1.05, back: 1.9, half: 1.16, aft: 1.02, nose: .9, square: 2.8, corner: .3 }, 2.44, { thick: .1, soft: .045, hex: white, camber: .05, droop: .08, lights: .9 }); mast(b, [0, 2.46, 1.2], { high: .28, radar: 0, domes: [[-.45, .1, .15]], aerials: [[.7, .2, 1.5]], hex: white });
      sofa(b, [-.35, .86, 2.75], 1.7, .55, { hex: CREAM }); table(b, [-.35, .86, 1.95], .8, .55); sunpad(b, [0, .95, 3.4], 2.1, .95, { hex: CREAM, high: .32 }); wheel(b, [.5, 1.65, .2], .17); helmseat(b, [.5, 1.0, .85], CREAM);
    },
  });
}
