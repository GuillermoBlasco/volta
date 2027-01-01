import { CurvePath, LineCurve3, Triangle, Vector3 } from 'three';
import { BASE, body, joint } from '../../mh.mjs';
import { hash } from '../../geo.mjs';
import { person } from '../../garments.mjs';
import { face } from '../../hair.mjs';
import { at, head, NAMES, thin } from '../../fine/head.mjs';
import { smoothQuads } from '../../fine/mesh.mjs';
import { beardOn, browsOn, hairOn } from '../../fine/strands.mjs';
import { beardMask, browAt, scalp } from '../../fine/zones.mjs';
import { skinMaps } from './skin.mjs';
import { ancestry, brows, contours, haircut, neutralEyes, shapes, targets, whiskers } from './character.mjs';

const pack = array => Buffer.from(array.buffer, array.byteOffset, array.byteLength).toString('base64');
const shorts = values => pack(Int16Array.from(values, x => Math.round(x * 50000)));
const words = values => pack(Uint16Array.from(values));
const mask = values => pack(Uint8Array.from(values, x => Math.round(255 * x)));
const average = { age: 25, male: .5, ideal: 0, race: { african: 1, asian: 1, caucasian: 1 }, face: neutralEyes };
const seed = 137;

function shoulders() {
  const ids = new Map();
  const quads = BASE.groups['helper-tights'].filter(q => q.every(([i]) => BASE.v[3 * i + 1] > 3)).map(q => q.map(([i]) => {
    if (!ids.has(i)) ids.set(i, ids.size);
    return [ids.get(i), 0];
  }));
  return { src: [...ids.keys()], quads, uv: [0, 0] };
}

function eye(v, side) {
  const indices = BASE.groups[`helper-${side}-eye`].flat().map(([i]) => i);
  const axis = k => indices.map(i => v[3 * i + k]);
  const [x, y, z] = [axis(0), axis(1), axis(2)];
  const radius = (Math.max(...x) - Math.min(...x)) / 2;
  return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2, Math.max(...z) - radius, radius, Math.min(...z)];
}

/** Sample the baker's additive targets in eye-centred metres, before height and pose. The last ten values locate the two eyeballs. */
function surface(source, mouthSource, shirt, options) {
  const v = body({ ...average, ...options });
  const [, y, z] = joint(v, 'l-eye');
  for (let i = 0; i < v.length; i += 3) {
    v[i + 1] -= y;
    v[i + 2] -= z;
  }
  function smooth({ src, quads, uv }) {
    const A = new Float64Array(src.length * 3);
    src.forEach((id, i) => A.set(v.subarray(3 * id, 3 * id + 3), 3 * i));
    return smoothQuads({ A, D: 3, quads, uv });
  }
  const skin = smooth(source), cloth = smooth(shirt), mouth = smooth(mouthSource);
  const points = new Float64Array(skin.A.length + mouth.A.length + cloth.A.length + 10);
  points.set(skin.A);
  points.set(mouth.A, skin.A.length);
  points.set(cloth.A, skin.A.length + mouth.A.length);
  points.set([...eye(v, 'l'), ...eye(v, 'r')], points.length - 10);
  return { points, cloth };
}

function portraitHead(p) {
  const bust = head(p, i => BASE.v[i * 3 + 1] > 4, []);
  const vertices = new Map();
  for (let i = 0; i < bust.skin.n; i++) {
    if (bust.skin.C(i)[1] > 4) vertices.set(i, vertices.size);
  }
  bust.skin.T = bust.skin.T.filter(triangle => triangle.every(([i]) => vertices.has(i)));
  return { ...bust, vertices };
}

async function mesh({ source, skin, mouthSource, mouth, vertices }, scale) {
  function coordinates(values) {
    const visible = new Float64Array(values.length - 3 * (skin.n - vertices.size));
    let offset = 0;
    for (const i of vertices.keys()) for (let k = 0; k < 3; k++) visible[offset++] = values[3 * i + k];
    visible.set(values.subarray(3 * skin.n), offset);
    return shorts(visible);
  }
  const shirt = shoulders();
  const { points, cloth } = surface(source, mouthSource, shirt, {});
  const layers = {};
  function layer(key, options) {
    const next = surface(source, mouthSource, shirt, options).points;
    for (let i = 0; i < next.length; i++) next[i] -= points[i];
    layers[key] = coordinates(next);
  }
  for (const male of [0, 1]) for (const age of [18, 25, 90]) for (const group of Object.keys(ancestry)) {
    layer(`${male}-${age}-${group}`, { male, age, race: { [group]: 1 } });
  }
  for (const shape of shapes) layer(shape, { face: { ...neutralEyes, ['head/head-' + shape]: .64 } });
  function target(key, amount) {
    for (const sign of [-1, 1]) layer(key + sign, { face: { ...neutralEyes, [key]: sign * amount } });
  }
  for (const [, key, amount] of targets) target(key, amount);
  for (const key of Object.keys(contours({ seed, shape: 0, age: 25 }))) target(key, 1);
  const pose = {};
  for (const name of NAMES) {
    const j = NAMES.indexOf(name) * 3;
    const delta = new Float32Array((skin.n + mouth.n) * 3);
    let offset = 0;
    for (const part of [skin, mouth]) for (let i = 0; i < part.n; i++) {
      const { mv } = at(part, i);
      for (let k = 0; k < 3; k++) delta[offset++] = mv[j + k] * scale;
    }
    pose[name] = coordinates(delta);
  }
  const tongue = [];
  for (let i = 0; i < mouth.n; i++) {
    const { ear } = at(mouth, i);
    if (ear < .45) {
      points[3 * (i + skin.n) + 1] -= .0033;
      points[3 * (i + skin.n) + 2] -= .002;
    }
    if (ear > .8) {
      points[3 * (i + skin.n) + 1] -= .005;
      tongue.push(i);
    }
  }
  const { pt, uv, I } = await thin(skin, 0, () => false);
  const clothIndex = cloth.quads.flatMap(([[a], [b], [c], [d]]) => [a, b, c, a, c, d]);
  return {
    base: coordinates(points), layers, pose, skinCount: vertices.size, index: words(I), original: words(pt.map(i => vertices.get(i))),
    mouth: words(mouth.T.flatMap(tri => tri.map(([i]) => i))), mouthCount: mouth.n, tongue: words(tongue),
    uv: words(uv.map(x => Math.round(Math.max(0, Math.min(1, x)) * 65535))),
    occlusion: mask(Array.from(vertices.keys(), i => skin.ao[i])), cloth: words(clothIndex),
  };
}

/** Bind each root to the nearest triangle, not a screen location. Offsets use 20 µm units; strand widths use 10 µm units. */
function bind({ own, vertices }, strands, scale) {
  if (!strands.length) return null;
  const steps = strands[0].pts.length;
  const points = [], indices = [], weights = [], fibers = [];
  const root = new Vector3(), triangle = new Triangle(), bary = new Vector3();
  const { index, attributes } = own.geometry;
  for (const strand of strands) {
    const { pts, seed, ao, w, light } = strand;
    const hit = own.closestPointToPoint(root.fromArray(pts[0]));
    const ids = index.array.subarray(3 * hit.faceIndex, 3 * hit.faceIndex + 3);
    triangle.setFromAttributeAndIndices(attributes.position, ...ids);
    triangle.getBarycoord(hit.point, bary);
    for (const id of ids) indices.push(vertices.get(id));
    weights.push(bary.x, bary.y, bary.z);
    for (const [x, y, z] of pts) points.push((x - hit.point.x) * scale, (y - hit.point.y) * scale, (z - hit.point.z) * scale);
    fibers.push(w * 100000, seed * 255, ao * 255, light * 255);
  }
  return { steps, points: shorts(points), indices: words(indices), weights: mask(weights), fibers: words(fibers.map(Math.round)) };
}

function lidRims({ quads, uv, C, P }) {
  const socket = new Set();
  for (const quad of quads) for (const [i, j] of quad) {
    if (uv[2 * j] > .67 && uv[2 * j + 1] < .5) socket.add(i);
  }
  let rim;
  for (let ring = 0; ring < 6; ring++) {
    rim = new Set();
    for (const quad of quads) {
      if (!quad.some(([i]) => socket.has(i))) continue;
      for (const [i] of quad) if (!socket.has(i)) rim.add(i);
    }
    for (const i of rim) socket.add(i);
  }
  return [...rim].map(i => ({ c: C(i), point: new Vector3(...P(i)) }));
}

function lashes(skin) {
  const rims = lidRims(skin), strands = [];
  const noise = k => hash(seed, strands.length, k);
  for (const side of [1, -1]) for (const upper of [true, false]) {
    const outer = upper ? .435 : .425;
    const row = rims.filter(({ c: [x, y] }) => x * side > .235 && x * side < outer && (y > 7.28) === upper);
    row.sort((a, b) => side * (a.c[0] - b.c[0]));
    const path = new CurvePath();
    for (let i = 1; i < row.length; i++) path.add(new LineCurve3(row[i - 1].point, row[i].point));
    const count = upper ? 74 : 38;
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count, point = path.getPoint(t);
      const length = (upper ? .007 : .0038) * (.52 + .48 * Math.sin(2.75 * t)) * (.84 + .3 * noise(0));
      const fan = -side * (.92 * t - .27 + .16 * (noise(1) - .5));
      const curl = (upper ? 1.05 : -.48) * (.85 + .3 * noise(2));
      const pts = [point.toArray()];
      for (let j = 0; j < 5; j++) {
        const angle = (upper ? -.12 : -.65) + curl * (j + .5) / 5;
        const direction = new Vector3(fan, Math.sin(angle), -Math.cos(angle)).normalize();
        pts.push(point.addScaledVector(direction, length / 5).toArray());
      }
      strands.push({ pts, w: upper ? .000065 : .00004, seed: noise(3), ao: 1, light: 0 });
    }
  }
  return strands;
}

/** Build one shared reference mesh. Hair layers and the two skin maps are expensive, so the studio requests them on demand. */
export async function makeModel() {
  const p = person({ plain: true, body: average, seed });
  const H = portraitHead(p);
  p.eyes = H.eyes;
  p.eyeY = H.eyes[0].c[1];
  p.headZ = face(p).c[2];
  const scale = .1 / p.unit;
  const data = await mesh(H, scale);
  data.brows = brows.map((style, index) => {
    const spec = { brows: style };
    const roots = Array.from(H.vertices.keys(), i => {
      const [x, y, z] = H.skin.C(i);
      return z > 1 ? .56 * browAt(spec, Math.abs(x), y) : 0;
    });
    return { roots: mask(roots), strands: bind(H, browsOn(H.skin, spec, seed + index), scale) };
  });
  data.lashes = bind(H, lashes(H.skin), scale);
  const maps = new Map();
  return {
    data,
    groom(kind, id) {
      const cut = kind === 'hair', hair = haircut(id), beard = whiskers(id);
      const strands = cut ? hairOn(H.skin, H.skull, p, hair, seed) : beardOn(H.skin, { beard }, seed);
      const roots = Array.from(H.vertices.keys(), i => {
        const { c, ear } = at(H.skin, i);
        return cut ? scalp(hair, c, ear) * (hair.roots ?? .85) : beardMask({ beard }, c) * (beard?.bed ?? .5);
      });
      return { roots: mask(roots), strands: bind(H, strands, scale) };
    },
    async skin(age, channel) {
      if (!maps.has(age)) maps.set(age, skinMaps(H.skin, age));
      return (await maps.get(age))[channel];
    },
  };
}
