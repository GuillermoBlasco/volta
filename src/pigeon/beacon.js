import { CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, ShaderMaterial } from 'three';
import { LAND, landUniforms } from '../land.js';
import { contacts } from './dispatches.js';
import { bird } from './bird.js';

export class Beacon {
  constructor(courier) {
    this.courier = courier;
    const group = this.group = new Group();
    group.name = 'Secret pigeon mission';
    group.visible = false;
    const gold = new MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: .9, side: DoubleSide, depthWrite: false });
    const circle = new RingGeometry(3.6, 4, 64).rotateX(-Math.PI / 2);
    for (const height of [0, 24, 48, 72, 96]) {
      const ring = new Mesh(circle, gold);
      ring.position.y = height;
      group.add(ring);
    }
    const beam = new ShaderMaterial({
      side: DoubleSide, transparent: true, depthWrite: false, uniforms: landUniforms,
      vertexShader: LAND + `varying float h;
        void main() {
          h = position.y;
          vec4 p = modelViewMatrix * vec4(position, 1.);
          p.xyz += viewMatrix[1].xyz * landAt(modelMatrix[3].xz);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `varying float h;
        void main() {
          float band = abs(mod(h + 12., 24.) - 12.);
          float glow = .065 + .45 * exp(-band * .85);
          gl_FragColor = vec4(1.6, 1.08, .11, glow);
        }`,
    });
    group.add(new Mesh(new CylinderGeometry(3.8, 3.8, 96, 48, 1, true).translate(0, 48, 0), beam));
    courier.game.scene.add(group);
    this.update(false);
  }

  update(visible) {
    const c = this.courier, { x, z } = c.destination;
    this.group.visible = visible;
    if (this.x === x && this.z === z && this.active === !!c.contact && this.flying === bird.on) return;
    this.x = x; this.z = z; this.active = !!c.contact; this.flying = bird.on;
    this.group.position.set(x, c.game.streets.height(x, z) + .08, z);
    const gps = c.pigeon.gps;
    contacts.forEach((p, i) => {
      const current = i === c.stage;
      const status = current ? c.carrying ? 'Deliver here' : 'Start here' : i < c.stage ? 'Visited' : 'Later in the story';
      const help = current ? 'Fly low into the gold rings and press E.' : `Follow the gold rings to ${c.destination.name} first.`;
      const pin = gps.add({
        id: 'dispatch ' + i, icon: 'dispatch', x: current ? x : p.x, z: current ? z : p.z,
        edge: current && bird.on, label: `${p.name} · ${p.place}`,
        note: `Secret mission · Contact ${i + 1}/${contacts.length} · ${status}`,
        data: { text: `${p.why} ${bird.on ? help : 'Switch to the pigeon and press J.'}`,
          track: bird.on && current && !c.contact ? () => c.start() : null },
      });
      if (current) this.pin = pin;
    });
  }

  locate() {
    const { gps } = this.courier.pigeon;
    if (!gps.big) return;
    gps.A.map();
    if (!gps.big.on) return;
    gps.big.glide(this.pin.x, this.pin.z, .8);
    gps.big.pick(this.pin);
  }
}
