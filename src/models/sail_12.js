import { sloop } from '../port/boats/sail.js';

const L = 12.87, B = 4.18;
export const meta = {
  id: 'sail_12', name: 'Cruising yacht, 40 feet',
  about: 'Two wheels leave the middle of the cockpit free, so that one can walk straight through to the bathing step.',
  kind: 'boat', tints: ['#1f3557', '#26364f', '#7c8288', '#5a1f28', '#b7ab96', '#2d3134', '#235a5e'],
  hull: { length: L, beam: B, draught: 2.17, height: 18.4, deck: 1.2, stern: [0, 1.36, 5.95], cleats: [[-1.55, 1.44, 5.9], [1.55, 1.44, 5.9], [-0.43, 1.6, -5.19], [0.43, 1.6, -5.19]], fenders: [[-2.01, 1.39, 4.72], [2.01, 1.39, 4.72], [-2.11, 1.42, 1.43], [2.11, 1.42, 1.43], [-1.67, 1.5, -1.85], [1.67, 1.5, -1.85]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .42, platform: .5, sheer: [[0, 1.62], [.45, 1.42], [1, 1.34]], bow: [[-.5, .9], [0, .16], [1.6, 0]], aft: [[0, -.25], [1.3, 0]],
    deckLine: { stern: .9, widest: .66 }, waterLine: { stern: .82, entry: 1.35 }, narrow: .8,
    windows: [{ z0: -2.6, z1: -1.2, low: .82, high: 1.06, round: .35, lean: .2 }, { z0: .2, z1: 1.6, low: .78, high: 1.02, round: .35, lean: .2 }, { z0: 3.1, z1: 3.8, low: .78, high: 1.0, round: .35, lean: .2 }],
    cockpit: { front: 1.75, back: 5.9, half: 1.32, floor: .62, open: true, bench: [1.85, 4.05], wheels: [-.92, .92], helm: 4.8, wheel: .42 },
    roof: { front: -4.0, back: 1.8, half: 1.36, high: .46, nose: 3.4 }, hatches: [[0, -2.3, .5], [-.45, .35, .42], [.45, .35, .42]], foreHatches: [[0, -4.35, .55]],
    rig: { z: -1.05, top: 17.9, r: .1, spreaders: 2, chain: [1.86, 1.44, -.55], stem: [1.78, -5.95], aft: [1.35, 1.45, 5.8], boom: { y: 2.95, long: 4.6, pack: .34 } },
    hood: { z0: .75, z1: 2.25, high: .98 }, bimini: { z0: 3.2, z1: 5.5, y: 3.05, half: 1.5 },
    cove: { y: .17, high: .035 }, name: 'GARBÍ', raft: null,
  });
}
