import { Boat, pad } from '../port/boats/boat.js';
import { ship, helipad, sternrail } from '../port/boats/ship.js';
import { fin } from '../port/boats/house.js';
import { ensign, rail, edge, dome, aerial } from '../port/boats/outfit.js';

const L = 78.5, B = 13.05, NAVY = 0x0f182e, W = 0xf2f1ec, F = [3.1, 5.85, 8.6, 11.35];
export const meta = {
  id: 'yacht_hampshire_ii', name: 'Hampshire II', vessel: 'hampshire-ii',
  about: 'Her bare teak foredeck is a playing field: on it are painted a landing mark for helicopters and the lines of a court.',
  kind: 'boat', hull: { length: L, beam: B, draught: 3.7, height: 25.57, deck: 1.15, stern: [0, 1.1, 39.17], cleats: [[-5.58, 1.1, 36.85], [5.58, 1.1, 36.85], [-2.05, 6.73, -32.99], [2.05, 6.73, -32.99]], fenders: [[-5.89, 4.12, 29.6], [5.89, 4.12, 29.6], [-6.3, 4.17, 19.31], [6.3, 4.17, 19.31], [-6.43, 5.01, 9.03], [6.43, 5.01, 9.03], [-6.46, 5.24, -1.26], [6.46, 5.24, -1.26], [-5.87, 5.07, -11.55], [5.87, 5.07, -11.55]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 36.6, hull: { sheer: [[0, 6.95], [.25, 6.5], [.42, 6.35], [.5, 5.7], [.68, 5.5], [.73, 4.15], [.9, 4.0], [.955, 2.9], [1, 1.5]], bow: [[-1, 9.5], [0, 7.6], [3, 3.4], [7, 0]], deck: { widest: .5, entry: 2.1, stern: .84 }, water: { widest: .55, entry: 1.5, stern: .86 }, flare: [[0, 1.5], [.3, 1.2], [.6, .8], [1, 1]] },
    paint: { side: NAVY, boot: [.2, .34], bootHex: 0xe6e4dc, bottom: 0x3a1418 }, fore: { t1: .255, drop: .16, gear: 1.1, staff: 2.6 }, main: { t0: .66, t1: .9, y: F[0] }, shoulder: { t0: .9, thick: .5, round: .14 },
    stern: { deckZ: 30.6, deckY: F[0], panel: 3.7, run: 5.6, platform: { y: 1.1, back: L / 2, half: 5.75, thick: .7 }, stair: 1.35, inner: 5.2, door: [6.4, 2.3], title: 'HAMPSHIRE II', port: 'MONTEGO BAY', titleY: .74, letters: { w: 3.3, h: .5, font: "500 78px Georgia, 'Times New Roman', serif", space: '16px' }, stairHex: 0x20283a, corner: .9 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: 0, back: 22.5, half: 5.1, aft: 4.9, nose: .4, square: 8 }, sill: .75, head: 2.2, start: .4, posts: [[.45, .03], .5, [.55, .03], .6, [.66, .035], .71, [.76, .03], .82, .87], post: .007, frame: 0xb9b6ac, roof: { front: -2, back: 29.6, half: 6.15, aft: 5.6, nose: .5, square: 8, corner: 5.0, tail: 4 }, thick: .32, coaming: [[0, .9], [.75, .85], [.86, .34], [1, .3]], coamingEnd: 1, rails: .78, railing: { wood: true, h: 1.02 }, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -20.6, back: 19.5, half: 5.6, aft: 4.6, nose: 5.5, square: 2.7 }, rake: .5, sill: .95, head: 2.15, posts: [.035, .08, .125, .17, .215, .26, .305, [.36, .03], [.43, .02], .46, .49, [.56, .06], [.63, .02], .66, [.74, .05], .8, .85], post: .009, frame: 0xb9b6ac, roof: { front: -21.8, back: 26.2, half: 6.3, aft: 5.2, nose: 7, square: 2.6, corner: 4.6, tail: 3.6 }, thick: .75, soft: .34, coaming: [[0, .02], [.3, .05], [.42, .75], [.7, .8], [.86, .34], [1, .3]], coamingEnd: 1, rails: .74, railing: { wood: true, h: 1.02 }, seat: 0 },
      { floor: F[2], ceil: F[3], walls: { front: -13.6, back: 12.8, half: 4.9, aft: 4.1, nose: 4.5, square: 2.7 }, rake: .35, sill: .95, head: 2.15, posts: [.04, .09, .14, .19, .24, .29, [.36, .025], [.45, .05], .48, .51, [.6, .09], [.7, .04], .74, .78], post: .009, frame: 0xb9b6ac, roof: { front: -15.2, back: 21, half: 5.5, aft: 4.5, nose: 6.5, square: 2.5, corner: 3.9, tail: 3 }, thick: .85, soft: .4, droop: .25, coaming: [[0, 0.01], [.42, .02], [.5, .5], [.9, .35], [1, .3]], coamingEnd: 1, rails: .8, railing: { wood: true, h: 1.0 }, seat: 2 },
    ],
    mast: { z: 7.2, y0: 12.6, y1: 24.6, foot: [.95, 1.7], top: [.22, .3], rake: .5, arms: [[16.6, 2.4, [.62], .1, .2], [18.4, 1.7, [], -.3, .14]], scanners: [[17.5, -1.4, 2.6, .5], [20.1, -1.1, 2.0, -.3]], whips: [[4.4, 12.4, 9, -6], [-4.4, 12.4, 9, -6]], crown: .42 },
    ports: [{ z0: -18, z1: 0, n: 14, y: 2.35, w: .42, high: .6, round: .3 }, { z0: 4, z1: 26, n: 12, y: 2.0, w: .5, high: .72, round: .3, groups: 3 }],
    lines: [{ y: () => .52, r: [.015, .06], slot: 'gel', hex: 0xb5222c, n: b.far ? 10 : 30 }, { t1: .4, y: t => h0(t) - .06, r: [.06, .09], slot: 'timber', hex: 0x9a6233 }], anchor: [.075, 2.2, 1.15], fenders: [.62, .7, .78],
  });
  helipad(b, [0, 6.42, -24.5], 2.9, 0x8d5f34); b.near('gel', () => [[-31, .12, 2.4], [-28.2, .1, 4.6]].map(([z, w, x]) => k.box(x, .008, w, 0x8d5f34, 0, 6.62, z)));
  // the arch that carries the mast sweeps down to the after deck
  fin(b, [[-7, F[3]], [-1.2, 12.25], [3.6, 13.6], [9.6, 13.7], [12.4, 12.7], [16.6, F[3] + .1], [12.6, F[3]], [10.6, 12.1], [8.6, 12.6], [5.5, 12.4], [2.6, F[3]]], 3.55, { thick: .55, hex: W, lean: .3, foot: F[3], soft: .16 });
  b.add('gel', b.far ? k.box(5.6, .5, 5.8, W, 0, 13.3, 6.8) : pad(6.2, .62, 6.6, W, 0, 13.05, 6.6, { soft: .28 })); for (const s of [-1, 1]) { dome(b, [s * 2.3, 13.6, 7.6], .85, { foot: .3 }); dome(b, [s * 1.7, 13.6, 4.4], .4); aerial(b, [s * 3.2, 13.5, 9], 5.5, .2); }
  for (const s of [-1, 1]) { b.add('gel', b.far ? k.box(1.6, 1.0, 2.6, W, s * 6.6, F[1] + 1, -10.8) : pad(1.8, 1.05, 2.8, W, s * 6.6, F[1] + .55, -10.8, { soft: .3 })); if (!b.far) b.add('gel', pad(1.7, .7, 3.0, NAVY, s * 6.45, F[1] - .1, -10.8, { soft: .25 })); }
  sternrail(b, { front: 24, back: 30.5, half: 4.5, nose: .1, square: 20, corner: .4 }, 3.7, { from: .4, gap: 1.2, wood: true, h: .75 }); rail(b, edge(h, .012, .24, t => h.sheerTrue(t), .1, 14), { h: .85, gap: 1.5, wires: 2 }); ensign(b, [0, 3.7, 30.6], { kind: 'red', long: 1.9, staff: 3.4, lean: .3 });
  return b.done();
}
const h0 = t => t < .25 ? 6.95 - t * 1.8 : 6.5 - (t - .25) * .88;
