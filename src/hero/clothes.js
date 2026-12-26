// What she wears, put together from its pieces: one top with the hands and the rucksack, one bottom, one pair of shoes (public/data/wear, tools/hero-bake.mjs). Each piece has its own shapes and pictures; here they become one shape and one picture, so that a rider costs as much to draw as before.
import * as THREE from 'three';
import { drop } from '../lean.js';

/** Where each piece lies on the common picture, in parts of its width and height: x, y, w, h. The top is twice as fine as the others. */
const PLACE = { top: [0, 0, 2 / 3, 1], bottom: [2 / 3, 0, 1 / 3, .5], shoes: [2 / 3, .5, 1 / 3, .5] };
/** What the raincoat hides of trousers and skirt, in metres above the ground, is left out: in a deep bend it would come through. */
const COVERED = .73;
export const raw = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
export const buf = s => { const a = raw(s); return a.byteOffset || a.byteLength !== a.buffer.byteLength ? a.slice().buffer : a.buffer; };
export const image = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const pause = () => new Promise(r => setTimeout(r));

/** The files of an outfit: { top, bottom, shoes } by name, cut '' or '-m'. The striped jumper is the plain one in another picture. */
export const files = ({ top, bottom, shoes }, cut) => ({ top: [(top === 'stripes' ? 'jumper' : top) + cut, top + cut], bottom: [bottom + cut, bottom + cut], shoes: [shoes, shoes] });

/** One shape of the pieces, 'play', 'far' or 'film'. */
export async function shape(outfit, cut, level) {
  const F = files(outfit, cut), L = await Promise.all(Object.keys(PLACE).map(async k => { const [f] = F[k]; return [PLACE[k], level === 'film' ? await json(`./data/wear/${f}-film.json`) : (await json(`./data/wear/${f}.json`))[level]]; }));
  const n = L.reduce((s, [, f]) => s + f.v, 0), P = new Float32Array(n * 3), N = new Int8Array(n * 3), U = new Uint16Array(n * 2), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4), K = new Float32Array(n), I = []; let at = 0;
  for (const [[x, y, w, h], f] of L) {
    const p = new Uint16Array(buf(f.pos)), u = new Uint16Array(buf(f.uv)), ix = f.v > 65535 ? new Uint32Array(buf(f.ix)) : new Uint16Array(buf(f.ix)); for (let i = 0; i < p.length; i++) P[at * 3 + i] = f.min[i % 3] + p[i] / 65535 * (f.max[i % 3] - f.min[i % 3]);
    for (let i = 0; i < f.v; i++) { U[(at + i) * 2] = u[i * 2] * w + x * 65535; U[(at + i) * 2 + 1] = u[i * 2 + 1] * h + y * 65535; }
    const nrm = raw(f.nrm); N.set(new Int8Array(nrm.buffer, nrm.byteOffset, nrm.length), at * 3); SI.set(raw(f.si), at * 4); SW.set(raw(f.sw), at * 4); K.set(raw(f.kind), at); for (let i = 0; i < ix.length; i += 3) { const t = [ix[i] + at, ix[i + 1] + at, ix[i + 2] + at]; if (!(x && !y && outfit.top === 'raincoat' && t.every(j => P[j * 3 + 1] > COVERED))) I.push(...t); } at += f.v;
  }
  const g = new THREE.BufferGeometry(); for (const [name, a, size, norm] of [['position', P, 3], ['normal', N, 3, true], ['uv', U, 2, true], ['skinIndex', SI, 4], ['skinWeight', SW, 4, true], ['kind', K, 1]]) g.setAttribute(name, new THREE.BufferAttribute(a, size, !!norm)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); return g;
}

/** Four grey sheets in one picture (relief x and y, shade, roughness) as one RGBA texture. */
export async function relief(url) { const im = await image(url), S = im.width / 2, out = new Uint8Array(S * S * 4); await spread(im, out, S, 0, 0); return numbers(out, S, S); }
/** Writes the four sheets of one picture into the four channels of `out`, a picture `wide` dots wide, from x, y on. A pause between two sheets, for each takes some milliseconds. */
async function spread(im, out, wide, x, y) { const S = im.width / 2, c = new OffscreenCanvas(S * 2, S * 2), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close(); for (let e = 0; e < 4; e++) { const d = g.getImageData((e & 1) * S, (e >> 1) * S, S, S).data; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) out[((y + j) * wide + x + i) * 4 + e] = d[(j * S + i) * 4]; if (e < 3) await pause(); } }
const numbers = (a, w, h) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return drop(t); };

/** The common pictures of the pieces: { map, normalMap }. film: the finer ones. */
export async function pictures(outfit, cut, film) {
  const F = files(outfit, cut), end = film ? '-film' : '', keys = Object.keys(PLACE), got = await Promise.all(keys.flatMap(k => [image(`./data/wear/${F[k][1]}${end}.webp`), image(`./data/wear/${F[k][0]}${end}-n.webp`)])), H = got[0].height, W = H * 1.5, c = new OffscreenCanvas(W, H), g = c.getContext('2d'), out = new Uint8Array(W * H * 4);
  for (const [i, k] of keys.entries()) { const [x, y, w, h] = PLACE[k]; g.drawImage(got[i * 2], x * W, y * H, w * W, h * H); got[i * 2].close(); await spread(got[i * 2 + 1], out, W, Math.round(x * W), Math.round(y * H)); }
  const map = new THREE.CanvasTexture(c); map.flipY = false; map.anisotropy = 8; map.colorSpace = THREE.SRGBColorSpace; return { map, normalMap: numbers(out, W, H) };
}
