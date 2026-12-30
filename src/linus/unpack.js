import * as THREE from 'three';

const BYTES_PER_CORNER = 20;

/** The shapes of a file by tools/linus/bake.py, by their names. Throws when it cannot be fetched. Every corner carries its colour and roughness (aC), its light and metal (aL), its kind of surface and how clear it is (aK). */
export async function unpack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), { lo, size, meshes } = head, out = {};
  for (const [name, { corners: c, triangles, at }] of Object.entries(meshes)) {
    const B = new Uint8Array(b, 4 + n + at), T = B.subarray(c * BYTES_PER_CORNER), t = triangles * 3, P = new Float32Array(c * 3), N = new Int8Array(c * 4), C = new Uint8Array(c * 4), L = new Uint8Array(c * 4), K = new Uint8Array(c * 4), I = new Uint32Array(t);
    for (let i = 0; i < c; i++) {
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = lo[k] + (B[2 * k * c + i] | B[(2 * k + 1) * c + i] << 8) / 65535 * size[k]; N[i * 4 + k] = B[(8 + k) * c + i]; }
      K[i * 4] = B[6 * c + i]; K[i * 4 + 1] = B[11 * c + i]; for (let k = 0; k < 4; k++) { C[i * 4 + k] = B[(12 + k) * c + i]; L[i * 4 + k] = B[(16 + k) * c + i]; }
    }
    for (let i = 0, v = 0; i < t; i++) I[i] = v += T[i] | T[t + i] << 8 | T[2 * t + i] << 16 | T[3 * t + i] << 24;
    const g = out[name] = new THREE.BufferGeometry(), set = (key, A, items, whole) => g.setAttribute(key, new THREE.BufferAttribute(A, items, whole));
    set('position', P, 3); set('normal', N, 4, true); set('aC', C, 4, true); set('aL', L, 4, true); set('aK', K, 4, false); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
  }
  return out;
}
