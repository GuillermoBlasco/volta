# People seen from half a metre

These people play in the launch film (`film-*`). In the interviews of the game everybody comes from the Rocketbox library now: docs/HEADS.md. The street crowd (docs/PEOPLE.md) has about 24,000 triangles and one 1024px colour picture for a whole body; at a table one sees every lash. So these people have a finer grade of their own: same body, same tailor, same poses, but another head, other eyes, other hair, and a face that moves.

| File | What it does |
|---|---|
| `tools/people/cast/<id>.mjs` with `fine: true` | **One person**, in words and numbers. Read only by the build tool |
| `tools/people/fine/wardrobe.mjs` | Ready clothes: `shirt`, `tee`, `jumper`, `polo`, `suit`, `over`, `hoodie`, `labcoat`; `hoops`, `neckphones` |
| `tools/people/fine.mjs`, `tools/people/fine/*` | The builder: `head` (mesh, movements), `skin` (paint), `zones` (where hair grows), `strands` (hair), `glasses` |
| `public/data/people/<id>.json` | The finished person, 1.6 to 2.5 MB |
| `src/people/face.js` | Loads and draws them |
| `tools/people/faces.mjs` | Photographs them |

## Character studio

The [portrait studio](HEAD-MOTION.md#portrait-studio) uses one mannequin, portrait and set of controls for all characters. Start it from the repository root with `node tools/people/studio/serve.mjs` and open <http://127.0.0.1:4782/>. It lists the installed bases. To compare the two kinds of head, see [Building believable close-up actors in Blender](CHARACTER-REALISM.md).

The studio opens in **Create**. Select **Reference** to compare the fitted portrait with your character. Use **Back** or the browser’s Back button to return. The studio restores your edits, undo history, open controls and scroll position. **Library** lists saved characters, drafts and edited bases. Save before closing or reloading the tab to keep your work.

1. Select **Generate** for a new portrait based on one of the installed fitted heads. Each click creates a separate draft. To choose the starting head, use **+ New → Original** or **Portrait II · Reference**. For age, ancestry and game export, choose **+ New → Game actor**. This option requires the [MakeHuman data](PEOPLE.md#add-a-person) in `work/mpfb2/src/mpfb/data` or `MH`.
2. For a fitted portrait, open **Face**. Pick **Tapered**, **Broad**, **Angular**, **Round**, **Long** or **Compact**. Changing shape keeps the complexion, age lines, iris settings and brow density. Use **Skin & lines** for tone, warmth, texture, age lines and freckles. **Skin pattern** shifts the pores and freckles. In **Eyes & brows**, adjust the lids, iris, eye detail and brows. **Vary face** changes the shape and surface together. **Original face** clears both. Neither changes the haircut or beard. See [fitted controls](HEAD-MOTION.md#portrait-studio) for the optional GNM model.
3. For **Game actor**, open **Identity**. Choose a starting face or enter a seed. The seed also selects the brow hairs, resting eye opening and small differences between cheeks. Use a slider or enter a number and press Enter. **Age** runs from 18 to 90. Set each ancestry influence independently from 0 to 100. Below a total of 100, the average face supplies the difference. Above 100, the mesh uses relative weights. The controls and recipe keep the numbers you entered. Edit skin, eyes, hair and individual features independently. **Relative** keeps the face shape, ancestry blend, skin tone and eye colour, then mixes the features with a new face.
4. Switch to **Inspect** for the mannequin and portrait side by side. Drag either head or use the arrow keys to turn both. Open **Expression**, choose a pose, set **Intensity** and use **Hold for neutral** to compare. **Peak** reports movement from this character’s neutral face in millimetres. Editing a neutral face must give 0.0 mm. **Save PNG** downloads a transparent portrait.
5. **Save as…** creates a named character in the Mac library. Reopen it from **Library** or bookmark its URL. **Save** updates an edited character. Use **Save as…** again for a separate variation. **Undo**, **Redo** and **Reset** do not write to the library. Switching characters keeps the current expression and view within the new head’s limits. Reopening a saved URL starts in neutral.
6. **Download recipe** saves the exact appearance as JSON. Use **+ New → Open recipe…** to load it. A fitted draft link such as `/?base=reference&generate=467` repeats the starting look with the same head and controls installed. Use a recipe or a saved character for later edits or relatives. A recipe does not contain the source head, expression, camera or clothes.

### Blender and the original portraits

Set `CREATOR_CYCLES=1` to render generated actors in Blender 5.3.1 after editing stops. Use `BLENDER` to select the executable. No packed scene is needed. With Cycles enabled, the portrait shows only finished renders. During an edit the last render stays visible, but **Save PNG** waits for the new image. Changing characters or seeds clears the previous portrait. Use **Inspect** for immediate feedback from the mannequin. Game actors render at 1200 px. Without Cycles, the 3D preview is the Game actor’s only output. Blender uses Metal on a supported Mac and otherwise uses the CPU. The server runs one render at a time and keeps the last eight images in memory. The optional [MakeHuman system skins](PEOPLE.md) `young_caucasian_female.png` and `old_caucasian_male.png` in `work/skins/` or `SKINS` supply extra surface contrast, not the actor’s skin tone or shape.

One server starts a Blender worker for each installed packed portrait. For all heads on port 4784:

```sh
CREATOR_CYCLES=1 node tools/people/studio/serve.mjs 127.0.0.1 4784
```

Open <http://127.0.0.1:4784/>. Use `node tools/people/studio/serve.mjs --create` to run the same workspace with only **Game actor** and no Blender requirement. The **Game actor** shortcut returns to the last game actor in this tab. The browser remembers the last unnamed game actor on this origin. Open `/?base=generated` for **Identity** or `/?base=reference&mode=inspect` to inspect the fitted reference directly.

### Private Mac library

The default location is `~/Library/Application Support/Volta/`. Set `VOLTA_STUDIO` to use another private folder. `Characters/` contains one JSON file per named character. `Heads/` contains the private packed scenes and profile files, unless `work/characters/Studio.blend` or an explicit profile directory supplies the heads. Keep the same bases installed. Back up the scenes, profile files and recipes together. The library is not a backup of the reference media or source sculpts. Do not put these assets in Git.

Run one server per library. To share it privately, replace `127.0.0.1` in the command and URL with the Mac’s Tailscale IPv4 address. The library checks both devices with `tailscale whois` and accepts only untagged devices under the same account. Set `TAILSCALE` to the CLI path if needed. Refresh to see changes from another device. A conflicting save requires a new name or a reload. The model assets and render queue have no login. Use a trusted private network, never a public interface.

### Compare two versions of a character

With the studio running, save fixed views of a downloaded recipe or a file from the library. Start the studio with `CREATOR_CYCLES=1` for a **Game actor**. A fitted head stops at its turn limit, so it can have fewer views.

```sh
node tools/people/studio/turnaround.mjs before.json work/before
node tools/people/studio/turnaround.mjs after.json work/after
work/study-env/bin/python tools/people/portraits/before_after.py work/before work/after work/change.png
```

Pass another studio URL as the third argument of `turnaround.mjs`. See [the static study](STATIC-STUDY.md#compare-before-and-after) for the Python setup and how to read the board.

### Put an actor in the game

For **Game actor**, **Export to Volta** downloads a build module, not a saved recipe. Fitted Blender heads are not game casts. Put it in `tools/people/cast/`. Use a unique `film-` name so the builder makes one close-up actor. For example, for `film-92011.mjs` run:

```sh
node tools/people/build.mjs film-92011
node tools/people/faces-check.mjs film-92011
```

This produces `public/data/people/film-92011.json`. Load it with `face('film-92011')` as below. The preview approximates the clothing and lighting. The baker fits the hair to the final head, paints the skin from the seed and builds the full body and facial movements. A preview expression is not part of the actor. To change the outfit, edit `wear` in the exported module. This does not register a [street pedestrian](PEOPLE.md#add-a-person) or replace an [interview head](HEADS.md).

## Use

```js
import { face } from '../people/face.js';
const ana = face('recep_woman'); scene.add(ana); await ana.ready;    // a THREE.Group; feet on y 0, faces -z
ana.pose({ sit: .45, L: 'table', R: 'talk', gest: 1, lean: -.05 }); // all that solve() in src/people/pose.js takes
ana.set({ jaw: .4, wide: .3, smile: .5, brow: .3, lookX: .2 });     // where the face goes; it gets there by itself
ana.tick(dt);                                                       // every frame
```

`set` takes `jaw`, `wide`, `round`, `press`, `smile` (a number, below 0 sad, or `[left, right]`), `sad`, `grin`, `brow` (-1 down to 1 up), `frown`, `blink`, `squint`, `open`, `lookX` (1: to the right as seen by whoever faces them), `lookY` (1: up). 0 is rest, 1 as far as people go. `set(o, true)` jumps. `eyes()` gives the place of the eyes in the world. Blinks and small darts of the eyes come by themselves, unless `face(id, { lively: false })`. `{ detail: .4 }` draws 40 of 100 hairs, wider ones. `{ copy: true }` makes a second one of the same person. `dispose()` when done.

Whoever works out the bones himself (`src/play/interview/actors.js` does) may put his own function in place of `pose`: write `skeleton.boneMatrices`, set `fresh = true`; the eyes, lids and mouth are done by `apply()` after it. `d.b` is what `solve()` needs.

Hair writes alpha -1 into the picture: the sign for `src/light/finish.js` to leave it its own shade. Draw through that pass (or any target that is copied without alpha), or the canvas has holes where the hair is.

`brow` may be `[left, right]` like `smile`. `look(point)` puts **both eyes on one point** of the world at its true distance, so nobody squints past you; `look(null)` goes back to `lookX` and `lookY`. `closeUp({ pores: 2.1, glint: [-.42, .4, .82, 1.5] })` is for a lens half a metre away: more grain in the skin, and one window mirrored at the same spot in both eyes (its way in the world, and how bright).

## Acting

`src/people/acting.js` holds named faces, gestures and arms as plain functions of time. It knows nothing of the film or of the interview and works on every face here.

```js
import { act, atChin } from '../people/acting.js';
const moods = [[0, 'reading'], [2.6, 'oneBrow'], [3.8, 'heldSmile', .8, .5]], moves = [[0, 'upright'], [2.5, 'leanIn'], [5, 'nod']]; // [second, name, how much, seconds it takes]
const a = act(moods, moves, t, [2.5, 4.1]);                              // the last list: blinks
ana.set(a.face, true); ana.look(guestEyes); ana.pose({ ...a.body, R: 'act_pen' }); ana.apply();
```

| | |
|---|---|
| `MOODS` | `rest`, `reading`, `listening`, `oneBrow`, `doubt`, `heldSmile` (a smile that is suppressed), `smile`, `delight`, `givesUp`, `thinking`, `longing`, `loss`, `crime` (looks at something as at a crime), `tired`, `didYouSee`, `noComment` |
| `GESTURES` | that come and go: `nod`, `smallNod`, `no`, `sigh`, `start`, `chew`; that stay: `upright`, `leanIn`, `leanBack`, `headTilt`, `askance`, `overTheTable`, `toTheLeft`, `toTheRight` |
| `ARMS` | `think`, `prop`, `pen`, `crossed`, `open`, `stamp`; in `pose()` as `act_think` and so on |
| `atChin(face)` | where the wrist belongs so that the hand holds this very chin: `pose({ at: [null, atChin(face)] })` after a first `pose()` |

What makes it look alive: a thought comes before the line; the eyes go first, the head follows a tenth of a second later; one side of a face is ahead of the other; blinks lie on cuts and on turns of thought. `node tools/people/faces.mjs <id> --moods` photographs all of them, `node --test tools/people/acting.test.mjs` checks them. `act()` takes 4 millionths of a second.

`src/film/player.js` plays from the same scores: `moods`, `moves`, `meet: 1` (both eyes on the point), `chin`, `reach`, `turn`, `swing`.

## Add or change a person

1. Copy the cast file nearest to what you want. Everything on the head is described on the **average head**, so numbers mean the same on every face. Heights in decimetres: eyes 7.285, brows 7.45, nose 6.92, mouth 6.635, chin 6.17, hairline 7.98, top 8.49; `x` 0 is the middle, .31 the pupil, .5 the outer corner of the eye.
2. `body.face`: any MakeHuman face target with an amount (`targets/` in its data: head, forehead, eyebrows, eyes, nose, mouth, cheek, chin, ears, neck). `plain: true` starts from the average head, otherwise the seed draws a face. `sculpt: [{ at, r, d }]` pushes softly where no target does.
3. `hair`: `len` { top, side, back } in metres, `lift` and `sideLift` (how far it stands off), `quiff`, `comb` [x, y, z] (x: to the person's right, z: back), `part`, `curl` and `turns`, `mess`, `clump`, `recede`, `front`, `thinTop` (bald), `burn`, `nape`, `fade`; long hair `hang: 1`, `to` (below the eyes), `tuck`, `fringe`; tied hair `gather: { at, knot | tail, plait }`. `loose: [{ at: [x, y], len, n, out }]`: strands that hang by themselves in front of the face. `beard`: `style` (full, short, goatee, moustache, chin, soul), `len`, `chin`, `mous`, `n`, `bed` (how dark the skin under it). `skin`: `tone`, `red`, `age`, `tired`, `shave`, `freckles`, `moles`, `lips`, `rim` (how red the edge of the lids is, .4; less for eyes that stay shut), `wet` (roughness of that edge, .3; .12 is moist). `rest`: the face they have when nothing happens.
4. `MH=... node tools/people/build.mjs <id>` (35 s alone, 60 s with eight at once; `DEBUG=1` leaves the pictures in `work/people`, `--face` keeps the clothes of the last build and makes only the head).
5. `node tools/people/faces-check.mjs <id>` looks at it in numbers: do the lids meet, does the jaw open, do both corners smile, is any picture not a painted one. It has found lids that stopped short and lids that went too far, which no front view shows.
6. `node tools/people/faces.mjs <id>`: `-turn` (all round, day and lamp), `-near` (60 cm), `-say` (every movement), `-table` (seated). `--one '{"az":20,"d":.4,"set":{"jaw":.7}}'` any single view, `--cost` milliseconds a frame.

## How it is made

- **Head**: MakeHuman's own head with mouth, teeth, tongue and sockets, rounded once (Catmull-Clark, `mesh.mjs`) and thinned to 15,000 triangles where it is flat and still. The movements are MakeHuman's expression units, mixed in `MOVES` in `head.mjs`, and rounded together with the shape. Beard, brows and lashes carry the movement of the spot they grow from; lashes that of the base's own lash cards.
- **Lids**: each blink is stretched for this very face until the lids meet (`shut()` in `head.mjs`; `LIDS=1` prints it).
- **Skin**: colour 2048, relief 1024 (tilt, roughness, open light), painted in the base's uv; pores from the tile in `src/hero/wet.js`. Red light creeps furthest into the shade, ears glow with light behind them (`thin`), as on the lead character.
- **Eyes**: a ball with a cornea; the iris lies behind it and is seen through it bent, so it has depth from the side. Shade from the lid follows the lid.
- **Hair**: ribbons that turn to the eye. Each shows some five hairs of its own, each hair with its own end. They are grown in guides that lie on the skull (without the ears), others follow the nearest guide.
- **Clothes and hands**: the crowd's baker with a 1024 picture and up to 18,500 triangles, the head taken away (`out.split`), and the waist of the trousers cut away under the shirt.

## Measures

A person has about 34,000 triangles in body, head and mouth, 5,000 in the eyes, and 33,000 to 152,000 in hair (`detail` takes them down). Two people side by side, moving and talking, full HD on the Mac: 3.2 ms a frame. A file is 1.6 to 2.7 MB, most of it hair and movements.
