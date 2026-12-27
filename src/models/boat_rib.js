import { rib } from '../port/boats/small.js';
import { moorings } from '../port/boats/motor.js';

const L = 7.34, B = 2.9;
export const meta = {
  id: 'boat_rib', name: 'Rigid inflatable boat',
  about: 'A stiff hull between two tubes full of air: harbour crews, divers and sailing coaches all use one.',
  kind: 'boat', tints: ['#c9ccce', '#4a4f54', '#1e2124', '#c9ccce', '#8b2a24', '#27406b'],
  hull: moorings({ length: L, beam: B, draught: .6, height: 2.1, deck: .5, z1: 2.9, platform: 3.0, sternHalf: .8, bowZ: -2.7, bowHalf: .3, bowY: .88, sideY: .85, fenders: 2 }),
};
export const build = (k, detail) => rib(detail, { length: L, beam: B });
