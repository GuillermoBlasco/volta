import { runabout } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 6.46, B = 2.4;
export const meta = {
  id: 'boat_runabout', name: 'Open motorboat',
  about: 'Six metres, one outboard and an awning: enough for a morning in a cove and back before the wind.',
  kind: 'boat', tints: ['#f2f2ee', '#f2f2ee', '#27406b', '#7d8387', '#f2f2ee', '#8a1f28'],
  hull: moorings({ length: L, beam: B, draught: .45, height: 2.25, deck: .8, z1: 2.5, platform: 3.0, sternHalf: .95, bowZ: -2.6, bowHalf: .35, bowY: 1.1, sideY: .9, fenders: 2 }),
};
export const build = (k, detail) => runabout(detail, { length: L, beam: B });
