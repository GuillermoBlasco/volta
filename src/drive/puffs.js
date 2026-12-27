/** Puffs of smoke, worked out in depth once: what each lets through, and how bright it is when lit from each of six sides. No three.js, no page; puffs-worker.js runs it beside the game. */
export const COLS = 4, ROWS = 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), dice = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Reads a cube of n x n x n numbers anywhere, smoothly; it goes on for ever in all directions. n is a power of two. */
const reader = (g, n, bend = t => t) => (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = bend(x - i), b = bend(y - j), c = bend(z - k), m = n - 1, x0 = i & m, x1 = i + 1 & m, y0 = (j & m) * n, y1 = (j + 1 & m) * n, z0 = (k & m) * n * n, z1 = (k + 1 & m) * n * n;
  const p = g[z0 + y0 + x0] * (1 - a) + g[z0 + y0 + x1] * a, q = g[z0 + y1 + x0] * (1 - a) + g[z0 + y1 + x1] * a, r = g[z1 + y0 + x0] * (1 - a) + g[z1 + y0 + x1] * a, t = g[z1 + y1 + x0] * (1 - a) + g[z1 + y1 + x1] * a;
  return (p * (1 - b) + q * b) * (1 - c) + (r * (1 - b) + t * b) * c;
};
/** A cube of 64 dots a side full of round lumps with sharp valleys between them, each lump made of smaller ones. */
function lumps() {
  const n = 64, r = dice(5), at = reader(new Float32Array(32 ** 3).map(r), 32, ease), out = new Float32Array(n ** 3);
  for (let k = 0, o = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { let s = 0, w = .54, f = 8 / n; for (let q = 0; q < 3; q++) { s += Math.abs(at(i * f, j * f, k * f + q * 5) * 2 - 1) * w; w *= .5; f *= 2; } out[o] = s; }
  return reader(out, n);
}

/** How thick the smoke is at each of N x N x N places: a handful of balls of different size that run into one another, eaten away from outside by the lumps. */
function cloud(N, seed, rough) {
  const r = dice(seed), balls = Array.from({ length: 11 }, (_, i) => { const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), d = i ? .22 + .4 * r() : 0, s = i ? .24 + .22 * r() : .5; return [Math.cos(a) * q * d, h * d, Math.sin(a) * q * d, 1 / (s * s)]; }), D = new Float32Array(N ** 3), shift = seed * 7.3;
  for (let k = 0, o = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, o++) {
    const x = ((i + .5) / N * 2 - 1) * .84, y = ((j + .5) / N * 2 - 1) * .84, z = ((k + .5) / N * 2 - 1) * .84; if (x * x + y * y + z * z > .66) continue;
    let near = 0; for (let b = 0; b < balls.length; b++) { const q = balls[b], dx = x - q[0], dy = y - q[1], dz = z - q[2], d = 1 - (dx * dx + dy * dy + dz * dz) * q[3] * .42; if (d > 0) near += d * d * d; } if (near <= .02) continue;
    const u = x * .8 + y * .52 + z * .3, v = y * .8 - x * .52 + z * .3, big = rough(u * 10 + shift, v * 10 + shift, z * 9 - x * 4), small = rough(v * 31, u * 31 + shift, z * 28 + y * 13); D[o] = clamp((ease(Math.min(near * .55, 1)) * 1.25 - big * 1.25 - small * .8 + .12) * 1.05, 0, 1);
  }
  return D;
}

/** Two pictures of COLS x ROWS puffs, N dots each. sides: light from the right, left, above and below. rest: light from the eye's side, from behind, and in b and a the root of how much stands in the way (1 at the thickest). */
export function bake(N = 80, thick = 3.2) {
  const W = N * COLS, H = N * ROWS, sides = new Uint8Array(W * H * 4), rest = new Uint8Array(W * H * 4), n2 = N * N, step = thick * 2.4 / N, rough = lumps(), T = Array.from({ length: 6 }, () => new Float32Array(N ** 3));
  for (let c = 0; c < COLS * ROWS; c++) {
    const D = cloud(N, 11 + c * 7, rough), dim = d => 1 / (1 + d * step + d * d * step * step * .5);
    const along = (out, first, stride, a, b) => { for (let p = 0; p < N; p++) for (let q = 0; q < N; q++) { let i = first + p * a + q * b, t = 1; for (let s = 0; s < N; s++, i += stride) { out[i] = t; t *= dim(D[i]); } } };
    along(T[0], N - 1, -1, N, n2); along(T[1], 0, 1, N, n2); along(T[2], (N - 1) * N, -N, 1, n2); along(T[3], 0, N, 1, n2); along(T[4], (N - 1) * n2, -n2, 1, N); along(T[5], 0, n2, 1, N);
    const sum = new Float32Array(n2), L = new Float32Array(6); let most = 0; for (let i = 0; i < n2; i++) { let s = 0; for (let k = 0; k < N; k++) s += D[k * n2 + i]; sum[i] = s; if (s > most) most = s; }
    const ox = c % COLS * N, oy = Math.floor(c / COLS) * N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      L.fill(0); let w = 0; for (let k = N - 1; k >= 0; k--) { const v = k * n2 + j * N + i, d = D[v] * T[4][v]; if (d > 0) { w += d; for (let q = 0; q < 6; q++) L[q] += d * (.6 * T[q][v] + .4 * Math.sqrt(T[q][v])); } }
      const o = ((oy + j) * W + ox + i) * 4, get = q => Math.round(255 * (L[q] + .03 * .9) / (w + .03)); for (let q = 0; q < 4; q++) sides[o + q] = get(q); rest[o] = get(4); rest[o + 1] = get(5); rest[o + 2] = rest[o + 3] = Math.round(255 * Math.sqrt(sum[j * N + i] / most));
    }
  }
  return { W, H, sides, rest };
}
