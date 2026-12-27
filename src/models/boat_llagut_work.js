import { llagut } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 8.6, B = 2.8;
export const meta = {
  id: 'boat_llagut_work', name: 'Small fishing boat',
  about: 'Boats like this one set trammel nets close to the shore in the evening and lift them before sunrise.',
  kind: 'boat', tints: ['#2f6b9a', '#eeeae0', '#2f6b4f', '#3f8a8a', '#c9502e'],
  hull: moorings({ length: L, beam: B, draught: .8, height: 3.9, deck: .8, z1: 3.9, platform: 4.3, sternHalf: .35, sternY: 1, bowZ: -3.6, bowHalf: .3, bowY: 1.1, sideY: .85, fenders: 2 }),
};
export const build = (k, detail) => llagut(detail, { length: L, beam: B, work: true });
