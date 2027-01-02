import * as THREE from 'three';
import { box, canvas, merge, paint, rod } from './trap-shapes.js';

/** Half its width along the kerb; how far it reaches back from the road and where its door is, in metres from the edge of the parking lane; how high the door is. */
export const KIOSK = { half: 2.3, back: -5.2, door: -.15, high: 2.35 };
const DARK = 0x0b0c0e, WALL = 0xd9d6cf, DEEP = KIOSK.door - KIOSK.back, MID = (KIOSK.door + KIOSK.back) / 2;
const LOOK = {
  garage: { trim: 0x1457b8, sign: ['#1457b8', '#fff', 'P', 'Aparcament  ·  24 h', 'LLIURE'] },
  workshop: { trim: 0xc23a22, sign: ['#c23a22', '#fff', '', 'TALLER MECÀNIC', 'xapa i pintura'] },
  wash: { trim: 0x1397a8, sign: ['#1397a8', '#fff', '', 'TÚNEL DE RENTAT', 'cotxe net en 3 minuts'] },
};

const sign = ([back, ink, letter, text, small]) => canvas(1024, 224, g => {
  g.fillStyle = back; g.fillRect(0, 0, 1024, 224); g.fillStyle = ink; const x = letter ? 580 : 512; if (letter) { g.fillRect(28, 28, 168, 168); g.fillStyle = back; g.font = '900 160px Helvetica, Arial, sans-serif'; g.fillText(letter, 112, 120); g.fillStyle = ink; }
  g.font = '800 78px Helvetica, Arial, sans-serif'; g.fillText(text, x, 88); if (small === 'LLIURE') { g.fillStyle = '#111'; g.fillRect(x - 170, 140, 340, 62); g.fillStyle = '#43f07a'; g.font = '800 52px Menlo, monospace'; g.fillText(small, x, 173); } else { g.font = '500 46px Helvetica, Arial, sans-serif'; g.fillText(small, x, 168); }
});
/** Ribs of a roller shutter, as grey and darker grey lines. */
const ribs = () => canvas(64, 512, g => { for (let y = 0; y < 512; y += 32) { const s = g.createLinearGradient(0, y, 0, y + 32); s.addColorStop(0, '#dfe2e5'); s.addColorStop(.55, '#a9aeb4'); s.addColorStop(1, '#6d7278'); g.fillStyle = s; g.fillRect(0, y, 64, 32); } });

/** The entrance of a car park, a workshop or a car wash: a house with one door towards the road, whose shutter rolls up. kind: a name out of LOOK. In the frame of kerb.js. */
export class Kiosk {
  constructor(kind) {
    const { half: W, back, door, high } = KIOSK, L = LOOK[kind], home = this.home = new THREE.Group(), tin = paint('kiosk paint', { vertexColors: true, roughness: .7 }); this.kind = kind; this.open = 1; this.want = 1; this.t = 0;
    const shell = merge([box(.22, 3.1, DEEP, -W + .11, 1.55, MID, WALL), box(.22, 3.1, DEEP, W - .11, 1.55, MID, WALL), box(W * 2, 3.1, .2, 0, 1.55, back + .1, WALL), box(W * 2, .2, DEEP, 0, 3.1, MID, WALL), box(W * 2 + .04, .78, DEEP + .04, 0, 2.72, MID, L.trim), box(W * 2 - .44, .02, DEEP - .2, 0, .02, MID, 0x2a2b2d), box(W * 2 - .46, 2.9, .04, 0, 1.5, back + .24, DARK), box(.04, 2.9, DEEP - .3, -W + .25, 1.5, MID, DARK), box(.04, 2.9, DEEP - .3, W - .25, 1.5, MID, DARK), box(W * 2 - .46, .04, DEEP - .3, 0, 2.96, MID, DARK), rod(.05, W * 2 - .5, 0, high - .06, door + .06, 0xd8322a, 'x'), rod(.055, .5, -.8, high - .06, door + .06, 0xffffff, 'x'), rod(.055, .5, .8, high - .06, door + .06, 0xffffff, 'x')]);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - .2, .68), new THREE.MeshStandardMaterial({ map: sign(L.sign), roughness: .5 })), ribbed = new THREE.MeshStandardMaterial({ map: ribs(), roughness: .45, metalness: .3 }); board.position.set(0, 2.72, door + .06); board.material.name = 'kiosk sign'; ribbed.name = 'kiosk shutter';
    this.shutter = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - .44, high).translate(0, -high / 2, 0), ribbed); this.shutter.position.set(0, high, door - .04); home.add(new THREE.Mesh(shell, tin), board, this.shutter);
    if (kind === 'wash') { const fluff = paint('kiosk brush', { vertexColors: true, roughness: 1 }), brush = merge(Array.from({ length: 9 }, (_, i) => box(.9, 2.1, .1, 0, 0, 0, i % 2 ? 0x2b66d8 : 0xe8457c).map((g, k) => k ? g : g.clone().rotateY(i * Math.PI / 9)))); this.brushes = [-W + .75, W - .75].map(x => { const m = new THREE.Mesh(brush, fluff); m.position.set(x, 1.12, door - .8); home.add(m); return m; }); }
    for (const m of home.children) m.castShadow = m.receiveShadow = true; this.step(0);
  }
  /** Rolls the shutter towards what is wanted: 1 up, 0 down. */
  step(dt) {
    const d = this.want - this.open; this.open += Math.sign(d) * Math.min(Math.abs(d), dt * 1.5); this.shutter.visible = this.open < .97; this.shutter.scale.y = Math.max(.02, 1 - this.open); this.shutter.material.map.repeat?.set(1, Math.max(.05, 1 - this.open));
    if (this.brushes) { this.t += dt * (this.busy ? 14 : 1.2); this.brushes.forEach((b, i) => b.rotation.y = this.t * (i ? 1 : -1)); }
  }
  free() { for (const m of this.home.children) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
}
