import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { clamp, smooth } from './space.mjs';

/** Direction of the painted hairs at every pixel, from the slopes of the brightness round it. Gives angle (0..1 = 0..180 degrees, 0 = along x) and how sure it is. */
export function flowOf(lum, w, h, radius = 5) {
  const xx = new Float32Array(w * h), yy = new Float32Array(w * h), xy = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x, a = lum[o + 1] - lum[o - 1], b = lum[o + w] - lum[o - w]; xx[o] = a * a; yy[o] = b * b; xy[o] = a * b; }
  const soft = v => { for (let pass = 0; pass < 2; pass++) for (const [n, m, s, t] of [[h, w, 1, w], [w, h, w, 1]]) for (let j = 0; j < n; j++) { const line = new Float32Array(m); let sum = 0; for (let i = -radius; i < m; i++) { if (i + radius < m) sum += v[j * t + (i + radius) * s]; if (i - radius - 1 >= 0) sum -= v[j * t + (i - radius - 1) * s]; if (i >= 0) line[i] = sum / (2 * radius + 1); } for (let i = 0; i < m; i++) v[j * t + i * s] = line[i]; } }; soft(xx); soft(yy); soft(xy);
  const c = new Float32Array(w * h), s = new Float32Array(w * h), sure = new Float32Array(w * h); for (let o = 0; o < w * h; o++) { const a = xx[o] - yy[o], b = 2 * xy[o], l = Math.hypot(a, b), t = xx[o] + yy[o]; c[o] = -a / (l || 1); s[o] = -b / (l || 1); sure[o] = t > 1e-7 ? l / t : 0; } return { c, s, sure };
}

const pixels = async (file, side) => { const { data } = await sharp(file).ensureAlpha().resize(side, side).raw().toBuffer({ resolveWithObject: true }); return data; };
const soften = (v, w, h, radius) => { for (let pass = 0; pass < 2; pass++) for (const [n, m, s, t] of [[h, w, 1, w], [w, h, w, 1]]) for (let j = 0; j < n; j++) { const line = new Float32Array(m); let sum = 0; for (let i = -radius; i < m; i++) { if (i + radius < m) sum += v[j * t + (i + radius) * s]; if (i - radius - 1 >= 0) sum -= v[j * t + (i - radius - 1) * s]; if (i >= 0) line[i] = sum / (2 * radius + 1); } for (let i = 0; i < m; i++) v[j * t + i * s] = line[i]; } return v; };

/** What the skin picture tells about hair, 1024 x 1024: mask (0..1, joined to the top of the head, so without brows and beard), the way the hairs run, and colours. */
export async function painted(dir, fair) {
  const W = 1024, rgb = await pixels(path.join(dir, 'head_color.png'), W), n = W * W, lum = new Float32Array(n), like = new Float32Array(n); for (let o = 0; o < n; o++) { const [r, g, b] = [rgb[o * 4], rgb[o * 4 + 1], rgb[o * 4 + 2]]; lum[o] = (r * .3 + g * .59 + b * .11) / 255; like[o] = r + g + b < 14 ? 0 : fair ? smooth(.625, .54, b / Math.max(r, 1)) : smooth(108, 66, lum[o] * 255) * (r > 45 ? smooth(.66, .54, (r - b) / r) : 1); }
  const wide = soften(Float32Array.from(like), W, W, fair ? 5 : 3), seen = new Uint8Array(n), stack = []; for (const x of [.2, .3, .7, .8]) for (const y of [.1, .16, .22]) stack.push(Math.floor(y * W) * W + Math.floor(x * W)); while (stack.length) { const o = stack.pop(); if (o < 0 || o >= n || seen[o] || wide[o] < .5 || o > .6 * n) continue; seen[o] = 1; stack.push(o - 1, o + 1, o - W, o + W); }
  const mask = soften(Float32Array.from(seen), W, W, 3); for (let o = 0; o < n; o++) mask[o] = clamp(mask[o] * 1.35 - .1) * clamp(.35 + like[o] * .9 + smooth(.7, 1, mask[o])); const flow = flowOf(lum, W, W, 6); soften(flow.c, W, W, 7); soften(flow.s, W, W, 7); const tone = [0, 1, 2].map(k => { const c = new Float32Array(n); for (let o = 0; o < n; o++) c[o] = rgb[o * 4 + k] / 255 * seen[o]; return soften(c, W, W, 6); }), part = soften(Float32Array.from(seen), W, W, 6);
  const whole = [0, 0, 0]; let count = 0; for (let o = 0; o < n; o += 7) if (mask[o] > .9) { count++; for (let k = 0; k < 3; k++) whole[k] += rgb[o * 4 + k] / 255; } for (let k = 0; k < 3; k++) whole[k] /= count || 1;
  const level = c => c[0] * .3 + c[1] * .59 + c[2] * .11, near = soften(Float32Array.from(lum), W, W, 22), fine = soften(Float32Array.from(lum), W, W, 2), brow = Float32Array.from(lum, (_, o) => smooth(.05, .2, (near[o] - fine[o]) / Math.max(near[o], .05)));
  return { W, rgb, mask, flow, brow, whole, at: (u, v) => Math.floor(clamp(v, 0, .9999) * W) * W + Math.floor(clamp(u, 0, .9999) * W), tone: o => { const own = tone.map(c => c[o] / Math.max(.02, part[o])), k = clamp(level(own) / level(whole), .65, 1.5); return own.map((c, i) => c * .25 + whole[i] * k * .75); } };
}

/** One picture for a person: above the hair painted on the head, below the lashes of the library. Returns where each lash went. */
export async function compose(dir, to, name, P, lashes, bed) {
  const fluff = bed && await sharp(path.join(to, 'down.webp')).removeAlpha().raw().toBuffer();
  const S = 1024, cut = 620, colour = Buffer.alloc(S * S * 3), alpha = Buffer.alloc(S * S * 3); for (let o = 0; o < S * cut; o++) { for (let k = 0; k < 3; k++) colour[o * 3 + k] = P.mask[o] > .02 ? P.rgb[o * 4 + k] : P.tone(o)[k] * 255; let a = P.mask[o]; if (bed && P.beard[o] > .01 && P.beard[o] > a) { const f = ((Math.floor(o / S) * 2) % 512 * 512 + (o % S * 2) % 512) * 3, h = Math.max(fluff[f], fluff[f + 2] * .8) / 255, k = P.beard[o]; a = clamp(bed.strength * smooth(0, .8, k) * (.66 + .5 * h)); for (let q = 0; q < 3; q++) colour[o * 3 + q] = bed.colour[q] * 255 * (.75 + .4 * h); } alpha[o * 3] = alpha[o * 3 + 1] = alpha[o * 3 + 2] = a * 255; }
  const { data, info } = await sharp(path.join(dir, 'opacity_color.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, places = []; let x = 4, y = cut + 8, row = 0;
  for (const l of lashes) { const pad = 3, a = Math.max(0, Math.floor(l.u[0] * W) - pad), b = Math.max(0, Math.floor(l.v[0] * H) - pad), w = Math.min(W - a, Math.ceil((l.u[1] - l.u[0]) * W) + 2 * pad), h = Math.min(H - b, Math.ceil((l.v[1] - l.v[0]) * H) + 2 * pad); if (x + w > S - 4) { x = 4; y += row + 6; row = 0; } row = Math.max(row, h); if (y + h < S) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = ((b + j) * W + a + i) * 4, o = ((y + j) * S + x + i) * 3; alpha[o] = alpha[o + 1] = alpha[o + 2] = data[f + 3]; colour[o] = 34; colour[o + 1] = 25; colour[o + 2] = 20; } places.push({ from: [a / W, b / H], k: [W / S, H / S], to: [x / S, y / S] }); x += w + 6; }
  fs.mkdirSync(to, { recursive: true }); const raw = { raw: { width: S, height: S, channels: 3 } }; await sharp(colour, raw).webp({ quality: 84 }).toFile(path.join(to, name + '.cards.webp')); await sharp(alpha, raw).greyscale().webp({ quality: 80 }).toFile(path.join(to, name + '.flow.webp')); return places;
}
