import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { Color, MathUtils } from 'three';
import { browIndex, cast, readCharacter } from './character.mjs';
import { bytes, expressions, groom, rig, words } from './rig.mjs';

const run = promisify(execFile);
const script = resolve(import.meta.dirname, '../../../blender/character.py');
const cache = new Map();
const pending = new Map();
let pose, running = false;

function settings(query) {
  const p = readCharacter(query.get('recipe'));
  const expression = query.get('expression');
  if (!Object.hasOwn(expressions, expression)) throw new Error('Unknown expression');
  function number(key, min, max) {
    const n = Number(query.get(key));
    if (!Number.isFinite(n) || n < min || n > max) throw new Error(`Invalid ${key}`);
    return n;
  }
  return { p, expression, strength: number('strength', 0, 1), yaw: number('yaw', -180, 180), pitch: number('pitch', -35, 35), zoom: number('zoom', .8, 3) };
}

const { lerp, smoothstep } = MathUtils;
const linear = Array.from({ length: 256 }, (_, i) => new Color().setScalar(i / 255).convertSRGBToLinear().r);
const fract = x => x - Math.floor(x);

function cellHash(x, y) {
  const a = fract(x * .1031), b = fract(y * .1031);
  const h = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
  return fract((a + b + 2 * h) * (a + h));
}

function freckle(u, v, scatter) {
  const cheeks = (1 - smoothstep(Math.abs(u - .43), .015, .068)) * (1 - smoothstep(Math.abs(v - .49), .07, .16));
  if (!cheeks) return 0;
  const x = u * 255 + scatter, y = v * 255 + scatter;
  const hash = offset => cellHash(Math.floor(x) + offset, Math.floor(y) + offset);
  const size = hash(0);
  if (size <= .72) return 0;
  const r = Math.hypot(fract(x) - .25 - .5 * hash(32), fract(y) - .25 - .5 * hash(19));
  return .56 * cheeks * (1 - smoothstep(r, .13 * size, .25)) * smoothstep(size, .72, .94);
}

/** Match the live portrait's UV masks. Pigment stays fixed while compression changes the two slopes and roughness. */
async function texture(folder, asset, spec, expression, strength) {
  const load = async name => sharp(await asset(name)).raw().toBuffer({ resolveWithObject: true });
  const [young, old, smooth, lined] = await Promise.all(['color/0', 'color/1', 'relief/0', 'relief/1'].map(load));
  const { width } = young.info, size = smooth.info.width;
  const { age, tone, freckles } = spec.skin;
  const tint = new Color(tone).toArray().map((c, i) => c / linear[[215, 156, 117][i]]);
  const { browL = 0, browR = 0, smileL = 0, smileR = 0, frown = 0, squint = 0 } = expressions[expression];
  const color = Buffer.alloc(width * width * 3);
  const scatter = spec.seed % 211;
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    const spot = freckles ? 1 - freckles * freckle((x + .5) / width, (y + .5) / width, scatter) : 1;
    for (let k = 0; k < 3; k++) {
      const a = young.data[i * young.info.channels + k], b = old.data[i * old.info.channels + k];
      const value = lerp(linear[a], linear[b], .76 * age) * tint[k] * spot;
      const srgb = value < .0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - .055;
      color[i * 3 + k] = Math.min(255, Math.round(255 * srgb));
    }
  }
  const area = size * size, surface = Buffer.alloc(area * 3);
  for (let i = 0; i < area; i++) {
    const u = (i % size + .5) / size, v = (Math.floor(i / size) + .5) / size;
    const side = smoothstep(v, .486, .52);
    const brow = lerp(Math.max(browL, frown), Math.max(browR, frown), side);
    const cheek = lerp(Math.max(smileL, squint), Math.max(smileR, squint), side);
    const face = (1 - smoothstep(Math.abs(v - .503), .1, .145)) * (1 - smoothstep(u, .49, .54));
    const motion = lerp(brow, cheek, smoothstep(u, .334, .362)) * strength;
    const mix = .76 * age + (.58 - .34 * age) * motion * face;
    for (let k = 0; k < 3; k++) {
      const at = i + k * area;
      const a = smooth.data[at * smooth.info.channels], b = lined.data[at * lined.info.channels];
      const value = a + (b - a) * mix;
      surface[3 * i + k] = Math.round(k === 1 ? 255 - value : value);
    }
  }
  const save = (data, width, name) => sharp(data, { raw: { width, height: width, channels: 3 } }).png().toFile(join(folder, name));
  await Promise.all([save(color, width, 'skin.png'), save(surface, size, 'surface.png')]);
}

/** Blender receives only local numeric buffers built from validated controls. No model data, paths or programs come from the browser. */
async function render({ p, expression, strength, ...camera }, asset) {
  const folder = await mkdtemp(join(tmpdir(), 'volta-actor-'));
  try {
    const spec = cast(p);
    const data = await asset('head');
    pose ??= rig(data);
    const { xyz } = pose(p, expression, strength);
    const save = (name, array) => writeFile(join(folder, name), array);
    const brows = data.brows[browIndex(p)];
    const layers = { brows: brows.strands, lashes: data.lashes };
    const files = [save('points', xyz), save('faces', words(data.index)), save('uv', words(data.uv)), save('original', words(data.original)),
      save('teeth', words(data.mouth)), save('tongue', words(data.tongue)), save('shirt', words(data.cloth))];
    const { skinCount, mouthCount } = data;
    const config = { ...camera, skinCount, mouthCount, hair: spec.hairC, grey: spec.grey, eyes: spec.eyes, seed: p.seed,
      glance: expression === 'Skeptical' ? strength * .18 : 0, steps: {} };
    for (const kind of ['hair', 'beard']) {
      const layer = await asset(`${kind}/${p[kind]}`);
      layers[kind] = layer.strands;
      const roots = bytes(layer.roots);
      if (kind === 'hair') {
        const bed = bytes(brows.roots);
        for (let i = 0; i < roots.length; i++) roots[i] = Math.max(roots[i], bed[i]);
      }
      files.push(save(`${kind}-roots`, roots));
    }
    for (const [kind, layer] of Object.entries(layers)) {
      if (!layer) continue;
      const { fit, steps } = groom(layer);
      config.steps[kind] = steps;
      files.push(save(kind, fit(xyz)));
    }
    await Promise.all([...files, save('scene.json', JSON.stringify(config)), texture(folder, asset, spec, expression, strength)]);
    await run(process.env.BLENDER || 'blender', ['-b', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-P', script, '--', folder], { timeout: 90000 });
    return await readFile(join(folder, 'portrait.png'));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function drain(asset) {
  if (running) return;
  running = true;
  for (const [key, job] of pending) {
    try {
      const image = await render(job.settings, asset);
      if (cache.size >= 8) cache.delete(cache.keys().next().value);
      cache.set(key, image);
      for (const res of job.clients) res.writeHead(200, { 'Content-Type': 'image/png' }).end(image);
    } catch (error) {
      console.error('Cannot render character:', error.message, error.stdout?.slice(-1000) || '');
      for (const res of job.clients) res.writeHead(503).end('Check Blender and the studio log.');
    }
    pending.delete(key);
  }
  running = false;
}

export function serveRender(res, query, asset) {
  let input;
  try { input = settings(query); }
  catch { return res.writeHead(400).end('Invalid character or view.'); }
  const key = JSON.stringify(input);
  if (cache.has(key)) return res.writeHead(200, { 'Content-Type': 'image/png' }).end(cache.get(key));
  if (!pending.has(key) && pending.size >= 4) return res.writeHead(503).end('Render queue full.');
  if (!pending.has(key)) pending.set(key, { settings: input, clients: new Set() });
  const job = pending.get(key);
  job.clients.add(res);
  res.on('close', () => {
    job.clients.delete(res);
    if (!job.clients.size && pending.keys().next().value !== key) pending.delete(key);
  });
  drain(asset);
}
