import { project } from '../city.js';
import { BORES } from './lesseps.js';
import { Bore } from './bore.js';

const NEAR = 3;
/** Puts the bores into the street network: each hangs between the street that ends at its mouth and the one that begins behind it. S: streets with n, a, b, one, nodes and pts. -> { bores, shut: the streets that lead only into them }. A bore whose streets are not on the map is left out. */
export function findBores(S, ground) {
  const bores = [], shut = new Set(), node = v => [S.nodes[v * 2], S.nodes[v * 2 + 1]], line = e => { const p = S.pts.of(e), L = []; for (let k = 0; k < p.length; k += 2) L.push([p[k], p[k + 1]]); return L; };
  for (const o of BORES) {
    const way = o.way.map(([lon, lat]) => project(lat, lon)), by = (ends, [x, z]) => { let best = -1, bd = NEAR; for (let e = 0; e < S.n; e++) { if (!S.one[e]) continue; const [u, w] = node(ends[e]), d = Math.hypot(u - x, w - z); if (d < bd) { bd = d; best = e; } } return best; }, down = by(S.b, way[0]), up = by(S.a, way.at(-1));
    if (down < 0 || up < 0) { console.warn('tunnel: no street leads to ' + o.id); continue; }
    shut.add(down); shut.add(up); bores.push(new Bore(o, line(down), way, line(up), ground));
  }
  return { bores, shut };
}
