import * as THREE from 'three';
import { COLS, ROWS } from './puffs.js';
import { Ring } from './ring.js';
import { AIR, airy } from './lit.js';

/** What a puff is made of: burnt rubber hangs and rises a little, dust is heavy and settles, mist falls out of the air soonest. */
export const SMOKE = 0, DUST = 1, MIST = 2;
const DRAG = 2.3, SIDES = 8, RIM = 1 / Math.cos(Math.PI / SIDES);

const vertex = `
attribute vec4 originTime, launch, spread, tint, wake; varying vec2 vQ; varying vec4 vSun, vAll, vEnds, vHaze, vState; varying vec3 vSunC, vAllC, vTint; varying vec2 vGo; flat varying vec2 vTile;
void main() {
  float age = uNow - originTime.w, u = age / max(spread.y, .01); vQ = position.xy; gl_Position = vec4(2., 2., 2., 1.); if (originTime.w <= 0. || age < 0. || u >= 1.) return;
  float what = floor(tint.w + .001), seed = fract(tint.w), k = what > 1.5 ? 3.2 : ${DRAG.toFixed(1)}, e = exp(-k * age), reach = (1. - e) / k, idle = age - reach;
  float r = launch.w + spread.z * (pow(age + .015, .62) - .074) * (.75 + .5 * seed); vec3 p = originTime.xyz + launch.xyz * reach, wind = vec3(uWind.x, 0., uWind.y) * (.7 + .6 * seed);
  p += wind * idle; p.y += spread.w * idle; vec3 w = p * 1.15 + vec3(0., age * .55, 0.); vec3 roll = vec3(sin(w.z * 1.3 + w.y * 2.1) + .5 * sin(w.x * 2.7 - age * 1.1), sin(w.x * 1.7 + w.z * 1.1 + age * .8) * .55, sin(w.x * 1.2 - w.y * 1.9 + 2.) + .5 * sin(w.z * 2.9 + age)); p += roll * min(age, 2.2) * .13 * (what > 1.5 ? .4 : 1.);
  float sit = r * .5; p.y = sit + max(p.y - sit, 0.) + .06 * min(p.y - sit, 0.);
  float land = landAt(p.xz); vec3 at = p + vec3(0., land, 0.), gone = launch.xyz * e + wind * (1. - e) + vec3(0., spread.w * (1. - e), 0.); vec4 v = viewMatrix * vec4(at, 1.); float z = -v.z;
  float thick = spread.x / (r * r) * smoothstep(0., .055, age) * pow(1. - u, what > 1.5 ? 1.6 : 1.15) * smoothstep(.38, 1.85, z - r * .22);
  if (thick < .009 || z < .38) return;
  float span = r * projectionMatrix[1][1] / z, keep = mix(1., clamp(.025 / (span * span), .105, 1.), smoothstep(.025, .24, age));
  float weight = smoothstep(.65, 1., keep / max(.001, wake.z)); if (weight <= 0.) return;
  thick *= weight * (1. - .55 * lAir.y) / (.075 + .925 * keep);
  float turn = seed * 6.283 + (seed - .5) * 1.6 * pow(age, .7), cs = cos(turn), sn = sin(turn); vec2 q = vec2(position.x * cs - position.y * sn, position.x * sn + position.y * cs) * r; vec2 fast = (viewMatrix * vec4(gone + vec3(wake.x, 0., wake.y) * e, 0.)).xy; float l = length(fast); if (l > .3) q += fast / l * dot(q, fast / l) * min(1.95, l * .115) * exp(-age * .9);
  vec4 corner = v + vec4(q, 0., 0.); gl_Position = projectionMatrix * corner; vec3 there = at + (q.x * vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x) + q.y * vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y));
  vec3 s = (viewMatrix * vec4(lSun.xyz, 0.)).xyz, t = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; s.xy = vec2(s.x * cs + s.y * sn, -s.x * sn + s.y * cs); t.xy = vec2(t.x * cs + t.y * sn, -t.x * sn + t.y * cs); vec3 a = s * s, b = t * t;
  vSun = vec4(s.x > 0. ? a.x : 0., s.x > 0. ? 0. : a.x, s.y > 0. ? a.y : 0., s.y > 0. ? 0. : a.y); vAll = vec4(t.x > 0. ? b.x : 0., t.x > 0. ? 0. : b.x, t.y > 0. ? b.y : 0., t.y > 0. ? 0. : b.y); vEnds = vec4(s.z > 0. ? a.z : 0., s.z > 0. ? 0. : a.z, t.z > 0. ? b.z : 0., t.z > 0. ? 0. : b.z);
  vec3 s1, s2, a1, a2; lit(at, p.y, s1, a1); lit(mix(at, there, .7), max(.05, mix(at, there, .7).y - land), s2, a2); float into = max(dot(normalize(at - cameraPosition), lSun.xyz), 0.); vSunC = mix(s1, s2, .65) * (1. + 1.7 * pow(into, 7.)); vAllC = mix(a1, a2, .5); vAllC = mix(vAllC, vec3(dot(vAllC, vec3(.3, .58, .12))), .42 * smoothstep(.12, .7, lSun.w));
  float lowSun = smoothstep(.03, .15, lSun.y) * (1. - smoothstep(.15, .55, lSun.y)) * (1. - lAir.z); vHaze = haze(at); vTint = tint.rgb * mix(vec3(1.), vec3(1.13, .97, .8), lowSun); vState = vec4(thick, z, r, there.y - land); vGo = went(there, gone * uFrame); float n = floor(fract(seed * 7.31) * ${COLS * ROWS}.); vTile = vec2(mod(n, ${COLS}.), floor(n / ${COLS}.)) + vec2(0., floor(seed * 64.) * 16.);
}`;
const fragment = `
uniform sampler2D tSides, tRest, tN; varying vec2 vQ; varying vec4 vSun, vAll, vEnds, vHaze, vState; varying vec3 vSunC, vAllC, vTint; varying vec2 vGo; flat varying vec2 vTile;
void main() {
  float rim = 1. - dot(vQ, vQ); if (rim <= 0.) discard; vec2 tile = vec2(vTile.x, mod(vTile.y, 16.)), own = vec2(floor(vTile.y / 16.) * .37, vTile.x * .29); vec4 n = texture2D(tN, vQ * (.05 + .045 * vState.z) + own);
  vec2 q = clamp(vQ + (n.rg - .5) * .62 * rim, -.97, .97), uv = (tile + q * .5 + .5) / vec2(${COLS}., ${ROWS}.); vec4 rest = texture2D(tRest, uv); float body = rest.b * rest.b; if (body < .002) discard;
  float fine = texture2D(tN, vQ * (.17 + .16 * vState.z) + own.yx).g, worn = mix(1., smoothstep(.32, .68, fine) * 1.65 + .06, clamp(1.2 - vState.x * .18, .64, 1.));
  float deep = vState.x * body * worn * soft(vState.y, vState.z * .55 + .04) * smoothstep(0., .1 + vState.z * .16, vState.w); float a = 1. - exp(-deep); if (a < .004) discard;
  vec4 sides = texture2D(tSides, uv); float solid = clamp(deep * 1.1 + .12, 0., 1.), sun = mix(.82, dot(sides, vSun) + dot(rest.rg, vEnds.xy), solid), all = mix(.9, .42 + .62 * (dot(sides, vAll) + dot(rest.rg, vEnds.zw)), solid);
  vec3 c = vTint * (vSunC * sun * 1.05 + vAllC * all); c = mix(vHaze.rgb, c, vHaze.a); put(c * a, a, vGo, 0.);
}`;

/** Tyre smoke, dust and mist, all in one draw call: up to `max` puffs that were each written once. */
export class Smoke {
  constructor(max) {
    const P = [0, 0, 0], I = []; for (let i = 0; i < SIDES; i++) { const a = (i + .5) / SIDES * Math.PI * 2; P.push(Math.cos(a) * RIM, Math.sin(a) * RIM, 0); I.push(0, i + 1, (i + 1) % SIDES + 1); }
    this.ring = new Ring(max, ['originTime', 'launch', 'spread', 'tint', 'wake'], P, I); const blank = () => { const t = new THREE.DataTexture(new Uint8Array([200, 200, 60, 60]), 1, 1); t.needsUpdate = true; return { value: t }; };
    this.pictures = { tSides: blank(), tRest: blank() }; this.material = airy('car-smoke', this.pictures, vertex, fragment); const m = this.mesh = new THREE.Mesh(this.ring.geometry, this.material); m.name = 'car-smoke'; m.frustumCulled = false; m.renderOrder = 7; m.matrixAutoUpdate = false;
  }
  /** Works the puffs out beside the game. Resolves when they are there. */
  async bake() {
    const p = await new Promise((ok, no) => { const w = new Worker(new URL('./puffs-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { w.terminate(); ok(e.data); }; w.onerror = e => { w.terminate(); no(e); }; w.postMessage(80); });
    for (const [k, d] of [['tSides', p.sides], ['tRest', p.rest]]) { const t = new THREE.DataTexture(d, p.W, p.H); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.pictures[k].value.dispose(); this.pictures[k].value = t; }
  }
  /** x, y, z: where it comes from, y above the street. vx, vy, vz: how it is thrown. size: metres at first. mass: how much smoke there is in it. grow: how fast it spreads. rise: metres a second once the throw is spent. r, g, b: its own colour. ago: seconds since it left. wx, wz: speed of the wheel along the road, which stretches the fresh smoke. rank: 0 to 1, how soon to thin this puff out close to the eye. */
  add(what, x, y, z, vx, vy, vz, size, mass, life, grow, rise, r, g, b, ago = 0, wx = 0, wz = 0, rank = Math.random()) {
    const { ring } = this, t = AIR.uNow.value - ago, a = ring.array, i = ring.take(t + life); a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = t; a[i + 4] = vx; a[i + 5] = vy; a[i + 6] = vz; a[i + 7] = size; a[i + 8] = mass; a[i + 9] = life; a[i + 10] = grow; a[i + 11] = rise; a[i + 12] = r; a[i + 13] = g; a[i + 14] = b; a[i + 15] = what + Math.random() * .99; a[i + 16] = wx; a[i + 17] = wz; a[i + 18] = rank;
  }
  step() { this.mesh.visible = this.ring.until > AIR.uNow.value; this.ring.send(); }
}
