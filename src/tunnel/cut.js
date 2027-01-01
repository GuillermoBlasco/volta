import * as THREE from 'three';
import { BORES } from './bores.js';

/** The cuttings, by bore: { x0, x1, z0, z1, holes, parts }. parts: the same in short pieces, since a long one that runs aslant has half the town in its box. Bores lie far apart, so most of the town is told apart by these few boxes. */
const sites = [], PIECE = 12;
const grow = (o, x, z) => { o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.z0 = Math.min(o.z0, z); o.z1 = Math.max(o.z1, z); }, around = o => Object.assign(o, { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
/** The ramps of the bores and what else of them is open, from the first to the last point, for shaders. */
export const RAMPS = { value: BORES.flatMap(o => [0, 1, ...o.sky || []]).map(() => new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) };
export const open = pieces => { const site = siteOf(pieces); site.parts = Array.from({ length: Math.ceil(pieces.length / PIECE) }, (_, i) => siteOf(pieces.slice(i * PIECE, (i + 1) * PIECE))); sites.push(site); };
function siteOf(pieces) { const site = around({ holes: [] }); for (const q of pieces) { const turn = q.reduce((s, [x, z], i) => { const [u, w] = q[(i + 1) % 4]; return s + x * w - u * z; }, 0), c = turn < 0 ? [...q].reverse() : q, h = around({ c }); for (const [x, z] of c) { grow(h, x, z); grow(site, x, z); } site.holes.push(h); } return site; }
const within = (o, x, z, rim) => x > o.x0 - rim && x < o.x1 + rim && z > o.z0 - rim && z < o.z1 + rim;
/** Does x, z lie in one of them, or less than `rim` metres beside it? */
export const isOpen = (x, z, rim = 0) => sites.some(o => within(o, x, z, rim) && o.parts.some(p => within(p, x, z, rim) && p.holes.some(h => within(h, x, z, rim) && h.c.every(([a, b], i) => { const [u, w] = h.c[(i + 1) % 4], l = Math.hypot(u - a, w - b) || 1; return ((u - a) * (z - b) - (w - b) * (x - a)) / l > -rim; }))));

/** The sunken strips between two ramps, and the land over them. */
const strips = [];
export const sink = (median, ground) => { open(median.holes()); strips.push({ median, ground }); };
/** How much lower than in the street a thing at x, z stands because it is on such a strip; null if it is not. */
export const sunk = (x, z) => { for (const { median, ground } of strips) { const y = median.drop(x, z, ground); if (y !== null) return y; } return null; };

/** Bores that houses may stand on. */
const roofs = [];
export const roof = bore => { roofs.push(bore); const deep = bore.below(SEA); if (deep.length) sunken.push(siteOf(deep)); };
/** What of the bores lies below the sea, roofed or not. The far view draws the sea by a coarse outline that runs on under the quays (src/horizon.js). */
const SEA = -1.6, sunken = [];
export const drain = g => carve(g, 0, 0, sunken);
/** Would the walls of a house reach down into a bore? P: its outline as x, z, x, z ..., base: the height it stands on. They go a metre (deep) below the lower of that and the ground. */
export function hollow(P, base, ground, deep = 1) {
  for (const b of roofs) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } const [u0, w0, u1, w1] = b.box; if (x1 < u0 || x0 > u1 || z1 < w0 || z0 > w1 || !b.boxes.some(([a, c, d, e]) => x1 > a && x0 < d && z1 > c && z0 < e)) continue;
    for (let i = 0; i < P.length; i += 2) { const k = (i + 2) % P.length, dx = P[k] - P[i], dz = P[k + 1] - P[i + 1], n = Math.ceil(Math.hypot(dx, dz)); for (let j = 0; j < n; j++) { const x = P[i] + dx * j / n, z = P[i + 1] + dz * j / n, f = b.find(x, z, b.half); if (f && b.roofed(f.s) && Math.min(ground(x, z), base) - deep < b.floor(f.s) + b.headroom) return true; } } }
  return false;
}

/** Would water at the height y over the triangles T (x, z, x, z ...) hang through the roof of a bore? */
export function pierced(T, y) {
  const inside = (x, z) => { for (let i = 0; i < T.length; i += 6) { const d = [0, 2, 4].map(k => { const a = i + k, b = i + (k + 2) % 6; return (T[b] - T[a]) * (z - T[a + 1]) - (T[b + 1] - T[a + 1]) * (x - T[a]); }); if (d.every(v => v >= 0) || d.every(v => v <= 0)) return true; } return false; };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < T.length; i += 2) { x0 = Math.min(x0, T[i]); x1 = Math.max(x1, T[i]); z0 = Math.min(z0, T[i + 1]); z1 = Math.max(z1, T[i + 1]); }
  return roofs.some(b => { const [u0, w0, u1, w1] = b.box; return x1 > u0 && x0 < u1 && z1 > w0 && z0 < w1 && b.steps(...b.built).some(s => b.roofed(s) && b.floor(s) + b.headroom > y && [-b.half, 0, b.half].some(o => inside(...b.at(s, o)))); });
}

/** Takes the open cuttings out of a shape that lies on the ground, with everything it knows of its corners. ox, oz: where its own nought lies. Shapes that are nowhere near stay untouched. */
export function carve(g, ox = 0, oz = 0, from = sites) {
  const P = g.attributes.position; if (!P || !from.length) return g; const n = P.count, I = g.index?.array, count = I ? I.length : n, A = Object.entries(g.attributes); if (A.some(([, a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute)) return g;
  if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox;
  const meets = h => h.x1 > B.min.x + ox && h.x0 < B.max.x + ox && h.z1 > B.min.z + oz && h.z0 < B.max.z + oz, near = from.filter(meets).flatMap(o => o.holes.filter(meets)); if (!near.length) return g;
  const X = i => P.getX(i) + ox, Z = i => P.getZ(i) + oz, sizes = A.map(([, a]) => a.itemSize), corner = i => { const v = [X(i), Z(i)]; for (const [, a] of A) for (let k = 0; k < a.itemSize; k++) v.push(a.array[i * a.itemSize + k]); return v; }, between = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), keep = [], more = []; let cut = false;
  for (let i = 0; i < count; i += 3) {
    const t = I ? [I[i], I[i + 1], I[i + 2]] : [i, i + 1, i + 2], xs = t.map(X), zs = t.map(Z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), hit = near.filter(h => h.x1 > x0 && h.x0 < x1 && h.z1 > z0 && h.z0 < z1); if (!hit.length) { keep.push(...t); continue; }
    let left = [t.map(corner)], touched = false; const thin = flat(left[0]);
    for (const h of hit) { const next = []; for (const whole of left) {
      let rest = whole; const out = []; for (let k = 0; k < 4 && rest.length > 2; k++) { const [a, b] = h.c[k], [u, w] = h.c[(k + 1) % 4], d = rest.map(p => (u - a) * (p[1] - b) - (w - b) * (p[0] - a)), inn = [], off = []; for (let q = 0; q < rest.length; q++) { const r = (q + 1) % rest.length, p = rest[q]; (d[q] >= 0 ? inn : off).push(p); if (d[q] * d[r] < 0) { const m = between(p, rest[r], d[q] / (d[q] - d[r])); inn.push(m); off.push(m); } } if (off.length > 2) out.push(off); rest = inn; }
      if (rest.length > 2 && (thin ? span(rest) > .002 : size(rest) > 1e-5)) { touched = true; next.push(...out); } else next.push(whole); } left = next; }
    if (!touched) { keep.push(...t); continue; } cut = true; for (const p of left) for (let q = 2; q < p.length; q++) if (thin || size([p[0], p[q - 1], p[q]]) > 1e-6) more.push(p[0], p[q - 1], p[q]);
  }
  if (!cut) return g; const total = n + more.length; let o = 2;
  A.forEach(([k, a], j) => { const T = a.array.constructor, s = sizes[j], v = new T(total * s), whole = T !== Float32Array && T !== Float64Array; v.set(a.array.subarray(0, n * s)); more.forEach((m, i) => { for (let q = 0; q < s; q++) v[(n + i) * s + q] = whole ? Math.round(m[o + q]) : m[o + q]; }); o += s; g.setAttribute(k, new THREE.BufferAttribute(v, s, a.normalized)); });
  const ix = keep; for (let i = 0; i < more.length; i++) ix.push(n + i); g.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return g;
}
/** Twice the area on the map. */
const size = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [x, z] = p[i], [u, w] = p[(i + 1) % p.length]; s += x * w - u * z; } return Math.abs(s); };
/** The upright side of a kerbstone has no area on the map. */
const flat = p => size(p) < 1e-5;
/** How far such a side reaches. */
const span = p => { const X = p.map(q => q[0]), Z = p.map(q => q[1]); return Math.hypot(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z)); };
