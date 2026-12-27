import { golondrina } from '../port/boats/local.js';

const L = 22, B = 5.92;
export const meta = {
  id: 'golondrina_encarnacion', name: 'Golondrina Encarnación', vessel: 'encarnacion',
  about: 'A golondrina of 1953 with two open decks: the red life rings along her rail are known to every child of the city.',
  kind: 'boat', hull: { length: L, beam: B, draught: 1.4, height: 8.8, deck: 0.9, stern: [0, 1.17, 11.28], cleats: [[-1.86, 0.85, 10.47], [1.86, 0.85, 10.47], [-1.61, 1.77, -8.96], [1.61, 1.77, -8.96]], fenders: [[-2.49, 1.46, 8.32], [2.49, 1.46, 8.32], [-2.91, 1.36, 2.58], [2.91, 1.36, 2.58], [-2.98, 1.49, -3.15], [2.98, 1.49, -3.15]] },
};
export const build = (k, detail) => golondrina(detail, { length: L, beam: B, title: 'ENCARNACIÓN' });
