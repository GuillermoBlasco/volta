# The light inside the Sagrada Família

`src/inside/light.js` lights the room that `src/inside/room.js` builds. Real sun, real hour: the place of the sun is worked out from the clock of the city (`src/transit/clock.js`), not from the four fixed skies of the street. In December the morning sun comes straight up the nave from the Glory front, at midday through the gold and orange of the Passion side, and at five it lies level and red across the columns. The Nativity side then has only the sky behind it.

## Hanging it in
In `src/inside/furnish.js`, after the group of the room stands at its place and before anything is drawn:

    const { light } = await import('./light.js'); const Li = await light(I, R, breath); R.light = Li;   // R.raw or R.plan: plan.json as it is
    R.life.unshift(() => Li);

and in `Inside.render`: `(this.room.light || b).swap()` in both places where `b.swap()` stands. That is what lets people take the colours of the place they stand in. `I.bodies?.()` may give `[{ x, y, z, h }]` in the frame of the temple: the first eleven throw a shade into the coloured patches, besides her own.

## How light gets to a stone
1. **Panes** (`windows.js`, `glass.js`). Every opening of plan.json gets a pane with one of the tones in `TONES`. The pattern is a rule in the shader: irregular pieces that fan out from a point below the window, discs of rings and rays, lead of uneven width, streaks, bubbles. It is worked out for each picture, so it is sharp at any distance. All panes are also drawn once onto one sheet (2048 x 2048) as colours the sun shines through.
2. **Sun** (`light.js` `cast`, `lit.js` `sunAt`). The room is drawn from the sun: once its depth, once the panes. One look into each tells every place what colour of sunlight reaches it. Drawn anew only when the sun has moved by .07 degrees, which is about every 17 seconds. Both get softer the longer the way from the glass.
3. **Light from all sides** (`field.js`). A coarse grid of 50 x 31 x 32 places holds how much light arrives and from where: from every group of panes, every patch of sun on floor and walls, the openings of the vaults, the lamps. Six slices a picture are worked out anew while the sun moves on.
4. **Floor** (`lit.js` `floorMirror`). The polished floor mirrors the windows out of the sheet; a small map of distances to the columns tells where one stands in between.
5. **Air** (`shafts.js`), **lamps** (`lamps.js`): ovals on the knots, evangelists at the crossing in our own simple lines, lamps under the lofts, forty-nine round the baldachin.
6. **People and things in the game's common materials** read the same light from a map of the town (`lTown`) that is drawn from the grid; `swap()` puts it in place.

## Numbers to turn
`TONES` (six colours a tone, as shares of red, green and blue that pass), `toneOf` (which window has which tone), `daylight` in `sun.js`, `LOOK_INSIDE`, `lookAt` and `EXPOSURE` in `light.js`; `gain` is how bright glass looks from inside, `air` how thick the beams are.

## What is known and what is ours
Known (work/sagrada-in/facts.md): cool on the Nativity side, warm on the Passion side, strongest colours low, none in the high windows. Not found: the order from bay to bay, which evangelist is on which column, the lamps at night. Those are our own choice, as are all patterns.

## Looking and measuring
`node tools/inside/light.mjs <round> <views> <hours> [day]` takes pictures through the game's finishing pass, `SPEED=1` adds times; `node tools/inside/light_cost.mjs` shows what each part costs; `node tools/inside/light.test.mjs` checks the sun against the almanac and every pane against the plan.
