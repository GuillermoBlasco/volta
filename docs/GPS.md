# The maps, goals and routes

**For other parts of the play.** `gps.set({ x, z, name, icon, kind, r, id })`, `clear()`, `target`, `add({ id, x, z, icon, label, live, edge, count, logo, vague })`, `remove(id)`. Icons and their order: `ICONS` in `src/play/blips.js`. The bus carries `goal`, `arrived` (both `{ name, kind, id }`), `goalgone {}` and `wantinterview { company, name }`. The last comes from the Interview button when one is within 60 m. From farther off the button sets a goal of kind `interview`, and `arrived` brings the company's id.

**Files in `src/play/`.** `gps.js` goal, guidance, next turn, what is left. `blips.js` signs. `minimap.js`, `bigmap.js`, `gps.css` the two maps. `road-line.js` the line on the road. `ways.js` finds the way (no three.js, runs under node). `map-worker.js` runs it and draws the city in tiles of 512 pixels, with `map-names.js` and `map-search.js`. `map-tiles.js` is the page's side of the worker.

**Data.** `gpsmap.json` is the drawn city: houses, planted ground, water, bike lanes, steps, and the towns round about. Make it anew when the map changes: `node tools/gps-map.mjs <folder with buildings, ground and streets.json> <hz-map.json>`. It reads the packs as `build_map.py` writes them, before they are cut into cells. For each house it holds the height, for its shadow, and one of three roof colours by age and size; trees are points, left out where they stand as close as in a wood. `land.json` (hill shade, contours, climbs) and `companies.json` are used when they are there.

**Landmarks.** `map-marks.webp` and `map-marks.json` are small pictures of the game's own models, which stand on both maps in place of the star. `node tools/map-marks.mjs [sheet.png]` takes them anew; the list of models, with the bearing each is seen from, is in that file, the best known first: where there is no room for two, the earlier one stays.

**Companies** show their logo, larger than other signs. On the small map those at one address stand side by side.

**Your own goal.** A click or a tap on an empty spot of the big map, a long press, the middle button or the gamepad's A sets a goal there, called after its street (`BigMap.aim`). A tip on the big map says so until a card opens. While a way is followed, the next turn (`.gps-next`), the small map and what is left (`.gps-eta`, with an End button that clears the goal) are one card, as in a phone's navigation; the street plate moves above it. On a route the game sets itself, such as a race, there is no End button. On a phone held sideways there is no small map: the next turn is a blue banner under the mode buttons, with what is left in it, and the street name is a small pill at the very top.

**Ways.** Each metre has a toll (`toll()`): bike lanes .74, big roads without a lane up to 1.6, against a one-way street 7, ring roads 5. Climbing one metre counts as nine metres of way. "Shortest" drops all but the ring roads. On foot both directions are open and quiet streets are liked a little better. By car one-way streets count, wide streets and ring roads are liked, and streets for walkers are left out.

**Check.** `node tools/gps-check.mjs [streets.json]` runs ten trips in all three ways and tests names, search, goals and signs.

## Small places
`src/play/layers.js` draws heritage, public art, drinking water, bicycle racks, terraces, kiosks and street bins on the big map, each with its own switch (`saved.layers`; only the first three are on at first). There are some twenty thousand, so they are not signs: the mini map and `Blips.all` know nothing of them, they lie in grids and show from close by. The data are `public/data/map-places.json` (`[x, z, number]` in a row) and `public/data/plaques.json` (`[x, z, level, name, maker, year]`), both made by `tools/places.py`. The search finds those with a name of their own.

`src/bicing-live.js` asks the operator's open feed once, while the city loads, how full the stations are. The docks in the street are filled to that share and the card on the map says the number of bikes, however far off. Without an answer the stations keep what chance gave them. No cookie and no referrer goes along.

`src/heritage.js` reads the same plaques to whoever slows down beside one: under 12 km/h, one every 14 s at most, each once in a ride, never over another message.
- **Sharpness.** Both maps have as many dots as the screen, up to 3 to a CSS pixel (`src/screen.js`). `Tiles.fit()` notices a window that has moved to another screen and has the worker draw its tiles anew.
