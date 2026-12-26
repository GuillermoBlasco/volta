# Memory

London's shapes and pictures live on the graphics card. After the first draw the page lets its own copies go (`src/lean.js`), which halves the memory the game holds.

**If you add something, keep to these rules**

- A shape that is rewritten while the game runs (a flag, clock hands, a repainted bike) must say so: `geometry.attributes.position.setUsage(THREE.DynamicDrawUsage)`. Shapes with any such attribute are left alone. Forget it and you get `Cannot read properties of null` on the next change.
- Do not read `attribute.array` of something in the scene after loading. Bounding boxes and spheres are kept.
- A picture made from numbers goes through `drop(texture)`.
- Walls: `streets.side(i)` gives `[x, z, x, z]`; they are stored in one flat list.
- Large pictures and shadow maps should have a smaller size for `phone` (from `lean.js`). Try it on a computer with `?phone`.
- Large coloured pictures are packed to a quarter on the graphics card a few seconds after the start (`src/squeeze.js`, BC7), a strip a frame: about 630 MB less, nothing more to download. `Press.scan` finds what was drawn once from a canvas or a file, has at least 600 000 dots and sides that divide by four. Everything else is named in `main.js` with `press.add`. Not for pictures that carry several unrelated numbers in one dot (reliefs), nor for one that `copyTextureToTexture` still writes to. A packed picture that is given `needsUpdate` begins again as a plain one.
- `?keep` and `?film` in the address keep every copy.
- If the browser takes the graphics card away, the page reloads itself. What the rider found is saved.
