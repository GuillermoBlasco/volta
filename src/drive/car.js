import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { H } from '../land.js';
import * as kit from '../kit.js';
import { plates } from '../models/_car.js';
import { RADIUS } from './body.js';
import { cabinMaterial } from './cabin.js';
import { shared, finishes } from './paint.js';
import { Surroundings } from './reflect.js';
import { writeDents } from './dents.js';

const CORNERS = ['fl', 'fr', 'rl', 'rr'], rest = () => new Promise(ok => requestAnimationFrame(ok));

/** Opens the meshopt streams in the GLB extras written by tools/cars/own/pack.mjs. Positions are in metres in the joint's frame. */
async function open(name) {
  const r = await fetch(`./data/m/own_${name}.glb`); if (!r.ok) throw new Error(`${r.url}: ${r.status}`);
  const b = await r.arrayBuffer(), head = new DataView(b), end = 20 + head.getUint32(12, true);
  if (head.getUint32(0, true) !== 0x46546c67 || head.getUint32(8, true) !== b.byteLength) throw new Error(`Not a complete GLB: ${r.url}`);
  const { extras: { v, parts, meshes, views, laid } } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, end - 20)));
  if (v !== 1) throw new Error(`Unknown car format: ${r.url}`);
  await MeshoptDecoder.ready;
  function read(i, Type) {
    const [at, size, count, stride, mode, filter] = views[i], bytes = new Uint8Array(b, end + 8 + at, size);
    if (mode === 'RAW') return bytes.slice();
    const out = new Uint8Array(count * stride); MeshoptDecoder.decodeGltfBuffer(out, count, stride, bytes, mode, filter); return new Type(out.buffer);
  }
  if (laid) laid.data = read(laid.view);
  let start = performance.now();
  for (const q of meshes) {
    const g = q.geometry = new THREE.BufferGeometry(), p = read(q.P, Uint16Array), a = new Float32Array(3 * q.n);
    for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = q.min[k] + p[i * 4 + k] * q.step;
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(read(q.I, Uint32Array), 1));
    if (q.N != null) {
      const n = new THREE.InterleavedBuffer(read(q.N, q.fine ? Int16Array : Int8Array), 4);
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('aSh', new THREE.BufferAttribute(read(q.S, Uint8Array), 4, true));
    }
    if (q.U != null) {
      const uv = read(q.U, Uint16Array);
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
    }
    g.computeBoundingSphere(); if (performance.now() - start > 3) { await rest(); start = performance.now(); }
  }
  return { parts, meshes, laid };
}

function joints(root, parts) {
  const J = root.J = {};
  for (const n of Object.keys(parts)) { J[n] = new THREE.Group(); J[n].name = n; }
  for (const [n, [parent, x, y, z, ...q]] of Object.entries(parts)) {
    const joint = J[n], mount = n === 'helm' ? new THREE.Group().add(joint) : joint;
    mount.position.set(x, y, z); mount.quaternion.fromArray(q); (J[parent] || root).add(mount);
  }
  return J;
}

function shadow(data, w, h, x, z) {
  const pixels = new Uint8Array(4 * data.length);
  for (const [i, s] of data.entries()) { pixels.fill(s, i * 4, i * 4 + 3); pixels[4 * i + 3] = 255; }
  const map = new THREE.DataTexture(pixels, w, h); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map, fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#ifdef MANY_OUT\npc_face = pc_go = vec4(1.);\n#endif'); }; mat.customProgramCacheKey = () => 'car-contact';
  const o = new THREE.Mesh(new THREE.PlaneGeometry(x, z).rotateX(-Math.PI / 2), mat); o.renderOrder = -2; o.position.y = .008; return o;
}

function contact(m, { data, nx, nz, x, z }) {
  const body = shadow(data.map((s, i) => {
    const edge = Math.min(i % nx, nx - 1 - i % nx, Math.floor(i / nx), nz - 1 - Math.floor(i / nx));
    return 255 - (255 - s) * .81 * Math.min(1, edge / 6);
  }), nx, nz, x, z); body.material.map.flipY = true; m.add(body);
  const dark = Uint8Array.from({ length: 1024 }, (_, i) => 255 - 225 * Math.exp(-4.3 * (((i % 32 - 15.5) / 16) ** 2 + ((Math.floor(i / 32) - 15.5) / 16) ** 2)));
  const shoe = shadow(dark, 32, 32, .55, .77);
  const hubs = CORNERS.map(n => m.J['hub_' + n]), corners = body.geometry.attributes.position;
  for (const hub of hubs) { const o = shoe.clone(); o.position.y -= RADIUS; hub.add(o); }
  return heave => {
    body.scale.set(1 + .3 * heave, 1, 1 + .1 * heave);
    for (let i = 0; i < hubs.length; i++) corners.setY(i, hubs[i].position.y - RADIUS);
    corners.needsUpdate = true;
  };
}

function assemble(body, mid, cabin, materials, dents) {
  const m = new THREE.Group(), J = joints(m, { ...body.parts, ...cabin.parts }), near = [], far = [], rims = [], mirrors = {};
  { const was = plates(kit), own = materials.plate = was.clone(); own.name = 'own plate'; own.userData = { noShadow: true }; own.onBeforeCompile = (s, r) => { writeDents(s, { own: true, share: .35 }); Object.assign(s.uniforms, dents.u); was.onBeforeCompile(s, r); }; own.customProgramCacheKey = () => 'own plate'; }
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); shade.shadowSide = THREE.DoubleSide;
  for (const file of [body, cabin, mid]) for (const { part, name, geometry } of file.meshes) {
    const pane = materials.panes[name];
    const cabinFinish = file !== mid && cabinMaterial(name);
    let mat = cabinFinish || pane || materials[name] || materials.solid;
    if (name === 'shade') mat = shade;
    if (name === 'solid' && part.startsWith('spin_')) mat = materials.wheel;
    const o = new THREE.Mesh(geometry, mat); o.name = name; J[part].add(o); o.receiveShadow = true;
    if (name === 'shade') { o.castShadow = true; continue; }
    if (name === 'swept') { rims.push([o, CORNERS.indexOf(part.slice(5))]); continue; }
    if (name.startsWith('mirror_glass_') && file !== mid) mirrors[name] = o;
    const group = file === mid ? far : near; group.push(o);
    if (name === 'lens_red') { const stain = new THREE.Mesh(geometry, materials.stain); J[part].add(stain); group.push(stain); stain.renderOrder = 1; }
    if (pane) o.renderOrder = name === 'lamp_cover' ? 3 : 2;
  }
  const floor = contact(m, body.laid); let middle;
  const lod = d => {
    const next = d > (middle ? 14 : 16); if (next === middle) return; middle = next;
    for (const o of near) o.visible = !middle; for (const o of far) o.visible = middle;
  };
  lod(0); return { m, mirrors, floor, lod, rims };
}

/** Called once, after the stand-in is on the road. Nothing is replaced until all three files and their shaders are ready. */
export async function equip(look, G, prepare) {
  const files = await Promise.all(['body', 'body_mid', 'cabin'].map(open)), S = shared(), materials = finishes(S), around = new Surroundings(G);
  const { m, mirrors, floor, lod, rims } = assemble(...files, materials, S.dents); materials.wear(look.colour);
  await prepare(m); await around.ready();
  const { drive } = G, J = m.J; let blink = 0;
  const step = (dt, car, brake, night) => {
    const { x, z, fx, fz, wheels, steer, v } = car, y = look.root.position.y, d = Math.hypot(G.camera.position.x - x, G.camera.position.z - z);
    lod(d); if (d > 100) return;
    for (const [o, i] of rims) {
      const f = d < 14 ? THREE.MathUtils.smoothstep(Math.abs(wheels[i].rate), 22, 68) : 0; S.spin.value[i] = f; o.visible = f > 0;
    }
    floor(car.heave);
    const turning = Math.abs(steer) > .18 && Math.abs(v) > .4;
    blink = turning ? (blink + dt) % .74 : 0;
    const signal = turning && blink < .37, lit = S.lit.value;
    if (!drive.on || drive.car) lit.fill(0);
    else lit.set([1, night, Math.min(1, night), +!!brake, +(signal && steer < 0), +(signal && steer > 0), +(v < -.25)]);
    S.dents.set(car.damage?.dents, look.root); S.run.value += dt; S.at.value.set(x, y + H(x, z), z); S.ahead.value.set(fx, fz);
    if (d < 22) around.step(dt, x, y + 1.15, z);
  };
  look.root.remove(look.model); look.root.add(m); look.model = m; look.shell = J.body; look.shaft = null; look.fit(m);
  if (look.lamp) J.body.add(look.lamp, look.lamp.target);
  look.own = { step, around, materials, mirrors, J, S };
  drive.extras.push({ step(dt) { if (drive.out) step(dt, drive.mine, 0, 0); } });
}
