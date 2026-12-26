import * as THREE from 'three';
import { paint, merge, rbox, tube, cyl } from '../shapes.js';

const charcoal = 0x182338, turquoise = 0x04c9df, trim = 0x008fae, yellow = 0xffd21f;

function scarf() {
  const folds = [[.141, 1.47], [.16, 1.505], [.153, 1.529], [.13, 1.534], [.139, 1.56], [.121, 1.592], [.113, 1.615], [.118, 1.645], [.105, 1.647]];
  const wrap = new THREE.LatheGeometry(folds.map(p => new THREE.Vector2(...p)), 60);
  const pos = wrap.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), high = THREE.MathUtils.smoothstep(y, 1.51, 1.645);
    pos.setXYZ(i, x, y + x * .1 * Math.sin(55 * y) + high * .012 * Math.cos(x * 23), z * 1.23 - .035 - high * .061);
  }
  wrap.computeVertexNormals();
  return paint(wrap, 0x174ea6);
}

function sunglasses() {
  const glasses = [rbox(.038, .012, .012, .005, charcoal, 0, 1.674, -.224)];
  for (const s of [-1, 1]) {
    const lens = merge([rbox(.091, .055, .013, .018, 0x0b162b), rbox(.081, .045, .008, .015, 0x143d55, 0, 0, -.006),
      rbox(.063, .004, .003, .001, 0x6bb3c8, 0, .009, -.011, 0, 0, -.11)]);
    glasses.push(lens.rotateY(.39 * s).translate(.046 * s, 1.672, -.211));
  }
  return merge(glasses);
}

function hood() {
  const profile = [[.115, 1.447], [.153, 1.494], [.15, 1.52], [.135, 1.54], [.146, 1.56], [.127, 1.594], [.125, 1.685], [.118, 1.734], [.096, 1.776], [.06, 1.808], [.025, 1.82], [0, 1.823]];
  const shell = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 56);
  const a = shell.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), angle = Math.atan2(x, z);
    const fold = 1 + .036 * Math.sin(6 * angle + 18 * y) + .014 * Math.cos(9 * angle - 12 * y);
    a.setXYZ(i, x * fold, y + z * .085, z * 1.21 * fold - .035);
  }
  shell.computeVertexNormals();
  const front = new THREE.SphereGeometry(1, 36, 24).scale(.095, .119, .061);
  const rim = Array.from({ length: 41 }, (_, i) => {
    const u = Math.PI * i / 20;
    return [.094 * Math.sin(u), 1.647 + .118 * Math.cos(u), -.198 + .046 * Math.sin(u) ** 2 + .019 * Math.cos(u)];
  });
  const bill = new THREE.SphereGeometry(1, 36, 12).scale(.098, .007, .092);
  const brim = bill.attributes.position;
  for (let i = 0; i < brim.count; i++) brim.setY(i, brim.getY(i) - 1.85 * brim.getX(i) ** 2);
  bill.computeVertexNormals();
  const pieces = [paint(shell, turquoise), paint(front, 0x172b52, 0, 1.649, -.157), tube(rim, .012, trim, 56), scarf(), sunglasses(),
    paint(new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(.098, .079, .091), yellow, 0, 1.704, -.131),
    paint(bill, yellow, 0, 1.707, -.234, -.10),
    tube([[0, 1.824, -.033], [0, 1.797, .054], [0, 1.748, .102], [0, 1.685, .119], [0, 1.607, .119]], .003, trim)];
  for (const s of [-1, 1]) {
    const end = [.044 * s, 1.351 + s * .016, -.164];
    pieces.push(tube([[.029 * s, 1.54, -.213], [.04 * s, 1.47, -.163], end], .003, 0xbfc3bf), cyl(.004, .004, .018, charcoal, 10, ...end));
  }
  return merge(pieces);
}

function sling() {
  const path = new THREE.CatmullRomCurve3([
    [-.149, 1.534, -.024], [-.135, 1.47, -.119], [-.072, 1.356, -.166], [.106, 1.136, -.161], [.17, 1.082, -.099],
    [.182, 1.083, -.018], [.144, 1.13, .073], [.049, 1.246, .109], [-.078, 1.404, .134], [-.147, 1.49, .113],
  ].map(p => new THREE.Vector3(...p)), true);
  const strap = new THREE.PlaneGeometry(1, 1, 1, 96), edges = strap.attributes.position;
  for (let i = 0; i <= 96; i++) {
    const p = path.getPointAt(i / 96), tangent = path.getTangentAt(i / 96);
    const width = new THREE.Vector3(.82, .56, 0);
    width.addScaledVector(tangent, -width.dot(tangent)).setLength(.024);
    for (const side of [-1, 1]) edges.setXYZ(2 * i + (side + 1) / 2, ...p.clone().addScaledVector(width, side).toArray());
  }
  strap.computeVertexNormals();
  const pouch = merge([
    rbox(.322, .139, .078, .05, 0x283443), rbox(.291, .107, .045, .045, 0x42505b, 0, -.011, -.04),
    rbox(.25, .011, .008, .005, 0x121820, 0, .018, -.064), rbox(.016, .012, .01, .003, 0xcac6ac, -.092, .018, -.07),
    rbox(.009, .045, .008, .003, charcoal, -.079, 0, -.075, 0, 0, .60), rbox(.059, .026, .005, .002, charcoal, .048, -.02, -.064),
    rbox(.036, .005, .004, .002, 0xcad3c6, .048, -.02, -.068),
  ]);
  pouch.rotateZ(-.86).translate(.033, 1.223, -.174);
  return merge([paint(strap, charcoal), pouch, rbox(.061, .044, .017, .006, 0x36404d, .046, 1.25, .113, 0, 0, .66)]);
}

function stitch(g, bone, joint) {
  const positions = g.attributes.position, indices = new Uint8Array(positions.count * 4), weights = new Float32Array(indices.length);
  for (let i = 0; i < positions.count; i++) {
    const t = THREE.MathUtils.smoothstep(positions.getY(i), joint, joint + .12);
    indices.set([bone, bone + 1], i * 4); weights.set([1 - t, t], i * 4);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  return g;
}

export function ramblaOutfit(face) {
  const cloth = face.getObjectByName('face-cloth');
  for (const part of face.children) part.visible = part === cloth;
  const body = cloth.geometry, plain = [], covered = [];
  for (let i = 0; i < body.index.count; i += 3) {
    const a = body.index.getX(i), b = body.index.getX(i + 1), c = body.index.getX(i + 2);
    const skin = [a, b, c].some(j => body.attributes.slot.getX(j) === 1);
    (skin ? covered : plain).push(a, b, c);
  }
  cloth.geometry = body.clone().setIndex(plain);
  const { color, slot } = cloth.geometry.attributes, dye = new THREE.Color(turquoise);
  for (let i = 0; i < slot.count; i++) if (slot.getX(i) === 3) color.setXYZ(i, dye.r, dye.g, dye.b);
  const gloves = body.clone().setIndex(covered), { position, normal } = gloves.attributes;
  for (const i of new Set(covered)) {
    const thickness = position.getY(i) > .5 ? .0035 : .001;
    position.setXYZ(i, position.getX(i) + thickness * normal.getX(i), position.getY(i) + thickness * normal.getY(i), position.getZ(i) + thickness * normal.getZ(i));
  }
  const garments = [gloves, stitch(hood(), 4, 1.5), stitch(sling(), 2, 1.12)];
  for (const g of garments) {
    const material = new THREE.MeshStandardMaterial({ color: g === gloves ? charcoal : 0xffffff, vertexColors: g !== gloves, roughness: .87, side: THREE.DoubleSide });
    const mesh = new THREE.SkinnedMesh(g, material);
    mesh.bindMode = THREE.DetachedBindMode; mesh.bind(face.skeleton, new THREE.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; face.add(mesh);
  }
  return () => { cloth.geometry.dispose(); for (const g of garments) g.dispose(); };
}
