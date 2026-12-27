import { sloop } from '../port/boats/sail.js';

const L = 12.17, B = 3.78;
export const meta = {
  id: 'sail_12_classic', name: 'Performance cruiser of the nineties, 40 feet',
  about: 'Yachts of this class have raced from Barcelona for decades; the teak deck and the narrow stern tell their age.',
  kind: 'boat', tints: ['#f2f2ee', '#101d36', '#f2f2ee', '#12265a', '#6d1620', '#f2f2ee', '#1d3f35'],
  hull: { length: L, beam: B, draught: 2.4, height: 17.9, deck: 1, stern: [0, 0.99, 6.08], cleats: [[-1.15, 0.88, 5.89], [1.15, 0.88, 5.89], [-0.44, 1.39, -4.95], [0.44, 1.39, -4.95]], fenders: [[-1.62, 1.12, 4.64], [1.62, 1.12, 4.64], [-1.91, 1.16, 1.46], [1.91, 1.16, 1.46], [-1.65, 1.28, -1.71], [1.65, 1.28, -1.71]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .3, hullSlot: 'hull', sheer: [[0, 1.42], [.5, 1.16], [.8, 1.08], [1, 1.1]], bow: [[-.5, 2.2], [0, 1.15], [1.42, 0]], aft: [[-.4, -1.6], [.1, -.95], [1.1, 0]], teak: true,
    deckLine: { stern: .64, widest: .58, entry: 2 }, waterLine: { stern: .5, widest: .58, entry: 1.6 }, narrow: .8, bulge: .1, boot: [.05, .13], bootHex: 0xa3242c, bottom: 0x26303a,
    cockpit: { front: 1.6, half: .98, floor: .48, bench: [1.7, 3.5], deep: .42, wheels: [0], helm: 4.35, wheel: .62, table: false }, roof: { front: -3.6, back: 1.65, half: 1.16, high: .4, nose: 3.2, window: [.3, .62], glassTo: .7 },
    hatches: [[0, -1.9, .5], [0, .1, .42]], foreHatches: [[0, -3.95, .5]], cove: { y: .15, high: .03, slot: 'gel', hex: 0xc9a24a },
    rig: { z: -.85, top: 17.4, r: .088, spreaders: 2, chain: [1.55, 1.2, -.5], stem: [1.5, -5.65], aft: [.8, 1.12, 5.85], boom: { y: 2.45, long: 4.9, pack: .27 }, fractional: .07, cover: 0x27406b, coverSlot: 'cloth', strip: 0x27406b, stripSlot: 'cloth' },
    hood: { z0: .85, z1: 1.95, high: .72, slot: 'cloth', hex: 0x27406b }, name: 'XALOC', nameColour: '#c9a24a', fenderHex: 0x27406b, posts: 1.8,
  });
}
