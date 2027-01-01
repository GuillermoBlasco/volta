import * as THREE from './three.module.js';
import { mannequin } from './mannequin.js';
import { irisShader } from './create/iris.js';
import { complexion, skinShader } from './create/complexion.js';

const previewSize = 960;

const vertexShader = `
  attribute vec2 lids;
  attribute vec3 skinCoord;
  attribute float slot, shadow;
  varying vec3 patchCoord;
  varying vec2 tex, fold;
  varying float material, side, shade;
  varying vec3 n;
  void main() {
    tex = uv;
    fold = lids;
    patchCoord = skinCoord;
    material = slot;
    shade = shadow;
    side = smoothstep(-.004, .004, position.x - .008);
    n = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const fragmentShader = `
  uniform sampler2D skin, lid, iris;
  uniform vec2 blink;
  ${irisShader}
  ${skinShader}
  varying vec2 tex, fold;
  varying float material, side, shade;
  varying vec3 n;
  void main() {
    vec3 normal = normalize(n);
    float wrap = max(0., dot(normal, vec3(.54,.42,.71)));
    vec3 base = texture2D(skin, tex).rgb;
    if (material < .5) {
      vec4 crease = texture2D(lid, fold);
      base = mix(base, crease.rgb, crease.a * mix(blink.y, blink.x, side));
      #ifdef PORTRAIT_SHADOW
        base *= sqrt(shade) * (.92 + .12 * max(0., dot(normal, vec3(-.25,.25,.91))));
      #else
        base *= vec3(.83,.78,.77) + vec3(.40,.41,.42) * wrap;
      #endif
      base = skinColor(base);
    } else if (material < 1.5) {
      base = eyeColor(tex, normal, wrap);
    } else if (material < 2.5) {
      base = vec3(.13,.045,.045) * (.6 + .4 * wrap);
    } else {
      base = vec3(.57,.48,.42) * (.42 + .37 * wrap);
    }
    gl_FragColor = vec4(base, 1.);
  }
`;

function face(data, meta, iris, details, optics, maps) {
  const { corners, vertices, points, blinks } = meta;
  const index = new Uint32Array(data, 0, corners);
  const attributes = new Int32Array(data, corners * 4, vertices * 6);
  const start = (corners + vertices * 6) * 4;
  const basis = meta.deltaScale ? new Float32Array(data, start, points * 3) : null;
  const xyz = new Int16Array(data, start + (basis?.byteLength ?? 0));
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const position = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  const layers = Array.from({ length: blinks.length + 3 + meta.sculpts.length }, () => new Float32Array(vertices * 3));
  const uv = [], lids = [], slot = [], shadow = [];
  const tones = meta.shadows ? new Uint8Array(data, data.byteLength - points) : null;
  const anchors = new Uint32Array(points);
  for (let i = 0; i < vertices; i++) {
    const offset = i * 6;
    anchors[attributes[offset]] = i;
    slot.push(attributes[offset + 1]);
    if (tones) shadow.push(tones[attributes[offset]] / 255);
    uv.push(attributes[offset + 2] / 8192, attributes[offset + 3] / 8192);
    lids.push(attributes[offset + 4] / 8192, attributes[offset + 5] / 8192);
    const p = 3 * attributes[offset];
    if (basis) layers[0].set(basis.subarray(p, p + 3), 3 * i);
    const first = basis ? 1 : 0;
    for (let k = first; k < layers.length; k++) {
      const index = p + 3 * (k - first) * points;
      for (let j = 0; j < 3; j++) layers[k][3 * i + j] = xyz[index + j] / (meta.deltaScale ?? 100000);
    }
  }
  for (const [name, values, n] of [['slot', slot, 1], ['uv', uv, 2], ['lids', lids, 2]]) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, n));
  }
  const uniforms = {
    iris: { value: iris }, optics: { value: optics }, eyeLook: { value: new THREE.Vector3() },
    skin: { value: null }, lid: { value: null }, blink: { value: new THREE.Vector2() },
  };
  const skin = complexion(geometry, layers[0], meta, maps, uniforms);
  if (tones) geometry.setAttribute('shadow', new THREE.Float32BufferAttribute(shadow, 1));
  const defines = tones ? { PORTRAIT_SHADOW: 1 } : {};
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, defines, side: THREE.DoubleSide }));
  const features = facialHair(details, anchors, false, meta);
  const [offset, gain] = meta.lidResponse ?? [0, 1];
  const lidWeight = blink => THREE.MathUtils.clamp((blink - offset) * gain, 0, 1);
  mesh.add(features.lines);
  const rest = layers[0].slice();
  function sculpt(look) {
    skin.apply(look);
    features.density((look['Brow density'] ?? 0) / 100);
    rest.set(layers[0]);
    meta.sculpts.forEach((key, i) => {
      if (!look[key]) return;
      const delta = layers[blinks.length + 3 + i];
      const amount = look[key] / 100;
      for (let j = 0; j < delta.length; j++) rest[j] += amount * delta[j];
    });
  }
  function deform(weights) {
    let left = 0, right = 0;
    for (let i = 0; i < weights.length; i++) {
      left += weights[i] * blinks[i][0];
      right += weights[i] * blinks[i][1];
    }
    uniforms.blink.value.set(lidWeight(left), lidWeight(right));
    skin.pose(weights);
    const mix = [...weights, 4 * left * (1 - left), 4 * right * (1 - right)];
    position.array.set(rest);
    mix.forEach((value, i) => {
      if (!value) return;
      const delta = layers[i + 1];
      for (let j = 0; j < delta.length; j++) position.array[j] += value * delta[j];
    });
    position.needsUpdate = true;
    features.follow(position.array, left, right);
    geometry.computeVertexNormals();
  }
  return { mesh, uniforms, sculpt, deform, anchors, position, rest, lidArcs: layers.slice(blinks.length + 1, blinks.length + 3) };
}

/** Follow a face vertex or a weighted point inside a skin triangle. Blink angles rotate six-point lashes about their roots. */
function facialHair(data, anchors, dyed = false, { featureRoots, lashTurns = [], brows = [] } = {}) {
  const records = new Int16Array(data);
  const count = records.length / 7;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  const indices = [], colors = [], bindings = [];
  for (let i = 0; i < count; i++) {
    if (i % 6) indices.push(i - 1, i);
    const start = 7 * i;
    bindings.push(3 * anchors[records[start + 3] + 256 * records[start + 4]]);
    const radius = records[start + 5], tone = records[start + 6] / 1024;
    if (dyed) colors.push(tone, tone, tone, Math.min(.46, radius * .0068));
    else colors.push(.008, .004, .003, Math.min(.24, radius * .007));
  }
  geometry.setIndex(indices);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  function follow(face, left, right) {
    const points = positions.array;
    if (featureRoots) {
      for (let i = 0; i < count; i += 6) {
        const [a, b, c, u, v] = featureRoots[i / 6];
        for (let k = 0; k < 3; k++) {
          const root = u * face[3 * anchors[a] + k] + v * face[3 * anchors[b] + k] + (1 - u - v) * face[3 * anchors[c] + k];
          for (let j = i; j < i + 6; j++) points[3 * j + k] = root + (records[7 * j + k] - records[7 * i + k]) * .00001;
        }
      }
    } else {
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 3; k++) points[3 * i + k] = face[bindings[i] + k] + records[7 * i + k] * .00001;
      }
    }
    for (const { start, stop, side, angle } of lashTurns) {
      const radians = angle * (side === 'L' ? left : right);
      if (!radians) continue;
      const c = Math.cos(radians), s = Math.sin(radians);
      for (let root = start * 3; root < stop * 3; root += 18) {
        for (let p = root + 3; p < root + 18; p += 3) {
          const y = points[p + 1] - points[root + 1], z = points[p + 2] - points[root + 2];
          points[p + 1] = points[root + 1] + y * c - z * s;
          points[p + 2] = points[root + 2] + z * c + y * s;
        }
      }
    }
    positions.needsUpdate = true;
  }
  function density(value) {
    const color = geometry.getAttribute('color');
    for (const [start, end] of brows) {
      for (let i = start; i < end; i++) color.setW(i, colors[i * 4 + 3] * (1 + value * .84));
    }
    color.needsUpdate = true;
  }
  return { lines, follow, density };
}

/** Each instance draws one tapered ribbon. Its two sides use the same wet-adjusted center and tangent. */
function groom(data, order, smooth = false) {
  const samples = new Int16Array(data);
  const width = 2048, height = Math.ceil(samples.length / (4 * width));
  const pixels = new Int16Array(width * height * 4);
  pixels.set(samples);
  const map = new THREE.DataTexture(pixels, width, height, THREE.RGBAIntegerFormat, THREE.ShortType);
  map.internalFormat = 'RGBA16I';
  map.needsUpdate = true;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = samples.length / (8 * 14);
  const triangles = [];
  const segments = smooth ? 26 : 13;
  for (let i = 0; i < 2 * segments; i += 2) triangles.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  geometry.setIndex(triangles);
  const material = new THREE.ShaderMaterial({
    defines: { SMOOTH_LOCKS: smooth ? 1 : 0 },
    uniforms: { strands: { value: map }, rain: { value: 0 }, pigment: { value: new THREE.Color() }, size: { value: previewSize } },
    side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false,
    vertexShader: `
      uniform highp isampler2D strands;
      uniform float rain, size;
      uniform vec3 pigment;
      varying vec4 fiber;
      varying vec2 edge;
      vec4 recordAt(int index) {
        return vec4(texelFetch(strands, ivec2(index % 2048, index / 2048), 0));
      }
      vec3 center(int index) {
        return recordAt(index).xyz + rain * recordAt(index + 1).xyz;
      }
      void main() {
        int stepIndex = gl_VertexID / 2;
        int knot = stepIndex / (1 + SMOOTH_LOCKS);
        int index = gl_InstanceID * 28 + knot * 2;
        vec4 dry = recordAt(index), wet = recordAt(index + 1);
        vec3 point = dry.xyz + rain * wet.xyz;
        vec3 before = center(index - (knot > 0 ? 2 : 0));
        vec3 after = center(index + (knot < 13 ? 2 : 0));
        vec3 segment = after - before;
        #if SMOOTH_LOCKS
          if (stepIndex % 2 == 1) {
            vec3 next = center(index + (knot < 12 ? 4 : 2));
            segment = 11. * (after - point) - (next - before);
            point = (9. * (point + after) - before - next) / 16.;
            wet.w = .5 * (wet.w + recordAt(index + 3).w);
            dry.w = .5 * (dry.w + recordAt(index + 2).w);
          }
        #endif
        point *= .00001;
        vec3 tangent = normalize(normalMatrix * segment + vec3(1e-6));
        vec3 view = (modelViewMatrix * vec4(point, 1.)).xyz;
        gl_Position = projectionMatrix * vec4(view, 1.);
        vec2 axis = tangent.xy + tangent.z * view.xy / -view.z;
        vec2 across = normalize(vec2(-axis.y, axis.x) + vec2(1e-6));
        float radius = wet.w * .000001 * projectionMatrix[1][1] * size * .5 / gl_Position.w;
        float temple = smoothstep(.058, .085, abs(dot(point.xy, vec2(.989, .148))));
        radius *= mix(1.55, 1.35, rain) + .64 * temple;
        #if SMOOTH_LOCKS
          radius *= mix(1.22, 1.4, rain);
        #endif
        float side = (gl_VertexID % 2 == 0) ? -1. : 1.;
        edge = vec2(side * (radius + .5), radius);
        gl_Position.xy += across * edge.x * (2. / size) * gl_Position.w;
        vec3 normal = normalize(normalMatrix * (point - vec3(0., 0., .045)));
        vec3 light = normalize(vec3(.54, .31, .49));
        vec3 halfVector = normalize(light - normalize(view));
        float tilt = dot(tangent, halfVector) + .05;
        float spec = exp(-mix(15., 44., rain) * tilt * tilt);
        float diffuse = .76 + .61 * max(0., dot(light, normal));
        float rim = pow(max(0., dot(normal, normalize(vec3(-1., .6, -.15)))), 4.);
        float tone = abs(dry.w) / 1024.;
        tone = mix(tone, .28 + .84 * pow(tone, .67), smoothstep(.025, .32, pigment.r));
        vec3 shaft = pigment * tone * (1. - .32 * rain);
        vec3 sheen = vec3(.016, .025, .04) * rim + vec3(.011 + .016 * rain) * spec;
        fiber = vec4(shaft * diffuse + sheen, dry.w < 0. ? rain : 1.);
      }
    `,
    fragmentShader: `
      varying vec4 fiber;
      varying vec2 edge;
      void main() {
        float coverage = clamp(min(edge.x + .5, edge.y) - max(edge.x - .5, -edge.y), 0., 1.);
        gl_FragColor = vec4(fiber.rgb, fiber.a * coverage);
        #include <colorspace_fragment>
      }
    `,
  });
  const hair = new THREE.Mesh(geometry, material);
  hair.frustumCulled = false;
  hair.renderOrder = order;
  return hair;
}

/** Use one camera and one deformation for both views. The mannequin stays live when Cycles replaces the portrait. */
export async function preview(canvas, clayCanvas, catalog, initial, redraw) {
  const { version, pigments, styles, beards, roots: rooted } = catalog;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const url = name => `${catalog.prefix}${name}?v=${version}`;
  const loader = new THREE.TextureLoader();
  const texture = name => loader.loadAsync(url(name));
  async function binary(name) {
    const response = await fetch(url(name));
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response.arrayBuffer();
  }
  const scene = new THREE.Scene();
  const head = new THREE.Group();
  const layers = new Map();
  const loading = new Set();
  const cutFile = style => styles[style] === 'Bald' ? null : `hair${style}.bin`;
  const beardFile = beard => beards[beard] === 'Clean shave' ? null : `beard${beard}.bin`;
  const haircut = style => data => groom(data, 2, catalog.smoothHair || !rooted.length || rooted.includes(style));
  async function load(name, make) {
    if (!name || loading.has(name) || layers.has(name)) return;
    loading.add(name);
    try {
      const layer = make(await binary(name));
      layer.visible = false;
      head.add(layer);
      layers.set(name, layer);
    } finally {
      loading.delete(name);
    }
  }
  const [meta, vertices, iris, details, roots, weather, optics, maps] = await Promise.all([
    fetch(url('mesh.json')).then(r => r.json()), binary('face.bin'), texture('eyes.png'), binary('features.bin'),
    rooted.length ? binary('hairRoots.bin').then(data => groom(data, 1)) : null,
    Promise.all((catalog.singleSkin ? [0] : [0, 1]).map(i => Promise.all([texture(`skin${i}.jpg`), texture(`lids${i}.png`)]))),
    texture('optics.png'), binary('complexion.bin'), load(cutFile(initial.style), haircut(initial.style)),
  ]);
  const model = face(vertices, meta, iris, details, optics, maps);
  const whiskers = beard => data => {
    const { lines, follow } = facialHair(data, model.anchors, beard !== 0);
    lines.userData.follow = follow;
    return lines;
  };
  await load(beardFile(initial.beard), whiskers(initial.beard));
  let shaved;
  function want(name, make) {
    if (!name || layers.has(name)) return true;
    if (!loading.has(name)) load(name, make).then(redraw).catch(error => console.warn('Using Cycles for this look.', error));
    return false;
  }
  const drawClay = mannequin(clayCanvas, model.mesh.geometry, model.rest, model.lidArcs);
  head.add(model.mesh);
  if (roots) head.add(roots);
  head.position.fromArray(meta.pivot);
  scene.add(head);
  const camera = new THREE.PerspectiveCamera(2 * Math.atan(.5 / meta.focal) * 180 / Math.PI, 1, meta.near ?? .05, meta.far ?? 2);
  camera.rotation.x = Math.PI / 2;
  camera.projectionMatrix.elements[8] = 2 * meta.shift[0];
  camera.projectionMatrix.elements[9] = 2 * meta.shift[1];
  renderer.setSize(previewSize, previewSize, false);
  const thumbnails = new Map();
  function thumbnail(name, shape) {
    if (!thumbnails.has(name)) {
      model.sculpt(shape);
      model.deform(meta.blinks.map(() => 0));
      head.rotation.set(0, 0, 0);
      drawClay(head, camera, false, true);
      const tile = document.createElement('canvas');
      tile.width = 136;
      tile.height = 172;
      const size = clayCanvas.width;
      tile.getContext('2d').drawImage(clayCanvas, .2 * size, .13 * size, .6 * size, .76 * size, 0, 0, 136, 172);
      thumbnails.set(name, tile);
      identity = null;
    }
    return thumbnails.get(name);
  }
  let previous, identity;
  function view(look, { yaw, pitch, points }, weights, showPortrait) {
    const { style, beard, wet, color } = look;
    const changed = look !== identity || weights.some((weight, i) => weight !== previous?.[i]);
    if (look !== identity) model.sculpt(look);
    if (changed) model.deform(weights);
    identity = look;
    previous = weights;
    head.rotation.set(pitch * Math.PI / 180, 0, yaw * Math.PI / 180, 'ZYX');
    const peak = drawClay(head, camera, points, changed);
    const hair = cutFile(style), faceHair = beardFile(beard);
    const cutReady = want(hair, haircut(style));
    const beardReady = want(faceHair, whiskers(beard));
    if (beard && !shaved) {
      shaved = [];
      Promise.all([texture('skin2.jpg'), texture('skin3.jpg')]).then(images => {
        shaved = images;
        redraw();
      }).catch(error => {
        shaved = undefined;
        console.warn('Using Cycles for shaved skin.', error);
      });
    }
    for (const [name, layer] of layers) {
      layer.visible = name === hair || name === faceHair;
      if (layer.visible || layers.size <= 5) continue;
      head.remove(layer);
      layer.material.uniforms?.strands.value.dispose();
      layer.material.dispose();
      layer.geometry.dispose();
      layers.delete(name);
    }
    if (!showPortrait || !cutReady || !beardReady || (beard && !shaved[wet])) return { peak, ready: false };
    if (roots) roots.visible = rooted.includes(style);
    const facial = layers.get(faceHair);
    if (facial) {
      facial.userData.follow(model.position.array);
      if (beard) facial.material.color.set(pigments[color].color).multiplyScalar(wet ? .75 : 1);
    }
    for (const layer of [roots, layers.get(hair)]) {
      if (!layer) continue;
      layer.material.uniforms.rain.value = wet;
      layer.material.uniforms.pigment.value.set(pigments[color].color);
    }
    const [skin, lid] = weather[catalog.singleSkin ? 0 : wet];
    model.uniforms.skin.value = beard ? shaved[wet] : skin;
    model.uniforms.lid.value = lid;
    renderer.render(scene, camera);
    return { peak, ready: true };
  }
  return { view, thumbnail };
}
