import { play } from '../game.mjs';
import { ROOT } from '../serve.mjs';
import { unproject } from '../../src/city.js';
import { waterOf } from './water.mjs';

/** Rides and drives along the waterfront in the real game: node tools/port/ride.mjs. Every way is followed with the game's own keys, by bicycle and by car; then both steer at the water, where they must be stopped. Ends with 1 when a way is barred or somebody gets wet. */
const WAYS = {
  'promenade Joan de Borbó': [[1430, 868], [1452, 940], [1462, 985], [1462, 1050], [1446, 1190]],
  'harbour road of Marina Vela': [[1503, 2187], [1585, 2227.5], [1609, 2252], [1598, 2300], [1530, 2443]],
  'west mole of Marina Vela': [[1487, 2206], [1425, 2342], [1365, 2476]],
  'Moll d’Espanya along the big yachts': [[1160, 790], [1192, 905], [1226, 1024]],
  'Moll de la Fusta along the water': [[1010, 848], [955, 935], [900, 1024], [840, 1118]],
};
const EDGES = { 'Moll de la Fusta': [[905, 992], [925, 1004]], 'Moll d’Espanya': [[1212, 1010], [1238, 1003]], 'Marina Vela': [[1590, 2310], [1570, 2301]] };
const LOST = 9, WIDE = { bicycle: 5, car: 7 };

const water = await waterOf(ROOT), game = await play({ w: 640, h: 400 }), { p } = game, wrong = [];
await p.evaluate(() => { LDN.A.quality('low'); LDN.A.traffic(0); LDN.traffic.clear(); LDN.traffic.people.clear?.(); });

async function go(vehicle, points, seconds, blind = false) {
  const [[x, z], next] = points, [lat, lon] = unproject(x, z);
  return p.evaluate(async ({ vehicle, points, lat, lon, yaw, seconds, wide, lost, blind }) => {
    LDN.go(lat, lon, yaw * 180 / Math.PI);
    LDN.fly = null;
    await LDN.there();
    const B = LDN.bike, K = LDN.K, body = LDN.drive.body, [x, z] = points[0];
    if (vehicle === 'car') body.place(x, z, yaw); else B.place(x, z, yaw);
    let k = 1, time = 0, off = 0, still = 0, far = 0;
    const last = [x, z];
    while (time < seconds && k < points.length) {
      const [a, b] = points[k], dx = a - B.pos.x, dz = b - B.pos.z, away = Math.hypot(dx, dz);
      if (away < wide) { k++; continue; }
      const turn = ((Math.atan2(dx, -dz) - B.yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI, speed = Math.abs(B.v);
      Object.assign(K, { go: speed < (Math.abs(turn) > .5 ? 3 : 7), brake: speed > 8.5, left: !blind && turn < -.05, right: !blind && turn > .05 });
      LDN.step(.1);
      time += .1;
      const [c, d] = points[k - 1], long = Math.hypot(a - c, b - d);
      off = Math.max(off, Math.abs((B.pos.x - c) * (b - d) - (B.pos.z - d) * (a - c)) / long);
      still = Math.hypot(B.pos.x - last[0], B.pos.z - last[1]) < .02 ? still + .1 : 0;
      far += Math.hypot(B.pos.x - last[0], B.pos.z - last[1]);
      [last[0], last[1]] = [B.pos.x, B.pos.z];
      if (still > 4 || off > lost) break;
    }
    for (const key of ['go', 'brake', 'left', 'right']) K[key] = false;
    return { reached: k === points.length, at: [+B.pos.x.toFixed(1), +B.pos.z.toFixed(1)], time: +time.toFixed(0), off: +off.toFixed(1), far: +far.toFixed(0), driving: LDN.drive.on };
  }, { vehicle, points, lat, lon, yaw: Math.atan2(next[0] - x, z - next[1]), seconds, wide: WIDE[vehicle], lost: LOST, blind });
}

for (const vehicle of ['bicycle', 'car']) {
  if (vehicle === 'car') {
    await p.keyboard.press('KeyN');
    await p.waitForFunction(() => LDN.drive.on, null, { timeout: 60000 });
  }
  for (const [name, points] of Object.entries(WAYS)) {
    const r = await go(vehicle, points, 120), ok = r.reached && r.driving === (vehicle === 'car');
    console.log(ok ? 'ok ' : 'BAD', vehicle.padEnd(8), name, JSON.stringify(r));
    if (!ok) wrong.push(`${vehicle}: ${name}`);
  }
  for (const [name, points] of Object.entries(EDGES)) {
    const r = await go(vehicle, points, 12, true), wet = water(...r.at) && water(r.at[0] + .6, r.at[1]) && water(r.at[0] - .6, r.at[1]);
    console.log(wet ? 'BAD' : 'ok ', vehicle.padEnd(8), `stopped at the water, ${name}`, JSON.stringify(r.at));
    if (wet) wrong.push(`${vehicle}: into the water at ${name}`);
  }
}
if (game.errors.length) wrong.push(...new Set(game.errors.slice(0, 3)));
console.log(wrong.length ? `BAD\n${wrong.join('\n')}` : 'the waterfront is open by bicycle and by car, and the water is not');
await game.close();
process.exit(wrong.length ? 1 : 0);
