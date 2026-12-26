# Light, air and the picture

Every lit material takes part without being changed. three.js builds all its lit shaders from the same text blocks (`THREE.ShaderChunk`); `src/light/chunks.js` rewrites those blocks once, before anything compiles. Use ordinary `MeshStandardMaterial` or `MeshPhysicalMaterial`, with or without `onBeforeCompile`, and you get all of this.

## What there is
- **Town map** (`src/light/town.js`): 2.56 m per spot, as wide as the window of cells and wrapping round, made on the graphics card cell by cell from the houses (drawn by `src/cells-worker.js`), the lamps, trees and streets. Five layers: sky seen at 1.5 m, sky seen at 14 m, bounced sun (rgb) with the height of shade (a), lamps and shop windows, wall colour (rgb) with height (a). Only the sun layer is redone when the hour changes, a slice per frame.
- **Skylight** is dimmed by what the roofs hide, by direction. What the walls hide comes back as bounced light, warm beside sunny brick.
- **Sun shadows**: sharp at the foot, softer the further the shade has travelled. The near map reaches about 80 m; past it a second map of plain building walls (1240 m wide, redrawn every 130 m of riding) takes over, and past that the town map. Trees, people and vehicles cast only into the near map.
- **Mirrors**: anything with roughness under .45 walks over the town map, so glass and the coat on car paint show dark buildings below the skyline and sky above it. Wet ground also mirrors the picture itself (screen space).
- **Haze**: per metre (`fog` in `TIMES`), thinner with height, brighter towards the sun, same colour as the bottom of the sky.
- **Finishing** (`src/light/finish.js`): corner shade and contact shadows, wet mirrors, glow, an eye that adapts, the camera's curve, edge smoothing, sharpening, a slightly soft and fringed lens edge, grain in the dark only.
- **The camera's curve** (`film` in `finish.js`): AgX colours, but its flat curve is replaced by an S: scene grey .25 lands in the middle, sunlit stone at .85 to .95, black is black. Alone, the sky is held back by up to 1.6 times (a low-resolution copy of the glow says by how much), as a phone does by joining two exposures; round the sun it still burns out. Deep shade is opened in the same way by day, up to 3.2 times (`around` in `mOut`). In a shaded street the eye opens up to 2.3 times and sunny walls go nearly white.
- **Sky picture** (`photo` part of the dome in `sky.js`): the small files cannot hold how bright a sunlit cloud is, so bright parts are raised again (less when the sun is low), air near the horizon is paled in the colour of the hour, and the sky whitens towards the sun. In rain the picture is flattened by half and brightened: a true overcast is the brightest thing in the street and nearly even. Only what is seen, not what lights the town.
- **Lamp light has a side** (`side` in `chunks.js`): the lamp map is read 2.4 m in front of a surface and 2.4 m behind it, so faces, coats and cars have a bright and a dark side at night. One more texture read, night only.
- **Corner shade** is stronger than measured (power 2.1 by day, 2.8 at night in `mOut`), so that feet and tyres stand on the ground where no sun or lamp throws a shadow.
- **Glowing things at night** are raised in `chunks.js` by up to about 2.4 times. Very dark parts are left dark, or a shop window turns into flat paper, and pure colours (pink wheel, tail lamps) are hardly raised.

- **Lamps of vehicles** (`src/light/beams.js`): one draw of flat patches on the road, two dipped beams in front of each vehicle and a red one behind, brighter on the brake. They multiply the picture, so road grain and paint stay. Night only; `main.js` hands over the traffic with `sky.cars`.
- **Birds** have their own rules (`src/pigeon/light.js`), for the lamps are below them: up to 2.6 m the light of the street as for everybody, above it more and more from below, falling off with height, with moonlight on the back and a warm edge underneath. One's own bird must be told the height of the land (`standsOn`), or the shader thinks that it stands on the pavement and lights it white.
- **Leaves** take light from the lamp map from below at night, and light thrown back by sunny ground by day (`LIGHT` in `src/green/mat.js`).

## From one light to the next
`Sky.set(key, rain)` changes at once (loading, film, tools). `Sky.change(key, rain)` takes 1.3 s and is what the game uses once it is seen; while a tool holds the game it is the same as `set`.
- `put()` lays a light on everything but the sky's photograph; `between()` mixes two lights. The sun goes out in one place before it comes up in the other. To sweep it over the city sent flashes of sunshine through every street.
- The photograph (`src/light/pictures.js`) is unpacked beside the game and handed to the card in eight strips, one a frame. `Sky.prepare()` fetches all five files once the ride runs (half a megabyte).
- The light from all round (`src/light/around.js`) is one texture for good, into which the new one is blended. A new texture makes three.js go through the shaders of all materials.
- The shade of the town is worked out beside it and swapped when the sun is out (`Town.hurry`).
- Whatever begins or ends at a value of `uNight` or `uWet` must begin at nought there, or it jumps.

Cost, measured one by one at 1280 x 720 on the card: 2 to 3 ms once at the start, then about 1 ms a frame until it is over; nothing afterwards.

## Knobs
- `TIMES` in `src/sky.js`, one line per hour: `si` sun, `amb` skylight, `exp` exposure, `fog` haze; `look`: `con` contrast (slope of the curve; 1.8 is a phone, 1.5 is soft), `sat` colour, `cool` blue in shade, `warm` in light, `bloom` glow, `key` how bright the eye wants the street.
- `L` in `chunks.js`: shared uniforms. `lQ` = soft sun (3 high, 1 plain), far shadows, building mirrors, bounce strength. Rain scales the sun and sky in `Sky.set`.
- Lamp brightness, colour and reach: `lampLight` in `town.js`.
- Quality: high = all; medium = plain shadow edges, no contact shadows, the rest on; low = no corner shade, mirrors, far shadows, eye or edge smoothing.

## Taking part
- **Glowing things** (lamps, signs, windows): write to `totalEmissiveRadiance`, 1 to 4 at night. They glow and appear in wet roads, but do not light their surroundings.
- **Things that light their surroundings**: add them to the lamp list. `sky.raise(pack, bounds, lamps, trees, streets)` in `main.js` takes any `{x, z}`; join extra lamps to `props.K.lamp` there. Shop buildings (`use` over 0 in the map data) spill light already. Never add a real light or toggle one: that rebuilds every shader.
- **Shiny things**: set a true roughness; under .45 mirrors buildings and costs eight texture reads a pixel. Use .5 or more for cloth, skin and stone.
- **Wet ground**: flat, facing up, below .6 m. Lower roughness mirrors more.
- **Custom `ShaderMaterial`**: write plain linear light, alpha 1 if solid. With `fog: true` and the fog chunks you must also add `...L` to the uniforms, or there is no sun glow in your haze.

## Traps
- Never read a canvas back from the graphics card while the game runs: `getImageData` waits for everything before it, up to .08 s. Ask for the canvas with `willReadFrequently`.
- A cube camera looks out mirrored: what surrounds it is taken for out of sight. Set `frustumCulled = false`. And three.js does not scale the window to the size of the picture that is drawn into.
- Compare a change of the light with the film: `node tools/film.mjs still "sea@1" "carmel@2" ...` gives the same picture every time, to the last point.
- `horizon.js` stops the sun's shadow map above 60 m and starts it again only if a frame falls between 20 and 60 m. After a jump from the air to the street (map, tests, `tools/views.mjs`) no person, car, tree or lamp cast a shadow. `Sky.follow` now starts it again itself. Pictures taken before 23 Dec lack sun shadows, and timings taken before then lack their cost.
- In shaders, every loop needs a fixed length. A loop that ended at a uniform cost 7 to 10 ms a frame here. Switch work off with an `if` around the loop instead.
- Names starting `l` plus a capital (`lW`, `lN`, `lV`, `lSky`) are taken inside lit shaders. `lW` and `lN` (world place and normal) can be used after `lights_fragment_begin`.
- Two texture units of the sixteen are used here, on top of three.js's own three (shadow, environment, lookup). A material may use at most eleven of its own; pack more into an array texture.
- Alpha of solid lit things is a note for the finishing pass (dry: share of soft light; wet: mirror strength). Do not write your own after `opaque_fragment`. One exception: -1 (her long hair) means it brings its own shade, so corner shade mostly and contact shadows wholly stay off it.
- The town map comes from map data, so it does not know about new building shapes made in `buildings.js`.
