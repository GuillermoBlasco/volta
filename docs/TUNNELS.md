# Tunnels

Twelve tunnels can be driven through, by the player's car and by the cars and vans of the traffic. Most have a one-way bore for each direction:

- **Plaça de Lesseps**, between Travessera de Dalt and Ronda del General Mitre.
- **Travessera de Dalt**, about 390 m under the rise, with its eastern mouths on Ronda del Guinardó. A slip road leaves the eastbound bore under the ground and comes up beside Carrer de Sardenya.
- **Plaça d'Espanya**, one bore of three lanes under the square, for Gran Via towards the centre only, like the real one.
- **Túnel de la Rovira**, about 1.3 km under Turó de la Rovira, between Ronda del Guinardó and el Carmel. Bus V21 goes through it.
- **Túnel de Mitre**, about 560 m under Ronda del General Mitre, between Plaça de Prat de la Riba and Carrer de les Tres Torres. A slip road leaves the bore towards Lesseps halfway and comes up at Carrer de Can Ràbia.
- **Avinguda de l'Estatut de Catalunya**, two short underpasses below Ronda de Dalt and Passeig de la Vall d'Hebron.
- **Túnel de Glòries**, both directions with three lanes each, 960 m below Plaça de les Glòries. It passes under metro line L1.
- **Carretera de Miramar**, about 100 m under the gardens of Miramar on Montjuïc, one bore for both directions.
- **Túnel de Dante**, about 200 m between Plaça de la Clota and Rambla del Carmel. One lane leaves the southbound bore for Carrer de Beatriu, and one from Carrer de les Lletres joins the northbound one. Buses 102, V21, V23 and N4 go through it.
- **Túnel de Badal**, about 2.2 km of Ronda del Mig under Gran Via de Carles III, Rambla del Brasil and Rambla de Badal, the longest here. Four slip roads hang on each bore: two that leave it and two that join. Bus V3 uses it between Carles III and Rambla de Badal. It passes over metro line L5 and under L1.
- **Túnel de Maria Cristina**, about 160 m of the same ring road under Plaça de la Reina Maria Cristina and Avinguda Diagonal, just north of that one, both directions with three lanes each. A ramp of some 390 m leaves the way into the Túnel de Badal at Carrer de Sabino Arana, passes under the southbound road and joins the northbound bore. Metro line L3 runs 5.6 m below. No bus line uses it. In the south its ramps rise slowly and reach the street only where the side roads to and from Gran Via de Carles III split off, as in reality; from there to the Túnel de Badal the road is level with the street.
- **Ronda Litoral at Moll de la Fusta**, about 1.8 km towards the Besòs only, from Drassanes to Parc de la Barceloneta: a cover of 423 m, 590 m in an open cutting along the quay, and a cover of 469 m under Pla de Palau. No slip roads and no bus line. The other direction is still level with the street.

All other tunnels are still left out (docs/MAP.md).

![Lesseps: the ways in from Ronda del General Mitre and from Travessera de Dalt, and the first of them at night](tunnel-look.webp)

![Travessera de Dalt: the ways in from Ronda del Guinardó and from Travessera de Dalt, and the first of them at night](tunnel-travessera-look.webp)

![The slip road to Carrer de Sardenya: the street and the main bore, each before and after; the lane that leaves, and the ramp at night](tunnel-slip-look.webp)

![Plaça d'Espanya: the way in and the way out, each before and after; the inside, and the way in from above](tunnel-espanya-look.webp)

![Túnel de la Rovira: the southern and the northern end, each before and after; the inside, and the southern way in at night](tunnel-rovira-look.webp)

![Túnel de Mitre: the western and the eastern end, each before and after; the fork, and the ramp to Carrer de Can Ràbia](tunnel-mitre-look.webp)

![Avinguda de l'Estatut de Catalunya: the southern and the northern end, each before and after](tunnel-estatut-look.webp)

![Túnel de Glòries: the western and the eastern end, each before and after](tunnel-glories-look.webp)

![Carretera de Miramar: the southern and the northern end, each before and after](tunnel-miramar-look.webp)

![Túnel de Dante: the northern and the southern end, the way in from Carrer de les Lletres and the lane to Carrer de Beatriu, each before and after](tunnel-dante-look.webp)

![Túnel de Badal: the northern and the southern end, the slip roads at Carrer de Conxita Supervia and the one to Gran Via de Carles III, each before and after](tunnel-badal-look.webp)

![Túnel de Maria Cristina: the southern and the northern end, the southern end from above, and the fork at Carrer de Sabino Arana, each before and after](tunnel-cristina-look.webp)

![Ronda Litoral: the way in at Drassanes, the open stretch along Moll de la Fusta and the way out at Parc de la Barceloneta, each before and after](tunnel-litoral-look.webp)

| File | What it does |
| --- | --- |
| `src/tunnel/bores.js` | The lines of the bores, from OpenStreetMap, and how long the approaches stay level |
| `src/tunnel/find.js` | Finds the streets that end and begin at the mouths. They are `streets.shut`: nobody is put down there. Adds one street a bore beyond `S.n`, which only `src/traffic.js` knows (`S.through`, `S.bores`) |
| `src/tunnel/bore.js` | The shape in numbers: `at(s, off)`, `find(x, z)`, `floor(s)`. No three.js |
| `src/tunnel/cut.js` | Cuts the ramps out of ground, kerbs and paint; `isOpen(x, z)` |
| `src/tunnel/median.js` | The sunken strip between two ramps that share one cutting, and how far trees and lamps go down with it (`sunk` in `cut.js`) |
| `src/tunnel/build.js` | Draws ramps, walls, roof and lamps. The light inside is worked out once |
| `src/tunnel/level.js` | `apart(a, b)`: do two things on one spot of the map lie at different heights? Only what shares a bore can meet: a bore and its slip roads, or two slip roads of one bore (`related()` in `bore.js`) |
| `src/tunnel/index.js` | Which bore the car is in, and what follows for road height, walls, camera and rain |

**Two roads over each other.** The simulation is flat and knows one road for each x, z. So a car is either in the street or in a bore (`tunnels.on`), and it changes only at a mouth. In a bore `Under.height` returns the bore's road, which lies below the flat town, and only the bore's walls count. Over the roof a car stays in the street.

**Who meets whom.** Everything in a bore or on its ramp has `bore`, and `below` as soon as the street above is out of reach. Whatever compares places on the map asks `apart()` first: vehicles, the player, cars knocked loose. Drivers use `ridersFor(v)` to see only riders on their own level. Pedestrians ignore vehicles below the street.

**Traffic.** Cars and vans turn in like into any street; lorries and bicycles do not. Few would, so up to four a bore, or one for every 170 m of a long one, also start under the roof (`place()`): near the player, but while she is in that bore at least 300 m from her.

**Both ways.** An entry with `both` is one bore for the two directions. It hangs between two-way streets, and its `way` has to run the way both of them are drawn on the map. Its extra street is two-way too, so the traffic turns in from either end and keeps to the right of the painted band (`BAND` in `bore.js`).

**Buses** stay in the street, except the lines in `buses` of an entry in `BORES`. The timetable gives such a line no street under the hill, so `Way.under()` in `src/transit/bus/way.js` leads it through the bore. The stops behind it come nearer by as much as the way gets shorter. A line that takes another street right behind the tunnel than the one the bore ends in is led on to that one. A line that comes in by one slip road and leaves by another of the same bore, as V3 does at the Túnel de Badal, has an entry in `LINKS`: it gets a street of its own along both (`link()` in `find.js`), for which nothing is built and which no other traffic takes. Each link uses up one of the `SPARE` streets too. She can ride along: her eye then goes by the land over the bus (`car.land`).

**Slip roads.** An entry in `BORES` with `from: '<id>'` is a road that leaves that bore under its roof, one with `into: '<id>'` a road that joins it. `way` is only its own part, from where OpenStreetMap has it clearly beside the main one. The bore it hangs on has to stand before it in the list, and can be a slip road itself. An entry with both, as the ramp at Carrer de Sabino Arana, has no ramp of its own: it goes from one bore to another. `forks` holds one end or both of them.

- Its line runs on through the main bore to that one's mouth. So it is a whole bore for the traffic, with one street from mouth to mouth, and a driver picks it at the mouth: for a way out only from the lane beside it.
- Over the last 60 m before the fork (`taper`, if a tunnel is too short for that; two numbers for two forks) it moves over, and the road grows a lane there. `rim` is where its outer wall parts from the main bore, `nose` where the inner one does and the two walls meet. Between them the main bore has a gap in its wall (`gaps`, `runs()`), and only what lies outside the main bore is drawn of the slip road (`span()`).
- Up to `nose` both roads lie at one height, and 10 m on the slip road has its own (`joined()`).
- A bore knows the walls of all it is `related()` to (`kin`, `inside`), so a car can change from one to the other anywhere before the nose (`Tunnels.#where()`). The ramp at Carrer de Sabino Arana and the southbound Túnel de Badal both hang on the same slip road but not on one another, so a car in the ramp does not brake for one in the street it passes under.

A fork in the open, on a ramp, is not possible yet. So the short link that leaves the western ramp of the Túnel de Mitre is left out, and the stub of a street that led to it is shut (`find.js`).

**Open in between.** `sky` of an entry in `BORES` lists the stretches without a roof, each from one point to another. There the road stays down and the ground is cut open as on a ramp, with a roof edge at both ends (`covers`, `roofs` and `cuts` in `bore.js`; `cover(s)` says how much is overhead). `look` clads it, `bank` is how far its right side leans back in steps, and `ease` over how many metres the steps begin and end. What the map has of the same road between the two roofs is shut (`along()` in `find.js`). Rain, daylight and the camera follow the sky, not the bore.

**Below the sea.** The far view draws the sea by a coarse outline that runs on under the quays. Where a bore lies below it, `drain()` in `cut.js` cuts it out, under the roofs too.

**Light.** Lamps and daylight are baked. The player's headlamp is added in the shader (`beam()` in `build.js`) with the sums three.js uses for a SpotLight, so that it goes on through the mouth.

**Straight into a hill.** At Miramar the road hardly goes down: the land rises 11 m over it. So the roof begins only where the hill is high enough, about 20 m further in than in reality at each end. Nothing of the woods grows within 8 m of a cutting, because their undergrowth is drawn from 2.5 m below the ground and would hang through a thin roof.

**Under houses.** The walls of a house go down at least a metre into the ground, and further on a slope. Over a bore that would hang into the road, as at the northern end of the Túnel de Dante, so a house for which `hollow()` in `cut.js` says so ends just below the ground (`LIFT` in `src/buildings.js`).

**Under a pond.** A pond is drawn level with its lowest bank, so on a slope its upper end lies deep. Over the northern end of the Túnel de Badal that would hang through the roof. Where `pierced()` in `cut.js` says so, the water follows the ground instead, and its bank ends just below it (`level()` in `src/ground.js`).

**Under a hill.** Heights in the game count from the land, and over Turó de la Rovira that rises 140 m while the road stays nearly level. So a car's wheels, springs and camera are moved by as much as the land over them changes (`CarBody.carry()`, `Under.land()`), and `Crowd.pose()` in `src/kit.js` leaves out the slope of the land for whatever has `bore`: its `pitch` and `roll` are true ones. A bore longer than 600 m is drawn in parts, and those in the middle only while the player is in it or in a slip road of it; from outside a dark end stands for them.

**Look.** Without `looks` a ramp is plain concrete. At Travessera de Dalt it follows the real one: both directions in one cutting with palms on the strip between them, brown panels with a rust-red edge in the west, green panels with a pale parapet in the east, rust-coloured walls inside. At Lesseps a grey steel deck crosses the cutting aslant on a pillar, over nearly black panels that end in steps. Its slip road comes up between walls of smooth grey concrete. At Plaça d'Espanya the walls are padded in black under panes of green glass, with stone blocks beside the openings, kerbs along the road, and pale walls under amber lamps inside. At the southern end of the Túnel de la Rovira there are two round openings with brown rims in a cream wall, with green slats on one side and grass between the ramps; at the northern end two square ones between walls of rough stone. The Túnel de Mitre has bare concrete walls in the west, bricks over pale concrete in the east, and a low wall with a rail between the two directions; its slip road comes up under slats on posts. At Avinguda de l'Estatut de Catalunya the real street runs between grass banks under a bridge on pillars; in the game the land there is flat, so it goes down between plain walls. At Glòries the walls are concrete with a band of perforated metal sheets, after the western end; the eastern end was behind roadworks in Street View and has the same walls. `under` names what a bore passes below: there its roof stays below the track of L1. A street that begins on a ramp beside the main one, such as the exit lane at the eastern end, shares the ramp. Carretera de Miramar has a low flat arch in concrete (`spring`: how high the arch begins), walls under a creeper, and a hatched band between the directions. The Túnel de Dante has bricks beside pale concrete in the north, plain walls with planted ground between the ramps in the south, and rough stone along its two branches. The Túnel de Badal has rusty steel sheets and palms between the directions in the north, plain concrete in the south, and concrete under a rusty steel parapet along most of its slip roads. `LOOKS` and `LINING` in `build.js` say how each is clad. At Plaça de la Reina Maria Cristina both directions lie in one wide cutting of smooth concrete with a heavy edge, pavement and palms between them in the south, green in the north, and amber lamps inside; the real side walls stand further back, under an overhanging slab. The Ronda Litoral has grey concrete at Drassanes, and along Moll de la Fusta stone with arches under a rust-red edge on the town side and steps of stone on the quay side; after Pla de Palau it comes up between bricks.

**Roadworks** of the register that lie over a ramp are left out (`src/worksites/index.js`).

**Width.** `half`, `kerb` and `lanes` of an entry in `BORES` make a bore wider than the usual 6.6 m. Cars, the player's too, keep to the road between the kerbs (`drive`). OpenStreetMap gives 7 m for Plaça d'Espanya, but there are three marked lanes; 8.4 m between the kerbs is as much as fits between the streets beside the ramps.

**Side by side.** OpenStreetMap draws the two bores of the Túnel de Mitre closer together than they are wide, so in `BORES` each line is moved aside by up to 2 m under the ground. `aside` moves a ramp sideways, away from a street whose cars would otherwise touch its parapet.

**Shape.** The road is a string pulled tight between both streets and held down wherever a roof must fit. The steepest ramps have 22 and 20 %, on the two slip roads of the Túnel de Badal at Carrer de Conxita Supervia, 19 %, on the way in from Carrer de les Lletres, and 18 %, at Avinguda de l'Estatut de Catalunya, where a junction leaves 22 m for it; the others at the Túnel de Dante have 17 %, all the rest 15 % at most. `level` says over how many metres a ramp begins level (4 without it), as one number or as one for each end. Clear height is 4.1 m; the earth and slab above are at least .49 m thick. Depth, slope and width are estimates: OpenStreetMap gives only the line, the lanes and the height limit. The Ronda Litoral is the exception: the 5 m terrain of the ICGC has its road 5.2 to 5.3 m below the ground at both mouths, and it lies 4.75 m down here.

**Getting out** inside puts driver and car up in the nearest street. **R** puts the car back in the middle of its bore.

**Not there yet:** police, self-drive and route guidance do not use the tunnel. Bicycles are stopped at the ramps, and walkers turn round there.

**Another tunnel** needs an entry in `BORES` whose ends meet one-way streets on the map, or two-way ones with `both`. `SPARE` in `src/streets.js` has room for 40 bores and links; 36 are taken.
