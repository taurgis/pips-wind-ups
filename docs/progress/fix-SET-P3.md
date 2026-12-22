# Fix SET-P3: rest cards, more time and the question after a crash

Status: done

Findings S3 and S8 of [the settings audit](../audit/settings-parents.md) (package P3 there), in `95e69f2` and `d05c101` (contracts first in `9a1d9b4`).

## What a child and a grown-up see

- **A break** (after 3, 5 or 10 levels) keeps *Next* and *Again*. The card adds a glass of water and "Stretch and drink some water!".
- **A used-up day** has the moon, "Pip is tired", the way home and *Grown-up: more time*. After the sum the same card says "Added 15 minutes" and has *Next* and *Again* again.
- **The card that keeps Play closed** has the same button in place of the way through the corner. After the sum it offers *Play*.
- **While a level is open** and the limit passes, Pip says once "After this level, Pip rests." A dead end, the lesson's line and a passing line go first.
- **After a crash**, in a build with a DSN: Forts' question, a link to `privacy.html`, *No thanks* and *Grown-ups*. The second asks the sum and opens the corner at "about this game". The switch stays off until it is pressed. No DSN was added.

## Done when

| Line | How it was checked |
| --- | --- |
| A break keeps Next and Again, a limit does not | `tests/ui/play/card.test.js`, `tests/app/game.test.js` |
| More time brings Next back without leaving the card | `tests/ui/play/card.test.js`, and in the browser in `tests/e2e/play.e2e.mjs` |
| The crash question leaves the switch off until it is pressed | `tests/app/menus.test.js`: the sum answered right changes nothing in the save |
| The line at the limit comes after a dead end and a lesson | `tests/ui/play/coach.test.js` |
| The cards fit | Headless Chromium, all 16 languages, the two cards after a level with a toy, the two over the start screen and the crash question, at 320x568 and 667x375: nothing scrolls or sticks out, buttons at least 44 px. 375x667 and 1024x768 by eye in Dutch. At 568x320 only the crash question was measured: in Indonesian it scrolls 52 px |
| `npm run verify`, `npm run e2e` | green; the browser test was run here in its four parts: 26 passed, none failed |

## Choices the audit did not spell out

- **Extra time counts from now.** A level is never interrupted, so a long one can leave the day more than 15 minutes over. Adding 15 to the allowance would then give less than the card says, or nothing. `grantExtraTime` now also covers what the day is over (`platform/play-limits.js`), for the corner's button too.
- **The break line has no "Pip says:".** Pip's lines are at most six words in Dutch and English, so Forts' text lost its first two words, in every language.
- **The crash question stayed a dialog.** The audit names Forts' banner as the difference but does not ask for it, and the start screen's buttons are where a banner would stand.
- **The line about rest is one button** that reads itself aloud, like the line of an achievement.
- **A drawing of a glass** (`water` in `ui/base/icons.js`) so that a child who cannot read tells a break from the end of the day.

## Not checked

- Safari, iOS and a real device.
- A child, and a grown-up who has not seen the cards before.
- A screen reader, read-aloud, and the sounds by ear.
- The new lines (break, last level) by a native reader. The rest is Forts' text.
- A real crash in a real build with a DSN: the question was raised with a made-up error.

## Worth knowing

- On a 320x568 phone the card of a tidied room on a used-up day is tall enough to lie over Pip.
- `privacy.html` itself links to other sites (Sentry, GitHub, the Belgian authority, an e-mail address). From the crash question a child can reach those in two taps without a sum. That question only exists in a build with a DSN. Before an app store release, put the link behind the sum or take the outward links off the page.

## Changes outside the package's files

`platform/play-limits.js` (extra time), `ui/play/{coach,index,card-rest,card-actions}.js` (the card was split after the audit was written), `ui/base/messages.js` (`rest.more`, `rest.added`, shared by both cards) and `ui/base/icons.js`.

## Where the next packages go

- **F5:** `card.js` builds what stands below the toy in `lower(rest, added)`. With `rest` set, its words and buttons win, as the fun plan says; `added` is the same card after the sum.

## Would also suit Pocket Forts

Read at `main` 2243859, not run.

- Its "more time" adds 15 minutes to the allowance (`grantExtraTime` in `src/platform/play-limits.js`), so after a long island it gives less than the toast says, or nothing. The two lines here fix that.
- Its break and limit already behave as here. Nothing else to carry over.
