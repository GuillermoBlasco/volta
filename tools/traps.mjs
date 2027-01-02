import fs from 'node:fs';
import { pack, project, unproject } from './pack.mjs';
import { unpack, heightOf } from '../src/land-grid.js';
import { findBores } from '../src/tunnel/find.js';
import { TRAPS, HIDEOUTS } from '../src/drive/chase/places.js';
import { district, districtsReady } from '../src/district.js';

globalThis.self ??= globalThis;
const { Streets } = await import('../src/streets.js'), { hash } = await import('../src/data.js'), { ahead } = await import('../src/drive/chase/block.js'), source = process.argv[2]; if (!source) throw new Error('Usage: node tools/traps.mjs osm.json');
const root = new URL('../', import.meta.url), S = new Streets(pack('streets'), {}), grid = await unpack(JSON.parse(fs.readFileSync(new URL('public/data/land.json', root)))), { bores, shut } = findBores(S, (x, z) => heightOf(grid, x, z));
const nameOf = e => S.names[S.name[e] - 1] ?? '', far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), slug = s => s.normalize('NFD').replace(/[^a-zA-Z0-9 ]/g, '').trim().toLowerCase().split(/ +/).filter(w => !['de', 'la', 'del', 'les', 'els', 'el', 'dels', 'carrer', 'passeig', 'avinguda', 'passatge', 'placa', 'ronda', 'd', 'l'].includes(w)).slice(0, 2).join('-') || 'carrer';
/** Streets through which no car gets (tools/drive/streets.mjs). */
const TIGHT = new Set(['Carrer de Finlàndia']), open = e => !shut.has(e) && !S.bores.has(e) && !TIGHT.has(nameOf(e)), beside = (x, z, r) => bores.some(b => { const f = b.find(x, z, b.half + r); return f && f.s > -r && f.s < b.long + r && b.sky(Math.max(0, Math.min(b.long, f.s))); });
const places = JSON.parse(fs.readFileSync(source)).elements.map(q => ({ tags: q.tags ?? {}, ...(([x, z]) => ({ x, z }))(project(q.lat ?? q.center.lat, q.lon ?? q.center.lon)) }));

/** The nodes within `reach` metres of a place on a street, by street: [[node, metres]]. */
function around(e, s, reach, most) {
  const D = new Map(), Q = []; for (const [v, d] of [[S.a[e], s], [S.b[e], S.len[e] - s]]) if (d <= reach && d < (D.get(v) ?? Infinity)) { D.set(v, d); Q.push(v); }
  for (const v of Q) for (const f of S.adj[v]) { if (S.rank[f] > most) continue; const w = S.a[f] === v ? S.b[f] : S.a[f], d = D.get(v) + S.len[f]; if (d <= reach && d < (D.get(w) ?? Infinity)) { D.set(w, d); Q.push(w); } } return [...D.keys()];
}
/** Adds the best of `all` to `got`, one by one, until `share` of the streets up to rank `rank` lie within `reach` metres of one. of(e): does street e count? */
function spread(got, all, { rank, reach, share, apart, of = () => true }) {
  const own = new Map(); let total = 0; for (let e = 0; e < S.n; e++) { if (S.rank[e] > rank || !of(e)) continue; total += S.len[e]; for (const v of [S.a[e], S.b[e]]) own.set(v, (own.get(v) ?? 0) + S.len[e] / 2); }
  let covered = 0; const cover = q => { for (const v of q.round ??= around(q.e, q.s, reach, Math.max(rank, 5))) { covered += own.get(v) ?? 0; own.delete(v); } }, gain = q => (q.round ??= around(q.e, q.s, reach, Math.max(rank, 5))).reduce((n, v) => n + (own.get(v) ?? 0), 0);
  for (const q of got) cover(q); const before = covered / total, heap = all.map(q => ({ q, g: gain(q) })).sort((a, b) => b.g - a.g);
  while (covered / total < share && heap.length) { const top = heap.shift(), g = gain(top.q); if (g < (heap[0]?.g ?? 0) - 1e-6) { let i = 0, j = heap.length; while (i < j) { const m = i + j >> 1; if (heap[m].g > g) i = m + 1; else j = m; } heap.splice(i, 0, { q: top.q, g }); continue; } if (g < 60) break; if (got.some(o => far(o, top.q) < apart)) continue; cover(top.q); got.push(top.q); }
  return [before, covered / total];
}
/** Metres from a place to the edge of the city, below 0 outside. */
const OUTLINE = JSON.parse(fs.readFileSync(new URL('public/data/outline.json', root))).ring; S.shut = shut;
function inside(x, z) {
  let least = Infinity, within = false; for (const [i, [a, b]] of OUTLINE.entries()) { const [c, d] = OUTLINE.at(i - 1), dx = a - c, dz = b - d, t = Math.max(0, Math.min(1, ((x - c) * dx + (z - d) * dz) / (dx * dx + dz * dz || 1))); least = Math.min(least, Math.hypot(c + dx * t - x, d + dz * t - z)); if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) within = !within; } return within ? least : -least;
}
/** ON: metres of road that the car needs behind a trap, for it drives on by itself while that comes down (scene.js). MARGIN: metres to keep from the edge of the city, where the game stops and says so. */
const ON = 150, MARGIN = 6, stays = ({ e, s }) => { const o = S.at(e, s, {}); return (S.one[e] ? [1] : [1, -1]).every(way => ahead(S, o.x, o.z, Math.atan2(o.dx * way, -o.dz * way), 0, ON, 4, { corner: 2, least: -.3, open }).every(q => inside(q.x, q.z) >= MARGIN)); };
const placed = ({ at, ...o }, rank) => { const [x, z] = project(...at), q = S.nearest(x, z, 90, rank); return { ...o, e: q.e, s: q.s, x: q.x, z: q.z, given: true }; };

const FAST = new Set([0, 1]), LABEL = { petrol: 'Petrol station', billboard: 'Billboard', crane: 'Crane', piano: 'Removal van', gantry: 'Sign gantry', scaffold: 'Scaffold', pipes: 'Sewer pipes', ensaimada: 'Forn l’Espiral', garage: 'Car park', wash: 'Car wash', workshop: 'Workshop' };
const MAIN = 3, REACH = 300, SHARE = .5, APART = 230, ROOM = 46, WIDE = 7.6;
const fits = e => open(e) && S.len[e] > ROOM && S.w[e] >= WIDE, spot = (e, s) => { const o = S.at(e, Math.max(18, Math.min(S.len[e] - 18, s)), {}); return { e, s: Math.max(18, Math.min(S.len[e] - 18, s)), x: o.x, z: o.z }; };
const traps = TRAPS.map(q => placed(q, 5)); const near = (x, z, { most = 4, wide = WIDE, reach = 70 } = {}) => { let best = null, bd = reach; for (const i of S.grid.near(x, z, reach)) { const e = S.segs[i][0]; if (S.rank[e] > most || !open(e) || S.len[e] < ROOM || S.w[e] < wide) continue; for (let s = 18; s < S.len[e] - 18; s += 6) { const o = S.at(e, s, {}), d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; best = { e, s, x: o.x, z: o.z, side: (x - o.x) * -o.dz + (z - o.z) * o.dx > 0 ? 1 : -1 }; } } } return best; };
for (const q of places.filter(q => q.tags.amenity === 'fuel')) { const o = near(q.x, q.z); if (o && !beside(o.x, o.z, 8) && !traps.some(t => far(t, o) < APART) && stays(o)) traps.push({ ...o, kind: 'petrol' }); }
const real = traps.filter(q => q.kind === 'petrol').length, all = []; for (let e = 0; e < S.n; e++) if (S.rank[e] <= MAIN && fits(e)) { const o = spot(e, S.len[e] / 2); if (!beside(o.x, o.z, 8) && stays(o)) all.push(o); }
const [was, is] = spread(traps, all, { rank: MAIN, reach: REACH, share: SHARE, apart: APART });
const uses = {}; for (const q of traps) if (q.kind) uses[q.kind] = (uses[q.kind] ?? 0) + 1;
/** Where there are houses, and on the roads through the woods. */
const WOODS = ['pipes', 'crane', 'billboard'];
/** Gives each of them a kind that fits its street and that is rare so far and near by, and a side of the street. */
function dress(list, kinds) {
  for (const q of list) { if (!q.kind) { const may = kinds?.(q) ?? (FAST.has(S.rank[q.e]) || S.w[q.e] > 15 ? ['gantry', 'billboard', 'crane', 'gantry'] : S.w[q.e] > 11 ? ['billboard', 'crane', 'scaffold', 'pipes', 'piano'] : ['scaffold', 'piano', 'pipes', 'crane', 'billboard']), next = traps.filter(o => o.kind && far(o, q) < 900).map(o => o.kind); q.kind = may.map(k => [k, (uses[k] ?? 0) / 10 + next.filter(n => n === k).length * 3 + hash(q.e, k.length) * .4]).sort((a, b) => a[1] - b[1])[0][0]; uses[q.kind] = (uses[q.kind] ?? 0) + 1; } }
  for (const q of list) q.side ??= S.one[q.e] ? hash(q.e, 3) < .5 ? -1 : 1 : hash(q.e, 5) < .5 ? -1 : 1;
}
dress(traps);

const TRENCH = { least: 44, apart: 430, fork: 34 }, below = []; for (const b of bores) { if (b.main || b.both || b.lanes < 2) continue; let last = -1e9; for (const c of b.cuts.slice(b.ends.length)) { if (c.to - c.from < TRENCH.least) continue; for (let s = c.from + 16; s < c.to - 16; s += 6) { if (s - last < TRENCH.apart || b.gaps.some(g => s > Math.min(g.a, g.b) - TRENCH.fork && s < Math.max(g.a, g.b) + TRENCH.fork) || b.ground(...b.at(s)) - b.floor(s) < 4.6) continue; const [x, z] = b.at(s); if (below.some(q => q.bore !== b.id && Math.hypot(q.x - x, q.z - z) < 90)) continue; last = s; below.push({ bore: b.id, s: Math.round(s), x, z, kind: 'gantry', side: 1, name: `${LABEL.gantry}, ${b.name}`, e: b.edge }); } } }

const HIDE = { rank: 5, reach: 400, share: .5, apart: 200 }, QUIET = 5, SIDE = 45, hides = HIDEOUTS.map(q => placed(q, 5));
const passages = new Map(); for (let e = 0; e < S.n; e++) { const n = nameOf(e); if (!/^(Passatge|Carreró|Impasse)/.test(n) || S.w[e] < 3.4 || S.rank[e] < QUIET || S.rank[e] > 7 || S.len[e] < SIDE || !open(e)) continue; if (!passages.has(n) || S.len[passages.get(n)] < S.len[e]) passages.set(n, e); }
const quiet = [...passages].map(([name, e]) => ({ ...spot(e, S.len[e] / 2), kind: 'passage', name }));
const kerb = (q, kind) => { const o = near(q.x, q.z, { most: 5, wide: 6.9, reach: 55 }); return o && !beside(o.x, o.z, 8) && !traps.some(t => far(t, o) < 60) ? { ...o, kind, name: q.tags.name } : null; }, asked = q => !/private|no|residents|customers/.test(q.tags.access ?? '');
const parks = places.filter(q => q.tags.amenity === 'parking_entrance' && asked(q) && !/garage_boxes|surface/.test(q.tags.parking ?? '')).map(q => kerb(q, 'garage')).filter(Boolean), washes = places.filter(q => q.tags.amenity === 'car_wash').map(q => kerb(q, 'wash')).filter(Boolean), shops = places.filter(q => q.tags.shop === 'car_repair').map(q => kerb(q, 'workshop')).filter(Boolean);
for (const q of washes) if (!hides.some(o => far(o, q) < HIDE.apart)) hides.push(q); const [hid, hidden] = spread(hides, [...parks, ...quiet, ...shops], HIDE);

await districtsReady; const quarter = e => { const o = S.at(e, S.len[e] / 2, {}); return district(o.x, o.z); }, EACH = .5, HILLS = { collserola: .3, vallvidrera: .3 }, first = traps.length;
for (const k of new Set(all.map(q => quarter(q.e)))) spread(traps, all.filter(q => quarter(q.e) === k && !hides.some(h => far(h, q) < 60)), { rank: MAIN, reach: REACH, share: HILLS[k] ?? EACH, apart: APART, of: e => quarter(e) === k });
const fill = traps.slice(first); dress(fill, q => quarter(q.e) in HILLS ? WOODS : null);

const ids = new Set([...TRAPS, ...HIDEOUTS].map(q => q.id)), entry = (q, kind) => { let id = q.id ?? slug(q.bore ?? nameOf(q.e)), n = 2; const base = id; while (ids.has(id)) id = `${base}-${n++}`; ids.add(id); const [lat, lon] = unproject(q.x, q.z); return { id, ...kind, ...(q.bore ? { bore: q.bore, s: q.s } : {}), name: q.kind === 'garage' || q.kind === 'wash' || q.kind === 'workshop' ? `${LABEL[q.kind]}, ${nameOf(q.e)}` : q.name ?? `${LABEL[q.kind]}${nameOf(q.e) ? ', ' + nameOf(q.e) : ''}`, at: [+lat.toFixed(5), +lon.toFixed(5)] }; };
const plain = o => `  { ${Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? v.includes("'") ? JSON.stringify(v) : `'${v}'` : Array.isArray(v) ? `[${v.join(', ')}]` : v}`).join(', ')} },`;
const hideList = hides.filter(q => !q.given).map(q => { const o = entry(q, { kind: q.kind }); return q.kind === 'passage' ? o : { ...o, side: q.side }; });
const trapList = [...traps.slice(0, first).filter(q => !q.given), ...below, ...fill].map(q => ({ ...entry(q, { kind: q.kind }), side: q.side }));
fs.writeFileSync(new URL('src/drive/chase/sites.js', root), `// Made by tools/traps.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL); do not edit.\nexport const MORE_TRAPS = [\n${trapList.map(plain).join('\n')}\n];\nexport const MORE_HIDEOUTS = [\n${hideList.map(plain).join('\n')}\n];\n`);
console.log(`${traps.length + below.length} traps (${TRAPS.length} by hand, ${real} real petrol stations, ${below.length} in trenches):`, Object.entries(uses).map(([k, n]) => `${n} ${k}`).join(', ')); console.log(`within ${REACH} m of one: ${(was * 100).toFixed(0)} % of the main roads with those alone, ${(is * 100).toFixed(0)} % with those placed for the whole city, ${(spread([...traps], [], { rank: MAIN, reach: REACH, share: 1, apart: APART })[1] * 100).toFixed(0)} % with ${fill.length} more for the neighbourhoods that had few`);
console.log(`${hides.length} hideouts (${HIDEOUTS.length} by hand):`, Object.entries(hideList.reduce((n, q) => ({ ...n, [q.kind]: (n[q.kind] ?? 0) + 1 }), {})).map(([k, n]) => `${n} ${k}`).join(', '), `; within ${HIDE.reach} m of one: ${(hid * 100).toFixed(0)} % of all streets with the car washes, ${(hidden * 100).toFixed(0)} % with all; to choose from: ${parks.length} car parks, ${shops.length} workshops, ${quiet.length} passages`);
