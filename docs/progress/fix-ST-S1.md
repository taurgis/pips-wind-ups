# Fix ST-S1: layout and top row of the start screen

Status: done

Findings 1, 2, 5, 6 and 7 of `docs/audit/start-screen.md`, in `4465066`. Finding 9 (the focus ring) was done by DS1.

## What changed

- **Top row:** the globe at the start, speaker and gear at the end, 56 px (64 px on tablets), mirrored from right to left. The gear is Pocket Forts'.
- **Sound question:** inside the speaker button ("Sound on?"), with a small wiggle that calm motion stops. A tap is yes, Play is no. After that the button is a switch with `aria-pressed`. The card over the page, `prompts.sound/yes/no` and `setQuestion` are gone; `syncSound` replaces the last.
- **Landscape:** every screen on its side has Pip on the left over the full height. On a phone the rows stand 6 px apart, so that 568x320 does not scroll.
- **Play:** a second line with the room's drawing and the level.
- **Globe:** opens the language picker alone; a choice, the close button or the device's back returns to the start screen.
- **Update:** its own button under Rooms and Shelf, only when there is one.
- **Keys for tests:** `language` is new. `sound-yes` and `sound-no` are gone with the card.

## Done when

| Line | How it was checked |
| --- | --- |
| Nothing overlaps or is cut off in 16 languages at the six sizes, first visit and returning | A script in headless Chromium that compares the boxes of every button and the name, checks text against its box and looks for scrolling: no faults. Also with all 40 levels solved, and at 360x640, 390x844, 568x320 and 1280x800 |
| Pip's area on a first visit is at least 210 px at 320x568 and 290 px at 375x667 | 214 and 293 px |
| Arabic mirrors the row | the same script and a screenshot |
| Sound is asked only once | `tests/e2e/play.e2e.mjs`, `tests/app/menus.test.js` |
| The globe returns to the start screen | `tests/app/menus.test.js`, with the real picker and the back navigation |
| `npm run verify` and `npm run e2e` | green |

## Not checked

- Safari, iOS and a real device; a notch.
- A screen reader.
- The Update button and a three-digit level in the browser. The level line is short ("Level 200") beside a button of 240 px (inferred that it fits).
- Whether a child understands the question in the button.

## Outside the start screen's files

- `ui/base/icons.js`: the `settings` drawing is now the gear.
- `ui/settings/index.js`: `open('language')`.
- `app/menus.js`: `onLanguage`, `soundChosen` in the state, `syncSound`; the sound card calls are gone.
- `ui/prompts/`, `contracts.js`, `docs/architecture.md`, `tests/`.

## For others

- **S2:** the rug under Pip is now also cut off at 667x375, and slightly at 375x667 (finding 8). It is a two-line change in `render/shelf/shelfScene.js`, which this package left alone. It could go before the rest of S2.
- **L6:** `ui/home/start.js` asks for `room<number>` as the level's drawing. Rooms 6 to 10 need theirs in `ui/base/icons.js`.

## For Pocket Forts

Read at `main` 2243859, not tried there.

- On a phone on its side the sound invitation covers the headline, and at 320 and 375 px the top buttons lie over the name (both already in `start-screen.md`). The question inside the speaker button cannot cover anything.
- The language button is hidden on phones. A globe without the name takes one button's width.
- The sound button could take `aria-pressed`.
