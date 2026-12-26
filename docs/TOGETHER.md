# Several people in one Barcelona

Every browser keeps its own city: houses, traffic, people on the pavement, light and weather. Only the riders travel over the net: where they are, how they move, and a few things that happen once. Drawing the others is not built yet; everything up to there is.

| file | what |
|---|---|
| `src/together/people.js` | the twelve people, jackets and helmets to choose from; the page, the game and the server read the same lists. The bike is Bicing red for everybody: there is no choice of it anywhere, and none travels over the net |
| `src/together/names.js` | what a name may be: 16 letters, no insults, however they are dressed up; made-up ones |
| `src/together/me.js` | who sits here, kept in the browser as `volta-me`; `me` on the window tells of a change; `?as=m12` plays as somebody |
| `src/together/wardrobe.js` | puts the choice on the rider |
| `src/together/wire.js` | a rider in 18 bytes |
| `src/together/rooms.js` | the lines to the rooms, which patches to be in, trying again |
| `src/together/track.js` | the way of one other rider, smooth again |
| `src/together/index.js` | tells ten times a second where one is; `LDN.together.see()` gives everybody else |
| `src/cover/chooser.js`, `person.js`, `who.js` | choosing on the cover and in the menu; the person in the picture |
| `deploy/room.js`, `worker.js`, `stamp.mjs` | the server: a Durable Object for each room |

## The net

- **Patches.** The city is cut into squares of 768 m, each with a room of at most 30. A full room opens a second one, up to twelve. Within 150 m of an edge one is in the next room as well, and lets go of it at 200 m: whoever stands within 150 m of you shares a room with you, and nobody appears or vanishes at an edge.
- **Packets.** One rider is 18 bytes, ten times a second while something changes, every two seconds while all stands still. The room gathers and sends one packet to all, ten times a second and only if there is news. Thirty riders are 5.6 KB a second for each.
- **Behind.** Others are shown about .15 s behind the news, up to .7 s on a bad net. Without news they ride on in the direction they had for 1.6 s, then fade; who stands still fades after 7 s.
- **Heights** are those of the flat town, as everywhere in the game: the receiver's own ground lifts them.
- **Alone.** The game asks for a room only if the page says there are some (`<meta name="rooms">`, put in by `deploy/stamp.mjs`). If nobody answers it asks again ever more seldom, 11 times in ten minutes. Nothing is ever shown about it.

## The server trusts nobody

Pages of other hosts are refused. A line may send 15 messages a second, 30 at once; more is left out, much more ends it. Bytes that `put()` could not have written end it too. At most 16 lines from one address in a room, 150 new ones a minute. Names go through the same filter again. Others learn a number made from the page's secret key, never the key. Nothing is written down or logged; what a sleeping room must remember hangs on the lines and goes with them.

## Names

`rude()` looks at what was typed, before signs are taken away. A word on the lists also counts with figures or signs for letters, starred or missing vowels, repeated letters, letters of other alphabets that look alike, or spelled out in pieces. The lists are written 13 letters on. A new word belongs into `WHOLE` if it may stand inside harmless ones (then it counts only by itself), else into `WITHIN`; a real name it catches goes into `SPARED`. After a change try it on all names of Spain, [marcboquet/spanish-names](https://github.com/marcboquet/spanish-names): of 99,162 it catches 17, each of which is the word itself.

## Checks

```
node --test tools/together/*.test.mjs                          # names, smoothing, the room server, the game's side against it
node tools/together/robots.mjs 300 --patches 10                # riders without a page; --host for a server that runs already
node tools/together/local.mjs dist-public 8787 [address]       # a built copy with rooms, on this computer
```
They start Cloudflare's own server on this computer (`npx wrangler dev --local`). Nothing goes out.

## The people

Each is a head of the library (`docs/HEADS.md`) on the bones of the hero (`docs/HERO.md`), in one of two cuts of her clothes. To add one: a line at the end of `PEOPLE`, never somebody with `likeness`; look at them from behind too; then the three pictures:

```
node tools/together/faces.mjs                                  # public/cover/people.webp, the round ones
node tools/together/cover.mjs draw bike,walk rosie,<id>        # them in the two pictures of the cover, about 10 s each
node tools/together/cover.mjs pack                             # public/cover/who/*.webp and src/cover/who.js; wants the raw pictures of all
```
The first `draw` of a computer needs Rosie's with every colour, and `CUT=m node tools/hero-bake.mjs` for the broader clothes at film quality.

**In the cover's picture.** Everybody is taken once all in white, once with a black jacket, a white and a black helmet. What is missing when white becomes black says how much of each dot is jacket or helmet, soft edges and all; the page multiplies the white with the colour (`dressCover`). Rosie as she comes is the picture itself and loads nothing.
