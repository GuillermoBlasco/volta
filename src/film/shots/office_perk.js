// Office three of three in the shot `offices`: Perk. The camera, the man and his place are those of OFFICE; only the room and its people are named here.
import { OFFICE } from './office_same.js';
export default OFFICE('perk', {
  sign: { at: [-0.3, 1.72, -4.02] },
  look: { window: 'tall', props: ['plant_wall', 'lockers', 'phone_booth'] },
  people: [
    { id: 'qid-rosa', at: [-.44, -.96], yaw: 172, squint: -.5, look: [[0, [-.4, .8, -.3]], [1.34, 'him']], smile: [[1.3, .1], [1.6, .8]], tilt: [[1.3, 0], [1.6, .14]], L: [[0, 'desk']], R: [[0, 'chin']] },
    { id: 'seq-ines', at: [.40, -.95], yaw: 188, squint: -.5, look: [[0, [.5, .8, -.3]], [1.46, 'him']], brow: [[1.4, 0], [1.7, 1]], jaw: [[1.4, 0], [1.7, .25]], L: [[0, 'desk']], R: [[0, 'pen']] }],
});
