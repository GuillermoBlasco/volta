import { house } from './house.mjs';
import { HouseFloors } from '../../src/norrsken/walk.js';
import { CLIMB } from './stairwell.mjs';
import { FLOORS, GROUND, LIFTS, TIERS, WELL, level, toOwn, toWorld } from '../../src/norrsken/plan.js';

const floors = new HouseFloors(
    house().map(l => ({ ...l, id: l.id, high: l.high, floors: l.floors, walls: l.walls })),
    0
  ),
  west = (WELL.x0 + WELL.gap[0]) / 2,
  east = (WELL.gap[1] + WELL.x1) / 2,
  door = (WELL.door[0] + WELL.door[1]) / 2,
  O = FLOORS[1].orbit.stair,
  spa = GROUND.studio.stairs,
  y = n => level(n).y;
let wrong = 0;
const say = t => {
  console.log(t);
  wrong++;
};

/** Walks through points [x, z] as src/play/foot.js moves her, at v metres a second, and tells where she gets stuck, falls or jumps. */
function walk(name, points, from, to, v) {
  let [px, pz] = toWorld(...points[0]),
    h = from,
    top = 0;
  const p = { x: px, z: pz };
  for (const q of points.slice(1)) {
    const [tx, tz] = toWorld(...q);
    let left = (Math.hypot(tx - p.x, tz - p.z) / v) * 60 * 1.7 + 60;
    while (Math.hypot(tx - p.x, tz - p.z) > 0.12) {
      if (left-- < 0) return say(`${name} at ${v} m/s: stuck at ${toOwn(p.x, p.z).map(n => n.toFixed(2))} height ${h.toFixed(2)}, on the way to ${q}`);
      const d = Math.min(v / 60, Math.hypot(tx - p.x, tz - p.z)),
        a = Math.atan2(tz - p.z, tx - p.x),
        ox = p.x,
        oz = p.z;
      p.x += Math.cos(a) * d;
      p.z += Math.sin(a) * d;
      floors.resolve(p, 0.28, h);
      if (floors.height(p.x, p.z, h) === null) {
        if (floors.height(p.x, oz, h) !== null) p.z = oz;
        else if (floors.height(ox, p.z, h) !== null) p.x = ox;
        else [p.x, p.z] = [ox, oz];
      }
      const g = floors.height(p.x, p.z, h) ?? h;
      if (h - g > 0.5) return say(`${name} at ${v} m/s: falls ${(h - g).toFixed(2)} m at ${toOwn(p.x, p.z).map(n => n.toFixed(2))}`);
      top = Math.max(top, Math.abs(g - h));
      h = g;
    }
  }
  if (Math.abs(h - to) > 0.02) return say(`${name} at ${v} m/s: ends at ${h.toFixed(2)} and not at ${to}`);
  return top;
}
/** The same way up and down, at a walk and at a run. */
function both(name, points, from, to) {
  const tops = [];
  for (const v of [1.7, 6.1]) {
    tops.push(walk(name + ' up', points, from, to, v));
    tops.push(walk(name + ' down', points.slice().reverse(), to, from, v));
  }
  if (tops.every(t => t !== undefined)) console.log(`${name}: fine, highest step ${Math.max(...tops).toFixed(3)} m`);
}

for (let n = 0; n < 4; n++)
  both(
    `main stairs ${n} to ${n + 1}`,
    [
      [door, 14],
      [door, 18.6],
      [west, 19.4],
      [west, 24.4],
      [east, 24.6],
      [east, 19],
      [door, 14],
    ],
    y(n),
    y(n + 1)
  );
const z = (CLIMB.north + WELL.edge) / 2,
  zz = (CLIMB.back + CLIMB.south) / 2;
both(
  'main stairs 4 to the roof and out',
  [
    [door, 14],
    [30.9, 17.6],
    [30.6, z],
    [28.7, z],
    [28.7, 22.4],
    [28.5, zz],
    [32.8, zz],
    [33.2, 22.7],
    [35.6, 22.7],
    [36.1, 19.8],
    [41, 20],
    [41, 12],
  ],
  y(4),
  y(5)
);
both(
  'roof, from the lifts out to the sofas and round',
  [
    [LIFTS[1].x, 12.2],
    [35.2, 13.3],
    [38, 13.3],
    [37.9, 2.2],
    [16.5, 2.2],
    [16.5, 2.9],
  ],
  y(5),
  y(5)
);
both('Orbit stairs', [[O.x0 - 1, (O.z0 + O.z1) / 2], [O.x1 + 1.2, (O.z0 + O.z1) / 2]], y(1), y(2));
both('Town Hall, the steps in the middle', [[TIERS.x, 1.5], [TIERS.x, 16]], y(3), y(4));
both('Town Hall, over the seats', [[TIERS.x - 1.7, 6.2], [TIERS.x - 2.4, 13], [TIERS.x, 13.9], [TIERS.x, 16]], y(3), y(4));
both('stairs to the spa', [[(spa.x0 + spa.x1) / 2, spa.z1 + -8.2], [(spa.x0 + spa.x1) / 2, spa.z1 - 0.9]], 0, floors.height(...toWorld((spa.x0 + spa.x1) / 2, spa.z1 - 0.9), -3.6) ?? 0);
for (let n = -1; n < 6; n++)
  for (const l of LIFTS) {
    const at = toWorld(l.x, l.door + 1.27),
      h = floors.height(...at, y(n)),
      p = { x: at[0], z: at[1] };
    if (h !== y(n) || floors.resolve(p, 0.28, y(n))) say(`lift ${l.id} on ${n}: the landing is not free`);
  }
console.log(wrong ? `${wrong} ways are not sound` : 'every way is sound');
process.exitCode = wrong ? 1 : 0;
