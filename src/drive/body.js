/** How a heavy electric car moves: motor, brakes, tyres that let go, and what a blow does to it. Metres, seconds, radians, kilograms. Yaw is a compass bearing, so a positive spin turns right. No three.js, no page. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GRAVITY = 9.81, STEP = 1 / 240;
/** The player's car. push: strongest acceleration, power: watts a kilo, top: metres a second. */
export const OWN = { mass: 1850, hl: 2.35, hw: .925, front: 1.4, back: 1.475, push: 7.8, power: 185, top: 50, brake: 10.8, grip: 1.28, lock: .58, reverse: 9 };
/** How much a tyre holds on each surface of streets.surface(), and how much the ground slows it: road, pavement, grass, gravel, sand; the last is for where nothing is known. */
export const GROUND = [[1, 0], [.97, .1], [.5, 1.3], [.68, .9], [.52, 2.6]];
const tyre = slip => Math.sin(1.45 * Math.atan(10 * slip));
/** Metres from the hub to the road. */
export const RADIUS = .345;

export class CarBody {
  constructor(spec = OWN) {
    Object.assign(this, spec); this.spec = spec; this.length = this.front + this.back; this.inertia = this.mass * (this.hl * this.hl + this.hw * this.hw) / 3 * 1.25;
    this.x = this.z = this.yaw = this.vx = this.vz = this.spin = this.steer = this.held = this.push2 = this.side2 = 0; this.turn();
    this.pitch = this.lean = this.heave = 0; this.wheels = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([a, b]) => ({ a: a > 0 ? this.front : -this.back, b: b * this.hw * .86, steer: 0, turn: 0, rate: 0, load: 1, slip: 0, ground: 0, up: 0 }));
  }
  /**
   * What the wheels and the springs do, for everything that draws, sounds or smokes. `wheels` are front left, front right, rear left, rear right, each with
   * a, b: metres ahead of the middle and to the right of it; steer: radians, right is positive; turn, rate: radians rolled so far and a second, 0 for a locked wheel;
   * load: weight on it, 1 at rest; slip: metres a second the rubber scrapes over the ground, 0 while it holds; ground: the kind of streets.surface() under it; up: metres its spring is pushed in from rest.
   * The body on its springs: `pitch` (nose up) and `lean` (right side down) in radians, `heave` in metres (up).
   */
  settle(dt, { kind = 0 } = {}) {
    const u = this.v; this.pitch = clamp(this.push2 * .0052, -.06, .045); this.lean = clamp(-this.side2 * .0042, -.06, .06); this.heave = 0;
    this.wheels.forEach((w, i) => { const front = i < 2; w.steer = front ? this.steer : 0; w.rate = !front && this.held > .5 ? 0 : u / RADIUS; w.turn += w.rate * dt; w.ground = kind; w.load = clamp(1 + (front ? -1 : 1) * this.push2 * .035 + (w.b > 0 ? -1 : 1) * this.side2 * .045, 0, 2.2); w.slip = Math.hypot(u - w.rate * RADIUS, front ? this.scrub * this.speed || 0 : this.slip * this.speed || 0); w.up = (w.load - 1) * .03; });
  }
  turn() { this.fx = Math.sin(this.yaw); this.fz = -Math.cos(this.yaw); }
  place(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.clear = null; this.stuckFor = 0; this.vx = this.vz = this.spin = this.steer = this.held = this.push2 = this.side2 = 0; this.turn(); }
  /** Metres a second forwards, and to the right. */
  get v() { return this.vx * this.fx + this.vz * this.fz; }
  get slide() { return this.vz * this.fx - this.vx * this.fz; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  /** How far the front wheels turn at most at u metres a second: as much as the tyres can use, and a little more. */
  lockAt(u, most = this.grip * GRAVITY) { return clamp(Math.atan(this.length * most * 1.15 / Math.max(u * u, 1)) + .035, 0, this.lock); }

  /** hands: { go, brake: 0..1, steer: -1..1, hold: the handbrake }. world: { ground: [grip, drag], wet: 0..1, climb: rise of the road ahead, limit: metres a second it may not pass }. */
  drive(dt, hands, world) {
    const n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n;
    for (let i = 0; i < n; i++) this.tick(h, hands, world);
    this.settle(dt, world);
  }
  tick(h, { go = 0, brake = 0, steer = 0, hold = false }, { ground = GROUND[0], wet = 0, climb = 0, limit = this.top }) {
    const u = this.v, s = this.slide, fast = Math.abs(u), grip = this.grip * ground[0] * lerp(1, .78, wet), most = grip * GRAVITY;
    const wish = this.lockAt(u, most), drift = fast > 5 ? clamp(Math.atan2(s, fast), -.6, .6) : 0;
    const aim = clamp(steer * wish + (u > 0 ? drift * .75 : 0), -this.lock, this.lock), quick = Math.abs(steer) > .05 ? 6.5 : 10;
    this.steer += clamp(aim - this.steer, -quick * h * .5, quick * h * .5);
    this.held = hold ? 1 : Math.max(0, this.held - h / .4);
    let along = 0; const back = brake > 0 && !go && u < .4, slow = (d, a) => { along -= Math.sign(d) * Math.min(a, Math.abs(d) / h); };
    if (go > 0 && u > -.4) along += go * Math.min(this.push, this.power / Math.max(fast, 1), most * .92) * (1 - ease(limit - 2.5, limit, u));
    else if (go > 0) slow(u, this.brake * go);
    if (back) along -= brake * 4.2 * (1 - ease(this.reverse - 2, this.reverse, -u)); else if (brake > 0) slow(u, Math.min(this.brake, most) * brake);
    if (!go && !brake) slow(u, fast > 1 ? 1.5 : 2.2);
    if (hold) slow(u, 4.6 * ground[0]);
    if (u > limit) slow(u, clamp((u - limit) * 2.5, 0, this.brake * .8));
    slow(u, ground[1] * ease(0, 3, fast) + .00055 * u * u);
    along -= GRAVITY * climb * (fast < .5 && !go && !back ? 0 : 1);
    const spare = Math.sqrt(Math.max(.12, 1 - (Math.min(Math.abs(along), most * .97) / most) ** 2)), rear = most * lerp(1.06, .4, this.held) * lerp(1, spare, .55), nose = most * lerp(1, spare, .45), low = Math.max(fast, 3.5), dir = u < -.2 ? -1 : 1;
    const a1 = Math.atan2(s + this.spin * this.front, low) - this.steer * dir, a2 = Math.atan2(s - this.spin * this.back, low), f1 = -nose * tyre(a1) * this.back / this.length, f2 = -rear * tyre(a2) * this.front / this.length;
    let across = f1 * Math.cos(this.steer) + f2, torque = (this.front * f1 * Math.cos(this.steer) - this.back * f2) * this.mass / this.inertia;
    const plain = u * Math.tan(this.steer) / this.length, creep = 1 - ease(1.2, 5, fast + Math.abs(s));
    const want = clamp(plain, -most / low, most / low), calm = lerp(3.4, .5, this.held) * (1 - creep);
    this.spin += (torque * (1 - creep) + (want - this.spin) * calm) * h; this.spin += (plain - this.spin) * creep * Math.min(1, h * 26);
    across = lerp(across, -s / Math.max(h, 1 / 40), creep);
    this.vx += (this.fx * along - this.fz * across) * h; this.vz += (this.fz * along + this.fx * across) * h;
    if (!go && !back && this.speed < .12 && (brake || hold || Math.abs(climb) < .3)) this.vx = this.vz = this.spin = 0;
    this.push2 += (along - this.push2) * Math.min(1, h * 9); this.side2 += (across - this.side2) * Math.min(1, h * 9);
    this.slip = Math.max(0, Math.abs(a2) - .13) * ease(3, 7, this.speed); this.scrub = Math.max(0, Math.abs(a1) - .2) * ease(3, 7, this.speed);
    this.roll(h);
  }
  roll(h) { this.x += this.vx * h; this.z += this.vz * h; this.yaw += this.spin * h; this.turn(); }

  /** How fast the point at x, z of the car moves. */
  at(x, z) { const rx = x - this.x, rz = z - this.z; return [this.vx - this.spin * rz, this.vz + this.spin * rx]; }
  kick(jx, jz, x, z) { this.vx += jx / this.mass; this.vz += jz / this.mass; this.spin += ((x - this.x) * jz - (z - this.z) * jx) / this.inertia; }
  give(nx, nz, x, z) { const r = (x - this.x) * nz - (z - this.z) * nx; return 1 / this.mass + r * r / this.inertia; }
  /** What it takes in a touch t of touch.js, with something fixed or with another CarBody. Gives how hard the blow was, in metres a second. */
  hit(t, other = null, bounce = .14, rub = .28) {
    const share = other ? other.mass / (this.mass + other.mass) : 1; this.x += t.nx * t.depth * share; this.z += t.nz * t.depth * share;
    if (other) { other.x -= t.nx * t.depth * (1 - share); other.z -= t.nz * t.depth * (1 - share); }
    const [ax, az] = this.at(t.x, t.z), [bx, bz] = other ? other.at(t.x, t.z) : [0, 0], vx = ax - bx, vz = az - bz, into = vx * t.nx + vz * t.nz;
    if (into >= 0) return 0;
    const j = -(1 + bounce) * into / (this.give(t.nx, t.nz, t.x, t.z) + (other ? other.give(t.nx, t.nz, t.x, t.z) : 0)), tx = -t.nz, tz = t.nx, along = vx * tx + vz * tz;
    const g = clamp(-along / (this.give(tx, tz, t.x, t.z) + (other ? other.give(tx, tz, t.x, t.z) : 0)), -rub * j, rub * j), jx = t.nx * j + tx * g, jz = t.nz * j + tz * g;
    this.kick(jx, jz, t.x, t.z); other?.kick(-jx, -jz, t.x, t.z); return j / this.mass;
  }
}

/** A vehicle knocked out of its lane: nobody steers it, its tyres scrape until it stands. */
export class LooseBody extends CarBody {
  constructor(mass, hl, hw) { super({ mass, hl, hw, front: hl * .6, back: hl * .6 }); }
  coast(dt, grip = 1) {
    const n = Math.max(1, Math.ceil(dt / STEP / 2)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const u = this.v, s = this.slide, a = clamp(-u / h, -3.4 * grip, 3.4 * grip), b = clamp(-s / h, -7.5 * grip, 7.5 * grip);
      this.vx += (this.fx * a - this.fz * b) * h; this.vz += (this.fz * a + this.fx * b) * h; this.spin -= clamp(this.spin, -4.5 * grip * h, 4.5 * grip * h); this.roll(h);
    }
  }
}
