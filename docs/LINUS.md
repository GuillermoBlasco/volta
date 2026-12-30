# Studio OAK

The workshop of [Linus Ekenstam](https://x.com/LinusEkenstam) in Poblenou, from the 3D model he made of it. **The rooms are his; the address is not.** He chose the place on the Passatge d’Iglèsias himself, because it is not where the workshop really is. Do not move it closer and do not write the real address anywhere.

![The patio, the hall by day, the office and the hall at night](studio-oak-look.webp)

## A visit

Open the map with M, search for `Linus`, `Studio OAK` or `workshop`, and choose **Go inside**. Or walk in from the passage: the left half of the gate stands open. There is no cut. Bikes and cars stay outside.

- patio: 22 m of paving under festoon lights, then lawn, plants and a table
- hall: through the white door. Kitchen and island, long table, ring crane, scaffold, two sheds on wheels, the old sign of the garage
- office: up the stairs, with desk, sofa and 3D printer under a skylight
- E sits down: at the table, the island, in the armchairs, on the patio, on the sofa, at the desk

## Files

| File | What |
| --- | --- |
| `src/linus/site.js` | place and measures, without three.js |
| `src/linus/plot.js` | the outside, which comes and goes with its cell, instead of three low buildings of the land register |
| `src/linus/index.js` | text, gate and map pin. How one walks in is `src/villa/house.js`, as in any open house |
| `src/linus/rooms.js` | the rooms; loaded at 130 m, dropped at 190 m |
| `src/linus/floors.js` | where one walks, what stands in the way, where one sits |
| `src/linus/finish.js`, `unpack.js` | the two materials and the light; reading the files |
| `tools/linus/bake.py` | makes `public/data/linus/workshop.bin` (1.3 MB) and `outside.bin` (60 KB) from the model |

## Make it again

The model (`Studio-OAK-v16.glb`, 21 MB) is not in the repository. With Blender 5 and a graphics card it takes two minutes:

```sh
blender -b --python-exit-code 1 -P tools/linus/bake.py -- Studio-OAK-v16.glb public/data/linus 1536
```

The last number is the rays for each corner; 64 is enough for a look. The words at the top of the script say what each material of the model becomes, what gets fewer triangles and what is left out.

## How it works

- `site.js` counts `u` metres to the right along the passage and `w` metres into the plot. The model counts `x` into the plot from the front of the hall and `z` to the right: `u = z + 4`, `w = x + 22.2`. `floors.js` keeps the numbers of the model.
- The light of the city knows streets, not rooms. Blender works out for every corner how much it gets from the sky, from sunlit walls and roof sheets, and from the lamps. `finish.js` mixes the three by the hour. The sun itself is that of the game, with its shadows.
- Corners that meet in one plane share their light. Corners that stick in another piece are pitch dark and take the light of those beside them, or the dark would spread over half a metre of wall.
- The panes of the skylight have an opaque sheet above them, because clouded glass scatters the sun.
- `GONE` in `site.js` names the three buildings of the land register. Their walls still stop bikes and cars; the open gate has a wall of its own for them.
- The model has no textures. Grain, weave and speckle are worked out in the shader.

## Other than in the model

- The patio is 2 m longer, so that the gate stands on the line of the street, and half of the gate is pushed aside.
- The first cupboard upstairs is left out: it stood in the doorway.
- The neighbours’ roofs beside the patio are cut off where the real neighbours begin. What is left of the three low buildings is plain walls and roofs.
