import { frayRoots } from './groom.mjs';
import { lockSheet, strands } from './locks.mjs';

const soft = (from, to, value) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const bell = (d, radius) => Math.exp(-((d / radius) ** 2));

/** Fit the rest pose in millimetres from the eyes, with positive z towards the nape. Move both lips and the teeth together; keep the eye sockets fixed for the lid and gaze rig. */
function sculpt(person, profile) {
  const eye = person.bones.find(b => b.name.endsWith(' LEye')).m, points = person.P.slice();
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] * 1000, y = (points[i + 1] - eye[11]) * 1000, z = (points[i + 2] - eye[7]) * 1000;
    if (y < -165) continue;
    const falloff = soft(-165, -130, y) * soft(19, 27, Math.hypot(Math.abs(x) - 32, y, z));
    const [dx, dy, dz] = profile(x, y, z, Math.abs(x));
    points[i] += dx * falloff / 1000;
    points[i + 1] += dy * falloff / 1000;
    points[i + 2] += dz * falloff / 1000;
  }
  return points;
}

function gosvig(x, y, z, width) {
  const front = soft(42, -4, z), side = soft(46, 70, width), back = soft(85, 173, z);
  const crown = soft(58, 112, y) * (1 - back), temple = side * bell(y - 21, 65) * soft(85, 22, z);
  const wave = bell(x + 33, 39) * bell(y - 93, 36) * soft(84, 0, z);
  const curls = soft(32 + 65 * soft(33, 0, y), 99 + 25 * soft(33, 0, y), z) * soft(112, 55, y);
  const nape = soft(131, 167, z) * Math.max(0, -y - 21);
  const cheek = bell(width - 49, 18) * bell(y + 28, 17) * front;
  const brow = bell(width - 33, 25) * bell(y - 17, 8) * front;
  const nose = bell(width, 19) * bell(y + 41, 22) * front;
  const mouth = bell(y + 79, 20) * front, corner = bell(width - 28, 10) * mouth;
  const jaw = soft(-33, -93, y) * soft(-154, -122, y) * soft(76, 11, z);
  const chin = soft(-85, -120, y) * soft(-147, -129, y) * front;
  return [
    x * (.081 * temple + .16 * crown - .12 * curls - .081 * jaw + .18 * chin + .02 * mouth - .063 * nose) - 5 * crown - 9 * wave,
    4 * crown - 3 * wave + .43 * nape + 3.2 * nose + 5.5 * jaw + 2 * chin - 2 * brow + (x > 0 ? .8 : -.3) * corner,
    -17 * crown - 8 * wave - 13 * back * curls - .23 * nape - 2.4 * cheek - 1.1 * brow + 7 * nose - .8 * jaw + 2 * corner
  ];
}

function alvarez(x, y, z, width) {
  const front = soft(60, 3, z), side = soft(49, 78, width), crown = soft(65, 118, y) * soft(165, 47, z);
  const lift = soft(62, 96, y) * soft(135, 95, y) * soft(53, -8, z);
  const sweep = bell(y - 93, 24) * soft(98, 18, z);
  const crest = bell(y - 81, 13) * soft(32, -11, z);
  const temple = side * bell(y - 22, 59) * soft(100, 26, z);
  const brow = bell(width - 33, 23) * bell(y - 18, 9) * front;
  const bridge = bell(width, 14) * bell(y + 17, 26) * front, tip = bell(width, 20) * bell(y + 42, 16) * front;
  const cheek = bell(width - 47, 21) * bell(y + 27, 21) * front;
  const jaw = soft(-25, -82, y) * soft(-149, -117, y) * front;
  const chin = bell(y + 112, 19) * front, lip = bell(y + 73, 16) * front;
  return [
    x * (.04 * temple + .105 * crown + .13 * sweep + .105 * jaw + .026 * chin - .07 * tip - .11 * lip) + 5 * lift,
    12 * crown + 3 * lift + (.06 * width + .083 * x) * sweep + 1.4 * brow - .4 * tip + 2.4 * chin + 1.4 * cheek,
    -8 * crown - 5 * lift - 8 * crest - .7 * brow + 2.6 * bridge + 3.2 * tip - 2 * cheek - 3 * jaw + 2 * chin
  ];
}

function salgueda(x, y, z, width) {
  const front = soft(65, 5, z), cheek = bell(y + 28, 24) * front, jaw = bell(y + 84, 34) * front;
  const crown = soft(55, 110, y) * soft(158, 36, z), nose = bell(width, 16) * bell(y + 35, 20) * front;
  const wave = 3 * Math.sin(x * .24 + z * .15) + 2 * Math.cos(x * .19 - z * .24);
  return [x * (.16 * crown + .03 * cheek - .03 * jaw - .09 * nose), (17 + wave) * crown + 5 * jaw + 2 * nose, -(15 + wave) * crown - 2 * cheek - 2 * jaw + 2 * nose];
}

function rosas(x, y, z, width) {
  const front = soft(59, 2, z), side = soft(41, 71, width), jaw = bell(y + 86, 35) * front;
  const crown = soft(64, 109, y) * soft(139, 34, z), brow = bell(y - 17, 9) * front;
  const bridge = bell(width, 15) * bell(y + 27, 24) * front, cheek = bell(y + 28, 20) * side * front;
  return [x * (-.045 * side - .065 * jaw - .10 * bridge) + 4 * crown, 4 * crown - 4 * jaw + brow, -6 * crown - 2 * brow - 2 * cheek + 2 * bridge - 3 * jaw];
}

/** The cap of src/people/head/cap.js never comes off, so whatever lies above its band is tucked under it. */
const crown = { y: 42, z: 82, wide: 83, high: 71, deep: 112 };
function tucked(x, y, z) {
  const band = 56 - .36 * (z + 30), out = Math.hypot(x / crown.wide, Math.max(0, y - crown.y) / crown.high, (z - crown.z) / crown.deep), much = soft(-6, 6, y - band) * Math.max(0, 1 - .91 / out);
  return [-x * much, -Math.max(0, y - crown.y) * much, -(z - crown.z) * much];
}

const byte = value => Math.max(0, Math.min(255, Math.round(value)));
function blond(data, i, amount) {
  const light = .3 * data[i] + .59 * data[i + 1] + .11 * data[i + 2];
  const gold = 37 + 148 * Math.tanh(light / 116), pale = soft(115, 193, gold);
  data[i] = byte(data[i] + (gold + 22 - data[i]) * amount);
  data[i + 1] = byte(data[i + 1] + (gold - 5 - data[i + 1]) * amount);
  data[i + 2] = byte(data[i + 2] + (gold * (.62 + .14 * pale) - data[i + 2]) * amount);
}

function lightCurls(picture) {
  const { data, n } = picture;
  for (let i = 0; i < data.length; i += n) if (data[i + 3]) blond(data, i, 1);
  return strands(frayRoots(picture), [170, 127, 82]);
}

const hairline = [
  [0, 545], [120, 514], [163, 458], [211, 402], [215, 327], [239, 304], [272, 310], [287, 326],
  [313, 295], [346, 256], [376, 165], [404, 169], [419, 146], [467, 132], [484, 116], [543, 118],
  [615, 156], [644, 170], [680, 254], [723, 303], [744, 324], [756, 312], [786, 307], [812, 328],
  [818, 409], [852, 455], [908, 515], [1024, 540], [1024, 646], [0, 646]
].map(([x, y]) => [2 * x, 2 * y]);

function fairTone(data, i, coverage, flush = 0) {
  const skin = coverage * soft(35, 145, data[i]) * soft(6, 30, data[i] - data[i + 2]);
  if (!skin) return;
  const lift = (value, gain) => byte(value + skin * gain * (255 - value) / (255 - value + 24));
  data[i] = lift(data[i], 49);
  data[i + 1] = lift(data[i + 1], 52 - 15 * flush);
  data[i + 2] = lift(data[i + 2], 54 - 12 * flush);
}

export function fairHands(picture) {
  const { data, w, h, n } = picture;
  for (let y = Math.floor(h * .72); y < h; y++) for (let x = 0; x < w; x++) {
    if (Math.abs(x / w - .5) > .24) fairTone(data, (y * w + x) * n, 1);
  }
  return picture;
}

function fairSkin(picture) {
  const { data, w, h, n } = picture;
  for (let x = 0; x < w; x++) {
    const width = Math.abs(x / w - .5), edge = Math.floor(h * (.65 - .53 * width ** 2));
    if (width < .36) for (let y = edge; y < edge + h * .08; y++) {
      const from = ((edge - Math.round((y - edge) * .3)) * w + x) * n;
      data.copyWithin((y * w + x) * n, from, from + n);
    }
    const skinEnd = x / w < .215 ? .59 : .73;
    for (let y = 0; y < h * skinEnd; y++) {
      const i = (y * w + x) * n, v = y / h;
      const brow = soft(.274, .253, v) * soft(.207, .236, v) * soft(.13, .095, width);
      const scalp = Math.max(soft(.212, .163, v), soft(.118, .179, width) * soft(.341, .293, v), soft(.27, .32, width) * soft(.53, .44, v));
      const stubble = soft(.345, .413, v) * soft(.55, .47, v) * soft(.23, .165, width) * .1;
      const strand = soft(210, 126, data[i]);
      const hair = strand * Math.max(scalp, brow * .72, stubble);
      if (hair) blond(data, i, hair);
      const cheeks = bell(width - .104, .054) * bell(v - .347, .05);
      const nose = bell(width, .037) * bell(v - .345, .04);
      const lips = bell(width, .048) * bell(v - .408, .019);
      fairTone(data, i, 1 - strand * scalp, cheeks + nose + lips);
    }
  }
  return picture;
}

function darkSkin(picture) {
  const { data, w, h, n } = picture;
  for (let y = 0; y < .69 * h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * n, v = y / h, width = Math.abs(x / w - .5);
    const temple = soft(.114, .183, width) * soft(.41, .32, v) * soft(.245, .204, width) * soft(170, 75, data[i]);
    const brow = soft(.068, .04, Math.abs(width - .071)) * bell(v - .245, .012);
    const beard = soft(.348, .388, v) * soft(.55, .46, v) * soft(.246, .18, width) * soft(205, 97, data[i]);
    const moustache = soft(.081, .049, width) * bell(v - .385 - width * .127, .011);
    const fade = soft(.293, .389, v) * soft(.411, .38, v) * soft(.164, .184, width) * soft(.228, .212, width) * soft(137, 64, data[i]);
    const silver = (data[i] * .26 + 5) * temple + soft(.22, .15, v) * soft(163, 88, data[i]) * 5;
    const eye = bell(width - .073, .058) * bell(v - .288, .028);
    const scalp = soft(.225, .177, v) * soft(182, 134, data[i]);
    const shade = .9 - .29 * brow - .24 * moustache - .036 * beard + .17 * eye - .22 * scalp;
    data[i] = byte(data[i] * (shade - .056 * beard) + silver + 45 * fade);
    data[i + 1] = byte(data[i + 1] * shade + silver + 1 + 29 * fade);
    data[i + 2] = byte(data[i + 2] * shade + silver * 1.18 + 2 + 22 * fade);
  }
  return picture;
}

/** Paint single hairs into the picture of the skin. place(random) gives [u, v, how far it runs in u and v, colour, how much] or nothing. */
function hairs(picture, count, place) {
  const { data, w, h, n } = picture;
  let seed = 71;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  for (let j = 0; j < count; j++) {
    const hair = place(random);
    if (!hair) continue;
    const [u, v, du, dv, colour, much] = hair, steps = Math.ceil(Math.hypot(du * w, dv * h)), bow = (random() - .5) * .3;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, x = (u + du * t - dv * bow * t * t) * w, y = (v + dv * t + du * bow * t * t) * h;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const px = Math.floor(x) + a, py = Math.floor(y) + b, i = (py * w + px) * n;
        const alpha = much * (1 - Math.abs(px - x)) * (1 - Math.abs(py - y)) * Math.min(1, 3.2 * (1 - t));
        if (alpha > 0) for (let k = 0; k < 3; k++) data[i + k] = byte(data[i + k] + (colour[k] - data[i + k]) * alpha);
      }
    }
  }
  return picture;
}
function mole(picture, u, v, size, colour) {
  const { data, w, h, n } = picture, r = Math.ceil(size * w * 2);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const i = ((Math.round(v * h) + y) * w + Math.round(u * w) + x) * n, much = .85 * soft(1.25, .6, Math.hypot(x, y * 1.1) / (size * w));
    for (let k = 0; k < 3; k++) data[i + k] = byte(data[i + k] + (colour[k] - data[i + k]) * much);
  }
  return picture;
}

/** Dark hair turned dark blond; the photographed light and shade stay. */
function sandy(data, i, amount) {
  const light = .3 * data[i] + .59 * data[i + 1] + .11 * data[i + 2], gold = 28 + 140 * Math.tanh(light / 96);
  [gold * 1.02 + 5, gold * .82, gold * .6].forEach((c, k) => { data[i + k] = byte(data[i + k] + (c - data[i + k]) * amount); });
}
function sandySkin(picture) {
  const { data, w, h, n } = picture;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * n, v = y / h, width = Math.abs(x / w - .5);
    const scalp = Math.max(soft(.2, .15, v), soft(.118, .179, width) * soft(.341, .293, v), soft(.27, .32, width) * soft(.53, .44, v)), brow = soft(.274, .253, v) * soft(.207, .23, v) * soft(.14, .105, width);
    if (v < .73) sandy(data, i, soft(165, 95, data[i]) * Math.max(scalp, .75 * brow));
    const light = soft(75, 156, data[i]);
    const soften = brow * soft(176, 90, data[i]);
    const flush = bell(width - .09, .05) * bell(v - .345, .035) + bell(width, .03) * bell(v - .35, .02);
    const stubble = soft(.405, .455, v + width * .18) * soft(.56, .48, v) * soft(.22, .16, width);
    data[i] = byte(data[i] + 30 * soften + (4 - 9 * stubble) * light);
    data[i + 1] = byte(data[i + 1] + 27 * soften - (3 + 7 * flush + 5 * stubble) * light);
    data[i + 2] = byte(data[i + 2] + 30 * soften + (8 - 3 * flush - 4 * stubble) * light);
  }
  moustache(picture, true);
  hairs(picture, 7300, random => {
    const u = .5 + (random() - .5) * .42, v = .37 + random() * .16, width = Math.abs(u - .5);
    const much = soft(.21, .15, width) * soft(.409, .455, v + .23 * width) * soft(.532, .49, v);
    return [u, v, .002 * (random() - .5), .001 + .0025 * random(), [87, 67, 55], .35 * much];
  });
  return mole(mole(picture, .6118, .3164, .0023, [112, 68, 46]), .575, .53, .002, [140, 92, 68]);
}
// Millimetres from the eyes. Hair to the collar, parted a little left of the middle: every lock runs over the skull from the parting, passes the ear on the outside, and flicks out at its end. t: from the forehead (0) to the nape (1).
const flowing = reach => {
  const locks = [], rad = Math.PI / 180;
  let seed = 9;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296, jitter = much => (random() + random() - 1) * much;
  const on = (turn, rise, height) => { const c = Math.cos(rise), d = [Math.sin(turn) * c, Math.sin(rise), -Math.cos(turn) * c], r = reach(d) + height, y = 40 + d[1] * r; return [d[0] * r * (1 - .13 * soft(80, 125, y)), y, 85 + d[2] * r]; };
  // Beside and behind the head, at least as far out as the skull.
  const beside = (turn, r, y, lift = 5) => { const flat = Math.hypot(y - 40, r), far = reach([Math.sin(turn) * r / flat, (y - 40) / flat, -Math.cos(turn) * r / flat]) * r / flat; r = y > -80 ? Math.max(r, Math.min(far, 126) + lift) : r; return [Math.sin(turn) * r, y, 85 - Math.cos(turn) * r]; };
  const put = (side, t, { height, flare, end, flick, width, column, roll = 0 }) => {
    height = 1.5 + height * (side < 0 ? .6 : .8);
    const up = (25 + 122 * t + jitter(5)) * rad, part = 1 - soft(.05, .2, t), root = [-5 - 9 * Math.min(1, 2 * t) + side * (1.5 * part - (9 + jitter(9)) * (1 - part)), 0, 0], top = [root[0] / 86, Math.sin(up), -Math.cos(up)], l = Math.hypot(...top), start = top.map(x => x / l);
    const turn = side * (54 + 120 * t ** .9 + jitter(7)) * rad, low = (-6 + 22 * soft(0, .45, t)) * rad, fall = [Math.sin(turn) * Math.cos(low), Math.sin(low), -Math.cos(turn) * Math.cos(low)];
    const front = 1 - soft(0, .3, t), lift = .11 * front; // the hair over the forehead bows before it falls
    const over = (f, h) => { const angle = Math.acos(start[0] * fall[0] + start[1] * fall[1] + start[2] * fall[2]), [a, b] = [Math.sin((1 - f) * angle), Math.sin(f * angle)].map(x => x / Math.sin(angle)), d = start.map((x, k) => x * a + fall[k] * b); d[1] += lift * Math.sin(Math.PI * f); const l = Math.hypot(...d); d.forEach((x, k) => { d[k] = x / l; }); return on(Math.atan2(d[0], -d[2]), Math.asin(d[1]), h); };
    // In front of the ear a lock turns back, to pass behind it.
    const back = side * Math.max(Math.abs(turn) / rad + 12, 116 + jitter(16)) * rad, r = 104 + flare + (side > 0 ? 4 : -7), wave = 7 + jitter(10), drift = jitter(.2), sway = jitter(1.5), top3 = 3 * Math.sin(Math.PI * Math.min(1, t * 1.6));
    // It hangs down, and its last 50 mm turn outwards by `flick` degrees.
    let out = r, y = -18;
    const long = (-6 - end) / 10, tail = Array.from({ length: 10 }, (_, i) => { const f = (i + 1) / 10, curl = flick * (1 - .5 * soft(.5, .9, t)) * Math.max(0, 1 - long * (9 - i) / 50) ** 1.6 * rad; out += long * Math.sin(curl); y -= long * Math.cos(curl); return beside(back + side * drift * f, out - 9 * soft(0, .6, f) + wave * Math.sin(6 * f), y, height + 2); });
    locks.push({ width, column, of: 8, roll, path: [over(0, 1.5 + (height + 2) * (1 - part)), over(.14, height + 3 + 1.5 * top3 * part), over(.38, height + 3 + top3), over(.68, height + 1 + sway), over(1, height + 1 - sway), beside(turn + (back - turn) * (.55 - .25 * front), (side > 0 ? 98 : 90) + flare * .4, 14 + jitter(4), height + 2), beside(back, r, -18, height + 2), ...tail] });
  };
  // Dark locks underneath, then two layers that get shorter and lighter, then loose hairs.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 40; i++) { const t = .06 + .94 * i / 39; put(side, t, { height: 2, flare: 5 + jitter(5) - 3 * t, end: -122 + jitter(14), flick: 75 + jitter(40), width: 29, column: 5 + i % 2, roll: jitter(.4) }); }
    for (let i = 0; i < 60; i++) { const t = .02 + .98 * i / 59; put(side, t, { height: 5 + jitter(2), flare: 17 + jitter(11) - 12 * t, end: -107 + jitter(26), flick: 100 + jitter(40), width: 25, column: i % 3, roll: jitter(.5) }); }
    for (let i = 0; i < 44; i++) { const t = (i / 43) ** 1.2; put(side, t, { height: 7.5 + jitter(3), flare: 25 + jitter(14) - 17 * t, end: -80 + jitter(40), flick: 112 + jitter(45), width: 24, column: 2 + i % 3, roll: jitter(.6) }); }
    for (let i = 0; i < 30; i++) { const t = random() ** 1.3; put(side, t, { height: 9.5 + jitter(4), flare: 20 + jitter(12) - 12 * t, end: -98 + jitter(40), flick: 90 + jitter(70), width: 26, column: 7, roll: jitter(1.2) }); }
  }
  return locks;
};
const sandyCards = () => lockSheet([[98, 67, 41], [108, 74, 46], [126, 92, 62], [156, 119, 82], [138, 103, 70], [70, 46, 27], [88, 60, 36], [140, 106, 74]]);

// Vary both ends of each hair. Leave some skin through the middle and above the lip.
function moustache(picture, fair) {
  hairs(picture, fair ? 1440 : 1560, random => {
    const side = random() * 2 - 1, w = Math.abs(side);
    const top = .371 + (fair ? .02 : .013) * w ** 2, end = .388 + (fair ? .03 : .024) * w ** 3;
    const tone = .65 + .85 * random(), v = top + (end - top) * random() - .008 * random();
    const colour = fair ? [107, 76, 48] : [58, 45, 37];
    const fade = soft(1, .73, w) * (.54 + .46 * soft(0, .14, w));
    return [.5 + (fair ? .071 : .07) * side, v, (fair ? .016 : .011) * side + .008 * (random() - .5),
      .004 + .009 * random(), colour.map(c => c * tone), .46 * fade];
  });
}

function bearded(picture) {
  const { data, w, h, n } = picture;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * n, light = soft(75, 172, data[i]);
    data[i] = byte(data[i] - 13 * light);
    data[i + 1] = byte(data[i + 1] + 6 * light);
    data[i + 2] = byte(data[i + 2] + 15 * light);
  }
  hairs(picture, 60000, random => {
    const side = random() * 2 - 1, width = Math.abs(side) * .215, v = .33 + random() * .23;
    const top = .406 - .08 * soft(.12, .21, width) + .054 * soft(.094, .048, width) - .036 * bell(width - .073, .021);
    const end = .545 - .105 * soft(.10, .23, width);
    const fade = soft(-.016, .023, v - top) * soft(0, .035, end - v);
    if (!fade) return null;
    const grey = random() < .19 + .10 * soft(.06, .16, width), tone = .59 + .78 * random();
    return [.5 + side * .215, v, side * .005 + .005 * (random() - .5), .004 + .006 * random(),
      grey ? [156 * tone, 143 * tone, 131 * tone] : [51 * tone, 41 * tone, 36 * tone], .71 * fade];
  });
  hairs(picture, 260, random => {
    const side = random() * 2 - 1;
    return [.5 + .025 * side, .428 + .012 * random(), .006 * side, .003 + .007 * random(), [57, 48, 41], .44 * soft(1, .42, Math.abs(side))];
  });
  moustache(picture, false);
  return mole(picture, .5812, .3217, .0024, [104, 66, 50]);
}

const curls = [
  [18, [27, 73, -10], [21, 112, -40], [-35, 122, -33], [-41, 79, -19]],
  [24, [11, 77, -20], [6, 116, -33], [-45, 98, -37], [-48, 69, -11]],
  [23, [-9, 80, -16], [-19, 122, -33], [-56, 90, -29], [-63, 53, 8]],
  [22, [-27, 82, -16], [-53, 114, -28], [-68, 61, -9], [-80, 52, 18]],
  [15, [-48, 91, -10], [-72, 81, -6], [-64, 46, 0], [-79, 45, 21]],
  [19, [38, 67, -4], [39, 101, -27], [18, 123, -17], [-22, 126, 28]],
  [17, [51, 56, 2], [44, 75, -13], [37, 115, -11], [9, 108, 16]],
  [13, [-6, 87, -17], [-34, 69, -34], [-32, 112, -29], [-2, 110, -3]]
];
const quiff = [
  [22, [-51, 65, 14], [-56, 86, -6], [-36, 103, -17], [-16, 121, -5]],
  [25, [-37, 62, 1], [-36, 88, -18], [-12, 118, -31], [32, 127, 5]],
  [24, [-24, 66, -8], [-21, 94, -29], [8, 127, -29], [49, 115, 8]],
  [24, [-11, 67, -12], [-9, 95, -32], [27, 128, -25], [57, 107, 16]],
  [22, [1, 69, -14], [6, 99, -31], [40, 122, -21], [62, 99, 12]],
  [26, [13, 69, -10], [25, 96, -32], [52, 119, -15], [69, 90, 22]],
  [23, [26, 65, -6], [34, 96, -23], [59, 106, -9], [70, 87, 24]],
  [21, [44, 62, 7], [47, 86, -12], [68, 96, 3], [71, 79, 26]],
  [22, [-39, 81, -6], [-26, 110, -31], [-5, 128, -24], [39, 117, 16]],
  [25, [-17, 81, -15], [-5, 115, -36], [22, 131, -18], [52, 110, 24]],
  [24, [2, 83, -19], [21, 115, -37], [44, 129, -5], [63, 101, 27]],
  [6, [-39, 107, -3], [-27, 125, -15], [-10, 132, 6], [8, 126, 28]],
  [5, [-22, 118, -6], [-8, 133, -9], [14, 129, 7], [38, 118, 27]],
  [7, [-4, 119, -14], [10, 134, -7], [37, 128, 8], [48, 116, 22]],
  [6, [15, 119, -11], [33, 132, -8], [55, 119, 5], [64, 103, 23]],
  [6, [-53, 95, 4], [-48, 117, -5], [-27, 130, 15], [-6, 125, 31]],
  [5, [54, 91, -3], [68, 105, 5], [76, 98, 27], [78, 70, 53]],
  [5, [-51, 82, 2], [-64, 98, 10], [-77, 89, 39], [-77, 63, 51]]
];

const darkCards = pic => strands(pic, [34, 26, 23]);
const shortSweep = quiff.slice(0, 11).map(([size, ...path]) => [size, ...path.map(([x, y, z]) => [x * .92, 63 + (y - 63) * .78, z + 6])]);
const ringlets = Array.from({ length: 108 }, (_, i) => {
  const row = Math.floor(i / 18), x = (i % 18 - 8.5) * 7 + 4 * Math.cos(i), y = 74 + row * 10 - .008 * x * x + 6 * Math.sin(i * 5), z = -34 + row * 10 + .008 * x * x;
  const curl = (i % 2 ? 1 : -1) * (14 + 9 * Math.sin(i));
  return [19, [x, y - 18, z + 30], [x - curl, y + 26, z], [x + curl, y + 21, z - 14], [x + 3, y - 4, z - 15]];
});
export const albert = { shape: person => sculpt(person, salgueda), skin: darkSkin, cards: darkCards, locks: ringlets, beard: ['Police_Male_07', .82] };
export const rosasTwins = { shape: person => sculpt(person, rosas), cards: darkCards, locks: shortSweep };

export const m06r = { shape: person => sculpt(person, gosvig), skin: fairSkin, cards: lightCurls, locks: curls, beard: ['Police_Male_07', .24], bareSkin: hairline };
export const sm4r = { shape: person => sculpt(person, alvarez), skin: darkSkin, cards: pic => strands(pic, [72, 67, 63]), locks: quiff, beard: ['Police_Male_07', .99] };
/** Forehead, temples and ears: what comes from the photo is lit as skin, hair and all. */
const half = [[0, 1024], [420, 1000], [425, 880], [410, 680], [450, 632], [625, 632], [672, 600], [690, 400], [760, 350], [830, 322], [900, 300], [985, 255]], temples = [...half, ...half.map(([x, y]) => [2048 - x, y]).reverse(), [2048, 1300], [0, 1300]];
/** The skull ends a little under the hair, not at its outline. On the person's left the hair lies flatter. */
const crowned = (x, y) => [(x < 0 ? -.08 : -.05) * x * soft(20, 70, y), -.12 * Math.max(0, y - 58), 0];
export const taras = { fit: 'taras', shape: person => sculpt(person, crowned), skin: sandySkin, cards: sandyCards, locks: flowing, bareSkin: temples };
export const eze = { fit: 'eze', shape: person => sculpt(person, tucked), skin: bearded, beard: ['Police_Male_07', .33] };
