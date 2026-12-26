// Her head: the person `rosie` of src/people/head (docs/HEADS.md) on the bones of the hero. The neck of that person is fitted into the ribbed collar once; everything else about face and hair is hers.
import * as THREE from 'three';
import { head } from '../people/head/mesh.js'; import { glasses } from '../people/head/glasses.js';
import { INDEX } from './rig.js'; import { STIR } from './skin.js';

/** Where the middle between her eyes stands in the pose she is modelled in, and how much larger than life the library's head is taken so that it suits her body. */
export const EYES = new THREE.Vector3(0, 1.664, -.085), SCALE = 1.035;
const CARRIES = ['head', 'neck', 'chest'], NEAR = 1.0, TINY = 26;
const soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far the collar of her jumper stands from the middle of her neck, in metres: `side` 0 in front and behind, 1 beside. */
const collar = (side, back) => (back ? .053 : .0465) + ((back ? .064 : .061) - (back ? .053 : .0465)) * side * side;
/** Moves the neck back over her shoulders and draws it in where the collar holds it. P: points told from the middle between the eyes, changed in place. */
function fitNeck(P, count) {
  for (let i = 0; i < count * 3; i += 3) {
    const y = P[i + 1] * SCALE + EYES.y; if (y > 1.585) continue;
    P[i + 2] += .020 * soft(1.585, 1.515, y);
    const hold = soft(1.545, 1.508, y); if (!hold) continue;
    const x = P[i] * SCALE, z = P[i + 2] * SCALE + EYES.z - .024, r = Math.hypot(x, z), most = collar(Math.abs(x) / (r || 1), z > 0), k = 1 + (1 / (1 + (r / most) ** 6) ** (1 / 6) - 1) * hold;
    P[i] *= k; P[i + 2] = (z * k + .024 - EYES.z) / SCALE;
  }
}
/** Three bones carry it all: head, neck and, under the collar, the chest, which there take the same shares as the jumper. */
function carriers(d) {
  const kind = d.meta.bones.map(([name, up], i, all) => { for (let k = i; k >= 0; k = all[k][1]) { if (all[k][0] === 'Head') return 0; if (all[k][0] === 'Neck') return 1; } return 2; }), n = d.bone.length / 4, bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = [0, 0, 0]; for (let k = 0; k < 4; k++) w[kind[d.bone[i * 4 + k]]] += d.weight[i * 4 + k] / 255;
    const y = d.rest[i * 3 + 1] * SCALE + EYES.y, k = soft(1.54, 1.508, y), knit = .45 * soft(1.46, 1.54, y); w[0] *= 1 - k; w[1] = w[1] * (1 - k) + knit * k; w[2] = w[2] * (1 - k) + (1 - knit) * k;
    const a = Math.round(w[0] * 255), b = Math.min(255 - a, Math.round(w[1] * 255)); bone.set([0, 1, 2, 0], i * 4); weight.set([a, b, 255 - a - b, 0], i * 4);
  }
  return { skinIndex: new THREE.BufferAttribute(bone, 4), skinWeight: new THREE.BufferAttribute(weight, 4, true) };
}
/** What lies below the edge of the collar is never seen. */
const above = (index, P) => { const out = []; for (let i = 0; i < index.length; i += 3) if ([0, 1, 2].some(k => P[index[i + k] * 3 + 1] * SCALE + EYES.y > 1.482)) out.push(index[i], index[i + 1], index[i + 2]); return new THREE.BufferAttribute(new Uint16Array(out), 1); };
/** How freely each point of the hair moves: 0 where its lock grows from the head, 1 from seven centimetres below on. */
function looseness(index, P) {
  const up = Int32Array.from({ length: P.length / 3 }, (_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, top = new Map(), out = new Uint8Array(up.length);
  for (let i = 0; i < index.length; i += 3) { up[find(index[i + 1])] = find(index[i]); up[find(index[i + 2])] = find(index[i]); }
  for (const v of index) { const r = find(v); top.set(r, Math.max(top.get(r) ?? -1, P[v * 3 + 1])); }
  for (const v of index) out[v] = 255 * soft(.008, .07, top.get(find(v)) - P[v * 3 + 1]);
  return new THREE.BufferAttribute(out, 1, true);
}
/** Hair asks for its place in the sun's shadow 18 cm nearer to the sun, so that her own head draws no hard edges on it; its dark side comes from the shape alone (AIRY in src/people/head/skin.js). share: GLSL, how much of this point is hair */
const sunlit = share => `#include <shadowmap_vertex>\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\nvDirectionalShadowCoord[0].z -= .0002 * ${share};\n#endif`;
/** The same for the hair that is painted on the head. */
function clear(m) { const was = m.onBeforeCompile; m.customProgramCacheKey = () => 'herSkin'; m.onBeforeCompile = s => { was(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMask;').replace('#include <shadowmap_vertex>', sunlit('smoothstep(.05, .4, texture2D(tMask, uv).g)')); }; }
/** Short hair in the wind: the ends lift outwards and flutter, the roots stay. Left out are what stands above the rim of a helmet, and, of `lobes` people, the ends behind the lobes of the ears, which hung there like rings. */
function loosen(m, lobes) {
  const was = m.onBeforeCompile; m.customProgramCacheKey = () => 'herCards';
  m.onBeforeCompile = s => {
    was(s); Object.assign(s.uniforms, STIR, { uLobes: { value: lobes ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float loose; uniform float uStir, uFlap, uHelm, uLobes; uniform vec3 uSway; varying float vCut;')
      .replace('#include <skinning_vertex>', `{ float ph = uFlap * .55 + position.x * 31. + position.y * 17.; vec3 out_ = normalize(position - vec3(0., .02, .075)); transformed += loose * (out_ * uStir * (.0020 + .0018 * sin(ph) + .0010 * sin(ph * 2.3 + position.z * 40.)) + vec3(0., 0., .0025) * uStir + uSway * .04); vCut = max(uHelm * step(.018 - position.z * .16, position.y), uLobes * step(.050, abs(position.x)) * step(.085, position.z) * step(position.y, -.044)); }\n#include <skinning_vertex>`).replace('#include <shadowmap_vertex>', sunlit('1.'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCut;').replace('#include <map_fragment>', 'if (vCut > .5) discard;\n#include <map_fragment>');
  };
}

export class Face {
  /** hero: her bones and the group she is drawn in; id: whose head, a name in src/people/head/looks.js */
  constructor(hero, id = 'rosie') { this.hero = hero; this.id = id; this.on = false; this.point = new THREE.Vector3(); }
  /** The cards of the hair throw no shadow, or patches lay on her head: the hair modelled below them does. */
  async load() {
    const h = this.h = head(this.id), { hero } = this; await h.ready;
    const S = h.S, rest = h.rest.slice(); fitNeck(rest, S.c.skin); h.rest = rest; h.now.set(rest);
    const place = new THREE.Matrix4().compose(EYES, new THREE.Quaternion(), new THREE.Vector3(SCALE, SCALE, SCALE)), bones = CARRIES.map(n => hero.body.bones[INDEX[n]]), inverse = CARRIES.map(n => hero.skel.boneInverses[INDEX[n]].clone().multiply(place));
    this.skel = new THREE.Skeleton(bones, inverse); const share = carriers({ ...h.d, rest }), { skin, mouth, hair, body } = h.parts;
    h.near.setIndex(above(S.near, rest)); h.far.setIndex(above(S.farI, rest)); body.geometry.dispose(); body.material.dispose(); h.pic.body.dispose(); h.pic.bodyRelief?.dispose(); h.pic.body = h.pic.bodyRelief = null; delete h.parts.body;
    for (const g of [h.near, h.far, mouth.geometry, ...(hair ? [hair.geometry] : [])]) for (const k in share) g.setAttribute(k, share[k]);
    clear(skin.material); if (hair) { hair.geometry.setAttribute('loose', looseness(hair.geometry.index.array, rest)); loosen(hair.material, this.id === 'rosie'); hair.castShadow = false; }
    this.meshes = [skin, mouth, hair].filter(Boolean); for (const m of this.meshes) { hero.root.add(m); m.bind(this.skel, new THREE.Matrix4()); }
    inverse[0].decompose(h.skull.position, h.skull.quaternion, h.skull.scale); bones[0].add(h.skull); h.root = hero.root; if (h.look_.glasses) h.skull.add(glasses(h, h.look_.glasses));
    skin.onBeforeRender = renderer => { this.renderer = renderer; };
    this.show(false); return this;
  }
  dispose() { const { h } = this; this.show(false); h.root = h.skull; h.dispose(); for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } this.skel.dispose(); head.forget(this.id); }
  /** Pores and folds, once. */
  paint(renderer) { if (!this.h.paper) this.h.paint(renderer); }
  show(on) { this.on = on; if (!this.h) return; for (const m of this.meshes) m.visible = on; this.h.skull.visible = on; }
  /** After every move of the bones: takes over the expression of the pose (Body.face). far: the camera's distance times half its field, or nothing for a close shot. Pores are painted here, between two pictures: painting while one is drawn leaves its textures unbound and turns her black. */
  follow(far = 0) {
    const { h, hero } = this, f = hero.body.mood; if (this.renderer) this.paint(this.renderer);
    if (!this.on || !f || far > TINY) return;
    h.detail(far > NEAR ? 1 : 0);
    const smile = f.smile || 0, crook = f.crook ?? .07, part = soft(.76, 1.06, smile), open = Math.max(part, f.open || 0), brow = f.brow || 0, [right, up] = f.look || [0, 0], blink = f.blink || 0;
    h.set({ smileLeft: smile * (1 + crook) * 1.05, smileRight: smile * (1 - crook) * 1.05, cheekSquint: smile * .35, mouthUpperUp: open * .28, mouthLowerDown: open * .22, jawOpen: open * .07 + (f.open || 0) * .16, eyeBlinkLeft: blink, eyeBlinkRight: f.blinkR ?? blink, browInnerUp: brow * .5, browOuterUp: brow * .55, browDown: (f.frown || 0) * .9, eyeSquint: (f.squint || 0) * .45, eyeWide: (f.wide || 0) * .6 - blink * .24 });
    if (f.at) hero.root.localToWorld(this.point.copy(f.at)); else this.point.set(Math.sin(right) * 3, Math.sin(up) * 3, -Math.cos(right) * 3).applyMatrix4(h.skull.matrixWorld);
    h.look(this.point).tick();
  }
}
