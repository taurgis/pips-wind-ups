# Fix P2: rest when nothing moves

Status: done

Finding 1 of `docs/audit/performance.md` and the shadow map of G7 in `docs/audit/graphics.md`, commit `170ed0b` (contracts in `98219ce`).

## What changed

- **The board** is drawn on every frame while something moves or has just changed (one second), 30 times a second otherwise, and not at all in calm motion. The rule is in `src/shared/pace.js`, asked by `app/loop.js`.
- **The start screen's Pip** gets the same 30; a jump and a dancing toy on the shelf are drawn on every frame.
- **Shadows** are redrawn with every full-rate picture, and otherwise ten times a second.
- **The quality watch** only counts full-rate pictures. It is not reset in between, as the audit proposed: it needs six seconds of them, which one reset after every tap would never give it. They add up over several taps.
- **Later movement** that is not a tween, a spark, a tile light or a timed pose of Pip calls `board.stir(seconds)` (`docs/architecture.md`, "Only what moves is drawn").

Two choices that differ from the plan:

- The rule is in `shared/`, not in `app/pace.js`: the start screen needs it too, and `ui/` may not import `app/`.
- Pip cheers on a solved level until the next one. He is drawn at full rate for the first four seconds only, because the card covers him on a phone.

## Draws per second

Production build, headless Chromium, 375x667, quality Balanced. The draw calls were counted and not painted, because the software renderer reaches only about 13 frames a second on level 40; so this is what the game asks of a 60 Hz screen, not a frame rate.

| At 60 Hz | Before (`ebd7818`) | After |
| --- | --- | --- |
| Start screen | 60 | 30 |
| Level 1 at rest | 60 (1,019 calls/s) | 30 (412 calls/s) |
| Level 40 at rest | 60 (2,516 calls/s, 3.9M triangles/s) | 30 (1,044 calls/s, 1.5M triangles/s) |
| Level 1 or 40 at rest, calm motion | 60 | 0 |
| Start screen, calm motion | 0 | 0 |
| Level 40 while a toy drives | 60 | 59 to 60 |

On level 40 at rest that is 59% fewer draw calls and 61% fewer triangles.

## Done when

| Line | How it was checked |
| --- | --- |
| 30 at rest on 60, 50 and 120 Hz, no halving on 30 Hz | `tests/shared/pace.test.js`, also on 90 Hz and with uneven frame times |
| None in calm motion after one second | `tests/render/scene/lively.test.js`, `tests/app/loop.test.js`, and the table above |
| Full rate during a play and right after a tap | `lively.test.js`, `tests/input/tap.test.js`, and the table |
| The quality watch never steps down because of the cap | `tests/render/engine/quality.test.js` |
| The picture is right after undo, rotation, a quality change, keyboard marking and a restored context, calm | In the browser on levels 5, 17 and 40 (one of them on High): the picture at rest was compared with one drawn anew, pixel for pixel. 38 of 39 were equal; in the other, Pip's hint had come in between |

The same actions were also run on the old and the new build. Right after loading a level the pictures are equal. After a drive they differ in the angle of a key that turns a step per drawn frame (inferred: the first frame of a drive is now shorter), and in one picture in Pip's pose, whose hint comes on a clock.

`npm run verify` and `npm run e2e` are green (the browser test run here in the four parts that CI uses).

## For Pocket Forts

- Forts redraws its shadow map on every frame (`renderer.shadowMap.autoUpdate` is never turned off). Redrawing it less often would save the same kind of work, but its animals always move, so the shadows would have to be looked at. Not measured.
- A resting rate has little use while a game runs there. It could suit screens where the island stands still. Not measured.
- Its frame cap (`src/render/Engine.js`, `minFrameIntervalMs`) counts from the last drawn frame. At 30 on a 50 Hz screen that gives 25. No preset asks for 30 today. `createTicker` in `src/shared/pace.js` keeps 30.

## For later threads

- DS6 (arriving toys), L4 (boxes, hops) and V-C (hop at rest, dust): tweens and sparks are seen by themselves. A small hop at rest is one too, if it uses the timeline; anything else calls `stir` for as long as it lasts.
- GA: the watch now sees only full-rate pictures, in bursts. Keep that in mind for climbing a quality.

## Not checked

- Any real device: battery, warmth, Safari, Low Power Mode, a 120 Hz screen.
- Whether the shadow of a breathing toy or of Pip visibly stutters at ten times a second: it was not watched in motion on a real screen. The rate is `SHADOW_FPS` in `render/engine/Engine.js`.
