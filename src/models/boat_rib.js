import { rib } from '../port/boats/small.js';

const L = 7.34, B = 2.9;
export const meta = {
  id: 'boat_rib', name: 'Rigid inflatable boat',
  about: 'A stiff hull between two tubes full of air: harbour crews, divers and sailing coaches all use one.',
  kind: 'boat', tints: ['#c9ccce', '#4a4f54', '#1e2124', '#c9ccce', '#8b2a24', '#27406b'],
  hull: { length: L, beam: B, draught: 0.6, height: 2.16, deck: 0.5, stern: [0, 0.42, 2.95], cleats: [[-0.85, 0.4, 3.07], [0.85, 0.4, 3.07], [-0.26, 0.76, -2.75], [0.26, 0.76, -2.75]], fenders: [[-1.45, 0.66, 2.32], [1.45, 0.66, 2.32], [-1.44, 0.72, -0.94], [1.44, 0.72, -0.94]] },
};
export const build = (k, detail) => rib(detail, { length: L, beam: B });
