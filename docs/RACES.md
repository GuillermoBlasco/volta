# Races

Six places on the map where one can race, and rivals who turn up at red lights. The car itself: [DRIVE](DRIVE.md).

**How it goes.** A golden ring in the street marks a start: drive in slowly and press Enter. Or choose a sign with a flag on the city map and press "Start this race", from wherever one is. Everybody is set on the grid, ten seconds of red light follow while the rivals talk, then green for all. Only the gates count; any way between them is allowed. In a race there is only the road: the walkers are gone until it is over, the traffic is not. First, second and third win money (`PRIZES`). X gives up, R puts the car back on the road.

**At a red light.** Whoever waits at one for a second may get company in the next lane. Enter takes the dare, and that very light is the start. Whoever does nothing sees him drive off. After a race or a refusal it takes a while until the next one comes.

| File in `src/drive/race/` | What |
|---|---|
| `places.js` | The races, the prizes, the rivals and what they say |
| `route.js` | The way through the gates (found by `ways.js`, mode `car`), the line a fast driver takes along it with the speed each bend allows, and the grid |
| `pilot.js` | `Pilot`: follows such a line, brakes, goes round what is in the way, squeezes past or pushes after a while, backs out when stuck. Meant for the police too |
| `rival.js` | A car with a `Pilot` in it. It has the player's own physics (`CarBody`) and touches everything the player touches. Drawn by the fleets of the traffic (`traffic.racers`) |
| `index.js` | `Races`: grid, light, gates, places, result, money |
| `dare.js` | The rival at the red light |
| `marks.js`, `board.js` | What is seen in the street and on the screen |

**Fair, but kind.** A rival far in front takes it up to 30 % easier, one far behind tries 6 % harder (`EASE`, `HASTE` in `index.js`). Each has a good or a bad day (`DAY`), and every half minute or so somebody lifts too early or brakes too late (`form()` in `pilot.js`). A rival that gets nowhere for nine seconds is put back on the road a little further on.

**A new race** is one entry in `places.js`: at least 9 m of street at the start, 2 to 4.5 km, no ring roads. Then drive it: `node tools/drive/race.mjs <url> <id> 3`.

**What is kept:** `play.races` in the save: `money`, `best` time and `won` for each race, `dares` won.

## Checks

    node tools/drive/race.mjs <url> <id,id|all> [times] [skill]   # drives whole races by itself; ends with 1 if a car did not finish

It also counts shader programs that do not link (`unlinked` must be 0).
