import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';

/** The ten places from which the port is judged: latitude, longitude, height of the eye, bearing, pitch, field of view in degrees. */
export const VIEWS = {
  borbo: [41.37790, 2.18745, 1.7, 235, -1, 62],
  palau: [41.38010, 2.18560, 1.7, 40, 7, 62],
  pontoons: [41.37715, 2.18705, 1.7, 265, -2, 58],
  yacht: [41.37620, 2.18755, 1.7, 250, 4, 60],
  sailing: [41.37665, 2.18330, 1.7, 80, -2, 58],
  vela: [41.36960, 2.18800, 1.7, 215, -1, 62],
  rooftop: [41.37018, 2.18925, 24, 232, -8, 62],
  mouth: [41.36640, 2.18900, 4, 330, 0, 58],
  aerial: [41.36800, 2.19050, 420, 330, -32, 55],
  overhead: [41.37450, 2.18500, 1500, 0, -89, 46],
};
const HOURS = { day: 'noon', golden: 'golden', night: 'night' };

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const width = +option('w', 1600), height = +option('h', 900), out = option('out', 'work/port');
const hours = option('time', 'day').split(',');
const extra = [];
for (let camera; (camera = option('cam')); ) extra.push(camera.split(',').map(Number));
const [tag = 'now', ...wanted] = args;
const views = extra.length
  ? Object.fromEntries(extra.map((view, i) => ['cam' + (i + 1), view]))
  : Object.fromEntries(Object.entries(VIEWS).filter(([name]) => !wanted.length || wanted.includes(name)));

const folder = path.join(path.resolve(out), tag);
fs.mkdirSync(folder, { recursive: true });
const game = await play({ w: width, h: height, wait: 280000 });
await game.p.evaluate(() => {
  LDN.A.quality('high');
  document.getElementById('ui').style.display = 'none';
});
for (const hour of hours) {
  await game.p.evaluate(time => {
    LDN.ui.saved.time = time;
    LDN.ui.saved.rain = 0;
    LDN.A.weather();
  }, HOURS[hour] ?? hour);
  for (const [name, view] of Object.entries(views)) {
    const cost = await game.p.evaluate(async ([lat, lon, y, bearing, pitch, fov]) => {
      LDN.shot(lat, lon, y, bearing, pitch * Math.PI / 180, fov);
      await LDN.there();
      LDN.shot(lat, lon, y, bearing, pitch * Math.PI / 180, fov);
      await new Promise(done => setTimeout(done, 2500));
      const { calls, triangles } = LDN.renderer.info.render;
      return `${calls} draws, ${(triangles / 1e6).toFixed(2)}M triangles`;
    }, view);
    const file = path.join(folder, `${name}-${hour}.png`);
    await game.p.screenshot({ path: file });
    console.log(file, cost);
  }
}
if (game.errors.length) console.log('ERRORS', [...new Set(game.errors)].slice(0, 8));
await game.close();
