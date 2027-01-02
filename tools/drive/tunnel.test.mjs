import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pack } from '../pack.mjs';
import { unpack, heightOf } from '../../src/land-grid.js';
import { SIZE } from '../../src/tunnel/bore.js';
import { findBores } from '../../src/tunnel/find.js';
import { mediansOf } from '../../src/tunnel/median.js';
import { BORES } from '../../src/tunnel/bores.js';
import { Ways } from '../../src/transit/bus/way.js';
import { apart } from '../../src/tunnel/level.js';

globalThis.self ??= globalThis;
const { Streets } = await import('../../src/streets.js');

test('each tunnel connects its two streets, meets the land and leaves room above the car', async () => {
  const streets = new Streets(pack('streets'), {});
  const grid = await unpack(JSON.parse(readFileSync(new URL('../../public/data/land.json', import.meta.url))));
  const ground = (x, z) => heightOf(grid, x, z);
  const { bores } = findBores(streets, ground);
  assert.equal(bores.length, BORES.length);
  for (const [i, bore] of bores.entries()) {
    assert.equal(!streets.one[bore.edge], !!BORES[i].both);
    if (bore.edge < streets.n) assert.ok(streets.adj[bore.nodes[0][0]].includes(bore.edge));
    else for (const node of [streets.a[bore.edge], streets.b[bore.edge]]) assert.ok(streets.through.get(node).includes(bore.edge));
    for (const s of bore.mouths) assert.equal(bore.height(s, 0), ground(...bore.at(s)));
    const next = bores.find((_, k) => BORES[k].after === bore.id);
    if (next) assert.ok(Math.hypot(bore.at(bore.long)[0] - next.at(0)[0], bore.at(bore.long)[1] - next.at(0)[1]) < .1 && Math.abs(bore.floor(bore.long) - next.floor(0)) < .01);
    for (const s of bore.steps(...bore.built)) {
      assert.ok(Math.abs(bore.find(...bore.at(s)).s - s) < 1e-6);
      for (const off of [-bore.half, 0, bore.half]) {
        const point = bore.at(s, off);
        if (bore.cover(s) >= 0) assert.ok(ground(...point) - bore.floor(s) >= SIZE.clear + SIZE.lid);
        assert.ok(bore.find(...point));
      }
    }
  }
  for (const strip of mediansOf(bores)) for (const { a, c } of strip.rows) assert.ok(Math.hypot(a[0] - c[0], a[1] - c[1]) < 40, `the strip beside ${strip.b.id}`);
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
  const loop = { bore: { roots: bore.roots }, below: true, level: 3 };
  assert.ok(apart({ ...car, level: 9 }, loop));
  assert.ok(!apart({ ...car, level: 4 }, loop));
});
