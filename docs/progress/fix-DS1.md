# Fix DS1: the look of the Pip series

Status: done

Package DS1 of `docs/audit/design.md` (finding 11 and the table "The Pip series"), with finding 9 of `start-screen.md` and finding 6 of `legal.md`, in `f27a056`.

## What changed

- **Ink** is `#173f45`, the colour of the 3D outlines; soft ink is Forts' `#425e66`. Also in the loading screen, the favicon and the "browser needs an update" page.
- **Bricolage Grotesque** for headings, numbers and large buttons (`--display`): the Latin and extended Latin files, weight axis only, from `@fontsource-variable/bricolage-grotesque` 5.3.2. Russian, Arabic, Hindi, Chinese, Japanese and Korean keep the device's font. The font is asked for when the game starts (`ui/base/font.js`), so it is there before the first screen.
- **Licence:** the font's section and a new opening line in `public/THIRD_PARTY_NOTICES.txt`.
- **A press** sinks and springs back (0.16 s, Forts' curve). Off with calm motion.
- **Focus ring:** ink with a yellow edge, one rule for the whole game, from the first key press on.
- **A button that cannot be used** is solid paper with soft ink and no shadow. A switch that is fixed by the device keeps its own look, and a locked level stays faded as its tab is.
- **Home** is 52 px on a phone and takes a tap 64 px wide. **Again** is 56 px high. **Next** has its arrow after the word (before it in a right-to-left language).

## Download

Everything the game stores for playing offline, built from `208bf70` without and with this package:

| | Before | After |
| --- | --- | --- |
| Files | 10 | 12 |
| Size | 902 KiB | 967 KiB |
| Compressed (gzip) | 260 KiB | 321 KiB |

The two font files are 41 KB and 19 KB. The budget is 1.5 MB compressed.

## Done when

| Line | How it was checked |
| --- | --- |
| No `#1c2b4a` in `ui/`, `index.html`, the favicon | search; the only one left is `render/scene/extras/plates.js`, which is the graphics thread's |
| German and Polish fit on 320x568: play, card, rooms, shelf | headless Chromium, with a script that looks for text wider or higher than its box, boxes off the screen and buttons under 44 px. The one hit is Home, whose see-through touch area reaches past it on purpose |
| No request to another host | `npm run e2e` fails on one |
| First download before and after | the table above |
| No text jumps out of its box when the font arrives | start, rooms and play with the font blocked and allowed (nl, de, pl; 320x568 and 375x667): no box changes height, buttons differ by at most 13 px in width, nothing overflows |
| Other languages | all 16 looked at on a 320 px phone |
| Phones on their side | 667x375 and 568x320 in German and Polish |
| Home 52 px and 64 px to tap, Again 56 px | measured in the browser (tap area 64x64; 76x76 on a tablet) and in `tests/tooling/button-size.test.js` |
| The ring waits for a key | `tests/ui/base/focus-ring.test.js`, and in the browser: none after taps, there after Tab |
| `npm run verify`, `npm run e2e` | green; the browser test was run here in its four parts |

## Not checked

- Safari and a real device. On Apple's devices the running text keeps its rounded letters; the headings no longer do.
- A screen reader, and the forced-colours mode.
- How the spring feels under a finger.

## Outside the package's files

`ui/home/home.css` (the display font on the Rooms and Shelf buttons and the level numbers, the faded locked level, the old blue canvas ring removed), `ui/base/gate.css` and `register.js`, and `public/unsupported.js`.

## For others

- `render/scene/extras/plates.js` still has `#1c2b4a` (graphics).
- The PNG icons in `public/icons/` were not redrawn; the icon work should use `#173f45`.
- Settings at 320 px in Polish breaks "leworęcznych" before its last letter. It did before this package (SET-P2).

## For Pocket Forts

Nothing to carry over: this package took Forts' look. Not compared: whether Forts shows a focus ring on a button before any key is pressed.
