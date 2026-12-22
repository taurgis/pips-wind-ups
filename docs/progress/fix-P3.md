# Fix P3: ready before the tap

Status: done

Findings 2 and 5 of `docs/audit/performance.md`: commits `1b9102d` (finding 2) and `28ae806` (finding 5, can be reverted alone), contracts in `7e82a8a`. The level looks the same as before.

## What changed

- **The first level is prepared behind the start screen.** `app/warm-up.js` runs the steps of the new `board.prepare` for the level that Play opens, one after each frame, 40 ms apart: the room, the level, then each mesh's program and a first picture of it alone in one pixel, and the card's picture (`render/scene/prepare.js`). A tap on Play stops it, and the level load does what is left.
- **The start screen no longer waits for the board.** Engine and board are made as the first two steps, or by the tap on Play if that comes first. `applyToBoard` hands the new board the choices applied before it.

Outside the files of the package: `render/scene/portrait.js` (a `warm` for the card's picture) and the new `render/scene/prepare.js`. `app/game.js` is untouched.

## Times

Production build, headless Chromium with a software renderer on 4 cores, 375x667, quality Balanced, level 1. Two series of five runs, range and typical value.

| | Without P3 (`3a39b06`) | With finding 2 | With 2 and 5 |
| --- | --- | --- | --- |
| Tap on Play to the first picture, processor 4x slower | 928-1182 ms (about 975) | 106-135 ms (about 112) | 108-146 ms (about 118) |
| The same, not slowed | 601-774 ms | 57-72 ms | 53-89 ms |
| Start screen ready, 4x slower | 801-967 ms (about 880) | 806-1010 ms (about 860) | 630-777 ms (about 720) |
| The same, not slowed | 394-544 ms | 350-434 ms | 304-565 ms (about 330) |
| Programs built after the tap | 13 | 0 | 0 |

"Tap" is the tap with preparation finished (4 seconds after the start screen).

## Done when

| Line | How it was checked |
| --- | --- |
| No step blocks longer than 50 ms at normal speed | Each step timed in six runs of the final build: at most 37 ms (building the room, and the last picture). One cold run of an earlier build took 58 ms for the room, which is one call into `render/rooms/`. **See below: the start screen still hitches in the software renderer** |
| A tap on Play during preparation works | `tests/render/scene/prepare.test.js` opens another level after every single step. In the browser with calm motion, taps 0, 90, 250, 500, 900 and 3500 ms after the start screen gave the same picture, pixel for pixel, as the old build: 375x667 and 1024x768, all three qualities |
| Time from tap to first picture, before and after | Table above. The audit measured 0.82-0.95 s before |
| A device without WebGL 2 gets the same message | The probe in `public/unsupported.js` is unchanged: same screen. A browser that passes it and still gives the game's canvas no context gets the same "the game cannot start" notice as before, now over a start screen that was there for a moment |
| Finding 5 is a commit of its own | `28ae806`, with its test and its two doc sentences |

`npm run verify` and `npm run e2e` are green (the browser test run here in four parts, on these two commits before their last rebase).

## The start screen while it prepares

Each step returns quickly, but the renderer then builds the program off the page's script, and the next frame waits for it. In the software renderer, the start screen had 6 or 7 frames of 67-150 ms in the three seconds after it appeared, where it had none before. It is the same work that used to freeze the screen for most of a second after the tap, now in small pieces. **Whether an iPad Air 2 shows this has not been measured.** It builds programs on a graphics chip, so the numbers will differ. If it stutters there, the knob is `GAP_MS` in `app/warm-up.js` (spreads them out, does not shorten them).

## For GA (`docs/audit/graphics.md`)

The choice of quality is unchanged. To know:

- `board.load` now also runs behind the start screen, and again on the tap. A climb "at a level load" must cope with two loads of the same level in a row.
- Programs and shapes are prepared for the quality of that moment. A quality that changes afterwards (shadows, ink, detail of the models) is built again on Play. A change of pixel ratio alone costs nothing new.
- The preparation draws with `renderer.render`, not `engine.render`, so the frame watch gets nothing from it.
- There is no engine at boot any more: `main.js` makes it after the start screen (`openEngine`).

## For Pocket Forts

- Forts shows a live island in its menu, so some programs exist before Play. Preparing the other meshes of a first match one per frame, each drawn into one pixel, could shorten the wait for the first match. Not measured; measure first.
- Its menu needs the board, so finding 5 does not apply.

## Not checked

- Any real device, Safari and iOS 15 above all, and how Safari behaves without `KHR_parallel_shader_compile` (the browser here was also run with it hidden, with the same result).
- Quality High on a slowed processor: only the pictures were compared, not the times.
- Sparks, tile lights and the "!" are still built at first use, as before.
- Going back to the start screen does not prepare again: the next level usually shares the room, and its programs are there.
