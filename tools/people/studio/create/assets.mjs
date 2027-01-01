import { gzipSync } from 'node:zlib';
import { cuts, beards } from './character.mjs';

let model;
const assets = new Map();
const layers = new Map([['head', scene => scene.data]]);
for (const age of [0, 1]) for (const channel of ['color', 'relief']) {
  layers.set(`${channel}/${age}`, scene => scene.skin(age, channel));
}
for (const [kind, catalog] of [['hair', cuts], ['beard', beards]]) {
  Object.keys(catalog).forEach((_, i) => layers.set(`${kind}/${i}`, scene => scene.groom(kind, i)));
}

async function build(name) {
  model ??= import('./model.mjs').then(({ makeModel }) => makeModel());
  const data = await layers.get(name)(await model);
  if (Buffer.isBuffer(data)) return { type: 'image/webp', data };
  const json = Buffer.from(JSON.stringify(data));
  return { type: 'application/json', data: json, gzip: gzipSync(json, { level: 2 }), model: data };
}

async function load(name) {
  if (!assets.has(name)) assets.set(name, build(name).catch(error => { assets.delete(name); throw error; }));
  return assets.get(name);
}

export async function renderAsset(name) {
  const asset = await load(name);
  return asset.model ?? asset.data;
}

export async function serveModel(req, res, name) {
  if (!layers.has(name)) return res.writeHead(404).end();
  try {
    const { type, data, gzip } = await load(name);
    const compress = gzip && /gzip/.test(req.headers['accept-encoding']);
    if (compress) res.setHeader('Content-Encoding', 'gzip');
    res.writeHead(200, { 'Content-Type': type }).end(compress ? gzip : data);
  } catch (error) {
    console.error('Cannot prepare character preview:', error.message);
    res.writeHead(500).end('Check the server log and the MakeHuman data in work/mpfb2/src/mpfb/data or MH. Restart the studio.');
  }
}
