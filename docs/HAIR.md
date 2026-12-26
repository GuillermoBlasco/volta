# Hair on the scanned people

Hair, brow hairs, lashes and beard for people of the Microsoft Rocketbox avatar library (MIT). The library's painted brows, hairline and stubble stay; the painted haircut is lit as hair, and locks grow over it along the direction of the photographed hairs.

```js
import { wear } from './src/people/head/hair.js';
const h = head('roger', { renderer }); scene.add(h.root);
const w = await wear(h);                   // public/data/people/hair/roger.bin; or wear(h, 'oriol') for another haircut on the same person
w.detail(.4);                              // from 3 m on: 40 of 100 cards, wider ones
w.cost;                                    // calls, triangles, kB
```

`wear` hides the library's cards, hangs the hair on `h.skull`, cuts the painted hair and the bed of the beard out of the person's own rounded skin and follows every change of the face by `h.after`. Nothing else is needed. The haircut belongs to the skull it was grown on: berta = Female_Adult_05, roger and oriol = Medical_Male_01, rosie = Female_Adult_01.

Hair writes alpha below 0, the sign for `src/light/finish.js`. It wants a target with several samples a pixel; without them its edges are hard.

| File | What it does |
|---|---|
| `tools/people/scan/hair/people.mjs` | Who wears what, in words and numbers |
| `tools/people/scan/hair/styles.mjs` | Ready haircuts and beards |
| `tools/people/scan/hair/rocketbox.py` | Blender: takes points, triangles, movements out of `p.fbx` |
| `tools/people/scan/hair/library.mjs`, `sheets.mjs` | Reads the skin picture: where hair is, which way it runs, its colour; writes the pictures |
| `tools/people/scan/hair/groom.mjs`, `space.mjs`, `places.mjs` | Grows the locks; geometry; zones of the head |
| `tools/people/scan/hair/picture.mjs` | Paints the strand pictures |
| `tools/people/scan/hair/build.mjs` | `node build.mjs [ids]` writes `public/data/people/hair/` |
| `tools/people/scan/hair/shots.mjs` | Photographs on the bench of the heads, with the hair put on |
