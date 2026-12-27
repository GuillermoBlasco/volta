import { catamaran } from '../port/boats/catamaran.js';

const L = 12.8, B = 7.7;
export const meta = {
  id: 'catamaran_13', name: 'Cruising catamaran, 42 feet',
  about: 'Two hulls need no lead keel and hardly heel, but they pay for two berths in most marinas.',
  kind: 'boat', tints: ['#7d8387', '#26364f', '#2d3134', '#b3a78f', '#1f3557'],
  hull: { length: L, beam: B, draught: 1.25, height: 20.7, deck: 1.55, stern: [2.8, 0.5, 6.3], cleats: [[-3.27, 0.97, 5.59], [3.27, 0.97, 5.59], [-2.8, 1.98, -5.18], [2.8, 1.98, -5.18]], fenders: [[-3.78, 1.32, 4.4], [3.78, 1.32, 4.4], [-3.85, 1.84, 1.29], [3.85, 1.84, 1.29], [-3.8, 1.91, -1.82], [3.8, 1.91, -1.82]] },
};
export const build = (k, detail) => catamaran(detail, { length: L, beam: B });
