import * as THREE from 'three';
import { FRAME, revolve, toWorld } from './entrance.js';
import { LIFTS } from './plan.js';

const metal = new THREE.MeshStandardMaterial({ color: 0xb9b7ad, roughness: 0.34, metalness: 0.55 });
const dark = new THREE.MeshStandardMaterial({ color: 0x203032, roughness: 0.42, metalness: 0.25 });
const pane = new THREE.MeshStandardMaterial({
  color: 0xc3e7e6,
  roughness: 0.09,
  transparent: true,
  opacity: 0.21,
  depthWrite: false,
  side: THREE.DoubleSide,
});
function mesh(parent, geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const box = (g, m, x, y, z, w, h, d) => mesh(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);

function wings(group, x, z) {
  const rotor = new THREE.Group();
  group.add(rotor);
  rotor.position.set(x, 0, z);
  const r = revolve.r - 0.05;
  mesh(rotor, new THREE.CylinderGeometry(0.065, 0.065, 2.26, 16), metal, 0, 1.14, 0);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (2 * Math.PI * i) / 3;
    rotor.add(arm);
    box(arm, pane, r / 2, 1.13, 0, r, 2.2, 0.016);
    box(arm, metal, r, 1.13, 0, 0.04, 2.23, 0.05);
    for (const h of [0.07, 0.98, 2.2]) box(arm, metal, r / 2, h, 0, r, h === 0.98 ? 0.025 : 0.08, 0.045);
  }
  return rotor;
}

function nameplate(text, width, height, ink = '#fff6db') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 152px Helvetica, Arial, sans-serif';
  g.fillText(text, 512, 132, 990);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  m.renderOrder = 8;
  return m;
}

/** Street and interior use separate rotors so the street stays intact when the room is loaded or left. */
export function streetDoor(streets) {
  const group = new THREE.Group(),
    [x, z] = toWorld(revolve.x, revolve.z);
  group.name = 'Norrsken House Barcelona';
  group.position.set(x, streets.height(x, z), z);
  group.rotation.y = -FRAME.yaw;
  const oak = new THREE.MeshStandardMaterial({ color: 0x805337, roughness: 0.8 });
  box(group, dark, 2.8, 1.98, 0.04, 12.35, 3.96, 0.18);
  box(group, metal, 2.8, 3.9, 0.88, 12.5, 0.15, 2.2);
  const window = new THREE.MeshStandardMaterial({ color: 0x233d40, metalness: 0.12, roughness: 0.3 });
  for (let i = 0; i < 7; i++) box(group, window, -2.45 + i * 1.76, 1.74, 0.141, 1.69, 3.43, 0.018);
  box(group, oak, 5.57, 1.17, 0.18, 6.56, 2.33, 0.09);
  for (let i = 0; i < 60; i++) box(group, dark, 2.34 + i * 0.109, 1.17, 0.23, 0.012, 2.34, 0.01);
  box(group, dark, 0, 1.16, 0.19, 2.88, 2.32, 0.03);
  const sign = nameplate('‹norrsken›', 3.65, 1.02);
  sign.position.set(0, 3.2, 0.28);
  group.add(sign);
  const rotor = wings(group, 0, 0.29);
  mesh(group, new THREE.CylinderGeometry(1.54, 1.54, 0.33, 48), metal, 0, 2.44, 0.29);
  mesh(group, new THREE.CylinderGeometry(1.49, 1.49, 0.03, 48), dark, 0, 0.02, 0.29);
  for (const side of [-1, 1]) {
    mesh(group, new THREE.CylinderGeometry(1.45, 1.45, 2.26, 14, 1, true, (side * Math.PI) / 2 - 0.72, 1.44), pane, 0, 1.14, 0.29);
    box(group, metal, side * 1.09, 1.14, 1.245, 0.055, 2.28, 0.055);
  }
  return { group, rotor };
}

export function movingDoors(house, floors) {
  const hall = house.levels.get(0).group;
  const rotor = wings(hall, revolve.x, revolve.z);
  const lanes = floors.gates.map(g => {
    const lamp = new THREE.MeshBasicMaterial({ color: 0xf9aa48 });
    const reader = box(hall, lamp, g.x - 0.49, 1.027, g.z + 0.59, 0.22, 0.024, 0.128);
    const leaf = box(hall, pane.clone(), g.x, 0.69, g.z, 0.04, 0.94, 0.96);
    leaf.material.opacity = 0.54;
    const rail = box(hall, metal, g.x, 1.17, g.z, 0.047, 0.026, 0.96);
    return { g, leaf, rail, reader };
  });
  const lifts = [];
  for (const id of [0, 4]) {
    const group = house.levels.get(id).group,
      y = house.levels.get(id).info.y;
    for (const side of [-1, 1]) {
      box(group, dark, 30.6 + side * 0.43, y + 1.08, 16.12, 0.845, 2.16, 0.08);
      box(group, metal, 30.6 + side * 0.12, y + 1.08, 16.05, 0.035, 0.42, 0.04);
    }
    const sign = nameplate('Stairs', 0.93, 0.26);
    sign.rotation.y = Math.PI;
    sign.position.set(30.6, y + 2.4, 16.06);
    group.add(sign);
  }
  for (const [id, l] of house.levels) {
    if (id === 9) continue;
    for (const lift of LIFTS)
      for (const side of [-1, 1]) {
        const door = box(l.group, metal, lift.x + side * 0.293, l.info.y + 1.1, lift.door - 0.065, 0.574, 2.2, 0.052);
        lifts.push({ id, lift, side, door });
      }
  }
  const access = nameplate('NFC   ›   Lifts   ·   Inner Flow', 3.35, 0.68);
  access.rotation.y = -Math.PI / 2;
  access.position.set(24.11, 2.88, 13.72);
  box(hall, dark, 24.16, 2.88, 13.72, 0.06, 0.62, 3.65);
  hall.add(access);
  return {
    rotor,
    update() {
      for (const { g, leaf, rail, reader } of lanes) {
        leaf.scale.z = rail.scale.z = 1 - g.open;
        leaf.position.z = rail.position.z = g.z + g.open * 0.48;
        reader.material.color.setHex(g.want > 0 ? 0x2def8d : 0xf9aa48);
      }
    },
    open(id, selected, amount) {
      for (const { id: floor, lift, side, door } of lifts)
        if (id === floor && lift === selected) door.position.x = lift.x + side * (0.293 + 0.59 * amount);
    },
  };
}
