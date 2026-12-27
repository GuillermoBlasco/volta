# Memory

Barcelona's shapes and pictures live on the graphics card. After the first draw the page lets its own copies go (`src/lean.js`), which halves the memory the game holds.

**If you add something, keep to these rules**

- A shape that is rewritten while the game runs (a flag, clock hands, a repainted bike) must say so: `geometry.attributes.position.setUsage(THREE.DynamicDrawUsage)`. Shapes with any such attribute are left alone. Forget it and you get `Cannot read properties of null` on the next change.
- Do not read `attribute.array` of something in the scene after loading. Bounding boxes and spheres are kept.
- A picture made from numbers goes through `drop(texture)`.
- Walls: `streets.side(i)` gives `[x, z, x, z]`; they are stored in one flat list.
- Large pictures and shadow maps should have a smaller size for `phone` (from `lean.js`). Try it on a computer with `?phone`.
- Large coloured pictures are packed to a quarter on the graphics card a few seconds after the start (`src/squeeze.js`, BC7), a strip a frame: about 630 MB less, nothing more to download. `Press.scan` finds what was drawn once from a canvas or a file, has at least 600 000 dots and sides that divide by four. Everything else is named in `main.js` with `press.add`. Not for pictures that carry several unrelated numbers in one dot (reliefs), nor for one that `copyTextureToTexture` still writes to. A packed picture that is given `needsUpdate` begins again as a plain one.
- `?keep` and `?film` in the address keep every copy.
- If the browser takes the graphics card away, a computer reloads the page. A phone saves progress and offers **Reload Volta** so it cannot get stuck reloading.

## Phones

A phone with a coarse pointer and a short side under 600 CSS pixels gets "Volta needs a computer for now" instead of the game, with no way past it (`needsComputer()` in `src/main.js`). A tablet loads as before, and the touch tests run at tablet size.

Measured on an iPhone 15 Pro, iOS 27.3, Safari, over HTTPS, in December 2026:

- Safari kills the page process at about 2 GB (1.95–1.99 GB in every run) and starts the page again. After two kills it shows "A problem repeatedly occurred". The kill comes halfway through the loading bar, while the docks, trees and traffic are built.
- The graphics process of the phone stays under 240 MB, while WebKit's graphics process on a Mac holds 2.4 GB for the same build. The phone most likely counts graphics memory against the page, so the 2 GB has to hold both the JavaScript and the pictures and shapes on the card.
- WebKit on a Mac (Playwright's WebKit, `?phone`) needs about 1.9 GB in the page and 2.4 GB in the graphics process while riding; its peak swings between 1.8 and 3.2 GB with the timing of garbage collection.
- Loading allocates about 5.7 GB of short-lived objects in Chrome. The largest parts: the far version of every landmark (1.3 GB), docks, trees and street things (1.1 GB), traffic (0.4 GB), the city blocks (0.4 GB), the warm-up of the materials (0.6 GB).
- On iOS 27, a plain `http://` page from the local network runs JavaScript without its fast compiler, in Safari and in Chrome alike (WebKit bug 324968). Measure a phone over HTTPS only, for example `tailscale serve` on the tailnet.
- Safari on an iPhone has no fullscreen for a page (`document.fullscreenEnabled` is undefined); only "Add to Home Screen" fills the screen. In landscape with Safari's bars, the game gets 734 × 263 CSS pixels.

The branch `volta/phone-memory` holds cuts that were measured but not enough on their own: the far version only of the skyline's landmarks, no woods of Collserola or their plants, city surfaces at half size, a shorter reach for wall relief, canvases let go after upload, shapes sent to the card during loading, and the far city after the start. Together they take the allocations from 5.7 to about 4 GB. A phone that plays would need about 60 % less memory on both sides.

## Check the phone build

Run `npm run build` and `SITE=dist node tools/test.mjs touch`. This checks the built page with touch events in Chrome, not a phone's memory limit. Use `npm run preview -- --host` on a trusted network to try its network URL on a real phone. Start without query parameters. Check that the ride starts, rotate the phone and cross several streets. The game should keep loading new streets without reloading the page. Check home-screen installation from an HTTPS site.
