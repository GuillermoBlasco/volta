import { sloop } from '../port/boats/sail.js';
import { slab } from '../port/boats/house.js';
import { sofa, dome, strip, table } from '../port/boats/outfit.js';

const L = 49.9, B = 10.25, BLUE = 0x17348a, DARK = 0x14171b;
export const meta = {
  id: 'yacht_better_place', name: 'Better Place', vessel: 'better-place',
  about: 'Her black carbon mast measures 67.5 metres, a third more than the whole boat is long.',
  kind: 'boat', hull: { length: L, beam: B, draught: 6.5, height: 68.5, deck: 2.1, stern: [0, 2.35, 24.95], cleats: [[-3.99, 2.4, 24.91], [3.99, 2.4, 24.91], [-1.1, 2.9, -21.35], [1.1, 2.9, -21.35]], fenders: [[-4.73, 2.4, 19.68], [4.73, 2.4, 19.68], [-5.05, 2.46, 12.92], [5.05, 2.46, 12.92], [-5.16, 2.53, 6.17], [5.16, 2.53, 6.17], [-4.93, 2.61, -0.59], [4.93, 2.61, -0.59], [-4.28, 2.71, -7.35], [4.28, 2.71, -7.35]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .15, platform: 0, hullSlot: 'gel', side: BLUE, white: 0x565a5f, sheer: [[0, 2.95], [.5, 2.55], [1, 2.3]], bow: [[-.8, .5], [0, .12], [2.9, 0]], aft: [[0, -.5], [2.3, 0]], teak: true, toe: .035, bulge: .1, narrow: .86, depth: .9, boot: [.1, .2], bootHex: DARK, bottom: DARK,
    deckLine: { stern: .84, widest: .6, entry: 1.9 }, waterLine: { stern: .78, widest: .62, entry: 1.4 }, flare: [[0, 1.05], [.5, .5], [1, .5]],
    cockpit: { front: 7.6, back: 18.2, half: 3.1, floor: 1.35, bench: [8.2, 14.2], deep: 1.0, wheels: [-2.1, 2.1], helm: 16.4, wheel: .72, table: false }, cushions: 0x7d8186,
    roof: { front: -3.6, back: 7.4, half: 2.75, high: 1.0, nose: 4.6, rake: 1.5, hex: DARK, topHex: 0x1d1f24, camber: .22, bands: y => [{ from: y + .22, to: y + .86, start: 0, end: .9, posts: [.16, .34, .5, .66, .8], post: .006, hex: 0x0f1215 }] },
    hatches: [], foreHatches: [[0, -17.5, 1.1], [-1.2, -12.5, .8], [1.2, -12.5, .8], [-1.4, -8.6, .8], [1.4, -8.6, .8]], posts: 2.6, fenders: [.38, .5, .62, .74, .86], fenderHex: DARK,
    rig: { z: -4.4, foot: 2.75, top: 68, r: .36, spreaders: 4, chain: [4.6, 2.7, -3.4], stem: [3.1, -24.2], inner: [3.0, -19.5], aft: [3.2, 2.4, 23.6], boom: { y: 5.6, long: 19, pack: .95, rise: .7 }, hex: 0x15171a, cover: 0x9ea2a4, coverSlot: 'cloth', genoa: 0xc9c9c4, strip: 0x2a2d31, stripSlot: 'cloth', roll: .62 }, flag: 'red',
    name: 'BETTER PLACE', port: 'VALLETTA', nameColour: '#d9dde2', nameAt: [0, 1.5], raft: null,
    above(b, h, { top }) {
      slab(b, { front: 4.6, back: 10.4, half: 2.7, nose: .8, square: 5, corner: .5 }, top + 1.35, { thick: .14, soft: .06, hex: 0x1d1f24, lights: 1.4 }); for (const s of [-1, 1]) for (const z of [6.2, 9.6]) b.add('gel', k.rod([s * 2.45, 2.3, z], [s * 2.45, top + 1.25, z], .05, DARK, .05, b.far ? 3 : 7));
      sofa(b, [0, 2.36, 20.6], 4.4, 1.1, { hex: 0x7d8186, base: BLUE, high: .36 }); for (const s of [-1, 1]) { table(b, [s * 1.15, 1.37, 11.2], 1.0, 2.4, { hex: 0x4a4e52 }); b.add('gel', k.box(1.0, .1, .12, 0x15171a, s * .6, 20.4, -4.3)); dome(b, [s * 1.1, 20.4, -4.3], .55, { hex: 0x24282c, foot: .1 }); }
      strip(b, [[h.halfAt(.6, 2.5) + .01, 2.34, h.zAt(.6, 2.4)], [h.halfAt(.98, 2.3) + .01, 2.2, h.zAt(.98, 2.3)]], .012);
    },
  });
}
