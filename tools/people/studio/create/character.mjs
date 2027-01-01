import pigments from '../pigments.json' with { type: 'json' };

export const tones = [
  ['Porcelain', 0xf2cbb7], ['Rose', 0xe9b79f], ['Peach', 0xe4b18b], ['Sand', 0xd79c75],
  ['Olive', 0xc18f68], ['Amber', 0xb47850], ['Sienna', 0xa66447], ['Umber', 0x8e573d],
  ['Walnut', 0x794635], ['Mahogany', 0x683c2f], ['Espresso', 0x543228], ['Ebony', 0x432820],
];
export const irises = [
  ['Dark brown', 0x36231e], ['Brown', 0x62402a], ['Amber', 0x98703c], ['Hazel', 0x787346],
  ['Green', 0x50684b], ['Grey', 0x728187], ['Blue', 0x527693], ['Ice', 0x8babb1],
];
export const dyes = pigments.map(({ name, color }) => [name, parseInt(color.slice(1), 16)]);
export const cuts = {
  'Bald': { none: true },
  'Buzz cut': { len: { top: .009, side: .006, back: .006 }, lift: .002, sideLift: .002, fade: .65, steps: 4, roots: .58 },
  'Crop': { len: { top: .042, side: .017, back: .021 }, lift: .013, comb: [.3, -.3, -.8], mess: .68, curl: .35, fade: .68 },
  'Side part': { part: .37, lift: .022, quiff: .012, len: { top: .102, side: .041, back: .054 }, mess: .21, steps: 10 },
  'Receding': { front: 8.16, recede: .88, thinTop: .73, len: { top: .038, side: .021, back: .031 }, lift: .008 },
  'Quiff': { lift: .026, quiff: .026, comb: [-.6, .35, 1], fade: .82, len: { top: .086, side: .023, back: .033 }, steps: 10 },
  'Coils': { lift: .036, sideLift: .024, len: { top: .069, side: .058, back: .051 }, curl: 1.65, turns: 42, drop: .04, steps: 15, mess: .95 },
  'Bob': { len: { top: .29, side: .19, back: .17 }, to: .083, tuck: .36, hang: 1, lift: .019, sideLift: .016, hangAt: .05, part: .2, mess: .19, clear: .046, steps: 16 },
  'Long waves': { len: { top: .46, side: .34, back: .34 }, lift: .029, sideLift: .022, part: .04, to: .24, hang: 1, curl: .54, turns: 9, steps: 22, clear: .048 },
  'Tied back': { lift: .013, sideLift: .011, mess: .17, gather: { at: [0, 7.72, -.49], tail: .23 }, steps: 16 },
  'High knot': { lift: .017, sideLift: .013, mess: .23, gather: { at: [0, 8.36, -.17], knot: .033 }, steps: 13 },
  'Braid': { lift: .015, sideLift: .012, gather: { at: [0, 7.19, -.46], tail: .28, plait: true }, steps: 26 },
};
export const beards = {
  'Clean shave': null,
  'Stubble': { style: 'short', len: .002, n: 6000, w: .00026, bed: .24 },
  'Chevron': { style: 'moustache', len: .013, n: 1500 },
  'Goatee': { style: 'goatee', len: .012, n: 2700 },
  'Short box': { style: 'short', len: .009, n: 4500, cheek: -.4 },
  'Full beard': { style: 'full', len: .024, chin: .9, mous: .45, curl: .22, n: 5800 },
};
export const ancestry = { african: 'African', asian: 'East Asian', caucasian: 'European' };
export const shapes = ['oval', 'round', 'square', 'rectangular', 'diamond', 'triangular'];
export const features = {
  'Face & jaw': [
    ['Width', 'head/head-scale-horiz-incr', .45], ['Cheekbones', 'cheek/cheek-bones-incr', .74],
    ['Cheek fullness', 'cheek/cheek-volume-incr', .68], ['Jaw', 'chin/chin-bones-incr', .67],
    ['Chin width', 'chin/chin-width-incr', .8], ['Chin length', 'chin/chin-height-incr', .6],
    ['Chin projection', 'chin/chin-prominent-incr', .65], ['Ear size', 'ears/ear-scale-vert-incr', .7],
  ],
  'Eyes & brows': [
    ['Eye size', 'eyes/eye-scale-incr', .36], ['Spacing', 'eyes/eye-trans-out', .52],
    ['Outer tilt', 'eyes/eye-corner2-up', .62], ['Lid crease', 'eyes/eye-eyefold-up', .7],
    ['Inner fold', 'eyes/eye-epicanthus-out', .68], ['Brow height', 'eyebrows/eyebrows-trans-up', .62],
    ['Brow angle', 'eyebrows/eyebrows-angle-up', .52],
  ],
  'Nose': [
    ['Nose width', 'nose/nose-scale-horiz-incr', .74], ['Length', 'nose/nose-scale-vert-incr', .68],
    ['Bridge', 'nose/nose-hump-incr', .8], ['Projection', 'nose/nose-scale-depth-incr', .66],
    ['Tip angle', 'nose/nose-point-up', .68], ['Nostrils', 'nose/nose-nostrils-width-incr', .64],
  ],
  'Mouth': [
    ['Mouth width', 'mouth/mouth-scale-horiz-incr', .64], ['Upper lip', 'mouth/mouth-upperlip-volume-incr', .75],
    ['Lower lip', 'mouth/mouth-lowerlip-volume-incr', .75], ['Corners', 'mouth/mouth-angles-up', .54],
    ['Cupid’s bow', 'mouth/mouth-cupidsbow-incr', .66],
  ],
};
export const targets = Object.values(features).flat();
const pick = (items, i) => Object.values(items)[i];
const clamp = (x, max = 1) => Math.max(0, Math.min(max, x));
const limits = {
  seed: [1, 999999999], male: [0, 1], age: [18, 90], shape: [0, shapes.length - 1],
  african: [0, 100], asian: [0, 100], caucasian: [0, 100],
  skin: [0, tones.length - 1], iris: [0, irises.length - 1], dye: [0, dyes.length - 1],
  hair: [0, Object.keys(cuts).length - 1], beard: [0, Object.keys(beards).length - 1],
  grey: [0, 100], freckles: [0, 100], lines: [-50, 50],
  ...Object.fromEntries(targets.map(([, key]) => [key, [-100, 100]])),
};

/** Read only known numeric controls. Never run imported cast code. */
export function readCharacter(text) {
  const data = JSON.parse(text);
  if (data?.version !== 1) throw new Error('Choose a character recipe from this studio.');
  const person = { version: 1 };
  for (const [key, [min, max]] of Object.entries(limits)) {
    const value = data[key];
    if (!Number.isInteger(value) || value < min || value > max) throw new Error(`Invalid ${key} in recipe.`);
    person[key] = value;
  }
  return person;
}

export function dice(seed) {
  let state = seed;
  return max => {
    let value = state += 0x6d2b79f5;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return Math.floor(((value ^ value >>> 14) >>> 0) / 4294967296 * max);
  };
}

/** The seed fixes every choice, including the fine baker’s skin and strand variation. */
export function generate(seed, relative) {
  const roll = dice(seed);
  const male = roll(2), age = 18 + roll(73);
  const weights = [roll(100) ** 3 + 1, roll(100) ** 3 + 1, roll(100) ** 3 + 1];
  const sum = weights.reduce((a, b) => a + b);
  const african = Math.round(100 * weights[0] / sum), asian = Math.round(100 * weights[1] / sum);
  const person = {
    version: 1, seed, male, age, african, asian, caucasian: 100 - african - asian,
    shape: roll(shapes.length), skin: roll(tones.length), iris: roll(irises.length), dye: roll(dyes.length - 1),
    hair: roll(Object.keys(cuts).length), beard: male && roll(3) ? 1 + roll(Object.keys(beards).length - 1) : 0,
    grey: clamp(Math.round((age - 43) * 2.2) + roll(24) - 12, 100), freckles: roll(3) ? roll(18) : roll(90), lines: roll(31) - 15,
  };
  if (relative) {
    for (const key of [...Object.keys(ancestry), 'shape', 'skin', 'iris']) person[key] = relative[key];
  }
  for (const [, key] of targets) {
    const value = roll(96) - roll(96);
    person[key] = relative ? Math.round(relative[key] * .7 + value * .3) : value;
  }
  return person;
}

export const complexion = p => clamp((p.age - 23) / 61 + p.lines / 100);
/** Leave room under the fine grade's 190,000 hair triangles for lashes, brows and the densest beard. */
export function haircut(i) {
  const style = pick(cuts, i);
  const extra = style.gather?.tail ? 520 : style.gather?.knot ? 420 : 0;
  const ribbons = Math.floor(74000 / ((style.steps ?? 7) - 1)) - extra;
  const kids = Math.min(7, Math.floor(ribbons / 680) - 1);
  const n = Math.min(860, Math.floor(ribbons / (kids + 1)));
  return { n, kids, w: .00095 * Math.sqrt(6880 / (n * (kids + 1))), hairs: 6, recede: .08, ...style };
}
export const whiskers = i => pick(beards, i);
export const brows = [
  { h: .043, n: 830, thick: .86, arch: .039, tilt: -.035, drop: .073, from: .077, to: .545, len: .0072 },
  { h: .036, n: 760, thick: .8, arch: .018, tilt: -.026, drop: .052, from: .089, to: .53, len: .006 },
  { h: .029, n: 680, thick: .75, arch: .064, tilt: -.022, drop: .091, from: .084, to: .555, len: .0053 },
  { h: .041, n: 735, thick: .78, arch: .043, tilt: -.064, drop: .082, from: .081, to: .55, len: .0077 },
  { h: .032, n: 715, thick: .7, arch: .03, tilt: -.04, drop: .046, from: .093, to: .51, len: .0055 },
  { h: .027, n: 555, thick: .66, arch: .053, tilt: -.047, drop: .086, from: .11, to: .54, len: .005 },
];
export const browIndex = p => dice(p.seed ^ 12)(brows.length);
const maturity = p => clamp((p.age - 27) / 57);
export const eyeOpening = p => (.07 + dice(p.seed ^ 41)(15) / 100) * (1 - .45 * maturity(p));
export const skinBase = { red: .42, tired: .15, rim: .26, lipK: .78, gloss: .46 };

const structure = {
  oval: { temple: -.1, cheek: .11, height: .07 },
  round: { temple: .23, cheek: .2, height: -.12 },
  square: { temple: .3, cheek: -.18, height: .04 },
  rectangular: { temple: .15, cheek: -.3, height: -.16 },
  diamond: { temple: -.36, cheek: -.26, height: .32 },
  triangular: { temple: -.32, cheek: .05, height: -.22 },
};

/** Secondary MakeHuman weights are shared by the live mesh and the cast. Keep their rolls independent of editable features. */
export function contours(p) {
  const roll = dice(p.seed ^ 0x217ea);
  const variation = range => (roll(201) - 100) * range / 100;
  const { temple, cheek, height } = structure[shapes[p.shape]];
  const age = maturity(p);
  const apex = height + variation(.24) - .16 * age;
  const offset = variation(.105);
  return {
    'forehead/forehead-temple-incr': temple + variation(.14),
    'eyebrows/eyebrows-trans-forward': .02 + variation(.13),
    'eyes/eye-eyefold-angle-up': variation(.4) - age * .15,
    'eyes/eye-bag-incr': .06 + .43 * age + variation(.15),
    'cheek/l-cheek-trans-up': apex + offset,
    'cheek/r-cheek-trans-up': apex - offset,
    'cheek/cheek-inner-incr': cheek + variation(.18) - age * .24,
    'mouth/mouth-laugh-lines-out': variation(.16) - age * .28,
    'chin/chin-cleft-incr': variation(.37),
  };
}
export const neutralEyes = { 'eyes/l-eye-height2-decr': 0, 'eyes/r-eye-height2-decr': 0, 'eyes/l-eye-scale-incr': 0, 'eyes/r-eye-scale-incr': 0 };

/** Unused influence goes to the average face. Only the mesh weights are normalized, never the controls or the saved recipe. */
export function blendWeights(p) {
  const sum = p.african + p.asian + p.caucasian;
  const average = Math.max(0, 100 - sum) / 3;
  return Object.fromEntries(Object.keys(ancestry).map(key => [key, (p[key] + average) * 100 / Math.max(sum, 100)]));
}

export function cast(p) {
  const face = { ...neutralEyes, ['head/head-' + shapes[p.shape]]: .64, ...contours(p) };
  for (const [, key, amount] of targets) face[key] = p[key] * amount / 100;
  const { male, age } = p;
  return {
    fine: true, plain: true, as: male ? 'ped_man' : 'ped_woman', seed: p.seed,
    body: { male, age, ideal: 0, race: blendWeights(p), face },
    skin: { ...skinBase, tone: tones[p.skin][1], age: complexion(p), freckles: p.freckles / 100, fleck: true },
    eyes: irises[p.iris][1], hairC: dyes[p.dye][1], grey: p.grey / 100, hair: haircut(p.hair), beard: whiskers(p.beard), brows: brows[browIndex(p)],
    rest: { smile: 0, open: eyeOpening(p) }, colours: { top: 0x263236, bottom: 0x22252b, shoes: 0x18181b },
  };
}

export function castFile(person) {
  const { fine, ...appearance } = cast(person);
  return `import { tee } from '../fine/wardrobe.mjs';\n\nconst appearance = ${JSON.stringify(appearance, null, 2)};\n\nexport default { ...appearance, fine: ${fine}, wear: tee() };\n`;
}
