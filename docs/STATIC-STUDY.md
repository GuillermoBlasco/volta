# Build a static study from photographs or video

[The local importer](../tools/people/portraits/capture.py) fits one head to multiple views, builds a clothed Blender scene and renders stills in Cycles. It does not load an existing portrait or change the [portrait studio](HEAD-MOTION.md#portrait-studio), the library or the game. The result has one fixed expression. It has no rig, shape keys or animation.

## Capture one appearance

- Use material you have permission to process. Keep the originals, credits, recipes and results in a private folder outside Git. Once the dependencies are installed, the importer needs no network access.
- Choose 4–8 sharp photos from the same sitting. Put the best near-frontal view first. Include both three-quarter views, and, if possible, left and right profiles. A face at least 600 pixels tall helps with skin detail. Keep the hair, beard, expression, lens and light consistent. Avoid wide-angle selfies, strong shadows, beauty filters and motion blur.
- Alternatively, record a short, steady clip of one person turning slowly in diffuse light. Keep the face centered. Use a constant frame rate and leave space above the hair and below the chin. For variable-rate video or inaccurate seeks, export the chosen frames as lossless images first.
- Reserve a separate photograph at a different angle for the check. Do not use it to pick features, paint textures or design the hair or clothes. The importer rejects identical decoded frames. It cannot recognize a re-encoded duplicate or detect a change of person.
- For a faithful body or outfit, also collect front, side and back full-length photos, the person's height and close-ups of clothing and footwear. Keep these out of the automatic head selection. They are references for manual modeling, not inputs to a body solver.

## Set up

Run from the repository root. The verified environment uses Python 3.12, Blender 5.3.1 with Cycles, and these packages:

```sh
uv venv --python 3.12 work/study-env
uv pip install --python work/study-env/bin/python numpy==2.6.0 scipy==1.18.1 \
  opencv-python==5.1.0.95 ai-edge-litert==2.5.0 pillow==13.0.0
```

Install [GNM Head 4.0](https://huggingface.co/google/gnm-v4/tree/main/v4_0) and the [GLR and GMR Head `vit_large` TFLite models](https://github.com/google/GNM/blob/main/gnm/prediction/README.md) with their matching metadata. Follow the terms for each model. The importer reads these paths under `~/.cache/gnm` or `--cache DIRECTORY`:

```text
models/v4_0/gnm_head.npz
prediction/v4_0/landmarks/head/vit_large/{model.tflite,metadata.json}
prediction/v4_0/gmr/head/vit_large/{model.tflite,metadata.json}
```

To measure the hair outline, also install Google's [selfie multiclass model](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Multiclass%20Segmentation.pdf) (Apache 2.0, 16 MB). Without it, the importer skips that measurement.

```sh
mkdir -p ~/.cache/gnm/segment
curl -fL https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite \
  -o ~/.cache/gnm/segment/selfie_multiclass_256x256.tflite
```

Do not substitute a different head topology. The eye margins, skin UVs and vertex groups depend on this version. Install [GNM Body](PEOPLE.md#gnm-source) at `work/gnm/gnm_body.npz` or set `GNM_BODY` to the file path. Both dresses require it for the continuous neck, shoulders, arms and hands. The suit can use it for an exposed hand. Without it, the suit has both hands in pockets. Use `--blender /path/to/blender` if the executable is not on `PATH`.

## Run

```sh
study="$HOME/Library/Application Support/Volta/Studies/Subject"
work/study-env/bin/python tools/people/portraits/capture.py \
  "$study/Photos" "$study/Still" --recipe "$study/views.json" --size 2400 --samples 128
```

The first argument can also be a ZIP or video file. The second must be a **new** directory. A successful run writes the result in one step. The importer does not replace existing work. Use a different directory to repeat a capture with the saved `recipe.json` and the same originals. Keep the same Blender version, models and device for comparisons. Inference and rendering can vary slightly across runs.

For centered, single-subject images, omit `--recipe` to try all supported photos in name order or six equally spaced video frames (`--frames 2` through `--frames 24`). Automatic centering starts with the largest centered square. It is not a face search. For crowds, off-center subjects or poor fits, specify crops. For example:

```json
{
  "views": [
    ["front.jpg", 1500, 1100, 1600],
    ["left.jpg", 1540, 1080, 1600],
    ["right.jpg", 1480, 1110, 1600]
  ],
  "check": ["check.jpg", 1400, 1080, 1600],
  "style": {"hair": true, "beard": true, "grey": 0.03}
}
```

- Select 2–24 different views. A row is `[name, centerX, centerY, squareWidth]` in upright pixels after EXIF rotation. Use an integer width of 128–8192. Put the eyes near the center and include the chin and crown. `[name]` tries automatic centering for just that file. Use file names at the top level of a photo folder or exact member names in a ZIP. Supported images: JPEG, PNG, WebP and TIFF.
- For video, put seconds in place of each file name, for example `{"views":[[0.4],[1.2],[2.5],[3.6]],"check":[4.1]}`. Check that the selected moments show different views of the same person.
- The optional top-level `focal` is focal length **in crop widths**, not millimetres. It applies to all fitting views and the check. The default is 3.2 and the range is 0.8–100. With a known camera, divide the focal length in source pixels by the width of the square crop. For example, a 420 mm lens on a 36 mm sensor with 6720 pixels across gives about 60 widths for a 1300-pixel crop at native scale. Use the same pixel scale across views. Cropping and resizing after capture can make this an estimate. A small fitting error alone does not establish lens geometry.

### Make the same person younger or older

Pick an existing static study by its saved `recipe.json`. Use its **original** photo folder, ZIP or clip, not its rendered portrait. Supply the age in those images once. For example, to make a neutral set centered on age 49:

```sh
umask 077
work/study-env/bin/python tools/people/portraits/capture.py \
  "$study/Photos" "$study/Ages" --recipe "$study/Still/recipe.json" \
  --source-age 49 --age 29 39 49 59 69 --neutral --portrait-only --size 2400 --samples 128
```

The importer solves the identity once. Each age starts from the same head and source maps, not from the previous age. Multiple targets create a directory for each age, such as `Ages/49/`. Each contains its own packed static model and recipe. `--portrait-only` renders only `Portrait.png` and retains all cameras. Omit it for all views and the comparison board.

To choose a different age later, use any one of those recipes. A single target writes directly to the new output directory:

```sh
work/study-env/bin/python tools/people/portraits/capture.py \
  "$study/Photos" "$study/Age-36" --recipe "$study/Ages/49/recipe.json" --age 36
```

- `source_age` is the age in the photographs, not the person's age today. `age` is the target. Both take whole years from 18 to 90. A saved recipe retains the source age, target age and expression. Enter distinct targets. Without a target, a source age alone selects the baseline. Recipes without age controls keep their previous behavior.
- `--neutral` replaces the expression mix and added smile with the fitted identity at zero expression. Omit it to preserve the saved expression. Do not combine `"neutral": true` with `expression_mix` or a nonzero `resting_smile` in a hand-edited recipe.
- The model changes cheek volume, the temples, brow, under-eye area, jaw, skin color, surface detail and greying. It protects the eyes, nose, ears and lip edges. Changes taper beyond twenty years in either direction. The hairstyle, camera, stance, clothes and light stay fixed. These are estimates, not historical reconstructions or predictions.
- `source_mesh` and `output_mesh` in `measurements.json` report skin triangle orientation and lid and lip distances. The source check can correct small folded triangles before making variants. Check shots still use the original photograph. A landmark error at a different age is not a measure of age accuracy.

### Select one fixed expression

By default, the first fitting view supplies the expression. To combine expressions from the same fitted head, set a top-level `expression_mix`. For the three fitting photos above, `"expression_mix": [0.6, 0, 0.4]` takes 60% of the first expression and 40% of the third. Give one number from 0 to 1 per fitting view, adding up to 1. Do not include `check`. A zero weight excludes only that expression. All fitting photos still contribute to the shared identity and skin. The first photo remains the main source of color around the eyes and mouth.

The importer bakes one mesh before comparing it with the reserved photo. Inspect the eyelids, lashes, lips and teeth in both the portrait and front views. A blend of very different expressions can leave a gap or misalign the texture.

### Exclude a microphone or loose hair from the skin

In the top-level `occlusions` list, supply one polygon for each area to exclude. Start each polygon with the fitting view number, counting from one. Follow it with 3–128 `[x,y]` points on that view's square crop resized to 448 × 448, measured from the top left. For example, `"occlusions": [[2,[212,355],[282,345],[350,448],[190,448]]]` excludes part of the second photo below the chin. Do not include the reserved view.

These masks apply to skin color and relief, not the landmark solve. They fade at their edges. If no good view of a cheek remains, the importer can borrow detail from the opposite cheek. Inspect both sides for mirrored blemishes or seams. Replace a photo if the obstruction hides key landmarks.

### Optional styling

For example, set `"style": {"hair":"ponytail", "outfit":"evening", "drops":true, "lighting":"stage", "makeup":0.8, "teeth":0.6}` in the recipe.

- `hair` selects swept hair (`true`, the default), bald (`false`), `"ponytail"` or half-up `"waves"`. Scalp controls are `melanin` (0–1), `density` (0–2), `flyaways` (0–4) and an integer `seed` (0–4294967295). For swept hair, `volume` (0.4–1.2, default 1) scales its height above the skull. It keeps the front of the hairline and the hair below the ears. Set it from the crown and side values of a [tuning run](#tune-against-the-fitting-photos).
- `beard` selects no strands (`false`, the default), a full beard (`true`) or a shorter beard with a softer cheek edge (`"trimmed"`). `grey` sets the grey fraction. A photographed beard remains in the skin texture even with strands off.
- `outfit` selects a jacket over a V-neck (`"suit"`, the default) or a round neck (`"crewneck"`), a one-shoulder dress (`"evening"`) or a square-neck dress (`"crosswaist"`). `width` scales the outfit (0.8–1.2). Set `drops` to `true` for gold earrings or `"crystal"` for long faceted drops.
- `lighting` selects `"studio"` (default), `"stage"`, `"softbox"` or `"cinema"`. The cinema set uses a warm key, cool fill and blurred background lights. Only this set uses `portrait_yaw` (−35° to 35°, default −18°) to place the portrait camera, orient the lights and set the full-length angle. Positive angles put the camera on the right as seen from the front. The comparison camera is always independent.
- `gaze` turns the iris pattern horizontally (−25° to 25°), with the same sign as the camera angle. It does not move the eyelids or track a camera. Omit it for the original eye placement. `lid` adjusts eye closure (−1 to 1). `pupil` sets the dark center of the iris as a fraction of its radius (0.4–0.72).
- `resting_smile` (0–1) lifts the cheeks and corners of the mouth and brings slightly parted lips together. It cannot close a wide-open mouth. This is a sculpted correction, not a measured expression.
- `retouch` (0–1) balances skin tone and reduces surface noise while retaining detail around the eyes and mouth. It also adjusts eye highlights and, with `oral_shadow`, enamel shading. `makeup` adjusts liner, lashes, cheek and lip color and sheen. `lipstick` adds a rose tint to the fitted lips. `lines` adds fine crease relief. Each accepts 0–1. They do not remove makeup present in the photos.
- `teeth` adjusts the spacing, shape and finish of visible crowns (0–1). With this enabled, `rounding` softens the biting edges of the upper teeth (0–1). `lower_teeth_mm` offsets the lower row from −4 to +2 mm. Positive values raise it. `oral_shadow` darkens enamel near the gums and rear teeth (0–1). These controls do not recover dental anatomy.
- `skin` is an optional three-channel sRGB midtone (1–255 per channel) for exposure matching. Otherwise the first view supplies the tone. `iris` scales the color of a synthetic iris (RGB, 0–4). `fibre` sets linear RGB for brows and beard (0–1).

## Inspect the result

Open `Character.blend` in Blender. It contains the meshes, hair, lighting, cameras and three packed maps. `Portrait.png`, `Front.png`, `Profile.png` and `Full.png` are 16-bit renders. `--size` sets the output height. To render again in Blender, use a width of 80% of the height for close-ups, 58% for Full and 100% for Comparison.

With `check`, compare `Reference.png` (photo crop) and `Comparison.png` (render) in `Side-by-side.png`. In `--portrait-only` mode, the importer keeps the crop and measurements but skips the comparison render and board. Inspect the eyes, nose, jaw, hairline and silhouettes, not just the measurements. The original lighting and expression can differ. The comparison camera can roll the whole scene; it does not pose the body to match the photo.

`measurements.json` reports distances in pixels on a 448 × 448 crop. The fitting errors describe views used to estimate the head. For the check, the importer freezes the face before running the landmark detector on the reserved view. It uses every third eligible landmark index to estimate a camera for each head and scores the remaining points. It reports the median and 90th percentile for the GNM mean head and the fitted head. These are control-mesh projection errors against one detector, not physical measurements, a likeness percentage or a comparison of rendered pixels. The fitted head includes the selected expression and manual corrections. The mean head is neutral.

## Tune against the fitting photos

Use `--tune` while you change a recipe. It skips the stills and renders each fitting photo from its solved camera at 896 pixels. It takes about three minutes for four photos on an M5 Pro.

```sh
work/study-env/bin/python tools/people/portraits/capture.py \
  "$study/Photos" "$study/Tune-1" --recipe "$study/views.json" --tune
```

The reserved photo stays unmeasured in this mode. Keep it that way: a photo that guides the changes cannot also test them. Run without `--tune` once the recipe is ready. That run scores the reserved photo in `Check.png`.

`Tuning.png` shows up to six photos, worst first. `measurements.json` has every photo under `render`. Pixels refer to the 448-pixel crop.

- **Landmarks** compare the detector's points on the photo and on the finished render. `x` is positive to the right of the image and `y` is positive down, from the photo to the render. Points behind hair, a microphone, an occlusion or the far side of the head do not count. The expected offset between the chosen expression and the one in each fitting photo is removed.
- **shared_moves** finds one 3D move per region that explains all the photos, in millimetres from the photo to the render. `agreement` is the share of the error it explains, from 0 to 1. Only change the shape of a region when the agreement is high. A low value usually means a different expression, light or a detector error.
- **outline** gives the distance from the photo's outline to the render's, in millimetres. Positive hair stands out too far. Left and right refer to the image. `mask_error_mm` is the error of the photo mask, measured on the render, where Blender supplies the exact mask. Ignore a value that is not clearly larger than its mask error. An edge that runs along the line from the face can read up to 1.5 times too long.
- **color_difference** compares the skin after removing broad light and exposure. It also rises with misaligned features. Use it to compare runs, not as a skin tone error.

A correction such as `resting_smile` moves the mouth away from the photos on purpose, so its landmarks score worse. In the reserved photo the expression is not removed: raised brows appear as a forehead error. The collar and clothes have no photo measurement because head crops cut them off.

## Compare before and after

Every run except `--portrait-only` saves front, 45°, side and back views in `Views/`, with an exact mask of the skin, hair, clothes and accessories. Compare two runs:

```sh
work/study-env/bin/python tools/people/portraits/before_after.py "$study/Tune-1" "$study/Tune-2" "$study/Tune-1-2.png"
```

The board shows the eight most changed views and enlarges the largest change. The JSON file beside it has the changed share of each part and, for scored runs, the change in landmark error. Check that only the intended part changed. Two runs with the same recipe, models and `GNM_BODY` give 0%. A change in an untouched part is real.

For a scene that you edited in Blender or built before these views existed, render the same four angles:

```sh
blender -b "$study/Still/Character.blend" -P tools/people/portraits/views.py -- "$study/Edited"
```

## What still needs an artist

The solver estimates one shared identity with a separate camera and expression per fitting view. It projects visible skin onto common UVs and blends exposures. It cannot fully separate pigment from lighting. Fine pores, some creases, the eyes and unseen skin are synthesized. Check eyelid contact, catchlights, brow roots, retained shadows and the beard boundary at full resolution.

The scalp uses authored guides rooted on the new mesh. Each outfit uses a fixed stance. Inspect the neck join, shoulder seams, hands and hair from several angles. Body proportions, scalp guides, fabric folds and hidden surfaces are estimates, not recovered measurements. For a different hairstyle, silhouette or garment, edit the guides and pattern or finish the meshes in Blender. The saved capture recipe records inputs and styling, not subsequent Blender edits. It is not a studio character recipe.
