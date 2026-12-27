import * as THREE from 'three';
import { angleTo, clamp, damp, lerp } from '../data.js';
import { H } from '../land.js';
import { LOOK } from '../light/finish.js';
import { Spring } from './spring.js';
import { Room } from './room.js';
import { Jolts } from './jolts.js';

/** The views in the order in which V goes through them. */
export const VIEWS = ['behind', 'bonnet', 'seat', 'wheel'];
/** at: where the eye is in the car, metres to the right, up and back; tip: how far it looks down; lens at rest and at full speed, degrees; into: how much it looks into a corner; steady: how much of the car's rocking the neck takes out; felt: how much of a jolt arrives, as a place and as a nod. */
const ABOARD = {
  bonnet: { at: [0, 1.17, -.62], tip: .085, lens: [56, 72], into: .5, steady: .25, felt: [.5, .7] },
  seat: { at: [-.365, 1.155, .17], tip: .075, lens: [64, 75], into: 1, steady: .5, felt: [.55, .8] },
  wheel: { at: [-1.56, .6, .62], tip: .02, lens: [50, 60], into: .12, turn: .17, steady: .1, felt: [.8, .5] },
};
const BEHIND = { far: [6.25, 5.55], high: [1.78, 1.5], lens: [51, 68], horizon: .2, aside: .42, felt: [1, 1] }, FAST = [4, 44], CLOSEST = 1.5, LAUNCH = 1.3, SLIDES = .62, NARROW = 1.15;
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
export const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, tall = (lens, aspect) => aspect >= NARROW ? lens : Math.min(92, Math.atan(Math.tan(lens * Math.PI / 360) * NARROW / aspect) * 360 / Math.PI);

/** The eye of whoever drives: from behind on springs, over the bonnet, from the seat with a head that has weight, and beside the front wheel. */
export class CarView {
  /** feel: of the bike; it knows the ground, the streets and the traffic. */
  constructor(feel) {
    this.feel = feel; this.kind = 'behind'; this.jolts = new Jolts(); this.t = 0;
    for (const k of ['way', 'bend', 'far', 'side', 'lift', 'step', 'high', 'lean', 'push', 'across', 'nose']) this[k] = new Spring(); this.reset(0);
  }
  get inside() { return this.kind === 'seat'; }
  get room() { return this.space ??= new Room(this.feel.B.s, this.feel.B.traffic); }
  /** kind: one of VIEWS; anything else is the one from behind. */
  choose(kind) { this.kind = VIEWS.includes(kind) ? kind : 'behind'; this.cut = true; return this.kind; }
  next() { return this.choose(VIEWS[(VIEWS.indexOf(this.kind) + 1) % VIEWS.length]); }
  reset(yaw) { for (const k of ['bend', 'side', 'lift', 'step', 'high', 'lean', 'push', 'across', 'nose']) this[k].set(0); this.way.set(yaw); this.far.set(BEHIND.far[0]); this.free = Infinity; this.look = this.tip = this.sway = this.off = 0; this.jolts.reset(); this.fresh = this.cut = true; }
  /** A blow of so many metres a second. */
  shake(blow) { this.jolts.knock(blow); }
  /** The light is green: for a moment the camera is down behind the back wheels. */
  launch() { this.off = calm.matches ? 0 : 1; }

  /** drag: { look, tip, held } from the mouse; behind: looking back. */
  put(cam, dt, car, root, drag, behind) {
    this.t += dt; const r = cam.userData.rider ??= {}, still = calm.matches, v = car.speed, back = car.v < -.4 ? -1 : 1; r.x = car.x; r.z = car.z; r.h = H(car.x, car.z);
    const kind = ABOARD[this.kind] || BEHIND, shook = this.jolts.step(dt, car, this.feel.ground(car.x, car.z) === 'setts'), fast = still ? 0 : ease(FAST[0], FAST[1], v);
    const turning = clamp(car.v * Math.tan(car.steer) / car.length, -1.1, 1.1), bend = Math.tanh((car.spin * back * .65 + turning * .35) * 1.05) * ease(1.5, 9, v); this.bend.to(back > 0 ? bend : bend * .3, 3.4, dt);
    this.lean.to(clamp(car.side2, -12, 12), 7, dt, .75); this.push.to(clamp(car.push2, -12, 9), 5.5, dt, .7); if (dt > 0) this.off = Math.max(0, this.off - dt / LAUNCH);
    LOOK.shutter = lerp(8, 13, fast); if (this.cut) { cam.userData.cut = true; this.cut = false; }
    if (this.kind === 'behind') this.chase(cam, dt, car, root, drag, behind, fast, back); else this.aboard(cam, dt, car, root, drag, behind, fast, kind);
    if (!still) { const [place, nod] = kind.felt; cam.position.add(P.set(shook.x * place, shook.y * place, shook.z * place).applyQuaternion(cam.quaternion)); cam.quaternion.multiply(Q.setFromEuler(E.set(shook.nod * nod, 0, shook.tilt * nod))); cam.rotation.setFromQuaternion(cam.quaternion, 'YXZ'); }
    this.fresh = false; cam.updateProjectionMatrix();
  }
  lens(cam, to, dt) { const want = tall(to, cam.aspect); cam.fov = this.fresh || !(dt > 0) ? want : damp(cam.fov, want, 5, dt); }

  chase(cam, dt, car, root, drag, behind, fast, back) {
    const v = car.speed, still = calm.matches, G = BEHIND, b = this.bend.at, push = this.push.at, start = this.off * this.off * (3 - 2 * this.off), M = this.feel.B.s;
    // behind where the car goes rather than where its nose points, late, and never faster than one can watch
    const slides = back > 0 && v > 1.5 ? clamp(angleTo(car.yaw, Math.atan2(car.vx, -car.vz)), -.85, .85) * SLIDES * ease(2, 8, v) : 0;
    this.way.to(this.way.at + angleTo(this.way.at, car.yaw + slides), back > 0 ? lerp(4.6, 6.6, ease(3, 25, v)) : 3.2, dt, 1, back > 0 ? 1.9 : 1.15);
    const goal = lerp(G.far[0], G.far[1], fast) - 1.35 * start + clamp(push, -10, 9) * (still ? .02 : .085); this.far.to(goal, 6, dt, .85);
    const high = lerp(G.high[0], G.high[1], fast) - .72 * start + Math.min(0, push) * .009, climb = root.userData.climb * Math.cos(angleTo(car.yaw, this.way.at + drag.look));
    // short of room, look for a way round to one side and swing there gently
    const about = this.way.at + drag.look + (behind ? Math.PI : 0), far = this.far.at, mine = { mine: car }, open = a => this.room.open(car.x, car.z, -Math.sin(a), Math.cos(a), far, mine); let to = 0, best = open(about + this.sway);
    if (best < far - .25 || Math.abs(this.sway) > .02) { let most = Math.min(best, far) - Math.abs(this.sway) * .5; for (const q of [0, .3, -.3, .6, -.6]) { const f = open(about + q) - Math.abs(q) * 1.5 - Math.abs(q - this.sway) * .5; if (f > most + .2) { most = f; to = q; } } if (!to && open(about) < far - .25) to = this.sway; }
    this.sway = damp(this.sway, to, 3, dt); const a = about + this.sway, fx = Math.sin(a), fz = -Math.cos(a), free = this.room.open(car.x, car.z, -fx, -fz, far, mine);
    this.free = this.fresh ? free : free < this.free ? Math.max(free, damp(Math.min(this.free, far), free, 14, dt)) : damp(this.free, free, 1.8, dt); const d = Math.max(CLOSEST, Math.min(far, this.free, free + .06)), near = 1 - clamp(d / far, 0, 1);
    // to the outer side in a corner, and round trunks and posts
    this.side.to(-b * G.aside * (1 - near), 2.6, dt); this.step.to(this.room.aside(car.x - fx * d, car.z - fz * d, fx, fz), 11, dt); const s = this.side.at + this.step.at, w = { x: car.x - fx * d - fz * s, z: car.z - fz * d + fx * s }; M.resolve(w, .3); M.bumpPosts(w, .16);
    this.high.to(root.position.y, this.fresh ? 400 : 9, dt); const top = this.high.at + high + near * .75 - climb * d * .85 - drag.tip * 2, soon = { x: w.x + car.vx * .3, z: w.z + car.vz * .3 };
    this.lift.to(Math.max(0, this.high.at + Math.max(this.room.over(w.x, w.z, car), this.room.over(soon.x, soon.z, car)) - top), 8, dt); cam.position.set(w.x, Math.max(top + Math.max(0, this.lift.at), root.position.y + .45), w.z);
    // the car sits a little out of the middle, on the outer side, with the road it is going to beside it
    this.lens(cam, lerp(G.lens[0], G.lens[1], fast) + (still ? 0 : 5 * start + clamp(push, 0, 8) * .3), dt); const half = Math.tan(cam.fov * Math.PI / 360), ax = car.x + fx * 1.6 - w.x, az = car.z + fz * 1.6 - w.z;
    cam.rotation.order = 'YXZ'; cam.rotation.set(Math.atan(climb) * .85 - Math.atan(half * G.horizon) - near * .2 - this.lift.at * .09 + Math.min(0, push) * (still ? 0 : .0016) + drag.tip * .5, -Math.atan2(ax, -az) - Math.atan(b * .2 * half * Math.min(cam.aspect, 1.8)) * (behind ? -1 : 1), still ? 0 : -this.lean.at * .0011);
  }

  aboard(cam, dt, car, root, drag, behind, fast, G) {
    const seat = this.kind === 'seat', still = calm.matches, m = still ? .25 : 1; this.look = damp(this.look, (behind ? 2.7 : this.bend.at * .24 * G.into) + drag.look, behind ? 12 : 6, dt); this.tip = damp(this.tip, drag.tip, 9, dt);
    // the body rocks on its springs and takes the seat along; the head hangs back from it
    const lean = seat ? this.lean.at : 0, push = seat ? this.push.at : 0, [x, y, z] = G.at; let out = x; if (this.kind === 'wheel') { const f = this.room.open(car.x - car.fx * z, car.z - car.fz * z, car.fz, -car.fx, -x + .25, { r: .2, low: true, mine: car }); this.free = this.fresh ? f : f < this.free ? damp(this.free, f, 20, dt) : damp(this.free, f, 2.5, dt); out = -Math.max(car.hw + .2, Math.min(-x, this.free)); }
    P.set(out - clamp(lean * .0034, -.035, .035) * m, y + car.heave - Math.abs(clamp(push * .0008, -.01, .01)) * m, z + clamp(push * .0042, -.045, .035) * m); R.setFromEuler(E.set(car.pitch, 0, -car.lean)); if (this.kind === 'wheel') R.identity(); P.applyQuaternion(R).applyQuaternion(root.quaternion).add(root.position); cam.position.copy(P);
    const k = 1 - G.steady; if (this.kind === 'wheel') R.identity(); else R.setFromEuler(E.set(car.pitch * k, 0, -car.lean * k)); cam.quaternion.copy(root.quaternion).multiply(R).multiply(Q.setFromEuler(E.set(-G.tip + this.tip + clamp(push * .0011, -.014, .008) * m, -this.look - (G.turn || 0) * (behind ? 0 : 1), 0)));
    cam.rotation.setFromQuaternion(cam.quaternion, 'YXZ'); cam.rotation.z = cam.rotation.z * .6 - (seat && !still ? clamp(this.lean.at * .0022, -.02, .02) : 0); this.lens(cam, lerp(G.lens[0], G.lens[1], fast), dt);
  }
}
