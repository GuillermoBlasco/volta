/**
 * The shots of the film of the races. A shot is
 * id, sec: its name and its length; race: one of src/drive/race/places.js; warm: seconds that pass before it, unseen;
 * at, s, kmh: where the player's car starts, in metres along the course and to the right of the line, and how fast; or red: seconds of the red light, below nought, for a shot on the grid;
 * cars: the rivals, each as [metres ahead, metres right of the line, km/h, skill]; time: what the clock of the race says at the start; traffic: how much, 0 to 1;
 * hud: with the display of the game; page: nothing but the page, for the map; css: the size of the window for it; view: one of the driver's own views;
 * cam: [kind, options] of a camera of its own, a method of Stage; hands(t, h, stage): what the player's hands do otherwise than the pilot; cues: [second, what to do]; each, go: on every picture, and once at the start.
 */
const boost = from => t => t >= from ? { boost: true, go: 1, brake: 0 } : {};
const soft = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, between = (a, b, k) => a + (b - a) * k;

const ARROW = '<svg width="34" height="44" viewBox="0 0 17 22"><path d="M1 1v16.5l4.2-3.9 2.9 6.7 2.9-1.3-2.9-6.500h5.900z" fill="#fff" stroke="#111" stroke-width="1.300" stroke-linejoin="round"/></svg>';
const MAP = '.gps-map :is(.gps-kinds, .gps-foot, .gps-tip, .gps-find, .gps-back) { display: none !important } .gps-card { transform: scale(1.3); transform-origin: left bottom } #arrow { position: fixed; left: 0; top: 0; z-index: 99; filter: drop-shadow(0 3px 5px #0008); transform-origin: 3px 3px } .pulse { position: fixed; left: 0; top: 0; width: 60px; height: 60px; margin: -30px 0 0 -30px; border: 4px solid #ff9d00; border-radius: 50%; box-shadow: 0 0 14px #ff9d0088, inset 0 0 14px #ff9d0088; z-index: 98; opacity: 0 }';
/** The hand on the map: [second, what it is at]. It chooses at PICK and starts at START. */
const HAND = [[0, 'rest'], [.55, 'granvia'], [.75, 'granvia'], [1.2, 'sagrada'], [1.4, 'sagrada'], [1.9, 'platja'], [2.9, 'platja'], [3.8, 'start'], [9, 'start']], PICK = 2.1, START = 4.4, GOAL = 'platja';
const add = (name, html = '') => { const e = document.createElement('div'); e.className = name === 'arrow' ? '' : name; if (name === 'arrow') e.id = name; e.innerHTML = html; document.body.append(e); return e; };

function lay(stage) {
  const B = stage.D.gps().big, P = stage.R.places, middle = k => { const v = P.map(p => p[k]); return (Math.min(...v) + Math.max(...v)) / 2; };
  stage.wide = [middle('x'), middle('z') - 40]; stage.arrow = add('arrow', ARROW); stage.rings = P.map(() => add('pulse'));
  Object.assign(B, { x: stage.wide[0], z: stage.wide[1], k: .178, to: null, v: [0, 0], dirty: true }); B.gps.night = true; B.pick(null);
}
function choose(t, stage) {
  const B = stage.D.gps().big, sign = id => B.gps.blips.get('race ' + id), goal = sign(GOAL), k = soft(PICK - .1, 3.6, t), W = innerWidth, H = innerHeight;
  Object.assign(B, { to: null, k: Math.exp(between(Math.log(.178 + .006 * Math.max(0, t)), Math.log(.62), k)), x: between(stage.wide[0], goal.x + 260, k), z: between(stage.wide[1], goal.z + 170, k), dirty: true }); B.gps.night = true;
  const spot = what => { if (what === 'rest') return [W * .7, H * .8]; if (what === 'start') { const q = document.querySelector('.gps-card button.main')?.getBoundingClientRect(); return q ? [q.left + q.width * .62, q.top + q.height * .6] : spot(GOAL); } const b = sign(what); return [(b.x - B.x) * B.k + W / 2, (b.z - B.z) * B.k + H / 2]; };
  const i = Math.max(1, HAND.findIndex(q => q[0] > t)), [t0, from] = HAND[i - 1], [t1, to] = HAND[i], u = soft(t0, t1, t), a = spot(from), b = spot(to), at = [between(a[0], b[0], u), between(a[1], b[1], u)], press = Math.max(0, 1 - Math.abs(t - PICK) / .1, 1 - Math.abs(t - START) / .1);
  stage.arrow.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) scale(${(1 - .22 * press).toFixed(3)})`; B.over(...t < 2.9 ? at : spot(GOAL));
  stage.rings.forEach((ring, n) => { const { id } = stage.R.places[n].race, age = t < PICK ? (t - .08 - n * .1) / .85 : id === GOAL ? (t - PICK) / .7 : 9, v = age < 0 ? 1 : t < PICK || age < 2 ? age % 1 : 1, [x, y] = spot(id); ring.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(.35 + .75 * (1 - (1 - v) ** 2)).toFixed(3)})`; ring.style.opacity = age < 0 ? 0 : (1 - v) ** .8; });
}

export const SHOTS = [
  { id: 'hook1', race: 'platja', at: 250, s: 0, kmh: 150, warm: .8, sec: 1.2, traffic: 0, cars: [[14, -2.4, 128], [30, 1.8, 146], [-14, 1.5, 150]], hands: boost(-.5), cam: ['with', { eye: [[-1.5, .42, -4.3], [-1.35, .42, -3.5]], at: [[1.0, .7, 6], [1.0, .7, 6]], lens: [58, 66], shake: .02 }] },
  { id: 'hook2', race: 'platja', at: 1252, s: 0, kmh: 150, warm: .8, sec: 1.2, traffic: 0, cars: [[-9, 1.4, 152], [-19, -1.4, 152], [-28, 1.2, 152]], cam: ['side', { m: 1318, s: 5.2, up: .5, lens: [30, 44], lead: .04, shake: .05 }] },
  { id: 'hit', race: 'platja', at: 330, s: 0, kmh: 158, warm: .4, sec: 2.0, traffic: 0, prefer: 0, cars: [[9, -1.1, 104], [40, 1.8, 146], [-18, 1.5, 140]], hands: (t, h) => ({ go: 1, brake: 0, boost: t < .5, steer: t < .9 ? 0 : h.steer, stick: true }), cam: ['with', { eye: [[3.6, .8, 6.4], [3.4, .8, 5.6]], at: [[-.7, .7, 1.2], [-.7, .7, .6]], lens: [48, 46], shake: .02, loose: 4 }] },
  { id: 'map', css: [1280, 720], page: true, hud: true, sec: 4.8, warm: .8, map: { from: [41.3809, 2.1735, 60], style: MAP }, go: lay, each: choose,
    cues: [[PICK, stage => { const B = stage.D.gps().big; B.pick(B.gps.blips.get('race ' + GOAL)); }], [START, () => { document.querySelector('.gps-card button.main').style.filter = 'brightness(1.6)'; }]] },
  { id: 'grid', race: 'platja', sec: 1.8, warm: .5, red: -7, cam: ['with', { eye: [[-1.75, .5, -7], [-1.75, .55, .6]], at: [[-1.75, .75, 6], [-1.5, .8, 24]], lens: [54, 46], shake: 0, level: true }] },
  { id: 'hub', race: 'platja', sec: 1, warm: .5, red: -5.6, cam: ['with', { eye: [[1.95, .4, 3.05], [1.8, .37, 2.75]], at: [[.8, .43, 1.15], [.8, .42, 1.2]], lens: [33, 30], shake: 0 }] },
  { id: 'lamps', race: 'platja', sec: 1, warm: .5, red: -4.7, cam: ['with', { eye: [[1.7, .6, 4.5], [1.05, .56, 4.75]], at: [[.42, .62, 2], [.3, .62, 2]], lens: [32, 29], shake: 0 }] },
  { id: 'go', race: 'platja', sec: 4.4, warm: .5, red: -1.8, hud: true, hands: (t, h) => t > .3 && t < 1.8 ? { go: 1 } : t > 2.4 ? { boost: true, go: 1 } : {} },
  { id: 'chase1', race: 'platja', at: 330, s: 0, kmh: 150, warm: 1.2, time: 11.2, sec: 3.2, hud: true, traffic: .35, cars: [[60, 1.6, 132], [16, 1.7, 124], [30, -1.6, 124], [46, 1.6, 130], [-14, 1.6, 130], [-26, -1.5, 130], [92, 0, 136]] },
  { id: 'turn', race: 'platja', at: 640, s: 0, kmh: 132, skill: 1.12, warm: .8, time: 21.4, sec: 4.2, hud: true, traffic: 0, cars: [[150, 0, 100], [92, 1.4, 96], [170, 0, 100], [-22, 1.6, 124], [-36, -1.5, 120], [-50, 0, 120], [190, 0, 100]] },
  { id: 'seat', race: 'platja', at: 1240, s: 0, kmh: 150, warm: .8, time: 43.7, sec: 2.4, hud: true, view: 'seat', traffic: 0, cars: [[13, 2.2, 122], [27, -2.2, 126], [50, 1.4, 130], [-16, 0, 130]], prefer: 0 },
  { id: 'bonnet', race: 'platja', at: 1960, s: 1.2, kmh: 138, warm: .8, time: 66.1, sec: 3.0, hud: true, view: 'bonnet', traffic: 0, cars: [[22, -2.2, 124], [40, -1.8, 128], [-16, 0, 130]], hands: (t, h, stage) => ({ go: 1, brake: 0, boost: t > .3, ...stage.aim(1.6) }) },
  { id: 'drone', race: 'platja', at: 776, s: 0, kmh: 66, warm: .7, sec: 2.6, traffic: 0, cars: [[13, 1.2, 68], [-12, -1.2, 66], [-24, 1.2, 66], [30, 0, 72], [-38, 0, 66]], cam: ['with', { eye: [[7, 9, 24], [3, 12, 29]], at: [[-2, 0, -14], [-2, 0, -14]], lens: [46, 46], shake: .01, loose: 2 }] },
  { id: 'round', race: 'platja', at: 2238, s: 0, kmh: 62, warm: .6, time: 74.2, sec: 3.0, hud: true, traffic: 0, cars: [[13, 1.2, 62], [-11, 0, 60], [-24, 0, 60]] },
  { id: 'slowx', race: 'platja', at: 2868, s: -3, kmh: 150, warm: .6, sec: 4.0, traffic: 0, cars: [[19, -.5, 104], [22.5, -5.6, 104], [-40, -3, 100]], hands: (t, h, stage) => ({ brake: 0, go: 1, ...stage.aim(-3) }), cues: [[.4, stage => stage.D.boost.toggle()], [2.9, stage => stage.D.boost.toggle()]], cam: ['with', { eye: [[-.2, 1.15, 9.5], [.4, .7, 6.2]], at: [[0, .7, -2], [0, .7, -2]], lens: [44, 40], shake: .008 }] },
  { id: 'boost', race: 'platja', at: 3000, s: 0, kmh: 132, warm: .6, time: 105, sec: 3.2, hud: true, traffic: 0, prefer: 0, cars: [[24, 1.9, 120], [-12, 0, 124], [-26, 0, 124]], hands: boost(.3) },
  { id: 'finish', race: 'platja', at: 3204, s: .4, kmh: 72, warm: .3, time: 113.4, sec: 9.5, skill: 1.1, hud: true, traffic: 0, cars: [[10, 1.4, 64, .8], [-15, 0, 60], [-28, 0, 60]], hands: (t, h, stage) => stage.R.state === 'go' && stage.pilot.line[stage.pilot.i].way > 3246 ? { boost: true, go: 1, brake: 0, ...stage.aim(.1) } : {}, each: (t, stage) => { const { R, D } = stage; if (R.state === 'go' ? R.near < 7 : D.boost.film < 1) D.boost.watch(2); if (R.state !== 'go') D.shots.pilot = null; } },
  { id: 'water', race: 'platja', at: 2325, s: 0, kmh: 62, warm: .8, sec: 5.0, traffic: .3, cars: [[9, 1.2, 62], [-9, -1.2, 62], [-19, 1.2, 64]], cam: ['side', { m: 2390, s: -17, up: 1.1, lens: [42, 42], shake: .01, lag: 5 }] },
];
