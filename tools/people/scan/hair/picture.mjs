import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../../../serve.mjs';
import { clamp, dice, lerp, smooth } from './space.mjs';

const W = 1024, H = 1024;
/** Tiles of the strand picture: [first column, columns]. Roots at row 0, tips at the last row. */
export const TILES = { dense: [0, 128], dense2: [128, 128], lock: [256, 128], fine: [384, 128], stray: [512, 64], edge: [576, 64], tuft: [640, 64], tuft2: [704, 64], spread: [768, 64], few: [832, 64], one: [896, 16], two: [912, 32], lash: [944, 48], brow: [992, 32] };

/** Paints strands into one tile: red how much is covered, green how high the strand lies, blue which strand it is, alpha which way it leans (.5 = straight). */
function strands(out, [x0, w], seed, { n, thick, wave = .02, roots = 1, tips = 1, start = 0, ends = [.8, 1], clumps = 0, bow = 0, point = .35 }) {
  const r = dice(seed), high = new Float32Array(w), list = [];
  const locks = Array.from({ length: clumps }, () => .1 + .8 * r());
  for (let i = 0; i < n; i++) { const at = (i + r()) / n, side = at * 2 - 1, a = .5 + side * .5 * roots; let b = .5 + side * .5 * tips; if (clumps) { let near = locks[0]; for (const l of locks) if (Math.abs(l - b) < Math.abs(near - b)) near = l; b = lerp(b, near, .5); } list.push({ a, b, h: r(), id: r(), t0: start * r(), t1: lerp(ends[0], ends[1], Math.sqrt(r())) - .22 * Math.abs(side) ** 3 * (ends[1] - .5), wide: thick * (.6 + .8 * r()), f1: 2 + 3 * r(), f2: 6 + 7 * r(), p1: 6.3 * r(), p2: 6.3 * r(), bow: bow * (r() - .5) }); }
  const inner = w - 2, at = (s, t) => s.a + (s.b - s.a) * smooth(0, 1, t) + wave * (Math.sin(s.f1 * t + s.p1) - Math.sin(s.p1) * (1 - t) + .3 * Math.sin(s.f2 * t + s.p2)) + s.bow * t * t;
  for (let y = 0; y < H; y++) {
    const t = (y + .5) / H; high.fill(-1);
    for (const s of list) {
      if (t < s.t0 || t > s.t1) continue; const own = (t - s.t0) / (s.t1 - s.t0), half = s.wide * .5 * smooth(1.0, 1 - point, own) * (.55 + .45 * smooth(0, .08, own + (s.t0 ? 0 : 1))), c = 1 + clamp(at(s, t), .02, .98) * inner, lean = clamp((at(s, t + .01) - at(s, t)) * inner / (H * .01) * 1.5 + .5);
      for (let x = Math.max(0, Math.floor(c - half - 1)); x <= Math.min(w - 1, Math.ceil(c + half)); x++) { const cover = clamp(Math.min(x + 1, c + half) - Math.max(x, c - half)); if (cover <= 0) continue; const o = (y * W + x0 + x) * 4, across = clamp(Math.abs(x + .5 - c) / Math.max(half, .5)), h = s.h * .8 + .2 * (1 - across * across); out[o] = Math.max(out[o], cover * 255); if (h * (cover > .35 ? 1 : .3) > high[x]) { high[x] = h * (cover > .35 ? 1 : .3); out[o + 1] = h * 255; out[o + 2] = s.id * 255; out[o + 3] = Math.max(1, lean * 255); } }
    }
  }
}

/** Fine hairs lying on skin, repeating without a seam: red covered, green strand, blue the dark points of the roots. */
function down(size, seed) {
  const out = new Uint8Array(size * size * 3), r = dice(seed), put = (x, y, k, c, id) => { const o = (((y % size) + size) % size * size + ((x % size) + size) % size) * 3; if (k * 255 > out[o + c]) { out[o + c] = k * 255; if (!c) out[o + 1] = id; } };
  for (let i = 0; i < 2600; i++) { let x = r() * size, y = r() * size; const turn = (r() - .5) * 1.1, long = 14 + 26 * r(), id = 60 + 195 * r(), wide = .55 + .6 * r(), bend = (r() - .5) * .03; let a = Math.PI / 2 + turn; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) put(Math.floor(x + u), Math.floor(y + v), .9 * clamp(1.6 - Math.hypot(u, v)), 2, id); for (let s = 0; s < long; s += .5) { x += Math.cos(a) * .5; y += Math.sin(a) * .5; a += bend * .5; const half = wide * (1 - s / long * .8); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const cx = Math.floor(x) + u, cy = Math.floor(y) + v; put(cx, cy, clamp(half + .5 - Math.hypot(cx + .5 - x, cy + .5 - y)), 0, id); } } }
  return out;
}

export async function paint(dir = path.join(ROOT, 'public/data/people/hair')) {
  const out = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { out[i * 4 + 1] = 90; out[i * 4 + 2] = 128; out[i * 4 + 3] = 128; }
  strands(out, TILES.dense, 11, { n: 74, thick: 3.0, wave: .012, ends: [.86, 1], clumps: 9 });
  strands(out, TILES.dense2, 12, { n: 60, thick: 3.0, wave: .02, ends: [.8, 1], clumps: 7, tips: .85 });
  strands(out, TILES.lock, 13, { n: 40, thick: 2.6, wave: .03, ends: [.72, 1], clumps: 5, tips: .7 });
  strands(out, TILES.fine, 14, { n: 26, thick: 2.0, wave: .04, ends: [.65, 1], clumps: 6, tips: .85 });
  strands(out, TILES.stray, 15, { n: 7, thick: 1.5, wave: .07, ends: [.6, 1], tips: .9 });
  strands(out, TILES.edge, 16, { n: 15, thick: 2.0, wave: .03, ends: [.7, 1], start: .22, clumps: 0, tips: .9, point: .6 });
  strands(out, TILES.tuft, 17, { n: 24, thick: 2.5, wave: .035, ends: [.6, 1], start: .25, tips: 1, point: .8, bow: .22 });
  strands(out, TILES.tuft2, 18, { n: 17, thick: 2.4, wave: .045, ends: [.6, 1], start: .28, roots: .95, point: .8, bow: .3 });
  strands(out, TILES.spread, 19, { n: 8, thick: 2.5, wave: .05, ends: [.5, 1], start: .35, roots: .9, point: .85, bow: .35 });
  strands(out, TILES.few, 20, { n: 4, thick: 2.4, wave: .05, ends: [.5, 1], start: .3, roots: .85, point: .85, bow: .35 });
  strands(out, TILES.one, 21, { n: 1, thick: 9, wave: 0, roots: 0, tips: 0, ends: [1, 1], point: .85 });
  strands(out, TILES.two, 22, { n: 2, thick: 3.4, wave: .02, roots: .5, tips: .7, ends: [.8, 1], point: .85 });
  strands(out, TILES.lash, 23, { n: 3, thick: 5, wave: 0, roots: .75, tips: .3, ends: [.85, 1], point: .9 });
  strands(out, TILES.brow, 24, { n: 3, thick: 2.7, wave: .04, ends: [.8, 1], start: .25, roots: .8, tips: .75, point: .85, bow: .2 });
  fs.mkdirSync(dir, { recursive: true }); await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 80, smartSubsample: true, effort: 6 }).toFile(path.join(dir, 'strands.webp'));
  await sharp(down(512, 5), { raw: { width: 512, height: 512, channels: 3 } }).webp({ quality: 80, effort: 6 }).toFile(path.join(dir, 'down.webp'));
}
if (process.argv[1]?.endsWith('picture.mjs')) { await paint(); const d = path.join(ROOT, 'public/data/people/hair'); for (const f of fs.readdirSync(d)) console.log(f, fs.statSync(path.join(d, f)).size); await sharp(path.join(d, 'strands.webp')).removeAlpha().toFile(path.join(ROOT, 'work/hair/strands-look.png')); }
