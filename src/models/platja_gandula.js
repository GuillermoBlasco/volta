// A lounger for hire: an aluminium frame, a sheet of plastic weave (tinted for each beach bar), its back half raised.
export const meta = { id: 'platja_gandula', name: 'Beach lounger', kind: 'street', about: 'Hired by the day with half a parasol.' };
/** Radians by which the back is raised, the hinge [y, z] and the height of the seat, for whoever lies on it: src/beach/people.js. */
export const LOUNGER = { back: .62, hinge: [.33, .22], long: [-.98, .22, .95] };
export function build(k, detail) {
  const far = detail > 0, { rod, both, skin } = k, P = { metal: [], canvas: [], cloth: [] }, { back, hinge: [Y, Z] } = LOUNGER, c = Math.cos(back), s = Math.sin(back), B = t => [Y + t * s, Z + t * c], n = far ? 5 : 9, al = 0xc3c7c6;
  for (const x of [-.31, .31]) { const [y1, z1] = B(.74); P.metal.push(rod([x, Y, -.98], [x, Y, Z], .014, al, .014, n), rod([x, Y, Z], [x, y1, z1], .014, al, .014, n), rod([x, Y, -.72], [x * 1.05, 0, -.84], .014, al, .014, n), rod([x, Y, .1], [x * 1.05, 0, .3], .014, al, .014, n), rod([x, Y, Z + .02], [x * 1.05, 0, Z - .24], .014, al, .014, n), rod([x * .9, B(.45)[0], B(.45)[1]], [x * .9, .16, .62], .01, al, .01, n)); }
  for (const [y, z] of [[Y, -.98], B(.74), [0.012, -.84], [.012, .3], [.16, .62]]) P.metal.push(rod([-.32, y, z], [.32, y, z], .014, al, .014, n));
  const N = far ? 3 : 8, seat = [], rest = []; for (let i = 0; i <= N; i++) { const t = i / N, row = [], up = []; for (let j = 0; j <= 6; j++) { const x = -.3 + j * .1, dip = -.022 * (1 - (x / .3) ** 2); row.push([x, Y + dip * Math.sin(Math.PI * Math.min(1, .2 + t)), -.97 + t * (Z + .96)]); const [y, z] = B(.01 + t * .72); up.push([x, y + dip * c, z - dip * s]); } seat.push(row); rest.push(up); } P.canvas.push(...both(skin(seat, 0xffffff)), ...both(skin(rest, 0xffffff))); if (!far) for (const x of [-.18, 0, .18]) for (const L of [seat, rest]) P.cloth.push(...both(skin(L.map(r => [-.03, .03].map(d => { const q = r[Math.round((x + .3) / .1)]; return [x + d, q[1] + .003, q[2]]; })), 0xf2efe6)));
  return { parts: P };
}
