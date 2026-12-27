# Races

Six places on the map where one can race, and rivals who turn up at red lights. The car itself: [DRIVE](DRIVE.md).

**How it goes.** A golden ring in the street marks a start: drive in slowly and press Enter. Or choose a sign with a flag on the city map and press "Start this race", from wherever one is. Everybody is set on the grid, ten seconds of red light follow while the rivals talk, then green for all. Only the gates count; any way between them is allowed. In a race there is only the road: the walkers are gone until it is over, the traffic is not. First, second and third win money (`PRIZES`). X gives up, R puts the car back on the road.

**The way.** A band on the road shows the line a fast driver takes, round the traffic too. Green: go. Amber: lift. Red with bars: at this speed the bend or the car ahead comes too soon, so brake. A sign at the top names the next turn, some five seconds ahead, with a small second arrow when another follows at once. It is only advice. Whoever is more than 20 m off the line sees an arrow straight to the next gate instead, and one who has missed a gate is sent back to it. "Line on the road" on the city map turns the band off; the signs stay. From behind, the camera sits a metre higher during a race, or the car would hide the band.

![Six moments of a race: the band on the road in green, amber and red, and the sign for the next turn.](race-look.webp)

**At a red light.** Whoever waits at one for a second may get company in the next lane. Enter takes the dare, and that very light is the start. Whoever does nothing sees him drive off. After a race or a refusal it takes a while until the next one comes.

| File in `src/drive/race/` | What |
|---|---|
| `places.js` | The races, the prizes, the rivals and what they say |
| `route.js` | The way through the gates (found by `ways.js`, mode `car`), the line a fast driver takes along it with the speed each bend allows, and the grid |
| `pilot.js` | `Pilot`: follows such a line, brakes, goes round what is in the way, squeezes past or pushes after a while, backs out when stuck. Meant for the police too |
| `rival.js` | A car with a `Pilot` in it. It has the player's own physics (`CarBody`) and touches everything the player touches. Drawn by the fleets of the traffic (`traffic.racers`) |
| `index.js` | `Races`: grid, light, gates, places, result, money |
| `dare.js` | The rival at the red light |
| `guide.js` | `Guide`: where the player is on the line, which way is free (with the eyes of a `Pilot`), how fast is too fast, and the next turn |
| `ribbon.js` | The band on the road that shows it |
| `marks.js`, `board.js` | What is seen in the street and on the screen |

**Fair, but kind.** A rival far in front takes it up to 30 % easier, one far behind tries 6 % harder (`EASE`, `HASTE` in `index.js`). Each has a good or a bad day (`DAY`), and every half minute or so somebody lifts too early or brakes too late (`form()` in `pilot.js`). A rival that gets nowhere for nine seconds is put back on the road a little further on.

**A new race** is one entry in `places.js`: at least 9 m of street at the start, 2 to 4.5 km, no ring roads. Then drive it: `node tools/drive/race.mjs <url> <id> 3`.

**What is kept:** `play.races` in the save: `money`, `best` time and `won` for each race, `dares` won.

## Checks

    node tools/drive/race.mjs <url> <id,id|all> [times] [skill]   # drives whole races by itself; ends with 1 if a car did not finish

It also counts shader programs that do not link (`unlinked` must be 0).
