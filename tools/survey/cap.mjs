// Photographs the game from cameras given in the street frame of the block (or as solved photo cameras).
//   node cap.mjs <cams.json> <out folder> [--root <checkout>] [--time noon|morning|golden|night|late] [--rain] [--bare] [--w 1600 --h 1000] [--only name,name]
// A camera: { name, s, t, y, to: [s, t, y], fov } or { name, s, t, y, yaw, pitch, roll, fov, w, h }. s = metres up the street from Gran Via, t = metres to the right of its axis, y above the pavement's road.
import fs from 'node:fs'; import path from 'node:path';
const a = process.argv.slice(2), val = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, has = k => a.includes('--' + k), ROOT = path.resolve(val('root', path.resolve(import.meta.dirname, '../..')));
const { play } = await import(path.join(ROOT, 'tools/game.mjs')), { unproject } = await import(path.join(ROOT, 'src/city.js'));
const { world } = await import('../../src/passeig/frame.js');
const cams = JSON.parse(fs.readFileSync(a[0])).filter(c => !val('only') || val('only').split(',').includes(c.name)), out = a[1]; fs.mkdirSync(out, { recursive: true });
const W = +val('w', 1600), H = +val('h', 1000), g = await play({ w: W, h: H, saved: { quality: val('quality', 'high') } }), { p } = g; console.log('loaded', g.loaded, 'ms');
await p.addStyleTag({ content: '#ui{display:none!important}' });
await p.evaluate(([time, rain, bare]) => { LDN.ui.saved.rain = rain ? 1 : 0; LDN.play.day.choose(time); LDN.A.weather(); LDN.A.quality?.('high'); window.EMPTY = bare === 2; if (bare) { window.BARE = () => { LDN.scene.traverse(o => { const n = o.name || o.material?.name || ''; if (/^green:/.test(n) || window.EMPTY && (o.isInstancedMesh || /^(people|clutter|person)/.test(n))) o.layers.mask = 0; }); }; } }, [val('time', 'noon'), has('rain'), has('empty') ? 2 : has('bare') ? 1 : 0]);
let first = true;
for (const c of cams) {
  const [x, z] = world(c.s, c.t), [lat, lon] = unproject(x, z); let yaw = c.yaw, pitch = c.pitch ?? 0; if (c.to) { const [X, Z] = world(c.to[0], c.to[1]), d = Math.hypot(X - x, Z - z); yaw = Math.atan2(X - x, -(Z - z)) * 180 / Math.PI; pitch = Math.atan2(c.to[2] - c.y, d) * 180 / Math.PI; }
  if (c.w) await p.setViewportSize({ width: c.w, height: c.h });
  await p.evaluate(async ([lat, lon, y, yaw, pitch, fov, roll, first]) => { if (first) { LDN.go(lat, lon, yaw); await new Promise(r => setTimeout(r, 400)); } LDN.shot(lat, lon, y, yaw, pitch * Math.PI / 180, fov); LDN.camera.rotation.z = (roll || 0) * Math.PI / 180; await LDN.there?.(); }, [lat, lon, c.y, yaw, pitch, c.fov ?? 60, c.roll ?? 0, first]); first = false;
  const t0 = Date.now(); while (Date.now() - t0 < 25000) { await p.waitForTimeout(500); if (!await p.evaluate(() => LDN.world.busy || LDN.city.relief.stores?.busy)) break; } await p.waitForTimeout(+val('wait', 1800)); if (has('bare') || has('empty')) { await p.evaluate(() => window.BARE()); await p.waitForTimeout(700); }
  await p.screenshot({ path: path.join(out, c.name + '.png') }); console.log(c.name, JSON.stringify(await p.evaluate(() => ({ calls: LDN.renderer.info.render.calls, Mtris: +(LDN.renderer.info.render.triangles / 1e6).toFixed(2) }))));
}
if (g.errors.length) console.log('ERRORS', [...new Set(g.errors)].slice(0, 8)); await g.close();
