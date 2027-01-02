import { SMOKE, DUST, FLAME } from '../smoke.js';
import { SPARK, FLAKE } from '../bits.js';

const spread = w => (Math.random() - .5) * w;

/** A ball of fire at x, y, z that turns to black smoke. air: { smoke, bits } of extras.js. */
export function bang({ smoke, bits }, x, y, z, size = 1) {
  for (let i = 0; i < 46 * size; i++) { const a = Math.random() * 6.283, out = (3 + Math.random() * 8) * size; smoke.add(FLAME, x + spread(1.6), y + Math.random(), z + spread(1.6), Math.cos(a) * out, 2 + Math.random() * 9 * size, Math.sin(a) * out, .9 + Math.random() * .8, 3.4 + Math.random() * 3, .5 + Math.random() * .6, 2.6 + Math.random() * 1.6, 1.5, 1, .8, .5); }
  for (let i = 0; i < 26 * size; i++) { const a = Math.random() * 6.283, out = 1 + Math.random() * 5; smoke.add(SMOKE, x + spread(2), y + .5 + Math.random() * 2, z + spread(2), Math.cos(a) * out, 3 + Math.random() * 6, Math.sin(a) * out, 1.2 + Math.random(), 3 + Math.random() * 2.4, 3 + Math.random() * 2.6, 2.4 + Math.random(), 1.5, .07, .066, .06, -.12 - Math.random() * .25); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; smoke.add(DUST, x + Math.cos(a), .2, z + Math.sin(a), Math.cos(a) * 15, .4, Math.sin(a) * 15, .5, .5, 1 + Math.random(), 1.6, .1, .6, .56, .5); }
  for (let i = 0; i < 90 * size; i++) { const a = Math.random() * 6.283, out = 4 + Math.random() * 14, hot = 8 + Math.random() * 18; bits.add(i % 4 ? SPARK : FLAKE, x, y, z, Math.cos(a) * out, 3 + Math.random() * 12, Math.sin(a) * out, .007 + Math.random() * .012, .6 + Math.random() * 1.2, ...(i % 4 ? [hot, hot * .5, hot * .13] : [.2, .2, .2])); }
}
/** Flames over burning petrol at x, z. */
export function burn({ smoke }, x, z, strong = 1) {
  smoke.add(FLAME, x, .15, z, spread(.6), 1.8 + Math.random() * 2.6 * strong, spread(.6), .34 + Math.random() * .3, .9 * strong, .45 + Math.random() * .5, .8, .9, 1, .84, .6);
  if (Math.random() < .3) smoke.add(SMOKE, x, 1.6, z, spread(1), 1.6 + Math.random() * 1.6, spread(1), .5, .5, 2.4 + Math.random() * 1.6, 1, 1, .09, .085, .08);
}
