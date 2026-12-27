import { llaut } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 10.53, B = 3.8;
export const meta = {
  id: 'boat_llaut_10', name: 'Llaüt',
  about: 'The working boat of the Balearic fishermen became the slow and comfortable summer boat of this coast.',
  kind: 'boat', tints: ['#f2f1ea', '#1f3f5c', '#f2f1ea', '#2f5f57', '#f2f1ea', '#6d8796'],
  hull: moorings({ length: L, beam: B, draught: 1, height: 4.4, deck: .9, z1: 4.7, platform: 5.2, sternHalf: 1, sternY: 1.5, bowZ: -4.3, bowHalf: .6, bowY: 1.85, sideY: 1.45 }),
};
export const build = (k, detail) => llaut(detail, { length: L, beam: B });
