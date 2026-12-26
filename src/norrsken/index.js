import { Box3, Vector3, Matrix4, Frustum } from 'three';
import { H } from '../land.js';
import { U } from '../data.js';
import { LOOK } from '../light/finish.js';
import { Stage } from '../inside/stage.js';
import { breath } from '../transit/kit/breath.js';
import { atEntrance, FRAME, revolve, toOwn, toWorld, turned } from './entrance.js';
import { streetDoor, movingDoors } from './doors.js';
import { HouseFloors } from './walk.js';
import { level } from './plan.js';
import { visit } from './visit.js';
import { membersOf } from './members.js';
import { floorMap } from './map.js';

const effect = { con: 1.12, sat: 1.05, cool: 0, warm: 0.05, bloom: 0.06, open: 1 };
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const entrance = toWorld(revolve.x, revolve.z + 2.45);
const courts = new Box3(new Vector3(1, 0, 0), new Vector3(24, 16, 28));
const orbit = new Box3(new Vector3(48, 7.3, 4), new Vector3(61, 8.1, 15));
const townHall = new Box3(new Vector3(49, 14.9, 6), new Vector3(60, 16, 12));

export class Norrsken {
  constructor(below) {
    this.b = below;
    this.G = below.G;
    this.foot = below.foot;
    this.ui = this.G.ui;
    this.view = new Frustum();
    this.projection = new Matrix4();
    this.eye = new Vector3();
    this.foot.more.push(this);
    this.G.gps?.add({
      id: 'norrsken',
      x: entrance[0],
      z: entrance[1],
      icon: 'door',
      label: 'Norrsken House Barcelona',
      data: { text: 'Walk up to the revolving door and press E. The company bells are on the right.' },
    });
    this.veil = document.createElement('div');
    this.veil.style.cssText = 'position:fixed;inset:0;background:#12100e;transition:opacity .15s;opacity:0;pointer-events:none';
    this.G.renderer.domElement.after(this.veil);
  }

  get on() {
    return !!this.floors && this.foot.floor === this.floors;
  }
  get id() {
    return this.floors.storey(this.foot);
  }
  get plan2d() {
    const level = this.house.levels.get(this.id);
    return (level.map ??= floorMap(level.info));
  }
  get place() {
    const l = level(this.id);
    return { street: 'Norrsken House', hood: `${l.id} · ${l.name}`, cross: '', two: true };
  }
  own() {
    return toOwn(this.foot.pos.x, this.foot.pos.z);
  }

  frame(dt) {
    const p = this.G.bike.pos,
      distance = Math.hypot(p.x - entrance[0], p.z - entrance[1]);
    if (this.inside && !this.on) this.end();
    if (distance > 165) {
      if (this.front) this.front.group.visible = false;
      return;
    }
    if (!this.front) {
      this.front = streetDoor(this.G.streets);
      this.b.street.add(this.front.group);
    }
    this.front.group.visible = true;
    if (distance < 7) this.front.rotor.rotation.y += dt * (this.busy ? 1.8 : 0.48);
    if (distance < 52 && !this.loading && !this.failed) this.need().catch(() => {});
  }

  need() {
    return (this.loading ??= this.build().catch(e => {
      this.loading = null;
      this.failed = true;
      console.error('Norrsken House', e);
      throw e;
    }));
  }

  async build() {
    const [{ load }, { Daylight }, { HOUSE }] = await Promise.all([import('./load.js'), import('./daylight.js'), import('./skin.js')]);
    const house = await load(breath);
    const stage = new Stage(this.b),
      scene = stage.scene;
    this.y = H(...entrance) + this.G.streets.height(...entrance);
    const floors = new HouseFloors(house.head.levels, this.y);
    const daylight = new Daylight(house);
    const doors = movingDoors(house, floors);
    house.group.add(daylight.sky);
    scene.add(house.group);
    house.group.updateMatrixWorld(true);
    await this.G.firsts.ready(house.group, scene);
    daylight.sun(this.G.renderer, 'noon');
    house.group.position.set(FRAME.x, this.y, FRAME.z);
    house.group.rotation.y = -FRAME.yaw;
    house.group.updateMatrixWorld(true);
    Object.assign(this, { house, stage, scene, daylight, lights: HOUSE, doors, floors });
    return house;
  }

  stand(id, x, z, yaw) {
    const F = this.foot,
      [a, b] = toWorld(x, z);
    F.sat = null;
    F.land(this.floors, a, b, this.y + level(id).y, turned(yaw));
    F.last = [a, b, F.y];
    F.blend = null;
    this.G.walk.head = F.yaw;
    this.G.bike.camPitch = 0.11;
    this.G.bike.look = 0;
  }

  async fade(change) {
    this.veil.style.opacity = 1;
    try {
      await new Promise(resolve => setTimeout(resolve, 165));
      change();
      await nextFrame();
      await nextFrame();
    } finally {
      this.veil.style.opacity = 0;
    }
  }

  async enter() {
    const F = this.foot;
    if (this.on || this.busy || !F.on || F.away) return;
    this.busy = true;
    F.glide();
    this.ui.hint('Entering Norrsken House…');
    try {
      await this.need();
      if (F.away || !F.on || !atEntrance(F.pos)) return;
      await this.fade(() => {
        if (F.away || !F.on || !atEntrance(F.pos)) return;
        this.outsideView = F.view;
        F.view = 0;
        this.stand(0, ...this.house.levels.get(0).info.marks.enter, 0.75);
        this.b.mode = 'below';
        this.inside = true;
        this.members = membersOf(this);
        if (this.G.gps) this.G.gps.norrsken = this;
        this.visit = visit(this);
        F.loss.stop();
        this.G.sound.one('gear', 0.12, { rate: 0.6 });
        this.ui.toast(
          'Norrsken House',
          'Walk around the sofas to reception. Tap your card at the glass gates.',
          'FIKA is by the beach windows. The lifts are past the gates.',
          5500
        );
      });
    } catch (e) {
      if (!this.failed) console.error('Entering Norrsken House', e);
      this.ui.toast('Norrsken House', 'The house could not load. Press E to try again.', '', 4000);
    } finally {
      this.busy = false;
      this.ui.hint((F.h = ''));
    }
  }

  async leave(beach) {
    if (this.busy || !this.on) return;
    const F = this.foot;
    this.busy = true;
    try {
      await this.fade(() => {
        if (!this.on) return;
        const [x, z] = beach ? toWorld(31.2, -1.65) : entrance;
        F.land(null, x, z, undefined, turned(beach ? 0 : Math.PI));
        F.last = null;
        this.G.walk.head = F.yaw;
        this.G.bike.camPitch = this.G.bike.look = 0;
        if (F.left && !F.left.dock && !F.left.away) F.loss.start();
        this.end();
      });
    } finally {
      this.busy = false;
    }
  }

  end() {
    this.inside = false;
    this.foot.view = this.outsideView;
    if (this.G.gps) this.G.gps.norrsken = null;
    this.members?.leave();
    this.members = null;
    this.visit?.end();
    this.visit = null;
  }

  action() {
    if (this.busy) return null;
    if (this.on) return this.visit.action();
    if (!this.foot.away && atEntrance(this.foot.pos)) return ['Enter Norrsken House · Revolving door', () => this.enter()];
  }
  hint() {
    const action = this.action();
    return action ? `<kbd class="tap">E</kbd> ${action[0]}` : '';
  }
  key(k) {
    if (k !== 'use') return false;
    if (this.busy) return true;
    const action = this.action();
    if (!action) return false;
    action[1]();
    return true;
  }
  update(dt) {
    if (this.on) this.visit.update(dt);
  }

  render(finish, camera, dt) {
    const b = this.b,
      F = this.foot,
      scene = this.scene;
    b.mode = 'below';
    b.depth = 1;
    b.open(null);
    b.above.tick();
    if (b.hero.parent !== scene) scene.add(b.hero);
    if (camera.parent && camera.parent !== scene) scene.add(camera);
    this.stage.follow(F.pos.x, F.y, F.pos.z);
    const id = this.id,
      [x, z] = this.own();
    camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.house.group.matrixWorld));
    const stairs = x > 45 && x < 53 && z > 16 && id <= 0;
    const atrium = id >= 0 && id <= 2 && this.view.intersectsBox(courts);
    const flight = (id === 1 || id === 2) && (this.view.intersectsBox(orbit) || (x > 48 && x < 61 && z > 4 && z < 15));
    for (const [floor, l] of this.house.levels) {
      l.group.visible =
        floor === id ||
        (floor === 9 && atrium) ||
        (stairs && floor <= 0) ||
        (floor === 1 && ((id === 0 && atrium) || flight)) ||
        (floor === 2 && flight) ||
        (floor === 0 && id === 1 && atrium) ||
        (floor === 4 && id === 3 && this.view.intersectsBox(townHall));
    }
    this.members?.draw(id, camera, dt);
    const eye = this.house.group.worldToLocal(this.eye.copy(camera.position));
    const day = U.uDay.value,
      night = U.uNight.value,
      wet = U.uWet.value;
    this.daylight.set(eye, 'noon', day);
    this.lights.uLamp.value += 0.45 * night;
    this.lights.uDay.value.multiplyScalar(1 + 0.26 * (id === 0));
    this.lights.uTime.value += dt;
    this.lights.uBody.value[0].set(x, F.y - this.y, z, 1);
    this.doors.rotor.rotation.y += dt * (this.busy ? 1.8 : 0.45);
    const saved = {};
    for (const k in effect) {
      saved[k] = LOOK[k];
      LOOK[k] = effect[k];
    }
    finish.paint = (r, s, c) => {
      b.swap();
      try {
        r.render(scene, c);
      } finally {
        b.swap();
      }
      U.uNight.value = U.uWet.value = 0;
    };
    try {
      finish.render(scene, camera, 1.15);
    } finally {
      finish.paint = null;
      Object.assign(LOOK, saved);
      U.uNight.value = night;
      U.uWet.value = wet;
    }
  }
}
