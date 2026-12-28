const ease = t => t * t * (3 - 2 * t);
export const DOORS = ['fl', 'fr', 'rl', 'rr'];

/** Each hinge is local to its parent. The rear doors of the Model X fold at the roof rail as the upper panels lift. */
export class Doors {
  constructor(joints) {
    this.joints = joints;
    this.target = new Set();
    this.progress = { fl: 0, fr: 0, rl: 0, rr: 0 };
  }
  open(key) { return this.target.has(key); }
  toggle(key) {
    if (!this.joints['door_' + key]) return;
    if (this.open(key)) this.target.delete(key); else this.target.add(key);
  }
  close() { this.target.clear(); }
  get movingOrOpen() { return this.target.size > 0 || DOORS.some(key => this.progress[key] > 0); }
  step(dt) {
    let changed = false;
    for (const key of DOORS) {
      const target = +this.open(key), old = this.progress[key]; if (target === old) continue;
      const wing = this.joints['wing_' + key], door = this.joints['door_' + key], side = key[1] === 'l' ? -1 : 1;
      const delta = dt / (wing ? 3.8 : .76), t = this.progress[key] = target ? Math.min(1, old + delta) : Math.max(0, old - delta);
      if (wing) {
        const lift = ease(t);
        wing.rotation.z = side * 1.5 * lift;
        door.rotation.z = -side * (.42 * lift + .34 * Math.sin(Math.PI * lift));
      } else door.rotation.y = side * (key[0] === 'f' ? 1.14 : 1.12) * ease(t);
      changed = true;
    }
    return changed;
  }
}
