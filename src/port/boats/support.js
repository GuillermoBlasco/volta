import { rod, box, cyl, put, mirror } from '../../kit.js';
import { sheet } from './lines.js';
import { lines, shell, deck, bulwark, strake, inlay } from './hull.js';
import { house, slab } from './house.js';
import { Boat, pad } from './boat.js';
import { ports, foredeck, helipad, tender, bollard } from './ship.js';
import { rail, edge, dome, scanner, aerial, anchorlight, ensign, name, sofa, table, raft, stairs } from './outfit.js';
import { bimini } from './rig.js';

/**
 * A yacht support ship with an axe bow: a small dark wheelhouse forward, a crane, and a long open deck for tenders.
 * `c` its colours: { bow, panel, frame, aft, stern, house, roof }; `title` the name on both sides.
 */
export function support(detail, { length: L, beam: B, c, title, port }) {
  const b = new Boat(detail), z0 = -L / 2, z1 = L / 2, W = 0xf0f0ee, deckY = 2.1, h = lines({ z0, z1, beam: B, sheer: [[0, 7.7], [.2, 7.2], [.4, 6.8], [.44, 6.6], [.5, 4.5], [.56, 4.3], [.61, 2.9], [1, 2.8]], bow: [[-1, .3], [0, 0], [4, .35], [7.7, 1.1]], deck: { widest: .42, entry: 2.0, stern: .97 }, water: { widest: .56, entry: 1.35, stern: .94 }, narrow: .92, flare: [[0, 1], [.25, .85], [.6, .7]], depth: .8, bilge: 1.7, stem: .09, stations: 54 }, b.far), S = h.sheerTrue;
  shell(b, h, { slot: 'gel', side: c.bow, boot: [.2, .5], bootHex: c.boot ?? 0x14171a, bottom: 0x272c31, transom: 0, transomHex: c.stern });
  const side = (z, za, low, high, hex, o = {}) => inlay(b, h, { z0: z, z1: za, low, high, hex, slot: 'gel', round: .05, off: .03, n: Math.round((za - z) / (b.far ? 4 : .7)), ...o });
  side(-20.5, -3.2, [[-20.5, 2.2], [-3.2, 1.3]], [[-20.5, 6.6], [-10, 6.35], [-3.2, 6.1]], c.panel, { frame: c.frame ? .16 : 0, frameSlot: 'gel', frameHex: c.frame, lean: .45 }); side(-1.2, 9.5, [[-1.2, 1.25], [9.5, 1.05]], [[-1.2, 4.0], [4, 3.7], [9.5, 2.5]], c.panel, { frame: c.frame ? .12 : 0, frameSlot: 'gel', frameHex: c.frame }); side(10.2, 19.2, 1.0, 2.45, c.aft); side(20, 27, 1.0, 2.45, c.stern);
  ports(b, h, { z0: -16.2, z1: -6.2, n: 9, y: 4.75, w: .78, high: .66, round: .22, frame: .05, off: .07 }); strake(b, h, { t0: .55, y: t => S(t) - .2, r: [.14, .24], slot: 'rubber', hex: 0x1a1c1f });
  deck(b, h, { t1: .5, y: t => Math.min(S(t) - .95, 5.95), inset: .16, slot: 'gel', hex: 0xdedcd4 }); bulwark(b, h, { t1: .5, y: t => Math.min(S(t) - .95, 5.95), thick: .14, hex: W, cap: 'gel', capHex: W }); deck(b, h, { t0: .5, y: deckY, inset: .2, edge: .25 }); bulwark(b, h, { t0: .5, y: deckY, thick: .16, hex: W, cap: 'gel', capHex: W }); foredeck(b, h, { t0: .05, t1: .17, y: t => S(t) - .95, s: .9, staff: 1.8 });
  { const z = h.zAt(.5, 4), w = h.halfAt(.5, 4) - .1; b.add('gel', sheet([[[-w, deckY, z], [w, deckY, z]], [[-w, 5.95, z], [w, 5.95, z]]], W)); }
  // house, wheelhouse leaning outward, terrace with an awning
  const low = { front: -17.2, back: .6, half: 3.1, nose: 1.2, square: 4, corner: .3 }; house(b, { y0: 5.6, y1: 7.15, low, high: { ...low, front: -16.9 }, hex: c.house }); slab(b, { ...low, front: -17.2, back: 3.4, half: 3.35 }, 7.3, { thick: .2, soft: .07, hex: W, top: { margin: .15 }, lights: 1.6 });
  const P = { front: -12.4, back: -5.6, half: 2.75, nose: 1.6, square: 3, corner: .5 }; house(b, { y0: 7.3, y1: 10.0, low: P, high: { ...P, front: -13.4, half: 3.0, aft: 3.0 }, hex: c.roof, bands: [{ from: 8.25, to: 9.6, start: 0, end: .92, posts: [.05, .12, .19, .26, .34, .46, .58, .7, .8], post: .008, hex: 0x0b0d0f }] }); slab(b, { ...P, front: -13.9, back: -5, half: 3.25 }, 10.18, { thick: .2, soft: .08, hex: c.roof, teak: false, lights: 1.5 });
  bimini(b, { z0: -4.6, z1: 1.6, y: 9.6, foot: 7.3, half: 2.7, slot: 'cloth', hex: 0xe9e4d6, camber: .2 }); sofa(b, [0, 7.32, 1.6], 3, .8); table(b, [0, 7.32, .1], 1.8, .9); rail(b, [[3.2, 7.3, -4.8], [3.2, 7.3, 3.2], [0, 7.3, 3.25]], { h: .95, gap: 1.2 }); rail(b, edge(h, .02, .42, t => S(t), .1, 12), { h: .5, gap: 1.7, wires: 1 });
  // black mast with aerials
  const m = -7.6, K = 0x17191c; b.add('gel', mirror(rod([.9, 10.1, m + .5], [.18, 13.4, m], .07, K, .05, b.far ? 3 : 6)), rod([0, 10.1, m - .9], [0, 14, m], .08, K, .05, b.far ? 3 : 6), box(2.8, .08, .12, K, 0, 12.2, m), box(1.8, .08, .12, K, 0, 13.2, m), box(1.1, .06, 1.1, K, 0, 11.5, m - .4)); scanner(b, [0, 11.55, m - .7], 2.2, .4); scanner(b, [0, 13.4, m - .1], 1.5, -.4); for (const x of [-1.3, -.8, .8, 1.3]) aerial(b, [x, 12.2, m], 3 + Math.abs(x), .3); for (const x of [-2.3, 2.3]) aerial(b, [x, 10.2, -6], 7, .6); dome(b, [-2.1, 10.18, -5.9], .62, { foot: .3 }); dome(b, [2.1, 10.18, -5.9], .62, { foot: .3 }); anchorlight(b, [0, 14.1, m]);
  // knuckle crane, deck cargo
  const arm = (p, q, r) => b.add('gel', rod(p, q, r, W, r * .85, b.far ? 4 : 8)); b.add('gel', cyl(.55, .7, 2.2, W, b.far ? 6 : 16, -2.2, deckY + 1.1, 3.8)); arm([-2.2, deckY + 2, 3.8], [-1.6, 7.6, 5.6], .26); arm([-1.6, 7.6, 5.6], [-1.9, 4.6, 9.4], .2); b.near('gel', () => rod([-2.2, deckY + 2.4, 4.2], [-1.75, 6.2, 5.2], .1, 0x5f6569, .1, 6)); b.near('metal', () => rod([-1.9, 4.6, 9.4], [-1.9, 3.5, 9.5], .03, 0x5f6569, .03, 4));
  tender(b, [1.6, deckY + .55, 9.6], 0, 10.5, { hex: c.tender ?? 0xf0f0ec, collar: 0x23272c }); tender(b, [-2.3, deckY + .5, 13.2], 0, 7, { hex: 0x2b3036, collar: 0x5f6569 }); for (const [x, z] of [[1.6, 7], [1.6, 12], [-2.3, 11.6], [-2.3, 15]]) b.near('gel', () => box(1.6, .5, .3, 0x44494e, x, deckY + .27, z)); for (const x of [-3.2, 3.2]) raft(b, [x, 7.3, -3.4], Math.PI / 2, 1.1);
  helipad(b, [0, deckY + .03, 21.5], 3.4, 0xe9e8e2); stairs(b, [3.0, deckY, 2.2], .8, 2.6, 3.8, { open: true }); for (const s of [-1, 1]) for (const z of [3, 18, 26.4]) bollard(b, [s * (B / 2 - .75), deckY, z], 1.1); ensign(b, [0, 2.8, z1 - .1], { kind: 'red', long: 1.5, staff: 2.8, lean: .1 });
  for (const s of [-1, 1]) { const y = 5.75, z = -6.6, t = h.tAt(z, y), p = h.at(t, y); name(b, [s * (p[0] + .13), y, z], title, { w: 4.4, h: .62, turn: s * Math.PI / 2, colour: '#14171a', font: "italic 700 78px Cabin, 'Gill Sans', sans-serif", key: title }); } name(b, [0, 1.9, z1 + .05], title, { w: 4.2, h: .9, sub: port, colour: c.letters ?? '#f0f0ee' });
  if (!b.far) for (const s of [-1, 1]) for (const t of [.45, .62, .8]) b.add('rubber', put(cyl(.4, .4, 1.6, 0x15171a, 14), { at: [s * (h.halfAt(t, 1.4) + .46), 1.4, h.zAt(t, 1.4)] }));
  return b.done();
}
