# Volta

**Fes una volta per Barcelona.** The whole city as a game in your browser: by bike, on foot, by metro and bus, or as a pigeon.

Play it: [volta.jan-carbonell.workers.dev](https://volta.jan-carbonell.workers.dev)

Volta grew out of [Boris Bikes: a ride through London](https://github.com/terminum-labs/boris-bikes) by Altan Tutar ([@altanapps](https://github.com/altanapps)) and its contributors, MIT licence. Thank you. See [Where it comes from](#where-it-comes-from).

## What is in it

- **The whole of Barcelona**, on its real hills: streets, houses, shops, signs, Bicing stations and 1.8 million trees where the public records put them, and 116 modelled landmarks.
- **By bike:** tricks, runs and dares, errands, Bicing fares, thieves, and people who shout at you in Catalan, Spanish and English.
- **On foot, by metro, FGC and bus:** 216 stations to walk into, and trains and buses that keep to the real timetable.
- **As a pigeon**, with everything a pigeon does.
- **Companies that are hiring:** find them on the map, ring the bell, go up and try the job interview. It is a game: the talk is made up, the adverts were real on the day given in each.
- **The light of the moment:** Barcelona's own time and sun, or morning, midday, golden hour and night, dry or in the rain.

| Key | |
|---|---|
| `W` `A` `S` `D` | ride, walk, steer |
| `Space`, `K`, `L`, `J` | hop, wheelie, grind, bar spin |
| `Z`, `Tab` | on foot, pigeon |
| `E` | use what is nearest: door, bell, bench, bus |
| `M`, `V`, `T`, `P` | map, view, time of day, camera |

All keys are in the menu under Controls and in [docs/KEYS.md](docs/KEYS.md). Gamepad and touch work too.

## Run it

You need Node 22.12 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5199.

## Build and publish

```bash
npm run build                                       # the whole game in dist/, a static site
SITE_URL=https://example.com PUBLIC=1 npx vite build # a copy for the public
node tools/open-check.mjs dist                      # nothing private left in it?
```

`PUBLIC=1` puts invented people in the place of real founders. Publish nothing that was built without it. `deploy/` sends a build to a Cloudflare R2 bucket and serves it with a small Worker.

## Find your way around

| Where | What |
|---|---|
| `src/` | the game: `play/` rules and people, `transit/` stations, trains and buses, `light/`, `green/`, `facade/`, `models/`, `pigeon/`, `hero/` |
| `src/play/interview/` | doors, bells, offices and interviews |
| `src/film/` | the launch film, loaded only with `?film` |
| `public/data/` | the city in cells of 512 m, and everything that stands in it |
| `tools/` | what makes the data, takes pictures and tests |
| `docs/` | one page for each part; start with [BARCELONA](docs/BARCELONA.md), then [WINDOW](docs/WINDOW.md), [LAND](docs/LAND.md), [PLAY](docs/PLAY.md), [TRANSIT](docs/TRANSIT.md), [INTERVIEW](docs/INTERVIEW.md), [FILM](docs/FILM.md) |

Check your work with `node tools/smoke.mjs` (the built game starts), `tools/test.mjs` (the suites of the game) and `node --test tools/film/film.test.mjs`. [CONTRIBUTING.md](CONTRIBUTING.md) says how to take part, [docs/EXPAND.md](docs/EXPAND.md) how to build another square of the city.

## Good to know

- Where a record is missing, the look of a house is a guess. Many station depths are estimates.
- The timetables have an end: AMB buses 30 December 2026, TMB July 2027, FGC December 2027. [docs/TIMETABLE.md](docs/TIMETABLE.md) says how to renew them.
- Volta has no connection with Bicing, its operator, TMB, FGC, AMB, the Ajuntament de Barcelona or any company in it. Names and logos belong to their owners. Nobody is charged.

## Where it comes from

Volta is built on [Boris Bikes: a ride through London](https://github.com/terminum-labs/boris-bikes), made by Altan Tutar ([@altanapps](https://github.com/altanapps)) and the Boris Bikes contributors and published under the MIT licence. That game was itself inspired by Anmol Tukrel's Bike Around NYC. The engine, the light, the way streets, houses and people are drawn, and the way of building with many small files are theirs. This repository starts from their work of 24 December 2026; the first commit is their game, everything after it is Volta. They have not checked or endorsed this version. Their copyright stands in [LICENSE](LICENSE).

## Licences

The game's own code is [MIT](LICENSE). Everything made by others is listed with its author in the game under Credits, in [public/licences.txt](public/licences.txt) or in [docs/licences](docs/licences).

| What | Licence |
|---|---|
| Streets and places | © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| Buildings | Dirección General del Catastro |
| Terrain, woods, measures of the landmarks | [ICGC](https://www.icgc.cat), CC BY 4.0 |
| Shops, trees, house numbers, signs, Bicing stations | Ajuntament de Barcelona, [Open Data BCN](https://opendata-ajuntament.barcelona.cat/), CC BY 4.0 |
| Metro and buses | TMB (data of 23 November 2026), AMB; FGC, CC BY 4.0 |
| 3D models by others in `public/data/m/` | CC BY 4.0 or CC0, see `src/credits/` |
| People | MakeHuman, CC0; Santa's face: Microsoft Rocketbox, MIT |
| Skies and surfaces | Poly Haven and ambientCG, CC0 |
| Fonts | Cabin, Archivo Narrow, Great Vibes, SIL OFL 1.1 |
| Moon in the film | NASA, public domain |
| Voices | ElevenLabs |
