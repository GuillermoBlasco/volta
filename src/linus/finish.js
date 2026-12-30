import * as THREE from 'three';
import { U } from '../data.js';
import '../light/chunks.js';

const PARS = `
varying vec3 sP, sN; varying vec4 sC, sL; varying vec2 sK; uniform float uNight;
float sHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + 1.), f.x), f.y); }
float sFine(vec2 p) { vec2 w = fwidth(p); return mix(sNoise(p) - .5, 0., smoothstep(.35, 1.1, max(w.x, w.y))); }
#define KIND(k) (abs(sK.x - k) < .5)
vec3 surface(vec3 c) {
  vec3 a = abs(sN); vec2 q = a.y > a.x && a.y > a.z ? sP.zx : a.x > a.z ? sP.zy : sP.xy; float f = 1.;
  if (KIND(1.)) { vec2 g = q.yx * vec2(1.6, 38.); if (a.y <= .7) g = q.yx * vec2(1.6, 38.).xy; f += .34 * sFine(g + 3. * sNoise(q * 1.7)) + .22 * sFine(g * vec2(2., 3.1)); }
  else if (KIND(2.)) f += .05 * (sNoise(q * 1.3) - .5) + .07 * sFine(q * 9.) + .05 * sFine(q * 70.);
  else if (KIND(3.)) f += .26 * sFine(q * 330.) + .1 * sFine(q * vec2(24., 90.)) + .06 * sFine(q * 5.);
  else if (KIND(4.)) f += .22 * sFine(q * 7.) + .2 * sFine(q * 42.) + .12 * sFine(q * 190.);
  else if (KIND(5.)) f += .3 * sFine(q * 21.);
  else if (KIND(6.)) f += .16 * (sNoise(q * .9) - .5) + .16 * sFine(q * 26.) + .24 * sFine(q * 160.);
  else if (KIND(8.)) { f = 1.5 + .9 * sFine(q * 11.) + 1.5 * sFine(q * vec2(150., 95.)); c = mix(c, c.grr * vec3(1.05, .75, .3), .25 + .5 * sFine(q * 60.)); }
  return c * max(f, 0.);
}
const vec3 LAMP = vec3(1., .69, .4);
vec3 kept(bool leaf) {
  vec3 l = sL.rgb * sL.rgb; float open = smoothstep(.1, .6, l.r); vec3 sky = mix(vec3(dot(lSky, vec3(.21, .72, .07))) * vec3(1.05, 1., .93), lSky, mix(.2, 1., open));
  return sky * (pow(l.r, .45) * mix(3.3, 1., open) * (leaf ? 1.3 : 1.) + .2) + lSunC * pow(l.g * .5, .8) * .8 + LAMP * l.b * (.08 + 2.4 * uNight);
}`;
const LIGHT = `{ vec3 e = kept(KIND(5.)); float open = clamp(sL.r * 1.3, .1, 1.); vec3 shine = reflectedLight.indirectSpecular; shine = mix(vec3(dot(shine, vec3(.21, .72, .07))), shine, open);
  reflectedLight.indirectDiffuse = diffuseColor.rgb * e * .318; reflectedLight.indirectSpecular = mix(shine * open, tone * e * .34, metalnessFactor * (1. - .6 * open)); }`;
const GLOW = `if (KIND(7.)) totalEmissiveRadiance += LAMP * mix(.7, 3.4, uNight); else if (KIND(9.)) totalEmissiveRadiance += diffuseColor.rgb * mix(2., 1.2, uNight);
  else if (KIND(10.)) totalEmissiveRadiance += (lSky * .34 + lSunC * .1) * vec3(1., .97, .86);`;

/** A material lit by what tools/linus/bake.py stored at each corner. With clear, a pane that mirrors the sky at a flat angle. */
function material(clear) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: clear, depthWrite: !clear }); m.name = 'studio ' + (clear ? 'glass' : 'solid');
  m.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC, aL, aK; varying vec3 sP, sN; varying vec4 sC, sL; varying vec2 sK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nsP = position; sN = normal; sC = aC; sL = aL; sK = vec2(aK.x, aK.y / 255.);');
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS)
      .replace('#include <color_fragment>', `diffuseColor.rgb = surface(sC.rgb * sC.rgb); vec3 tone = diffuseColor.rgb;${clear ? ' { float flat1 = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))); diffuseColor.a = clamp(sK.y + .5 * pow(flat1, 4.), 0., 1.); }' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(sC.a, .06);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sL.a;').replace('#include <emissivemap_fragment>', GLOW).replace('#include <aomap_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'studio' + (clear ? 1 : 0); return m;
}
let made;
/** The two materials, made once for the page. Never dispose of them: the outside and the rooms share them. */
export const finishes = () => made ??= { solid: material(false), glass: material(true) };
