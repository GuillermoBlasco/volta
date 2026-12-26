import assert from 'node:assert/strict';
import test from 'node:test';
import { FPS, TAPS, PLAY, view, keys, stances, choreography } from './story.mjs';

test('each key lights at contact and stays down through the hold', () => {
  const bird = choreography(stances);
  assert.deepEqual(TAPS.map(t => Math.round(t * 30)), [18, 36, 45, 54]);
  TAPS.forEach((tap, i) => {
    const at = frame => tap + frame / 30;
    assert.equal(view(tap), i < 2 ? 1 : 2);
    const [depth, light] = keys(tap - 1 / FPS)[i];
    assert.ok(depth < 1e-8);
    assert.equal(light, 0);
    assert.deepEqual(keys(tap)[i], [1, 1]);
    const hold = [3, 2, 2, 4][i];
    for (let frame = 0; frame < hold; frame++) {
      assert.equal(keys(at(frame))[i][0], 1);
      assert.ok(Math.abs(bird(at(frame)).bow - stances[i].bow) < 1e-8);
    }
    assert.ok(keys(at(hold))[i][0] < 1);
    assert.ok(keys(PLAY)[i][1] > 0);
  });
});

test('the head leads the neck through distinct poses on the way down and back', () => {
  const strikes = stances.map(q => ({ ...q, nod: 0 }));
  const bird = choreography(strikes);
  for (const [i, t] of TAPS.entries()) {
    const at = frame => bird(t + frame / 30);
    assert.ok(at(-2).nod > at(-1).nod && at(-1).nod > at(0).nod);
    const hold = [3, 2, 2, 4][i];
    assert.ok(at(hold + 1).nod > at(hold).nod && at(hold).nod > at(0).nod);
  }
  const p = bird(TAPS[0] - 4 / FPS);
  assert.ok(p.nod < .20 && p.neck < .85);
});
