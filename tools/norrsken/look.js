import * as THREE from 'three';
import { load } from '/src/norrsken/load.js';
import { HOUSE } from '/src/norrsken/skin.js';
import { Finish, LOOK } from '/src/light/finish.js';
import { U } from '/src/data.js';
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(1);
document.body.append(renderer.domElement);
const finish = new Finish(renderer);
finish.resize(innerWidth, innerHeight, 4);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 900),
  HOURS = {
    noon: { day: [1.5, 1.5, 1.5], lamp: 0.75, sun: [2.6, 2.5, 2.3], dir: [0.25, 0.8, -0.55], sky: [0.75, 0.95, 1.25] },
    golden: { day: [0.75, 0.72, 0.74], lamp: 0.95, sun: [5.2, 3.3, 1.6], dir: [0.35, 0.32, 0.88], sky: [0.85, 0.75, 0.75] },
    night: { day: [0.03, 0.035, 0.06], lamp: 1.1, sun: [0, 0, 0], dir: [0, 1, 0], sky: [0.02, 0.03, 0.07] },
  };
const cubeOf = sky => {
  const c = new Float32Array(4 * 4 * 4 * 6),
    F = [];
  for (let f = 0; f < 6; f++) {
    const d = new Uint16Array(4 * 4 * 4);
    for (let i = 0; i < 16; i++) {
      const up = f === 2 ? 1 : f === 3 ? 0 : i < 8 ? 1 : 0;
      [...(up ? sky : sky.map(v => v * 0.4)), 1].forEach((v, k) => {
        d[i * 4 + k] = THREE.DataUtils.toHalfFloat(v);
      });
    }
    F.push(new THREE.DataTexture(d, 4, 4, THREE.RGBAFormat, THREE.HalfFloatType));
  }
  const t = new THREE.CubeTexture(F);
  t.format = THREE.RGBAFormat;
  t.type = THREE.HalfFloatType;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
};
const H = await load(),
  depth = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) }),
  sunCam = new THREE.OrthographicCamera(-60, 60, 60, -60, 1, 260);
scene.add(H.group);
window.house = H;
const outside = new THREE.Mesh(
  new THREE.SphereGeometry(600, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { s: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:
      'varying vec3 d; uniform vec3 s; void main() { float y = normalize(d).y; gl_FragColor = vec4(y > 0. ? mix(s * 1.5, s * vec3(.55, .8, 1.15), smoothstep(0., .5, y)) : s * mix(vec3(.55, .7, .85), vec3(.6, .5, .4), smoothstep(-.02, -.25, y)), 0.); }',
  })
);
scene.add(outside);
window.view = ({ from, at, fov = 66, levels, hour = 'noon' }) => {
  const q = HOURS[hour];
  camera.position.set(...from);
  camera.lookAt(...at);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  for (const [id, L] of H.levels) L.group.visible = !levels || levels.includes(id);
  HOUSE.uEye.value.copy(camera.position);
  HOUSE.uDay.value.set(...q.day);
  HOUSE.uLamp.value = q.lamp;
  HOUSE.uGlow.value = 1.1;
  HOUSE.uSunC.value.set(...q.sun);
  HOUSE.uSun.value.set(...q.dir).normalize();
  HOUSE.tRoom.value?.dispose();
  HOUSE.tRoom.value = cubeOf(q.sky.map(v => v * 0.6));
  outside.material.uniforms.s.value.set(...q.sky);
  outside.position.copy(camera.position);
  const s = HOUSE.uSun.value;
  sunCam.position.set(50, 5, 14).addScaledVector(s, 120);
  sunCam.lookAt(50, 5, 14);
  sunCam.updateMatrixWorld();
  sunCam.updateProjectionMatrix();
  const vis = [...H.levels.values()].map(L => L.group.visible);
  for (const L of H.levels.values()) L.group.visible = true;
  const hid = [];
  H.group.traverse(o => {
    if (o.name === 'glass' && o.visible) {
      o.visible = false;
      hid.push(o);
    }
  });
  outside.visible = false;
  HOUSE.uShadeOn.value = 0;
  HOUSE.tShade.value = null;
  renderer.setRenderTarget(depth);
  renderer.clear();
  renderer.render(scene, sunCam);
  renderer.setRenderTarget(null);
  outside.visible = true;
  for (const o of hid) o.visible = true;
  [...H.levels.values()].forEach((L, i) => {
    L.group.visible = vis[i];
  });
  HOUSE.tShade.value = depth.depthTexture;
  HOUSE.uShadeOn.value = q.sun[0] > 0 ? 1 : 0;
  HOUSE.uShade.value
    .makeTranslation(0.5, 0.5, 0.5)
    .multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5))
    .multiply(sunCam.projectionMatrix)
    .multiply(sunCam.matrixWorldInverse);
  Object.assign(LOOK, { con: 1.12, sat: 1.05, cool: 0, warm: 0.05, bloom: 0.06 });
  renderer.info.autoReset = false;
  renderer.info.reset();
  finish.fresh = true;
  U.uWet.value = 0.5;
  finish.render(scene, camera, 1);
  return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
};
window.ready = true;
