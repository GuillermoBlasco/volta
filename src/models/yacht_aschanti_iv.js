import { sloop } from '../port/boats/sail.js';
import { house, lid, plan } from '../port/boats/house.js';
import { hatch, raft } from '../port/boats/outfit.js';
import { bollard } from '../port/boats/ship.js';

const L = 34.67, B = 6.38, BLACK = 0x101114, VARNISH = 0x6f4527, SPRUCE = 0x9c6d3d;
export const meta = {
  id: 'yacht_aschanti_iv', name: 'Aschanti IV of Vegesack', vessel: 'aschanti-iv',
  about: 'A steel schooner of 1954 with two masts of varnished spruce, among hundreds of boats that were never near a tree.',
  kind: 'boat', hull: { length: L, beam: B, draught: 4.2, height: 33.2, deck: 1.75, stern: [0, 2.2, 17.4], cleats: [[-1.15, 1.5, 16.56], [1.15, 1.5, 16.56], [-0.69, 2.37, -14.43], [0.69, 2.37, -14.43]], fenders: [[-2.17, 2.11, 13.28], [2.17, 2.11, 13.28], [-3.01, 1.95, 7.16], [3.01, 1.95, 7.16], [-3.21, 1.94, 1.04], [3.21, 1.94, 1.04], [-2.67, 2.16, -5.07], [2.67, 2.16, -5.07]] },
};
export function build(k, detail) {
  const wood = { slot: 'timber', hex: SPRUCE, coverSlot: 'cloth', cover: 0xe6dfcb, stripSlot: 'cloth', strip: 0xe6dfcb, genoa: 0xe9e3d2 };
  return sloop(detail, {
    length: L, beam: B, roller: .1, hullSlot: 'gel', side: BLACK, sheer: [[0, 2.8], [.3, 2.15], [.6, 1.85], [1, 2.15]], bow: [[-.7, 7.4], [0, 5.2], [.7, 3.2], [1.6, 1.3], [2.8, 0]], aft: [[-.6, -10], [0, -7.2], [.5, -4.4], [1.1, -1.9], [1.7, -.4], [2.1, 0]], teak: true, toe: .05, bulge: .14, narrow: .84, depth: .6, boot: [.06, .2], bootHex: 0xe9e4d6, bottom: 0x6a221d,
    deckLine: { stern: .4, widest: .56, entry: 1.9 }, waterLine: { stern: .3, widest: .56, entry: 1.6 }, flare: [[0, 1.05], [.5, .5], [1, .9]], cove: { y: .3, high: .045, slot: 'gold', hex: 0xd9a93a },
    cockpit: { front: 9.4, back: 13.4, half: 1.25, floor: 1.2, bench: [9.5, 11.6], deep: .5, wheels: [0], helm: 12.6, wheel: .55, table: false },
    roof: { front: -4.6, back: 1.0, half: 1.35, high: .5, nose: .3, rake: .08, square: 9, hex: VARNISH, slot: 'timber', topHex: 0xe6e0cf, camber: .1, bands: y => [{ from: y + .22, to: y + .42, start: .42, end: .88, posts: [.5, .58, .66, .74, .82], post: .045, inset: .02 }] }, foreHatches: [[0, -11.8, .7], [0, -9.4, .7]], hatches: [], posts: 1.9, fenders: [.4, .52, .64, .76], fenderHex: 0xe9e4d6,
    rig: [{ ...wood, z: -7.6, foot: 2.05, top: 30, r: .17, spreaders: 2, chain: [2.6, 2.1, -7.1], stem: [2.95, -16.6], inner: [2.75, -13.2], boom: { y: 3.5, long: 8.2, pack: .4, rise: .2 }, rake: .02 }, { ...wood, z: 1.75, foot: 2.0, top: 32.7, r: .19, spreaders: 2, chain: [3.0, 1.95, 2.4], stem: [2.2, -6.9], aft: [1.1, 2.15, 16.8], boom: { y: 3.7, long: 15.4, pack: .5, rise: .45 }, rake: .025 }],
    name: 'ASCHANTI IV', port: 'VEGESACK', nameColour: '#d9a93a', nameAt: [0, 1.55], flag: 'red',
    above(b) {
      const W = { front: 5.4, back: 8.9, half: 1.3, nose: .3, square: 9, corner: .06 }; house(b, { y0: 1.8, y1: 3.85, low: W, slot: 'timber', hex: VARNISH, bands: [{ from: 2.85, to: 3.6, start: 0, end: .9, posts: [.12, .24, .36, .5, .64, .78], post: .02 }] }); lid(b, plan({ ...W, front: 5.2, back: 9.2, half: 1.42 }), 3.9, { hex: 0xe6e0cf, camber: .12 }); lid(b, plan({ ...W, front: 5.2, back: 9.2, half: 1.42 }), 3.85, { hex: 0xe6e0cf, down: true });
      hatch(b, [0, 1.95, 3.2], .9, 1.2); raft(b, [0, 2.6, -1.6], 0, .8); b.near('gel', () => [-1, 1].map(s => k.put(k.torus(.32, .07, 0xf0efe9), { at: [s * 1.36, 2.7, 6.6], rot: [0, Math.PI / 2, 0] }))); for (const s of [-1, 1]) bollard(b, [s * .8, 2.35, -14], .7);
    },
  });
}
