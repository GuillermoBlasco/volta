const crossing = [0, .5, 1, 1.5], straight = [0];
const box = [0, 0, 0, 0, 0, .35];

function place(r, t) {
  box[0] = r.x + r.forwardX * r.v * t;
  box[1] = r.z + r.forwardZ * r.v * t;
  box[2] = r.forwardX; box[3] = r.forwardZ;
  box[4] = r.way === 'bike' ? .92 : .32;
  return box;
}

/** Leave room for a rider ahead and look both ways before crossing another's path. */
export function yieldToRiders(traffic, car, gap) {
  const b = car.B;
  for (const r of traffic.riders) {
    const x = r.x - car.x, z = r.z - car.z;
    if (x * x + z * z > 45 * 45) continue;
    const same = b[2] * r.forwardX + b[3] * r.forwardZ;
    const ahead = x * b[2] + z * b[3] > b[4] && same > .5;
    for (const t of r.v > 1 && same < .8 ? crossing : straight) {
      let d = traffic.reach(car, place(r, t), ahead ? .8 : .5, .6);
      if (!t && ahead && d < 90) d = Math.max(0, d - 2.5);
      if (d < gap) {
        gap = d;
        car.riderSpeed = t ? 0 : Math.max(0, same * r.v);
      }
    }
  }
  return gap;
}

export function closesOnRider(list, old, next, meet) {
  const reach = 3 + old[4];
  for (const r of list) {
    if (Math.abs(old[0] - r.x) > reach || Math.abs(old[1] - r.z) > reach) continue;
    const b = place(r, 0), depth = meet(next, b, .12, .15);
    if (depth > 0 && depth > meet(old, b, .12, .15) + 1e-4) return true;
  }
  return false;
}

/** The first bike or walker that will cross the pedestrian's path. */
export function approaching(list, x, z, crossing = false) {
  let first = null, soonest = Infinity;
  for (const r of list) {
    const dx = x - r.x, dz = z - r.z;
    if (r.v < .4 || dx * dx + dz * dz > 25 * 25) continue;
    const ahead = dx * r.forwardX + dz * r.forwardZ;
    if (ahead < -.3 || ahead > (crossing ? 4 + r.v * 1.6 : 2.5 + r.v * 1.3)) continue;
    const side = dz * r.forwardX - dx * r.forwardZ;
    if (Math.abs(side) >= (crossing ? 3 : 1.3) || ahead / r.v >= soonest) continue;
    first = r; soonest = ahead / r.v;
  }
  return first;
}

/** A car stopped on this screen may have a clear road on the sender's. Steer the picture around it without feeding that offset into the track. */
export function detour(r, cars, dt) {
  let target = 0;
  const fx = r.forwardX, fz = r.forwardZ;
  for (const car of cars) {
    if (car.gone || car.hidden || !car.B) continue;
    const dx = car.x - r.x, dz = car.z - r.z;
    if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
    const [, , ax, az, length, width] = car.B;
    const cos = Math.abs(ax * fx + az * fz), sin = Math.abs(ax * fz - az * fx);
    const along = dx * fx + dz * fz, across = dz * fx - dx * fz;
    const gap = Math.abs(along) - (cos * length + sin * width) - (r.way === 'bike' ? 1 : .4);
    const clear = sin * length + cos * width + .48;
    if (gap > 3 || Math.abs(across) >= clear || (gap > 0 && car.v > 1 && sin > .45)) continue;
    const side = Math.abs(across) < .24 && r.offset ? Math.sign(r.offset) : (across > 0 ? -1 : 1);
    const need = (across + side * clear) * (1 - Math.max(gap, 0) / 3);
    if (Math.abs(need) > Math.abs(target)) target = need;
  }
  let offset = r.offset || 0;
  offset += (target - offset) * (1 - Math.exp(-dt * (target ? 14 : 6)));
  if (Math.abs(offset) < .005) offset = 0;
  r.offset = offset;
  r.x -= offset * fz;
  r.z += offset * fx;
}
