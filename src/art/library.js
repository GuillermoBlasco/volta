import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { phone } from '../lean.js';
import { KITS, SURFACES, SHEETS } from './manifest.js';

const kits = new Map(), materials = new Map(), sheets = new Map();

const fetched = async path => {
  const r = await fetch(path); if (!r.ok) throw new Error(`Art is missing: ${path} (${r.status}). Run node tools/art/build.mjs and commit public/data/art.`);
  return r;
};

/** The numbers of an attribute as plain floats, whatever the file packed them in. */
function floats(attribute, size) {
  const out = new Float32Array(attribute.count * size);
  for (let i = 0; i < attribute.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = attribute.getComponent(i, k);
  return out;
}

function unpacked(mesh) {
  const { attributes: a, index } = mesh.geometry, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(floats(a.position, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(floats(a.normal, 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(a.uv ? floats(a.uv, 2) : new Float32Array(a.position.count * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(floats(a.color, 3), 3));
  g.setIndex([...index.array]); g.applyMatrix4(mesh.matrixWorld);
  const uv = g.attributes.uv.array; for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
  return { surface: mesh.material.name, geometry: g };
}

/**
 * Loads every kit of models. Wait for it before anything asks for a model.
 * `read(path)` resolves to the bytes of a file; tools without a page pass their own.
 */
export async function loadArt(read = path => fetched(path).then(r => r.arrayBuffer())) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(Object.entries(KITS).map(async ([kit, names]) => {
    const { scene } = await loader.parseAsync(await read(`./data/art/models/${kit}.glb`), ''), models = new Map(); scene.updateMatrixWorld(true);
    for (const name of names) {
      const root = scene.getObjectByName(name), parts = []; root?.traverse(o => { if (o.isMesh) parts.push(unpacked(o)); });
      if (!parts.length) throw new Error(`models/${kit}.glb has no model "${name}". Run node tools/art/build.mjs ${kit}.`);
      models.set(name, parts);
    }
    kits.set(kit, models);
  }));
}

/** The pieces of a model, one for each surface: [{ surface, geometry }]. Every call gives new copies, because lean.js empties a shape once it is on the graphics card. */
export function pieces(kit, name) {
  const parts = kits.get(kit)?.get(name); if (!parts) throw new Error(`No model "${name}" in the art kit "${kit}". Was loadArt() awaited?`);
  return parts.map(p => ({ surface: p.surface, geometry: p.geometry.clone() }));
}

/** The one shape of a model that has a single surface. Its colours stand in the corners. */
export function shape(kit, name) {
  const parts = pieces(kit, name); if (parts.length > 1) throw new Error(`"${name}" of the art kit "${kit}" has ${parts.length} surfaces; use model().`);
  return parts[0].geometry;
}

/** A texture that may be used at once and shows its picture as soon as that has arrived. */
function picture(path, width, set) {
  const t = Object.assign(new THREE.Texture(), { flipY: false, ...set });
  fetched(path).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(phone && { resizeWidth: width / 2 }) })).then(image => { t.image = image; t.needsUpdate = true; }).catch(e => console.error(e));
  return t;
}

/** The material of a surface. All models that name it share one. */
export function surface(name) {
  let m = materials.get(name); if (m) return m; const s = SURFACES[name]; if (!s) throw new Error(`No surface "${name}" in src/art/manifest.js`);
  m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: s.metalness, roughness: s.roughness, side: s.bothSides ? THREE.DoubleSide : THREE.FrontSide }); m.name = 'art-' + name;
  const map = (id, more) => { const t = picture(`./data/art/textures/${name}/${id}.webp`, s.size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, ...more }); t.repeat.setScalar(1 / s.metres); return t; };
  if (s.maps.includes('colour')) m.map = map('colour', { colorSpace: THREE.SRGBColorSpace });
  if (s.maps.includes('normal')) m.normalMap = map('normal');
  if (s.maps.includes('orm')) m.roughnessMap = m.metalnessMap = map('orm');
  materials.set(name, m); return m;
}

/** One map of a surface as a texture, for a shader of one's own: colour is sRGB, the others are numbers. */
export function scan(name, map) {
  const s = SURFACES[name]; if (!s?.maps.includes(map)) throw new Error(`The surface "${name}" has no map "${map}" in src/art/manifest.js`);
  return picture(`./data/art/textures/${name}/${map}.webp`, s.size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, ...(map === 'colour' && { colorSpace: THREE.SRGBColorSpace }) });
}

/** A model with its materials, ready to be put into the scene. It casts and takes shadows. */
export function model(kit, name) {
  const g = new THREE.Group(); g.name = name;
  for (const p of pieces(kit, name)) { const m = new THREE.Mesh(p.geometry, surface(p.surface)); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

/** A sprite sheet of src/art/manifest.js as a texture. Its first picture stands at the top left, and v runs up. */
export function sheet(name) {
  let t = sheets.get(name); if (t) return t; const s = SHEETS[name]; if (!s) throw new Error(`No sprite sheet "${name}" in src/art/manifest.js`);
  t = picture(`./data/art/sprites/${name}.webp`, s.cols * s.size, { generateMipmaps: false, minFilter: THREE.LinearFilter, colorSpace: s.colour ? THREE.SRGBColorSpace : THREE.NoColorSpace });
  sheets.set(name, t); return t;
}
