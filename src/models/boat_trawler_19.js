import { trawler } from '../port/boats/small.js';

const L = 19, B = 5.6;
export const meta = {
  id: 'boat_trawler_19', name: 'Barca d’arrossegament',
  about: 'The trawlers of the Barceloneta leave before dawn and sell by auction on their own quay in the afternoon.',
  kind: 'boat', tints: ['#2f5f8a', '#2f6b4f', '#1f3f6a', '#8a2f26', '#2a7f86'],
  hull: { length: L, beam: B, draught: 2.6, height: 10.05, deck: 1.1, stern: [0, 1.95, 9.35], cleats: [[-2.32, 2.01, 9.29], [2.32, 2.01, 9.29], [-1.48, 3.16, -7.12], [1.48, 3.16, -7.12]], fenders: [[-2.61, 1.96, 7.2], [2.61, 1.96, 7.2], [-2.8, 1.96, 2.38], [2.8, 1.96, 2.38], [-2.79, 2.49, -2.45], [2.79, 2.49, -2.45]] },
};
export const build = (k, detail) => trawler(detail, { length: L, beam: B });
