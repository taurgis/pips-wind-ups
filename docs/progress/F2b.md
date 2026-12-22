# F2b: Pip helps in steps (with DS5)

Status: done

Package F2b of [the fun plan](../fun-plan.md), with findings 5 and 8 of [the design audit](../audit/design.md). Commits `e430e9b` and `96f7afe` (contracts first in `94e496a`).

## What a child sees

- **Quiet, or a tap on Pip:** "Who can wake him up?", with the tiles around one sleeper lit.
- **Next:** "Who is in the way?", with that sleeper's road, a ring around what stands in it and a bar where it stops.
- **Only then:** "Try this one", with the hand, as before.
- A toy that drives off starts again at the first question. A finger that rests on a toy holds Pip back.
- **Pip is a button** (72 px, 104 on a tablet). He jumps and chirps. On a level with a lesson he first says it again.
- The bubble no longer sits on the chest on a wide screen.

## The slow thinker

Before, a child who thought for 25 seconds got the hand, and that visit earned no "never stuck" moment (R1). Now the hand comes after three waits of 25 seconds (75 s), and a finger that looks starts the wait again. The two questions do not ask the solver for a toy to the hand, so they cost nothing. With no sleeper left there is nothing to ask, and the hand still comes after one wait.

## Choices the plan did not spell out

- `session.help()` returns the two looks too (`wake`, `way`), beside `sleeper`, `by` and `jack`.
- The first dead end brings nothing, unless Pip had asked something already. The second brings the first question, each one after that goes a step further.
- A step is taken back to the start by a drive that keeps the mat solvable, and by Step back that is not out of a dead end.
- On a level with a lesson the first tap on Pip says the lesson again, also when the level goes on after Home (`PlayUi.start(level, resumed)`).
- "Try first" counts for a level from 41 on that has both `teach` and `hand`. The first tap or 8 seconds bring the line; a first tap that drives keeps it for one more drive.
- A tap on Pip takes the keyboard's marker away, so that what he lights shows.

## Done when

| Line | How it was checked |
| --- | --- |
| A tap on Pip answers in every state of the coach (DS5) | `tests/ui/play/coach-steps.test.js`, `tests/ui/play/pip-button.test.js` |
| The hand never comes earlier than the finding says (DS5) | `coach-steps.test.js`: not within 10 s of a tap without a dead end |
| The bubble leaves the chest free at 1024x768 (DS5) | `tests/e2e/play.e2e.mjs` and screenshots |
| Right to left and left-handed look right (DS5) | Arabic at 375x667, 667x375 and 1024x768, both hands, in headless Chromium |
| A test walks all three steps in every state of the coach | `coach-steps.test.js` |
| In every position with a wrong choice in levels 1 to 40, `help()` names a sleeper | `tests/core/help.test.js`; it also holds the sleeper against a second reading of the rules on levels 1-40 and the 160 drafts |
| Both new lines fit the bubble in 16 languages at 320x568 | A script in headless Chromium, at 320x568 and 568x320: nothing sticks out, leaves the screen or covers a toy. Not in the repository |
| Pip's button covers no toy | The same kind of script on levels 1-40 at 320x568, 375x667, 568x320, 667x375, 1024x768 and 768x1024: no toy's middle under or within 22 px of it |
| `npm run verify`, `npm run e2e` | green; the browser test ran here in its four parts |

## The browser test that failed on GitHub

Fixed in `76c7403`, 2026-12-22. "A tap on Pip helps a step at a time" went red for `71ee7c5` and `2421f40`: Pip still asked his second question after the test had waited 10.5 s. The race was in the test, not in the help. Pip counts his 10 s in frames of at most 0.1 s (`app/loop.js`), so a runner that draws slowly needs longer than 10 s of the clock. Checked by adding 160 ms of work to every frame: the old test failed with the same line, the new one passed. It now taps Pip again until the hand's line shows, for at most 90 s.

On a device that draws fewer than 10 pictures a second, Pip's waits are longer in the same way. That is left as it is: a stall should not count as thinking time.

## Not checked

- Safari, iOS and a real device.
- A child. Whether it understands the two questions, looks at the sleeper or only waits for the hand (question added to `docs/playtest.md`).
- The new lines by native readers.
- The sounds by ear, and a screen reader. The button is named "Read aloud", as the finding proposed.
- The questions on a mat with a frog, clock, music box or jack-in-the-box by eye: no screen has those toys yet. The facts are tested on the drafts.
- On a phone on its side of 568 px wide with the buttons at the left, there may be no room past the chest; the bubble then takes the old place.

## Outside the package's files

- `app/mat-lights.js` (new): F2a's look and Pip's light, moved out of `game.js`, which would have passed 400 lines.
- `render/scene/BoardScene.js`: the mood `cheer` (a short jump).
- `core/look.js` exports `lookRoad`. `tests/app/{game-setup,game.test}.js` follow `start(level, resumed)`.

## Changes wanted in other files

- **L8:** every Show level of a new idea needs both `teach` and `hand`, or the child does not try first there. Nothing else to add for the help.
- **L5 or L8, by eye:** with an alarm clock on the mat the first question still lights the tiles around the sleeper, although the clock wakes it from anywhere. With a jack-in-the-box "Who is in the way?" rings the box.
- **DS6 and later:** `app/game.js` is close to 400 lines.

## For Pocket Forts

Read in this package's brief and the earlier reports, not tried there.

- Its hint paw goes straight to the move. A step before it that only shows which fort is in danger would ask the child to think first (`docs/research/kids-fun.md` section 9 proposed this).
- A mascot that is itself the button for help needs no extra control on the screen.
