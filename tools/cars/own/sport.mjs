import fs from 'node:fs/promises';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Matrix4, Vector3 } from 'three';
import { read as ktx } from 'three/addons/libs/ktx-parse.module.js';
import { pack } from './pack.mjs';

const CARS = ['ferrari_f40', 'lamborghini_aventador', 'hispano_suiza_carmen', 'nissan_skyline_r34', 'bmw_m3_gtr', 'toyota_supra', 'porsche_taycan', 'ford_mustang', 'audi_tt_rs', 'toyota_gr_yaris'];
const SOURCE = 'https://raw.githubusercontent.com/NicoRuedaA/open-city/3e0fd90aedc0e51634fac0debcb42d4fcadb03a6/coches/listos';
const CREASE = Math.cos(40 * Math.PI / 180);
const io = new NodeIO();

/** OPEN_CITY_CARS may point at an offline copy of coches/listos from the pinned revision. */
async function source(id, name) {
  if (process.env.OPEN_CITY_CARS) return fs.readFile(path.join(process.env.OPEN_CITY_CARS, id, name));
  const response = await fetch(`${SOURCE}/${id}/${name}`);
  if (!response.ok) throw new Error(`${response.url}: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Each solid face points at one uniform BC7 mode 6 block. Decals use images, not these palette entries. */
function palette(atlas) {
  const { pixelWidth, pixelHeight, levels, vkFormat } = ktx(atlas), bytes = Buffer.from(levels[0].levelData);
  if (vkFormat !== 146) throw new Error('Expected a BC7 sRGB palette');
  const colours = new Map();
  return (u, v) => {
    const offset = (Math.floor(v * pixelHeight / 4) * pixelWidth / 4 + Math.floor(u * pixelWidth / 4)) * 16;
    if (!colours.has(offset)) {
      const ends = bytes.readBigUInt64LE(offset), selectors = bytes.readBigUInt64LE(offset + 8);
      if ((ends & 127n) !== 64n) throw new Error(`Expected BC7 mode 6 at ${u}, ${v}`);
      const weight = [0, 4, 9, 13, 17, 21, 26, 30][Number(selectors >> 1n & 7n)];
      const rgb = [7n, 21n, 35n].map(shift => {
        const pair = Number(ends >> shift & 16383n);
        const a = (pair & 127) * 2 + Number(ends >> 63n), b = (pair >> 7) * 2 + Number(selectors & 1n);
        return (a * (64 - weight) + b * weight + 32) >> 6;
      });
      colours.set(offset, Buffer.from(rgb).toString('hex'));
    }
    return colours.get(offset);
  };
}

function wheelFinish(colour) {
  if (['323232', '202122', '232425'].includes(colour)) return 'tyre_plain';
  if (['7e7e80', '303130'].includes(colour)) return 'disc';
  if (['a7acb3', 'a5a5a1', 'c8cbcc', 'b8b9b7'].includes(colour)) return 'alloy';
  return 'alloy_dark';
}

const TRIM = {
  chrome: ['f8f9ff', 'd8dbdd'], satin: ['a7acb3', 'b8b9b7'], steel: ['616163', '888a87'],
  plastic_grain: ['26292b', '25282e', '26272d', '26272c', '26282e', '26272b'],
  carbon: ['353b42', '35404a', '353a3f', '34363b', '252a2d'], rubber: ['1e2021', '202021', '161819'],
  gap: ['0b0c0c', '080b10'], frit: ['0a0d0e'], liner: ['131313'], plate: ['cacac7'],
  leather: ['222225', '22242a', '22262d', '27272a', '32343a', '262930', '27282e', '2d2f33'],
  undertray: ['39393b'], fabric: ['4b4d49', '575553', '525865'], headliner: ['93918c', 'd9d5c9'],
  carpet: ['262728', '2b2a2b'], dash_soft: ['26292d'], dash_hard: ['252627', '303130'],
  wood: ['af5637', '533025', '693e32', 'b99360', '553127'], reflector: ['e8f0f7', 'e9ddc1', 'f3e8cc', '698394'],
  caliper_red: ['83120b', '8a1118', 'c63335', 'b81f30', 'd42e32', '8d121a', 'b72621'],
  amber: ['ed5329', 'f8941d'], light_head: ['d6dbe0'], optic_day: ['e3eaf1', 'ececef'],
  optic_tail: ['700712', '5a0710'], optic_brake: ['a20f15'], optic_reverse: ['dad8cf'],
};
const trim = new Map(Object.entries(TRIM).flatMap(([finish, values]) => values.map(value => [value, finish])));

function finish(colour, paint, x) {
  if (colour === paint) return 'paint';
  if (colour === 'dcdbd0' || colour === 'e4710a') return x < 0 ? 'optic_turn_l' : 'optic_turn_r';
  return trim.get(colour) ?? 'plastic_smooth';
}

/** Keep connected pieces together so the rotating wheel does not take part of the steering column with it. */
function cockpit(P, I, local, radius) {
  const group = MeshoptSimplifier.generatePositionRemap(P, 3);
  function root(i) {
    while (group[i] !== i) i = group[i] = group[group[i]];
    return i;
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = root(I[i]);
    group[root(I[i + 1])] = a;
    group[root(I[i + 2])] = a;
  }
  const part = new Map(), p = new Vector3();
  for (const i of I) {
    const k = root(i);
    if (part.get(k) === 'body') continue;
    p.fromArray(P, i * 3);
    if (Math.abs(p.x) > .79 || p.y < -.62 || p.z < -.95 || p.z > 1.45) part.set(k, 'body');
    else {
      p.applyMatrix4(local);
      if (Math.abs(p.z) > .055 || Math.hypot(p.x, p.y) > radius + .03) part.set(k, 'cabin');
    }
  }
  return i => part.get(root(i)) ?? 'helm';
}

function arrays(primitive) {
  const read = name => primitive.getAttribute(name).getArray();
  return { P: read('POSITION'), N: read('NORMAL'), U: read('TEXCOORD_0'), I: primitive.getIndices().getArray() };
}

/**
 * Gives every corner the mean normal of the faces that meet there, weighted by area, and leaves out faces across a crease.
 * The source bends the normals of whole panels into their shut lines: reflections then ripple, and the baked daylight smears out of the gap.
 */
function panels({ P, N, U, I }) {
  const group = MeshoptSimplifier.generatePositionRemap(P, 3), around = new Map(), faces = [];
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), own = new Vector3();
  for (let t = 0; t < I.length; t += 3) {
    a.fromArray(P, I[t] * 3); b.fromArray(P, I[t + 1] * 3).sub(a); c.fromArray(P, I[t + 2] * 3).sub(a);
    const sum = b.clone().cross(c);
    if (sum.dot(own.fromArray(N, I[t] * 3)) < 0) sum.negate();
    const face = { sum, way: sum.clone().normalize() };
    faces.push(face);
    for (let k = 0; k < 3; k++) {
      const g = group[I[t + k]];
      if (!around.has(g)) around.set(g, []);
      around.get(g).push(face);
    }
  }
  const out = { P: new Float32Array(I.length * 3), N: new Float32Array(I.length * 3), U: new Float32Array(I.length * 2), I: Uint32Array.from(I, (_, i) => i) };
  for (let i = 0; i < I.length; i++) {
    const { way } = faces[Math.floor(i / 3)], n = new Vector3();
    for (const f of around.get(group[I[i]])) if (f.way.dot(way) > CREASE) n.add(f.sum);
    if (!n.lengthSq()) n.fromArray(N, I[i] * 3);
    n.normalize().toArray(out.N, i * 3);
    for (let k = 0; k < 3; k++) out.P[i * 3 + k] = P[I[i] * 3 + k];
    for (let k = 0; k < 2; k++) out.U[i * 2 + k] = U[I[i] * 2 + k];
  }
  return out;
}

/** Lettered faces for the blank plates of the source, which are blocks of 520 x 110 mm. The picture has the front plate in its left half and the rear one in its right half. */
function plates(blocks) {
  return blocks.flatMap(({ P, M }) => [-1, 1].flatMap(side => {
    const low = new Vector3(Infinity, Infinity, Infinity), high = low.clone().negate(), p = new Vector3();
    for (let i = 0; i < P.length; i += 3) if (Math.sign(P[i + 2]) === side) { p.fromArray(P, i); low.min(p); high.max(p); }
    if (low.x > high.x) return [];
    const z = (side < 0 ? low.z : high.z) + side * .0008, corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
    return [{
      part: 'body', name: 'plate', M, I: new Uint32Array([0, 1, 2, 0, 2, 3]),
      P: new Float32Array(corners.flatMap(([u, v]) => [side > 0 ? low.x + u * (high.x - low.x) : high.x - u * (high.x - low.x), low.y + v * (high.y - low.y), z])),
      N: new Float32Array(corners.flatMap(() => [0, 0, side])),
      U: new Float32Array(corners.flatMap(([u, v]) => [(u * .9985 + .0007 + (side > 0 ? 1 : 0)) / 2, v])),
    }];
  }));
}

/** Split triangles by finish and joint, applying the source-to-joint transform only to referenced vertices. */
function split({ P, N, U, I }, classify, transform) {
  const batches = new Map(), p = new Vector3();
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], [part, name] = classify(a, U[2 * a], U[2 * a + 1], P[3 * a]);
    const key = `${part}/${name}`;
    if (!batches.has(key)) {
      const { M, T } = transform(part);
      batches.set(key, { part, name, M, T, flip: T.determinant() < 0, index: new Map(), P: [], N: [], I: [] });
    }
    const q = batches.get(key);
    for (let k = 0; k < 3; k++) {
      const i = I[t + (q.flip ? 2 - k : k)];
      if (!q.index.has(i)) {
        q.index.set(i, q.index.size);
        p.fromArray(P, i * 3).applyMatrix4(q.T).toArray(q.P, q.P.length);
        p.fromArray(N, i * 3).transformDirection(q.T).toArray(q.N, q.N.length);
      }
      q.I.push(q.index.get(i));
    }
  }
  return Array.from(batches.values(), ({ part, name, M, P, N, I }) => ({ part, name, M, P: new Float32Array(P), N: new Float32Array(N), I: new Uint32Array(I) }));
}

async function convert(id) {
  if (!CARS.includes(id)) throw new Error(`Unknown sport car: ${id}`);
  const fiche = (await source(id, 'ficha.toml')).toString();
  if (!/^autor = "Cdevida \(Vehículos 3D de España\)"/m.test(fiche) || !/^licencia = "CC-BY-4\.0"/m.test(fiche)) throw new Error(`${id}: unexpected author or licence`);
  const field = name => JSON.parse(fiche.match(new RegExp(`^${name} = (.+)`, 'm'))[1]);
  const paint = field('colores')[0].slice(1), [x, y, z] = field('volante'), [, dy, dz] = field('subida_volante');
  const [glb, metadata, atlas] = await Promise.all(['coche.glb', 'coche.json', 'atlas.ktx2'].map(name => source(id, name)));
  const { wheels, radius } = JSON.parse(metadata), lift = radius - wheels[0][1], colour = palette(atlas);
  const doc = await io.readBinary(glb), meshes = new Map(doc.getRoot().listMeshes().map(m => [m.getName(), m.listPrimitives()[0]]));
  const body = new Matrix4(), floor = new Matrix4().makeTranslation(0, lift, 0);
  const helm = new Matrix4().makeRotationX(Math.atan2(dz, dy)).setPosition(x, y + lift, z);
  const home = new Map([['body', { at: body }]]), cabin = { list: [], home: new Map([['body', { at: body }], ['helm', { at: helm }]]) };
  const mount = part => {
    const M = part === 'helm' ? helm : body;
    return { M, T: M.clone().invert().multiply(floor) };
  };
  const hubs = wheels.map(([x, y, z]) => {
    const corner = (z < 0 ? 'f' : 'r') + (x < 0 ? 'l' : 'r'), spin = `spin_${corner}`;
    const M = new Matrix4().makeTranslation(x, y + lift, z);
    home.set(`hub_${corner}`, { at: M }); home.set(spin, { at: M });
    return { spin, M, T: new Matrix4().makeScale(Math.sign(x), 1, 1) };
  });
  function shell(suffix) {
    const list = [], rest = meshes.get('resto' + suffix), glass = meshes.get('vidrio' + suffix);
    const part = suffix ? () => 'body' : cockpit(rest.getAttribute('POSITION').getArray(), rest.getIndices().getArray(), mount('helm').T, field('radio_volante'));
    for (const q of split(arrays(rest), (i, u, v, x) => [part(i), finish(colour(u, v), paint, x)], mount)) {
      if (q.name === 'undertray') {
        q.name = 'liner';
        if (!suffix) cabin.list.push({ ...q, name: 'carpet', part: 'body', N: q.N.map(v => -v), I: q.I.slice().reverse() });
      }
      if (q.part === 'body') list.push(q);
      else cabin.list.push({ ...q, part: q.part === 'helm' ? 'helm' : 'body' });
    }
    const alpha = glass.getAttribute('COLOR_0').getArray(), points = glass.getAttribute('POSITION').getArray();
    list.push(...split(panels(arrays(meshes.get('pintura' + suffix))), () => ['body', 'paint'], mount).map(q => ({ ...q, inset: .035 })));
    list.push(...split(arrays(glass), i => ['body', alpha[4 * i + 3] < .16 || points[3 * i + 2] < -1.5 ? 'lamp_cover' : alpha[4 * i + 3] > .3 ? 'glass_tinted' : 'glass_clear'], mount));
    list.push(...split(arrays(meshes.get('faros')), () => ['body', 'light_head'], mount));
    list.push(...split(arrays(meshes.get('pilotos')), () => ['body', 'light_brake'], mount));
    list.push(...plates(list.filter(q => q.name === 'plate')));
    for (const hub of hubs) list.push(...split(arrays(meshes.get('rueda' + suffix)), (i, u, v) => [hub.spin, wheelFinish(colour(u, v))], () => hub));
    return { list, home };
  }
  const near = shell(''), mid = shell('-media');
  if (!cabin.list.some(q => q.part === 'helm')) throw new Error(`${id}: steering wheel not found`);
  await pack(path.join('public/data/m/sport', id), near, mid, cabin);
}

await MeshoptSimplifier.ready;
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : CARS) await convert(id);
