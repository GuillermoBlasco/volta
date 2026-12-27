import { pailebot } from '../port/boats/local.js';

const L = 47, B = 8.5;
export const meta = {
  id: 'santa_eulalia', name: 'Pailebot Santa Eulàlia', vessel: 'santa-eulalia',
  about: 'Launched at Torrevieja in 1918 to carry cargo under sail; the Maritime Museum saved her, and on Saturdays she still puts to sea.',
  kind: 'boat', hull: { length: L, beam: B, draught: 4.05, height: 28.6, deck: 1.75, stern: [0, 3.3, 20], cleats: [[-2.41, 3.23, 18.06], [2.41, 3.23, 18.06], [-1.39, 3.39, -13.01], [1.39, 3.39, -13.01]], fenders: [[-3.31, 2.92, 14.72], [3.31, 2.92, 14.72], [-4.21, 2.56, 5.08], [4.21, 2.56, 5.08], [-4.05, 3.05, -4.55], [4.05, 3.05, -4.55]] },
};
export const build = (k, detail) => pailebot(detail, { length: L, beam: B, title: 'SANTA EULÀLIA', port: 'BARCELONA' });
