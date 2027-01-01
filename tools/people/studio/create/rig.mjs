import { blendWeights, contours, eyeOpening, shapes, targets } from './character.mjs';

export const bytes = text => Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : Uint8Array.from(atob(text), c => c.charCodeAt(0));
export const words = text => new Uint16Array(bytes(text).buffer);
export const metres = text => Float32Array.from(new Int16Array(bytes(text).buffer), x => x * .00002);
const unpack = group => Object.fromEntries(Object.entries(group).map(([key, data]) => [key, metres(data)]));
const lidRest = new WeakMap();

export const expressions = {
  Neutral: {},
  Smile: { smileL: .74, smileR: .67, wide: .14, grin: .12, jaw: .075, squint: .25 },
  Skeptical: { browL: 1, browR: -.28, smileR: .25, press: .34, squint: .23 },
  Surprise: { browL: .96, browR: 1, open: .78, jaw: .68, round: .19 },
  Frown: { frown: .92, sad: .78, press: .24, squint: .24 },
  Pout: { round: .92, sad: .52, browL: .18, browR: .22 },
  Wink: { blinkL: 1, smileL: .82, smileR: .34, browR: .24 },
  'Eyes shut': { blinkL: 1, blinkR: 1 },
};

/** Measure the centre gap after the identity and cheek offsets. Bend the upper lid around the cornea halfway through a blink. */
function eyelid(base, delta) {
  const moving = [];
  let top = 0, bottom;
  for (let i = 0; i < delta.length; i += 3) {
    if (delta[i + 1] < -.00005) moving.push(i);
    if (delta[i + 1] < delta[top + 1]) top = i;
  }
  for (let i = 0; i < delta.length; i += 3) {
    if (Math.abs(base[i] - base[top]) > .0015 || base[i + 2] > -.014 || base[i + 1] >= 0) continue;
    if (bottom === undefined || base[i + 1] > base[bottom + 1]) bottom = i;
  }
  return (xyz, amount) => {
    if (!amount) return;
    const gap = xyz[top + 1] - xyz[bottom + 1] + .0008;
    const scale = Math.min(1.7, Math.max(.5, gap / -delta[top + 1]));
    for (const i of moving) {
      xyz[i] += amount * delta[i];
      xyz[i + 1] += amount * delta[i + 1] * scale;
      xyz[i + 2] += amount * delta[i + 2] + amount * (1 - amount) * delta[i + 1] * .38;
    }
  };
}

/** Returned buffers are reused. Capture neutral before expression offsets so an identity edit never counts as facial motion. */
export function rig(data) {
  const base = metres(data.base), layers = unpack(data.layers), poses = unpack(data.pose);
  const rest = base.slice(), xyz = base.slice();
  lidRest.set(xyz, { rest, lashes: data.lashes });
  const left = eyelid(base, poses.blinkL), right = eyelid(base, poses.blinkR);
  const lift = poses.grin.slice();
  for (let i = 0; i < lift.length; i += 3) {
    if (lift[i + 1] <= 0) lift.fill(0, i, i + 3);
  }
  function add(delta, weight) {
    if (!weight) return;
    for (let i = 0; i < delta.length; i++) xyz[i] += weight * delta[i];
  }
  return (p, expression, strength) => {
    xyz.set(base);
    const end = p.age < 25 ? 18 : 90, progress = (p.age - 25) / (end - 25);
    for (const [group, weight] of Object.entries(blendWeights(p))) {
      add(layers[`${p.male}-25-${group}`], weight / 100 * (1 - progress));
      add(layers[`${p.male}-${end}-${group}`], weight / 100 * progress);
    }
    add(layers[shapes[p.shape]], 1);
    for (const [, key] of targets) if (p[key]) add(layers[key + Math.sign(p[key])], Math.abs(p[key]) / 100);
    for (const [key, weight] of Object.entries(contours(p))) if (weight) add(layers[key + Math.sign(weight)], Math.abs(weight));
    add(poses.open, eyeOpening(p));
    rest.set(xyz);
    const { blinkL = 0, blinkR = 0, ...moves } = expressions[expression];
    for (const [key, value] of Object.entries(moves)) add(poses[key], value * strength);
    if (moves.grin) add(lift, .33 * strength);
    left(xyz, blinkL * strength);
    right(xyz, blinkR * strength);
    return { rest, xyz };
  };
}

export function groom(data) {
  const { steps } = data, points = metres(data.points), ids = words(data.indices), weights = bytes(data.weights), fibers = words(data.fibers);
  const count = ids.length / 3;
  const positions = points.slice();
  function anchor(xyz, a, k, total) {
    return (xyz[ids[a] * 3 + k] * weights[a] + xyz[ids[a + 1] * 3 + k] * weights[a + 1] + xyz[ids[a + 2] * 3 + k] * weights[a + 2]) / total;
  }
  function fit(xyz) {
    const lids = lidRest.get(xyz);
    for (let i = 0; i < count; i++) {
      const a = i * 3, total = weights[a] + weights[a + 1] + weights[a + 2];
      const root = i * steps * 3;
      for (let k = 0; k < 3; k++) {
        const value = anchor(xyz, a, k, total);
        for (let o = root + k; o < root + steps * 3; o += 3) positions[o] = value + points[o];
      }
      if (lids?.lashes !== data) continue;
      const radius = xyz.at(positions[root] < 0 ? -7 : -2);
      const angle = (positions[root + 1] - anchor(lids.rest, a, 1, total)) / radius;
      const c = Math.cos(angle), s = Math.sin(angle);
      for (let o = root + 3; o < root + steps * 3; o += 3) {
        const y = points[o + 1], z = points[o + 2];
        positions[o + 1] = positions[root + 1] + y * c - z * s;
        positions[o + 2] = positions[root + 2] + z * c + y * s;
      }
    }
    return positions;
  }
  return { steps, fibers, count, points, fit };
}
