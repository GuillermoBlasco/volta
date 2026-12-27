import * as THREE from 'three';
import { clamp, damp } from '../data.js';
import { model } from '../world.js';
import { single } from '../kit.js';
import { whole, rise } from '../land.js';

const WHEELS = /^(rim|tyre|front|back)/, LAMP = { distance: 75, angle: .46, penumbra: .75, decay: 1.05, from: [0, .72, -2.2], to: [0, -.35, -16], power: 170 };

/** The player's car as it is drawn: the body rocks on its wheels, the front wheels turn, and the lamp of the bike lights the road, because one lamp more or less would rebuild every shader. */
export class CarLook {
  constructor(scene, streets) {
    this.streets = streets; this.root = whole(new THREE.Group()); this.root.name = 'own-car'; this.root.rotation.order = 'YXZ'; this.root.position.y = -80; this.root.userData.climb = 0; scene.add(this.root);
    this.shell = new THREE.Group(); this.sag = [0, 0, 0, 0]; this.way = 0; this.lamp = null;
  }
  async load(prepare) {
    const c = await model('car_own', 0, false); if (!c || c === 'later') throw new Error('the model car_own did not load');
    const m = this.model = single(c); for (const o of [...m.children]) if (!WHEELS.test(Object.keys(m.J).find(k => m.J[k] === o) || '')) this.shell.add(o);
    m.add(this.shell); await prepare?.(m); this.root.add(m);
    import('./car.js').then(q => q.equip(this, window.LDN, prepare)).catch(e => console.warn('Keeping the stand-in car', e));
    return this;
  }
  /** Stands somewhere without moving. */
  park(car) { this.pose(1, car, { brake: 0 }); }

  pose(dt, car, { brake, night = 0 }) {
    const S = this.streets, { x, z, fx, fz, yaw } = car, at = (a, b) => S.height(x + fx * a - fz * b, z + fz * a + fx * b), q = [at(1.4, -.8), at(1.4, .8), at(-1.45, -.8), at(-1.45, .8)], k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 16);
    this.kerb ??= [...q]; for (let i = 0; i < 4; i++) this.kerb[i] += (q[i] - this.kerb[i]) * k; const [fl, fr, bl, br] = this.kerb, R = this.root;
    const climb = rise(x, z, fx, fz, 1.4), lean = rise(x, z, -fz, fx, .85); R.userData.climb = damp(R.userData.climb, climb, 9, Math.min(dt, .5));
    R.position.set(x, (fl + fr + bl + br) / 4, z); R.rotation.set(Math.atan(climb) + Math.atan2((fl + fr - bl - br) / 2, 2.85), -yaw, Math.atan(lean) + Math.atan2((fr + br - fl - bl) / 2, 1.6));
    const [p, vp, r, vr] = this.sag, h = Math.min(dt, 1 / 30), spring = (a, v, to) => { const w = v + ((to - a) * 95 - v * 11) * h; return [a + w * h, w]; };
    this.sag = [...spring(p, vp, clamp(car.push2 * .0052, -.06, .045)), ...spring(r, vr, clamp(car.side2 * .0042, -.06, .06))]; this.shell.rotation.set(this.sag[0], 0, this.sag[2]);
    this.way += car.v * dt; this.model?.tick?.(performance.now() / 1000, { roll: this.way / .32, speed: car.v, brake, steer: car.steer });
    if (this.lamp) this.lamp.intensity = night * LAMP.power;
    this.own?.step(dt, car, brake, night);
  }

  /** Through one's own eyes there is no driver in the seat. */
  seat(own) { const J = this.model.J; if (J.crew) J.crew.visible = !own; }

  takeLamp(lamp) { this.lamp = lamp; this.was = { distance: lamp.distance, angle: lamp.angle, penumbra: lamp.penumbra, decay: lamp.decay, at: lamp.position.clone(), to: lamp.target.position.clone(), home: lamp.parent }; for (const k of ['distance', 'angle', 'penumbra', 'decay']) lamp[k] = LAMP[k]; lamp.position.set(...LAMP.from); lamp.target.position.set(...LAMP.to); this.root.add(lamp, lamp.target); }
  giveLamp() { const l = this.lamp, w = this.was; if (!l) return; for (const k of ['distance', 'angle', 'penumbra', 'decay']) l[k] = w[k]; l.position.copy(w.at); l.target.position.copy(w.to); w.home.add(l, l.target); l.intensity = 0; this.lamp = null; }
}
