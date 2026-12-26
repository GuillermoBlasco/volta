import * as THREE from 'three';
import { pass, v, v2, v4, VIEW, GRAIN } from './pass.js';
import { L } from './chunks.js';

/** Sunshine that hangs in the air: walks along the view through the kept shadows (kept.js) and adds up the lit stretches, brightest towards the sun. Haze itself is laid on by the materials; this is only what trees and houses cut out of it. */
export const shafts = () => pass({ tZ: v(null), P: v4(), eye: v(new THREE.Vector3()), back: v(new THREE.Matrix3()), sun: v(new THREE.Vector3()), light: v(new THREE.Vector3()), thick: v(0), tick: v(0), lKept: L.lKept }, `uniform highp sampler2D tZ; uniform highp vec3 eye; uniform mat3 back; uniform vec3 sun, light; uniform float thick, tick; uniform highp sampler2DArrayShadow lKept;
  layout(std140) uniform Keep { highp vec4 lKeep[23]; }; ${VIEW} ${GRAIN}
  float seen(vec3 w, int a) { vec3 c = vec3(dot(lKeep[1].xyz, w), dot(lKeep[2].xyz, w), dot(lKeep[3].xyz, w)); vec4 b = lKeep[a], s = lKeep[a + 1]; if (s.x <= 0.) return -1.; vec2 q = (c.xy - b.xy) * s.x + .5; if (min(q.x, q.y) < .005 || max(q.x, q.y) > .995) return -1.; return texture(lKept, vec4(q, b.w, (b.z - c.z - .3) * s.y)); }
  void main() {
    vec3 ray = vp(u, 1.); float far = min(texture2D(tZ, u).r, 150.), long_ = length(ray); vec3 d = back * ray; float s = max(dot(d / long_, sun), 0.), lit = 0., j = grain(gl_FragCoord.xy, tick);
    const int N = 14; float old = 0.; for (int i = 0; i < N; i++) { float a = (float(i) + j) / float(N), t = a * a * far, w = t - old; old = t; vec3 p = eye + d * t; float k = seen(p, 6); if (k < 0.) k = seen(p, 8); lit += max(k, 0.) * w; }
    float g = .72, phase = (1. - g * g) / pow(1. + g * g - 2. * g * s, 1.5) * .0796 + .02; gl_FragColor = vec4(light * phase * thick * lit * long_, 1.);
  }`);

/** Evens the shafts out, keeping them behind whatever stands before them. */
export const soften = () => pass({ t: v(null), tZ: v(null), res: v2() }, `uniform sampler2D t; uniform highp sampler2D tZ; uniform vec2 res;
  void main() { float z = texture2D(tZ, u).r, w = 0.; vec3 s = vec3(0.); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 q = u + vec2(x, y) / res; float k = max(0., 1. - abs(min(texture2D(tZ, q).r, 150.) - min(z, 150.)) / (z * .15 + .5)) + 1e-3; s += texture2D(t, q).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`);
