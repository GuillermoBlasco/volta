// A trucker cap for the heads of mesh.js: h.skull.add(cap()). Metres from the middle of the eyes, -z to the front. It only fits a head whose crown was tucked under it: `tucked` in tools/people/scan/portraits.mjs knows the same measures.
import * as THREE from 'three';
const C = { y: .042, z: .082, wide: .083, high: .073, deep: .112 }, FRONT = 1.15, BRIM = 1.51, ROUND = 2.6, PEAK = 1.85;
const band = z => .052 - .29 * (z + .030);
/** A place on the crown: t round it from the forehead (0) to the nape, up: 0 at the band, 1 at the button. */
function crown(t, up, out = 0) {
  const z0 = C.z - C.deep * Math.cos(t), low = band(z0), y = low + (C.y + C.high - low) * Math.sin(up * Math.PI / 2), k = Math.max(0, (y - C.y) / C.high), [side, r] = [PEAK, ROUND].map(n => (1 - Math.min(1, k) ** n) ** (1 / n) + out / C.wide);
  return [Math.sin(t) * C.wide * side, y + out * k, C.z - Math.cos(t) * C.deep * r];
}
/** u from the crown to the edge of the brim, t across it. */
function brim(t, u, down = 0) {
  const [x, , z] = crown(t, 0, .001), far = Math.sqrt(Math.max(0, 1 - (t / BRIM) ** 2)), X = x * (1 + .055 * u * Math.min(1, far * 2));
  return [X, band(z) + .002 + u * (.005 * far + .008 * Math.min(1, far * 2) * (X / .083) ** 2) - down, z - .066 * u * far];
}
function sheet(at, n, m) {
  const P = [], uv = [], I = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { P.push(...at(i / n, j / m)); uv.push(i / n, j / m); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function picture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Snow on a mountain over the water, under a blue sky with a moon: the patch on the front. */
const mountain = () => picture(384, 224, g => {
  g.beginPath(); g.roundRect(0, 0, 384, 260, 44); g.clip();
  const range = (colour, base, high, seed, rough) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, 224); for (let x = 0; x <= 384; x += 4) g.lineTo(x, base - high * Math.exp(-(((x - 235) / 160) ** 2)) - rough * (5 * Math.sin(x * .07 + seed) + 4 * Math.sin(x * .19 + seed * 2) + 3 * Math.sin(x * .53 + seed))); g.lineTo(384, 224); g.fill(); };
  g.fillStyle = '#2f73ad'; g.fillRect(0, 0, 384, 224); g.strokeStyle = '#e6e1da'; g.lineWidth = 3; g.beginPath(); g.arc(62, 86, 9, 1.2, 4.6); g.stroke();
  range('#e9e5de', 165, 112, 1, 1.4); range('#b9c6cf', 166, 86, 3, 1.6); range('#24405f', 168, 62, 2.4, .9); range('#8fbdd6', 172, 34, 4, .5); range('#cfe3ec', 184, 28, 5.5, .6); range('#7fb0cd', 194, 24, .6, .5); range('#c6dde8', 208, 18, 2, .6);
  g.strokeStyle = '#cfcbc3'; g.lineWidth = 18; g.beginPath(); g.roundRect(3, 3, 378, 260, 42); g.stroke();
});
const mesh = () => { const t = picture(32, 32, g => { g.fillStyle = '#6a6660'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#35332f'; for (const [x, y] of [[8, 8], [24, 24]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 24); return t; };
export function cap() {
  const g = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: 0x81796f, emissive: 0x3d3630, roughness: .95, side: THREE.DoubleSide }), net = new THREE.MeshStandardMaterial({ map: mesh(), roughness: 1, side: THREE.DoubleSide }), patch = new THREE.MeshStandardMaterial({ map: mountain(), alphaTest: .5, roughness: .85, side: THREE.DoubleSide });
  const put = (geometry, material) => { const q = new THREE.Mesh(geometry, material); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); };
  g.name = 'cap'; put(sheet((i, j) => crown((i * 2 - 1) * FRONT, j), 40, 18), cloth); put(sheet((i, j) => crown(FRONT + i * 2 * (Math.PI - FRONT), j), 56, 18), net);
  put(sheet((i, j) => crown(i * 2 * Math.PI, j * .1, .0012), 80, 2), cloth);
  put(sheet((i, j) => crown(i * 2 * Math.PI, 0, -.014 * j), 80, 1), cloth);
  put(sheet((i, j) => brim((i * 2 - 1) * BRIM * .999, Math.min(1, 2 - 2 * Math.abs(j * 1.02 - .51) / .51), j > .5 ? .0028 : 0), 48, 20), cloth);
  put(sheet((i, j) => { const up = .13 + .40 * j, [, y] = crown(0, up), r = (1 - Math.max(0, (y - C.y) / C.high) ** PEAK) ** (1 / PEAK); return crown(Math.asin((1 - 2 * i) * .037 / (C.wide * r)), up, .0012); }, 24, 10), patch);
  return g;
}
