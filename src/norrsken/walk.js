import { Floors } from '../transit/floor.js';
import { FRAME, GROUND, toOwn, toWorld } from './plan.js';

function inside(ring, x, z) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}

/** The continuous floor in the city frame. A level floor carries nobody over the openings of its own storey, so the same flight works in both directions. */
export class HouseFloors extends Floors {
  constructor(levels, y) {
    super({ ...FRAME, y });
    this.basins = [];
    for (const l of levels) {
      for (const { a, b, y0, y1 } of l.walls) this.wall(a, b, y0, y1);
      const holes = l.floors.filter(q => q.kind === 'hole').map(q => q.ring);
      for (const q of l.floors) {
        const o = { id: q.id ?? l.id, sound: q.sound, top: q.top ?? (q.kind === 'stair' ? 3 : l.high) };
        if (q.kind === 'stair') this.stair(q.a, q.b, q.w, q.y0, q.y1, q.steps ? { ...o, steps: q.steps } : o);
        else if (q.kind === 'basin') this.basins.push(q);
        else if (q.kind === 'flat') this.flat(q.x0, q.z0, q.x1, q.z1, q.y, { ...o, holes: q.id === undefined ? holes : [] });
      }
    }
    const { gates, terrace } = GROUND;
    this.wall([terrace.x - terrace.w / 2, 0], [terrace.x + terrace.w / 2, 0], 0, 3);
    for (let i = 0; i < gates.lanes; i++) {
      const x = gates.x,
        z = gates.z0 + 0.69 + 1.18 * i;
      const [rx, rz] = toWorld(x - 0.46, z + 0.59);
      this.gate([x, z - 0.59], [x, z + 0.59], 0, 1.35, { x, z, reader: { x: rx, y: y + 1.02, z: rz } });
    }
  }

  on(q, x, z, slack) {
    const y = super.on(q, x, z, slack);
    if (y === null || q.steps || (q.id !== -1 && !q.holes.length)) return y;
    const [a, b] = toOwn(x, z);
    if (q.holes.some(ring => inside(ring, a, b))) return null;
    if (q.id === -1) for (const pool of this.basins) {
      if (!inside(pool.ring, a, b)) continue;
      const [left, near] = pool.ring[0];
      const inset = pool.step === 'w' ? a - left : pool.step === 'n' ? b - near : pool.ring.at(-1)[1] - b;
      return y - Math.min(pool.deep, 0.25 * (1 + Math.floor(inset / 0.32)));
    }
    return y;
  }

  storey(foot) {
    const p = this.piece(foot.pos.x, foot.pos.z, foot.y);
    if (p?.steps && p.id === 0 && foot.y < this.fy - 2) return -1;
    return p?.id ?? 0;
  }
}
