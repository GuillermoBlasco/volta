import { llagut } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 7.2, B = 2.5;
export const meta = {
  id: 'boat_llagut', name: 'Llagut',
  about: 'The high wooden stem of a llagut once served to haul it up the beach; on this coast it is the sign of a true boat.',
  kind: 'boat', tints: ['#2f6b9a', '#eeeae0', '#2f6b4f', '#8a2f26', '#d9a93a', '#3f8a8a'],
  hull: moorings({ length: L, beam: B, draught: .6, height: 2.3, deck: .8, z1: 3.3, platform: 3.6, sternHalf: .3, sternY: 1, bowZ: -2.9, bowHalf: .3, bowY: 1.1, sideY: .85, fenders: 2 }),
};
export const build = (k, detail) => llagut(detail, { length: L, beam: B });
