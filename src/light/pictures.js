// The photographs of the sky (public/data/sky-*.webp). They are unpacked beside the game and go to the graphics card a strip a frame: 16 MB at once stopped the picture for .04 to .15 s.
import * as THREE from 'three';
const ROWS = 128, files = new Map(), frame = () => new Promise(ok => document.hidden ? setTimeout(ok, 30) : requestAnimationFrame(() => ok()));
function file(id) {
  if (!files.has(id)) files.set(id, fetch(`./data/sky-${id}.webp`).then(r => { if (!r.ok) throw new Error('sky ' + r.status); return r.blob(); }).catch(e => { files.delete(id); throw e; }));
  return files.get(id);
}
/** Fetches these skies and keeps them packed (all five are half a megabyte), so that no change of light has to wait for the network. */
export const fetchSkies = ids => Promise.allSettled(ids.map(file));

async function unpack(blob) {
  try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  catch { const im = new Image(), at = URL.createObjectURL(blob); im.src = at; await im.decode(); URL.revokeObjectURL(at); return im; }
}
/** The mean light of a picture, bright places near the zenith counting for more, as they do for a street. Nothing if it cannot be read. */
export function meanOf(image) {
  try { const c = new OffscreenCanvas(32, 16), g = c.getContext('2d', { willReadFrequently: true }); /* kept off the graphics card: to read back from there stopped the picture for up to .08 s */ g.drawImage(image, 0, 0, 32, 16); const d = g.getImageData(0, 0, 32, 16).data, s = [0, 0, 0]; let w = 0; for (let i = 0; i < 512; i++) { const e = (1 - ((i >> 5) + .5) / 16) * 1.5708, k = Math.sin(e) * Math.cos(e); w += k; for (let q = 0; q < 3; q++) s[q] += (d[i * 4 + q] / 255) ** 2 * 1.8 * k; } return s.map(q => q / w); } catch { return undefined; }
}
/** One sky as a texture. It covers the upper half, sun in the middle, with a small overlap at both ends. gently(): asked before every strip whether somebody is looking; if not, the whole picture goes over at once. */
export async function picture(renderer, id, gently) {
  const im = await unpack(await file(id)), W = im.width, H = im.height, t = new THREE.DataTexture(null, W, H); t.source.dataReady = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.mean = meanOf(im);
  const c = document.createElement('canvas'), strip = new THREE.Texture(c), at = new THREE.Vector2(); strip.flipY = false; c.width = W; c.height = ROWS; const g = c.getContext('2d', { willReadFrequently: true, alpha: false }); // one canvas for all strips: nothing is thrown away on the way
  for (; at.y < H; at.y += ROWS) { if (gently()) await frame(); g.drawImage(im, 0, -at.y); renderer.copyTextureToTexture(strip, t, null, at); }
  im.close?.(); return t;
}
