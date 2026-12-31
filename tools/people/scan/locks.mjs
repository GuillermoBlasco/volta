const patch = { left: .009, top: .69, width: .124, height: .296 };
const clamp = t => Math.max(0, Math.min(1, t));

/** Paint a tapered lock into the unused eyelash corner of the hair sheet. The game supplies its own eyelashes. */
export function strands(picture, colour) {
  const sheet = picture ?? { w: 512, h: 512, n: 4, data: Buffer.alloc(512 * 512 * 4) };
  const { data, w, h } = sheet, left = Math.round(w * patch.left), top = Math.round(h * patch.top);
  const cols = Math.round(w * patch.width), rows = Math.round(h * patch.height);
  let seed = 193;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  for (let y = 0; y < rows; y++) data.fill(0, ((top + y) * w + left) * 4, ((top + y) * w + left + cols) * 4);
  for (let j = 0; j < 76; j++) {
    const root = (random() + random() - 1) * .37, tip = root * .65 + (random() - .5) * .32;
    const wave = random() * 6.28, length = .48 + .5 * random(), tone = .5 + .93 * random();
    for (let y = 1; y < rows * length; y++) {
      const t = y / rows, a = clamp((length - t) * 4) * clamp(t * 5);
      const x = cols * (.5 + root * (1 - t) + tip * t + .082 * Math.sin(t * 8 + wave) + .022 * Math.sin(t * 19 + wave));
      const light = tone * (.88 + .21 * Math.sin(9 * t + wave * .32));
      for (let c = Math.floor(x) - 1; c <= Math.floor(x) + 1; c++) {
        const alpha = clamp(cols / 210 + .25 - Math.abs(c - x)) * a * .72;
        if (alpha <= 0 || c <= 0 || c >= cols - 1) continue;
        const i = ((top + y) * w + left + c) * 4;
        for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, colour[k] * light);
        data[i + 3] += (255 - data[i + 3]) * alpha;
      }
    }
  }
  return sheet;
}

/** Light hairs have less colour than dark ones: how much more green and blue comes with the light. */
const FADED = [0, .16, .45];
/** Eight kinds of locks side by side, roots at the top: thin hairs that gather into points. tones: a colour for each; the last one is loose single hairs. */
export function lockSheet(tones, size = 2048) {
  const sheet = { w: size, h: size, n: 4, data: Buffer.alloc(size * size * 4) }, { data } = sheet, wide = size / tones.length, mean = [0, 1, 2].map(k => tones.reduce((sum, tone) => sum + tone[k] / tones.length, 0)); // at the parting, where many locks cross, they look alike
  let seed = 5;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296, bell = () => (random() + random() + random()) / 1.5 - 1;
  tones.forEach((tone, column) => {
    const loose = column === tones.length - 1, count = loose ? 9 : 6, points = Array.from({ length: count }, (_, i) => ({ root: .14 + .72 * (i + .5) / count, tip: .5 + .40 * bell(), length: .92 + .08 * random(), light: .50 + .95 * random(), wave: random() * 6.28 }));
    for (let j = 0; j < (loose ? 16 : 260); j++) {
      const q = points[Math.floor(random() * points.length)], off = bell(), own = .55 + .90 * random(), length = q.length * (1 - .14 * random() ** 2), phase = random() * 6.28, from = .10 * random() ** 2;
      for (let y = Math.floor(size * from); y < size * length; y++) {
        const t = y / size, near = clamp(t / length), gather = 1 - .7 * near ** 2.6;
        const x = wide * (q.root * (1 - near) + q.tip * near + off * .17 * gather + .045 * Math.sin(7 * t + q.wave) + .012 * Math.sin(17 * t + phase));
        const thick = (loose ? .8 : 1.05) * size / 2048 * (1 - .55 * near), much = clamp((length - t) * 20) * clamp((t - from) * 20), apart = clamp(t * 2.2), shine = own * (1 + (q.light - 1) * apart) * (.44 + .84 * near ** .8 + .09 * Math.sin(9 * t + q.wave));
        for (let c = Math.floor(x - thick); c <= Math.ceil(x + thick); c++) {
          const alpha = clamp(thick + .5 - Math.abs(c - x)) * much;
          if (alpha <= 0 || c < 3 || c >= wide - 3) continue;
          const i = (y * size + Math.round(column * wide) + c) * 4;
          for (let k = 0; k < 3; k++) data[i + k] += (Math.min(255, (mean[k] + (tone[k] - mean[k]) * apart) * shine * (1 + (Math.min(shine, 1.6) - 1) * FADED[k])) - data[i + k]) * (data[i + 3] ? alpha : 1);
          data[i + 3] += (255 - data[i + 3]) * alpha;
        }
      }
    }
  });
  return sheet;
}

const CORE = [0, 40, 85];
/** How far the head reaches from its CORE in the direction d, in millimetres from the eyes. */
function skull(person) {
  const eye = person.bones.find(b => b.name.endsWith(' LEye')).m, head = person.slots.indexOf('head'), T = [];
  for (let t = 0; t < person.mat.length; t++) {
    if (person.mat[t] !== head) continue;
    const [a, b, c] = [0, 1, 2].map(k => { const i = person.loop[t * 3 + k] * 3; return [person.P[i] * 1000 - CORE[0], (person.P[i + 1] - eye[11]) * 1000 - CORE[1], (person.P[i + 2] - eye[7]) * 1000 - CORE[2]]; });
    if (Math.max(a[1], b[1], c[1]) > -150) T.push([a, minus(b, a), minus(c, a)]);
  }
  return d => {
    let far = 0;
    for (const [a, e, f] of T) {
      const h = cross(d, f), k = dot(e, h);
      if (Math.abs(k) < 1e-9) continue;
      const u = -dot(a, h) / k, q = cross(minus([0, 0, 0], a), e), v = dot(d, q) / k;
      if (u >= 0 && v >= 0 && u + v <= 1) far = Math.max(far, dot(f, q) / k);
    }
    return far;
  };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => a.map((x, k) => x - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
/** A smooth curve through all points, t from 0 to 1 */
function through(points, t) {
  const n = points.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => points[Math.max(0, Math.min(n, i + k))]);
  return b.map((x, k) => x + .5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * x + 4 * c[k] - d[k] + f * (3 * (x - c[k]) + d[k] - a[k]))));
}

/** Each lock follows a cubic curve in millimetres from the eyes. Attach it to the head bone, outside the facial blend shapes. */
export function comb(person, locks) {
  // A whole head of hair takes the place of the person's own cards.
  if (typeof locks === 'function') {
    const own = person.slots.indexOf('opacity'), keep = n => (_, i) => person.mat[Math.floor(i / n)] !== own;
    locks = locks(skull(person)); person = { ...person, loop: person.loop.filter(keep(3)), uv: person.uv.filter(keep(6)), mat: person.mat.filter(keep(1)) };
  }
  const eye = person.bones.find(b => b.name.endsWith(' LEye')).m, head = person.bones.findIndex(b => b.name.endsWith(' Head'));
  const slots = [...person.slots];
  if (!slots.includes('opacity')) slots.push('opacity');
  const P = [], skin = [], loop = [], uv = [], mat = [], steps = locks.some(lock => lock.path) ? 26 : 10;
  const corner = (index, edge, step) => {
    loop.push(index + edge);
    uv.push(patch.left + edge * patch.width, 1 - patch.top - step / steps * patch.height);
  };
  const ribbon = ({ width, path, column, of, roll: twist = 0 }) => {
    // Measured along the curve, so that the hairs of the picture are not stretched.
    const fine = Array.from({ length: 97 }, (_, i) => through(path, i / 96)), far = fine.map(() => 0);
    for (let i = 1; i < 97; i++) far[i] = far[i - 1] + Math.hypot(...minus(fine[i], fine[i - 1]));
    const along = step => 1 - (1 - step / steps) ** 1.25; // finer towards the end, where a lock curls
    let side = null;
    for (let step = 0; step <= steps; step++) {
      const index = (person.P.length + P.length) / 3, t = along(step), i = Math.max(1, far.findIndex(l => l >= t * far[96] - 1e-9)), f = (t * far[96] - far[i - 1]) / (far[i] - far[i - 1]), roll = twist * t;
      const p = fine[i].map((x, k) => fine[i - 1][k] * (1 - f) + x * f), way = unit(minus(fine[Math.min(96, i + 2)], fine[Math.max(0, i - 3)])), out = unit([p[0], Math.max(0, p[1] - CORE[1]), p[2] - CORE[2]]);
      const flat = cross(way, out), firm = side ? Math.hypot(...flat) : 1; // a lock that points straight away from the head keeps its last side
      side = unit(flat.map((x, k) => x + (side ? side[k] * (1 - firm) : 0)));
      const lift = cross(side, way), wide = width * (.55 + .45 * Math.min(1, t * 5));
      for (const edge of [-.5, .5]) {
        const [x, y, z] = p.map((v, k) => v + edge * wide * (side[k] * Math.cos(roll) + lift[k] * Math.sin(roll)));
        P.push(x / 1000, eye[11] + y / 1000, eye[7] + z / 1000); skin.push(head, 0, 0, 0, 1, 0, 0, 0);
      }
      if (!step) continue;
      const put = (i, edge, s) => { loop.push(i + edge); uv.push((column + .02 + .96 * edge) / of, 1 - along(s)); };
      put(index - 2, 0, step - 1); put(index - 2, 1, step - 1); put(index, 0, step);
      put(index, 0, step); put(index - 2, 1, step - 1); put(index, 1, step);
      mat.push(slots.indexOf('opacity'), slots.indexOf('opacity'));
    }
  };
  for (const lock of locks) {
    if (lock.path) { ribbon(lock); continue; }
    const [width, start, bend, crest, end] = lock;
    const at = t => start.map((x, i) => (1 - t) ** 3 * x + 3 * (1 - t) ** 2 * t * bend[i] + 3 * (1 - t) * t ** 2 * crest[i] + t ** 3 * end[i]);
    for (let step = 0; step <= steps; step++) {
      const index = (person.P.length + P.length) / 3, t = step / steps, [x, y, z] = at(t);
      const before = at(t - .01), after = at(t + .01), dx = after[0] - before[0], dy = after[1] - before[1];
      const scale = width / (2 * Math.max(.25, Math.hypot(dx, dy)));
      for (const edge of [-scale, scale]) {
        P.push((x + edge * dy) / 1000, eye[11] + (y - edge * dx) / 1000, eye[7] + (z + edge * dy * x / 100) / 1000);
        skin.push(head, 0, 0, 0, 1, 0, 0, 0);
      }
      if (!step) continue;
      corner(index - 2, 0, step - 1); corner(index - 2, 1, step - 1); corner(index, 0, step);
      corner(index, 0, step); corner(index - 2, 1, step - 1); corner(index, 1, step);
      mat.push(slots.indexOf('opacity'), slots.indexOf('opacity'));
    }
  }
  const append = (a, b) => { const out = new a.constructor(a.length + b.length); out.set(a); out.set(b, a.length); return out; };
  const still = new Float32Array(P.length);
  return { ...person, slots, P: append(person.P, P), loop: append(person.loop, loop), mat: append(person.mat, mat), uv: append(person.uv, uv), skin: append(person.skin, skin), keys: person.keys.map(([k, d]) => [k, append(d, still)]) };
}
