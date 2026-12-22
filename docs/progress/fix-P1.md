# Fix P1: faster level changes

Status: done

Findings 3, 4 and 8 of `docs/audit/performance.md`, commit `f54f8a2`. Nothing looks different.

## What changed

- **The room stays.** `render/scene/scenery.js` keeps the room the board built last. It builds again when the room object or anything given to `build` changes (columns, rows, quality), and disposes the old one.
- **The card's picture** has its own small stage for the life of the board, so each kind of toy is built once. It is drawn together with the last toy, at the start of the 0.9 s wait, no longer in the middle of the confetti. A picture that fails now still leaves a card.
- **Plates** free their instance buffer.

## Times

Production build, headless Chromium with a software renderer, 375x667, quality Balanced, processor slowed down four times. All 40 levels in order, three rounds. Median, in ms. The machine's speed differed between runs, so two runs of the old code are given.

| Step to the next level | Before | After |
| --- | --- | --- |
| Same room and size (28 of 39 steps): `board.load` | 143-222 | 4-5 |
| Same: the tap blocks (`game.start`) | 149-233 | 11-13 |
| Same: until the second frame | 244-376 | 104-119 |
| Other room or size: `board.load` | 142-216 | 157-173 |
| Card picture, same kind again (12 in a row, one run) | about 55 | about 19 |
| Card picture, first of a visit | 227-260 | 271, one run |
| Card picture, later levels | 59-68 | 76, one run |

- A step to another room or size costs what it did: it still builds the room.
- The first picture is no faster: it waits for shaders, which P3 warms.
- Later pictures were not faster across real levels in these runs, most likely because drawing and copying take most of the time here and many levels bring a new kind. What changed for the child is when it happens.

Level 17 loaded six times in a row: WebGL buffers went 159, 160, 161, 162, 163, 164 before and stay at 125 after.

## Done when

| Line | How it was checked |
| --- | --- |
| The same room, size and quality does not call `room.build` again; a change of any of them does and disposes the old one | `tests/render/scene/reuse.test.js`, also for another room object and for an extra argument such as a light |
| A test sees `dispose` on the plates | same file, shape and instance buffer |
| A second picture of the same kind builds no geometry | same file, with a renderer that only records shapes; and quality and `dispose()` of the board |
| Level change and card look the same | 60 screenshots before and after with calm motion: 375x667 and 1024x768, three qualities, two cards and ten level changes each. 59 of 60 equal pixel for pixel to one of two runs of the old code; the other differs by a few pixels on the second card, as two runs of the old code did |

`npm run verify` and `npm run e2e` are green.

## For Pocket Forts

Nothing to copy. Forts builds a new island for every level, draws no picture of its own for a card, and already disposes its instanced meshes (`disposeEnvironment`).

## To know for later threads

- L5: see `docs/level-plan.md`. A room that returns a new object on every `roomFor` call would be built on every load again.
- P3 can warm the picture's shaders by calling `board.portrait` once behind the start screen.

## Not checked

- Any real device, and Safari.
- Level changes with motion on were not compared picture by picture.
