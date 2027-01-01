import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { expressions } from '../../../src/people/head/expressions.js';
import { SHAPES } from '../../../src/people/head/shapes.js';
import { minimum } from './create/identity.mjs';

const here = import.meta.dirname;
const script = resolve(here, '../../blender/studio.py');
const head = process.env.GNM_HEAD ?? resolve(homedir(), '.cache/gnm/models/v4_0/gnm_head.npz');
const model = existsSync(head) && createHash('sha256').update(readFileSync(head)).digest('hex');
const fitted = model === '89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44';
if (model && !fitted) console.warn('Expected GNM Head 4.0. Using the packed portrait controls only.');
const presets = {
  Neutral: {},
  Smile: { mood: [[0, 'smile', .9]] },
  Skeptical: { mood: [[0, 'oneBrow']], shapes: [[0, { eyeLookOut_L: .65, eyeLookIn_R: .65 }]] },
  Surprise: { mood: [[0, 'surprise']], shapes: [[0, { jawOpen: .34 }]] },
  Frown: { mood: [[0, 'annoyed']], shapes: [[0, { mouthFrown: .42 }]] },
  Pout: { mood: [[0, 'thinking']], shapes: [[0, { mouthPucker: 1, mouthPress: 0, mouthFrown: .42, jawOpen: .035 }]] },
  Wink: { mood: [[0, 'politeSmile']], shapes: [[0, { eyeBlink_L: 1, eyeSquint: [0, .1], mouthSmile: [.86, .35] }]] },
  'Eyes shut': { shapes: [[0, { eyeBlink: 1 }]] },
};
const poses = Object.keys(presets);
const json = file => JSON.parse(readFileSync(file, 'utf8'));

function hasThumbnail(key) {
  const [,,, strength, yaw, pitch, detail] = key.split('_').map(Number);
  return strength === 100 && yaw === 0 && pitch === 0 && !detail;
}

function image(res, data) {
  res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400', 'Content-Length': data.length });
  res.end(data);
}

/** Each packed head owns one Blender process, one serial frame queue and a versioned preview cache. */
export async function packedHead(directory, prefix, files) {
  const scene = resolve(directory, 'Studio.blend');
  const custom = existsSync(resolve(directory, 'worker.py'));
  const workerScript = custom ? resolve(directory, 'worker.py') : script;
  const { presets: profilePresets = {}, ...looks } = json(resolve(custom ? directory : here, 'looks.json'));
  const samples = poses.map(name => expressions(profilePresets[name] ?? presets[name]).at(.5));
  const channels = Object.fromEntries(SHAPES.map(key => [key, samples.map(face => face[key])]));
  const { styles, beards, initialStyle = 1, turnLimit = 40 } = looks;
  const pigments = json(resolve(here, 'pigments.json'));
  if (looks.pigment) pigments[0] = looks.pigment;
  const version = createHash('sha256').update(JSON.stringify([statSync(scene).mtimeMs, channels, pigments, looks]))
    .update(custom ? readFileSync(workerScript) : '').update(readFileSync(script))
    .update(fitted ? model : '').update(readFileSync(resolve(dirname(script), 'portrait_identity.py')))
    .update(readFileSync(resolve(dirname(script), 'portrait_skin.py'))).update(readFileSync(resolve(dirname(script), 'portrait_eyes.py')))
    .update(readFileSync(resolve(dirname(script), 'expressions.py'))).digest('hex').slice(0, 12);
  const out = resolve(directory, 'studio', version);
  mkdirSync(out, { recursive: true });
  const assets = ['mesh.json', 'face.bin', 'features.bin', 'eyes.png', 'optics.png', 'complexion.bin', 'hairRoots.bin',
    ...styles.map((_, i) => `hair${i}.bin`), ...beards.map((_, i) => `beard${i}.bin`),
    'skin0.jpg', 'skin1.jpg', 'skin2.jpg', 'skin3.jpg', 'lids0.png', 'lids1.png'];
  for (const asset of assets) files.set(prefix + asset, resolve(out, asset));
  const worker = spawn(process.env.BLENDER || 'blender', ['-b', '--disable-autoexec', scene, '--python-exit-code', '1',
    '--python-expr', `import sys; sys.path.insert(0, ${JSON.stringify(dirname(script))})`, '-P', workerScript, '--', out],
  { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, GNM_HEAD: fitted ? resolve(head) : '', PYTHONDONTWRITEBYTECODE: '1' } });
  process.on('exit', () => worker.kill());
  worker.on('exit', code => {
    console.error(`Blender stopped for ${prefix} (${code}). Restart the studio.`);
    process.exit(code || 1);
  });
  const cache = new Map(), waiting = new Map(), thumbnails = new Set();
  const featured = [...new Set([initialStyle, 0, 1, 2])].filter(i => styles[i] && styles[i] !== 'Bald');
  for (const pose of poses.keys()) {
    for (const wet of [0, 1]) {
      for (const style of featured) thumbnails.add([style, wet, pose, 100, 0, 0, 0, 0, 0].join('_'));
    }
  }
  for (const beard of beards.keys()) thumbnails.add([initialStyle, 0, 0, 100, 0, 0, 0, 0, beard].join('_'));
  for (const color of pigments.keys()) {
    for (const wet of [0, 1]) {
      for (const style of styles.keys()) thumbnails.add([style, wet, 0, 100, 0, 0, 0, color, 0].join('_'));
    }
  }
  const front = new Set(thumbnails);
  for (const wet of [0, 1]) for (const style of featured) front.add([style, wet, 0, 100, 0, 0, 1, 0, 0].join('_'));
  let current;
  function next() {
    if (current || !waiting.size) return;
    current = waiting.keys().next().value;
    worker.stdin.write(JSON.stringify(current.split('_').map(Number)) + '\n');
  }
  const lines = createInterface({ input: worker.stdout });
  worker.stdin.write(JSON.stringify(channels) + '\n');
  await new Promise(resolve => lines.on('line', line => {
    if (line === 'studio:ready') return resolve();
    if (line !== 'studio:frame') {
      if (/error|exception/i.test(line)) console.error(line);
      return;
    }
    const full = readFileSync(resolvePath('current.png'));
    const thumb = hasThumbnail(current) && readFileSync(resolvePath('thumb.png'));
    if (thumbnails.has(current)) writeFileSync(resolvePath(`${current}-thumb.png`), thumb);
    if (front.has(current)) writeFileSync(resolvePath(`${current}.png`), full);
    if (cache.size >= 24) cache.delete(cache.keys().next().value);
    const result = { full, thumb };
    cache.set(current, result);
    for (const [res, size] of waiting.get(current) || []) image(res, result[size]);
    waiting.delete(current);
    current = null;
    next();
  }));
  function resolvePath(name) { return resolve(out, name); }
  const { sculpts, details } = json(resolvePath('mesh.json'));
  const controls = [...sculpts, ...details];
  function frame(res, path, query) {
    const values = path.split('_').map(Number);
    const [style, wet, pose, strength, yaw, pitch] = values;
    const color = query.get('color') ?? '0';
    const beard = query.get('beard') ?? '0';
    const shape = query.has('shape') ? query.get('shape').split(',').map(Number) : [];
    if (values.length !== 6 || values.join('_') !== path || !values.every(Number.isInteger) || !styles[style] ||
        !poses[pose] || ![0, 1].includes(wet) || strength < 0 || strength > 100 || Math.abs(yaw) > turnLimit || Math.abs(pitch) > 12 ||
        !/^\d$/.test(color) || !pigments[color] || !/^\d$/.test(beard) || !beards[beard] ||
        (shape.length && (shape.length !== controls.length || shape.some((v, i) => !Number.isInteger(v) || v < minimum(controls[i]) || v > 100)))) {
      return res.writeHead(400).end();
    }
    const key = [...values, query.get('detail') === '1' ? 1 : 0, color, beard, ...shape.some(Boolean) ? shape : []].join('_');
    const size = query.get('thumb') === '1' && hasThumbnail(key) ? 'thumb' : 'full';
    if (cache.has(key)) return image(res, cache.get(key)[size]);
    if (front.has(key)) {
      const file = resolvePath(key + (size === 'thumb' ? '-thumb.png' : '.png'));
      if (existsSync(file)) return image(res, readFileSync(file));
    }
    if (!waiting.has(key) && waiting.size >= 48) return res.writeHead(503).end();
    if (!waiting.has(key)) waiting.set(key, new Map());
    const clients = waiting.get(key);
    clients.set(res, size);
    res.on('close', () => {
      clients.delete(res);
      if (!clients.size) waiting.delete(key);
    });
    next();
  }
  return { frame, catalog: { version, ...looks, poses, pigments, prefix, initialStyle, turnLimit, sculpts, details } };
}
