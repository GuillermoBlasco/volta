import { bake } from './puffs.js';
onmessage = e => { const p = bake(e.data); postMessage(p, [p.sides.buffer, p.rest.buffer]); };
