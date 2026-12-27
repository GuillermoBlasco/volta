import { cruiser, mast } from '../port/boats/motor.js';
import { sofa, table, sunpad, wheel, helmseat, CREAM } from '../port/boats/outfit.js';
import { slab, lid, plan } from '../port/boats/house.js';

const L = 16.02, B = 4.08;
export const meta = {
  id: 'yacht_hardtop_16', name: 'Sports yacht, 16 m',
  about: 'Low, fast and thirsty: at full speed a boat of this kind burns more than two hundred litres in an hour.',
  kind: 'boat', tints: ['#f3f3f0', '#152238', '#f3f3f0', '#6d757c', '#14181d', '#f3f3f0'],
  hull: { length: L, beam: B, draught: 1.1, height: 4.92, deck: 1.05, stern: [1.5, 1.09, 6.7], cleats: [[-1.6, 1.05, 6.76], [1.6, 1.05, 6.76], [-0.6, 2.07, -6.88], [0.6, 2.07, -6.88]], fenders: [[-1.97, 1.49, 5.36], [1.97, 1.49, 5.36], [-2.05, 1.74, 1.46], [2.05, 1.74, 1.46], [-1.93, 1.97, -2.45], [1.93, 1.97, -2.45]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: 1.35, y: .4, stairs: [1] }, sheer: [[0, 2.1], [.35, 1.95], [.7, 1.66], [1, 1.35]], bow: [[-.5, 2.8], [0, 2.1], [1, .9], [2.1, 0]], aft: [[0, 0], [1.35, -.35]], deckAt: { aft: 1.05, fore: true, break: .68, step: .08 },
    windows: [{ z0: -4.6, z1: -.6, low: [[-4.6, 1.12], [-.6, .88]], high: [[-4.6, 1.34], [-.6, 1.22]], round: .6, lean: .5 }, { z0: .6, z1: 1.5, low: .84, high: 1.12, round: .6, lean: .4 }], rub: .12,
    house: { front: -3.9, back: 2.6, half: 1.62, aftHalf: 1.66, rake: 2.9, y0: 1.5, y1: 3.0, sill: 1.98, sillAft: 1.92, nose: 2.2, posts: [.37], post: .014, tumble: .3, backRake: .6 }, trunk: { front: -6.1, back: -2.6, half: 1.05, y0: 1.7, y1: 2.12, nose: 1.4, pad: [-4.5, 1.7, 1.9], hatches: [] }, rail: { to: .5, high: .5 }, fenders: [.45, .65, .85],
    above(b, h, { white }) {
      slab(b, { front: -1.5, back: 3.9, half: 1.46, aft: 1.3, nose: 1.3, square: 2.8, corner: .4 }, 3.12, { thick: .12, soft: .055, hex: white, camber: .06, droop: .1, lights: 1 }); lid(b, plan({ front: -.6, back: 1.6, half: 1.05, nose: .5, square: 5, corner: .15 }), 3.18, { slot: 'pane', hex: 0x0b0d0f, camber: .02 });
      sofa(b, [-.55, 1.06, 5.0], 2.1, .65, { hex: CREAM, pillows: true }); sofa(b, [-1.25, 1.06, 3.9], 1.3, .55, { turn: -Math.PI / 2, hex: CREAM }); table(b, [-.3, 1.06, 4.0], .9, .7); sunpad(b, [0, 1.2, 6.0], 2.7, 1.25, { hex: CREAM, high: .4 }); wheel(b, [.6, 2.05, .3], .19); helmseat(b, [.6, 1.3, 1.1], CREAM);
      mast(b, [0, 3.16, 2.9], { high: .45, radar: .9, domes: [[-.55, .2, .2]], aerials: [[-.9, .3, 1.8], [.9, .3, 1.8]], hex: white });
    },
  });
}
