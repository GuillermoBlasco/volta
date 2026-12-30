import * as THREE from 'three';
import { U } from '../kit.js';
import { finishes } from './finish.js';
import { studioPlot, stand } from './plot.js';
import { NAME, ROOMS, toPlot } from './site.js';
import { unpack } from './unpack.js';

const SMALL_THINGS_SEEN = 32;

/** Loads patio, hall and office. rest() lets a picture of the game pass. Returns { root, update, dispose } for src/villa/house.js. */
export async function furnish(rest) {
  const shapes = await unpack('./data/linus/workshop.bin'), f = finishes(), root = stand(new THREE.Group()); root.name = NAME; await rest();
  const mesh = (k, m) => { const o = new THREE.Mesh(shapes[k], m); o.name = `${NAME} ${k}`; o.receiveShadow = true; o.castShadow = k === 'big'; root.add(o); return o; };
  const small = mesh('small', f.solid); mesh('big', f.solid); mesh('glass', f.glass); root.updateMatrixWorld(true);
  let lamp = null;
  /** After dark one of the six lamps of the street (src/props.js) comes in with her, or she would be a shadow in a bright patio. */
  const lit = own => {
    const { foot, G } = own, L = own.on ? G.props.pools.at(-1) : null;
    if (lamp && lamp !== L) { lamp.distance = lamp.userData.reach; G.props.last = null; } if (L && lamp !== L) L.userData.reach = L.distance; lamp = L; if (!L) return;
    const cam = G.camera.position, x = cam.x - foot.pos.x, z = cam.z - foot.pos.z, d = Math.hypot(x, z) || 1; L.position.set(foot.pos.x + x / d * 1.1, foot.y + 2.4, foot.pos.z + z / d * 1.1); L.distance = 3.4; L.intensity = 4 * U.uNight.value;
  };
  return {
    root,
    update(dt, camera, own) {
      const [u, w] = toPlot(camera.position.x, camera.position.z), away = Math.hypot(Math.max(0, ROOMS[0] - u, u - ROOMS[1]), Math.max(0, -w, w - ROOMS[3]));
      small.visible = away < SMALL_THINGS_SEEN; if (studioPlot.far) studioPlot.far.visible = false; lit(own);
    },
    dispose() { if (lamp) lamp.distance = lamp.userData.reach; if (studioPlot.far) studioPlot.far.visible = true; root.removeFromParent(); for (const g of Object.values(shapes)) g.dispose(); },
  };
}
