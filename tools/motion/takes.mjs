// What she does in the films of tools/motion/street.mjs. keys: [second, key, true down / false up / nothing: pressed]; at: [lat, lon, yaw]; setup: goes there instead, in the page
export const TAKES = {
  walk: { len: 4, keys: [[0, 'w', true]] },
  run: { len: 4, keys: [[0, 'Shift', true], [0, 'w', true]] },
  jog: { len: 4, keys: [[0, 'w', true], [1, 'Shift', true], [2.4, 'Shift', false]] },
  stop: { len: 4.5, keys: [[0, 'Shift', true], [0, 'w', true], [2, 'w', false], [2, 'Shift', false]] },
  stand: { len: 6, keys: [] },
  hop: { len: 2.6, keys: [[.6, 'Space']] },
  leap: { len: 3.4, keys: [[0, 'Shift', true], [0, 'w', true], [1.5, 'Space']] },
  stroll: { len: 3.6, keys: [[0, 'w', true], [1.4, 'Space']] },
  spin: { len: 4, keys: [[.4, 'd', true], [1.6, 'd', false], [2.4, 'a', true], [3, 'a', false]] },
  bend: { len: 4.5, keys: [[0, 'Shift', true], [0, 'w', true], [1.6, 'd', true], [2.6, 'd', false], [3, 'a', true], [3.8, 'a', false]] },
  back: { len: 3.5, keys: [[.2, 's', true], [2.6, 's', false]] },
  show: { len: 13, keys: [[1, 'w', true], [3.6, 'Shift', true], [6.4, 'Space'], [8.6, 'w', false], [8.6, 'Shift', false], [10.2, 'Space']] },
};
