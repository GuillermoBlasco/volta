// The rooms that tools/blender/rooms.py bakes for the windows of homes, in the order of the sheets.
export const NAMES = ['living1', 'living2', 'living3', 'living4', 'kitchen1', 'kitchen2', 'bedroom1', 'bedroom2', 'bedroom3', 'bathroom1', 'bathroom2', 'study1'];
/** Which of them serve as living room, kitchen, bedroom, bathroom and study (roomOf in src/light/rhythm.js): the first, and how many. */
export const KINDS = ['living', 'kitchen', 'bedroom', 'bathroom', 'study'].map(k => [NAMES.findIndex(n => n.startsWith(k)), NAMES.filter(n => n.startsWith(k)).length]);
/** SIZE: dots of one picture. BOX: metres from the middle to the sides and to the ceiling, and from the glass to the back. EYE: how far in front of the glass the pictures were taken from. RANGE: the brightest light that a picture can hold; the mean is 1. */
export const SIZE = [480, 360], BOX = [2, 1.5, 4.2], EYE = 5, RANGE = 8;
/** A number from 0 to 255 for a window (which bay) or a flat (FLAT + which) of a storey. The same sum stands in BULBS (homes.js) in whole numbers, so that the walls and the balconies in front of them speak of the same room. */
export const FLAT = 900;
export const mixed = (house, which, storey) => { let h = Math.imul(house, 374761393) + Math.imul(which, 668265263) + Math.imul(storey, 2246822519) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) & 255; };
/** How many flats share the n windows of a storey on one side of a house, and which of them window i belongs to. */
export const flatOf = (i, n) => Math.floor(i * Math.max(1, Math.floor((2 * n + 3) / 6)) / n);
