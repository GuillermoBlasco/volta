import { Vector3 } from 'three';
import { bird, emit } from './bird.js';
import { contacts, dispatches } from './dispatches.js';
import { Intercept } from './intercept.js';
import { Post } from './post.js';
import { LYING } from './food.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);

export class Courier {
  constructor(pigeon, game) {
    this.pigeon = pigeon;
    this.game = game;
    this.flight = pigeon.flight;
    this.view = pigeon.view;
    this.intercept = new Intercept(this);
    this.post = new Post(this);
    game.courier = this;
  }

  get dispatch() { return dispatches[this.index]; }
  get stage() { return this.contact ? this.index + Number(this.carrying) : this.game.saved.dispatch || 0; }
  get destination() { return this.contact || contacts[this.stage]; }

  start() {
    if (this.contact) return;
    this.index = this.stage;
    this.pickup();
    this.post.show(true);
  }

  get nearby() {
    return !this.contact && bird.pos.y < 15 && distance(this.destination, bird.pos) < 10;
  }

  stop() {
    if (!this.contact) return;
    if (this.contact.person) this.contact.person.gone = 1;
    this.contact = null;
    this.carrying = false;
    this.intercept.clear();
    this.endScene();
    this.post.show(false);
  }

  key(code) {
    if (code === 'KeyJ') {
      if (this.contact) this.stop();
      else this.start();
      return true;
    }
    if (code === 'KeyE' && this.nearby) {
      this.start();
      this.actor(this.contact);
      if (this.inReach()) this.meet();
      return true;
    }
    if (this.scene) {
      if (code === 'KeyE' || code === 'Space') this.next();
      return true;
    }
    if (code === 'KeyE' && this.contact && this.inReach()) {
      this.meet();
      return true;
    }
    if (code !== 'KeyQ' && code !== 'KeyF') return false;
    if (!this.carrying) this.game.card.shout('Claw dive', this.contact ? 'Pick up the message first' : 'J · Start a secret mission to fight lookouts');
    else if (code === 'KeyQ') this.intercept.select();
    else this.intercept.attack();
    return true;
  }

  pickup() {
    this.carrying = false;
    this.contact = { ...contacts[this.index] };
  }

  pavement(at) {
    const { streets, people, place } = this.game, { solid } = this.pigeon;
    for (let r = 0; r <= 56; r += r < 12 ? 2 : 5) {
      for (let i = 0; i < (r ? 20 : 1); i++) {
        const a = i * Math.PI / 10 + r;
        const q = { x: at.x + r * Math.cos(a), z: at.z + r * Math.sin(a) };
        if (streets.surface(q.x, q.z) < 1 || streets.resolve(q, .9) || streets.bumpPosts(q, .8)) continue;
        if (at.cover && (distance(at.cover, q) < 8 || place.cut(at.cover, { ...q, y: 1.55 }))) continue;
        if (people.p.some(p => !p.gone && distance(p, q) < 1.35)) continue;
        if (solid.water(q.x, q.z) || solid.floor(q.x, 40, q.z).y > .45) continue;
        if (solid.ray(new Vector3(q.x, .25, q.z), new Vector3(0, 1, 0), 55)) continue;
        return q;
      }
    }
  }

  actor(at) {
    if (!at.person || at.person.gone) {
      if (distance(at, bird.pos) > 85 || this.game.t < at.retry) return null;
      at.retry = this.game.t + .65;
      const q = this.pavement(at);
      if (!q) {
        if (at.cover) at.cover = null;
        else if (at.weapon && distance(at, bird.pos) < 40) Object.assign(at, { x: bird.pos.x, z: bird.pos.z });
        return null;
      }
      const yaw = bearing(q, bird.pos);
      const p = this.game.people.make({ ...q, id: at.id, yaw, mode: 'stand', home: [q.x, q.z, yaw], fed: 2 });
      if (!p) return null;
      p.has = [];
      p.R = p.L = p.s0.R = p.s0.L = null;
      Object.assign(at, q, { person: p });
    }
    const p = at.person;
    p.home[2] = bearing(p, bird.pos);
    return p;
  }

  inReach() {
    const p = this.contact.person;
    if (!p || p.gone || p.fallen || bird.mode === 'hit' || this.flight.strike) return false;
    return distance(p, bird.pos) < 7 && bird.pos.y < 6 && !this.game.place.cut(bird.pos, { x: p.x, y: p.y + 1.3, z: p.z });
  }

  meet() {
    const p = this.contact.person, { game, flight } = this;
    this.intercept.clear();
    this.scene = { line: 0, t: 0, view: bird.view, lines: this.carrying ? this.dispatch.receive : this.dispatch.send };
    bird.sight = null;
    bird.view = 0;
    p.yaw = bearing(p, bird.pos);
    const x = p.x + Math.sin(p.yaw) * .75, z = p.z - Math.cos(p.yaw) * .75;
    flight.land({ x, z, y: this.pigeon.solid.ground(x, z), what: 'ground' });
    bird.yaw = p.yaw + Math.PI;
    bird.pitch = bird.speed = flight.flap = flight.fold = 0;
    game.bodies.gest(p, 'point', 1.4);
    if (!this.carrying) {
      game.food.toss('seeds', x + Math.sin(bird.yaw) * .2, z - Math.cos(bird.yaw) * .2);
      game.fill(LYING.seeds);
      game.noise('peck', x, z);
      emit('eat', { food: LYING.seeds.name, from: 'hand', contact: true });
    } else {
      game.saved.dispatch = (this.index + 1) % dispatches.length;
      game.add(500 * (this.index + 1), 'Delivered', x, 2, z);
      emit('dispatchDelivered', { index: this.index });
      game.keep();
    }
    this.post.dialogue();
  }

  next() {
    const s = this.scene;
    s.t = 0;
    if (++s.line < s.lines.length || (!this.carrying && s.line === s.lines.length)) return this.post.dialogue();
    this.endScene();
    if (this.carrying) {
      if (++this.index === dispatches.length) {
        this.stop();
        this.game.card.shout('The seventh bird', 'All three messages delivered');
      } else {
        this.carrying = false;
        this.meet();
      }
      return;
    }
    const from = this.contact, { ambush } = this.dispatch;
    const to = { ...contacts[this.index + 1] };
    this.game.after(6, () => { from.person.gone = 1; });
    this.contact = to;
    this.carrying = true;
    this.intercept.start(from, to, ambush);
    bird.yaw = bearing(bird.pos, to);
    this.flight.takeoff(1.35);
    this.view.reset();
  }

  endScene() {
    if (!this.scene) return;
    bird.view = this.scene.view;
    this.scene = null;
    this.flight.peck = 0;
    this.view.reset();
    this.post.dialogue();
  }

  fail() {
    this.intercept.clear();
    if (this.contact.person) this.contact.person.gone = 1;
    this.pickup();
    this.game.card.shout('Message lost', `Find ${this.contact.name} for another copy`);
  }

  steer(dt) {
    if (!this.contact) return false;
    if (this.scene) {
      this.scene.t += dt;
      this.flight.peck = !this.carrying && !this.scene.line ? Math.max(0, .55 - this.scene.t) : 0;
      return true;
    }
    return this.intercept.dive(dt);
  }

  update(dt) {
    if (!this.contact || this.scene) return;
    const p = this.actor(this.contact);
    if (p && !this.carrying && !(this.game.t < this.contact.feed)) {
      this.contact.feed = this.game.t + 4;
      this.game.bodies.gest(p, 'point', 1.1);
      this.game.food.toss('seeds', p.x + Math.sin(p.yaw), p.z - Math.cos(p.yaw));
    }
    if (this.carrying) this.intercept.update(dt);
  }
}
