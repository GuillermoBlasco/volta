import { hash } from '../../data.js';

const BAY = 2.4, BAYS = 8, LONG = BAY * BAYS / 2;
const rnd = (a, b) => hash(a * 31 + 7, b * 17 + 3), mid = (a, b) => (hash(a * 13 + 1, b * 29 + 5) - .5) * 2, still = [0, 0, 0], whole = [1, 1, 1];
const LOAD = [0, 1, 2].flatMap(y => [0, 1, 2].map(z => [0, y * .66, (z - 1) * .9]));
const part = (shape, at, turn = still, scale = whole) => ({ shape, at, turn, scale });

/**
 * Things beside the road that come down when a car goes through their feet, on whoever drives behind it. Each kind says how it is built and how it falls, in its own frame: x along the kerb, y up, z towards the middle of the road; 0, 0, 0 is on the edge of the parking lane, in its middle.
 * parts: { shape: a name out of shapes(), at: [x, y, z], turn: [x, y, z], scale }; feet: [half length along the kerb, half depth]; fall: see release() in fall.js; hits: see caught() in doom.js; thrown: the shapes that come down on the police, each: how many on one car; word: what the screen says.
 * stays: the shapes that stand there for good; blast: seconds until it blows up; burns: seconds for which the road burns then.
 */
export const KINDS = {
  scaffold: {
    feet: [LONG, .7], word: 'Scaffold down', thrown: ['plank', 'bag', 'pole'], each: 4, hits: { first: .5, last: 2.3, reach: 22 }, parts: () => {
      const L = [], x = i => -LONG + i * BAY, m = i => x(i) + BAY / 2; for (let i = 0; i <= BAYS; i++) for (const z of [-1.7, -.5]) for (let j = 0; j < 4; j++) L.push(part('pole', [x(i), 1 + j * 2, z]));
      for (let j = 1; j < 5; j++) for (let i = 0; i < BAYS; i++) { L.push(part('plank', [m(i), j * 2, -1.1]), part('rail', [m(i), j * 2 + .95, -.48])); if ((i + j) % 2) L.push(part('brace', [m(i), j * 2 - 1, -.46], [0, 0, i % 4 < 2 ? .7 : -.7])); }
      for (let j = 1; j < 4; j++) for (let i = 0; i < BAYS; i += 2) L.push(part('net', [m(i), j * 2 + 1, -.42])); for (let i = 0; i < 12; i++) L.push(part('bag', [-LONG + 1 + i * 1.5, (i % 3 + 1) * 2 + .3, -1.1], [0, i, 0])); return L;
    }, fall: (q, i, run) => ({ v: [mid(i, 1) * 1.4, -.5 + rnd(i, 2), 2.6 + q.at[1] * .75 + rnd(i, 3) * 2.2], spin: [2 + mid(i, 4) * 3, mid(i, 5) * 2.4, mid(i, 6) * 2.4], wait: .04 + (q.at[0] * run + LONG) / 42 + q.at[1] * .03 + rnd(i, 7) * .14 }),
  },
  pipes: {
    feet: [3.2, .6], word: 'Pipes loose', thrown: ['pipe'], each: 1, hits: { first: .55, last: 2.3, reach: 17 }, parts: () => { const L = []; for (const [n, y] of [[4, .48], [3, 1.31], [2, 2.14], [1, 2.97]]) for (let i = 0; i < n; i++) L.push(part('pipe', [0, y, -2.4 + (4 - n) * .48 + i * .96])); for (const x of [-2.2, 2.2]) for (const z of [-3, .95]) L.push(part('post', [x, 1.1, z])); return L; },
    fall: (q, i) => q.shape === 'post' ? { v: [mid(i, 1) * 2, 3, 5], spin: [7, 0, mid(i, 2) * 4], wait: 0 } : { v: [mid(i, 1) * .6, .4, 3.4 + i * .62], spin: [6, mid(i, 3) * .55, 0], wait: .06 + (10 - i) * .05, rolls: .47 },
  },
  ensaimada: {
    feet: [2.6, .6], word: 'Ensaïmada!', thrown: ['mast', 'board'], each: 1, hits: { first: .6, last: 2.4, reach: 15, meet: (s, v) => Math.max(1, (9.9 - s) / (v + 11)) }, parts: () => [part('pastry', [0, 6.6, -.7], [0, Math.PI / 2, 0]), part('mast', [0, 2.1, -2.2]), part('mast', [0, 2.1, .7]), part('board', [0, 3.4, -.72], [0, Math.PI / 2, 0])],
    fall: (q, i) => q.shape === 'pastry' ? { v: [0, -3.5, 5.5], spin: [0, 0, 0], wait: .02, wheel: 2.5 } : { v: [mid(i, 1), .5, 3 + rnd(i, 2) * 2], spin: [2.4, mid(i, 3), mid(i, 4)], wait: .05 * i },
  },
  petrol: {
    feet: [3.4, .8], word: 'Petrol station', thrown: ['canopy', 'pump'], each: 1, stays: ['island'], blast: .1, burns: 11, hits: { first: .34, last: 2.3, reach: 24 }, parts: () => [...[-4.5, -1.5, 1.5, 4.5].map(x => part('canopy', [x, 4.95, .1])), part('column', [-3.4, 2.35, -1.5]), part('column', [3.4, 2.35, -1.5]), part('island', [0, 0, -.8]), part('pump', [-1.8, 1, -.8]), part('pump', [0, 1, -.8]), part('pump', [1.8, 1, -.8]), part('totem', [7.1, 2.3, -1.5])],
    fall: (q, i) => ({ pump: { v: [mid(i, 1) * 5, 9 + rnd(i, 2) * 4, 5 + rnd(i, 3) * 4], spin: [6 + mid(i, 4) * 3, mid(i, 5) * 4, mid(i, 6) * 5], wait: .1 }, canopy: { v: [q.at[0] * .9, 3.2 + rnd(i, 1) * 1.6, 4.6 + rnd(i, 2) * 2.4], spin: [1.6 + rnd(i, 3), mid(i, 4) * .6, mid(i, 5) * 1.1], wait: .14 + Math.abs(q.at[0]) * .03 }, column: { v: [mid(i, 1), 0, 2.4], spin: [1.5, 0, mid(i, 2) * .8], wait: .3 + rnd(i, 3) * .2 }, totem: { v: [0, 0, 1.6], spin: [1, 0, .2], wait: .55 } })[q.shape],
  },
  billboard: {
    feet: [4.6, .6], word: 'Billboard down', thrown: ['hoard'], each: 1, hits: { first: .6, last: 2.3, reach: 20 }, parts: () => [...[-4.2, -1.4, 1.4, 4.2].map(x => part('hoard', [x, 5.5, -1.5])), ...[-4.2, 0, 4.2].map(x => part('mast', [x, 2.1, -1.55]))],
    fall: (q, i) => q.shape === 'hoard' ? { v: [mid(i, 1) * .5, .2, 3.4 + rnd(i, 2) * 2], spin: [1.35 + rnd(i, 3) * .3, mid(i, 4) * .2, mid(i, 5) * .3], wait: .1 + rnd(i, 6) * .25 } : { v: [0, .3, 2], spin: [2, 0, mid(i, 1)], wait: .02 },
  },
  crane: {
    feet: [3.9, .6], word: 'Load dropped', thrown: ['block'], each: 1, stays: ['truck'], hits: { first: .6, last: 2.3, reach: 20 }, parts: () => [part('truck', [0, 0, -1.2]), part('boom', [-1.2, 2.4, -1.2], [-.82, 0, 0]), part('cable', [-1.2, 8, 6.1]), ...LOAD.map(([x, y, z]) => part('block', [x - 1.2, 5.2 + y, 4.9 + z])), part('leg', [-3.5, .5, .5]), part('leg', [3.5, .5, .5])],
    fall: (q, i) => ({ block: { v: [mid(i, 1) * 3, -1, mid(i, 2) * 2.4], spin: [mid(i, 3) * 2, mid(i, 4) * 1.4, mid(i, 5) * 2], wait: .1 + q.at[1] * .02 + rnd(i, 6) * .08 }, boom: { v: [0, 0, 0], spin: [0, 0, 0], wait: .45, hinge: { y: 2.4, z: -1.2, from: -.82, to: .19 } }, cable: { v: [0, 1, 0], spin: [1, 0, 2], wait: .05 }, leg: { v: [mid(i, 1) * 2, 4, 4], spin: [5, 0, 3], wait: 0 } })[q.shape],
  },
  piano: {
    feet: [3.3, .6], word: 'Moving day', thrown: ['piano', 'wardrobe', 'sofa', 'fridge'], each: 1, stays: ['van', 'label'], hits: { first: .6, last: 2.3, reach: 20 }, parts: () => [part('van', [-.6, 0, -1.15]), part('label', [-1.5, 2.3, -.02]), part('ladder', [3.6, 4.5, -1.1]), part('piano', [3.4, 9.3, .1]), part('wardrobe', [-1.8, 4.45, -1.1]), part('sofa', [.3, 3.75, -1.1], [0, .2, 0]), part('fridge', [-.3, 5.1, -1.1]), part('wardrobe', [-3, 4.4, -1.1], [0, 1.4, 0]), ...[[-2.4, 3.7, -.3], [-1.3, 3.7, -.2], [1.4, 3.7, -.3], [1.5, 4.4, -.5]].map(at => part('crate', at))],
    fall: (q, i) => q.shape === 'ladder' ? { v: [0, 0, 0], spin: [0, 0, 0], wait: .3, hinge: { y: 0, z: -1.1, from: 0, to: Math.PI / 2 - .04 } } : { v: [mid(i, 1) * 2.4, 1 + rnd(i, 2) * 2, 3 + rnd(i, 3) * 3], spin: [1.4 + mid(i, 4), mid(i, 5) * 1.6, mid(i, 6) * 1.8], wait: .06 + rnd(i, 7) * .2 },
  },
  gantry: {
    feet: [1.2, .7], word: 'Gantry down', thrown: ['sign', 'beam'], each: 1, hits: { first: .6, last: 2.3, reach: 20 }, parts: p => { const n = Math.ceil((p.wide + 2) / 3), L = [part('pier', [0, 3.2, -1.4]), part('pier', [0, 3.2, p.wide + .5])]; for (let i = 0; i < n; i++) { const z = -1.4 + 1.5 + i * (p.wide + 1.9 - 3) / Math.max(1, n - 1); L.push(part('beam', [0, 6.1, z])); if (i % 2 === 0 || n < 4) L.push(part('sign', [.5, 6.5, z]), part('sign', [-.5, 6.5, z])); } return L; },
    fall: (q, i) => q.shape === 'pier' ? { v: [mid(i, 1), 0, q.at[2] > 2 ? -2.6 : 3], spin: [q.at[2] > 2 ? -1.1 : 1.3, 0, mid(i, 2) * .4], wait: q.at[2] > 2 ? .7 : .02 } : { v: [mid(i, 3) * 2.2, -1.4, mid(i, 4) * .8], spin: [mid(i, 5) * .7, mid(i, 6) * .5, mid(i, 7) * .9], wait: .05 + Math.max(0, q.at[2]) * .035 },
  },
};
/** Half sizes of a piece that lies in the way of cars: [along x, up, along z]. */
export const SOLID = { plank: [1.15, .05, .6], pipe: [2.7, .47, .47], pastry: [2.4, 2.4, .5], bag: [.3, .3, .3], mast: [.1, 2.1, .1], board: [1.8, .5, .06], canopy: [1.5, .25, 2], column: [.16, 2.3, .16], pump: [.43, .85, .26], totem: [.65, 2.3, .14], hoard: [1.4, 2.1, .1], block: [1.15, .31, .4], boom: [.36, .36, 5.5], truck: [4, 1.2, 1.1], van: [3.2, 1.2, 1.1], ladder: [.5, 4.5, .1], piano: [.75, .5, 1], wardrobe: [.65, 1, .3], sofa: [1.05, .4, .45], fridge: [.36, .95, .35], crate: [.45, .35, .35], pier: [.17, 3.2, .17], beam: [.4, .35, 1.5], sign: [.08, 1.1, 1.75], island: [3.3, .1, .5] };
/** How a piece comes to rest: the axis of its own that then points up, or after a minus one that lies level, and how high its middle is. */
export const REST = { pole: ['-y', .03], rail: ['-x', .03], brace: ['-y', .02], plank: ['y', .04], net: ['z', .05], bag: ['y', .22], pipe: ['-x', .47], post: ['-y', .06], pastry: ['-z', 2.5], mast: ['-y', .1], board: ['z', .06], canopy: ['y', .26], column: ['-y', .16], pump: ['-y', .28], totem: ['z', .13], hoard: ['z', .1], block: ['y', .32], cable: ['-y', .03], leg: ['-y', .13], ladder: ['z', .1], piano: ['y', .36], wardrobe: ['z', .31], sofa: ['y', .41], fridge: ['z', .36], crate: ['y', .35], pier: ['-y', .18], beam: ['y', .37], sign: ['x', .09], boom: ['y', .36] };
