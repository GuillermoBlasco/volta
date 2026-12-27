import { tug } from '../port/boats/local.js';
import { moorings } from '../port/boats/motor.js';

const L = 37.73, B = 10;
export const meta = {
  id: 'open_arms', name: 'Open Arms', vessel: 'open-arms',
  about: 'A tug of 1974, built in Mallorca, that became a rescue ship. Between two voyages she lies in sight of Columbus.',
  kind: 'boat', hull: moorings({ length: L, beam: B, draught: 5, height: 19.4, deck: 1.6, z1: 18, platform: 18.9, sternHalf: 3.6, sternY: 2.5, bowZ: -15.5, bowHalf: 2.4, bowY: 5.3, sideY: 2.9 }),
};
export const build = (k, detail) => tug(detail, { length: L, beam: B, title: 'OPEN ARMS', port: 'BARCELONA' });
