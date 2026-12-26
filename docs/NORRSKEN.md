# Norrsken House Barcelona

Find **Norrsken House Barcelona** on the map, at Passeig del Mare Nostrum 15. Walk to the revolving door on the city side. Press **E** to enter without ringing. The five company bells to the right still start interviews from the street.

| Floor | Where to go |
| --- | --- |
| −1 | Inner Flow changing rooms, pools and saunas. Use a lift or the stairs by the lockers. |
| 0 | Reception, FIKA by the beach windows, Inner Flow gym, Shala, Flow Cycle and Zendō. |
| 1 | Enginy in P1.08, Orbit and Earthshot. |
| 2 | Turn left out of the lift. Remotely and Alinia AI are at neighbouring desks on the right, by the sea. |
| 3 | Delfos Energy in P3.04, Town Hall and library. |
| 4 | Norrsken Club, Skapa, dining room, lounge and terrace. |

## Check a visit

1. Walk up to reception. Press **E** for the directory. At FIKA, order a flat white. Reopen the menu: the café tab should have increased by €3. This is a game counter, separate from bike hire. Sit on a free chair and stand up again.
2. Try to walk through the closed gates. Press **E** at a reader. Only that lane should open. On the way out it opens from the inside without a tap.
3. Walk up to any lift and select floor 2. Check that the small map changes. Use **E** under the Remotely sign to start the AI Engineer practice interview. Walk out of the interview to return to the same floor. This is a fictional exercise, not a job listing or a transcript.
4. Check the other company signs. Use the main stair menu between adjacent floors above ground. The open Orbit and spa stairs can also be crossed on foot. Leave through the revolving door or the beach exit by FIKA. The street map and crowd should return.

## Remotely practice interview

The first choice is about a developer in Argentina negotiating pay with a US startup. The next steps put you on the client team as a forward-deployed engineer: follow a voice order through the AI and kitchen printer, take a timed call, then hand the system over. Check that the pay outcome changes when you share the range and that the monitor waits for your answer before highlighting the error. Try all three reception hints on repeat visits.

The people in the case, dialogue and dollar figures are fictional, not pay data or a real client story. See Remotely’s [developer programme](https://www.remotely.works/developers), [pay and fee structure](https://www.remotely.works/pricing) and [AI work](https://www.remotely.works/deploy-ai). Run `node tools/interview.mjs remotely` for both difficulty levels. Check the answer labels in the full city as well as the standalone interview, because the city also loads the time and weather controls.

## How the house is made

`src/norrsken/entrance.js` locates the house in the city. Inside, coordinates are in metres, with the sea at z = 0 and the city entrance at z = 27.4. The long axis runs towards the slanted end of the building. `plan.js` maps the members’ floor plans to this frame. `tools/norrsken/` generates the architecture, furniture, signs, walkable surfaces, obstacles and lighting. The seventh group (9) holds the shared glass courts, not another destination.

The floor 1 and 3 layouts use the supplied plans. Floor 2 uses the same structure and the specified desk locations. The hall, Inner Flow and club use photo references rather than measured plans. The view through the windows is a simplified waterfront. See [Norrsken](https://www.norrsken.org/houses/barcelona), [Nido’s hall](https://somosnido.com/proyectos/norrsken-hall), [coworking spaces](https://somosnido.com/proyectos/norrsken-co-working) and [Inner Flow](https://innerflow.es/). Reference photos and floor-plan screenshots are not game assets.

## Rebuild and inspect

Run from the repository root. The packed files in `public/data/norrsken/` are ready to use. No bake is needed for an ordinary build.

```sh
node tools/norrsken/plan-check.mjs
node tools/norrsken/bake.mjs
node tools/norrsken/look.mjs all noon work/norrsken/views
node tools/interview-test.mjs
```

The plan check writes SVGs under `work/norrsken/plan/`. The bake replaces `house.bin`, the sign atlas and the two light textures per group. `--quick` overwrites the same files at lower quality. Do not run two bakes together. Run the full bake before committing generated files. For a smaller visual check, replace `all` with `hall,fika,gates,remotely,pool,terrace`. The standalone views omit the game UI and people.

For a public-build check, use a separate output directory. Never serve a private build as a public one.

```sh
PUBLIC=1 npx vite build --outDir work/norrsken/public-check
node tools/open-check.mjs work/norrsken/public-check
```
