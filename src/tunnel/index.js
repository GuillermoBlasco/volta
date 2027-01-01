import { H, FLAT } from '../land.js';
import { Room } from '../drive/room.js';
import { SIZE, related } from './bore.js';
import { findBores } from './find.js';
import { open, roof, sink, RAMPS } from './cut.js';
import { mediansOf } from './median.js';
import { buildBore, materials } from './build.js';

/** Vehicles that start in one bore: MANY, more in a long one. FAR: from there on nobody sees one of them come. */
const MANY = 4, FAR = 300, REACH = 340;
const RIM = 1.5, UNDER = 2, BEHIND = 12, SEEN = 900, HEAD = .4, DUSK = 14, LAMP = [1, .83, .6], AMBER = [1, .66, .36], NOBODY = { v: [], types: [], loose: [], racers: [], police: [] };

class Inside {
  constructor(kin) { this.w = kin.flatMap(b => b.walls(b.drive)); this.solid = { near: (x, z, r) => this.near(x, z, r) }; this.posts = { near: () => [] }; }
  near(x, z, r) { const L = []; this.w.forEach(([a, b, c, d], i) => { if (Math.min(a, c) < x + r && Math.max(a, c) > x - r && Math.min(b, d) < z + r && Math.max(b, d) > z - r) L.push(i); }); return L; }
  side(i) { return this.w[i]; }
  bumpPosts() { return null; }
  /** Pushes p out of the walls. */
  resolve(p, r) { for (const i of this.near(p.x, p.z, r)) { const [a, b, c, d] = this.w[i], dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((p.x - a) * dx + (p.z - b) * dz) / (dx * dx + dz * dz || 1))), ex = p.x - a - dx * t, ez = p.z - b - dz * t, l = Math.hypot(ex, ez); if (l < r && l > 1e-4) { p.x += ex / l * (r - l); p.z += ez / l * (r - l); } } return null; }
}

export class Tunnels {
  /** Has to be made after the land is there and before the first cell is built, because the cells leave the cuttings out. */
  constructor(scene, streets, noise) {
    this.s = streets; this.on = null; this.at = 0; this.last = null; this.looks = null; const { bores, shut } = FLAT ? { bores: [], shut: new Set() } : findBores(streets, H); this.bores = bores; streets.shut = shut; streets.mouths = new Set(); streets.tunnels = this; if (!bores.length) return;
    this.M = materials(noise); const wall = q => streets.wall(...q);
    bores.flatMap(b => b.cuts.map(({ a: s, b: e }) => [...b.at(s), ...b.at(e)])).forEach((r, i) => RAMPS.value[i]?.set(...r));
    const medians = mediansOf(bores); for (const m of medians) { sink(m, H); for (const r of [m.head, m.mouth]) wall([...r.a, ...r.c]); }
    const made = new Map(); for (const b of bores) { const k = b.kin.map(o => o.id).join(); if (!made.has(k)) { const M = new Inside(b.kin); made.set(k, { inside: M, room: new Room(M, NOBODY) }); } Object.assign(b, made.get(k)); }
    for (const b of bores) {
      const out = b.half + SIZE.wall; open(b.holes()); roof(b); b.group = buildBore(b, this.M, H, medians.filter(m => m.b === b), bores.some(o => o.beside === b.id)); scene.add(b.group);
      for (const [a, e] of b.ends) { for (const q of b.sides(a, e)) wall(q); const mouth = a ? b.long : 0, head = a ? b.b : b.a; wall([...b.at(head, -out), ...b.at(head, out)]); for (const k of [-1, 1]) wall([...b.at(mouth, k * b.half), ...b.at(mouth, k * out)]); streets.mouths.add(wall([...b.at(mouth, -b.half), ...b.at(mouth, b.half)])); }
      for (const g of b.sky) { for (const q of b.sides(g.a, g.b)) wall(q); for (const s of [g.a, g.b]) wall([...b.at(s, -out), ...b.at(s, out)]); }
    }
  }
  /** Is the car so far in that nothing above touches it, and it nothing above? */
  get below() { return !!this.on && this.at > UNDER && this.at < this.on.long - UNDER; }
  /** How dark it is round the car, 0 to 1. */
  get dark() { const b = this.on; if (!b || !b.roofed(this.at)) return 0; const [p, q] = b.cover(this.at); return Math.min(1, Math.min(this.at - p, q - this.at) / DUSK); }
  /** Which of the bores that hang together with b holds x, z: { b, f }. It stays b until the place lies beside its road and on that of another. */
  #where(b, x, z) { const f = b.find(x, z, b.half + 3); if (b.kin.length > 1 && (!f || Math.abs(f.off) > b.half)) for (const o of b.kin) { const q = o !== b && o.find(x, z, o.half); if (q && q.s > -RIM && q.s < o.long + RIM) return { b: o, f: q }; } return { b, f }; }
  /** Before each step of the car. It comes in only through a mouth: over the roof it stays in the street. */
  step(drive) {
    const c = drive.body; if (this.looks !== drive.looks) { if (this.looks?.under) this.looks.under.deep = false; this.looks = drive.looks; } if (this.looks?.under) this.looks.under.deep = true; drive.under.deep = true; if (this.car !== c) { this.#mark(this.car, null); this.car = c; }
    if (this.on) { const { b, f } = this.#where(this.on, c.x, c.z); if (this.on !== b) this.on = this.last = b; if (f && f.s > -RIM - .5 && f.s < this.on.long + RIM + .5) this.at = f.s; else this.on = null; }
    if (!this.on) for (const b of this.bores) { const f = b.find(c.x, c.z, b.half - .2); if (f && b.ends.some(([p, q]) => f.s > (p || -RIM) && f.s < (p ? b.long + RIM : q))) { this.on = this.last = b; this.at = f.s; if (drive.selfDrive.active) drive.selfDrive.stop('You have control', 'Self-drive does not know the tunnel.'); break; } }
    if (this.last && !this.on) { const f = this.last.find(c.x, c.z, 9); if (!f || f.s < -BEHIND || f.s > this.last.long + BEHIND) this.last = null; } drive.view.den = this.last; this.#mark(c, this.on, this.at);
  }
  #mark(o, b, s) { if (!o) return; o.bore = b ?? null; o.below = !!b && s > UNDER && s < b.long - UNDER; }
  /** The same for a car knocked loose: it rolls on in its bore until it is out of it. */
  follow(o) { if (!o.bore) return; const { b, f } = this.#where(o.bore, o.x, o.z), on = f && f.s > -RIM && f.s < b.long + RIM; this.#mark(o, on ? b : null, f?.s); }
  /** Height of the road of bore b under x, z over the flat town. */
  depth(b, x, z) { const f = b.find(x, z, b.half + 3); return f && f.s >= 0 && f.s <= b.long ? b.height(f.s, f.off) - H(x, z) : 0; }
  /** A place under a roof for one more of the cars, where nobody sees it come: { e, s, x, z, dx, dz }, or null. a, b: two throws of the dice. eye: the player's car. */
  place(cars, a, b, eye, x, z) {
    const near = this.bores.filter(({ box: [x0, z0, x1, z1] }) => x > x0 - 340 && x < x1 + 340 && z > z0 - 340 && z < z1 + 340), o = near[Math.floor(a * near.length)];
    const hers = related(o, eye?.bore); if (!o || hers && o.long < 2 * FAR) return null;
    let count = 0; const many = Math.max(MANY, Math.floor(o.long / 170));
    for (const v of cars) if (related(v.bore, o) && ++count >= many) return null;
    const S = this.s, e = o.edge, L = S.len[e], far = q => Math.hypot(q[0] - x, q[1] - z), at = o.find(x, z, Infinity)?.s ?? (far(o.p[0]) < far(o.p.at(-1)) ? 0 : L), from = Math.max(.1 * L, at - REACH), to = Math.min(.9 * L, at + REACH), s = from + (to - from) * b, q = S.at(e, s); /* high over the middle of a long one nobody misses them */ return to < from || o.sky.length && !o.roofed(o.find(q.x, q.z)?.s ?? 0) || !hers && at > REACH && at < L - REACH || hers && Math.hypot(q.x - x, q.z - z) < FAR ? null : { e, s, ...q };
  }
  /** Puts a vehicle of the traffic on the road of its bore, if its street leads into one. half: metres from its middle to an axle. */
  sink(v, half) {
    let b = this.s.bores.get(v.e); if (!b) { if (v.bore) { this.#mark(v, null); v.y = v.pitch = 0; } return; }
    let f; if (this.s.links.some(l => l.edge === v.e)) { /* from one slip road into the next */ ({ b, f } = this.#where(related(v.bore, b) ? v.bore : b, v.x, v.z)); } else f = b.find(v.x, v.z, b.half + 3); const fx = Math.sin(v.yaw) * half, fz = -Math.cos(v.yaw) * half, at = (x, z) => this.depth(b, x, z) + H(x, z), y0 = at(v.x - fx, v.z - fz), y1 = at(v.x + fx, v.z + fz); this.#mark(v, b, f?.s ?? -1); v.y = (y0 + y1) / 2 - H(v.x, v.z); v.pitch = (y1 - y0) / (2 * half); v.steep = f ? b.slope(f.s) * Math.cos(v.yaw - b.yaw(f.s)) : 0;
  }
  /** The car goes somewhere else, or she gets out of it. */
  forget(view) { this.on = this.last = null; this.#mark(this.car, null); if (view) view.den = null; }
  /** Height of the road under x, z over the flat town, for the car that is in a bore; null in the street. */
  height(x, z) { const f = this.on?.find(x, z); return f && f.s >= 0 && f.s <= this.on.long ? this.on.height(f.s, f.off) - H(x, z) : null; }
  /** The land over x, z, for the car that is in a bore; null in the street. */
  land(x, z) { return this.on ? H(x, z) : null; }
  /** How steeply the road rises the way the car looks. */
  climb(c) { const y = this.on.yaw(this.at); return this.on.slope(this.at) * Math.cos(c.yaw - y); }
  /** Back into the middle of the bore: { x, z, yaw }. */
  back(c) { const b = this.on, y = b.yaw(this.at), [x, z] = b.at(this.at); return { x, z, yaw: Math.cos(c.yaw - y) < 0 ? y + Math.PI : y }; }
  /** The highest an eye at x, z may be under this roof, over the flat town at the car; it comes down before it gets there. land: the ground at the car. */
  static under(b, x, z, land) { let f = b.find(x, z, b.half + 2); if (b.kin.length > 1 && (!f || Math.abs(f.off) > b.half)) for (const o of b.kin) { const q = o.find(x, z, o.half); if (q) { b = o; f = q; } } if (!f) return Infinity; const [p, q] = b.cover(f.s), s = Math.max(p, Math.min(q, f.s)); return b.floor(s) + SIZE.clear - HEAD + Math.abs(f.s - s) * .3 - land; }
  #shine(lamp) {
    const { uBeam, uBeamAt, uBeamTo, uBeamIs } = this.M.light, on = lamp && this.last && lamp.intensity > 0; uBeam.value.setRGB(0, 0, 0); if (!on) return;
    lamp.updateWorldMatrix(true, false); lamp.target.updateWorldMatrix(true, false); const a = uBeamAt.value.setFromMatrixPosition(lamp.matrixWorld), t = uBeamTo.value.setFromMatrixPosition(lamp.target.matrixWorld); t.sub(a).normalize(); a.y += H(this.car.x, this.car.z); uBeam.value.copy(lamp.color).multiplyScalar(lamp.intensity / Math.PI); uBeamIs.value.set(Math.cos(lamp.angle), Math.cos(lamp.angle * (1 - lamp.penumbra)), lamp.decay, lamp.distance);
  }
  /** Once a frame: which bores are drawn, how their lamps look to the eye of the hour, and where no rain falls. */
  draw(camera, sky, exposure, lamp) {
    if (!this.bores.length) return; this.#shine(lamp); const { x, z } = camera.position; for (const b of this.bores) { const [x0, z0, x1, z1] = b.own, all = related(this.last, b) || related(this.guest, b); b.group.visible = all || Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < SEEN; for (const m of b.group.userData.hidden) m.visible = all; for (const m of b.group.userData.ends) m.visible = !all; }
    const { uLamp, uSky } = this.M.light, g = .42 / exposure; for (const [u, c] of [[uLamp, LAMP], [this.M.amberLight, AMBER]]) u.value.setRGB(c[0] * g, c[1] * g, c[2] * g); uSky.value.copy(sky.hemi.color).multiplyScalar(sky.scene.environmentIntensity);
    const b = this.guest || this.on, s = this.guest ? b.find(x, z, b.half + 3)?.s ?? -1 : this.at, roof = b && b.roofed(s); if (roof) { const [p, q] = b.cover(s), m = Math.min(40, s - p + 4, q - s + 4), [mx, mz] = b.at(s), [dx, dz] = [Math.sin(b.yaw(s)), -Math.cos(b.yaw(s))]; sky.rain.shelter([mx, mz], [mx + dx * m, mz + dz * m], [mx - dz * 6, mz + dx * 6]); } else if (this.dry) sky.rain.shelter(); this.dry = roof;
  }
}
