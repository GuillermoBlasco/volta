import * as THREE from 'three';
import { lift, lower } from '../land.js';
import { Painter, pass, v, v2 } from '../light/pass.js';

/** SIZE: dots along an edge of the cube. LAYER: what the car mirrors is drawn on it. REACH: metres within which houses and trees are mirrored; beyond them the sky begins. AGAIN: seconds between two looks at what stands round the car. */
const SIZE = 256, LAYER = 9, REACH = 420, AGAIN = .7, NEAR = .3, FAR = 3000;
/** The order in which the six faces are drawn, one a picture: the four sides far more often than what is above, and the road below least. */
const TURNS = [0, 5, 1, 4, 2, 0, 5, 1, 4, 3];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), minus = q => q.clone().negate();
/** Where each face looks and what is up in it, so that it lies in the cube as the graphics card reads it. */
const FACES = [[X, minus(Y)], [minus(X), minus(Y)], [Y, Z], [minus(Y), minus(Z)], [Z, minus(Y)], [minus(Z), minus(Y)]];

/** What the shaders read: the cube, with one over the distance in its alpha, from where each face was taken, and how much of it is to be seen (0: off). */
export const AROUND = { cNow: v(null), cAt: v(FACES.map(() => new THREE.Vector3())), cOn: v(0) };

/**
 * carSee(p, R, blur): what is seen from the place p in the direction R, and one over its distance in a (0 is the sky). A face is some pictures old and was taken from elsewhere;
 * because it knows how far away everything in it is, the ray is led to the right spot of it, and the street glides over the paint instead of jumping from face to face.
 */
export const SEE_AROUND = /* glsl */`
uniform samplerCube cNow; uniform vec3 cAt[6]; uniform float cOn;
int faceOf(vec3 d) { vec3 a = abs(d); return a.x >= a.y && a.x >= a.z ? (d.x > 0. ? 0 : 1) : a.y >= a.z ? (d.y > 0. ? 2 : 3) : (d.z > 0. ? 4 : 5); }
vec4 carSee(vec3 p, vec3 R, float blur) {
  float t = 14.; vec3 d = R; vec4 s = vec4(0.);
  for (int i = 0; i < 4; i++) { vec3 o = p - cAt[faceOf(d)]; d = o + R * t; s = textureLod(cNow, d, i < 3 ? max(blur, 1.) : blur); float far = 1. / max(s.a, .0004), b = dot(o, R), q = b * b - dot(o, o) + far * far; t = max(sqrt(max(q, 0.)) - b, .05); }
  return s;
}`;

export class Surroundings {
  /** G: window.LDN. */
  constructor(G) {
    this.G = G; this.turn = 0; this.wait = 0; this.list = []; this.tops = new Set(); this.off = []; this.filled = 0; this.painter = new Painter(G.renderer);
    this.cube = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.eye = new THREE.PerspectiveCamera(90, 1, NEAR, FAR); this.eye.layers.set(LAYER);
    this.copy = pass({ tC: v(null), tD: v(null), nf: v2() }, `uniform sampler2D tC; uniform highp sampler2D tD; uniform vec2 nf;
      void main() { float d = texture2D(tD, u).r; vec3 c = texture2D(tC, u).rgb; if (any(isnan(c)) || any(isinf(c))) c = vec3(0.); vec2 q = u * 2. - 1.; float z = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); gl_FragColor = vec4(clamp(c, 0., 60.), d > .99999 ? 0. : 1. / (z * sqrt(1. + dot(q, q)))); }`);
    this.copy.uniforms.nf.value.set(NEAR, FAR); AROUND.cNow.value = this.cube.texture;
  }
  /** Works on the finer levels only: on Low the car mirrors the drawn street of src/kit.js. */
  get on() { return this.G.finish.level > 0 && this.G.finish.ao; }
  /** Notes what is worth mirroring round x, z: the sky, the walls, the ground, the trees and the halos of the lamps. */
  look(x, z) {
    for (const o of this.list) o.layers.disable(LAYER); this.list.length = 0; this.tops.clear(); const { scene, sky, cells } = this.G, take = (o, top) => { o.layers.enable(LAYER); this.list.push(o); this.tops.add(top); };
    for (const top of scene.children) if (top.isLight || top === sky.dome || /^green:/.test(top.name) && !/:shade$/.test(top.name)) take(top, top);
    for (const c of cells.live.values()) { if (Math.hypot(Math.max(0, Math.abs(c.x - x) - 256), Math.max(0, Math.abs(c.z - z) - 256)) > REACH || !c.group?.parent) continue; const near = Math.abs(c.x - x) < 300 && Math.abs(c.z - z) < 300; c.group.traverse(o => { if (o.isMesh && (o.material.name === 'walls' || near && !o.material.transparent && o.material.isMeshStandardMaterial || o === c.halo)) take(o, c.group); }); }
  }
  /** Once a picture, before the town is drawn: takes the next face from this place, a height over the flat town. */
  step(dt, x, y, z) {
    if (!this.on) { AROUND.cOn.value = this.filled = 0; return; }
    if ((this.wait -= dt) <= 0) { this.wait = AGAIN; this.look(x, z); }
    const far = this.was && Math.hypot(x - this.was[0], z - this.was[1]) > 30; this.was = [x, z]; if (far) this.filled = 0;
    this.take(TURNS[this.turn++ % TURNS.length], x, y, z); this.filled++; AROUND.cOn.value = Math.min(1, Math.max(0, (this.filled - TURNS.length) / 12));
  }
  take(face, x, y, z) {
    const { renderer: r, scene, finish } = this.G, { eye, off } = this, target = r.getRenderTarget(), shade = r.shadowMap, a = shade.autoUpdate, n = shade.needsUpdate, m = scene.matrixWorldAutoUpdate; this.rt ??= finish.alike(SIZE, SIZE, 0);
    const [to, up] = FACES[face]; eye.position.set(x, y, z); eye.up.copy(up); eye.lookAt(x + to.x, y + to.y, z + to.z); const h = lift(eye); AROUND.cAt.value[face].copy(eye.position);
    for (const o of scene.children) if (o.visible && !this.tops.has(o)) { o.visible = false; off.push(o); }
    shade.autoUpdate = shade.needsUpdate = scene.matrixWorldAutoUpdate = false;
    try { r.setRenderTarget(this.rt); r.clear(); r.render(scene, eye); } finally { for (const o of off) o.visible = true; off.length = 0; shade.autoUpdate = a; shade.needsUpdate = n; scene.matrixWorldAutoUpdate = m; lower(eye, h); }
    const c = this.copy.uniforms; c.tC.value = this.rt.texture; c.tD.value = this.rt.depthTexture; this.painter.mesh.material = this.copy; r.setRenderTarget(this.cube, face); r.render(this.painter.scene, this.painter.camera); r.setRenderTarget(target);
  }
}
