import { sunOdyssey490 } from '../port/boats/club_bluewater.js';

const L = 14.42, B = 4.49;
export const meta = {
  id: 'sail_15', name: 'Jeanneau Sun Odyssey 490',
  about: 'The side decks slope down to the wheels, so that crew can walk aft without climbing over a bench.',
  kind: 'boat', tints: ['#7d8387', '#26364f', '#a99d88', '#2d3134', '#1f3557', '#4b5a52'],
  hull: { length: L, beam: B, draught: 2.24, height: 20.1, deck: 1.25, stern: [0, 1.38, 6.92], cleats: [[-1.73, 1.48, 6.82], [1.73, 1.48, 6.82], [-0.46, 1.79, -5.85], [0.46, 1.79, -5.85]], fenders: [[-2.18, 1.45, 5.4], [2.18, 1.45, 5.4], [-2.26, 1.55, 1.65], [2.26, 1.55, 1.65], [-1.79, 1.67, -2.1], [1.79, 1.67, -2.1]] },
};
export const build = (k, detail) => sunOdyssey490(detail, { length: L });
