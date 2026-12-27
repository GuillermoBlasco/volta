import { cabin } from '../port/boats/small.js';

const L = 8.9, B = 2.99;
export const meta = {
  id: 'boat_cabin_9', name: 'Cabin boat with outboards',
  about: 'A dry seat behind glass and two berths under the foredeck: made for fishing at dawn and for the family at noon.',
  kind: 'boat', tints: ['#f2f2ee', '#f2f2ee', '#5b6a75', '#27406b', '#f2f2ee', '#2b2f33'],
  hull: { length: L, beam: B, draught: 0.6, height: 4.55, deck: 0.85, stern: [0, 1.1, 4.09], cleats: [[-1.21, 1.15, 3.68], [1.21, 1.15, 3.68], [-0.43, 1.54, -3.75], [0.43, 1.54, -3.75]], fenders: [[-1.48, 1.22, 2.88], [1.48, 1.22, 2.88], [-1.48, 1.47, -1.3], [1.48, 1.47, -1.3]] },
};
export const build = (k, detail) => cabin(detail, { length: L, beam: B });
