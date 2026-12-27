import { first407 } from '../port/boats/club_classics.js';

const L = 12.17, B = 3.78;
export const meta = {
  id: 'sail_12_classic', name: 'Beneteau First 40.7',
  about: 'Yachts of this class have raced from Barcelona for decades; the teak deck and the narrow stern tell their age.',
  kind: 'boat', tints: ['#f2f2ee', '#101d36', '#f2f2ee', '#12265a', '#6d1620', '#f2f2ee', '#1d3f35'],
  hull: { length: L, beam: B, draught: 2.4, height: 17.9, deck: 1, stern: [0, 0.99, 6.08], cleats: [[-1.15, 0.88, 5.89], [1.15, 0.88, 5.89], [-0.44, 1.39, -4.95], [0.44, 1.39, -4.95]], fenders: [[-1.62, 1.12, 4.64], [1.62, 1.12, 4.64], [-1.91, 1.16, 1.46], [1.91, 1.16, 1.46], [-1.65, 1.28, -1.71], [1.65, 1.28, -1.71]] },
};
export const build = (k, detail) => first407(detail, { length: L });
