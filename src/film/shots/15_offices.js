// Three offices in three beats, always the same patient coat: he sits in exactly the same pose at the same place, only the room and the people change. At the end all three stand side by side.
// The pictures are parts, filmed by themselves: node tools/film.mjs plates office_supersonik office_factorial office_perk
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { land, mix, middle } from './slide.js';
const me = cut.shots.find(s => s.id === 'offices'), TWO = me.cues.two * cut.beat - .06, THREE = me.cues.three * cut.beat - .06, OUT = 1.13;
const one = t => mix(mix(OUT, .52, land(t, TWO)), .335, land(t, THREE)), two = t => mix(mix(OUT + .5, OUT, land(t, TWO)), .665, land(t, THREE)), SIT = .015; // the middle of what counts in each picture lies a little left of its own middle
export default {
  id: 'offices', file: '15_offices', beats: me.beats, set: 'plates', time: [[0, 'two']],
  play: { slant: .21, line: .0042, plates: [
    { src: 'office_supersonik', mask: t => [-.3, one(t)], pan: t => [mix(0, middle(0, one(t)) + SIT, land(t, TWO)), 0, 1] },
    { src: 'office_factorial', mask: t => [one(t), two(t)], pan: t => [middle(one(t), Math.min(two(t), 1)) + SIT, 0, 1] },
    { src: 'office_perk', mask: t => [two(t), 1.4], pan: t => [middle(two(t), 1) + SIT, 0, 1] }] },
  cam: { f: 0, hand: 0, keys: [{ t: 0, p: [0, 1, 4], look: [0, 1, 0], mm: 35 }] },
};
