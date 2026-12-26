// The girl draws a bike into the fog of her breath on the window of the train. Made in Blender: tools/blender/window.py.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'window');
export default { id: 'window', file: '11_window', beats: me.beats, set: 'plates', time: [[0, 'two']], play: { plates: [{ src: 'window' }] }, cam: { f: 0, hand: 0, keys: [{ t: 0, p: [0, 1, 4], look: [0, 1, 0], mm: 35 }] } };
