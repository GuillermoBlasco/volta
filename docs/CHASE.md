# Damage, theft and the police

How cars break, how one gets hold of somebody else's, and what the Guàrdia Urbana does about it. Driving itself is in [DRIVE](DRIVE.md), races are in [RACES](RACES.md).

![A police car alongside at heat 3, a roadblock with a strip of spikes, a race at 176 km/h, a crashed car, two police cars under the sign of a bakery, and an escape](chase-look.webp)

## Damage

Every body that can be hit has a `damage` (`src/drive/damage.js`): eight **dents**, one for each place round the car, and one number for its **wear**, 0 to 1. `Obstacles.settle` hurts both sides of every blow.

A fresh car driven by the player takes three hard hits without losing performance. Light scrapes do not count. Contacts within the same crash count once, at the strongest impact. Dents affect the bodywork, not the wheels.

| Wear | What happens |
|---|---|
| Above 0 | Acceleration, top speed and grip fall. Uneven damage can pull the steering to one side |
| .45 | Steam and smoke from under the bonnet |
| .8 | Black smoke and sparks |
| 1 | The car catches fire, stops and forces the driver out. Nobody can drive the wreck |

After a wreck, take another car with `E` or use **Tesla Summon** (`N` or the car button). A different Tesla approaches in a clear lane from about 25 metres away. Walk up and press `E` to get in.

`frail` says how much of a blow goes to the motor: 1 in the street, .4 in a chase, .15 in a race. A police car has two: .22 for its own accidents and `tender` for when the player strikes it.

**How it looks** (`dents.js`). The shader pushes the bodywork in, folds it, scrapes the paint off and crazes the glass. All of it follows from the eight dents, so a car looks the same near by, far off and on the screens of others. The player's own car takes them as uniforms, copies take them as attributes of each instance. `Battered` draws the dented vehicles of the traffic; undented ones stay in their ordinary fleet.

**Parked cars** each have a box of their own (`Parking.stood`). One that is hit at more than .9 m/s becomes a vehicle without a driver (`Obstacles.unpark`). It does not come back as long as the game runs.

## Theft

`src/drive/steal.js`. On foot, `E` beside a car.

- **With a driver**, at less than 12 km/h: the driver is pulled out and calls the police.
- **Parked**: an elbow through the window, then 2.8 s of wires. Its alarm sounds, but nobody calls anybody.

`CARS` says which vehicles can be driven, and how each drives. While one sits in a stolen car, `drive.car` is its vehicle, and `drive.body` and `drive.looks` are those of the car one drives. The player's own car stays where it is (`drive.mine`, `drive.out`).

## The chase

`src/drive/chase/`. It begins when a driver has been pulled out of a car, a police car has been rammed, or somebody drives past a patrol car faster than 120 km/h (`clock()`), in a [race](RACES.md) or outside one.

| State | |
|---|---|
| `called` | The owner is on the phone, 5 to 8 s |
| `hunt` | They see the car, or did a moment ago. Out of sight, the evade bar fills. Slow with a police car near, the busted bar fills |
| `search` | They have lost it and comb the streets. If the cooldown runs out, it is over |
| `escaped`, `busted` | The result |

Heat rises with time and with each police car wrecked. `LEVELS` sets the number of cars, sight range, search time and roadblock interval. A police car that falls behind drives harder (`HASTE`), and two of three new ones come up from behind, so that there is a group on the player's heels. At heat 1 cars follow. At 2 they brake in front, at 3 they attack from the side, and at 4 they work in pairs. A rolling wall flashes its brakes before slowing. At 5 the police can cut you off. A helicopter has 25 seconds of fuel. Overhead cover breaks its view.

**Air support.** The game prepares the [Mossos d’Esquadra H135 T3 Helionix](https://mossos.gencat.cat/ca/detalls/Article/unitat-central-helicopters) at heat 4 and sends it at heat 5. The main rotor and the enclosed tail rotor turn separately. The searchlight follows the car only while the crew can see it. Run `node tools/drive/h135/build.mjs` to rebuild `public/data/m/h135.glb` from the airframe and paint in `tools/drive/h135/`.

**Calling backup.** Break the marked caller’s sight for three seconds to delay the next group by ten seconds. During cooldown, offscreen units give a directional pulse instead of an exact map position.

**Gaps.** Aim for the striped light barriers between cars: see [Roadblocks](#roadblocks). Upright teeth mark the ends of the spike strip. Dispatch calls the hazardous side and warns of side attacks. Officers speak Catalan and Spanish with English captions. The radio programme dips during speech. Captions still work if the sound is off or a clip is unavailable. Near a trap, each lit notch stands for one police car that it would catch now. At one-third busted, arcs show the space around your car.

| File | What |
|---|---|
| `index.js` | The states, the heat, who sees whom, bounty and fines |
| `unit.js` | One police car. Far off it follows the streets with the `Pilot` of the races, on a way of the mode `siren`, which ignores one-way signs. With the car in view it rams it, pushes its tail round, drives in front of it or boxes it in. Its motor follows the car it hunts: .9 times as strong at heat 1, 1.4 times at heat 5 |
| `block.js` | Roadblocks from heat 2, spike strips from heat 3. They are only put up out of sight, or more than 235 m away. On a wide road the gap can be up to 3.5 m from the middle |
| `traps.js` | The traps of the city: built when the player comes near, sprung once, swept up later |
| `trap-kinds.js`, `trap-shapes.js` | What each kind is made of, how its pieces start to fall, and their shapes |
| `fall.js`, `blast.js` | How a piece comes down and comes to rest; fire and smoke |
| `doom.js` | Which police cars a trap catches, where and when |
| `scene.js` | The camera at the roadside while a trap comes down, the slow motion, and the car that keeps to the road by itself |
| `kerb.js` | A free place at the kerb, for traps and entrances |
| `refuge.js`, `kiosk.js` | Car parks, workshops and car washes that one drives into |
| `search.js` | How the police comb the streets, and what they see meanwhile |
| `places.js`, `sites.js` | Where traps and hideouts are: those chosen by hand, and those that `tools/traps.mjs` found |
| `radio.js`, `police-lines.js`, `police-clips.js` | Police calls, translations and playback. `node tools/voices.mjs --police` records missing clips with ElevenLabs. The game loads the recordings from `data/voices/` and needs no API key. |
| `backup.js`, `tactics.js`, `wall.js` | Backup calls, heat tactics and rolling walls |
| `awareness.js`, `compass.js`, `helicopter.js` | Trap count, nearby obstacles, search pulses and air support |
| `board.js` | What is on the screen |

## Roadblocks

![Slow motion with green light in the gap, the boost at 198 km/h, a police car hit in slow motion, and one that flies over the car](chase-block-look.webp)

Police cars across the road, with one gap 2.8 m wide; the light barriers in it cost no speed. There are two ways through, and they can be combined:

| | What it does there | What it gives |
|---|---|---|
| **Slow motion** (`C`) | Time sinks deeper the nearer the gap is, and runs on by itself behind it | A clean pass: half as much bounty again, and 35 % of both boost and slow motion back |
| **Boost** (`Shift`) | The car strikes police cars as if it were 2.4 times as heavy and throws them aside | Bounty for each. From 195 km/h it keeps about 150 |

- **In slow motion the road says where you go.** The paths of the front wheels reach up to the police cars: green ends in the gap, orange at the light end of a police car, red at the rest of it or on the spikes (`verdict()` in `block.js`). Light rises from the road in the gap, and orange at each boot: the motor is in front, so the car turns away most easily there.
- **The wheel** (`aim()` in `boost.js`): a tap moves the car to the side, and it straightens by itself; within 1.2 m of the middle it takes the gap. Hold it longer, or brake, to turn off as usual.
- **Without the boost** a police car is a wall: 142 km/h become 60 to 90.
- The boost is used up in the time of the game, so slow motion first does not waste it.

## Traps

![A petrol station, a sign gantry, a crane and a removal van come down on the police](chase-traps-look.webp)

Drive through the feet of a trap with the police behind you, and it comes down on them. 222 stand in the city, 20 of them in the open trenches of the ring roads. In every neighbourhood at least half of the main roads lie within 300 m of one; in the hills of Collserola and Vallvidrera it is 30 %. The red triangle of the next one ahead stays on the rim of the small map.

| Kind | What happens |
|---|---|
| Petrol station | Blows up, and the road burns for eleven seconds. The 44 stand where the real ones do |
| Billboard, sign gantry, scaffold | Fall across the road |
| Crane | Drops its load of concrete, and its boom swings down |
| Removal van | A wardrobe, a sofa, a fridge and a grand piano |
| Sewer pipes, ensaïmada | Roll over the road |

- **Who is caught** (`caught()` in `doom.js`): every police car that is too near to stop, up to 118 m behind, also round a bend if no house is in between, and those that come towards it from ahead. Each gets a place and a second within which it can still get there. Pieces of the trap are thrown so that they meet it then (`lead()` in `fall.js`). One that comes later runs into what lies on the road.
- **What one sees** (`scene.js`): the camera stands at the roadside past the trap and looks back. Time runs at .22 round the first two blows. The player's car steers itself for these two to four seconds, along the streets and round the corner if need be. Nobody sees it then, so it passes through everything, and the road before it is cleared of traffic: one gets it back on the road, at speed and undamaged. With reduced motion there is no such scene.
- **The road is closed** behind it until the pieces are swept up, after 75 s and out of sight. A trap stands again after four minutes.

**A new kind** needs an entry in `KINDS`, its shapes in `shapes()`, and for each shape a line in `REST` (how it comes to lie) and in `SOLID` (if cars cannot drive through it).

## Hideouts

193 places; half of all streets lie within 400 m of one. The nearest stays on the rim of the small map.

| Kind | How | They give up | And |
|---|---|---|---|
| Car park | Drive in when nobody sees you | 4 times as fast | |
| Workshop | The same | 3 times | The car comes out mended |
| Car wash | The same | 3 times | The car comes out in another colour, until the game is loaded again. They look for the old one |
| Side street | Stand in it | 3 times | Mends the car once nobody is after it |
| Tunnel | Any of them | twice | The helicopter loses you |

An entrance lets one in after half a second out of their sight (`BLIND`) and below 68 km/h. The shutter comes down, and one sees from across the street who passes by. The throttle takes one out again. Car parks, workshops and car washes stand at the kerb nearest to the real ones. **Changing cars** out of sight helps like a car wash.

While a car is in there it must stay in the scene: with one lamp fewer every shader would be made anew, and the picture would stand still for many seconds.

## The search

`search.js`. Once they have lost the car, the police comb the crossings outward from where they saw it last, first the way it went. They drive slowly and see only what lies in front of them, 60° to either side, or within 15 m. The small map shows a wider piece of the town, each police car, and what it sees in red. Standing still halves the distance from which they see the car.

After an arrest the stolen car is gone, a fine comes off the race winnings, and one stands before the nearest police station.

## Where they stand

    node tools/traps.mjs <osm.json>     # writes src/drive/chase/sites.js and says how near the next one is

`osm.json` is the answer of the [Overpass API](https://overpass-api.de) to this question (© OpenStreetMap contributors, ODbL; asked in January 2027):

    [out:json][timeout:120];
    area["name"="Barcelona"]["admin_level"="8"]["boundary"="administrative"]->.a;
    (
      nwr(area.a)["amenity"="fuel"];
      nwr(area.a)["amenity"="car_wash"];
      node(area.a)["amenity"="parking_entrance"];
      nwr(area.a)["shop"="car_repair"];
    );
    out center tags;

The program puts a petrol station at the kerb nearest to each real one. Then it adds the site that helps most, one by one, until half of the main roads of the city are near enough. That fills the centre first, so after that each neighbourhood gets more until its own share is reached (`EACH`, `HILLS`). No trap stands where the road on leads out of the city within 150 m (`ON`): the car drives on by itself while it comes down, and at the edge the game stops. Hideouts are found in the same way. None of these stands on a street that leads into a tunnel. Last come sign gantries in the trenches of the ring roads, away from the forks: `bore` and `s` say in which tunnel, and how many metres along it. In the game each moves along its street to where no tree or post is in the way, and the parked cars there make room.

## Checks

    node tools/drive/chase.mjs <url> [times] [heat] [seconds]     # chases driven by themselves, on the development server

The stand-in makes for the next trap while the police see it, and for the nearest hideout once they have lost it. It does not thread its way through a queue as a player does, so only 40 % of the traffic is on the road (`TRAFFIC=.4`). It says for every chase which traps went off and whom they caught, how near the police stayed, where the stand-in hid, and how it ended.

## Boost, slow motion and the light

`src/drive/boost.js`. `Shift` boosts for 4 s and fills up again at speed. `C` slows time to a third, for 5 s, and gives more grip; the sound of the car and the town goes dull meanwhile. During a race or chase, focus also quickens steering and shows the tyre paths for the next half second. Straighten the wheels and get back on the power to recover grip after a slide. Above 110 km/h, nearby kerbs and posts streak at the edges of the view instead of motion blur; while the boost burns there is both. `Boost.pace` is how fast the world goes; `src/main.js` multiplies each step by it. The colours of a race or a chase are `MOOD` in `src/light/finish.js`: all four numbers must be 0 the rest of the time.

## Other players

A car's 18 bytes also say which vehicle it is, its paint, its dents and whether it is a wreck (`src/drive/convoy.js`), in bytes that a car did not use before. Older pages do not mind.

The police cars after a player are told five times a second in a message of their own (`putConvoy` in `src/together/wire.js`). A page sends it only if the room said `convoy` in its greeting, and a room passes it on only to pages that said so too. **`deploy/room.js` must be deployed before others see any police.** One drives through other players' cars and their police, as before.
