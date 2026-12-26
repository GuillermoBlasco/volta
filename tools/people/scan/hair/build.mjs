import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../../../serve.mjs';
import { library } from './library.mjs';
import { add, dot, unit } from './space.mjs';
import { compose } from './sheets.mjs';
import { ground, head, gathered, face, shade, bed, tones, SPOTS, TILES, WAYS } from './groom.mjs';
import { STYLES, BEARDS } from './styles.mjs';
import { PEOPLE } from './people.mjs';

const TILE = Object.values(TILES), NAMES = Object.keys(TILES);
/** Puts lists of numbers one after another, each beginning on a multiple of four bytes. */
class Pack { constructor() { this.parts = []; this.at = 0; } put(a) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), from = this.at; this.parts.push(b); this.at += b.length; const gap = -this.at & 3; if (gap) { this.parts.push(Buffer.alloc(gap)); this.at += gap; } return [from, a.length]; } }
const box = P => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } return { lo, span: hi.map((h, k) => Math.max(1e-6, h - lo[k])) }; };
let out; const small = P => Int8Array.from(P.flatMap(v => [-v[0], v[1], -v[2]].map(x => Math.round(Math.max(-1, Math.min(1, x)) * 127))));
const place = (P, b) => Uint16Array.from(P.flatMap(p => out(p).map((x, k) => Math.round((x - b.lo[k]) / b.span[k] * 65535))));

function cards(pack, list) {
  const P = list.flatMap(c => c.path), b = box(P.map(out)), wide = Math.max(...list.flatMap(c => c.widths)), j = { box: b, wide: wide * .01, n: list.length, points: P.length };
  j.count = pack.put(Uint8Array.from(list, c => c.path.length)); j.tile = pack.put(Uint8Array.from(list, c => NAMES.indexOf(c.tile))); j.look = pack.put(Uint8Array.from(list.flatMap(c => [c.seed * 255, c.turn * 255, c.light * 255])));
  j.place = pack.put(place(P, b)); j.side = pack.put(small(list.flatMap(c => c.sides))); j.out = pack.put(small(list.flatMap(c => c.outs))); j.width = pack.put(Uint8Array.from(list.flatMap(c => c.widths.map(w => w / wide * 255)))); j.open = pack.put(Uint8Array.from(list.flatMap(c => c.open.map(o => o * 255))));
  if (list[0].tone) j.tone = pack.put(Uint8Array.from(list.flatMap(c => c.tone.flat().map(x => Math.max(0, Math.min(1, x)) * 255))));
  if (list[0].root) { const T = list.flatMap(c => [c.root, c.tip]); j.skin = pack.put(Uint16Array.from(T.flatMap(t => t.at))); j.share = pack.put(Uint8Array.from(T.flatMap(t => [t.s[0] * 255, t.s[1] * 255]))); j.kind = pack.put(Uint8Array.from(list, c => ['beard', 'brow', 'lash'].indexOf(c.kind))); }
  return j;
}

/** Where the picture of the head shows hair, 64 x 64 over the whole sheet: 0 none, 1 hair, 2 beard. */
function gridOf(L, one) { const g = new Uint8Array(4096), k = L.paint.W / 64; for (let y = 0; y < L.paint.W; y++) for (let x = 0; x < L.paint.W; x++) { const o = y * L.paint.W + x, i = Math.floor(y / k) * 64 + Math.floor(x / k); if (one.painted !== false && L.paint.mask[o] > .04) g[i] = 1; else if (L.paint.beard[o] > .04 && !g[i]) g[i] = 2; } return g; }

/** The hair painted on the head, to be lit as hair, and the lashes of the library. */
async function sheets(pack, L, G, one, style, files) {
  const V = [], index = [], ids = new Map(), give = (key, v) => { if (!ids.has(key)) { ids.set(key, V.length); V.push(v()); } return ids.get(key); }, way = WAYS[style.way] || WAYS.back, corner = i => [L.points[i * 3], L.points[i * 3 + 1], L.points[i * 3 + 2]];
  if (one.painted !== false) for (let t = 0; t < L.head.length / 3; t++) { const hairs = Math.max(...SPOTS.map(s => L.hairy(t, s))), chin = Math.max(...SPOTS.map(s => L.bearded(t, s))); if (Math.max(hairs, chin) < .04) continue; const kind = hairs < .04 ? 2 : 0; const ends = [0, 1, 2].map(k => { const i = L.head[t * 3 + k], u = L.uv[t * 6 + k * 2], v = 1 - L.uv[t * 6 + k * 2 + 1], s = [0, 1, 2].map(x => x === k ? .7 : .15); return give(`${kind}_${i}_${u.toFixed(4)}_${v.toFixed(4)}`, () => ({ i, p: add(corner(i), G.skin.normal(i), kind ? .02 : .05), uv: [u, v], lash: kind, flow: [0, 0, 0], spot: [t, s] })); }); index.push(...ends); for (const e of ends) { const v = V[e], p = v.p, ref = way(p, { p, c: p, n: G.skin.normal(v.i) }, style); let f = G.flow(t, v.spot[1]); if (dot(f, ref) < 0) f = f.map(x => -x); v.flow = add(add(v.flow, f), unit(ref), .25); } }
  if (L.sheet) {
    const { tri, uv } = L.sheet, up = new Map(), find = x => { while (up.get(x) !== x) x = up.get(x); return x; }; for (const i of tri) up.set(i, i); for (let i = 0; i < tri.length; i += 3) for (const k of [1, 2]) { const a = find(tri[i]), b = find(tri[i + k]); if (a !== b) up.set(a, b); }
    const groups = new Map(); tri.forEach((i, t) => { const k = find(i), p = corner(i), g = groups.get(k) ?? groups.set(k, { lo: [99, 99, 99], hi: [-99, -99, -99], u: [9, -9], v: [9, -9] }).get(k), q = [uv[t * 2], 1 - uv[t * 2 + 1]]; for (let c = 0; c < 3; c++) { g.lo[c] = Math.min(g.lo[c], p[c]); g.hi[c] = Math.max(g.hi[c], p[c]); } g.u = [Math.min(g.u[0], q[0]), Math.max(g.u[1], q[0])]; g.v = [Math.min(g.v[0], q[1]), Math.max(g.v[1], q[1])]; });
    const lash = [...groups.values()].filter(g => g.hi[1] < 5.6 && g.lo[1] > 1.4 && g.lo[2] > 7 && g.hi[0] - g.lo[0] < 4.6), places = await compose(L.dir, files, one.as, L.paint, lash, one.beard && { strength: one.beard.bed, colour: rgb((one.look.face || one.look).root) }); lash.forEach((g, i) => { g.at = places[i]; });
    for (let t = 0; t < tri.length; t++) { const g = groups.get(find(tri[t])); if (!g.at) continue; const i = tri[t], u = uv[t * 2], v = 1 - uv[t * 2 + 1], a = g.at; index.push(give(`l${i}_${u.toFixed(4)}_${v.toFixed(4)}`, () => ({ i, p: corner(i), uv: [(u - a.from[0]) * a.k[0] + a.to[0], (v - a.from[1]) * a.k[1] + a.to[1]], lash: 1, flow: [0, 0, 1] }))); }
  } else await compose(L.dir, files, one.as, L.paint, []);
  if (!V.length) return null; const b = box(V.map(v => out(v.p))), points = V.map(v => ({ path: [v.p], sides: [[1, 0, 0]], widths: [1], tile: 'dense' }));
  return { points, V, pack: () => ({ picture: one.as, grid: pack.put(gridOf(L, one)), box: b, n: V.length, triangles: index.length / 3, place: pack.put(place(V.map(v => v.p), b)), out: pack.put(small(V.map(v => G.out(v.p)))), flow: pack.put(small(V.map(v => unit(v.flow)))), page: pack.put(Uint16Array.from(V.flatMap(v => v.uv.map(x => Math.max(0, Math.min(1, x)) * 65535)))), open: pack.put(Uint8Array.from(points.map((c, i) => (V[i].lash === 1 ? 1 : c.open[0]) * 255))), lash: pack.put(Uint8Array.from(V, v => v.lash)), skin: pack.put(Uint16Array.from(V, v => v.i)), index: pack.put(Uint16Array.from(index)) }) };
}

/** Makes the hair of one person and writes public/data/people/hair/<id>.bin */
export async function make(id, one, G, L) {
  out = L.back;
  const style = typeof one.hair === 'string' ? { ...STYLES[one.hair] } : { ...STYLES[one.hair?.style], ...one.hair }, seed = one.seed || 1; if (one.hair?.long && STYLES[one.hair.style]?.long) style.long = { ...STYLES[one.hair.style].long, ...one.hair.long }; one.as = id; if (one.beard) one.beard = { ...BEARDS[one.beard.style], ...one.beard };
  if (style.knot) { const at = G.skin.nearest(style.knot); style.knot = add3(at.p, at.n, .7); const K = style.knot, D = p => Math.hypot(p[0] - K[0], p[1] - K[1], p[2] - K[2]); style.stop = p => D(p) < .8; }
  const o = { line: style.line, beard: one.beard, brows: one.brows, scalp: one.hair ? undefined : false }, crown = one.hair ? head(G, style, seed) : []; if (style.tie) crown.push(...gathered(G, { ...style.tie, knot: style.knot, aim: style.aim }, seed));
  for (let i = crown.length - 1, r = seed * 7919; i > 0; i--) { r = Math.imul(r, 1103515245) + 12345 >>> 0; const k = r % (i + 1); [crown[i], crown[k]] = [crown[k], crown[i]]; }
  const pack = new Pack(), plain = one.look.photo ?? 1, sheet = await sheets(pack, L, G, one, style, path.join(ROOT, 'public/data/people/hair')); shade(G, [...crown, ...(sheet?.points || [])], one.shade); for (const c of crown) { const [a, b] = tones(G, c.path), mixed = (x, y) => x && plain ? x.map((v, k) => v * plain * (one.look.gain ?? 1) + y[k] * (1 - plain)) : y, R = rgb(one.look.root), T = rgb(one.look.tip); c.tone = [mixed(a, R), mixed(b || (style.follow ? a : null), T)]; } const beardCards = shade(G, face(G, o, seed), { reach: 1.2, thick: .5 }), under = one.bed === false ? { points: [], tri: [] } : bed(G, o);
  const j = { id, person: L.name, sheet: sheet ? sheet.pack() : null, look: one.look, tiles: TILE, hair: crown.length ? cards(pack, crown) : null, face: beardCards.length ? cards(pack, beardCards) : null, hide: one.hide || null };
  const b = box(under.points.length ? under.points.map(p => out(p.p)) : [[0, 0, 0]]); j.bed = { part: style.way === 'parted' ? style.part : null, box: b, n: under.points.length, triangles: under.tri.length / 3, strength: [style.bed ?? 1, one.beard?.bed ?? 0, one.brows?.bed ?? .5], place: pack.put(place(under.points.map(p => p.p), b)), out: pack.put(small(under.points.map(p => p.n))), dense: pack.put(Uint8Array.from(under.points.flatMap(p => p.k.map(k => Math.min(1, k) * 255)))), home: pack.put(Int16Array.from(under.points.flatMap(p => p.c.map(x => Math.round(x * 1000))))), skin: pack.put(Uint16Array.from(under.points, p => p.i)), index: pack.put(Uint16Array.from(under.tri)) };
  const text = Buffer.from(JSON.stringify(j)), pad = -text.length & 3, first = Buffer.alloc(4); first.writeUInt32LE(text.length + pad); const file = Buffer.concat([first, text, Buffer.alloc(pad, 32), ...pack.parts]), dir = path.join(ROOT, 'public/data/people/hair'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, id + '.bin'), file);
  const tris = l => l.reduce((s, c) => s + (c.path.length - 1) * 2, 0); return { id, hair: [crown.length, tris(crown)], face: [beardCards.length, tris(beardCards)], bed: under.tri.length / 3, sheet: j.sheet?.triangles, kB: Math.round(file.length / 1024) };
}
const rgb = c => [c >> 16 & 255, c >> 8 & 255, c & 255].map(x => x / 255);
const add3 = (a, b, k) => a.map((x, i) => x + b[i] * k);

if (process.argv[1]?.endsWith('build.mjs')) {
  for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PEOPLE)) {
    const t = Date.now(), one = structuredClone(PEOPLE[id]), full = one.beard && { ...BEARDS[one.beard.style], ...one.beard }, L = await library(one.person, { fair: one.fair, beard: full, hide: one.hide }), G = ground({ points: L.points, triangles: L.head, cloth: L.body, home: L.home, painted: L.hairy, flow: L.flow, sure: L.sure, tone: L.tone, brow: L.brow });
    console.log(JSON.stringify(await make(id, one, G, L)), ((Date.now() - t) / 1000).toFixed(1) + ' s');
  }
}
