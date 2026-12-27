import { sport } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 14, B = 4.2;
export const meta = {
  id: 'boat_sport_14', name: 'Open sports boat, 14 m',
  about: 'High bulwarks and one level deck: you walk all the way round without a step.',
  kind: 'boat', tints: ['#3f454b', '#8b9298', '#27333d', '#f0f0ec', '#5b6a5c', '#1c2023'],
  hull: moorings({ length: L, beam: B, draught: 1, height: 3.4, deck: .95, z1: 5.6, platform: 7, sternHalf: 1.8, sternY: 1.35, bowZ: -5.6, bowHalf: .9, bowY: 1.85, sideY: 1.65 }),
};
export const build = (k, detail) => sport(detail, { length: L, beam: B });
