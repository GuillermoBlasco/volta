import { Boat, pad } from '../port/boats/boat.js';
import { ship } from '../port/boats/ship.js';
import { fin, slab } from '../port/boats/house.js';
import { ensign, rail, edge, aerial, sunpad, sofa } from '../port/boats/outfit.js';

const L = 49.9, B = 9, GREY = 0x44484d, W = 0xf2f1ed, F = [2.75, 5.35, 7.95, 10.1];
export const meta = {
  id: 'yacht_altair', name: 'Altair', vessel: 'altair',
  about: 'A white wave rolls over the shark-grey hull of this Heesen: high at the bow, down to the water at the stern.',
  kind: 'boat', hull: { length: L, beam: B, draught: 2.5, height: 14.7, deck: 0.95, stern: [0, 0.9, 24.87], cleats: [[-3.85, 0.91, 23], [3.85, 0.91, 23], [-1.68, 5.93, -20.35], [1.68, 5.93, -20.35]], fenders: [[-4.21, 3.53, 18.4], [4.21, 3.53, 18.4], [-4.44, 3.61, 9.88], [4.44, 3.61, 9.88], [-4.46, 4.36, 1.35], [4.46, 4.36, 1.35], [-4, 4.23, -7.18], [4, 4.23, -7.18]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 22.6, white: W, hull: { sheer: [[0, 6.1], [.2, 5.75], [.42, 5.5], [.55, 4.7], [.68, 3.6], [.9, 3.35], [.955, 2.5], [1, 1.2]], bow: [[-1, 8.6], [0, 7], [2.5, 3.4], [6.1, 0]], deck: { widest: .5, entry: 2.2, stern: .88 }, water: { widest: .58, entry: 1.5, stern: .9 }, flare: [[0, 1.5], [.35, 1.15], [.7, .8], [1, 1]] },
    paint: { side: GREY, boot: [.12, .24], bootHex: 0xe9e8e2, bottom: 0x20242a, upper: { y: wave, hex: W } }, fore: { t1: .3, drop: .75, gear: .8, staff: 1.6 }, main: { t0: .6, t1: .9, y: F[0], cap: 'gel', capHex: W }, shoulder: { t0: .885, thick: .55, round: .16, hex: W },
    stern: { deckZ: 18.6, deckY: F[0], panel: 3.1, run: 4.0, platform: { y: .9, back: L / 2, half: 4.05, thick: .5 }, stair: 1.1, inner: 3.55, door: [3.6, 1.5, true], title: 'ALTAIR', port: 'VALLETTA', titleY: .86, letters: { w: 1.8, h: .3, space: '16px' }, stairHex: 0xe4e2db, corner: .7 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -9, back: 12.5, half: 3.55, aft: 3.4, nose: .4, square: 8 }, bands: [{ from: [[.34, F[0] + .5], [.9, F[0] + .35]], to: [[.34, F[0] + 2.1], [.9, F[0] + 2.1]], start: .4, end: .92, posts: [.46, .49, .52, .55, [.62, .05], .7, .78, .86], post: .008 }], hex: W, roof: { front: -9, back: 18.4, half: 4.25, aft: 3.9, nose: .4, square: 8, corner: 2.6, tail: 1.8 }, thick: .34, soft: .14, coaming: [[0, .7], [.55, .85], [.75, .5], [1, .3]], coamingEnd: 1, lean: .2, rails: .76, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -10.2, back: 7.2, half: 3.7, aft: 3.3, nose: 4.8, square: 2.3 }, rake: 2.6, bands: [{ from: [[0, F[1] + .75], [.36, F[1] + .7], [.9, F[1] + .55]], to: [[0, F[1] + 1.9], [.9, F[1] + 2.05]], start: 0, end: .92, posts: [.11, .22, [.36, .015], .5, [.63, .05], .74, .84], post: .008 }], hex: W, roof: { front: -8.6, back: 13.4, half: 4.0, aft: 3.5, nose: 5.6, square: 2.2, corner: 2.2, tail: 1.6 }, thick: .4, soft: .17, droop: .3, coaming: [[0, .12], [.3, .45], [.6, .55], [.8, .25], [1, .2]], coamingEnd: 1, lean: .3, rails: .74, screen: { to: .4, high: .4, rake: .9 }, seat: 2 },
    ],
    mast: { z: 6.4, y0: F[3], y1: 14.4, foot: [.42, .62], top: [.24, .3], rake: -.35, arms: [[11.0, 1.75, [.62], 0, .2], [12.6, .9, [], 0, .1], [13.5, .7, [], 0, .1]], scanners: [[11.9, -1.0, 1.9, .3], [13.1, -.8, 1.4, -.3]], whips: [[2.9, 8.2, 6.5, 0], [-2.9, 8.2, 6.5, 0]] },
    windows: [{ z0: -16.5, z1: -7.2, low: [[-16.5, 4.0], [-7.2, 3.35]], high: [[-16.5, 4.2], [-11, 4.35], [-7.2, 4.3]], round: .5, lean: .4 }], ports: [{ z0: -3.8, z1: 1.2, n: 9, y: 3.7, w: .3, high: 1.0, round: .15 }, { z0: -13, z1: 9, n: 12, y: 1.6, w: .36, high: .36 }],
    lines: [{ y: t => 1.05 + (1 - t) ** 3 * 2.2, r: [.05, .1], slot: 'gel', hex: 0x454c54, n: 24 }], anchor: [.06, 2.7, .8], fenders: [.5, .64, .78],
  });
  // arrow-shaped wings between the decks and under the hard top
  fin(b, [[13.8, 2.9], [16.4, 3.0], [12.2, 5.2], [8.4, 5.2]], 4.0, { thick: .14, hex: W }); fin(b, [[-4.5, F[2] + .1], [1.4, 9.9], [7.6, 10.2], [10.4, F[2] + .1], [8.2, F[2] + .1], [6.2, 9.4], [1.8, 9.2], [-1.6, F[2] + .1]], 3.35, { thick: .26, hex: W, lean: .3, foot: F[2], soft: .07 }); slab(b, { front: 1.2, back: 9.2, half: 2.75, aft: 2.5, nose: 1.6, square: 2.6, corner: .8 }, F[3] + .1, { thick: .22, soft: .1, hex: W, lights: 1.4 });
  if (!b.far) { b.add('gel', k.cyl(1.35, 1.45, .7, W, 24, 0, F[2] + .37, -1.4)); b.add('water', k.cyl(1.1, 1.1, .02, 0x3aa0b5, 24, 0, F[2] + .74, -1.4)); sunpad(b, [0, F[2] + .02, -3.9], 3.4, 1.7, { high: .5 }); sofa(b, [0, 4.75, -12.6], 3.2, .85, { turn: Math.PI }); sunpad(b, [0, 4.8, -14.6], 2.6, 2, { high: .35 }); b.add('gel', pad(2.2, 1.0, .8, W, 0, F[2], 3.6, { soft: .08 })); }
  for (const s of [-1, 1]) aerial(b, [s * 3.2, F[2], 1.5], 5.5, .3); rail(b, edge(h, .012, .28, t => h.sheerTrue(t), .1, 12), { h: .35, gap: 1.5, wires: 0 }); ensign(b, [0, 3.1, 18.7], { kind: 'red', long: 1.3, staff: 2.4, lean: .3 });
  return b.done();
}
const wave = t => { const p = [[0, 4.5], [.3, 4.75], [.45, 4.85], [.58, 4.05], [.75, 2.75], [.9, 2.35], [1, 1.1]]; let i = 0; while (i < p.length - 2 && t > p[i + 1][0]) i++; const u = (t - p[i][0]) / (p[i + 1][0] - p[i][0]); return p[i][1] + (p[i + 1][1] - p[i][1]) * u * u * (3 - 2 * u); };
