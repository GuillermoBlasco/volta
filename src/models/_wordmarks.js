// The wordmarks and signs of Cooltra, Lime and Bolt, drawn as strokes so that they stay sharp at any size and need no typeface. Used with the permission of the three companies.
// Letters stand on y = 0, one unit is the height of a small x, y goes up. Each glyph: [how far it moves on, draw(c, w)], w the thickness of a stroke.
const TAU = Math.PI * 2, line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const ring = (c, x, w, a = 0, b = TAU) => { c.beginPath(); c.arc(x, .5, .5 - w / 2, a, b); c.stroke(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const GLYPH = {
  c: [() => .9, (c, w) => ring(c, .5, w, .8, TAU - .8)],
  o: [() => 1, (c, w) => ring(c, .5, w)],
  l: [w => w, (c, w) => line(c, w / 2, 0, w / 2, 1.42)],
  t: [() => .62, (c, w) => { c.beginPath(); c.moveTo(.1 + w / 2, 1.3); c.lineTo(.1 + w / 2, .32); c.quadraticCurveTo(.1 + w / 2, w / 2, .4, w / 2); c.lineTo(.6, w / 2); c.stroke(); line(c, 0, 1 - w / 2, .6, 1 - w / 2); }],
  r: [() => .56, (c, w) => { line(c, w / 2, 0, w / 2, 1); c.beginPath(); c.moveTo(w / 2, .5); c.quadraticCurveTo(w / 2, 1 - w / 2, .56, 1 - w / 2); c.stroke(); }],
  a: [() => 1, (c, w) => { ring(c, .5, w); line(c, 1 - w / 2, 0, 1 - w / 2, 1); }],
  i: [w => w, (c, w) => { line(c, w / 2, 0, w / 2, 1); dot(c, w / 2, 1.3, w * .62); }],
  m: [() => 1.5, (c, w) => { const r = (1.5 - w) / 4; line(c, w / 2, 0, w / 2, 1); for (const x of [w / 2 + r, w / 2 + r * 3]) { c.beginPath(); c.arc(x, 1 - w / 2 - r, r, Math.PI, 0, true); c.lineTo(x + r, 0); c.stroke(); } }],
  e: [() => 1, (c, w) => { c.beginPath(); c.arc(.5, .5, .5 - w / 2, 0, TAU - .75); c.stroke(); line(c, w / 2, .5, 1 - w / 2, .5); }],
  L: [() => .72, (c, w) => { c.beginPath(); c.moveTo(w / 2, 1.4); c.lineTo(w / 2, .5); c.quadraticCurveTo(w / 2, w / 2, .5, w / 2); c.lineTo(.72, w / 2); c.stroke(); }],
  B: [() => 1.04, (c, w) => { const bowl = (x, y0, y1, d) => { const r = (y1 - y0) / 2 - d; c.moveTo(d ? w : 0, y0 + d); c.lineTo(x, y0 + d); c.arc(x, (y0 + y1) / 2, r, -Math.PI / 2, Math.PI / 2); c.lineTo(d ? w : 0, y1 - d); c.closePath(); }; c.beginPath(); bowl(.60, 0, .84, 0); c.fill(); c.beginPath(); bowl(.56, .70, 1.4, 0); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); bowl(.56, 0, .84, .275); c.fill(); c.beginPath(); bowl(.52, .70, 1.4, .235); c.fill(); c.globalCompositeOperation = 'source-over'; }],
};
/** Each word: thickness of its strokes, gap between letters, letters, and what else belongs to it. */
const WORDS = {
  cooltra: { w: .235, gap: .12, letters: 'cooltra' },
  lime: { w: .2, gap: .15, letters: 'Lime' },
  bolt: { w: .36, gap: .09, letters: 'Bolt', under: { at: 1, y: -.36, r: .19 } },
};
export const widthOf = word => { const W = WORDS[word]; return [...W.letters].reduce((a, l) => a + GLYPH[l][0](W.w) + W.gap, -W.gap); };
/** Writes a word with its left end at x and its foot at y; h is the height of a small x in pixels. */
export function write(c, word, x, y, h, colour) {
  const W = WORDS[word]; c.save(); c.translate(x, y); c.scale(h, -h); c.strokeStyle = c.fillStyle = colour; c.lineWidth = W.w; c.lineCap = 'butt'; c.lineJoin = 'miter';
  [...W.letters].forEach((l, i) => { const [wide, draw] = GLYPH[l]; draw(c, W.w); if (W.under?.at === i) dot(c, .5, W.under.y, W.under.r); c.translate(wide(W.w) + W.gap, 0); }); c.restore();
}
/** Cooltra's sign: a loop, an arc round it and a green drop; r is half its height. */
export function loop(c, x, y, r, colour = '#fff', drop = '#22c55a') {
  c.save(); c.translate(x, y); c.scale(r, r); c.lineWidth = .32; c.lineCap = 'round'; c.strokeStyle = colour; c.save(); c.rotate(-.12); c.beginPath(); c.moveTo(.02, .52); c.bezierCurveTo(-.45, .62, -1.02, .34, -1, -.06); c.bezierCurveTo(-.98, -.42, -.42, -.56, -.05, -.42); c.bezierCurveTo(.32, -.26, .3, .34, .02, .52); c.stroke(); c.restore();
  c.beginPath(); c.arc(-.32, .02, .98, -.72, .8); c.stroke(); c.fillStyle = drop; c.beginPath(); c.moveTo(.88, -.3); c.quadraticCurveTo(1.32, 0, .86, .36); c.quadraticCurveTo(.98, .02, .88, -.3); c.fill(); c.restore();
}
/** Lime's slice of fruit. */
export function slice(c, x, y, r, colour = '#fff') {
  c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = c.fillStyle = colour; c.lineWidth = .11; c.beginPath(); c.arc(0, 0, .94, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8 + .2); c.beginPath(); c.moveTo(.17, 0); c.lineTo(.68, -.21); c.quadraticCurveTo(.8, 0, .68, .21); c.closePath(); c.lineWidth = .07; c.lineJoin = 'round'; c.stroke(); c.restore(); } c.restore();
}
/** A code that leads nowhere: finder marks and noise. */
export function code(c, k, x, y, s, ink = '#121314', paper = '#f0eee8') {
  const n = 25, u = s / (n + 4); c.fillStyle = paper; c.fillRect(x, y, s, s); c.fillStyle = ink;
  const eye = (i, j) => { for (const [a, b] of [[i, j], [i - 18, j], [i, j - 18]]) if (a >= 0 && a < 8 && b >= 0 && b < 8) return a > 6 || b > 6 ? 0 : [0, 1, 3].includes(Math.max(Math.abs(a - 3), Math.abs(b - 3))) ? 1 : 0; return null; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (eye(i, j) ?? (k.hash(i * 31 + 5, j * 17 + 911) < .48)) c.fillRect(x + (i + 2) * u, y + (j + 2) * u, u + .4, u + .4);
}
