# The recreational port

Marina Port Vell, the two sailing clubs, the Barceloneta waterfront and Marina Vela, with the boats that lie there. The working harbour beyond them is not part of this page.

| What | Where |
|---|---|
| Quays, pontoons, breakwaters, railings, planting | `src/port/quay/` |
| Boats at their berths: near and far, swell, ropes, gangways | `src/port/index.js`, `moor.js`, `rigging.js` |
| Parts from which boats are made | `src/port/boats/`; one file for each boat in `src/models/` |
| Buildings of the waterfront | landmarks in `src/models/`, helpers `_port_*.js` |
| Berths, measured in the aerial picture | `public/data/port/berths.json` |
| Real yachts, each with its source and date | `public/data/port/fleet.json`, [PORT-FLEET](PORT-FLEET.md) |
| Which boat lies where | `public/data/port/placements.json`, written by `tools/port/place.mjs` |

## Real and simulated boats

In `placements.json` every boat says `verified: true` or `false`.

- **true**: a vessel with its real name, which reported from that place on the day in `observed`. `known` says how well the place is known: `hull-centre` by its own signal, `aerial` a signal without heading, `map`, or `home quay` for the Golondrines, whose operator names their boats but not where each lies today. `likeness: portrait` is a model of that very yacht; `class` is the family it belongs to, at its length and in its hull colour.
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

A file in `src/models/` as [MODELS](MODELS.md) says, with `kind: 'boat'`: bow to -z, y = 0 at the waterline, origin at half the length. `meta.hull` gives `length`, `beam`, `draught`, `height`, `deck`, `stern` (where the gangway starts), `cleats` and `fenders`; `meta.tints` the colours that suit it. Run `node tools/catalogue.mjs`, then `place.mjs`. A portrait also carries `vessel`, the id in `fleet.json`, and is then used for that yacht only.

## How it is drawn

- Boats come with the cells of the window ([WINDOW](WINDOW.md)). A model is built when the first cell that has one is.
- Each model is one crowd with a near and a far version. How soon the near one shows goes by the length of the boat; no more than a few of each are near at once.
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
