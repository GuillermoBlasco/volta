export const COLOURS = [
  { name: 'White', swatch: '#f7f5ee', base: [.56, .572, .585], metal: 0, flake: .1, flop: .06 },
  { name: 'Night blue', swatch: '#204476', base: [.0035, .0125, .046], metal: .6, flake: 1, flop: .5 },
  { name: 'Graphite', swatch: '#494d54', base: [.042, .044, .048], metal: .7, flake: .9, flop: .45 },
  { name: 'Pine green', swatch: '#20604c', base: [.007, .034, .022], metal: .55, flake: .9, flop: .5 },
  { name: 'Ultra Red', swatch: '#cb1827', base: [.27, .0045, .01], metal: .6, flake: .82, flop: .5 },
  { name: 'Silver', swatch: '#b5bcc6', base: [.4, .41, .42], metal: .85, flake: .8, flop: .4 },
  { name: 'Tangerine', swatch: '#f0771b', base: [.55, .082, .004], metal: .35, flake: .72, flop: .34 },
];
export const DEFAULT_PAINT = COLOURS.findIndex(c => c.name === 'Ultra Red');
