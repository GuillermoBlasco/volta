import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../serve.mjs';
import { project } from '../../src/city.js';
import { heading, lie } from '../../src/port/moor.js';

/** Puts a boat into every berth that has one: node tools/port/place.mjs. Named yachts first, where they were seen; then boats of the size and kind the orthophoto shows; then a believable rest. */
const DATA = path.join(ROOT, 'public/data/port'), MODELS = path.join(ROOT, 'src/models');
const SPARE = .25, STRETCH = .07, FILLED = .86;
const HULLS = [0xffffff, 0xffffff, 0xffffff, 0xf4f1e6, 0xf4f1e6, 0xe4e8ea, 0x1d2f4d, 0x14243c, 0x2b2f33, 0x7d1f22, 0x9fb4be];

const read = name => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
const chance = (text, salt = 0) => {
  let h = 2166136261 ^ salt;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** Every boat model with `meta.hull`, by id. */
async function models() {
  const found = new Map();
  for (const file of fs.readdirSync(MODELS)) {
    if (!file.endsWith('.js') || file.startsWith('_') || file === 'index.js') continue;
    if (!/hull\s*:/.test(fs.readFileSync(path.join(MODELS, file), 'utf8'))) continue;
    const { meta } = await import(path.join(MODELS, file));
    if (meta?.kind === 'boat' && meta.hull) found.set(meta.id, meta);
  }
  return found;
}

/** The outline of a hull seen from above, a box that narrows to the bow, with room for a fender round it. */
function outline({ x, z, bearing }, length, beam) {
  const { ahead, right } = heading(bearing), b = beam / 2 + SPARE, l = length / 2 + SPARE;
  return [[-b, l], [b, l], [b, -l * .3], [b * .3, -l], [-b * .3, -l], [-b, -l * .3]]
    .map(([across, aft]) => [x + right[0] * across - ahead[0] * aft, z + right[1] * across - ahead[1] * aft]);
}

/** Do two convex outlines overlap? */
function touch(a, b) {
  for (const [ring, other] of [[a, b], [b, a]]) {
    for (let i = 0; i < ring.length; i++) {
      const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length], nx = z2 - z1, nz = x1 - x2;
      const reach = list => list.map(([x, z]) => x * nx + z * nz), p = reach(ring), q = reach(other);
      if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false;
    }
  }
  return true;
}

const kindOf = meta => meta.hull.type ?? (/sail|sloop|ketch|veler/i.test(meta.id) ? 'sail' : /cat(amaran)?/i.test(meta.id) ? 'catamaran' : /fish|llaut|barca|trawler/i.test(meta.id) ? 'fishing' : 'motor');

const catalogue = await models();
const { berths } = read('berths.json');
const fleet = fs.existsSync(path.join(DATA, 'fleet.json')) ? read('fleet.json').vessels : [];
const common = [...catalogue.values()].filter(meta => !meta.vessel);
const portraits = new Map([...catalogue.values()].filter(meta => meta.vessel).map(meta => [meta.vessel, meta]));

const placed = [], taken = new Set(), notes = [];

function put(berth, meta, scale, extra) {
  const length = meta.hull.length * scale, beam = meta.hull.beam * scale, at = lie(berth, length, beam), ring = outline(at, length, beam);
  if (placed.some(p => Math.hypot(p.at.x - at.x, p.at.z - at.z) < (p.length + length) / 2 + 2 && touch(p.ring, ring))) return false;
  placed.push({ at, ring, length, model: meta.id, entry: {
    id: berth.id, model: meta.id, x: +at.x.toFixed(2), z: +at.z.toFixed(2), bearing: +at.bearing.toFixed(1), scale: +scale.toFixed(3),
    edge: [+berth.x.toFixed(2), +berth.z.toFixed(2)], deck: berth.deck, mooring: berth.mooring, ...(berth.side && { side: berth.side }), ...(berth.bowIn && { bowIn: true }), ...extra,
  } });
  taken.add(berth.id);
  return true;
}

/** The free berth where a named yacht was seen, or the tightest one of that marina that holds it. */
function berthFor(vessel, meta) {
  const seen = vessel.observed, free = berths.filter(b => !taken.has(b.id) && b.marina === seen.marina && b.length >= meta.hull.length * .97 && b.beam >= meta.hull.beam * .97);
  const named = free.find(b => b.id === seen.berth);
  if (named) return [named, 'berth'];
  if (seen.lat != null) {
    const [x, z] = project(seen.lat, seen.lon), middle = b => lie(b, meta.hull.length, meta.hull.beam);
    const [near] = free.map(b => [Math.hypot(middle(b).x - x, middle(b).z - z), b]).sort((a, b) => a[0] - b[0]);
    if (near && near[0] < 60) return [near[1], 'position'];
  }
  const [tight] = free.sort((a, b) => a.length - b.length);
  return [tight, 'marina'];
}

for (const vessel of [...fleet].sort((a, b) => b.length - a.length)) {
  const meta = portraits.get(vessel.id);
  if (!meta || !vessel.observed) continue;
  const [berth, known] = berthFor(vessel, meta);
  const done = berth && put(berth, meta, 1, { verified: true, vessel: vessel.id, name: vessel.name, known, observed: vessel.observed.date, confidence: vessel.observed.confidence });
  if (!done) notes.push(`${vessel.name}: no free berth of ${meta.hull.length} x ${meta.hull.beam} m in ${vessel.observed.marina}`);
}

let empty = 0;
for (const berth of [...berths].sort((a, b) => b.length - a.length)) {
  if (taken.has(berth.id)) continue;
  if (berth.seen === null || (berth.seen === undefined && chance(berth.id, 1) > FILLED)) { empty++; continue; }
  const want = berth.seen?.length ?? berth.length * (.72 + .24 * chance(berth.id, 2)), type = berth.seen?.type;
  const beside = placed.filter(p => Math.hypot(p.entry.edge[0] - berth.x, p.entry.edge[1] - berth.z) < 26).map(p => p.model);
  const choice = common.map(meta => {
    const { length, beam } = meta.hull, most = Math.min((berth.length + .6) / length, (berth.beam - .2) / beam);
    const scale = Math.min(most, Math.max(1 - STRETCH, Math.min(1 + STRETCH, want / length)));
    if (scale < 1 - STRETCH) return null;
    const off = Math.abs(length * scale - want) / want, repeats = beside.filter(id => id === meta.id).length;
    return { meta, scale, cost: off * 6 + (type && kindOf(meta) !== type ? 2.2 : 0) + repeats * .32 + chance(berth.id + meta.id, 3) * .9 };
  }).filter(Boolean).sort((a, b) => a.cost - b.cost);
  const extra = { verified: false, color: HULLS[Math.floor(chance(berth.id, 4) * HULLS.length)] };
  if (!choice.slice(0, 6).some(({ meta, scale }) => put(berth, meta, scale, extra))) empty++;
}

const boats = placed.map(p => p.entry).sort((a, b) => a.id < b.id ? -1 : 1);
const missing = fleet.filter(v => !boats.some(b => b.vessel === v.id)).map(v => v.id);
fs.writeFileSync(path.join(DATA, 'placements.json'), JSON.stringify({ made: new Date().toISOString().slice(0, 10), about: 'verified: a named vessel seen in that marina on the day given. Everything else is simulated from berth sizes and the orthophoto.', boats }) + '\n');
console.log(`${boats.length} boats, ${boats.filter(b => b.verified).length} of them named and seen there; ${empty} berths left empty; ${catalogue.size} models`);
for (const [id, n] of Object.entries(boats.reduce((all, b) => ({ ...all, [b.model]: (all[b.model] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(5), id);
for (const note of notes) console.log('note:', note);
if (missing.length) console.log('in the inventory but not placed:', missing.join(', '));
