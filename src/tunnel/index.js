import { H, FLAT } from '../land.js';
import { Room } from '../drive/room.js';
import { SIZE, related } from './bore.js';
import { findBores } from './find.js';
import { open, roof, sink, RAMPS } from './cut.js';
import { mediansOf } from './median.js';
import { buildBore, materials } from './build.js';

/** Vehicles that start in one bore: MANY, more in a long one. FAR: from there on nobody sees one of them come. */
const MANY = 4, FAR = 300, REACH = 340;
/** NEARBY: metres beside a bore in which the walls of another still count, STOREY: how much higher or lower its road may lie for that. SEEN: metres at which a bore is drawn; SOON: at which it is built, one at a time and SLICE milliseconds a picture; GONE: at which its shapes are let go again. STRAIGHT: metres of an open stretch that the far landscape takes for straight; UNSEEN: how far under a roof a car may appear. */
const NEARBY = 9, STOREY = 3, RIM = 1.5, UNDER = 2, BEHIND = 12, SLICE = 4, CLOSE = 250, SEEN = 900, SOON = 1300, GONE = 2500, STRAIGHT = 80, UNSEEN = 12, HEAD = .4, DUSK = 14, LAMP = [1, .83, .6], AMBER = [1, .66, .36], NOBODY = { v: [], types: [], loose: [], racers: [], police: [] };

/** The walls that whoever drives in bore b can touch: its own, and those of the bores that hang together with it where they lie beside it at the same height. */
class Inside {
  constructor(b) { this.w = b.kin.flatMap(o => o === b ? b.walls(b.drive) : o.walls(o.drive).filter(([x, z, u, w, y]) => { const f = b.find((x + u) / 2, (z + w) / 2, b.half + NEARBY); return f && Math.abs(y - b.floor(Math.max(0, Math.min(b.long, f.s)))) < STOREY; })); this.solid = { near: (x, z, r) => this.near(x, z, r) }; this.posts = { near: () => [] }; }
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
    this.ramps = bores.flatMap(b => b.cuts.flatMap(({ from, to }) => { const n = Math.ceil((to - from) / STRAIGHT), at = i => b.at(from + (to - from) * i / n); return Array.from({ length: n }, (_, i) => [...at(i), ...at(i + 1)]); }));
    const medians = mediansOf(bores); this.palms = medians.flatMap(m => m.look === 'ring' ? m.palms() : []); for (const m of medians) { sink(m, H); for (const r of [m.rows[0], m.rows.at(-1)]) wall([...r.a, ...r.c]); }
    for (const b of bores) { b.inside = new Inside(b); b.room = new Room(b.inside, NOBODY); }
    /** One bore with each kind of lamp. They are there from the start, so that their materials are made ready with the rest of the town: without them nobody sees a wall for the first seconds inside. */
    const early = this.early = [bores[0], bores.find(b => b.lamps === 'amber')];
    for (const b of bores) {
      const out = b.half + SIZE.wall; open(b.holes()); roof(b); b.group = null; b.make = () => buildBore(b, this.M, H, medians.filter(m => m.b === b), medians.filter(m => m.b === b || m.mate === b).map(m => [...m.along(b), m.side(b)])); b.build = (ms = Infinity) => { const made = b.making ??= b.make(), until = performance.now() + ms; let step; do step = made.next(); while (!step.done && performance.now() < until); if (step.done) { b.making = null; scene.add(b.group = step.value); b.fresh = [...b.group.children]; b.sent = []; } };
      if (early.includes(b)) b.build();
      for (const [a, e] of b.ends) { for (const q of b.sides(out, a, e)) wall(q); const mouth = a ? b.long : 0, head = a || e; if (Math.abs(b.cover(head)) < .01) wall([...b.at(head, -out), ...b.at(head, out)]); if (!b.mouths.includes(mouth)) continue; for (const k of [-1, 1]) wall([...b.at(mouth, k * b.half), ...b.at(mouth, k * out)]); streets.mouths.add(wall([...b.at(mouth, -b.half), ...b.at(mouth, b.half)])); }
      for (const { rows } of b.cuts.slice(b.ends.length)) { for (const k of ['l', 'r']) for (let i = 1; i < rows.length; i++) wall([...b.at(rows[i - 1].s, rows[i - 1][k]), ...b.at(rows[i].s, rows[i][k])]); for (const q of [rows[0], rows.at(-1)]) if (Math.abs(b.cover(q.s)) < .01) wall([...b.at(q.s, q.l), ...b.at(q.s, q.r)]); }
    }
  }
  /** Is the car so far in that nothing above touches it, and it nothing above? */
  get below() { return !!this.on && this.on.sunk(this.at, UNDER); }
  /** How dark it is round the car, 0 to 1. */
  get dark() { const b = this.on; return b && b.roofed(this.at) ? Math.min(1, b.cover(this.at) / DUSK) : 0; }
  /** Which of the bores that hang together with b holds x, z: { b, f }. It stays b until the place lies beside its road and on that of another. */
  #where(b, x, z) { const f = b.find(x, z, b.half + 3), on = f && this.#beyond(b, f.s, x, z); if (on) return on; if (b.kin.length > 1 && (!f || Math.abs(f.off) > b.half)) for (const o of b.kin) { const q = o !== b && o.find(x, z, o.half); if (q && q.s > -RIM && q.s < o.long + RIM) return { b: o, f: q }; } return { b, f }; }
  /** The bore in which the road of b goes on below the ground where s lies behind one of its ends: { b, f }, or null. */
  #beyond(b, s, x, z) { if (s < 0 ? b.low[0] === null : s <= b.long || b.low[1] === null) return null; for (const o of this.bores) { if (o === b || o.main || o.low[0] === null && o.low[1] === null) continue; const f = o.find(x, z, o.half + 1); if (f && f.s > -.5 && f.s < o.long + .5) return { b: o, f }; } return null; }
  /** Before each step of the car. It comes in only through a mouth: over the roof it stays in the street. */
  step(drive) {
    const c = drive.body; if (this.looks !== drive.looks) { if (this.looks?.under) this.looks.under.deep = false; this.looks = drive.looks; } if (this.looks?.under) this.looks.under.deep = true; drive.under.deep = true; if (this.car !== c) { this.#mark(this.car, null); this.car = c; }
    if (this.on) { const { b, f } = this.#where(this.on, c.x, c.z); if (this.on !== b) this.on = this.last = b; if (f && f.s > -RIM - .5 && f.s < this.on.long + RIM + .5) this.at = f.s; else this.on = null; }
    if (!this.on) for (const b of this.bores) { const f = b.find(c.x, c.z, b.half - .2); if (f && b.ends.some(([p, q]) => f.s > (p || -RIM) && f.s < (p ? b.long + RIM : q))) { this.on = this.last = b; this.at = f.s; if (drive.selfDrive.active) drive.selfDrive.stop('You have control', 'Self-drive does not know the tunnel.'); break; } }
    if (this.last && !this.on) { const f = this.last.find(c.x, c.z, 9); if (!f || f.s < -BEHIND || f.s > this.last.long + BEHIND) this.last = null; } drive.view.den = this.last; this.#mark(c, this.on, this.at);
  }
  /** Before each step of a car that somebody of the game drives: it goes in and out through the mouths like the player's (`step`). */
  ride(o) {
    if (o.bore) { const { b, f } = this.#where(o.bore, o.x, o.z); if (f && f.s > -RIM - .5 && f.s < b.long + RIM + .5) return this.#mark(o, b, o.along = f.s); this.#mark(o, null); }
    for (const b of this.bores) { const [x0, z0, x1, z1] = b.box; if (o.x < x0 || o.z < z0 || o.x > x1 || o.z > z1) continue; const f = b.find(o.x, o.z, b.half - .2); if (f && b.ends.some(([p, q]) => f.s > (p || -RIM) && f.s < (p ? b.long + RIM : q))) return this.#mark(o, b, o.along = f.s); }
  }
  /** Is there a tunnel under x, z, or the trench where its road lies open? beside: how many metres from its walls still count; only: 'open' for the trenches alone. */
  hollow(x, z, beside = .6, only) {
    return this.bores.some(b => {
      const f = b.find(x, z, b.half + beside); if (!f || f.s < -beside || f.s > b.long + beside) return false; if (only !== 'open') return true;
      return [-beside, 0, beside].some(d => { const sky = b.sky(Math.max(0, Math.min(b.long, f.s + d))); return sky && f.off > sky[0] - beside && f.off < sky[1] + beside; });
    });
  }
  /** Puts such a car into bore b where it is; null: into the street. */
  put(o, b) { this.#mark(o, b, o.along = b ? b.find(o.x, o.z, b.half + 3)?.s ?? 0 : 0); o.fresh = true; }
  /** How steeply the road of its bore rises the way it looks. */
  rise(o) { return o.bore.slope(o.along) * Math.cos(o.yaw - o.bore.yaw(o.along)); }
  #mark(o, b, s) { if (!o) return; o.bore = b ?? null; o.below = !!b && b.sunk(s, UNDER); o.level = b ? b.floor(s) : 0; }
  /** The same for a car knocked loose: it rolls on in its bore until it is out of it. */
  follow(o) { if (!o.bore) return; const { b, f } = this.#where(o.bore, o.x, o.z); if (f && f.s > -RIM && f.s < b.long + RIM) return this.#mark(o, b, f.s); this.#mark(o, null); this.ride(o); }
  /** Height of the road of bore b under x, z over the flat town. */
  depth(b, x, z) { const f = b.find(x, z, b.half + 3); return f && b.holds(f.s) ? b.height(f.s, f.off) - H(x, z) : 0; }
  /** A place under a roof for one more of the cars, where nobody sees it come: { e, s, x, z, dx, dz }, or null. a, b: two throws of the dice. eye: the player's car. */
  place(cars, a, b, eye, x, z) {
    const near = this.bores.filter(({ box: [x0, z0, x1, z1] }) => x > x0 - 340 && x < x1 + 340 && z > z0 - 340 && z < z1 + 340), o = near[Math.floor(a * near.length)];
    const hers = related(o, eye?.bore); if (!o || hers && o.long < 2 * FAR) return null;
    let count = 0; const many = Math.max(MANY, Math.floor(o.long / 170));
    for (const v of cars) if (v.bore?.trunk === o.trunk && ++count >= many) return null;
    const S = this.s, e = o.edge, L = S.len[e], far = q => Math.hypot(q[0] - x, q[1] - z), at = o.find(x, z, Infinity)?.s ?? (far(o.p[0]) < far(o.p.at(-1)) ? 0 : L), from = Math.max(.1 * L, at - REACH), to = Math.min(.9 * L, at + REACH), s = from + (to - from) * b, q = S.at(e, s); /* high over the middle of a long one nobody misses them */ return to < from || !(o.cover(o.find(q.x, q.z)?.s ?? 0) > UNSEEN) || !hers && at > REACH && at < L - REACH || hers && Math.hypot(q.x - x, q.z - z) < FAR ? null : { e, s, ...q };
  }
  /** Puts a vehicle of the traffic on the road of its bore, if its street leads into one. half: metres from its middle to an axle; led: the only bores it takes, for a bus. */
  sink(v, half, led) {
    const two = this.s.twice.get(v.e); let b = this.s.bores.get(v.e); if (two && !(b.find(v.x, v.z, b.half + 3)?.s <= b.long)) b = two; if (!b || led && !led.has(b)) { if (v.bore) { this.#mark(v, null); v.y = v.pitch = 0; } return; }
    let f; if (this.s.links.some(l => l.edge === v.e)) { /* from one slip road into the next */ ({ b, f } = this.#where(related(v.bore, b) ? v.bore : b, v.x, v.z)); } else f = b.find(v.x, v.z, b.half + 3); const fx = Math.sin(v.yaw) * half, fz = -Math.cos(v.yaw) * half, at = (x, z) => this.depth(b, x, z) + H(x, z), y0 = at(v.x - fx, v.z - fz), y1 = at(v.x + fx, v.z + fz); this.#mark(v, b, f?.s ?? -1); v.y = (y0 + y1) / 2 - H(v.x, v.z); v.pitch = (y1 - y0) / (2 * half); v.steep = f ? b.slope(f.s) * Math.cos(v.yaw - b.yaw(f.s)) : 0;
  }
  /** The car goes somewhere else, or she gets out of it. */
  forget(view) { this.on = this.last = null; this.#mark(this.car, null); if (view) view.den = null; }
  /** Height of the road under x, z over the flat town, for the car that is in a bore; null in the street. */
  height(x, z) { const f = this.on?.find(x, z); return f && this.on.holds(f.s) ? this.on.height(f.s, f.off) - H(x, z) : null; }
  /** The land over x, z, for the car that is in a bore; null in the street. */
  land(x, z) { return this.on ? H(x, z) : null; }
  /** How steeply the road rises the way the car looks. */
  climb(c) { const y = this.on.yaw(this.at); return this.on.slope(this.at) * Math.cos(c.yaw - y); }
  /** Back into the middle of the bore: { x, z, yaw }. */
  back(c) { const b = this.on, y = b.yaw(this.at), [x, z] = b.at(this.at); return { x, z, yaw: Math.cos(c.yaw - y) < 0 ? y + Math.PI : y }; }
  /** The highest an eye at x, z may be under this roof, over the flat town at the car; it comes down before it gets there. land: the ground at the car. */
  static under(b, x, z, land) { let f = b.find(x, z, b.half + 2); if (b.kin.length > 1 && (!f || Math.abs(f.off) > b.half)) for (const o of b.kin) { const q = o.find(x, z, o.half); if (q) { b = o; f = q; } } if (!f) return Infinity; const s = b.roof(f.s); return b.floor(s) + SIZE.clear - HEAD + Math.abs(f.s - s) * .3 - land; }
  #shine(lamp) {
    const { uBeam, uBeamAt, uBeamTo, uBeamIs } = this.M.light, on = lamp && this.last && lamp.intensity > 0; uBeam.value.setRGB(0, 0, 0); if (!on) return;
    lamp.updateWorldMatrix(true, false); lamp.target.updateWorldMatrix(true, false); const a = uBeamAt.value.setFromMatrixPosition(lamp.matrixWorld), t = uBeamTo.value.setFromMatrixPosition(lamp.target.matrixWorld); t.sub(a).normalize(); a.y += H(this.car.x, this.car.z); uBeam.value.copy(lamp.color).multiplyScalar(lamp.intensity / Math.PI); uBeamIs.value.set(Math.cos(lamp.angle), Math.cos(lamp.angle * (1 - lamp.penumbra)), lamp.decay, lamp.distance);
  }
  /** The ramps nearest to x, z for the shaders, looked for again after every 60 metres. */
  #ramps(x, z) {
    if (this.ramped && Math.hypot(x - this.ramped[0], z - this.ramped[1]) < 60) return; this.ramped = [x, z];
    const far = r => Math.hypot(r[0] - x, r[1] - z), L = this.ramps.length > RAMPS.value.length ? [...this.ramps].sort((a, b) => far(a) - far(b)) : this.ramps; RAMPS.value.forEach((v, i) => L[i] && v.set(...L[i]));
  }
  /** Shows the pieces of a new bore one a picture, so that the graphics card does not get them all at once; all of them if it is CLOSE. Each is sent there even if it is out of sight. */
  #show(b, d) {
    const { hidden, ends } = b.group.userData, next = d < CLOSE ? b.fresh.splice(0) : b.fresh.splice(-1); for (const m of b.sent) m.frustumCulled = true; b.sent = next;
    for (const m of next) { m.frustumCulled = false; if (!hidden.includes(m) && !ends.includes(m)) m.visible = true; } for (const m of b.fresh) m.visible = false;
  }
  /** Once a frame: which bores are drawn, how their lamps look to the eye of the hour, and where no rain falls. */
  draw(camera, sky, exposure, lamp) {
    if (!this.bores.length) return; this.#shine(lamp); const { x, z } = camera.position; this.#ramps(x, z); let built = false; for (const b of this.bores) { const d = b.away(x, z); if (!b.group) { if (d > SOON || built && d > SEEN) continue; b.build(d > SEEN ? SLICE : Infinity); built = true; if (!b.group) continue; } else if (d > GONE && !this.early.includes(b)) { b.group.removeFromParent(); for (const m of b.group.children) m.geometry.dispose(); b.group = null; continue; } b.group.visible = d < SEEN; if (!b.group.visible) continue; const all = related(this.last, b) || related(this.guest, b); for (const m of b.group.userData.hidden) m.visible = all; for (const m of b.group.userData.ends) m.visible = !all; if (b.fresh.length || b.sent.length) this.#show(b, d); }
    const { uLamp, uSky } = this.M.light, g = .42 / exposure; for (const [u, c] of [[uLamp, LAMP], [this.M.amberLight, AMBER]]) u.value.setRGB(c[0] * g, c[1] * g, c[2] * g); uSky.value.copy(sky.hemi.color).multiplyScalar(sky.scene.environmentIntensity);
    const b = this.guest || this.on, s = this.guest ? b.find(x, z, b.half + 3)?.s ?? -1 : this.at, roof = b && b.roofed(s); if (roof) { const m = Math.min(40, b.cover(s) + 4), [mx, mz] = b.at(s), [dx, dz] = [Math.sin(b.yaw(s)), -Math.cos(b.yaw(s))]; sky.rain.shelter([mx, mz], [mx + dx * m, mz + dz * m], [mx - dz * 6, mz + dx * 6]); } else if (this.dry) sky.rain.shelter(); this.dry = roof;
  }
}
