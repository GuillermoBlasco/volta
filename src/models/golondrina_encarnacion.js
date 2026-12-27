import { golondrina } from '../port/boats/local.js';
import { moorings } from '../port/boats/motor.js';

const L = 22, B = 5.92;
export const meta = {
  id: 'golondrina_encarnacion', name: 'Golondrina Encarnación', vessel: 'encarnacion',
  about: 'A golondrina of 1953 with two open decks: the red life rings along her rail are known to every child of the city.',
  kind: 'boat', hull: moorings({ length: L, beam: B, draught: 1.4, height: 8.8, deck: .9, z1: 10.4, platform: 11.3, sternHalf: 1.8, sternY: 1.5, bowZ: -9, bowHalf: 1.4, bowY: 1.8, sideY: 1.35 }),
};
export const build = (k, detail) => golondrina(detail, { length: L, beam: B, title: 'ENCARNACIÓN' });
