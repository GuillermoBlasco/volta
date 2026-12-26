// Real heads on our people: `await crown(ana, 'female-05')` takes head, eyes and hair off a person of src/people/face.js and seats a head of the Microsoft Rocketbox library (MIT) on the same bones. Body, clothes, hands, glasses, poses and every word of Face.set() stay as they are.
// Files come from tools/people/rocketbox (dump.py, pack.py), see docs/FACES.md.
import * as THREE from 'three';
import { eyeLook, skinLook, tex, withLight, USED, LIT } from './face.js';
import { hair } from './head/hair.js';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** What an old word of the face is in the library's movements: [[movement, how much], ...]. The library's full smile lifts the corner of the mouth by 4 mm, a real one by 10: hence more than 1. */
const WORDS = {
  jaw: [['JawOpen', .62]], wide: [['MouthStretchLeft', .45], ['MouthStretchRight', .45], ['MouthDimpleLeft', .2], ['MouthDimpleRight', .2]], round: [['MouthPucker', .55], ['MouthFunnel', .45]], press: [['MouthPressLeft', .40], ['MouthPressRight', .40], ['MouthRollLower', .22], ['MouthRollUpper', .16]],
  smileL: [['MouthSmileLeft', 2.1], ['MouthDimpleLeft', .55], ['CheekSquintLeft', .6]], smileR: [['MouthSmileRight', 2.1], ['MouthDimpleRight', .55], ['CheekSquintRight', .6]], sad: [['BrowInnerUp', 1.0], ['MouthFrownLeft', .16], ['MouthFrownRight', .16], ['MouthShrugLower', .30]], grin: [['MouthUpperUpLeft', .25], ['MouthUpperUpRight', .25]],
  browL: [['BrowOuterUpLeft', 1.35], ['BrowInnerUp', .10]], browR: [['BrowOuterUpRight', 1.35], ['BrowInnerUp', .10]], frown: [['BrowDownLeft', .7], ['BrowDownRight', .7]], blinkL: [['EyeBlinkLeft', 1]], blinkR: [['EyeBlinkRight', 1]], open: [['EyeWideLeft', .45], ['EyeWideRight', .45]], squint: [['EyeSquintLeft', .6], ['EyeSquintRight', .6]],
};
const LIDS = { EyeBlinkLeft: 1, EyeBlinkRight: 1 };

const picture = async (url, srgb) => tex(await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), 0, srgb);
const kept = new Map();
async function read(id) {
  const at = `./data/people/heads/${id}`, [raw, colour, relief, hair] = await Promise.all([fetch(at + '.bin').then(r => { if (!r.ok) throw new Error('head ' + id); return r.arrayBuffer(); }), picture(at + '-colour.webp', true), picture(at + '-relief.webp'), picture(at + '-hair.webp', true)]);
  const long = new DataView(raw).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long))), get = (name, T) => { const [o, n] = meta.table[name]; return new T(raw, 4 + long + o, n); }; return { meta, get, colour, relief, hair };
}
const load = id => { if (!kept.has(id)) kept.set(id, read(id).catch(e => { kept.delete(id); throw e; })); return kept.get(id); };

/** One part as geometry in the space of the body at rest. seat: { size, eyes: middle of the body's eyes, lean: how the neck's foot shifts } */
function shape(H, name, seat) {
  const q = H.meta.parts[name], n = q.n, P = H.get(name + '.p', Uint16Array), N = H.get(name + '.nm', Int8Array), U = H.get(name + '.uv', Uint16Array), W = H.get(name + '.w', Uint8Array), p = new Float32Array(n * 3), nm = new Float32Array(n * 3), bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const y0 = q.lo[1] + P[i * 3 + 1] / 65535 * q.span, down = smooth(-.10, -.19, y0); for (let k = 0; k < 3; k++) { p[i * 3 + k] = (q.lo[k] + P[i * 3 + k] / 65535 * q.span) * seat.size * (k === 0 ? 1 - seat.slim * down : 1) + seat.eyes[k] + seat.lean[k] * down; nm[i * 3 + k] = N[i * 3 + k] / 127; } bi.set([5, 4, 3, 0], i * 4); bw[i * 4 + 1] = W[i * 3 + 1]; bw[i * 4 + 2] = W[i * 3 + 2]; bw[i * 4] = 255 - bw[i * 4 + 1] - bw[i * 4 + 2]; }
  const g = new THREE.BufferGeometry(), f = (a, k, norm) => new THREE.BufferAttribute(a, k, norm); g.setAttribute('position', f(p, 3)); g.setAttribute('normal', f(nm, 3)); g.setAttribute('uv', f(U, 2, true)); g.setAttribute('thin', f(new Float32Array(n), 1)); g.setAttribute('skinIndex', f(bi, 4)); g.setAttribute('skinWeight', f(bw, 4, true)); g.setIndex(f(H.get(name + '.i', Uint16Array), 1)); g.morphTargetsRelative = true; g.morphAttributes.position = []; g.morphAttributes.normal = [];
  H.meta.keys.forEach((key, m) => { const [count, size] = q.moves[m], on = H.get(`${name}.${key}.i`, Uint16Array), d = H.get(`${name}.${key}.d`, Int16Array), dn = H.get(`${name}.${key}.n`, Int8Array), a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) { a[on[i] * 3 + k] = d[i * 3 + k] / 32767 * size * seat.size; b[on[i] * 3 + k] = dn[i * 3 + k] / 63; } g.morphAttributes.position.push(f(a, 3)); g.morphAttributes.normal.push(f(b, 3)); });
  return g;
}
/** An eyeball with a bulging cornea, in the same measures as those of face.js. */
function ball(c, r, k) {
  const L = [], P = [], N = [], I = [], A = 34, B = 48, bulge = .0007, rad = a => { const q = Math.min(1, a / .44); return r + bulge * (1 - q * q) ** 1.5; }; for (let i = 0; i <= A; i++) { const a = i / A * 1.75; for (let h = 0; h < B; h++) { const b = h / B * Math.PI * 2, R = rad(a), dR = (rad(a + .002) - rad(Math.max(0, a - .002))) / .004, s = Math.sin(a), o = Math.cos(a), q = [Math.cos(b) * s * R, Math.sin(b) * s * R, -o * R]; let nr = R * s - dR * o, nz = -(R * o + dR * s); const l = Math.hypot(nr, nz) || 1; nr /= l; nz /= l; L.push(...q); P.push(q[0] + c[0], q[1] + c[1], q[2] + c[2]); N.push(Math.cos(b) * nr, Math.sin(b) * nr, nz); if (i < A) { const a0 = i * B + h, a1 = i * B + (h + 1) % B; I.push(a0, a1, a0 + B, a1, a1 + B, a0 + B); } } }
  const g = new THREE.BufferGeometry(), n = P.length / 3, bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { bi[i * 4] = 28 + k; bw[i * 4] = 255; } for (const [name, a, s] of [['position', P, 3], ['local', L, 3], ['normal', N, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4, true)); g.setIndex(I); return g;
}
/** How far the skin lies from the middle of the skull, in every direction. */
class Skull {
  constructor(g, c) {
    const A = this.A = 128, B = this.B = 64, R = this.R = new Float32Array(A * B), P = g.attributes.position.array, I = g.index.array; this.c = c;
    for (let t = 0; t < I.length; t += 3) for (let u = 0; u <= 4; u++) for (let v = 0; u + v <= 4; v++) { const w = 4 - u - v, q = [0, 1, 2].map(k => (P[I[t] * 3 + k] * u + P[I[t + 1] * 3 + k] * v + P[I[t + 2] * 3 + k] * w) / 4 - c[k]), r = Math.hypot(...q), i = this.cell(q, r); if (r > R[i]) R[i] = r; }
    for (let n = 0; n < 30; n++) { const old = R.slice(); for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const i = b * A + a; if (n < 26 && old[i]) continue; let s = 0, m = 0; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = old[Math.min(B - 1, Math.max(0, b + y)) * A + (a + x + A) % A]; if (v) { s += v; m++; } } if (m) R[i] = s / m; } }
  }
  cell(q, r) { return Math.min(this.B - 1, Math.floor(Math.acos(cl(q[1] / r, -1, 1)) / Math.PI * this.B)) * this.A + Math.min(this.A - 1, Math.floor((Math.atan2(q[0], -q[2]) / Math.PI / 2 + .5) * this.A)); }
  at(q, r) { const y = Math.acos(cl(q[1] / r, -1, 1)) / Math.PI * this.B - .5, x = (Math.atan2(q[0], -q[2]) / Math.PI / 2 + .5) * this.A - .5, a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, R = (i, j) => this.R[cl(j, 0, this.B - 1) * this.A + (i + this.A) % this.A]; return (R(a, b) * (1 - f) + R(a + 1, b) * f) * (1 - g) + (R(a, b + 1) * (1 - f) + R(a + 1, b + 1) * f) * g; }
}
/** Hair grown for one skull carried to another: every point keeps its height over the skin; what hangs below the ears only moves sideways. */
function regrow(hair, from, to, c, { lift = 0, close = .0012 } = {}) {
  const g = hair.clone(), P = g.attributes.position.array, a = new Skull(from, c), b = new Skull(to, c), low = -.34;
  for (let i = 0; i < P.length; i += 3) { const q = [P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]], flat = Math.hypot(q[0], q[2]) || 1e-6, r = Math.hypot(flat, q[1]), hang = q[1] / r < low, s = hang ? [q[0], low * flat / Math.sqrt(1 - low * low), q[2]] : q, rs = Math.hypot(...s), R = b.at(s, rs), d = R - a.at(s, rs) + lift; if (hang) { const k = 1 + d / rs; P[i] = c[0] + q[0] * k; P[i + 2] = c[2] + q[2] * k; } else { const k = Math.max(r + d, R + close) / r; for (let j = 0; j < 3; j++) P[i + j] = c[j] + q[j] * k; } }
  g.attributes.position.needsUpdate = true; return g;
}
/** Hair on cards: what is empty shines nowhere; the light runs along the hairs, which lie down the picture's columns of the card. */
function cardLook(map, { tint = 0xffffff, gloss = 1, cut = .42 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, color: tint, roughness: .55, side: THREE.DoubleSide, alphaTest: cut }); m.name = 'rocketHair'; m.shadowSide = THREE.DoubleSide; m.uniforms = { uGloss: { value: gloss } }; m.customProgramCacheKey = () => 'rocketHair1';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, m.uniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGloss; vec3 gT = vec3(0.), gGloss = vec3(0.);').replace('#include <alphatest_fragment>', 'diffuseColor.a = (diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), .0001) + .5; if (diffuseColor.a < .5) discard; diffuseColor.a = 1.;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); gT = normalize(px * uy.x - py * ux.x + vec3(1e-6)); float grain = texture2D(map, vMapUv + vec2(.0008, 0.)).g - texture2D(map, vMapUv - vec2(.0008, 0.)).g; normal = normalize(normal + cross(normal, gT) * grain * 5.); }')
      .replace('#include <lights_physical_pars_fragment>', withLight(USED + `${LIT} { float wl = dot(geometryNormal, directLight.direction), wr = clamp((wl + .45) / 1.45, 0., 1.); vec3 hv = normalize(directLight.direction + geometryViewDir); float a = dot(gT, hv), b = dot(normalize(gT + .16 * geometryNormal), hv); reflectedLight.directDiffuse += directLight.color * (wr - dotNL) * vec3(.9, .8, .66) * BRDF_Lambert(material.diffuseColor); gGloss += directLight.color * wr * uGloss * (.012 * pow(max(0., 1. - a * a), 60.) * vec3(1., .96, .9) + .30 * pow(max(0., 1. - b * b), 14.) * material.diffuseColor); }`))
      .replace('#include <opaque_fragment>', 'outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + gGloss;\n#include <opaque_fragment>'); }; return m;
}

/** The body's own neck goes, its hands stay: skin of the clothes' mesh above the collar bones. */
function neckless(cloth, from) {
  const g = cloth.geometry.clone(), I = g.index.array, P = g.attributes.position, slot = g.attributes.slot, keep = []; for (let t = 0; t < I.length; t += 3) { const own = [I[t], I[t + 1], I[t + 2]]; if (!own.every(i => slot.getX(i) === 1 && P.getY(i) > from && Math.abs(P.getX(i)) < .16)) keep.push(...own); }
  g.setIndex(keep); cloth.geometry = g;
}
/** Locks grown for a head of the library (src/people/head/hair.js), carried by the head bone; brows and lashes stay those of the face. id: their file. from: the middle of the eyes in that file. */
async function locksOf({ id, from }, sk, eyes, size) {
  const w = hair(id); await w.ready; for (const m of [...w.root.children]) if (m.name === 'face' || m.name === 'bed') m.removeFromParent(); const g = new THREE.Group(), seat = new THREE.Matrix4().makeTranslation(...eyes).scale(new THREE.Vector3(size, size, size)).multiply(new THREE.Matrix4().makeTranslation(...from.map(v => -v)));
  g.name = 'face-locks'; g.matrixAutoUpdate = false; g.add(w.root); const move = g.updateMatrixWorld.bind(g); g.updateMatrixWorld = force => { g.matrix.fromArray(sk.boneMatrices, 5 * 16).multiply(seat); g.matrixWorldNeedsUpdate = true; move(force); }; return g;
}
/** face: a loaded person of face.js. id: a head in public/data/people/heads. o: { size, iris (colour), ring (iris to eyeball), tone: [r, g, b] times the skin, strands: { lift, root, tip } the hair of the body's own file on the new skull, or false: the library's cards, hair: { tint, gloss } of these, or locks: { id, from } instead of both; lean, slim, glasses: metres they move forward, arms: how wide their arms stand behind the hinges (1) }. */
export async function crown(face, id, o = {}) {
  await face.ready; const H = await load(id), old = face.d.b.eyes, eyes = [0, 1, 2].map(k => (old[0][k] + old[1][k]) / 2), size = o.size ?? 1, J = face.d.b.J, foot = H.meta.neck.map((v, k) => v * size + eyes[k]), seat = { size, eyes, slim: o.slim ?? 0, lean: o.lean ?? [0, 0, J[4][2] - foot[2]] }, sk = face.skeleton;
  const before = [...face.children], bare = before.find(m => m.name === 'face-skin').geometry, locks = before.find(m => m.name === 'face-hair'), keep = o.strands === false ? null : locks; for (const m of before) if (m !== keep && ['face-skin', 'face-mouth', 'face-eye', 'face-hair'].includes(m.name)) m.removeFromParent(); for (const k of ['skin', 'mouth', 'eye']) face.mats[k] = [];
  const weights = H.meta.keys.map(() => 0), add = (name, g, mat, kind) => { const m = new THREE.SkinnedMesh(g, mat); m.name = 'face-' + name; m.bindMode = THREE.DetachedBindMode; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = kind !== 'eye' && name !== 'lash'; m.receiveShadow = kind !== 'eye'; if (g.morphAttributes.position) m.morphTargetInfluences = weights; (face.mats[kind] ||= []).push(mat); face.add(m); return m; };
  const skin = skinLook(H.colour, H.relief); skin.uniforms.uOwnMouth.value = 1; skin.side = THREE.FrontSide; if (o.tone) skin.color.setRGB(...o.tone); const own = shape(H, 'skin', seat); add('skin', own, skin, 'skin'); if (keep) { keep.geometry = regrow(keep.geometry, bare, own, [0, eyes[1] + .030, eyes[2] + .085], o.strands); const u = keep.material.uniforms; if (o.strands?.root) u.uRoot.value.set(o.strands.root); if (o.strands?.tip) u.uTip.value.set(o.strands.tip); }
  const centres = H.meta.eyes.map(c => c.map((v, k) => v * size + eyes[k])), r = H.meta.ball[0] * size * .985; centres.forEach((c, k) => { const m = eyeLook(o.iris ?? 0x4a5a48); m.uniforms.uR.value = r; m.uniforms.uRing.value = o.ring ?? .40; m.uniforms.uWhite.value = .78; add('eye', ball(c, r, k), m, 'eye'); });
  if (o.locks) face.add(await locksOf(o.locks, sk, eyes, size)); else if (!keep) add('cards', shape(H, 'hair', seat), cardLook(H.hair, o.hair), 'cards'); if (H.meta.parts.lash) add('lash', shape(H, 'lash', seat), cardLook(H.hair, { tint: 0x2c211b, gloss: 0, cut: .55 }), 'cards');
  neckless(before.find(m => m.name === 'face-cloth'), J[4][1] - .10);
  if (o.glasses) for (const m of face.children) if (m.name === 'face-frame' || m.name === 'face-lens') { const g = m.geometry = m.geometry.clone().translate(...o.glasses), P = g.attributes.position; let front = 1; for (let i = 0; i < P.count; i++) front = Math.min(front, P.getZ(i)); if (o.arms) for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) * (1 + (o.arms - 1) * smooth(front + .012, front + .05, P.getZ(i)))); }
  face.d = { ...face.d, b: { ...face.d.b, eyes: centres } }; const moves = face.d.j.moves, at = Object.fromEntries(H.meta.keys.map((k, i) => [k, i])), apply = face.apply.bind(face);
  face.apply = () => { apply(); weights.fill(0); moves.forEach((word, i) => { const v = face.weights[i]; if (v) for (const [key, k] of WORDS[word] || []) weights[at[key]] += v * k; }); for (const [key, v] of Object.entries(face.more || {})) if (key in at) weights[at[key]] += v; for (const k in at) weights[at[k]] = cl(weights[at[k]], 0, LIDS[k] ?? 2.3); }; face.apply(); return face;
}
