/** Is one of the two under the ground and the other not in the same tunnel or a slip road of it? Then they cannot meet, wherever they are on the map. bore: the tunnel something is in or on the ramp of; below: so far in that the street above is out of reach (src/tunnel/index.js). */
import { related } from './bore.js';
export const apart = (a, b) => !!(a.below || b.below) && !related(a.bore, b.bore);
