import { support } from '../port/boats/support.js';

const L = 55.51, B = 9.25;
export const meta = {
  id: 'yacht_better_space', name: 'Better Space', vessel: 'better-space',
  about: 'Where the sailing yacht Better Place goes, Better Space follows with everything that does not fit under a teak deck.',
  kind: 'boat', hull: { length: L, beam: B, draught: 3.2, height: 17.2, deck: 2.1, stern: [0, 2.8, 27.75], cleats: [[-3.95, 2.1, 27.75], [3.95, 2.1, 27.75], [-1.78, 7.47, -21.85], [1.78, 7.47, -21.85]], fenders: [[-4.57, 2.86, 21.92], [4.57, 2.86, 21.92], [-4.62, 2.89, 12.05], [4.62, 2.89, 12.05], [-4.61, 3.85, 2.17], [4.61, 3.85, 2.17], [-4.13, 3.89, -7.7], [4.13, 3.89, -7.7]] },
};
export const build = (k, detail) => support(detail, { length: L, beam: B, title: 'BETTER SPACE', port: 'VALLETTA', c: { bow: 0xeeeeeb, boot: 0x1b2f5e, panel: 0xeeeeeb, aft: 0x1b2f5e, stern: 0x1b2f5e, house: 0xf0f0ee, roof: 0x1d2429, tender: 0x1f3f9a } });
