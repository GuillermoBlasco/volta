# Motion of the new heads

To play one expression on different characters, see [Face-only scores](#face-only-scores).

`src/people/head/motion.js` turns a score into everything that moves at second `t`. No renderer, no game: the same second always gives the same picture. Made and judged on the Rocketbox people (`Female_Adult_05`, `Medical_Male_01`).

```js
import { actor, embody, addClips, react, later, join, listen, verdict, DO, TONES, HAND_BONES } from './people/head/motion.js';
addClips(await (await fetch('./data/heads/gestures.json')).json());          // recorded gestures; without them the scores use postures of their own

const ana = actor({ seed: 3, eyes: body.eyes, gaps: file.gaps, visemes: true, places: { you: { at: [0, 1.2, -1.5], face: true }, mate: {...}, paper: {...} },
  mood: [[0, 'listening'], [2, 'smile']],                                    // second, name or { doubt: .6, smile: .4 }, how much, seconds to arrive, to stay, to go
  do: [[0, 'attentive'], [2.1, 'nod']], look: [[0, 'you'], [3, 'thinking'], [4, 'you']], arms: [[0, 'folded'], [1, 'open', 'R']], laugh: [[2, 1.9]],
  say: [{ at: 1, text: 'Tell me *more*.', lang: 'en', seconds, loud }] });    // seconds and loud(t) 0..1 from the voice file, if there is one

const now = ana.at(t);
embody(body, hands, now.pose, M, { seat: .475, table: .74, t, seed });       // M: Float32Array(HAND_BONES * 12), the bones of pose.js and 16 of the fingers
const { face, eyes } = ana.see(now, M);                                      // face: weights; eyes: [{ yaw, pitch } left, right] in the head
now.holds                                                                    // 'pen', 'mug', 'phone' or null: what to put in the right hand
```

Points are in the space of the person: metres, y up, facing -z, the person's left at -x.

| File | One thing |
|---|---|
| `motion.js` | the score played; everything else is exported from here |
| `moods.js` | 27 feelings, how one becomes the next, small life at rest, the beat of a laugh |
| `shapes.js` | names of the 53 movements; `fit()`: what the mesh can bear |
| `sounds.js`, `speech.js` | spelling to sounds (English, Catalan, Spanish); sounds to visemes, stress to brows and nods |
| `gaze.js` | both eyes on one point, darts, looking away, blinks |
| `body.js`, `hands.js`, `clips.js` | trunk, head, arms; each finger by itself; recorded gestures |
| `react.js` | the interviews: `DO` (every `do` of the scripts), `TONES`, `react(kind)`, `verdict(points, { tone, mark })`, `listen()`, `exchange()` (a look between colleagues) |

**In an interview.** `src/play/interview/acting.js` keeps one score a person and goes on writing it while it is played: `do(name)` of the scripts, `tone(name)` of an answer, `react(kind, role)`, `listen(seconds)`, `say(text, seconds, loud)`, `feel(mood)`. `play(piece)` puts any piece of a score in from now on: what was planned for later is dropped, what has begun goes on, so nothing jumps. `attend('you' | 'mate', point)` says whom they look at. The words of the script for a person (`voice.mood`: "loud, generous") set how readily they smile and how much their hands talk (`temper`). `!`, `?` and `...` in a line pass over the face.

**A head from Rocketbox.** The library's shapes are uneven: `EyeLookDown` opens the lids, `EyeLookUp` throws the eyeballs 66 mm away, `MouthStretch` pulls the corners down, `MouthSmile` hardly smiles. So each movement is a recipe of library shapes in `tools/people/scan/rocketbox-moves.json`, split into a left and a right half when baked. Eyeballs are never moved by shapes, only turned. The bake also measures `gaps`: by how many millimetres each shape opens or shuts lips and lids of this very head. `fit()` adds them up, so a blink shuts in any grimace and lips meet on p, b, m. Keep both when a head is baked: recipe and `gaps` (`tools/people/scan/motion-people.py` does it).

    Blender -b -P tools/people/scan/motion-people.py -- Female_Adult_05     bakes a person for the bench into work/faces-lab/out/motion
    Blender -b -P tools/people/scan/motion-clips.py                         recorded gestures -> public/data/heads/gestures.json
    node tools/people/scan/motion.mjs moods|speech|reaction|gestures|clips|eyes|mouth|views|shapes|film [--who roger] [--text "..."] [--kind weak]
    node tools/people/scan/motion-check.mjs [--raw]                         lips and lids of every pair of moods, in millimetres
    node --test tools/people/scan/motion.test.mjs

## Face-only scores

Write the performance once. [The example](../tools/people/expressions.json) goes from neutral to a smile, a left wink, a sideways glance, surprise and a double blink. A score uses seconds and the person's own left and right. It contains no vertex indices or Blender object names.

```js
import { expressions } from './src/people/head/expressions.js';

const take = expressions({
  mood: [[0, {}], [0.25, 'smile', 0.8], [1.5, { doubt: 0.6, thinking: 0.4 }]],
  shapes: [[0.9, { eyeBlink_L: 0 }], [1, { eyeBlink_L: 1 }], [1.2, { eyeBlink_L: 0 }]],
  blink: [2.1, 2.27], seed: 7,
});
const weights = take.at(1);
```

`at(seconds)` returns a fresh set of 53 weights from 0 to 1. You can seek in any order. The seed controls small variations. For a loaded Volta head `h`, measure `const gaps = gapsOf(h)` once. Each frame use `h.set(null).set(toLibrary(fit(take.at(t), 0, gaps))).tick()`. Import `fit` from `shapes.js` and `gapsOf` and `toLibrary` from `drive.js`. Volta turns the eyes separately with `h.look(worldPoint)`.

- `mood`: `[start, feeling, strength, attack, hold, release]`. Only the first two fields are required. Choose a [feeling](../src/people/head/moods.js) or mix several. A cue at zero sets the initial pose. A timed hold releases back to the previous expression. Use `{}` for zero weights; `rest` is a living face.
- `shapes`: `[time, weights]`. Use [movement names](../src/people/head/shapes.js), for example `mouthSmile: [0.2, 0.7]`, `browOuterUp_R: 0.5` or `jawOpen: 0.2`. Each named movement replaces its mood channel for the whole take. It eases between points from zero and holds the last value. Put mood and shape cues in increasing time order within each list.
- `blink`: start times. Both lids take the greater of the blink and the current closure. For a double blink with a partial reopening, start the second 0.17 s after the first.

### Bake a Blender action

From the repository root, use Node 22.12+ and Blender 5 (tested with 5.3.1). Set `BLENDER` to the executable if it is not on `PATH`. No character files are needed to export the weights.

```sh
node tools/people/expressions.mjs tools/people/expressions.json > take.json
node tools/people/expressions.mjs tools/people/expressions.json source.blend new.blend
```

For JSON scores, add `seconds` and optionally `fps` (default 30). All cues must start before `seconds`. The export is `{fps, channels}` with one array per movement. Sample `i` is Blender frame `i + 1` at `i / fps` seconds. In the example, check frames 1 and 180 for zero weights, 34 for a left wink, 59 for a raised right brow, 92 for an open jaw and 123, 127, 129 for shut, partly open, shut.

Use a local, single-user mesh with relative shape keys and no shape-key NLA tracks. The baker does not rig a bare mesh or animate bones. It recognizes the reconstructed portrait, Rocketbox and standard keys such as `eyeBlink_L`, `eyeBlinkLeft` or `EyeBlinkLeft`. If several objects have shape keys, add `--mesh 'Face'` with the exact object name.

For Rocketbox, import the adult FBX and save a `.blend` first. The [movement recipes](../tools/people/scan/rocketbox-moves.json) approximate vertical gaze with eyelids rather than moving the eyeballs.

For different controls, append `--profile rig.json`. The profile replaces automatic detection. Each target key receives a sum of input weights times gains, limited to its slider range. Unsided pairs use the mean. For example:

```json
{
  "Wink.L": { "eyeBlink_L": 1 },
  "Wink.R": { "eyeBlink_R": 1 },
  "Grin": { "mouthSmile": 0.9, "mouthFrown": -0.5 },
  "Lower jaw": { "jawOpen": 1.2, "mouthClose": -1 }
}
```

The baker reports active inputs it cannot map. It writes a new file, sets the scene rate and frame range and replaces only mapped curves on a copy of the active action. An empty mix `{}` zeros a target. The portrait uses this to silence recorded detail and duplicate bilateral keys. The original action, eyelid drivers and independent head motion stay in the file. Other animation keeps its frame numbers, so use the source frame rate to retain its timing.

Credit: Microsoft Rocketbox avatar library, MIT.

## Portrait studio

From the repository root, run `node tools/people/studio/serve.mjs` and open <http://127.0.0.1:4782/> after `Portrait studio` appears. Use **Create** to edit the portrait and **Inspect** to see it beside the mannequin. Both modes share one character and camera. Choose a fitted head or open **Library** for a saved character. Use **Back** to return to the last character or mode. Use **Generate** for a fitted variation or **+ New** to choose a base or a **Game actor**. See [creating and saving characters](FACES.md#character-studio) for the controls, private Mac library and Tailscale setup.

For fitted heads, install the Node packages and Blender 5.3.1 on `PATH` or set `BLENDER`. Put `Studio.blend` in `work/characters/` or `~/Library/Application Support/Volta/Heads/`. The optional arguments are the bind address, port and local portrait directory. Use only loopback or a trusted private network: the app serves model data and accepts render requests without a login. Stop it with Ctrl+C.

For **Portrait II · Reference**, put its `Studio.blend`, `looks.json` and `worker.py` in `Second-match/` beside the first scene. Only install trusted files. Blender runs the Python file. Preview data and renders stay in each directory’s `studio/` cache. The studio loads the older `Second/` profile only if the reference scene is absent. It never lists both versions.

Both fitted heads have eight local shape controls: eye spacing, cheekbones, nose width and projection, mouth width, jaw width, chin length and projection. Ten more controls adjust the skin, age lines, brows and eyes. These edits use the fitted textures and hair without writing to the packed scene.

For all 35 controls, install the original GNM Head 4.0 model at `~/.cache/gnm/models/v4_0/gnm_head.npz` or set `GNM_HEAD` to that file and restart. The server checks its SHA-256 digest. A matching model adds 17 shape controls, including eye depth, upper lid, cheek height, jaw angle and asymmetry. **Age lines** then also changes the cheeks, temples and jaw. Old recipes start with missing controls at zero. If a recipe uses a nonzero model-only control, install the model before reopening it.

Use the fitted head, **Silk fringe** and tuned **Skeptical** expression as the reference for eye closure, brow movement and hair placement. **Wet hair** changes the strands, not the skin. Turn up to 100° in either direction to check the profile.

To adjust one expression, add `presets` to the portrait’s `looks.json` and restart the studio. Each entry replaces the score for an existing button by name. For example, `"presets": { "Skeptical": { "mood": [[0, "doubt"]] } }` uses the **doubt** mood for that portrait only. The mannequin and Cycles use the same weights sampled at 0.5 seconds.

The rest of this section describes the default portrait.

To rebuild the scene, put the original `Portrait.blend` and its `portrait_ears.png` relief atlas in `work/koro-gnm/Portrait/`. These reference assets are local, not part of the repository. Stop the studio first. The builder uses `uv` offline with cached `numpy==2.6.0` and `opencv-python==5.1.0.95`. The following command replaces `work/characters/Studio.blend`, not the original. Append `-- --render` for example stills.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/blender/portrait_looks.py
```

In Blender, select **01 / Face**. Under **Item → Properties**, set these controls independently. The indices follow [looks.json](../tools/people/studio/looks.json) and [pigments.json](../tools/people/studio/pigments.json).

- `Hairstyle`: tied back (0), side part (1), crop (2), bald (3), receding (4), buzz cut (5), crew fade (6), gel spikes (7), quiff (8), curtains (9), wavy shag (10), long waves (11) or samurai knot (12).
- `Facial hair`: original (0), clean shave (1), stubble (2), chevron moustache (3), goatee (4), Van Dyke (5), short box (6) or full beard (7).
- `Hair color`: soft black (0), espresso (1), chestnut (2), copper (3), honey blond (4) or silver (5). One swatch colors the cut and the new facial strands together. Original keeps its own facial hair color. Brows, lashes and skin never use the dye.
- `Rain` switches the skin, droplets, locks, highlights and world background. Gel sets the spikes even when rain is off.

The packed file retains both recorded actions. The server disconnects them in memory only, then uses the face-only score and the portrait bindings above. It keeps the world lighting but renders a transparent background in both weather states.

### Edit the groom

- [portrait_groom.py](../tools/blender/portrait_groom.py) defines the scalp in millimetres. `RIM` gives the distance from the crown at each angle, starting at the forehead. `follicles()` distributes guide centers and individual roots. `scalp()` projects the chart onto this head. A different head needs its own rim and ear clearance.
- `side_part`, `crop` and `tied` give each guide a path and lift. Edit `part()` to move the part, or `FORELOCKS` to reshape the fringe without changing the other guides. Each knot gives lateral distance, forward distance and lift. `locks()` adds smaller groups of strands, length variation, fine hairs and tapered tips. It stores a separate rain displacement with zero movement at the roots.
- [portrait_cuts.py](../tools/blender/portrait_cuts.py) controls clipper lengths, the thinning crown, gel clumps, loose lengths and the high knot. Only styles listed under `roots` in `looks.json` share the short front layer and temple guides from [portrait_hair.py](../tools/blender/portrait_hair.py). Short cuts have their own edges. **Bald** has no scalp curves or suspended hair beads.
- [portrait_looks.py](../tools/blender/portrait_looks.py) builds the collections, varies the linear pigment of each strand and places drops on wet curves. **Gather wet locks** applies the `Wet offset` displacement. Hair follows the head without dynamic simulation. Rebuild the packed scene and restart the server after a palette or groom edit.
- [portrait_beard.py](../tools/blender/portrait_beard.py) samples follicles by triangle area. The `growth()` masks control density in the 4608² Dermis atlas, not the color of the face. `strands()` sets length, direction, curl and taper. The **Follow surface** modifier adds the displacement of the nearest triangle corner to each strand. This keeps hair on the moving lip, jaw and cheeks.
- [portrait_dry.py](../tools/blender/portrait_dry.py) removes projected hair from the scalp and keeps a second set of wet, dry and relief maps without the original whiskers. **Clean shave** uses those maps alone. The six other new options add strands over the same base. These masks fit this portrait, not arbitrary heads.

### Check the portrait

**Mannequin** on the left is the same smoothed Blender head as **Portrait** on the right, without hair or textures. Both views share the camera, facial deformation and navigation. Drag either head or use the arrow keys to turn up to 40° and tilt up to 12°. Select an expression, change **Intensity** and hold **Hold for neutral** to compare at the same angle.

**Motion points** marks a sample of skin and eye vertices. Each dot follows one vertex. Its color shows the distance from its neutral position, not its speed. Yellow starts at 0.1 mm and red means 5 mm or more. **Peak** measures the greatest displacement across all skin and eye vertices, including those outside the view. Turning a neutral head must leave no dots and a peak of 0.0 mm.

Try **Wink** at 50% and 100%, **Skeptical**, **Smile** and **Pout**. Change color and rain without resetting the pose. Check the moving lids and lash line, raised brow and both lip corners. Switch the points off to inspect the bare surface.

Use **Show all 13** and **Show all 8** to open the haircut and facial hair galleries. Compare **Bald** and **Receding** from below and above. Check **Clean shave** against **Original**, then turn **Full beard** through a smile. The beard must move with the jaw without changing the mannequin or the motion points. Haircut thumbnails use the selected color and weather. Facial hair and expression thumbnails use the same dark side part for comparison.

During a drag, the mannequin turns in real time. The portrait keeps the last finished image. Release to render the new angle in Cycles. The studio shows the new portrait and enables **Save PNG** only after the image is ready. Changing characters clears the portrait while the new one renders. Fitted portraits render at 1080 × 1080, or 2400 × 2400 when zoomed in.

The local `portrait_ears.png` stores the fold shading and blend mask for this head. It combines shadows from the ear mesh with details from the [two profile views](https://pbs.twimg.com/media/HaOm03iaAAA0Gz4.jpg?name=orig). `portrait_dry.py` applies it to both skin maps and the surface height channel before packing. Hide the hair collections to check that no hair color remains on the ears.

The original color maps contain bright strips inside both nostrils. `shade_nostrils()` blends them into shadow on the wet and dry maps. Check **Smile** at −23° turn and −12° tilt, then −9° turn and −1° tilt. The interiors should stay dark and the rims should still catch light.

The front of the face is the color reference. `portrait_dry.py` samples each dry cheek separately and carries its color toward the ear, neck and shoulder on that side. The same correction applies in rain. Pore detail and rain highlights fade out separately. To check the blend, select **Crop → Eyes shut**, turn to −40° and switch **Rain** on and off. Repeat at +40°. Compare the eyes open and shut with the original portrait, not the flat skin map: the irises and moving lids use separate textures.

Use **+** to zoom in or use the wheel over a detail. While zoomed, drag either view to pan both. Shift-drag or use the arrow keys to turn. Click the zoom value to return to 1×. **Save PNG** saves the full portrait with transparency, without the mannequin or points. At **Cycles · 2400 px**, the studio shows and saves a new 2400 × 2400 render, not an enlarged preview. Check both temples at 2.5× with the head turned each way. Switch **Rain** and check the tips and the part.

The server caches standard haircut, weather, color, expression and facial hair views on demand, with 224 × 224 thumbnails. Recent custom poses and sculpted faces stay in memory. The worker adds relative shape keys in memory. It exports the neutral mesh as Float32 coordinates and the offsets in 0.0005 mm steps for WebGL. The mannequin measures motion from the edited neutral head. Neither editing a character nor saving a recipe writes to the packed scene. Restart the studio after editing the packed scene or Blender worker. The skin still contains lighting and a few fine hairs from the source. The ears, mouth interior and steep angles are approximations.
