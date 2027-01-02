/** Is one of the two under the ground and the other not in the same tunnel or a slip road of it? Then they cannot meet, wherever they are on the map. bore: the tunnel something is in or on the ramp of; below: so far in that the street above is out of reach; level: the height of the road there, for a slip road may pass below its main one (src/tunnel/index.js). */
import { related } from './bore.js';
const STOREY = 2.5;
export const apart = (a, b) => !!(a.below || b.below) && (!related(a.bore, b.bore) || a.bore !== b.bore && Math.abs(a.level - b.level) > STOREY);
