import { LOOK, along, front, lengthOf, over, shot } from './table.js';

const FILE = '06_near', born = along(1084, 211, -143), car = along(-261.9, -1315, -134), wall = along(545, 419, -48), pine = along(-5820, -860, 97);
/** A slow move past something so near that its surface fills the picture. */
const near = (id, text, more, from, to) => ({ ...shot(id, FILE), ...LOOK, craft: { weather: more.wet }, lens: .05, words: [over(id, text)], ...more, cam: { f: 0, hand: .03, close: .02, ...more.cam, keys: [{ t: 0, ...from }, { t: lengthOf(id), ...to }], ends: [1, 1] } });

export const cobbles = near('cobbles', 'Wet cobbles', { time: [[0, 'night']], wet: 1, take: 2 }, { p: born(0, 1.7, .36), look: born(6, .9, -.02), mm: 24 }, { p: born(.7, 1.5, .28), look: born(6.6, .9, -.02), mm: 25 });
export const paint = near('paint', 'Raindrops on paint', { time: [[0, 'golden']], sun: { az: 45, el: 16 }, wet: .5, take: 1 }, { p: car(1.2, -1.12, 1.1), look: car(1.55, -.2, .84), mm: 36 }, { p: car(1.45, -1.12, 1.07), look: car(1.7, -.2, .84), mm: 36 });
export const stone = near('stone', 'Stone catches the light', { time: [[0, 'noon']], take: 2, sun: t => ({ az: 137 - 22 * t, el: 52 }) }, { p: wall(0, -.9, 1.5), look: wall(1.8, -2.6, 1.6), mm: 28 }, { p: wall(.4, -.95, 1.5), look: wall(2.2, -2.6, 1.6), mm: 28 });
export const tile = near('tile', 'Broken tile', { time: [[0, 'morning']], take: 2, ev: -.2, sun: t => ({ az: 62 + 16 * t, el: 32 }) }, { p: front(1.9, 1.5, 22.3), look: front(0, .3, 23.4), mm: 30 }, { p: front(1.7, 1.1, 22.5), look: front(0, 0, 23.6), mm: 30 });
export const bark = near('bark', 'Tree bark', { time: [[0, 'morning']], take: 2, sun: t => ({ az: 195 + 3 * t, el: 30 }) }, { p: pine(1.05, -1.3, 1.55), look: pine(1.75, -1.76, 1.7), mm: 32 }, { p: pine(1.1, -1.22, 1.75), look: pine(1.75, -1.76, 1.9), mm: 32 });
