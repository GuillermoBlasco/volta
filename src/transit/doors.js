// Every way down from the street, from one small file (tools/transit/doors.mjs): the pavement shows them long before any station is built.
const list = fetch('./data/transit/doors.json').then(r => r.ok ? r.json() : []).catch(() => []); let L = [];
/** { station, x, z, yaw, kind, id, street }: the middle of the stairwell; yaw: the way its steps go down; kind 0 stairs, 1 escalator, 2 lift, 3 and 4 a door on the level (gate.js): x, z the middle of its opening, yaw the way one goes in. */
export const doorsReady = list.then(q => L = q.map(([station, x, z, yaw, kind, id, street]) => ({ station, x, z, yaw: yaw * Math.PI / 180, kind, id, street })));
export const doors = () => L;
/** Entrances that are built as they really stand (special/urquinaona/street.js; the halls under the viaduct of L10: special/clones/viaduct-street.js), so the general model stays away: half width, half length of the opening. */
export const BUILT = { 'E.42401': [2.12, 4.3], 'E.42411': [1.72, 3.65], ...Object.fromEntries(['E.95401', 'E.95402', 'E.95403', 'E.95301', 'E.95302', 'E.95303', 'E.95201', 'E.95202', 'E.95203', 'E.95101', 'E.95102', 'E.95103'].map(id => [id, [1.2, 0]])) };
export const doorsOf = station => L.filter(d => d.station === station);
/** How the model in the street stands for a door: its middle lies .74 m behind that of the well, and it looks up the steps. */
export const BACK = .74, stand = d => ({ x: d.x - Math.sin(d.yaw) * BACK, z: d.z + Math.cos(d.yaw) * BACK, yaw: d.yaw + Math.PI });
export const inCell = (cx, cz) => L.filter(d => Math.floor(d.x / 512) === cx && Math.floor(d.z / 512) === cz);
