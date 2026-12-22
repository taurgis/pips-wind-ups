# Fix SET-P2: settings, volume and the grown-ups corner

Status: done

Findings S4, S5, S6, S7 and S9 of [the settings audit](../audit/settings-parents.md) (package P2 there), in `9275994` (S4), `3a39b06` (S5, S6, first page of S7) and `53a2589` (corner and S9).

## What changed

- **Nothing stored, so it says so** (S4). A restore that the browser refuses gives "could not save it", not "Restored.", and changes nothing. The Saves part warns when progress is not being kept.
- **First page** as in Forts: sound and voice (sound, read-aloud, volume), play comfortably, language, the corner with a hint. The four switches have Forts' names. On a phone on its side it stands in two columns.
- **Volume page** (S5): everything, music, effects, in steps of 10%, with `save.mix` and its defaults 100, 100 and 80. Moving "everything" or "effects" plays the button sound. When sound is off the page says so and can turn it on.
- **Read-aloud without a voice** (S6) is greyed out with the reason, and follows when the voices arrive.
- **Corner** (S7): the name "Ouderhoek" (Forts' `grownups.title` in all 16 languages, also on the tired card), and five parts: play time, the game, saves with a danger zone, accessibility, about. From 900 px wide the parts stand at the left; below that they are a row of buttons above the open one. Time choices, quality and crash reports have Forts' names; so do copy, restore and start again.
- **A sum that is closed** (S9) after "Pip is tired" leaves the child on the start screen.

Two names differ from Forts on purpose: the last part is "Over dit spel", not "Info & steun", because this game has no support link; and the crash-report and privacy texts stay Wind-Ups' own.

## Done when

| Line | How it was checked |
| --- | --- |
| Each shared option under the same name and part as in Forts, in 16 languages | The texts were copied from Forts' locale files by a script; read-aloud help quotes this game's own button |
| No part needs more than one scroll area | A script in headless Chromium at 320x568, 375x667, 667x375, 568x320 and 1024x768, all 16 languages: only the card scrolls, nothing sideways, nothing outside it, no button under 44 px, no word broken in two |
| "Cannot be reached without the sum" covers the volume page and all five parts | `tests/ui/settings/gate.test.js` |
| `npm run verify` and `npm run e2e` | green; the browser test was run here in its four parts |

On a 375x667 phone the first page no longer scrolls in any language; at 320 px and on a phone on its side some pages do. Nothing scrolls on a 1024x768 tablet.

## Not checked

- Safari, iOS and a real device. A slider under a finger.
- A screen reader.
- Nobody has listened to the sliders.
- The translations of the new lines (what calm motion does, what the sound switch covers, the hint on the corner, the quoted quality name) by a native reader.
- A browser that keeps nothing: tested with a stand-in. Safari's private mode accepts writes and forgets them later, which no page can see.

## Changes outside the settings files

`platform/store.js` (`importSave` reports a status, new `storageWorks()`), `app/menus.js`, `audio/read-aloud.js` (`hasVoice()`, `onVoices()`), `ui/base/icons.js`, `ui/base/messages.js` (`grownups`), `contracts.js`, tests, `docs/design.md`, `docs/architecture.md`.

## Where the next packages go

- **LEG-1, privacy page:** a page in `ui/settings/pages.js`, opened from `corner-about.js` beside the licences. The two privacy lines there are what it replaces or extends.
- **PWA-3, installing:** the install line is in `corner-about.js`. Forts has its "App op dit apparaat" button in **the game** part, so put the button in `corner-game.js` to keep the two games alike.
- **P3 (S3, S8):** `settings.open('grownups', { part: 'about' })` asks the sum and opens About; closing the sum then leaves nothing open. `openSettings` in `app/menus.js` still takes only the name. The direct "more time" goes on the cards in `ui/play/` and `ui/prompts/`; the button in `corner-time.js` can stay. The crash card still says "foutmeldingen" (and its like in other languages) where the switch now says "Crashrapporten": Forts' `crash.*` texts fix both.

## Would also suit Pocket Forts

Read at `main` 2243859, not run.

- Its grown-ups corner shows the read-aloud switch as usable without a voice (`renderGrownups` in `src/ui/ui.js`), while the first settings page greys it out.
- The help line under each switch there is not tied to it (`aria-describedby`), so a screen reader gives the name without the explanation.
