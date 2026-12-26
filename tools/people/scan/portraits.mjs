import { frayRoots } from './groom.mjs';
import { strands } from './locks.mjs';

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
  const fringe = soft(33, 68, y) * soft(119, 68, y) * soft(44, -7, z);
  const forelock = bell(y - 84, 17) * soft(44, -3, z);
  const part = bell(x + 52, 33) * bell(y - 105, 26) * soft(77, 7, z);
  const temple = side * bell(y - 22, 59) * soft(100, 26, z);
  const brow = bell(width - 33, 23) * bell(y - 18, 9) * front;
  const bridge = bell(width, 14) * bell(y + 17, 26) * front, tip = bell(width, 20) * bell(y + 42, 16) * front;
  const cheek = bell(width - 47, 21) * bell(y + 27, 21) * front;
  const jaw = soft(-25, -82, y) * soft(-149, -117, y) * front;
  const chin = bell(y + 112, 19) * front, lip = bell(y + 73, 16) * front;
  return [
    x * (.058 * temple + .14 * crown + .088 * jaw - .042 * chin - .042 * tip - .056 * lip) - 6 * crown + 3 * part,
    8 * crown - 9 * part - (9 - .07 * x) * fringe + .8 * brow - 2 * tip - 1.8 * jaw + 1.4 * lip,
    -8 * crown - 5 * fringe - 12 * forelock - 1.9 * brow + 1.8 * bridge + .2 * tip - 1.6 * cheek - 3 * jaw + 4 * chin
  ];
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
  for (let y = Math.floor(.21 * h); y >= 0; y--) for (let x = Math.floor(.34 * w); x < .66 * w; x++) {
    const u = x / w, v = y / h, part = .027 * bell(u - .553, .06) + .011 * bell(u - .45, .05);
    const source = y - Math.round(h * part * soft(.05, .125, v) * soft(.21, .165, v));
    const start = (source * w + x) * n;
    data.copyWithin((y * w + x) * n, start, start + n);
  }
  for (let y = 0; y < .69 * h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * n, v = y / h, width = Math.abs(x / w - .5);
    const temple = soft(.114, .183, width) * soft(.41, .32, v) * soft(.245, .204, width) * soft(170, 75, data[i]);
    const brow = soft(.068, .04, Math.abs(width - .071)) * bell(v - .245, .012);
    const beard = soft(.348, .388, v) * soft(.55, .46, v) * soft(.246, .18, width) * soft(205, 97, data[i]);
    const moustache = soft(.081, .049, width) * bell(v - .385 - width * .127, .011);
    const silver = (data[i] * .39 + 5) * temple + soft(.22, .15, v) * soft(163, 88, data[i]) * 6;
    const shade = .9 - .29 * brow - .24 * moustache + .018 * beard;
    data[i] = byte(data[i] * (shade - .056 * beard) + silver);
    data[i + 1] = byte(data[i + 1] * shade + silver + 1);
    data[i + 2] = byte(data[i + 2] * shade + silver * 1.18 + 2);
  }
  return picture;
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
const part = [
  [27, [53, 53, 1], [29, 86, -43], [-30, 78, -36], [-56, 46, -3]],
  [24, [42, 63, -8], [31, 77, -36], [-16, 36, -44], [-55, 62, -6]],
  [31, [45, 89, -4], [0, 130, -34], [-39, 66, -37], [-68, 67, 14]],
  [28, [33, 103, 1], [-5, 127, -26], [-39, 110, -30], [-70, 61, 8]],
  [23, [30, 105, 11], [-12, 136, -17], [-62, 89, -17], [-63, 57, 8]]
];

export const m06r = { shape: person => sculpt(person, gosvig), skin: fairSkin, cards: lightCurls, locks: curls, beard: ['Police_Male_07', .24], bareSkin: hairline };
export const sm4r = { shape: person => sculpt(person, alvarez), skin: darkSkin, cards: pic => strands(pic, [75, 66, 60]), locks: part, beard: ['Police_Male_07', .99] };
