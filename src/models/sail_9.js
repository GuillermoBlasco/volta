import { oceanis30 } from '../port/boats/club_oceanis.js';

const L = 9.53, B = 2.99;
export const meta = {
  id: 'sail_9', name: 'Beneteau Oceanis 30.1',
  about: 'Nine metres, one mast and four berths: the kind of boat most sailors in this harbour begin with.',
  kind: 'boat', tints: ['#223a63', '#35608a', '#8a1f28', '#5f6a70', '#2b5b4a', '#c3b59a', '#1f2f3f'],
  hull: { length: L, beam: B, draught: 1.88, height: 13.7, deck: 1.02, stern: [0, 1.01, 4.71], cleats: [[-1.33, 1.12, 4.33], [1.33, 1.12, 4.33], [-0.23, 1.35, -3.91], [0.23, 1.35, -3.91]], fenders: [[-1.48, 1.38, 3.44], [1.48, 1.38, 3.44], [-1.18, 1.28, -1.4], [1.18, 1.28, -1.4]] },
};
export const build = (k, detail) => oceanis30(detail, { length: L });
