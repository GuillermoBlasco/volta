import * as THREE from 'three';
import { U } from '../data.js';
import { aloof } from '../land.js';
import { SIZE, BAND } from './bore.js';

/** What a surface is made of. */
const ROAD = 0, WALL = 1, CEILING = 2, LAMP = 3, STONE = 4, BROWN = 5, GREEN = 6, RUST = 7, CREAM = 8, IVY = 9, PAVED = 10, STEEL = 11, RUSTY = 12, WHITE = 13, DARK = 14, GIRDER = 15, UNDER = 16, LANES = 17, QUILT = 18, PALE = 19, BLOCKS = 20, RIM = 21, SLATS = 22, RUBBLE = 23, FORK = 24, SLIP = 25, BRICK = 26, TIMBER = 27, PUNCHED = 28, CREEPER = 29, BOTH = 30, ARCADE = 31, TILES = 32, PITCH = 8, TUBE = 1.5, HANG = .14, KERB = .14, GLASS = .93, PIER = 2.4, DAY = 9, BOUNCE = .3, SPRING = .9, RING = .6, PART = 150, LONG = 600;
const { wall: W, clear: CLEAR, rail: RAIL } = SIZE;
/** How a ramp is clad (deck: a steel deck crosses it aslant before the roof begins; glass: panes over the parapet instead of a rail; piers: stone blocks beside the opening; band: a pale line along the panels; arch: a round opening in a brown rim; spring: how high a flat arch without a rim begins; bar: a low wall along the strip in the middle, with a rail unless bare; pergola: slats on posts over the first metres of the ramp; arches: blind arches in the left wall, from so far behind one roof to so far before the next; guard: a steel barrier along the road): panels, the parapet over them, its height, how far it stands out over the panels, the strip in the middle. */
const LOOKS = { brown: { panel: BROWN, edge: RUST, high: .35, strip: PAVED }, green: { panel: GREEN, edge: CREAM, high: .8, strip: IVY }, deck: { panel: DARK, edge: GIRDER, high: .6, strip: PAVED, deck: true }, quilt: { panel: QUILT, edge: STONE, high: .2, glass: true, piers: true }, band: { panel: QUILT, edge: STONE, high: .2, glass: true, piers: true, band: true }, arch: { panel: CREAM, edge: CREAM, high: 1.6, strip: IVY, arch: true }, slats: { panel: SLATS, edge: CREAM, high: 1.6, strip: IVY, arch: true }, rubble: { panel: RUBBLE, edge: STONE, high: .9, strip: IVY }, grey: { panel: STONE, edge: STONE, high: .3 }, plain: { panel: STONE, edge: STONE, high: .3, strip: STONE, bar: true }, brick: { panel: BRICK, edge: STONE, high: .8, strip: STONE, bar: true }, pergola: { panel: RUST, edge: STONE, high: .3, pergola: true }, punched: { panel: PUNCHED, edge: STONE, high: .9, strip: STONE, bar: true, bare: true }, trench: { panel: STONE, edge: STONE, high: .3, strip: IVY }, vault: { panel: CREEPER, edge: STONE, high: .3, spring: 2.7 }, steel: { panel: RUSTY, edge: RUST, high: .35, strip: PAVED }, capped: { panel: STONE, edge: RUST, high: .9 }, beam: { panel: STONE, edge: STONE, high: .9, strip: PAVED }, hedge: { panel: STONE, edge: STONE, high: .9, strip: IVY }, tiles: { panel: TILES, edge: TILES, high: .9 }, arcade: { panel: RUBBLE, edge: RUST, high: .9, arches: [70, 80], guard: true } }, LINING = { rust: RUSTY, pale: PALE }, OVER = .07, FIT = 11, SKEW = 6, BAR = .75, SHADE = 26;

class Sheet {
  constructor() { this.P = []; this.N = []; this.T = []; this.L = []; this.I = []; }
  /** rows: lines of corners [x, y, z, u, v, lamps, day], one behind the other; n(i): the normal of row i. */
  skin(rows, kind, n) { const b = this.P.length / 3, w = rows[0].length; rows.forEach((r, i) => { const N = n(i); for (const [x, y, z, u, v, l = 0, d = 1] of r) { this.P.push(x, y, z); this.N.push(...N); this.T.push(u, v, kind); this.L.push(l, d); } }); for (let i = 1; i < rows.length; i++) for (let j = 1; j < w; j++) { const q = b + i * w + j, t = [q - w - 1, q - w, q - 1, q - w, q, q - 1]; this.I.push(...(this.faces(t, b) ? t : [t[0], t[2], t[1], t[3], t[5], t[4]])); } }
  /** Do the corners of t turn the way their normal looks? */
  faces([a, b, c]) { const p = i => this.P.slice(i * 3, i * 3 + 3), [A, B, C] = [a, b, c].map(p), u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]), n = this.N.slice(a * 3, a * 3 + 3); return (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] > 0; }
  mesh(mat) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.P, 3], ['normal', this.N, 3], ['aT', this.T, 3], ['aL', this.L, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.I); return new THREE.Mesh(g, mat); }
}

const MADE = `
varying vec3 vT; varying vec2 vL; uniform sampler2D tNoise; uniform float uWet;
float line(float d, float w) { float a = fwidth(d) + 1e-4; return 1. - smoothstep(w - a, w + a, abs(d)); }
vec3 made() {
  float k = floor(vT.z + .5); vec3 n1 = texture2D(tNoise, vT.xy / 3.1).rgb, n2 = texture2D(tNoise, vT.xy / vec2(23., 11.)).rgb;
  if (k == 0.) { vec3 c = vec3(.062, .062, .065) * (.7 + .6 * n2.r) * (.85 + .3 * n1.g); float u = mod(vT.x, 9.) - 4.5, worn = .55 + .45 * smoothstep(.25, .6, n1.r); c *= 1. - .18 * exp(-pow((abs(abs(vT.y) - 1.65) - .8) / .3, 2.));
    c = mix(c, vec3(.56), worn * max(line(vT.y, .06) * step(abs(u), 1.75), line(abs(vT.y) - ${(SIZE.half - .38).toFixed(2)}, .07))); return c; }
  if (k == 24. || k == 25.) { /* beside the fork, broken there; the one lane of a slip road */
    vec3 c = vec3(.062, .062, .065) * (.7 + .6 * n2.r) * (.85 + .3 * n1.g); float u = mod(vT.x, 9.) - 4.5, worn = .55 + .45 * smoothstep(.25, .6, n1.r), side = line(abs(vT.y) - ${(SIZE.half - .38).toFixed(2)}, .07);
    return mix(c, vec3(.56), worn * (k == 25. ? side : max(line(vT.y, .06) * step(abs(u), 1.75), vT.y < 0. ? side : line(vT.y - ${(SIZE.half - .2).toFixed(2)}, .1) * step(abs(mod(vT.x, 2.) - 1.), .5)))); }
  if (k == 1.) { float joint = line(mod(vT.x, 4.) - 2., .012), up = vT.y; vec3 c = mix(vec3(.36, .35, .33), vec3(.52, .51, .47), smoothstep(.55, .57, up) * (1. - smoothstep(2.6, 2.62, up))); c = mix(c, vec3(.16), 1. - smoothstep(.5, .52, up)); c *= .78 + .44 * n2.g; c *= 1. - .35 * smoothstep(.45, .75, texture2D(tNoise, vec2(vT.x / 2.7, up / 31.)).r) * smoothstep(.2, 2.6, up); return c * (1. - .6 * joint); }
  if (k == 2.) return vec3(.2, .195, .185) * (.75 + .5 * n2.r) * (1. - .5 * line(mod(vT.x, 4.) - 2., .02));
  if (k == 5. || k == 6.) { /* sound-proof panels over a low pale wall */
    float up = vT.y, rib = line(mod(vT.x, k == 5. ? 1.5 : 3.) - .75, k == 5. ? .05 : .02); vec3 c = k == 5. ? vec3(.052, .036, .03) : vec3(.027, .036, .023); c *= .7 + .6 * n2.g; if (k == 5.) c *= .86 + .14 * sin(vT.x * 42.); else { vec2 q = abs(fract(vec2(vT.x / .75, up / .75)) - .5); c *= 1. - .5 * step(length(q - vec2(.5)), .06); }
    c *= 1. - .6 * rib; vec3 low = vec3(.4, .39, .35) * (.7 + .6 * n2.r) * (1. - .35 * smoothstep(.4, .75, n1.r)); return mix(low, c, smoothstep(.69, .71, up)); }
  if (k == 7.) return vec3(.2, .098, .064) * (.75 + .5 * n2.r) * (1. - .4 * line(mod(vT.x, 3.) - 1.5, .012));
  if (k == 8.) return vec3(.56, .52, .43) * (.75 + .5 * n2.r) * (1. - .4 * line(mod(vT.x, 5.) - 2.5, .015));
  if (k == 9.) { float l = texture2D(tNoise, vT.xy / 1.3).r, m = texture2D(tNoise, vT.yx / 2.9).g, big = texture2D(tNoise, vT.xy / 17.).b; vec3 c = mix(vec3(.012, .022, .007), vec3(.062, .085, .024), smoothstep(.32, .68, l * .55 + m * .45)); return mix(c, vec3(.13, .1, .055), .55 * smoothstep(.56, .7, big)) * (.7 + .6 * n2.g); }
  if (k == 10.) { vec2 q = abs(fract(vT.xy / .4) - .5); return vec3(.36, .33, .29) * (.75 + .5 * n2.r) * (.9 + .2 * n1.g) * (1. - .3 * smoothstep(.47, .49, max(q.x, q.y))); }
  if (k == 11.) return vec3(.3, .32, .34);
  if (k == 12.) { float up = vT.y; vec3 c = vec3(.27, .135, .075) * (.75 + .5 * n2.g) * (1. - .5 * line(mod(vT.x, 1.2) - .6, .012)); c = mix(vec3(.36, .35, .32) * (.7 + .6 * n2.r), c, smoothstep(.5, .52, up)); return mix(c, vec3(.13, .125, .12), smoothstep(2.7, 2.72, up)); }
  if (k == 14.) { /* nearly black panels that end in steps over pale concrete */
    float up = vT.y, i = floor(vT.x / 1.8), low = .75 + .22 * floor(3. * fract(sin(i * 12.9898) * 43758.5453)), rib = line(mod(vT.x, 1.8), .02), plank = line(mod(up, .4), .012); vec3 c = vec3(.034, .032, .034) * (.65 + .7 * n2.g) * (1. - .5 * rib) * (1. - .45 * plank); return mix(vec3(.43, .42, .39) * (.7 + .6 * n2.r) * (1. - .35 * smoothstep(.4, .75, n1.r)), c, smoothstep(low - .01, low + .01, up)); }
  if (k == 15.) return vec3(.3, .325, .34) * (.82 + .36 * n2.r) * (1. - .35 * line(mod(vT.x, 6.) - 3., .012));
  if (k == 16.) return vec3(.085, .088, .09) * (.7 + .6 * n2.g) * (1. - .55 * max(line(mod(vT.x, 1.6) - .8, .09), line(mod(vT.y, 2.2) - 1.1, .12)));
  if (k == 17.) { vec3 c = vec3(.062, .062, .065) * (.7 + .6 * n2.r) * (.85 + .3 * n1.g); float u = mod(vT.x, 9.) - 4.5, worn = .55 + .45 * smoothstep(.25, .6, n1.r); return mix(c, vec3(.56), worn * max(line(abs(vT.y) - 1.4, .06) * step(abs(u), 1.75), line(abs(vT.y) - 4., .07))); }
  if (k == 18.) { /* black padding, sewn in rows */
    vec2 q = vec2(vT.x / 1.5 + .5 * mod(floor(vT.y / .62), 2.), vT.y / .62), f = abs(fract(q) - .5) * 2.; float pad = 1. - pow(max(f.x, f.y), 6.); return vec3(.0095, .0095, .0105) * (.75 + .6 * pad * (.6 + .8 * n1.r)) * (.7 + .6 * n2.g); }
  if (k == 19.) { float up = vT.y; vec3 c = vec3(.5, .44, .34) * (.7 + .6 * n2.g) * (1. - .45 * line(mod(vT.x, .8) - .4, .015)) * (1. - .4 * smoothstep(.5, .75, texture2D(tNoise, vec2(vT.x / 2.7, up / 31.)).r)); return mix(c, vec3(.075, .07, .065) * (.7 + .6 * n2.r), smoothstep(2.68, 2.72, up)); }
  if (k == 20.) { vec2 q = vec2(vT.x / .8 + .5 * mod(floor(vT.y / .42), 2.), vT.y / .42), f = abs(fract(q) - .5) * 2.; return vec3(.2, .19, .175) * (.55 + .9 * n1.r) * (.7 + .6 * n2.g) * (1. - .6 * smoothstep(.86, .95, max(f.x, f.y))); }
  if (k == 21.) return vec3(.17, .115, .085) * (.8 + .4 * n2.r);
  if (k == 22.) { /* green slats, aslant in pale ones */
    float slat = line(mod(vT.y, .3), .035), aslant = smoothstep(.46, .5, abs(fract(vT.x / 5. + vT.y / 4.) - .5) * 2.); vec3 c = mix(vec3(.3, .29, .19), vec3(.075, .125, .035), aslant); return c * (.75 + .5 * n2.g) * (1. - .6 * slat); }
  if (k == 23. || k == 31.) { /* rough stones, no two alike; with an arcade */
    float row = floor(vT.y / .38), at = vT.x / .62 + fract(sin(row * 12.9898) * 43758.5453) + .35 * n2.r; vec2 f = abs(fract(vec2(at, vT.y / .38)) - .5) * 2.; float own = fract(sin(floor(at) * 78.233 + row * 37.719) * 43758.5453); vec3 c = mix(vec3(.3, .25, .185), vec3(.42, .37, .29), own) * (.6 + .8 * n1.r) * (.75 + .5 * n2.g) * (1. - .6 * smoothstep(.84, .97, max(f.x, f.y))); if (k == 23.) return c;
    vec2 p = vec2(mod(vT.x, 9.5) - 4.75, max(vT.y - .8, 0.)); float d = length(p) - 3.1, a = fwidth(d) + 1e-4; c = mix(vec3(.3, .225, .2) * (.8 + .4 * n2.r) * (1. - .3 * line(mod(atan(p.y, p.x) * 3.1, .7) - .35, .012)), c, smoothstep(.34 - a, .34 + a, d));
    return mix(vec3(.011, .0105, .01) * (1. + 1.6 * smoothstep(1.2, 0., vT.y)) * (.7 + .6 * n2.g), c, smoothstep(-a, a, d)); }
  if (k == 26. || k == 32.) { /* bricks, over pale concrete or all the way */
    float up = vT.y; vec2 q = vec2(vT.x / .5 + .5 * mod(floor(up / .17), 2.), up / .17), f = abs(fract(q) - .5) * 2.; float own = fract(sin(floor(q.x) * 78.233 + floor(q.y) * 37.719) * 43758.5453), near = 1. - smoothstep(.1, .5, fwidth(q.y)); vec3 c = vec3(.31, .125, .07) * (.8 + .35 * own * near) * (.75 + .5 * n2.g) * (1. - .6 * near * max(smoothstep(.8, .92, f.y), smoothstep(.93, .97, f.x))) * (1. - .2 * (1. - near));
    return mix(vec3(.46, .43, .38) * (.7 + .6 * n2.r) * (1. - .3 * smoothstep(.4, .75, n1.r)) * (1. - .4 * line(mod(vT.x, 4.) - 2., .012)), c, k == 32. ? 1. : smoothstep(1.49, 1.51, up)); }
  if (k == 27.) return vec3(.075, .06, .05) * (.75 + .5 * n2.r);
  if (k == 28.) { /* a band of metal sheets full of holes between concrete */
    float up = vT.y; vec3 c = vec3(.47, .45, .41) * (.7 + .6 * n2.r) * (1. - .35 * smoothstep(.4, .75, n1.r)) * (1. - .4 * line(mod(vT.x, 4.) - 2., .012)); if (up < 1.05 || up > 2.85) return c;
    vec2 q = fract(vec2(vT.x, up) / .2) - .5; float near = 1. - smoothstep(.15, .6, fwidth(vT.x / .2)), hole = mix(.3, 1. - smoothstep(.26, .32, length(q)), near); vec3 m = vec3(.34, .34, .33) * (.8 + .4 * n2.g) * (1. - .7 * hole) * (1. - .6 * line(mod(vT.x, 2.4) - 1.2, .015));
    return mix(m, vec3(.03), step(up, 1.13) + step(2.77, up)); }
  if (k == 29.) { /* concrete under a creeper */
    float up = vT.y, leaf = texture2D(tNoise, vT.xy / 1.3).r * .55 + texture2D(tNoise, vT.yx / 2.9).g * .45, grown = texture2D(tNoise, vec2(vT.x / 19., .3)).r; vec3 c = vec3(.42, .41, .385) * (.75 + .5 * n2.r) * (1. - .4 * line(mod(vT.x, 4.) - 2., .012)) * (1. - .3 * line(mod(up, 2.4) - 1.2, .01));
    return mix(c, mix(vec3(.02, .034, .01), vec3(.085, .12, .035), smoothstep(.32, .68, leaf)), smoothstep(.0, .08, leaf + .5 * grown - .62 - .5 * smoothstep(1.2, 3., up))); }
  if (k == 30.) { /* a hatched band between the two directions */
    vec3 c = vec3(.062, .062, .065) * (.7 + .6 * n2.r) * (.85 + .3 * n1.g); float off = abs(vT.y), worn = .55 + .45 * smoothstep(.25, .6, n1.r), bar = line(mod(vT.x + vT.y * 1.6, 3.) - 1.5, .28) * step(off, ${BAND.toFixed(2)}); return mix(c, vec3(.56), worn * max(bar, max(line(off - ${BAND.toFixed(2)}, .06), line(off - 3.55, .06)))); }
  if (k == 13.) return vec3(.85);
  if (k == 4.) return vec3(.42, .41, .385) * (.75 + .5 * n2.r) * (1. - .4 * line(mod(vT.x, 4.) - 2., .012));
  return vec3(1.);
}`;
const BEAM = `
varying vec3 vAt, vUp; uniform vec3 uBeam, uBeamAt, uBeamTo; uniform vec4 uBeamIs;
vec3 beam() { vec3 l = uBeamAt - vAt; float d = length(l); l /= d; float far = clamp(1. - pow(d / uBeamIs.w, 4.), 0., 1.); return uBeam * max(dot(l, normalize(vUp)), 0.) * smoothstep(uBeamIs.x, uBeamIs.y, dot(-l, uBeamTo)) * far * far / max(pow(d, uBeamIs.z), .01); }
`;
const share = (m, noise, more, key) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { tNoise: { value: noise }, uWet: U.uWet, ...more }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT; attribute vec2 aL; varying vec3 vT; varying vec2 vL;' + (key === 'in' ? ' varying vec3 vAt, vUp;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vL = aL;' + (key === 'in' ? ' vAt = position; vUp = normal;' : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLamp, uSky;' + (key === 'in' ? BEAM : '') + MADE).replace('#include <map_fragment>', key === 'in' ? 'diffuseColor.rgb = vT.z > 2.5 && vT.z < 3.5 ? uLamp * 2.2 : made() * (uLamp * vL.x + uSky * vL.y + beam());' : 'diffuseColor.rgb = made() * mix(1., vT.z < .5 ? .6 : .8, uWet) * vL.y;'); if (key === 'out') s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .45, uWet);'); }; m.customProgramCacheKey = () => 'tunnel ' + key; return aloof(m); };

/** The two materials and what lights the inside: lamp, sky (colours). */
export function materials(noise) {
  const light = { uLamp: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uBeam: { value: new THREE.Color(0, 0, 0) }, uBeamAt: { value: new THREE.Vector3() }, uBeamTo: { value: new THREE.Vector3() }, uBeamIs: { value: new THREE.Vector4(1, 1, 1, 1) } };
  const amberLight = { value: new THREE.Color() }, own = { light, open: share(new THREE.MeshStandardMaterial({ roughness: .92 }), noise, light, 'out'), inside: share(new THREE.MeshBasicMaterial(), noise, light, 'in'), amber: share(new THREE.MeshBasicMaterial(), noise, { ...light, uLamp: amberLight }, 'in'), amberLight, glass: aloof(new THREE.MeshStandardMaterial({ color: 0x9fc4b8, roughness: .12, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide })), dark: aloof(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })), depth: aloof(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })) };
  for (const k of ['open', 'inside', 'amber', 'glass', 'dark']) own[k].userData.noStandIn = true; return own;
}

/** medians: the sunken strips on its left that are drawn with it; shared: is there one that the bore beside it draws? */
export function buildBore(b, M, ground, medians = [], shared = false) {
  const HALF = b.half, FULL = HALF + W, OUT = HALF - .95, SURFACE = b.both ? BOTH : b.lanes === 3 ? LANES : b.lanes === 1 ? SLIP : ROAD, WIDE = b.lanes === 1 ? SIZE.half / HALF : 1, open = new Sheet(), glass = new Sheet(), side = s => { const [x, z] = b.at(s, 1), [u, w] = b.at(s); return [x - u, 0, z - w]; }, times = (v, k) => v.map(q => q * k), point = (s, off, y) => { const [x, z] = b.at(s, off); return [x, y, z]; }, land = (s, off) => ground(...b.at(s, off)), up = [0, 1, 0];
  const lampsOf = o => { const L = []; for (const [p, q] of o.covers) for (let s = p + 4; s < q - 3; s += PITCH) for (const k of [-1, 1]) if (!o.gaps.some(g => g.k === k && s > g.a - 1 && s < g.b + 1)) L.push([s, k * (o.half - .95)]); return L; }, lamps = lampsOf(b);
  /** Those that light it: beside a fork the other bore's too. */
  const near = b.kin.length < 2 ? lamps : [...lamps, ...b.kin.filter(o => o !== b).flatMap(o => lampsOf(o).flatMap(([s, off]) => { const f = b.find(...o.at(s, off), HALF + 5); return f && (o.main && !b.roots.includes(o) ? o.joined(s) : b.joined(f.s)) ? [[f.s, f.off]] : []; }))].sort((p, q) => p[0] - q[0]);
  const lit = (s, off, y, [na, no, nu]) => { const [p, q] = b.cover(s); let sum = BOUNCE * Math.min(1, .35 + Math.min(s - p, q - s) / 10); for (let i = near === lamps && !b.gaps.length && !b.sky.length ? 2 * Math.max(0, Math.floor((s - b.a - 26) / PITCH)) : 0; i < near.length; i++) { const [ls, lo] = near[i], a = ls - s; if (a > 22) break; if (a < -22) continue; const o = lo - off, h = CLEAR - HANG - y, d2 = a * a + o * o + h * h + .05, d = Math.sqrt(d2), face = Math.max(0, (a * na + o * no + h * nu) / d), down = .25 + .75 * Math.max(0, h / d); sum += 5.2 * face * down / d2; } return sum; };
  const day = s => { const [p, q] = b.cover(s), d = Math.min(s - p, q - s); return Math.exp(-d / DAY); };
  const rail = (P, n, panes) => { const R = panes ? .03 : .045, tall = panes ? GLASS : .42; /* a tube on posts, with panes or without; P: points on top of the parapet */
    if (panes) glass.skin(P.map(([x, y, z], i) => [[x, y + .03, z, i, 0], [x, y + tall, z, i, 1]]), WHITE, n);
    for (const [w, h, u, v] of [[-R, 0, -R, 2 * R], [-R, 2 * R, R, 2 * R], [R, 2 * R, R, 0]]) open.skin(P.map(([x, y, z], i) => { const [nx, , nz] = n(i); return [[x + nx * w, y + tall + h, z + nz * w, i, 0], [x + nx * u, y + tall + v, z + nz * u, i, 1]]; }), STEEL, i => w === u ? times(n(i), Math.sign(w)) : up);
    for (let i = 1; i < P.length - 1; i += 2) { const [x, y, z] = P[i], [nx, , nz] = n(i), T = [-nz, 0, nx]; for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const N = [nx * c + T[0] * d, 0, nz * c + T[2] * d], Q = [-N[2], 0, N[0]]; open.skin([-R, R].map(q => [0, tall + .02].map(h => [x + N[0] * R + Q[0] * q, y + h, z + N[2] * R + Q[2] * q, q, h])), STEEL, () => N); } } };
  /** An upright box: x, z its middle, from y0 to y1, reaching a along dir and c across it. */
  const box = (x, z, y0, y1, a, c, dir, kind) => { const e = [dir[2] * -1, 0, dir[0]], P = (i, j, y) => [x + dir[0] * a * i + e[0] * c * j, y, z + dir[2] * a * i + e[2] * c * j]; for (const [i, j, n] of [[1, 0, dir], [-1, 0, times(dir, -1)], [0, 1, e], [0, -1, times(e, -1)]]) open.skin([-1, 1].map(q => [y0, y1].map(y => [...P(i || q, j || q, y), q * a, y - y0])), kind, () => n); open.skin([-1, 1].map(i => [-1, 1].map(j => [...P(i, j, y1), i, j])), kind, () => up); open.skin([-1, 1].map(i => [-1, 1].map(j => [...P(i, j, y0), i, j])), kind, () => [0, -1, 0]); };
  /** A piece of the steel deck that crosses the cutting aslant. rows: its underside, lines of corners from the roof out to the girder; edge: the girder's line on the map; low: its underside there; out: the way it looks. */
  const deck = (rows, edge, low, out) => {
    const lie = (x, z) => ground(x, z) + .06, last = edge.length - 1, span = Math.hypot(edge[last][0] - edge[0][0], edge[last][1] - edge[0][1]), far = i => span * i / last;
    open.skin(rows.map(r => r.map(q => [...q, 0, .55])), UNDER, () => [0, -1, 0]); open.skin(rows.map(r => r.map(([x, , z, u, v]) => [x, lie(x, z), z, u, v])), PAVED, () => up);
    const y0 = i => low[i] - .22, y1 = i => Math.max(lie(...edge[i]), low[i] + .35) + .3, at = (i, y, d) => [edge[i][0] + out[0] * d, y, edge[i][1] + out[2] * d];
    open.skin(edge.map((_, i) => [[...at(i, y0(i), .06), far(i), 0], [...at(i, y1(i), .06), far(i), 1]]), GIRDER, () => out); open.skin(edge.map((_, i) => [[...at(i, y0(i), .06), far(i), 0], [...at(i, y0(i), -.3), far(i), 1]]), GIRDER, () => [0, -1, 0]); open.skin(edge.map((_, i) => [[...at(i, y1(i), .06), far(i), 0], [...at(i, y1(i), -.3), far(i), 1]]), GIRDER, () => up); open.skin(edge.map((_, i) => [[...at(i, lie(...edge[i]) - .1, -.3), far(i), 0], [...at(i, y1(i), -.3), far(i), 1]]), GIRDER, () => times(out, -1)); open.skin(edge.map((_, i) => [[...at(i, y0(i), -.3), far(i), 0], [...at(i, low[i], -.3), far(i), 1]]), GIRDER, () => times(out, -1));
    rail(edge.map((_, i) => at(i, y1(i), -.12)), () => out);
  };
  /** The outer sides of a ramp with panels, and the kerb of the strip instead of the inner one. */
  function clad(a, e, S, look, strip, shade, sky) {
    for (const k of strip ? [1] : [-1, 1]) {
      const far = (s, o) => k * (o + b.bank(s, k)), top = s => Math.max(land(s, far(s, HALF)), land(s, far(s, FULL))) + look.high, low = s => b.height(s, k * HALF), foot = s => Math.max(low(s), land(s, far(s, HALF)) - .25), IN = HALF - OVER, inn = i => times(side(S[i]), -k);
      const bank = k > 0 && sky?.bank, edge = bank ? STONE : look.edge, day = (s, t) => shade(s) + (1 - shade(s)) * t, panel = (S, kind) => open.skin(S.map(s => { const h = foot(s) - low(s); return [0, .25, .5, 1].map(t => [...point(s, k * HALF, low(s) + h * t), s, h * t, 0, day(s, t)]); }), kind, i => times(side(S[i]), -k));
      if (bank) { const N = 5, p = a + sky.ease[0], q = e - sky.ease[1]; panel(b.steps(a, p), STONE); panel(b.steps(q, e), STONE); /* steps of stone up to the quay */
        for (let j = 0, Q = b.steps(p, q); j < N; j++) { const h = s => (foot(s) - low(s)) / N, o = (s, j) => k * (HALF + b.bank(s, k) * j / (N - 1)); open.skin(Q.map(s => [j, j + 1].map(y => [...point(s, o(s, j), low(s) + h(s) * y), s, h(s) * y, 0, day(s, y / N)])), RUBBLE, i => times(side(Q[i]), -k)); if (j < N - 1) open.skin(Q.map(s => [j, j + 1].map(w => [...point(s, o(s, w), low(s) + h(s) * (j + 1)), s, o(s, w), 0, day(s, (j + 1) / N)])), PAVED, () => up); } }
      else if (sky && look.arches) { const p = a + look.arches[0], q = e - look.arches[1]; panel(b.steps(a, p), look.panel); panel(b.steps(p, q), ARCADE); panel(b.steps(q, e), look.panel); } else panel(S, look.panel);
      if (look.guard) { const Q = b.steps(a + 1, e - 1); rail(Q.map(s => point(s, k * (b.drive + .25), b.height(s, k * b.drive) + KERB)), i => side(Q[i])); }
      open.skin(S.map(s => [[...point(s, far(s, IN), foot(s)), s, 0], [...point(s, far(s, IN), top(s)), s, 1]]), edge, inn); open.skin(S.map(s => [IN, FULL].map(o => [...point(s, far(s, o), top(s)), s, o])), edge, () => up);
      open.skin(S.map(s => [IN, HALF].map(o => [...point(s, far(s, o), foot(s)), s, o, 0, .5])), edge, () => [0, -1, 0]);
      open.skin(S.map(s => [[...point(s, far(s, FULL), land(s, far(s, FULL)) - .4), s, 0], [...point(s, far(s, FULL), top(s)), s, 1]]), edge, i => times(side(S[i]), k));
      if (!sky) { const end = a ? b.long : 0, dir = [Math.sin(b.yaw(end)), 0, -Math.cos(b.yaw(end))]; open.skin([IN, FULL].map(o => [[...point(end, k * o, land(end, k * o) - .4), o, 0], [...point(end, k * o, top(end)), o, 1]]), edge, () => times(dir, a ? 1 : -1)); }
      rail(S.map(s => point(s, far(s, (HALF + FULL) / 2), top(s))), i => side(S[i]), look.glass);
      if (look.band) { const Q = S.filter(s => foot(s) - low(s) > 1.9); if (Q.length > 1) open.skin(Q.map(s => [1.25, .8].map(d => [...point(s, k * (HALF - .03), foot(s) - d), s, d])), CREAM, i => times(side(Q[i]), -k)); }
      if (look.piers && !sky) { const m = a ? a : e, Q = a ? [m, m + PIER] : [m - PIER, m], IN = HALF - .12; open.skin(Q.map(s => [[...point(s, k * IN, low(s)), s, 0], [...point(s, k * IN, foot(s)), s, foot(s) - low(s)]]), BLOCKS, () => times(side(m), -k)); const f = a ? Q[1] : Q[0], y = b.yaw(f); open.skin([IN, HALF].map(o => [[...point(f, k * o, low(f)), o, 0], [...point(f, k * o, foot(f)), o, foot(f) - low(f)]]), BLOCKS, () => times([Math.sin(y), 0, -Math.cos(y)], a ? 1 : -1)); }
      for (let s = a + FIT / 2; s < e; s += FIT) if (foot(s) - low(s) > 2) open.skin([-.13, .13].map(t => [-.13, .13].map(h => [...point(s + t, k * (HALF - .06), foot(s) - .75 + h), t, h])), WHITE, () => times(side(s), -k));
    }
  }
  for (const m of medians) {
    const look = LOOKS[m.look], R = m.rows, across = r => { const x = r.c[0] - r.a[0], z = r.c[1] - r.a[1], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }, on = (r, t, y = 0) => [r.a[0] + (r.c[0] - r.a[0]) * t, r.ya + (r.yc - r.ya) * t + y, r.a[1] + (r.c[1] - r.a[1]) * t], top = (r, t, y = 0) => { const p = on(r, t); return [p[0], r.ta + (r.tc - r.ta) * t + y, p[2]]; }, wide = r => Math.hypot(r.c[0] - r.a[0], r.c[1] - r.a[1]), rim = r => .16 / wide(r), soft = r => look.strip === IVY ? .22 * Math.min(1, (r.up - .12) / .1) : 0;
    for (const [t, k] of [[0, -1], [1, 1]]) { open.skin(R.map(r => [[...on(r, t), r.s, 0], [...top(r, t), r.s, r.up]]), STONE, i => times(across(R[i]), k)); open.skin(R.map(r => [t, t ? 1 - rim(r) : rim(r)].map(q => [...top(r, q), r.s, q])), STONE, () => up); }
    open.skin(R.map(r => [0, .12, .3, .5, .7, .88, 1].map((q, i) => { const t = rim(r) + (1 - 2 * rim(r)) * q; return [...top(r, t, soft(r) * [0, .85, 1, .9, 1, .85, 0][i] * (.8 + .2 * Math.sin(r.s * 1.7 + i * 2))), r.s, t * wide(r)]; })), look.strip, () => up);
    if (look.bar) { /* a low wall with a rail between the two directions */
      const Q = R.filter(r => Math.abs(r.s - m.mouth.s) > 3), half = r => Math.min(.15, wide(r) / 2 - .02), at = (r, d, y) => { const p = top(r, .5, y), n = across(r); return [p[0] + n[0] * d, p[1], p[2] + n[2] * d]; };
      for (const k of [-1, 1]) open.skin(Q.map(r => [0, BAR].map(y => [...at(r, k * half(r), y), r.s, y])), STONE, i => times(across(Q[i]), k)); open.skin(Q.map(r => [-1, 1].map(k => [...at(r, k * half(r), BAR), r.s, k])), STONE, () => up);
      for (const [r, q] of [[Q[0], Q[1]], [Q.at(-1), Q.at(-2)]]) { const [a, c] = [at(r, 0, 0), at(q, 0, 0)], l = Math.hypot(a[0] - c[0], a[2] - c[2]); open.skin([-1, 1].map(k => [0, BAR].map(y => [...at(r, k * half(r), y), k, y])), STONE, () => [(a[0] - c[0]) / l, 0, (a[2] - c[2]) / l]); } if (!look.bare) rail(Q.map(r => at(r, 0, BAR)), i => across(Q[i])); }
    { const r = m.mouth, x = across(r), n = [-x[2], 0, x[0]], E = [0, .25, .5, .75, 1].map(t => { const p = top(r, t), y = ground(p[0], p[2]) + .12; return [[p[0], Math.min(p[1], y) - .3, p[2], t * wide(r), 0], [p[0], Math.max(p[1], y), p[2], t * wide(r), .3]]; }); for (const k of [-1, 1]) open.skin(E, STONE, () => times(n, k)); } // where it meets the pavement
    // the head of the strip: a wall between the two openings, pale at its edges, and the beam that runs on over it
    const h = m.head, back = m.end ? 1 : -1, y = [Math.sin(b.yaw(h.s)), 0, -Math.cos(b.yaw(h.s))], chord = across(h), n = [-chord[2], 0, chord[0]], out = times(n, Math.sign((n[0] * y[0] + n[2] * y[2]) * back) || 1), set = (p, d) => [p[0] - out[0] * d, p[1], p[2] - out[2] * d], w = wide(h), pale = Math.min(.45, w / 2), land2 = t => ground(on(h, t)[0], on(h, t)[2]), roof = t => b.floor(h.s) + CLEAR + (m.mate.floor(h.t) - b.floor(h.s)) * t, sill = t => land2(t) + look.high, cut = [0, pale / w, 1 - pale / w, 1];
    for (let i = 0; i < 3; i++) open.skin([cut[i], cut[i + 1]].map(t => [[...on(h, t), t * w, 0, 0, .8], [...on(h, t, roof(t) - on(h, t)[1]), t * w, 4, 0, .6]]), i === 1 ? (look.arch ? CREAM : look.bar ? STONE : look.panel) : look.arch ? RIM : STONE, () => out);
    const T = [0, .25, .5, .75, 1], at = (t, y, d = 0) => { const p = on(h, t); return set([p[0], y, p[2]], d); };
    open.skin(T.map(t => [[...at(t, roof(t)), t * w, 0], [...at(t, sill(t)), t * w, 1]]), look.edge, () => out); open.skin(T.map(t => [[...at(t, sill(t)), t * w, 0], [...at(t, sill(t), W), t * w, W]]), look.edge, () => up); open.skin(T.map(t => [[...at(t, land2(t) - .4, W), t * w, 0], [...at(t, sill(t), W), t * w, 1]]), look.edge, () => times(out, -1));
    rail(T.map(t => at(t, sill(t), W / 2)), () => out);
    if (look.deck) { /* the deck goes on over the strip, on a pillar */
      const s0 = h.s + (m.end ? 0 : -SKEW), t0 = h.t - (m.end ? SKEW : 0), A = b.at(s0, -HALF), C = m.mate.at(t0, -HALF), ya = b.floor(h.s) + CLEAR, yc = m.mate.floor(h.t) + CLEAR, rows = [[h.a, A], [h.c, C]].map(([p, q], i) => [p, q].map(([x, z], j) => [x, i ? yc : ya, z, i * w, j * SKEW]));
      deck(rows, [A, C], [ya, yc], out);
      const [px, pz] = [(A[0] + C[0]) / 2 - out[0] * .7, (A[1] + C[1]) / 2 - out[2] * .7], foot = Math.min(...R.map(r => Math.min(r.ta, r.tc))), head = Math.min(ya, yc) - .1; box(px, pz, foot, head - .7, .32, .26, chord, STONE); box(px, pz, head - .7, head + .1, .55, .36, chord, STONE); box(px, pz, foot, foot + 1, .6, .42, chord, STONE);
    }
  }
  for (const { a, b: e, look: clothes, sky } of b.cuts) {
    const S = b.steps(a, e), shade = s => 1 - .35 * Math.min(1, (land(s, 0) - b.floor(s)) / 4.5);
    open.skin(S.map(s => [-1, -.5, 0, .5, 1].map(k => [...point(s, k * HALF, b.height(s, k * HALF)), s, k * HALF * WIDE, 0, shade(s)])), SURFACE, () => up);
    if (b.kerb) for (const k of [-1, 1]) { const h = s => b.height(s, k * b.drive) + KERB * Math.min(1, Math.min(s, b.long - s) / 3); open.skin(S.map(s => [b.drive, HALF].map(o => [...point(s, k * o, h(s)), s, o, 0, shade(s)])), PAVED, () => up); open.skin(S.map(s => [[...point(s, k * b.drive, b.height(s, k * b.drive) - .02), s, 0, 0, shade(s)], [...point(s, k * b.drive, h(s)), s, KERB, 0, shade(s)]]), STONE, i => times(side(S[i]), -k)); }
    const look = LOOKS[clothes], strip = !sky && (shared || medians.length > 0); if (look) clad(a, e, S, look, strip, shade, sky); else for (const k of [-1, 1]) {
      const top = s => Math.max(land(s, k * HALF), land(s, k * FULL)) + RAIL, low = s => b.height(s, k * HALF);
      open.skin(S.map(s => { const h = top(s) - low(s); return [0, .5, 1].map(t => [...point(s, k * HALF, low(s) + h * t), s, h * t, 0, shade(s) + (1 - shade(s)) * t]); }), WALL, i => times(side(S[i]), -k));
      open.skin(S.map(s => [HALF, FULL].map(o => [...point(s, k * o, top(s)), s, o])), STONE, () => up);
      open.skin(S.map(s => [[...point(s, k * FULL, land(s, k * FULL) - .4), s, 0], [...point(s, k * FULL, top(s)), s, RAIL + .4]]), STONE, i => times(side(S[i]), k));
      const end = a ? b.long : 0, dir = [Math.sin(b.yaw(end)), 0, -Math.cos(b.yaw(end))]; open.skin([HALF, FULL].map(o => [[...point(end, k * o, land(end, k * o) - .4), o, 0], [...point(end, k * o, top(end)), o, RAIL + .4]]), STONE, () => times(dir, a ? 1 : -1));
    }
    /* after: the roof lies before the cutting, on the way */ for (const [m, after] of sky ? [[a, true], [e, false]] : a ? [[a, true]] : [[e, false]]) {
    const back = m + (after ? -W : W), out = [Math.sin(b.yaw(m)), 0, -Math.cos(b.yaw(m))], cols = [-1, -.5, 0, .5, 1].map(k => k * FULL), sign = after ? 1 : -1, reach = o => m + sign * SKEW * (after ? o + HALF : HALF - o) / (2 * HALF), high = look?.high ?? RAIL, FACE = look?.edge ?? STONE, top = o => land(m, o) + high;
    open.skin(cols.map(o => { const y0 = b.floor(m) + CLEAR; return [[...point(m, o, y0), o, 0], [...point(m, o, top(o)), o, top(o) - y0]]; }), FACE, () => times(out, after ? 1 : -1));
    open.skin(cols.map(o => [[...point(m, o, top(o)), o, 0], [...point(back, o, top(o)), o, W]]), FACE, () => up);
    open.skin(cols.map(o => [[...point(back, o, land(back, o) - .4), o, 0], [...point(back, o, top(o)), o, RAIL + .4]]), FACE, () => times(out, after ? -1 : 1));
    if (look?.arch || look?.spring) { /* the round opening: what is left of the wall over it, its rim and its underside */
      const y0 = b.floor(m), C = Array.from({ length: 25 }, (_, i) => -HALF * Math.cos(Math.PI * i / 24)), from = look.spring ?? SPRING, arc = (o, g = 0) => from + (CLEAR - from + g) * Math.sqrt(Math.max(0, 1 - (o / (HALF + g)) ** 2)), front = m + sign * .06;
      for (const [s, d] of [[m, sign], [back, -sign]]) open.skin(C.map(o => [[...point(s, o, y0 + arc(o)), o, arc(o)], [...point(s, o, y0 + CLEAR), o, CLEAR]]), FACE, () => times(out, d));
      if (look.arch) open.skin(C.map(o => [[...point(front, o, y0 + arc(o)), o, 0], [...point(front, o, y0 + arc(o, RING)), o, RING]]), RIM, () => times(out, sign)); open.skin(C.map(o => [front, back].map(s => [...point(s, o, y0 + arc(o)), o, s, 0, .5])), look.arch ? RIM : STONE, () => [0, -1, 0]);
    }
    if (look?.deck) { const C = [-1, -.5, 0, .5, 1].map(k => k * HALF), edge = C.map(o => b.at(reach(o), o)), l = Math.hypot(edge[4][0] - edge[0][0], edge[4][1] - edge[0][1]), n = [-(edge[4][1] - edge[0][1]) / l, 0, (edge[4][0] - edge[0][0]) / l], y = b.floor(m) + CLEAR; deck(C.map(o => [0, .5, 1].map(t => { const s = m + (reach(o) - m) * t; return [...point(s, o, y), o, s]; })), edge, edge.map(() => y), times(n, Math.sign((n[0] * out[0] + n[2] * out[2]) * sign))); }
    if (look?.pergola) { const y = Math.max(...[-1, 1].map(k => land(m, k * FULL))) + 3.2, p0 = m + sign * 5, L = Array.from({ length: Math.floor(SHADE / .65) }, (_, i) => p0 + sign * i * .65), dir = s => [Math.sin(b.yaw(s)), 0, -Math.cos(b.yaw(s))], wide = FULL + .35;
      for (const s of L) { const [x, z] = b.at(s); box(x, z, y, y + .16, .07, wide + .3, dir(s), TIMBER); } for (let i = 4; i < L.length; i += 8) for (const k of [-1, 1]) { const s = L[i], [x, z] = b.at(s, k * wide); box(x, z, y - .3, y, 2.6, .1, dir(s), TIMBER); box(x, z, ground(x, z) - .2, y - .3, .12, .12, dir(s), TIMBER); } }
    if (look) rail(cols.map(o => point((m + back) / 2, o, top(o))), () => out, look.glass);
    for (const k of [-1, 1]) open.skin([m, back].map(s => [[...point(s, k * FULL, land(s, k * FULL) - .4), s, 0], [...point(s, k * FULL, top(k * FULL)), s, high + .4]]), FACE, () => times(side(m), k));
    }
  }
  const put = (s, off, y, n, u, v) => [...point(s, off, (b.main ? b.height(s, off) : b.floor(s)) + y), u, v, lit(s, off, y, n), day(s) * (n[2] < 0 ? .35 : .8)];
  /** The inside under one roof; that of a long one in parts, so that only those in sight are drawn. */
  const partsOf = (o, [p, q]) => (o.sky.length ? q - p : o.long) > LONG ? Math.max(1, Math.round((q - p) / PART)) : 1, ends = new Sheet(), lid = new Sheet(), shut = [], inside = [], hidden = [];
  for (const roof of b.roofs) {
    const [from, to] = roof, cuts = [from, ...b.forks.map(f => f.nose).filter(s => s > from && s < to), to], fork = cuts.slice(1).map((q, i) => [cuts[i], q]), all = fork.flatMap(([p, q], i) => b.steps(p, q).slice(i ? 1 : 0)).flatMap((s, i, L) => i ? [(s + L[i - 1]) / 2, s] : [s]), count = partsOf(b, roof), parts = Array.from({ length: count }, (_, i) => {
      const n = all.length - 1, S = all.slice(Math.round(n * i / count), Math.round(n * (i + 1) / count) + 1), inn = new Sheet();
      const G = b.gaps.filter(g => g.fork), over = (s, Q, half = HALF) => { const [p, q] = b.span(s, half); return Q.map(k => (p + q) / 2 + (q - p) / 2 * k); }; // a slip road has only the rest of the way across beside the fork
      for (const k of G.length ? [G[0].k] : [1]) { const road = (S, kind, turn = 1) => inn.skin(S.map(s => over(s, [-1, -.7, -.4, 0, .4, .7, 1]).map(o => put(s, o, 0, [0, 0, 1], s, o * WIDE * turn))), kind, () => up); for (const R of b.runs(k, S, false, G)) road(R, SURFACE); for (const R of b.runs(k, S, true, G)) road(R, FORK, k); }
      if (b.kerb) for (const k of [-1, 1]) for (const S1 of b.runs(k, S)) { inn.skin(S1.map(s => [b.drive, HALF].map(o => put(s, k * o, KERB, [0, 0, 1], s, o))), PAVED, () => up); inn.skin(S1.map(s => [0, KERB].map(y => put(s, k * b.drive, y, [0, -k, 0], s, y))), STONE, i => times(side(S1[i]), -k)); }
      inn.skin(S.map(s => over(s, [-1, -.71, -.4, 0, .4, .71, 1]).map(o => put(s, o, CLEAR, [0, 0, -1], s, o))), CEILING, () => [0, -1, 0]);
      for (const k of [-1, 1]) for (const S1 of b.runs(k, S)) inn.skin(S1.map(s => [0, .14, .3, .5, .7, .86, 1].map(t => put(s, k * HALF, CLEAR * t, [0, -k, 0], s, CLEAR * t))), LINING[b.lining] ?? WALL, i => times(side(S1[i]), -k));
      for (const [s, off] of lamps) { if (s < S[0] || s >= S.at(-1)) continue; const y = CLEAR - HANG, q = [[-TUBE / 2, -.09], [TUBE / 2, .09]], c = (t, o, h) => [...point(s + t, off + o, b.floor(s + t) + h), 0, 0]; inn.skin(q.map(([t]) => [c(t, -.09, y), c(t, .09, y)]), LAMP, () => [0, -1, 0]); for (const k of [-1, 1]) inn.skin(q.map(([t]) => [c(t, k * .09, y), c(t, k * .09, CLEAR)]), LAMP, () => times(side(s), k)); }
      return inn.mesh(M[b.lamps] ?? M.inside);
    });
    inside.push(...parts); hidden.push(...parts.slice(1, -1)); if (count > 2) shut.push(...[[1, -1], [count - 1, 1]].map(([i, k]) => [all[Math.round((all.length - 1) * i / count)], k]));
    const T = b.steps(from, to); lid.skin(T.map(s => b.span(s, FULL).map(o => [...point(s, o, (b.main ? b.height(s, o) : b.floor(s)) + CLEAR + .12), 0, 0])), CEILING, () => up);
  }
  for (const { M, leaves, nose } of b.forks) { const s = M.find(...b.at(nose), 60).s, [p, q] = M.cover(s), n = partsOf(M, M.roofs.find(([a, c]) => s > a && s < c) ?? [p, q]), part = (q - p) / n; if (n > 2 && s > p + part && s < q - part) shut.push([nose, leaves ? 1 : -1]); } // a slip road that hangs on the middle
  for (const [s, k] of shut) { const n = [Math.sin(b.yaw(s)) * k, 0, -Math.cos(b.yaw(s)) * k]; ends.skin([-1, 0, 1].map(o => [0, CLEAR / 2, CLEAR].map(y => put(s, o * HALF, y, [0, 0, 1], o * HALF, y))), CEILING, () => n); } // stands for the middle while that is not drawn
  const g = new THREE.Group(), a = open.mesh(M.open), d = lid.mesh(M.dark); g.name = b.id; a.receiveShadow = a.castShadow = d.castShadow = true; a.customDepthMaterial = d.customDepthMaterial = M.depth; g.add(a, ...inside, d); g.userData.hidden = hidden; g.userData.ends = shut.length ? [ends.mesh(M[b.lamps] ?? M.inside)] : []; for (const m of g.userData.ends) g.add(m); if (glass.P.length) g.add(glass.mesh(M.glass)); for (const o of g.children) { o.matrixAutoUpdate = false; o.name = 'tunnel'; } return g;
}
