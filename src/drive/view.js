import * as THREE from 'three';
import { angleTo, clamp, damp, lerp } from '../data.js';
import { H } from '../land.js';

const EYE = new THREE.Vector3(-.365, 1.155, .17), AT = new THREE.Vector3(), LOOK = new THREE.Quaternion(), TURN = new THREE.Euler(0, 0, 0, 'YXZ'), CLOSE = 5.6;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** The two views of the car: from behind, hanging back as it pulls away and swinging wide in a slide, and from the driver's seat. */
export class CarView {
  /** feel: of the bike; it knows how far a camera can stand back in a street. */
  constructor(feel) { this.feel = feel; this.inside = false; this.jar = 0; this.t = 0; this.reset(0); }
  reset(yaw) { this.angle = yaw; this.back = CLOSE; this.free = CLOSE; this.look = 0; this.tip = 0; this.jar = 0; }
  /** A blow of so many metres a second. */
  shake(blow) { if (!calm.matches) this.jar = Math.min(1, this.jar + blow / 11); }

  /** drag: { look, tip, held } from the mouse; behind: looking back. */
  put(cam, dt, car, root, drag, behind) {
    this.t += dt; this.jar = damp(this.jar, 0, 6, dt);
    const r = cam.userData.rider ??= {}; r.x = car.x; r.z = car.z; r.h = H(car.x, car.z);
    this.inside ? this.seat(cam, dt, car, root, drag, behind) : this.chase(cam, dt, car, root, drag, behind);
    if (this.jar > .004) { const k = this.jar * .09; cam.position.x += Math.sin(this.t * 61) * k; cam.position.y += Math.sin(this.t * 73) * k * .7; cam.rotation.z += Math.sin(this.t * 57) * k * .35; }
    cam.updateProjectionMatrix();
  }

  chase(cam, dt, car, root, drag, behind) {
    const v = car.speed, going = v > 5 && car.v > 0 ? clamp(angleTo(car.yaw, Math.atan2(car.vx, -car.vz)), -.6, .6) * .55 : 0;
    this.angle += angleTo(this.angle, car.yaw + going) * (1 - Math.exp(-dt * (4.2 + v * .07)));
    this.back = damp(this.back, CLOSE + v * .017 + clamp(car.push2, -9, 8) * .07, 3.2, dt);
    const a = this.angle + drag.look + (behind ? Math.PI : 0), sx = Math.sin(a), sz = -Math.cos(a), high = 1.95 + v * .003, room = this.feel.room(car.x, 1.5, car.z, -sx, -sz, this.back);
    this.free = room < this.free ? damp(this.free, room, 16, dt) : damp(this.free, room, 3, dt); const d = Math.min(room, this.free), near = 1 - clamp(d / this.back, 0, 1), climb = root.userData.climb * Math.cos(a - car.yaw);
    const w = { x: car.x - sx * d, z: car.z - sz * d }; this.feel.B.s.bumpPosts(w, .2);
    cam.position.set(w.x, root.position.y + high + near * .7 - climb * d * .85 - drag.tip * 2, w.z);
    if (cam.position.y < .5) cam.position.y = .5;
    cam.rotation.order = 'YXZ'; cam.rotation.set(-.115 - near * .2 + Math.atan(climb) * .85 + drag.tip * .5, -Math.atan2(car.x + sx * 5 - w.x, w.z - car.z - sz * 5), 0);
    cam.fov = damp(cam.fov, 61 + 19 * clamp(v / 50, 0, 1) ** 1.25, 5, dt);
  }

  seat(cam, dt, car, root, drag, behind) {
    const into = clamp(car.spin * .16, -.16, .16); this.look = damp(this.look, (behind ? 2.7 : into) + drag.look, behind ? 12 : 6, dt); this.tip = damp(this.tip, drag.tip, 9, dt);
    AT.copy(EYE); AT.x += clamp(-car.side2 * .0022, -.03, .03); AT.z += clamp(car.push2 * .003, -.035, .03); AT.applyQuaternion(root.quaternion).add(root.position); cam.position.copy(AT);
    LOOK.setFromEuler(TURN.set(-.075 + this.tip, -this.look, 0)); cam.quaternion.copy(root.quaternion).multiply(LOOK); cam.rotation.setFromQuaternion(cam.quaternion, 'YXZ'); cam.rotation.z *= .55;
    cam.fov = damp(cam.fov, lerp(66, 77, clamp(car.speed / 50, 0, 1)), 5, dt);
  }
}
