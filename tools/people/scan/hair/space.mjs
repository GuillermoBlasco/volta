import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const flat = (d, n) => add(d, n, -dot(d, n));
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
/** Repeatable random numbers. */
export function dice(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Turns v round the axis by an angle. */
export const spin = (v, axis, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add([v[0] * c, v[1] * c, v[2] * c], cross(axis, v), s), axis, dot(axis, v) * (1 - c)); };
/** Smooth curve through [x, y] pairs. */
export function curve(...points) { return x => { if (x <= points[0][0]) return points[0][1]; for (let i = 1; i < points.length; i++) if (x <= points[i][0]) return lerp(points[i - 1][1], points[i][1], smooth(points[i - 1][0], points[i][0], x)); return points.at(-1)[1]; }; }
/** Smooth noise in space, -1..1. */
export function wander(seed) {
  const h = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(seed, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1; };
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = [x - i, y - j, z - k].map(t => t * t * (3 - 2 * t)); let s = 0; for (let c = 0; c < 8; c++) { const a = c & 1, b = c >> 1 & 1, d = c >> 2; s += h(i + a, j + b, k + d) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (d ? f[2] : 1 - f[2]); } return s; };
}

/** Numbers on a lattice in space, read smoothly. */
export class Lattice {
  constructor(lo, hi, step) { this.lo = lo; this.step = step; this.n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / step) + 1); this.v = new Float32Array(this.n[0] * this.n[1] * this.n[2]); }
  index(i, j, k) { return i + this.n[0] * (j + this.n[1] * k); }
  fill(f) { for (let k = 0; k < this.n[2]; k++) for (let j = 0; j < this.n[1]; j++) for (let i = 0; i < this.n[0]; i++) this.v[this.index(i, j, k)] = f([this.lo[0] + i * this.step, this.lo[1] + j * this.step, this.lo[2] + k * this.step]); return this; }
  corner(p) { const q = [0, 1, 2].map(k => clamp((p[k] - this.lo[k]) / this.step, 0, this.n[k] - 1.001)), b = q.map(Math.floor); return [b, [q[0] - b[0], q[1] - b[1], q[2] - b[2]]]; }
  at(p) { const [b, f] = this.corner(p), o = this.index(...b), X = 1, Y = this.n[0], Z = Y * this.n[1], v = this.v; let s = 0; for (let c = 0; c < 8; c++) s += v[o + (c & 1 ? X : 0) + (c & 2 ? Y : 0) + (c & 4 ? Z : 0)] * (c & 1 ? f[0] : 1 - f[0]) * (c & 2 ? f[1] : 1 - f[1]) * (c & 4 ? f[2] : 1 - f[2]); return s; }
  splat(p, a) { const [b, f] = this.corner(p), o = this.index(...b), Y = this.n[0], Z = Y * this.n[1]; for (let c = 0; c < 8; c++) this.v[o + (c & 1) + (c & 2 ? Y : 0) + (c & 4 ? Z : 0)] += a * (c & 1 ? f[0] : 1 - f[0]) * (c & 2 ? f[1] : 1 - f[1]) * (c & 4 ? f[2] : 1 - f[2]); }
  slope(p, e = this.step) { return [this.at(add(p, [e, 0, 0])) - this.at(add(p, [-e, 0, 0])), this.at(add(p, [0, e, 0])) - this.at(add(p, [0, -e, 0])), this.at(add(p, [0, 0, e])) - this.at(add(p, [0, 0, -e]))].map(x => x / (2 * e)); }
  blur(times = 1) { const steps = [1, this.n[0], this.n[0] * this.n[1]]; for (let t = 0; t < times; t++) for (let a = 0; a < 3; a++) { const o = this.v, r = new Float32Array(o.length), s = steps[a], w = [0, 1, 2].filter(k => k !== a); for (let k = 0; k < this.n[2]; k++) for (let j = 0; j < this.n[1]; j++) for (let i = 0; i < this.n[0]; i++) { const c = [i, j, k], x = this.index(i, j, k); r[x] = o[x] * .5 + (c[a] ? o[x - s] : o[x]) * .25 + (c[a] < this.n[a] - 1 ? o[x + s] : o[x]) * .25; } this.v = r; } return this; }
}

/** Skin as a surface one can ask for the nearest point. */
export function surface(points, triangles) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(points, 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(triangles), 1)); const tree = new MeshBVH(g, { indirect: true }), v = new THREE.Vector3(), hit = { point: new THREE.Vector3() };
  const corner = i => [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]], normals = new Float32Array(points.length);
  for (let t = 0; t < triangles.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => corner(triangles[t + k])), n = cross(sub(b, a), sub(c, a)); for (let k = 0; k < 3; k++) for (let x = 0; x < 3; x++) normals[triangles[t + k] * 3 + x] += n[x]; }
  for (let i = 0; i < normals.length; i += 3) { const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1; normals[i] /= l; normals[i + 1] /= l; normals[i + 2] /= l; }
  const normal = i => [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
  const shares = (t, p) => { const [a, b, c] = [0, 1, 2].map(k => corner(triangles[t * 3 + k])), n = cross(sub(b, a), sub(c, a)), m = dot(n, n) || 1, u = dot(cross(sub(c, b), sub(p, b)), n) / m, w = dot(cross(sub(a, c), sub(p, c)), n) / m; return [u, w, 1 - u - w].map(x => clamp(x)); };
  return { corner, normal, triangles, nearest(p) { tree.closestPointToPoint(v.set(...p), hit); const t = hit.faceIndex, q = hit.point.toArray(), s = shares(t, q), at = [0, 1, 2].map(k => triangles[t * 3 + k]); let n = [0, 0, 0]; at.forEach((i, k) => { n = add(n, normal(i), s[k]); }); return { p: q, n: unit(n), at, s, t, far: hit.distance }; } };
}
