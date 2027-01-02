import { project } from '../../city.js';
import { clamp, hash } from '../../data.js';
import { emit, on } from '../../play/bus.js';
import { balance } from '../../play/wallet.js';
import { bird } from '../../pigeon/bird.js';
import { apart } from '../../tunnel/level.js';
import { Unit } from './unit.js';
import { BackupCall } from './backup.js';
import { Awareness } from './awareness.js';
import { Tactics } from './tactics.js';
import { Blocks, GAP } from './block.js';
import { Traps } from './traps.js';
import { Scene, wordOf } from './scene.js';
import { Radio, colour } from './radio.js';
import { ChaseBoard } from './board.js';
import { TRAPS, HIDEOUTS } from './places.js';
import { MORE_TRAPS, MORE_HIDEOUTS } from './sites.js';
import { Refuge } from './refuge.js';
import { Search, CONE, inCone } from './search.js';
import { Marks } from '../race/marks.js';
import { Room } from '../room.js';
import { Damage } from '../damage.js';
import { finish, toss } from '../tumble.js';
import { packDents } from '../convoy.js';
import { COLOURS } from '../colours.js';

/** Under the roof of a tunnel: there the helicopter loses it, and from the street nobody sees it. */
const TUNNEL = { id: 'tunnel', kind: 'tunnel', name: 'Tunnel' };
/** How many times as fast they give up while the car is hidden there. */
const COOLS = { garage: 4, workshop: 3, wash: 3, passage: 3, tunnel: 2 };
/** What the radio calls a car. */
const called = (id, name, color) => id === 'taxi_bcn' ? 'black and yellow taxi' : `${colour(color ?? 0xffffff)} ${name}`;
const HELP = { passage: 'A side street where nobody asks questions. They stop looking sooner here, and your car is mended.', garage: 'Drive in when nobody sees you. Under the ground they stop looking soonest.', workshop: 'Drive in when nobody sees you. They stop looking sooner, and your car comes out mended.', wash: 'Drive in when nobody sees you. Your car comes out in another colour, and they look for the old one.' };
const BLUE = 0x2f8dff, FILM = /[?&]film/.test(globalThis.location?.search || '');
/** For each heat level, 1 to 5: police cars at once, seconds until the next one comes, seconds out of sight until they lose the trail, seconds of the search after that, metres they see, seconds between two roadblocks. */
const LEVELS = [null, { cars: 2, next: 10, evade: 5, search: 18, sees: 72, block: 0 }, { cars: 3, next: 8, evade: 6, search: 30, sees: 84, block: 46 }, { cars: 4, next: 7, evade: 7.5, search: 44, sees: 95, block: 35 }, { cars: 6, next: 5.5, evade: 9, search: 58, sees: 106, block: 27 }, { cars: 8, next: 4, evade: 10, search: 72, sees: 115, block: 22 }];
/** Seconds of a chase at which each heat level begins. */
const RISES = [0, 0, 55, 140, 250, 390];
const CAUGHT = 6.2, NEAR = 9.5, CREEPS = 2.6, INSIDE = 11, HIDDEN = 13, STRANGER = 26, /** Seconds out of their sight after which a door lets one in. */ BLIND = .5, /** Seconds of standing still after which a car is harder to see, and how much nearer they have to come then. */ STILL = 1.2, QUIET = .5, /** Kilometres an hour above which a patrol car gives chase, and metres within which it has to see that. */ LIMIT = 120, CLOCK = 75, /** Share of the new police cars that come from ahead; the others come up from behind. */ AHEAD_OF = .35, FINE = 60, CARD = 11, TOLD = 50, /** Pixels a metre from which the big map shows traps and hideouts. */ CLOSE_UP = .13, /** Metres within which the next trap ahead stays on the rim of the small map. */ AHEAD = 900;
const BOUNTY = { second: 12, down: 900, trap: 1500, block: 700, dodge: 300, bump: 60 };
/** At a roadblock. CLEAN: how much more a pass without a scratch is worth, REWARD: how much of the boost and of the slow motion it gives back; RAMS: metres a second at which a car with the boost on throws a police car aside, AHEAD_BY, ASIDE: how much faster than the car it flies on, and how fast to the side, STEADY: how much of its own spin the car keeps, MOMENT: seconds for which one sees it in slow motion; LESSONS: roadblocks at which the keys are told. */
const CLEAN = 1.5, REWARD = .35, RAMS = 15, AHEAD_BY = 4, ASIDE = 6.5, STEADY = .4, MOMENT = .5, LESSONS = 3;

/**
 * The chase. It begins when a driver has been pulled out of a car, or a police car has been rammed, and is always in one state:
 * null; 'called': the owner is on the phone; 'hunt': they see the car, or did a moment ago; 'search': they have lost it and look for it; 'busted' and 'escaped': it is over, and the result is shown.
 */
export class Chase {
  constructor(drive, o) {
    Object.assign(this, { drive, streets: o.streets, traffic: o.traffic, sound: o.sound, ui: o.ui, saved: o.saved, save: o.save }); this.state = null; this.units = []; this.t = 0; this.k = 0; this.heat = 0; this.evade = this.caught = this.cool = 0; this.last = { x: 0, z: 0, yaw: 0 }; this.hidden = null; this.tally = {};
    const place = q => { const [x, z] = project(...q.at); return { ...q, x, z }; }; this.hideouts = [...HIDEOUTS, ...MORE_HIDEOUTS].map(q => ({ kind: 'passage', ...place(q) })); this.passages = this.hideouts.filter(h => h.kind === 'passage'); this.refuge = null; this.board = new ChaseBoard(drive.ui.root); this.radio = new Radio(o.sound, o.streets, text => this.board.radio(text)); this.room = new Room(o.streets, o.traffic);
    this.blocks = new Blocks({ ...o, obstacles: drive.obstacles }); this.traps = new Traps({ ...o, obstacles: drive.obstacles, extras: () => drive.extras[0] }, [...TRAPS, ...MORE_TRAPS].map(place)); this.scene = new Scene(drive); this.refuge = new Refuge(this, o, this.hideouts.filter(h => h.kind !== 'passage')); this.o = o; this.foot = { x: 0, z: 0, vx: 0, vz: 0, fx: 0, fz: -1, speed: 0, hl: .4, hw: .4, afoot: true };
    on('carjacked', e => this.call(e));
  }
  /** Is anybody after the player? */
  get on() { return this.state === 'called' || this.state === 'hunt' || this.state === 'search'; }
  /** The roadblock that the car comes to next, see Blocks.next(). */
  get gate() { return this.on && this.drive.on && !this.scene.ghost ? this.blocks.next(this.drive.body) : null; }
  get level() { return LEVELS[clamp(Math.floor(this.heat), 1, 5)]; }
  get store() { const S = this.saved(); return S.chase ??= { bounty: 0, escapes: 0, busts: 0, best: 0 }; }
  /** What they hunt: the car, or whoever got out of it. */
  get target() {
    const D = this.drive; if (D.on) return D.body; const f = this.foot, p = D.bike.pos, w = D.walk.way, yaw = D.foot.yaw, v = w === 'walk' ? D.foot.v : D.bike.v; f.x = p.x; f.z = p.z; f.fx = Math.sin(yaw); f.fz = -Math.cos(yaw); f.vx = f.fx * v; f.vz = f.fz * v; f.speed = Math.abs(v); return f;
  }
  /** The car one drives, in the words of the radio. */
  get name() { const D = this.drive, v = D.car; return v ? called(D.traffic.types[v.t].id, D.theft.kind(v).name, v.color) : `${(COLOURS[D.tesla?.colour]?.name ?? 'red').toLowerCase()} car`; }
  /** The player has left the street: in the air, or down in the metro. */
  get away() { const D = this.drive; return bird.on || !D.on && D.foot.away; }

  // ---------- how it begins
  /** Somebody's car is gone and they are on the phone. */
  call({ x, z, id, name, color }) {
    this.radio.car = called(id, name, color); this.wanted = this.drive.car; if (this.on) { this.heat = Math.min(5, this.heat + .5); return; } this.reset(); this.state = 'called'; this.left = id === 'guardia_urbana' ? 1.5 : 5 + hash(++this.k, 3) * 3; if (id === 'guardia_urbana') this.heat = 2; this.last = { x, z, yaw: this.drive.body.yaw }; this.signs();
    this.ui.toast('The owner is calling the police', 'Get away from here.', '', 3000); emit('chasecall', { x, z });
  }
  /** Outside races too: whoever tears past a patrol car has it behind. */
  clock(dt) {
    if (this.state || (this.glance = (this.glance || 0) - dt) > 0) return; this.glance = .2; const D = this.drive, c = D.body, kmh = Math.round(c.speed * 3.6); if (!D.on || D.races.on || kmh <= LIMIT) return;
    const T = this.traffic; if (!T.v.some(v => T.types[v.t].id === 'guardia_urbana' && !v.gone && Math.hypot(v.x - c.x, v.z - c.z) < CLOCK && !apart(v, c) && this.streets.clear(v.x, v.z, c.x, c.z))) return; this.intercept(null, 'seen'); this.met = true; this.board.flash(`${kmh} km/h`, 'A patrol car is after you', 'warn');
  }
  /** A police car was hit: they do not need a phone. */
  rammed() { if (!this.state) this.intercept(); }
  speeding(patrol) {
    if (!this.state && this.drive.races.state === 'go') this.intercept(patrol);
  }
  intercept(patrol, why = patrol ? 'seen' : 'ram') {
    this.reset(); this.wanted = this.drive.car; this.radio.car = this.name;
    const c = this.target;
    this.last = { x: c.x, z: c.z, yaw: this.drive.body.yaw };
    this.signs();
    if (patrol) { this.add({ ...patrol, v: 0 }, null); this.met = true; }
    this.radio.say(why, this.last, { now: true });
    this.begin();
  }
  clearOrders() {
    this.request?.clear(); this.request = this.sending = this.tactics = null;
    for (const u of this.units) u.order = u.attackSide = null;
  }
  reset() { this.clearOrders(); this.peek = 0; this.comb = null; this.board.result(null); this.t = 0; this.heat = 1; this.evade = this.caught = this.cool = this.wait = 0; this.nextBlock = 20; this.spike = 0; this.bounty = 0; this.cost = 0; this.tally = { cars: 0, down: 0, traps: 0, blocks: 0, spikes: 0, hits: 0 }; this.seen = false; this.strange = false; /** Has any of them seen the car yet? Until then passers-by tell them where it is. */ this.met = false; this.shown = 1; for (const u of this.units) this.release(u); this.units = []; this.traffic.police = []; }
  begin() {
    this.state = 'hunt'; this.blocks.ready();
    this.awareness = new Awareness(this);
    this.board.open(true); this.drive.motor.choose('race'); this.drive.mood('chase'); this.tactics = new Tactics(); this.recruit(); this.wait = this.units.length ? 0 : 3; emit('pursuit', {}); this.sound.ping(196, .7, .08, 'sawtooth'); this.sound.ping(147, .9, .08, 'sawtooth', .16);
    if (!this.store.told) { this.store.told = true; this.save(); setTimeout(() => this.on && this.ui.hint('Get out of their sight. On the map: <b>red triangles</b> are traps to pull down on them, <b>blue houses</b> are hideouts', 9000), 5200); }
  }
  /** Police cars that are on patrol close by turn their siren on. */
  recruit() { const T = this.traffic, c = this.target; for (let i = T.v.length - 1; i >= 0; i--) { const v = T.v[i]; if (T.types[v.t].id !== 'guardia_urbana' || Math.hypot(v.x - c.x, v.z - c.z) > 190 || this.units.length >= this.level.cars) continue; T.drop(i); this.add({ x: v.x, z: v.z, yaw: v.yaw, v: v.v }, null); } }

  add(at, way) { const D = this.drive, u = new Unit({ traffic: this.traffic, streets: this.streets, obstacles: D.obstacles, room: this.room, ask: (...a) => D.gps().tiles.ask(...a) }, at, way, ++this.k, Math.floor(this.heat), D.on ? D.body.spec : undefined); this.units.push(u); this.tally.cars++; this.traffic.police = this.units.map(q => q.item); this.signs(); return u; }
  /** Another car joins in, from round a corner. */
  async send(count = 1) {
    if (this.sending || !this.on || this.state === 'called') return;
    const request = this.sending = this.tally;
    try {
      const S = this.streets, D = this.drive, c = this.target, v = c.speed, G = D.gps(); await G.tiles.ready; if (this.sending !== request) return; const eye = D.on ? { x: c.x, z: c.z, fx: c.fx, fz: c.fz } : { x: c.x, z: c.z, fx: 0, fz: 0 };
      for (let i = 0; i < 26; i++) {
        const on = v > 6, front = on && hash(this.k * 7 + i, 5) < AHEAD_OF, back = on && !front, yaw = on ? Math.atan2(c.vx, -c.vz) + (back ? Math.PI : 0) + (hash(i, this.k) - .5) * (back ? 1.3 : 2) : hash(i, this.k + 9) * 6.283, r = back ? 88 + hash(i + 3, this.k) * 60 : 120 + hash(i + 3, this.k) * 130 + (front ? v * 2.5 : 0), q = S.nearest(c.x + Math.sin(yaw) * r, c.z - Math.cos(yaw) * r, 60, 4); if (!q || S.w[q.e] < 5 || Math.hypot(q.x - c.x, q.z - c.z) < 85 || !(back && (q.x - c.x) * c.vx + (q.z - c.z) * c.vz < 0) && S.clear(eye.x, eye.z, q.x, q.z) && Math.hypot(q.x - c.x, q.z - c.z) < 210) continue;
        const way = await G.tiles.ask('way', { from: [q.x, q.z], to: [c.x + c.vx * 3, c.z + c.vz * 3], mode: 'siren', under: { to: !!c.below } }); if (this.sending !== request || this.units.length >= this.level.cars) return; if (!way || way.len < 40 || way.len > 900) continue; const P = way.pts, at = { x: P[0], z: P[1], yaw: Math.atan2(P[4] - P[0], P[1] - P[5]), v: back ? clamp(v, 13, 36) : 13 }; if (!D.obstacles.free({ x: at.x, z: at.z, fx: Math.sin(at.yaw), fz: -Math.cos(at.yaw), hl: 2.6, hw: 1.1 })) continue; this.add(at, way); if (--count <= 0 || this.units.length >= this.level.cars) return;
      }
    } catch (e) { console.warn('no police car can come:', e.message); } finally { if (this.sending === request) this.sending = null; }
  }
  /** Out of the chase, back into the ordinary street, where it is towed or drives home when nobody looks. */
  release(u) { const T = this.traffic, v = u.item; v.chasing = false; v.racer = false; v.state.siren = 0; v.keep = 0; v.rest = 9; T.types[v.t].n++; if (!T.loose.includes(v)) { v.loose = this.drive.obstacles.asLoose(u.body, v); T.loose.push(v); } }

  // ---------- each step of the world, before the traffic moves
  step(dt) {
    if (!(dt > 0) || FILM) return; const D = this.drive, c = this.target; this.marks(dt); this.traps.step(dt, D.bike.pos, (what, p, b) => this.fell(what, p, b), D.on ? D.body : null); if (D.on && !this.scene.ghost) { const p = this.traps.hit(D.body, this.on); if (p) this.pull(p); } this.scene.step(dt / D.boost.pace); this.count(); this.radio.step(dt); this.board.step(dt, this); this.shelter(dt, c); this.point(dt);
    this.clock(dt); if (this.state === 'busted' || this.state === 'escaped') { this.after -= dt; this.idle(dt); if (this.after <= 0) this.close(); return; } if (!this.on) return;
    if (this.state === 'called') { if ((this.left -= dt) > 0) { this.last.yaw = D.body.yaw; return; } this.radio.say('call', this.last, { now: true }); this.last = { x: c.x, z: c.z, yaw: D.body.yaw }; return this.begin(); }
    this.t += dt; this.climb(dt); this.awareness.step(dt); this.look(dt, c);
    if (!this.on) return;
    this.force(dt, c); this.move(dt, c);
    if (this.state === 'hunt') this.arrest(dt, c);
    if (!this.on) return;
    this.streetwork(dt, c); this.radio.warn(dt, this);
    if (D.on) this.bounty += dt * BOUNTY.second * Math.floor(this.heat) * (this.seen ? 1 : .35); if (this.radio.idle && this.seen && c.speed > 8) this.radio.say('way', this.last);
  }
  /** Time and wrecks make it worse. */
  climb(dt) { const by = RISES.findLastIndex(s => this.t >= s), was = Math.floor(this.heat); this.heat = clamp(Math.max(this.heat + dt / 260, by), 1, 5); const n = Math.floor(this.heat); if (n > was) { this.radio.say('heat', this.last, { n }); this.board.level(n); this.sound.ping(233, .5, .07, 'sawtooth'); this.sound.ping(311, .7, .07, 'sawtooth', .14); } }
  /** Does the car stand there without a sound while they search? */
  get still() { return this.state === 'search' && this.quiet > STILL; }
  /** Metres from which they see the car: fewer while they search, and fewer still if it stands still. */
  get sight() { return this.level.sees * (this.state === 'search' ? .8 * (this.still ? QUIET : 1) : 1); }
  /** Who sees the car, and what happens when nobody does. */
  look(dt, c) {
    this.quiet = c.speed < .6 ? (this.quiet || 0) + dt : 0;
    if ((this.peek = (this.peek || 0) - dt) <= 0) {
      this.peek = .18; const L = this.level, D = this.drive; this.strange = D.on && (!!this.dyed || !!this.wanted && D.car !== this.wanted); const range = this.away || this.refuge.on ? 0 : this.hidden && this.hidden !== TUNNEL && this.state === 'search' ? HIDDEN : this.strange && this.state === 'search' ? STRANGER : this.sight; let any = this.awareness.seesFromAir;
      for (const u of this.units) { const d = u.far(c); u.sees = !u.dead && d < range && (this.state !== 'search' || inCone(u.body, c.x, c.z)) && !apart(u.body, c) && (d < 9 || c.below || this.streets.clear(u.x, u.z, c.x, c.z)); any ||= u.sees; } if (!any && range) for (const b of this.blocks.list) if (b.state === 'up' && Math.hypot(b.x - c.x, b.z - c.z) < 60) any = true; this.seen = any;
    }
    if (this.seen && !this.met) { this.met = true; this.radio.say('seen', { x: c.x, z: c.z, yaw: this.last.yaw }, { now: true }); } if (!this.met) { this.last.x = c.x; this.last.z = c.z; if (this.t < TOLD) return; this.met = true; }
    if (this.seen) { this.last.x = c.x; this.last.z = c.z; this.last.yaw = c.speed > 2 ? Math.atan2(c.vx, -c.vz) : this.last.yaw; if (this.state === 'search') { this.state = 'hunt'; this.evade = 0; this.dyed = false; this.wanted = this.drive.car; if (this.drive.on) this.radio.car = this.name; this.radio.say('again', this.last, { now: true }); this.board.flash('Spotted'); } this.evade = Math.max(0, this.evade - dt * 2.2); return; }
    if (this.state === 'hunt') { this.evade += dt * (this.away || this.refuge.on ? 3 : 1); if (this.evade >= this.level.evade) { this.state = 'search'; this.cool = 0; this.radio.say(bird.on ? 'bird' : 'lost', this.last, { now: true }); this.board.flash('Cooldown', 'Stay out of sight'); this.sound.ping(392, .4, .05, 'triangle'); } return; }
    if (this.strange && !this.swap) { this.swap = true; this.radio.say('swapped', this.last); } this.cool += dt * (this.hidden ? COOLS[this.hidden.kind] : 1) * (this.strange ? 1.4 : 1); if (this.cool >= this.level.search) this.escape();
  }
  /** Keeps as many police cars in the chase as its level asks for. */
  force(dt, c) {
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i], d = u.far(c); u.order = u.attackSide = null; if (u.dead) { if (!u.told) { u.told = true; this.tally.down++; const pts = BOUNTY.down * Math.floor(this.heat); this.bounty += pts; this.heat = Math.min(5, this.heat + .22); this.board.flash('Police car disabled', `+${pts.toLocaleString('en-US')}`); this.radio.say('down', u.body, {}); this.climbOut(u); } if (u.body.speed < .4 && (!u.item.air || u.item.air.done)) { this.release(u); this.units.splice(i, 1); } continue; }
      if (u.doom) continue; if (u.hopeless(d) || d > 150 && u.lost > 2) { this.traffic.unseen(u.item, this.drive.bike.pos) || d > 200 ? null : this.release(u); this.units.splice(i, 1); }
    }
    this.traffic.police = this.units.map(u => u.item);
    if (this.sending || this.units.length >= this.level.cars) { this.wait = 0; this.request?.clear(); this.request = null; return; }
    if (!this.request && this.state === 'hunt') {
      const caller = this.units.find(u => u.sees && !u.dead);
      if (caller) { this.request = new BackupCall(this, caller); this.wait = Math.min(this.wait, this.level.next - 4); }
    }
    this.request?.step(dt, this); this.wait += dt;
    if (this.backup === 0) {
      const count = this.request ? Math.min(2, this.level.cars - this.units.length) : 1;
      this.request?.clear(); this.request = null; this.wait = 0; this.send(count);
      if (this.t > 30 && hash(this.k, 77) < .3) this.radio.say('back', this.last);
    }
  }
  /** Seconds until the next car joins; null if all are there. */
  get backup() { return this.on && this.state !== 'called' && this.units.length < this.level.cars ? Math.max(0, (this.request?.seconds ?? (this.units.length ? this.level.next : 3)) - this.wait) : null; }
  climbOut(u) { const c = u.body, P = this.traffic.people, side = hash(u.n, 5) < .5 ? -1 : 1, x = c.x - c.fz * side * (c.hw + .7), z = c.z + c.fx * side * (c.hw + .7), p = P.make({ id: 'guardia', x, z, yaw: c.yaw - side * Math.PI / 2, mode: 'walk', sp: 1.2, lead: { gone: 1 } }); u.item.state.empty = 1; if (p) { this.drive.street.bodies.face(p, 9); setTimeout(() => !p.gone && this.drive.street.bodies.gest(p, 'fist', 4), 900); } }
  move(dt, c) {
    const all = this.outlines(), t = this.seen || !this.met || this.state === 'hunt' && this.evade < 2.4 ? c : null, L = [...this.units].sort((a, b) => a.far(c) - b.far(c)); if (t) this.comb = null; else (this.comb ??= new Search(this.streets, this.last)).step(dt);
    this.tactics?.step(dt, this, c);
    for (const u of this.units) { u.calm = !t && this.state === 'search'; u.step(dt, t || this.comb.goal(u) || this.last, all, !!t, L.indexOf(u)); }
    if (this.drive.on) for (const u of this.units) { if (u.touch > 0) u.touch -= dt; }
  }
  /** The police cars, as the other players are told of them. */
  convoy() { return this.units.map(u => ({ id: u.n, x: u.body.x, z: u.body.z, yaw: u.body.yaw, v: u.body.v, dents: packDents(u.body.damage?.dents), wrecked: u.dead })); }
  outlines() { const D = this.drive, all = D.races.all(); for (const u of this.units) all.push(u.outline); return all; }
  /** Slow, with a police car beside: that is an arrest. */
  arrest(dt, c) {
    let close = 0; for (const u of this.units) if (!u.dead && u.sees && u.far(c) < NEAR) close++; const slow = c.speed < (c.afoot ? 7 : CREEPS), was = this.caught; this.caught = clamp(this.caught + (close && slow && !this.away ? dt * (.85 + .1 * close) / (CAUGHT - .3 * Math.floor(this.heat)) : -dt * .55), 0, 1); if (this.caught > .3 && was <= .3) this.sound.ping(880, .15, .05, 'square'); if (this.caught >= 1) this.bust();
  }
  streetwork(dt, c) {
    const L = this.level, D = this.drive; if (L.block && this.state === 'hunt' && this.seen && D.on && c.speed > 11 && !this.blocks.list.length && (this.nextBlock -= dt) <= 0) { const nail = this.heat >= 4 || this.heat >= 3 && hash(this.k, 21) < .45, b = this.blocks.raise(c, { nail, hidden: q => !this.streets.clear(c.x, c.z, q.x, q.z) }); this.nextBlock = b ? L.block : 2.5; if (b) { const at = { x: b.x, z: b.z, yaw: this.last.yaw }; this.radio.say(b.nail ? 'spikes' : 'block', at, { now: true, side: b.nail?.side }); this.board.flash(b.nail ? `Spikes ${b.nail.side}` : 'Roadblock ahead', '', 'warn'); this.k++; this.teach(); } }
    this.blocks.step(dt, this.scene.ghost ? null : D.on || this.on ? c : null, (what, b) => {
      if (what === 'burst') { this.tally.spikes++; (D.body.damage ??= new Damage()).burst(D.body); this.radio.say('burst', this.last, { now: true }); this.board.flash('Tyres burst', 'A hideout has new ones', 'warn'); this.sound.one('crash', .7, { rate: 1.5 }); for (const a of [0, .07, .15]) this.sound.one('knock', .7, { rate: .6, at: a }); }
      else if (what === 'through') this.through(b);
    });
  }
  /** The keys for a roadblock, before the first few. */
  teach() { const S = this.store; if ((S.lessons ??= 0) >= LESSONS) return; S.lessons++; this.save(); this.ui.hint('<kbd>C</kbd> slows time: <b>green</b> is the gap. <kbd>Shift</kbd> rams: a police car is light where it shines <b>orange</b>', 7000); }
  /** Past roadblock b. Without a scratch that gives back boost and slow motion. */
  through(b) {
    const D = this.drive, clean = !b.touched.size && Math.abs(this.blocks.beside(b, D.body)) < GAP, pts = BOUNTY.block * Math.floor(this.heat) * (clean ? CLEAN : 1) + b.rammed * BOUNTY.down * Math.floor(this.heat); this.tally.blocks++; this.bounty += pts; D.boost.release(); if (clean) { D.boost.refill(REWARD); this.sound.ping(660, .25, .05, 'triangle'); this.sound.ping(990, .4, .05, 'triangle', .09); }
    this.board.flash(b.rammed ? 'Rammed through' : clean ? 'Clean pass' : 'Roadblock passed', `+${pts.toLocaleString('en-US')}${clean ? `, boost +${REWARD * 100}%` : ''}`); this.radio.say('through', this.last);
  }
  /** The car strikes police car v of roadblock b: with the boost on it throws it aside. */
  ram(b, v) {
    b.touched.add(v); const D = this.drive, c = D.body, o = v.loose; if (!D.boost.on || c.speed < RAMS || v.air || !o) return;
    const side = Math.sign((o.z - c.z) * c.fx - (o.x - c.x) * c.fz) || 1, along = Math.max(0, c.v); o.damage ??= new Damage(); finish(o); toss(v, 2.4 + Math.random() * 1.6, side); o.vx = c.fx * (along + AHEAD_BY) - c.fz * side * ASIDE; o.vz = c.fz * (along + AHEAD_BY) + c.fx * side * ASIDE; v.state.siren = 0; c.spin *= STEADY;
    this.traps.blow(o); this.sound.one('boom', .55, { rate: 1.5, send: .4 }); this.tally.down++; if (!b.rammed++) { D.boost.release(); D.boost.watch(MOMENT); }
  }

  // ---------- traps and hideouts
  pull(p) {
    const t = this.traps.spring(p, this.drive.body, this.on ? this.units : []); if (!t) return; this.haul = { p, t, cars: 0, pts: 0 }; if (!t.doom.length || !this.scene.start(p, t)) this.drive.cinema();
    if (this.on) this.board.flash(wordOf(p), p.name); emit('trap', { id: p.id });
  }
  /** What a trap has brought in is told once, when the last of them has had its turn. */
  count() { const h = this.haul; if (!h || h.t.doom.some(d => !d.done) || h.t.t < 1.6 || this.scene.on) return; this.haul = null; if (h.cars && this.on) this.board.flash(h.cars > 1 ? `${h.cars} police cars out` : 'Police car out', `+${h.pts.toLocaleString('en-US')}`); }
  fell(what, p, b) {
    if (!b.police || !this.on) return; this.tally.traps++; this.tally.down++; const pts = BOUNTY.trap * Math.floor(this.heat), u = this.units.find(u => u.body === b), h = this.haul?.p === p ? this.haul : null; if (u) u.told = true; this.bounty += pts; this.heat = Math.min(5, this.heat + .22);
    if (h) { h.cars++; h.pts += pts; } else this.board.flash('Police car out', `+${pts.toLocaleString('en-US')}`); if (!h || h.cars === 1) this.radio.say(p.kind === 'ensaimada' ? 'pastry' : 'trap', b, { now: true });
  }
  /** In a hideout: they do not look there, and a mechanic does. Through a door one is let in only if nobody sees it. */
  shelter(dt, c) {
    const D = this.drive, R = this.refuge; R.step(dt, D.bike.pos); this.blind = this.seen ? 0 : (this.blind || 0) + dt; const hunted = this.state === 'search' || this.state === 'hunt', door = D.on && !R.on && !this.scene.on ? R.at(c) : null, side = D.on && !R.on && !door ? this.passages.find(h => Math.hypot(h.x - c.x, h.z - c.z) < INSIDE) : null, roof = D.on && hunted && this.streets.tunnels.dark > .5 ? TUNNEL : null, at = R.now?.p ?? door ?? side ?? roof;
    if (at !== this.place) { this.place = at; if (at && at !== roof && !R.on) this.board.flash(at.name, !hunted ? this.on ? 'Get away first' : 'Stop for the mechanic' : door ? this.blind > BLIND ? 'Slow down and go in' : 'They would see you go in' : this.state === 'search' ? 'They do not look here' : 'Shake them off first'); }
    if (door && hunted && this.blind > BLIND && R.enter(door, c)) { this.evade = Math.max(this.evade, this.level.evade); this.board.flash('Hidden', 'The throttle takes you out again'); }
    this.hidden = R.on ? R.now.p : hunted && !door ? side ?? roof : null; const d = D.body.damage, stop = (door ?? side) && !this.on && d && !d.dead && (d.wear > .02 || d.marked || d.flat) && c.speed < 1; this.mending = stop ? (this.mending || 0) + dt : 0; if (this.mending > 1.6) this.mend();
  }
  mend() { const D = this.drive, d = D.body.damage; this.mending = 0; if (!d || d.dead) return; d.mend(D.body); this.ui.toast('As good as new', 'The mechanic has seen nothing.', '', 2600); for (const [i, r] of [.9, 1.1, 1.3].entries()) this.sound.one('gear', .3, { rate: r, at: i * .16 }); }
  /** The car has another colour now: they look for the old one. */
  washed() { this.dyed = true; this.board.flash('New colour', 'They look for the old one'); this.sound.ping(660, .5, .06, 'sine'); this.sound.ping(990, .7, .06, 'sine', .1); }
  marks(dt) { const D = this.drive; this.ringA ??= new Marks(D.scene, D.streets, BLUE); if (!this.placed) { this.placed = true; for (const h of this.passages) { const q = D.streets.nearest(h.x, h.z, 90, 7); if (q) { h.x = q.x; h.z = q.z; } } if (!this.rings) { const doors = this.refuge.settle(); this.hideouts = [...this.passages, ...doors]; this.rings = [...this.passages, ...doors.map(p => p.ring)]; } this.signs(); } this.ringA.update(dt, D.bike.pos, D.on && !this.refuge.on ? this.rings : []); this.traps.point(this.on && this.state !== 'called', this.age = (this.age || 0) + dt); }
  /** During a chase the nearest hideout and the next trap ahead stay on the rim of the small map. */
  point(dt) {
    if ((this.pointed = (this.pointed || 0) - dt) > 0) return; this.pointed = .6; const G = this.drive.gps(), B = G?.blips, c = this.target, v = c.speed; if (!B) return; G.wide = this.state === 'search'; for (const b of this.rim ?? []) b.edge = false; this.rim = []; if (!this.on) return;
    const next = (L, cost) => { let best = null, least = Infinity; for (const q of L) { const k = cost(q, q.x - c.x, q.z - c.z); if (k < least) { least = k; best = q; } } return best; }, rim = (kind, q) => { const b = q && B.get(kind + ' ' + q.id); if (b) { b.edge = true; this.rim.push(b); } };
    rim('hideout', next(this.hideouts, (q, x, z) => Math.hypot(x, z))); rim('trap', next(this.traps.places, (q, x, z) => { const d = Math.hypot(x, z); return d > AHEAD || this.traps.spent(q) ? Infinity : d * (v > 4 ? 1.6 - (x * c.vx + z * c.vz) / (d * v || 1) : 1); }));
  }
  /** On both maps: traps, hideouts and, during a chase, the police. */
  signs() {
    const G = this.drive.gps(); if (!G?.blips) { this.placed = false; return; } for (const h of this.hideouts) { h.moved = () => { const b = G.blips.get('hideout ' + h.id); if (b) { b.x = h.x; b.z = h.z; } }; G.blips.add({ id: 'hideout ' + h.id, x: h.x, z: h.z, icon: 'hideout', least: CLOSE_UP, label: h.name, edge: false, data: { text: HELP[h.kind] } }); } for (const p of this.traps.places) { p.moved = () => { const b = G.blips.get('trap ' + p.id); if (b) { b.x = p.x; b.z = p.z; } }; G.blips.add({ id: 'trap ' + p.id, x: p.x, z: p.z, icon: 'trap', least: CLOSE_UP, label: p.name, data: { text: 'Drive through its feet with the police behind you.' } }); }
    for (let i = 0; i < 8; i++) G.blips.add({ id: 'cop ' + i, x: 0, z: 0, icon: 'cop', label: 'Guàrdia Urbana', edge: true, live: () => { const u = this.units[i]; return u && !u.dead && this.on && u !== this.request?.caller ? [u.x, u.z] : null; }, cone: () => { const u = this.units[i]; return u && this.state === 'search' ? { yaw: u.body.yaw, half: CONE.half, far: this.sight } : null; } });
  }

  // ---------- how it ends
  finish(state) {
    this.clearOrders(); this.radio.quietWarnings(); this.awareness?.stop(); this.awareness = null;
    const D = this.drive;
    this.state = state; this.after = CARD; this.bounty = Math.round(this.bounty / 10) * 10;
    D.motor.choose(D.races.on ? 'race' : 'sport'); D.mood(D.races.on ? 'race' : null);
    this.board.open(false); this.blocks.clear(); this.hidden = null; this.dyed = false; this.scene.end(); if (state === 'escaped') this.refuge.leave(); else this.refuge.end();
    return this.store;
  }
  escape() {
    const S = this.finish('escaped'), record = this.bounty > S.best; S.escapes++; S.bounty += this.bounty; S.best = Math.max(S.best, this.bounty); this.save(); this.radio.say('gone', this.last, { now: true }); for (const u of this.units) this.release(u); this.units = []; this.traffic.police = []; this.sound.found(); emit('gotaway', { bounty: this.bounty });
    this.swap = false;
    if (this.drive.races.on) { this.board.flash('Escaped', `+${this.bounty} bounty`); return this.close(); }
    this.board.result({ won: true, time: this.t, bounty: this.bounty, total: S.bounty, record, heat: Math.floor(this.heat), cost: this.cost, ...this.tally }, () => this.close());
  }
  bust() {
    this.drive.races.giveUp();
    if (this.drive.races.pending) this.drive.races.close();
    const S = this.finish('busted'), D = this.drive, R = D.races.store, fine = Math.min(R.money, balance(D.saved()), FINE * Math.floor(this.heat)); S.busts++; R.money -= fine; this.save(); this.radio.say('busted', this.last, { now: true }); this.sound.ping(110, 1.2, .1, 'sawtooth'); this.sound.ping(82, 1.6, .1, 'sawtooth', .12); emit('busted', {}); D.held = true; this.caughtAt = D.on; this.officers();
    this.board.result({ won: false, time: this.t, bounty: this.bounty, fine, money: R.money, heat: Math.floor(this.heat), cost: this.cost, ...this.tally }, () => this.close());
  }
  /** Two of them get out and walk up to the car. */
  officers() { const D = this.drive, c = this.target; [...this.units].sort((a, b) => a.far(c) - b.far(c)).slice(0, 2).forEach((u, i) => { const b = u.body, p = this.traffic.people.make({ id: 'guardia', x: b.x - b.fz * -(b.hw + .6), z: b.z + b.fx * -(b.hw + .6), yaw: b.yaw, mode: 'walk', sp: 1.5, lead: { gone: 1 } }); if (!p) return; const k = i ? 1 : -1, x = c.x + c.fx * .4 - c.fz * k * (c.hw + .8), z = c.z + c.fz * .4 + c.fx * k * (c.hw + .8), S = D.street.bodies; S.lead(p, 30, (q, s) => { if (S.go(q, x, z, 2.6, s, .35)) q.yaw = c.yaw - k * Math.PI / 2; }); }); }
  idle(dt) { const c = this.target; for (const u of this.units) u.drive(dt, { go: 0, brake: 1, steer: 0, hold: true, stick: true }); if (this.state === 'busted') c.speed && !c.afoot && (c.vx *= .9, c.vz *= .9); }
  /** The result is put away. After an arrest one stands before the nearest police station, without the car. */
  async close() {
    if (this.closing || this.state !== 'busted' && this.state !== 'escaped') return; const was = this.state; this.closing = true; this.board.result(null); this.after = 1e9;
    try { if (was === 'busted') { const D = this.drive; D.held = false; for (const u of this.units) this.release(u); this.units = []; this.traffic.police = []; if (D.on) { const v = D.car; D.leave(true); if (v) { const T = this.traffic, i = T.loose.indexOf(v); if (i >= 0) { T.loose.splice(i, 1); T.types[v.t].n--; } } else { D.out = false; D.tesla.root.position.y = -80; } } const P = D.foot.loss.police, s = P?.nearest(); if (s) { const d = P.door(s); await D.walk.set(d.x + Math.sin(d.yaw) * 1.6, d.z - Math.cos(d.yaw) * 1.6, d.yaw); this.ui.toast(s.name, 'They kept the car. You kept your shoes.', '', 4200); } } } finally { this.state = null; this.closing = false; this.swap = false; this.radio.stop();
      if (this.drive.races.pending) this.drive.races.showResult();
    }
  }
  /** The player is somewhere else at once, by map: nobody can follow that. */
  vanish() { this.refuge.end(); if (!this.on && this.state === null) return; if (this.drive.races.pending) this.drive.races.close(); for (const u of this.units) this.release(u); this.units = []; this.traffic.police = []; if (this.on) this.finish(null); this.state = null; this.board.result(null); this.blocks.clear(); this.radio.stop(); this.drive.held = false; }
  /** Something was hit. what: 'wall' or a vehicle. */
  struck(blow, what) { const b = what !== 'wall' && this.blocks.of(what); if (b) this.ram(b, what); if (what !== 'wall' && what.t !== undefined && this.traffic.types[what.t].id === 'guardia_urbana' && blow > 1.4 && !this.on && !this.state) this.rammed(what); if (!this.on || blow < 1.5) return; this.tally.hits++; this.cost += Math.round(what === 'wall' ? 120 + blow * 60 : 350 + blow * 190); if (what !== 'wall') this.bounty += BOUNTY.bump * Math.floor(this.heat); }
}
