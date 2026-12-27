import { pailebot } from '../port/boats/local.js';
import { moorings } from '../port/boats/motor.js';

const L = 47, B = 8.5;
export const meta = {
  id: 'santa_eulalia', name: 'Pailebot Santa Eulàlia', vessel: 'santa-eulalia',
  about: 'Launched at Torrevieja in 1918 to carry cargo under sail; the Maritime Museum saved her, and on Saturdays she still puts to sea.',
  kind: 'boat', hull: moorings({ length: L, beam: B, draught: 4.05, height: 28.5, deck: 1.75, z1: 18.4, platform: 19.6, sternHalf: 2.2, sternY: 3.3, bowZ: -13, bowHalf: 1.4, bowY: 3.7, sideY: 2.6 }),
};
export const build = (k, detail) => pailebot(detail, { length: L, beam: B, title: 'SANTA EULÀLIA', port: 'BARCELONA' });
