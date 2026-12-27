import { Boat, pad } from '../port/boats/boat.js';
import { ship, sternrail } from '../port/boats/ship.js';
import { fin } from '../port/boats/house.js';
import { ensign, rail, edge, aerial, dome } from '../port/boats/outfit.js';

const L = 49.71, B = 9.17, W = 0xf3f2ee, F = [2.9, 5.55, 8.2, 10.4];
export const meta = {
  id: 'yacht_50', name: 'Tri-deck yacht, 50 m',
  about: 'Under five hundred gross tons the rules are lighter: that is why so many yachts end just short of fifty metres.',
  kind: 'boat', tints: ['#f4f3ef', '#f4f3ef', '#141f34', '#f4f3ef', '#2a2e33', '#d9d6cb'],
  hull: { length: L, beam: B, draught: 2.6, height: 14.8, deck: 1, stern: [0, 1, 24.77], cleats: [[-3.92, 0.95, 22.4], [3.92, 0.95, 22.4], [-1.69, 6.02, -20.52], [1.69, 6.02, -20.52]], fenders: [[-4.29, 3.69, 17.92], [4.29, 3.69, 17.92], [-4.52, 3.76, 9.55], [4.52, 3.76, 9.55], [-4.54, 4.37, 1.19], [4.54, 4.37, 1.19], [-4.14, 4.4, -7.18], [4.14, 4.4, -7.18]] },
};
export function build(k, detail) {
  const b = new Boat(detail), h = ship(b, {
    length: L, beam: B, z1: 22.4, white: W, hull: { sheer: [[0, 6.2], [.25, 5.7], [.48, 5.35], [.58, 4.3], [.68, 3.75], [.9, 3.5], [.955, 2.6], [1, 1.2]], bow: [[-1, 7.6], [0, 6], [2.5, 2.8], [6.2, 0]], deck: { widest: .5, entry: 2.3, stern: .88 }, water: { widest: .57, entry: 1.5, stern: .9 }, flare: [[0, 1.6], [.3, 1.2], [.65, .8], [1, 1]], stations: 48 },
    paint: { slot: 'hull', side: 0xffffff, boot: [.12, .32], bootHex: 0x24364f, bottom: 0x5a1f1c }, fore: { t1: .29, drop: .8, gear: .85, staff: 2 }, main: { t0: .58, t1: .9, y: F[0], cap: 'timber' }, shoulder: { t0: .885, thick: .55, round: .18 },
    stern: { deckZ: 18.2, deckY: F[0], panel: 3.3, run: 4.1, platform: { y: 1.0, back: L / 2, half: 4.1, thick: .6 }, stair: 1.1, inner: 3.6, door: [3.6, 1.9], stairHex: 0xe4e2db, title: 'SERENA', port: 'GEORGE TOWN', titleHex: '#8a7440', letters: { w: 2.1, h: .4, space: '16px', font: "500 78px Georgia, 'Times New Roman', serif" }, titleY: .76, bandHigh: .1, corner: .8 },
    storeys: [
      { floor: F[0], ceil: F[1], walls: { front: -8, back: 13, half: 3.7, aft: 3.6, nose: .4, square: 8 }, sill: .65, head: 2.1, start: .37, posts: [.44, .5, [.57, .03], .64, .71, [.78, .03], .85], post: .008, hex: W, roof: { front: -9, back: 18.6, half: 4.35, aft: 4.0, nose: .4, square: 8, corner: 3.4, tail: 2.6 }, thick: .42, soft: .18, coaming: [[0, .7], [.75, .7], [.9, .3], [1, .28]], coamingEnd: 1, lean: .12, rails: .74, seat: 0 },
      { floor: F[1], ceil: F[2], walls: { front: -12.2, back: 9.4, half: 3.9, aft: 3.4, nose: 4.6, square: 2.6 }, rake: 1.3, sill: .75, head: 2.05, posts: [.08, .16, .24, .33, [.42, .04], .52, .6, [.68, .03], .77, .85], post: .008, hex: W, roof: { front: -12.6, back: 14.6, half: 4.2, aft: 3.6, nose: 5.6, square: 2.4, corner: 3.1, tail: 2.3 }, thick: .46, soft: .2, droop: .25, coaming: [[0, .04], [.36, .3], [.5, .65], [.75, .6], [.9, .28], [1, .26]], coamingEnd: 1, lean: .14, rails: .72, seat: 1 },
    ],
    mast: { z: 4.2, y0: F[3], y1: 14.6, foot: [.8, 1.5], top: [.18, .26], rake: .9, arms: [[12.0, 1.9, [.6], .1, .2], [13.4, 1.1, [.3], 0, .12]], scanners: [[12.8, -1.2, 2.2, .4], [14.0, -.9, 1.6, -.4]], whips: [[2.9, 8.6, 6, 0], [-2.9, 8.6, 6, 0]] },
    ports: [{ z0: -13, z1: 11, n: 14, y: 1.9, w: .42, high: .42, groups: 2 }, { z0: -11.6, z1: -5, n: 5, y: 3.9, w: .8, high: .62, round: .25 }], lines: [{ y: t => 2.75 + (1 - t) ** 3 * 2, r: [.05, .1], slot: 'hull', hex: 0xffffff, n: 24 }], anchor: [.075, 2.6, .85], fenders: [.47, .62, .76],
  });
  fin(b, [[-6.4, F[2]], [-2.6, 9.3], [.4, 10.3], [6.4, 10.5], [8.6, 9.7], [11, F[2]], [8.8, F[2]], [7.2, 9.3], [5, 9.7], [1.2, 9.5], [-1.8, F[2]]], 3.0, { thick: .42, hex: W, lean: .28, foot: F[2], soft: .13 }); b.add('gel', b.far ? k.box(5, .4, 6.6, W, 0, 10.3, 3.6) : pad(5.4, .45, 7, W, 0, 10.1, 3.6, { soft: .2 })); for (const s of [-1, 1]) { dome(b, [s * 1.7, 10.5, 2.0], .55, { foot: .2 }); aerial(b, [s * 3.4, F[2], 12.4], 4.5, .3); }
  if (!b.far) { b.add('gel', k.cyl(1.5, 1.6, .75, W, 26, 0, F[2] + .37, -4.6)); b.add('water', k.cyl(1.25, 1.25, .02, 0x3aa0b5, 26, 0, F[2] + .76, -4.6)); for (const s of [-1, 1]) b.add('gel', pad(1.3, .7, 2, W, s * 4.2, F[1] + .5, -7, { soft: .24 })); }
  rail(b, edge(h, .012, .27, t => h.sheerTrue(t), .1, 12), { h: .4, gap: 1.5, wires: 1 }); sternrail(b, { front: 13, back: 18, half: 2.6, nose: .1, square: 20, corner: .3 }, 3.3, { from: .4, gap: 1.2, h: .72 }); ensign(b, [0, 3.3, 18.3], { kind: 'red', long: 1.3, staff: 2.4, lean: .3 });
  return b.done();
}
