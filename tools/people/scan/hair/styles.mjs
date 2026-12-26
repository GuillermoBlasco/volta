/** Ready haircuts. Lengths in cm. line: where hair grows (places.mjs); gap: between roots; lift: how thick the hair lies; long: length on top, side, back; way: how it is combed. */
export const STYLES = {
  hull: { way: 'parted', part: 0, follow: .85, long: { top: 9, side: 8, back: 8 }, lift: .55, reach: 2.5, gap: .8, width: 1.2, pieces: 7, clump: .35, lock: 1.8, mess: .12, uneven: .3, wild: 24, baby: 0, lay: .9, stiff: .5, roll: .22, twist: .15, sag: .45, edge: .8 },
  long: { way: 'parted', hang: true, part: .9, back: .55, long: { top: 40, side: 31, back: 30 }, lift: 1.7, reach: 5, gap: 1.05, width: 1.75, pieces: 20, clump: .45, lock: 2.1, wave: .4, waveLong: 14, mess: .4, uneven: .14, wild: 22, baby: 120, fall: 3, stiff: .42, lay: .35 },
  short: { way: 'swept', part: 3.4, long: { top: 7.5, side: 2.6, back: 2.6 }, lift: 1.5, reach: 2.4, gap: .62, width: .95, pieces: 5, clump: .5, lock: 1.5, mess: .5, uneven: .3, wild: 30, baby: 90, lay: .4, stiff: .5 },
  back: { way: 'back', long: { top: 11, side: 4.2, back: 5 }, lift: .75, reach: 3.2, gap: .66, width: 1.05, pieces: 6, clump: .5, lock: 1.6, mess: .22, uneven: .2, wild: 22, baby: 130, lay: .85, stiff: .5, roll: .25, twist: .2 },
  curls: { way: 'free', long: { top: 12, side: 11, back: 13 }, lift: 3.2, reach: 3.5, gap: 1.02, width: .75, pieces: 24, curl: .55, turn: 2.6, clump: 0, lock: 2, mess: .8, uneven: .25, weight: .5, sag: .3, baby: 60, lay: .1, stiff: .4, tiles: ['lock', 'dense2', 'fine', 'lock'] },
  bob: { way: 'parted', hang: true, part: -2.2, back: .35, long: { top: 23, side: 14, back: 12 }, lift: 1.6, reach: 5, gap: .86, width: 1.5, pieces: 10, clump: .35, lock: 2, wave: .12, waveLong: 14, mess: .3, uneven: .06, wild: 26, baby: 80, fall: 3, stiff: .42, lay: .35 },
  buzz: { way: 'crop', long: { top: .9, side: .5, back: .55 }, lift: .3, reach: 1, gap: .36, width: .42, pieces: 1, clump: 0, uneven: .3, lay: .3, roll: 3, tiles: ['tuft', 'tuft2', 'spread'], turnTo: .8 },
  rim: { way: 'crop', long: { top: 1.2, side: 1.6, back: 1.6 }, lift: .3, reach: 1.5, gap: .4, width: .5, pieces: 3, clump: .2, lock: 1, uneven: .3, lay: .6, line: { thin: 1, recede: 1 }, tiles: ['tuft', 'tuft2', 'spread'], turnTo: .6 },
  tail: { way: 'tied', knot: [0, 8.2, -9.6], long: { top: 26, side: 26, back: 26 }, lift: .6, reach: 3, gap: .78, width: 1.25, pieces: 9, clump: .3, lock: 1.8, mess: .12, uneven: 0, edge: 1, wild: 22, baby: 110, lay: .55, stiff: .5, tie: { tail: 24 } },
  bun: { way: 'tied', knot: [0, 10.6, -8.6], long: { top: 26, side: 26, back: 26 }, lift: .55, reach: 3, gap: .78, width: 1.25, pieces: 9, clump: .3, lock: 1.8, mess: .15, uneven: 0, edge: 1, wild: 30, baby: 110, lay: .55, stiff: .5, tie: { bun: 2.9 } }
};
export const BEARDS = {
  short: { long: 1.45, chin: 1.3, lip: .8, sides: .5, gap: .28, width: .72, out: .3, bed: 1, pieces: 2 },
  full: { long: 2.2, chin: 2.0, lip: .6, sides: .45, gap: .33, width: .48, out: .5, bed: .95, pieces: 4, mess: .6, curl: .5 },
  moustache: { long: 1.05, lip: 1, gap: .2, width: .26, out: .4, bed: .7, parts: ['moustache'] },
  stubble: { long: .22, chin: 1, lip: 1, sides: 1, gap: .4, width: .3, out: .6, bed: .55, pieces: 1 }
};
