import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { basename, extname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { renderAsset, serveModel } from './create/assets.mjs';
import { serveRender } from './create/render.mjs';
import { expressions } from './create/rig.mjs';
import { library } from './library.mjs';
import { packedHead } from './packed.mjs';

const here = import.meta.dirname;
const root = resolve(here, '../../..');
const args = process.argv.slice(2);
const previewOnly = args[0] === '--create';
if (previewOnly) args.shift();
const host = args[0] || '127.0.0.1';
const port = Number(args[1] || (previewOnly ? 4784 : 4782));
const home = process.env.VOLTA_STUDIO || resolve(homedir(), 'Library/Application Support/Volta');
const local = resolve(root, 'work/characters');
const directory = args[2] ? resolve(args[2]) : existsSync(resolve(local, 'Studio.blend')) ? local : resolve(home, 'Heads');
const cycles = process.env.CREATOR_CYCLES === '1';
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };
const files = new Map([['/', resolve(here, 'index.html')]]);
for (const name of ['studio.js', 'preview.js', 'studio.css', 'mannequin.js', 'recipe.mjs', 'characters.js', 'pigments.json', 'create/editor.js',
  'create/character.mjs', 'create/identity.mjs', 'create/complexion.js', 'create/iris.js', 'create/rig.mjs', 'create/portrait.js']) files.set('/' + name, resolve(here, name));
for (const name of ['three.module.js', 'three.core.js']) files.set('/' + name, resolve(root, 'node_modules/three/build', name));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit());

const heads = new Map();
if (!previewOnly) {
  const reference = resolve(directory, 'Second-match');
  const portrait = existsSync(resolve(reference, 'Studio.blend')) ? reference : resolve(directory, 'Second');
  const folders = existsSync(resolve(directory, 'worker.py'))
    ? [[basename(directory) === 'Second-match' ? 'reference' : 'second', directory]]
    : [['original', directory], [portrait === reference ? 'reference' : 'second', portrait]];
  for (const [id, folder] of folders) {
    if (!existsSync(resolve(folder, 'Studio.blend'))) continue;
    const prefix = heads.size ? `/${id}/` : '/';
    heads.set(id, packedHead(folder, prefix, files));
  }
  if (args[2] && !heads.size) throw new Error('No Studio.blend in the selected profile.');
}
const bases = {};
const frames = new Map();
for (const [id, ready] of heads) {
  const { catalog, frame } = await ready;
  bases[id] = { title: 'Original', ...catalog };
  frames.set(catalog.prefix, frame);
}
if (existsSync(resolve(process.env.MH || 'work/mpfb2/src/mpfb/data', '3dobjs/base.obj'))) {
  bases.generated = { title: 'Game actor', poses: Object.keys(expressions), turnLimit: 180, cycles };
}
if (!Object.keys(bases).length) throw new Error('Install a packed portrait or the MakeHuman data. See docs/FACES.md.');
const characters = library(resolve(home, 'Characters'), bases);

const server = createServer((req, res) => {
  const [path, query] = req.url.split('?');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');
  if (req.headers['sec-fetch-site'] === 'cross-site' && req.headers['sec-fetch-mode'] !== 'navigate') return res.writeHead(403).end();
  if (path === '/library') return characters(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  const json = data => res.writeHead(200, { 'Content-Type': types['.json'] }).end(JSON.stringify(data));
  if (path === '/catalog.json') return json(bases);
  if (path === '/second/' || (path === '/' && bases.reference && query === 'base=second')) {
    return res.writeHead(302, { Location: bases.reference ? '/?base=reference' : '/?base=second' }).end();
  }
  if (path === '/create' || path === '/create/') return res.writeHead(302, { Location: new URLSearchParams(query).has('edit') ? '/?base=generated' : '/' }).end();
  if (bases.generated && cycles && path === '/create/render' && req.method === 'GET') return serveRender(res, new URLSearchParams(query), renderAsset);
  if (bases.generated && path.startsWith('/create/model/')) return serveModel(req, res, path.slice('/create/model/'.length));
  for (const [prefix, frame] of frames) {
    if (path === prefix + 'studio.json') return json(Object.values(bases).find(base => base.prefix === prefix));
    if (path.startsWith(prefix + 'frame/')) return frame(res, path.slice(prefix.length + 6), new URLSearchParams(query));
  }
  const file = files.get(path);
  if (!file || !existsSync(file)) return res.writeHead(404).end();
  const ext = extname(file);
  const data = readFileSync(file);
  const gzip = /gzip/.test(req.headers['accept-encoding']) && ['.mjs', '.js', '.bin', '.css'].includes(ext);
  if (gzip) res.setHeader('Content-Encoding', 'gzip');
  if (['.bin', '.png', '.jpg'].includes(ext)) res.setHeader('Cache-Control', 'private, max-age=86400');
  res.setHeader('Content-Type', types[ext]);
  res.end(gzip ? gzipSync(data, { level: 2 }) : data);
});
server.listen(port, host, () => console.log(`Portrait studio: http://${host}:${port}/ · ${Object.keys(bases).join(', ')}`));
