import { trawler } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 21.5, B = 6;
export const meta = {
  id: 'boat_seiner_21', name: 'Teranyina',
  about: 'By night the lamp boat draws anchovy and sardine to the light, and the net is closed round them like a purse.',
  kind: 'boat', tints: ['#eceae2', '#2f5f8a', '#2a7f86', '#eceae2', '#2f6b4f'],
  hull: moorings({ length: L, beam: B, draught: 2.4, height: 9.7, deck: 1.1, z1: 10.2, platform: 10.5, sternHalf: 2.3, sternY: 2, bowZ: -8, bowHalf: 1.7, bowY: 3.3, sideY: 2 }),
};
export const build = (k, detail) => trawler(detail, { length: L, beam: B, title: 'NOVA GAVINA', folio: '3a BA-2-3-98', seine: true });
