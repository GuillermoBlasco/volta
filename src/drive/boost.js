import { angleTo, clamp, damp, lerp } from '../data.js';
import { LOOK, MOOD } from '../light/finish.js';
import { SPARK } from './bits.js';
import { RunLines } from './run-lines.js';

const BURN = 4.2, FILL = 15, DRAIN = 5, REGAIN = 22, SLOW = .34, CINEMA = .3, FIRST = .12, PUSH = 1.55, MORE = 1.9, TOP = 1.14, HOLD = 1.35;
/** Before a roadblock. SINKS: how fast time runs in slow motion at the gap, and SOON seconds before it; LASTS: how much of the usual slow motion is used up there; RAM, FIRM: how many times as heavy the car is for a police car with the boost on, and in slow motion; LEANS: radians by which a tap on the wheel turns the car in slow motion, HELD, FURTHER: seconds after which it turns further, and how many times as far with each second, OFF: radians from the direction of the road from which the car is taken to have turned off; HOLDS: metres beside the middle of the gap from which the car takes it by itself, STIFF, CALMS: how hard it turns the wheel for a radian that it is off, and for a radian a second that it turns already. */
const SINKS = [.25, .65], SOON = .9, LASTS = .6, RAM = 2.4, FIRM = 1.5, LEANS = .13, HELD = .9, FURTHER = 3, OFF = .42, HOLDS = 1.2, STIFF = 7, CALMS = 1.1;

/** What a driver in a hurry has besides the pedals: a boost (Shift) that fills up again at speed, and slow motion (C) in which the car holds the road better. Before a roadblock time sinks deeper the nearer the gap is, and runs on by itself behind it. Also the light of races and chases, and the pace of time itself. */
export class Boost {
  constructor(drive) { this.drive = drive; this.gas = 1; this.focus = 1; this.on = this.slow = false; this.tempo = 1; this.film = 0; /** The pace a scene asks for, or null. */ this.scene = null; this.mood = null; this.look = this.zoom = this.kick = this.recovery = this.veil = this.snap = this.wheel = this.turned = 0; this.lifted = false; }
  /** 'race', 'chase' or null. */
  light(kind) {
    this.mood = kind;
    if (!kind) this.clearAssists();
    const G = this.drive.gps(); if (G) G.dark = !!kind;
  }
  /** Slow motion on or off. */
  toggle() { if (this.slow) this.slow = false; else if (this.focus > FIRST) { this.slow = true; this.drive.sound.ping(180, .5, .06, 'sine'); this.drive.sound.one('airbrake', .3, { rate: .5, low: 900 }); } }
  /** What the hands do. In slow motion before a roadblock a tap on the wheel moves the car to the side, and it straightens by itself; near the gap it takes the middle. Whoever holds the wheel longer turns further, and whoever brakes, has turned off or rides a motorbike steers as usual. */
  aim(h) {
    const D = this.drive, c = D.body, gate = this.slow && !c.light && !h.hold && !h.brake && c.v > 0 ? D.chase.gate : null, turned = gate ? angleTo(gate.b.yaw, c.yaw) : 0; if (this.wheel * h.steer <= 0) this.turned = 0; this.wheel = h.steer; if (!gate || Math.abs(turned) > OFF) return h;
    const beside = D.chase.blocks.beside(gate.b, c), lean = Math.abs(h.steer) > .1 ? h.steer * LEANS * (1 + Math.max(0, this.turned - HELD) * FURTHER) : Math.abs(beside) < HOLDS ? -Math.atan2(beside, clamp(gate.left * .6, 10, 28)) : 0;
    return { ...h, steer: clamp((lean - turned) * STIFF - c.spin * CALMS, -1, 1), stick: true };
  }
  /** What slow motion was for is done: time runs on with a jolt. */
  release() { if (!this.slow) return; this.slow = false; this.snap = .5; this.kick = Math.max(this.kick, .7); this.drive.sound.one('airbrake', .4, { rate: 1.5 }); }
  /** Gives back so much of both, 0 to 1. */
  refill(k) { this.gas = Math.min(1, this.gas + k); this.focus = Math.min(1, this.focus + k); }
  /** Seconds of the player's own time for something that must be seen. */
  watch(sec) { this.film = Math.max(this.film, sec); }
  stop() {
    this.on = this.slow = false; this.film = this.kick = this.veil = this.snap = 0; this.tempo = 1;
    this.clearAssists();
  }
  clearAssists() {
    this.lifted = false; this.recovery = 0;
    if (!this.lines) return;
    this.lines.mesh.visible = false;
    this.lines.mesh.removeFromParent();
  }
  get active() {
    const D = this.drive;
    return D.on && (D.races.state === 'go' || D.chase.state === 'hunt' || D.chase.state === 'search');
  }
  recover(c, hands) {
    this.recovery = 0;
    if (!c.slip || c.v < 3 || c.damage?.flat || c.damage?.dead) { this.lifted = false; return; }
    if (hands.hold || hands.brake || !hands.go) { this.lifted = true; return; }
    if (hands.go > c.gas + .1 || c.held) this.lifted = true;
    if (!this.lifted || Math.abs(hands.steer) > .15) return;
    this.recovery = clamp(1 - Math.abs(c.hand) / .35, 0, 1) * Math.min(1, c.slip / .08, hands.go * 2);
  }
  /** How fast the world goes: 1 is as fast as the clock on the wall. */
  get pace() { return this.tempo; }

  /** Before the car moves. real: seconds of the clock on the wall. */
  step(real, hands) {
    const D = this.drive, c = D.body, v = c.speed; if (!D.on) return this.stop(); this.film = Math.max(0, this.film - real);
    if (this.mood && this.active) this.recover(c, hands);
    const gate = this.slow ? D.chase.gate : null; this.veil = damp(this.veil, this.slow ? 1 : 0, 9, real); this.snap = Math.max(0, this.snap - real); this.turned = this.slow ? this.turned + real : 0;
    if (this.slow) { this.focus -= real / DRAIN * (gate ? LASTS : 1); if (this.focus <= 0) { this.focus = 0; this.slow = false; } } else this.focus = Math.min(1, this.focus + real / REGAIN * clamp(v / 22, 0, 1.4));
    const want = !!hands.boost && hands.go > 0 && this.gas > 0 && !D.held && !c.damage?.dead && v > 2 && !c.damage?.flat; if (want && !this.on) { if (this.gas < .06) return; this.kick = 1; D.sound.one('crash', .16, { rate: 2.1, low: 2600 }); D.sound.one('airbrake', .35, { rate: 1.4 }); } this.on = want;
    if (this.on) { this.gas = Math.max(0, this.gas - real * this.tempo / BURN); this.flames(); } else this.gas = Math.min(1, this.gas + real / FILL * clamp(v / 20, .15, 1.5)); this.kick = Math.max(0, this.kick - real * 2.2);
    const slow = gate ? lerp(...SINKS, clamp(gate.eta / SOON, 0, 1)) : SLOW, pace = this.scene ?? Math.min(this.film > 0 ? CINEMA : 1, this.slow ? slow : 1);
    this.tempo = damp(this.tempo, pace, this.scene ? 18 : pace < 1 || this.snap > 0 ? 11 : 6, real); if (Math.abs(this.tempo - 1) < .004) this.tempo = 1;
  }
  /** What the car can do at this moment; undo() takes it off again. */
  lend(c) {
    if ((this.slow || this.recovery) && this.active) {
      this.assisted = true; c.assist(this.slow, this.recovery);
    }
    if (!this.on && !this.slow) return;
    this.was = [c.push, c.power, c.top, c.grip]; c.heft = (this.on ? RAM : 1) * (this.slow ? FIRM : 1); if (this.on) { c.push *= PUSH; c.power *= MORE; c.top *= TOP; } if (this.slow) c.grip *= HOLD;
  }
  undo(c) {
    if (this.assisted) { this.assisted = false; c.assist(false, 0); }
    c.heft = 1;
    if (!this.was) return;
    [c.push, c.power, c.top, c.grip] = this.was;
    this.was = null;
    c.damage?.feel(c);
  }
  flames() { const D = this.drive; if (D.body.light || Math.random() > this.tempo) return; const { bits } = D.extras[0].air || {}, c = D.body; if (!bits) return; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const b = s * c.hw * .55, x = c.x - c.fx * (c.hl + .05) - c.fz * b, z = c.z - c.fz * (c.hl + .05) + c.fx * b; bits.add(SPARK, x, .3, z, c.vx * .72 - c.fx * 3 + (Math.random() - .5) * 1.2, .2 + Math.random() * .5, c.vz * .72 - c.fz * 3 + (Math.random() - .5) * 1.2, .016 + Math.random() * .012, .1 + Math.random() * .12, 3, 9, 26); } }
  /** The colours of the picture, once a frame. */
  grade(dt) {
    const D = this.drive, active = this.mood && this.active, still = active && D.view.still;
    const stretch = active && !still ? clamp((D.body.speed * 3.6 - 110) / 55, 0, 1) : 0;
    this.look = damp(this.look, D.on && this.mood ? 1 : 0, 2.2, dt);
    this.zoom = damp(this.zoom, this.on ? 1 : 0, 7, dt);
    MOOD.x = this.look; MOOD.y = damp(MOOD.y, this.slow || this.film > 0 ? 1 : 0, 9, dt);
    MOOD.z = still ? 0 : this.zoom; MOOD.w = still ? 0 : this.kick;
    if (stretch && this.zoom < .05 && this.kick < .05) LOOK.shutter = -1;
    if (active && (this.slow || stretch)) {
      this.lines ??= new RunLines(D);
      if (!this.lines.mesh.parent) D.scene.add(this.lines.mesh);
      this.lines.draw(this.slow ? D.body.grip * HOLD : 0, stretch, this.slow ? D.chase.gate : null);
    } else if (this.lines?.mesh.visible) this.lines.mesh.visible = false;
  }
}
