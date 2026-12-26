import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as clock from '../../src/transit/clock.js';

globalThis.self ??= globalThis;
const { lightAt } = await import('../../src/play/day.js');
const { Kept } = await import('../../src/light/kept.js');
const { Walls } = await import('../../src/light/town.js');

for (const [hour, minute] of [[12, 0], [17, 50], [22, 0]]) test(`shadow direction holds for ten minutes starting at ${hour}:${String(minute).padStart(2, '0')}`, () => {
  clock.hold();
  try {
    clock.at('20261226', hour * 3600 + minute * 60);
    const angles = () => { const [, { az, el }] = lightAt(clock.hour()); return [az, el]; };
    const before = angles();
    clock.step(599.999);
    assert.deepEqual(angles(), before);
    clock.step(.001);
    const after = angles();
    assert.notDeepEqual(after, before);
    clock.step(599.999);
    assert.deepEqual(angles(), after);
  } finally { clock.real(); clock.hold(false); }
});

function shadowScene() {
  const renderer = { shadowMap: { render() {}, autoUpdate: true } };
  const walls = new THREE.Scene();
  walls.userData.turn = 0;
  const casters = { frames: 0, list: () => ({ list: [], key: 0 }), moving() { this.frames++; return []; } };
  const cache = new Kept(renderer, new THREE.Scene(), null, casters, walls);
  cache.size = 4096;
  cache.rts = Array.from({ length: 9 }, () => ({}));
  cache.tell = () => {};
  const spot = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, -1);
  const old = new THREE.Vector3(1, 1, 0).normalize(), next = new THREE.Vector3(1, 1, .04).normalize();
  const follow = () => { cache.last = performance.now() - 101; cache.follow(spot, ahead, 0, old, cache.size); };
  const frame = () => { follow(); cache.frame([{ shadow: { autoUpdate: true, camera: { right: 82 } }, target: { position: spot } }], {}); };
  for (let i = 0; i < 10; i++) frame();
  return { cache, spot, next, follow, frame };
}

test('a fixed camera reuses the city and redraws moving objects each frame', () => {
  const { cache, frame } = shadowScene();
  const jobs = cache.stats.jobs, moving = cache.casters.frames;
  for (let i = 0; i < 120; i++) frame();
  assert.equal(cache.stats.jobs, jobs);
  assert.equal(cache.casters.frames, moving + 120);
});

test('a map jump replaces every layer without fading in the previous location', () => {
  const { cache, spot, frame } = shadowScene();
  spot.x = 1000;
  frame();
  assert.equal(cache.stats.all, 2);
  assert.equal(cache.was, null);
  assert.ok(cache.now.every(v => v.x === spot.x));
});

test('the sun waits for all four replacement layers, then fades over four seconds', () => {
  const { cache, next, frame, follow } = shadowScene();
  const initial = cache.now;
  cache.turn(next);
  for (let i = 0; i < 4; i++) {
    frame();
    assert.equal(cache.now, initial);
    assert.equal(cache.turned, 0);
  }
  frame();
  assert.equal(cache.was, initial);
  assert.equal(new Set([...cache.was, ...cache.now].map(v => v.slot)).size, 8);
  assert.ok(cache.now.every(v => v.d.equals(next)));
  for (let i = 0; i < 20; i++) follow();
  assert.ok(Math.abs(cache.turned - .5) < 1e-6);
  for (let i = 0; i < 20; i++) follow();
  assert.equal(cache.turned, 1);
  assert.equal(cache.was, null);
});

test('removing a cell invalidates its distant shadow once and fades in its replacement', () => {
  const cell = { shade: new THREE.BoxGeometry() };
  const walls = new Walls({ cells: new Map([[0, cell]]) });
  const { cache, frame } = shadowScene();
  cache.walls = walls.sc;
  frame();
  for (let i = 0; i < 10; i++) frame();
  const revision = walls.sc.userData.turn, jobs = cache.stats.jobs;
  walls.leave(cell);
  assert.equal(walls.sc.children.length, 0);
  assert.equal(walls.sc.userData.turn, revision + 1);
  frame();
  assert.ok(cache.was);
  walls.leave(cell);
  for (let i = 0; i < 10; i++) frame();
  assert.equal(cache.stats.jobs, jobs + 1);
  assert.equal(cache.was, null);
});
