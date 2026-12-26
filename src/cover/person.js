import { PEOPLE } from '../together/people.js';
import { WHO } from './who.js';

const sheets = new Map(), W0 = 1920, H0 = 1080;
/** The dots of a sheet of public/cover/who, laid out as who.js says. */
const load = url => { if (!sheets.has(url)) sheets.set(url, (async () => { const im = new Image(); im.fetchPriority = 'high'; im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); })().catch(e => { sheets.delete(url); throw e; })); return sheets.get(url); };
export const forgetPeople = () => sheets.clear();
/** Is this just who the picture shows already? */
const asPictured = m => m.person === PEOPLE[0].id && !m.coat && !m.helmet;

/** Lays the chosen person, in the chosen colours, over the picture of a way to go: exact dots, not a second picture. canvas: as large as the picture, on top of it. Resolves when it is done, also if the pigeon shows nobody at all or the net fails. */
export async function dressCover(canvas, way, m) {
  const P = WHO[way]; canvas.wanted = m; if (!P || asPictured(m)) { canvas.style.opacity = 0; return; } let S; try { S = await load(`./cover/who/${way}-${m.person}.webp`); } catch { canvas.style.opacity = 0; return; } if (canvas.wanted !== m) return;
  const [x0, y0, w, h] = P.box, n = P.size, D = S.data, wide = S.width, out = new ImageData(w, h), O = out.data, coat = P.coats[m.coat] || P.coats[0], hat = P.helmets[m.helmet], right = w * 2, [hx, hy] = P.head[m.person];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const head = hat && x >= hx && x < hx + n && y >= hy && y < hy + n, i = (y * wide + x) * 4, s = head ? ((y - hy) * wide + right + x - hx) * 4 : i, a = D[s + 3]; if (!a) continue;
    const c = D[i + w * 4] / 255, k = head ? D[s + n * wide * 4] / 255 : 0, o = (y * w + x) * 4;
    for (let e = 0; e < 3; e++) O[o + e] = D[s + e] * (k ? 1 - k * (1 - hat[e]) : Math.max(0, 1 - c * (1 - coat[e]))); O[o + 3] = a;
  }
  if (canvas.width !== W0) { canvas.width = W0; canvas.height = H0; } canvas.getContext('2d').putImageData(out, x0, y0); canvas.style.opacity = 1;
}
