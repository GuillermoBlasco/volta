import * as THREE from 'three';
import { CELL, cellOf } from '../../pack.js';
import { lies } from '../../land.js';
import { boxes } from './block.js';

const FUEL = 25, HEIGHT = 31, RANGE = 120;

function roof(cells, x, z) {
  const cx = cellOf(x), cz = cellOf(z), map = cells.live.get(cx + '_' + cz)?.above;
  if (!map) return 0;
  const n = Math.sqrt(map.length / 4), i = Math.floor((x / CELL - cx) * n), j = Math.floor((z / CELL - cz) * n);
  return (map[(j * n + i) * 4 + 3] / 255) ** 2 * cells.light.top;
}

function exposed(chase, target, air) {
  const { x, z } = target, dx = air.x - x, dz = air.z - z, d = Math.hypot(dx, dz);
  if (d > RANGE) return false;
  for (const [ax, az, bx, bz, cx, cz] of chase.sound.world.map.tri.near(x, z, 1)) {
    const a = (bx - ax) * (z - az) - (bz - az) * (x - ax), b = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), c = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
    if (Math.min(a, b, c) >= 0 || Math.max(a, b, c) <= 0) return false;
  }
  const steps = Math.ceil(d / 1.25);
  for (let i = 0; i <= steps; i++) {
    const f = i / (steps || 1);
    if (roof(chase.drive.cells, x + f * dx, z + f * dz) > 2 + f * (air.y - 2)) return false;
  }
  return true;
}

function aircraft() {
  const white = 0xe7ebdf, navy = 0x11223b, blue = 0x1762dc;
  const fuselage = boxes([
    [2.4, 1.9, 4.8, 0, 0, 0, white], [2.3, 1.3, 1.7, 0, .04, -2, navy, -.4],
    [2.49, .85, 3.8, 0, .24, -.35, navy], [2.52, .28, 4.5, 0, -.38, 0, blue],
    [1.45, .6, 2.3, 0, 1.16, .43, navy], [.22, .6, .22, 0, 1.6, 0, navy],
    [.6, .66, 6, 0, .48, 4.5, white, -.13], [.3, 2.2, 1.2, 0, 1.58, 7.3, blue, .38],
    [3.4, .14, .7, 0, .79, 6.4, navy], [.18, .8, .18, -1, -1.32, 0, navy], [.18, .8, .18, 1, -1.32, 0, navy],
    [.17, .15, 4.7, -1, -1.67, 0, navy], [.17, .15, 4.7, 1, -1.67, 0, navy], [.68, .47, .68, 0, -1.08, -1.9, white],
  ]);
  const body = new THREE.Mesh(fuselage, new THREE.MeshBasicMaterial({ vertexColors: true }));
  const blades = boxes([[13, .09, .27, 0, 0, 0, navy], [.27, .09, 13, 0, 0, 0, navy]]);
  const rotor = new THREE.Mesh(blades, body.material); rotor.position.y = 1.9; body.add(rotor);
  return { body, rotor };
}

function spotlight() {
  const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.7, 1.58, 1.15) };
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.28, 4.8, 1, 24, 1, true).translate(0, .5, 0), lies(new THREE.MeshBasicMaterial({ ...light, side: THREE.DoubleSide, opacity: .065 })));
  cone.matrixAutoUpdate = false; cone.frustumCulled = false; cone.material.forceSinglePass = true;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d'), glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#fff'); glow.addColorStop(.8, '#ffffffb0'); glow.addColorStop(.88, '#ffffffdc'); glow.addColorStop(1, '#fff0');
  g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 10.8, 10, 10).rotateX(-Math.PI / 2), lies(new THREE.MeshBasicMaterial({ ...light, map: new THREE.CanvasTexture(canvas), opacity: .49 })));
  pool.renderOrder = cone.renderOrder = 7;
  return { cone, pool };
}

export class Helicopter {
  constructor(chase, c) {
    this.chase = chase; this.left = FUEL; this.sees = false; this.check = 0;
    Object.assign(this, aircraft(), spotlight());
    const home = this.home = new THREE.Group(); home.name = 'police helicopter';
    home.add(this.body, this.cone, this.pool); chase.drive.scene.add(home);
    this.body.position.set(c.x + c.fx * 100, HEIGHT, c.z + c.fz * 100);
  }
  step(dt, c) {
    const { chase, body, rotor, cone, pool } = this, air = body.position;
    this.left = Math.max(0, this.left - dt);
    if (this.left < 1e-8) { this.left = 0; this.sees = false; this.stop(); return; }
    const age = FUEL - this.left, angle = age * .44;
    const target = this.sees || chase.seen ? c : chase.last;
    const dx = target.x + (target.vx || 0) * .32 + Math.sin(angle) * 10 - air.x;
    const dz = target.z + (target.vz || 0) * .32 - Math.cos(angle) * 10 - air.z;
    const move = Math.min(1 - Math.exp(-dt * 3.2), 46 * dt / (Math.hypot(dx, dz) || 1));
    air.x += dx * move; air.z += dz * move; air.y = HEIGHT + Math.sin(angle * 2);
    body.rotation.y = Math.atan2(air.x - target.x, air.z - target.z); rotor.rotation.y += dt * 26;
    if (chase.hidden || chase.away || !chase.drive.on) { this.sees = false; this.check = 0; }
    else if ((this.check -= dt) <= 0) { this.check = .075; this.sees = exposed(chase, c, air); }
    cone.visible = pool.visible = this.sees;
    if (!this.sees) return;
    const y = chase.streets.height(c.x, c.z) + .08;
    pool.position.set(c.x, y, c.z);
    cone.matrix.set(1, air.x - c.x, 0, c.x, 0, air.y - y - 1, 0, y, 0, air.z - c.z, 1, c.z, 0, 0, 0, 1);
    cone.matrixWorldNeedsUpdate = true;
  }
  stop() {
    if (!this.home.parent) return;
    this.home.removeFromParent();
    for (const m of [this.rotor, this.body, this.cone, this.pool]) m.geometry.dispose();
    for (const m of [this.body, this.cone, this.pool]) m.material.dispose();
    this.pool.material.map.dispose(); this.sees = false;
  }
}
