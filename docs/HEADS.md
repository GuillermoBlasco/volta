# Real people

The people of `src/people/head/` come from the Microsoft Rocketbox avatar library (Copyright Microsoft Corporation, MIT licence). Shapes, skin pictures, clothes, 80 bones and 67 movements are theirs and stay as they are. Ours: rounder outlines, the eyes, fine pores, folds that come with the expression, how skin, eyes and hair take the light, and the packing: one file of about 1 MB a person in `public/data/heads/`.

```js
const h = head('berta', { renderer });   // src/people/head/mesh.js
scene.add(h.root); await h.ready;        // root: between the feet, metres, y up, faces -z, the person's left at -x
h.set({ jawOpen: .3, mouthSmile: .5 });  // ARKit names (jawOpen, mouthSmileLeft ...) or viseme_aa, viseme_PP ...; without a side both sides; set(null) = at rest
h.look(point);                           // both eyes on one point of the world; look(left, right) for each; look(null) = straight on. The lids follow
h.turn(yaw, pitch, roll);                // the head, radians: yaw to its left, pitch up; the neck takes its share
h.bend('L Forearm', yaw, pitch, roll);   // any bone, from its rest, about the person's own axes. h.bones has them all; h.stand() lets the arms hang
h.detail(1);                             // 0 near, 1 from about 2.5 m on
h.tick();                                // once a frame, after the others
h.middle();                              // the point between the eyes, in the world: for cameras
h.dispose();
```

**Holding on to the face** (hair, beard, brows, glasses). Put things into `h.skull`: it rides on the head bone, and its origin is the middle between the eyeballs, again metres and -z to the front. What moves with the skin: `h.after(fn)` calls `fn(h)` after every change. `h.now` (Float32Array x, y, z) has the points now, `h.rest` at rest, `h.normal` the normals, all in the space of `h.skull`. `h.S.near` are the triangles of the skin, `h.S.uv` its sheet, `h.S.c` the counts (skin points are `0 .. c.skin`). `h.S.canon` has the same points on an average head (metres, eyes at y .035, chin -.076): zones are the same numbers there for everybody. `h.pic.mask` (green) and the skin picture `h.pic.color` say where hair is painted. `h.d.meta.landmarks`: nose, lips, brow, chin.

**Hair, brows, beard** of `src/people/head/hair.js`: `const w = hair('f05'); await w.ready; h.wear(w);` binds them to the face, puts away the library's own cards and my lashes, and hides a ponytail that is painted on the head. Which hair belongs to whom: `hair` in `looks.js`.

**Parts** (`h.parts`): skin, mouth, body, hair (the library's cards; `hair.visible = false` when other hair takes their place), eyeLeft, eyeRight, lashes.

**Making them.** `bash work/faces-lab/src/rbx/adult/get.sh Adults/Female_Adult_05` fetches a person, `node tools/people/scan/build.mjs berta=Female_Adult_05` makes the file. Lashes, age and eye colour by hand: `src/people/head/looks.js`. Other clothes and small changes to one person (Rosie: lines of the face, skin, hair roots, hairline): `OUTFITS` in `tools/people/scan/dress.mjs`, `groom.mjs`.

**The bench.** `node tools/people/scan/bench.mjs name '[{"id":"berta","az":0,"d":0.6,"light":"office","set":{"mouthSmile":0.3}}]'` photographs into `work/faces-lab/new/name.png`. Lights: `office`, `evening`, `street`. Other keys: `el`, `fov`, `up`, `side`, `turn`, `look`, `level`, `film` (the interviews' own film). `--cost` measures. For many rounds: `tools/people/scan/live.mjs`.

Two things a scene must do: give `renderer` to `head` (or call `h.paint(renderer)` once), and let the lamp that lights the face throw a shadow: without it a face is flat.
