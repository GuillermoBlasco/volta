/** Seconds of a beat of the music, and how many beats a shot lasts. Every cut falls on a beat. */
export const BEAT = .6;
/** The closing card stands for the last seconds of the film. Before that it comes in over `fade` seconds. */
export const CARD = { seconds: 4, fade: .8 };
const shot = (name, hour, beats, eye, target, fov, more) => ({ name, hour, beats, seconds: beats * BEAT, eye, target, fov, ...more });

/**
 * The film of Barcelona's sea: a day from the beaches to the harbour, after a first look at the evening.
 * eye and target are ways in world metres (x east, y up, z south), fov in degrees along the shot. blend: seconds in which a shot comes in over the one before.
 * sails: ways of sailing boats. vendors: who walks where on the sand and when they call, [second, seconds]. clock: where the waves stand.
 */
const CUT = [
  shot('open', 'golden', 10, [[2430, 6, 1905], [2404, 7, 1886]], [[1500, 40, 1755], [1500, 38, 1735]], [44, 43], { sails: [{ way: [[2284.5, 1864], [2301, 1736]], v: 3.4 }] }),
  shot('arrival', 'noon', 8, [[1775, 74, 2440], [1690, 64, 2295]], [[1300, 0, 1580], [1255, 0, 1430]], [52, 51], { blend: .6 }),
  shot('surf', 'morning', 6, [[1702.5, .4, 1452], [1704, .5, 1446.5]], [[1738, -1.5, 1340], [1741, -1.5, 1335]], [46], { clock: 300 }),
  shot('towels', 'noon', 6, [[1902, 40, 1012], [1911, 38, 972]], [[1900.5, 0, 1002], [1909.5, 0, 962]], [54]),
  shot('beer', 'noon', 8, [[2001, 1.55, 746], [2002, 1.6, 748]], [[2013, 2.7, 650], [2017, 2.9, 650]], [48], { vendors: [{ role: 'beer', beat: [[1997.2, 734], [1999.6, 742]], calls: [[1.2, 2.1]] }] }),
  shot('breakers', 'noon', 6, [[3143, 2.8, -774], [3131, 2.4, -756]], [[2700, -16, -380], [2620, -14, -230]], [42], { clock: 314.6 }),
  shot('bogatell', 'noon', 6, [[3010, 26, -560], [3046, 27, -616]], [[3110, 0, -740], [3154, 0, -805]], [52]),
  shot('food', 'noon', 8, [[2127, 1.55, 449.5], [2126, 1.6, 448]], [[2174, 4.5, 388], [2175, 4.5, 387]], [47], { vendors: [{ role: 'food', beat: [[2136, 438], [2129.6, 443.5]], calls: [[.9, 2.5]] }] }),
  shot('flagship', 'noon', 6, [[1327, 2.6, 962], [1322, 3.6, 1016]], [[1246, 10, 1032], [1246, 11, 1046]], [52, 53]),
  shot('schooner', 'golden', 8, [[891, 2.4, 1153], [878, 4.2, 1180]], [[825, 11.5, 1185], [810, 14.5, 1195]], [57, 54], { blend: .5 }),
  shot('palau', 'golden', 6, [[1226, 2, 852], [1236, 2.4, 834]], [[1322, 7, 690], [1325, 7.8, 688.6]], [45, 41]),
  shot('sterns', 'blue', 6, [[1434.4, 1.8, 1097], [1431.6, 1.85, 1109.5]], [[1403, 6, 1168], [1397, 6.6, 1180]], [60, 58], { blend: .6 }),
  shot('goodnight', 'blue', 14, [[1756, 4.5, 1794], [1742, 4.6, 1779], [1730, 5, 1766]], [[1580, 30, 2020], [1564, 50, 2004], [1546, 78, 1961]], [54], { settle: .6 }),
];

/** length: seconds to film. A shot that the next one comes in over is filmed on until that one stands alone. */
export const SHOTS = CUT.map((one, i) => ({ ...one, length: one.seconds + (CUT[i + 1]?.blend ?? 0) }));
