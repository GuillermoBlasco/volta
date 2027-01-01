import * as THREE from '../three.module.js';
import { mannequin } from '../mannequin.js';
import { browIndex, cast } from './character.mjs';
import { bytes, expressions, groom, metres, rig, words } from './rig.mjs';

const attribute = (array, size, normalized = false) => new THREE.BufferAttribute(array, size, normalized);

async function asset(name) {
  const response = await fetch('/create/model/' + name);
  if (!response.ok) throw new Error(await response.text() || `Cannot open ${name}.`);
  return response.json();
}

const lights = `
  const vec3 key = vec3(-.58, .50, .64);
  const vec3 fill = vec3(.655, -.063, .753);
  const vec3 edgeLight = vec3(.77, .51, -.38);
`;

const studio = `
  ${lights}
  uniform sampler2D faceDepth;
  uniform mat4 projection;
  float heightAt(vec3 view, vec2 offset) {
    vec2 uv = .5 + .5 * (offset - view.xy) * vec2(projection[0].x, projection[1].y) / view.z;
    float depth = texture2D(faceDepth, uv).r;
    return view.z - projection[3].z / (depth * 2. - 1. + projection[2].z);
  }
`;

function mouth(data, scene, lighting) {
  const geometry = new THREE.BufferGeometry();
  const position = attribute(new Float32Array(data.mouthCount * 3), 3);
  const tongue = new Uint8Array(data.mouthCount);
  for (const i of words(data.tongue)) tongue[i] = 1;
  geometry.setIndex(attribute(words(data.mouth), 1));
  geometry.setAttribute('position', position);
  geometry.setAttribute('tongue', attribute(tongue, 1));
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: lighting,
    vertexShader: `
      attribute float tongue;
      varying vec3 n, view, arch;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        view = -p.xyz;
        arch = vec3(position.xz, tongue);
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      ${studio}
      varying vec3 n, view, arch;
      void main() {
        float open = 1.;
        for (int i = 1; i <= 12; ++i) {
          float h = heightAt(view, vec2(0., float(i)*.00055));
          open -= .065 * smoothstep(.0005, .004, h);
        }
        float facing = max(0., dot(normalize(n),normalize(view)));
        float groove = abs(sin(3.14159 * arch.x / .0082 * (1. + 240.*arch.x*arch.x)));
        vec3 enamel = mix(vec3(.33,.25,.19), vec3(.62,.54,.48), smoothstep(.0,.23,groove));
        enamel *= (.18 + .52 * facing) * (.79 + .21*groove) * (1. - .48*smoothstep(.01,.025,abs(arch.x)));
        vec3 tissue = vec3(.092,.014,.011) * (.056 + .58*smoothstep(-.012,.013,-arch.y));
        vec3 color = mix(enamel * sqrt(open), tissue * open, arch.z);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, update(xyz) {
    position.array.set(xyz.subarray(3 * data.skinCount, 3 * (data.skinCount + data.mouthCount)));
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  } };
}

function complexion(data, scene, lighting, young, old, smooth, lined) {
  const original = words(data.original), ao = bytes(data.occlusion);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(attribute(words(data.index), 1));
  const pos = attribute(new Float32Array(3 * original.length), 3);
  const shade = attribute(new Uint8Array(3 * original.length), 3, true);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('uv', attribute(words(data.uv), 2, true));
  geometry.setAttribute('shade', shade);
  const uniforms = {
    ...lighting,
    young: { value: young }, old: { value: old }, smoothMap: { value: smooth }, linedMap: { value: lined },
    tone: { value: new THREE.Color() }, dye: { value: new THREE.Color() },
    age: { value: 0 }, freckles: { value: 0 }, scatter: { value: 0 }, folds: { value: new THREE.Vector4() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 shade;
      varying vec3 n, v, cover;
      varying vec2 tex;
      void main() {
        n = normalMatrix * normal;
        cover = shade;
        tex = uv;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        v = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      ${studio}
      uniform sampler2D young, old, smoothMap, linedMap;
      uniform vec3 tone, dye;
      uniform float age, freckles, scatter;
      uniform vec4 folds;
      varying vec3 n, v, cover;
      varying vec2 tex;
      float hash(vec2 p) {
        vec3 a = fract(p.xyx * vec3(.1031, .1030, .0973));
        a += dot(a, a.yzx + 33.33);
        return fract((a.x + a.y) * a.z);
      }
      vec2 relief(sampler2D source) {
        vec2 st = tex * vec2(1.,.25);
        return vec2(texture2D(source,st).r,texture2D(source,st+vec2(0.,.25)).r) - .502;
      }
      void main() {
        vec3 view = normalize(v), base = normalize(n);
        vec3 s = cross(dFdy(-v),base), t = cross(base,dFdx(-v));
        vec2 du = dFdx(tex), dv = dFdy(tex);
        vec3 T = s*du.x + t*dv.x, B = s*du.y + t*dv.y;
        float face = 1. - smoothstep(.10,.145,abs(tex.y-.503));
        vec2 side = mix(folds.xy, folds.zw, smoothstep(.486,.52,tex.y));
        float expression = mix(side.x, side.y, smoothstep(.334,.362,tex.x)) * (1. - smoothstep(.49,.54,tex.x));
        float lines = .76 * age + (.58 - .34 * age) * expression * face;
        vec2 tilt = mix(relief(smoothMap), relief(linedMap), lines);
        vec2 st = vec2(tex.x, .5 + tex.y * .25);
        float roughness = mix(texture2D(smoothMap, st).r, texture2D(linedMap, st).r, lines);
        vec3 N = normalize(base + (T*tilt.x + B*tilt.y) * 2.35 * inversesqrt(max(1.e-25,max(dot(T,T),dot(B,B)))));
        vec3 skin = mix(texture2D(young, tex).rgb, texture2D(old, tex).rgb, .76 * age);
        skin *= tone / vec3(.67954, .33245, .17789);
        vec2 cell = tex * 255. + scatter;
        float dotSize = hash(floor(cell));
        float cheeks = 1. - smoothstep(.015, .068, abs(tex.x - .43));
        cheeks *= 1. - smoothstep(.07, .16, abs(tex.y - .49));
        vec2 center = .25 + .5 * vec2(hash(floor(cell) + 32.), hash(floor(cell) + 19.));
        float spot = 1. - smoothstep(.13 * dotSize, .25, length(fract(cell) - center));
        skin *= 1. - freckles * .56 * cheeks * spot * smoothstep(.72, .94, dotSize);
        float grain = hash(floor(tex * 1730.)) - .5;
        float root = min(1., max(cover.g * (1.46 - .36*cover.g), cover.b * 1.53) * (1. + grain * .18));
        skin = mix(skin, dye * (.46 + .35 * grain), root);
        float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
        float shade = 0.;
        for (int i = 0; i < 8; ++i) {
          float f = (float(i) + jitter) / 8.;
          float radius = .0015 + .042 * f * f;
          vec2 offset = key.xy + vec2(.2) * sin(float(i) * 2.4 + jitter * 4.);
          float h = heightAt(v, offset * radius) - radius * key.z;
          shade += smoothstep(.00045, .001 + radius * .55, h) * (1. - smoothstep(.035, .09, h));
        }
        float sun = 1. - .79 * smoothstep(.0, 4.6, shade);
        float facing = dot(mix(base, N, .64), key);
        vec3 wrap = vec3(.43,.29,.24);
        vec3 diffuse = max(vec3(0.), (facing + wrap) / (1. + wrap));
        float bounce = max(0., dot(base, fill));
        float rim = pow(max(0., dot(base, edgeLight)), 3.);
        float fresnel = pow(1. - clamp(dot(view,base), 0., 1.), 3.);
        float gloss = 1. - roughness;
        float spec = max(0., dot(normalize(key + view), N));
        float sheen = .034 * pow(spec, 12.) + .21 * gloss * gloss * pow(spec, 34. + 88.*gloss);
        vec3 light = vec3(.12,.109,.115) + vec3(.148,.17,.217) * bounce;
        light += diffuse * vec3(1.03,1.,.96) * mix(vec3(.12,.05,.025), vec3(1.), sun);
        light += rim * vec3(.63,.80,.99);
        vec3 color = skin * light * (1. + grain * .078);
        color += (sun * sheen * (1. + .58*grain) + (.024 + rim*.19) * fresnel) * (1. - root);
        color *= pow(cover.r, 1.65);
        gl_FragColor = vec4(color / (1. + .18 * max(color - .42, vec3(0.))), 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const rest = pos.array.slice();
  geometry.setAttribute('slot', attribute(new Uint8Array(original.length), 1));
  function update({ xyz, rest: neutral }, spec, hair, beard, brows, expression, strength) {
    const { browL = 0, browR = 0, smileL = 0, smileR = 0, frown = 0, squint = 0 } = expressions[expression];
    uniforms.folds.value.set(Math.max(browL, frown), Math.max(smileL, squint),
      Math.max(browR, frown), Math.max(smileR, squint)).multiplyScalar(strength);
    for (let i = 0; i < original.length; i++) {
      const a = original[i];
      pos.setXYZ(i, xyz[3 * a], xyz[3 * a + 1], xyz[3 * a + 2]);
      for (let k = 0; k < 3; k++) rest[3 * i + k] = neutral[3 * a + k];
      shade.array[3 * i] = ao[a];
      shade.array[3 * i + 1] = Math.max(hair[a], brows[a]);
      shade.array[3 * i + 2] = beard[a];
    }
    pos.needsUpdate = shade.needsUpdate = true;
    geometry.computeVertexNormals();
    uniforms.tone.value.set(spec.skin.tone);
    uniforms.dye.value.set(spec.hairC).lerp(new THREE.Color(0xaca8a0), spec.grey * .74);
    uniforms.age.value = spec.skin.age;
    uniforms.freckles.value = spec.skin.freckles;
    uniforms.scatter.value = spec.seed % 211;
  }
  return { geometry, rest, update };
}

function eyes(scene, lighting) {
  const color = new THREE.Color();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...lighting, iris: { value: color } },
    vertexShader: `
      varying vec3 gaze, view, localView;
      void main() {
        gaze = position;
        float cap = max(0., 1. - dot(position.xy,position.xy) / (.46*.46)) * step(position.z,0.);
        vec3 shell = position - vec3(0.,0.,.044 * pow(cap,1.22));
        vec4 p = modelViewMatrix * vec4(shell, 1.);
        view = -p.xyz;
        localView = view * normalMatrix;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      ${studio}
      uniform vec3 iris;
      uniform mat3 normalMatrix;
      varying vec3 gaze, view, localView;
      float fibers(float x) {
        vec2 p = fract(floor(x) * vec2(.1031,.1031) + vec2(0.,.1031));
        p *= p + 33.33;
        return mix(fract(p.x*p.x), fract(p.y*p.y), smoothstep(.0, 1., fract(x)));
      }
      void main() {
        vec3 g = normalize(gaze), v = normalize(view);
        float cap = max(0., 1. - dot(g.xy,g.xy) / (.46*.46)) * step(g.z,0.);
        float slope = 2. * .044 * 1.22 / (.46*.46) * pow(cap,.22);
        vec3 cornea = normalize(vec3(g.xy * (1. - slope * g.z), g.z));
        vec3 n = normalize(normalMatrix * cornea);
        vec3 ray = refract(-normalize(localView), cornea, 1. / 1.376);
        vec2 uv = g.xy + ray.xy * (.153 * cap / max(.3, ray.z));
        float d = length(uv), a = atan(uv.y,uv.x) * .159155 + .5;
        float arc = fibers(41.*a + .17*sin(26.*d));
        float grain = fibers(121.*a + arc + .29*sin(41.*d));
        float ring = .212 + arc*.052;
        float collarette = 1. - smoothstep(.0,.068,abs(d - ring));
        vec3 pigment = mix(iris, vec3(dot(iris, vec3(1./3.))), .26);
        vec3 inner = pigment * max(.22, .41 + arc*.53 + grain*.72 - .82*uv.y);
        inner *= clamp((d - .115) / .12, .48, 1.);
        inner += vec3(.056,.031,.012) * collarette;
        inner *= 1. - .78 * smoothstep(.31,.425,d + .018*grain);
        inner = mix(vec3(.003,.002,.002), inner, smoothstep(.147,.165,d));
        float corner = smoothstep(.47,.85,d);
        vec3 white = mix(vec3(.32,.293,.278), vec3(.194,.103,.092), corner);
        vec3 c = mix(inner, white, smoothstep(.384,.451,d + .007 * (arc - .5)));
        float lid = 0., shelter = 0.;
        for (int i = 1; i <= 12; ++i) {
          float h = float(i) * .00055;
          lid += smoothstep(-.0014, .0005, heightAt(view, vec2(-h*.34,h)));
          float reach = h * 5.;
          float blocker = heightAt(view, key.xy * reach) - key.z * reach;
          shelter += smoothstep(-reach*.34, reach*.34, blocker);
        }
        float sun = 1. - .83 * smoothstep(.0,3.8,shelter);
        c *= .35 + .84 * sun * max(0., dot(n,key)) + .21 * max(0., dot(n,fill));
        float shadow = 1. - .69 * smoothstep(.0,12.,lid);
        float wet = 0.;
        for (int i = 1; i <= 3; ++i) {
          float lower = heightAt(view, vec2(0.,-.00025 * float(i)));
          wet += smoothstep(-.0012,.0001,lower) * (1. - smoothstep(.0008,.0025,lower)) / 3.;
        }
        wet *= max(.13, 1. - abs(n.x + .26) / .53);
        float side = max(heightAt(view, vec2(-.0012,0.)), heightAt(view, vec2(.0012,0.)));
        shadow *= 1. - .4 * smoothstep(-.001, .0012, side);
        vec3 reflected = reflect(-v,n);
        float pane = length(reflected - normalize(vec3(-.18,.165,1.)));
        float window = 1. - smoothstep(.046,.145,pane);
        float softbox = 1. - smoothstep(.19,.46,length(reflected - key));
        float bounce = max(0.,dot(reflected, fill));
        vec3 reflection = vec3(.42 * window + .30 * softbox * sun) + vec3(.026,.031,.038) * pow(bounce, 18.);
        c = c * shadow + reflection * (1. - .88 * smoothstep(5.,12.,lid)) + vec3(.20,.187,.17) * wet * shadow;
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sphere = new THREE.SphereGeometry(1, 96, 64);
  const pair = [0, 1].map(() => new THREE.Mesh(sphere, material));
  scene.add(...pair);
  return { pair, update(xyz, spec, glance) {
    color.set(spec.eyes);
    pair.forEach((mesh, i) => {
      const k = xyz.length - 10 + i * 5, r = xyz[k + 3];
      mesh.position.fromArray(xyz, k);
      mesh.scale.set(r, r, xyz[k + 2] - xyz[k + 4]);
      mesh.rotation.set(-.038, glance + Math.atan2(mesh.position.x, .83), 0, 'ZYX');
    });
  } };
}

function shirt(data, scene) {
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(attribute(words(data.cloth), 1));
  const offset = 3 * (data.skinCount + data.mouthCount);
  const positions = attribute(new Float32Array(metres(data.base).length - 10 - offset), 3);
  geometry.setAttribute('position', positions);
  const collar = new THREE.Plane(new THREE.Vector3(0, -1, .2).normalize(), -.142);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: 0x263236, roughness: .88, side: THREE.DoubleSide, clippingPlanes: [collar],
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return xyz => {
    positions.array.set(xyz.subarray(offset, -10));
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < positions.array.length; i++) positions.array[i] += normal.array[i] * .007;
    positions.needsUpdate = true;
  };
}

const bundles = {
  hair: { copies: 3, spread: .005, gloss: 1, radius: .12, grey: 1 },
  beard: { copies: 6, spread: .0038, gloss: .28, radius: .19, grey: 1 },
  brows: { copies: 4, spread: .0013, gloss: .09, radius: .48, grey: .4 },
  lashes: { copies: 1, spread: 0, gloss: .06, radius: 1.32, grey: 0 },
};

function scalpGroom(data, roots) {
  const layer = groom(data), indices = words(data.indices), weights = bytes(data.weights);
  for (let i = 0; i < layer.count; i++) {
    let density = 0;
    for (let j = 3 * i; j < 3 * i + 3; j++) density += weights[j] * roots[indices[j]];
    const taper = THREE.MathUtils.smoothstep(density / (255 * 255), .14, .48);
    layer.fibers[4 * i] = Math.round(layer.fibers[4 * i] * (.045 + .955 * taper));
  }
  return layer;
}

function strands(scene, layer, kind) {
  const { steps, count, fibers, fit } = layer;
  const bundle = bundles[kind], scalp = kind === 'hair';
  const copies = scalp && steps <= 7 ? 5 : bundle.copies;
  const subdivisions = scalp && steps > 7 ? Math.min(3, Math.ceil(steps / 6)) : 1;
  const width = 1024, height = Math.ceil(steps * count / width);
  const samples = new Float32Array(width * height * 4);
  const curves = new THREE.DataTexture(samples, width, height, THREE.RGBAFormat, THREE.FloatType);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = count * copies;
  geometry.setAttribute('look', new THREE.InstancedBufferAttribute(fibers, 4, false, copies));
  const index = [];
  for (let i = 0; i < 2 * subdivisions * (steps - 1); i += 2) index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  geometry.setIndex(index);
  const uniforms = {
    curves: { value: curves }, steps: { value: steps }, copies: { value: copies }, subdivisions: { value: subdivisions },
    dye: { value: new THREE.Color() }, grey: { value: 0 }, pixel: { value: 0 },
    spread: { value: bundle.spread }, gloss: { value: bundle.gloss }, radius: { value: bundle.radius }, scalp: { value: scalp },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true, uniforms,
    vertexShader: `
      ${lights}
      attribute vec4 look;
      uniform sampler2D curves;
      uniform int steps, copies, subdivisions;
      uniform vec3 dye;
      uniform float pixel, gloss, grey, spread, radius;
      uniform bool scalp;
      varying vec4 fiber;
      varying vec2 edge;
      vec3 knot(int i) {
        return texelFetch(curves, ivec2(i % ${width}, i / ${width}), 0).xyz;
      }
      void main() {
        int j = gl_VertexID / 2;
        int k = min(j / subdivisions, steps - 2);
        int i = gl_InstanceID / copies * steps + k;
        vec3 a = knot(i), b = knot(i + 1);
        vec3 left = k > 0 ? knot(i-1) - 2.*a + b : vec3(0.);
        vec3 right = k < steps-2 ? knot(i+2) - 2.*b + a : vec3(0.);
        float u = float(j) / float(subdivisions) - float(k), v = 1. - u;
        vec3 point = mix(a,b,u) + (left*v*v*v + right*u*u*u) / 6.;
        vec3 along = b - a + .5 * (right*u*u - left*v*v);
        float t = float(j) / float(subdivisions * (steps - 1));
        vec3 seed = fract(float(gl_InstanceID + 1) * vec3(.1031,.1030,.0973));
        seed += dot(seed, seed.yzx + 33.33);
        seed = fract((seed.xxy + seed.yxx) * seed.zyx);
        bool core = gl_InstanceID % copies == 0;
        if (!core) {
          vec3 wave = sin(6.28 * (seed + t * (1. + seed.y)));
          point += spread * ((seed - .5) * (.8 + .7*t) + wave * (.05 + .23*t));
        }
        float thickness = radius * (.74 + .52*seed.x);
        if (scalp && core) thickness = .025 + .37 * smoothstep(.0,.15,t);
        thickness *= look.x * .00001 * (1. - .975 * pow(t,1.7));
        vec3 tangent = normalize(normalMatrix * along + vec3(1e-8));
        vec3 p = (modelViewMatrix * vec4(point,1.)).xyz;
        vec2 axis = tangent.xy + tangent.z * p.xy / -p.z;
        vec2 across = normalize(vec2(-axis.y,axis.x) + 1e-6);
        float px = -p.z * pixel / projectionMatrix[1][1];
        float width = thickness / px;
        edge = vec2((gl_VertexID % 2 == 0 ? -1. : 1.) * (width + .5), width);
        p.xy += across * edge.x * px;
        gl_Position = projectionMatrix * vec4(p,1.);
        vec3 N = normalize(normalMatrix * (point - vec3(0.,0.,.065)));
        float diffuse = .42 + .83 * max(dot(N,key),0.);
        float tilt = dot(normalize(key-normalize(p)), tangent) + .045;
        float rim = pow(max(dot(N,edgeLight),0.),3.);
        float spec = exp(-26.*tilt*tilt);
        vec3 pigment = mix(dye, vec3(.34,.32,.3), grey*.32 + (1.-step(grey,seed.z))*.68);
        float tone = (.43 + .51*seed.x + .28*look.y/255.) * look.z/255. * (.72 + look.w/460.);
        vec3 sheen = gloss * (.044 * spec * diffuse + vec3(.049,.058,.067) * rim);
        float opacity = .72 + .23*seed.y;
        if (scalp) opacity *= (core ? .7 : 1.) * (.36 + .64*smoothstep(.0,.12,t));
        opacity *= .56 + .44*smoothstep(3.,7.,look.x);
        fiber = vec4((pigment * tone * diffuse + sheen) * (.68 + .46*t), opacity);
      }`,
    fragmentShader: `
      varying vec4 fiber;
      varying vec2 edge;
      void main() {
        float coverage = clamp(min(edge.x+.5,edge.y)-max(edge.x-.5,-edge.y),0.,1.);
        float feather = 1. - .54 * smoothstep(.15, 1., abs(edge.x) / max(edge.y,.65));
        gl_FragColor = vec4(fiber.rgb, fiber.a * coverage * feather);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.onBeforeRender = renderer => { uniforms.pixel.value = 2 / renderer.domElement.height; };
  scene.add(mesh);
  return {
    update(xyz, spec) {
      uniforms.dye.value.set(kind === 'lashes' ? 0x18120e : spec.hairC);
      uniforms.grey.value = spec.grey * bundle.grey;
      const fitted = fit(xyz);
      for (let i = 0, j = 0; i < fitted.length; i += 3, j += 4) {
        samples[j] = fitted[i];
        samples[j + 1] = fitted[i + 1];
        samples[j + 2] = fitted[i + 2];
      }
      curves.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); geometry.dispose(); material.dispose(); curves.dispose(); },
  };
}

export async function portrait(canvas, clay, measure) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .02, 4);
  const light = new THREE.DirectionalLight(0xffefd8, 2.35);
  light.position.set(.5, .8, -.6);
  scene.add(light, new THREE.HemisphereLight(0xe4efff, 0x928581, 1.28));
  const loader = new THREE.TextureLoader();
  const [data, young, old, smooth, lined] = await Promise.all([asset('head'),
    ...['color/0', 'color/1', 'relief/0', 'relief/1'].map(name => loader.loadAsync('/create/model/' + name))]);
  for (const map of [young, old, smooth, lined]) map.flipY = false;
  young.colorSpace = old.colorSpace = THREE.SRGBColorSpace;
  const depth = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024) });
  const lighting = { faceDepth: { value: depth.depthTexture }, projection: { value: camera.projectionMatrix } };
  const morph = rig(data), skin = complexion(data, scene, lighting, young, old, smooth, lined);
  const iris = eyes(scene, lighting), clothes = shirt(data, scene);
  const surface = new THREE.Mesh(skin.geometry, new THREE.MeshBasicMaterial({ colorWrite: false }));
  surface.frustumCulled = false;
  const teeth = mouth(data, scene, lighting);
  const lashes = strands(scene, groom(data.lashes), 'lashes');
  const layers = new Map(), current = {};
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let revision = 0, active, angle, drawClay;
  const kinds = ['hair', 'beard'];
  function render() {
    renderer.setRenderTarget(depth);
    renderer.render(surface, camera);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  function draw(changed = false) {
    render();
    if (!active) return;
    drawClay ??= mannequin(clay, skin.geometry, skin.rest, [], [...iris.pair, teeth.mesh]);
    const mm = drawClay(scene, camera, angle.points, changed);
    measure(mm);
  }
  function view(settings) {
    angle = settings;
    const { yaw, pitch } = angle;
    if (canvas.width !== 1200) renderer.setSize(1200, 1200, false);
    camera.aspect = 1;
    camera.zoom = 1.09;
    camera.updateProjectionMatrix();
    const aim = new THREE.Vector3(0, -.025, .052);
    camera.position.setFromSphericalCoords(.83, (90 - pitch) * Math.PI / 180, Math.PI - yaw * Math.PI / 180).add(aim);
    camera.lookAt(aim);
    draw();
  }
  function load(p) {
    return Promise.all(kinds.map(kind => {
      const name = kind + '/' + p[kind];
      if (!layers.has(name)) layers.set(name, asset(name).catch(error => { layers.delete(name); throw error; }));
      return layers.get(name);
    }));
  }
  function apply({ p, expression, strength = 1, loaded }) {
    const spec = cast(p), form = morph(p, expression, strength), { xyz } = form;
    function update(kind, id, layer) {
      if (current[kind]?.id !== id) {
        current[kind]?.hair?.dispose();
        const roots = bytes(layer.roots), fibers = layer.strands;
        const guides = fibers && (kind === 'hair' ? scalpGroom(fibers, roots) : groom(fibers));
        current[kind] = { id, roots, hair: guides && strands(scene, guides, kind) };
      }
      current[kind].hair?.update(xyz, spec);
    }
    kinds.forEach((kind, i) => update(kind, p[kind], loaded[i]));
    const id = browIndex(p);
    update('brows', id, data.brows[id]);
    lashes.update(xyz, spec);
    skin.update(form, spec, current.hair.roots, current.beard.roots, current.brows.roots, expression, strength);
    iris.update(xyz, spec, expression === 'Skeptical' ? strength * .18 : 0);
    teeth.update(xyz);
    clothes(xyz);
  }
  async function change(p, expression, strength) {
    const request = ++revision;
    const loaded = await load(p);
    if (request !== revision) return;
    const previous = active;
    active = { p, expression, strength, loaded };
    if (previous?.p === p && previous.expression !== expression && !reducedMotion.matches) {
      const start = performance.now();
      const release = previous.expression === 'Neutral' ? 0 : 140;
      const engage = expression === 'Neutral' ? 0 : 220;
      for (;;) {
        const elapsed = await new Promise(requestAnimationFrame) - start;
        if (request !== revision) return;
        if (elapsed >= release + engage) break;
        const fading = elapsed < release, state = fading ? previous : active;
        const t = fading ? 1 - elapsed / release : (elapsed - release) / engage;
        apply({ ...state, strength: state.strength * t * t * (3 - 2 * t) });
        draw(true);
      }
    }
    apply(active);
    draw(true);
  }
  async function thumbnail(p, target, expression = 'Neutral') {
    const loaded = await load(p);
    if (!active) return;
    apply({ p, expression, loaded });
    camera.aspect = target.width / target.height;
    camera.zoom = 1.18;
    camera.position.set(.13, -.01, -.77);
    camera.lookAt(0, -.01, .052);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(1);
    renderer.setSize(target.width, target.height, false);
    render();
    target.getContext('2d').drawImage(canvas, 0, 0);
    apply(active);
    view(angle);
  }
  return { view, change, thumbnail };
}
