import { cabin } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 8.9, B = 2.99;
export const meta = {
  id: 'boat_cabin_9', name: 'Cabin boat with outboards',
  about: 'A dry seat behind glass and two berths under the foredeck: made for fishing at dawn and for the family at noon.',
  kind: 'boat', tints: ['#f2f2ee', '#f2f2ee', '#5b6a75', '#27406b', '#f2f2ee', '#2b2f33'],
  hull: moorings({ length: L, beam: B, draught: .6, height: 3.3, deck: .85, z1: 3.6, platform: 4.1, sternHalf: 1.2, sternY: 1.15, bowZ: -3.7, bowHalf: .45, bowY: 1.55, sideY: 1.25, fenders: 2 }),
};
export const build = (k, detail) => cabin(detail, { length: L, beam: B });
