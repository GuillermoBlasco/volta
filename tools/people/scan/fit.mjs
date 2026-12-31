// Bends the space round a head of the library until it is somebody else's face. fits.json holds the bend: places in the library head (`at`, hundredths of a millimetre from the middle of the eyes) and how hard each one pulls (`by`), after `turn` moved the whole (thin plate, W(q) = turn(q) + sum by |q - at|). docs/HEADS.md tells where the numbers come from.
import fs from 'node:fs';
const FITS = JSON.parse(fs.readFileSync(new URL('./fits.json', import.meta.url)));
const list = (text, Type) => { const b = Buffer.from(text, 'base64'); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** S: what build.mjs read of a person. Every movement bends along, so lids still shut on the ball and lips still meet. A smile in fits.json becomes two movements: cheekGrin stays while the mouth speaks, mouthGrin parts the lips. */
export function fitted(S, id) {
  const fit = FITS[id], at = list(fit.at, Int16Array), by = list(fit.by, Float32Array), turn = fit.turn, n = at.length / 3, V = S.P.length / 3;
  const [left, right] = ['LEye', 'REye'].map(k => S.bones.find(b => b.name.endsWith(' ' + k)).m), mid = [0, (left[11] + right[11]) / 2, (left[7] + right[7]) / 2], half = Math.abs(left[3] - right[3]) / 2 * 1000;
  const bend = q => {
    const o = [0, 1, 2].map(k => turn[k] * q[0] + turn[3 + k] * q[1] + turn[6 + k] * q[2] + turn[9 + k]);
    for (let i = 0; i < n * 3; i += 3) { const r = Math.hypot(q[0] - at[i] / 100, q[1] - at[i + 1] / 100, q[2] - at[i + 2] / 100); o[0] += r * by[i]; o[1] += r * by[i + 1]; o[2] += r * by[i + 2]; }
    // the lids slide on the eyeball, which stays where it is
    const eye = q[0] < 0 ? -half : half, r = Math.hypot(q[0] - eye, q[1], q[2]), deep = r * r - (o[0] - eye) ** 2 - o[1] ** 2, k = q[2] < -4 ? soft(27, 20.5, r) * soft(.08, .3, deep / r / r) : 0;
    if (k) o[2] = o[2] * (1 - k) - Math.sqrt(deep) * k;
    const neck = soft(-165, -130, q[1]);
    return o.map((x, j) => q[j] + (x - q[j]) * neck);
  };
  const kind = new Uint8Array(V), skin = new Uint8Array(V), head = S.slots.indexOf('head'), body = S.slots.indexOf('body'); // 1 skin, 2 eyeball, 3 teeth and tongue
  for (let t = 0; t < S.mat.length; t++) {
    const u = [0, 2, 4].map(k => S.uv[t * 6 + k]), v = [1, 3, 5].map(k => S.uv[t * 6 + k]), all = f => u.every((x, i) => f(x, v[i]));
    const what = S.mat[t] === body ? 0 : S.mat[t] !== head ? 1 : all((x, y) => x > .19 && x < .37 && y < .17) ? 2 : all((x, y) => x < .215 && y < .41) ? 3 : 1;
    for (let k = 0; k < 3; k++) { const v = S.loop[t * 3 + k]; kind[v] = Math.max(kind[v], what); if (what === 1) skin[v] = 1; }
  }
  const place = (A, i) => [0, 1, 2].map(k => (A[i * 3 + k] - mid[k]) * 1000), P = S.P.slice(), bent = new Map(), teeth = [0, 0, 0]; let count = 0;
  // where the inside of the mouth hangs on the lips it goes with them; the teeth keep their form
  const rim = [...skin.keys()].filter(i => skin[i] && kind[i] === 3).map(i => place(S.P, i)), held = i => kind[i] === 3 ? soft(9, 1, Math.min(...rim.map(r => { const q = place(S.P, i); return Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]); }))) : 1;
  for (let i = 0; i < V; i++) if (kind[i] % 2) { const q = place(S.P, i), o = bend(q); bent.set(i, o); if (kind[i] === 3) { count++; o.forEach((x, k) => { teeth[k] += x - q[k]; }); } }
  for (const [i, o] of bent) for (let k = 0; k < 3; k++) { const h = held(i); P[i * 3 + k] = h * (o[k] / 1000 + mid[k]) + (1 - h) * (S.P[i * 3 + k] + teeth[k] / count / 1000); }
  const keys = S.keys.map(([name, d]) => { const e = d.slice(); for (const [i, o] of bent) if ((kind[i] === 1 || skin[i]) && Math.abs(d[i * 3]) + Math.abs(d[i * 3 + 1]) + Math.abs(d[i * 3 + 2]) > 1e-5) { const q = bend(place(S.P, i).map((x, k) => x + d[i * 3 + k] * 1000)); for (let k = 0; k < 3; k++) e[i * 3 + k] = (q[k] - o[k]) / 1000; } return [name, e]; });
  if (fit.points) { const points = list(fit.points, Uint16Array); for (const name of ['cheekGrin', 'mouthGrin']) { const way = list(fit[name], Int16Array), d = new Float32Array(V * 3); points.forEach((v, j) => { for (let k = 0; k < 3; k++) d[v * 3 + k] = way[j * 3 + k] / 1e5; }); keys.push([name, d]); } }
  // cheekGrin already narrows the eyes: `blink` is the part of the way that is left until the lids meet
  if (fit.blink) for (const [name, d] of keys) if (/blink/i.test(name)) for (let i = 0; i < d.length; i++) d[i] *= fit.blink;
  return { ...S, P, keys, fitted: true };
}
