import { llagut } from '../port/boats/small.js';

const L = 7.2, B = 2.5;
export const meta = {
  id: 'boat_llagut', name: 'Llagut',
  about: 'The high wooden stem of a llagut once served to haul it up the beach; on this coast it is the sign of a true boat.',
  kind: 'boat', tints: ['#2f6b9a', '#eeeae0', '#2f6b4f', '#8a2f26', '#d9a93a', '#3f8a8a'],
  hull: { length: L, beam: B, draught: 0.6, height: 2.27, deck: 0.8, stern: [0, 0.9, 3.61], cleats: [[-0.32, 0.98, 3.27], [0.32, 0.98, 3.27], [-0.5, 1.07, -2.94], [0.5, 1.07, -2.94]], fenders: [[-0.9, 0.96, 2.64], [0.9, 0.96, 2.64], [-1.25, 0.93, -1.02], [1.25, 0.93, -1.02]] },
};
export const build = (k, detail) => llagut(detail, { length: L, beam: B });
