# Fix ST-S2: Pip's corner of the room

Status: done

Findings 3 and 10 of `docs/audit/start-screen.md`, in `91a6f82` (contracts first in `75bed7d`). Finding 8 (the rug) was already done in ST-S1. The hitch the owner saw when the toys appeared was fixed afterwards (see below).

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

**The hitch.** The owner tried it on their device: the screen stuttered a little as the toys appeared. All of their work was done in one picture: three shapes, their programs and the upload. It is now spread out (`render/shelf/startToys.js`): three pictures after Pip, one shape a picture, then one program or mesh a picture, as `render/scene/prepare.js` does for the first level. Only the toys and one shade are sent; `firstPicture` got an optional filter for that. The toys show when all of it is done, so never one by one. On a later visit they are there at once.

Measured in headless Chromium with a four times slower processor (software renderer), before and after:

| What | Before | After |
| --- | --- | --- |
| The picture that brought the toys, 375x667, four runs | 370 to 440 ms | gone; no step of the toys over 60 ms. What is left is Pip's own first picture (130 to 200 ms), which was there before the toys existed |
| Start screen painted, 30 runs in turn | median 1.16 s | median 1.17 s |
| A tap on Play meant for 0.7 s after that, to the level, 24 runs in turn | median 2.7 s (the tap itself waited for the frozen page) | median 2.1 s |
| The same at 2 s and at 7 s, 14 runs in turn | median 1.39 s and 0.55 s | median 1.19 s and 0.45 s |

The six sizes look pixel for pixel as before (calm motion, a new player and one with twelve levels solved). `shelf.test.js` checks that each step sends one mesh, that neither Pip nor the rug is sent again and that no picture shows part of the toys.

## Choices the plan did not spell out

- **No order between rooms and moments** is in the save, so after the toy earned last (`newest`) come the moments and then the rooms, each last first.
- **Pip is smaller where the toys stand before him:** about 15% on a tablet or phone on its side. Upright he is as large as before.
- **The toys are decoration:** no button, no name for a screen reader, not reached with the keyboard, as Pip.
- **The start screen draws toys at the detail of Balanced**, the shelf keeps Battery saver's.

## Changes outside `src/render/shelf/` and `src/ui/home/`

`src/contracts.js` (`showPip(toys)`, `pick`, `floor`, `FrontToy`), `tests/app/menus.test.js` (its save got the empty shelf fields that every real save has), `tests/render/shelf/`, `tests/ui/home/`, `docs/architecture.md`, `docs/design.md`, `docs/audit/start-screen.md`, `docs/audit/sound.md` and the start picture of `README.md`.

## Not checked

- Safari, iOS and a real device. **The hitch needs the owner's iPad:** a real graphics chip builds programs in another time than the software renderer, and Safari may or may not do it beside the page. In the first second Pip's own first picture and the level's preparation (`app/warm-up.js`) run too, so a small hitch could be left from those.
- How long after Pip the toys show on a device. The steps are about 25 pictures, so about a second at 30 pictures a second.
- A child: whether the toys are found and tapped, and whether the yellow Play button still stands out enough in the yellow kitchen.
- The sounds by ear.

## For the packages that follow

- **F4** landed while this was built. Play opens F4's next mat, and the room behind Pip is that mat's room. Only `tests/ui/home/progress.test.js` and two rows of `docs/design.md` had to be merged.
- **L5 and L6:** rooms 6 to 10 need a `.home-room--N { --tone }` and a `.home--start.home-room--N { --boards }` in `home.css`. Without them the screen shows the old sand colour.
- **PWA-4:** take the screenshots of the start screen after this.

## For the other Pip games

- **Fireflies, when it gets its start screen:** Pip in his own place with things the child has won, in the colours of where the child is, without text; a tap on anything answers with a sound. `render/shelf/startLayout.js` (Pip and up to three things, in two arrangements) has no dependencies and can be copied.
- **Both:** draw Pip first and add the extras a few frames later. It kept the start as fast as before. Prepare the extras one mesh a picture and show them together: all in one picture is a hitch a user can see.
- **Pocket Forts:** its start screen already shows the islands and how far the child is (the audit); nothing to carry over. Its code was not read for this.
