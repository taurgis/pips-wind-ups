# Fix GC: cleaner models and colour

Status: done

Findings G4, G5, G8, G9, G11 and the fill light of G12 in `docs/audit/graphics.md`, and the yellow of finding 7 in `docs/audit/code-structure.md`.

| What | Commit |
| --- | --- |
| G5: floor planks are flat tops, no stray lines | `a6598f1` |
| G9: cream mat in the playroom, teal edge kept | `e3f8d78` |
| G4: closed ink lines, above the rugs; Pip stands on them | `8f0d9cd` |
| G8: rounder Pip, rounder rooms on High | `81a9440`, `2c104e0` |
| G11: more colour and cooler shadows; G12: no fill light on Battery saver | `f352b85`, `fc9c4aa` |
| `GOLD` instead of `#ffc53d` in `render/` | `e17c322`, `f56b4cd` |

`tests/render/rooms/geometry.json` was written anew on purpose, three times: flat planks (rooms 1, 4, 5), the cream mat (room 1) and rounder rooms (High only).

## Choices that differ from the audit

- **Ink direction is stretched at a corner** (at most 1.75 times), not just averaged. A plain average makes the line 40% thinner on the flat faces of a box.
- **The line of the room stays above the rug height** (-0.251), that of toys and Pip above their own floor. Only what stands on that floor is moved, so the rim under a nightcap keeps its line.
- **Finer detail is smaller than proposed.** Rooms on High get more corners on round things only; their flat boxes did not change. Pip is a step rounder than a toy on Balanced and finer on High. The proposed detail would have left almost nothing for new toys. The start screen and the shelf use the finest Pip, because nothing else competes there.
- **Battery saver** has a sky of 1.75 instead of 1.55, so the picture stays as bright.
- **Toys did not get rounder** (V6 was not chosen).

## Done when

| Line | How it was checked |
| --- | --- |
| One level per room, the start screen and the shelf show closed lines and no stray lines | Screenshots before and after in headless Chromium, 375x667 on Balanced and 1024x768 on High, looked at |
| A test proves every inked geometry has `inkNormal` | `tests/render/engine/ink.test.js`: every toy kind as a deep sleeper on its cushion, Pip and the five rooms, three qualities |
| The budgets hold | `budget.test.js` and `rooms.test.js`, table below |
| Build time per room, before and after | Table below |
| `npm run verify` and `npm run e2e` | Green. The browser test ran here in the four parts of CI, last before `2c104e0` (Pip's corners); CI runs it again on the pushed commit |

Time to build a 5x7 room and Pip, in ms (Node, median of 15, this machine):

| | High before | High after | Balanced before | Balanced after |
| --- | --- | --- | --- | --- |
| Playroom | 13 | 15 | 13 | 12 |
| Bathroom | 21 | 26 | 20 | 22 |
| Kitchen | 24 | 30 | 23 | 25 |
| Garden | 26 | 35 | 26 | 28 |
| Attic | 19 | 23 | 19 | 20 |
| Pip | 8 | 12 | 6 | 9 |

Fullest case, GB's additions included:

| | Draw calls | Triangles | Budget |
| --- | --- | --- | --- |
| High, garden | 34 | 158,774 | 80 / 200,000 |
| Balanced, garden | 33 | 89,832 | 60 / 100,000 |
| Balanced, playroom with 16 deep sleepers | 40 | 80,968 | |
| Battery saver | 16-17 | 20,426 | 40 / 40,000 |

Time per frame (software renderer, level 40, 1024x768, Balanced, the baseline against a copy with only the GC commits, 7 rounds in turn): median 115.7 ms before, 119.6 ms after (+3%). Single rounds differ by up to 15 ms, and an earlier series with a heavier Pip gave +7%. A software renderer is not a graphics chip.

## What later packages must know

- **V-A:** all canvases (board, card, shelf, start screen) take their curve from `render/engine/tone.js`. Replace the GLSL there and keep the cool tint of the shadows.
- **V-B:** the floor of the playroom, garden and attic is now flat tops at `FLOOR`, which suits a floor shader. The lights have two values for the sky (`render/engine/lights.js`, with and without fill).
- **New rooms (L5):** build with `createRoom`; floor strips with `strips` or `plank` (a test refuses long side walls); everything that stands goes through `merge()` for its ink line. The free room on Balanced is small: about 6,000 triangles above the fullest garden, each counted again for its shadow.
- **New toys (L3) and any new shape with ink:** out of `merge()`, not turned afterwards, within 32 units of its origin.
- **Old devices:** the shelf canvas now passes `isOld` to `pixelRatioFor`, as GA asked.

## For Pocket Forts

Read in the code, not tried there.

- Its ink hull tears at hard edges the same way; an averaged, stretched direction in its geometry merge would close it.
- It grades colour with extra passes on High only. The function in `tone.js` would give Balanced and Battery saver a grade without a pass.

## Not checked

- Any real device: frame rate, heat, the colours on a real screen, iOS 15, Safari.
- Whether the stray lines showed on a real graphics chip before; they are gone either way.
- The longest preparation step behind the start screen on High; it grew by up to 9 ms in Node.

## Changes wanted in other files

- None.
