# F6b: own mats, the screen

Status: done

Package F6b of [the fun plan](../fun-plan.md), on top of [F6a](F6a.md).

## What a child sees

- **Rooms has one new button** (a mat with a plus) from the moment level 8 is solved. Nothing announces it.
- **My mats:** six places. A kept mat in small with a bin, else "New mat". An emptied place can be taken back until the child leaves this screen.
- **The mat** lies on the real board. A tray holds robot, mouse, train, nightcap and bin. A tap on a tile puts the chosen toy there, a tap on a toy turns it a quarter. The button at the top right changes between 4x5 and 5x6.
- **Pip looks at it** a moment after each tap: "This works!", or a hand on a toy with "Try turning this one?" or "Take one away?". When everyone sleeps a turn cannot help, so he says "All asleep. One cap off?", the nightcap in the tray glows and the hand is on a toy.
- **A tap that cannot be done** (an eleventh toy, a fourth nightcap, no room for a train) gives a soft bump and a short line.
- **Play** is the ordinary play screen with Step back and Pip's help, titled "My mat". The arrow at the top goes back to changing it, and so does the device's back button. The card has Again and Change.
- **No level counts.** Nothing goes into `solved`, the level kept for Play stays as it was, and there is no wish, no dots and no number. The toy for `own` comes once.
- **Time** counts as play. When the day is used up, the mat on the board goes on ("After this mat, Pip rests."), and no other one opens without a grown-up.

## Done when

| Line | How it was checked |
| --- | --- |
| Made, played, changed, kept over a reload and emptied, by touch and by keyboard | `tests/e2e/make.e2e.mjs`, two tests in headless Chromium on the built game. `tests/app/make.test.js` and `game-own.test.js` hold the same without a browser |
| Everything fits at 320x568 and 667x375, in German and Arabic | The same file: no button or heading of the list and the mat is outside the screen or wider than its box. Looked at in pictures, also at 375x667 and 1024x768 |
| A full mat stays inside the drawing budget | The same file: ten toys, three asleep, on 5x6, read from the renderer on High, Balanced and Battery saver |
| The screens are shown | In the conversation |

`npm run verify` is green, and the browser test ran in its four parts (`PIP_PART=1..4 PIP_PARTS=4`).

## Choices the plan did not spell out

- **The size is a button** at the top, greyed out when a toy would not fit on the small mat.
- **A train** lies to the right of the tapped tile; where that does not fit, to the left or downward.
- **No stuck line before the first tap** on an own mat: a mat that cannot be solved is played as it is, and Pip speaks at the dead end.
- **Change on the card** is the second button, below Again.
- **New texts** beyond the plan's list: `make.allAsleep`, `make.lastOne`, `make.capsFull`, `make.noRoom`, `make.start`, `make.bigger`, `make.smaller`, the names a screen reader hears, `home.mats`, `play.mine` and `play.change`.

## Not checked

- A real phone or tablet, Safari and iOS. `lint:compat` passes; frame rate was not measured.
- A screen reader by ear. The tiles have names and arrow keys; no one has listened to them.
- The translations, by native readers.
- A child. Questions are in [playtest.md](../playtest.md).

## Changes outside the package's files

- `src/render/scene/BoardScene.js`: `screenOf` also takes a tile `[col, row]`, and an empty board does not count as solved.
- `src/render/scene/fit.js`: the camera stands still for a mat of one's own, whatever is on it.
- `src/ui/play/`: the card's buttons and the top left button for an own mat, two texts, the mirrored arrow.
- `src/ui/home/`: the button, its text and its place in the header.
- `src/ui/base/icons.js`: six drawings.
- `src/app/menus.js`: `allow(go)`, the check of today's time, used for the mats too.
- `src/ui/settings/` and `tools/privacy/`: the question before starting again and the privacy page name own mats.
- `tests/tooling/imports.test.js` and `tests/i18n/messages.test.js`: know of `ui/make`.

## For the other Pip games

- **The maker itself** fits a game whose level is a list of pieces on a grid and that can be checked by its solver: tray, tap to place, tap to turn, and a mascot that says whether it works or what to change. Nothing has to be typed or shared.
- **Buttons with words in a narrow column** (a phone on its side) need the icon above the word: German "Spielen" did not fit beside it.
- **Check the fit in code:** the browser test reads every button's box and `scrollWidth`, which found a 2 px overflow that the pictures did not show.
