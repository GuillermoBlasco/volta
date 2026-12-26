import { clamp, curve, smooth, lerp } from './space.mjs';

/** Where hair grows, told on the average head in cm: eyes at y 3.55, brows 6.2, hairline 11.3, top 14.5, mouth -3.4, chin -7.6; z to the front; angle 0 in front, 90 at the ear, 180 behind. */
export const angle = c => Math.atan2(Math.abs(c[0]), c[2]) * 180 / Math.PI;
export const ear = c => Math.abs(c[0]) > 7.15 + .12 * Math.max(0, c[1] - 1) && c[1] > -2.6 && c[1] < 4.75 && c[2] > -3.6 && c[2] < 1.75;

/** Share of full growth of head hair, 0..1. o: front (cm the hairline is moved up), recede (temples, 0..1), burn (y where sideburns end), nape (y), thin (bald on top, 0..1), soft (width of the edge) */
export function scalp(o = {}) {
  const f = o.front || 0, r = o.recede || 0, burn = o.burn ?? 2, nape = o.nape ?? -3.6;
  const line = curve([0, 11.25 + f], [14, 11.35 + f + r * .5], [27, 11.0 + f + r * 2.2], [38, 9.4 + r * 2.6], [50, 7.6 + r * 1.2], [58, 6.6 + r * .4], [66, burn + .9], [72, burn], [79, burn + .2], [84, 5.1], [108, 5.2], [118, 2.4], [128, -1.2], [145, nape + .6], [180, nape]);
  const bald = c => { if (!o.thin) return 1; const top = smooth(8.6, 10.6, c[1] - .0 * c[2]) * smooth(-9.5, -6.5, c[2]); return 1 - clamp(o.thin * 1.15) * top; };
  return c => { if (ear(c)) return 0; const a = angle(c), soft = o.soft ?? .8, wave = .22 * Math.sin(a * .55 + 1.3) + .13 * Math.sin(a * 1.31); return smooth(-soft * .35, soft * .65, c[1] - line(a) + wave) * bald(c); };
}

/** Share of full growth of the beard. o: cheek (cm higher), neck (cm lower), parts: words out of sides, chin, moustache, soul */
export function beard(o = {}) {
  const up = o.cheek || 0, down = o.neck || 0, parts = o.parts || ['sides', 'chin', 'moustache', 'soul'], has = w => parts.includes(w);
  const top = curve([0, -1.5], [6, -1.35], [11, -1.45], [16, -1.95], [21, -2.45], [28, -2.75 + up * .6], [37, -2.1 + up], [48, -.5 + up], [58, 1.3 + up * .7], [66, 3.2], [80, 3.4]), low = curve([0, -9.3 - down], [28, -9.0 - down], [48, -8.0 - down], [66, -6.4 - down * .7], [82, -4.6 - down * .4], [92, -3.6]);
  return c => {
    const x = Math.abs(c[0]), y = c[1], a = angle(c); if (ear(c) || c[2] < .9 || a > 90 || y > -2.5 && c[2] < 2.3) return 0;
    let k = smooth(-.15, .75 + a * .008, top(a) - y) * smooth(-.2, 1.1, y - low(a)) * smooth(92, 80, a - Math.max(0, -3 - y) * 3) * smooth(1.0, 2.0, c[2]);
    const lip = Math.hypot(x / 2.95, (y + 3.42) / (y > -3.42 ? 1.12 : 1.22)); k *= smooth(.98, 1.16, lip);
    const under = smooth(-4.3, -4.7, y) * smooth(-6.0, -5.2, y), gap = under * smooth(.55, 1.0, x) * smooth(2.7, 2.0, x); k *= 1 - .72 * gap;
    k *= 1 - .55 * smooth(.45, .1, x) * smooth(-2.5, -1.9, y);
    const lipHair = y > -3.3 && x < 3.4, soul = x < .75 && y < -4.3 && y > -6.0, chin = !lipHair && x < 3.6 + .25 * Math.max(0, -5 - y) && y < -3.3; if (lipHair ? !has('moustache') : soul ? !(has('soul') || has('chin')) : chin ? !has('chin') : !has('sides')) return 0; return clamp(k);
  };
}

/** Place on the brow: along 0 (nose) .. 1 (temple), across -1 (below) .. 1 (above), or null. The line runs over the landmarks of the average head. */
export function brow(c, o = {}) {
  const x = Math.abs(c[0]), a = (x - 1.35) / (6.0 + (o.long || 0) - 1.35), arch = o.arch || 0; if (a < -.06 || a > 1.06 || c[2] < 6.5) return null;
  const mid = curve([0, 5.85], [.3, 6.25], [.62, 6.5 + arch], [.82, 6.2 + arch * .6], [1, 5.45])(a) + (o.up || 0), half = (o.thick ?? 1) * curve([0, .42], [.2, .5], [.6, .4], [.85, .24], [1, .1])(a), across = (c[1] - mid) / half;
  return Math.abs(across) > 1.25 ? null : { along: a, across, k: smooth(1.25, .3, Math.abs(across)) * smooth(-.06, .26, a) * smooth(1.06, .8, a) };
}
export const blend = lerp;
