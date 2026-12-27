import { mirror, rod, box, put } from '../../kit.js';
import { mix, sheet, pipe } from './lines.js';
import { lines, shell, deck, inlay } from './hull.js';
import { house, slab, fin } from './house.js';
import { Boat, pad } from './boat.js';
import { rail, cleat, fender, sofa, table, ensign, hatch, stairs, WHITE, STEEL } from './outfit.js';
import { rig, bimini } from './rig.js';
import { helm, winch } from './sail.js';

/** A sailing catamaran for cruising: two slim hulls, a bridge deck with a saloon, trampolines before it, the wheel raised at its aft corner. */
export function catamaran(detail, { length: L, beam: B, hullBeam = 2.1 }) {
  const b = new Boat(detail), c = B / 2 - hullBeam / 2, z1 = L / 2 - .1, white = WHITE;
  for (const side of [-1, 1]) {
    const own = new Boat(detail), h = lines({ z0: -L / 2, z1, beam: hullBeam, sheer: [[0, 2.02], [.5, 1.86], [.78, 1.8], [.84, 1.35], [.9, .9], [.95, .55], [1, .42]], bow: [[-.4, .5], [0, .02], [2, 0]], deck: { widest: .5, entry: 2, stern: .86 }, water: { widest: .55, entry: 1.6, stern: .7 }, narrow: .66, flare: [[0, 1], [.5, .55]], depth: .5, bilge: 2, stem: .04, stations: 34, breaks: [.8, .87, .93] }, b.far);
    shell(own, h, { slot: 'gel', boot: [.06, .15], bootHex: 0x3b4147, bottom: 0x20262c, transom: 0 }); deck(own, h, { t1: .8, hex: 0xe9e8e2, slot: 'gel', y: t => h.sheerTrue(t) - .01, inset: .015 });
    deck(own, h, { t0: .8, y: t => h.sheerTrue(t) - .012, inset: .1, edge: .02 });
    const outer = side > 0 ? 1 : -1, keep = g => { const P = g.attributes.position; let s = 0; for (let i = 0; i < P.count; i++) s += P.getX(i); return Math.sign(s) === outer; };
    const glass = new Boat(detail); inlay(glass, h, { z0: -3.6, z1: -1.2, low: 1.05, high: 1.4, round: .3, lean: .2 }); inlay(glass, h, { z0: .1, z1: 2.9, low: 1.05, high: 1.4, round: .3, lean: .2 }); for (const [slot, list] of Object.entries(glass.parts)) own.add(slot, list.filter(keep));
    for (const [slot, list] of Object.entries(own.parts)) b.add(slot, put(list, { at: [side * c, 0, 0] }));
    if (!b.far) for (const t of [.1, .56, .8]) cleat(b, [side * (c + h.halfAt(t, 1.8) - .1), h.sheerTrue(t) + .01, h.zAt(t, 1)], 0, 1);
    if (!b.far) for (const t of [.42, .58, .74]) { const x = side * (c + h.halfAt(t, 1.8)); fender(b, [x, 1.95, h.zAt(t, 1)], side * (c + h.halfAt(t, .85) + .17), .85, { r: .14, long: .62 }); }
    const path = [.07, .2, .35, .5, .65, .78].map(t => [side * (c + h.halfAt(t, 1.8) - .07), h.sheerTrue(t), h.zAt(t, 1.9)]); rail(b, path, { h: .64, gap: 1.6, wires: 1, twice: false, r: .013 });
    hatch(b, [side * c, 1.98, -4.2], .5, .5); hatch(b, [side * c, 1.9, -1.9], .45, .45);
  }
  // bridge deck, crossbeam, trampolines
  const w = c - .55, y = 1.72; b.add('gel', box(w * 2, .95, 7.6, white, 0, y - .5, .1)); slab(b, { front: -4.1, back: 4.6, half: c + .3, nose: .1, square: 20, corner: .05 }, y + .06, { thick: .3, hex: white });
  b.add('gel', rod([-c, 1.86, -6.0], [c, 1.86, -6.0], .09, 0xdfe1e2, .09, b.far ? 4 : 8)); b.near('chrome', () => [rod([-.0, 1.86, -6.0], [0, 2.4, -6.0], .03, STEEL, .03, 5), rod([-c, 1.95, -6.0], [0, 2.4, -6.0], .012, STEEL, .012, 4), rod([c, 1.95, -6.0], [0, 2.4, -6.0], .012, STEEL, .012, 4)]);
  { const x0 = .42, x1 = c - .3, n = b.far ? 1 : 22, m = b.far ? 1 : 12, mesh = []; if (b.far) mesh.push(sheet([[[x0, 1.74, -5.9], [x0, 1.74, -4.1]], [[x1, 1.74, -5.9], [x1, 1.74, -4.1]]], 0x8d9296, true)); else { for (let i = 0; i <= n; i++) { const z = mix(-5.9, -4.1, i / n); mesh.push(box(x1 - x0, .008, .022, 0x5a5f63, (x0 + x1) / 2, 1.74, z)); } for (let i = 0; i <= m * 2; i++) mesh.push(box(.022, .008, 1.8, 0x5a5f63, mix(x0, x1, i / m / 2), 1.746, -5.0)); } b.add('cloth', mirror(mesh)); b.add('gel', box(.8, .1, 2.0, white, 0, 1.76, -5.0)); }
  // saloon with a wraparound window, roof over the cockpit
  const low = { front: -3.25, back: 1.9, half: 2.45, nose: 1.6, square: 3.2, corner: .1 }, high = { front: -2.15, back: 1.9, half: 2.25, nose: 1.4, square: 3.2, corner: .1 }; house(b, { y0: y, y1: 3.12, low, high, hex: white, bands: [{ from: 2.18, to: 2.86, start: 0, end: .88, posts: [.12, .24, .42, .62], post: .014, hex: 0x12171b }] });
  slab(b, { front: -2.5, back: 5.1, half: 2.55, aft: 2.4, nose: 1.3, square: 3.4, corner: .4 }, 3.28, { thick: .2, soft: .08, hex: white, camber: .06, lights: 1.3 });
  b.near('pane', () => box(3.6, 1.25, .03, 0x14191d, 0, 2.42, 1.93)); fin(b, [[4.35, y], [4.75, y], [4.95, 3.1], [4.6, 3.1]], 2.3, { thick: .1, hex: white });
  deckTeak(b, y + .075); sofa(b, [-1.55, y + .06, 4.15], 1.7, .7, { hex: 0xb9b3a6 }); sofa(b, [-2.0, y + .06, 3.0], 1.8, .65, { turn: -Math.PI / 2, hex: 0xb9b3a6 }); table(b, [-.9, y + .06, 3.0], .85, 1.5);
  for (const s of [-1, 1]) stairs(b, [s * c, .44, z1 - .35], 1.0, 1.7, 1.3, { n: 5 });
  // wheel on the starboard quarter of the roof
  b.near('gel', () => pad(1.3, .75, 1.3, white, 1.9, 3.0, 2.4, { soft: .1 })); helm(b, [1.9, 3.3, 1.7], .38); b.near('cloth', () => [pad(1.2, .12, .5, 0xb9b3a6, 1.9, 3.75, 2.6, { soft: .04 }), pad(1.2, .45, .12, 0xb9b3a6, 1.9, 3.85, 2.88, { soft: .04 })]); bimini(b, { z0: .9, z1: 3.3, y: 5.35, foot: 3.3, half: .95 }); for (const x of [.9, 1.15]) winch(b, [x, 3.32, 1.3], 1.1);
  b.near('pane', () => [[-1.2, 3.35, .2], [-1.2, 3.35, 1.7], [-1.2, 3.35, 3.2]].map(p => box(1.5, .03, 1.2, 0x10131a, ...p)));
  rig(b, { z: -1.05, foot: 3.3, top: 20.2, r: .125, spreaders: 1, chain: [B / 2 - .35, 1.95, .75], stem: [2.42, -6.0], boom: { y: 4.95, long: 5.1, pack: .4, rise: .1 }, sweep: .3, fractional: .1 });
  // davits with a dinghy
  if (!b.far) { for (const s of [-1, 1]) b.add('chrome', pipe([[s * 1.3, 2.0, 4.6], [s * 1.3, 2.5, 5.2], [s * 1.3, 2.5, 6.1]], .035, STEEL, 6)); b.group([0, 1.5, 5.75], Math.PI / 2, g => dinghy(g)); }
  ensign(b, [-2.2, 1.9, 4.75], { long: .7, staff: 1.2 });
  return b.done();
}
function deckTeak(b, y) { b.add('teak', sheet([[[-2.2, y, 2.0], [2.2, y, 2.0]], [[-2.2, y, 4.5], [2.2, y, 4.5]]], 0x997d5e, true)); }
/** A small inflatable, three metres long, as it hangs in davits. */
export function dinghy(g, { hex = 0xb9bdc0, long = 3 } = {}) { const l = long / 2, path = [[.55, 0, l], [.58, 0, 0], [.5, .03, -l * .62], [.24, .08, -l * .92], [0, .1, -l]]; g.add('rubber', mirror(pipe(path, .19, hex, 8, true))); g.add('gel', sheet([[[-.5, -.06, l * .9], [.5, -.06, l * .9]], [[-.5, -.06, -l * .5], [.5, -.06, -l * .5]], [[-.1, 0, -l * .9], [.1, 0, -l * .9]]], 0xd9dbda), box(1.0, .34, .05, 0xd9dbda, 0, .05, l * .9)); }
