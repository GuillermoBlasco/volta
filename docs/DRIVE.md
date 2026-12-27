# Driving

Races have a page of their own: [RACES](RACES.md). So have damage, theft and the police: [CHASE](CHASE.md).

A fourth way to be in the city, beside bike, walk and pigeon: an electric car. `N`, the car button at the bottom right, or `E` beside a charging point. The car comes to the nearest street; whoever gets out leaves it standing there and can get in again.

While one drives, `bike.pos` is where the car is, as it is where she is on foot. So maps, cells, light and traffic follow it without knowing of cars. The bike and the person are sunk 80 m below the street, not hidden: the lamp of the bike is one of the scene's lights, and it is lent to the car as its headlamps.

| File in `src/drive/` | What |
|---|---|
| `index.js` | `Drive`: in and out, keys, one step of the world, what the rest of the game is told. Wraps `bike.update`, `bike.camera`, `bike.place`, `foot.key`, `traffic.update` |
| `body.js` | Four wheels with their own speed, grip and springs. Motor, brakes, handbrake and blows. No three.js. `OWN` holds the measures: 201 km/h maximum, 0 to 100 km/h in 4.4 s. `GROUND`: what each surface holds |
| `under.js`, `rough.js` | Height and surface under each wheel, including kerbs, dropped kerbs and setts |
| `touch.js` | Where the outline of a car touches a wall, a post, another vehicle. No three.js |
| `obstacles.js` | What is solid. A vehicle hit at more than 6 km/h, or a parked one at more than 3 km/h, leaves its place and slides (`traffic.loose`) until it stands; it is towed away when nobody looks. Scooters and cargo bikes are moved aside, never hit |
| `damage.js`, `dents.js`, `steal.js`, `boost.js`, `chase/` | See [CHASE](CHASE.md) |
| `dash.js`, `engine.js` | The dial at the bottom right; gears and engine of a stolen petrol car |
| `leap.js` | Nobody is run over: walkers in the way leap aside in time. If a wall stops them the car brakes |
| `look.js` | The drawn car: kerbs, slopes, body roll, wheels, headlamps |
| `view.js`, `room.js`, `spring.js`, `jolts.js` | `V` cycles through chase, seat, bonnet and wheel views. The game remembers the choice. With little room next to the wheel, the bonnet view takes over. |
| `shots.js` | Skippable shots on the grid and after the finish. A key or tap returns control to the player. Reduced motion skips the shots. |
| `extras.js`, `trail.js`, `smoke.js`, `tracks.js`, `bits.js` | Load and slip at each wheel drive smoke, spray, dust and tracks. A scrape throws sparks and paint flakes. |
| `car.js`, `paint.js`, `finishes.js`, `reflect.js` | The packed body and wheels, paint and glass, lamps and reflected streets |
| `cabin.js`, `screen.js` | Live mirrors, steering wheel, centre display with speed, limit, power, map and next turn |
| `others.js` | The cars of the other players |
| `hud.js` | The speed limit beside the speed, buttons for fingers |
| `motor.js`, `gauge.js`, `synth.js`, `speaker.js`, `worklet.js` | `gauge.js` reads the wheels, springs and pedals. `speaker.js` runs the same `synth.js` on the audio thread or, on plain HTTP without AudioWorklet, in a worker. `motor.js` connects it to the mixer and holds `CHARACTER`: `calm`, `sport` or `race` |

**The player's car** is the 2024 Tesla Model 3 Long Range AWD. Match the shape and markings of the real car. The detailed body, wheels and cabin come from `tools/cars/own/`. The simpler `car_own` stands in while they load and for other players. Rebuild that version with `node tools/cars/bake.mjs car_own`.

**Calibration.** [European Long Range AWD specifications](https://www.auto-data.net/en/tesla-model-3-highland-facelift-2023-long-range-79-kwh-440hp-dual-motor-awd-49903): 1,828 kg, 2.875 m wheelbase, 1.584 m track, 235/40 R19 tyres and a drag coefficient of 0.219. Projecting the complete model, including mirrors, onto a vertical plane gives 2.34 m². This is a mesh estimate, not a wind-tunnel measurement. The force opposing travel is `½ × 1.225 kg/m³ × Cd × area × speed²`. `push` (m/s²) and `power` (W/kg at the wheels) fit the elapsed time from rest on a dry level road. The front/rear split, grip and lift-off regeneration are game tuning, not Tesla controller data.

**Build the detailed car** with Blender 5.3 from the repository root. The packer writes three files under `public/data/m/`. No external model or image is needed.

```sh
mkdir -p work/car
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/body.py -- work/car/body.glb
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/body.py -- work/car/mid.glb --mid
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/cabin.py -- work/car/cabin.glb
node tools/cars/own/pack.mjs work/car/body.glb work/car/mid.glb work/car/cabin.glb
```

**A corner that only just catches** (45 cm, or 80 cm at a thin post) slips past and scrapes; everything else stops the car.

**The city keeps up.** `Drive.road()` measures how far the finished city reaches ahead; below about 194 m the car may not go at full speed. Check this with the streaming tool (`tools/drive/speed.mjs`).

**Traffic.** `traffic.riders[0]` is the car's outline while one drives, `traffic.bike` otherwise. Vehicles then start only where the driver cannot see them (`Traffic.shows`).

**The way.** `ways.js` knows the mode `car`: one-way streets count, ring roads are liked, streets for walkers are left out.

**Other players** see the car (`others.js`): where it is and points, its front wheels, brake lamps and a flash of the headlamps, the name above it and a point on both maps. `car_own` is fetched when the first of them drives near; until it is there, the electric car of the traffic stands in (`traffic.guests`). One drives through other players and their cars, because the net tells too late where they are to bump into them; they fade while that happens. The traffic brakes for them (`traffic.riders`).

## Driving film

Keep the original cut with its synced motor and tyre track. Mix in street noise, a horn, the countdown and rain with `node tools/drive/dub.mjs work/motor.mp4 work/film.mp4 4.333333 21.433333 26.783333`. The three times in seconds are the green light, the first wet shot and the switch to the rainy cabin in the Model 3 cut. The tool uses FFmpeg and ffprobe. It copies the picture unchanged and writes a stereo AAC track. Always start from the original, not an earlier mix.

## Checks

    node --test tools/drive/body.test.mjs                   # how it drives and what it touches, without the game
    node tools/drive/camera.mjs <url> <new folder> [slide,hit|all]   # drive with the camera at 8 pictures a second
    node tools/drive/smoke.mjs <url> <folder>                       # effects with controlled wheel slip
    node tools/drive/listen.mjs work/car-sound              # how it sounds: drives as WAV files with a page to compare the three characters
    node tools/drive/tour.mjs <url> [minutes] [wild|calm]   # drives by itself from goal to goal; ends with 1 if anybody was under the car or anything was driven through
    node tools/drive/others.mjs <folder> [9]                # two browsers in one street, one drives; then robots in cars all round
    node tools/drive/speed.mjs <url> diagonal 201 time      # does the city keep up at a given speed
