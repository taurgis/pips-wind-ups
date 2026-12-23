# Final round: release check, pictures, documents

Status: done. The game moved to `main` on 2026-12-23, on the owner's word; changes go by pull request from there.

## What was checked

On the production build, in headless Chromium with a software renderer on Linux.

| Check | How |
| --- | --- |
| Screens | By eye at 375x667 and 1024x768, many also at 768x1024, 667x375 and 320x568: a first visit, levels 1, 2, 8, 41, 48, 89, 114 and 200, the cards, the end of a room, rooms, the shelf empty and full, settings, the grown-ups corner, the language list, the list of own mats, the maker and playing an own mat |
| An old save | Levels 1-40 solved in an earlier version: the game goes on at 41 and the toys are kept |
| 16 languages | A script for overflow and covered buttons at 320x568; the level card also held sideways in German, Arabic, Dutch, Russian, Japanese and Polish |
| All 200 levels solvable | `npm run levels check` |
| Offline, an update over an open level, calm motion, keyboard | The browser tests |
| Stutter | Chromium with the processor four times slower, see below |
| Everything | `npm run verify` (1104 tests) and `npm run e2e` in four parts |

## What was fixed

- **The level card covered the top bar** on a phone held upright. It now stays below it, and draws itself smaller when the room is short (`src/ui/play/card-place.js`). Held sideways the card of a won level has two columns.
- **"Read aloud" without a voice.** Pip's bubble, the maker and the shelf give that name only when the device can read aloud. Pip's button is named for what it does ("Ask Pip", in all 16 languages).
- **Pictures for the install window** (`docs/audit/pwa.md`, finding 10): four in the manifest and three in the README, all made by `npm run images`. They are not in the offline files. A second start now uses the window that is open (`launch_handler`).
- **Documents for a finished game** (`docs/audit/code-structure.md`, finding 14): `CLAUDE.md` rewritten, a new [how-to](../how-to.md), `architecture.md` without owners, and the plans marked as record. `plan.md` and `progress/` did not move to a history folder: many documents link to them.

Added after the move, in a pull request:

- **Words broke in two on small phones:** Again in Portuguese and Italian and the line in the mat maker (phone held sideways), the button at the end of a room in Russian and the title over the own mats in Spanish (320 px), and Korean wherever a part's own rule won over the one for the language. Measured again in all 16 languages at 320x568 and 667x375 on the start screen, rooms, own mats, maker, settings, shelf, a level and the cards: no word breaks. Chinese had not been measured by the first overflow script (it asked for a code the game does not have); it has now.
- **The first tap built the whole echo of the sound** (45 ms with the processor four times slower). It is now made afterwards in small bits, while nothing moves, so the first seconds sound a little drier. As in Pip's Fireflies.

## Stutter, as far as it can be measured here

With the processor four times slower, the longest single step was:

| Moment | Step |
| --- | --- |
| The start screen at rest | none |
| A level opening from the start screen | 70 ms |
| From the last tap to the card | 246 ms |
| The next level | 236 ms |
| The shelf opening with 33 toys | 433 ms |
| The maker opening | 466 ms |

The long ones happen once, while a screen changes, and were left as they are. A software renderer says little about an old tablet. The first level's objects are already drawn once behind the start screen (`src/app/warm-up.js`), and a drawing error in the calls a tap makes into the board is caught (`app/`).

## Not checked

- Any real device, Safari and iOS 15: frame rate, the install window, the home-screen icon.
- The sounds and the music by ear.
- The translations by native readers, among them the new "Ask Pip".
- A child. Questions are in [playtest.md](../playtest.md).
- All 200 levels played in the browser on this last version. They were in [L9](L9.md); no level or rule changed since.

## Open, not part of this round

- A level in progress is not kept when iOS drops a hidden app (`docs/audit/pwa.md`, "Not proposed now"). Decide after trying on an iPad.
- Before a crash-report key is added: the conditions in [fix-LEG-1](fix-LEG-1.md).
- Before an app store release: the outward links on the privacy page are reachable from the question after a crash ([fix-SET-P3](fix-SET-P3.md)).

## The move to `main`

`main` held only the first commit, so it moved forward to `develop` without a merge. Changed with it:

- `.github/workflows/deploy.yml` runs on pushes to `main` and on pull requests to it, and publishes only from `main`.
- `CLAUDE.md` and `docs/architecture.md` describe a branch and a pull request.

The publish step needs `main` among the allowed branches of the `github-pages` environment ([Settings, Environments](https://github.com/taurgis/pips-wind-ups/settings/environments)). The default branch did not change. `develop` is still there and publishes nothing; it can be deleted later.

## What suits the other Pip games

- A card over the board must not cover the top bar on a small phone: measure the bar and keep below it, with a smaller form of the card for when the room is short.
- Name a bubble "read aloud" only when there is a voice, and name a helper button for what it does.
- One script that makes the install-window and README pictures from the built game, and `launch_handler: focus-existing`.
- Once a game is built: a short rules file for whoever works on it next, a how-to with the files and tests of each kind of change, and the plans marked as record.
