import * as THREE from 'three';
import { HOUSE } from './skin.js';

/** A single mesh for the promenade, palm crowns and sail-shaped hotel seen from the windows. The street scene sleeps during a visit. */
export function beach() {
  const positions = [], colors = [], indices = [], color = new THREE.Color();
  let seed = 193;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function quad(a, b, c, d, paint, light = 1) {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    color.setHex(paint).multiplyScalar(light);
    for (let j = 0; j < 4; j++) colors.push(color.r, color.g, color.b);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function palm(x, z, height) {
    const lean = random() * 1.6 - .8;
    const at = (u, a, r) => [x + lean * u * u + Math.cos(a) * r, height * u - .35, z + Math.sin(a) * r];
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5, b = a + Math.PI / 5;
      for (let k = 0; k < 18; k++) {
        const u = k / 18, v = u + 1 / 18, r = .22 - .075 * u;
        quad(at(u, a, r), at(v, a, r), at(v, b, r), at(u, b, r), 0x897258, (.7 - .39 * Math.sin(a)) * (.84 + .3 * random()));
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, dx = Math.cos(a), dz = Math.sin(a), reach = 1.45 + random() * 1.8;
      const rise = 1.7 - 3.8 * i / 24, paint = i < 8 ? 0x819447 : i < 20 ? 0x586938 : 0x866c39;
      const p = (t, w) => [x + lean + dx * t * reach - dz * w, height - .35 + rise * t + 3.7 * t * (1 - t) - Math.abs(w) * .54, z + dz * t * reach + dx * w];
      for (let j = 0; j < 10; j++) {
        const t = j / 10, w = Math.sin((t + .05) * Math.PI) * .48;
        for (const sign of [-1, 1]) quad(p(t, 0), p(t+.1, 0), p(t+.145, w*sign), p(t+.08, w*sign), paint, .58 + random() * .75);
      }
    }
    quad([x-.25,-.325,z], [x+.25,-.325,z], [x-2.6,-.325,z+6], [x-3.1,-.325,z+6], 0x938776);
  }
  /** The tower of the harbour cable car, 78 m of steel lattice with a cabin on top. */
  function tower(x, z) {
    const half = y => 8.5 - 4.2 * Math.min(1, y / 58),
      corner = (y, i) => [x + half(y) * [-1, 1, 1, -1][i % 4], y, z + half(y) * [-1, -1, 1, 1][i % 4]],
      bar = (a, b, w, light) => quad([a[0] - w, a[1], a[2] + w], [a[0] + w, a[1], a[2] - w], [b[0] + w, b[1], b[2] - w], [b[0] - w, b[1], b[2] + w], 0x6d747b, light);
    for (let i = 0; i < 4; i++)
      for (let y = 0; y < 60; y += 7.5) {
        bar(corner(y, i), corner(y + 7.5, i), .55, .9);
        bar(corner(y, i), corner(y + 7.5, i + 1), .28, .75);
        bar(corner(y + 7.5, i), corner(y, i + 1), .28, .75);
      }
    for (const [low, high, r, paint] of [[60, 62, 7.5, 0x8d9398], [62, 69, 6.4, 0xc7c2b4], [69, 71, 8, 0x9a9f9f], [71, 75.5, 5.2, 0xbdb8aa], [75.5, 77, 6, 0x8d9398]])
      for (let i = 0; i < 8; i++) {
        const p = k => [x + Math.cos(k * Math.PI / 4) * r, z + Math.sin(k * Math.PI / 4) * r], [a, b] = [p(i), p(i + 1)];
        quad([a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]], paint, .62 + .38 * Math.abs(Math.cos(i * .8)));
      }
  }
  for (let i = -4; i < 16; i++) palm(i * 10.1 + random(), -14 + random() * .5, 6 + random() * 5);
  for (let i = 0; i < 8; i++) palm(-12 + i * 17, -23.5, 4.8 + random() * 4);
  for (let i = 0; i < 46; i++) {
    const x = -54 + i * 5;
    quad([x,-.35,-18],[x+5,-.35,-18],[x+5,.19,-18],[x,.19,-18],0xa09588);
    quad([x,.19,-18],[x+5,.19,-18],[x+5,.19,-17.5],[x,.19,-17.5],0xefe9dc);
    if (i % 3 === 0) {
      quad([x,0,-12],[x+.09,0,-12],[x+.09,4.4,-12],[x,4.4,-12],0x48494a);
      quad([x-.14,4.38,-12],[x+.45,4.38,-12],[x+.45,4.5,-12],[x-.14,4.5,-12],0x36393d);
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = random() * 320 - 110, z = -112 - random() * 110;
    quad([x,0,z],[x+2.9,0,z],[x+3.4,.46,z],[x-.4,.46,z],0xf4eee1);
    quad([x+.4,.68,z],[x+2.75,.68,z],[x+.67,4.8,z],[x+.59,4.8,z],0xfffdf5);
  }
  const sail = (i, j) => {
    const h = j / 28, t = i / 24;
    return [244 + 19 * Math.sin(Math.PI * t), h * 87, -101 + 40 * t + 29 * h * h * (1 - t)];
  };
  for (let i = 0; i < 24; i++) for (let j = 0; j < 28; j++) {
    quad(sail(i,j),sail(i+1,j),sail(i+1,j+.93),sail(i,j+.93),0x6da4b9,.65 + Math.sin(i*.22)*.35 + random()*.23);
    quad(sail(i,j+.93),sail(i+1,j+.93),sail(i+1,j+1),sail(i,j+1),0xc9dfe0);
  }
  tower(-364, -200);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    vertexColors: true, side: THREE.DoubleSide, uniforms: { day: HOUSE.uDay, eye: HOUSE.uEye },
    vertexShader: `varying vec3 tint; uniform vec3 day, eye;
      void main() {
        float haze = smoothstep(25., 290., length(position-eye));
        tint = mix(color, vec3(.72,.79,.87), haze*.52) * (day*.65 + .015);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 tint; void main(){ gl_FragColor=vec4(tint,1.); }`,
  });
  return new THREE.Mesh(geometry,material);
}
