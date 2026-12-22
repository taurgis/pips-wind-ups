# Fix ST-S2: Pip's corner of the room

Status: done

Findings 3 and 10 of `docs/audit/start-screen.md`, in `91a6f82` (contracts first in `75bed7d`). Finding 8 (the rug) was already done in ST-S1.

## What a child sees

- **The room** the next level is in: wall, skirting board and floor in its colour. With every level solved, the last room. After a tidied room it is evening here until Play: the same dusk in every room, with the moon.
- **Three toys** on a round rug with Pip. The toy earned last stands in front, then the latest clever moments and tidied rooms, then toys from before. What is left is filled with a robot, a mouse or a train, so a new player sees those three.
- **A tap on a toy** winds it up, with its own voice. **A tap on Pip** (or anywhere else in his picture) makes him jump, with the sound of a key. With calm motion nothing moves and both are still heard.
- **Where the toys stand** depends on the shape of the picture: beside Pip on an upright phone or tablet, in a row before him on a tablet or a phone on its side, whichever draws Pip larger.

No new text, and no change to Pip or the name.

## Done when

| Line | How it was checked |
| --- | --- |
| A new player sees robot, mouse and train; later the last three toys | `tests/ui/home/progress.test.js`. The audit's "last three" follows R1 and DS4 as above |
| Every toy can be tapped | `tests/render/shelf/shelf.test.js` (each toy is found at its own middle), `tests/ui/home/start-corner.test.js` (the tap winds it up and is heard) |
| None hides Pip at the six sizes, also while he jumps | `shelf.test.js`: no point of Pip lies in a toy's rectangle, with every kind of toy, at the canvas sizes of 320x568, 375x667, 667x375, 844x390, 768x1024, 1024x768, 568x320 and 1280x800 |
| Draw calls counted and inside Balanced | 16 draw calls and 15,508 triangles at most (was 4 and 8,912 for Pip alone) |
| Calm motion keeps everything still | `shelf.test.js` |
| `npm run verify`, `npm run e2e` | Green. The browser test ran in the four parts of CI |

Screenshots were looked at for every size above and at 360x640, in all five rooms, in the evening, after turning the phone and after coming back from the shelf.

## The start of the game

Building and compiling the toys before the first picture made the start screen about twice as slow (median 1.47 s to 2.84 s with a four times slower processor, software renderer). Pip and his rug are therefore drawn first, and the toys are built on the third step after that. Time to the first painted start screen, 16 rounds in turn against `14e0d32`: median 1.60 s before, 1.59 s after. The toys appear a moment later, and only on the first visit to the screen.

## Choices the plan did not spell out

- **No order between rooms and moments** is in the save, so after the toy earned last (`newest`) come the moments and then the rooms, each last first.
- **Pip is smaller where the toys stand before him:** about 15% on a tablet or phone on its side. Upright he is as large as before.
- **The toys are decoration:** no button, no name for a screen reader, not reached with the keyboard, as Pip.
- **The start screen draws toys at the detail of Balanced**, the shelf keeps Battery saver's.

## Changes outside `src/render/shelf/` and `src/ui/home/`

`src/contracts.js` (`showPip(toys)`, `pick`, `floor`, `FrontToy`), `tests/app/menus.test.js` (its save got the empty shelf fields that every real save has), `tests/render/shelf/`, `tests/ui/home/`, `docs/architecture.md`, `docs/design.md`, `docs/audit/start-screen.md`, `docs/audit/sound.md` and the start picture of `README.md`.

## Not checked

- Safari, iOS and a real device, above all the start on an iPad Air 2: whether the moment at which the toys appear is visible as a hitch.
- A child: whether the toys are found and tapped, and whether the yellow Play button still stands out enough in the yellow kitchen.
- The sounds by ear.

## For the packages that follow

- **F4** landed while this was built. Play opens F4's next mat, and the room behind Pip is that mat's room. Only `tests/ui/home/progress.test.js` and two rows of `docs/design.md` had to be merged.
- **L5 and L6:** rooms 6 to 10 need a `.home-room--N { --tone }` and a `.home--start.home-room--N { --boards }` in `home.css`. Without them the screen shows the old sand colour.
- **PWA-4:** take the screenshots of the start screen after this.

## For the other Pip games

- **Fireflies, when it gets its start screen:** Pip in his own place with things the child has won, in the colours of where the child is, without text; a tap on anything answers with a sound. `render/shelf/startLayout.js` (Pip and up to three things, in two arrangements) has no dependencies and can be copied.
- **Both:** draw Pip first and add the extras a few frames later. It kept the start as fast as before.
- **Pocket Forts:** its start screen already shows the islands and how far the child is (the audit); nothing to carry over. Its code was not read for this.
