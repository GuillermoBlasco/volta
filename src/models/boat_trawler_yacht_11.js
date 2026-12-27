import { cruiser, flybridge } from '../port/boats/motor.js';
import { sofa, table, stairs, raft } from '../port/boats/outfit.js';
import { fin } from '../port/boats/house.js';

const L = 11.29, B = 4.03, NAVY_CUSHION = 0x2b4562;
export const meta = {
  id: 'boat_trawler_yacht_11', name: 'Trawler yacht, 11 m',
  about: 'She borrows her upright wheelhouse and high bow from the fishing boats across the quay, and goes slowly on purpose.',
  kind: 'boat', tints: ['#f1efe6', '#1c2f4a', '#f1efe6', '#2f4f46', '#f1efe6', '#6b7680'],
  hull: { length: L, beam: B, draught: 1.15, height: 6.09, deck: 1, stern: [0, 0.4, 5.59], cleats: [[-1.75, 1.55, 4.84], [1.75, 1.55, 4.84], [-0.68, 2.3, -4.81], [0.68, 2.3, -4.81]], fenders: [[-1.95, 1.6, 3.8], [1.95, 1.6, 3.8], [-2.03, 1.72, 1.06], [2.03, 1.72, 1.06], [-1.95, 1.96, -1.68], [1.95, 1.96, -1.68]] },
};
export function build(k, detail) {
  return cruiser(detail, {
    length: L, beam: B, platform: { long: .85, y: .4, stairs: [1] }, sheer: [[0, 2.42], [.3, 1.98], [.6, 1.68], [1, 1.52]], bow: [[-.5, 1.5], [0, 1.0], [1.2, .3], [2.42, 0]], aft: [[0, 0], [1.5, .05]], deckLine: { entry: 2.7, stern: .92 }, deckAt: { aft: 1.0, fore: true, break: .74, step: .3 }, cap: 'timber', capHex: 0x8a5a30, sprays: [.55], boot: [.06, .2], bootHex: 0x8a2a24, bottom: 0x22384a,
    windows: [{ z0: -2.9, z1: -2.2, low: 1.0, high: 1.35, round: .5 }, { z0: -1.6, z1: -.9, low: .96, high: 1.3, round: .5 }, { z0: .6, z1: 1.3, low: .92, high: 1.24, round: .5 }],
    house: { front: -2.7, back: 2.2, half: 1.5, aftHalf: 1.5, rake: .42, y0: 1.4, y1: 3.2, sill: 2.1, sillAft: 2.1, nose: .75, square: 4, posts: [.1, .24, .36, .5, .64, .78], post: .026, tumble: .1 }, trunk: { front: -4.2, back: -2.4, half: 1.05, y0: 1.7, y1: 2.12, nose: .9, hatches: [[0, -3.4]] }, rail: { to: .7, high: .62 }, fenders: [.45, .65, .85], fenderHex: 0x1c2f4a,
    above(b, h, c) {
      flybridge(b, { y: 3.32, thick: .15, front: -2.5, back: 4.7, half: 1.66, aft: 1.6, nose: 1.0, helm: -.9, helmX: .4, seats: 1.0, open: .7, coaming: [[0, .42], [.34, .5], [.5, .46], [.62, .1], [.8, .08]], railFrom: .5 }, { ...c, cushion: NAVY_CUSHION }); raft(b, [-.9, 3.34, 3.2], 0, .8);
      const z = 1.9; b.add('gel', k.cyl(.045, .065, 2.7, 0xf1efe6, b.far ? 4 : 8, 0, 4.65, z), k.rod([0, 3.9, z], [0, 4.5, z + 2.4], .035, 0xf1efe6, .03, b.far ? 3 : 6), k.box(.9, .05, .05, 0xf1efe6, 0, 5.6, z)); b.add('gel', k.cyl(.24, .26, .2, 0xf4f4f1, b.far ? 6 : 14, 0, 5.05, z - .42), k.box(.12, .05, .5, 0xf1efe6, 0, 4.93, z - .25)); b.add('glow', k.ball(.045, 0xfff4dc, 0, 6.05, z)); for (const s of [-1, 1]) b.add('gel', k.cyl(.045, .045, 1.95, 0xf1efe6, b.far ? 3 : 8, s * 1.42, 2.2, 4.45));
      fin(b, [[2.0, 1.2], [2.5, 1.2], [2.9, 3.2], [2.0, 3.2]], 1.56, { thick: .06 }); sofa(b, [-.3, 1.01, 4.2], 1.9, .55, { hex: NAVY_CUSHION }); table(b, [-.3, 1.01, 3.4], .9, .6); stairs(b, [1.15, 1.01, 3.9], .5, 1.6, 2.25, { open: true });
    },
  });
}
