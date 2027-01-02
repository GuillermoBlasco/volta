import * as THREE from 'three';
import { hurt } from '../damage.js';
import { isReady } from '../../outline.js';
import { lies } from '../../land.js';
import { KINDS, SOLID } from './trap-kinds.js';
import { shapes } from './trap-shapes.js';
import { bang, burn } from './blast.js';
import { LANE, clearing, settle, sink, world } from './kerb.js';
import { related } from '../../tunnel/bore.js';
import { CRUSH, FALL, advance, radius, release, settled } from './fall.js';
import { aim, caught } from './doom.js';
import { finish } from '../tumble.js';
import { DUST } from '../smoke.js';
import { SPARK, FLAKE } from '../bits.js';

const SEEN = 300, FORGET = 420, SPEED = 5, LIES = 75, HEAVY = 30, /** Metres beside the feet at which a car still takes them along while it is hunted, and otherwise: then it has to drive into them. */ TRIP = .9, TOUCH = -1, MANY = 24, ASTRAY = 18, AGAIN = 240;
const spread = w => (Math.random() - .5) * w;

/** Seconds until a car goes through the feet of trap p as it drives now; Infinity if it does not. */
function tripTime(p, body, trip = TRIP) {
  const x = body.x - p.x, z = body.z - p.z, deep = x * p.nx + z * p.nz, along = z * p.nx - x * p.nz, [l, d] = KINDS[p.kind].feet;
  const reach = Math.abs(body.fx * p.nx + body.fz * p.nz) * body.hl + Math.abs(body.fz * p.nx - body.fx * p.nz) * body.hw;
  let enter = 0, leave = Infinity;
  const cross = (at, v, lo, hi) => {
    if (!v) return at > lo && at < hi;
    const a = (lo - at) / v, b = (hi - at) / v;
    enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b)); return enter < leave;
  };
  return cross(along, body.vz * p.nx - body.vx * p.nz, -l - 1, l + 1) && cross(deep, body.vx * p.nx + body.vz * p.nz, -d - LANE - reach, d + trip + reach) ? enter : Infinity;
}
/** Which way along the kerb a car goes: 1 towards larger x in the frame of p, else -1. */
const heading = (p, c) => Math.sign(c.vx * p.nz - c.vz * p.nx) || 1;

/** The traps of the city: built when the player comes near, sprung once, swept up later. */
export class Traps {
  /** places: [{ id, kind, x, z, name, side }]. */
  constructor({ scene, streets, traffic, obstacles, street, sound, extras, prepare }, places) { Object.assign(this, { scene, streets, traffic, obstacles, street, sound, extras, prepare }); this.places = places; this.live = new Map(); this.used = new Map(); this.shapes = null; }
  settle() { if (this.set) return; this.set = true; this.places = this.places.filter(p => p.bore ? sink(this.streets, p) : settle(this.streets, p)); }
  /** Is it down, and not yet up again? */
  spent(p) { return (this.used.get(p.id) ?? Infinity) < AGAIN; }
  /** The one a car at body goes through now. hunted: are the police after it? */
  hit(body, hunted) { if (body.speed < SPEED) return null; for (const [p, t] of this.live) if (!t.sprung && t.home.visible && (p.in ? related(p.in, body.bore) : !body.below) && tripTime(p, body, hunted ? TRIP : TOUCH) === 0) return p; return null; }
  /** How many of the police cars it would catch if the car at body went on as it drives now. */
  forecast(p, body, units) { const delay = tripTime(p, body); return body.speed < SPEED || delay > 4 ? 0 : caught(p, KINDS[p.kind], heading(p, body), body, units, c => this.open(p, c), delay).length; }
  /** Is there no house between trap p and car c? */
  open(p, c) { return !!p.in || this.streets.clear(c.x, c.z, p.x + p.nx * LANE, p.z + p.nz * LANE); }
  /** A red triangle over each trap that is still up, while somebody can use it. */
  point(on, t) { const L = on ? [...this.live].filter(([, q]) => !q.sprung).slice(0, MANY) : []; if (!this.arrows) { if (!L.length) return; const s = new THREE.Shape([[0, -.62], [.62, .46], [-.62, .46]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }).translate(0, 0, -.06), m = lies(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .012, .006), fog: false })); m.name = 'trap arrow'; this.arrows = new THREE.InstancedMesh(g, m, MANY); this.arrows.frustumCulled = false; this.arrows.castShadow = false; this.scene.add(this.arrows); } const M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion().setFromAxisAngle(Y, t * 2.2), one = new THREE.Vector3(1.25, 1.25, 1.25); L.forEach(([p], i) => this.arrows.setMatrixAt(i, M.compose(new THREE.Vector3(p.x + p.nx * 1.1, 4.7 + (p.y ?? 0) + Math.sin(t * 3.4) * .25, p.z + p.nz * 1.1), Q, one))); this.arrows.count = L.length; this.arrows.visible = L.length > 0; this.arrows.instanceMatrix.needsUpdate = true; }

  build(p) {
    this.shapes ??= shapes(); const home = new THREE.Group(), K = KINDS[p.kind], parts = K.parts(p).map((q, i) => ({ ...q, i, p: new THREE.Vector3(...q.at), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...q.turn)), done: false, still: !!K.stays?.includes(q.shape) })), by = new Map(); home.name = 'trap ' + p.id; home.position.set(p.x, p.y ?? 0, p.z); home.rotation.y = Math.atan2(p.nx, p.nz);
    for (const q of parts) (by.get(q.shape) || by.set(q.shape, []).get(q.shape)).push(q); const meshes = [...by].map(([shape, L]) => { const [g, m] = this.shapes[shape], o = new THREE.InstancedMesh(g, m, L.length); o.frustumCulled = false; o.castShadow = shape !== 'net'; o.receiveShadow = true; home.add(o); return { o, L }; });
    const t = { home, parts, meshes, sprung: 0, t: 0, heaps: [], hits: new Set(), doom: [] }; this.place(t); this.lay(p, t, parts.filter(q => q.still && SOLID[q.shape]?.[1] > .3)); home.visible = false; Promise.resolve(this.prepare?.(home)).then(() => { this.scene.add(home); home.visible = true; }); return t;
  }
  place(t) { const M = new THREE.Matrix4(), s = new THREE.Vector3(); for (const { o, L } of t.meshes) { L.forEach((q, i) => o.setMatrixAt(i, M.compose(q.p, q.q, s.set(...q.scale)))); o.instanceMatrix.needsUpdate = true; } }


  /** Down it comes. by: the body that went through it; units: the police. Gives what there is to see: { t: seconds since then, run, doom: see caught() in doom.js }; null if it is down already. */
  spring(p, by, units = []) {
    const t = this.live.get(p); if (!t || t.sprung) return null; const K = KINDS[p.kind], run = heading(p, by); Object.assign(t, { sprung: 1, t: 0, by, run }); this.used.set(p.id, 0); for (const q of t.parts) if (!q.still) release(K.fall, q, run);
    t.doom = caught(p, K, run, by, units, c => this.open(p, c)); aim(t.doom, t.parts.filter(q => K.thrown.includes(q.shape)), K.each); for (const d of t.doom) d.u.doom = { left: d.t, at: world(p, d.x, d.z) };
    this.sound.one('crash', .8, { rate: .55, send: .5 }); this.sound.one('knock', .7, { rate: .5, send: .4 }); for (const a of [.25, .5, .8, 1.15]) this.sound.one(a > .6 ? 'crash' : 'knock', .45, { rate: .5 + a * .3, at: a, send: .5 });
    const { people } = this.traffic; if (!p.in) for (const q of people.p) { const x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z); if (l < 15 && !q.sit) this.street.bodies.start(q, 1, [-z / (l || 1), x / (l || 1)]); } return t;
  }
  /** units: police cars. tell(what, p, body): 'crushed' for each car the thing falls on. */
  step(dt, eye, tell, body) {
    this.settle(); for (const p of this.places) { const d = Math.hypot(p.x - eye.x, p.z - eye.z), t = this.live.get(p); if (!t && d < SEEN && isReady(p.x, p.z) && !this.spent(p)) { if (!p.in) clearing(this.streets, p, KINDS[p.kind].feet[0]); this.live.set(p, this.build(p)); } else if (t && d > FORGET) this.drop(p, t); } for (const [id, s] of this.used) this.used.set(id, s + dt);
    for (const [p, t] of this.live) { if (!t.sprung) continue; t.t += dt; if (t.t < 5) this.move(p, t, dt, tell, body); if (t.t > LIES && Math.hypot(p.x - eye.x, p.z - eye.z) > 60) this.drop(p, t); }
  }
  drop(p, t) { this.live.delete(p); for (const { u } of t.doom) u.doom = null; this.scene.remove(t.home); for (const { o } of t.meshes) o.dispose(); this.obstacles.heap = this.obstacles.heap.filter(q => !t.heaps.includes(q)); }
  move(p, t, dt, tell, own) {
    const K = KINDS[p.kind], W = [];
    for (const q of t.parts) {
      if (q.still) continue; if (q.done) { if (SOLID[q.shape]) W.push(q); continue; } if (t.t < q.wait) continue;
      if (advance(q, p.wide, t.run, t.t, dt)) this.landed(p, q); if (settled(q, t.t)) q.done = true; if (SOLID[q.shape] || q.v.y < -2) W.push(q);
    }
    if (K.blast) this.fire(p, t, K, dt); this.place(t); this.doom(p, t, tell); if (t.t < FALL) this.crush(p, t, W, tell, own); if (!t.lies && t.t > 3) { t.lies = true; this.lay(p, t, t.parts.filter(q => !q.still && (q.p.z > .8 || q.wheel))); }
  }
  /** It blows up, pump by pump, and then the petrol burns across the road. */
  fire(p, t, K, dt) {
    const air = this.extras()?.air, due = Math.min(3, Math.floor((t.t - K.blast) / .27) + 1); t.bangs ??= 0;
    while (t.bangs < due) { const n = t.bangs++, [x, z] = world(p, (n - 1) * 1.8 * t.run, .4 + n * .9); this.sound.one('boom', n ? .7 : 1, { rate: 1.06 - n * .1, send: .6 }); if (air) bang(air, x, 1.2, z, n === 1 ? 1.25 : .85); }
    const left = K.blast + K.burns - t.t; if (!air || left < 0) return; for (t.flames = (t.flames || 0) + dt * 52 * Math.min(1, left / 3); t.flames > 1; t.flames--) { const [x, z] = world(p, spread(4.4), -.6 + Math.random() * (p.wide + .4)); burn(air, x, z, Math.min(1, left / 4)); }
  }
  /** Each caught car meets its moment: until then the pieces meant for it follow it. */
  doom(p, t, tell) {
    for (const d of t.doom) {
      if (d.done) continue; const c = d.u.body, left = d.t - t.t, dx = c.x + c.vx * Math.max(0, left) - p.x, dz = c.z + c.vz * Math.max(0, left) - p.z, x = dx * p.nz - dz * p.nx, z = dx * p.nx + dz * p.nz; if (left > 0) { for (const [i, q] of (d.by ?? []).entries()) if (q.aim) { q.aim.x = x + (i ? (i - 1.5) * 1.6 : 0); q.aim.z = z; } continue; }
      d.done = true; d.u.doom = null; if (d.u.dead || Math.hypot(x - d.x, z - d.z) > ASTRAY) continue; hurt(c, 12, c.x, c.z); finish(c); c.vx *= .4; c.vz *= .4; c.spin += spread(6); d.u.toss((d.late ? 1.6 : 2.6) + Math.random() * 3, spread(1) < 0 ? -1 : 1); this.blow(c); t.hits.add(c); tell('crushed', p, c);
    }
  }
  /** Dust, sparks and a bang where something lands on car c. */
  blow(c) {
    this.sound.one('crash', .75, { rate: .7 + Math.random() * .3, send: .4 }); const { smoke, bits } = this.extras()?.air || {}; if (!smoke || c.bore) return;
    for (let i = 0; i < 9; i++) smoke.add(DUST, c.x + spread(3), .5 + Math.random(), c.z + spread(3), spread(7), 1 + Math.random() * 3, spread(7), .5 + Math.random() * .5, .5, 1.6 + Math.random() * 1.4, 1 + Math.random() * .7, .1, .62, .58, .52);
    for (let i = 0; i < 26; i++) { const hot = 6 + Math.random() * 14; bits.add(i % 3 ? SPARK : FLAKE, c.x + spread(2), .9, c.z + spread(1.6), c.vx * .5 + spread(9), 1.5 + Math.random() * 5, c.vz * .5 + spread(9), .006 + Math.random() * .008, .4 + Math.random() * .8, ...(i % 3 ? [hot, hot * .5, hot * .14] : [.55, .57, .6])); }
  }
  /** A piece strikes the ground: dust, and from a grand piano a last chord. */
  landed(p, q) {
    if (q.shape === 'piano' && !q.rang) { q.rang = true; for (const [i, f] of [55, 82, 98, 139, 233, 311, 466, 740].entries()) this.sound.ping(f * (1 + Math.random() * .03), 1.8, .07, 'triangle', i * .012); this.sound.one('crash', .8, { rate: .8, send: .5 }); }
    const { smoke } = this.extras()?.air || {}; if (!smoke || p.in || Math.random() < .35) return; const [x, z] = world(p, q.p.x, q.p.z); for (let i = 0; i < (q.hinge ? 12 : 1); i++) { const [u, w] = q.hinge ? world(p, q.p.x, q.hinge.z + i) : [x, z]; smoke.add(DUST, u, .2, w, spread(3), 1 + Math.random() * 1.6, spread(3), .5 + Math.random() * .5, .55, 2.4 + Math.random() * 1.6, 1.1 + Math.random() * .6, .1, .66, .62, .55); }
  }
  /** Whatever has wheels and is under a piece on its way down is finished, but for the car that brought it down. */
  crush(p, t, W, tell, own) {
    const T = this.traffic, all = [...T.police.map(v => v.loose), ...T.loose.map(v => v.loose), ...T.v.filter(v => T.types[v.t].L < 7)];
    for (const c of all) { if (c === own || (p.in ? !related(p.in, c.bore) : c.below) || t.hits.has(c) || t.doom.some(d => d.u.body === c) || Math.abs(c.x - p.x) > 45 || Math.abs(c.z - p.z) > 45) continue; for (const q of W) { if (q.done || q.p.y > CRUSH) continue; const [x, z] = world(p, q.p.x, q.p.z), r = radius(q); if (Math.hypot(c.x - x, c.z - z) > r) continue; t.hits.add(c); let b = c; if (!c.mass) b = this.obstacles.loosen(c); hurt(b, 9, x, z); if (b.police) finish(b); b.vx *= .3; b.vz *= .3; if (q.wheel) { b.vx -= p.nz * t.run * 5; b.vz += p.nx * t.run * 5; b.spin += (Math.random() - .5) * 3; } tell('crushed', p, b); break; } }
  }
  /** These pieces are in the way now, for everybody: each with the outline that it has from above. */
  lay(p, t, parts) {
    const V = new THREE.Vector3(), heaps = []; for (const q of parts) {
      const s = SOLID[q.shape]; if (!s || q.shape === 'plank' && q.i % 4 || q.shape === 'bag') continue; const sides = q.wheel ? [[2.3, 0], [0, 2.1]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((a, i) => { V.set(...a).applyQuaternion(q.q).multiplyScalar(s[i]); return [V.x, V.z]; }), [u, w] = sides.reduce((a, b) => Math.hypot(...b) > Math.hypot(...a) ? b : a), l = Math.hypot(u, w) || 1, ax = u / l, az = w / l, [x, z] = world(p, q.p.x, q.p.z), sum = (a, b) => sides.reduce((n, [u, w]) => n + Math.abs(u * a + w * b), 0);
      heaps.push({ x, z, fx: p.nx * az + p.nz * ax, fz: p.nz * az - p.nx * ax, hl: sum(ax, az), hw: sum(-az, ax) * .9, mass: HEAVY, bore: p.in });
    }
    t.heaps.push(...heaps); this.obstacles.heap.push(...heaps);
  }
  clear() { for (const [p, t] of [...this.live]) this.drop(p, t); }
}
