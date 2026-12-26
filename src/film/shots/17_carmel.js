// The day goes, and the lamps of the whole city go on while he rolls to the edge of the Turo de la Rovira: his dark back, and below him everything he still has to do tonight.
/** The trees below the crest are left out: they would stand before the city. */
export const VIEW = [[-756, -3556, 15], [-768, -3566, 14], [-740, -3533, 24], [-718, -3532, 22], [-764, -3538, 24], [-735, -3492, 44], [-700, -3455, 58], [-655, -3405, 66], [-765, -3462, 48], [-692, -3515, 26], [-610, -3340, 70], [-700, -3380, 60], [-560, -3440, 60], [-630, -3480, 48], [-745, -3420, 50], [-540, -3370, 60], [-650, -3310, 60]];
export default {
  id: 'carmel', file: '17_carmel', beats: 3, stars: 0, time: [[0, 'sunset'], [1.0, 'blue'], [2.9, 'wish']], ev: [[0, -.1], [1.0, .6], [1.8, .5]], take: 9, haze: .45, lights: 1.8, traffic: 0, leaves: 0, cells: { reach: 3600, max: 130 }, clear: false, centre: [-742, -3552],
  build: [['grade', { con: 1.5, sat: 1.12, cool: 1.1, warm: .6, bloom: .08, key: .42 }], ['prune', VIEW]],
  lead: { who: 'hidden', ride: { pts: [[-756, -3640], [-752, -3612], [-747, -3584], [-743, -3560], [-739, -3545], [-735, -3530]], speed: [[0, 4.6], [1.8, 2.2]], start: 77 }, tray: ['parcel'], wind: .5, stand: [[0, 1], [.7, .5], [1.2, 0]], cadence: 6 },
  key: { p: [3.2, 2.6, 2.4], at: [0, 1.3, 0], k: [[.5, 0], [1.5, 16]], c: 0xffdcc0, angle: .34, reach: 16 },
  cam: { f: 0, hand: .15, keys: [{ t: 0, on: 'lead', p: [-1.1, 1.0, -6.6], look: [.15, 1.35, 4], mm: 30 }, { t: 1.8, on: 'lead', p: [-1.25, 2.1, -4.9], look: [-.35, 1.3, 5], mm: 28 }] },
};
