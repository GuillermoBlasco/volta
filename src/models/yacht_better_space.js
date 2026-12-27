import { support } from '../port/boats/support.js';
import { moorings } from '../port/boats/motor.js';

const L = 55.51, B = 9.25;
export const meta = {
  id: 'yacht_better_space', name: 'Better Space', vessel: 'better-space',
  about: 'Where the sailing yacht Better Place goes, Better Space follows with everything that does not fit under a teak deck.',
  kind: 'boat', hull: moorings({ length: L, beam: B, draught: 3.2, height: 14, deck: 2.1, z1: 27.4, platform: 27.75, sternHalf: 3.9, sternY: 2.8, bowZ: -22, bowHalf: 2.2, bowY: 7, sideY: 2.8, fenders: 4 }),
};
export const build = (k, detail) => support(detail, { length: L, beam: B, title: 'BETTER SPACE', port: 'VALLETTA', c: { bow: 0xeeeeeb, boot: 0x1b2f5e, panel: 0xeeeeeb, aft: 0x1b2f5e, stern: 0x1b2f5e, house: 0xf0f0ee, roof: 0x1d2429, tender: 0x1f3f9a } });
