import * as THREE from 'three';
import { load } from '/src/norrsken/load.js';
import { Daylight } from '/src/norrsken/daylight.js';
import { HouseFloors } from '/src/norrsken/walk.js';
import { movingDoors } from '/src/norrsken/doors.js';
import { Finish, LOOK } from '/src/light/finish.js';
import { U } from '/src/data.js';
import { DEVELOPED } from '/src/norrsken/skin.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const finish = new Finish(renderer);
finish.resize(innerWidth, innerHeight, 4);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 900);
const house = await load(),
  light = new Daylight(house);
scene.add(house.group);
house.group.add(light.sky);
movingDoors(house, new HouseFloors(house.head.levels, 0));
scene.add(new THREE.HemisphereLight(0xfff4e3, 0x746353, 1.8));
window.house = house;
let last;
window.view = ({ from, at, fov = 66, levels, hour = 'noon', wet = 0 }) => {
  camera.position.set(...from);
  camera.lookAt(...at);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (last !== hour) light.sun(renderer, hour);
  last = hour;
  for (const [id, l] of house.levels) l.group.visible = !levels || levels.includes(id);
  light.set(camera.position, hour, wet);
  Object.assign(LOOK, DEVELOPED);
  renderer.info.autoReset = false;
  renderer.info.reset();
  finish.fresh = true;
  U.uWet.value = 0.5;
  finish.render(scene, camera, 1.15);
  return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
};
window.ready = true;
