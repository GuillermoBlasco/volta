import { sloop } from '../port/boats/sail.js';

const L = 14.42, B = 4.49;
export const meta = {
  id: 'sail_15', name: 'Blue-water yacht, 49 feet',
  about: 'The side decks slope down to the wheels, so that crew can walk aft without climbing over a bench.',
  kind: 'boat', tints: ['#7d8387', '#26364f', '#a99d88', '#2d3134', '#1f3557', '#4b5a52'],
  hull: { length: L, beam: B, draught: 2.24, height: 20.1, deck: 1.25, stern: [0, 1.38, 6.92], cleats: [[-1.73, 1.48, 6.82], [1.73, 1.48, 6.82], [-0.46, 1.79, -5.85], [0.46, 1.79, -5.85]], fenders: [[-2.18, 1.45, 5.4], [2.18, 1.45, 5.4], [-2.26, 1.55, 1.65], [2.26, 1.55, 1.65], [-1.79, 1.67, -2.1], [1.79, 1.67, -2.1]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .42, platform: .35, sheer: [[0, 1.82], [.45, 1.58], [1, 1.38]], bow: [[-.5, .9], [0, .05], [1.8, 0]], aft: [[0, -.3], [1.4, 0]], teak: true, deckLine: { stern: .92, widest: .66 }, waterLine: { stern: .84, entry: 1.35 }, narrow: .8,
    windows: [{ z0: -3.9, z1: -2.3, low: .95, high: 1.2, round: .25, lean: .25 }, { z0: -.6, z1: 2.4, low: .9, high: 1.16, round: .25, lean: .25 }, { z0: 3.9, z1: 4.7, low: .88, high: 1.1, round: .25, lean: .25 }],
    cockpit: { front: 1.5, half: 1.5, floor: .7, bench: [1.6, 4.3], wheels: [-1.05, 1.05], helm: 5.4, wheel: .45, deep: .6 }, cushions: 0x8a8f94, roof: { front: -4.6, back: 1.55, half: 1.5, high: .5, nose: 3.8, posts: [.5, .68] },
    hatches: [[0, -2.8, .55], [-.55, -.2, .45], [.55, -.2, .45], [0, .75, .5]], foreHatches: [[0, -5.05, .6]], bootHex: 0x33383d, bottom: 0x1f2328,
    rig: { z: -1.25, top: 19.6, r: .112, spreaders: 2, chain: [2.0, 1.6, -.65], stem: [1.95, -6.6], inner: [1.9, -5.3], aft: [1.5, 1.48, 6.7], boom: { y: 3.3, long: 5.0, pack: .38, rise: .2 }, radar: true, genoa: 0xe9e6dc },
    hood: { z0: .4, z1: 2.1, high: 1.05 }, bimini: { z0: 3.4, z1: 6.1, y: 3.35, half: 1.75 }, cove: { y: .2, high: .03 }, raft: [0, 1.7, -2.0], name: 'LLEVANT', flag: 'france', port: 'MARSEILLE',
  });
}
