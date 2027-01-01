import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pack } from '../pack.mjs';
import { unpack, heightOf } from '../../src/land-grid.js';
import { SIZE } from '../../src/tunnel/bore.js';
import { findBores } from '../../src/tunnel/find.js';
import { BORES } from '../../src/tunnel/bores.js';
import { apart } from '../../src/tunnel/level.js';
import { Ways } from '../../src/transit/bus/way.js';

globalThis.self ??= globalThis;
const { Streets } = await import('../../src/streets.js');

test('each tunnel connects its two streets, meets the land and leaves room above the car', async () => {
  const streets = new Streets(pack('streets'), {});
  const grid = await unpack(JSON.parse(readFileSync(new URL('../../public/data/land.json', import.meta.url))));
  const ground = (x, z) => heightOf(grid, x, z);
  const { bores } = findBores(streets, ground);
  assert.equal(bores.length, BORES.length);
  for (const [i, bore] of bores.entries()) {
    const e = streets.n + i;
    for (const node of [streets.a[e], streets.b[e]]) assert.ok(streets.through.get(node).includes(e));
    assert.equal(!streets.one[e], !!BORES[i].both);
    for (const street of [bore.down, bore.up]) assert.equal(!streets.one[street], bore.both);
    for (const [start, end] of bore.ends) {
      const s = start === 0 ? start : end;
      assert.equal(bore.height(s, 0), ground(...bore.at(s)));
    }
    for (const s of bore.steps(...bore.built)) {
      assert.ok(Math.abs(bore.find(...bore.at(s)).s - s) < 1e-6);
      for (const off of [-bore.half, 0, bore.half]) {
        const point = bore.at(s, off);
        assert.ok(ground(...point) - bore.floor(s) >= SIZE.clear + SIZE.lid);
        assert.ok(bore.find(...point));
      }
    }
  }
  // the real bus lines of a tunnel go through it, and none drives over its open ramps
  const { all } = new Ways(JSON.parse(readFileSync(new URL('../../public/data/transit/ways.json', import.meta.url))), streets);
  for (const bore of [...bores, ...streets.links]) for (const line of bore.buses) {
    const ways = all.filter(way => way.line === line && way.seq.some(piece => piece.n >> 1 === bore.edge));
    assert.ok(ways.length, `${line} misses ${bore.id ?? 'the way between two slip roads'}`);
    for (const way of ways) assert.ok(way.stops.every((stop, i) => !i || stop > way.stops[i - 1]));
  }
});

test('traffic can meet only on the same level, including at the mouth', () => {
  const tunnel = () => { const b = {}; b.roots = [b]; return b; }, bore = tunnel(), car = { bore, below: true }, ramp = { bore, below: false };
  assert.ok(apart(car, {}));
  assert.ok(apart(car, { bore: tunnel(), below: true }));
  assert.ok(!apart(car, ramp));
  assert.ok(!apart(ramp, {}));
});
