// People of the library (src/people/head/, docs/HEADS.md) who play a small part in the film: seated at a table or waiting. They live by a score of docs/HEAD-MOTION.md, which is a plain function of the shot's time, so any sliver of a frame can be asked for in any order.
import * as THREE from 'three';
import { LibraryPerson } from '../people/library.js';
import { actor } from '../people/head/motion.js';
const RAD = Math.PI / 180;

export class Resident {
  /** q: { cast: name in src/people/head/looks.js, at: [x, z], y: height of the floor, yaw, sit: height of the seat (none: stands), seed, look: [[t, who or place], ...], mood, do, arms, blink: as in a score } */
  constructor(q) { this.q = { y: 0, sit: 0, seed: 1, ...q }; this.face = new THREE.Group(); this.face.position.set(q.at[0], this.q.y, q.at[1]); this.face.rotation.y = -q.yaw * RAD; this.one = new LibraryPerson(q.cast, this.face); this.face.dispose = () => { this.one.dispose(); this.face.removeFromParent(); }; }
  async load(renderer) { await this.one.load(); if (renderer) this.one.paint(renderer); this.one.h.root.traverse(m => { m.frustumCulled = false; }); return this; }
  /** spot: where somebody or something is, as in Player: (who or place, t) -> a point of the world */
  set(t, spot) {
    const { q, one: { drive } } = this; this.face.updateWorldMatrix(true, false); if (!this.part) { const places = {}, look = q.look.map(([s, who], i) => { places['p' + i] = { at: drive.toOwn(spot(who, s).toArray()), face: who === 'him' }; return [s, 'p' + i]; }); this.part = actor({ ...drive.score, seed: q.seed, wanders: false, places, look: [[-9, 'p0'], ...look], mood: q.mood || [], do: q.do || [], arms: q.arms || [], blink: q.blink || [] }); }
    drive.show(this.part, t, { seat: q.sit, table: q.sit ? .74 : 0, seed: q.seed });
  }
}
