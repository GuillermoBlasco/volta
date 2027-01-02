import { Euler, Quaternion, Vector3 } from 'three';
import { REST } from './trap-kinds.js';

/** CRUSH: metres above the road below which a falling piece reaches a car; FALL: seconds for which one can. */
export const CRUSH = 3.2, FALL = 3.6;
const G = 9.81, ROOF = 1.35, LATE = .05, AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const A = new Vector3(), B = new Vector3(), Q = new Quaternion(), ONE = new Quaternion(), E = new Euler(0, 0, 0, 'YXZ');

export const radius = q => q.wheel ? 4.2 : 2.6;
const floor = q => q.wheel || q.rolls || REST[q.shape][1];

/**
 * Lets go of piece q: { shape, at, turn, scale, i, p, q }, in the frame of its trap: x along the kerb, y up, z towards the middle of the road. run: 1 if the car that brought it down went towards larger x, else -1.
 * fall(q, i, run) says how it starts: { v, spin, wait: seconds until it lets go, rolls: its radius if it rolls on, wheel: the same for the pastry, hinge: { y, z, from, to } if it only tips over round that line, from one angle to another }.
 */
export function release(fall, q, run) {
  const f = fall(q, q.i, run); q.v = new Vector3(...f.v); q.w = new Vector3(...f.spin); q.wait = f.wait; q.rolls = f.rolls; q.wheel = f.wheel; q.hinge = f.hinge;
  if (f.hinge) { q.angle = f.hinge.from; q.fast = .3; const y = q.p.y - f.hinge.y, z = q.p.z - f.hinge.z, c = Math.cos(-q.angle), s = Math.sin(-q.angle); q.arm = [y * c - z * s, y * s + z * c]; }
}
/** One step of its way down. wide: metres of road before it; age: seconds since the trap went. True if it has just struck the ground. */
export function advance(q, wide, run, age, dt) {
  if (q.hinge && !q.aim) return tip(q, dt);
  if (q.aim) lead(q, age); q.v.y -= G * dt; q.p.addScaledVector(q.v, dt);
  if (q.p.z > wide - 1.2 && q.v.z > 0) q.v.z *= -.2;
  const low = floor(q), down = q.p.y < low; let bounce = false;
  if (down) {
    q.p.y = low; bounce = q.v.y < -3; q.v.y = bounce ? q.v.y * -.22 : 0;
    if (q.wheel) {
      if (!q.on && q.p.z > wide * .22) { q.on = true; q.v.set(-run * 11, 0, 0); }
      q.v.z *= Math.exp(-dt * (q.on ? 6 : .4)); q.v.x *= Math.exp(-dt * .34);
      if (age > 3.9) q.tip = Math.min(1.35, (q.tip || 0) + dt * 2.2);
    } else if (q.rolls) {
      q.v.z *= Math.exp(-dt * .5); q.v.x *= Math.exp(-dt * 1.5); q.w.x = q.v.z / q.rolls; q.w.y *= Math.exp(-dt * 2);
    } else { q.v.multiplyScalar(Math.exp(-dt * 7)); q.w.multiplyScalar(Math.exp(-dt * 7)); }
  }
  turn(q, age, low, dt); return bounce;
}
export const settled = (q, age) => q.hinge && !q.aim ? q.angle === q.hinge.to : q.p.y <= floor(q) + .02 && q.v.lengthSq() < .02 && age > 2.2 && !(q.wheel && (q.tip || 0) < 1.3);

/** Throws q so that it comes down on a roof at the place and second of its aim: { x, z, t }. */
function lead(q, age) {
  const { x, z, t } = q.aim, left = t - age; if (left < LATE) { q.aim = q.hinge = null; return; }
  q.v.set((x - q.p.x) / left, (ROOF - q.p.y) / left + G * left / 2, (z - q.p.z) / left);
}
/** Tips over round its foot, faster and faster. */
function tip(q, dt) {
  const { y, z, to } = q.hinge; if (q.angle === to) return false; q.fast += (2.1 + 1.3 * q.fast) * dt; q.angle = Math.min(to, q.angle + q.fast * dt); const c = Math.cos(q.angle), s = Math.sin(q.angle), [u, w] = q.arm;
  q.p.y = y + u * c - w * s; q.p.z = z + u * s + w * c; q.q.setFromEuler(E.set(q.angle, 0, 0)); return q.angle === to;
}
/** Turns as it was thrown, and once it is down on to the side on which it comes to rest. */
function turn(q, age, low, dt) {
  if (q.wheel) { q.roll = (q.roll || 0) - (q.on ? q.v.x * dt / q.wheel : 0); const k = Math.max(0, 1 - age / .55); q.q.setFromEuler(E.set(q.tip || 0, k * k * Math.PI / 2, q.roll)); if (q.tip) q.p.y = Math.max(.55, q.wheel * Math.cos(q.tip)); return; }
  const l = q.w.length(); if (l > .01) q.q.premultiply(Q.setFromAxisAngle(A.copy(q.w).divideScalar(l), l * dt)); if (q.rolls || q.p.y > low + .01) return;
  const [side] = REST[q.shape], flat = side.length > 1; A.set(...AXES[side.at(-1)]).applyQuaternion(q.q); if (flat ? Math.abs(A.y) < .05 : Math.abs(A.y) > .995) return;
  if (flat) B.set(A.x, 0, A.z); else B.set(0, Math.sign(A.y) || 1, 0); if (B.lengthSq() < .01) B.set(1, 0, 0); q.q.premultiply(Q.setFromUnitVectors(A, B.normalize()).slerp(ONE, 1 - Math.min(1, dt * 9)));
}
