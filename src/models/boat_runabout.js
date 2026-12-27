import { runabout } from '../port/boats/small.js';

const L = 6.46, B = 2.4;
export const meta = {
  id: 'boat_runabout', name: 'Open motorboat',
  about: 'Six metres, one outboard and an awning: enough for a morning in a cove and back before the wind.',
  kind: 'boat', tints: ['#f2f2ee', '#f2f2ee', '#27406b', '#7d8387', '#f2f2ee', '#8a1f28'],
  hull: { length: L, beam: B, draught: 0.45, height: 2.25, deck: 0.8, stern: [0, 1.12, 2.99], cleats: [[-0.94, 0.82, 2.61], [0.94, 0.82, 2.61], [-0.41, 1.02, -2.6], [0.41, 1.02, -2.6]], fenders: [[-1.2, 0.9, 2], [1.2, 0.9, 2], [-1.21, 0.99, -0.91], [1.21, 0.99, -0.91]] },
};
export const build = (k, detail) => runabout(detail, { length: L, beam: B });
