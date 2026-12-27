import { CAT } from '../models/index.js';
import { launch } from './yard.js';

const SEEN = 1500, FETCH = 45, DROP = 260;
/** How far away a boat still shows its near version: a dinghy a street's width, a superyacht the whole basin. */
const nearOf = length => Math.min(230, Math.max(42, length * 3.6));
/** Metres from the hull within which the close version is drawn. */
const closeOf = length => 13 + length * .07;
const MOST = [[16, 4, 8], [30, 3, 6], [Infinity, 2, 4]];

/** Metres from a place on the map to the side of a boat, 0 aboard. */
function gap(boat, x, z) {
  const s = Math.sin(boat.yaw), c = Math.cos(boat.yaw), dx = x - boat.x, dz = z - boat.z;
  return Math.hypot(Math.max(0, Math.abs(dx * s - dz * c) - boat.length / 2), Math.max(0, Math.abs(dx * c + dz * s) - boat.beam / 2));
}

/** All boats of one model. Each is drawn far, near or close, by where the eye is; the close version is only built when somebody walks up to one, and let go again. */
export class Kind {
  constructor(scene, id, ready) {
    const { length } = CAT[id].meta.hull;
    [, this.mostClose, this.mostNear] = MOST.find(([limit]) => length < limit);
    Object.assign(this, { scene, id, length, boats: [], close: null, near: null, far: null, fetching: false });
    Promise.all([launch(scene, id, 1, 240), launch(scene, id, 0, this.mostNear + this.mostClose)]).then(([far, near]) => {
      for (const mesh of far.meshes) mesh.castShadow &&= length > 20;
      Object.assign(this, { far, near });
      ready();
    }).catch(error => console.error(`port: ${id} could not be built, so its berths stay empty`, error));
  }
  /** The boats that move visibly. */
  get stirring() {
    return [...(this.close?.items ?? []), ...(this.near?.items ?? [])];
  }
  /** Sorts the boats into the three versions. */
  place(x, z) {
    if (!this.near) return;
    const reach = nearOf(this.length), close = [], near = [], far = [];
    let nearest = Infinity;
    for (const boat of this.boats) {
      boat.d = Math.hypot(boat.x - x, boat.z - z);
      if (boat.d > SEEN) continue;
      boat.gap = boat.d < reach + this.length ? gap(boat, x, z) : boat.d;
      nearest = Math.min(nearest, boat.gap);
      const near_ = boat.d < reach, close_ = boat.gap < closeOf(this.length) * (boat.held ? 1.25 : 1);
      (close_ ? close : near_ ? near : far).push(boat);
    }
    const by = (a, b) => a.gap - b.gap;
    if (this.close) near.push(...close.sort(by).splice(this.mostClose));
    else near.push(...close.splice(0));
    far.push(...near.sort(by).splice(this.mostNear + (this.close ? 0 : this.mostClose)));
    for (const boat of this.boats) boat.held = false;
    for (const boat of close) boat.held = true;
    if (this.close) this.close.items = close;
    this.near.items = near;
    this.far.items = far;
    if (nearest < FETCH && !this.close && !this.fetching) this.fetch();
    if (nearest > DROP && this.close) this.drop();
  }
  fetch() {
    this.fetching = true;
    launch(this.scene, this.id, -1, this.mostClose).then(crowd => {
      this.close = crowd;
    }).catch(error => console.warn(`port: no close version of ${this.id}`, error)).finally(() => {
      this.fetching = false;
    });
  }
  drop() {
    for (const mesh of this.close.meshes) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.close = null;
  }
  /** all: also the far ones, which only change when they are sorted. */
  draw(t, all) {
    if (this.close) this.close.pose(t, true);
    this.near?.pose(t, true);
    if (all) this.far?.pose(t, true);
  }
}
