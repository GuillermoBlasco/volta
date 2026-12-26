import { H } from '../land.js';
import { palette } from '../people/cast.js';
import { toWorld, turned } from './entrance.js';
import { FIRMS } from './plan.js';
import { hosts } from './people.js';
import { breaks } from './people-break.js';
import { closeUp } from './people-close.js';

const staff = [
  ['reception', 'mum', -Math.PI / 2],
  ['barista', 'waiter', 0],
  ['barista2', 'mum', 0],
  ['studio', 'runner_woman', -Math.PI / 2],
  ['bar', 'waiter', Math.PI],
  ['spa', 'runner_woman', Math.PI],
];
const members = ['mum', 'office_man', 'suit_man', 'mum', 'dad', 'runner_woman', 'office_man'];

/** Borrow the existing crowd for one visit. Return the original people and all allocated animation rows on exit. */
export function membersOf(house) {
  const people = house.G.traffic.people;
  if (!people.crowd || people.lent) return null;
  const street = people.p, visible = people.crowd.visible, last = people.last, seats = new Set();
  const outfits = new Map(), close = closeUp(house);
  const { accompany, part, release, active } = breaks(house, people.free);
  const here = id => active(id, floor?.id === id ? people.p : []);
  let floor;
  people.p = [];
  people.lent = true;
  house.scene.add(people.crowd);
  people.crowd.visible = true;

  function clear() {
    for (const p of people.p) release(p);
    people.p.length = 0;
    seats.clear();
  }
  function place(id, [x, z], facing, seat, role) {
    const forward = seat?.name === 'sofa' ? 0.3 : 0;
    const [X, Z] = toWorld(x + forward * Math.sin(facing), z - forward * Math.cos(facing)), yaw = turned(facing);
    const sit = seat ? seat.y - floor.y : 0;
    const key = seat ?? role.firm?.id ?? role.mark, outfit = outfits.get(key);
    const p = people.make({ id, ...outfit, x: X, z: Z, y: house.y + floor.y - H(X, Z), yaw, mode: seat ? 'sit' : 'stand', sit, how: 'inside', home: [X, Z, yaw] });
    if (!p) return;
    if (outfit) p.pal = outfit.pal;
    else outfits.set(key, { id, pal: p.pal, scale: p.scale, wide: p.wide, seed: p.seed });
    people.crowd.colours(p.row, palette(p.id, p.pal, Math.floor(p.seed * 100)));
    if (role) Object.assign(p, role);
    p.has = [];
    p.R = p.L = p.s0.R = p.s0.L = seat ? 'lap' : null;
    if (seat) {
      seats.add(seat);
      p.gaze = seat.name === 'taskchair' ? .24 : undefined;
      if (seat.name === 'hallchair') {
        p.has.push('coffeeL');
        p.L = p.s0.L = 'coffee';
      }
    }
  }
  function populate(id) {
    clear();
    floor = house.house.levels.get(id).info;
    for (const [mark, person, yaw] of staff) if (floor.marks[mark]) place(person, floor.marks[mark], yaw, null, { mark });
    const firms = FIRMS.filter(f => f.level === id && hosts[f.id]).map(f => ({
      ...f, host: f.host ?? { x: f.at.x + Math.sin(f.yaw) * 1.25, z: f.at.z - Math.cos(f.yaw) * 1.25 },
    }));
    for (const firm of firms) {
      const { host: { x, z }, at } = firm;
      place(hosts[firm.id][0], [x, z], Math.atan2(at.x - x, z - at.z), null, { firm });
    }
    const candidates = floor.seats.filter(s => /^(taskchair|hallchair|barnchair|clubchair|redchair|sofa|wicker)$/.test(s.name) && !firms.some(f => Math.hypot(s.x - f.host.x, s.z - f.host.z) < .75));
    const count = Math.min(Math.floor(candidates.length / 4), 35, Math.max(0, people.free.length - 10));
    for (let i = 0; i < count; i++) {
      const s = candidates[Math.floor((i + .45) * candidates.length / count)];
      place(members[(i + id) % members.length], [s.x, s.z], s.yaw, s);
    }
  }
  return {
    seats, here, accompany, part, focus: close.focus,
    draw(id, camera, dt) {
      if (floor?.id !== id) populate(id);
      const all = people.p;
      people.cam = camera;
      const actor = close.draw(here(id), camera, dt);
      people.p = here(id).filter(p => p !== actor && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > .58);
      try { people.draw(dt, house.foot.pos, people.clock || 0); }
      finally { people.p = all; }
    },
    leave() {
      close.leave();
      part();
      clear();
      people.p = street;
      people.lent = false;
      people.last = last;
      house.b.street.add(people.crowd);
      people.crowd.visible = visible;
    },
  };
}
