import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { play } from '../game.mjs';
import { SHOTS } from './shots.mjs';

/**
 * Films the port in the real game, one frame after the other: node tools/port/cinema.mjs out.mp4 [shot ...] [--w 1920 --h 1080 --fps 30] [--stills]
 * Needs ffmpeg. --stills writes the first, middle and last picture of each shot instead of the film.
 */
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const flag = name => {
  const i = args.indexOf('--' + name);
  return i >= 0 && !!args.splice(i, 1);
};
const width = +option('w', 1920), height = +option('h', 1080), fps = +option('fps', 30), stills = flag('stills');
const [out = 'work/port/port.mp4', ...wanted] = args, shots = SHOTS.filter(shot => !wanted.length || wanted.includes(shot.name));
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });

const game = await play({ w: width, h: height, wait: 280000 }), { p } = game;
await p.evaluate(() => {
  LDN.A.quality('high');
  document.getElementById('ui').style.display = 'none';
});

/** Smooth curve through points, t from 0 to 1. */
const curve = (points, t) => {
  if (points.length === 1) return points[0];
  const s = Math.min(t, .999999) * (points.length - 1), i = Math.floor(s), f = s - i, at = k => points[Math.max(0, Math.min(points.length - 1, k))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
};
const eased = t => t * t * (3 - 2 * t) * .35 + t * .65;
const frame = (shot, t) => p.evaluate(async ([eye, target, fov, dt]) => {
  const { camera, renderer, finish, scene, sky } = LDN, horizon = scene.userData.horizon;
  camera.position.set(...eye);
  camera.rotation.set(Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2])), Math.atan2(-(target[0] - eye[0]), -(target[2] - eye[2])), 0, 'YXZ');
  camera.fov = fov;
  camera.updateProjectionMatrix();
  if (dt) LDN.step(dt, dt);
  camera.updateMatrixWorld();
  finish.render(scene, camera, sky.exposure * (horizon?.lift || 1));
  return renderer.domElement.toDataURL('image/jpeg', .96).split(',')[1];
}, [curve(shot.eye, eased(t)), curve(shot.target, eased(t)), curve(shot.fov.map(f => [f]), t)[0], 1 / fps]);

const film = stills ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'mjpeg', '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.resolve(out)], { stdio: ['pipe', 'inherit', 'inherit'] });
for (const shot of shots) {
  await p.evaluate(async ([hour, [x, y, z]]) => {
    LDN.hold(false);
    LDN.sky.set(hour, 0);
    const { unproject } = await import('./src/city.js').catch(() => ({}));
    const [lat, lon] = unproject ? unproject(x, z) : [41.387 - z / 111061, 2.17 + x / 83641];
    LDN.shot(lat, lon, y, 0, 0, 50);
    await LDN.there();
    await new Promise(done => setTimeout(done, 5000));
    LDN.hold(true);
  }, [shot.hour, shot.eye[0]]);
  for (let i = 0; i < 24; i++) await frame(shot, 0);
  const count = Math.round(shot.seconds * fps);
  for (const i of stills ? [0, count >> 1, count - 1] : Array.from({ length: count }, (_, i) => i)) {
    if (stills) for (let k = 0; k < 14; k++) await frame(shot, i / (count - 1));
    const picture = Buffer.from(await frame(shot, i / (count - 1)), 'base64');
    if (stills) fs.writeFileSync(path.resolve(out).replace(/\.\w+$/, '') + `-${shot.name}-${i}.jpg`, picture);
    else if (!film.stdin.write(picture)) await new Promise(done => film.stdin.once('drain', done));
  }
  console.log(shot.name, shot.hour, `${count} frames`);
}
if (film) {
  film.stdin.end();
  await new Promise(done => film.once('close', done));
}
if (game.errors.length) console.log('ERRORS', [...new Set(game.errors)].slice(0, 6));
await game.close();
