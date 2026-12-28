// The inside of the Sagrada Familia as a stage of the film: the stone and the light of src/inside, at an hour of the film's own. Places are those of the temple's frame (docs/INSIDE.md): x along the nave to the Glory front, -z Nativity, +z Passion, 0,0 under the tower of Jesus, y 0 the floor.
import * as THREE from 'three';
import { aloof } from '../land.js';
import { room } from '../inside/room.js';
import { TempleLight, lookAt } from '../inside/light.js';
import { alone } from './office.js';
import { BEAT } from './which.js';

/** S.play: { hour: the moment, as in a date, to: another one, to which the sun goes on evenly while the shot lasts, look: what the film develops otherwise }. The eye of the temple's light is kept as it is at that hour; `ev` of the shot comes on top. */
export async function temple(L, S) {
  const back = alone(), R = room(), scene = new THREE.Scene(), ms = Date.parse(S.play.hour); await R.ready; R.group.traverse(o => { for (const m of [].concat(o.material || [])) if (m.landKind !== 3) aloof(m); });
  const light = new TempleLight(L.renderer, R, { sheetSize: 4096 }); for (const step of light.steps(ms)) await step; light.eyeAt = 1; scene.add(R.group, light.group); light.update(ms, { dt: 0 });
  const F = L.finish, was = F.paint, open = light.exposure; S.look = { ...lookAt(light.now), ...S.play.look };
  F.paint = (r, s, c) => { light.swap(); try { r.render(s, c); } finally { light.swap(); } };
  const end = S.play.to ? Date.parse(S.play.to) : ms, long = S.beats * BEAT, set = { scene, open };
  const arrange = (t, camera, sliver) => { if (end === ms || sliver > 0) return; light.set(ms + (end - ms) * t / long); light.field.at = 0; light.field.run(); light.cast(); light.people(true); set.open = light.exposure; };
  return Object.assign(set, { dispose() { F.paint = was; light.dispose(); R.group.traverse(o => { o.geometry?.dispose(); }); scene.clear(); back(); }, arrange });
}
