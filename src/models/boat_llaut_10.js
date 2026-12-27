import { llaut } from '../port/boats/small.js';

const L = 10.53, B = 3.8;
export const meta = {
  id: 'boat_llaut_10', name: 'Llaüt',
  about: 'The working boat of the Balearic fishermen became the slow and comfortable summer boat of this coast.',
  kind: 'boat', tints: ['#f2f1ea', '#1f3f5c', '#f2f1ea', '#2f5f57', '#f2f1ea', '#6d8796'],
  hull: { length: L, beam: B, draught: 1, height: 5.1, deck: 0.9, stern: [0, 1.11, 5.02], cleats: [[-0.88, 1.51, 4.73], [0.88, 1.51, 4.73], [-0.68, 1.86, -4.27], [0.68, 1.86, -4.27]], fenders: [[-1.43, 1.5, 3.76], [1.43, 1.5, 3.76], [-1.91, 1.44, 1.13], [1.91, 1.44, 1.13], [-1.9, 1.59, -1.51], [1.9, 1.59, -1.51]] },
};
export const build = (k, detail) => llaut(detail, { length: L, beam: B });
