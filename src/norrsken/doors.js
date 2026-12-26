import * as THREE from 'three';
import { revolve } from './entrance.js';
import { box, dark, metal, nameplate, pane, wings } from './front.js';
import { LIFTS, level } from './plan.js';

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
  for (const [id, l] of house.levels) {
    if (level(id).hidden) continue;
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
