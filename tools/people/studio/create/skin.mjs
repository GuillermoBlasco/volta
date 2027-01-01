import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { paintHead } from '../../fine/skin.mjs';
import { clamp, fbm, noise, smooth } from '../../geo.mjs';
import { skinBase } from './character.mjs';

const size = 1536;
const half = size / 2;
const area = half * half;
const offset = Math.round(size * .004);
const across = .0015, down = .0019;
const bases = new WeakMap();
const bell = x => Math.exp(-x * x);

function blendNeck(color, broad) {
  const cheek = v => 3 * (Math.round(v * size) * size + Math.round(.44 * size));
  const left = cheek(.43), right = cheek(.576);
  const tone = [0, 1, 2].map(k => (broad[left + k] + broad[right + k]) / 2);
  for (let y = 0; y < size; y++) for (let x = Math.floor(.54 * size); x < size; x++) {
    if (x >= .665 * size && y < .74 * size) continue;
    const i = 3 * (y * size + x);
    const shade = smooth(0, 7, tone[0] - broad[i]) * smooth(.54, .575, x / size);
    for (let k = 0; k < 3; k++) {
      const shift = clamp(tone[k] - broad[i + k], -12, 12);
      color[i + k] = clamp(Math.round(color[i + k] + shade * shift), 0, 255);
    }
  }
}

async function baseMaps(surface) {
  const skin = { ...skinBase, tone: 0xd79c75, age: 0, hairC: 0x33231a, browBed: 0 };
  const maps = await paintHead(surface, skin, 137, size);
  const image = sharp(maps.color);
  const [color, broad, relief] = await Promise.all([image.clone().raw().toBuffer(), image.blur(10).raw().toBuffer(),
    sharp(maps.relief).extractChannel(0).raw().toBuffer()]);
  blendNeck(color, broad);
  return { color, relief };
}

/** Keep local contrast and red/green variation, not the source complexion or broad illumination. */
async function skinPatch(age) {
  const name = age ? 'old_caucasian_male' : 'young_caucasian_female';
  const path = resolve(process.env.SKINS || 'work/skins', `${name}.png`);
  if (!existsSync(path)) return null;
  const image = sharp(path).removeAlpha();
  const { width, height } = await image.metadata();
  const patch = image.extract({ left: Math.round(width * .635), top: Math.round(height * .175),
    width: Math.round(width * .36), height: Math.round(height * .68) }).resize(Math.round(size * .656), Math.round(size * .992), { fit: 'fill' });
  const [{ data, info }, local, broad] = await Promise.all([patch.clone().raw().toBuffer({ resolveWithObject: true }),
    patch.clone().blur(2).raw().toBuffer(), patch.blur(9).raw().toBuffer()]);
  return { data, local, broad, width: info.width };
}

function skinWeight(u, v) {
  const forehead = smooth(.254, .3, u - 3.5 * v * v);
  const jaw = smooth(.56, .5, u + 2.2 * v * v);
  const eye = smooth(.034, .047, Math.hypot((u - .373) * 1.65, v - .051));
  const nostril = smooth(.009, .016, Math.hypot(u - .448, v - .012));
  const mouth = smooth(.035, .046, Math.hypot(u - .502, v));
  return forehead * jaw * smooth(.131, .094, v) * eye * nostril * mouth;
}

function furrow(d, width) {
  const t = d / width;
  return bell(t) - .24 * bell((t - 1.7) / 1.4);
}

/** Approximate millimetres on the face island, relative to the midpoint between the eyes. Positive depth indents the skin. */
function folds(x, y) {
  const a = Math.abs(x);
  const bend = 1.9 * (noise(x / 12, y / 9, 14) - .5) + .57 * (noise(x / 3, y / 4, 17) - .5);
  let depth = 0;
  if (y < -5) {
    const brow = y + bend + 3.8 * bell((a - 29) / 18);
    depth += .66 * furrow(brow + 38 + .035 * x, .93) * smooth(58, 27, a);
    depth += .48 * furrow(brow + 47 - .043 * x, .77) * smooth(49, 16, Math.abs(x + 6));
    depth += .5 * furrow(brow + 29 - .0014 * x * x, .81) * smooth(52, 23, a) * smooth(2, 17, a);
    depth += .24 * furrow(brow + 40 + .18 * x, .59) * bell((x - 24) / 13);
    depth += .43 * furrow(a - 5 + .21 * (y + 15) + bend, .96) * bell((y + 17) / 7) * smooth(-5, -12, y);
  }
  if (a > 38 && Math.abs(y) < 26) {
    const t = a - 44, fan = y + bend - .008 * t * t;
    depth += .4 * furrow(fan + .46 * t + 1, .7) * smooth(41, 50, a) * smooth(70, 53, a);
    depth += .48 * furrow(fan + .13 * t - 1, .74) * smooth(43, 52, a) * smooth(82, 59, a);
    depth += .44 * furrow(fan - .28 * t - 3, .71) * smooth(40, 50, a) * smooth(72, 49, a);
    depth += .28 * furrow(fan - .47 * t - 7, .68) * smooth(38, 48, a) * smooth(65, 50, a);
  }
  if (y > 3 && a < 60) {
    const rim = y + .021 * (a - 31) ** 2 + bend * .55;
    depth += (.27 * furrow(11 - rim, .73) + .16 * furrow(14 - rim, .56)) * bell((a - 36) / 13) * smooth(3, 7, y);
    const trough = y - 11 - .39 * (a - 17) + .007 * (a - 17) ** 2 + bend * .54;
    depth += .39 * furrow(-trough, 1.65) * smooth(13, 19, a) * smooth(47, 26, a) * smooth(3, 8, y);
    const smile = a - 17 - .56 * (y - 32) + .0055 * (y - 32) ** 2 + bend * .54;
    depth += .66 * furrow(smile, 1.48) * smooth(28, 41, y) * smooth(80, 57, y);
    depth += .34 * furrow(a - 28 - .27 * (y - 65) + bend, .96) * smooth(65, 73, y) * smooth(94, 76, y);
  }
  return depth * (.44 + .97 * noise(x / 8, y / 6, 74));
}

function complexion(color, packed, patch, age) {
  const heights = new Float32Array(area);
  for (let row = 0; row < size; row++) {
    const x = (.503 - (row + .5) / size) / across, a = Math.abs(x);
    if (a >= 146) continue;
    for (let col = Math.floor(.14 * size); col < .58 * size; col++) {
      const u = (col + .5) / size, y = (u - .374) / down;
      const face = smooth(146, 63, a) * smooth(-120, -51, y) * smooth(105, 78, y);
      if (!face) continue;
      const i = 3 * (row * size + col), j = (row >> 1) * half + (col >> 1);
      const cheek = bell((a - 43) / 25) * bell((y - 31) / 17);
      const nose = bell(a / 13) * bell((y - 30) / 14);
      const orbit = bell((a - 29) / 17) * bell((y - 12 + .018 * (a - 31) ** 2) / 7) * smooth(2, 9, y);
      const mottling = fbm(x / 11, y / 12, 38) - .5;
      const fine = noise(.4 * x + .21 * y, .4 * y - .21 * x, 63) - .5;
      const pigment = (.046 + .047 * age) * (.55 * mottling + .45 * fine);
      const spot = smooth(.73, .94, noise(x * .75, y * .75, 43)) * smooth(-.1, .24, mottling) * (.32 + cheek);
      const melanin = pigment + (.026 + .12 * age) * spot;
      let blood = (.12 + .66 * cheek + .5 * nose) * (.06 + .13 * (fbm(x / 8, y / 7, 85) - .5));
      let grain = 0;
      if (patch) {
        const k = 3 * ((row - offset) * patch.width + col - offset);
        const weight = skinWeight(u, a * across);
        const green = patch.local[k + 1] - patch.broad[k + 1];
        grain = weight * clamp((patch.data[k + 1] - patch.broad[k + 1]) / 184, -.062, .062);
        blood += weight * clamp((patch.local[k] - patch.broad[k] - green) / 87, -.05, .05);
      }
      const depth = age && a < 85 ? folds(x, y) : 0;
      const thin = orbit * (.45 + .62 * age);
      const value = grain - .106 * Math.max(0, depth);
      const tint = (c, delta) => clamp(Math.round(c * (1 + face * (value + delta))), 0, 255);
      color[i] = tint(color[i], .19 * blood - .69 * melanin - .095 * thin);
      color[i + 1] = tint(color[i + 1], -.72 * blood - melanin - .13 * thin);
      color[i + 2] = tint(color[i + 2], -.54 * blood - 1.18 * melanin - .071 * thin);
      heights[j] += .25 * face * (2.6 * grain - depth);
      if ((col & 1) && (row & 1)) {
        const rough = .13 * mottling + .08 * fine - .05 * nose + .09 * depth + .032 * age;
        packed[2 * area + j] = clamp(Math.round(packed[2 * area + j] + 255 * face * rough), 0, 255);
      }
    }
  }
  for (let i = half; i < area - half; i++) {
    const dx = heights[i - 1] - heights[i + 1], dy = heights[i - half] - heights[i + half];
    packed[i] = clamp(Math.round(packed[i] + 63.75 * half * down * dx), 0, 255);
    packed[area + i] = clamp(Math.round(packed[area + i] + 63.75 * half * across * dy), 0, 255);
  }
}

export async function skinMaps(surface, age) {
  if (!bases.has(surface)) bases.set(surface, baseMaps(surface));
  const [base, patch] = await Promise.all([bases.get(surface), skinPatch(age)]);
  const color = Buffer.from(base.color), relief = Buffer.from(base.relief);
  complexion(color, relief, patch, age);
  const [albedo, packed] = await Promise.all([
    sharp(color, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 96, smartSubsample: true }).toBuffer(),
    sharp(relief, { raw: { width: half, height: 4 * half, channels: 1 } }).webp({ lossless: true }).toBuffer(),
  ]);
  return { color: albedo, relief: packed };
}
