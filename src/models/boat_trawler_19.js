import { trawler } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 19, B = 5.6;
export const meta = {
  id: 'boat_trawler_19', name: 'Barca d’arrossegament',
  about: 'The trawlers of the Barceloneta leave before dawn and sell by auction on their own quay in the afternoon.',
  kind: 'boat', tints: ['#2f5f8a', '#2f6b4f', '#1f3f6a', '#8a2f26', '#2a7f86'],
  hull: moorings({ length: L, beam: B, draught: 2.6, height: 9.7, deck: 1.1, z1: 9, platform: 9.3, sternHalf: 2.2, sternY: 2, bowZ: -7, bowHalf: 1.6, bowY: 3.3, sideY: 2 }),
};
export const build = (k, detail) => trawler(detail, { length: L, beam: B });
