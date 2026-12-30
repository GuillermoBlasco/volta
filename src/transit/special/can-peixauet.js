// Can Peixauet (Sánchez i Piulachs): 40 m down by six lifts between red and yellow ribs; an orange drum bulges into a wide hall of black stone with bare round columns, and two ways lead out to the avenue.
import { towards, storeys, beside } from './clones/l9.js'; import { liftWell, shells, FINISH } from './clones/l9-lifts.js'; import { H as ground } from '../../land.js';
const WELL = [3344.9, -6387.7], BLACK = { kind: 'granite', color: '#25231f', joint: '#0c0b0a', gloss: .85, size: [120, 60], gap: .3 }, BARE = { kind: 'concrete', color: '#a5a49c', size: [240, 90], gloss: .15 };
export function facts(f) { f.lit = true; towards(f, 'can-peixauet', WELL); f.parts[0].look = shells(); }
export async function annex(K, S) {
  const [lo, up] = storeys(S), street = ground(...WELL) - S.frame.y; await liftWell(K, S, lo, up, { along: beside(S, lo, WELL), lifts: 6, top: street - 7.5, hall: { u: 32, v: [-8, 14], low: 5.4, disk: 4.4, portal: [-4.2, 6.2], gateAt: -2.4, columns: [[-3.5, 21], [6, 21], [-3.5, 27], [6, 27]], column: BARE, exits: [{ x: -8, u: 28, turn: -Math.PI / 2, w: 2.1 }, { x: 14, u: 28, turn: Math.PI / 2, w: 2.1 }],
    set: (H, c) => { const stone = c.fin(BLACK); H.machines(3, c.Z(31.9), Math.PI, 3); H.solid(s => { s.wall([-7.96, c.Z(12)], [-7.96, c.Z(25.8)], c.y, c.y + 3.4, stone); s.wall([-8, c.Z(31.96)], [14, c.Z(31.96)], c.y, c.y + 3.4, stone); }); } } });
}
