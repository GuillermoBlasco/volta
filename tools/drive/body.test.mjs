// How the car drives, without the game: node --test tools/drive/body.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { CarBody, LooseBody, GROUND } from '../../src/drive/body.js'; import { wallTouch, postTouch, carTouch } from '../../src/drive/touch.js'; import { Obstacles } from '../../src/drive/obstacles.js'; import { Grid } from '../../src/grid.js';
const DT = 1 / 60, ROAD = { ground: GROUND[0] };
const run = (c, sec, hands, world = ROAD, each) => { for (let t = 0; t < sec; t += DT) { c.drive(DT, hands, world); if (each?.(t + DT)) return t + DT; } return sec; };
const at = v => { const c = new CarBody(); c.vz = -v; return c; };

test('0 to 100 km/h in 3 to 4.5 s, 0 to 180 in under 14 s, and never past the top', () => {
  const c = new CarBody(), quick = run(c, 20, { go: 1 }, ROAD, () => c.v > 27.78); assert.ok(quick > 3 && quick < 4.5, `0-100 in ${quick.toFixed(1)} s`);
  const all = quick + run(c, 20, { go: 1 }, ROAD, () => c.v > 48.5); assert.ok(all < 14, `0-175 in ${all.toFixed(1)} s`); run(c, 20, { go: 1 }); assert.ok(c.v <= 50.1, `${c.v}`);
});
test('100 to 0 km/h in 32 to 46 m, straight', () => { const c = at(27.78); run(c, 8, { brake: 1 }, ROAD, () => c.v < .05); assert.ok(-c.z > 32 && -c.z < 46, `${-c.z}`); assert.ok(Math.abs(c.x) < .05); });
test('held brake at a stop goes backwards, no faster than walking the dog by car', () => { const c = new CarBody(); run(c, 6, { brake: 1 }); assert.ok(c.v < -5 && c.v > -9.1, `${c.v}`); });
test('a street corner of the Eixample at 45 km/h: a quarter turn within 22 m, no spin', () => {
  const c = at(12.5); let most = 0; run(c, 5, { steer: 1, go: .15 }, ROAD, () => { most = Math.max(most, Math.abs(c.slip)); return c.yaw > Math.PI / 2; }); assert.ok(c.yaw > 1.55, `${c.yaw}`); assert.ok(c.x < 22 && -c.z < 22, `${c.x} ${c.z}`); assert.ok(most < .25, `slip ${most}`);
});
test('full lock at 140 km/h does not spin it, and lets it run wide', () => { const c = at(39); run(c, 2.5, { steer: 1, go: 1 }); assert.ok(Math.abs(Math.atan2(c.slide, c.v)) < .5, 'no spin'); assert.ok(c.yaw > .25 && c.yaw < 1.6, `${c.yaw}`); });
test('letting go of the wheel straightens it', () => { const c = at(30); run(c, 1, { steer: 1 }); run(c, 1.5, { go: .5 }); assert.ok(Math.abs(c.spin) < .06, `${c.spin}`); assert.ok(Math.abs(c.slide) < .8, `${c.slide}`); });
test('the handbrake lets the back out, and it is caught again', () => {
  const c = at(19); run(c, .9, { steer: 1, hold: true }); const out = Math.abs(Math.atan2(c.slide, Math.abs(c.v))); assert.ok(out > .3, `slides by ${(out * 57).toFixed(0)} degrees`); assert.ok(c.yaw > .7, `turned ${c.yaw}`); run(c, 1.6, { go: .6 }); assert.ok(Math.abs(Math.atan2(c.slide, Math.abs(c.v))) < .15, 'caught'); });
test('the same at 25, 60 and 144 pictures a second', () => { const go = f => { const c = at(15), dt = 1 / f; for (let i = 0; i < 2 * f; i++) c.drive(dt, { go: .6, steer: i < f ? .7 : -.4 }, ROAD); return c; }, [a, b, c] = [25, 60, 144].map(go); for (const q of [a, c]) assert.ok(Math.hypot(q.x - b.x, q.z - b.z) < .6, `${q.x - b.x} ${q.z - b.z}`); });
test('grass holds less than the road, wet less than dry', () => { const far = w => { const c = at(25); run(c, 9, { brake: 1 }, w, () => c.v < .05); return -c.z; }; assert.ok(far({ ground: GROUND[2] }) > far(ROAD) * 1.25); assert.ok(far({ ground: GROUND[0], wet: 1 }) > far(ROAD) * 1.02); });
test('stands still on a slope with nobody at the pedals', () => { const c = new CarBody(); run(c, 5, {}, { ground: GROUND[0], climb: .1 }); assert.ok(Math.hypot(c.x, c.z) < .05, `${c.x} ${c.z}`); });

test('head on into a wall: stops, bounces a little, is not inside', () => { const c = at(20), wall = [-10, -30, 10, -30]; let blow = 0; run(c, 3, {}, ROAD, () => { const t = wallTouch(c, ...wall); if (t) blow = Math.max(blow, c.hit(t)); }); assert.ok(blow > 15, `${blow}`); assert.ok(c.z - c.hl > -30.02, `${c.z}`); assert.ok(c.speed < 4); });
test('along a wall at a flat angle: scrapes on and loses little', () => { const c = at(25); c.yaw = .12; c.turn(); c.vx = 25 * c.fx; c.vz = 25 * c.fz; const wall = [2, 50, 2, -300]; run(c, 1.5, { go: .4 }, ROAD, () => { const t = wallTouch(c, ...wall); if (t) c.hit(t); }); assert.ok(c.v > 17, `${c.v}`); assert.ok(c.x + c.hw < 2.3, `${c.x}`); });
test('wall, post and car push out the right way', () => {
  const o = { x: 0, z: 0, fx: 0, fz: -1, hl: 2.35, hw: .925 }; let t = wallTouch(o, 5, -2.2, -5, -2.2); assert.ok(t.nz > .99 && Math.abs(t.depth - .15) < 1e-6, JSON.stringify(t)); t = wallTouch(o, .8, 9, .8, -9); assert.ok(t.nx < -.99 && Math.abs(t.depth - .125) < 1e-6);
  t = wallTouch(o, .85, -1, 6, -1); assert.ok(t.nx < -.99 && Math.abs(t.depth - .075) < 1e-6, 'the end of a wall beside the door'); assert.equal(wallTouch(o, 1.2, 9, 1.2, -9), null); assert.equal(wallTouch(o, -4, -2.4, 4, -2.4), null);
  t = postTouch(o, 1, 0, .2); assert.ok(t.nx < -.99 && Math.abs(t.depth - .125) < 1e-6); t = postTouch(o, 0, -2.5, .2); assert.ok(t.nz > .99 && Math.abs(t.depth - .05) < 1e-6); assert.equal(postTouch(o, 1.05, -2.47, .1), null);
  t = carTouch(o, { x: 1.7, z: 1, fx: 0, fz: -1, hl: 2, hw: .9 }); assert.ok(t.nx < -.99 && Math.abs(t.depth - .125) < 1e-6); t = carTouch(o, { x: 0, z: -4.2, fx: 1, fz: 0, hl: 2, hw: .9 }); assert.equal(t, null); t = carTouch(o, { x: 0, z: -3.2, fx: 1, fz: 0, hl: 2, hw: .9 }); assert.ok(t.nz > .99 && Math.abs(t.depth - .05) < 1e-6);
});
test('a parked van is shoved, a bus hardly, and nothing gains speed', () => { for (const [mass, least, most] of [[1500, 5, 13], [12000, .5, 4]]) { const c = at(15), o = new LooseBody(mass, 2.2, .9); o.z = -6; o.yaw = .3; o.turn(); let push = 0; run(c, 1, {}, ROAD, () => { const t = carTouch(c, o); if (t) c.hit(t, o); o.coast(DT); push = Math.max(push, o.speed); }); assert.ok(push > least && push < most, `${mass}: ${push}`); assert.ok(c.speed < 15); assert.equal(carTouch(c, o), null); } });

test('how far to the side it would have to go is told with every touch', () => { const o = { x: 0, z: 0, fx: 0, fz: -1, hl: 2.35, hw: .925 }; assert.ok(Math.abs(wallTouch(o, .7, -2.2, 6, -2.2).side + .225) < 1e-6); assert.ok(Math.abs(postTouch(o, -.9, -2.4, .2).side - .225) < 1e-6); assert.ok(Math.abs(carTouch(o, { x: 1.65, z: -4.2, fx: 0, fz: -1, hl: 2, hw: .925 }).side + .2) < 1e-6); });

/** A street with nothing in it but these posts [x, z, r]. */
const street = posts => { const P = new Grid(12), none = { near: () => [] }; for (const q of posts) P.add(q, q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]); return new Obstacles({ streets: { posts: P, solid: none, sw: [], parking: { boxes: none } }, traffic: { v: [], loose: [], racers: [], types: [] } }); };
test('a gap narrower than the car does not swallow it, however long one pushes', () => { for (const wide of [1.5, 1.7, 1.8]) { const c = at(8), O = street([[-wide / 2 - .1, -8, .1], [wide / 2 + .1, -8, .1], [-wide / 2 - .1, -9, .1], [wide / 2 + .1, -9, .1]]); let run_ = 0, worst = 0; for (let t = 0; t < 8; t += DT) { c.drive(DT, { go: 1, steer: Math.sin(t) }, ROAD); O.settle(c, () => {}); const deep = Math.max(0, ...[...O.still(c)].map(q => Math.min(q.depth, Math.abs(q.side)))); run_ = deep > .06 ? run_ + 1 : 0; worst = Math.max(worst, run_); } assert.ok(worst <= 6, `${wide} m: ${worst} steps inside`); } });
test('a thin post at the edge of the bonnet is passed, one in the middle stops the car', () => { const go = x => { const c = at(14), O = street([[x, -10, .1]]); run(c, 2.5, { go: .5 }, ROAD, () => O.settle(c, () => {})); return c; }; assert.ok(-go(.75).z > 14, `${go(.75).z}`); const c = go(0); assert.ok(-c.z < 8, `${c.z}`); });
