// What the shot `window` needs beside the girl: her right arm with the bones of the hand, and the grandmother asleep beside her. Arm and clothes grow from the MakeHuman base (CC0) with the tools of tools/people, the old head from the scans of ICT-FaceKit Light (MIT); tools/blender/window.py draws them.
//   node tools/blender/window_export.mjs [folder, work/window]        metres, y up, facing -z; .f are 32 bit floats, .i integers
import fs from 'node:fs'; import path from 'node:path'; 
import * as GA from '../people/garments.mjs'; import * as HA from '../people/hair.mjs'; import * as EX from '../people/extras.mjs'; import { V } from '../people/geo.mjs'; import { BASE, MH, body } from '../people/mh.mjs';
import iaia from '../people/cast/film-iaia.mjs';
const DIR = process.argv[2] || 'work/window'; fs.mkdirSync(DIR, { recursive: true }); const F = (n, a) => fs.writeFileSync(path.join(DIR, n + '.f'), Float32Array.from(a)), I = (n, a) => fs.writeFileSync(path.join(DIR, n + '.i'), Int32Array.from(a));

// ---------- the arm of a child of 1.24 m, as the base mesh holds it
{
  const v = body({ male: 0, age: 7.5, muscle: .4, weight: .52, cup: 0, ideal: 0 }); let h = 0; for (let i = 0; i < 13380; i++) h = Math.max(h, v[i * 3 + 1]); for (let i = 0; i < v.length; i++) v[i] *= 1.24 / h;
  const W = JSON.parse(fs.readFileSync(path.join(MH, 'rigs/standard/weights.default.json'))).weights, P = i => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], joint = n => { const L = [...new Set(BASE.groups['joint-r-' + n].flat().map(c => c[0]))]; return L.map(P).reduce((a, b) => V.add(a, b)).map(x => x / L.length); };
  const names = ['lowerarm', 'hand', ...[1, 2, 3, 4, 5].flatMap(f => [1, 2, 3].map(k => `finger${f}-${k}`))], from = n => (n.startsWith('lowerarm') ? 0 : n.startsWith('wrist') || n.startsWith('metacarpal') ? 1 : names.indexOf(n)), w = new Map();
  for (const [bone, L] of Object.entries(W)) { if (!bone.endsWith('.R')) continue; const b = from(bone.slice(0, -2)); if (b < 0) continue; for (const [i, x] of L) { if (!w.has(i)) w.set(i, new Array(names.length).fill(0)); w.get(i)[b] += x; } }
  const quads = BASE.groups.body.filter(q => q.every(c => w.has(c[0]) && w.get(c[0]).reduce((a, b) => a + b, 0) > .5)), ids = [...new Set(quads.flat().map(c => c[0]))], to = new Map(ids.map((i, k) => [i, k]));
  F('hand_p', ids.flatMap(P)); F('hand_w', ids.flatMap(i => { const a = w.get(i), s = a.reduce((x, y) => x + y, 0); return a.map(x => x / s); })); I('hand_q', quads.flatMap(q => q.map(c => to.get(c[0]))));
  fs.writeFileSync(path.join(DIR, 'hand.json'), JSON.stringify({ names, elbow: joint('elbow'), wrist: joint('hand'), fingers: [1, 2, 3, 4, 5].map(f => [1, 2, 3, 4].map(k => joint(`finger-${f}-${k}`))) })); console.log('hand', ids.length, 'points');
}

// ---------- the grandmother: a scanned head (ICT-FaceKit Light, MIT) with closed lids; coat, blouse and scarf from the MakeHuman body
{
  const ICT = process.env.ICT || 'work/faces-lab/src/ict/FaceXModel', SKIN = 11248, rows = f => fs.readFileSync(path.join(ICT, f), 'utf8').split('\n'), points = f => { const o = []; for (const l of rows(f + '.obj')) if (l.startsWith('v ')) o.push(...l.trim().split(/\s+/).slice(1, 4).map(Number)); return o; }; // SKIN: points of face, head and neck
  const SHAPE = [2.632, 0.046, 1.812, -1.068, 0.611, 0.982, -1.718, -0.216, 0.627, 2.261, -0.309, 0.842, -0.531, 0.918, 2.277, 1.385, -1.383, -1.074, -1.365, -0.423, -1.276, 1.958, 0.244, 2.236, 0.077, 0.233, -0.037, 0.39, 0.524, 0.415, -0.462, -0.979, 0.232, 0.961, 0.641, -0.913, 1.021, -0.319, -1.534, 0.079]; // weights of identity000 ...
  const base = points('generic_neutral_mesh'), v = base.slice(), add = (f, k) => { const q = points(f); for (let i = 0; i < v.length; i++) v[i] += (q[i] - base[i]) * k; }; SHAPE.forEach((k, i) => add('identity' + String(i).padStart(3, '0'), k)); for (const [f, k] of [['eyeBlink_L', 1], ['eyeBlink_R', 1], ['jawOpen', .07], ['mouthFrown_L', .25], ['mouthFrown_R', .25]]) add(f, k);
  const quads = rows('generic_neutral_mesh.obj').filter(l => l.startsWith('f ')).map(l => l.trim().split(/\s+/).slice(1).map(c => +c.split('/')[0] - 1)).filter(q => q.length === 4 && Math.max(...q) < SKIN), mid = (a, b) => [0, 1, 2].map(k => { let x = 0; for (let i = a; i < b; i++) x += v[i * 3 + k]; return x / (b - a); }), eyes = [mid(21451, 23021), mid(23021, 24591)];
  F('iaia_p', v.slice(0, SKIN * 3)); I('iaia_q', quads.flat()); const marks = JSON.parse(fs.readFileSync(path.join(ICT, 'vertex_indices.json'))).idx_to_landmark_verts;
  const p = GA.person({ ...iaia, share: {} }), cloth = iaia.wear(p, { ...GA, ...HA, ...EX }).flat(9).filter(Boolean).flatMap(m => m.extra ? [m, ...m.extra] : [m]), slots = {}; for (const c of cloth) { const o = slots[c.slot] ??= { P: [], t: [] }, n = o.P.length / 3; for (const x of c.P) o.P.push(x); for (const i of c.t) o.t.push(i + n); } for (const s of ['jacket', 'top', 'acc2']) { F('iaia_' + s + '_p', slots[s].P); I('iaia_' + s + '_t', slots[s].t); }
  fs.writeFileSync(path.join(DIR, 'iaia.json'), JSON.stringify({ eyes, marks, eyeY: p.H * .935, neck: p.neck, top: p.top })); console.log('iaia', quads.length, 'faces', 'eyes', eyes, 'neck', p.neck, 'top', p.top);
}
