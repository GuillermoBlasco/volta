// Several people in one Barcelona. Each browser keeps its own city; only where the riders are and what they do goes over the net (wire.js), through a room for each patch of the city (rooms.js, deploy/room.js), and is made smooth again on arrival (track.js). Loaded after the start, and only where the host says that it has rooms (deploy/stamp.mjs): anywhere else the game is played alone and nobody is told.
import { Starts } from './starts.js';
import { Rooms } from './rooms.js'; import { RATE, FLAGS } from './wire.js'; import { me } from './me.js'; import { on } from '../play/bus.js';

/** `room/` beside the page itself, whatever its address. */
const address = patch => { const u = new URL(`./room/${patch}`, document.baseURI); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; u.search = u.hash = ''; return u.href; };

export class Together {
  /** G: window.LDN of src/main.js; below(): what of the metro there is */
  constructor(G) {
    this.G = G; this.deed = ''; this.count = 0; this.away = null; this.rang = undefined;
    this.rooms = new Rooms({ url: address, rider: () => me });
    this.starts = new Starts(G, this.rooms);
    for (const what of ['finger', 'trick']) on(what, () => this.does(what)); on('air', () => this.does('hop')); on('inside', e => { this.away = e.on ? 'inside' : null; }); on('interview', e => {
      this.away = e.on ? 'inside' : null;
      if (!e.on && G.foot?.active) this.arrive();
    });
    addEventListener('me', () => { clearTimeout(this.soon); this.soon = setTimeout(() => this.rooms.changed(), 400); }); this.clock = setInterval(() => this.tell(), 1000 / RATE); addEventListener('pagehide', () => this.rooms.leave());
  }
  does(what) { this.deed = what; this.count = this.count + 1 & 31; }
  arrive() { this.starts.enter(); this.tell(); }
  tell() {
    const waiting = this.starts.waiting(), s = this.self();
    if (s) this.rooms.tell(s, waiting);
  }
  /** Where the rider of this page is, as put() of wire.js wants it. Heights are those of the flat town, like all heights in the game. */
  self() {
    const { bike, foot, pigeon, below } = this.G, H = bike.hero, rang = H?.ring; if (rang !== this.rang) { if (this.rang !== undefined || rang) this.does('bell'); this.rang = rang; }
    const base = { lean: 0, steer: 0, pitch: 0, crank: 0, flags: 0, deed: this.deed, count: this.count };
    if (pigeon?.on) return { ...base, x: pigeon.at.x, y: pigeon.at.y, z: pigeon.at.z, yaw: pigeon.bird.yaw, v: pigeon.pace, way: 'wing' };
    const { x, z } = bike.pos; if (this.away || below?.on || foot?.away) return { ...base, x, y: 0, z, yaw: bike.yaw, v: 0, way: this.away || 'below' };
    if (foot?.active) return { ...base, x, y: foot.y, z, yaw: foot.yaw, v: foot.v, crank: foot.far * Math.PI * 2, way: 'foot', flags: (foot.air ? FLAGS.air : 0) | (foot.act?.name === 'sit' ? FLAGS.sit : 0) | (foot.v > 4 ? FLAGS.run : 0) };
    return { ...base, x, y: bike.y, z, yaw: bike.yaw, v: bike.v, lean: bike.lean, steer: bike.steer, pitch: bike.root.rotation.x, crank: bike.crank, way: 'bike', flags: (bike.air > 0 ? FLAGS.air : 0) | (bike.effort > .3 ? FLAGS.pedal : 0) | (bike.root.rotation.x > .15 ? FLAGS.wheel : 0) | (bike.walk ? FLAGS.push : 0) };
  }
  step(dt) {
    if (!this.rooms.people.size && !this.list?.length) return;
    const all = this.see(this.list ??= []);
    if (this.riders) this.riders.step(all, dt, this.away || this.G.below?.on);
    else if (all.length && !this.loading && !(this.retry > performance.now())) {
      this.loading = import('./riders.js').then(m => m.Riders.load(this.G)).then(r => this.riders = r)
        .catch(() => this.retry = performance.now() + 15000).finally(() => this.loading = null);
    }
  }
  /** Everybody else to be seen now: see() of rooms.js. */
  see(out) { return this.rooms.see(out); }
}
export function start(G) {
  G.together = new Together(G);
  G.together.arrive();
  return G.together;
}
