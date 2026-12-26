import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
/** Centimetres a foot goes over the ground while it stands: of ball and heel the lower one, from picture to picture, as long as it is within a centimetre of the ground and slower than she is herself (a foot that swings is much faster); at least four pictures. */
export function slides(M) {
  const S = []; for (const k of [0, 1]) { let d = 0, n = 0; const close = () => { if (n >= 4) S.push(d * 100); d = n = 0; }; for (let i = 1; i < M.length; i++) { const a = M[i - 1], b = M[i], o = b.feet[k][1] <= b.feet[k][4] ? 0 : 3, low = m => m.feet[k][o + 1] - m.y, went = Math.hypot(b.feet[k][o] - a.feet[k][o], b.feet[k][o + 2] - a.feet[k][o + 2]); if (b.air || b.act || low(b) > .01 || low(a) > .01 || went * 60 > Math.max(.5, Math.abs(b.v) * .6)) { close(); continue; } d += went; n++; } close(); }
  const d = S.sort((a, b) => a - b); return d.length ? `slide in ${d.length} steps: middle ${d[d.length >> 1].toFixed(2)} cm, most ${d.at(-1).toFixed(2)} cm` : 'no steps';
}
/** The hardest jerk of hands, head, knees and feet in her own frame: centimetres between where a point is and where its way of the two pictures before would have led it. A pose that jumps shows as 10 and more. */
export function jumps(M) {
  let most = 0, at = 0; for (let i = 2; i < M.length; i++) if (M[i].pts && M[i - 1].pts && M[i - 2].pts) M[i].pts.forEach((p, k) => { const a = M[i - 2].pts[k], b = M[i - 1].pts[k], d = Math.hypot(...p.map((v, j) => v - 2 * b[j] + a[j])) * 100; if (d > most) { most = d; at = i; } }); return `hardest jerk ${most.toFixed(1)} cm at ${(at / 60).toFixed(2)} s`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const f of process.argv.slice(2)) console.log(f.split('/').slice(-2).join('/'), slides(JSON.parse(fs.readFileSync(f))), jumps(JSON.parse(fs.readFileSync(f))));
