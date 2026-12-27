/** The film of the port. eye and target are paths in world metres (x east, y up, z south), fov in degrees along the shot. */
export const SHOTS = [
  { name: 'arrival', hour: 'golden', seconds: 7, eye: [[1720, 120, 2650], [1560, 85, 2150], [1440, 60, 1750]], target: [[1400, 0, 1500], [1330, 0, 1200], [1290, 5, 900]], fov: [50, 48] },
  { name: 'sterns', hour: 'noon', seconds: 7, eye: [[1418, 1.8, 1010], [1402, 1.9, 1085], [1392, 2.1, 1160]], target: [[1330, 4, 1120], [1310, 5, 1190], [1290, 5, 1260]], fov: [52, 50] },
  { name: 'masts', hour: 'noon', seconds: 6, eye: [[1135, 1.5, 1010], [1120, 5, 985], [1110, 12, 955]], target: [[1060, 6, 940], [1040, 8, 900], [1020, 6, 860]], fov: [54, 50] },
  { name: 'palau', hour: 'golden', seconds: 6, eye: [[1230, 2.2, 880], [1250, 2.6, 850]], target: [[1340, 8, 690], [1345, 9, 685]], fov: [46, 40] },
  { name: 'vela', hour: 'golden', seconds: 7, eye: [[1560, 5, 2240], [1530, 7, 2320], [1490, 10, 2420]], target: [[1490, 5, 2420], [1560, 18, 2180], [1650, 35, 2060]], fov: [54, 52] },
  { name: 'night', hour: 'night', seconds: 7, eye: [[1200, 3, 1230], [1235, 4, 1190], [1270, 6, 1150]], target: [[1400, 5, 1080], [1400, 6, 1040], [1390, 8, 1000]], fov: [50, 46] },
];
