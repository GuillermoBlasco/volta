// The other clothes, in the body's centimetres (src/hero/rig.js) and on the forms of wear.mjs: jumper and T-shirt with bare arms, chinos, shorts with bare legs, high-tops and boots. Like the jacket they are solids with their hems hollowed out.
import { clamp, lerp, sstep, gau, smin, smax, cut, ell, cap, rbox, near, curve, spline, noise } from './sdf.mjs'; import { LEFT as J } from '../../src/hero/rig.js'; import { skin } from './limbs.mjs';
import { T, tube, armT, legT, trunk, form, ab, slv, trs, lgs, Rarm, Rleg, crease, C, scatter, mid, spring, sole2, cutOf, BROAD } from './wear.mjs';
const who = BROAD ? { male: 1, age: 33, muscle: .6, weight: .5 } : { male: 0, age: 27, muscle: .55, weight: .45 }, once = f => { let v; return () => v ??= f(); };
const armR = once(() => skin(who, 'arm', tube, 29, 25)), legR = once(() => skin(who, 'leg', tube, 43.02, 43.0));
/** Below the ankle the limb goes on as it was, for there the foot begins, which is a shoe. */
const shin = (s, f) => legR()(Math.min(s, 77.5), f);
/** Skin of the arm down to the wrist, where the hand takes over, and of the leg down into the shoe. */
export const arm = (x, y, z) => { armT(x, y, z); const { s, f, r } = T; return smax((r - armR()(Math.min(s, 51.5), f)) * .85, Math.max(s - 56, 6 - s), .6); };
export const leg = (x, y, z) => { legT(x, y, z); const { s, f, r } = T; return smax((r - shin(s, f)) * .85, Math.max(24 - s, 6.5 - y), .6); };
/** Where the crew neck closes round the neck: the ring of wear.mjs' jumper, which every neck is fitted into. */
const NZ = y => -2.35 + (y - 148) * .24;
const crew = (d, x, y, z, thick, high) => { const cz = NZ(y); d = smin(d, Math.max(Math.hypot(x, z - cz) - cutOf(5.95, 6.5), y - 147.5, 138 - y), 1.6); d = cut(d, Math.max(Math.hypot(x, z - cz) - cutOf(4.3, 4.85), 144 - y), .3); const rr = Math.hypot(x, z - cz) - cutOf(5.05, 5.6), yy = y - 148.1 + (z - cz) * .05; return smin(d, Math.hypot(Math.max(Math.abs(rr) - thick, 0), Math.max(Math.abs(yy) - high, 0)) - .3, .3); };
export const round = (X, y, z) => Math.atan2(X, z + 2.35) * 6;

// ---------- jumper: heavy knit, ribbed at neck, wrists and hem
export const JHEM = 90.2, JRIB = 95.6;
export function jumper(X, y, z) {
  const x = ab(X); let d = trunk(X, y, z); if (d > 9) { const q = sleeveJ(x, y, z); return smin(d, q, 3.4) * .8; }
  const g = Math.atan2(x, z) * 16.7; if (d < 4) { d += trs(y + 3, g) * sstep(144, 134, y) * (z > 0 && y > 104 ? .6 : 1); d += .5 * sstep(JRIB + .4, JRIB - 1.6, y) - .5 * gau(y - JRIB - 2.2, 1.9); }
  d = smin(d, sleeveJ(x, y, z), 3.6); d = crew(d, x, y, z, .28, 1.0);
  { const h = 1 - sstep(JHEM + 6, JHEM + 8, y); if (h > 0) d = cut(d, form(x, Math.max(y, 91), z) + 1.15, .3); d = smax(d, JHEM - y, .5); } return d * .9;
}
const sleeveJ = (x, y, z) => { armT(x, y, z); const { s, r, f } = T, rib = sstep(47.2, 48.6, s), R = lerp(Rarm(s) - .35 + .5 * gau(s - 44.5, 3.2), 4.05, rib); let d = r - R * (1 + .05 * Math.cos(2 * f)) + 1.15 * slv(s, 6 * f) * sstep(1, 6, s) * (1 - rib); d = smax(d * .9, Math.max(s - 54.4, -5 - s), .45); return s > 46 ? cut(d, Math.max(r - 3.45, 48 - s), .2) : d; };
/** Distance to the nearest seam, for paint and relief. */
export const seamK = (X, y, z) => { const x = Math.abs(X); armT(x, y, z); const { s, f, r } = T, on = s > 1.4 && x > 14; return Math.min(on ? Math.min(Math.abs(s - 48.4), Math.abs(Math.abs(f) - .1) * r) : Math.min(Math.abs(y - JRIB), Math.abs(Math.abs(Math.atan2(X, z) * 16.7) - 25.5) + (y > 128 ? 9 : 0)), x > 10 && y > 126 ? Math.abs(s - 1.8) : 9, y > 145 ? Math.abs(y - 147.0) : 9); };

// ---------- T-shirt
export const THEM = 88.6, TSLEEVE = 19.5;
const fold = crease([...scatter(9, 61, h => C(8 + h(1) * 9, (h(2) - .5) * 36, .9 + (h(3) - .5) * .9, 4 + h(4) * 4, .7 + h(5) * .4, .18 + h(6) * .22, (h(7) - .5) * .05))], 37.7);
export function tee(X, y, z) {
  const x = ab(X); let d = trunk(X, y, z); if (d > 9) return smin(d, sleeveT(x, y, z), 3) * .8;
  const g = Math.atan2(x, z) * 16.7; if (d < 4) d += (z > 0 ? .34 : .5) * trs(y + 5, g + 7) * sstep(142, 130, y) - .22 * gau(y - 95, 6) * Math.cos(g * .42) - .16 * gau(y - 110, 9) * Math.cos(g * .23 + 1);
  d = smin(d, sleeveT(x, y, z), 3); d = crew(d, x, y, z, .1, .85);
  { const h = 1 - sstep(THEM + 5, THEM + 7, y); if (h > 0) d = cut(d, form(x, Math.max(y, 90), z) + .55, .25); d = smax(d, THEM - y + .25 * Math.sin(g * .33), .35); } return d * .88;
}
const sleeveT = (x, y, z) => { armT(x, y, z); const { s, r, f } = T, own = lerp(Rarm(s) - 1.6, armR()(s, f), sstep(6, 12, s)), R = smax(own + .5 + .75 * sstep(4, TSLEEVE, s), Rarm(s) - 1.15 + .55 * sstep(5, 14, s), 1.2); let d = r - R + fold(s, 6 * f) * sstep(1, 5, s); d = smax(d * .9, Math.max(s - TSLEEVE, -5 - s), .28); return s > 12 ? cut(d, Math.max(r - R + .42, 13 - s), .2) : d; };
export const seamT = (X, y, z) => { const x = Math.abs(X); armT(x, y, z); const s = T.s, on = s > 1.4 && x > 14; return Math.min(on ? Math.abs(s - TSLEEVE + 1.9) : Math.abs(y - THEM - 2.1), x > 10 && y > 126 ? Math.abs(s - 1.6) : 9, y > 145 ? Math.abs(y - 147.1) : 9); };

// ---------- chinos: straight, no turn-up, a pressed line down the front
export const CHEM = 9.6;
const chn = crease([...scatter(8, 71, (h, i) => C(-1 + i * 2.2 + h(1), -7 + h(2) * 9, Math.PI / 2 - .35 - h(3) * .3, 6 + h(4) * 4, .5, .12 + h(6) * .1, .02)), ...scatter(9, 72, h => C(37 + h(1) * 13, (h(2) > .5 ? 1 : -1) * (13 + h(3) * 8), Math.PI / 2 + (h(4) - .5) * .9, 5 + h(5) * 5, .5 + h(6) * .3, .16 + h(7) * .2, (h(8) - .5) * .05)), ...scatter(9, 74, h => C(68 + h(1) * 17, (h(2) - .5) * 40, Math.PI / 2 + (h(4) - .5) * .7, 5 + h(5) * 6, .6 + h(6) * .3, .18 + h(7) * .24, (h(8) - .5) * .05))], 41);
const RC = spline([[-10, 10.4], [0, 10.0], [12, 9.4], [26, 8.2], [40, 7.3], [56, 7.05], [70, 6.7], [80, 6.45], [92, 6.4]]);
/** Seat and waist, the same under every top. */
const seat = (x, y, z) => { const a = lerp(cutOf(15, 15), cutOf(18, 17.2), sstep(70, 90, y)), b = lerp(9, 11.5, sstep(70, 90, y)), q = Math.hypot(x / a, (z + 1.2) / b), l = Math.hypot(x, z + 1.2); let h = l < .5 ? -10 : (1 - 1 / q) * l; h = smax(h * .93, 86 - y, 5); h = smin(h, ell(x, y, z, 7.9, 92.5, -5.6, 8.3, 8.8, 7.1), 4); return smax(h, y - 106, .6); };
const under = (d, x, y, z) => y > 84 ? smax(d, form(x, Math.max(y, 91), z) + 1.25 - .55 * Math.max(0, 91.5 - y), 1.2) : d;
const apart = (d, x, y) => smax(d, -x + (y < 84 ? .55 : -1), .5 + 1.5 * sstep(80, 88, y));
export function chinos(X, y, z) {
  const x = ab(X); legT(x, y, z); const { s, r, f } = T; let d = (r - RC(s) * (1 + .04 * Math.cos(2 * f))) * .95; d = smax(d, y - 100, 5); d += chn(s, f * 6.5) - .14 * gau(f, .035) * sstep(8, 30, s); if (y > 74) d = smin(d, seat(x, y, z), 4.4);
  d = apart(d, x, y); if (y < 24) d = cut(d, Math.max(r - (RC(s) - .45), y - 21), .25); d = smax(d, CHEM - y - .5 * sstep(1, 3.1, Math.abs(f)), .3); return under(d, x, y, z) * .9;
}
export const slash = (X, y, z) => { if (y < 78 || y > 96 || z < -2) return 9; const x = Math.abs(X), u = (x - 14.6) * .93 + (y - 88) * .3; return Math.abs(y - 88) < 8 ? Math.abs(u) : 9; };
export const seamC = (X, y, z) => { legT(Math.abs(X), y, z); const { r, f } = T; return Math.min(Math.abs(f - 1.62) * r, Math.abs(f + 1.62) * r, slash(X, y, z), y < CHEM + 6 ? Math.abs(y - CHEM - 3.6) : 9); };

// ---------- shorts to just above the knee
export const SHEM = 61.5;
const sho = crease([...scatter(8, 81, (h, i) => C(-1 + i * 2.4 + h(1), -7 + h(2) * 9, Math.PI / 2 - .35 - h(3) * .3, 6 + h(4) * 4, .5, .16 + h(6) * .12, .02)), ...scatter(9, 82, h => C(12 + h(1) * 20, (h(2) - .5) * 40, (h(3) - .5) * .8, 7 + h(4) * 6, .8 + h(5) * .5, .12 + h(6) * .18, 0))], 41);
export function shorts(X, y, z) {
  const x = ab(X); legT(x, y, z); const { s, r, f } = T, own = legR()(s, f), R = smax(Rleg(Math.min(s, 30)) + .5 + .5 * sstep(10, 36, s), own + .8 + .5 * sstep(20, 34, s), 3); let d = (r - R) * .9; d = smax(d, y - 100, 5); d += sho(s, f * 6.5); if (y > 74) d = smin(d, seat(x, y, z), 4.4);
  d = apart(d, x, y); if (y < SHEM + 9) d = cut(d, Math.max(r - R + .4, y - SHEM - 7), .25); d = smax(d, SHEM - y - .8 * Math.cos(f), .3); return under(d, x, y, z) * .88;
}
export const seamS = (X, y, z) => { legT(Math.abs(X), y, z); const { r, f } = T; return Math.min(Math.abs(f - 1.62) * r, Math.abs(f + 1.62) * r, slash(X, y, z), y < SHEM + 7 ? Math.abs(y + .8 * Math.cos(f) - SHEM - 2.6) : 9); };

// ---------- socks and shoes (left foot; the right one is its mirror)
/** top: how high; thick: how far it stands from the skin. */
export const sockOf = (top, thick) => (x, y, z) => { legT(x, y, z); const { s, f, r } = T, a = f; return smax((r - shin(s, f) - thick - .05 * Math.cos(a * 40)) * .8, Math.max(y - top, 5 - y), .35); };
export const SOCKHIGH = 21.5, SOCKWOOL = 23.4, sockHigh = sockOf(SOCKHIGH, .22), sockWool = sockOf(SOCKWOOL, .34);
const foot = (x, yy, z, m, big) => { let u = ell(x, yy, z, m, 2.2, -2.6, 3.75 + big, 7.6, 5.0 + big); u = smin(u, cap(x, yy, z, m, 7.0, 1.0, m, 4.0, 11, 3.15 + big, 2.7 + big), 2.2); u = smin(u, ell(x, yy, z, m, 3.2, 3.2, 3.95 + big, 4.4 + big, 5.5), 1.5); u = smin(u, ell(x, yy, z, m, 2.4, 11.2, 4.75, 3.6 + big, 7.0), 2.0); return smin(u, ell(x, yy, z, m - .1, 2.4, 14.6, 4.2, 3.05 + big, 5.5), 1.2); };
/** The part round the ankle, so far from the skin. */
const shaft = (x, y, z, top, off) => { legT(x, y, z); return smax((T.r - shin(T.s, T.f) - off) * .85, Math.max(y - top, 6 - y), .4); };
/** Laces on the slope of the instep: i-th of n pairs, in the frame u across, v out of the slope, t along it. */
const laces = (up, u, v, t, n, from, step) => { for (let i = 0; i < n; i++) { const lt = from + i * step, h = i & 1 ? 1 : -1; if (Math.abs(t - lt) < 1.6) up = smin(up, Math.min(cap(u, v, t, -2.1, -.3, lt - h * .4, 0, .36, lt, .2), cap(u, v, t, 0, .36, lt, 2.1, -.3, lt + h * .4, .2)), .08); } return up; };
/** Is this point of the high-top a lace? */
export const laced = (x, y, z) => { const m = mid(z), [t, v] = slope(y - spring(z), z); return laces(9, x - m, v, t, 7, -7.6, 1.75) < .05; };
export const HTOP = 15.6;
export function hightop(x, y, z) {
  const m = mid(z), u = x - m, yy = y - spring(z), th = 2.55; let so = smax(sole2(x, z) - .12, Math.max(yy - th, -yy), .4); so += .06 * gau(yy - .75, .1) + .05 * gau(yy - th + .55, .09);
  let up = smin(foot(x, yy, z, m, 0), shaft(x, y, z, HTOP, .95), 2.4); up = smax(up, Math.max(sole2(x, z) + .1 + .05 * Math.max(0, yy - 3) - 3 * sstep(2.5, 10, yy), .6 - yy), 1.4); 
  { legT(x, y, z); up = cut(up, Math.max(T.r - shin(T.s, T.f) - .5, 7 - y), .35); } // the ankle goes in here
  const [tt, v] = slope(yy, z); up += .3 * sstep(1.6, 1.25, Math.abs(u) + .04 * tt) * sstep(-9, -8, tt) * sstep(5.4, 4.6, tt) * sstep(-1.8, -.8, v); up = smin(up, Math.max(rbox(u, v + .15 - .01 * tt * tt + .05 * u * u, tt + 1.6, 1.9, .28, 7.2, .26), y - HTOP - .9), .15); up = laces(up, u, v, tt, 7, -7.6, 1.75);
  up -= .16 * sstep(13.2, 13.7, z - .05 * u * u) * sstep(6, 5, yy); return smin(so, up, .12) * .78; // the rubber cap
}
/** Along and out of the slope of the laces, which grows steeper towards the ankle. */
function slope(yy, z) { const k = .62, ty = yy - 9.1, tz = z - 4.3; return [tz * Math.cos(k) - ty * Math.sin(k), ty * Math.cos(k) + tz * Math.sin(k) - .05 * Math.max(0, ty) ** 2]; }
export const BTOP = 18.4;
export function boot(x, y, z) {
  const m = mid(z), u = x - m, yy = y - spring(z) * .8, heel = sstep(1.2, .4, z), th = lerp(2.5, 3.5, heel); let so = smax(sole2(x, z) - .42, Math.max(yy - th, -yy + (heel > .5 ? 0 : 1.15 * sstep(6, 2.5, z) * sstep(.6, 1.6, z))), .3); so += .1 * gau(yy - th + .4, .1);
  let up = smin(foot(x, yy, z, m, .3), shaft(x, y, z, BTOP, 1.15), 2.8); up = smax(up, Math.max(sole2(x, z) - .1 + .04 * Math.max(0, yy - 3) - 4 * sstep(4.5, 9.5, yy), 1 - yy), 1.1); up += .12 * gau(yy - 8.6 - .3 * z, .5) * sstep(-3, 2, z) + .1 * gau(yy - 10.2 - .3 * z, .45) * sstep(-3, 2, z); // creases over the instep
  up = smax(up, y - BTOP + .7 * gau(z + 1.2, 1.8), .35); { legT(x, y, z); up = cut(up, Math.max(T.r - shin(T.s, T.f) - .6, 8 - y), .35); }
  up += .13 * sstep(.15, -.15, gusset(x, y, z)); up = smin(up, rbox(x - 10.1, y - BTOP - .2, z + 6.6, .85, 1.3, .2, .15), .1); return smin(so, up, .1) * .8;
}
/** The elastic at the sides of the ankle: distance from its edge, minus inside. */
export const gusset = (x, y, z) => y < 9 ? 9 : Math.max(Math.abs(z + 1.2) - 1.1 - .16 * (y - 9), 9.8 - y);
const part = globalThis.process?.env.PART, all = { arm, leg, jumper, tee, chinos, shorts, hightop, boot }; export const clay = all[part] || tee;
export const views = /hightop|boot/.test(part) ? [[60, 15, 16, 10, 7, 6], [-60, 15, 16, 10, 7, 6], [0, 10, 16, 10, 7, 6], [20, 70, 16, 10, 7, 6]] : [[0, 0, 80, 0, 80, 0], [40, 5, 80, 0, 80, 0], [90, 0, 80, 0, 80, 0], [180, 5, 80, 0, 80, 0]];
