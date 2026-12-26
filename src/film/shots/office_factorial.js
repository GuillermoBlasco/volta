// Office two of three in the shot `offices`: Factorial. The camera, the man and his place are those of OFFICE; only the room and its people are named here.
import { OFFICE } from './office_same.js';
export default OFFICE('factorial', {
  sign: { at: [-0.3, 1.72, -4.36] },
  look: { wall: { kind: 'colour', color: '#8e2233' }, props: ['sofa', 'phone_booth'] },
  people: [
    { id: 'recep_woman', at: [-.44, -.96], yaw: 172, squint: -.5, look: [[0, [-.4, .8, -.3]], [.74, 'him']], smile: [[.7, .2], [1.0, 1]], brow: [[.7, 0], [1, .5]], L: [[0, 'desk']], R: [[0, 'open']] },
    { id: 'eng_man', at: [.40, -.95], yaw: 188, squint: -.5, look: [[0, [.5, .8, -.3]], [.86, 'bird']], brow: [[.8, 0], [1.1, 1]], jaw: [[.8, 0], [1.15, .35]], L: [[0, 'desk']], R: [[0, 'desk']] }],
});
