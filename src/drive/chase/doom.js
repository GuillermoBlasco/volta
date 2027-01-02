import { clamp } from '../../data.js';
import { apart } from '../../tunnel/level.js';

/** BEHIND: metres behind a trap from which a police car cannot stop any more; BESIDE: metres past it that still count; VERGE: metres beside the road at which one still counts, BENDS: how many more for each metre that it is farther away, for the road may bend before the trap; BRAKES: metres a second squared it loses at most; CLOSE: metres from it within which one that stands counts too; AHEAD: metres on the far side from which one that comes towards it runs into it; SHORT: metres before the trap at which nothing comes down any more, MEETS: the same for one that rolls towards them; LATE: seconds up to which one that comes later runs into what lies there; AFTER: seconds between two of them. */
const BEHIND = 118, BESIDE = 6, VERGE = 7, BENDS = .4, CLOSE = 22, AHEAD = 70, BRAKES = 8.5, SHORT = 14, MEETS = 34, LATE = 4.2, AFTER = .13, G = 9.81, ROOF = 1.35;

/**
 * The police cars that trap p catches, those behind it and those that come towards it, the nearest first, each with the place and the second at which something comes down on it: [{ u, t, x, z, late }], x and z in the frame of the trap; late: nothing falls on it, it runs into what lies there.
 * body: the car that brings it down, `later` seconds from now; open(c): is there no house between car c and the trap? kind: its entry in KINDS, whose `hits` are { first, last: seconds within which something can come down, reach: metres past the feet to which it falls, meet(s, v): the second at which a car s metres from the feet at v metres a second runs into it, if it comes to meet them }.
 */
export function caught(p, kind, run, body, units, open, later = 0) {
  const { first, last, reach, meet } = kind.hits, near = [];
  for (const u of units) {
    const c = u.body; if (u.dead || u.doom || apart(c, body)) continue;
    const dx = c.x + c.vx * later - p.x, dz = c.z + c.vz * later - p.z, s = (dx * p.nz - dz * p.nx) * run, z = dx * p.nx + dz * p.nz, along = (c.vx * p.nz - c.vz * p.nx) * run;
    const off = Math.max(-z, z - p.wide); if (off > VERGE + BENDS * Math.max(0, Math.abs(s) - BESIDE) || off > VERGE && !open(c)) continue;
    if (s > -BEHIND && s < BESIDE && (along > 4 || s > -CLOSE)) near.push({ u, s, z, v: Math.max(along, 6) }); else if (s >= BESIDE && s < AHEAD && along < -4) near.push({ u, s, z, v: along, meets: true });
  }
  const out = []; for (const { u, s, z, v, meets } of near.sort((a, b) => Math.abs(a.s) - Math.abs(b.s))) {
    if (meets) { const t = clamp(-s / v, first + AFTER * out.length, LATE); out.push({ u, t, x: clamp(s + v * t, 2, reach) * run, z: clamp(z, 1.2, p.wide - 1.2), late: t > last }); continue; }
    const eta = meet?.(s, v) ?? -s / v + .1; if (eta > last + .35) { if (eta < LATE) out.push({ u, t: eta, x: -3 * run, z: clamp(z, 1.2, p.wide - 1.2), late: true }); continue; }
    const t = clamp(eta, first + AFTER * out.length, last), least = s + v * t - BRAKES * t * t / 2; if (least > reach || s + v * t < -(meet ? MEETS : SHORT)) continue;
    out.push({ u, t, x: clamp(s + v * t, least, reach) * run, z: clamp(z, 1.2, p.wide - 1.2) });
  }
  return out;
}

/** Gives each of them the `each` pieces nearest to its place. parts: what can be thrown. A piece lets go as late as its height allows, so that it drops and does not fly. */
export function aim(list, parts, each) {
  const free = new Set(parts); for (const d of list) if (!d.late) for (let n = 0; n < each && free.size; n++) {
    let best = null, least = Infinity; for (const q of free) { const far = Math.hypot(q.p.x - d.x, q.p.z - d.z) + Math.abs(q.p.y - 5) * .4; if (far < least) { least = far; best = q; } }
    free.delete(best); best.aim = { x: d.x + (n ? (n - 1.5) * 1.6 : 0), z: d.z, t: d.t + n * .05 }; best.wait = Math.max(0, best.aim.t - Math.max(.42, Math.sqrt(2 * Math.max(0, best.p.y - ROOF) / G))); (d.by ??= []).push(best);
  }
}
