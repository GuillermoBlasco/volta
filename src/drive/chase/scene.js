import { H } from '../../land.js';
import { angleTo, clamp, damp, lerp } from '../../data.js';
import { apart } from '../../tunnel/level.js';
import { Room } from '../room.js';
import { Pilot } from '../race/pilot.js';
import { racingLine } from '../race/route.js';
import { ahead } from './block.js';
import { KINDS } from './trap-kinds.js';

/** LONGEST: seconds of the player's own time; AFTER: seconds of the world behind the last blow; SLOW: how fast time runs at a blow; ROUND: seconds before and behind one that are slow; BLOWS: how many are; WIDE: degrees of the lens at first; TALL: metres from top to bottom of the picture where a car is hit. */
const LONGEST = 5, AFTER = .55, SLOW = .22, ROUND = [.05, .17], BLOWS = 2, WIDE = 40, TALL = 8.4;
/** The car while nobody sees it. ROAD: metres of its line, STEP: metres between two places on it, CORNER: metres round a crossing without a place, TURN: cosine of the sharpest turn into another street; GOES: metres a second at which it goes on at least; STOPS: metres a second squared at which it brakes for the end of the road; SWAY, LEANS: metres beside its line and radians off its direction at which it may drive, DRAWN: metres a second at which it is drawn back to there, GRIPS: how fast a slide is caught; OFF, TURNED: metres and radians from which it is put back on the road at the end, ELSEWHERE: metres from which it has been taken somewhere else; FREE: metres of road before it without traffic; PASSES: seconds after the scene for which it still passes through what stands there. */
const ROAD = 190, STEP = 4, CORNER = 2, TURN = -.3, GOES = 14, STOPS = 7, SWAY = .8, LEANS = .3, DRAWN = 5, GRIPS = 5, OFF = 3, TURNED = .4, ELSEWHERE = 40, FREE = 56, PASSES = 2.5;
/** Where the eye can stand, the best first: [metres past the trap, how far across the road (0 at the trap, 1 at the far edge), metres up]. */
const STANDS = [[25, 1.06, 1.5], [22, .55, 1.15], [29, .1, 1.5], [19, 1.06, 2.2], [32, .7, 1.7], [26, 1.15, 3.4], [16, .8, 1.6], [36, .5, 2.6]];

/** A trap comes down on the police: the eye stands at the roadside and looks back at it, time runs slowly round each blow, and the car keeps to the road by itself. Nobody sees it there, so nothing can stop it: the player gets it back on the road and at speed. */
export class Scene {
  constructor(drive) { this.drive = drive; this.now = null; this.pilot = null; this.passes = 0; }
  get on() { return !!this.now; }
  /** Does the car pass through everything? After a scene too, until it touches nothing. */
  get ghost() { return !!this.pilot || this.passes > 0; }

  /** p: the trap; t: what Traps.spring() gave. False if there is no place for the eye. */
  start(p, t) {
    const D = this.drive, seen = t.doom.filter(d => !d.late), stand = seen.length && !D.view.still && this.stand(p, t); if (!stand) return false;
    this.now = { p, t, stand, real: 0, seen, blows: seen.slice(0, BLOWS).map(d => d.t), last: Math.max(...seen.map(d => d.t)) }; this.look = null; this.lens = WIDE; this.cut = true; D.ui.root.classList.add('scene'); this.steer(); return true;
  }
  end() { if (!this.now) return; if (this.pilot) { this.passes = PASSES; this.land(this.drive.body, this.pilot.line[this.pilot.i]); } this.now = this.pilot = null; this.drive.boost.scene = null; this.drive.view.cut = true; this.drive.ui.root.classList.remove('scene'); }
  /** Puts car c back on the road if it has come off it. q: the place on its line. */
  land(c, q) {
    const far = Math.hypot(q.x - c.x, q.z - c.z), yaw = Math.atan2(q.dx, -q.dz), v = Math.min(c.speed, q.v); if (far > ELSEWHERE || far < OFF && Math.abs(angleTo(c.yaw, yaw)) < TURNED) return;
    this.drive.bike.pos.set(q.x, 0, q.z); c.place(q.x, q.z, yaw); c.vx = c.fx * v; c.vz = c.fz * v;
  }

  /** The place with the best view: no house in between, and as few trunks and posts as possible. */
  stand(p, t) {
    const room = p.in?.room ?? (this.room ??= new Room(this.drive.streets, this.drive.traffic)), at = (x, z) => [p.x + p.nx * z + p.nz * x, p.z + p.nz * z - p.nx * x], to = at(0, p.wide * .45); let best = null, least = Infinity;
    for (const [i, [far, across, up]] of STANDS.entries()) for (const side of [0, .12]) {
      if (p.in && across + side > 1) continue; const [x, z] = at(far * t.run, p.wide * (across + side)), dx = to[0] - x, dz = to[1] - z, d = Math.hypot(dx, dz); if (!room.free(x, z, .5, { high: up > 2 }) || room.open(x, z, dx / d, dz / d, d) < d - 2) continue;
      let cost = i * .4 + side; for (const [px, pz, r] of p.in ? [] : this.drive.streets.posts.near(x + dx / 2, z + dz / 2, d / 2)) { const u = ((px - x) * dx + (pz - z) * dz) / d; if (u > 0 && u < d && Math.abs((pz - z) * dx - (px - x) * dz) / d < r + .5) cost += u < 9 ? 3 : 1; }
      if (cost < least) { least = cost; best = { x, z, up }; }
    }
    return best;
  }

  /** A line on along the streets, round the corner too where none goes straight on, for the car to follow by itself. It does not lead into a tunnel. */
  steer() {
    const D = this.drive, c = D.body, S = D.streets, b = c.bore, open = e => !S.shut?.has(e) && !S.bores?.has(e), L = b ? this.along(b, c) : ahead(S, c.x, c.z, Math.atan2(c.vx, -c.vz), 0, ROAD, STEP, { corner: CORNER, least: TURN, open }); this.pilot = null; if (L.length < 5) return;
    const pts = new Float32Array(L.length * 4); let m = 0; L.forEach((q, i) => { if (i) m += Math.hypot(q.x - L[i - 1].x, q.z - L[i - 1].z); pts.set([q.x, q.z, 0, m], i * 4); });
    const line = racingLine({ pts, len: m, deep: b ? [[0, m, b.edge]] : [], steps: [], mode: 'car' }, S); if (!b) { line.at(-1).v = 0; for (let i = line.length - 2; i >= 0; i--) line[i].v = Math.min(line[i].v, Math.sqrt(line[i + 1].v ** 2 + 2 * STOPS * (line[i + 1].m - line[i].m))); }
    this.pilot = new Pilot(line, 1, 0); this.pilot.calm = 1e9; this.speed = Math.max(c.speed, GOES);
  }
  /** The same in a tunnel: the places along bore b, the way car c goes. */
  along(b, c) { const f = b.find(c.x, c.z, b.half + 3), L = []; if (!f) return L; const way = c.vx * Math.sin(b.yaw(f.s)) - c.vz * Math.cos(b.yaw(f.s)) < 0 ? -1 : 1; for (let m = 0; m < ROAD && f.s + m * way > 2 && f.s + m * way < b.long - 2; m += STEP) { const [x, z] = b.at(f.s + m * way, b.both ? f.off : 0); L.push({ x, z }); } return L; }
  /** What the hands do meanwhile. h: what the player's do. */
  hands(dt, h) {
    if (!this.now) return h; const D = this.drive, c = D.body; if (!this.pilot) return { ...h, go: .3, brake: 0, steer: 0, hold: false, boost: false };
    const q = this.pilot.hands(dt, c, [], null); return { ...h, ...q, go: c.speed > this.speed + 1 ? 0 : q.go, boost: false };
  }

  /** After each step of car c: draws it back to its line and catches its slide, without loss of speed, for the police may have hit it just before, and a bend can come too soon for its wheels. */
  rail(c, dt) {
    if (!this.pilot) return; const q = this.pilot.line[this.pilot.i], off = (c.z - q.z) * q.dx - (c.x - q.x) * q.dz, d = clamp(off - clamp(off, -SWAY, SWAY), -DRAWN * dt, DRAWN * dt); c.x += q.dz * d; c.z -= q.dx * d;
    const k = 1 - Math.exp(-dt * GRIPS), v = c.speed, way = Math.atan2(q.dx, -q.dz), turned = angleTo(way, c.yaw), lean = clamp(turned, -LEANS, LEANS), vx = lerp(c.vx, Math.sin(way + lean) * v, k), vz = lerp(c.vz, -Math.cos(way + lean) * v, k), l = Math.hypot(vx, vz);
    if (lean !== turned) { c.yaw += (lean - turned) * k; c.spin *= 1 - k; c.turn(); } if (l > .1) { c.vx = vx / l * v; c.vz = vz / l * v; }
  }
  /** Takes the traffic off the road before car c, where the eye does not see it go. */
  clear(c) {
    const T = this.drive.traffic, { p, stand } = this.now, { line, i } = this.pilot, road = line.slice(i, i + FREE / STEP), lx = p.x - stand.x, lz = p.z - stand.z;
    for (let k = T.v.length - 1; k >= 0; k--) { const v = T.v[k]; if (v.run || v.route || v.keep || v === T.aboard || apart(v, c) || (v.x - stand.x) * lx + (v.z - stand.z) * lz > 0 || !road.some(q => Math.hypot(v.x - q.x, v.z - q.z) < STEP)) continue; T.drop(k); }
  }

  /** Once a step of the world, real seconds: how fast time runs, and when it is over. */
  step(real) {
    const N = this.now, c = this.drive.body; if (!N) { if (this.passes > 0 && ((this.passes -= real) < 0 || this.drive.obstacles.touches(c).next().done)) this.passes = 0; return; }
    N.real += real; const { t } = N.t, P = this.pilot; if (P) this.clear(c);
    this.drive.boost.scene = N.blows.some(b => t > b - ROUND[0] && t < b + ROUND[1]) ? SLOW : 1;
    if (N.real > LONGEST || t > N.last + AFTER || !this.drive.on || P && c.bore && P.line.at(-1).m - P.m < c.speed * .6) this.end();
  }

  /** After the camera of the car has been put where it belongs. */
  film(cam, real) {
    const N = this.now; if (!N) return; const { p, t, stand } = N, S = this.drive.streets, near = [...N.seen].sort((a, b) => a.t - b.t), next = near.find(d => t.t < d.t + ROUND[1]) ?? near.at(-1), c = next.u.body, k = clamp(1.1 - (next.t - t.t) * .8, .2, .86);
    const to = [lerp(p.x + p.nx * p.wide * .35, c.x, k), lerp(2.4 + (p.y ?? 0), 1 + (next.u.item.y || 0), k), lerp(p.z + p.nz * p.wide * .35, c.z, k)]; this.look = this.look?.map((v, i) => damp(v, to[i], 9, real)) ?? to;
    const [ax, ay, az] = this.look, creep = N.real * .35, dx0 = ax - stand.x, dz0 = az - stand.z, far = Math.hypot(dx0, dz0) || 1, x = stand.x + dx0 / far * creep, z = stand.z + dz0 / far * creep;
    const ground = H(x, z), y = p.in ? p.y + stand.up : Math.max(stand.up, S.height(x, z) + .3), dx = ax - x, dz = az - z, shake = Math.max(0, ...t.doom.map(d => d.done ? .02 * Math.exp(-(t.t - d.t) * 7) : 0));
    Object.assign(cam.userData.rider, { x, z, h: ground }); cam.position.set(x, y, z); this.lens = damp(this.lens, clamp(Math.atan(TALL / 2 / Math.hypot(dx, dz)) * 360 / Math.PI, 15, WIDE), k > .5 ? 3.4 : .5, real); cam.fov = this.lens; cam.rotation.order = 'YXZ';
    cam.rotation.set(Math.atan2(ay + H(ax, az) - ground - y, Math.hypot(dx, dz)) + Math.sin(N.real * 61) * shake, -Math.atan2(dx, -dz) + Math.cos(N.real * 53) * shake, 0); cam.updateProjectionMatrix();
    if (this.cut) { cam.userData.cut = true; this.cut = false; }
  }
}
/** What the screen says when a trap goes. */
export const wordOf = p => KINDS[p.kind].word;
