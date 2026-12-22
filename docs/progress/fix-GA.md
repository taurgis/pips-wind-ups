# Fix GA: a sharper picture where the device can carry it

Status: done

Finding G1 of `docs/audit/graphics.md`, commit `5f04e63`.

## What changed

- **Balanced** draws up to 2 pixels per CSS pixel (was 1.5), still at most 1.2 million pixels. A 375x667 phone goes from 1.5 to 2, a 393x852 phone from 1.5 to 1.89. An iPad draws what it drew at Balanced (1.235 at 1024x768): the pixel limit decides there.
- **"Auto" climbs** one step, only at a level load, after four windows of 3 seconds in a row at 57 frames or more. From Balanced that is High, so a recent iPad gets sharp too.
- **A climbed quality is on trial:** two windows under 50 frames and it goes back. After any step down there is no climb again in that visit. The step down at 26 frames is as it was.
- `platform/device-class.js`, which only its own test used, is gone; its cases are in `tests/render/engine/quality.test.js`. The rules are in `docs/architecture.md` section 4.

Three choices that differ from the plan:

- **An old device keeps 1.5**, not 2 (iOS 15 or older, or a 320 px screen: iPhone 6s, 7 and SE 1 among them), as Pocket Forts does. The owner asked for better pictures without losing frames on old iPads and iPhones, the step down only starts below 26 frames, and nobody has measured 1.8 times the pixels on such a phone. To change it: `OLD_PIXEL_RATIO` in `engine/quality.js`.
- **The trial** is new. Without it an iPad that manages Balanced but not High would stay at, say, 35 frames, above the limit of the step down.
- **An installed web app on an iPad** may call itself a Mac and name no iOS version. It counts as old when the browser lacks `Array.prototype.toSorted` (Safari 16). That the version is missing there is not verified on a device; the test is harmless when it is present.

## Done when

| Line | How it was checked |
| --- | --- |
| At screen ratio 2, Balanced draws at 2 on 375x667 and at 1.235 on 1024x768 | `quality.test.js`, and the canvas of the built game in headless Chromium: 2.000 with an iOS 18 agent, 1.499 with iOS 15, 1.234 at 1024x768. Old devices differ on purpose, see above |
| Auto climbs only at a level load, never above the ceiling, never after a step down | `quality.test.js`, `reuse.test.js`. Also in the browser with a pretended frame clock: fast frames changed nothing within a level, the next load gave High, frames at 40 brought Balanced back |
| A chosen quality does not move | `quality.test.js` |
| `npm run e2e` is green | All four parts, before the last rebase (onto R1 and L7a); `npm run verify` after it |

## What GB and GC must know

- **High is now reached without anyone choosing it**, on recent phones and tablets. Its budget and its build times count for them.
- **More pixels on recent phones:** up to 1.8 times at Balanced, and on a large iPad up to about 4 times at High (1.2 to 5.6 million on 1024x1366). Work per pixel (tone mapping, a floor shader: G11, V-A, V-B) costs that much more there. The trial takes High back where it is too much; nothing takes back Balanced short of 26 frames.
- Draw calls and triangles did not change.
- The board calls `engine.nextLevel()` first thing in `load`, so a load may build at another quality than the one before. The method is not in the `Engine` typedef of `contracts.js` (not this package's file); `Engine.js` and `BoardScene.js` name it themselves.

## Changes wanted in other files

- `src/render/shelf/ShelfView.js` calls `pixelRatioFor('balanced', ...)` without the fifth argument, so the start screen and shelf now draw at 2 on an old phone too. It is a small canvas drawn at most 30 times a second, so no harm is expected, but GC, which owns the file, can pass `isOld(...)` of the device. `describeDevice` in `Engine.js` says what that needs.

## For Pocket Forts

- `classifyDevice` there takes an iPad web app that names no version for a new device, so "auto" could climb to High on an iPad Air 2 (inferred from the code, not seen on a device). The `toSorted` check of `isOld` would cover it.
- Its climb has no stricter trial: it steps down below 43 frames whatever brought it there, which already does that job. Nothing to take over there.

## Not checked

- Any real device: frame rate, heat and battery, above all on a recent iPad that climbs to High and on an old small iPhone. Safari and iOS 15.
- Whether the one level load that climbs stutters noticeably (programs are built anew).
