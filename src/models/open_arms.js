import { tug } from '../port/boats/local.js';

const L = 37.73, B = 10;
export const meta = {
  id: 'open_arms', name: 'Open Arms', vessel: 'open-arms',
  about: 'A tug of 1974, built in Mallorca, that became a rescue ship. Between two voyages she lies in sight of Columbus.',
  kind: 'boat', hull: { length: L, beam: B, draught: 5, height: 19.44, deck: 1.6, stern: [0, 2.5, 18.9], cleats: [[-4.03, 2.53, 18.57], [4.03, 2.53, 18.57], [-2.44, 5, -15.49], [2.44, 5, -15.49]], fenders: [[-4.53, 2.6, 14.4], [4.53, 2.6, 14.4], [-4.96, 2.78, 4.49], [4.96, 2.78, 4.49], [-4.77, 3.31, -5.42], [4.77, 3.31, -5.42]] },
};
export const build = (k, detail) => tug(detail, { length: L, beam: B, title: 'OPEN ARMS', port: 'BARCELONA' });
