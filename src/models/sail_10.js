import { puma34 } from '../port/boats/club_classics.js';

const L = 10.35, B = 3.4;
export const meta = {
  id: 'sail_10', name: 'Puma 34',
  about: 'Built when berths were cheap: a deep hull, a long keel fin, and an owner who does the varnish in January.',
  kind: 'boat', tints: ['#2f5f8a', '#7a1f24', '#2b5b4a', '#c3b59a', '#22406b', '#4c5257', '#b8862f'],
  hull: { length: L, beam: B, draught: 1.85, height: 14.7, deck: 1, stern: [0, 1.03, 5.15], cleats: [[-0.95, 0.81, 4.87], [0.95, 0.81, 4.87], [-0.44, 1.43, -4.21], [0.44, 1.43, -4.21]], fenders: [[-1.43, 1.27, 3.88], [1.43, 1.27, 3.88], [-1.54, 1.29, -1.47], [1.54, 1.29, -1.47]] },
};
export const build = (k, detail) => puma34(detail, { length: L });
