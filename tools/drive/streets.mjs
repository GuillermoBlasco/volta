import fs from 'node:fs'; import path from 'node:path'; import { start } from './game.mjs'; import { unproject } from '../pack.mjs';
const [url, part = 0, of = 1, out = 'work/streets'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const G = await start(url, { traffic: 0, w: 640, h: 400, out }), { p } = G;
await p.waitForTimeout(4000);
const cells = await p.evaluate(([part, of]) => {
  const S = LDN.streets, C = new Map(); LDN.fly = null; LDN.A.quality('low'); LDN.traffic.density = 0; LDN.traffic.clear();
  for (let e = 0; e < S.n; e++) { if (S.rank[e] > 7 || S.len[e] < 3) continue; const q = S.at(e, S.len[e] / 2, {}), k = `${Math.floor(q.x / 512)},${Math.floor(q.z / 512)}`; C.has(k) ? C.get(k).push(e) : C.set(k, [e]); }
  window.CELLS = C; const near = new Set(S.tunnels.bores.flatMap(b => [b.down, b.up])); window.RAMPED = near;
  const BESIDE = 2.5; window.CAR = [.96, 2.1, 1.5]; window.BIKE = [.32, .9, .6];
  const clear = (o, bike) => { for (const t of LDN.drive.obstacles.still(o)) if (bike || !t.prop) return false; return true; };
  /** size: half the width, half the length, metres from one look to the next. */
  window.sweep = (e, size = CAR) => {
    const [HW, HL, STEP] = size, bike = size === BIKE;
    /** Metres round the mouth of a tunnel within which its wall stops bikes and walkers only. */ const MOUTH = 4, L = S.len[e], half = Math.max(.1, S.w[e] / 2 - HW) + (bike ? BESIDE : 0), N = Math.max(1, Math.round(half / Math.min(.4, HW))), off = Array.from({ length: 2 * N + 1 }, (_, i) => (i - N) / N * half), b = S.bores?.get(e), b2 = S.twice?.get(e);
    let open = off.map(() => true), last = 0;
    for (let s = Math.min(2.2, L / 2); s <= L - Math.min(2.2, L / 2); s += STEP) {
      const q = S.at(e, s, {}), sunk = [b, b2].some(k => { const f = k?.find(q.x, q.z, k.half); return f && f.s > -MOUTH && f.s < k.long + MOUTH; }); if (sunk) { open = off.map(() => true); continue; }
      const free = off.map(o => clear({ x: q.x - q.dz * o, z: q.z + q.dx * o, fx: q.dx, fz: q.dz, hl: HL, hw: HW }, bike));
      let next = free.map((f, i) => f && (open[i] || open[i - 1] || open[i + 1])); for (let pass = 0; pass < 2; pass++) next = next.map((v, i) => v || free[i] && (next[i - 1] || next[i + 1]));
      if (!next.some(Boolean)) { const any = free.some(Boolean); return { at: Math.round(s), x: q.x, z: q.z, why: any ? 'the gaps do not meet' : 'no gap' }; }
      open = next; last = s;
    }
    void last; return null;
  };
  /** What stands there: kinds of walls, posts and parked cars. */
  window.what = (x, z) => { const R = 3.2, W = [...new Set(S.solid.near(x, z, R))].filter(i => { const q = S.side(i); const dx = q[2] - q[0], dz = q[3] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) < R; }); return { walls: W.length, loose: W.filter(i => S.loose.has(i)).length, props: W.filter(i => S.wallProps.has(i)).length, posts: [...new Set(S.posts.near(x, z, R))].filter(q => Math.hypot(q[0] - x, q[1] - z) < R + q[2]).length, parked: [...new Set(S.parking?.boxes.near(x, z, R) ?? [])].length }; };
  return [...C.keys()].sort().filter((_, i) => i % of === part);
}, [+part, +of]);
const bad = []; let done = 0, streets = 0, metres = 0; const t0 = Date.now();
for (const k of cells) {
  const r = await p.evaluate(async k => {
    const [i, j] = k.split(',').map(Number), S = LDN.streets, x = (i + .5) * 512, z = (j + .5) * 512; if (LDN.drive.on) LDN.drive.leave?.(true); LDN.bike.place(x, z, 0); LDN.fly = null; await Promise.race([LDN.there(), new Promise(r => setTimeout(r, 25000))]); LDN.traffic.clear();
    const out = []; let m = 0; for (const e of CELLS.get(k)) { m += S.len[e]; const q = sweep(e); if (q) out.push({ e, name: S.names[S.name[e] - 1] ?? '', rank: S.rank[e], w: +S.w[e].toFixed(1), len: Math.round(S.len[e]), shut: S.shut.has(e), bike: !sweep(e, BIKE), ...q, by: what(q.x, q.z) }); } return { out, n: CELLS.get(k).length, m };
  }, k).catch(e => ({ out: [], n: 0, m: 0, error: String(e).slice(0, 200) }));
  if (r.error) console.log(k, r.error); for (const q of r.out) { const [lat, lon] = unproject(q.x, q.z); bad.push({ ...q, lat: +lat.toFixed(6), lon: +lon.toFixed(6) }); } streets += r.n; metres += r.m; done++;
  if (done % 20 === 0) { fs.writeFileSync(path.join(out, `blocked-${part}.json`), JSON.stringify(bad)); console.log(`${done}/${cells.length} cells, ${streets} streets, ${Math.round(metres / 1000)} km, ${bad.length} blocked, ${Math.round((Date.now() - t0) / 1000)} s`); }
}
fs.writeFileSync(path.join(out, `blocked-${part}.json`), JSON.stringify(bad)); console.log(`${streets} streets, ${Math.round(metres / 1000)} km: ${bad.length} blocked`); await G.close(); process.exitCode = +bad.some(q => !q.shut && (q.rank <= 5 || !q.bike));
