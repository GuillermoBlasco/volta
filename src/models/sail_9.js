import { sloop } from '../port/boats/sail.js';

const L = 9.53, B = 2.99;
export const meta = {
  id: 'sail_9', name: 'Small cruising yacht, 30 feet',
  about: 'Nine metres, one mast and four berths: the kind of boat most sailors in this harbour begin with.',
  kind: 'boat', tints: ['#223a63', '#35608a', '#8a1f28', '#5f6a70', '#2b5b4a', '#c3b59a', '#1f2f3f'],
  hull: { length: L, beam: B, draught: 1.88, height: 13.7, deck: 1.02, stern: [0, 1.01, 4.71], cleats: [[-1.33, 1.12, 4.33], [1.33, 1.12, 4.33], [-0.23, 1.35, -3.91], [0.23, 1.35, -3.91]], fenders: [[-1.48, 1.38, 3.44], [1.48, 1.38, 3.44], [-1.18, 1.28, -1.4], [1.18, 1.28, -1.4]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .4, platform: .1, sheer: [[0, 1.36], [.45, 1.2], [1, 1.12]], bow: [[-.5, .8], [0, .14], [1.36, 0]], aft: [[0, -.22], [1.1, 0]], deckLine: { stern: .88, widest: .68 }, waterLine: { stern: .78, entry: 1.35 }, narrow: .78,
    windows: [{ z0: -1.7, z1: -.7, low: .7, high: .88, round: .4, lean: .15 }], cockpit: { front: 1.15, half: .92, floor: .5, bench: [1.2, 3.1], deep: .4, wheels: [0], helm: 3.65, wheel: .4, table: false },
    roof: { front: -2.9, back: 1.2, half: 1.02, high: .42, nose: 2.5 }, hatches: [[0, -1.6, .44]], foreHatches: [[0, -3.1, .48]], bootHex: 0x8a1f28, bottom: 0x7a2420,
    rig: { z: -.72, top: 13.2, r: .072, spreaders: 2, chain: [1.32, 1.22, -.35], stem: [1.5, -4.3], aft: [1.0, 1.2, 4.55], boom: { y: 2.5, long: 3.45, pack: .26 } },
    hood: { z0: .3, z1: 1.55, high: .9 }, fenders: [.5, .75], cove: { y: .14, high: .03 }, outboard: true, name: 'TRAMUNTANA',
  });
}
