import { oceanis40 } from '../port/boats/club_oceanis.js';

const L = 12.87, B = 4.18;
export const meta = {
  id: 'sail_12', name: 'Beneteau Oceanis 40.1',
  about: 'Two wheels leave the middle of the cockpit free, so that one can walk straight through to the bathing step.',
  kind: 'boat', tints: ['#1f3557', '#26364f', '#7c8288', '#5a1f28', '#b7ab96', '#2d3134', '#235a5e'],
  hull: { length: L, beam: B, draught: 2.17, height: 18.4, deck: 1.2, stern: [0, 1.0, 6.25], cleats: [[-1.9, 1.35, 5.7], [1.9, 1.35, 5.7], [-0.4, 1.6, -4.9], [0.4, 1.6, -4.9]], fenders: [[-2.01, 1.39, 4.72], [2.01, 1.39, 4.72], [-2.0, 1.42, 1.43], [2.0, 1.42, 1.43], [-1.45, 1.5, -1.85], [1.45, 1.5, -1.85]] },
};
export const build = (k, detail) => oceanis40(detail, { length: L });
