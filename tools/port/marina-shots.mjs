/**
 * Pictures of the port in the real game, without the signs of the game: node tools/port/marina-shots.mjs <folder> <name:x,z,height above the street,bearing,pitch,field of view> [...] [--time night|golden|noon]
 */
import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

const args = process.argv.slice(2),
  k = args.indexOf('--time'),
  time = k < 0 ? 'noon' : args.splice(k, 2)[1],
  [folder, ...views] = args;
fs.mkdirSync(folder, { recursive: true });
const g = await play({ w: 1500, h: 940 });
await g.p.evaluate(t => {
  document.getElementById('ui').style.display = 'none';
  LDN.ui.saved.time = t;
  LDN.A.weather();
}, time);
for (const view of views) {
  const [name, numbers] = view.split(':'),
    [x, z, y, yaw, pitch, fov] = numbers.split(',').map(Number),
    [lat, lon] = unproject(x, z);
  await g.p.evaluate(async v => {
    LDN.shot(v[0], v[1], v[2], v[3], (v[4] * Math.PI) / 180, v[5]);
    await LDN.there();
  }, [lat, lon, y, yaw, pitch, fov]);
  await g.p.waitForTimeout(1800);
  const file = path.join(folder, name + '.png');
  await g.p.screenshot({ path: file });
  console.log(file, JSON.stringify(await g.p.evaluate(() => ({ calls: LDN.renderer.info.render.calls, triangles: LDN.renderer.info.render.triangles }))));
}
if (g.errors.length) console.log('ERRORS', [...new Set(g.errors)].slice(0, 8));
await g.close();
