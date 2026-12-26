import * as THREE from 'three';

const HOME = 'data/people/hair/';
const picture = async (name, wrap, colour) => { const b = await createImageBitmap(await (await fetch(HOME + name)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.wrapS = t.wrapT = wrap; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
let pictures;
/** The strand pictures, one set for everybody. */
const strands = () => pictures ??= picture('strands.webp', THREE.ClampToEdgeWrapping);
let fluff;
const down = () => fluff ??= picture('down.webp', THREE.RepeatWrapping);

const BEND = `
attribute vec3 side; attribute vec4 flow, strand, look; attribute vec3 tone; varying vec3 vTone; uniform float uPixel, uFat; varying vec4 vStrand, vLook; varying float vThin;
#ifdef MOVES
attribute vec2 tie; uniform highp sampler2D uMove; vec3 moved(float i) { int k = int(i + .5); return texelFetch(uMove, ivec2(k & 127, k >> 7), 0).xyz; }
#endif
vec3 bent(vec3 p) {
  vec3 eye = (inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz - p, s = side, f = cross(flow.xyz, normalize(eye)); float wide = strand.w * uFat, l = length(f); f = l > 1e-3 ? f / l : s; if (dot(f, s) < 0.) f = -f; s = normalize(mix(s, f, look.y) + 1e-5);
  float least = length(eye) * uPixel * 1.5 * step(.9, look.y); vThin = min(1., wide / max(least, 1e-6)); wide = max(wide, least); p += s * (strand.x - .5) * wide;
  #ifdef MOVES
  p += mix(moved(tie.x), moved(tie.y), strand.y);
  #endif
  return p;
}`;
const COVER = `
uniform sampler2D uStrand; uniform float uSoft; varying vec4 vStrand, vLook; varying float vThin;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float covered(out vec4 px) { vec2 q = vStrand.xy; px = texture2D(uStrand, q); vec2 d = fwidth(q) * 1024.; float level = clamp(log2(max(d.x, 1.)), 0., 5.), from = fract(px.b * 7.31 + vLook.x * 3.7) * min(.011, vStrand.w * .22) * (1. - .9 * step(.9, vLook.z)); return clamp(px.r * (1. + level * .32), 0., 1.) * vThin * smoothstep(from, from + .0025, q.y * vStrand.w + .0008); }`;
const LIGHT = `
vec3 gFlow, gColour, gLit = vec3(0.); float gOpen, gId, gRoot = 1.;
float ridge(vec3 t, vec3 h, float n) { float d = dot(t, h); return smoothstep(-1., 0., d) * pow(max(0., 1. - d * d), n * .5); }
void RE_Direct_Hair(const in IncidentLight light, const in vec3 at, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial material, inout ReflectedLight sum) {
  vec3 l = light.direction, h = normalize(l + v); float tl = dot(gFlow, l), sl = sqrt(max(0., 1. - tl * tl)), nl = dot(n, l), front = clamp((nl + .35) / 1.35, 0., 1.), jitter = (gId - .5) * .16, air = mix(.35, 1., gOpen);
  sum.directDiffuse += light.color * gColour * RECIPROCAL_PI * front * front * mix(.55, 1., sl) * air * 1.15;
  float r1 = ridge(normalize(gFlow + n * (.05 + jitter)), h, 110.), r2 = ridge(normalize(gFlow + n * (-.13 + jitter * 1.6)), h, 26.), face = smoothstep(-.1, .45, nl) * air * gRoot, spark = .45 + 1.1 * gId;
  vec3 tint = sqrt(max(gColour, vec3(0.)));
  sum.directSpecular += light.color * uGloss * face * (r1 * spark * vec3(.026) + r2 * spark * tint * .10);
  float through = pow(clamp(dot(-l, v) * .5 + .5, 0., 1.), 7.) * sl; sum.directDiffuse += light.color * through * tint * gColour * 2.2 * RECIPROCAL_PI * mix(.15, 1., gOpen * gOpen);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair
`;

const FINISH = `{ vec3 V = normalize(vViewPosition), sky = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz * 1.2 + V * .5), lit = reflectedLight.indirectDiffuse / max(gColour, vec3(.004)); float d = dot(normalize(gFlow + normal * (gId - .5) * .2), normalize(sky + V)); float band = pow(max(0., 1. - d * d), 9.) * smoothstep(-.3, .7, dot(normal, sky)); reflectedLight.indirectDiffuse += lit * band * uGloss * gRoot * (vec3(.002) + .22 * gColour) * (.5 + gId); }
        reflectedLight.indirectDiffuse *= pow(max(gOpen, 0.), 1.4) * 1.5; reflectedLight.indirectSpecular *= gOpen * .35; outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n#include <opaque_fragment>`;

/** Cards of hair: the light runs along the strands, twice: a white line and, moved towards the tip, a coloured one. */
function cardLook(k, moves) {
  const m = new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor, blendEquation: THREE.AddEquation, blendEquationAlpha: THREE.ReverseSubtractEquation }); m.name = 'hair';
  m.uniforms = { uStrand: { value: null }, uMove: { value: null }, uRoot: { value: new THREE.Color(k.root) }, uTip: { value: new THREE.Color(k.tip) }, uGrey: { value: k.grey || 0 }, uGloss: { value: k.gloss ?? 1 }, uPixel: { value: .001 }, uFat: { value: 1 }, uSoft: { value: 1 } }; if (moves) m.defines = { ...m.defines, MOVES: 1 }; m.customProgramCacheKey = () => 'hairCard' + (moves ? 1 : 0);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND + '\nvarying vec3 vFlow, vSide;').replace('#include <begin_vertex>', 'vec3 transformed = bent(position); vStrand = vec4(strand.z, strand.y, strand.x, flow.w * .6); vLook = look; vTone = tone; vFlow = normalize(normalMatrix * flow.xyz); vSide = normalize(normalMatrix * side);').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition.xyz += normalize(mat3(modelMatrix) * normal) * .007;\n#endif\n#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COVER + '\nvarying vec3 vFlow, vSide, vTone; uniform float uGrey, uGloss;')
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LIGHT)
      .replace('#include <map_fragment>', `vec4 px; float a = covered(px); float t = vStrand.y, own = fract(px.b * .93 + vLook.x * 7.); a = clamp(a + (grain(gl_FragCoord.xy + vLook.x * 91.) - .5) * .3 * uSoft * step(.02, a) * step(a, .98), 0., 1.); if (a < mix(.5, .08, uSoft)) discard;
        gRoot = smoothstep(0., .5, t) * .75 + .25; gId = px.b; gOpen = vLook.w * mix(.32, 1.2, px.g); gFlow = normalize(vFlow + vSide * (px.a - .5) * .7); gColour = pow(vTone, vec3(2.2)) * (.55 + .85 * own) * mix(.7, 1.32, vLook.x); gColour = mix(gColour, vec3(dot(gColour, vec3(.3, .6, .1))) + vec3(.34, .33, .32), step(own, uGrey)); gColour *= 1. + vLook.z * 1.5 * step(vLook.z, .9); gOpen = mix(gOpen, sqrt(max(gOpen, 0.)), clamp(dot(gColour, vec3(.3, .59, .11)) * 3.2, 0., .9)); diffuseColor = vec4(gColour, a);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal + vSide * ((vStrand.z - .5) * .8 + (vLook.x - .5) * .7)); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <opaque_fragment>', FINISH);
  };
  return m;
}
/** The library's own cards: colour from the photograph, light along the hairs it shows. */
function sheetLook(k) {
  const m = cardLook({ root: 0, tip: 0, gloss: k.gloss ?? 1 }, false); m.name = 'hairSheet'; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; m.uniforms.uFlow = { value: null }; m.uniforms.uTint = { value: new THREE.Color().setRGB(...(k.tint || [1, 1, 1])) }; m.customProgramCacheKey = () => 'hairSheet';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 page; attribute vec3 run; attribute float open, tie, lash; uniform highp sampler2D uMove; varying vec4 vPage; varying vec3 vRun;').replace('#include <begin_vertex>', 'int k = int(tie + .5); vec3 transformed = position + texelFetch(uMove, ivec2(k & 127, k >> 7), 0).xyz; vPage = vec4(page, open, lash); vRun = normalMatrix * run;').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition.xyz += normalize(mat3(modelMatrix) * normal) * .006;\n#endif\n#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStrand, uFlow; uniform vec3 uTint; uniform float uSoft, uGloss; varying vec4 vPage; varying vec3 vRun; float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }').replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LIGHT)
      .replace('#include <map_fragment>', `vec4 f = texture2D(uFlow, vPage.xy); vec2 d = fwidth(vPage.xy) * 1024.; float a = clamp(f.r * (1. + .25 * clamp(log2(max(d.x, d.y)), 0., 4.)), 0., 1.); a = mix(smoothstep(.12, .8, a), f.r * .85, step(.5, vPage.w)); if (vPage.w > 1.5) a = f.r; a = clamp(a + (grain(gl_FragCoord.xy) - .5) * .25 * uSoft * step(.02, a) * step(a, .98), 0., 1.); if (a < mix(.5, .08, uSoft)) discard;
        vec3 photo = texture2D(uStrand, vPage.xy).rgb; gColour = photo * uTint; gId = clamp(dot(photo, vec3(.3, .59, .11)) / max(.004, dot(textureLod(uStrand, vPage.xy, 5.).rgb, vec3(.3, .59, .11))) * .5, 0., 1.); gOpen = vPage.z * mix(.6, 1.1, gId);
        gFlow = normalize(vRun); gRoot = .4; if (vPage.w > 1.5) { gColour = photo; gRoot = .08; gOpen *= .8; } else if (vPage.w > .5) { gColour = photo * .6; gOpen = .5; gId = .3; } diffuseColor = vec4(gColour, a);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <opaque_fragment>', FINISH);
  };
  return m;
}
const sheetShadow = own => { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'hairSheetShadow'; m.onBeforeCompile = s => { Object.assign(s.uniforms, own.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 page; attribute float tie; uniform highp sampler2D uMove; varying vec2 vPage;').replace('#include <begin_vertex>', 'int k = int(tie + .5); vec3 transformed = position + texelFetch(uMove, ivec2(k & 127, k >> 7), 0).xyz; vPage = page;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFlow; varying vec2 vPage;').replace('#include <map_fragment>', 'if (texture2D(uFlow, vPage).r < .5) discard;'); }; return m; };
function shadowLook(own, moves) { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); if (moves) m.defines = { MOVES: 1 }; m.customProgramCacheKey = () => 'hairShadow' + (moves ? 1 : 0); m.onBeforeCompile = s => { Object.assign(s.uniforms, own.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <begin_vertex>', 'vec3 transformed = bent(position); vStrand = vec4(strand.z, strand.y, strand.x, flow.w * .6); vLook = look; vTone = tone;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COVER).replace('#include <map_fragment>', 'vec4 px; if (covered(px) < .4) discard;'); }; return m; }

/** The skin below: dark under dense hair, single fine hairs at its edge, a soft bed under beard and brows. */
function bedLook(k, strength, part) {
  const m = new THREE.MeshStandardMaterial({ roughness: .75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.name = 'hairBed'; m.uniforms = { uDown: { value: null }, uMove: { value: null }, uRoot: { value: new THREE.Color(k.root) }, uSkin: { value: new THREE.Color(k.under ?? 0x6b4636) }, uStrength: { value: new THREE.Vector3(...strength) }, uGrey: { value: k.grey || 0 }, uPart: { value: part ?? 99 } }; m.customProgramCacheKey = () => 'hairBed';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 dense, home; attribute float tie; uniform highp sampler2D uMove; varying vec3 vDense, vHome, vUp;').replace('#include <begin_vertex>', 'int k = int(tie + .5); vec3 transformed = position + texelFetch(uMove, ivec2(k & 127, k >> 7), 0).xyz; vDense = dense; vHome = home; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDown; uniform vec3 uRoot, uSkin, uStrength; uniform float uGrey, uPart; varying vec3 vDense, vHome, vUp;')
      .replace('#include <map_fragment>', `vec3 w = pow(abs(normalize(vUp)), vec3(4.)); w /= w.x + w.y + w.z; vec2 lie = vec2(.30, .22); vec3 d = texture2D(uDown, vHome.zy * lie).rgb * w.x + texture2D(uDown, vHome.xz * lie).rgb * w.y + texture2D(uDown, vHome.xy * lie).rgb * w.z; vec3 k = vDense * uStrength; float cap = k.x, soft = max(k.y, k.z);
        float hairs = max(d.r, d.b * .8), full = smoothstep(.45, .9, cap), rim = smoothstep(.02, .5, cap), a = max(max(full, rim * (.25 + .7 * hairs)), smoothstep(.0, .8, soft) * (.62 * soft + .38 * hairs * min(1., soft * 1.5))); vec3 c = mix(uSkin * .35 + uRoot * .65, uRoot * (.6 + .5 * d.g), max(hairs * .8, full)); diffuseColor = vec4(c, clamp(a, 0., 1.) * (1. - .7 * smoothstep(.17, .06, abs(vHome.x - uPart - .12 * sin(vHome.z * .9))) * smoothstep(-5., -3., vHome.z))); if (a < .01) discard;`);
  };
  return m;
}

function cardMesh(j, bytes, look, tiles, moves) {
  const get = (r, T) => new T(bytes, r[0], r[1]), count = get(j.count, Uint8Array), tile = get(j.tile, Uint8Array), l = get(j.look, Uint8Array), place = get(j.place, Uint16Array), sd = get(j.side, Int8Array), ou = get(j.out, Int8Array), wd = get(j.width, Uint8Array), op = get(j.open, Uint8Array), n = j.points * 2;
  const p = new Float32Array(n * 3), nm = new Int8Array(n * 4), si = new Int8Array(n * 4), fl = new Int8Array(n * 4), st = new Float32Array(n * 4), lo = new Uint8Array(n * 4), ti = moves && new Uint16Array(n * 2), tone = new Uint8Array(n * 4), tn = j.tone && get(j.tone, Uint8Array), R = new THREE.Color(look.root).getRGB({}, THREE.SRGBColorSpace), T = new THREE.Color(look.tip).getRGB({}, THREE.SRGBColorSpace), ends = tn ? null : [R.r, R.g, R.b, T.r, T.g, T.b].map(x => x * 255), at = i => [0, 1, 2].map(k => j.box.lo[k] + place[i * 3 + k] / 65535 * j.box.span[k]), index = new (n > 65535 ? Uint32Array : Uint16Array)((j.points - j.n) * 6), starts = new Uint32Array(j.n + 1); let o = 0, q = 0;
  for (let c = 0; c < j.n; c++) {
    starts[c] = q; const [x, w] = tiles[tile[c]], flip = l[c * 3] & 1, P = Array.from({ length: count[c] }, (_, i) => at(o + i)), run = [0]; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    for (let i = 0; i < count[c]; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(count[c] - 1, i + 1)], d = b.map((v, k) => v - a[k]), len = Math.hypot(...d) || 1, t = run[i] / (run.at(-1) || 1); for (let s = 0; s < 2; s++) { const v = (o + i) * 2 + s; for (let k = 0; k < 3; k++) { p[v * 3 + k] = P[i][k]; nm[v * 4 + k] = ou[(o + i) * 3 + k]; si[v * 4 + k] = sd[(o + i) * 3 + k]; fl[v * 4 + k] = d[k] / len * 127; } st.set([s, t, (x + 1 + (s ^ flip) * (w - 2)) / 1024, wd[o + i] / 255 * j.wide], v * 4); { const w = Math.min(1, t / .75), e = tn ? tn.subarray(c * 6, c * 6 + 6) : ends; for (let k = 0; k < 3; k++) tone[v * 4 + k] = e[k] + (e[k + 3] - e[k]) * w; } lo.set([l[c * 3], l[c * 3 + 1], l[c * 3 + 2], op[o + i]], v * 4); fl[v * 4 + 3] = Math.min(1, run.at(-1) / .6) * 127; if (ti) ti.set([c * 2, c * 2 + 1], v * 2); } if (i) { const v = (o + i) * 2; index.set([v - 2, v - 1, v, v, v - 1, v + 1], q); q += 6; } }
    o += count[c];
  }
  starts[j.n] = q; j.ends = []; for (let c = 0, a = 0; c < j.n; c++) { j.ends.push(a * 2, (a + count[c] - 1) * 2); a += count[c]; } const g = new THREE.BufferGeometry(), put = (name, a, s, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a, s, norm)); put('position', p, 3); put('normal', nm, 4, true); put('side', si, 4, true); put('flow', fl, 4, true); put('strand', st, 4); put('look', lo, 4, true); put('tone', tone, 4, true); if (ti) put('tie', ti, 2); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += .03;
  const m = cardLook(look, moves), mesh = new THREE.Mesh(g, m), view = new THREE.Vector2(); mesh.customDepthMaterial = shadowLook(m, moves); mesh.castShadow = mesh.receiveShadow = true; mesh.starts = starts; mesh.onBeforeRender = (r, s, cam) => { const to = r.getRenderTarget(), h = to ? to.height : r.getDrawingBufferSize(view).y; m.uniforms.uPixel.value = 2 / (cam.projectionMatrix.elements[5] * h); m.uniforms.uSoft.value = (to ? to.samples : r.getContextAttributes().antialias ? 4 : 0) > 0 ? 1 : 0; m.uniformsNeedUpdate = true; }; return mesh;
}
function bedMesh(j, bytes, look) {
  const get = (r, T) => new T(bytes, r[0], r[1]), place = get(j.place, Uint16Array), p = Float32Array.from(place, (x, i) => j.box.lo[i % 3] + x / 65535 * j.box.span[i % 3]), g = new THREE.BufferGeometry(), wide = (a, T) => { const o = new T(j.n * 4); for (let i = 0; i < j.n; i++) for (let k = 0; k < 3; k++) o[i * 4 + k] = a[i * 3 + k]; return o; }; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(wide(get(j.out, Int8Array), Int8Array), 4, true)); g.setAttribute('dense', new THREE.BufferAttribute(wide(get(j.dense, Uint8Array), Uint8Array), 4, true)); g.setAttribute('home', new THREE.BufferAttribute(Float32Array.from(get(j.home, Int16Array), x => x / 1000), 3)); g.setAttribute('tie', new THREE.BufferAttribute(Float32Array.from({ length: j.n }, (_, i) => i), 1)); g.setIndex(new THREE.BufferAttribute(get(j.index, Uint16Array), 1)); const mesh = new THREE.Mesh(g, bedLook(look, j.strength, j.part)); mesh.receiveShadow = true; return mesh;
}
function sheetMesh(j, bytes, look) {
  const get = (r, T) => new T(bytes, r[0], r[1]), place = get(j.place, Uint16Array), out = get(j.out, Int8Array), g = new THREE.BufferGeometry(), put = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)), nm = new Int8Array(j.n * 4); for (let i = 0; i < j.n; i++) for (let k = 0; k < 3; k++) nm[i * 4 + k] = out[i * 3 + k];
  put('position', Float32Array.from(place, (x, i) => j.box.lo[i % 3] + x / 65535 * j.box.span[i % 3]), 3); put('normal', nm, 4, true); put('page', get(j.page, Uint16Array), 2, true); { const f = get(j.flow, Int8Array), r = new Int8Array(j.n * 4); for (let i = 0; i < j.n; i++) for (let k = 0; k < 3; k++) r[i * 4 + k] = f[i * 3 + k]; put('run', r, 4, true); } put('open', Float32Array.from(get(j.open, Uint8Array), x => x / 255), 1); put('lash', Float32Array.from(get(j.lash, Uint8Array)), 1); put('tie', Float32Array.from({ length: j.n }, (_, i) => i), 1); g.setIndex(new THREE.BufferAttribute(get(j.index, Uint16Array), 1));
  const m = sheetLook(look), mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = sheetShadow(m); mesh.castShadow = mesh.receiveShadow = true; mesh.onBeforeRender = r => { const to = r.getRenderTarget(); m.uniforms.uSoft.value = (to ? to.samples : r.getContextAttributes().antialias ? 4 : 0) > 0 ? 1 : 0; m.uniformsNeedUpdate = true; }; return mesh;
}
/** Where the ends of each card stand on the skin: three points and their shares. */
function stands(j, bytes) { const skin = new Uint16Array(bytes, ...j.skin), share = j.share && new Uint8Array(bytes, ...j.share), n = share ? j.n * 2 : j.n, list = Array.from({ length: n }, (_, i) => share ? [0, 1, 2].map(k => [skin[i * 3 + k], k < 2 ? share[i * 2 + k] / 255 : 1 - (share[i * 2] + share[i * 2 + 1]) / 255]) : [[skin[i], 1]]); return { n, at: i => list[i], same: i => [0, 1, 2].every(k => skin[i * 3 + k] === skin[(i - 1) * 3 + k]) && share[i * 2] === share[i * 2 - 2] && share[i * 2 + 1] === share[i * 2 - 1] }; }

/**
 * Hair, brows, lashes and beard of one person: metres, y up, face to -z, in the space of the person's mesh.
 * root: a THREE.Group to put on the person. bind({ rest, now }): points of the mesh (x, y, z) at rest and as they are now; follow() after every change of `now`. detail(.4): fewer, wider cards.
 */
export function hair(id) {
  const root = new THREE.Group(), me = { id, root, cost: null, dispose() { root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.uniforms.uMove.value?.dispose(); o.material.dispose(); o.customDepthMaterial?.dispose(); } }); root.removeFromParent(); } }, bound = [];
  me.ready = (async () => {
    const [bytes, pic] = await Promise.all([fetch(HOME + id + '.bin').then(r => { if (!r.ok) throw new Error('no hair for ' + id); return r.arrayBuffer(); }), strands()]), length = new DataView(bytes).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length))), body = bytes.slice(4 + length); const soft = j.bed.n ? await down() : null; me.look = j.look; me.hide = j.hide; if (j.sheet) me.grid = new Uint8Array(body, ...j.sheet.grid); const own = j.sheet ? await Promise.all([picture(j.sheet.picture + '.cards.webp', THREE.ClampToEdgeWrapping, true), picture(j.sheet.picture + '.flow.webp', THREE.ClampToEdgeWrapping)]) : [];
    const take = (mesh, name, part) => { mesh.name = name; const u = mesh.material.uniforms; if (name === 'bed') u.uDown.value = soft; else if (name === 'cards') { u.uStrand.value = own[0]; u.uFlow.value = own[1]; } else u.uStrand.value = pic; if (part?.skin) { const s = stands(part, body), h = Math.ceil(s.n / 128) || 1, data = new Float32Array(128 * h * 4), t = new THREE.DataTexture(data, 128, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; mesh.material.uniforms.uMove.value = t; const at = mesh.geometry.attributes.position, spots = Array.from({ length: s.n }, (_, i) => { if (!mesh.starts) return [at.getX(i), at.getY(i), at.getZ(i)]; const v = part.ends[i & 1 && s.same(i) ? i - 1 : i]; return [(at.getX(v) + at.getX(v + 1)) / 2, (at.getY(v) + at.getY(v + 1)) / 2, (at.getZ(v) + at.getZ(v + 1)) / 2]; }); bound.push({ mesh, s, data, t, spots }); } root.add(mesh); };
    if (j.sheet) take(sheetMesh(j.sheet, body, j.look.sheet || {}), 'cards', j.sheet); if (j.bed.n) take(bedMesh(j.bed, body, j.look), 'bed', j.bed); if (j.hair) take(cardMesh(j.hair, body, j.look, j.tiles, false), 'hair', j.hair); if (j.face) take(cardMesh(j.face, body, { ...j.look, ...j.look.face }, j.tiles, true), 'face', j.face);
    me.cost = { calls: root.children.length, triangles: root.children.reduce((s, m) => s + m.geometry.index.count / 3, 0), kB: Math.round(bytes.byteLength / 1024) }; return me;
  })();
  me.bind = ({ rest, now }) => { me.skin = { rest, now }; };
  me.follow = () => { const { rest, now } = me.skin; for (const b of bound) { for (let i = 0; i < b.s.n; i++) { let x = 0, y = 0, z = 0; for (const [v, w] of b.s.at(i)) { x += (now[v * 3] - rest[v * 3]) * w; y += (now[v * 3 + 1] - rest[v * 3 + 1]) * w; z += (now[v * 3 + 2] - rest[v * 3 + 2]) * w; } b.data[i * 4] = x; b.data[i * 4 + 1] = y; b.data[i * 4 + 2] = z; } b.t.needsUpdate = true; } };
  me.standOn = (mesh, skin) => { const b = bound.find(b => b.mesh === mesh), rows = Math.ceil(skin.length / 128), data = new Float32Array(128 * rows * 4), t = new THREE.DataTexture(data, 128, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; b.t.dispose(); mesh.material.uniforms.uMove.value = t; const list = skin.map(v => [[v, 1]]); Object.assign(b, { data, t, exact: true, s: { n: skin.length, at: i => list[i] } }); };
  me.hold = (points, count, shift) => { const near = nearestThree(count, i => points[i * 3], i => points[i * 3 + 1], i => points[i * 3 + 2], .006); for (const b of bound) if (!b.exact) for (let i = 0; i < b.s.n; i++) { const p = b.spots[i], { who, far } = near.at(p[0] - shift[0], p[1] - shift[1], p[2] - shift[2]), w = far.map(d => d < 9 ? 1 / (d + 1e-4) : 0), sum = w[0] + w[1] + w[2] || 1, list = b.s.at(i); list.length = 0; for (let k = 0; k < 3; k++) if (w[k]) list.push([who[k], w[k] / sum]); } };
  me.detail = f => { for (const m of root.children) if (m.starts) { const n = m.starts.length - 1, k = Math.max(1, Math.round(n * f)); m.geometry.setDrawRange(0, m.starts[k]); m.material.uniforms.uFat.value = Math.min(2.2, 1 / Math.sqrt(k / n)); } };
  return me;
}

/** Is this spot of the head picture not to be drawn? [u, v, slope]: to the right of u and below a line that begins at v and rises by slope. */
const gone = (hide, u, v) => !!hide?.some(q => u > q[0] && v > q[1] - q[2] * (u - q[0]));
/** The three nearest of many points: fills `who` and `far`. */
function nearestThree(count, x, y, z, cell = .008) {
  const N = 4096, head = new Int32Array(N).fill(-1), next = new Int32Array(count), key = (a, b, c) => (a * 73856093 ^ b * 19349663 ^ c * 83492791) & N - 1, who = [0, 0, 0], far = [0, 0, 0]; for (let i = 0; i < count; i++) { const k = key(Math.floor(x(i) / cell), Math.floor(y(i) / cell), Math.floor(z(i) / cell)); next[i] = head[k]; head[k] = i; }
  return { who, far, at(px, py, pz) { for (let r = 1; r < 5; r++) { far[0] = far[1] = far[2] = 9; const c = cell * r, a = Math.floor(px / cell), b = Math.floor(py / cell), d = Math.floor(pz / cell); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const want = [a + i, b + j, d + k]; for (let v = head[key(...want)]; v >= 0; v = next[v]) { if (Math.floor(x(v) / cell) !== want[0] || Math.floor(y(v) / cell) !== want[1] || Math.floor(z(v) / cell) !== want[2]) continue; const l = Math.hypot(x(v) - px, y(v) - py, z(v) - pz); if (l < far[0]) { far[2] = far[1]; who[2] = who[1]; far[1] = far[0]; who[1] = who[0]; far[0] = l; who[0] = v; } else if (l < far[1]) { far[2] = far[1]; who[2] = who[1]; far[1] = l; who[1] = v; } else if (l < far[2]) { far[2] = l; who[2] = v; } } } if (far[2] < c) break; } return this; } };
}
/** Cuts the painted hair out of the person's own rounded skin, so that it lies on it everywhere. */
function fitCards(w, h) {
  const m = w.root.getObjectByName('cards'); if (!m) return; const g = m.geometry, P = g.attributes.position, F = g.attributes.run, O = g.attributes.open, N = g.attributes.normal, L = g.attributes.lash, mid = h.d.meta.mid, I = h.near.index, uv = h.S.uv, own = new Map(), from = [], index = [], known = []; for (let i = 0; i < P.count; i++) if (L.getX(i) !== 1) known.push(i);
  const cell = (u, v) => { const x = Math.min(63, Math.floor(u / 65536 * 64)), y = Math.min(63, Math.floor(v / 65536 * 64)); return w.grid[y * 64 + x]; }, hidden = (u, v) => gone(w.hide, u / 65535, v / 65535);
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], U = v.map(i => uv[i * 2]), V = v.map(i => uv[i * 2 + 1]), cu = (U[0] + U[1] + U[2]) / 3, cv = (V[0] + V[1] + V[2]) / 3; if (cv > 65535 * .62 || hidden(cu, cv)) continue; const kind = Math.max(cell(cu, cv), ...[0, 1, 2].map(k => cell((U[k] * 3 + cu) / 4, (V[k] * 3 + cv) / 4))); if (!kind) continue; for (const i of v) { const k = i * 2 + (kind === 2 ? 1 : 0); if (!own.has(k)) { own.set(k, from.length); from.push([i, kind]); } index.push(own.get(k)); } }
  const close = nearestThree(known.length, i => P.getX(known[i]), i => P.getY(known[i]), i => P.getZ(known[i]), .02), n = from.length, p = new Float32Array(n * 3), nm = new Float32Array(n * 3), run = new Float32Array(n * 3), page = new Float32Array(n * 2), open = new Float32Array(n), lash = new Float32Array(n), tie = new Float32Array(n);
  from.forEach(([v, kind], i) => { const q = [0, 1, 2].map(c => h.rest[v * 3 + c] + mid[c]), { who, far } = close.at(q[0], q[1], q[2]); let sum = 0; const f = [0, 0, 0], a = [0, 0, 0]; for (let e = 0; e < 3; e++) { if (far[e] > 8) continue; const k = known[who[e]], x = 1 / (far[e] + .002); sum += x; open[i] += O.getX(k) * x; ['getX', 'getY', 'getZ'].forEach((r, c) => { f[c] += F[r](k) * x; a[c] += N[r](k) * x; }); } sum ||= 1; open[i] /= sum; for (let c = 0; c < 3; c++) { p[i * 3 + c] = q[c] + h.d.normal[v * 3 + c] * .0004; run[i * 3 + c] = f[c] / sum; nm[i * 3 + c] = kind === 2 ? h.d.normal[v * 3 + c] : a[c] / sum; } page[i * 2] = uv[v * 2] / 65535; page[i * 2 + 1] = uv[v * 2 + 1] / 65535; lash[i] = kind === 2 ? 2 : 0; tie[i] = i; });
  const o = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', p, 3], ['normal', nm, 3], ['run', run, 3], ['page', page, 2], ['open', open, 1], ['lash', lash, 1], ['tie', tie, 1]]) o.setAttribute(name, new THREE.BufferAttribute(a, s)); o.setIndex(index); g.dispose(); m.geometry = o; m.visible = index.length > 0; w.standOn(m, from.map(([v]) => v));
}
/** Puts the hair `id` on a person of mesh.js: `const w = await wear(head('berta', { renderer }), 'berta')`. The library's cards go, the head keeps its own lashes. From then on it follows every change of the face. */
export async function wear(h, id = h.id) {
  const w = hair(id); await Promise.all([h.ready, w.ready]); const mid = h.d.meta.mid; w.root.position.set(-mid[0], -mid[1], -mid[2]); if (h.parts.hair) h.parts.hair.visible = false; h.skull.add(w.root);
  fitCards(w, h);
  if (w.hide) for (const g of [h.near, h.far]) { const i = g.index, uv = h.S.uv, keep = []; for (let t = 0; t < i.count; t += 3) { const v = [0, 1, 2].map(k => i.getX(t + k)), a = (uv[v[0] * 2] + uv[v[1] * 2] + uv[v[2] * 2]) / 196605, b = (uv[v[0] * 2 + 1] + uv[v[1] * 2 + 1] + uv[v[2] * 2 + 1]) / 196605; if (!gone(w.hide, a, b)) keep.push(...v); } g.setIndex(keep); }
  w.hold(h.rest, h.S.c.skin, mid); w.bind({ rest: h.rest, now: h.now }); h.after(() => w.follow()); w.cost.triangles = w.root.children.reduce((s, m) => s + m.geometry.index.count / 3, 0); h.hair = w; return w;
}
