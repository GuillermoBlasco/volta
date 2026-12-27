import { sloop } from '../port/boats/sail.js';
import { sofa } from '../port/boats/outfit.js';

const L = 31.41, B = 6.95;
export const meta = {
  id: 'sail_30', name: 'Large sailing yacht, 31 m',
  about: 'Her mast stands more than forty metres above the water, twice as high as the houses of the Barceloneta.',
  kind: 'boat', tints: ['#0f1a2b', '#eceeed', '#5c646b', '#22262a', '#0f1a2b', '#a9b0b3'],
  hull: { length: L, beam: B, draught: 4.5, height: 43, deck: 1.75, stern: [0, 1.86, 15.4], cleats: [[-2.56, 1.33, 14.97], [2.56, 1.33, 14.97], [-0.42, 2.29, -12.5], [0.42, 2.29, -12.5]], fenders: [[-3.1, 1.94, 11.92], [3.1, 1.94, 11.92], [-3.47, 2.02, 6.48], [3.47, 2.02, 6.48], [-3.41, 2.09, 1.03], [3.41, 2.09, 1.03], [-2.76, 2.25, -4.41], [2.76, 2.25, -4.41]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: 2.0, platform: .4, hullSlot: 'hull', sheer: [[0, 2.55], [.45, 2.1], [1, 1.86]], bow: [[-.6, 1.7], [0, .5], [2.5, 0]], aft: [[0, -1.1], [1.9, 0]], teak: true, deckLine: { stern: .78, widest: .6, entry: 1.9 }, waterLine: { stern: .66, entry: 1.4 }, narrow: .82, bulge: .12, depth: .6, boot: [.1, .26], bootHex: 0xe9e9e4, bottom: 0x8a1f22,
    windows: [-7.4, -4.6, -1.8, 1.0, 3.8].map(z => ({ z0: z, z1: z + 1.15, low: 1.1, high: 1.38, round: .5, lean: 0 })),
    cockpit: { front: 1.6, back: 7.4, half: 1.9, floor: 1.15, bench: [1.9, 5.2], wheels: [-1.35, 1.35], helm: 6.4, wheel: .62, deep: .8 }, cushions: 0xd9d2c3, roof: { front: -7.2, back: 1.7, half: 1.95, high: .85, nose: 5.6, window: [.34, .86], glassFrom: .02, glassTo: .88, posts: [.42, .6, .76] },
    hatches: [[0, -4.6, .7], [0, -2.4, .7]], foreHatches: [[0, -9.4, .8], [-.8, -7.9, .5], [.8, -7.9, .5]], posts: 2.3,
    rig: { z: -3.4, top: 42.5, r: .2, spreaders: 4, chain: [3.1, 2.2, -2.7], stem: [2.75, -14.6], inner: [2.6, -11.5], aft: [2.1, 1.95, 14.3], boom: { y: 4.4, long: 11.2, pack: .62, rise: .35 }, hex: 0x1c1f22, cover: 0xd6d4cc, coverSlot: 'cloth', genoa: 0xe4e1d8, strip: 0xd6d4cc, stripSlot: 'cloth', roll: .75 },
    fenders: [.4, .52, .64, .76, .88], cove: { y: .24, high: .04, slot: 'gel', hex: 0xd8dadb }, nameAt: [0, 1.25], name: 'MIGJORN', nameColour: '#d8dadb', flag: 'red', port: 'VALLETTA',
    above(b, h, { top }) {
      b.near('gel', () => k.box(3.2, .12, 1.7, 0xf2f1ec, 0, top + 1.15, 1.6)); if (!b.far) for (const x of [-1.5, 1.5]) b.add('gel', k.rod([x, top - .1, 2.2], [x, top + 1.15, 1.9], .05, 0xf2f1ec, .05, 6));
      sofa(b, [0, 1.92, 9.6], 3.0, .8, { hex: 0xd9d2c3, high: .34 }); if (!b.far) for (const s of [-1, 1]) b.add('cloth', k.box(1.2, .14, 2.4, 0xd9d2c3, s * 1.1, 2.0, 11.4));
    },
  });
}
