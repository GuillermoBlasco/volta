import * as THREE from 'three';
import { U, damp } from '../data.js';
import { L } from './chunks.js';
import { under } from '../land.js';

const ROOFS = 5;
const DROPS = 5200, BOX_METRES = [34, 20, 34], DROP_METRES = .006, SHUTTER_SECONDS = 1 / 45, FASTEST_EYE = 60;

/** A roof in plan metres. The right edge can taper from x1 at z0 to end at z1. The top is an absolute elevation. */
export function roof(toWorld, [x0, x1, z0, z1], top, end = x1) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  return [[...toWorld(x, z), top, (x1 - end) / (x1 - x0)], toWorld(x1, z), toWorld(x, z1)];
}

/**
 * Falling rain. Each drop is the line that it draws during one exposure, in a box round the eye.
 * A streak is as wide as the drop looks from here, never narrower than 1.8 dots; what it gains in width it loses in strength, so rain looks the same at every resolution.
 * It leans towards where the eye is going, as rain does on a ride. At night it shines where a lamp is near.
 */
export class Rain extends THREE.Mesh {
  constructor() {
    const at = new Float32Array(DROPS * 12), end = new Float32Array(DROPS * 8), ix = new Uint16Array(DROPS * 6);
    for (let i = 0; i < DROPS; i++) {
      const drop = [Math.random(), Math.random(), Math.random()], o = i * 4;
      for (let k = 0; k < 4; k++) { at.set(drop, (o + k) * 3); end.set([k & 1 ? 1 : -1, k >> 1], (o + k) * 2); }
      ix.set([o, o + 1, o + 2, o + 2, o + 1, o + 3], i * 6);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    super(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.uTime, night: U.uNight, wet: { value: 0 }, tall: U.uTall, go: { value: new THREE.Vector3() }, lTown: L.lTown, lMap: L.lMap, lAir: L.lAir, roofCount: { value: 0 }, roof: { value: Array.from({ length: ROOFS }, () => new THREE.Vector4()) }, over: { value: Array.from({ length: ROOFS }, () => new THREE.Vector4()) } },
      vertexShader: `attribute vec2 end; uniform float t, tall, night, wet; uniform vec3 go; uniform highp sampler2DArray lTown; uniform vec4 lMap, lAir, roof[${ROOFS}], over[${ROOFS}]; uniform int roofCount; varying vec2 v; varying vec4 c;
        const vec3 B = vec3(${BOX_METRES.map(n => n.toFixed(1)).join()});
        void main() {
          vec3 fall = vec3(1.6, -17. - position.x * 5., 0.), w = mod(position * B + fall * t - cameraPosition, B) - B * .5 + cameraPosition;
          vec3 streak = (go - fall) * ${SHUTTER_SECONDS.toFixed(5)};
          vec4 a = viewMatrix * vec4(w, 1.), b = viewMatrix * vec4(w + streak, 1.); float near = min(-a.z, -b.z), z = end.y > .5 ? -b.z : -a.z;
          v = end; c = vec4(0.); gl_Position = vec4(0., 0., 2., 1.);
          if (near < .3) return;
          for (int i = 0; i < roofCount; i++) {
            if (w.y + min(streak.y, 0.) >= over[i].z) continue;
            mat2 axes = mat2(roof[i].xy, roof[i].zw);
            vec2 halfTrail = .5 * streak.xz * axes;
            vec2 middle = (w.xz - over[i].xy) * axes + halfTrail;
            float taper = over[i].w;
            if (abs(middle.y) < 1. + abs(halfTrail.y) && middle.x > -1. - abs(halfTrail.x) &&
                middle.x + taper * (middle.y + 1.) < 1. + abs(halfTrail.x + taper * halfTrail.y)) return;
          }
          vec4 p = projectionMatrix * a, q = projectionMatrix * b, r = end.y > .5 ? q : p; float lens = projectionMatrix[1][1], shape = projectionMatrix[0][0] / lens;
          vec2 way = (q.xy / q.w - p.xy / p.w) / vec2(shape, 1.); float l = length(way); way = l > 1e-5 ? way / l : vec2(0., 1.);
          float dots = ${DROP_METRES} * lens * tall * .5 / z, wide = max(dots, 1.8); r.xy += vec2(-way.y * shape, way.x) * end.x * wide / tall * r.w; gl_Position = r;
          vec3 lamp = texture(lTown, vec3((w.xz - lMap.xy) * lMap.zw, 3.)).rgb; float high = max(w.y - 4., 0.) / 4.5;
          c.rgb = mix(vec3(.8, .84, .88), vec3(.24, .27, .32) + lamp * lamp * lAir.y * 8. / (1. + high * high), night);
          c.a = .6 * min(1., dots / wide) * smoothstep(17., 5., z) * smoothstep(.3, 2., near) * smoothstep(.1, .8, wet);
        }`,
      fragmentShader: `varying vec2 v; varying vec4 c;
        void main() {
          float k = c.a * (1. - v.x * v.x) * smoothstep(0., .15, v.y) * smoothstep(1., .55, v.y); if (k < .004) discard;
          #ifdef MANY_OUT
          pc_face = vec4(0., 0., -1., 1.);
          #endif
          gl_FragColor = vec4(c.rgb, k);
        }`,
    }));
    this.frustumCulled = false; this.renderOrder = 20; this.eye = null;
  }
  /** Keep precipitation independent of the dry lighting used to draw an interior and its terrace. */
  set intensity(wet) {
    this.material.uniforms.wet.value = wet;
    this.visible = wet > .1;
  }
  /** Mask a tunnel between the centre and two side midpoints, or clear the mask with no arguments. */
  shelter(m, a, b) {
    this.cover(m ? [[m, a, b]] : [], true, 0);
  }
  /** Only the owner can withdraw a set of roofs. Enclosed rooms come first, then open canopies. */
  cover(roofs, active, enclosed = roofs.length) {
    if (active ? this.building === roofs : this.building !== roofs) return;
    if (roofs.length > ROOFS) throw RangeError('Too many rain shelters');
    const { roof, over, roofCount } = this.material.uniforms;
    this.building = active ? roofs : null;
    this.enclosed = active ? enclosed : 0;
    roofCount.value = active ? roofs.length : 0;
    if (!active) return;
    for (const [i, [[x, z, top = 1e6, taper = 0], u, v]] of roofs.entries()) {
      const axis = ([px, pz]) => {
        const dx = px - x, dz = pz - z, d = dx * dx + dz * dz;
        return [dx / d, dz / d];
      };
      over.value[i].set(x, z, top, taper);
      roof.value[i].set(...axis(u), ...axis(v));
    }
  }
  /** Test the listener before the renderer lifts the camera to its true elevation. */
  indoors(camera) {
    if (!this.layers.test(camera.layers)) return true;
    if (!this.enclosed) return false;
    const { roof, over } = this.material.uniforms, { x, y, z } = camera.position;
    const eye = y + under(camera);
    for (let i = 0; i < this.enclosed; i++) {
      const r = roof.value[i], centre = over.value[i];
      if (eye >= centre.z) continue;
      const dx = x - centre.x, dz = z - centre.y;
      const u = dx * r.x + dz * r.y, v = dx * r.z + dz * r.w;
      if (Math.abs(v) < 1 && u > -1 && u + centre.w * (v + 1) < 1) return true;
    }
    return false;
  }
  /** Notes how fast the eye moves. A leap to another place does not count as a movement. */
  follow(eye, dt) {
    const go = this.material.uniforms.go.value, to = this.step ??= new THREE.Vector3(); if (!(dt > 0)) return;
    if (this.eye) to.copy(eye).sub(this.eye).divideScalar(dt); else { to.set(0, 0, 0); this.eye = new THREE.Vector3(); }
    if (to.length() > FASTEST_EYE) to.copy(go); this.eye.copy(eye); for (const k of ['x', 'y', 'z']) go[k] = damp(go[k], to[k], 14, dt);
  }
}
