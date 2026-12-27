/** The film of the port. eye and target are paths in world metres (x east, y up, z south), fov in degrees along the shot. */
export const SHOTS = [
  { name: 'arrival', hour: 'golden', seconds: 8, eye: [[1830, 135, 2950], [1650, 100, 2480], [1520, 80, 2050]], target: [[1500, 0, 2150], [1420, 0, 1650], [1310, 0, 1120]], fov: [50, 47] },
  { name: 'vela', hour: 'golden', seconds: 6, eye: [[1601, 2.4, 2272], [1580, 2.6, 2318], [1560, 3.2, 2362]], target: [[1522, 4, 2420], [1500, 6, 2475], [1486, 8, 2520]], fov: [56, 52] },
  { name: 'club', hour: 'noon', seconds: 6, eye: [[903, 1.8, 984], [915, 2.6, 1004], [930, 4.6, 1026]], target: [[985, 5, 1075], [998, 7, 1088], [1012, 8, 1104]], fov: [54, 50] },
  { name: 'schooner', hour: 'noon', seconds: 5, eye: [[784, 2, 1118], [792, 3.4, 1104]], target: [[822, 11, 1180], [826, 14, 1186]], fov: [58, 56] },
  { name: 'flagship', hour: 'noon', seconds: 7, eye: [[1334, 2.2, 900], [1326, 3, 960], [1322, 4.2, 1030]], target: [[1246, 9, 1020], [1245, 10, 1036], [1246, 11, 1052]], fov: [50, 54] },
  { name: 'sterns', hour: 'golden', seconds: 7, eye: [[1438, 1.8, 1098], [1432, 1.8, 1130], [1427, 1.9, 1160]], target: [[1402, 6, 1172], [1394, 6, 1206], [1384, 6, 1236]], fov: [58, 54] },
  { name: 'palau', hour: 'golden', seconds: 6, eye: [[1226, 2, 852], [1240, 2.6, 826]], target: [[1322, 7, 690], [1326, 8, 688]], fov: [46, 40] },
  { name: 'blue', hour: 'night', seconds: 7, eye: [[1441, 1.8, 1086], [1434, 1.9, 1108], [1428, 2.1, 1130]], target: [[1394, 5, 1170], [1386, 5, 1192], [1378, 6, 1216]], fov: [60, 56] },
  { name: 'goodnight', hour: 'night', seconds: 7, eye: [[1290, 3, 1140], [1296, 9, 1165], [1304, 22, 1200]], target: [[1270, 8, 1020], [1270, 8, 980], [1275, 8, 930]], fov: [52, 50] },
];
