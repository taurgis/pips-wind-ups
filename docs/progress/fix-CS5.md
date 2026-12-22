# Fix CS5: toy length and direction in the rules

Status: done

Finding 11 of `docs/audit/code-structure.md`. Code in `1d9ab32` and `19a6387`. Nothing looks or plays differently.

## What changed

- **`src/core/toys.js`** says what the rules know about a kind of toy. Today that is its length; `lengthOf(kind)`. `cellsOf`, the board (track, heap, card picture, keyboard marker), the level finder and `tools/gallery.html` ask it.
- **Every path of an Outcome** is a list of `{ cell, dir }` (`RoadCell` in `contracts.js`): `blocked.path` and `doze.path` as well as `Driver.path`. The board no longer works out which way a toy faces after a plate.
- The level card (`npm run levels show`) marks every rear cell of a long toy with `==`, not only the first.

## Done when

| Line | How it was checked |
| --- | --- |
| `'train'` appears in no condition | searched `src/` and `tools/`; what is left are lists of kinds and level data |
| `headingAfter` is gone | searched |
| `npm run levels check` and the comparison with `docs/reference/rules.mjs` are green | `npm run verify`. `tests/core/rules.test.js` now expects paths with directions, and has a case for a bump around a plate. `tests/core/toys.test.js` holds each shape in `render/toys/` to the length in `core/` |
| The browser test plays all levels | see "Browser test" below |

Also checked, with the code of `7a3e6b7` beside the new code (a throwaway script):

- all 26,290 taps from every reachable position of the 40 levels give the same outcome, apart from the added directions;
- 1,068 of them, among them bumps around a plate and toys that doze off, with and without calm motion, give the same position, turn and state of every toy in every frame (78,762 frames) and the same sound cues;
- the finder returns the same layouts for seven levels and two seeds, and the 40 level cards read the same.

The keyboard marker and the card picture were changed after that comparison. For the kinds that exist they are given the same numbers as before; no screenshots were compared.

## Browser test

Green: `npm run e2e` on a machine of this thread after `1d9ab32` (12 of 12, all 40 levels), and on GitHub for `19a6387` in its four parts, after which it was deployed.

## For L1 (rules for the new toys)

- A new fact (jumps, wakes all, puts to sleep) gets its usual value in `PLAIN` in `core/toys.js`, and a kind that differs gets a line in `FACTS`, as `toy({ … })`. Export one question per fact, like `lengthOf`.
- A frog's `hop: true` goes on `RoadCell`. `road` and `move` in `core/rules.js` each make their own copy of a lane's cells, so both have to pass it on.
- A long toy is straight, from `at` the way it faces. The board treats every toy longer than one cell alike in the chest and on the card; a length above two has not been tried on screen.

Still by name, on purpose: the kinds the finder draws from (`tools/levels/find.mjs`) and the toys on the shelf (`src/app/shelf.js`).

## For Pocket Forts

Nothing to carry over: its forts and animals have no such rule.

## Not checked

- Safari and a real device.
