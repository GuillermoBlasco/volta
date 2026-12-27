import { hash } from '../data.js';
import { phone } from '../lean.js';
import { solve, stride } from '../people/pose.js';
import { palette } from '../people/cast.js';
import { loadBody, Crowd } from '../people/crowd.js';
import { WATER, sandHeight } from '../road/sand.js';
import { waveHeight, runUp, depthAt } from './waves.js';
import { lay } from './pose.js';
import { stock } from './goods.js';

const bathers = {
  julia: 0x39211a,
  pau: 0x392721,
  amina: 0x191416,
  malik: 0x1d1413,
  mei: 0x201716,
  jordi: 0x493932,
  laia: 0xbf9454,
  ravi: 0x241814,
  carme: 0xb8a795,
  manel: 0xdcdad4,
};
const staff = {
  beer: { hair: 0x231916, top: 0xc3ebee, bottom: 0x293d53, acc: 0xcd2c20 },
  food: { hair: 0x302018, top: 0xffe6bc, bottom: 0x325779, acc: 0xf3cb87, acc2: 0x9b2e23 },
  masseuse: { hair: 0x231911, top: 0xf5f2e9, bottom: 0x2b888d, acc: 0xe9c9a0 },
  guard: { hair: 0x593821, top: 0xff6911, bottom: 0xe62013, acc: 0xe12c14 },
};
const names = Object.keys(bathers),
  swimmers = ['julia', 'pau', 'amina', 'malik', 'mei', 'ravi'];
const suits = [0x122644, 0x1a161e, 0xdd3726, 0x3f79c7, 0x117d77, 0xcb395c, 0xff9a34, 0x221f31, 0x075097, 0x623760, 0x66c5ce, 0xede6d7];
const limit = phone ? 108 : 212;
const pick = (list, u) => list[Math.floor(u * list.length)];

function dress(p) {
  const { seed, role } = p;
  if (role) return palette('beach_' + role, staff[role], seed);
  const name = p.id.slice(5),
    top = pick(suits, hash(seed, 23));
  const bottom = hash(seed, 24) > 0.27 ? top : pick(suits, hash(seed, 25));
  return palette(p.id, { top, bottom, hair: bathers[name], acc: 0xe8c290, acc2: 0x24212a }, seed);
}

/** A stable identity and gait. Only the nearby, visible actors get rows in the bone texture. */
export function person(place, seed, pose, role) {
  const swimming = place.water === 'swim';
  const name = role ? 'beach_' + role : 'bath_' + pick(swimming ? swimmers : names, hash(seed, 11));
  return { ...place, seed, pose, role, id: name, scale: 0.975 + 0.05 * hash(seed, 3), wide: 0.96 + 0.1 * hash(seed, 4), phase: 0, speed: 0 };
}

/** Metres along the beach and inland from the waterline. The shore normal points inland. */
export function move(p, t, dt, customer) {
  const { origin, seed, water, role } = p;
  if (!origin) return;
  const { x, z, nx, nz } = origin;
  const angle = Math.atan2(-nx, nz),
    a = p.phase + hash(seed, 0) * 6.28;
  let along = 0,
    inland = 0,
    speed = 0,
    yaw = angle;
  if (role) {
    inland = 5.6 + hash(seed, 1) * 1.4;
    along = 13 * Math.sin(a);
    speed = 0.96 * Math.abs(Math.cos(a));
    yaw += Math.atan2(Math.cos(a), 0.085);
    if (customer) {
      yaw = Math.atan2(customer.x - p.x, p.z - customer.z);
      speed = 0;
    } else p.phase += (dt * 0.96) / 13;
  } else if (water === 'swim') {
    inland = -p.depth;
    if (p.pose !== 'tread') {
      along = 9 * Math.sin(a);
      yaw += Math.atan2(Math.cos(a), 0.09);
      p.phase += dt * (p.pose === 'crawl' ? 0.125 : 0.074);
    } else yaw += Math.PI + Math.sin(a + t * 0.23) * 0.55;
  } else if (water === 'dip') {
    const run = runUp(x, z, t);
    inland = 0.6 + 0.56 * Math.sin(a) + run * 0.28;
    speed = Math.abs(inland - (p.lastDepth ?? inland)) / Math.max(dt, 0.001);
    p.lastDepth = inland;
    yaw += 0.3 * Math.sin(t * 0.22 + seed);
    p.phase += dt * 0.55;
  } else {
    inland = water === 'walk' ? 3.2 : -1.5 - hash(seed, 2) * 5;
    along = 5 * Math.sin(a);
    speed = Math.abs(Math.cos(a)) * (water === 'walk' ? 1.25 : 0.5);
    yaw += Math.atan2(Math.cos(a), 0.14);
    p.phase += dt * (water === 'walk' ? 0.25 : 0.1);
  }
  p.x = x + nx * inland + nz * along;
  p.z = z + nz * inland - nx * along;
  p.speed = Math.min(1.5, speed);
  p.yaw = yaw;
  p.y = water === 'swim' ? WATER + waveHeight(-inland, p.x, p.z, t) : inland < 0 ? WATER - depthAt(-inland) : sandHeight(inland);
}

function onSlope(p, bones) {
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  const across = (p.dx * c + p.dz * s) * p.wide,
    along = (p.dz * c - p.dx * s) * p.wide;
  for (let i = 0; i < bones.length; i += 12) for (let j = i; j < i + 4; j++) bones[j + 4] += across * bones[j] + along * bones[j + 8];
}

function animate(p, body, t, dt, bones) {
  const seed = hash(p.seed, 6) * 9;
  if (p.pose) {
    lay(body, p.pose, { seed, t: t * (0.88 + hash(p.seed, 7) * 0.24), high: 0.74 }, bones);
    if (p.dx || p.dz) onSlope(p, bones);
    return;
  }
  const v = p.speed,
    gait = 0.96 + 0.08 * hash(p.seed, 5);
  p.step = ((p.step ?? seed) + (v * dt) / stride(v, body.H, gait)) % 1;
  solve(
    body,
    {
      t,
      seed,
      gait,
      v,
      scale: p.scale,
      ph: p.step,
      go: Math.min(1, v * 3),
      look: 0.33 * Math.sin(t * 0.58 + seed),
      nod: p.water === 'dip' ? 0.51 : 0.03,
      L: p.role && p.role !== 'guard' ? 'bag' : null,
      stoop: 0.02,
      sway: 1,
      lean: 0,
      tilt: 0,
      sit: 0,
      twist: 0,
      sip: 0,
      eye: 0,
      eyeUp: 0,
      gest: 0,
      up: 1,
      run: 0,
      skew: 0,
    },
    bones
  );
}

export class BeachPeople {
  async load(scene) {
    const ids = [...names.map((n) => 'bath_' + n), ...Object.keys(staff).map((n) => 'beach_' + n)];
    const resolution = phone ? { size: 256 } : { size: 1024, fine: 512 };
    const bodies = await Promise.all(ids.map((id) => loadBody(id, resolution)));
    this.bodies = Object.fromEntries(bodies.map((b) => [b.id, b]));
    const crowd = (this.crowd = new Crowd(bodies, stock(), limit));
    crowd.name = 'Beach people';
    crowd.visible = false;
    scene.add(crowd);
    this.rows = [];
    this.frame = 0;
    return this;
  }
  draw(people, t) {
    const c = this.crowd;
    c.begin();
    this.frame++;
    let close = 0,
      medium = 0,
      i = 0;
    for (const p of people) {
      const { d, x, y, z, yaw } = p,
        b = this.bodies[p.id];
      if (i === limit) break;
      const lod = d < 10 && close < 6 ? 0 : d < 24 && medium < 21 ? 1 : 2;
      if (!lod) close++;
      else if (lod === 1) medium++;
      const row = i++,
        fresh = this.rows[row] !== p;
      if (fresh) {
        this.rows[row] = p;
        c.colours(row, (p.colors ??= dress(p)));
        c.placed[row] = -9;
      }
      if (fresh || !lod || (this.frame + row) % (lod === 1 ? 2 : 5) === 0) {
        animate(p, b, t, Math.min(0.25, t - (p.last ?? t)), c.bonesOf(row));
        p.last = t;
      }
      c.place(row, x, y, z, yaw, p.scale, p.wide, b.layer);
      c.add(c.main, b.lods[lod], row);
      if (d < 26) c.add(c.dark, b.lods[lod ? 2 : 1], row);
      if (!p.pose && c.items[p.role] && d < 38) c.add(c.main, c.items[p.role], row);
      if (d < 19 && !p.water && !p.pose) c.stand(row, b, 1);
      if (d < 19 && p.pose && !p.water && p.pose !== 'lounge') c.under.put(x, y + 0.028, z, yaw, 0.35, 0.63, 0.53);
    }
    this.rows.length = i;
    c.end();
  }
}
