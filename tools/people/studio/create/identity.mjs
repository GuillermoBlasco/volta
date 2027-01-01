import { dice } from './character.mjs';

export const regions = {
  'Proportions': ['Face length', 'Face width', 'Cheek fullness', 'Cheekbones', 'Malar height', 'Asymmetry'],
  'Skin & lines': ['Skin tone', 'Warmth', 'Skin texture', 'Age lines', 'Freckles', 'Skin pattern'],
  'Eyes & brows': ['Eye spacing', 'Eye width', 'Eye tilt', 'Eye depth', 'Upper lid', 'Iris tone', 'Iris size', 'Eye detail', 'Brow ridge', 'Brow height', 'Brow arch', 'Brow density'],
  'Nose': ['Nose length', 'Nose width', 'Nose projection'],
  'Mouth': ['Mouth height', 'Mouth width', 'Lip fullness'],
  'Jaw & chin': ['Jaw width', 'Jaw angle', 'Chin width', 'Chin length', 'Chin projection'],
};

const positive = new Set(['Skin texture', 'Freckles', 'Skin pattern', 'Age lines', 'Eye detail']);
export const minimum = key => positive.has(key) ? 0 : -100;

const shapes = {
  Tapered: { 'Malar height': 62, 'Brow arch': 53, 'Upper lid': 35, 'Chin width': -45, 'Face length': 47, 'Face width': -31, Cheekbones: 54, 'Eye spacing': 44, 'Eye tilt': 58, 'Nose width': -36, 'Nose projection': 39, 'Mouth width': -38, 'Jaw width': -67, 'Chin length': 47 },
  Broad: { 'Eye depth': 48, 'Jaw angle': 49, 'Brow height': -44, 'Chin width': 61, 'Face width': 86, 'Face length': -56, 'Cheek fullness': 54, 'Eye spacing': 36, 'Eye width': -48, 'Nose width': 55, 'Nose projection': -36, 'Mouth width': 63, 'Jaw width': 51, 'Chin length': -36 },
  Angular: { 'Eye depth': 67, 'Malar height': 71, 'Brow arch': 37, 'Jaw angle': 63, 'Face length': 18, 'Cheek fullness': -83, Cheekbones: 62, 'Eye tilt': -42, 'Brow ridge': 59, 'Nose length': 51, 'Nose projection': 44, 'Lip fullness': -42, 'Jaw width': 38, 'Chin projection': 56 },
  Round: { 'Upper lid': -50, 'Eye depth': -46, 'Jaw angle': -49, 'Brow height': 48, 'Face length': -85, 'Cheek fullness': 73, 'Eye width': 67, 'Brow ridge': -43, 'Nose length': -50, 'Nose projection': -40, 'Mouth height': 32, 'Lip fullness': 39, 'Jaw width': -31, 'Chin length': -46 },
  Long: { 'Malar height': -47, 'Upper lid': 54, 'Chin width': -36, 'Brow arch': -49, 'Face length': 82, 'Face width': -60, Cheekbones: -43, 'Eye spacing': -45, 'Eye width': -33, 'Nose length': 54, 'Mouth height': -44, 'Mouth width': 29, 'Chin length': 49, 'Chin projection': -38 },
  Compact: { 'Upper lid': -43, 'Malar height': 30, 'Jaw angle': -60, 'Brow height': 38, 'Face width': -69, 'Face length': -47, 'Cheek fullness': -47, 'Eye spacing': -49, 'Eye tilt': 44, 'Nose length': -43, 'Nose width': -42, 'Mouth width': -48, 'Lip fullness': 63, 'Jaw width': -52 },
};

export const freshSeed = () => Math.floor(Math.random() * 999999999) + 1;

function fit(catalog, values) {
  const face = Object.fromEntries(catalog.sculpts.map(key => [key, values[key] ?? 0]));
  if (catalog.styles.includes('Silk fringe')) {
    face['Jaw width'] = Math.min(5, face['Jaw width']);
    if ('Face width' in face) face['Face width'] = Math.min(0, face['Face width']);
  }
  return face;
}

export function startingShapes(catalog) {
  return Object.entries(shapes).map(([name, values]) => ({ name, face: fit(catalog, values) }));
}

/** Mix two coherent proportions before varying individual features. The same seed and head reproduce the same look. */
export function portraitLook(catalog, seed) {
  const roll = dice(seed);
  const starts = Object.values(shapes);
  const first = starts.splice(roll(starts.length), 1)[0];
  const second = starts[roll(starts.length)];
  const mix = .1 + roll(27) / 100;
  const variation = dice(seed ^ 0x39cc71);
  const age = Math.round(88 * (variation(100) / 99) ** 1.6);
  const skin = {
    'Skin tone': variation(112) - 44, Warmth: variation(131) - 65, 'Skin texture': 58 + variation(35),
    'Age lines': age, Freckles: Math.round(72 * (variation(100) / 99) ** 2.8), 'Skin pattern': variation(101),
    'Brow density': variation(147) - 73, 'Iris tone': variation(145) - 51, 'Iris size': variation(111) - 55,
    'Eye detail': 76 + variation(24),
  };
  const identity = {};
  for (const [i, key] of catalog.sculpts.entries()) {
    const value = (first[key] ?? 0) * (1 - mix) + (second[key] ?? 0) * mix;
    const jitter = i < 17 ? roll(43) - 21 : variation(93) - 46;
    identity[key] = Math.round(Math.max(-85, Math.min(85, value + jitter)));
  }
  const face = fit(catalog, identity);
  const pick = options => options[roll(options.length)];
  const cuts = catalog.styles.map((_, i) => i).filter(i => face['Jaw width'] <= 0 || !catalog.roots.includes(i));
  const style = cuts.length ? pick(cuts) : catalog.initialStyle;
  const beard = pick([0, 1, 1, 2, 2, 4, 6, 7].filter(i => catalog.beards[i]));
  const color = pick([0, 0, 1, 1, 2, 3].filter(i => catalog.pigments[i]));
  return { style, beard, color, wet: 0, ...face, ...skin };
}
