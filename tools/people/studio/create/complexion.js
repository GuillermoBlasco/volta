import * as THREE from '../three.module.js';

export const skinShader = `
  uniform sampler2D pores, folds;
  uniform vec2 offset, surface;
  uniform vec3 tint;
  uniform vec4 creases;
  varying vec3 patchCoord;

  vec3 skinColor(vec3 base) {
    vec2 uv = clamp(patchCoord.xy, 0., 1.);
    vec4 field = texture2D(pores, uv);
    vec3 grain = texture2D(pores, fract(uv - offset)).rgb;
    float amount = patchCoord.z * field.a;
    float pore = (grain.r - .5) * amount * surface.x;
    float flush = (field.g - .5) * amount * surface.x;
    float spot = grain.b * amount * surface.y;
    float depth = dot(texture2D(folds, uv), creases) * patchCoord.z;
    vec3 value = vec3(1. + pore * .56 - depth * .33);
    value += flush * vec3(.07, -.19, -.16) - spot * vec3(.39, .57, .62);
    float height = .46 * pore - .48 * depth;
    float relief = dFdy(height) - .55 * dFdx(height);
    return base * tint * pow(max(value, vec3(.02)), vec3(.46)) * (1. + .24 * relief);
  }
`;

/** Project onto the fitted neutral head once. Pores and creases then travel with the same vertices as in Cycles. */
export function complexion(geometry, basis, meta, data, uniforms) {
  const [origin, across, back, up] = meta.skinFrame.map(v => new THREE.Vector3(...v));
  const coords = new Float32Array(basis.length);
  const local = new THREE.Vector3();
  for (let i = 0; i < coords.length; i += 3) {
    local.fromArray(basis, i).sub(origin).multiplyScalar(1000);
    coords[i] = local.dot(across) / 192 + .5;
    coords[i + 1] = (local.dot(up) + 120) / 192;
    coords[i + 2] = 1 - THREE.MathUtils.smoothstep(local.dot(back), 6, 42);
  }
  geometry.setAttribute('skinCoord', new THREE.BufferAttribute(coords, 3));
  const length = data.byteLength / 2, size = Math.sqrt(length / 4);
  for (const [i, name] of ['pores', 'folds'].entries()) {
    const texture = new THREE.DataTexture(new Uint8Array(data, i * length, length), size, size);
    texture.generateMipmaps = true;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.needsUpdate = true;
    uniforms[name] = { value: texture };
  }
  const tint = new THREE.Vector3(1, 1, 1), offset = new THREE.Vector2(), surface = new THREE.Vector2();
  const creases = new THREE.Vector4();
  const groups = meta.folds.map(row => new THREE.Vector4(...row));
  for (const [key, value] of Object.entries({ tint, offset, surface, creases })) uniforms[key] = { value };
  let age = 0;
  function apply(look) {
    const value = key => (look[key] ?? 0) / 100;
    const pattern = look['Skin pattern'] ?? 0, warmth = value('Warmth');
    const d = value('Skin tone') * (look['Skin tone'] < 0 ? .23 : 1);
    age = value('Age lines');
    const gain = x => Math.exp(.46 * x);
    tint.set(gain(-.91 * d + .066 * warmth), gain(-1.08 * d - .033 * warmth), gain(-1.22 * d - .19 * warmth));
    offset.set(2 * pattern, pattern).divideScalar(size);
    surface.set(value('Skin texture'), value('Freckles'));
    uniforms.eyeLook.value.set(value('Iris tone'), value('Iris size'), value('Eye detail'));
  }
  function pose(weights) {
    creases.setScalar(.78 * age);
    for (let i = 1; i < weights.length; i++) {
      if (weights[i]) creases.addScaledVector(groups[i], weights[i] * (.54 * surface.x + .3 * age));
    }
  }
  return { apply, pose };
}
