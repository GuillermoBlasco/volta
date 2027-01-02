import { angleTo, clamp, hash, lerp } from '../../data.js';
import { isReady } from '../../outline.js';
import { H } from '../../land.js';
import { COLOURS } from '../colours.js';
import { Room } from '../room.js';
import { clearing, settle, world } from './kerb.js';
import { Kiosk, KIOSK } from './kiosk.js';

/** SEEN, FORGET: metres at which an entrance is built and let go again; RING: metres from the middle of its ring within which one can go in, FAST: metres a second up to which; IN, OUT: seconds to drive in and out; WASHED: seconds until the paint is another one; DOOR: seconds before one can leave again; DOWN: metres by which the car is sunk while the door is shut, for a long one would show through it. It must not be hidden: with one lamp fewer in the scene every shader would be made anew. */
const SEEN = 260, FORGET = 380, RING = 5.2, FAST = 19, IN = 1.15, OUT = .95, WASHED = 2.6, DOOR = 1.2, DOWN = 5, LENS = 46;
/** Where the eye can stand across the street: [metres along it, metres beyond the far kerb, metres up]. */
const STANDS = [[7, 1.2, 2.1], [-7, 1.2, 2.1], [10, .4, 2.6], [-10, .4, 2.6], [4, 2.4, 1.9], [13, -2.5, 3], [-13, -2.5, 3]];
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** The places to hide that one drives into: an underground car park, a workshop or a car wash. A ring of light lies before each door. Whoever comes to it unseen is let in; the shutter comes down, and from across the street one sees who passes by. */
export class Refuge {
  /** places: [{ id, kind, name, x, z, side }]. */
  constructor(chase, { scene, streets, prepare }, places) { Object.assign(this, { chase, scene, streets, prepare, places }); this.drive = chase.drive; this.live = new Map(); this.now = null; /** The entrance it has just come out of: it lets the car in again only once that has left its ring. */ this.left = null; }
  get on() { return !!this.now; }
  /** Is the door down, so that nobody sees the car from the street? */
  get shut() { return !!this.now && this.now.phase === 'in' && this.now.t > IN; }
  /** Puts every entrance to its kerb, with the ring in front of it. Gives those that have one. */
  settle() { this.places = this.places.filter(p => settle(this.streets, p)); for (const p of this.places) this.ring(p); return this.places; }
  ring(p) { const [x, z] = world(p, 0, 2.1); p.ring = Object.assign(p.ring ?? {}, { x, z }); }

  step(dt, eye) {
    for (const p of this.places) {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z), k = this.live.get(p);
      if (!k && d < SEEN && isReady(p.x, p.z)) { clearing(this.streets, p, KIOSK.half, KIOSK.back); this.ring(p); this.build(p); } else if (k && d > FORGET && this.now?.p !== p) this.drop(p, k); else k?.step(dt);
    }
  }
  build(p) {
    const k = new Kiosk(p.kind), { home } = k; home.name = 'refuge ' + p.id; home.position.set(p.x, .1, p.z); home.rotation.y = Math.atan2(p.nx, p.nz); home.visible = false; this.live.set(p, k); Promise.resolve(this.prepare?.(home)).then(() => { if (this.live.get(p) === k) { this.scene.add(home); home.visible = true; } });
    const at = (x, z, hl, hw) => { const [u, w] = world(p, x, z); return { x: u, z: w, fx: p.nx, fz: p.nz, hl, hw, mass: 1e4 }; }, deep = (KIOSK.door - KIOSK.back) / 2; k.walls = [at(0, KIOSK.door - deep, deep, KIOSK.half)]; this.drive.obstacles.heap.push(...k.walls);
    const B = this.drive.traffic.people.blocks, key = p.e * 2 + (p.side > 0 ? 1 : 0); k.stops = [-2.6, 0, 2.6].map(d => p.s + d); B.set(key, [...B.get(key) ?? [], ...k.stops]); k.key = key;
  }
  drop(p, k) { this.live.delete(p); this.scene.remove(k.home); k.free(); this.drive.obstacles.heap = this.drive.obstacles.heap.filter(q => !k.walls.includes(q)); const B = this.drive.traffic.people.blocks, L = (B.get(k.key) ?? []).filter(s => !k.stops.includes(s)); if (L.length) B.set(k.key, L); else B.delete(k.key); }

  /** The entrance in whose ring the car at c is, or null. */
  at(c) { let at = null; for (const [p] of this.live) if (Math.hypot(p.ring.x - c.x, p.ring.z - c.z) < RING) at = p; if (at !== this.left) this.left = null; return at; }
  /** In it goes, if it is slow enough. */
  enter(p, c) {
    if (this.now || p === this.left || c.speed > FAST || !this.live.get(p)?.home.visible) return false; const k = this.live.get(p); k.want = 1; this.now = { p, k, phase: 'in', t: 0, from: [c.x, c.z, c.yaw], stand: this.stand(p) }; this.cut = true; this.busy(true); this.drive.sound.one('gear', .3, { rate: .7 }); return true;
  }
  leave() { const N = this.now; if (!N || N.phase === 'out') return; N.phase = 'out'; N.t = 0; N.k.want = 1; }
  busy(on) { const { root } = this.drive.ui; root.classList.toggle('hiding', on); }
  /** It is out, or she is somewhere else: the door stands open. */
  end() { const N = this.now; if (!N) return; this.now = null; this.left = N.p; N.k.want = 1; N.k.busy = false; this.drive.view.cut = true; this.busy(false); }

  /** Instead of the driving, as long as the car is in there. h: what the hands do. */
  stay(dt, h) {
    const N = this.now, { p, k } = N, D = this.drive, c = D.body, [x0, z0, yaw0] = N.from, deep = world(p, 0, (KIOSK.door + KIOSK.back) / 2), put = (x, z, yaw) => { D.bike.pos.set(x, 0, z); c.place(x, z, yaw); }, face = Math.atan2(-p.nx, p.nz); N.t += dt;
    if (N.phase === 'in') {
      const u = ease(N.t / IN), before = world(p, 0, 2.4), v = ease(N.t / IN * 1.9), a = [lerp(x0, before[0], v), lerp(z0, before[1], v)]; put(lerp(a[0], deep[0], u), lerp(a[1], deep[1], u), yaw0 + angleTo(yaw0, face) * ease(N.t / IN * 1.5));
      if (N.t > IN * .8) k.want = 0; k.busy = p.kind === 'wash' && N.t > IN && N.t < WASHED + 1; if (p.kind === 'wash' && N.t > WASHED && !N.done) { N.done = true; this.repaint(); } if (p.kind === 'workshop' && N.t > IN + 1.4 && !N.done) { N.done = true; this.chase.mend(); }
      if (h.go < .1 && h.brake < .1) N.lifted = true; if (N.lifted && N.t > IN + DOOR && (h.go > .3 || h.brake > .3)) this.leave(); return;
    }
    const away = Math.atan2(p.nx, -p.nz), on = this.streets.one[p.e] ? -p.side : -1, way = Math.atan2(p.nz * on, p.nx * on), u = ease((N.t - .45) / OUT), out = world(p, 0, 2.6), ahead = [out[0] + Math.sin(way) * 3.4, out[1] - Math.cos(way) * 3.4];
    put(lerp(lerp(deep[0], out[0], u), lerp(out[0], ahead[0], u), u), lerp(lerp(deep[1], out[1], u), lerp(out[1], ahead[1], u), u), away + angleTo(away, way) * ease((N.t - .45) / OUT * 1.25 - .25));
    if (N.t > OUT + .45) { c.vx = c.fx * 7; c.vz = c.fz * 7; this.end(); }
  }
  /** Out of the car wash it comes in another colour, until the game is loaded again. */
  repaint() {
    const D = this.drive, C = this.chase, v = D.car; if (v) { const c = COLOURS[Math.floor(hash(C.k, 31) * COLOURS.length)]; v.color = parseInt(c.swatch.slice(1), 16); if (D.looks.item) D.looks.item.color = v.color; }
    else { const was = D.tesla.colour; D.tesla.paint((was + 1 + Math.floor(hash(C.k, 31) * (COLOURS.length - 1))) % COLOURS.length); } C.washed();
  }

  /** The place across the street with the best view of the door. */
  stand(p) {
    const room = this.room ??= new Room(this.streets, this.drive.traffic), to = world(p, 0, KIOSK.door); let best = null, least = Infinity;
    for (const [i, [along, beyond, up]] of STANDS.entries()) { const [x, z] = world(p, along, p.wide + beyond), dx = to[0] - x, dz = to[1] - z, d = Math.hypot(dx, dz); if (!room.free(x, z, .4, { high: up > 2 }) || room.open(x, z, dx / d, dz / d, d) < d - 2.5) continue; let cost = i * .3; for (const [px, pz, r] of this.streets.posts.near(x + dx / 2, z + dz / 2, d / 2)) if (Math.abs((pz - z) * dx - (px - x) * dz) / d < r + .6) cost += 1; if (cost < least) { least = cost; best = { x, z, up }; } }
    return best;
  }
  /** After the camera of the car has been put where it belongs. */
  film(cam, real) {
    const N = this.now; if (!N) return; if (N.phase === 'in' ? N.t > IN + .7 : N.t < .2) this.drive.looks.root.position.y -= DOWN; if (!N.stand) return; const { p, stand } = N, S = this.streets, [ax, az] = world(p, 0, .6), x = stand.x, z = stand.z, ground = H(x, z), y = Math.max(stand.up, S.height(x, z) + .3), dx = ax - x, dz = az - z, sway = N.real = (N.real || 0) + real;
    Object.assign(cam.userData.rider, { x, z, h: ground }); cam.position.set(x, y, z); cam.fov = LENS - Math.min(8, sway * .8); cam.rotation.order = 'YXZ'; cam.rotation.set(Math.atan2(1.5 + H(ax, az) - ground - y, Math.hypot(dx, dz)) + Math.sin(sway * .7) * .004, -Math.atan2(dx, -dz) + Math.sin(sway * .43) * .012, 0); cam.updateProjectionMatrix(); if (this.cut) { cam.userData.cut = true; this.cut = false; }
  }
}
