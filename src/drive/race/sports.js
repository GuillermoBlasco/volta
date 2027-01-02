import { U } from '../../data.js';
import { assemble, follow } from '../car.js';
import { loadCar } from '../car-mesh.js';
import { CarBody } from '../body.js';
import { CarLook } from '../look.js';
import { MODELS } from '../models.js';
import { finishes, shared } from '../paint.js';
import { Under } from '../under.js';

const SEEN = 500;

/** A rival's sports car: the model the player drives away in at Saló Motors, in the paint of its owner. */
class SportLook extends CarLook {
  constructor(scene, streets, who) { super(scene, streets); this.root.name = 'rival-car'; this.root.visible = false; this.who = who; }
  async load() {
    const G = window.LDN, files = await loadCar(this.who.model), S = shared(MODELS[this.who.model].spec), materials = finishes(S), parts = assemble(...files, materials, S.dents);
    materials.wear(this.who.paint, this.who.hex); await G.drive.prepare(parts.m);
    this.model = parts.m; this.shell = parts.m.J.body; this.fit(parts.m); this.root.add(parts.m); this.seat(false);
    this.own = { step: follow(parts, S, this.root, G, { burns: () => true, far: SEEN }) }; return this;
  }
  /** v: the vehicle of the traffic it is drawn for. One that only stands there has no body, so it gets one. */
  take(v) {
    if (this.v === v) return; this.v = v; this.body = v.loose ?? new CarBody(MODELS[this.who.model].spec); this.under = new Under(this.streets, this.body);
    if (!v.loose) { this.body.place(v.x, v.z, v.yaw); this.body.rest(this.under); }
  }
}

/** The sports cars of the rivals who have one (`model` in places.js). Each is loaded when its owner first turns up, and kept. */
export class Sports {
  constructor(scene, streets) { this.scene = scene; this.streets = streets; this.looks = new Map(); this.seen = new Set(); this.t = 0; }
  clear() { this.seen.clear(); }
  /** True if the own car of v's driver stands for it; until that is loaded the traffic draws an ordinary one. */
  add(v, distance) {
    const { who } = v; let look = this.looks.get(who);
    if (!look) { this.looks.set(who, look = new SportLook(this.scene, this.streets, who)); look.load().catch(e => console.error('Cannot load the car of ' + who.name, e)); }
    if (!look.own || this.seen.has(look)) return false; if (distance > SEEN) return true;
    look.take(v); this.seen.add(look); return true;
  }
  draw(t) {
    const dt = Math.max(0, Math.min(.1, t - this.t)); this.t = t;
    for (const look of this.looks.values()) { look.root.visible = this.seen.has(look); if (look.root.visible) look.pose(dt, look.body, { brake: look.v.brake, night: U.uNight.value }); else look.v = null; }
  }
}
