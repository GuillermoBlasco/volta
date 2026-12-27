# The game on top of the ride

Everything is in `src/play/`. `src/main.js` makes one `Play` (index.js), calls `before()` ahead of the bike, `step(dt, clock)` after it and `frame(dt, seen)` once a picture. `tricks.js` wraps `bike.update`, `bike.camera`, `bike.place`, `feel.frame` and `traffic.hit`, and hands the ride back whenever both wheels are down.

| File | What |
|---|---|
| `tricks.js` | The bike on one wheel, in the air, on an edge, on its side. One method for each: ground, air, wheelie, stoppie, grind, castell, down |
| `poses.js` | The body in each trick, from outside (`poser`, called by `hero.js`) and through her own eyes (`Own`) |
| `course.js`, `course-kinds.js`, `spots.js` | Kerbs, benches, and what was set down by hand: 34 ramps, ledges and steps, 14 gaps, 11 runs (five in Sants, Gràcia, Sant Andreu, Carmel and at the Fòrum). Walls and paving are known only where cells stand, so each is settled when the rider comes near. `streets.height` knows them. The bike goes by the measures in `course-kinds.js`; what one sees is [art](ART.md) made to fit them |
| `score.js`, `fare.js` | Sums without pictures. `node tools/play/check.mjs` tests them |
| `deeds.js`, `heat.js` | Points of the city, and the Guardia Urbana |
| `runs.js`, `dares.js`, `lesson.js`, `gaps.js` | Goals. All of them count through `Play.count(what, n, max)` |
| `../moment.js` | Time of day, weather and graphics at the top right. It shows `saved.clock`, `saved.rain` and `saved.quality`, including changes from the Ride menu |
| `cards.js` | Keeps everything on the screen apart: a new card that may meet others belongs in its list |
| `day.js` | The light: it follows the city's one clock (`src/transit/clock.js`) and the true sun of the day. How one light goes over into the next: `docs/LIGHT.md`. `DAY.speed`: only for the hire and its meter 1 second is 30 |
| `bus.js` | Events between this and the street (react, honk, thieves). Not ours: see the list at its top |
| `snatch.js`, `snatchrun.js`, `phones.js` | Phone snatching from the bike, the run Pispa!, and the phones, ranks and headlines: see Phone snatching below |

## Up a kerb
Tap Space (A on a pad) early enough for the front tyre to clear the stone, or slow to walking pace and take it square on. A late hop can still catch the front wheel. Rolling up costs speed and knocks the bars towards the line of the kerb. `Tricks.kerb` rolls `dice()` once on the way up at 1.8 m/s or more. The faster and more sideways the approach, the more likely a fall. A wheelie or a step down gives a smaller knock without that risk. A dropped kerb at a crossing is a smooth way up.

## Walking, the edge, and where to
| File | What |
|---|---|
| `walk.js` | Walking as its own way to be in the city, beside bike and pigeon (the switch at the bottom right, `Z`, the first screen). It wraps `foot.js`, which says how she moves: mouse, seats, ways round posts, passers-by, steps by what is underfoot, four small lessons. `go('walk' / 'bike' / 'pigeon')`, `free`: no hire runs |
| `trip.js` | Metro, FGC and bus on the maps, and the guide along a journey. The journey itself is worked out by `src/transit/journey.js` (rounds over the real timetable, a few milliseconds at a time) |
| `edge.js`, `expand.js` | The card at the edge of what is built, and the prompt for the next square: `docs/EXPAND.md` |
| `spawn.js`, `spawn-places.js` | Where to start: twelve places with pictures from the game, a search, any point of the map |

Her bike is sunk below the street during a walk, not hidden: its lamp is one of the scene's lights, and one light less makes every material new (35 s).

`node tools/play/robot.mjs tools/play/<script>`: `walk.mjs` the three ways and seats, `stroll.mjs` long walks along real ways (stuck? smooth?), `edge.mjs` card, prompt, chooser, `edges.mjs` the edge by bike, pigeon and from a station, `trip.mjs` a journey, `spawn-shots.mjs` draws the pictures again. `node tools/play/first-screen.mjs walk`; `node tools/transit/journey.mjs` checks journeys against the timetable.

## The screen
The seven round buttons keep one place at the bottom right, on the bike, on foot, as the pigeon and in the car (docs/DRIVE.md), with the speed above them (`src/pigeon/ui.js`). Up to 640 px wide they are a row along the bottom and the small map stands above it; up to 560 px high the speed stands beside them. From 700 px the times of day are words, below that signs. Fingers get at least 40 px. Phones (touch, short side under 600 px) see `tools/hold.mjs` instead of the game; `?ride` lets them in.

## Rules of the points
Value of a chain = sum of its tricks x how many. Banked .42 s after both wheels are down and nothing else has begun; lost in a fall. The same trick again gives three quarters, never under a fifth. 5,000 points fill the special bar.

## Tariff
Bicing, electric bike, flat rate since 16 January 2026 (bicing.barcelona/tarifes, seen 25 December 2026). Read as: 0.40 for the first half hour as a whole, 1.04 for each further half hour that has begun up to two hours, 5.75 for each hour that has begun after that. So 29 min 0.40, 31 min 1.44, 95 min 3.52, 130 min 9.27.

## Tests
`node tools/play/check.mjs` does the sums without a browser. `node tools/play/robot.mjs <script>` plays the real game with key events and saves pictures and films under `work/tricks/`:
`lesson.mjs` the six steps with keys alone, `tricks.mjs` every trick, `body.mjs` through her own eyes, falls into walls, walking back, `ramps.mjs` all that was set down, `run.mjs` two minutes at the MACBA, `reach.mjs` can everything in a run be ridden to, `hire.mjs` bill, police, the day, `pad.mjs` a gamepad, a dare, milliseconds.

## Phone snatching
On the bike, at more than 2.4 m/s, ride past somebody with a phone in their hand (`R` is `phone` or `call`) and press E. A mark over the next one says what the phone is worth, and turns yellow when it is in reach (2.5 m). An early press waits for the phone to come in reach. Teenagers, old people, mums, dads and the guard are never robbed (`SPARED` in `phones.js`).

- Somebody who looks at the bike at that moment (`p.heed` to `p.stop` of people.js: a bell, a near miss, riding on the pavement, a snatch close by) holds on to it. The mark says *Looking!*; trying costs 0.7 of a star.
- Every snatch sets the heat to three stars, so the Guardia Urbana scooter of `heat.js` comes. The phone goes into the bag. When there are no stars and no scooter any more (shaken off, or forgotten in time), the bag is sold. Caught (`fined`), the phones go back. `saved.play.snatch` keeps what was sold, phones, times caught, the best run.
- The victim shouts a line of `phone` (or `spotted`) in lines.js. These lines have no recording yet: they are shown, not heard, until `tools/voices.mjs` speaks them.
- **Pispa!** (menu, Tricks): 3:30 on the bike, where she is. Snatches within 17 s of each other are a streak: 2, 5, 8 and 12 give ×2 to ×5. Over 8 m/s a phone is worth a quarter more. Two people with a phone out are kept in clear view ahead: a walker takes one out, or somebody new stands at the kerb 40 to 72 m on; one in four of them looks up every few seconds, one in sixteen is an influencer live. Caught ends the run. When time is up with the police behind her, she has 30 s to lose them, or the bag is dropped. Getting off the bike ends it. The card gives a rank and tomorrow's front page.

