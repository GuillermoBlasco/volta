import * as THREE from 'three';
import { U } from '../data.js';
import { grains, reflective } from '../kit.js';
import { layerOf, sizeOf } from '../surfaces.js';
import { v } from '../light/pass.js';
import { AROUND, SEE_AROUND } from './reflect.js';

/** The colours the car comes in. base: under the lacquer, linear; metal: how much of it is flakes; flake: how much they glitter; flop: how much darker it gets where one looks along it. */
export const COLOURS = [
  { name: 'White', base: [.72, .725, .72], metal: 0, flake: .1, flop: .06 },
  { name: 'Night blue', base: [.010, .034, .098], metal: .55, flake: 1, flop: .5 },
  { name: 'Graphite', base: [.058, .061, .066], metal: .7, flake: .9, flop: .45 },
  { name: 'Pine green', base: [.012, .052, .036], metal: .5, flake: .9, flop: .5 },
  { name: 'Brick red', base: [.30, .022, .012], metal: .35, flake: .7, flop: .4 },
  { name: 'Silver', base: [.47, .48, .49], metal: .8, flake: .8, flop: .4 },
];
const LAMPS = ['day', 'head', 'tail', 'brake', 'turn_l', 'turn_r', 'reverse'], KIND = { plain: 0, disc: 1, tyre: 2, weave: 3, alloy: 4, ribs: 5, pile: 6 };
/**
 * Everything on the car that is not paint and not see-through is one material that looks up its finish by number, so that a hundred parts cost a few draws.
 * c: colour, linear; r: roughness; m: metal; s: strength of the mirror; scan: a surface of src/surfaces.js; bump: how deep it goes; fine: the drawn grain; dust: how much road dust it takes;
 * kind: what else the shader does with it; glow: colour and strength of a lamp; lamp: which one.
 */
export const FINISHES = {
  paint_inner: { c: [.02, .021, .023], r: .5 }, gap: { c: [.0035, .0035, .0035], r: .95, s: .2 }, frit: { c: [.005, .005, .0052], r: .16, s: .8, dust: .3 },
  chrome: { c: [.56, .565, .57], r: .07, m: 1, scan: 'hands', dust: .7 }, satin: { c: [.45, .452, .455], r: .3, m: 1, scan: 'metal', bump: .05, dust: .7 }, steel: { c: [.42, .415, .405], r: .38, m: 1, scan: 'metal', bump: .2, dust: 1 },
  plastic_smooth: { c: [.0125, .0125, .013], r: .34, scan: 'hands', dust: .8 }, plastic_grain: { c: [.0165, .0165, .0162], r: .62, s: .6, scan: 'plastic', bump: .55, fine: .22, dust: 1 }, rubber: { c: [.0105, .0105, .0105], r: .72, s: .5, scan: 'rubber', bump: .3, dust: .7 },
  tyre: { c: [.0135, .0135, .014], r: .78, s: .4, scan: 'rubber', bump: .4, dust: 1, kind: 'tyre' }, alloy: { c: [.52, .525, .53], r: .3, m: .95, scan: 'metal', bump: .04, dust: .5, kind: 'alloy' }, alloy_dark: { c: [.055, .056, .06], r: .26, m: .75, scan: 'metal', bump: .03, dust: .6, kind: 'alloy' },
  disc: { c: [.5, .49, .48], r: .34, m: .9, kind: 'disc' }, caliper: { c: [.16, .16, .165], r: .5, m: .5, fine: .3, dust: 1 }, liner: { c: [.007, .007, .007], r: .96, s: .2, scan: 'cloth', bump: .5, dust: 1 },
  reflector: { c: [.86, .865, .87], r: .06, m: 1 }, lamp_housing: { c: [.016, .016, .018], r: .3 }, lens_clear: { c: [.3, .3, .31], r: .08, kind: 'ribs' },
  light_day: { c: [.5, .52, .55], r: .2, glow: [5.6, 6.1, 7], lamp: 'day' }, light_head: { c: [.55, .57, .6], r: .1, m: .6, glow: [26, 27, 30], lamp: 'head' }, light_tail: { c: [.2, .006, .006], r: .25, glow: [2.4, .012, .008], lamp: 'tail' }, light_brake: { c: [.22, .007, .006], r: .25, glow: [9, .05, .025], lamp: 'brake' },
  light_turn_l: { c: [.34, .26, .2], r: .25, glow: [9, 3.1, .12], lamp: 'turn_l' }, light_turn_r: { c: [.34, .26, .2], r: .25, glow: [9, 3.1, .12], lamp: 'turn_r' }, light_reverse: { c: [.5, .5, .5], r: .2, glow: [5, 4.9, 4.6], lamp: 'reverse' },
  plate: { c: [.74, .74, .72], r: .38, dust: .6 }, plate_text: { c: [.012, .012, .014], r: .4, dust: .4 },
  leather: { c: [.30, .27, .235], r: .5, s: .8, scan: 'leather', bump: .7 }, fabric: { c: [.07, .072, .076], r: .92, s: .3, scan: 'cloth', bump: .9, kind: 'weave' }, headliner: { c: [.36, .355, .34], r: 1, s: .15, scan: 'cloth', bump: .5, kind: 'pile' }, carpet: { c: [.022, .022, .023], r: 1, s: .1, scan: 'cloth', bump: 1.2, kind: 'pile' },
  dash_soft: { c: [.026, .026, .027], r: .6, s: .7, scan: 'leather', bump: .5 }, dash_hard: { c: [.018, .018, .0185], r: .48, s: .7, scan: 'plastic', bump: .4, fine: .1 }, wood: { c: [.19, .115, .062], r: .42, scan: 'wood', bump: .25 },
  screen: { c: [.006, .0065, .007], r: .1 }, mirror: { c: [.0125, .0125, .013], r: .34, dust: .3 }, mirror_glass_l: { c: [.62, .66, .7], r: .02, m: 1 }, mirror_glass_r: { c: [.62, .66, .7], r: .02, m: 1 }, mirror_glass_in: { c: [.5, .53, .56], r: .02, m: 1 },
};
const NAMES = Object.keys(FINISHES), ROWS = 4;
/** The number under which a finish stands in the table; unknown names get that of plain dark plastic. */
export const finishOf = name => { const i = NAMES.indexOf(name); return i < 0 ? NAMES.indexOf('plastic_smooth') : i; };
/** See-through things. through: the share of light that passes; film: how much haze lies on it; mirror: how strongly it mirrors, 1 = one face of plain glass; tint: what it adds of its own. */
export const GLASS = {
  glass_clear: { through: .80, film: .7, mirror: 1.7, tint: [.0015, .0025, .0025] }, glass_tinted: { through: .34, film: .7, mirror: 1.7, tint: [.0012, .0018, .0018] }, glass_roof: { through: .16, film: .6, mirror: 1.8, tint: [.0012, .0016, .0018] },
  lamp_cover: { through: .93, film: .15, mirror: 1.5, tint: [.0005, .0007, .001] }, lens_red: { through: .5, film: .2, mirror: 1.5, tint: [.045, .0007, .0005], red: true },
};

/** What all parts of one car share: `lit`, how strongly each lamp burns; `dirt`, 0 to 1; `at`, where the car is (x, height of the road, z) and `ahead`, the way it faces (x, z). */
export const shared = () => ({ lit: v(new Float32Array(LAMPS.length)), dirt: v(.35), at: v(new THREE.Vector3(0, -1e3, 0)), ahead: v(new THREE.Vector2(0, -1)), run: v(0) });
export const lampOf = name => LAMPS.indexOf(name);

const VERTEX = ['#include <common>', '#include <common>\nattribute vec4 aSh; varying vec3 kP, kN; varying float kA; flat varying float kI;'], BEGIN = ['#include <begin_vertex>', '#include <begin_vertex>\nkP = position; kN = normal; kA = aSh.x; kI = floor(aSh.y * 255. + .5);'];
const HEAD = `varying vec3 kP, kN; varying float kA; flat varying float kI; uniform sampler2D tNz; uniform mediump sampler2DArray tGr; uniform float cDirt, cRun; vec2 kG; float kRo, kFilm;
mat2x3 kFrame(vec3 n, vec2 q) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), A = cross(b, n), B = cross(n, a); vec2 u = dFdx(q), v = dFdy(q); vec3 T = A * u.x + B * v.x, S = A * u.y + B * v.y; float m = max(dot(T, T), dot(S, S)); m = m == 0. ? 0. : inversesqrt(m); return mat2x3(T * m, S * m); }
vec3 bent(vec3 n, vec2 q, vec2 g) { if (dot(g, g) == 0.) return n; mat2x3 f = kFrame(n, q); return normalize(n - f[0] * g.x - f[1] * g.y); }
vec2 beads(vec2 q, float top, float px) { float k = uWet * smoothstep(.0045, .0012, px); vec2 z = top > .5 ? q : q * vec2(1., .55); z.y -= cRun * (1. - top) * .3; vec4 d = texture(tGr, vec3(z * 3.6, 0.)), e = texture(tGr, vec3(q * 8., 0.)); vec2 u = (d.ba - .5) * .9 + (e.ba - .5) * .4, s = (texture(tGr, vec3(q.x * 7., (kP.y + cRun) * .45, 0.)).ba - .5) * (1. - top); return (u * smoothstep(.012, .05, dot(u, u)) + s * vec2(.22, .05)) * k; }
`;
const PLACE = 'vec3 kz = abs(kN); vec2 kQ = kz.y > kz.x && kz.y > kz.z ? kP.xz : kz.x > kz.z ? kP.zy : kP.xy; float kPx = max(length(dFdx(kP)), length(dFdy(kP))), kNr = 1. - smoothstep(.0025, .009, kPx); kG = vec2(0.); kFilm = 0.;\n';
/** What the car stands in front of, for the mirrored light: the live cube, and under the car the dark road, which the cube cannot know because the car itself is left out of it. */
const MIRROR = `${SEE_AROUND}
uniform vec3 cCar; uniform vec2 cAhead;
float beneath(vec3 p, vec3 R) { float down = -R.y; if (down < .004) return 1.; float t = max(p.y - cCar.y, 0.) / down; if (t > 9.) return 1.; vec2 g = (p + R * t).xz - cCar.xz, o = vec2(dot(g, vec2(-cAhead.y, cAhead.x)), dot(g, cAhead)), e = abs(o) - vec2(.80, 2.12); float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.); return mix(1., .07 + .93 * smoothstep(-.35, .75, d), smoothstep(9., 5., t)); }
vec3 seen(vec3 was, vec3 p, vec3 n, float rough) { vec3 R = reflect(-normalize(cameraPosition - p), n); vec4 s = carSee(p, R, max(0., 1.2 + log2(max(rough, .02) * 2.2) * 1.35 + 5.2 * rough)); if (s.a < .0006) s.rgb = min(s.rgb, vec3(5.)); return mix(was, s.rgb * beneath(p, R), cOn); }`;
const LOOK_ROUND = `#if defined(RE_IndirectSpecular)
{ vec3 cP = lW + vec3(0., vLand, 0.); mat3 cV = mat3(viewMatrix); if (cOn > 0.) {
  if (material.roughness < .62) radiance = mix(seen(radiance, cP, normalize(geometryNormal * cV), material.roughness), radiance, smoothstep(.36, .62, material.roughness));
  #ifdef USE_CLEARCOAT
    clearcoatRadiance = seen(clearcoatRadiance, cP, normalize(geometryClearcoatNormal * cV), material.clearcoatRoughness);
  #endif
} }
#endif
#include <lights_fragment_end>`;
/** Corners get less light from all round. Light that is thrown back and forth between pale faces comes out again, so a white shut line is less dark than a black one. */
const SHADE = `{ float a = kA, nv = saturate(dot(geometryNormal, geometryViewDir)); vec3 back = clamp(diffuseColor.rgb, 0., .9); reflectedLight.indirectDiffuse *= a / (1. - back * (1. - a)); float so = computeSpecularOcclusion(nv, a, material.roughness); reflectedLight.indirectSpecular *= so;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= computeSpecularOcclusion(saturate(dot(geometryClearcoatNormal, geometryViewDir)), a, material.clearcoatRoughness);
  #endif
}`;
/** Road dust: what the wheels throw up low on the body and behind them, a little on whatever lies flat. */
const FILM = `{ vec4 a = texture2D(tNz, kQ * .8), b = texture2D(tNz, kQ * 3.1); float low = exp(-max(kP.y - .17, 0.) * 5.2), top = smoothstep(.6, .97, kN.y); kFilm = clamp((low * (.25 + .95 * a.g) + top * (.05 + .16 * b.a * a.r) + (.04 + .12 * a.g) * b.r) * cDirt, 0., .8) * (1. - .5 * uWet); }`;

function dress(m, s, S, { look, normal = '', coat = '', rough = '', metal = '', glow = '', spec = '', last = '', extra = '' }) {
  Object.assign(s.uniforms, { ...grains, uWet: U.uWet, uNight: U.uNight, cDirt: S.dirt, cRun: S.run, cCar: S.at, cAhead: S.ahead, ...AROUND, ...m.userData.own });
  s.vertexShader = s.vertexShader.replace(...VERTEX).replace(...BEGIN);
  const put = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('paint: three.js changed ' + a); s.fragmentShader = s.fragmentShader.replace(a, () => b); }, after = (n, b) => b && put(`#include <${n}>`, `#include <${n}>\n${b}`);
  put('#include <common>', `#include <common>\nuniform float uWet, uNight;\n${HEAD}\n${extra}`); after('lights_physical_pars_fragment', MIRROR); after('color_fragment', PLACE + look); after('roughnessmap_fragment', rough); after('metalnessmap_fragment', metal); after('normal_fragment_maps', normal); after('clearcoat_normal_fragment_maps', coat); after('emissivemap_fragment', glow); after('lights_physical_fragment', spec);
  put('#include <lights_fragment_end>', LOOK_ROUND); put('#include <aomap_fragment>', SHADE); if (last) put('#include <opaque_fragment>', last);
}
/** kit.reflective() brings the drawn street, which is what one sees while the live cube is off. */
function make(m, S, key, parts) { m.onBeforeCompile = s => dress(m, s, S, parts); m.customProgramCacheKey = () => key; reflective(m); return m; }

const PAINT = {
  extra: 'uniform vec3 cBase; uniform vec4 cHow;\nvec3 flake(vec3 p) { vec3 i = floor(p); return fract(sin(vec3(dot(i, vec3(127.1, 311.7, 74.7)), dot(i, vec3(269.5, 183.3, 246.1)), dot(i, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }',
  look: `${FILM} { float face = abs(dot(normalize(vNormal), normalize(vViewPosition))), n = texture2D(tNz, kQ * .8).g; diffuseColor.rgb = cBase * (.985 + n * .03) * mix(1., mix(1. - cHow.z, 1. + cHow.z * .55, face * face), step(.001, cHow.z)); kRo = .42; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.155, .14, .118), kFilm); }`,
  rough: 'roughnessFactor = mix(kRo, .85, kFilm);', metal: 'metalnessFactor = cHow.x * (1. - kFilm);',
  // flakes: tiny mirrors under the lacquer, each tilted its own way; farther off they are too small to see and only broaden the shine
  normal: 'vec3 kLacquer = normal; if (cHow.y > 0.) { float near = smoothstep(.0011, .00025, kPx) * cHow.y * (1. - kFilm); if (near > 0.) { vec3 f = flake(kP * 2100.) - .5; normal = normalize(normal + (f * step(.28, abs(f.x + f.y)) * .55) * near); } }',
  // lacquer is never quite flat: it runs a little as it dries
  coat: '{ vec2 w = (texture2D(tNz, kQ * 1.9).rg - .5) * .0055 + (texture(tGr, vec3(kQ * 2.2, 0.)).rg - .5) * .012 * kNr; if (uWet > .05) w += beads(kQ, smoothstep(.55, .95, kN.y), kPx); clearcoatNormal = bent(kLacquer, kQ, w); }',
  spec: 'material.clearcoat *= 1. - kFilm * .9; material.clearcoatRoughness = min(1., material.clearcoatRoughness + kFilm * .4);',
};
const SOLID = {
  extra: 'uniform highp sampler2D cFinish; uniform float cLit[7]; vec4 kF1, kF2, kF3; float tooth(float x) { return 1. - smoothstep(.3, 1.2, fwidth(x)); }',
  look: `int kRow = int(kI); { vec4 a = texelFetch(cFinish, ivec2(0, kRow), 0); kF1 = texelFetch(cFinish, ivec2(1, kRow), 0); kF2 = texelFetch(cFinish, ivec2(2, kRow), 0); kF3 = texelFetch(cFinish, ivec2(3, kRow), 0); diffuseColor.rgb = a.rgb; kRo = a.a; float kind = kF2.w;
    if (kF1.z > .5) { vec4 t = texture(tGr, vec3(kQ * kF2.z, kF1.z)) - .5; kG += t.rg * kF1.w; kRo += t.b * .35 * (kF1.x > .5 ? .6 : 1.); diffuseColor.rgb *= 1. + t.a * min(kF1.w, 1.) * .9; }
    if (kF2.x > 0.) kG += (texture(tGr, vec3(kQ * 11., 0.)).rg - .5) * kF2.x * kNr;
    ${FILM} float dust = kFilm * kF2.y; float R = length(kP.yz);
    if (abs(kind - 1.) < .5) { float g = sin(R * 5200.) * tooth(R * 5200. / 6.283); kRo += .06 * g; diffuseColor.rgb *= .93 + .07 * g; dust = 0.; }
    if (abs(kind - 2.) < .5) { float n = texture2D(tNz, kQ * vec2(1.3, .9)).a, side = smoothstep(.35, .8, abs(kN.x)), run = smoothstep(.318, .338, R); dust = (.10 + .5 * run * n + .22 * side * n * smoothstep(.225, .30, R)) * cDirt * 1.5; diffuseColor.rgb *= mix(1., 1.25, run); }
    if (abs(kind - 3.) < .5) { vec2 z = kQ * 2300.; float o = sin(z.x) * sin(z.y), k = tooth(z.x) * tooth(z.y); diffuseColor.rgb *= 1. + o * .22 * k; kG += vec2(cos(z.x) * sin(z.y), sin(z.x) * cos(z.y)) * .14 * k; }
    if (abs(kind - 4.) < .5) dust = (.05 + .4 * smoothstep(.12, .05, R) + .3 * smoothstep(.20, .245, R)) * cDirt * (.5 + texture2D(tNz, kQ * 3.).g);
    if (abs(kind - 5.) < .5) kG.x += sin(kQ.x * 2100.) * .25 * tooth(kQ.x * 2100.);
    dust = clamp(dust, 0., .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .135, .115) * (abs(kind - 2.) < .5 || diffuseColor.r < .02 ? .45 : 1.), dust); kRo = mix(kRo, .88, dust); kF1.x *= 1. - dust;
    if (abs(kind - 3.) < .5 || abs(kind - 6.) < .5) { float e = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb *= 1. + e * e * e * 1.1; }
    if (uWet > .05 && kP.y > .1) { kRo *= mix(1., .7, uWet * step(.02, kF2.y)); } }`,
  rough: 'roughnessFactor = clamp(kRo, .03, 1.);', metal: 'metalnessFactor = kF1.x;', normal: 'normal = bent(normal, kQ, kG);',
  // a lamp is brightest where one looks straight into it
  glow: 'if (kF3.w > .5) { float on = cLit[int(kF3.w + .5) - 1], in_ = pow(saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.); totalEmissiveRadiance += kF3.rgb * on * (.35 + .65 * in_); }',
  spec: 'material.specularColor *= kF1.y; material.specularColorBlended *= kF1.y;',
};
/** Glass is laid over the picture: what lies behind is dimmed by the alpha, and what it mirrors is added. The notes to the finishing pass (src/light/motion.js) stay those of what lies behind. */
const PANE = {
  extra: 'uniform vec4 cPane; uniform vec3 cTint;',
  look: `${FILM} diffuseColor.rgb = vec3(.155, .14, .118); kFilm = clamp(kFilm * .55 + .01 + .035 * texture2D(tNz, kQ * vec2(1.1, .35)).a * cDirt, 0., .5) * cPane.y;`,
  rough: 'roughnessFactor = clamp(.03 + kFilm * .2, .03, 1.);', metal: 'metalnessFactor = 0.;', normal: '{ vec2 w = (texture2D(tNz, kQ * 1.3).rg - .5) * .004; if (uWet > .05) w += beads(kQ, smoothstep(.55, .95, kN.y), kPx) * 1.3; normal = bent(normal, kQ, w); }',
  last: `{ float nv = saturate(dot(geometryNormal, geometryViewDir)), f = pow(1. - nv, 5.), out_ = gl_FrontFacing ? 1. : .12; outgoingLight = totalSpecular * mix(cPane.z, 1., f) * out_ + totalDiffuse * kFilm + cTint * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) / .15 * 3.; diffuseColor.a = pow(cPane.x, 1. / max(sqrt(1. - (1. - nv * nv) / 2.31), .3)) * (1. - .06 * cPane.z * (1. - f) - f) * (1. - kFilm); }
#ifdef MANY_OUT
pc_face = pc_go = vec4(0., 0., 0., 1.);
#endif
#include <opaque_fragment>`,
};

/** All materials of one car: { solid, paint, panes: { glass_clear, ... }, stain (dyes what is seen through a red lens), wear(colour number) }. S: shared(). */
export function finishes(S) {
  const table = new THREE.DataTexture(new Float32Array(ROWS * NAMES.length * 4), ROWS, NAMES.length, THREE.RGBAFormat, THREE.FloatType); table.needsUpdate = true;
  NAMES.forEach((n, i) => { const f = FINISHES[n], scan = f.scan ? layerOf(f.scan) : 0; table.image.data.set([...f.c, f.r, f.m || 0, f.s ?? 1, scan, f.bump || 0, f.fine || 0, f.dust || 0, scan ? 1 / sizeOf(f.scan) : 0, KIND[f.kind || 'plain'], ...(f.glow || [0, 0, 0]), f.lamp ? lampOf(f.lamp) + 1 : 0], i * ROWS * 4); });
  const solid = new THREE.MeshStandardMaterial(); solid.name = 'car-solid'; solid.userData.own = { cFinish: v(table), cLit: S.lit }; make(solid, S, 'car-solid', SOLID);
  const base = v(new THREE.Vector3()), how = v(new THREE.Vector4()), paint = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .02 }); paint.name = 'car-paint'; paint.userData.own = { cBase: base, cHow: how }; make(paint, S, 'car-paint', PAINT);
  const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, panes = {};
  for (const [n, g] of Object.entries(GLASS)) { const m = panes[n] = new THREE.MeshStandardMaterial({ ...over, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor }); m.name = 'car-' + n; m.userData.noShadow = true; m.userData.own = { cPane: v(new THREE.Vector4(g.through, g.film, g.mirror, 0)), cTint: v(new THREE.Vector3(...g.tint)) }; make(m, S, 'car-pane', PANE); }
  const stain = new THREE.MeshBasicMaterial({ ...over, color: new THREE.Color(.9, .012, .008), blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, fog: false }); stain.name = 'car-stain'; stain.userData.noShadow = true; stain.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#ifdef MANY_OUT\npc_face = pc_go = vec4(1.);\n#endif'); }; stain.customProgramCacheKey = () => 'car-stain';
  return { solid, paint, panes, stain, wear(i) { const c = COLOURS[i] || COLOURS[0]; base.value.set(...c.base); how.value.set(c.metal, c.flake, c.flop, 0); } };
}
