/** Vehicles that are thrown into the air: by what a trap drops on them, or by a car that rams them. */
/** BOUNCES: metres a second at which it jumps up once more; OVER: radians from which it ends on its roof; ALOFT, LEAVES: metres above the road, and seconds after it was thrown, in which nothing touches it. */
const BOUNCES = 2.4, OVER = 1.25, ALOFT = .7, LEAVES = .45;

/** Throws vehicle v. up: metres a second; side: 1 or -1, the side to which it rolls over. */
export function toss(v, up, side) { v.air = { y: .02, v: up, a: v.over || 0, w: side * (1.2 + up * .85), t: 0 }; }

/** One step of that: it turns round its length, and comes to lie on its wheels or on its roof. */
export function fly(v, dt) {
  const a = v.air; if (!a || a.done) return; a.t += dt; a.v -= 9.81 * dt; a.y += a.v * dt; a.a += a.w * dt;
  if (a.y <= 0) { a.y = 0; if (a.v < -BOUNCES) { a.v *= -.25; a.w *= .5; } else { a.v = 0; const to = Math.abs(a.a) > OVER ? Math.sign(a.a) * Math.PI : 0; a.w = 0; a.a += (to - a.a) * (1 - Math.exp(-dt * 7)); if (Math.abs(to - a.a) < .02) { a.a = to; a.done = true; } } }
  v.over = a.a;
}

/** Is v out of reach of the cars on the road? */
export const aloft = v => !!v.air && (v.air.y > ALOFT || v.air.t < LEAVES);
/** Do its tyres touch the road? */
export const lands = v => !v.air || v.air.done || v.air.y < .05;

/** The body of a police car is done for. */
export function finish(body) { body.damage.wear = 1; body.damage.dents.fill(.7); body.damage.feel(body); }
