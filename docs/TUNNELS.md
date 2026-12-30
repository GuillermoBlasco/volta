# Tunnels

The two one-way bores under Plaça de Lesseps can be driven through in the player's car: down from Travessera de Dalt and out on Ronda del General Mitre, and back. All other tunnels are still left out (docs/MAP.md).

| File | What it does |
| --- | --- |
| `src/tunnel/lesseps.js` | The lines of the bores, from OpenStreetMap, and how long the approaches stay level |
| `src/tunnel/find.js` | Finds the streets that end and begin at the mouths. They are `streets.shut`: no traffic, nobody put down there |
| `src/tunnel/bore.js` | The shape in numbers: `at(s, off)`, `find(x, z)`, `floor(s)`. No three.js |
| `src/tunnel/cut.js` | Cuts the ramps out of ground, kerbs and paint; `isOpen(x, z)` |
| `src/tunnel/build.js` | Draws ramps, walls, roof and lamps. The light inside is worked out once |
| `src/tunnel/index.js` | Which bore the car is in, and what follows for road height, walls, camera and rain |

**Two roads over each other.** The simulation is flat and knows one road for each x, z. So a car is either in the street or in a bore (`tunnels.on`), and it changes only at a mouth. In a bore `Under.height` returns the bore's road, which lies below the flat town, and only the bore's walls count. Over the roof a car stays in the street.

**Shape.** The road is a string pulled tight between both streets and held down wherever a roof must fit. The steepest ramp has 15 %, because the approach streets on the map are short. Clear height is 4.1 m; the earth and slab above are at least .57 m thick. Depth, slope and width are estimates: OpenStreetMap gives only the line, the lanes and the height limit.

**Getting out** inside puts driver and car up in the nearest street. **R** puts the car back in the middle of its bore.

**Not there yet:** traffic, police, self-drive and route guidance do not use the tunnel. Bicycles and walkers are stopped at the ramps.

**Another tunnel** needs an entry in `BORES` whose ends meet one-way streets on the map. `RAMPS` in `cut.js` has room for two bores.
