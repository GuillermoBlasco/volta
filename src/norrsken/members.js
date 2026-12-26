import { H } from '../land.js';
import { toWorld, turned } from './entrance.js';

const staff = [
  ['reception', 'office_woman', -Math.PI / 2],
  ['barista', 'waiter', 0],
  ['barista2', 'student_f', 0],
  ['studio', 'runner_woman', -Math.PI / 2],
  ['bar', 'waiter', Math.PI],
];
const members = ['student_f', 'office_man', 'polo_man', 'office_woman', 'student_m', 'boss_woman', 'linen_woman'];

/** Borrow the existing crowd for one visit. Return the original people and all allocated animation rows on exit. */
export function membersOf(house) {
  const people = house.G.traffic.people;
  if (!people.crowd || people.lent) return null;
  const street = people.p, visible = people.crowd.visible, last = people.last, seats = new Set();
  let floor;
  people.p = [];
  people.lent = true;
  house.scene.add(people.crowd);
  people.crowd.visible = true;

  function clear() {
    for (const p of people.p) people.free.push(p.row);
    people.p.length = 0;
    seats.clear();
  }
  function place(id, [x, z], facing, seat) {
    const forward = seat?.name === 'sofa' ? 0.3 : 0;
    const [X, Z] = toWorld(x + forward * Math.sin(facing), z - forward * Math.cos(facing)), yaw = turned(facing);
    const sit = seat ? seat.y - floor.y : 0;
    const p = people.make({ id, x: X, z: Z, y: house.y + floor.y - H(X, Z), yaw, mode: seat ? 'sit' : 'stand', sit, how: 'inside', home: [X, Z, yaw] });
    if (!p) return;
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
    for (const [mark, person, yaw] of staff) if (floor.marks[mark]) place(person, floor.marks[mark], yaw);
    const candidates = floor.seats.filter(s => /^(taskchair|hallchair|barnchair|clubchair|redchair|sofa|wicker)$/.test(s.name));
    const count = Math.min(Math.floor(candidates.length / 4), 35);
    for (let i = 0; i < count; i++) {
      const s = candidates[Math.floor((i + .45) * candidates.length / count)];
      place(members[(i + id) % members.length], [s.x, s.z], s.yaw, s);
    }
  }
  return {
    seats,
    draw(id, camera, dt) {
      if (floor?.id !== id) populate(id);
      const all = people.p;
      people.cam = camera;
      people.p = all.filter(p => Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > .58);
      try { people.draw(dt, house.foot.pos, people.clock || 0); }
      finally { people.p = all; }
    },
    leave() {
      clear();
      people.p = street;
      people.lent = false;
      people.last = last;
      house.b.street.add(people.crowd);
      people.crowd.visible = visible;
    },
  };
}
