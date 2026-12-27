/**
 * Puts the trees of the port that the city's list lacks into the cells of the map: node tools/port/marina-cells.mjs
 * They come from tools/port/marina-trees.json, [x, z, species group * 10 + size] each. It may run again at any time; after tools/seafront.mjs it must.
 * Then node tools/bake.mjs with the names it prints works out how each of them grows.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../serve.mjs';

const DIR = path.join(ROOT, 'public/data/cells'),
  CELL = 512,
  FIRST = 9100000,
  LAST = 9200000,
  TREE = 0,
  TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };

function read(file) {
  const b = Buffer.concat(JSON.parse(fs.readFileSync(file, 'utf8')).map(s => Buffer.from(s, 'base64'))),
    from = 8 + b.readUInt32LE(4),
    { sections, ...head } = JSON.parse(b.subarray(8, from).toString()),
    S = {};
  for (const [k, [type, at, n]] of Object.entries(sections)) {
    const start = b.byteOffset + from + at;
    S[k] = new TYPES[type](b.buffer.slice(start, start + n * TYPES[type].BYTES_PER_ELEMENT));
  }
  return { head, S };
}
function write(file, head, S) {
  const sections = {},
    parts = [];
  let n = 0;
  for (const [k, a] of Object.entries(S)) {
    const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
      pad = -b.length & 3;
    sections[k] = [Object.keys(TYPES).find(t => a instanceof TYPES[t]), n, a.length];
    parts.push(b, Buffer.alloc(pad));
    n += b.length + pad;
  }
  let h = JSON.stringify({ ...head, sections });
  while ((8 + Buffer.byteLength(h)) % 8) h += ' ';
  const top = Buffer.alloc(8);
  top.write('LDN1', 0, 'latin1');
  top.writeUInt32LE(Buffer.byteLength(h), 4);
  fs.writeFileSync(file, JSON.stringify([Buffer.concat([top, Buffer.from(h), ...parts]).toString('base64')]));
}

const trees = JSON.parse(fs.readFileSync(new URL('./marina-trees.json', import.meta.url), 'utf8')).map(([x, z, v], i) => ({ x, z, v, id: FIRST + i })),
  keyOf = t => `${Math.floor(t.x / CELL)}_${Math.floor(t.z / CELL)}`,
  touched = [...new Set(trees.map(keyOf))].sort();
for (const key of touched) {
  const file = path.join(DIR, key + '.json'),
    { head, S } = read(file),
    old = [...S.pid.keys()].filter(i => S.pid[i] < FIRST || S.pid[i] >= LAST),
    near = (x, z) => old.some(i => S.pts[i * 6] === TREE && Math.hypot(S.pts[i * 6 + 1] - x, S.pts[i * 6 + 2] - z) < 2),
    mine = trees.filter(t => keyOf(t) === key && !near(t.x, t.z));
  S.pts = new Float32Array([...old.flatMap(i => [...S.pts.subarray(i * 6, i * 6 + 6)]), ...mine.flatMap(t => [TREE, t.x, t.z, 0, 0, t.v])]);
  S.pid = new Uint32Array([...old.map(i => S.pid[i]), ...mine.map(t => t.id)]);
  write(file, head, S);
}
console.log(touched.join(' '));
