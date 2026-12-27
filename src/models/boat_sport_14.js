import { sport } from '../port/boats/small.js';

const L = 14, B = 4.2;
export const meta = {
  id: 'boat_sport_14', name: 'Open sports boat, 14 m',
  about: 'High bulwarks and one level deck: you walk all the way round without a step.',
  kind: 'boat', tints: ['#3f454b', '#8b9298', '#27333d', '#f0f0ec', '#5b6a5c', '#1c2023'],
  hull: { length: L, beam: B, draught: 1, height: 4.82, deck: 0.95, stern: [1.6, 0.96, 5.75], cleats: [[-1.8, 1.32, 5.55], [1.8, 1.32, 5.55], [-0.91, 1.83, -5.72], [0.91, 1.83, -5.72]], fenders: [[-2.03, 1.47, 4.48], [2.03, 1.47, 4.48], [-2.1, 1.69, 1.26], [2.1, 1.69, 1.26], [-2.09, 1.8, -1.96], [2.09, 1.8, -1.96]] },
};
export const build = (k, detail) => sport(detail, { length: L, beam: B });
