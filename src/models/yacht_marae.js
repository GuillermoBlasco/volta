import { sloop } from '../port/boats/sail.js';
import { house, lid, plan } from '../port/boats/house.js';
import { dome } from '../port/boats/outfit.js';
import { strake } from '../port/boats/hull.js';

const L = 32.92, B = 7.98, BLUE = 0x0f1629, CREAM = 0xeee8d6;
export const meta = {
  id: 'yacht_marae', name: 'Marae', vessel: 'marae',
  about: 'Long overhangs, a varnished rail and a cream mast of 47 metres: a sloop from New Zealand that looks older than she is.',
  kind: 'boat', hull: { length: L, beam: B, draught: 2.4, height: 47.7, deck: 2.1, stern: [0, 2.63, 16.46], cleats: [[-1.62, 2.66, 15.8], [1.62, 2.66, 15.8], [-0.95, 2.98, -13.5], [0.95, 2.98, -13.5]], fenders: [[-3.5, 2.5, 10], [3.5, 2.5, 10], [-4.04, 2.43, 3], [4.04, 2.43, 3], [-3.45, 2.63, -5], [3.45, 2.63, -5]] },
};
export function build(k, detail) {
  return sloop(detail, {
    length: L, beam: B, roller: .25, hullSlot: 'gel', side: BLUE, white: CREAM, sheer: [[0, 3.1], [.35, 2.55], [.65, 2.35], [1, 2.6]], bow: [[-.6, 6], [0, 4.1], [.8, 2.4], [1.8, .9], [3.1, 0]], aft: [[-.5, -5.4], [0, -3.8], [.8, -2.2], [1.7, -.8], [2.5, 0]], teak: true, toe: .055, bulge: .2, narrow: .86, depth: .7, boot: [.1, .3], bootHex: 0xb0232a, bottom: 0x8a1f22,
    deckLine: { stern: .46, widest: .56, entry: 2.1 }, waterLine: { stern: .36, widest: .56, entry: 1.7 }, flare: [[0, 1.05], [.5, .55], [1, .9]], cove: { y: .3, high: .06, slot: 'gel', hex: CREAM },
    cockpit: { front: 6.4, back: 12.6, half: 1.8, floor: 1.55, bench: [6.7, 10.0], deep: .75, wheels: [-1.0, 1.0], helm: 11.4, wheel: .6 }, cushions: 0xd9d2c3,
    roof: { front: -3.6, back: 2.0, half: 2.05, high: .85, nose: 2.6, rake: .7, square: 2.3, hex: CREAM, topHex: CREAM, camber: .14, bands: y => [{ from: y + .34, to: y + .72, start: .2, end: .9, posts: [.36, .5, .64, .78], post: .02, inset: .03 }] },
    hatches: [], foreHatches: [[0, -11.4, .8], [-.9, -9.2, .6], [.9, -9.2, .6]], posts: 1.9, fenders: [.42, .54, .66, .78], fenderHex: 0x141b33,
    rig: { z: -3.62, foot: 3.2, top: 47.2, r: .27, spreaders: 4, chain: [3.75, 2.45, -2.9], stem: [3.2, -15.8], inner: [3.0, -11.6], aft: [1.4, 2.65, 15.8], boom: { y: 5.0, long: 13.6, pack: .5, rise: .1 }, hex: CREAM, cover: CREAM, coverSlot: 'cloth', genoa: 0xe9e2cf, strip: 0xe9e2cf, stripSlot: 'cloth', roll: .62, radar: true }, flag: 'red',
    name: 'MARAE', port: 'GEORGE TOWN', nameColour: '#d9b45a', nameAt: [0, 1.95],
    above(b, h) {
      const S = h.sheerTrue, W = { front: 1.4, back: 6.2, half: 1.95, nose: 1.1, square: 3, corner: .12 }, up = { ...W, front: 2.5, half: 1.75 }; house(b, { y0: 2.5, y1: 4.35, low: W, high: up, hex: CREAM, bands: [{ from: 3.35, to: 4.12, start: 0, end: .9, posts: [.13, .34, .5, .64, .78], post: .014 }] }); lid(b, plan({ ...up, front: 2.2, back: 7.0, half: 1.9 }), 4.44, { hex: CREAM, camber: .14 }); lid(b, plan({ ...up, front: 2.2, back: 7.0, half: 1.9 }), 4.36, { hex: CREAM, down: true });
      strake(b, h, { y: () => .4, r: [.015, .09], slot: 'gel', hex: 0xefece2, n: b.far ? 8 : 30 }); strake(b, h, { y: t => S(t) - .09, r: [.03, .12], slot: 'timber', hex: 0x8a5229 });
      dome(b, [0, 15.4, -4.55], .34, { foot: .1 }); dome(b, [0, 13.2, -2.6], .34, { foot: .1 }); b.add('gel', k.box(.14, .08, 1.0, CREAM, 0, 15.4, -4.1), k.box(.14, .08, 1.0, CREAM, 0, 13.2, -3.0));
      if (!b.far) { const l = 2.3, row = y => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [.85 * Math.min(1, (1 - (1 - Math.min(1, t / .5)) ** 2) + .05), y, -8.0 + l * 2 * t]; }); b.add('rubber', k.mirror(k.tube(row(3.1), .26, 0x8d9296, 20, 8))); b.add('gel', k.box(1.3, .12, 3.6, 0xd9dbda, 0, 3.0, -5.4)); }
    },
  });
}
