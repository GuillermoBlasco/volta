import { Boat, pad } from '../port/boats/boat.js';
import { lines, shell, deck, bulwark, strake, inlay } from '../port/boats/hull.js';
import { storey, ports, transom, tower, helipad, foredeck, pocket, sternrail, loungers, dining, bollard } from '../port/boats/ship.js';
import { chair, dome, ensign, sofa, strip, name, rail, edge, aerial, TEAK } from '../port/boats/outfit.js';

const L = 133.2, B = 20.87, NAVY = 0x0f1b34, W = 0xf2f1ec, F = [6.7, 9.7, 12.7, 15.9, 19.2];
export const meta = {
  id: 'yacht_al_mirqab', name: 'Al Mirqab', vessel: 'al-mirqab',
  about: 'She is 133 metres long: laid down in the Eixample she would stick out of a whole block by twenty metres.',
  kind: 'boat', hull: { length: L, beam: B, draught: 5.1, height: 35.56, deck: 1.7, stern: [0, 1.68, 66.58], cleats: [[-9.78, 1.71, 59.97], [9.78, 1.71, 59.97], [-2.98, 10.58, -57.86], [2.98, 10.58, -57.86]], fenders: [[-9.15, 7.68, 48], [9.15, 7.68, 48], [-9.53, 7.71, 34.34], [9.53, 7.71, 34.34], [-9.92, 7.73, 20.68], [9.92, 7.73, 20.68], [-10.19, 8.59, 7.02], [10.19, 8.59, 7.02], [-10.25, 9.93, -6.64], [10.25, 9.93, -6.64], [-9.97, 9.87, -20.3], [9.97, 9.87, -20.3]] },
};
export function build(k, detail) {
  const b = new Boat(detail), z1 = 59, sheer = [[0, 11.4], [.2, 10.7], [.42, 10.2], [.5, 9.6], [.62, 7.7], [.92, 7.6], [.955, 6.4], [.985, 3.4], [1, 2.1]];
  const h = lines({ z0: -L / 2, z1, beam: B * .98, sheer, bow: [[-1, 14], [0, 11.6], [3, 7], [7, 2.9], [11.4, 0]], deck: { widest: .46, entry: 2.25, stern: .8 }, water: { widest: .5, entry: 1.55, stern: .84 }, narrow: .94, flare: [[0, 1.5], [.25, 1.25], [.5, .8], [1, 1]], depth: .9, bilge: 2.4, stem: .16, stations: 60, breaks: [.93, .945, .96, .97, .98, .99] }, b.far), S = h.sheerTrue;
  shell(b, h, { side: NAVY, slot: 'gel', boot: [.3, .78], bootHex: 0xe8e8e4, bottom: 0x11151c, transom: 'none' });
  strake(b, h, { y: () => .98, r: [.02, .13], slot: 'gel', hex: 0xb5222c, n: b.far ? 12 : 40 }); strake(b, h, { t0: .42, t1: .95, y: t => S(t) - .5, r: [.05, .1], slot: 'gel', hex: 0xe8e8e4 }); strake(b, h, { t0: .0, t1: .42, y: t => S(t) - .55, r: [.05, .09], slot: 'gel', hex: 0xe8e8e4 });
  deck(b, h, { t1: .3, y: t => S(t) - 1.15, inset: .25 }); deck(b, h, { t0: .42, t1: .94, y: F[0], inset: .25 });
  bulwark(b, h, { t1: .3, y: t => S(t) - 1.15, thick: .3, capHex: 0xe8e8e4, cap: 'gel' }); bulwark(b, h, { t0: .55, t1: .94, y: F[0], thick: .3, capHex: 0x8a5a30, cap: 'timber', capHigh: .06, hex: W }); bulwark(b, h, { t0: .925, t1: 1, y: 1.7, thick: 2.1, slot: 'gel', hex: NAVY, cap: 'gel', capHex: NAVY, round: .5 });
  foredeck(b, h, { t0: .03, t1: .18, y: t => S(t) - 1.15, s: 1.5, staff: 3.4 });
  for (const s of [-1, 1]) { b.near('gel', () => [pad(1.8, 1.1, 5.4, W, s * 4.1, 9.5, -46.5, { soft: .4, turn: s * .18 }), pad(1.5, .9, 4.2, W, s * 2.4, 9.6, -52.5, { soft: .35, turn: s * .3 })]); } b.near('gel', () => pad(3.4, .7, 5, W, 0, 9.5, -50, { soft: .3 }));
  pocket(b, h, .085, 4.4, 1.5); ports(b, h, { z0: -39, z1: 41, n: 26, y: 3.7, w: .55, high: .55, groups: 2 }); ports(b, h, { z0: -37, z1: -13, n: 14, y: 8.2, w: .95, high: .85, round: .18 }); ports(b, h, { z0: -9, z1: -1.5, n: 4, y: 7.9, w: .95, high: .85, round: .18 }); ports(b, h, { z0: 18, z1: 48, n: 8, y: 5.2, w: .8, high: .55, round: .3 });
  inlay(b, h, { z0: -5, z1: 7.5, low: [[-5, 9.15], [7.5, 7.5]], high: [[-5, 9.3], [0, 9.35], [7.5, 7.62]], round: .9, hex: 0x0b0d0f, frame: .06, frameSlot: 'gel', frameHex: 0xe8e8e4 });
  if (!b.far) for (const s of [-1, 1]) { const seam = pts => b.add('gel', pts.map((p, i) => { const q = pts[(i + 1) % pts.length], at = ([z, y]) => { const t = h.tAt(z, y), o = h.at(t, y); return [s * (o[0] + .01), o[1], o[2]]; }; return k.rod(at(p), at(q), .025, 0x0b1428, .025, 4); })); seam([[9, 1.3], [22, 1.3], [22, 5.2], [9, 5.2]]); }
  // four white tiers, each shorter at the back and rounded there
  const R1 = { front: -7, back: 41.5, half: 10.05, aft: 8.2, nose: 1, square: 8, corner: 7.4, tail: 5.5 }, R2 = { front: -42.5, back: 35, half: 9.95, aft: 8.4, nose: 27, square: 2, corner: 7.8, tail: 5.5 }, R3 = { front: -37, back: 28.5, half: 9.3, aft: 7.8, nose: 17, square: 2.1, corner: 7.2, tail: 5 }, R4 = { front: -13.5, back: 19.5, half: 6.6, aft: 6, nose: 7, square: 2.2, corner: 5, tail: 3.6 };
  storey(b, { floor: F[0], ceil: F[1], walls: { front: -12, back: 32, half: 8.1, aft: 7.6, nose: .5, square: 8, corner: 1 }, sill: .35, head: 2.35, start: .4, posts: 14, post: .005, roof: R1, teakFrom: 23, thick: .42, soft: .18, coaming: [[0, .04], [.36, .05], [.48, .9], [.8, .9], [.95, .85], [1, .85]], coamingEnd: 1, lean: .05, under: 3 });
  storey(b, { floor: F[1], ceil: F[2], walls: { front: -40.5, back: 25, half: 9.3, aft: 7.6, nose: 25, square: 2, corner: 1 }, rake: 1.2, bands: [{ from: F[1] + .55, to: F[1] + 2.25, start: .37, end: .92, posts: [...Array.from({ length: 11 }, (_, i) => [.385 + i * .0215, .0115]), [.66, .02], [.73, .012], [.8, .02], .7, .765, .85], post: .004 }], roof: R2, teakFrom: 20, thick: .45, soft: .2, coaming: [[0, .35], [.3, .5], [.5, .85], [1, .85]], coamingEnd: 1, lean: .1, under: 3, teak: true });
  storey(b, { floor: F[2], ceil: F[3], walls: { front: -34.5, back: 17, half: 8.3, aft: 7, nose: 14, square: 2.1, corner: 1 }, rake: 1.6, bands: [{ from: F[2] + 1.0, to: F[2] + 2.3, start: 0, end: .92, posts: [.03, .07, .11, .15, .19, .23, .27, .31, ...Array.from({ length: 9 }, (_, i) => [.35 + i * .03, .016]), [.62, .014], .66, .7, [.74, .02], .79, .84], post: .006 }], roof: R3, teakFrom: -12.6, thick: .45, soft: .2, coaming: [[0, .3], [.34, .3], [.42, .95], [1, .9]], coamingEnd: 1, lean: .1, under: 3 });
  for (const s of [-1, 1]) { b.add('gel', b.far ? k.box(3.2, 1.2, 9.5, W, s * 9.8, F[2] + 1.4, -21.5) : pad(3.4, 1.35, 10, W, s * 9.8, F[2] + .75, -21.5, { soft: .55 })); }
  storey(b, { floor: F[3], ceil: F[4], walls: { front: -11, back: 13, half: 5.2, aft: 4.8, nose: 5, square: 2.2, corner: 1.6 }, rake: .8, sill: .7, head: 2.6, posts: [.12, .24, .36, .5, .52, .7, .72], post: .016, roof: R4, thick: .5, soft: .24, teak: false, under: 3 });
  if (!b.far) for (const s of [-1, 1]) for (const [z, l] of [[-7, 5], [15.6, 4.6]]) b.add('pane', k.put(k.ball(1, 0x0b0d0f), { at: [s * 6.3, F[3] + 1.55, z], scale: [.18, 1.15, l / 2] }));
  b.add('gel', k.lathe([[8.6, -1.1], [9.6, -.6], [9.8, -.1], [9.7, 0], [0, .01]].map(([r, y]) => [r, y]).reverse().reverse(), W, b.far ? 14 : 48, 0, 17.1, -21.7)); helipad(b, [0, 17.13, -21.7], 5.4); if (!b.far) { const p = Array.from({ length: 37 }, (_, i) => { const a = i / 36 * Math.PI * 2; return [Math.cos(a) * 9.45, 17.14, -21.7 + Math.sin(a) * 9.45]; }); b.add('gel', k.tube(p, .05, 0xc9cdd0, 72, 4)); }
  b.near('pane', () => k.lathe([[1.5, .0], [1.3, .16], [0, .2]].reverse().reverse(), 0x0b0d0f, 24, 0, F[2] + .02, -35.8)); b.near('water', () => k.cyl(1.9, 1.9, .05, 0x3aa0b5, 28, 0, F[3] + .92, -9.6)); b.near('gel', () => k.cyl(2.5, 2.7, .9, W, 28, 0, F[3] + .4, -9.6));
  // funnel and mast
  { const n = b.far ? 6 : 18, ring = (y, z, a, c) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n * Math.PI * 2; return [Math.cos(q) * a, y, z + Math.sin(q) * c]; }), rows = [ring(18.9, 4.6, 2.3, 4.4), ring(20.4, 5.2, 1.6, 3.5), ring(24, 6.4, 1.35, 3.0), ring(27.9, 7.9, 1.2, 2.7), ring(28.6, 8.2, 1.05, 2.55)]; b.add('gel', funnel(rows, W), funnel([rows[4], ring(28.5, 8.2, .02, .02)], 0x1a1c1e)); if (!b.far) { for (const s of [-1, 1]) b.add('gel', k.put(k.ball(1, 0x4d5a50), { at: [s * 1.24, 25.3, 6.95], rot: [.35, 0, 0], scale: [.16, .95, 1.75] })); for (const z of [7.0, 8.3, 9.6]) b.add('metal', k.cyl(.42, .42, 1.5, 0x26282a, 12, 0, 29, z, .3)); } }
  tower(b, { z: -1.6, y0: 18.9, y1: 33.2, foot: [1.7, 2.0], top: [.72, .72], rake: 0, crown: 1.05, whips: [[2.4, 24, 5], [-2.4, 24, 5]] });
  for (const [y, r] of [[23.4, 2.6], [25.6, 2.1], [27.6, 1.9], [29.6, 1.7], [31.4, 1.5]]) b.add('gel', k.cyl(r, r * .86, .16, W, b.far ? 6 : 22, 0, y, -1.7)); if (!b.far) for (const [y, x, r] of [[23.5, 1.9, .45], [25.7, -1.6, .4], [27.7, 1.4, .36]]) dome(b, [x, y, -1.9], r); b.near('gel', () => k.put(pad(3.6, .18, .24, W, 0, 0, 0, { soft: .05 }), { at: [0, 26.4, -3.5], rot: [0, .5, 0] }));
  for (const [x, z, r] of [[-3.9, 11.6, 1.75], [3.9, 11.6, 1.75], [-2.6, 15.8, 1.15], [2.6, 15.8, 1.15], [0, 12.2, .8]]) dome(b, [x, F[4] + .02, z], r, { foot: .5 }); for (const x of [-6.4, 6.4]) aerial(b, [x, F[3], 24], 9, .4);
  // after decks
  for (const [Z, y, n] of [[27.3, F[3], 5], [31, F[2], 0], [36.5, F[1], 0]]) { if (n) loungers(b, [0, y + .02, Z - 2.6], n, 1.25); else { dining(b, [0, y + .02, Z - 1.8], 4.2, 1.5); for (const s of [-1, 1]) sofa(b, [s * 5.2, y + .02, Z - 1.4], 3, .9, { turn: -s * Math.PI / 2, pillows: 0x2f4a68 }); } }
  for (const s of [-1, 1]) sofa(b, [s * 5.4, F[0] + .02, 37], 4, 1, { turn: -s * Math.PI / 2, pillows: 0x2f4a68 }); dining(b, [0, F[0] + .02, 35.5], 3, 1.4);
  b.add('gel', b.far ? k.box(8, .95, 9, W, 0, F[0] + .47, 47) : pad(8, .95, 9, W, 0, F[0], 47, { soft: .25 })); b.near('teak', () => k.box(7.4, .02, 8.4, TEAK, 0, F[0] + .96, 47)); for (const z of [44.6, 47.2, 49.6]) loungers(b, [0, F[0] + .97, z], 6, 1.15, 0xf0ece2);
  sternrail(b, { front: 42, back: 51.6, half: 4.2, nose: .1, square: 20, corner: .4 }, F[0] + .95, { from: .36, gap: 1.3 }); rail(b, edge(h, .56, .915, t => S(t) + .06, .15, 14), { h: .45, gap: 1.8, wires: 0 });
  // stern
  transom(b, { deckZ: 51.8, deckY: F[0], panel: 8.1, run: 7.2, platform: { y: 1.7, back: L / 2, half: 10, thick: 1.35 }, stair: 2.0, inner: 6.15, hex: NAVY, slot: 'gel', door: [3.4, 3.1, true], title: 'AL MIRQAB', port: 'GEORGE TOWN', titleHex: '#d9dee2', titleY: .82, letters: { w: 5.4, h: 1.15, space: '14px', font: "italic 500 78px Cabin, 'Gill Sans', sans-serif" }, red: 0xb5222c, bandHigh: .22, stairHex: 0x2a3348, corner: 1.4 });
  if (!b.far) {
    const white = 0xe9e7df, steel = 0xd3d7da; for (const s of [-1, 1]) {
      for (const z of [61.2, 63, 64.8]) b.add('chrome', k.rod([s * 9.55, 1.7, z], [s * 9.55, 2.65, z], .03, steel, .03, 6)); b.add('chrome', k.rod([s * 9.55, 2.65, 61.2], [s * 9.55, 2.65, 64.8], .03, steel, .03, 6), k.rod([s * 9.55, 2.18, 61.2], [s * 9.55, 2.18, 64.8], .018, steel, .018, 5));
for (const [t, y, r] of [[.952, 4.6, .34], [.978, 2.7, .24], [.9, 6.6, .3]]) { const p = h.at(t, y), o = h.out(t, y); b.add('chrome', k.put(k.torus(r, r * .2, steel), { at: [s * (p[0] + o[0] * .03), p[1], p[2]], rot: [-Math.asin(o[1]), Math.atan2(s * o[0], o[2]), 0], scale: [1.35, 1, 1] })); b.add('gel', k.put(k.cyl(r * .95, r * .95, .02, 0x0a0d12, 18), { at: [s * (p[0] + o[0] * .025), p[1], p[2]], rot: [Math.PI / 2 - Math.asin(o[1]), Math.atan2(s * o[0], o[2]), 0] })); }
      b.add('gel', pad(1.5, .95, .62, white, s * 4.9, 1.7, 60.0, { soft: .1 })); b.add('timber', k.box(1.3, .04, .5, 0x8a5a30, s * 4.9, 2.67, 60.0)); b.add('cloth', pad(.42, .1, .3, 0x2f4a68, s * 4.6, 2.69, 60, { soft: .04 }), pad(.42, .1, .3, 0xf0ece2, s * 5.1, 2.69, 60, { soft: .04 }));
      b.add('glow', ...[0, 1, 2, 3, 4, 5, 6].map(i => k.box(1.5, .02, .03, 0xffd9a0, s * 5.15, 2.3 + i * .72, 58.9 - i * 1.02)));
    }
    b.add('rubber', k.put(k.cyl(.26, .26, 5.2, 0x15171a, 18), { at: [0, 1.25, 66.88], rot: [0, 0, Math.PI / 2] })); for (const x of [-7.6, 7.6]) b.add('rubber', k.put(k.cyl(.3, .3, 2.2, 0x15171a, 18), { at: [x, 1.1, 66.92], rot: [0, 0, Math.PI / 2] }));
    b.add('gel', k.box(6.4, .06, .4, 0x24303f, 0, 1.52, 66.75)); for (const [x, t] of [[-2.7, .3], [2.4, -.5], [3.3, 2.6]]) chair(b, [x, 1.71, 62.4], t, 0x24385a);
  }
  strip(b, [[6.2, 7.1, 52], [6.2, 2.0, 59]], .02); for (const s of [-1, 1]) bollard(b, [s * 7.2, 1.71, 60.6], 1.5); ensign(b, [0, 8.1, 51.9], { kind: 'red', long: 2.4, staff: 4.4, lean: .3 });
  for (const s of [-1, 1]) name(b, [s * 9.62, 10.05, -1.5], 'AL MIRQAB', { w: 5, h: .5, turn: s * Math.PI / 2, colour: '#8d949a', key: 'al-mirqab-side' });
  return b.done();
  function funnel(rows, hex) { return k.skin(rows.map(r => [...r].reverse()), hex); }
}
