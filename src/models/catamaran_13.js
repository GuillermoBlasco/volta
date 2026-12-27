import { catamaran } from '../port/boats/catamaran.js';
import { moorings } from '../port/boats/motor.js';

const L = 12.8, B = 7.7;
export const meta = {
  id: 'catamaran_13', name: 'Cruising catamaran, 42 feet',
  about: 'Two hulls need no lead keel and hardly heel, but they pay for two berths in most marinas.',
  kind: 'boat', tints: ['#7d8387', '#26364f', '#2d3134', '#b3a78f', '#1f3557'],
  hull: moorings({ length: L, beam: B, draught: 1.25, height: 20.65, deck: 1.55, z1: 5.5, platform: 6.4, sternHalf: 3.2, sternY: 1.3, bowZ: -5.2, bowHalf: 2.9, bowY: 1.95, sideY: 1.75 }),
};
export const build = (k, detail) => catamaran(detail, { length: L, beam: B });
