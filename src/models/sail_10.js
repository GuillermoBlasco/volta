import { sloop } from '../port/boats/sail.js';

const L = 10.35, B = 3.4;
export const meta = {
  id: 'sail_10', name: 'Family cruiser of the eighties, 34 feet',
  about: 'Built when berths were cheap: a deep hull, a long keel fin, and an owner who does the varnish in January.',
  kind: 'boat', tints: ['#2f5f8a', '#7a1f24', '#2b5b4a', '#c3b59a', '#22406b', '#4c5257', '#b8862f'],
  hull: { length: L, beam: B, draught: 1.85, height: 14.7, deck: 1, stern: [0, 1.03, 5.15], cleats: [[-0.95, 0.81, 4.87], [0.95, 0.81, 4.87], [-0.44, 1.43, -4.21], [0.44, 1.43, -4.21]], fenders: [[-1.43, 1.27, 3.88], [1.43, 1.27, 3.88], [-1.54, 1.29, -1.47], [1.54, 1.29, -1.47]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .25, sheer: [[0, 1.46], [.5, 1.16], [.8, 1.1], [1, 1.14]], bow: [[-.5, 2.4], [0, 1.35], [.7, .55], [1.46, 0]], aft: [[-.4, -1.7], [.1, -1.0], [1.14, 0]], deckLine: { stern: .6, widest: .56, entry: 2.1 }, waterLine: { stern: .46, widest: .56, entry: 1.7 }, narrow: .82, bulge: .08, boot: [.05, .15], bootHex: 0x22406b, bottom: 0x6a221d, toe: .03, toeHex: 0xa9763f,
    windows: [], cockpit: { front: 1.35, half: .92, floor: .5, bench: [1.45, 3.1], deep: .42, wheels: [0], helm: 3.75, wheel: .48, table: false }, roof: { front: -3.1, back: 1.4, half: 1.12, high: .5, nose: 2.2, square: 2.3, window: [.34, .76], glassTo: .86, posts: [.46, .56, .66, .76] },
    hatches: [[0, -1.9, .5], [0, .15, .4]], foreHatches: [[0, -3.5, .45]], cove: { y: .16, high: .07 },
    rig: { z: -.7, top: 14.2, r: .08, spreaders: 2, chain: [1.42, 1.18, -.35], stem: [1.55, -4.75], aft: [.75, 1.16, 4.95], boom: { y: 2.55, long: 3.7, pack: .27 } },
    hood: { z0: .45, z1: 1.75, high: .85 }, bimini: { z0: 2.3, z1: 4.1, y: 2.75, half: 1.05 }, fenders: [.5, .75], outboard: true, raft: [0, 1.52, -1.0], name: 'LA PEPA', nameColour: '#22406b', port: 'BARCELONA',
  });
}
