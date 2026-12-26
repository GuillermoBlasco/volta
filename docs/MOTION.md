# How people move on foot

Walking, jogging, running, standing and jumping are recorded people, carried over to the hero's bones. The recordings are baked to 31 KB of numbers in the code; nothing is loaded for them.

| file | what |
|---|---|
| `src/play/recorded.js` | the numbers, written by `tools/motion/bake.py`; never edited by hand |
| `src/play/gait.js` | from a few numbers to a pose for `solve()` (`src/hero/acts.js`): `gait()`, or in two steps `draft()` and `finish()` |
| `src/play/feet.js` | keeps each foot where it was put down: kerbs, stairs, hills, bends, trains, turning on the spot |
| `src/play/foot.js` | speed, keys, height, floors; what she is doing now (`now()`), and the join from one thing into the next |
| `src/play/moves.js` | everything else she does: getting on and off, tackle, sitting |

## Whose steps

| | women | men | from |
|---|---|---|---|
| walk, 1.7 m/s | a woman .8, a man .2 | a woman .35, two men .65 | ACCAD Female1 B03, Male2 B3, Male1 B3 |
| jog, 3.4 | seven strides of one man | the same | CMU 09_01 to 09_11 |
| run, 6.1 | a woman | a woman and a man, half each | ACCAD Female1 C03, Male1 C03 (4.6 to 5 m/s, made longer) |
| standing | | | 100STYLE Neutral_ID |
| jump from standing | | | CMU 13_42 (.5 m high) |
| jump out of the run | | | CMU 49_05 |

"Women" and "men" are the two cuts of the clothes (`src/together/people.js`); the bones are the same. Men set their feet wider apart and hold their arms further from the broader jacket.

Licences: ACCAD Open Motion Project, The Ohio State University, CC BY 3.0. 100STYLE by Ian Mason, Sebastian Starke, Taku Komura, CC BY 4.0. The CMU Graphics Lab database: "free for use in research and commercial projects worldwide". All three are named in the game's credits. Not used, because their terms forbid it: Mixamo, LAFAN1.

CMU 141 and 143 look like fast runs but play at twice the true speed.

## How a stride is kept

A loop holds the body over a whole stride, beginning when the left foot comes down, and the foot apart from it: once for the time it stands, once for the time it swings, each over its own time from 0 to 1. While a foot stands its place is calculated, not recorded: exactly as fast backwards as she goes forwards. So loops can be mixed and stretched to any speed, and a standing foot still does not slide.

- `strideOf(v)` gives metres of a stride, `dutyOf(v)` the part of it for which a foot stands.
- A foot far behind her raises its heel as far as the stretched leg needs (`rolled`). Without that her hips sink 5 cm at every push.
- Skeletons fitted to markers have legs a little too long, so their knees never stretch; `straight()` and `rise` in the bake take that out.

## The jump

The key lowers her for `GATHER` = .08 s, then she leaves the ground with `SPRING` = 3.1 m/s, .49 m high, .63 s long, as before. Below 1.2 m/s it is the jump from standing, above 2.8 the leap out of the run, between them a mixture. For a leap her stride hurries on to the push of whichever foot leaves the ground next; in the air it goes on to the moment the other foot comes down, so the run continues in step. The give on landing grows with the speed she comes down with.

## For the riders of others

`gait()` is a plain function: `cycle` (strides gone), `v`, `t`, and in the air `air`, `vy`, `off`. `cut` belongs to the person. What travels over the net today (`src/together/index.js`) carries `cycle` as `crank`, `v`, and whether she is in the air; `vy` follows from the height. On even ground nothing more is needed. A `Feet` for each rider near by also gives them kerbs, stairs and steps when they turn.

## Make and check

```
python tools/motion/fetch_style100.py <src>/style100 "/Neutral_ID.bvh$"      # the other two: see below
uv run --with numpy python tools/motion/bake.py [folder of the recordings]    # writes src/play/recorded.js
node tools/motion/check.mjs                                                   # hips and knees in numbers, no browser
node tools/motion/film.mjs NAME scene.js 4 side                               # on an empty stage, true speed
node tools/motion/street.mjs dist OUT run leap:front show:back:.25            # in the real game, with the slide of each foot
```
The recordings (not in the repository) lie in `accad/Female1_bvh`, `accad/Male1_bvh`, `accad/Male2_bvh` (zips on ACCAD's page), `cmu/09_01.bvh` and so on (CMU in BVH, for instance github.com/una-dinosauria/cmu-mocap) and `style100/`.

`street.mjs` steps the game by hand, so its films run at true speed on a busy computer. A standing foot slides 0.00 cm on even ground at a steady speed.
