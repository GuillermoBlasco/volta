# The recreational port

Marina Port Vell, the two sailing clubs, the Barceloneta waterfront and Marina Vela, with the boats that lie there. The working harbour beyond them is not part of this page.

![Yacht decks at sunset, the sailing clubs, the view from Norrsken House and Al Mirqab at night](port-look.webp)

| What | Where |
|---|---|
| Quays, pontoons, breakwaters, railings, planting | `src/port/quay/` |
| Boats at their berths: near and far, swell, ropes, gangways | `src/port/index.js`, `moor.js`, `rigging.js` |
| Parts from which boats are made | `src/port/boats/`; one file for each boat in `src/models/` |
| Buildings of the waterfront | landmarks in `src/models/`, helpers `_port_*.js` |
| Restaurant terraces and their guests | `src/port/terraces/`, `public/data/port/terraces.json`, written by `tools/port/terraces.mjs` |
| Berths, measured in the aerial picture | `public/data/port/berths.json` |
| Real yachts, each with its source and date | `public/data/port/fleet.json`, [PORT-FLEET](PORT-FLEET.md) |
| Which boat lies where | `public/data/port/placements.json`, written by `tools/port/place.mjs` |

## Real and simulated boats

In `placements.json` every boat says `verified: true` or `false`.

- **true**: a named vessel with a source and date in the inventory. This does not certify its exact berth. `known` says how well the place is known: `hull-centre` by its own signal, `aerial` a signal without heading, `map`, or `home quay` for the Golondrines, whose operator names their boats but not where each lies today. `likeness: portrait` is a model of that very yacht; `class` is the family it belongs to, at its length and in its hull colour.
- **false**: a believable boat. Where the aerial picture shows one, it has that length and kind; an empty berth stays empty.

No boat gets a real name without an entry in `fleet.json`.

## After a change

```bash
node tools/port/fleet-check.mjs   # is the inventory well formed, and what is older than 60 days?
node tools/port/place.mjs         # lays every boat at its berth again, always the same way
node tools/port/check.mjs         # floats free, touches nobody, ropes and gangways reach, channel clear
```

To bring the yachts up to date, renew `fleet.json` as PORT-FLEET says and run the three commands.

## A new boat

A file in `src/models/` as [MODELS](MODELS.md) says, with `kind: 'boat'`: bow to -z, y = 0 at the waterline, origin at half the length. `meta.hull` gives `length`, `beam`, `draught`, `height`, `deck`, `stern` (where the gangway starts), `cleats` and `fenders`; `meta.tints` the colours that suit it. `build(k, detail)` makes three versions: 1 far, 0 near, -1 close, for a step away. A portrait also carries `vessel`, the id in `fleet.json`, and is then used for that yacht only.

Boats are surveyed, not guessed. No graphics card is needed for that:

```bash
node tools/port/draw.mjs yacht_jubilee out.png side top stern34 quay --level close      # with metre marks
node tools/port/draw.mjs yacht_jubilee out.png --photo real.jpg --marks marks.json      # finds the camera of a photograph and lays the outline of the model over it
node tools/port/faces.mjs                                                               # is any surface inside out, and so missing in the game?
```

`marks.json` holds points of the photograph whose place on the boat is known; `--measure` then reads metres from the photograph. On the boats checked against photographs, the mean error at the measured points was usually 0.02 to 0.25 m and at worst about 0.45 m. This measures the selected points, not the whole hull. The other boats follow one real boat of one maker; names on their sterns are invented. Then run `node tools/catalogue.mjs` and `place.mjs`.

## Ground and terraces

- `src/port/quay/plan.js` holds every measured line of the ground in world metres, without three.js, so that tools read it too. `floor.js` says where one can stand; it wraps `streets.surface`, `height` and `wall`, so `Quay` is made before the first cell.
- After `tools/cells.mjs` or `tools/seafront.mjs`, in this order: `marina-cells.mjs` (trees), `marina-shore.mjs` (edges as in the aerial picture), `marina-rambla.mjs` (water below the Rambla de Mar), then `tools/bake.mjs 1_1 1_2 2_1 2_2 2_3 2_4 3_2 3_4`.
- Berths: `node tools/port/marina-plan.mjs plan.json`, then `marina-berths.py`. `gap` is the water between edge and boat, `bowIn` says that the bow points at the pontoon.
- `node tools/port/marina-walk.mjs` walks the public ways and tries the barriers. `node tools/port/ride.mjs` follows five routes by bicycle and car and tests the edge of three quays.
- A restaurant is one line in `RESTAURANTS` of `tools/port/terraces.mjs`. Real: the restaurants and their doors. Estimated: length, colours and tables.
- The deck heights in `plan.js` (`VELA`, `CLIMB`) are those of `marina_vela.js` and `mirador_vela.js`: change them together.
- Measured in the orthophotos of the ICGC of 2025 and 2020, CC BY 4.0; outlines from OpenStreetMap, ODbL.

## How it is drawn

- Boats come with the cells of the window ([WINDOW](WINDOW.md)). A model is built when the first cell that has one is.
- `kind.js`: all boats of one model, each drawn far, near or close by where the eye is. The far version is there at once; the near one is fetched before one comes near, the close one when one walks up to a boat, and let go again.
- `yard.js` builds them in a worker and hands them to the graphics card in pieces, so that no frame waits.
- Close boats rock on the CPU, small ones quickly and large ones hardly. Ropes and gangways are one draw each and follow them.
- `finish.mirrored` lets smooth things mirror the picture as far as 380 m while boats are near, 110 m elsewhere.
- `COAST` in `src/road/water.js` is where the open sea begins. It runs along the outer foot of the breakwater, so that Marina Vela lies in still water.

## From Norrsken House

From the first floor up, and on the roof, the house draws the real city behind its windows (`city()` in `src/norrsken/index.js`): both stand in the same metres. Traffic, people and boats go on. The ground floor and the spa keep the beach made for the house. The film has its own light and does not use this.

## Pictures and film

```bash
node tools/port/views.mjs <tag> [view ...] --time day,golden,night   # the ten places from which the port is judged
node tools/port/rooftop.mjs <tag> --time noon,golden,night           # from the roof and the windows of Norrsken House
node tools/port/cinema.mjs out.mp4                                   # the short film; its paths are in tools/port/shots.mjs
node tools/port/pace.mjs out.json [--tree folder]                    # milliseconds a frame, here and elsewhere in the city
```
