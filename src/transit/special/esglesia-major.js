// Església Major (Sánchez i Piulachs): four large lifts, 58 m down; a hall of grey steel with one orange wall under a rim of slats, and from it a white vaulted tunnel to the far way out.
import { towards, storeys, beside } from './clones/l9.js'; import { liftWell, shells, FINISH } from './clones/l9-lifts.js'; import { H as ground } from '../../land.js';
const WELL = [3538.1, -7498.7], STEEL = { ...FINISH.SHINE, color: '#8f918c', size: [120, 120] };
export function facts(f) { f.lit = true; towards(f, 'esglesia-major', WELL); f.parts[0].look = shells(); }
export async function annex(K, S) {
  const [lo, up] = storeys(S), street = ground(...WELL) - S.frame.y; await liftWell(K, S, lo, up, { along: beside(S, lo, WELL), lifts: 4, top: street - 6.5, hall: { u: 27, walls: [[0, 9, STEEL]], exits: [{ x: -8, u: 22.5, turn: -Math.PI / 2, w: 2.5, h: 3.35, tube: 62 }],
    set: (H, c) => { const orange = c.fin(FINISH.ORANGE); H.machines(-7.9, c.Z(18.4), Math.PI / 2, 3); H.solid(s => { s.wall([c.X - .03, c.Z(8)], [c.X - .03, c.Z(-9)], c.y, c.y + 3.4, orange); s.wall([c.X, c.Z(-8.97)], [12, c.Z(-8.97)], c.y, c.y + 3.4, orange); }); } } });
}
