import * as THREE from 'three';
import { patch } from '../../road/shade.js';
import { hash } from '../../data.js';
import { walk } from './floor.js';
import { ORIGIN } from './batch.js';

const STONES = 0,
  LOGGIA = 1,
  ARCADE = 2;
const FRONT = `
  vec2 q = vF.xy; float kind = vF.z; vec3 c; float px = fwidth(q.x) + fwidth(q.y); gRough = .9; vec3 n = vNw; vec4 n1 = texture2D(tN, q / 9.), n2 = texture2D(tN, q / 2.3);
  if (kind < .5) {
    vec2 p = q / vec2(.21, .155), cell = floor(p), f = fract(p); float d1 = 9., d2 = 9.; vec2 best = vec2(0.), to = vec2(0.);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = .5 + .42 * sin(vec2(dot(cell + g, vec2(127.1, 311.7)), dot(cell + g, vec2(269.5, 183.3))) * 1.7), r = g + o - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; best = cell + g; to = r; } else if (d < d2) d2 = d; }
    float gap = sqrt(d2) - sqrt(d1), near = 1. - smoothstep(.03, .16, px), h = fract(sin(dot(best, vec2(12.98, 78.23))) * 43758.5), k = fract(h * 17.3);
    vec3 stone = mix(vec3(.50, .39, .27), vec3(.61, .53, .42), k); stone = mix(stone, vec3(.47, .30, .19), step(.88, h)); stone = mix(stone, vec3(.56, .53, .47), step(h, .16)); stone *= .72 + .5 * fract(h * 7.7);
    float hollow = smoothstep(.02, .2, gap); c = mix(vec3(.45, .37, .28) * (.85 + .3 * n1.r), stone * mix(.12, 1., hollow), near);
    vec2 wire = abs(fract(q / .1) - .5) * .1; float w = smoothstep(.0035 + px, .0015, .05 - max(wire.x, wire.y)) * (1. - smoothstep(.004, .012, px)); c = mix(c, vec3(.42, .42, .41), w * .6);
    vec3 side = normalize(vec3(-vNw.z, 0., vNw.x) + 1e-5); n = normalize(vNw + (side * -to.x + vec3(0., -to.y, 0.)) * 1.1 * near * hollow);
  } else {
    float y = q.y, deep = kind < 1.5 ? .55 : .8; c = kind < 1.5 ? vec3(.055, .058, .060) : vec3(.045, .044, .042); gRough = kind < 1.5 ? .25 : .8;
    float room = fract(sin(floor(q.x / 5.) * 41.7) * 951.1); c *= .6 + 1.1 * room; c = mix(c, vec3(.30, .29, .27), smoothstep(.12, .0, y) * .5);
    if (kind > 1.5) { float col = smoothstep(.24, .22, abs(fract(q.x / 5.) - .5) * 5.); float shut = step(.62, room) * step(.3, abs(fract(q.x / 5.) - .5) * 5.); c = mix(c, vec3(.20, .205, .21) * (.85 + .15 * step(.5, fract(y / .11))), shut); gRough = mix(gRough, .5, shut); c = mix(c, vec3(.45, .43, .39), 1. - col > .5 ? 0. : 1.); }
    else { float bars = smoothstep(.012 + px * .5, .008, abs(fract(q.x / .11) - .5) * .11) * step(y, 1.) * step(.1, y), rail = smoothstep(.03 + px * .5, .02, abs(y - 1.02)); float far = smoothstep(.02, .07, px); c = mix(c, vec3(.34, .35, .36), max(rail, mix(bars, .22 * step(y, 1.), far)) * .9); c += vec3(.05, .055, .06) * smoothstep(1.1, 2.6, y); }
  }
  c *= mix(1., .7, uWet); diffuseColor.rgb = c; gN = n;`;
/** The front of the long building under the raised walk: cages of stones, loggias with railings and an open ground floor, by the number that each face carries. */
export const frontMat = () => patch(new THREE.MeshStandardMaterial(), 'port-front', { vary: 'varying vec3 vF; varying vec3 vNw;', vhead: 'attribute vec3 aF;', vert: 'vF = aF; vNw = normalize(mat3(modelMatrix) * normal);', colour: FRONT });

export class Front {
  constructor() {
    this.p = [];
    this.n = [];
    this.f = [];
  }
  /** Four corners [x, y, z], counter-clockwise from outside, the first two at the foot; kind; metres along the front at both of them; height that counts as the floor. */
  quad(corners, kind, from = 0, to = 1, floor = corners[0][1]) {
    const [a, b, , d] = corners,
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = Math.hypot(...n) || 1;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const q = corners[i];
      this.p.push(q[0] - ORIGIN[0], q[1], q[2] - ORIGIN[2]);
      this.n.push(n[0] / l, n[1] / l, n[2] / l);
      this.f.push(i === 1 || i === 2 ? to : from, q[1] - floor, kind);
    }
  }
  get empty() {
    return !this.p.length;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(this.f), 3));
    return g;
  }
}

const FLOORS = [
    { y0: 3.3, y1: 5.75, phase: 0 },
    { y0: 5.95, y1: 8.3, phase: 1 },
  ],
  BAY = 15,
  DEPTH = 0.42;
/** Where the lamps under the first floor of the breakwater building light its pavement: every tenth metre, [x, z]. */
export const soffit = () => Array.from({ length: Math.floor(walk[1].length / 10) }, (_, i) => walk[1].at(5 + i * 10, walk[1].w + 1));

/** The front towards the marina along the level part of the walk, in bays of 15 m, each with the cell its middle lies in. */
export function buildFront(mine, front, solid) {
  const q = walk[1],
    bays = Math.round(q.length / BAY),
    face = q.w + 0.02,
    point = (u, v, y) => {
      const [x, z] = q.at(u, v);
      return [x, y, z];
    },
    pane = (u0, u1, v, y0, y1, kind) => front.quad([point(u0, v, y0), point(u1, v, y0), point(u1, v, y1), point(u0, v, y1)], kind, u0, u1),
    slab = (u0, u1, v, y, width, height) => solid.beam(point(u0, v, y), point(u1, v, y), width, height);
  for (let b = 0; b < bays; b++) {
    const [u0, u1] = [(b / bays) * q.length, ((b + 1) / bays) * q.length];
    if (!mine(...q.at((u0 + u1) / 2, 0))) continue;
    pane(u0, u1, face, 0.02, 3, ARCADE);
    solid.use(0xb3aea3, 'plain');
    slab(u0, u1, face + DEPTH / 2, 3.12, DEPTH + 0.1, 0.3);
    slab(u0, u1, face + DEPTH / 2, 5.86, DEPTH, 0.14);
    slab(u0, u1, face + DEPTH / 2 + 0.03, 8.48, DEPTH + 0.16, 0.3);
    for (let u = u0 + 2.5; u < u1; u += 5) {
      const p = point(u, face + DEPTH / 2, 0);
      solid.post(p[0], 0, 3, p[2], 0.42);
    }
    solid.use(0xfff1d6, 'glow');
    for (let u = u0 + 5; u < u1; u += 5) slab(u - 0.45, u + 0.45, face + DEPTH / 2, 2.945, 0.16, 0.05);
    for (const [n, f] of FLOORS.entries()) {
      pane(u0, u1, face, f.y0, f.y1, LOGGIA);
      let u = u0 + 0.3 * f.phase;
      for (let i = 0; u < u1 - 0.4; i++) {
        const key = b * 97 + i * 13 + n * 5,
          wide = Math.min(u1 - u, 1.02 + 0.22 * hash(key, 1)),
          out = face + DEPTH,
          far = u + wide;
        front.quad([point(u, out, f.y0), point(far, out, f.y0), point(far, out, f.y1), point(u, out, f.y1)], STONES, u + n * 7, far + n * 7);
        front.quad([point(far, out, f.y0), point(far, face, f.y0), point(far, face, f.y1), point(far, out, f.y1)], STONES, far, far + DEPTH);
        front.quad([point(u, face, f.y0), point(u, out, f.y0), point(u, out, f.y1), point(u, face, f.y1)], STONES, u - DEPTH, u);
        u = far + (hash(key, 2) < 0.35 ? 0.48 : 1.15) + 0.2 * hash(key, 3);
      }
    }
  }
}
