# Fix DS6: levels that arrive, a landing you can feel

Status: done

Findings 9, 12 and 13 of [the design audit](../audit/design.md). Contracts in `5d81e1e`, the rest in `79296a4`.

## What changed

- **A level arrives** (`render/scene/arrive.js`, `board.arrive(newRoom)`). The toys pop onto the mat from the far left corner to the near right, each to a tenth past its size and back, all within 0.45 s. No arrow or ribbon shows for a toy that is not there yet. The hand and Pip's line, and his chirp, come after (`ui.hold`, `app/arrival.js`).
- **A tap during the wave counts** and every toy stands at once. So do Step back, Start over and Home.
- **In another room Pip hops once.** "Another" is compared with the level opened before it in this visit, so the first level after starting the game has no hop.
- **A landing buzzes** (`platform/buzz.js`): 15 ms, and 30 ms for the toy that fills the chest. Sent with the `chest` cue in `app/cues.js`, also with sound off, never with calm motion. **Only where the browser can vibrate, so nothing on an iPhone or iPad.**
- **Rooms on an upright phone:** tiles 96 px high instead of 80, the room's name 32 px instead of 24. Tablets and phones on their side are as before.
- **Calm motion:** no wave, no hop, no buzz.

## Choices that differ from the audit

- **Every level that opens arrives**, also *Again* on the card and Play on a level left half-way (only the toys still on the mat). Start over and Step back do not.
- **With many toys they follow closer** than 0.03 s apart, so that 16 still fit in 0.45 s.
- **A new room is reached by *Next room*** since F5, not by *Next*.
- **No toy on a solved tile** in the rooms. The audit proposed it when every level was to have a toy of its own; a toy now comes only for a real achievement.
- **No movement at the landing.** Crouch, stretch, squash and dust are V-C's.

## Done when

| Line | How it was checked |
| --- | --- |
| Toys pop in within 0.45 s | `tests/render/scene/motion.test.js`, on 3 and on 16 toys |
| A tap in that time counts | The same file: the tap drives and all toys stand at once |
| Undo and Start over do not replay it | The same file, and `tests/app/game-arrival.test.js` |
| A device without `vibrate` gives no error | `tests/platform/buzz.test.js`; also one that refuses |
| `npm run verify`, `npm run e2e` | Green; the browser test ran here in the four parts of CI. On GitHub one part failed at first, see below |

Also looked at: frames of the wave on level 14 (375x667), level 40 (1024x768) and level 9 after level 8 (375x667), and the rooms screen at 375x667, 320x568 (German), 768x1024 and 667x375, in headless Chromium.

## Outside the package's files

`ui/play/index.js` (`hold`, six lines), `app/cues.js`, new `app/arrival.js`, new `app/guard.js` (`report` and `guard` moved out of `game.js`, which was at 397 of 400 lines), new `render/scene/arrive.js` (`BoardScene.js` was near the limit too), tests beside them, and the lines of `docs/design.md`, `docs/architecture.md` and `docs/research/visual-upgrade.md` that became untrue.

## A browser test that depends on the runner's speed

`e2e (4)` went red on GitHub for `71ee7c5` (twice) and for `2421f40` (V-A), and green for `fbfaff2`, which holds this package and V-A. Each time it was the same line of F2b's test "a tap on Pip helps a step at a time" (`tests/e2e/play.e2e.mjs`): after waiting 10.5 s Pip still asked his second question. Pip counts 10 s of game time, and a frame counts for at most 0.1 s (`app/loop.js`), so on a slow runner game time falls behind the clock (inferred). The red runs took 32 s for that test, the green ones 23 s. **Change wanted, by the owner of the file:** tap Pip again until the hand's line shows, instead of once after 10.5 s. **Done** in `76c7403` (F2b), where slowed frames gave the same failure: see [F2b.md](F2b.md).

## For the packages that follow

- **V-C:** nothing was added to the landing in `acts.js`; the squash there is yours. `arrive.js` sets `scale` and `visible` of the standing toys for 0.45 s after a level opens. The hop at rest must not start in that time, or must end it: `timeline.busy` is true while it runs.
- **L4:** frogs, boxes, clocks and holes: a toy arrives by its `scale` in `ToyBatch`, so a new toy does this by itself. A jack-in-the-box or a plate that is not a toy is simply there from the first frame.
- **F4:** `ui.hold(true)` hides the line and the hand until the toys stand. A line said in that time is not lost: it shows afterwards, if the coach still has it. A new thing that Pip shows at the start of a level should go through `coach` or wait for `hold(false)`.
- **F2b** (pushed while this was built): merged by hand in `app/game.js` and `tests/app/game-setup.js`. A tap on Pip during the wave chirps at once; its line shows after the wave. A light that Pip had on a level left half-way is drawn during the wave already.
- **L6:** the rules for tiles on an upright phone are in one `@media` block in `ui/home/home.css`; check it against your pages and their buttons.

## Not checked

- Any real device and Safari: whether the wave stutters on an old iPad while the level's shaders are made (the first level is prepared behind the start screen, later ones are not).
- **The buzz on a real Android phone**, and whether 15 ms is felt at all.
- A child. Whether the wave is noticed, or makes a quick child wait.
- A screen reader: the line now appears about half a second later.

## For Pocket Forts

Read in the code at `9f2c74b`, not tried there.

- It buzzes on a capture or a loss also with calm motion on (`src/main.js`, the `capture` handler). Leaving the buzz out then would match this game.
