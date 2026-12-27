import { trawler } from '../port/boats/small.js';

const L = 21.5, B = 6;
export const meta = {
  id: 'boat_seiner_21', name: 'Teranyina',
  about: 'By night the lamp boat draws anchovy and sardine to the light, and the net is closed round them like a purse.',
  kind: 'boat', tints: ['#eceae2', '#8fb3c9', '#eceae2', '#d9d2b8', '#6fa39a'],
  hull: { length: L, beam: B, draught: 2.4, height: 10.05, deck: 1.1, stern: [0, 1.95, 10.6], cleats: [[-2.5, 2.01, 10.54], [2.5, 2.01, 10.54], [-1.58, 3.16, -8.09], [1.58, 3.16, -8.09]], fenders: [[-2.79, 1.96, 8.16], [2.79, 1.96, 8.16], [-2.99, 1.96, 2.68], [2.99, 1.96, 2.68], [-2.99, 2.49, -2.8], [2.99, 2.49, -2.8]] },
};
export const build = (k, detail) => trawler(detail, { length: L, beam: B, title: 'NOVA GAVINA', folio: '3a BA-2-3-98', seine: true, ink: '#1c3350' });
