# Fix CS4: shared facts and one writer of the save

Status: done

Findings 7 and 8 of `docs/audit/code-structure.md`. Code in `c76702d`. Nothing looks or plays differently, and the save is written as before.

## What changed

- **`src/shared/`** holds facts that more than one part needs. It imports nothing from outside, and every part but `core/`, `levels/` and `i18n/` may use it.
  - `campaign.js`: eight levels in a set, five sets to a page, the room of each set (`SET_ROOMS`) and the room colours.
  - `play-time.js`: the limit and break choices, the local day, and `today`, `minutesToday`, `limitReached`, which change nothing.
  - `settings.js`: quality names and default volumes.
- **Sets are not rooms.** Code that means a place in the game now uses the set; only names, colours, drawings and scenery use the room. A later set can use a room again by adding it to `SET_ROOMS`.
- **One writer.** Only `app/state.js` calls `saveStore`: `change` stores and applies, `keep` holds, `store` writes what was kept. `platform/store.js` still writes a reset and an import itself.
- **`platform/play-limits.js`** returns the new `playToday`. `registerLevel` and `restKind` are now one function, `finishLevel`.
- `ui/settings/play-today.js` and its test are gone: they were the copy. The same cases are in `tests/shared/play-time.test.js`, on a frozen save.
- `applyPreferences` compares the quality with the previous save, so the `WeakMap` is gone.

Outside the package's list, one or two lines each: `ui/home/rooms.js` (a tab per set), `render/engine/quality.js`, `audio/index.js` and `tools/levels/find.mjs` (imports).

## Done when

| Line | How it was checked |
| --- | --- |
| Each fact in finding 7 has one source | `shared/`; the two facts that are also in a style sheet (room colours, gold) are compared by `tests/shared/campaign.test.js` |
| Only `app/state.js` imports `saveStore` | `tests/tooling/imports.test.js` |
| Asking `limitReached` leaves the save unchanged | `tests/shared/play-time.test.js` and `tests/platform/play-limits.test.js`, with a frozen save |
| An old save still loads with its play time | `tests/platform/store.test.js` loads a save written by the code of `c0b4dba`, which is also written back byte for byte |

Also checked: the shelf toys, the level ranges, the problems the level checker reports and the shelf layout give the same values before and after; 14 screenshots (start, tired card, rooms, shelf, grown-ups' corner before and after more time, at 375x667 and 1024x768, calm motion) are equal byte for byte. `npm run verify` and `npm run e2e` are green.

## Not checked

- Safari and a real device.
- A day that changes while a level is open was checked in tests only.

## For later threads

- **The gold** is still written out in files of `render/` (part of finding 7). `GOLD` is in `render/toys/palette.js`.
- **Levels and pages (L2, L6):** add sets to `SET_ROOMS` and rooms to `ROOM_TONES`, `home.css` and the messages. The rooms screen shows every set as a tab and the shelf shows the first page only, so both need pages before a sixth set goes live. `tools/levels/quality.mjs` keys its ranges by set.
- **SET-P3:** `finishLevel` already says `'break'`, `'limit'` or nothing; `app/play-time.js` turns that into yes or no. The limit passes during a level when `limitReached` is false before `addPlayTime` and true with its result.
- **PWA-1:** kept play time (at most 10 seconds) is in `state.save` and not yet in storage.

## For Pocket Forts

Nothing to carry over. Forts already stores from one place (`src/main.js`) and its screens import the choices from `platform/play-limits.js`. Its `limitReached` and `restKind` also change the save when asked; no fault from that was seen.
