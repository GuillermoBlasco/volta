import { CAT } from '../models/index.js';
import { hash } from '../data.js';
import { cellOf } from '../pack.js';
import { WATER } from '../road/water.js';
import { Kind } from './kind.js';
import { gangway, ropes } from './moor.js';
import { Rigging } from './rigging.js';

const ROPES = 85, STIR = 130, AGAIN = .3, TOGETHER = 4, MIRROR = 380, STREET = 110;

/** Rocks a moored boat: small ones quickly and a lot, large ones slowly and hardly at all. Boats side by side feel the same wave one after the other. */
function rock(boat, t) {
  const pace = 6.283 / boat.period, a = t * pace + boat.phase, b = t * pace * .62 + boat.phase * 1.7;
  boat.y = WATER + boat.heave * (Math.sin(a * .8) + .5 * Math.sin(b * 1.3));
  boat.roll = boat.lean * (Math.sin(a) + .45 * Math.sin(b + 1.1));
  boat.pitch = boat.lean * .22 * Math.sin(b + .6);
}

function middle(boats) {
  if (!boats.length) return null;
  const share = boats.reduce((sum, boat) => sum + 1 / (3 + boat.d), 0), at = axis => boats.reduce((sum, boat) => sum + boat[axis] / (3 + boat.d), 0) / share;
  return { x: at('x'), z: at('z'), count: boats.length };
}

/** The boats of the port. They come and go with the cells of the window; a model is only built when the first cell that has one is. */
export class Port {
  /** finish: the finishing pass, whose mirrors reach further while the harbour lies before the eye. lamps: the grid of all lamps, where the lit sterns of the large yachts join in. */
  constructor(scene, finish, lamps) {
    this.scene = scene;
    this.lamps = lamps;
    this.finish = finish;
    this.kinds = new Map();
    this.cells = new Map();
    this.close = [];
    /** The middle of the sailing boats close by, and how many there are; null away from them. The ears listen there for halyards. */
    this.masts = null;
    this.wait = 0;
    this.rigging = null;
  }
  /** Reads where every boat lies. Without the file the harbour stays empty. */
  async load(address = './data/port/placements.json') {
    const answer = await fetch(address).catch(() => null);
    if (!answer?.ok) {
      console.warn(`port: ${address} did not load, so the harbour has no boats; run node tools/port/place.mjs`);
      return this;
    }
    const { boats } = await answer.json();
    for (const entry of boats) {
      const hull = CAT[entry.model]?.meta.hull;
      if (!hull) continue;
      const scale = entry.scale ?? 1, beam = hull.beam * scale, length = hull.length * scale;
      const boat = {
        ...entry, scale, length, beam, y: WATER, yaw: entry.bearing * Math.PI / 180, roll: 0, pitch: 0, state: {},
        phase: (entry.x * .86 + entry.z * .51) * .16 + hash(entry.x | 0, entry.z | 0) * 1.4,
        period: 2 + beam * .32, heave: Math.max(.006, .034 - beam * .002), lean: Math.max(.0016, .021 - beam * .0017),
        ropes: ropes({ ...entry, scale }, hull, WATER), gangway: gangway({ ...entry, scale }, hull, WATER), rope: Math.floor(hash(entry.z | 0, entry.x | 0) * 97),
      };
      const key = `${cellOf(entry.x)}_${cellOf(entry.z)}`;
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push(boat);
    }
    return this;
  }
  /** All boats of one model, made when the first is needed. */
  kind(id) {
    if (!this.kinds.has(id)) this.kinds.set(id, new Kind(this.scene, id, () => { this.wait = 0; }));
    return this.kinds.get(id);
  }
  *add(cell) {
    const boats = this.cells.get(cell.key);
    if (!boats) return;
    this.rigging ??= new Rigging(this.scene);
    const lists = new Map();
    for (const boat of boats) {
      if (!lists.has(boat.model)) lists.set(boat.model, []);
      lists.get(boat.model).push(boat);
    }
    cell.moored = [];
    cell.boatLamps = boats.filter(boat => boat.length > 22 && boat.mooring !== 'free').map(boat => ({ x: boat.edge[0], z: boat.edge[1], lamp: { reach: 9 + boat.length * .12, power: 1.3 + boat.length * .018 } }));
    for (const o of cell.boatLamps) this.lamps?.add(o, o.x, o.z, o.x, o.z);
    for (const [id, list] of lists) {
      yield;
      const kind = this.kind(id);
      kind.boats.push(...list);
      cell.moored.push([kind, list]);
    }
    this.wait = 0;
  }
  *remove(cell) {
    for (const [kind, list] of cell.moored ?? []) {
      const gone = new Set(list);
      kind.boats = kind.boats.filter(boat => !gone.has(boat));
    }
    cell.moored = null;
    for (const o of cell.boatLamps ?? []) this.lamps?.take(o, o.x, o.z, o.x, o.z);
    cell.boatLamps = null;
    this.wait = 0;
  }
  /** Sorts boats into near and far now and then, and rocks those close enough for it to be seen. */
  update(dt, x, z, t) {
    if (!this.kinds.size) return;
    this.wait -= dt;
    const sort = this.wait <= 0;
    if (sort) {
      this.wait = AGAIN;
      this.close = [];
    }
    for (const kind of this.kinds.values()) {
      if (sort) {
        kind.place(x, z);
        for (const boat of kind.boats) if (boat.d < STIR + boat.length / 2) this.close.push(boat);
      }
      for (const boat of kind.stirring) rock(boat, t);
      kind.draw(t, sort);
    }
    if (sort) for (const kind of [...this.kinds.values()].filter(kind => kind.wants < Infinity).sort((a, b) => a.wants - b.wants).slice(0, TOGETHER)) kind.fetchNear();
    if (sort) this.masts = middle(this.close.filter(boat => /^(sail|catamaran)/.test(boat.model) && boat.d < 60));
    if (sort && this.finish) this.finish.mirrored = this.close.length ? MIRROR : STREET;
    if (sort) this.close = this.close.filter(boat => boat.d < ROPES + boat.length / 2).sort((a, b) => a.d - b.d);
    this.rigging?.draw(this.close);
  }
}
