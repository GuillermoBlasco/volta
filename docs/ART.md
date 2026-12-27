# Art

What the game plays with is made in two places that do not know each other. **Art** is made outside the game by `tools/art`: models and sprites in Blender, textures from CC0 scans. **Play** decides where a thing stands, how it moves and what it is worth. They meet in one list, `src/art/manifest.js`, and one loader, `src/art/library.js`.

![Six things before and after they moved out of the code: ramp, steps, food, bag and phone, feathers, shards of tile.](art-look.webp)

    tools/art/build.mjs        makes everything, or only what is named
      models/<kit>.py          Blender scripts; kit.py has the shapes, colours and shade they share
      sprites/<sheet>.py       Blender scripts; studio.py has the camera, light and sheet
      textures.mjs             fetches scans into work/art/scans and packs them
    tools/art/look.py          a picture of a kit, to judge it by
    tools/art/check.mjs        does the art fit the manifest and the ride? Runs in the automatic checks

    public/data/art/models/<kit>.glb                             what the game loads
    public/data/art/textures/<surface>/{colour,normal,orm}.webp
    public/data/art/sprites/<sheet>.webp

| Kit or sheet | What | Used by |
|---|---|---|
| `course` | ramp, ledge, steps | `src/play/course.js` |
| `props` | barretina, bag, phone | `src/play/hats.js`, `src/play/thieves.js` |
| `food` | seven foods that lie about, seven that people hold | `src/pigeon/food.js`, `src/pigeon/held.js` |
| `smoke` | eight puffs, each lit from six sides | `src/drive/smoke.js` |
| `shards` | tile, paper and sparks, eight pictures each | `src/play/fx.js` |
| `feathers` | four feathers | `src/pigeon/down.js` |

Landmarks, street things and vehicles have files of their own: [Models](MODELS.md).

## Change something

    node tools/art/build.mjs food
    blender -b --factory-startup -P tools/art/look.py -- work/art/raw/food.glb work/art/food.png pizza
    node tools/art/check.mjs

`build.mjs` needs Blender 5.3 or later; `BLENDER=path` if it is not on the `PATH`. Commit the script and the file it made together. The game never runs Blender.

To add a model, write a function in a script of `tools/art/models`, name it in `KITS`, and ask for it with `model(kit, name)` (with its materials) or `shape(kit, name)` (the shape alone, for a material or an `InstancedMesh` of your own). `main.js` waits for `loadArt()` before anything is set down. Textures and sheets come later by themselves.

A new scan needs a credit in `src/credits/tx-art-<surface>.json`; then run `node tools/catalogue.mjs`.

## What art must keep to

- **The ride goes by numbers, not by pictures.** `src/play/course-kinds.js` holds length, width and height profile. The Blender script reads them. To change how high a ramp is, change the number and build `course` again.
- **Axes of the game:** metres, y up, front to -z. Things that lie about stand on y = 0. Things that people hold have the hand at the origin.
- **What people hold has few colours.** The crowd draws it from 256 flat patches shared with every phone and cup, one patch to a triangle. `held()` in `food.py` brings each model to 20 shades. One colour too many repaints somebody else's phone.
- **Colours stand in the corners** and are multiplied by the texture, if there is one. Shade in corners is worked out by `shaded()`.
