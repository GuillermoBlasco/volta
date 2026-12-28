import { LOOK, along, caption, lengthOf, row, shot } from './table.js';

const { sun, sky, bounce } = row('street').cues, { mirrors } = row('glass').cues, ferran = along(541, 539, -136), montcada = along(901, 204, 132);
/** Every part of the light is away but the colours of things, which then get the same light from all sides. */
const BARE = { sun: 0, sky: 0, bounce: 0, mirrors: 0, haze: 0, rays: 0, even: 2.4 };

export const street = {
  ...shot('street', '02_street'), ...LOOK, time: [[0, 'noon']], sun: { az: 245, el: 40 }, take: 6,
  craft: { start: BARE, steps: [{ t: sun, to: { sun: 1, even: .3 } }, { t: sky, to: { sky: 1, even: 0 } }, { t: bounce, to: { bounce: 1 } }] },
  words: [caption('Only colours, no light', 0, sun[0]), caption('Sunlight and shadows', sun[0], sky[0]), caption('Light from the sky', sky[0], bounce[0]), caption('Light bounces off walls', bounce[0], lengthOf('street'))],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: ferran(-1, .2, 1.65), look: ferran(29, .6, 5.6), mm: 21 },
    { t: lengthOf('street'), p: ferran(6.5, .5, 1.6), look: ferran(36, .4, 5.2), mm: 22 }], ends: [1, 1] },
};
export const glass = {
  ...shot('glass', '02_street'), ...LOOK, time: [[0, 'noon']], sun: { az: 60, el: 50 }, take: 2,
  craft: { start: { mirrors: 0, haze: 0 }, steps: [{ t: mirrors, to: { mirrors: 1 } }] },
  words: [caption('Reflections in the glass', mirrors[0], lengthOf('glass'))],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: montcada(-1.2, .5, 1.6), look: montcada(20, -3.4, 4.2), mm: 21 },
    { t: lengthOf('glass'), p: montcada(1.4, .55, 1.6), look: montcada(22, -3, 4), mm: 22 }], ends: [1, 1] },
};
