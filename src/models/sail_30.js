import { southernWind96 } from '../port/boats/club_bluewater.js';

const L = 31.41, B = 6.95;
export const meta = {
  id: 'sail_30', name: 'Southern Wind 96',
  about: 'Her mast stands more than forty metres above the water, twice as high as the houses of the Barceloneta.',
  kind: 'boat', tints: ['#0f1a2b', '#eceeed', '#5c646b', '#22262a', '#0f1a2b', '#a9b0b3'],
  hull: { length: L, beam: B, draught: 4.5, height: 43, deck: 1.75, stern: [0, 1.86, 15.4], cleats: [[-2.56, 1.33, 14.97], [2.56, 1.33, 14.97], [-0.42, 2.29, -12.5], [0.42, 2.29, -12.5]], fenders: [[-3.1, 1.94, 11.92], [3.1, 1.94, 11.92], [-3.47, 2.02, 6.48], [3.47, 2.02, 6.48], [-3.41, 2.09, 1.03], [3.41, 2.09, 1.03], [-2.76, 2.25, -4.41], [2.76, 2.25, -4.41]] },
};
export const build = (k, detail) => southernWind96(detail, { length: L });
