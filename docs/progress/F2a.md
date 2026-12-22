# F2a: look with a finger

Status: done

Commit `24f115b` (contracts first in `4364b7c`).

A finger that rests on a toy shows what a tap would do: its road, the toys that drive would wake, lull or take a cap from, and each woken sleeper's own road with whatever is in the way. Lifting the finger sends the toy; sliding away takes it back. The keyboard's marker shows the same. The signs are listed in `design.md` section 3, "Looking first".

## What changed

- `core/look.js` (new) and `session.look(i)`: facts only, as far as the first drive.
- `input/TapInput.js`: a tap counts when the finger lifts, on the same toy or within 24 px. Every finger counts by itself. `release()` forgets fingers that are down.
- `render/scene/road-lights.js` (new) and `board.look(view)`: two meshes at most, stamped into buffers made once.
- `app/game.js`: shows the look while the board is still; Undo, Start over, Home and a new level clear it and release the fingers.

## Choices the plan did not spell out

- The look has a third part, `marks`: who is woken, who loses a cap (only the corners of the frame), who the music box puts to sleep.
- The signs are in a file of their own, not in `highlights.js`, so that they can be stamped into one mesh.
- What is in the way gets a ring, a woken toy a square frame, so the two differ without colour.
- A sleeper under the finger shows yellow tiles, the same ones it lights after a tap, and a frame around itself.
- Undo and Start over release the fingers too: a toy held during Step back does not drive on lifting.
- A long press opens no menu on the canvas.

## Done when

| Line | How it was checked |
| --- | --- |
| A look equals the first drive of `tap(i)` | `tests/core/look.test.js`: every toy in every position of a solution of levels 1-40 and the 160 drafts |
| Three toys tapped 120 ms apart all drive | `tests/e2e/play.e2e.mjs`, as before, and `tests/input/tap.test.js` |
| A slide of 20 px counts, a slide to another tile does not | `tests/input/tap.test.js`; in the browser with real touch events in `tests/e2e/play.e2e.mjs` |
| At most two draw calls, none without a finger | `tests/render/scene/look.test.js`, which also checks that every look of every level and draft fits the buffers |
| Levels 7, 17, 25 and 33 with a finger down, also in greyscale | Screenshots at 375x667, and 7 and 25 at 1024x768, headless Chromium; greyscale of 7 and 33 |
| `npm run verify`, browser test | green; the browser test was run here in its four parts |

**Speed,** headless Chromium on level 40, processor slowed 6 times: the work between a finger landing and the look being ready took 3 ms (median), at most 13 ms. The first look builds no new shader program (it shares the chevrons'), counted with the quality fixed. The picture comes with the next frame. This says nothing about an old iPad's graphics chip.

## For F2b

- `board.look(view)` draws any `Look`, so each step can be composed. Step 1 ("who can wake him?") is `session.look(sleeper)` as it is: a frame on the sleeper and the tiles around it. Step 2 is a road `{ toy, path, by, stop or exit, sleeper: true }`; `lookRoad` in `core/look.js` makes one and only needs exporting.
- **`showLook` in `app/game.js` would wipe Pip's step.** It calls `board.look(null)` whenever no finger or marker is on a toy, after every tap and refresh. Let it fall back to the step's view instead.
- A resting finger is no tap for `ui/play/coach.js`, so Pip's 25 quiet seconds run on while a child looks. Count a look as a sign of life there.
- A tap on a sleeper still lights its tiles for 1.8 s after the finger lifts.

## Not checked

After the push the owner tried the live game (2026-12-22, device not named) and said it still plays smoothly.

- Any other real device, Safari, iOS: in particular whether a resting finger there is ever taken over by the system, and how quick a tap feels.
- A child (questions added to `docs/playtest.md`).
- A mouse and a pen by hand.
- The signs of the frog, clock, music box and jack-in-the-box by eye: no screen has those toys yet. Their data is tested, and that something is drawn. L4 and L5 should look at them.

## Changes wanted in other files

- `ui/play/coach.js`: see F2b above.

## For Pocket Forts

Nothing to copy. By its code (`src/input/GameInput.js`, `main` 2243859, not run), an order there is already given by dragging with the valid targets shown, and takes effect on lifting.
