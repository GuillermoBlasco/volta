import * as THREE from 'three';
import { aloof } from '../land.js';

export const sizes = {
  '20': [2.438, 2.591, 6.058],
  '40': [2.438, 2.591, 12.192],
  hc: [2.438, 2.896, 12.192],
  reefer: [2.438, 2.896, 12.192],
};

const paint = [0x964934, 0x844039, 0xa6553c, 0x7d3931, 0x325473, 0x30515b, 0x36536a, 0x417469, 0xb16239, 0xb79b4d, 0xc3c6be, 0x97a8ac, 0x6a6561];
let sheet;

function panels() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  function rect(tone, x, y, w, h) {
    c.fillStyle = `rgb(${tone},${tone},${tone})`;
    c.fillRect(x, y, w, h);
  }
  for (let row = 0; row < 4; row++) {
    c.setTransform(1, 0, 0, 1, 0, row * 128);
    rect(143, 0, 0, 512, 128);
    rect(234, 2, 2, 508, 123);
    if (row < 3) {
      const pitch = [12, 16, 5][row];
      for (let x = 7; x < 505; x += pitch) {
        rect(163, x, 6, 2, 115);
        rect(206 + x % 13, x + 1, 7, pitch / 2, 114);
        rect(255, x + 1 + Math.floor(pitch / 2), 7, 1, 114);
      }
      if (row !== 1) {
        rect(252, 479, 82, 16, 17);
        for (let y = 16; y < 44; y += 5) rect(253, 16, y, 25 - y % 13, 3);
      }
      continue;
    }
    for (let i = 0; i < 2; i++) {
      rect(82, i * 58 + 5, 5, 58, 118);
      rect(203, i * 58 + 7, 7, 54, 114);
      for (let y = 13; y < 108; y += 25) {
        rect(127, i * 58 + 10, y, 48, 14);
        rect(239, i * 58 + 10, y + 13, 48, 2);
      }
      for (const x of [18, 46]) {
        rect(70, i * 58 + x, 5, 5, 117);
        rect(250, i * 58 + x, 5, 3, 117);
        rect(242, i * 58 + x - 5, 89, 15, 4);
      }
    }
    rect(72, 133, 6, 118, 116);
    for (let y = 10; y < 75; y += 4) rect(171, 138, y, 107, 2);
    rect(211, 138, 81, 75, 35);
    rect(130, 221, 88, 21, 21);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function shell(type) {
  const geo = new THREE.BoxGeometry(...sizes[type]);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const face = i >> 2;
    const row = face > 3 ? 3 : face > 1 ? 1 : type === 'reefer' ? 2 : 0;
    const offset = face === 5 && type === 'reefer' ? 128 : 0;
    const width = row === 3 ? 128 : type === '20' ? 256 : 512;
    uv.setXY(i, (offset + 1 + uv.getX(i) * (width - 2)) / 512, (385 - row * 128 + uv.getY(i) * 126) / 512);
  }
  return geo;
}

export function containerBatch(type, count) {
  sheet ??= aloof(new THREE.MeshLambertMaterial({ map: typeof document === 'undefined' ? null : panels() }));
  const mesh = new THREE.InstancedMesh(shell(type), sheet, count);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function containerColor(type, seed) {
  const hash = Math.imul(seed ^ (seed >>> 16), 0x9e3779b1) >>> 0;
  const color = new THREE.Color(type === 'reefer' ? 0xe7e6dc : paint[(hash >>> 12) % paint.length]);
  return color.multiplyScalar(.84 + (hash & 255) / 1100);
}

export function createContainers() {
  const batches = new Map();
  function add(type, x, y, z, bearing, seed) {
    if (!batches.has(type)) batches.set(type, []);
    const matrix = new THREE.Matrix4().makeRotationY(-bearing * Math.PI / 180);
    matrix.setPosition(x, y + sizes[type][1] / 2, z);
    batches.get(type).push([matrix, containerColor(type, seed)]);
  }
  function build() {
    const group = new THREE.Group();
    for (const [type, items] of batches) {
      const mesh = containerBatch(type, items.length);
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      group.add(mesh);
    }
    return group;
  }
  return { add, build };
}
