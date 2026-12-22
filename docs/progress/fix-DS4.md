# DS4: the card and the shelf of real achievements

Status: done (`0bea37d`; contracts first in `ba81ad6`)

## What the child sees now

- **Ordinary level:** "Hooray!", *Next* and *Again*, a handful of confetti, no toy. The card is low and leaves Pip and the chest in view.
- **Clever moment or tidied room:** a title, the toy hopping in with its sound, one line about what the child did (with read-aloud) and the large confetti. A tidied room also shows the next room's icon on *Next*.
- **Shelf:** tidied rooms above, clever moments below, no empty places and no counter. The toy earned last dances. A tap winds a toy up and shows its line.
- **Toys from before** stay, behind the button "From before".

## Done when

| Line | How it was checked |
| --- | --- |
| A save of before with 0, 12 and 40 solved keeps every toy, also after export and import and with two tabs | `tests/platform/store.test.js`, `tests/app/{merge-saves,shelf}.test.js` |
| An ordinary level shows no toy, the first and the second time | `tests/app/{game,state}.test.js` |
| Levels 8, 16, 24, 32 and 40 give their room's toy, also when the missing level is an earlier one | `tests/app/state.test.js` |
| The shelf with 33 toys and the one of before stay in the budget | `tests/render/shelf/shelf.test.js`, against the smallest budget (40 draw calls, 40,000 triangles) |
| The card fits without scrolling at 320x568 and 667x375 in German and Arabic | Playwright in the cloud browser, not in the repository. Also 375x667, 568x320 and 1024x768, and the full shelf at 320x568 |
| The card does not come later than before | The wait after the last toy is still 900 ms; the picture of the toy is drawn with that last toy |
| The rows Reward, Solved and Shelf of `design.md` | corrected in the same push |

`npm run verify` was green after the last rebase. The browser test ran in the four parts of CI on the DS4 code before it was rebased on the last GC and ST-S3 commits: 25 passed, none failed. CI runs it again on the pushed commit.

## Not checked

- Safari, iOS and a real device.
- A child.
- A screen reader, read-aloud, and the sounds by ear.
- The translations by a native reader.

## Choices the plan did not spell out

- A new save field `newest` holds the achievement earned last, because the save has no order between rooms and moments (`R1.md`).
- There are five room lines (`play.earned.done.1` to `.5`), one for each room in the game now.
- **For L6:** rooms 6 to 10 borrow a toy of another kind or colour and have no line of their own yet; without one the card says "Room tidied up!".
- On a phone the card with a toy is taller and can lie over the labels at the top.
- On a tired day the card holds the achievement and "Pip is tired" together, each with its own read-aloud button. SET-P3 may want one.

## Where the next packages go

| Package | File |
| --- | --- |
| SET-P3, rest card | `ui/play/card-rest.js` |
| F5, calm end of a room | new `ui/play/room-end.js`, taking over from `earned.js` when `earned.set` is there |
| F4, choose a mat | the two small buttons in `ui/play/card-actions.js` |
| F3, wishes | the toy with a hat on *Again*, in `ui/play/card-actions.js` |

## Changes outside the files DS4 owns

`render/scene/BoardScene.js` (`party()`, a handful of confetti) and `portrait.js` (background), `ui/base/icons.js` and new `signs.js` with `signs.css`, `ui/home/{index,stage,progress}.js` with new `toys.js`, `before.js`, `shelf-line.js` and `shelf.css`, `app/{state,warm-up}.js`, `tests/app/fake-browser.js`, `tests/e2e/screens.e2e.mjs`, `README.md` and its shelf picture.

## For Pocket Forts

One thing: in Pip's album a tapped sticker shows its line without a read-aloud button, while the shelf here has one (`src/ui/features/album.js`; `read-line.js` adds that button elsewhere in Forts). For a child who does not read yet it could help. The rest is there already: stickers for clever moments only, and a new sticker leads to its place in the album. Read in the code, not played.
