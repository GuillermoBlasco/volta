import { image } from '../hero/clothes.js';
import { Hero } from '../hero.js';
import { fabric, texture } from '../hero/skin.js';
import { solve } from '../hero/acts.js';
import { INDEX } from '../hero/rig.js';
import { single } from '../kit.js';
import { model } from '../world.js';
import { Distant, MAX, dissolve } from './distant.js';
import { Names } from './names3d.js';
import { lookOf } from './me.js';
import { packLook } from './people.js';
import { detour } from './give-way.js';
import { advance, pose } from './motion.js';

const FULL = 4;
class Close {
  constructor(r, bike) {
    this.look = r.look;
    this.fade = { value: 0 };
    this.hero = new Hero(null, r.look, fabric());
    this.hero.eyes(false);
    this.body = this.hero.body;
    this.bike = single(bike);
    for (const m of this.bike.meshes) {
      const was = m.material;
      m.material = was.clone();
      m.material.onBeforeCompile = was.onBeforeCompile;
      m.material.customProgramCacheKey = () => was.customProgramCacheKey();
    }
  }
  async load() {
    const h = await this.hero.load();
    h.root.add(this.bike);
    h.root.traverse(o => o.castShadow = false);
    for (const m of h.worn) dissolve(m, this.fade);
  }
  dispose() {
    const h = this.hero;
    h.root.removeFromParent();
    h.face?.dispose?.();
    for (const m of Object.values(h.L).flat()) m.geometry.dispose();
    h.hat?.geometry.dispose(); h.helm?.shell.dispose(); h.hat?.material.dispose();
    const m = h.fabric.body;
    m.map.dispose(); m.normalMap.dispose(); m.dispose(); h.skel.dispose();
    for (const o of this.bike.meshes) o.material.dispose();
  }
  draw(r, camera) {
    const h = this.hero;
    h.cam = camera;
    this.fade.value = r.detail * r.alpha;
    h.root.position.set(r.x, r.y, r.z);
    h.root.rotation.set(r.pitch, -r.yaw, -r.lean);
    this.bike.visible = r.way === 'bike';
    if (this.bike.visible) this.bike.tick(r.time, r);
    h.wind(r.time, r.v);
    solve(this.body, pose(r));
    r.head = this.body.p[INDEX.head].y;
  }
}

export class Riders {
  static async load(G) {
    const [data, bike, wing, full, sheet] = await Promise.all([fetch('./data/companions.json').then(r => r.json()), model('bicing_bike', 1, false), model('pigeon', 1, false), model('bicing_bike', 0), image('./data/companions.webp')]);
    const group = new Riders(G, data, bike, wing, full, texture(sheet, true));
    await Promise.all([group.far.mesh, group.names.mesh].map(m => G.firsts?.ready(m, G.scene)));
    return group;
  }
  constructor(G, data, bike, wing, full, map) {
    this.G = G; this.full = full;
    this.far = new Distant(G.scene, data, bike, wing, map);
    this.names = new Names(G.scene);
    this.active = new Set();
    this.visible = [];
    this.street = [];
    this.map = G.gps.riders = [];
    G.traffic.riders = G.traffic.people.riders = this.street;
  }
  async load(r) {
    this.loading = true;
    const look = r.look, close = new Close(r, this.full);
    try {
      await close.load();
      await this.G.firsts?.ready(close.hero.root, this.G.scene);
      if (this.visible.includes(r) && r.want && r.look === look) {
        this.active.add(r); r.near = close; r.detail = 0; this.G.scene.add(close.hero.root);
      } else close.dispose();
    } catch (e) {
      close.dispose(); r.retry = r.time + 15;
    } finally { this.loading = false; }
  }
  step(all, dt, hidden) {
    const { camera } = this.G, list = this.visible;
    const old = this.map.length;
    list.length = this.street.length = this.map.length = 0;
    for (const r of all) {
      if (hidden || r.way === 'inside' || r.way === 'below') continue;
      const p = camera.position;
      r.d = Math.hypot(p.x - r.x, p.y - r.y - 1.4, p.z - r.z);
      advance(r, dt);
      if (r.ground && r.d < 180) {
        detour(r, this.G.traffic.v, dt);
        this.street.push(r);
      }
      this.map.push(r);
      if (r.d < 160) list.push(r);
    }
    if (old !== this.map.length && this.G.gps.big) this.G.gps.big.dirty = true;
    list.sort((a, b) => a.d - b.d + (b.near ? .75 : 0) - (a.near ? .75 : 0));
    if (list.length > MAX) list.length = MAX;
    let n = 0;
    for (const r of list) {
      if (r.style !== r.looks) {
        r.style = r.looks;
        const key = packLook(r.looks);
        if (key !== r.key) { r.key = key; r.look = lookOf(r.looks); }
      }
      r.want = r.way !== 'wing' && r.d < (r.near ? 19 : 16) && n++ < FULL;
    }
    for (const r of this.active) {
      const gone = !list.includes(r) || r.way === 'wing' || r.near.look !== r.look;
      if (gone || (!r.want && !r.detail)) {
        r.near.dispose(); this.active.delete(r); r.near = null; r.detail = 0;
      }
    }
    for (const r of list) {
      if (r.want && !r.near && !this.loading && this.active.size < FULL && !(r.retry > r.time)) this.load(r);
      r.detail = r.near ? Math.max(0, Math.min(1, r.detail + (r.want ? dt : -dt) * 4)) : 0;
      r.far = r.detail < 1;
      r.fly = r.way === 'wing' ? 1 : 0;
      r.near?.draw(r, camera);
    }
    this.far.update(list);
    this.names.update(list, camera, dt);
  }
}
