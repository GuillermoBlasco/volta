import { cruiser, mast } from '../port/boats/motor.js';
import { sofa, table, sunpad, CREAM } from '../port/boats/outfit.js';
import { slab, lid, plan, fin } from '../port/boats/house.js';

const L = 23.25, B = 5.75, SILVER = 0xb9bec2;
export const meta = {
  id: 'yacht_hardtop_23', name: 'Hardtop yacht, 23 m',
  about: 'Mahogany, chrome and a long dark flank: the Italian sports yacht keeps the manners of the runabouts of the fifties.',
  kind: 'boat', tints: ['#3a4248', '#15191e', '#5b2a22', '#182536', '#8b9296', '#2c3a34'],
  hull: { length: L, beam: B, draught: 1.8, height: 6.32, deck: 1.45, stern: [2.2, 1.49, 9.7], cleats: [[-2.24, 1.45, 9.77], [2.24, 1.45, 9.77], [-0.68, 2.96, -10.33], [0.68, 2.96, -10.33]], fenders: [[-2.73, 1.93, 7.76], [2.73, 1.93, 7.76], [-2.84, 2.29, 3.97], [2.84, 2.29, 3.97], [-2.87, 2.53, 0.18], [2.87, 2.53, 0.18], [-2.63, 2.64, -3.61], [2.63, 2.64, -3.61]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, white: SILVER, platform: { long: 1.95, y: .45, stairs: [-1, 1] }, sheer: [[0, 3.0], [.35, 2.75], [.7, 2.35], [1, 1.8]], bow: [[-.5, 4], [0, 3.1], [1.2, 1.6], [3, 0]], aft: [[0, 0], [1.8, -.5]], deckAt: { aft: 1.45, fore: true, break: .7, step: .1 }, cap: 'chrome', capHex: 0xd3d7da, foredeckTeak: true,
    windows: [{ z0: -6.4, z1: 1.8, low: [[-6.4, 1.62], [1.8, 1.12]], high: [[-6.4, 1.9], [-2, 1.92], [1.8, 1.72]], round: .8, lean: .6 }, { z0: 3.2, z1: 5.6, low: 1.08, high: 1.5, round: .6, lean: .5 }], rub: .16, knuckle: { y: [[0, 2.2], [1, .95]], out: .05 },
    house: { front: -5.4, back: 4.4, half: 2.3, aftHalf: 2.3, rake: 3.6, y0: 2.2, y1: 3.95, sill: 2.7, sillAft: 2.62, nose: 3.0, posts: [.36, .66], post: .016, tumble: .36, backRake: .8, hex: SILVER }, trunk: { front: -8.6, back: -4.0, half: 1.5, y0: 2.4, y1: 2.95, nose: 1.9, pad: [-6.4, 2.3, 2.3], hatches: [[0, -8.0]] }, rail: { to: .4, high: .45 }, fenders: [.4, .55, .7, .85], fenderHex: 0x15181b,
    above(b) {
      slab(b, { front: -1.9, back: 6.4, half: 2.12, aft: 1.95, nose: 1.8, square: 2.7, corner: .5 }, 4.1, { thick: .15, soft: .065, hex: SILVER, camber: .08, droop: .12, lights: 1.2 }); lid(b, plan({ front: -.4, back: 2.6, half: 1.5, nose: .5, square: 5, corner: .2 }), 4.19, { slot: 'pane', hex: 0x0b0d0f, camber: .02 }); fin(b, [[4.6, 2.2], [6.2, 2.0], [6.5, 3.98], [5.2, 3.98]], 2.16, { thick: .09, hex: SILVER, lean: .05, foot: 2 });
      sunpad(b, [0, 4.12, 4.6], 2.8, 1.8, { hex: 0xb7a489, high: .16 }); sofa(b, [0, 1.46, 7.0], 3.0, .75, { hex: CREAM, pillows: 0x3a2a20 }); sofa(b, [-1.9, 1.46, 5.8], 1.7, .65, { turn: -Math.PI / 2, hex: CREAM }); table(b, [0, 1.46, 5.9], 1.6, .9); sunpad(b, [0, 1.6, 8.6], 3.6, 1.7, { hex: 0xb7a489, high: .45 }); mast(b, [0, 4.16, 5.6], { high: .5, radar: 1.2, domes: [[-.7, 0, .26], [.7, 0, .26]], hex: SILVER });
    },
  });
}
