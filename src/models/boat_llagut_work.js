import { llagut } from '../port/boats/small.js';

const L = 8.6, B = 2.8;
export const meta = {
  id: 'boat_llagut_work', name: 'Small fishing boat',
  about: 'Boats like this one set trammel nets close to the shore in the evening and lift them before sunrise.',
  kind: 'boat', tints: ['#2f6b9a', '#eeeae0', '#2f6b4f', '#3f8a8a', '#c9502e'],
  hull: { length: L, beam: B, draught: 0.8, height: 3.92, deck: 0.8, stern: [0, 0.9, 4.31], cleats: [[-0.36, 0.98, 3.91], [0.36, 0.98, 3.91], [-0.44, 0.97, -3.7], [0.44, 0.97, -3.7]], fenders: [[-0.91, 0.96, 3.12], [0.91, 0.96, 3.12], [-1.4, 0.93, -1.26], [1.4, 0.93, -1.26]] },
};
export const build = (k, detail) => llagut(detail, { length: L, beam: B, work: true });
